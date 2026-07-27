import { saveExamSession, OnlineExamSession } from "../_store";

export default async function handler(req: any, res: any) {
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
    const { title, subject, grade, durationMinutes, antiCheat, questions, customCode } = req.body || {};

    if (!questions || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ error: "Đề thi phải có ít nhất 1 câu hỏi." });
    }

    const examCode = (customCode || `THI-${Math.floor(100000 + Math.random() * 900000)}`).toUpperCase();

    const session: OnlineExamSession = {
      examCode,
      title: title || "Đề Thi Trực Tuyến",
      subject: subject || "Chưa phân loại",
      grade: grade || "Tự do",
      durationMinutes: Number(durationMinutes) || 45,
      antiCheat: {
        lockTab: antiCheat?.lockTab !== false,
        maxViolations: Number(antiCheat?.maxViolations) || 3,
        requireFullscreen: antiCheat?.requireFullscreen !== false,
        blockCopyPaste: antiCheat?.blockCopyPaste !== false
      },
      createdAt: new Date().toISOString(),
      secretQuestions: questions,
      submissions: []
    };

    await saveExamSession(session);

    return res.status(200).json({
      status: "ok",
      examCode,
      durationMinutes: session.durationMinutes,
      totalQuestions: questions.length,
      message: "Đã khởi tạo phòng thi trực tuyến bảo mật thành công!"
    });
  } catch (err: any) {
    console.error("Error creating online exam on Vercel handler:", err);
    return res.status(500).json({ error: err.message || "Lỗi tạo phòng thi trực tuyến" });
  }
}
