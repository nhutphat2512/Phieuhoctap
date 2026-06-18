import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { PayOS } from "@payos/node";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // JSON and urlencoded body parsers
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // API Route: Create PayOS payment link
  app.post("/api/create-payment-link", async (req, res) => {
    try {
      const {
        orderCode,
        amount,
        description,
        cancelUrl,
        returnUrl,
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

      const paymentLinkRes = await payOS.paymentRequests.create({
        orderCode: Number(orderCode),
        amount: Number(amount),
        description: description,
        cancelUrl: cancelUrl,
        returnUrl: returnUrl
      });

      res.json({ status: "ok", data: paymentLinkRes });
    } catch (error: any) {
      console.error("Error creating payment link on proxy:", error);
      res.status(500).json({ error: error.message || "Failed to create payment request" });
    }
  });

  // API Route: Check PayOS payment status
  app.post("/api/check-payment-status", async (req, res) => {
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

      res.json({ status: "ok", data: paymentInfo });
    } catch (error: any) {
      console.error("Error checking payment status on proxy:", error);
      res.status(500).json({ error: error.message || "Failed to fetch payment status" });
    }
  });

  // Vite development middleware vs Static Production server
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
