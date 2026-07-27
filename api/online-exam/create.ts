import type { VercelRequest, VercelResponse } from "@vercel/node";
import { saveExamSession } from "../_store.js";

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

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    let body = req.body;
    if (typeof body === "string") {
      try { body = JSON.parse(body); } catch (e) {}
    }
    const { title, subject, grade, durationMinutes, antiCheat, questions, customCode } = body || {};

    if (!questions || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ error: "Đề thi phải có ít nhất 1 câu hỏi." });
    }

    let examCode = customCode ? String(customCode).toUpperCase().trim().replace(/[^A-Z0-9_-]/g, "") : "";
    if (!examCode) {
      examCode = "THI-" + Math.floor(100000 + Math.random() * 900000);
    }

    const newSession = {
      examCode,
      title: title || "Bài thi Trực tuyến",
      subject: subject || "Chung",
      grade: grade || "12",
      durationMinutes: durationMinutes ? Number(durationMinutes) : 45,
      antiCheat: {
        lockTab: antiCheat?.lockTab ?? true,
        maxViolations: antiCheat?.maxViolations ?? 3,
        requireFullscreen: antiCheat?.requireFullscreen ?? true,
        blockCopyPaste: antiCheat?.blockCopyPaste ?? true
      },
      createdAt: new Date().toISOString(),
      secretQuestions: questions,
      submissions: []
    };

    await saveExamSession(newSession);

    return res.status(200).json({
      status: "ok",
      examCode,
      durationMinutes: newSession.durationMinutes,
      totalQuestions: questions.length,
      message: "Khởi tạo phòng thi thành công!"
    });
  } catch (err: any) {
    console.error("Error creating online exam:", err);
    return res.status(500).json({ error: err?.message || "Lỗi máy chủ khi tạo phòng thi." });
  }
}
