import type { VercelRequest, VercelResponse } from '@vercel/node';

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

  const { orderPayload, orderCode, payosClientId, payosApiKey } = req.body;

  try {
    // Luồng 1: Nếu có orderPayload -> Xử lý TẠO ĐƠN THANH TOÁN
    if (orderPayload) {
      const response = await fetch('https://api-merchant.payos.vn/v2/payment-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-client-id': payosClientId,
          'x-api-key': payosApiKey
        },
        body: JSON.stringify(orderPayload)
      });
      const data = await response.json();
      return res.status(response.status).json(data);
    }

    // Luồng 2: Nếu có orderCode -> Xử lý ĐỐI SOÁT KIỂM TRA TRẠNG THÁI ĐƠN HÀNG
    if (orderCode) {
      const response = await fetch(`https://api-merchant.payos.vn/v2/payment-requests/${orderCode}`, {
        method: 'GET',
        headers: {
          'x-client-id': payosClientId,
          'x-api-key': payosApiKey
        }
      });
      const data = await response.json();
      return res.status(response.status).json(data);
    }

    return res.status(400).json({ error: 'Tham số yêu cầu không hợp lệ' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}
