import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getExamSession, saveExamSession } from "../_store.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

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

    const {
      examCode,
      studentName,
      studentSbd,
      studentClass,
      studentMcqAnswers = {},
      studentTfAnswers = {},
      studentShortAnswers = {},
      timeTakenSeconds = 0,
      violationCount = 0
    } = body || {};

    const session = await getExamSession(examCode);
    if (!session) {
      return res.status(404).json({ error: "Phòng thi không tồn tại hoặc đã bị hủy." });
    }

    let overallScore = 0;
    let maxScore = 0;
    const detailedGrading: any[] = [];

    (session.secretQuestions || []).forEach((q, idx) => {
      const qNum = idx + 1;
      const qType = q.type || (q.tfAnswers ? "tf" : q.shortAnswerKey ? "short" : "mcq");

      if (qType === "mcq") {
        maxScore += 0.25;
        const selected = studentMcqAnswers[q.id];
        const isCorrect = selected !== undefined && selected === q.correctAnswer;
        if (isCorrect) overallScore += 0.25;

        detailedGrading.push({
          questionId: q.id,
          qNum,
          type: "mcq",
          isCorrect,
          earnedScore: isCorrect ? 0.25 : 0,
          studentAns: selected !== undefined ? q.options[selected] || "Chưa chọn" : "Bỏ trống",
          correctAns: q.correctAnswer !== undefined ? q.options[q.correctAnswer] : "Chưa có đáp án"
        });
      } else if (qType === "tf") {
        maxScore += 1.0;
        const studentAnswers = studentTfAnswers[q.id] || [];
        const correctAnswers = q.tfAnswers || [];

        let correctCount = 0;
        for (let i = 0; i < 4; i++) {
          if (studentAnswers[i] !== undefined && studentAnswers[i] === correctAnswers[i]) {
            correctCount++;
          }
        }

        let earned = 0;
        if (correctCount === 1) earned = 0.1;
        else if (correctCount === 2) earned = 0.25;
        else if (correctCount === 3) earned = 0.5;
        else if (correctCount === 4) earned = 1.0;

        overallScore += earned;

        detailedGrading.push({
          questionId: q.id,
          qNum,
          type: "tf",
          correctCount,
          earnedScore: earned,
          studentAns: studentAnswers.map((a: boolean) => (a === true ? "Đúng" : a === false ? "Sai" : "-")),
          correctAns: correctAnswers.map((a: boolean) => (a === true ? "Đúng" : "Sai"))
        });
      } else if (qType === "short") {
        maxScore += 0.25;
        const studentAns = (studentShortAnswers[q.id] || "").trim().toLowerCase();
        const expectedAns = (q.shortAnswerKey || "").trim().toLowerCase();

        const isCorrect = studentAns !== "" && studentAns === expectedAns;
        if (isCorrect) overallScore += 0.25;

        detailedGrading.push({
          questionId: q.id,
          qNum,
          type: "short",
          isCorrect,
          earnedScore: isCorrect ? 0.25 : 0,
          studentAns: studentAns || "Bỏ trống",
          correctAns: expectedAns
        });
      }
    });

    overallScore = Math.round(overallScore * 100) / 100;

    const submission = {
      id: "sub_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      studentName: studentName || "Thí sinh ẩn danh",
      studentSbd: studentSbd || "SBD000",
      studentClass: studentClass || "Tự do",
      overallScore,
      maxScore,
      timeTakenSeconds,
      violationCount,
      submittedAt: new Date().toISOString(),
      detailedGrading
    };

    if (!session.submissions) session.submissions = [];
    session.submissions.unshift(submission);

    await saveExamSession(session);

    return res.status(200).json({
      status: "ok",
      submission
    });
  } catch (err: any) {
    console.error("Error submitting exam:", err);
    return res.status(500).json({ error: err?.message || "Lỗi máy chủ khi nộp bài thi." });
  }
}
