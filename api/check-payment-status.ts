import { PayOS } from "@payos/node";

export default async function handler(req: any, res: any) {
  // Handle CORS & Preflight
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,PATCH,DELETE,POST,PUT");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version"
  );

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const {
      orderCode,
      payosClientId,
      payosApiKey,
      payosChecksumKey
    } = req.body;

    if (!payosClientId || !payosApiKey || !payosChecksumKey) {
      return res.status(400).json({ error: "Missing PayOS credentials in request payload" });
    }

    const payOS = new PayOS({
      clientId: payosClientId,
      apiKey: payosApiKey,
      checksumKey: payosChecksumKey
    });

    const paymentInfo = await payOS.paymentRequests.get(Number(orderCode));

    return res.status(200).json({ status: "ok", data: paymentInfo });
  } catch (error: any) {
    console.error("Error checking payment status on Vercel function:", error);
    return res.status(500).json({ error: error.message || "Failed to fetch payment status" });
  }
}
