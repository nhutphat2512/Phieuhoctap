import type { VercelRequest, VercelResponse } from "@vercel/node";
import { PayOS } from "@payos/node";
import crypto from "crypto";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,PATCH,DELETE,POST,PUT");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version"
  );

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // =========================================================================
  // GET: XỬ LÝ PROXY MÃ QR HOẶC KIỂM TRA TRẠNG THÁI THANH TOÁN
  // =========================================================================
  if (req.method === "GET") {
    const action = ((req.query.action as string) || "").toLowerCase();
    const { url, bank, accountNo, template, amount, desc, accountName, orderCode } = req.query;

    // 1. Luồng Proxy QR (VietQR hoặc URL ảnh mã QR)
    if (action === "proxy-qr" || url || (bank && accountNo)) {
      try {
        let targetUrl = "";
        if (url) {
          targetUrl = String(url);
        } else if (bank && accountNo) {
          const tmpl = template || "compact";
          targetUrl = `https://img.vietqr.io/image/${bank}-${accountNo}-${tmpl}.png`;
          const params = new URLSearchParams();
          if (amount) params.append("amount", String(amount));
          if (desc) params.append("addInfo", String(desc));
          if (accountName) params.append("accountName", String(accountName));
          const qs = params.toString();
          if (qs) targetUrl += `?${qs}`;
        } else {
          return res.status(400).json({ error: "Vui lòng cung cấp URL mã QR hoặc thông tin tài khoản ngân hàng." });
        }

        const response = await fetch(targetUrl);
        if (!response.ok) {
          return res.status(response.status).json({ error: "Không thể tải hình ảnh mã QR từ nhà cung cấp." });
        }

        const arrayBuffer = await response.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const contentType = response.headers.get("content-type") || "image/png";

        res.setHeader("Content-Type", contentType);
        res.setHeader("Cache-Control", "public, max-age=86400, stale-while-revalidate=43200");
        return res.status(200).send(buffer);
      } catch (qrErr: any) {
        console.error("proxy-qr error:", qrErr);
        return res.status(500).json({ error: qrErr.message || "Lỗi proxy hình ảnh mã QR." });
      }
    }

    // 2. Tra cứu trạng thái đơn hàng qua GET query orderCode
    if (orderCode) {
      try {
        const clientId = process.env.PAYOS_CLIENT_ID || "1fa23c2b-5636-45ef-a2d6-f864b528ccfa";
        const apiKey = process.env.PAYOS_API_KEY || "e6551c84-5dcf-40ab-b8c4-98f8ddcc7a87";
        const checksumKey = process.env.PAYOS_CHECKSUM_KEY || "e37b9738a0aa61c14a984f272e87174c738f034f80acf990b691d62477977016";

        const payOS = new PayOS({ clientId, apiKey, checksumKey });
        const paymentInfo = await payOS.paymentRequests.get(Number(orderCode));
        return res.status(200).json({ status: "ok", data: paymentInfo });
      } catch (getPayErr: any) {
        return res.status(500).json({ error: getPayErr?.message || "Lỗi kiểm tra trạng thái thanh toán." });
      }
    }

    return res.status(200).json({
      status: "ok",
      service: "payment",
      actions: ["create-payment", "create-payment-link", "check-payment-status", "proxy-qr"]
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  // =========================================================================
  // POST: TẠO ĐƠN HÀNG, TẠO LINK THANH TOÁN, XÁC THỰC WEBHOOK/CALLBACK
  // =========================================================================
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (e) {}
  }

  const action = ((req.query.action as string) || "").toLowerCase();
  const {
    orderPayload,
    orderCode,
    emailPayload,
    amount,
    description,
    cancelUrl,
    returnUrl
  } = body || {};

  const clientId = process.env.PAYOS_CLIENT_ID || body?.payosClientId || "1fa23c2b-5636-45ef-a2d6-f864b528ccfa";
  const apiKey = process.env.PAYOS_API_KEY || body?.payosApiKey || "e6551c84-5dcf-40ab-b8c4-98f8ddcc7a87";
  const checksumKey = process.env.PAYOS_CHECKSUM_KEY || body?.payosChecksumKey || "e37b9738a0aa61c14a984f272e87174c738f034f80acf990b691d62477977016";

  try {
    // -------------------------------------------------------------
    // ACTION 1: create-payment-link (PayOS payment link creation)
    // -------------------------------------------------------------
    if (action === "create-payment-link" || (amount && cancelUrl && returnUrl)) {
      if (!clientId || !apiKey || !checksumKey) {
        return res.status(400).json({ error: "Thiếu thông tin kết nối PayOS (clientId, apiKey, checksumKey)" });
      }

      const payOS = new PayOS({ clientId, apiKey, checksumKey });
      const paymentLinkRes = await payOS.paymentRequests.create({
        orderCode: Number(orderCode),
        amount: Number(amount),
        description: description || "Thanh toan VIP",
        cancelUrl,
        returnUrl
      });

      return res.status(200).json({ status: "ok", data: paymentLinkRes });
    }

    // -------------------------------------------------------------
    // ACTION 2: check-payment-status
    // -------------------------------------------------------------
    if (action === "check-payment-status" || (action === "" && orderCode && !orderPayload && !emailPayload && !amount)) {
      if (!clientId || !apiKey || !checksumKey) {
        return res.status(400).json({ error: "Thiếu thông tin kết nối PayOS" });
      }

      const payOS = new PayOS({ clientId, apiKey, checksumKey });
      const paymentInfo = await payOS.paymentRequests.get(Number(orderCode));
      return res.status(200).json({ status: "ok", data: paymentInfo });
    }

    // -------------------------------------------------------------
    // ACTION 3: create-payment (Unified flow used by useStore)
    // -------------------------------------------------------------
    if (orderPayload) {
      if (orderPayload.description) {
        orderPayload.description = orderPayload.description
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/đ/g, "d")
          .replace(/Đ/g, "D")
          .replace(/[^a-zA-Z0-9 ]/g, "")
          .slice(0, 25);
      }

      const sortedKeys = Object.keys(orderPayload).sort();
      const signString = sortedKeys.map(key => `${key}=${orderPayload[key]}`).join("&");
      const signature = crypto.createHmac("sha256", checksumKey).update(signString).digest("hex");

      const finalPayload = { ...orderPayload, signature };

      const response = await fetch("https://api-merchant.payos.vn/v2/payment-requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-client-id": clientId,
          "x-api-key": apiKey
        },
        body: JSON.stringify(finalPayload)
      });
      const data = await response.json();
      return res.status(response.status).json(data);
    }

    // -------------------------------------------------------------
    // ACTION 4: Đồng bộ trạng thái đơn hàng & gửi email kích hoạt VIP
    // -------------------------------------------------------------
    if (orderCode) {
      const response = await fetch(`https://api-merchant.payos.vn/v2/payment-requests/${orderCode}`, {
        method: "GET",
        headers: {
          "x-client-id": clientId,
          "x-api-key": apiKey
        }
      });
      const data = await response.json();

      if (data && data.data && data.data.status === "PAID" && emailPayload) {
        try {
          await fetch("https://api.emailjs.com/api/v1.0/email/send", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              service_id: process.env.EMAILJS_SERVICE_ID || "service_5mu2gfm",
              template_id: process.env.EMAILJS_TEMPLATE_ID || "template_ed7lam3",
              user_id: process.env.EMAILJS_PUBLIC_KEY || "O8Ky1P7kGCTgJqN1X",
              accessToken: process.env.EMAILJS_PRIVATE_KEY || "AwrxqFTHC7gv5ntpZ4L56",
              template_params: {
                user_name: emailPayload.customerName,
                to_name: emailPayload.customerName,
                username: emailPayload.customerName,
                recipient_name: emailPayload.customerName,
                to_email: emailPayload.customerEmail,
                email: emailPayload.customerEmail,
                user_email: emailPayload.customerEmail,
                message: "Tài khoản của bạn đã được kích hoạt thành công tính năng Premium VIP!",
                expiry_date: new Date(emailPayload.expiresAtStr).toLocaleDateString("vi-VN")
              }
            })
          });
        } catch (mailErr) {
          console.error("Lỗi gửi mail qua EmailJS từ server:", mailErr);
        }
      }

      return res.status(response.status).json(data);
    }

    return res.status(400).json({ error: "Tham số không hợp lệ hoặc thiếu dữ liệu thanh toán." });
  } catch (err: any) {
    console.error("Payment API error:", err);
    return res.status(500).json({ error: err.message || "Lỗi xử lý giao dịch thanh toán." });
  }
}
