import { getExamSession } from "../_store";

export default async function handler(req: any, res: any) {
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version"
  );

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  try {
    let examCode = (req.query.examCode || req.query.code || "").toString().toUpperCase();

    if (!examCode && req.url) {
      const parts = req.url.split("?")[0].split("/");
      const lastPart = parts[parts.length - 1];
      if (lastPart && lastPart !== "monitoring") {
        examCode = lastPart.toUpperCase();
      }
    }

    const session = await getExamSession(examCode);

    if (!session) {
      return res.status(404).json({ error: "Phòng thi không tồn tại." });
    }

    return res.status(200).json({
      status: "ok",
      examCode: session.examCode,
      title: session.title,
      durationMinutes: session.durationMinutes,
      totalSubmissions: session.submissions.length,
      submissions: session.submissions
    });
  } catch (err: any) {
    console.error("Error fetching monitoring data on Vercel handler:", err);
    return res.status(500).json({ error: err.message || "Lỗi lấy dữ liệu giám sát" });
  }
}
