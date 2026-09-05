import type { VercelRequest, VercelResponse } from '@vercel/node';
import { PayOS } from '@payos/node';
import crypto from 'crypto';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS & Preflight
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const {
    orderPayload,
    orderCode,
    amount,
    description,
    cancelUrl,
    returnUrl,
    payosClientId,
    payosApiKey,
    payosChecksumKey,
    emailPayload
  } = req.body || {};

  const action = req.query.action as string;

  const clientId = payosClientId || '1fa23c2b-5636-45ef-a2d6-f864b528ccfa';
  const apiKey = payosApiKey || 'e6551c84-5dcf-40ab-b8c4-98f8ddcc7a87';
  const checksumKey = payosChecksumKey || 'e37b9738a0aa61c14a984f272e87174c738f034f80acf990b691d62477977016';

  try {
    // Luồng 1: Tạo Payment Link bằng PayOS SDK
    if (action === 'create-payment-link' || (amount && (cancelUrl || returnUrl))) {
      const payOS = new PayOS({ clientId, apiKey, checksumKey });
      const paymentLinkRes = await payOS.paymentRequests.create({
        orderCode: Number(orderCode),
        amount: Number(amount),
        description: description || '',
        cancelUrl: cancelUrl || '',
        returnUrl: returnUrl || ''
      });
      return res.status(200).json({ status: 'ok', data: paymentLinkRes });
    }

    // Luồng 2: Kiểm tra trạng thái đơn hàng (từ check-payment-status cũ)
    if (action === 'check-payment-status' && !emailPayload) {
      const payOS = new PayOS({ clientId, apiKey, checksumKey });
      const paymentInfo = await payOS.paymentRequests.get(Number(orderCode));
      return res.status(200).json({ status: 'ok', data: paymentInfo });
    }

    // Luồng 3: Tạo đơn qua REST API + Ký HMAC (từ create-payment cũ)
    if (orderPayload) {
      if (orderPayload.description) {
        orderPayload.description = orderPayload.description
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/đ/g, 'd')
          .replace(/Đ/g, 'D')
          .replace(/[^a-zA-Z0-9 ]/g, '')
          .slice(0, 25);
      }

      const sortedKeys = Object.keys(orderPayload).sort();
      const signString = sortedKeys.map(key => `${key}=${orderPayload[key]}`).join('&');
      const signature = crypto.createHmac('sha256', checksumKey).update(signString).digest('hex');

      const response = await fetch('https://api-merchant.payos.vn/v2/payment-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-client-id': clientId,
          'x-api-key': apiKey
        },
        body: JSON.stringify({ ...orderPayload, signature })
      });
      const data = await response.json();
      return res.status(response.status).json(data);
    }

    // Luồng 4: Kiểm tra trạng thái + Bắn mail kích hoạt VIP (từ create-payment cũ)
    if (orderCode) {
      const response = await fetch(`https://api-merchant.payos.vn/v2/payment-requests/${orderCode}`, {
        method: 'GET',
        headers: {
          'x-client-id': clientId,
          'x-api-key': apiKey
        }
      });
      const data = await response.json();

      if (data && data.data && data.data.status === 'PAID' && emailPayload) {
        try {
          await fetch('https://api.emailjs.com/api/v1.0/email/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              service_id: 'service_5mu2gfm',
              template_id: 'template_ed7lam3',
              user_id: 'O8Ky1P7kGCTgJqN1X',
              accessToken: 'AwrxqFTHC7gv5ntpZ4L56',
              template_params: {
                user_name: emailPayload.customerName,
                to_name: emailPayload.customerName,
                username: emailPayload.customerName,
                recipient_name: emailPayload.customerName,
                to_email: emailPayload.customerEmail,
                email: emailPayload.customerEmail,
                user_email: emailPayload.customerEmail,
                message: 'Tài khoản của bạn đã được kích hoạt thành công tính năng Premium VIP!',
                expiry_date: new Date(emailPayload.expiresAtStr).toLocaleDateString('vi-VN')
              }
            })
          });
        } catch (mailErr) {
          console.error('Lỗi gửi mail từ server nền:', mailErr);
        }
      }

      return res.status(response.status).json(data);
    }

    return res.status(400).json({ error: 'Tham số không hợp lệ' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Lỗi xử lý thanh toán' });
  }
}
