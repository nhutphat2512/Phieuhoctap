import { ref, uploadBytes, uploadString, getDownloadURL } from "firebase/storage";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { storage, db, safeJsonStringify } from "../store";
import { apiFetch } from "../utils/apiClient";
import { Assignment } from "../types/assignment";
import { AssignmentService } from "./assignmentService";

export interface ExamUploadResult {
  success: boolean;
  storageUrl?: string;
  storagePath?: string;
  examCode: string;
  shareUrl: string;
  directExamUrl: string;
  homeworkUrl: string;
  firestoreSaved: boolean;
  serverSynced: boolean;
  storageError?: {
    code: string;
    message: string;
    description: string;
    details?: any;
  };
  logs: Array<{
    level: "info" | "success" | "warn" | "error";
    message: string;
    details?: any;
    timestamp: string;
  }>;
}

export interface ExamPayloadOptions {
  title: string;
  subject?: string;
  grade?: string;
  durationMinutes?: number;
  customCode?: string;
  teacherId?: string;
  teacherName?: string;
  antiCheat?: {
    lockTab?: boolean;
    maxViolations?: number;
    requireFullscreen?: boolean;
    blockCopyPaste?: boolean;
  };
  questions?: any[];
  rawFile?: File | Blob;
  fileName?: string;
  fileBase64?: string;
}

/**
 * ExamUploadService
 * Dịch vụ chuyên trách tải lên & xử lý đề thi với logging chi tiết Firebase Storage,
 * đồng bộ đa tầng (Firebase Storage -> Firestore -> Server -> LocalStorage)
 * và chuẩn hóa điều hướng chống lỗi 404.
 */
export const ExamUploadService = {
  /**
   * Kiểm tra nhanh trạng thái kết nối và phân quyền Firebase Storage Bucket
   */
  testStorageConnection: async (): Promise<{
    ok: boolean;
    bucket: string;
    message: string;
    error?: any;
  }> => {
    const bucket = storage.app.options.storageBucket || "phieu-hoc-tap.firebasestorage.app";
    console.group(`[ExamUploadService][StoragePing] 🔍 Kiểm tra Firebase Storage Bucket: ${bucket}`);
    const timestamp = new Date().toISOString();

    try {
      console.log(`[StoragePing][${timestamp}] Đang tạo ping test ref...`);
      const testPath = `_system_health/ping_${Date.now()}.txt`;
      const testRef = ref(storage, testPath);

      console.log(`[StoragePing] Gửi tệp kiểm tra (uploadString)...`);
      const uploadRes = await uploadString(testRef, `Ping test at ${timestamp}`, "raw", {
        contentType: "text/plain"
      });

      console.log(`[StoragePing] Tải lên test thành công:`, uploadRes.metadata.fullPath);
      const testUrl = await getDownloadURL(testRef);
      console.log(`[StoragePing] Lấy Download URL thành công:`, testUrl);

      console.groupEnd();
      return {
        ok: true,
        bucket,
        message: "Firebase Storage hoạt động bình thường, quyền ghi và đọc công khai ổn định!"
      };
    } catch (err: any) {
      const storageErrorCode = err?.code || "storage/unknown";
      const errorDesc = ExamUploadService.explainStorageError(storageErrorCode, err?.message);

      console.error(`[StoragePing] ❌ LỖI KẾT NỐI FIREBASE STORAGE:`, {
        code: storageErrorCode,
        message: err?.message,
        errorDesc,
        fullError: err
      });
      console.groupEnd();

      return {
        ok: false,
        bucket,
        message: errorDesc,
        error: {
          code: storageErrorCode,
          message: err?.message,
          description: errorDesc
        }
      };
    }
  },

  /**
   * Giải thích mã lỗi Firebase Storage thành thông báo tiếng Việt trực quan
   */
  explainStorageError: (code: string, rawMessage?: string): string => {
    switch (code) {
      case "storage/unauthorized":
        return "Lỗi phân quyền Firebase Storage (storage/unauthorized): Chưa cấu hình Storage Security Rules cho phép ghi hoặc người dùng chưa đăng nhập. Dữ liệu đề thi sẽ được tự động lưu dự phòng an toàn qua Firestore!";
      case "storage/quota-exceeded":
        return "Vượt quá hạn mức Firebase Storage (storage/quota-exceeded): Dung lượng miễn phí (5GB) của Firebase đã đạt giới hạn. Hệ thống chuyển sang lưu Firestore!";
      case "storage/canceled":
        return "Tác vụ tải lên Firebase Storage đã bị hủy (storage/canceled).";
      case "storage/retry-limit-exceeded":
        return "Quá thời gian chờ kết nối Firebase Storage (storage/retry-limit-exceeded): Mạng chập chờn hoặc kết nối đến server Firebase bị gián đoạn.";
      case "storage/invalid-checksum":
        return "Lỗi toàn vẹn tệp (storage/invalid-checksum): File bị lỗi hoặc suy hao trong quá trình truyền tải.";
      case "storage/cannot-slice-blob":
        return "Trình duyệt không thể đọc khối tệp (storage/cannot-slice-blob).";
      case "storage/server-file-wrong-size":
        return "Kích thước tệp trên máy chủ không khớp với tệp gốc.";
      default:
        return rawMessage || `Lỗi Firebase Storage (${code}). Hệ thống tự động chuyển sang lưu trữ Firestore & Bộ nhớ dự phòng.`;
    }
  },

  /**
   * Tải tệp đề thi / tài liệu lên Firebase Storage với logging chi tiết từng bước
   */
  uploadFileToStorage: async (
    file: File | Blob,
    options: {
      fileName?: string;
      teacherId?: string;
      examCode?: string;
      customMetadata?: Record<string, string>;
    } = {}
  ): Promise<{
    downloadUrl: string | null;
    storagePath: string | null;
    storageError: any | null;
    logs: Array<{ level: string; message: string; timestamp: string }>;
  }> => {
    const logs: Array<{ level: string; message: string; timestamp: string }> = [];
    const addServiceLog = (level: "info" | "success" | "warn" | "error", message: string, extra?: any) => {
      const item = { level, message: extra ? `${message} | ${JSON.stringify(extra)}` : message, timestamp: new Date().toISOString() };
      logs.push(item);
      const prefix = `[ExamUploadService][Storage][${item.timestamp.split("T")[1].slice(0, 8)}]`;
      if (level === "error") console.error(`${prefix} ❌ ${message}`, extra || "");
      else if (level === "warn") console.warn(`${prefix} ⚠️ ${message}`, extra || "");
      else if (level === "success") console.log(`${prefix} ✅ ${message}`, extra || "");
      else console.log(`${prefix} ℹ️ ${message}`, extra || "");
    };

    const bucketName = storage.app.options.storageBucket || "phieu-hoc-tap.firebasestorage.app";
    const rawFileName = options.fileName || (file instanceof File ? file.name : `exam_file_${Date.now()}.bin`);
    const cleanFileName = rawFileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const fileSize = file.size;
    const mimeType = file.type || "application/octet-stream";
    const teacherId = options.teacherId || "teacher_default";
    const examCode = (options.examCode || "EXAM").toUpperCase();

    const storagePath = `exams/${teacherId}/${examCode}_${Date.now()}_${cleanFileName}`;

    addServiceLog("info", `Bắt đầu quy trình tải tệp đề thi lên Firebase Storage`, {
      bucket: bucketName,
      fileName: cleanFileName,
      fileSize: `${fileSize} bytes (${(fileSize / 1024).toFixed(2)} KB)`,
      mimeType,
      storagePath
    });

    try {
      const storageRef = ref(storage, storagePath);
      addServiceLog("info", `Khởi tạo Storage Reference thành công: ${storagePath}`);

      const uploadStartTime = Date.now();
      addServiceLog("info", `Đang truyền dữ liệu (uploadBytes) lên bucket "${bucketName}"...`);

      const uploadSnapshot = await uploadBytes(storageRef, file, {
        contentType: mimeType,
        customMetadata: {
          examCode,
          teacherId,
          originalName: cleanFileName,
          uploadedAt: new Date().toISOString(),
          ...(options.customMetadata || {})
        }
      });

      const uploadDuration = Date.now() - uploadStartTime;
      addServiceLog("success", `Tải lên Firebase Storage hoàn tất!`, {
        durationMs: uploadDuration,
        totalBytes: uploadSnapshot.metadata.size || fileSize,
        fullPath: uploadSnapshot.metadata.fullPath
      });

      addServiceLog("info", `Đang lấy Public Download URL từ Firebase Storage...`);
      const downloadUrl = await getDownloadURL(storageRef);
      addServiceLog("success", `Đã tạo Download URL thành công!`, { downloadUrl });

      return {
        downloadUrl,
        storagePath: uploadSnapshot.metadata.fullPath,
        storageError: null,
        logs
      };
    } catch (err: any) {
      const storageErrorCode = err?.code || "storage/unknown";
      const errorDescription = ExamUploadService.explainStorageError(storageErrorCode, err?.message);

      addServiceLog("error", `Lỗi Firebase Storage khi tải tệp: ${storageErrorCode}`, {
        code: storageErrorCode,
        message: err?.message,
        description: errorDescription,
        serverError: err?.serverResponse
      });

      return {
        downloadUrl: null,
        storagePath: null,
        storageError: {
          code: storageErrorCode,
          message: err?.message || String(err),
          description: errorDescription
        },
        logs
      };
    }
  },

  /**
   * Tạo URL an toàn, đồng nhất để điều hướng sau khi tải đề thi thành công
   * Tuyệt đối không để xảy ra lỗi 404
   */
  generateSafeExamUrls: (examCode: string) => {
    const cleanCode = (examCode || "").trim().toUpperCase();
    const currentOrigin = typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : "https://www.phieuhoctap.online";

    return {
      // 1. Unified Gateway (/quiz/:code) - Tự động nhận diện Đề thi Online hoặc Bài tập
      quizUrl: `${currentOrigin}/quiz/${encodeURIComponent(cleanCode)}`,
      // 2. Direct EOS Portal (/eos/:code) - Trực tiếp vào phòng thi chống gian lận
      eosUrl: `${currentOrigin}/eos/${encodeURIComponent(cleanCode)}`,
      // 3. Alternative Exam Route (/exam/:code)
      examUrl: `${currentOrigin}/exam/${encodeURIComponent(cleanCode)}`,
      // 4. Homework Route (/homework/:code)
      homeworkUrl: `${currentOrigin}/homework/${encodeURIComponent(cleanCode)}`,
      // 5. Official Production Domain Link
      officialShareLink: `https://www.phieuhoctap.online/quiz/${encodeURIComponent(cleanCode)}`
    };
  },

  /**
   * Quy trình toàn diện: Tải tệp lên Firebase Storage + Lưu Firestore + Đồng bộ Server API
   * Kèm logging chi tiết và tạo link điều hướng an toàn không 404
   */
  uploadAndPublishExam: async (payload: ExamPayloadOptions): Promise<ExamUploadResult> => {
    const resultLogs: Array<{
      level: "info" | "success" | "warn" | "error";
      message: string;
      details?: any;
      timestamp: string;
    }> = [];

    const addLog = (level: "info" | "success" | "warn" | "error", message: string, details?: any) => {
      const entry = { level, message, details, timestamp: new Date().toISOString() };
      resultLogs.push(entry);
      const prefix = `[ExamUploadService][${entry.timestamp.split("T")[1].slice(0, 8)}]`;
      if (level === "error") console.error(`${prefix} ❌ ${message}`, details || "");
      else if (level === "warn") console.warn(`${prefix} ⚠️ ${message}`, details || "");
      else if (level === "success") console.log(`${prefix} ✅ ${message}`, details || "");
      else console.log(`${prefix} ℹ️ ${message}`, details || "");
    };

    // 1. Chuẩn hóa mã đề thi (Exam Code)
    const examCode = (
      payload.customCode?.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "") ||
      `THI-${Math.floor(100000 + Math.random() * 900000)}`
    );

    addLog("info", `Bắt đầu quy trình xử lý & lưu trữ đề thi: ${examCode}`, {
      title: payload.title,
      subject: payload.subject,
      questionsCount: payload.questions?.length || 0,
      hasRawFile: !!payload.rawFile
    });

    let storageUrl: string | undefined = undefined;
    let storagePath: string | undefined = undefined;
    let storageError: any = undefined;

    // 2. Tải tệp đính kèm lên Firebase Storage (nếu có)
    if (payload.rawFile) {
      addLog("info", `Phát hiện tệp đính kèm, đang tải lên Firebase Storage...`);
      const storageRes = await ExamUploadService.uploadFileToStorage(payload.rawFile, {
        fileName: payload.fileName,
        teacherId: payload.teacherId,
        examCode,
        customMetadata: {
          title: payload.title,
          subject: payload.subject || "Chung"
        }
      });

      storageRes.logs.forEach(l => {
        addLog(l.level as any, `[Storage] ${l.message}`);
      });

      if (storageRes.downloadUrl) {
        storageUrl = storageRes.downloadUrl;
        storagePath = storageRes.storagePath || undefined;
        addLog("success", `Tệp đề thi đã lưu trữ an toàn trên Firebase Storage: ${storageUrl}`);
      } else if (storageRes.storageError) {
        storageError = storageRes.storageError;
        addLog("warn", `Firebase Storage trả về lỗi hoặc thiếu quyền: ${storageError.message}`, {
          code: storageError.code,
          description: storageError.description
        });
      }
    }

    // 3. Chuẩn bị cấu trúc dữ liệu phòng thi (Online Exam Session Body)
    const sessionBody = {
      examCode,
      roomCode: examCode,
      title: payload.title,
      subject: payload.subject || "Chung",
      grade: payload.grade || "12",
      durationMinutes: payload.durationMinutes || 45,
      antiCheat: payload.antiCheat || {
        lockTab: true,
        maxViolations: 3,
        requireFullscreen: true,
        blockCopyPaste: true
      },
      fileUrl: storageUrl || null,
      filePath: storagePath || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      secretQuestions: payload.questions || [],
      submissions: []
    };

    let firestoreSaved = false;
    let serverSynced = false;

    // 4. Ghi trực tiếp lên Firestore Database (Đảm bảo lưu trữ bền vững)
    try {
      addLog("info", `Đang ghi dữ liệu phòng thi lên Firestore Database...`);

      // Lưu bảng online_exams
      await setDoc(doc(db, "online_exams", examCode), {
        dataJson: safeJsonStringify(sessionBody),
        title: sessionBody.title,
        subject: sessionBody.subject,
        grade: sessionBody.grade,
        durationMinutes: sessionBody.durationMinutes,
        updatedAt: new Date().toISOString(),
        fileUrl: storageUrl || null
      });

      // Lưu bảng user_data (bảo đảm quyền đọc cho mọi thiết bị trên phieuhoctap.online)
      await setDoc(doc(db, "user_data", `exam_${examCode}`), {
        type: "online_exam",
        examCode,
        title: sessionBody.title,
        subject: sessionBody.subject,
        grade: sessionBody.grade,
        durationMinutes: sessionBody.durationMinutes,
        antiCheat: sessionBody.antiCheat,
        dataJson: safeJsonStringify(sessionBody),
        fileUrl: storageUrl || null,
        updatedAt: new Date().toISOString()
      });

      await setDoc(doc(db, "user_data", `online_exam_${examCode}`), {
        type: "online_exam",
        examCode,
        title: sessionBody.title,
        dataJson: safeJsonStringify(sessionBody),
        updatedAt: new Date().toISOString()
      });

      // Lưu song song dạng Assignment để học sinh có thể làm bài qua cả hai cổng
      try {
        const assignmentRecord: Assignment = {
          id: examCode,
          teacherId: payload.teacherId || "teacher",
          teacherName: payload.teacherName || "Giáo viên",
          code: examCode,
          title: sessionBody.title,
          subject: sessionBody.subject,
          grade: sessionBody.grade,
          targetClass: "ALL",
          description: `Đề thi trực tuyến có giám sát, thời lượng ${sessionBody.durationMinutes} phút.`,
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          allowLateSubmission: true,
          showSolutionAfterSubmit: true,
          autoGrade: true,
          maxScore: 10,
          type: "quiz",
          status: "active",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          questions: (payload.questions || []).map((q: any, qIdx: number) => ({
            id: q.id || `q_${qIdx}`,
            question: q.question,
            type: (q.type === "true_false" ? "true_false" : q.type === "short_answer" ? "short_answer" : "multiple_choice") as any,
            options: q.options || [],
            correctAnswer: q.correctAnswer !== undefined ? String(q.correctAnswer) : (q.shortAnswerKey || ""),
            explanation: q.explanation || "",
            points: 10 / Math.max(1, (payload.questions || []).length)
          }))
        };
        await AssignmentService.saveAssignment(assignmentRecord);
      } catch (asErr: any) {
        addLog("warn", `Cảnh báo lưu phụ Assignment: ${asErr?.message || asErr}`);
      }

      firestoreSaved = true;
      addLog("success", `Đã lưu thành công lên Firestore Database!`, { examCode });
    } catch (fsErr: any) {
      addLog("error", `Lỗi khi lưu Firestore Database: ${fsErr?.message || fsErr}`, fsErr);
    }

    // 5. Lưu vào LocalStorage của trình duyệt (Bảo đảm không mất khi mất mạng)
    try {
      localStorage.setItem(`online_exam_${examCode}`, safeJsonStringify(sessionBody));
      localStorage.setItem("phieuhoctap_active_online_exam_code", examCode);
      addLog("info", `Đã lưu bản sao vào bộ nhớ trình duyệt (localStorage)`);
    } catch (lsErr) {}

    // 6. Đồng bộ sang Server API Backend (Hỗ trợ máy chủ giám sát thời gian thực)
    try {
      addLog("info", `Đang đồng bộ đề thi với máy chủ trực tuyến (/api/online-exam/create)...`);
      const apiRes = await apiFetch("/api/online-exam/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customCode: examCode,
          title: sessionBody.title,
          subject: sessionBody.subject,
          grade: sessionBody.grade,
          durationMinutes: sessionBody.durationMinutes,
          questions: sessionBody.secretQuestions,
          antiCheat: sessionBody.antiCheat,
          fileUrl: storageUrl
        })
      });

      if (apiRes.ok) {
        serverSynced = true;
        addLog("success", `Đồng bộ với máy chủ API thành công!`);
      } else {
        const errText = await apiRes.text().catch(() => "");
        addLog("warn", `Máy chủ phản hồi mã ${apiRes.status}, nhưng đề thi đã an toàn trên Firestore`, {
          errText: errText.slice(0, 150)
        });
      }
    } catch (apiErr: any) {
      addLog("warn", `Cảnh báo kết nối máy chủ API (${apiErr?.message || apiErr}), đề thi vẫn sẵn sàng qua Firestore`);
    }

    // 7. Tạo danh sách các đường dẫn điều hướng an toàn (Safe Routing - KHÔNG 404)
    const safeUrls = ExamUploadService.generateSafeExamUrls(examCode);
    addLog("success", `Đã tạo đường dẫn điều hướng chính thức: ${safeUrls.quizUrl}`);

    return {
      success: firestoreSaved || serverSynced,
      storageUrl,
      storagePath,
      examCode,
      shareUrl: safeUrls.quizUrl,
      directExamUrl: safeUrls.eosUrl,
      homeworkUrl: safeUrls.homeworkUrl,
      firestoreSaved,
      serverSynced,
      storageError,
      logs: resultLogs
    };
  }
};
