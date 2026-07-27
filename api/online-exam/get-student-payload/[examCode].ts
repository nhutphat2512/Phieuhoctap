import { getExamSession } from "../../_store";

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
      examCode = parts[parts.length - 1].toUpperCase();
    }

    const session = await getExamSession(examCode);

    if (!session) {
      return res.status(404).json({ error: `Phòng thi có mã "${examCode}" không tồn tại hoặc đã bị khóa.` });
    }

    // SECURITY GUARANTEE: Strip correct answers and explanations before returning to student browser
    const sanitizedQuestions = session.secretQuestions.map((q, idx) => ({
      id: q.id || `q_${idx}`,
      question: q.question,
      type: q.type || "mcq",
      options: q.options || []
    }));

    return res.status(200).json({
      status: "ok",
      examCode: session.examCode,
      title: session.title,
      subject: session.subject,
      grade: session.grade,
      durationMinutes: session.durationMinutes,
      antiCheat: session.antiCheat,
      totalQuestions: sanitizedQuestions.length,
      questions: sanitizedQuestions
    });
  } catch (err: any) {
    console.error("Error getting student payload on Vercel handler:", err);
    return res.status(500).json({ error: err.message || "Lỗi lấy dữ liệu đề thi" });
  }
}
