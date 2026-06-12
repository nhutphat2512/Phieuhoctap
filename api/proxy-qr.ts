export default async function handler(req: any, res: any) {
  try {
    const targetUrl = req.query.url as string;
    if (!targetUrl) {
      return res.status(400).send("Missing target URL parameter");
    }
    const response = await fetch(targetUrl);
    const arrayBuffer = await response.arrayBuffer();
    res.setHeader("Content-Type", response.headers?.get("content-type") || "image/jpeg");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Cache-Control", "public, max-age=31536000");
    res.send(Buffer.from(arrayBuffer));
  } catch (err: any) {
    res.status(500).send("Proxy QR failed: " + err.message);
  }
}
