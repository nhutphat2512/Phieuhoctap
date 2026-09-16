import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getExamSession, saveExamSession, saveExamSubmission, saveStudentDraft, getStudentDraft } from "./_store.ts";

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

  try {
    let body = req.body;
    if (typeof body === "string") {
      try { body = JSON.parse(body); } catch (e) {}
    }

    const url = req.url || "";
    let action = ((req.query.action as string) || "").toLowerCase().trim();

    // Tự động phân tích action nếu URL chứa pattern
    if (!action) {
      if (url.includes("server-time")) action = "server-time";
      else if (url.includes("get-draft")) action = "get-draft";
      else if (url.includes("save-draft") || body?.draftData) action = "save-draft";
      else if (url.includes("heartbeat")) action = "heartbeat";
      else if (url.includes("join")) action = "join";
      else if (url.includes("submit") || body?.studentMcqAnswers || body?.studentTfAnswers) action = "submit";
      else if (url.includes("sync")) action = "sync";
      else if (url.includes("monitoring")) action = "monitoring";
      else if (url.includes("get-student-payload")) action = "payload";
      else if (url.includes("create") || (req.method === "POST" && body?.questions)) action = "create";
    }

    // Trích xuất mã bài thi (examCode) từ query hoặc URL pattern
    let examCode = (req.query.examCode || req.query.code || body?.examCode || "") as string;
    if (Array.isArray(examCode)) examCode = examCode[0];
    if (!examCode) {
      const match = url.match(/\/(?:get-student-payload|monitoring)\/([A-Za-z0-9_-]+)/);
      if (match) examCode = match[1];
    }
    examCode = (examCode || "").toUpperCase().trim();

    // =========================================================================
    // 1. ACTION: SERVER-TIME (Đồng bộ thời gian thực cho phòng thi)
    // =========================================================================
    if (action === "server-time") {
      return res.status(200).json({
        status: "ok",
        serverTimestamp: Date.now(),
        iso: new Date().toISOString()
      });
    }

    // =========================================================================
    // 2. ACTION: GET-DRAFT (Tải bản nháp bài thi của thí sinh)
    // =========================================================================
    if (action === "get-draft") {
      const studentIdentifier = String(req.query.studentIdentifier || req.query.studentId || body?.studentIdentifier || "");
      if (!examCode || !studentIdentifier) {
        return res.status(400).json({ error: "Thiếu mã bài thi (examCode) hoặc định danh học sinh (studentIdentifier)." });
      }

      const draft = await getStudentDraft(examCode, studentIdentifier);
      if (!draft) {
        return res.status(404).json({ error: "Không tìm thấy bản nháp của thí sinh." });
      }
      return res.status(200).json({ status: "ok", draft });
    }

    // =========================================================================
    // 3. ACTION: SAVE-DRAFT (Tự động lưu nháp câu trả lời định kỳ)
    // =========================================================================
    if (action === "save-draft") {
      const studentIdentifier = String(body?.studentIdentifier || req.query.studentIdentifier || "");
      const draftData = body?.draftData;

      if (!examCode || !studentIdentifier || !draftData) {
        return res.status(400).json({ error: "Thiếu dữ liệu lưu nháp (examCode, studentIdentifier, draftData)." });
      }

      await saveStudentDraft(examCode, studentIdentifier, draftData);
      return res.status(200).json({ status: "ok", savedAt: new Date().toISOString() });
    }

    // =========================================================================
    // 4. ACTION: MONITORING (Giáo viên giám sát phòng thi thời gian thực)
    // =========================================================================
    if (action === "monitoring") {
      if (!examCode) {
        return res.status(400).json({ error: "Vui lòng cung cấp mã phòng thi (examCode)." });
      }

      const session = await getExamSession(examCode);
      if (!session) {
        return res.status(404).json({ error: `Phòng thi ${examCode} không tồn tại hoặc đã hết hạn.` });
      }

      const reqTeacherId = String(req.query.teacherId || body?.teacherId || req.headers["x-teacher-id"] || "").trim();
      // Bảo mật cách ly dữ liệu: Nếu phiên thi có teacherId và người truy vấn có teacherId nhưng không khớp (và không phải admin), từ chối
      if (reqTeacherId && session.teacherId && session.teacherId !== "teacher_default" && session.teacherId !== "admin" && reqTeacherId !== "admin") {
        if (session.teacherId !== reqTeacherId) {
          return res.status(403).json({ error: "Bạn không có quyền truy cập bảng điểm hoặc phòng thi của giáo viên khác." });
        }
      }

      return res.status(200).json({
        status: "ok",
        examCode: session.examCode,
        teacherId: session.teacherId,
        title: session.title,
        durationMinutes: session.durationMinutes,
        totalSubmissions: session.submissions ? session.submissions.length : 0,
        submissions: session.submissions || []
      });
    }

    // =========================================================================
    // 5. ACTION: PAYLOAD / GET-STUDENT-PAYLOAD (Lấy đề thi cho học sinh - đã ẩn đáp án)
    // =========================================================================
    if (action === "payload" || (req.method === "GET" && examCode && !action)) {
      if (!examCode) {
        return res.status(400).json({ error: "Vui lòng cung cấp mã phòng thi (examCode)." });
      }

      const session = await getExamSession(examCode);
      if (!session) {
        return res.status(404).json({ error: `Phòng thi ${examCode} không tồn tại hoặc đã bị đóng.` });
      }

      const studentQuestions = (session.secretQuestions || []).map((q, idx) => {
        const { correctAnswer, shortAnswerKey, tfAnswers, explanation, ...publicQ } = q;
        return {
          ...publicQ,
          id: q.id || `q_${idx}`,
          options: q.options || []
        };
      });

      return res.status(200).json({
        status: "ok",
        examCode: session.examCode,
        title: session.title,
        subject: session.subject,
        grade: session.grade,
        durationMinutes: session.durationMinutes,
        antiCheat: session.antiCheat,
        totalQuestions: studentQuestions.length,
        questions: studentQuestions
      });
    }

    // =========================================================================
    // 6. ACTION: JOIN (Thí sinh vào phòng thi / Điểm danh thời gian thực)
    // =========================================================================
    if (action === "join") {
      const { studentName, studentSbd, studentClass } = body || {};
      const nameTrim = (studentName || "").toString().trim();

      if (!examCode || !nameTrim) {
        return res.status(400).json({ error: "Thiếu mã phòng thi (examCode) hoặc họ tên thí sinh." });
      }

      const session = await getExamSession(examCode);
      if (!session) {
        return res.status(404).json({ error: "Phòng thi không tồn tại." });
      }

      const sbdTrim = (studentSbd || "").toString().trim();
      const classTrim = (studentClass || "").toString().trim();

      if (!session.submissions) session.submissions = [];
      const existingIndex = session.submissions.findIndex(
        (s: any) =>
          s.studentName.toLowerCase() === nameTrim.toLowerCase() &&
          (sbdTrim ? (s.studentSbd || "").toLowerCase() === sbdTrim.toLowerCase() : true)
      );

      const nowTimeStr = new Date().toLocaleTimeString("vi-VN") + " - " + new Date().toLocaleDateString("vi-VN");

      if (existingIndex >= 0) {
        const existing = session.submissions[existingIndex];
        if (classTrim) existing.studentClass = classTrim;
        if (sbdTrim && (!existing.studentSbd || existing.studentSbd === "Đang thi")) existing.studentSbd = sbdTrim;
        if (!existing.status) {
          existing.status = existing.overallScore !== undefined && existing.overallScore !== null ? "submitted" : "in_progress";
        }
      } else {
        const newCandidate: any = {
          id: `cand_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          studentName: nameTrim,
          studentSbd: sbdTrim || "Đang làm",
          studentClass: classTrim || "",
          status: "in_progress",
          overallScore: null,
          maxScore: 10,
          timeTakenSeconds: 0,
          violationCount: 0,
          joinedAt: nowTimeStr,
          submittedAt: "Đang làm bài...",
          detailedGrading: []
        };
        session.submissions.unshift(newCandidate);
      }

      await saveExamSession(session);
      return res.status(200).json({ status: "ok", message: "Đã cập nhật trạng thái tham gia thi real-time!" });
    }

    // =========================================================================
    // 7. ACTION: HEARTBEAT (Gửi tín hiệu nhịp tim & cập nhật vi phạm)
    // =========================================================================
    if (action === "heartbeat") {
      const { studentName, studentSbd, timeTakenSeconds, violationCount } = body || {};
      const nameTrim = (studentName || "").toString().trim();

      if (!examCode || !nameTrim) {
        return res.status(400).json({ error: "Thiếu thông tin phòng thi hoặc học sinh." });
      }

      const session = await getExamSession(examCode);
      if (!session) return res.status(404).json({ error: "Phòng thi không tồn tại." });

      const sbdTrim = (studentSbd || "").toString().trim();
      const candidate = (session.submissions || []).find(
        (s: any) =>
          s.studentName.toLowerCase() === nameTrim.toLowerCase() &&
          (sbdTrim ? (s.studentSbd || "").toLowerCase() === sbdTrim.toLowerCase() : true)
      );

      if (candidate && candidate.status === "in_progress") {
        if (timeTakenSeconds !== undefined) candidate.timeTakenSeconds = Number(timeTakenSeconds) || 0;
        if (violationCount !== undefined) candidate.violationCount = Number(violationCount) || 0;
        candidate.lastActiveAt = new Date().toLocaleTimeString("vi-VN");
        await saveExamSession(session);
      }

      return res.status(200).json({ status: "ok" });
    }

    // =========================================================================
    // 8. ACTION: SYNC (Đồng bộ toàn bộ dữ liệu phòng thi từ Client lên Cloud)
    // =========================================================================
    if (action === "sync") {
      const { session } = body || {};
      const targetCode = (examCode || session?.examCode || session?.roomCode || "").trim().toUpperCase();
      if (!targetCode || !session) {
        return res.status(400).json({ error: "Thiếu mã phòng thi hoặc dữ liệu phòng thi cần đồng bộ." });
      }

      const fullSession = {
        examCode: targetCode,
        title: session.title || "Đề Thi Trực Tuyến",
        subject: session.subject || "Chung",
        grade: session.grade || "Khác",
        durationMinutes: Number(session.durationMinutes) || 45,
        antiCheat: session.antiCheat || { lockTab: true, maxViolations: 3, requireFullscreen: true, blockCopyPaste: true },
        createdAt: session.createdAt || new Date().toISOString(),
        secretQuestions: session.secretQuestions || session.questions || [],
        submissions: session.submissions || []
      };

      await saveExamSession(fullSession as any);
      return res.status(200).json({ status: "ok", examCode: targetCode, message: "Đã đồng bộ phòng thi lên máy chủ thành công!" });
    }

    // =========================================================================
    // 9. ACTION: SUBMIT (Nộp bài thi & Hệ thống tự động chấm điểm)
    // =========================================================================
    if (action === "submit") {
      const {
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
        return res.status(404).json({ error: "Phòng thi không tồn tại hoặc đã kết thúc." });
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
        status: "submitted",
        overallScore,
        maxScore,
        timeTakenSeconds,
        violationCount,
        submittedAt: new Date().toISOString(),
        detailedGrading
      };

      if (!session.submissions) session.submissions = [];

      const sbdTrim = (studentSbd || "").toString().trim();
      const existingIndex = session.submissions.findIndex(
        (s: any) =>
          s.studentName.toLowerCase() === (studentName || "").toLowerCase().trim() &&
          (sbdTrim ? (s.studentSbd || "").toLowerCase() === sbdTrim.toLowerCase() : true)
      );

      if (existingIndex >= 0) {
        session.submissions[existingIndex] = {
          ...session.submissions[existingIndex],
          ...submission
        };
      } else {
        session.submissions.unshift(submission);
      }

      // Lưu song song: vào sub-collection riêng biệt để tránh race-condition
      // VÀ cập nhật tổng thể vào phiên thi chính trong Firestore
      await Promise.all([
        saveExamSubmission(examCode, submission),
        saveExamSession(session)
      ]);

      return res.status(200).json({
        status: "ok",
        submission
      });
    }

    // =========================================================================
    // 10. ACTION: UNLOCK / REASSIGN (Giáo viên mở khoá cho học sinh bị khoá thi lại)
    // =========================================================================
    if (action === "unlock" || action === "reassign") {
      const { studentSbd, studentName } = body || {};
      if (!examCode || (!studentSbd && !studentName)) {
        return res.status(400).json({ error: "Thiếu mã phòng thi hoặc thông tin học sinh cần mở khoá." });
      }

      const session = await getExamSession(examCode);
      if (!session) return res.status(404).json({ error: "Phòng thi không tồn tại." });

      let found = false;
      if (session.submissions) {
        session.submissions.forEach((s: any) => {
          if (
            (studentSbd && (s.studentSbd || "").trim().toLowerCase() === String(studentSbd).trim().toLowerCase()) ||
            (studentName && (s.studentName || "").trim().toLowerCase() === String(studentName).trim().toLowerCase())
          ) {
            s.status = "in_progress";
            s.violationCount = 0;
            s.isLocked = false;
            found = true;
          }
        });
      }

      if (found) {
        await saveExamSession(session);
      }

      return res.status(200).json({
        status: "ok",
        message: "Đã mở khoá (reassign) thành công cho học sinh tiếp tục làm bài!"
      });
    }

    // =========================================================================
    // 11. ACTION: CREATE (Tạo phòng thi trực tuyến mới)
    // =========================================================================
    if (action === "create" || (req.method === "POST" && body?.questions)) {
      const { title, subject, grade, durationMinutes, antiCheat, questions, customCode, teacherId, teacherEmail } = body || {};

      if (!questions || !Array.isArray(questions) || questions.length === 0) {
        return res.status(400).json({ error: "Đề thi phải có ít nhất 1 câu hỏi." });
      }

      let newCode = customCode ? String(customCode).toUpperCase().trim().replace(/[^A-Z0-9_-]/g, "") : "";
      if (!newCode) {
        newCode = "THI-" + Math.floor(100000 + Math.random() * 900000);
      }

      const resolvedTeacherId = String(teacherId || req.headers["x-teacher-id"] || "teacher_default").trim();
      const resolvedTeacherEmail = String(teacherEmail || req.headers["x-teacher-email"] || "").trim();

      const newSession: any = {
        examCode: newCode,
        teacherId: resolvedTeacherId,
        teacherEmail: resolvedTeacherEmail,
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

      // Đảm bảo await ghi hoàn tất vào Firestore trước khi phản hồi
      await saveExamSession(newSession);

      return res.status(200).json({
        status: "ok",
        examCode: newCode,
        teacherId: resolvedTeacherId,
        durationMinutes: newSession.durationMinutes,
        totalQuestions: questions.length,
        message: "Khởi tạo phòng thi thành công!"
      });
    }

    return res.status(400).json({ error: `Hành động không hợp lệ hoặc thiếu tham số: action=${action || "chưa xác định"}` });
  } catch (err: any) {
    console.error("Exam API Error:", err);
    return res.status(500).json({ error: err?.message || "Lỗi máy chủ phòng thi trực tuyến." });
  }
}
