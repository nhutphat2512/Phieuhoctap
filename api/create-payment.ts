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

  const { orderPayload, orderCode, payosClientId, payosApiKey, payosChecksumKey } = req.body;

  const clientId = payosClientId || '1fa23c2b-5636-45ef-a2d6-f864b528ccfa';
  const apiKey = payosApiKey || 'e6551c84-5dcf-40ab-b8c4-98f8ddcc7a87';
  const checksumKey = payosChecksumKey || 'e37b9738a0aa61c14a984f272e87174c738f034f80acf990b691d62477977016';

  try {
    // 🚀 Luồng 1: TẠO ĐƠN THANH TOÁN (Tự động tính toán chữ ký bảo mật)
    if (orderPayload) {
      // Khử sạch dấu tiếng Việt và ký tự đặc biệt trong nội dung để không dính lỗi 20
      if (orderPayload.description) {
        orderPayload.description = orderPayload.description
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/đ/g, 'd').replace(/Đ/g, 'D')
          .replace(/[^a-zA-Z0-9 ]/g, '')
          .slice(0, 25);
      }

      // Sắp xếp các key theo bảng chữ cái để tạo chuỗi chữ ký chuẩn PayOS
      const sortedKeys = Object.keys(orderPayload).sort();
      const signString = sortedKeys
        .map(key => `${key}=${orderPayload[key]}`)
        .join('&');

      // Tạo mã HMAC-SHA256 ký số bằng Checksum Key
      const signature = crypto
        .createHmac('sha256', checksumKey)
        .update(signString)
        .digest('hex');

      // Gắn signature vào dữ liệu gửi đi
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

    // 🚀 Luồng 2: KIỂM TRA TRẠNG THÁI TRẢ VỀ ĐỂ UP VIP
    if (orderCode) {
      const response = await fetch(`https://api-merchant.payos.vn/v2/payment-requests/${orderCode}`, {
        method: 'GET',
        headers: {
          'x-client-id': clientId,
          'x-api-key': apiKey
        }
      });
      const data = await response.json();
      return res.status(response.status).json(data);
    }

    return res.status(400).json({ error: 'Tham số không hợp lệ' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}
