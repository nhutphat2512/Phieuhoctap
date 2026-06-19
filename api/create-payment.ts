import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'crypto';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { orderPayload, orderCode, payosClientId, payosApiKey, payosChecksumKey, emailPayload } = req.body;

  const clientId = payosClientId || '1fa23c2b-5636-45ef-a2d6-f864b528ccfa';
  const apiKey = payosApiKey || 'e6551c84-5dcf-40ab-b8c4-98f8ddcc7a87';
  const checksumKey = payosChecksumKey || 'e37b9738a0aa61c14a984f272e87174c738f034f80acf990b691d62477977016';

  try {
    // 🚀 Luồng 1: TẠO ĐƠN THANH TOÁN
    if (orderPayload) {
      if (orderPayload.description) {
        orderPayload.description = orderPayload.description
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/đ/g, 'd').replace(/Đ/g, 'D')
          .replace(/[^a-zA-Z0-9 ]/g, '')
          .slice(0, 25);
      }

      const sortedKeys = Object.keys(orderPayload).sort();
      const signString = sortedKeys.map(key => `${key}=${orderPayload[key]}`).join('&');
      const signature = crypto.createHmac('sha256', checksumKey).update(signString).digest('hex');

      const finalPayload = { ...orderPayload, signature };

      const response = await fetch('https://api-merchant.payos.vn/v2/payment-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-client-id': clientId,
          'x-api-key': apiKey
        },
        body: JSON.stringify(finalPayload)
      });
      const data = await response.json();
      return res.status(response.status).json(data);
    }

    // 🚀 Luồng 2: KIỂM TRA TRẠNG THÁI TRẢ VỀ ĐỂ UP VIP + BẮN MAIL BẢO MẬT TỪ SERVER
    if (orderCode) {
      const response = await fetch(`https://api-merchant.payos.vn/v2/payment-requests/${orderCode}`, {
        method: 'GET',
        headers: {
          'x-client-id': clientId,
          'x-api-key': apiKey
        }
      });
      const data = await response.json();

      // NẾU TRẠNG THÁI LÀ PAID -> KÍCH HOẠT BẮN MAIL QUA REST API TỪ SERVER
      if (data && data.data && data.data.status === 'PAID' && emailPayload) {
        try {
          await fetch('https://api.emailjs.com/api/v1.0/email/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              service_id: 'service_5mu2gfm',       // Đã khớp chuẩn Service ID ảnh 1
              template_id: 'template_ed7lam3',     // Giữ nguyên mã template theo code cũ của bồ
              user_id: 'O8Ky1P7kGCTgJqN1X',         // Mã Public Key ảnh 4
              accessToken: 'AwrxqFTHC7gv5ntpZ4L56', // Mã Private Key bí mật ảnh 4 để bypass lớp khóa chặn
              template_params: {
                user_name: emailPayload.customerName,
                to_name: emailPayload.customerName,
                username: emailPayload.customerName,
                recipient_name: emailPayload.customerName,
                to_email: emailPayload.customerEmail,
                email: emailPayload.customerEmail,
                user_email: emailPayload.customerEmail,
                message: `Tài khoản của bạn đã được kích hoạt thành công tính năng Premium VIP!`,
                expiry_date: new Date(emailPayload.expiresAtStr).toLocaleDateString('vi-VN')
              }
            })
          });
          console.log("Backend triggered EmailJS securely.");
        } catch (mailErr) {
          console.error("Lỗi gửi mail từ server nền:", mailErr);
        }
      }

      return res.status(response.status).json(data);
    }

    return res.status(400).json({ error: 'Tham số không hợp lệ' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}
