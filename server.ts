import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { PayOS } from "@payos/node";
import crypto from "crypto";
import { GoogleGenAI, Type } from "@google/genai";
import mammoth from "mammoth";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { saveExamSession, getExamSession, saveStudentDraft, getStudentDraft } from "./src/server/_store";
import { generateSecure6DigitOtp, checkRateLimit, recordOtpSend, verifyOtpCode } from "./src/server/otpService";
import { sendOtpVerificationEmail } from "./src/server/mailSender";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // 🛡️ TRUST PROXY: Configured for Cloud Run & Nginx reverse proxy
  app.set("trust proxy", 1);

  // 🛡️ SECURITY HEADERS: Helmet protection (configured to not conflict with Vite SPA / iframe preview)
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" }
    })
  );

  // 🌐 CORS: Cho phép domain production / custom (như phieuhoctap.online) truy cập các API backend
  app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With, Accept");
    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }
    next();
  });

  // 🛡️ RATE LIMITING: Calibrated for seamless dev/preview and security
  const globalApiLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 1000, // relaxed for preview & background sync operations
    standardHeaders: true,
    legacyHeaders: false,
    validate: { trustProxy: false, xForwardedForHeader: false, forwardedHeader: false },
    message: { error: "Bạn đã gửi quá nhiều yêu cầu đến hệ thống. Vui lòng chờ giây lát và thử lại." }
  });

  const aiApiLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 60, // 60 AI generation requests per minute
    standardHeaders: true,
    legacyHeaders: false,
    validate: { trustProxy: false, xForwardedForHeader: false, forwardedHeader: false },
    message: { error: "Hệ thống AI đang nhận nhiều yêu cầu. Vui lòng thử lại sau giây lát." }
  });

  const joinExamLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 120, // 120 room code lookups / minute
    standardHeaders: true,
    legacyHeaders: false,
    validate: { trustProxy: false, xForwardedForHeader: false, forwardedHeader: false },
    message: { error: "Bạn đã thử nhập mã phòng quá nhiều lần. Vui lòng đợi 1 phút trước khi thử lại." }
  });

  // Apply rate limiter to all API endpoints
  app.use("/api/", globalApiLimiter);
  app.use("/api/generate-questions", aiApiLimiter);
  app.use("/api/parse-exam", aiApiLimiter);
  app.use("/api/parse-student-list", aiApiLimiter);
  app.use("/api/polish-announcement", aiApiLimiter);
  app.use("/api/online-exam/join", joinExamLimiter);

  // JSON and urlencoded body parsers with calibrated limits to support high-res exam scans/photos
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ extended: true, limit: "50mb" }));

  // Ensure body parsing errors always return proper JSON instead of HTML
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err && (err.type === "entity.too.large" || err.status === 413)) {
      return res.status(413).json({ error: "Dung lượng tệp/ảnh quá lớn (>50MB). Vui lòng chọn tệp dung lượng nhẹ hơn." });
    }
    if (err instanceof SyntaxError && "body" in err) {
      return res.status(400).json({ error: "Dữ liệu JSON gửi lên không hợp lệ." });
    }
    next(err);
  });

  // API Route: Unified /api/create-payment used by useStore()
  app.post("/api/create-payment", async (req, res) => {
    const { orderPayload, orderCode, emailPayload } = req.body;

    const clientId = process.env.PAYOS_CLIENT_ID || req.body.payosClientId || '1fa23c2b-5636-45ef-a2d6-f864b528ccfa';
    const apiKey = process.env.PAYOS_API_KEY || req.body.payosApiKey || 'e6551c84-5dcf-40ab-b8c4-98f8ddcc7a87';
    const checksumKey = process.env.PAYOS_CHECKSUM_KEY || req.body.payosChecksumKey || 'e37b9738a0aa61c14a984f272e87174c738f034f80acf990b691d62477977016';

    try {
      // 🚀 Luồng 1: TẠO ĐƠN THANH TOÁN
      if (orderPayload) {
        if (orderPayload.description) {
          orderPayload.description = orderPayload.description
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd').replace(/Đ/g, 'D')
            .replace(/[^a-zA-Z0-9 ]/g, '')
            .slice(0, 25);
        }

        const sortedKeys = Object.keys(orderPayload).sort();
        const signString = sortedKeys.map(key => `${key}=${orderPayload[key]}`).join('&');
        const signature = crypto.createHmac('sha256', checksumKey).update(signString).digest('hex');

        const finalPayload = { ...orderPayload, signature };

        const response = await fetch('https://api-merchant.payos.vn/v2/payment-requests', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-client-id': clientId,
            'x-api-key': apiKey
          },
          body: JSON.stringify(finalPayload)
        });
        const data = await response.json();
        return res.status(response.status).json(data);
      }

      // 🚀 Luồng 2: KIỂM TRA TRẠNG THÁI TRẢ VỀ ĐỂ UP VIP + BẮN MAIL BẢO MẬT TỪ SERVER
      if (orderCode) {
        const response = await fetch(`https://api-merchant.payos.vn/v2/payment-requests/${orderCode}`, {
          method: 'GET',
          headers: {
            'x-client-id': clientId,
            'x-api-key': apiKey
          }
        });
        const data = await response.json();

        // NẾU TRẠNG THÁI LÀ PAID -> KÍCH HOẠT BẮN MAIL QUA REST API TỪ SERVER
        if (data && data.data && data.data.status === 'PAID' && emailPayload) {
          try {
            await fetch('https://api.emailjs.com/api/v1.0/email/send', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                service_id: process.env.EMAILJS_SERVICE_ID || 'service_5mu2gfm',
                template_id: process.env.EMAILJS_TEMPLATE_ID || 'template_ed7lam3',
                user_id: process.env.EMAILJS_PUBLIC_KEY || 'O8Ky1P7kGCTgJqN1X',
                accessToken: process.env.EMAILJS_PRIVATE_KEY || 'AwrxqFTHC7gv5ntpZ4L56',
                template_params: {
                  user_name: emailPayload.customerName,
                  to_name: emailPayload.customerName,
                  username: emailPayload.customerName,
                  recipient_name: emailPayload.customerName,
                  to_email: emailPayload.customerEmail,
                  email: emailPayload.customerEmail,
                  user_email: emailPayload.customerEmail,
                  message: `Tài khoản của bạn đã được kích hoạt thành công tính năng Premium VIP!`,
                  expiry_date: new Date(emailPayload.expiresAtStr).toLocaleDateString('vi-VN')
                }
              })
            });
            console.log("Backend triggered EmailJS securely.");
          } catch (mailErr) {
            console.error("Lỗi gửi mail từ server nền:", mailErr);
          }
        }

        return res.status(response.status).json(data);
      }

      return res.status(400).json({ error: 'Tham số không hợp lệ' });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  });

  // =========================================================================
  // 🛡️ SECURE 0-COST EMAIL OTP & ANTI-SPAM AUTHENTICATION ENGINE
  // =========================================================================
  app.post("/api/auth/send-otp", async (req, res) => {
    try {
      const { email, name, purpose } = req.body;
      const normalizedEmail = (email || '').trim().toLowerCase();
      const validPurposes = ['register', 'forgot_password'];

      if (!normalizedEmail || !normalizedEmail.includes('@') || !normalizedEmail.includes('.')) {
        return res.status(400).json({ error: "Địa chỉ Email không hợp lệ." });
      }

      if (!purpose || !validPurposes.includes(purpose)) {
        return res.status(400).json({ error: "Mục đích xác thực không hợp lệ." });
      }

      // Check anti-spam rate limiter
      const limitCheck = checkRateLimit(normalizedEmail);
      if (!limitCheck.allowed) {
        return res.status(429).json({ 
          error: limitCheck.message || "Bạn đã yêu cầu gửi mã quá nhanh.",
          waitSeconds: limitCheck.waitSeconds
        });
      }

      // Generate cryptographically secure 6-digit OTP
      const otpCode = generateSecure6DigitOtp();

      // Record in memory store with 5-minute expiry & max 5 tries
      recordOtpSend(normalizedEmail, otpCode, purpose);

      // Trigger high-deliverability email dispatch
      const sendResult = await sendOtpVerificationEmail({
        toEmail: normalizedEmail,
        recipientName: (name || '').trim() || 'Thầy/Cô',
        otpCode,
        purpose
      });

      console.log(`[AUTH-OTP] Generated and sent OTP for ${normalizedEmail} (purpose: ${purpose})`);

      return res.json({ 
        status: "ok", 
        message: "Mã OTP xác thực gồm 6 chữ số đã được gửi đến email của bạn. Vui lòng kiểm tra hộp thư đến (hoặc thư rác).",
        cooldownSeconds: 60,
        expiresInMinutes: 5
      });
    } catch (error: any) {
      console.error("[AUTH-OTP] Error in /api/auth/send-otp:", error);
      return res.status(500).json({ error: "Lỗi hệ thống khi gửi mã xác thực. Vui lòng thử lại sau." });
    }
  });

  app.post("/api/auth/verify-otp", async (req, res) => {
    try {
      const { email, code, purpose } = req.body;
      const normalizedEmail = (email || '').trim().toLowerCase();
      const cleanCode = (code || '').trim();

      if (!normalizedEmail || !cleanCode) {
        return res.status(400).json({ error: "Vui lòng cung cấp đầy đủ email và mã OTP." });
      }

      const verifyResult = verifyOtpCode(normalizedEmail, cleanCode, purpose);

      if (!verifyResult.success) {
        return res.status(400).json({ 
          error: verifyResult.message,
          remainingAttempts: verifyResult.remainingAttempts 
        });
      }

      return res.json({ 
        status: "ok", 
        message: "Xác thực mã OTP thành công!",
        verified: true 
      });
    } catch (error: any) {
      console.error("[AUTH-OTP] Error in /api/auth/verify-otp:", error);
      return res.status(500).json({ error: "Lỗi xác minh mã OTP." });
    }
  });

  // API Route: Create PayOS payment link (legacy, redundant fallback)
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

  // =========================================================================
  // ONLINE EXAM SYSTEM & ANTI-CHEAT ENGINE ENDPOINTS (Delegated to Persistent Store)
  // =========================================================================
  app.post("/api/online-exam/sync", async (req, res) => {
    try {
      const { session, examCode } = req.body;
      const targetCode = (examCode || session?.examCode || session?.roomCode || "").trim().toUpperCase();
      if (!targetCode || !session) {
        return res.status(400).json({ error: "Thiếu mã phòng thi hoặc dữ liệu phòng thi." });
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
      res.json({ status: "ok", examCode: targetCode, message: "Đã đồng bộ phòng thi lên máy chủ thành công!" });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Lỗi đồng bộ phòng thi" });
    }
  });

  app.post("/api/online-exam/create", async (req, res) => {
    try {
      const { title, subject, grade, durationMinutes, antiCheat, questions, customCode } = req.body;

      const safeQuestions = Array.isArray(questions) ? questions : [];

      const rawCode = (customCode && String(customCode).trim())
        ? String(customCode).trim()
        : `THI-${Math.floor(100000 + Math.random() * 900000)}`;
      const examCode = rawCode.toUpperCase().replace(/[^A-Z0-9_-]/g, "") || `THI-${Math.floor(100000 + Math.random() * 900000)}`;

      const session = {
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
        secretQuestions: safeQuestions,
        submissions: []
      };

      await saveExamSession(session);

      res.json({
        status: "ok",
        examCode,
        durationMinutes: Number(durationMinutes) || 45,
        totalQuestions: safeQuestions.length,
        message: "Đã khởi tạo phòng thi trực tuyến bảo mật thành công!"
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Lỗi tạo phòng thi trực tuyến" });
    }
  });

  app.get("/api/online-exam/get-student-payload/:examCode", async (req, res) => {
    try {
      const examCode = (req.params.examCode || "").toUpperCase();
      const session = await getExamSession(examCode);

      if (!session) {
        return res.status(404).json({ error: `Phòng thi có mã "${examCode}" không tồn tại hoặc đã bị khóa.` });
      }

      const sanitizedQuestions = session.secretQuestions.map((q, idx) => ({
        id: q.id || `q_${idx}`,
        question: q.question,
        type: q.type || "mcq",
        options: q.options || []
      }));

      res.json({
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
      res.status(500).json({ error: err.message || "Lỗi lấy dữ liệu đề thi" });
    }
  });

  // API Route: Register candidate join / presence in real-time
  app.post("/api/online-exam/join", async (req, res) => {
    try {
      const { examCode, studentName, studentSbd, studentClass } = req.body;
      const code = (examCode || "").toString().trim().toUpperCase();
      const nameTrim = (studentName || "").toString().trim();

      if (!code || !nameTrim) {
        return res.status(400).json({ error: "Thiếu mã phòng thi hoặc họ tên học sinh." });
      }

      const session = await getExamSession(code);
      if (!session) {
        return res.status(404).json({ error: "Phòng thi không tồn tại." });
      }

      const sbdTrim = (studentSbd || "").toString().trim();
      const classTrim = (studentClass || "").toString().trim();

      // Check if student already exists in submissions array
      let existingIndex = session.submissions.findIndex(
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
      res.json({ status: "ok", message: "Đã cập nhật trạng thái tham gia thi real-time!" });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Lỗi cập nhật học sinh tham gia phòng thi" });
    }
  });

  // API Route: Candidate Heartbeat / Live Progress updates
  app.post("/api/online-exam/heartbeat", async (req, res) => {
    try {
      const { examCode, studentName, studentSbd, timeTakenSeconds, violationCount } = req.body;
      const code = (examCode || "").toString().trim().toUpperCase();
      const nameTrim = (studentName || "").toString().trim();

      if (!code || !nameTrim) {
        return res.status(400).json({ error: "Thiếu tham số bắt buộc." });
      }

      const session = await getExamSession(code);
      if (!session) return res.status(404).json({ error: "Phòng thi không tồn tại." });

      const sbdTrim = (studentSbd || "").toString().trim();
      const candidate = session.submissions.find(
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

      res.json({ status: "ok" });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Lỗi heartbeat" });
    }
  });

  app.post("/api/online-exam/submit", async (req, res) => {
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
      } = req.body;

      const session = await getExamSession(examCode?.toUpperCase());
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
          const rawSelected = studentMcqAnswers[idx] !== undefined ? studentMcqAnswers[idx] : studentMcqAnswers[q.id];
          const selectedOptIdx = rawSelected !== undefined && rawSelected !== null ? Number(rawSelected) : undefined;
          const correctOptIdx = q.correctAnswer !== undefined && q.correctAnswer !== null ? Number(q.correctAnswer) : undefined;

          isCorrect = selectedOptIdx !== undefined && !isNaN(selectedOptIdx) && correctOptIdx !== undefined && !isNaN(correctOptIdx) && selectedOptIdx === correctOptIdx;
          if (isCorrect) totalEarnedPoints += pointsPerQuestion;

          const letters = ["A", "B", "C", "D", "E", "F"];
          studentAnsText = selectedOptIdx !== undefined && !isNaN(selectedOptIdx) ? `${letters[selectedOptIdx] || selectedOptIdx}. ${q.options?.[selectedOptIdx] || ""}` : "(Bỏ trống)";
          correctAnsText = correctOptIdx !== undefined && !isNaN(correctOptIdx) ? `${letters[correctOptIdx] || correctOptIdx}. ${q.options?.[correctOptIdx] || ""}` : "(Chưa có đáp án)";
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
      const sNameTrim = studentName.trim();
      const sSbdTrim = (studentSbd || "Chưa có").trim();

      const existingIndex = session.submissions.findIndex(
        (s: any) =>
          s.studentName.toLowerCase() === sNameTrim.toLowerCase() &&
          (sSbdTrim && sSbdTrim !== "Chưa có" ? (s.studentSbd || "").toLowerCase() === sSbdTrim.toLowerCase() : true)
      );

      const submittedAtStr = new Date().toLocaleTimeString("vi-VN") + " - " + new Date().toLocaleDateString("vi-VN");

      let submissionRecord: any;
      if (existingIndex >= 0) {
        submissionRecord = session.submissions[existingIndex];
        submissionRecord.status = "submitted";
        submissionRecord.overallScore = overallScore;
        submissionRecord.maxScore = 10;
        submissionRecord.timeTakenSeconds = Number(timeTakenSeconds) || 0;
        submissionRecord.violationCount = Number(violationCount) || 0;
        submissionRecord.submittedAt = submittedAtStr;
        submissionRecord.detailedGrading = detailedGrading;
        if (studentClass) submissionRecord.studentClass = studentClass.trim();
      } else {
        submissionRecord = {
          id: `sub_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          studentName: sNameTrim,
          studentSbd: sSbdTrim,
          studentClass: (studentClass || "").trim(),
          status: "submitted",
          overallScore,
          maxScore: 10,
          timeTakenSeconds: Number(timeTakenSeconds) || 0,
          violationCount: Number(violationCount) || 0,
          submittedAt: submittedAtStr,
          detailedGrading
        };
        session.submissions.unshift(submissionRecord);
      }

      await saveExamSession(session);

      res.json({
        status: "ok",
        submission: submissionRecord,
        studentName: submissionRecord.studentName,
        overallScore,
        maxScore: 10,
        timeTakenSeconds: submissionRecord.timeTakenSeconds,
        violationCount: submissionRecord.violationCount,
        detailedGrading,
        message: "Nộp bài thành công! Kết quả đã được ghi nhận."
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Lỗi khi xử lý nộp bài thi" });
    }
  });

  // Get Authoritative Server Timestamp for Anti-Cheat Timer Synchronization
  app.get("/api/online-exam/server-time", (_req, res) => {
    res.json({
      status: "ok",
      serverTimestamp: Date.now(),
      iso: new Date().toISOString()
    });
  });

  // Auto-Save Draft Progress Endpoint
  app.post("/api/online-exam/save-draft", async (req, res) => {
    try {
      const { examCode, studentIdentifier, draftData } = req.body;
      if (!examCode || !studentIdentifier || !draftData) {
        return res.status(400).json({ error: "Thiếu dữ liệu tự động lưu (examCode, studentIdentifier, draftData)." });
      }

      await saveStudentDraft(examCode, studentIdentifier, draftData);
      res.json({ status: "ok", savedAt: new Date().toISOString() });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Lỗi lưu bản nháp bài thi" });
    }
  });

  // Get Saved Draft Progress Endpoint
  app.get("/api/online-exam/get-draft", async (req, res) => {
    try {
      const examCode = String(req.query.examCode || "").toUpperCase();
      const studentIdentifier = String(req.query.studentIdentifier || "");
      if (!examCode || !studentIdentifier) {
        return res.status(400).json({ error: "Thiếu tham số mã bài thi hoặc ID học sinh." });
      }

      const draft = await getStudentDraft(examCode, studentIdentifier);
      if (!draft) {
        return res.status(404).json({ error: "Không tìm thấy bản nháp." });
      }

      res.json({ status: "ok", draft });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Lỗi tải bản nháp bài thi" });
    }
  });

  app.get("/api/online-exam/monitoring/:examCode", async (req, res) => {
    try {
      const examCode = (req.params.examCode || "").toUpperCase();
      const session = await getExamSession(examCode);

      if (!session) {
        return res.status(404).json({ error: "Phòng thi không tồn tại." });
      }

      res.json({
        status: "ok",
        examCode: session.examCode,
        title: session.title,
        durationMinutes: session.durationMinutes,
        totalSubmissions: session.submissions.length,
        submissions: session.submissions
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Lỗi lấy dữ liệu giám sát phòng thi" });
    }
  });

  // API Route: Parse student list from documents (PDF, Word, TXT, CSV) using Gemini AI
  app.post("/api/parse-student-list", async (req, res) => {
    const { fileBase64, mimeType, fileName, rawText } = req.body;

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(400).json({
          error: "Chức năng phân tích tài liệu bằng AI yêu cầu cấu hình GEMINI_API_KEY trong mục Cài đặt hệ thống (Secrets)."
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      let contents: any[] = [];

      // If it is a Word document, extract raw text first using mammoth
      if (fileBase64 && mimeType && mimeType.includes("officedocument.wordprocessingml")) {
        try {
          const buffer = Buffer.from(fileBase64, "base64");
          const extractionResult = await mammoth.extractRawText({ buffer });
          const extractedText = extractionResult.value;
          
          if (!extractedText.trim()) {
            return res.status(400).json({ error: "Không tìm thấy nội dung văn bản nào trong tệp Word này." });
          }

          contents.push({
            text: `Bạn là trợ lý giáo vụ đắc lực. Hãy phân tích nội dung văn bản được trích xuất từ tệp Microsoft Word dưới đây để tìm danh sách lớp và danh sách học sinh. 
Trích xuất toàn bộ tên học sinh (chuẩn hóa viết hoa chuẩn tiếng Việt), số điện thoại phụ huynh liên hệ (nếu có, chỉ lấy các chữ số), và tên lớp học (nếu có, ví dụ "Lớp 9A").

Nội dung tệp Word:
---
${extractedText}
---`
          });
        } catch (docxErr: any) {
          console.error("Lỗi khi đọc tệp Word bằng mammoth:", docxErr);
          return res.status(500).json({ error: `Lỗi xử lý tệp Word: ${docxErr.message || docxErr}` });
        }
      } 
      // If it is a PDF file, send it directly to Gemini as inlineData since Gemini natively parses PDF documents
      else if (fileBase64 && mimeType && mimeType === "application/pdf") {
        contents.push({
          inlineData: {
            mimeType: "application/pdf",
            data: fileBase64
          }
        });
        contents.push({
          text: "Bạn là một trợ lý giáo vụ thông thái. Hãy đọc tài liệu PDF đính kèm (là danh sách lớp, danh sách học sinh) và trích xuất danh sách học sinh. Hãy tìm kiếm toàn bộ tên học sinh có trong tài liệu, số điện thoại phụ huynh liên lạc (nếu có, chỉ lấy số liên tiếp), và tên lớp học chính nếu được đề cập đến."
        });
      } 
      // Fallback for TXT, CSV, or raw input
      else if (rawText) {
        contents.push({
          text: `Bạn là trợ lý giáo vụ thông thái. Hãy phân tích đoạn văn bản chứa danh sách học sinh dưới đây và trích xuất danh sách học sinh. 
Chuẩn hóa viết hoa chuẩn tiếng Việt tên học sinh, trích xuất số điện thoại phụ huynh liên hệ nếu có (chỉ lấy số liên tiếp), và xác định tên lớp học chính nếu đề cập đến.

Nội dung văn bản cần phân tích:
---
${rawText}
---`
        });
      } else {
        return res.status(400).json({ error: "Tham số đầu vào không đầy đủ hoặc định dạng tệp không được hỗ trợ. Vui lòng tải lên tệp PDF, Word (docx), TXT, hoặc CSV." });
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: contents,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              className: {
                type: Type.STRING,
                description: "Tên lớp học được tìm thấy trong tài liệu (ví dụ: 'Toán 9A', 'Lớp Lý 12'). Nếu không tìm thấy hoặc có nhiều lớp khác nhau, hãy để trống hoặc xác định lớp chính."
              },
              students: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: {
                      type: Type.STRING,
                      description: "Họ và tên đầy đủ của học sinh. Viết hoa chuẩn tiếng Việt (ví dụ: 'Nguyễn Văn An')."
                    },
                    phone: {
                      type: Type.STRING,
                      description: "Số điện thoại của phụ huynh học sinh này nếu được tìm thấy trong tài liệu. Chỉ lấy chuỗi số liền nhau (ví dụ: '0912345678'). Nếu không tìm thấy, để trống."
                    }
                  },
                  required: ["name"]
                }
              }
            },
            required: ["students"]
          }
        }
      });

      const parsedResult = JSON.parse(response.text || "{}");
      res.json({ status: "success", data: parsedResult });

    } catch (error: any) {
      console.error("Lỗi khi phân tích danh sách học sinh bằng Gemini:", error);
      res.status(500).json({ error: error.message || "Không thể phân tích tài liệu học tập." });
    }
  });

  // API Route: AI Quét - Soạn & Trích xuất Đề Thi Siêu Tốc (OCR & Exam Parser - Hỗ trợ nhiều ảnh/tệp lên tới 5 tệp)
  app.get("/api/parse-exam", (req, res) => {
    res.json({
      status: "ok",
      endpoint: "/api/parse-exam",
      geminiConfigured: !!process.env.GEMINI_API_KEY,
      message: "Dịch vụ AI Quét & Soạn Đề Thi đang hoạt động bình thường."
    });
  });

  app.post("/api/parse-exam", async (req, res) => {
    const { files, fileBase64, mimeType, fileName, rawText, promptCustom } = req.body;

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(400).json({
          error: "Chức năng AI Soạn & Quét Đề Thi yêu cầu cấu hình GEMINI_API_KEY trong mục Cài đặt hệ thống (Secrets)."
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      // Chuẩn hóa danh sách tệp đính kèm (hỗ trợ mảng files tối đa 5 tệp hoặc truyền đơn lẻ)
      let inputFiles: Array<{ fileBase64: string; mimeType: string; fileName?: string }> = [];
      if (Array.isArray(files) && files.length > 0) {
        inputFiles = files.slice(0, 5);
      } else if (fileBase64 && mimeType) {
        inputFiles = [{ fileBase64, mimeType, fileName }];
      }

      let contents: any[] = [];
      let docxExtractedTexts: string[] = [];
      let totalImageCount = 0;

      if (inputFiles.length > 0) {
        for (let i = 0; i < inputFiles.length; i++) {
          const item = inputFiles[i];
          if (!item.fileBase64 || !item.mimeType) continue;

          // Ảnh chụp / Scan đề thi (JPG, PNG, WEBP, HEIC...)
          if (item.mimeType.startsWith("image/")) {
            totalImageCount++;
            contents.push({
              inlineData: {
                mimeType: item.mimeType,
                data: item.fileBase64
              }
            });
          }
          // Tệp tài liệu PDF
          else if (item.mimeType === "application/pdf") {
            contents.push({
              inlineData: {
                mimeType: "application/pdf",
                data: item.fileBase64
              }
            });
          }
          // Tệp Word (.docx)
          else if (item.mimeType.includes("officedocument.wordprocessingml")) {
            try {
              const buffer = Buffer.from(item.fileBase64, "base64");
              const extractionResult = await mammoth.extractRawText({ buffer });
              const extractedText = extractionResult.value;
              if (extractedText && extractedText.trim()) {
                docxExtractedTexts.push(`[Nội dung tệp Word ${item.fileName || `Tệp ${i + 1}`}]:\n${extractedText.trim()}`);
              }
            } catch (docxErr: any) {
              console.warn("Lỗi đọc tệp docx:", docxErr);
            }
          }
          // Tệp văn bản thuần (.txt)
          else if (item.mimeType.startsWith("text/") || item.mimeType === "text/plain") {
            try {
              const decodedText = Buffer.from(item.fileBase64, "base64").toString("utf-8");
              if (decodedText.trim()) {
                docxExtractedTexts.push(`[Nội dung tệp Text ${item.fileName || `Tệp ${i + 1}`}]:\n${decodedText.trim()}`);
              }
            } catch (txtErr) {
              console.warn("Lỗi đọc tệp txt:", txtErr);
            }
          }
        }
      }

      const promptInstruction = `Bạn là Chuyên gia Khảo thí và Trợ lý AI Soạn Đề Thi thông minh hàng đầu.
Nhiệm vụ của bạn là đọc và phân tích toàn bộ ${inputFiles.length > 0 ? `${inputFiles.length} hình ảnh / tệp tài liệu đề thi đính kèm (theo đúng thứ tự các trang)` : "nội dung văn bản được cung cấp"}.

HÃY THỰC HIỆN CÁC BƯỚC SAU:
1. Nhận diện ký tự quang học (Multimodal OCR) cực kỳ chuẩn xác từ các trang ảnh / tệp đề thi (bao gồm công thức Toán học, Vật Lý, Hóa Học, bảng biểu, hình vẽ mô tả hoặc chữ viết in/viết tay).
2. Trích xuất toàn bộ câu hỏi trắc nghiệm hoặc tự luận từ TẤT CẢ CÁC TRANG/HÌNH ẢNH theo đúng thứ tự logic xuyên suốt toàn bộ đề thi (không bỏ sót bất kỳ câu hỏi nào).
3. Chuẩn hóa mỗi câu hỏi thành cấu trúc trắc nghiệm 4 lựa chọn rõ ràng:
   - options: mảng 4 phương án [A, B, C, D]
   - correctAnswer: chỉ số đáp án đúng: 0 tương ứng A, 1 tương ứng B, 2 tương ứng C, 3 tương ứng D
   - explanation: Lời giải ngắn gọn 1-2 câu giải thích đáp án đúng (không viết quá dài dòng để phản hồi siêu nhanh)
   - difficulty: mức độ nhận thức: Easy (Nhận biết), Medium (Thông hiểu), Hard (Vận dụng cao)
4. Xác định tiêu đề đề thi chuẩn, môn học, khối lớp và thời lượng thi dự kiến (phút).
${docxExtractedTexts.length > 0 ? `\n--- VĂN BẢN TRÍCH XUẤT TỪ TỆP ĐÍNH KÈM ---\n${docxExtractedTexts.join("\n\n")}\n--- HẾT VĂN BẢN ĐÍNH KÈM ---` : ""}
${rawText ? `\n--- VĂN BẢN / ĐỀ THI DO NGƯỜI DÙNG CUNG CẤP ---\n${rawText}\n--- HẾT ---` : ""}
${promptCustom ? `\nYêu cầu bổ sung đặc biệt của giáo viên: ${promptCustom}` : ""}`;

      contents.push({ text: promptInstruction });

      if (contents.length === 0 || (inputFiles.length === 0 && !rawText && docxExtractedTexts.length === 0)) {
        return res.status(400).json({ error: "Vui lòng tải lên ít nhất 1 ảnh đề thi (hỗ trợ tối đa 5 ảnh/tệp), tệp PDF, Word hoặc dán nội dung đề thi." });
      }

      const modelsToTry = ["gemini-3.8-flash", "gemini-3.1-flash-lite", "gemini-flash-latest"];
      let response: any = null;
      let lastAiErr: any = null;

      for (const modelName of modelsToTry) {
        try {
          response = await ai.models.generateContent({
            model: modelName,
            contents: contents,
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: "Tiêu đề đề thi (Ví dụ: Đề Kiểm Tra 1 Tiết Môn Toán Lớp 9)" },
                  subject: { type: Type.STRING, description: "Tên môn học (Toán, Vật Lý, Hóa Học, Tiếng Anh, Lịch Sử...)" },
                  grade: { type: Type.STRING, description: "Khối lớp (Ví dụ: Lớp 9, Lớp 12...)" },
                  durationMinutes: { type: Type.NUMBER, description: "Thời gian làm bài tính bằng phút (Ví dụ: 45, 60, 90)" },
                  questions: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING, description: "ID định danh câu hỏi, ví dụ: q1, q2..." },
                        question: { type: Type.STRING, description: "Nội dung câu hỏi đầy đủ" },
                        options: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                          description: "Mảng 4 phương án trả lời lần lượt tương ứng [A, B, C, D]"
                        },
                        correctAnswer: { type: Type.NUMBER, description: "Chỉ số đáp án đúng: 0 tương ứng A, 1 tương ứng B, 2 tương ứng C, 3 tương ứng D" },
                        explanation: { type: Type.STRING, description: "Lời giải chi tiết từng bước giải thích tại sao chọn đáp án đó" },
                        difficulty: { type: Type.STRING, description: "Mức độ: Easy (Nhận biết), Medium (Thông hiểu), Hard (Vận dụng cao)" }
                      },
                      required: ["id", "question", "options", "correctAnswer", "explanation"]
                    }
                  }
                },
                required: ["title", "subject", "questions"]
              }
            }
          });
          if (response && response.text) {
            break;
          }
        } catch (mErr: any) {
          lastAiErr = mErr;
          console.warn(`Model ${modelName} gặp sự cố, tự động chuyển sang model dự phòng...:`, mErr?.message);
        }
      }

      if (!response || !response.text) {
        throw lastAiErr || new Error("Không nhận được phản hồi từ AI.");
      }

      let rawTextResult = (response.text || "").trim();
      if (rawTextResult.startsWith("```json")) {
        rawTextResult = rawTextResult.replace(/^```json\s*/i, "").replace(/\s*```$/i, "");
      } else if (rawTextResult.startsWith("```")) {
        rawTextResult = rawTextResult.replace(/^```\s*/i, "").replace(/\s*```$/i, "");
      }

      const parsedResult = JSON.parse(rawTextResult || "{}");
      res.json({ status: "success", data: parsedResult });

    } catch (error: any) {
      console.error("Lỗi khi quét & phân tích đề thi bằng Gemini AI:", error);
      res.status(500).json({ error: error.message || "Không thể phân tích đề thi bằng AI." });
    }
  });

  // API Route: AI Tự Động Sinh Câu Hỏi Thi Theo Yêu Cầu (Instant AI Question Generator)
  app.post("/api/generate-questions", async (req, res) => {
    const { topic, subject, grade, count, difficulty, customInstruction } = req.body;

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(400).json({
          error: "Chức năng AI Sinh Đề Thi yêu cầu cấu hình GEMINI_API_KEY trong mục Cài đặt hệ thống (Secrets)."
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const promptText = `Bạn là Chuyên gia Giáo dục & Khảo thí hàng đầu. Hãy tạo ${count || 5} câu hỏi trắc nghiệm chất lượng cao về:
- Môn học: ${subject || "Toán Học"}
- Khối lớp: ${grade || "Lớp 9"}
- Chủ đề/Bài học: ${topic || "Tổng hợp kiến thức"}
- Mức độ khó: ${difficulty || "Trung bình (Thông hiểu)"}
- Yêu cầu đặc biệt: ${customInstruction || "Nội dung câu hỏi chuẩn hóa giáo dục, có bẫy thông minh, 4 phương án A, B, C, D và lời giải chi tiết thuyết phục."}

Mỗi câu hỏi bao gồm 4 phương án trắc nghiệm A, B, C, D, chỉ số đáp án đúng (0=A, 1=B, 2=C, 3=D) và lời giải giải thích cặn kẽ.`;

      const modelsToTry = ["gemini-3.8-flash", "gemini-2.5-flash", "gemini-3.1-flash-lite"];
      let response: any = null;
      let lastAiErr: any = null;

      for (const modelName of modelsToTry) {
        try {
          response = await ai.models.generateContent({
            model: modelName,
            contents: [{ text: promptText }],
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  questions: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING, description: "Mã câu hỏi" },
                        question: { type: Type.STRING, description: "Nội dung câu hỏi" },
                        options: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                          description: "Mảng 4 phương án [A, B, C, D]"
                        },
                        correctAnswer: { type: Type.NUMBER, description: "Chỉ số đáp án đúng (0, 1, 2 hoặc 3)" },
                        explanation: { type: Type.STRING, description: "Lời giải chi tiết từng bước" },
                        difficulty: { type: Type.STRING, description: "Easy/Medium/Hard" }
                      },
                      required: ["id", "question", "options", "correctAnswer", "explanation"]
                    }
                  }
                },
                required: ["questions"]
              }
            }
          });
          if (response && response.text) {
            break;
          }
        } catch (mErr: any) {
          lastAiErr = mErr;
          console.warn(`Model ${modelName} gặp sự cố khi tạo câu hỏi, thử model tiếp theo...:`, mErr?.message);
        }
      }

      if (!response || !response.text) {
        throw lastAiErr || new Error("Không nhận được câu hỏi từ AI.");
      }

      let rawTextResult = (response.text || "").trim();
      if (rawTextResult.startsWith("```json")) {
        rawTextResult = rawTextResult.replace(/^```json\s*/i, "").replace(/\s*```$/i, "");
      } else if (rawTextResult.startsWith("```")) {
        rawTextResult = rawTextResult.replace(/^```\s*/i, "").replace(/\s*```$/i, "");
      }

      const parsedResult = JSON.parse(rawTextResult || "{}");
      res.json({ status: "success", data: parsedResult });

    } catch (error: any) {
      console.error("Lỗi khi sinh câu hỏi thi bằng AI:", error);
      res.status(500).json({ error: error.message || "Không thể tự động tạo câu hỏi thi." });
    }
  });

  // API Route: AI Chấm Bài Trực Tiếp Trực Quan (OCR & Automatic Grading with Error Localization)
  app.post("/api/grade-submission", async (req, res) => {
    const { fileBase64, mimeType, rawText, answerKey, subject, grade, studentName, maxScore } = req.body;

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(400).json({
          error: "Chức năng AI Chấm Bài yêu cầu cấu hình GEMINI_API_KEY trong mục Cài đặt hệ thống (Secrets)."
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      let contents: any[] = [];

      const systemInstructionPrompt = `Bạn là Giám Khảo AI Chấm Bài Thông Minh & Giáo Viên Chuyên Nghiệp.
Nhiệm vụ của bạn là đọc/phân tích bài làm của học sinh (được gửi dưới dạng ảnh chụp giấy viết tay/đánh máy, tệp PDF, tệp Word hoặc văn bản) và tiến hành chấm điểm bài làm đó một cách chính xác, tỉ mỉ và công bằng.

Thang điểm tối đa: ${maxScore || 10}.
Môn học: ${subject || "Tự do / Tất cả môn"}.
Khối lớp: ${grade || "Tự do"}.
Tên học sinh: ${studentName || "Học sinh"}.

${answerKey ? `ĐÁP ÁN & THANG ĐIỂM CHUẨN CỦA GIÁO VIÊN ĐẦU VÀO:\n---\n${answerKey}\n---` : "Lưu ý: Nếu không có đáp án của giáo viên đi kèm, hãy dùng tri thức chuẩn xác của bạn đối với môn học để tự phân tích câu hỏi và đối chiếu bài làm."}

YÊU CẦU CHẤM BÀI CHI TIẾT:
1. Đọc kĩ từng câu, từng bước giải của học sinh trong bài làm.
2. Xếp loại bài làm: 'Xuất sắc', 'Giỏi', 'Khá', 'Trung bình', hoặc 'Cần cố gắng'.
3. Đối với từng câu hỏi / bài tập:
   - Xác định rõ mã câu ("Câu 1", "Câu 2a", "Bài 3"...)
   - Tóm tắt đề bài & ghi lại chính xác câu trả lời/bước giải của học sinh.
   - Đánh giá trạng thái: 'correct' (Đúng hoàn toàn), 'incorrect' (Sai) hoặc 'partial' (Đúng một phần).
   - Cho điểm đạt được (ví dụ "1.0/1.0", "0.5/1.0", "0/2.0").
   - Đưa ra đáp án / lời giải chuẩn xác.
   - CHỈ RÕ LỖI SAI (errorLocation): Chỉ chính xác vị trí/bước/dòng mà học sinh tính sai, viết sai từ vựng, nhầm công thức hay lập luận chưa chặt chẽ. (VD: "Sai ở bước 2: tính 4 x 7 = 26 thay vì 28" hoặc "Thiếu đơn vị cm2 ở kết quả cuối").
   - Lời giải thích & hướng dẫn khắc phục cặn kẽ (explanation).
4. Đánh giá ưu điểm (strengths) và những điểm cần cải thiện (areasToImprove).
5. Viết nhận xét tổng quan ngắn gọn, mang tính động viên và định hướng học tập chân thành.`;

      // Handling input files
      if (fileBase64 && mimeType && mimeType.startsWith("image/")) {
        contents.push({
          inlineData: {
            mimeType: mimeType,
            data: fileBase64
          }
        });
        contents.push({ text: systemInstructionPrompt });
      } else if (fileBase64 && mimeType && mimeType === "application/pdf") {
        contents.push({
          inlineData: {
            mimeType: "application/pdf",
            data: fileBase64
          }
        });
        contents.push({ text: systemInstructionPrompt });
      } else if (fileBase64 && mimeType && mimeType.includes("officedocument.wordprocessingml")) {
        try {
          const buffer = Buffer.from(fileBase64, "base64");
          const extractionResult = await mammoth.extractRawText({ buffer });
          const extractedText = extractionResult.value;

          if (!extractedText.trim()) {
            return res.status(400).json({ error: "Không tìm thấy nội dung bài làm trong tệp Word này." });
          }

          contents.push({
            text: `${systemInstructionPrompt}\n\nNỘI DUNG BÀI LÀM CỦA HỌC SINH TỪ TỆP WORD:\n---\n${extractedText}\n---`
          });
        } catch (docxErr: any) {
          return res.status(500).json({ error: `Lỗi đọc tệp Word: ${docxErr.message || docxErr}` });
        }
      } else if (rawText) {
        contents.push({
          text: `${systemInstructionPrompt}\n\nNỘI DUNG BÀI LÀM CỦA HỌC SINH:\n---\n${rawText}\n---`
        });
      } else {
        return res.status(400).json({ error: "Vui lòng tải lên ảnh bài làm, file PDF, tệp Word hoặc nhập nội dung bài làm." });
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: contents,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              studentName: { type: Type.STRING },
              subject: { type: Type.STRING },
              overallScore: { type: Type.NUMBER, description: "Điểm tổng kết bài làm, ví dụ 8.5" },
              maxScore: { type: Type.NUMBER, description: "Thang điểm tối đa, ví dụ 10" },
              gradeLevel: { type: Type.STRING, description: "Xuất sắc / Giỏi / Khá / Trung bình / Cần cố gắng" },
              summaryFeedback: { type: Type.STRING, description: "Lời nhận xét tổng quan gửi học sinh" },
              strengths: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Danh sách ưu điểm nổi bật"
              },
              areasToImprove: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Danh sách điểm cần khắc phục"
              },
              gradedQuestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    questionNo: { type: Type.STRING, description: "Tên câu hỏi, ví dụ 'Câu 1'" },
                    questionText: { type: Type.STRING, description: "Nội dung/Tóm tắt câu hỏi" },
                    studentAnswer: { type: Type.STRING, description: "Bài làm/câu trả lời của học sinh" },
                    status: { type: Type.STRING, description: "correct, incorrect, hoặc partial" },
                    scoreAchieved: { type: Type.STRING, description: "Điểm ví dụ 1.0/1.0 hoặc 0.5/1.0" },
                    correctAnswer: { type: Type.STRING, description: "Đáp án / Lời giải chuẩn" },
                    errorLocation: { type: Type.STRING, description: "Chỉ rõ vị trí / bước / lỗi sai cụ thể của học sinh" },
                    explanation: { type: Type.STRING, description: "Giải thích cặn kẽ và hướng dẫn khắc phục" }
                  },
                  required: ["questionNo", "studentAnswer", "status", "scoreAchieved", "correctAnswer", "explanation"]
                }
              }
            },
            required: ["overallScore", "summaryFeedback", "gradedQuestions", "strengths", "areasToImprove"]
          }
        }
      });

      const parsedResult = JSON.parse(response.text || "{}");
      res.json({ status: "success", data: parsedResult });

    } catch (error: any) {
      console.error("Lỗi khi AI chấm bài làm:", error);
      res.status(500).json({ error: error.message || "Không thể thực hiện chấm bài tự động." });
    }
  });

  // API Route: AI Chấm Bài Hàng Loạt (Batch 5-7 Học Sinh)
  app.post("/api/grade-batch-submissions", async (req, res) => {
    const { submissions, answerKey, subject, grade, maxScore } = req.body;

    if (!Array.isArray(submissions) || submissions.length === 0) {
      return res.status(400).json({ error: "Danh sách bài làm trống." });
    }

    if (submissions.length > 7) {
      return res.status(400).json({ error: "Hệ thống hỗ trợ chấm tối đa 7 bài làm mỗi đợt để đảm bảo tốc độ và độ chính xác tốt nhất." });
    }

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(400).json({
          error: "Chức năng AI Chấm Bài yêu cầu cấu hình GEMINI_API_KEY trong mục Cài đặt hệ thống (Secrets)."
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const results = await Promise.all(
        submissions.map(async (item: any, index: number) => {
          const studentName = item.studentName || `Học sinh ${index + 1}`;
          let contents: any[] = [];

          const systemInstructionPrompt = `Bạn là Giám Khảo AI Chấm Bài Thông Minh & Giáo Viên Chuyên Nghiệp.
Nhiệm vụ của bạn là đọc/phân tích bài làm của học sinh (được gửi dưới dạng ảnh chụp, PDF, Word hoặc văn bản) và chấm điểm chính xác, tỉ mỉ, công bằng.

Thang điểm tối đa: ${maxScore || 10}.
Môn học: ${subject || "Tự do"}.
Khối lớp: ${grade || "Tự do"}.
Tên học sinh: ${studentName}.

${answerKey ? `ĐÁP ÁN & THANG ĐIỂM CHUẨN CỦA GIÁO VIÊN ĐẦU VÀO:\n---\n${answerKey}\n---` : "Lưu ý: Nếu không có đáp án của giáo viên đi kèm, hãy dùng tri thức chuẩn xác của bạn đối với môn học để tự phân tích câu hỏi và đối chiếu bài làm."}

YÊU CẦU CHẤM BÀI CHI TIẾT:
1. Đọc kĩ từng câu, từng bước giải của học sinh trong bài làm.
2. Xếp loại bài làm: 'Xuất sắc', 'Giỏi', 'Khá', 'Trung bình', hoặc 'Cần cố gắng'.
3. Đối với từng câu hỏi / bài tập:
   - Xác định rõ mã câu ("Câu 1", "Câu 2a"...)
   - Tóm tắt đề bài & ghi lại chính xác câu trả lời/bước giải của học sinh.
   - Đánh giá trạng thái: 'correct' (Đúng hoàn toàn), 'incorrect' (Sai) hoặc 'partial' (Đúng một phần).
   - Cho điểm đạt được (ví dụ "1.0/1.0", "0.5/1.0", "0/2.0").
   - Đưa ra đáp án / lời giải chuẩn xác.
   - CHỈ RÕ LỖI SAI (errorLocation) nếu có.
   - Lời giải thích & hướng dẫn khắc phục cặn kẽ (explanation).
4. Đánh giá ưu điểm (strengths) và điểm cần cải thiện (areasToImprove).
5. Viết nhận xét tổng quan mang tính động viên (summaryFeedback).`;

          if (item.fileBase64 && item.mimeType && item.mimeType.startsWith("image/")) {
            contents.push({ inlineData: { mimeType: item.mimeType, data: item.fileBase64 } });
            contents.push({ text: systemInstructionPrompt });
          } else if (item.fileBase64 && item.mimeType === "application/pdf") {
            contents.push({ inlineData: { mimeType: "application/pdf", data: item.fileBase64 } });
            contents.push({ text: systemInstructionPrompt });
          } else if (item.fileBase64 && item.mimeType && item.mimeType.includes("officedocument.wordprocessingml")) {
            try {
              const buffer = Buffer.from(item.fileBase64, "base64");
              const extractionResult = await mammoth.extractRawText({ buffer });
              contents.push({ text: `${systemInstructionPrompt}\n\nNỘI DUNG BÀI LÀM CỦA HỌC SINH TỪ TỆP WORD:\n---\n${extractionResult.value}\n---` });
            } catch (docxErr) {
              contents.push({ text: `${systemInstructionPrompt}\n\n[Lỗi đọc tệp Word bài làm]` });
            }
          } else if (item.rawText) {
            contents.push({ text: `${systemInstructionPrompt}\n\nNỘI DUNG BÀI LÀM CỦA HỌC SINH:\n---\n${item.rawText}\n---` });
          } else {
            contents.push({ text: systemInstructionPrompt });
          }

          const response = await ai.models.generateContent({
            model: "gemini-3.6-flash",
            contents: contents,
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  studentName: { type: Type.STRING },
                  subject: { type: Type.STRING },
                  overallScore: { type: Type.NUMBER },
                  maxScore: { type: Type.NUMBER },
                  gradeLevel: { type: Type.STRING },
                  summaryFeedback: { type: Type.STRING },
                  strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                  areasToImprove: { type: Type.ARRAY, items: { type: Type.STRING } },
                  gradedQuestions: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        questionNo: { type: Type.STRING },
                        questionText: { type: Type.STRING },
                        studentAnswer: { type: Type.STRING },
                        status: { type: Type.STRING },
                        scoreAchieved: { type: Type.STRING },
                        correctAnswer: { type: Type.STRING },
                        errorLocation: { type: Type.STRING },
                        explanation: { type: Type.STRING }
                      },
                      required: ["questionNo", "studentAnswer", "status", "scoreAchieved", "correctAnswer", "explanation"]
                    }
                  }
                },
                required: ["overallScore", "summaryFeedback", "gradedQuestions", "strengths", "areasToImprove"]
              }
            }
          });

          const parsed = JSON.parse(response.text || "{}");
          parsed.studentName = parsed.studentName || studentName;
          return parsed;
        })
      );

      res.json({ status: "success", data: results });

    } catch (error: any) {
      console.error("Lỗi khi AI chấm bài hàng loạt:", error);
      res.status(500).json({ error: error.message || "Không thể thực hiện chấm bài hàng loạt." });
    }
  });

  // =========================================================================
  // 📢 AI BIÊN TẬP & NÂNG CẤP VĂN PHONG THÔNG BÁO CHUYÊN NGHIỆP
  // =========================================================================
  app.post("/api/polish-announcement", async (req, res) => {
    const { title, content, tone, type, target, instructions } = req.body;

    if (!content && !title && !instructions) {
      return res.status(400).json({ error: "Vui lòng cung cấp tiêu đề, nội dung nháp hoặc ý tưởng cần AI biên tập." });
    }

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(400).json({
          error: "Chức năng AI Biên tập Thông báo yêu cầu cấu hình GEMINI_API_KEY trong mục Cài đặt hệ thống (Secrets)."
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const toneMapping: Record<string, string> = {
        formal: "Trang trọng, chuẩn mực sư phạm, lịch thiệp, câu cú gãy gọn, tôn trọng người đọc",
        urgent: "Khẩn trương, dứt khoát, nêu bật thời gian biểu và hành động bắt buộc cần thực hiện ngay",
        friendly: "Thân thiện, ấm áp, giàu tính động viên, truyền cảm hứng tích cực cho giáo viên và học sinh",
        concise: "Ngắn gọn, súc tích, lược bỏ từ thừa, dùng các gạch đầu dòng rõ ràng để người đọc nắm ý trong 5 giây",
        creative: "Sinh động, lôi cuốn, tạo hứng khởi với lối hành văn hiện đại và biểu tượng cảm xúc (emoji) tinh tế"
      };

      const targetMapping: Record<string, string> = {
        teachers: "Quý Thầy/Cô giáo viên đang trực tiếp giảng dạy và quản lý lớp học",
        all: "Toàn thể thành viên hệ thống (Ban quản trị, Thầy/Cô giáo viên, Học sinh và Phụ huynh)",
        students: "Các em Học sinh và Quý Phụ huynh theo dõi tình hình học tập"
      };

      const typeMapping: Record<string, string> = {
        info: "Thông tin chung / Cập nhật hệ thống",
        urgent: "Thông báo khẩn cấp / Lịch bảo trì kỹ thuật",
        feature: "Ra mắt tính năng mới / Hướng dẫn sử dụng",
        policy: "Quy định, chính sách bản quyền và bảo mật"
      };

      const selectedTone = toneMapping[tone] || toneMapping.formal;
      const selectedTarget = targetMapping[target] || targetMapping.teachers;
      const selectedType = typeMapping[type] || typeMapping.info;

      const prompt = `Bạn là Trưởng ban Truyền thông Sư phạm và Chuyên gia Ngôn ngữ tiếng Việt của nền tảng quản lý dạy học "Phiếu Học Tập" (phieuhoctap.online).
Nhiệm vụ của bạn là nhận bản thảo thô hoặc ý tưởng thông báo từ Ban Quản Trị / Quản Trị Viên, sau đó trau chuốt, sửa văn phong và biên tập lại thành một văn bản thông báo chuẩn mực, chuyên nghiệp và có sức lan tỏa cao.

YÊU CẦU ĐỊNH HƯỚNG BIÊN TẬP:
- Phong cách & Giọng điệu: ${selectedTone}
- Loại thông báo: ${selectedType}
- Đối tượng tiếp nhận: ${selectedTarget}
${instructions ? `- Yêu cầu đặc biệt của người viết: "${instructions}"` : ''}

DỮ LIỆU ĐẦU VÀO CẦN SỬA ĐỔI:
- Tiêu đề hiện tại: ${title ? `"${title}"` : "(Chưa có tiêu đề, hãy tự sáng tạo tiêu đề phù hợp nhất)"}
- Nội dung thô hiện tại:
---
${content || "(Người dùng chưa viết nội dung, hãy dựa vào tiêu đề và yêu cầu để soạn thảo một thông báo hoàn chỉnh, đầy đủ cấu trúc chuẩn)"}
---

QUY CHUẨN XUẤT RA:
1. polishedTitle: Tiêu đề súc tích, thu hút, đúng trọng tâm, có emoji mở đầu phù hợp (tối đa 15-20 từ).
2. polishedContent: Nội dung thông báo hoàn chỉnh với cấu trúc chuẩn:
   - Lời chào / Mở đầu trang trọng và phù hợp với đối tượng nhận.
   - Thân bài: Trình bày mạch lạc, nếu có nhiều ý hãy chia mục hoặc gạch đầu dòng rõ ràng, dễ nhìn.
   - Hướng dẫn hành động hoặc thông tin hỗ trợ khi cần.
   - Lời cảm ơn và chữ ký chuẩn: "Trân trọng,\nBan Quản Trị Hệ Thống Phiếu Học Tập".
3. improvementsSummary: Tóm tắt 1-2 câu ngắn gọn giải thích những điểm văn phong, từ ngữ hoặc cấu trúc đã được nâng cấp.
4. alternativeTitles: Mảng gồm 3 gợi ý tiêu đề thay thế với các sắc thái khác nhau để quản trị viên chọn lựa.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.7-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              polishedTitle: {
                type: Type.STRING,
                description: "Tiêu đề đã được trau chuốt và chuẩn hóa chuyên nghiệp"
              },
              polishedContent: {
                type: Type.STRING,
                description: "Toàn văn nội dung thông báo đã được nâng cấp văn chương, chia đoạn và ký tên bài bản"
              },
              improvementsSummary: {
                type: Type.STRING,
                description: "Tóm tắt những điểm cốt lõi đã được hoàn thiện và trau chuốt"
              },
              alternativeTitles: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Danh sách 3 tiêu đề thay thế đề xuất"
              }
            },
            required: ["polishedTitle", "polishedContent", "improvementsSummary", "alternativeTitles"]
          }
        }
      });

      const parsedResult = JSON.parse(response.text || "{}");
      return res.json({ status: "success", data: parsedResult });

    } catch (error: any) {
      console.error("Lỗi khi AI trau chuốt thông báo:", error);
      return res.status(500).json({ error: error.message || "Không thể biên tập thông báo tự động lúc này." });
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
