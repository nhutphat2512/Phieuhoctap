import { getExamSession, saveExamSession } from "../_store";

export default async function handler(req: any, res: any) {
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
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
      examCode,
      studentName,
      studentSbd,
      studentClass,
      studentMcqAnswers = {},
      studentTfAnswers = {},
      studentShortAnswers = {},
      timeTakenSeconds = 0,
      violationCount = 0
    } = req.body || {};

    const session = await getExamSession(examCode);
    if (!session) {
      return res.status(404).json({ error: "Phòng thi không tồn tại hoặc đã kết thúc." });
    }

    if (!studentName || !studentName.trim()) {
      return res.status(400).json({ error: "Vui lòng nhập Họ và Tên học sinh." });
    }

    let totalEarnedPoints = 0;
    const totalQuestions = session.secretQuestions.length;
    const pointsPerQuestion = 10 / Math.max(1, totalQuestions);

    const detailedGrading = session.secretQuestions.map((q, idx) => {
      const qType = q.type || "mcq";
      let isCorrect = false;
      let studentAnsText = "";
      let correctAnsText = "";

      if (qType === "true_false") {
        const userList = studentTfAnswers[idx] || [];
        const correctList = q.tfAnswers || [true, false, true, false];
        let correctSubCount = 0;
        (q.options || []).forEach((_, optIdx) => {
          if (userList[optIdx] === correctList[optIdx]) {
            correctSubCount++;
          }
        });
        const ratio = correctSubCount / Math.max(1, q.options.length);
        if (ratio === 1) isCorrect = true;
        totalEarnedPoints += pointsPerQuestion * ratio;
        studentAnsText = `Đã chọn: ${userList.map((v: boolean) => (v ? "ĐÚNG" : "SAI")).join(", ")}`;
        correctAnsText = `Đáp án chuẩn: ${correctList.map((v: boolean) => (v ? "ĐÚNG" : "SAI")).join(", ")}`;
      } else if (qType === "short_answer") {
        const userVal = String(studentShortAnswers[idx] || "").trim().toLowerCase();
        const targetKey = String(q.shortAnswerKey || "").trim().toLowerCase();
        isCorrect = userVal === targetKey && userVal !== "";
        if (isCorrect) totalEarnedPoints += pointsPerQuestion;
        studentAnsText = userVal || "(Bỏ trống)";
        correctAnsText = targetKey || "(Không có)";
      } else {
        // MCQ
        const selectedOptIdx = studentMcqAnswers[idx];
        isCorrect = selectedOptIdx === q.correctAnswer;
        if (isCorrect) totalEarnedPoints += pointsPerQuestion;

        const letters = ["A", "B", "C", "D"];
        studentAnsText = selectedOptIdx !== undefined ? `${letters[selectedOptIdx]}. ${q.options[selectedOptIdx] || ""}` : "(Bỏ trống)";
        correctAnsText = q.correctAnswer !== undefined ? `${letters[q.correctAnswer]}. ${q.options[q.correctAnswer] || ""}` : "A";
      }

      return {
        questionNo: `Câu ${idx + 1}`,
        questionText: q.question,
        studentAnswer: studentAnsText,
        correctAnswer: correctAnsText,
        isCorrect,
        explanation: q.explanation || "Không có giải thích chi tiết."
      };
    });

    const overallScore = Math.min(10, Math.max(0, Math.round(totalEarnedPoints * 10) / 10));

    const submissionRecord = {
      id: `sub_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      studentName: studentName.trim(),
      studentSbd: (studentSbd || "Chưa có").trim(),
      studentClass: (studentClass || "").trim(),
      overallScore,
      maxScore: 10,
      timeTakenSeconds: Number(timeTakenSeconds) || 0,
      violationCount: Number(violationCount) || 0,
      submittedAt: new Date().toLocaleTimeString("vi-VN") + " - " + new Date().toLocaleDateString("vi-VN"),
      detailedGrading
    };

    session.submissions.unshift(submissionRecord);
    await saveExamSession(session);

    return res.status(200).json({
      status: "ok",
      studentName: submissionRecord.studentName,
      overallScore,
      maxScore: 10,
      timeTakenSeconds: submissionRecord.timeTakenSeconds,
      violationCount: submissionRecord.violationCount,
      detailedGrading,
      message: "Nộp bài thành công! Kết quả đã được ghi nhận."
    });
  } catch (err: any) {
    console.error("Error submitting online exam on Vercel handler:", err);
    return res.status(500).json({ error: err.message || "Lỗi khi xử lý nộp bài thi" });
  }
}
