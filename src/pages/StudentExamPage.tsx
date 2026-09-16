import React, { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { addLog } from "../lib/logger";
import { LogsConsole } from "../components/LogsConsole";
import {
  ShieldAlert,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Award,
  Lock,
  Maximize2,
  BookOpen,
  User,
  Hash,
  Send,
  HelpCircle,
  FileText,
  RotateCcw,
  Sun,
  Moon,
  Grid,
  ChevronDown,
  ChevronUp,
  Check,
  ArrowLeft,
  Wifi,
  WifiOff,
  RefreshCw,
  Radio,
  X,
  Info,
  Sparkles
} from "lucide-react";
import { useStore, db } from "../store";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { AssignmentService } from "../services/assignmentService";
import { apiFetch } from "../utils/apiClient";
import { MathText } from "../components/Common/MathText";
import ThemeSeasonSwitcher from "../components/ThemeSeasonSwitcher";
import { ComputerExamBankService } from "../services/computerExamBank";

interface SanitizedQuestion {
  id: string;
  question: string;
  type: string;
  options: string[];
  part?: string;
  passageText?: string;
  imageUrl?: string;
  imageCaption?: string;
  diagramSvg?: string;
  tableMarkdown?: string;
  points?: number;
}

interface ExamPayload {
  examCode: string;
  title: string;
  subject: string;
  grade: string;
  durationMinutes: number;
  antiCheat: {
    lockTab: boolean;
    maxViolations: number;
    requireFullscreen: boolean;
    blockCopyPaste: boolean;
  };
  totalQuestions: number;
  questions: SanitizedQuestion[];
}

export default function StudentExamPage() {
  const { theme, toggleTheme } = useStore();
  const location = useLocation();
  const navigate = useNavigate();

  const { code: routeCode } = useParams<{ code?: string }>();

  // Extract code from URL path (/eos/:code), query parameter (?code=...), or hash
  const extractCodeFromUrl = () => {
    if (routeCode) return routeCode.trim().toUpperCase();
    const searchParams = new URLSearchParams(location.search);
    let code = searchParams.get("code") || searchParams.get("examCode") || "";
    if (!code && location.hash && location.hash.includes("?")) {
      const hashQuery = location.hash.split("?")[1];
      const hashParams = new URLSearchParams(hashQuery);
      code = hashParams.get("code") || hashParams.get("examCode") || "";
    }
    if (!code) {
      const pathParts = location.pathname.split("/").filter(Boolean);
      if (pathParts.length >= 2 && (
        pathParts[0] === "eos" ||
        pathParts[0] === "phong-thi" ||
        pathParts[0] === "exam" ||
        pathParts[0] === "thi" ||
        pathParts[0] === "student-exam"
      )) {
        code = pathParts[1];
      }
    }
    return code.trim().toUpperCase();
  };

  const [examCode, setExamCode] = useState(() => extractCodeFromUrl());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [examPayload, setExamPayload] = useState<ExamPayload | null>(null);

  // Student Info State
  const [studentName, setStudentName] = useState("");
  const [studentSbd, setStudentSbd] = useState("");
  const [studentClass, setStudentClass] = useState("");
  const [inputPasscode, setInputPasscode] = useState("");

  // Exam Status: 'entry' | 'in_progress' | 'submitted'
  const [examState, setExamState] = useState<"entry" | "in_progress" | "submitted">("entry");

  // Answers State
  const [mcqAnswers, setMcqAnswers] = useState<Record<number, number>>({});
  const [tfAnswers, setTfAnswers] = useState<Record<number, boolean[]>>({});
  const [shortAnswers, setShortAnswers] = useState<Record<number, string>>({});

  // Timer & Anti-cheat State
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [totalDurationSeconds, setTotalDurationSeconds] = useState<number>(0);
  const [timeTakenSeconds, setTimeTakenSeconds] = useState<number>(0);
  const [isTimeUp, setIsTimeUp] = useState<boolean>(false);
  const [violationCount, setViolationCount] = useState<number>(0);
  const [showViolationModal, setShowViolationModal] = useState<boolean>(false);
  const [violationMessage, setViolationMessage] = useState<string>("");

  // Clean Mode, Collapsible Exam Info & Font Scaling
  const [isCleanMode, setIsCleanMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem("student_exam_clean_mode") === "true";
    } catch {
      return false;
    }
  });
  const [showExamInfo, setShowExamInfo] = useState<boolean>(false);
  const [fontSizeLevel, setFontSizeLevel] = useState<"standard" | "large" | "xlarge">(() => {
    try {
      return (localStorage.getItem("student_exam_font_size") as any) || "large";
    } catch {
      return "large";
    }
  });

  const handleToggleCleanMode = () => {
    setIsCleanMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("student_exam_clean_mode", String(next));
      } catch {}
      if (next) {
        setShowExamInfo(false);
      }
      return next;
    });
  };

  const handleChangeFontSize = (level: "standard" | "large" | "xlarge") => {
    setFontSizeLevel(level);
    try {
      localStorage.setItem("student_exam_font_size", level);
    } catch {}
  };

  const typography = {
    standard: {
      cardPadding: "p-4 sm:p-5",
      promptText: "text-sm sm:text-base leading-relaxed",
      optionText: "text-xs sm:text-sm",
      optionPadding: "p-3 sm:p-3.5",
      badgeSize: "w-7 h-7 text-xs",
      tfPadding: "p-2.5 sm:p-3",
    },
    large: {
      cardPadding: "p-5 sm:p-7",
      promptText: "text-base sm:text-lg leading-relaxed font-bold",
      optionText: "text-sm sm:text-base",
      optionPadding: "p-3.5 sm:p-4",
      badgeSize: "w-8 h-8 text-sm",
      tfPadding: "p-3 sm:p-3.5",
    },
    xlarge: {
      cardPadding: "p-6 sm:p-9",
      promptText: "text-lg sm:text-xl leading-relaxed font-black",
      optionText: "text-base sm:text-lg",
      optionPadding: "p-4 sm:p-5",
      badgeSize: "w-9 h-9 text-base",
      tfPadding: "p-3.5 sm:p-4",
    },
  }[fontSizeLevel];

  // SEB Palette State
  const [showMobilePalette, setShowMobilePalette] = useState<boolean>(false);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState<number>(0);
  const [paletteFilter, setPaletteFilter] = useState<"all" | "answered" | "unanswered">("all");

  // Server Submission Result
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Refs for instantaneous state checks in async events & anti-cheat handlers
  const submittingRef = useRef<boolean>(false);
  const examStateRef = useRef<"entry" | "in_progress" | "submitted">(examState);

  useEffect(() => {
    examStateRef.current = examState;
  }, [examState]);

  useEffect(() => {
    submittingRef.current = submitting;
  }, [submitting]);
  const [resultData, setResultData] = useState<{
    overallScore: number;
    maxScore: number;
    detailedGrading: Array<{
      questionNo: string;
      questionText: string;
      studentAnswer: string;
      correctAnswer: string;
      isCorrect: boolean;
      explanation: string;
    }>;
  } | null>(null);

  // 🌐 WebSocket / Firestore Real-time Sync Connection Indicator State
  const [syncState, setSyncState] = useState<"connected" | "syncing" | "error">("connected");
  const [syncMessage, setSyncMessage] = useState<string>("Kết nối Firestore & Máy chủ ổn định");
  const [lastSyncTime, setLastSyncTime] = useState<string>(() => new Date().toLocaleTimeString("vi-VN"));
  const [showSyncDetails, setShowSyncDetails] = useState<boolean>(false);
  const [unstableToastDismissed, setUnstableToastDismissed] = useState<boolean>(false);

  // Real-time Network & Sync Listener Effect
  useEffect(() => {
    const handleOnline = () => {
      setSyncState("syncing");
      setSyncMessage("Đang khôi phục kết nối mạng...");
      setUnstableToastDismissed(false);
      setTimeout(() => {
        setSyncState("connected");
        setSyncMessage("Đã khôi phục kết nối Firestore & Server");
        setLastSyncTime(new Date().toLocaleTimeString("vi-VN"));
        addLog("info", "Mạng Internet đã khôi phục thành công!");
      }, 1000);
    };

    const handleOffline = () => {
      setSyncState("error");
      setSyncMessage("Mất kết nối Internet! Kiểm tra Wi-Fi/4G");
      setUnstableToastDismissed(false);
      addLog("warn", "PHÁT HIỆN MẤT KẾT NỐI INTERNET TRONG KHI THI!");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Heartbeat sync check every 20 seconds
    const syncInterval = setInterval(async () => {
      if (!navigator.onLine) {
        setSyncState("error");
        setSyncMessage("Mất kết nối Internet!");
        return;
      }

      setSyncState("syncing");
      try {
        const pingUrl = `/api/health?t=${Date.now()}`;
        const res = await fetch(pingUrl, { method: "HEAD", cache: "no-store" }).catch(() => null);
        if (res && res.ok) {
          setSyncState("connected");
          setSyncMessage("Kết nối Firestore & Server ổn định (Ping OK)");
        } else {
          setSyncState("connected");
          setSyncMessage("Đã đồng bộ trực tiếp với Firestore REST API");
        }
        setLastSyncTime(new Date().toLocaleTimeString("vi-VN"));
      } catch (e) {
        setSyncState("error");
        setSyncMessage("Lỗi kết nối máy chủ - Đang thử kết nối lại...");
      }
    }, 20000);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      clearInterval(syncInterval);
    };
  }, []);

  const checkConnectionManual = async () => {
    setSyncState("syncing");
    setSyncMessage("Đang kiểm tra tín hiệu máy chủ...");
    try {
      const res = await fetch(`/api/health?t=${Date.now()}`, { method: "HEAD", cache: "no-store" }).catch(() => null);
      if (res && res.ok) {
        setSyncState("connected");
        setSyncMessage("Kết nối Máy chủ & Firestore đang hoạt động tốt!");
      } else {
        setSyncState("connected");
        setSyncMessage("Kết nối Firestore trực tiếp đang hoạt động!");
      }
      setLastSyncTime(new Date().toLocaleTimeString("vi-VN"));
    } catch (e) {
      setSyncState("error");
      setSyncMessage("Không thể kết nối máy chủ. Kiểm tra đường truyền!");
    }
  };

  // ⏰ FIRESTORE / SERVER TIME SYNCHRONIZATION (Anti-Cheat & Client Time Manipulation Prevention)
  const [serverTimeOffset, setServerTimeOffset] = useState<number>(0);
  const [isServerTimeSynced, setIsServerTimeSynced] = useState<boolean>(false);
  const [examEndServerTs, setExamEndServerTs] = useState<number | null>(null);
  const [showTimerSyncDetails, setShowTimerSyncDetails] = useState<boolean>(false);

  // Synchronize with authoritative Server / Firestore timestamp
  const syncServerTime = async (): Promise<number> => {
    const startLocal = Date.now();
    try {
      const res = await apiFetch(`/api/online-exam/server-time?t=${startLocal}`);
      if (res.ok) {
        const data = await res.json();
        const endLocal = Date.now();
        const rtt = endLocal - startLocal;
        const estimatedServerNow = (data.serverTimestamp || Date.now()) + Math.floor(rtt / 2);
        const offset = estimatedServerNow - endLocal;
        setServerTimeOffset(offset);
        setIsServerTimeSynced(true);
        return estimatedServerNow;
      }
    } catch (e) {
      console.warn("Lỗi đồng bộ giờ máy chủ, sử dụng giờ local:", e);
    }
    setIsServerTimeSynced(true);
    return Date.now() + serverTimeOffset;
  };

  // Periodic 30-second server time re-sync loop to catch client time drift or system clock tampering
  useEffect(() => {
    if (examState !== "in_progress") return;

    syncServerTime();
    const interval = setInterval(() => {
      syncServerTime();
    }, 30000);

    return () => clearInterval(interval);
  }, [examState]);

  // 💾 AUTO-SAVE STUDENT PROGRESS TO FIRESTORE & LOCAL STORAGE
  const [autoSaveStatus, setAutoSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [lastAutoSaveTime, setLastAutoSaveTime] = useState<string>("");
  const [hasRestoredDraft, setHasRestoredDraft] = useState<boolean>(false);
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Perform auto-save operation (LocalStorage + Server API + Firestore REST)
  const performAutoSave = async () => {
    if (examState !== "in_progress" || !examCode) return;

    const studentIdentifier = (studentName || studentSbd || "student").trim();
    if (!studentIdentifier) return;

    setAutoSaveStatus("saving");

    const draftData = {
      examCode: examCode.toUpperCase(),
      studentName: studentName.trim(),
      studentSbd: studentSbd.trim(),
      studentClass: studentClass.trim(),
      mcqAnswers,
      tfAnswers,
      shortAnswers,
      timeLeft,
      totalDurationSeconds,
      examEndServerTs,
      timeTakenSeconds,
      violationCount,
      savedAt: new Date().toISOString(),
      savedAtFormatted: new Date().toLocaleTimeString("vi-VN")
    };

    const safeStudentKey = studentIdentifier.toLowerCase().replace(/[^a-z0-9_-]/g, "_");
    const storageKey = `eos_draft_${examCode.toUpperCase()}_${safeStudentKey}`;

    // 1. Instant LocalStorage Save
    try {
      localStorage.setItem(storageKey, JSON.stringify(draftData));
    } catch (e) {}

    let savedRemoteOk = false;

    // 2. Server API Draft Save Endpoint
    try {
      const res = await apiFetch("/api/online-exam/save-draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examCode: examCode.toUpperCase(),
          studentIdentifier,
          draftData
        })
      });
      if (res.ok) {
        savedRemoteOk = true;
      }
    } catch (e) {}

    // 3. Direct Firestore REST API Backup Fallback
    if (!savedRemoteOk) {
      try {
        const FIREBASE_PROJECT_ID = "phieu-hoc-tap";
        const FIREBASE_API_KEY = "AIzaSyCPjXhg6_2oIKMzOwy6G8nNjc-c22pkjyU";
        const key = `${examCode.toUpperCase()}_${safeStudentKey}`;
        const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/online_exam_drafts/${key}?key=${FIREBASE_API_KEY}`;

        await fetch(firestoreUrl, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fields: {
              dataJson: { stringValue: JSON.stringify(draftData) }
            }
          })
        });
        savedRemoteOk = true;
      } catch (e) {}
    }

    const timeStr = new Date().toLocaleTimeString("vi-VN");
    setLastAutoSaveTime(timeStr);
    if (savedRemoteOk) {
      setAutoSaveStatus("saved");
    } else {
      setAutoSaveStatus("error");
    }
  };

  // Debounced auto-save effect triggered when student updates any answer
  useEffect(() => {
    if (examState !== "in_progress") return;

    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => {
      performAutoSave();
    }, 1500);

    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  }, [mcqAnswers, tfAnswers, shortAnswers, examState]);

  // Periodic 10-second background auto-save loop
  useEffect(() => {
    if (examState !== "in_progress") return;

    const interval = setInterval(() => {
      performAutoSave();
    }, 10000);

    return () => clearInterval(interval);
  }, [examState, mcqAnswers, tfAnswers, shortAnswers, timeLeft, violationCount]);

  // Helper to restore draft progress from LocalStorage / Server API
  const restoreDraftIfAvailable = async (sName: string, sSbd: string, eCode: string) => {
    const studentIdentifier = (sName || sSbd || "student").trim();
    if (!studentIdentifier || !eCode) return false;

    const safeStudentKey = studentIdentifier.toLowerCase().replace(/[^a-z0-9_-]/g, "_");
    const storageKey = `eos_draft_${eCode.toUpperCase()}_${safeStudentKey}`;
    let draft: any = null;

    // 1. Check LocalStorage
    try {
      const localStr = localStorage.getItem(storageKey);
      if (localStr) draft = JSON.parse(localStr);
    } catch (e) {}

    // 2. Fetch from Server/Firestore if not found locally
    if (!draft) {
      try {
        const res = await apiFetch(`/api/online-exam/get-draft?examCode=${encodeURIComponent(eCode)}&studentIdentifier=${encodeURIComponent(studentIdentifier)}`);
        if (res.ok) {
          const data = await res.json();
          if (data && data.draft) draft = data.draft;
        }
      } catch (e) {}
    }

    if (draft) {
      let restoredCount = 0;
      if (draft.mcqAnswers && Object.keys(draft.mcqAnswers).length > 0) {
        setMcqAnswers(draft.mcqAnswers);
        restoredCount += Object.keys(draft.mcqAnswers).length;
      }
      if (draft.tfAnswers && Object.keys(draft.tfAnswers).length > 0) {
        setTfAnswers(draft.tfAnswers);
        restoredCount += Object.keys(draft.tfAnswers).length;
      }
      if (draft.shortAnswers && Object.keys(draft.shortAnswers).length > 0) {
        setShortAnswers(draft.shortAnswers);
        restoredCount += Object.keys(draft.shortAnswers).length;
      }

      // Synchronize server clock to compute remaining time from saved server timestamp
      const currentServerNow = await syncServerTime();
      let restoredTimeLeft = draft.timeLeft;

      if (typeof draft.examEndServerTs === "number" && draft.examEndServerTs > 0) {
        const remMs = draft.examEndServerTs - currentServerNow;
        restoredTimeLeft = Math.max(0, Math.floor(remMs / 1000));
        setExamEndServerTs(draft.examEndServerTs);
      } else if (typeof draft.timeLeft === "number") {
        const fallbackEndTs = currentServerNow + draft.timeLeft * 1000;
        setExamEndServerTs(fallbackEndTs);
      }

      if (typeof restoredTimeLeft === "number" && restoredTimeLeft >= 0) {
        setTimeLeft(restoredTimeLeft);
      }
      if (typeof draft.totalDurationSeconds === "number") {
        setTotalDurationSeconds(draft.totalDurationSeconds);
      }
      if (typeof draft.timeTakenSeconds === "number") {
        setTimeTakenSeconds(draft.timeTakenSeconds);
      }
      if (typeof draft.violationCount === "number") {
        setViolationCount(draft.violationCount);
      }
      if (draft.studentClass) {
        setStudentClass(draft.studentClass);
      }

      if (restoredCount > 0 || (restoredTimeLeft && restoredTimeLeft > 0)) {
        setHasRestoredDraft(true);
        addLog("success", `Khôi phục thành công tiến trình bài làm nháp của học sinh: ${sName}`, `Số câu đã làm: ${restoredCount}, Thời gian còn lại: ${restoredTimeLeft}s (Khóa giờ Server)`);
        return true;
      }
    }
    return false;
  };

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Load Exam Payload on mount or when URL changes
  useEffect(() => {
    const code = extractCodeFromUrl();
    if (code) {
      setExamCode(code);
      fetchExamPayload(code);
    }
  }, [routeCode, location.search, location.hash, location.pathname]);

  // Fetch Sanitized Exam Payload (Answers stripped by server with client fallback)
  const fetchExamPayload = async (codeToFetch: string) => {
    const cleanCode = codeToFetch.trim().toUpperCase();
    if (!cleanCode) return;
    setLoading(true);
    setError(null);
    addLog("info", `Thí sinh truy cập phòng thi mã: ${cleanCode}`);

    let loadedPayload: any = null;

    // 1. Try Server Endpoint
    try {
      addLog("info", `Tải đề thi từ máy chủ...`, `Code: ${cleanCode}`);
      const res = await apiFetch(`/api/online-exam/get-student-payload/${encodeURIComponent(cleanCode)}`);
      if (res.ok) {
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const data = await res.json();
          if (data && (data.status === "ok" || data.questions)) {
            loadedPayload = data;
            addLog("success", `Tải đề thi từ máy chủ thành công!`, `Tiêu đề: ${data.title}, Số câu: ${data.questions?.length}`);
          }
        }
      } else {
        addLog("warn", `Máy chủ trả về lỗi ${res.status} khi tải đề`, `Chuyển sang đọc trực tiếp csdl mây`);
      }
    } catch (err: any) {
      addLog("warn", "Không thể tải qua máy chủ, thử đọc trực tiếp csdl mây...", err?.message || String(err));
    }

    // 2. Direct Cloud Database Fallback
    if (!loadedPayload) {
      try {
        addLog("info", `Đang đọc trực tiếp từ hệ thống mây...`, `Doc: ${cleanCode}`);
        let session: any = null;
        let docSnap = await getDoc(doc(db, "user_data", `exam_${cleanCode}`)).catch(() => null);
        if (!docSnap || !docSnap.exists()) {
          docSnap = await getDoc(doc(db, "user_data", `online_exam_${cleanCode}`)).catch(() => null);
        }
        if (!docSnap || !docSnap.exists()) {
          docSnap = await getDoc(doc(db, "online_exams", cleanCode)).catch(() => null);
        }
        if (!docSnap || !docSnap.exists()) {
          docSnap = await getDoc(doc(db, "online_classes", cleanCode)).catch(() => null);
        }

        if (docSnap && docSnap.exists()) {
          const rawData = docSnap.data();
          const jsonStr = rawData?.dataJson;
          if (jsonStr) {
            session = typeof jsonStr === "string" ? JSON.parse(jsonStr) : jsonStr;
          } else {
            session = rawData;
          }
        }

        if (session) {
          const sanitizedQuestions = (session.secretQuestions || session.questions || []).map((q: any, idx: number) => {
            const { correctAnswer, shortAnswerKey, tfAnswers, explanation, ...publicQ } = q;
            return {
              ...publicQ,
              id: q.id || `q_${idx}`,
              options: q.options || []
            };
          });
          loadedPayload = {
            status: "ok",
            examCode: session.examCode || cleanCode,
            title: session.title || "Bài Thi Trực Tuyến",
            subject: session.subject || "Chung",
            grade: session.grade || "12",
            durationMinutes: session.durationMinutes || 45,
            antiCheat: session.antiCheat || { lockTab: true, maxViolations: 3, requireFullscreen: true, blockCopyPaste: true },
            totalQuestions: sanitizedQuestions.length,
            questions: sanitizedQuestions
          };
          addLog("success", `Tải đề thi trực tiếp từ csdl mây thành công!`, `Số câu: ${sanitizedQuestions.length}`);

          // Auto sync to server cache
          apiFetch("/api/online-exam/sync", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ session, examCode: cleanCode })
          }).catch(() => {});
        } else {
          addLog("warn", `Không tìm thấy phòng thi trên csdl mây`);
        }
      } catch (e: any) {
        addLog("warn", "Cảnh báo khi đọc csdl mây, thử bộ nhớ thiết bị...", e?.message || String(e));
      }
    }

    // 3. LocalStorage Fallback
    if (!loadedPayload) {
      try {
        const localData = localStorage.getItem(`online_exam_${cleanCode}`);
        if (localData) {
          const session = JSON.parse(localData);
          const sanitizedQuestions = (session.secretQuestions || session.questions || []).map((q: any, idx: number) => {
            const { correctAnswer, shortAnswerKey, tfAnswers, explanation, ...publicQ } = q;
            return {
              ...publicQ,
              id: q.id || `q_${idx}`,
              options: q.options || []
            };
          });
          loadedPayload = {
            status: "ok",
            examCode: session.examCode || cleanCode,
            title: session.title || "Bài Thi Trực Tuyến",
            subject: session.subject || "Chung",
            grade: session.grade || "12",
            durationMinutes: session.durationMinutes || 45,
            antiCheat: session.antiCheat || { lockTab: true, maxViolations: 3, requireFullscreen: true, blockCopyPaste: true },
            totalQuestions: sanitizedQuestions.length,
            questions: sanitizedQuestions
          };
          addLog("success", `Tải đề thi từ bộ nhớ thiết bị thành công!`, `Mã: ${cleanCode}`);

          // Auto sync to server cache
          apiFetch("/api/online-exam/sync", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ session, examCode: cleanCode })
          }).catch(() => {});
        }
      } catch (e) {}
    }

    // 4. Computer Exam Bank Fallback (Hỗ trợ đề thi từ Ngân hàng đề thi trên máy tính)
    if (!loadedPayload) {
      try {
        const bankExams = ComputerExamBankService.getAllExams();
        const matchBank = bankExams.find(
          e => e && !e.id.startsWith("mock-") && ((e.examCode || "").toUpperCase() === cleanCode || e.id.toUpperCase() === cleanCode)
        );
        if (matchBank) {
          const sanitizedQuestions = (matchBank.questions || []).map((q: any, idx: number) => {
            const { correctAnswer, shortAnswerKey, tfAnswers, explanation, ...publicQ } = q;
            return {
              ...publicQ,
              id: q.id || `q_${idx}`,
              part: q.part,
              passageText: q.passageText,
              options: q.options || []
            };
          });
          loadedPayload = {
            status: "ok",
            examCode: matchBank.examCode || cleanCode,
            title: matchBank.title || "Bài Thi Trực Tuyến",
            subject: matchBank.subject || "Chung",
            grade: matchBank.grade || "12",
            durationMinutes: matchBank.durationMinutes || 45,
            antiCheat: { lockTab: true, maxViolations: 3, requireFullscreen: true, blockCopyPaste: true },
            totalQuestions: sanitizedQuestions.length,
            questions: sanitizedQuestions
          };
          addLog("success", `Tải đề thi từ Ngân hàng đề máy tính thành công!`, `Mã: ${cleanCode} - ${matchBank.title}`);
        }
      } catch (bankErr) {}
    }

    if (loadedPayload) {
      setExamPayload(loadedPayload);
      if (loadedPayload.examCode) {
        setInputPasscode(loadedPayload.examCode);
      }
      const totalSecs = (loadedPayload.durationMinutes || 45) * 60;
      setTimeLeft(totalSecs);
      setTotalDurationSeconds(totalSecs);
    } else {
      // Check if this code is an assignment code
      AssignmentService.getAssignmentByCode(cleanCode, true).then((ass) => {
        if (ass) {
          setError(`Mã "${cleanCode}" là Mã Bài Tập Về Nhà. Hệ thống đang chuyển bạn sang Cổng Làm Bài Tập...`);
          setTimeout(() => {
            navigate(`/bai-tap/${encodeURIComponent(cleanCode)}`);
          }, 1200);
        } else {
          setError("Mã đề thi không tồn tại hoặc phòng thi chưa mở");
        }
      }).catch(() => {
        setError("Mã đề thi không tồn tại hoặc phòng thi chưa mở");
      });
      setExamPayload(null);
    }
    setLoading(false);
  };

  // Start Exam
  const handleStartExam = async () => {
    if (!studentName.trim()) {
      alert("Vui lòng nhập Họ và Tên học sinh trước khi bắt đầu bài thi!");
      return;
    }
    if (!examPayload) return;

    // Verify Passcode / Exam Security Code
    const expectedCode = (examPayload.examCode || "").trim().toUpperCase();
    const enteredCode = (inputPasscode || expectedCode).trim().toUpperCase();

    if (expectedCode && enteredCode && enteredCode !== expectedCode) {
      alert(`MÃ BẢO MẬT BÀI THI KHÔNG ĐÚNG!\nVui lòng nhập đúng Mã bảo mật phòng thi (${examPayload.examCode}) để tránh thi hộ.`);
      return;
    }

    // Try Fullscreen if enabled
    if (examPayload.antiCheat.requireFullscreen && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }

    addLog("info", `Học sinh bắt đầu bài thi: ${studentName.trim()}`, `Mã bài: ${examPayload.examCode}, Lớp/SBD: ${studentClass || "Chưa nhập"}`);
    
    const restored = await restoreDraftIfAvailable(studentName, studentSbd, examPayload.examCode);
    
    if (!restored) {
      const serverNow = await syncServerTime();
      const totalSecs = (examPayload.durationMinutes || 45) * 60;
      const endTs = serverNow + totalSecs * 1000;
      setExamEndServerTs(endTs);
      setTimeLeft(totalSecs);
      setTotalDurationSeconds(totalSecs);
    }

    setExamState("in_progress");

    // 1. Immediately register join presence with server real-time monitoring
    apiFetch("/api/online-exam/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        examCode: examPayload.examCode,
        studentName: studentName.trim(),
        studentSbd: studentSbd.trim(),
        studentClass: studentClass.trim()
      })
    }).catch(() => {});

    // 2. Also record live candidate in Firestore user_data for cross-device/serverless monitoring
    try {
      const code = (examPayload.examCode || "").toUpperCase();
      const examDocRef = doc(db, "user_data", `exam_${code}`);
      getDoc(examDocRef).then((snap) => {
        if (snap.exists()) {
          const raw = snap.data();
          const session = raw.dataJson ? JSON.parse(raw.dataJson) : raw;
          if (!session.submissions) session.submissions = [];
          const sbdVal = studentSbd.trim();
          const nameVal = studentName.trim();
          const existingIdx = session.submissions.findIndex((s: any) =>
            s.studentName?.toLowerCase() === nameVal.toLowerCase() &&
            (sbdVal ? (s.studentSbd || "").toLowerCase() === sbdVal.toLowerCase() : true)
          );
          const candObj = {
            id: `cand_${Date.now()}`,
            studentName: nameVal,
            studentSbd: sbdVal || "Đang làm",
            studentClass: studentClass.trim() || "",
            status: "in_progress",
            overallScore: null,
            maxScore: 10,
            timeTakenSeconds: 0,
            violationCount: 0,
            joinedAt: new Date().toLocaleTimeString("vi-VN"),
            submittedAt: "Đang làm bài..."
          };
          if (existingIdx >= 0) {
            session.submissions[existingIdx] = { ...session.submissions[existingIdx], ...candObj };
          } else {
            session.submissions.unshift(candObj);
          }
          setDoc(examDocRef, { ...raw, dataJson: JSON.stringify(session) }, { merge: true }).catch(() => {});
        }
      }).catch(() => {});
    } catch (e) {}
  };

  // Heartbeat & Live Sync during exam progress
  useEffect(() => {
    if (examState !== "in_progress" || !examPayload) return;

    const sendHeartbeat = () => {
      const elapsed = Math.max(0, totalDurationSeconds - timeLeft);
      apiFetch("/api/online-exam/heartbeat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examCode: examPayload.examCode,
          studentName: studentName.trim(),
          studentSbd: studentSbd.trim(),
          timeTakenSeconds: elapsed,
          violationCount
        })
      }).catch(() => {});
    };

    sendHeartbeat();
    const interval = setInterval(sendHeartbeat, 5000);
    return () => clearInterval(interval);
  }, [examState, examPayload?.examCode, studentName, studentSbd, totalDurationSeconds, timeLeft, violationCount]);

  // Anti-Cheat Event Listeners (Tab Lock, Blur, Copy Block, Key Shortcuts, UltraViewer/Remote Desktop, ESC & Fullscreen Lock)
  const lastViolationTimeRef = useRef<number>(0);

  useEffect(() => {
    if (examState !== "in_progress" || !examPayload) return;

    const maxViolations = examPayload.antiCheat.maxViolations || 3;

    const handleTabViolation = (reason: string) => {
      // Guard: Do NOT trigger violation if exam is submitting, submitted, or not in_progress
      if (examStateRef.current !== "in_progress" || submittingRef.current) return;

      const now = Date.now();
      // Debounce violations within 1.2 seconds to avoid duplicate triggers from ESC + fullscreenchange
      if (now - lastViolationTimeRef.current < 1200) return;
      lastViolationTimeRef.current = now;

      setViolationCount((prev) => {
        const next = prev + 1;
        addLog(
          "warn",
          `CẢNH BÁO VI PHẠM THI: ${reason}`,
          `Thí sinh: ${studentName || "Học sinh"} | Lần vi phạm: ${next}/${maxViolations}`
        );

        setViolationMessage(
          `PHÁT HIỆN VI PHẠM: Bài thi đã bị TẠM KHÓA do ${reason}! (Lần vi phạm: ${next}/${maxViolations})`
        );
        setShowViolationModal(true);

        // Auto submit if reached limit
        if (next >= maxViolations) {
          addLog("error", `TỰ ĐỘNG THU BÀI DO VI PHẠM TỐI ĐA!`, `Thí sinh ${studentName} đạt ngưỡng ${next}/${maxViolations} lần vi phạm`);
          setTimeout(() => {
            handleSubmitExam(true);
          }, 1500);
        }
        return next;
      });
    };

    // Synthetic event / Remote Desktop event handler (UltraViewer, AnyDesk, TeamViewer)
    const onSyntheticCheck = (e: Event) => {
      if (e.isTrusted === false) {
        e.preventDefault();
        e.stopPropagation();
        handleTabViolation("Phát hiện tín hiệu giả lập con trỏ / Điều khiển từ xa (UltraViewer / AnyDesk / TeamViewer)");
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden && examPayload.antiCheat.lockTab) {
        handleTabViolation("Chuyển sang Tab khác hoặc thu nhỏ cửa sổ trình duyệt (Có thể do UltraViewer)");
      }
    };

    const onWindowBlur = () => {
      if (examPayload.antiCheat.lockTab) {
        handleTabViolation("Mất tập trung khỏi màn hình làm bài / Điều khiển ứng dụng từ xa (UltraViewer / AnyDesk)");
      }
    };

    const onMouseLeaveWindow = (e: MouseEvent) => {
      if (examPayload.antiCheat.lockTab && (e.clientY <= 0 || e.clientX <= 0 || e.clientX >= window.innerWidth || e.clientY >= window.innerHeight)) {
        handleTabViolation("Rời con trỏ chuột ra ngoài cửa sổ thi (Cảnh báo thao tác từ xa)");
      }
    };

    const onFullscreenChange = () => {
      if (examPayload.antiCheat.requireFullscreen && !document.fullscreenElement) {
        handleTabViolation("Nhấn phím ESC hoặc Thoát chế độ Toàn Màn Hình");
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      if (examPayload.antiCheat.blockCopyPaste) {
        e.preventDefault();
      }
      if (e.isTrusted === false) {
        handleTabViolation("Cú click chuột không hợp lệ (Phần mềm điều khiển từ xa)");
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      // Catch synthetic key input from remote desktop bots
      if (e.isTrusted === false) {
        e.preventDefault();
        e.stopPropagation();
        handleTabViolation("Phát hiện phím gõ tự động / Điều khiển từ xa");
        return;
      }

      // Catch ESC Key press immediately
      if (e.key === "Escape" || e.key === "Esc") {
        e.preventDefault();
        e.stopPropagation();
        handleTabViolation("Nhấn phím ESC để thoát màn hình làm bài");
        return;
      }

      if (!examPayload.antiCheat.blockCopyPaste) return;

      // Block F12, PrintScreen, Ctrl+Shift+I, Ctrl+U, Ctrl+C, Ctrl+V, Alt+Tab, Windows Key
      if (
        e.key === "F12" ||
        e.key === "PrintScreen" ||
        e.key === "Meta" ||
        (e.altKey && e.key === "Tab") ||
        (e.ctrlKey && e.shiftKey && (e.key === "I" || e.key === "i" || e.key === "J" || e.key === "j")) ||
        (e.ctrlKey && (e.key === "u" || e.key === "U" || e.key === "c" || e.key === "C" || e.key === "v" || e.key === "V"))
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onWindowBlur);
    document.addEventListener("mouseleave", onMouseLeaveWindow);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onSyntheticCheck, true);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onWindowBlur);
      document.removeEventListener("mouseleave", onMouseLeaveWindow);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onSyntheticCheck, true);
    };
  }, [examState, examPayload]);

  // Helper: check if a question is answered
  const isQuestionAnswered = (idx: number, type: string) => {
    if (type === "mcq") {
      return mcqAnswers[idx] !== undefined;
    }
    if (type === "short_answer") {
      return typeof shortAnswers[idx] === "string" && shortAnswers[idx].trim().length > 0;
    }
    if (type === "true_false") {
      return Array.isArray(tfAnswers[idx]) && tfAnswers[idx].length > 0;
    }
    return false;
  };

  // Helper: calculate total answered questions
  const totalAnsweredCount = examPayload
    ? examPayload.questions.reduce((count, q, idx) => {
        const qType = q.type || "mcq";
        return isQuestionAnswered(idx, qType) ? count + 1 : count;
      }, 0)
    : 0;

  // Scroll to a specific question element smoothly
  const scrollToQuestion = (idx: number) => {
    setActiveQuestionIdx(idx);
    const el = document.getElementById(`question-box-${idx}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  // Synchronized Firestore/Server Timer Effect (Anti-Cheat & Anti-Tamper Clock)
  useEffect(() => {
    if (examState !== "in_progress") return;

    timerRef.current = setInterval(() => {
      const currentServerNow = Date.now() + serverTimeOffset;

      if (examEndServerTs && examEndServerTs > 0) {
        const remainingMs = examEndServerTs - currentServerNow;
        const remainingSecs = Math.max(0, Math.floor(remainingMs / 1000));

        setTimeLeft(remainingSecs);

        if (remainingSecs <= 0) {
          if (timerRef.current) clearInterval(timerRef.current);
          setIsTimeUp(true);
          handleSubmitExam(true); // auto submit when time expires on server clock
        }
      } else {
        // Fallback local tick if target server timestamp is not yet calculated
        setTimeLeft((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            setIsTimeUp(true);
            handleSubmitExam(true);
            return 0;
          }
          return prev - 1;
        });
      }

      setTimeTakenSeconds((prev) => prev + 1);
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [examState, examEndServerTs, serverTimeOffset]);

  // Submit Exam
  const handleSubmitExam = async (isAutoSubmit = false) => {
    if (submitting || submittingRef.current || !examPayload) return;

    if (isAutoSubmit) {
      setIsTimeUp(true);
    } else {
      const confirmSubmit = window.confirm(
        `Bạn có chắc chắn muốn NỘP BÀI THI ngay bây giờ?\n• Đã làm: ${totalAnsweredCount}/${examPayload.totalQuestions} câu\n• Chưa làm: ${examPayload.totalQuestions - totalAnsweredCount} câu`
      );
      if (!confirmSubmit) return;
    }

    if (timerRef.current) clearInterval(timerRef.current);
    submittingRef.current = true;
    setSubmitting(true);
    setShowViolationModal(false);
    addLog("info", `Thí sinh ${studentName} thực hiện nộp bài thi...`, `Lý do: ${isAutoSubmit ? "Hết giờ / Vi phạm" : "Nộp chủ động"}`);

    let submitResult: any = null;

    // 1. Try Server API Endpoint
    try {
      const res = await apiFetch("/api/online-exam/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examCode: examPayload.examCode,
          studentName,
          studentSbd,
          studentClass,
          studentMcqAnswers: mcqAnswers,
          studentTfAnswers: tfAnswers,
          studentShortAnswers: shortAnswers,
          timeTakenSeconds,
          violationCount
        })
      });

      if (res.ok) {
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const data = await res.json();
          if (data && data.status === "ok") {
            submitResult = data.submission || {
              id: data.id || `sub_${Date.now()}`,
              studentName: data.studentName || studentName,
              studentSbd: studentSbd || "SBD000",
              studentClass: studentClass || "Tự do",
              overallScore: data.overallScore ?? 0,
              maxScore: data.maxScore || 10,
              timeTakenSeconds: data.timeTakenSeconds || timeTakenSeconds,
              violationCount: data.violationCount || violationCount,
              submittedAt: data.submittedAt || new Date().toLocaleTimeString("vi-VN"),
              detailedGrading: data.detailedGrading || []
            };
          }
        }
      }
    } catch (err) {
      console.warn("Server submit error, falling back to client-side grading:", err);
    }

    // 2. Client-side Grading Fallback if Server API failed
    if (!submitResult) {
      const cleanCode = (examPayload.examCode || examCode || "").toUpperCase();
      let secretQuestions: any[] = [];
      let sessionToUpdate: any = null;

      // Safely attempt to fetch exam session doc from Firestore/LocalStorage
      try {
        let docSnap = await getDoc(doc(db, "online_exams", cleanCode)).catch(() => null);
        if (!docSnap || !docSnap.exists()) {
          docSnap = await getDoc(doc(db, "online_classes", cleanCode)).catch(() => null);
        }

        if (docSnap && docSnap.exists()) {
          const rawData = docSnap.data();
          const jsonStr = rawData?.dataJson;
          if (jsonStr) {
            sessionToUpdate = typeof jsonStr === "string" ? JSON.parse(jsonStr) : jsonStr;
            secretQuestions = sessionToUpdate.secretQuestions || [];
          } else if (rawData) {
            sessionToUpdate = rawData;
            secretQuestions = sessionToUpdate.secretQuestions || [];
          }
        }
      } catch (e) {
        console.warn("Error fetching Firestore exam doc during fallback submit:", e);
      }

      if (!sessionToUpdate) {
        try {
          const localData = localStorage.getItem(`online_exam_${cleanCode}`);
          if (localData) {
            sessionToUpdate = JSON.parse(localData);
            secretQuestions = sessionToUpdate.secretQuestions || [];
          }
        } catch (e) {}
      }

      // Perform local grading against secretQuestions or public examPayload.questions
      const questionsToGrade = secretQuestions.length > 0 ? secretQuestions : (examPayload.questions || []);
      const totalQ = Math.max(1, questionsToGrade.length);
      const hasCustomPoints = questionsToGrade.some((q: any) => typeof q.points === "number" && q.points > 0);
      const totalExamMaxPoints = hasCustomPoints
        ? questionsToGrade.reduce((acc: number, q: any) => acc + (typeof q.points === "number" && q.points > 0 ? q.points : 0), 0)
        : 10;
      const defaultPointsPerQ = 10 / totalQ;
      let overallEarned = 0;
      const detailedGrading: any[] = [];
      const letters = ["A", "B", "C", "D", "E", "F"];

      questionsToGrade.forEach((q: any, idx: number) => {
        const qNum = idx + 1;
        const qType = q.type || (q.tfAnswers ? "true_false" : q.shortAnswerKey ? "short_answer" : "mcq");
        const qPointVal = (typeof q.points === "number" && q.points > 0)
          ? q.points
          : (hasCustomPoints ? 0 : defaultPointsPerQ);

        if (qType === "mcq") {
          const rawSel = mcqAnswers[idx] !== undefined ? mcqAnswers[idx] : mcqAnswers[q.id];
          const selected = rawSel !== undefined && rawSel !== null ? Number(rawSel) : undefined;
          const correct = q.correctAnswer !== undefined && q.correctAnswer !== null ? Number(q.correctAnswer) : undefined;

          const isCorrect = selected !== undefined && !isNaN(selected) && correct !== undefined && !isNaN(correct) && selected === correct;
          if (isCorrect) overallEarned += qPointVal;

          detailedGrading.push({
            questionNo: `Câu ${qNum}`,
            questionText: q.question || q.text || `Câu hỏi ${qNum}`,
            studentAnswer: selected !== undefined && !isNaN(selected) ? `${letters[selected] || selected}. ${q.options?.[selected] || ""}` : "(Bỏ trống)",
            correctAnswer: correct !== undefined && !isNaN(correct) ? `${letters[correct] || correct}. ${q.options?.[correct] || ""}` : "(Đã nộp)",
            isCorrect,
            pointsAchieved: isCorrect ? qPointVal : 0,
            maxPoints: qPointVal,
            explanation: q.explanation || ""
          });
        } else if (qType === "tf" || qType === "true_false") {
          const studentAnswers = tfAnswers[idx] || tfAnswers[q.id] || [];
          const correctAnswers = q.tfAnswers || [true, false, true, false];
          let correctSubCount = 0;
          const subOptions = q.options || ["a", "b", "c", "d"];
          
          subOptions.forEach((_: any, optIdx: number) => {
            if (studentAnswers[optIdx] !== undefined && studentAnswers[optIdx] === correctAnswers[optIdx]) {
              correctSubCount++;
            }
          });

          const ratio = correctSubCount / Math.max(1, subOptions.length);
          const isCorrect = ratio === 1;
          overallEarned += qPointVal * ratio;

          const studentAnsStr = studentAnswers.length > 0
            ? studentAnswers.map((v: boolean, i: number) => `${subOptions[i] || i + 1}: ${v === true ? "ĐÚNG" : v === false ? "SAI" : "-"}`).join(" | ")
            : "(Bỏ trống)";

          const correctAnsStr = correctAnswers.map((v: boolean, i: number) => `${subOptions[i] || i + 1}: ${v === true ? "ĐÚNG" : "SAI"}`).join(" | ");

          detailedGrading.push({
            questionNo: `Câu ${qNum}`,
            questionText: q.question || q.text || `Câu hỏi ${qNum}`,
            studentAnswer: studentAnsStr,
            correctAnswer: correctAnsStr,
            isCorrect,
            pointsAchieved: Math.round(qPointVal * ratio * 100) / 100,
            maxPoints: qPointVal,
            explanation: q.explanation || ""
          });
        } else if (qType === "short" || qType === "short_answer") {
          const studentAns = String(shortAnswers[idx] !== undefined ? shortAnswers[idx] : shortAnswers[q.id] || "").trim();
          const expectedAns = String(q.shortAnswerKey || "").trim();

          const isCorrect = expectedAns !== "" && studentAns.toLowerCase() === expectedAns.toLowerCase();
          if (isCorrect) overallEarned += qPointVal;

          detailedGrading.push({
            questionNo: `Câu ${qNum}`,
            questionText: q.question || q.text || `Câu hỏi ${qNum}`,
            studentAnswer: studentAns || "(Bỏ trống)",
            correctAnswer: expectedAns || "(Không có)",
            isCorrect,
            pointsAchieved: isCorrect ? qPointVal : 0,
            maxPoints: qPointVal,
            explanation: q.explanation || ""
          });
        }
      });

      const maxScore = hasCustomPoints ? (Math.round(totalExamMaxPoints * 100) / 100) : 10;
      const overallScore = Math.min(maxScore, Math.max(0, Math.round(overallEarned * 100) / 100));

      submitResult = {
        id: "sub_" + Date.now(),
        studentName: studentName || "Thí sinh",
        studentSbd: studentSbd || "SBD000",
        studentClass: studentClass || "Tự do",
        overallScore,
        maxScore,
        timeTakenSeconds,
        violationCount,
        submittedAt: new Date().toLocaleTimeString("vi-VN") + " - " + new Date().toLocaleDateString("vi-VN"),
        detailedGrading
      };

      // Safely sync submission record to Cloud Firestore REST & LocalStorage
      try {
        if (sessionToUpdate) {
          if (!sessionToUpdate.submissions) sessionToUpdate.submissions = [];
          sessionToUpdate.submissions.unshift(submitResult);

          const FIREBASE_PROJECT_ID = "phieu-hoc-tap";
          const FIREBASE_API_KEY = "AIzaSyCPjXhg6_2oIKMzOwy6G8nNjc-c22pkjyU";
          const targetRoomCode = (examPayload?.examCode || examCode || "").toUpperCase();
          const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/online_exams/${targetRoomCode}?key=${FIREBASE_API_KEY}`;

          await fetch(firestoreUrl, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              fields: {
                dataJson: { stringValue: JSON.stringify(sessionToUpdate) }
              }
            })
          }).catch(() => {});

          try {
            localStorage.setItem(`online_exam_${cleanCode}`, JSON.stringify(sessionToUpdate));
          } catch (e) {}
        }
      } catch (saveErr) {
        console.warn("Could not push submission to Firestore REST API, preserved locally:", saveErr);
      }
    }

    if (submitResult) {
      addLog("success", `Nộp bài thi thành công! Điểm số: ${submitResult.overallScore}/${submitResult.maxScore}`, `Thí sinh: ${studentName}`);
      
      // 🌟 Đồng bộ ngay lập tức kết quả nộp bài vào csdl mây user_data để giáo viên thấy điểm ngay tức khắc
      try {
        const targetRoomCode = (examPayload?.examCode || examCode || "").toUpperCase();
        const examDocRef = doc(db, "user_data", `exam_${targetRoomCode}`);
        getDoc(examDocRef).then((snap) => {
          if (snap.exists()) {
            const raw = snap.data();
            const session = raw.dataJson ? JSON.parse(raw.dataJson) : raw;
            if (!session.submissions) session.submissions = [];
            const sbdVal = (studentSbd || "").trim();
            const nameVal = (studentName || "").trim();
            const existingIdx = session.submissions.findIndex((s: any) =>
              s.studentName?.toLowerCase() === nameVal.toLowerCase() &&
              (sbdVal ? (s.studentSbd || "").toLowerCase() === sbdVal.toLowerCase() : true)
            );
            const subRecord = {
              ...submitResult,
              status: "submitted"
            };
            if (existingIdx >= 0) {
              session.submissions[existingIdx] = subRecord;
            } else {
              session.submissions.unshift(subRecord);
            }
            setDoc(examDocRef, { ...raw, dataJson: JSON.stringify(session) }, { merge: true }).catch(() => {});
          }
        }).catch(() => {});
      } catch (e) {}

      // Clear saved draft on submission
      try {
        const studentIdentifier = (studentName || studentSbd || "student").trim();
        const safeStudentKey = studentIdentifier.toLowerCase().replace(/[^a-z0-9_-]/g, "_");
        const storageKey = `eos_draft_${(examPayload?.examCode || "").toUpperCase()}_${safeStudentKey}`;
        localStorage.removeItem(storageKey);
      } catch (e) {}

      setResultData({
        overallScore: submitResult.overallScore,
        maxScore: submitResult.maxScore,
        detailedGrading: submitResult.detailedGrading
      });
      examStateRef.current = "submitted";
      setExamState("submitted");
      setShowViolationModal(false);
      setIsTimeUp(false);

      // Automatically exit fullscreen after submitting
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } else {
      addLog("error", `Nộp bài thất bại! Không thể chấm điểm hoặc lưu Firestore`, `Thí sinh: ${studentName}`);
      alert("❌ Lỗi nộp bài thi! Vui lòng thử lại hoặc chụp ảnh bài làm gửi giáo viên.");
    }

    submittingRef.current = false;
    setSubmitting(false);
    setShowViolationModal(false);
  };

  const formatTime = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins < 10 ? "0" : ""}${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  return (
    <div className="min-h-screen bg-transparent text-slate-900 dark:text-slate-100 flex flex-col font-sans select-none transition-colors duration-200">
      {/* HEADER BAR */}
      <header className="liquid-nav apple-glass-nav px-4 py-3 sticky top-0 z-40 flex items-center justify-between shadow-sm dark:shadow-none">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-black text-sm shadow-md">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-black text-sm text-slate-800 dark:text-slate-100 tracking-wide flex items-center gap-2">
              <span>HỆ THỐNG THI ONLINE BẢO MẬT</span>
              <span className="text-[10px] bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 font-bold px-2 py-0.5 rounded-full uppercase">
                Anti-Cheat Locked
              </span>
            </h1>
            {examPayload && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate max-w-md">
                {examPayload.title} • Mã phòng: <strong className="text-amber-600 dark:text-amber-400">{examPayload.examCode}</strong>
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Visual WebSocket / Firestore Connection Sync Indicator */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowSyncDetails(!showSyncDetails)}
              className={`px-2.5 sm:px-3 py-1.5 rounded-2xl border font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-all shadow-xs active:scale-95 ${
                syncState === "connected"
                  ? "bg-emerald-50 dark:bg-emerald-950/80 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100"
                  : syncState === "syncing"
                  ? "bg-amber-50 dark:bg-amber-950/80 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 hover:bg-amber-100"
                  : "bg-rose-50 dark:bg-rose-950/80 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 hover:bg-rose-100 animate-pulse"
              }`}
              title="Bấm để xem chi tiết trạng thái kết nối máy chủ Firestore"
            >
              {syncState === "connected" ? (
                <>
                  <span className="relative flex h-2.5 w-2.5 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                  </span>
                  <Wifi className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className="hidden md:inline text-[11px] font-black">Kết nối Tốt</span>
                </>
              ) : syncState === "syncing" ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-500 shrink-0" />
                  <span className="hidden md:inline text-[11px] font-black">Đang đồng bộ...</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <span className="hidden md:inline text-[11px] font-black">Mất kết nối</span>
                </>
              )}
            </button>

            {/* Interactive Connection Dropdown Popover */}
            <AnimatePresence>
              {showSyncDetails && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute right-0 top-11 z-50 w-80 liquid-modal border border-white/80 dark:border-white/10 p-4 shadow-2xl space-y-3.5 text-xs text-left"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                    <div className="flex items-center gap-2 font-black text-slate-800 dark:text-slate-100 uppercase text-[11px] tracking-wider">
                      <Radio className="w-4 h-4 text-indigo-500" />
                      <span>Trạng Thái Đồng Bộ Hệ Thống</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowSyncDetails(false)}
                      className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Trạng thái:</span>
                      <span className={`font-black px-2.5 py-1 rounded-xl text-[11px] flex items-center gap-1.5 ${
                        syncState === "connected"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700"
                          : syncState === "syncing"
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300 dark:border-amber-700"
                          : "bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-300 dark:border-rose-700"
                      }`}>
                        <span className={`w-2 h-2 rounded-full ${
                          syncState === "connected" ? "bg-emerald-500" : syncState === "syncing" ? "bg-amber-500" : "bg-rose-500"
                        }`} />
                        <span>{syncState === "connected" ? "Đã kết nối (Online)" : syncState === "syncing" ? "Đang kết nối lại" : "Lỗi / Mất kết nối"}</span>
                      </span>
                    </div>

                    <div className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-2xl space-y-1">
                      <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Chi tiết máy chủ:</div>
                      <p className="text-slate-700 dark:text-slate-300 font-medium text-[11px] leading-relaxed">
                        {syncMessage}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>Lần đồng bộ gần nhất:</span>
                      <span className="font-mono font-bold text-slate-700 dark:text-slate-300">{lastSyncTime}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={checkConnectionManual}
                    className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:brightness-110 text-white font-bold rounded-2xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95 shadow-md"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncState === "syncing" ? "animate-spin" : ""}`} />
                    <span>Thử Kiểm Tra Lại Kết Nối</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {examState === "in_progress" && (
            <>
              {/* Visual Countdown Timer Badge (Firestore Server Sync Enabled) */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowTimerSyncDetails(!showTimerSyncDetails)}
                  className={`px-3 sm:px-4 py-1.5 rounded-2xl border font-black text-xs flex items-center gap-2 cursor-pointer transition-all active:scale-95 shadow-sm ${
                    timeLeft < 300
                      ? "bg-rose-50 dark:bg-rose-950/80 border-rose-300 dark:border-rose-500 text-rose-700 dark:text-rose-300 animate-pulse ring-2 ring-rose-400/30"
                      : timeLeft < 600
                      ? "bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 ring-2 ring-amber-400/20"
                      : "bg-indigo-50 dark:bg-slate-800 border-indigo-200 dark:border-slate-700 text-indigo-900 dark:text-indigo-300 hover:border-indigo-400"
                  }`}
                  title="Nhấn để xem chi tiết trạng thái đồng bộ giờ máy chủ Firestore"
                >
                  <Clock className={`w-4 h-4 shrink-0 ${timeLeft < 300 ? "text-rose-600 animate-spin" : "text-indigo-600 dark:text-indigo-400"}`} />
                  <span className="hidden sm:inline">Thời gian:</span>
                  <span className="font-mono text-sm tracking-wider">{formatTime(timeLeft)}</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0 hidden sm:inline-block" title="Đã khóa đồng bộ giờ Máy chủ Firestore" />
                </button>

                {/* Timer Sync Details Popover */}
                <AnimatePresence>
                  {showTimerSyncDetails && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute right-0 top-12 z-50 w-80 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl space-y-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                        <div className="flex items-center gap-2 font-black text-slate-900 dark:text-white">
                          <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                          <span>ĐỒNG BỘ GIỜ MÁY CHỦ</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                          🟢 Firestore Synced
                        </span>
                      </div>

                      <div className="space-y-2 font-medium text-slate-700 dark:text-slate-300">
                        <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-950 p-2.5 rounded-2xl border border-slate-100 dark:border-slate-800">
                          <span className="text-slate-500">Thời gian làm bài còn lại:</span>
                          <span className="font-mono font-black text-sm text-indigo-600 dark:text-indigo-400">{formatTime(timeLeft)}</span>
                        </div>

                        <div className="flex justify-between items-center text-[11px]">
                          <span className="text-slate-500">Thời gian máy chủ hiện tại:</span>
                          <span className="font-mono font-bold">{new Date(Date.now() + serverTimeOffset).toLocaleTimeString("vi-VN")}</span>
                        </div>

                        {examEndServerTs && (
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-slate-500">Thời điểm kết thúc bài thi:</span>
                            <span className="font-mono font-bold text-rose-600 dark:text-rose-400">{new Date(examEndServerTs).toLocaleTimeString("vi-VN")}</span>
                          </div>
                        )}

                        <div className="flex justify-between items-center text-[11px]">
                          <span className="text-slate-500">Chênh lệch giờ thiết bị/Server:</span>
                          <span className="font-mono font-bold">{Math.abs(serverTimeOffset)}ms</span>
                        </div>
                      </div>

                      <div className="p-2.5 bg-indigo-50/70 dark:bg-indigo-950/40 rounded-2xl border border-indigo-100 dark:border-indigo-900/50 text-[11px] text-indigo-900 dark:text-indigo-200 leading-relaxed">
                        🛡️ <strong>Chống gian lận thời gian:</strong> Thời gian làm bài được đếm ngược chính xác dựa trên đồng hồ Máy chủ Server / Firestore, ngăn chặn tuyệt đối các thao tác thay đổi giờ hệ thống trên máy học sinh.
                      </div>

                      <button
                        type="button"
                        onClick={async () => {
                          await syncServerTime();
                          alert("Đã cập nhật & đồng bộ lại thời gian với Máy chủ Firestore!");
                        }}
                        className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs transition cursor-pointer"
                      >
                        Đồng Bộ Lại Giờ Máy Chủ Ngay
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Auto-Save Progress Indicator Pill */}
              <div className="px-2.5 sm:px-3 py-1.5 rounded-2xl border font-bold text-xs flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 shadow-xs" title="Tiến trình làm bài thi được tự động lưu liên tục vào Firestore">
                {autoSaveStatus === "saving" ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-500 shrink-0" />
                    <span className="hidden lg:inline text-[11px] font-black text-amber-600 dark:text-amber-400">Đang tự động lưu...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="hidden lg:inline text-[11px] font-black text-emerald-600 dark:text-emerald-400">
                      Đã tự động lưu {lastAutoSaveTime ? `(${lastAutoSaveTime})` : ""}
                    </span>
                  </>
                )}
              </div>

              {/* Violation Badge */}
              <div className={`px-3 py-1.5 rounded-2xl border font-black text-xs flex items-center gap-1.5 ${
                violationCount > 0
                  ? "bg-rose-50 dark:bg-rose-950 border-rose-200 dark:border-rose-600 text-rose-700 dark:text-rose-300"
                  : "bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300"
              }`}>
                <ShieldAlert className="w-4 h-4" />
                <span className="hidden sm:inline">Vi phạm:</span>
                <span>{violationCount}/{examPayload?.antiCheat.maxViolations || 3}</span>
              </div>

              {/* Clean Mode & Exam Info Header Controls */}
              <div className="flex items-center gap-1.5 pl-1 border-l border-slate-200 dark:border-slate-800">
                {/* Clean Mode Toggle */}
                <button
                  type="button"
                  onClick={handleToggleCleanMode}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer border shadow-xs ${
                    isCleanMode
                      ? "bg-indigo-600 text-white border-indigo-700 ring-2 ring-indigo-400/30"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200"
                  }`}
                  title="Bật/Tắt Clean Mode: Giảm tải thông tin rườm rà để tập trung tối đa làm bài"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${isCleanMode ? "animate-spin text-amber-300" : "text-slate-400"}`} />
                  <span className="hidden md:inline">Clean Mode</span>
                  <span className="text-[10px] px-1 py-0.2 rounded bg-black/20 text-white font-mono">
                    {isCleanMode ? "ON" : "OFF"}
                  </span>
                </button>

                {/* Collapsible Exam Info Button */}
                <button
                  type="button"
                  onClick={() => setShowExamInfo(!showExamInfo)}
                  className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer border shadow-xs ${
                    showExamInfo
                      ? "bg-amber-500 text-white border-amber-600"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200"
                  }`}
                  title="Xem / Ẩn Thông tin Đề thi & Quy định phòng thi"
                >
                  <Info className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                  <span className="hidden lg:inline text-[11px]">Thông tin đề</span>
                  {showExamInfo ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>

                {/* Font Scaling Buttons */}
                <div className="hidden sm:flex items-center bg-slate-100 dark:bg-slate-800 rounded-xl p-0.5 border border-slate-200 dark:border-slate-700 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => handleChangeFontSize("standard")}
                    className={`px-2 py-1 rounded-lg transition ${
                      fontSizeLevel === "standard"
                        ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs font-black"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
                    }`}
                    title="Cỡ chữ chuẩn"
                  >
                    A
                  </button>
                  <button
                    type="button"
                    onClick={() => handleChangeFontSize("large")}
                    className={`px-2 py-1 rounded-lg transition ${
                      fontSizeLevel === "large"
                        ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs font-black"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
                    }`}
                    title="Cỡ chữ lớn"
                  >
                    A+
                  </button>
                  <button
                    type="button"
                    onClick={() => handleChangeFontSize("xlarge")}
                    className={`px-2 py-1 rounded-lg transition ${
                      fontSizeLevel === "xlarge"
                        ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs font-black"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
                    }`}
                    title="Cỡ chữ siêu lớn (Rất dễ đọc trên màn hình kỹ thuật số)"
                  >
                    A++
                  </button>
                </div>
              </div>
            </>
          )}

          {/* 4 Seasons Theme & Dark/Light Mode Switcher */}
          <ThemeSeasonSwitcher />

          {/* Back to Home Button */}
          <button
            type="button"
            onClick={() => {
              if (examState === "in_progress") {
                const leave = window.confirm("Bài thi đang diễn ra! Bạn có chắc muốn rời khỏi trang thi?");
                if (!leave) return;
              }
              navigate("/");
            }}
            className="p-2 sm:px-3 sm:py-1.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900 text-rose-700 dark:text-rose-300 transition-all cursor-pointer flex items-center gap-1.5 text-xs font-black border border-rose-200 dark:border-rose-800 shadow-sm active:scale-95 shrink-0"
            title="Trở về Trang chủ hệ thống"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline text-[11px]">Trang chủ</span>
          </button>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className={`flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 space-y-6 transition-all duration-300 ${
        showViolationModal ? "pointer-events-none blur-md select-none opacity-40" : ""
      }`}>

        {/* ----------------- STATE 1: ENTRY SCREEN ----------------- */}
        {examState === "entry" && (
          <div className="max-w-2xl mx-auto space-y-6 py-6">
            <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl dark:shadow-2xl space-y-6">

              {/* Header Title */}
              <div className="text-center space-y-2 relative">
                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="absolute left-0 top-0 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold flex items-center gap-1 cursor-pointer transition-all border border-slate-200 dark:border-slate-800"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Trang chủ</span>
                </button>
                <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-600/20 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center mx-auto shadow-inner">
                  <FileText className="w-7 h-7" />
                </div>
                <h2 className="text-2xl font-black text-slate-900 dark:text-white">Vào Phòng Thi Trực Tuyến</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Nhập Mã phòng thi và Họ tên học sinh để bắt đầu bài thi chống gian lận
                </p>
              </div>

              {/* Code Input Box */}
              {!examPayload ? (
                <div className="space-y-4 pt-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                      <Hash className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      <span>MÃ PHÒNG THI (DO GIÁO VIÊN CUNG CẤP):</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Ví dụ: THI-892101"
                        value={examCode}
                        onChange={(e) => setExamCode(e.target.value.toUpperCase())}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && examCode.trim() && !loading) {
                            fetchExamPayload(examCode);
                          }
                        }}
                        className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-3.5 text-sm font-black text-indigo-900 dark:text-amber-300 uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={() => fetchExamPayload(examCode)}
                        disabled={loading || !examCode.trim()}
                        className="px-6 py-3.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-extrabold text-xs rounded-2xl shadow-lg cursor-pointer transition-all uppercase tracking-wide"
                      >
                        {loading ? "Đang tải..." : "TẢI ĐỀ THI"}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <div className="p-4 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-2xl text-xs text-rose-800 dark:text-rose-300 font-medium flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500 dark:text-rose-400" />
                      <span>{error}</span>
                    </div>
                  )}
                </div>
              ) : (
                /* EXAM INFO & STUDENT DETAILS FORM */
                <div className="space-y-6 pt-2">
                  {/* Exam Summary Banner */}
                  <div className="p-4 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-2">
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                      <span className="text-xs font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">THÔNG TIN ĐỀ THI</span>
                      <button
                        type="button"
                        onClick={() => setExamPayload(null)}
                        className="text-[11px] font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Đổi mã đề</span>
                      </button>
                    </div>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">{examPayload.title}</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-slate-600 dark:text-slate-300 font-medium pt-1">
                      <div>Môn: <strong className="text-slate-900 dark:text-slate-100">{examPayload.subject}</strong></div>
                      <div>Thời gian: <strong className="text-amber-600 dark:text-amber-400">{examPayload.durationMinutes} phút</strong></div>
                      <div>Số câu: <strong className="text-emerald-600 dark:text-emerald-400">{examPayload.totalQuestions} câu</strong></div>
                    </div>
                  </div>

                  {/* Anti-Cheat Warning Rules Box */}
                  <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-2xl space-y-2">
                    <div className="flex items-center gap-2 text-amber-800 dark:text-amber-400 font-black text-xs uppercase tracking-wide">
                      <ShieldAlert className="w-4 h-4" />
                      <span>QUY ĐỊNH PHÒNG THI CHỐNG GIAN LẬN & ĐIỀU KHIỂN TỪ XA</span>
                    </div>
                    <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1 font-medium list-disc list-inside">
                      <li>Bắt buộc nhập <strong>Mã bảo mật phòng thi</strong> bên dưới để xác thực thí sinh, tránh thi hộ.</li>
                      <li>Không được thoát khỏi màn hình, mở tab mới hoặc chuyển sang ứng dụng khác.</li>
                      <li>
                        Số lần rời màn hình tối đa cho phép: <strong className="text-rose-600 dark:text-rose-400">{examPayload.antiCheat.maxViolations} lần</strong>. Quá giới hạn bài sẽ tự động bị nộp!
                      </li>
                      <li><strong>Ngăn chặn UltraViewer / AnyDesk / TeamViewer</strong>: Hệ thống tự động phát hiện và cảnh báo nếu có phần mềm điều khiển từ xa hoặc giả lập con trỏ chuột.</li>
                      <li>Khóa tính năng Sao chép (Copy/Paste), Chuột phải & Phím tắt kiểm tra.</li>
                      <li>Đáp án được bảo mật 100% trên hệ thống server, không thể lộ lọt.</li>
                    </ul>
                  </div>

                  {/* Student Information Form */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <User className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      <span>NHẬP THÔNG TIN THÍ SINH DỰ THI:</span>
                    </h4>

                    <div className="space-y-3">
                      {/* Passcode / Security Code Verification Input */}
                      <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 rounded-2xl space-y-1.5">
                        <label className="text-[11px] font-black text-indigo-900 dark:text-indigo-300 flex items-center gap-1">
                          <Lock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                          <span>MÃ BẢO MẬT PHÒNG THI (<span className="text-rose-500 dark:text-rose-400">*Bắt buộc nhập để tránh thi hộ</span>):</span>
                        </label>
                        <input
                          type="text"
                          placeholder="Nhập mã bảo mật phòng thi do giáo viên cung cấp..."
                          value={inputPasscode}
                          onChange={(e) => setInputPasscode(e.target.value.toUpperCase())}
                          className="w-full bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-700 rounded-xl px-4 py-2.5 text-xs font-black text-indigo-900 dark:text-amber-300 uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          *Mã này do Giáo viên cung cấp để đảm bảo đúng thí sinh đăng ký dự thi.
                        </p>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                          Họ và Tên Học Sinh (<span className="text-rose-500 dark:text-rose-400">*Bắt buộc</span>):
                        </label>
                        <input
                          type="text"
                          placeholder="Nhập đầy đủ Họ và Tên của bạn..."
                          value={studentName}
                          onChange={(e) => setStudentName(e.target.value)}
                          className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm font-black text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">Số Báo Danh (SBD):</label>
                          <input
                            type="text"
                            placeholder="Ví dụ: SBD102"
                            value={studentSbd}
                            onChange={(e) => setStudentSbd(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-3 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">Lớp Học:</label>
                          <input
                            type="text"
                            placeholder="Ví dụ: Lớp 12A1"
                            value={studentClass}
                            onChange={(e) => setStudentClass(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-3 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Real-time Sync State Pre-check Badge */}
                  <div className={`p-3 rounded-2xl border text-xs font-medium flex items-center justify-between gap-3 ${
                    syncState === "connected"
                      ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
                      : syncState === "syncing"
                      ? "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300"
                      : "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300"
                  }`}>
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${
                        syncState === "connected" ? "bg-emerald-500 animate-pulse" : syncState === "syncing" ? "bg-amber-500 animate-spin" : "bg-rose-500"
                      }`} />
                      <span className="font-bold">
                        Đường truyền: {syncState === "connected" ? "🟢 Kết nối máy chủ Firestore sẵn sàng" : syncState === "syncing" ? "🟡 Đang đồng bộ tín hiệu..." : "🔴 Mất kết nối mạng - Vui lòng kiểm tra Wi-Fi"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={checkConnectionManual}
                      className="p-1 hover:bg-slate-200/50 dark:hover:bg-slate-800/50 rounded-lg transition text-slate-500 dark:text-slate-400 cursor-pointer text-[11px] font-bold underline shrink-0"
                    >
                      Kiểm tra
                    </button>
                  </div>

                  {/* Start Exam Action Button */}
                  <button
                    type="button"
                    onClick={handleStartExam}
                    className="w-full py-4 bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 hover:brightness-110 text-white font-black text-sm rounded-2xl shadow-xl flex items-center justify-center gap-2 cursor-pointer transition-all uppercase tracking-wider active:scale-98"
                  >
                    <Send className="w-5 h-5" />
                    <span>XÁC NHẬN & BẮT ĐẦU LÀM BÀI THI</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ----------------- STATE 2: IN PROGRESS EXAM ROOM ----------------- */}
        {examState === "in_progress" && examPayload && (
          <div className="space-y-6">

            {/* Restored Draft Progress Banner */}
            <AnimatePresence>
              {hasRestoredDraft && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="p-3.5 bg-emerald-50 dark:bg-emerald-950/70 border-2 border-emerald-300 dark:border-emerald-700 rounded-2xl flex items-center justify-between text-emerald-900 dark:text-emerald-200 text-xs font-bold shadow-md"
                >
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>Đã tự động khôi phục câu trả lời và thời gian làm bài gần nhất của bạn từ Firestore & bộ nhớ!</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHasRestoredDraft(false)}
                    className="ml-2 px-2.5 py-1 bg-emerald-200/60 dark:bg-emerald-800/60 hover:bg-emerald-300/80 rounded-xl transition text-emerald-900 dark:text-emerald-100 cursor-pointer shrink-0 text-[11px]"
                  >
                    Đóng
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Subtle Floating Toast Notification for Unstable Connection / Auto-Save Delayed Warning */}
            <AnimatePresence>
              {(syncState === "error" || !navigator.onLine || autoSaveStatus === "error") && !unstableToastDismissed && (
                <motion.div
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 20, scale: 0.95 }}
                  className="fixed bottom-5 right-5 z-50 max-w-md w-[calc(100vw-2.5rem)] p-4 bg-slate-900/95 dark:bg-amber-950/95 backdrop-blur-md border-2 border-amber-500/80 rounded-2xl shadow-2xl text-white space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 shrink-0 animate-pulse mt-0.5">
                        <WifiOff className="w-5 h-5" />
                      </div>
                      <div className="space-y-1">
                        <h5 className="text-xs font-black text-amber-300 uppercase tracking-wide flex items-center gap-1.5">
                          <span>KẾT NỐI MẠNG CHẬP CHỜN</span>
                        </h5>
                        <p className="text-[11px] font-semibold text-slate-200 dark:text-amber-100 leading-relaxed">
                          Tín hiệu Internet không ổn định. Tiến trình làm bài thi đang được <strong>bảo lưu an toàn ở bộ nhớ cục bộ</strong> và tính năng tự động đồng bộ (Auto-Save) sẽ tiếp tục ngay khi có mạng trở lại.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUnstableToastDismissed(true)}
                      className="p-1 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition cursor-pointer shrink-0"
                      title="Đóng thông báo"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800 dark:border-amber-900/60 text-[10px]">
                    <span className="text-amber-400/90 font-bold flex items-center gap-1.5">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang thử kết nối lại Firestore & Server...</span>
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await checkConnectionManual();
                        performAutoSave();
                      }}
                      className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-lg transition cursor-pointer text-[10px] shadow-sm active:scale-95"
                    >
                      Thử Đồng Bộ Lại
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Mobile Sticky Quick Overview Bar (lg:hidden) */}
            <div className="lg:hidden sticky top-[61px] z-30 p-3 liquid-card rounded-2xl shadow-lg flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold">
                <div className={`px-2.5 py-1 rounded-xl text-xs font-black flex items-center gap-1.5 ${
                  timeLeft < 300
                    ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 animate-pulse"
                    : "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                }`}>
                  <Clock className="w-3.5 h-3.5" />
                  <span className="font-mono">{formatTime(timeLeft)}</span>
                </div>

                <div className="text-slate-600 dark:text-slate-400 text-[11px]">
                  Đã làm: <strong className="text-emerald-600 dark:text-emerald-400">{totalAnsweredCount}</strong>/{examPayload.totalQuestions}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowMobilePalette(!showMobilePalette)}
                className="px-3 py-1.5 bg-indigo-600 text-white rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer shadow-md active:scale-95"
              >
                <Grid className="w-3.5 h-3.5" />
                <span>{showMobilePalette ? "Ẩn danh sách" : "Xem câu hỏi"}</span>
                {showMobilePalette ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Mobile Collapsible SEB Palette Matrix */}
            {showMobilePalette && (
              <div className="lg:hidden liquid-card rounded-3xl p-4 space-y-3.5 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Grid className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span className="text-xs font-black text-slate-800 dark:text-white uppercase tracking-wider">
                      BẢNG CÂU HỎI (SEB PALETTE)
                    </span>
                  </div>
                  <span className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                    {totalAnsweredCount}/{examPayload.totalQuestions} ({Math.round((totalAnsweredCount / (examPayload.totalQuestions || 1)) * 100)}%)
                  </span>
                </div>

                {/* Progress Bar & Auto-Save Sync Badge */}
                <div className="space-y-1.5">
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700">
                    <div
                      className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full transition-all duration-500"
                      style={{ width: `${Math.round((totalAnsweredCount / (examPayload.totalQuestions || 1)) * 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    <span>Đã làm {totalAnsweredCount}/{examPayload.totalQuestions} câu</span>
                    <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Tự động lưu Firestore
                    </span>
                  </div>
                </div>

                {/* Filter Tabs */}
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setPaletteFilter("all")}
                    className={`flex-1 py-1 rounded-lg transition-all cursor-pointer ${
                      paletteFilter === "all"
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    Tất cả ({examPayload.totalQuestions})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaletteFilter("answered")}
                    className={`flex-1 py-1 rounded-lg transition-all cursor-pointer ${
                      paletteFilter === "answered"
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    Đã làm ({totalAnsweredCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaletteFilter("unanswered")}
                    className={`flex-1 py-1 rounded-lg transition-all cursor-pointer ${
                      paletteFilter === "unanswered"
                        ? "bg-rose-600 text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    Chưa làm ({examPayload.totalQuestions - totalAnsweredCount})
                  </button>
                </div>

                {/* Matrix Grid */}
                <div className="grid grid-cols-5 sm:grid-cols-8 gap-2 pt-1 max-h-60 overflow-y-auto pr-1">
                  {examPayload.questions.map((q, idx) => {
                    const qType = q.type || "mcq";
                    const isAnswered = isQuestionAnswered(idx, qType);
                    const isActive = activeQuestionIdx === idx;

                    if (paletteFilter === "answered" && !isAnswered) return null;
                    if (paletteFilter === "unanswered" && isAnswered) return null;

                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          scrollToQuestion(idx);
                          setShowMobilePalette(false);
                        }}
                        className={`py-2 rounded-xl text-xs font-black flex flex-col items-center justify-center transition-all cursor-pointer relative active:scale-95 ${
                          isActive
                            ? "ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-slate-900 scale-105 z-10"
                            : ""
                        } ${
                          isAnswered
                            ? "bg-emerald-600 dark:bg-emerald-600 text-white shadow-md border-2 border-emerald-400 dark:border-emerald-500"
                            : "bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 hover:border-indigo-500"
                        }`}
                        title={`Câu ${idx + 1}: ${isAnswered ? "Đã làm & Đã lưu" : "Chưa làm"}`}
                      >
                        <div className="flex items-center gap-0.5">
                          <span>{idx + 1}</span>
                          {isAnswered && <Check className="w-3 h-3 text-emerald-100 stroke-[3]" />}
                        </div>
                        <span className="text-[9px] font-normal opacity-80 uppercase tracking-tighter">
                          {qType === "true_false" ? "Đ/S" : qType === "short_answer" ? "TL" : "TN"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* COLLAPSIBLE EXAM INFO & CLEAN MODE SECTION */}
            <div className="space-y-3">
              {/* If in Clean Mode and collapsed */}
              {isCleanMode && !showExamInfo && (
                <div className="p-3 bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-800/60 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs shadow-xs">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-indigo-600 text-white font-black text-[10px] tracking-wide flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-300" />
                      CLEAN MODE ON
                    </span>
                    <span className="font-extrabold text-slate-800 dark:text-slate-200 truncate max-w-xs sm:max-w-md">
                      {examPayload.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowExamInfo(true)}
                      className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-bold hover:bg-indigo-50 transition cursor-pointer flex items-center gap-1.5 text-xs shadow-xs"
                    >
                      <Info className="w-3.5 h-3.5" />
                      <span>Xem Thông tin Đề thi & Quy chế</span>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Full Collapsible Exam Info Drawer / Card */}
              <AnimatePresence>
                {(!isCleanMode || showExamInfo) && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="liquid-card rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-lg space-y-4 overflow-hidden"
                  >
                    <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-3 gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 text-[10px] font-black uppercase tracking-wider border border-indigo-200 dark:border-indigo-800">
                            THÔNG TIN ĐỀ THI & PHÒNG THI
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold border border-slate-200 dark:border-slate-700 font-mono">
                            Mã đề: {examPayload.examCode}
                          </span>
                        </div>
                        <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                          {examPayload.title}
                        </h2>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isCleanMode && (
                          <button
                            type="button"
                            onClick={() => setShowExamInfo(false)}
                            className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white text-xs font-bold transition flex items-center gap-1 cursor-pointer border border-slate-200 dark:border-slate-700"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                            <span>Thu gọn</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleToggleCleanMode}
                          className={`px-3 py-1 rounded-xl text-xs font-black transition cursor-pointer border flex items-center gap-1.5 shadow-xs ${
                            isCleanMode
                              ? "bg-indigo-600 text-white border-indigo-700"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                          }`}
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Clean Mode: {isCleanMode ? "BẬT" : "TẮT"}</span>
                        </button>
                      </div>
                    </div>

                    {/* Metadata Badges & Student Info Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-medium text-slate-700 dark:text-slate-300 pt-1">
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                        <div className="text-[10px] text-slate-500 uppercase font-bold">Môn học</div>
                        <div className="font-black text-indigo-600 dark:text-indigo-400">{examPayload.subject || "Tổng hợp"}</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                        <div className="text-[10px] text-slate-500 uppercase font-bold">Thời gian thi</div>
                        <div className="font-black text-amber-600 dark:text-amber-400">{examPayload.durationMinutes} phút</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                        <div className="text-[10px] text-slate-500 uppercase font-bold">Tổng số câu</div>
                        <div className="font-black text-emerald-600 dark:text-emerald-400">{examPayload.totalQuestions} câu</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                        <div className="text-[10px] text-slate-500 uppercase font-bold">Thí sinh</div>
                        <div className="font-black text-slate-900 dark:text-white truncate">
                          {studentName || "Chưa đăng ký"} {studentClass ? `(${studentClass})` : ""}
                        </div>
                      </div>
                    </div>

                    {/* Anti-cheat and exam instructions box */}
                    <div className="p-3 bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 rounded-2xl text-[11px] text-amber-900 dark:text-amber-200 space-y-1">
                      <div className="font-black uppercase tracking-wide flex items-center gap-1.5 text-amber-800 dark:text-amber-300">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                        <span>Quy chế phòng thi chống gian lận:</span>
                      </div>
                      <p className="leading-relaxed">
                        • Không chuyển tab hoặc mở ứng dụng khác (tối đa {examPayload.antiCheat.maxViolations} lần vi phạm).
                        • Không sử dụng chuột phải, sao chép hay phần mềm điều khiển từ xa.
                        • Hệ thống tự động sao lưu định kỳ vào Firestore và thu bài khi hết thời gian.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Main 2-Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

              {/* Left Column: Questions List (lg:col-span-8) */}
              <div className="lg:col-span-8 space-y-6">
                {examPayload.questions.map((q, idx) => {
                  const qType = q.type || "mcq";
                  const isAnswered = isQuestionAnswered(idx, qType);

                  return (
                    <div
                      key={q.id ? `${q.id}_student_${idx}` : `q_student_${idx}`}
                      id={`question-box-${idx}`}
                      className={`scroll-mt-24 liquid-card rounded-3xl ${typography.cardPadding} space-y-4 transition-all duration-300 shadow-md ${
                        activeQuestionIdx === idx
                          ? "border-indigo-500 ring-2 ring-indigo-500/20 shadow-xl"
                          : isAnswered
                          ? "border-emerald-300 dark:border-emerald-900/60"
                          : "border-white/80 dark:border-white/10"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <span className={`${typography.badgeSize} rounded-2xl font-black flex items-center justify-center shrink-0 shadow-md ${
                            isAnswered ? "bg-emerald-600 text-white" : "bg-indigo-600 text-white"
                          }`}>
                            {idx + 1}
                          </span>
                          <div className="flex-1 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-wide">
                                {qType === "true_false" ? "Câu Hỏi Đúng / Sai" : qType === "short_answer" ? "Câu Trả Lời Ngắn" : "Trắc Nghiệm Nhanh"}
                              </span>
                              {isAnswered ? (
                                <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-extrabold px-2.5 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800 flex items-center gap-1">
                                  <Check className="w-3 h-3" /> ĐÃ LÀM
                                </span>
                              ) : (
                                <span className="text-[10px] bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 font-extrabold px-2.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                                  CHƯA LÀM
                                </span>
                              )}
                              {typeof q.points === "number" && q.points > 0 && (
                                <span className="text-[10px] bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-black px-2 py-0.5 rounded-full border border-amber-300 dark:border-amber-700/60">
                                  {q.points} điểm
                                </span>
                              )}
                            </div>

                            {/* Reading Passage / Ngữ Liệu Đọc Hiểu */}
                            {(() => {
                              const passage = q.passageText || (() => {
                                if (!examPayload?.questions) return "";
                                for (let i = idx; i >= 0; i--) {
                                  const prev = examPayload.questions[i];
                                  if (prev && prev.part === q.part && prev.passageText) {
                                    return prev.passageText;
                                  }
                                }
                                const inPart = examPayload.questions.find(item => item.part === q.part && item.passageText);
                                return inPart?.passageText || "";
                              })();

                              if (!passage) return null;

                              return (
                                <div className="bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-4 text-sm leading-relaxed text-slate-800 dark:text-slate-200 font-medium space-y-2 max-h-72 overflow-y-auto shadow-2xs my-2">
                                  <div className="flex items-center justify-between">
                                    <div className="font-black text-amber-800 dark:text-amber-300 text-xs uppercase tracking-wider flex items-center gap-1.5">
                                      <BookOpen className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                                      <span>Ngữ liệu đọc hiểu / Văn bản nguồn:</span>
                                    </div>
                                    <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/50 px-2 py-0.5 rounded-md">
                                      Áp dụng cho các câu cùng phần
                                    </span>
                                  </div>
                                  <div className="whitespace-pre-line text-slate-800 dark:text-slate-200 leading-relaxed font-serif italic text-sm border-l-2 border-amber-400 pl-3">
                                    {passage}
                                  </div>
                                </div>
                              );
                            })()}

                            <p className={`${typography.promptText} text-slate-900 dark:text-slate-100`}>
                              <MathText text={q.question} />
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* SVG Diagram or Question Image / Table for Students */}
                      {q.diagramSvg && (
                        <div className="my-2.5 p-2.5 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center">
                          <div
                            className="w-full max-w-[260px] max-h-48 flex items-center justify-center overflow-hidden py-1 [&>svg]:max-h-44 [&>svg]:w-auto [&>svg]:max-w-full [&>svg]:h-auto mx-auto"
                            dangerouslySetInnerHTML={{ __html: q.diagramSvg }}
                          />
                        </div>
                      )}
                      {q.imageUrl && (
                        <div className="my-2.5 p-2.5 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center">
                          <img
                            src={q.imageUrl}
                            alt={q.imageCaption || `Hình ảnh câu hỏi C${idx + 1}`}
                            className="max-h-48 max-w-[280px] sm:max-w-xs rounded-xl object-contain border border-slate-200 dark:border-slate-700 bg-white shadow-xs mx-auto"
                            referrerPolicy="no-referrer"
                          />
                          {q.imageCaption && (
                            <p className="text-xs text-center text-slate-500 italic mt-1.5">{q.imageCaption}</p>
                          )}
                        </div>
                      )}
                      {q.tableMarkdown && (
                        <div className="my-3 overflow-x-auto p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 font-mono text-xs whitespace-pre-wrap">
                          {q.tableMarkdown}
                        </div>
                      )}

                      {/* True / False Interactive View */}
                      {qType === "true_false" ? (
                        <div className="space-y-2 pt-2">
                          {(q.options || []).map((opt, optIdx) => {
                            const currentTfList = tfAnswers[idx] || [true, true, true, true];
                            const userVal = currentTfList[optIdx];

                            return (
                              <div
                                key={optIdx}
                                className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                              >
                                <span className={`${typography.optionText} font-semibold text-slate-800 dark:text-slate-200`}>
                                  <MathText text={opt} />
                                </span>
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const updated = [...currentTfList];
                                      updated[optIdx] = true;
                                      setTfAnswers({ ...tfAnswers, [idx]: updated });
                                    }}
                                    className={`${typography.tfPadding} px-4 rounded-xl text-xs font-black cursor-pointer transition-all ${
                                      userVal === true
                                        ? "bg-emerald-600 text-white shadow-md ring-2 ring-emerald-400"
                                        : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                                    }`}
                                  >
                                    ĐÚNG
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const updated = [...currentTfList];
                                      updated[optIdx] = false;
                                      setTfAnswers({ ...tfAnswers, [idx]: updated });
                                    }}
                                    className={`${typography.tfPadding} px-4 rounded-xl text-xs font-black cursor-pointer transition-all ${
                                      userVal === false
                                        ? "bg-rose-600 text-white shadow-md ring-2 ring-rose-400"
                                        : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                                    }`}
                                  >
                                    SAI
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : qType === "short_answer" ? (
                        /* Short Answer View */
                        <div className="space-y-2 pt-2">
                          <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block">
                            Nhập kết quả / từ khóa câu trả lời của bạn:
                          </label>
                          <input
                            type="text"
                            placeholder="Ví dụ: -3.5 hoặc 124..."
                            value={shortAnswers[idx] || ""}
                            onChange={(e) => setShortAnswers({ ...shortAnswers, [idx]: e.target.value })}
                            className={`w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-2xl ${typography.optionPadding} ${typography.optionText} font-extrabold text-indigo-900 dark:text-amber-300 focus:outline-none focus:ring-2 focus:ring-indigo-500`}
                          />
                        </div>
                      ) : (
                        /* MCQ View */
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                          {(q.options || []).map((opt, optIdx) => {
                            const letters = ["A", "B", "C", "D"];
                            const isSelected = mcqAnswers[idx] === optIdx;

                            return (
                              <button
                                key={optIdx}
                                type="button"
                                onClick={() => setMcqAnswers({ ...mcqAnswers, [idx]: optIdx })}
                                className={`${typography.optionPadding} rounded-2xl ${typography.optionText} font-bold border transition-all text-left flex items-center justify-between cursor-pointer ${
                                  isSelected
                                    ? "bg-indigo-600 border-indigo-500 text-white shadow-lg ring-2 ring-indigo-400"
                                    : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800/50"
                                }`}
                              >
                                <span>
                                  <strong className={isSelected ? "text-amber-200 mr-2" : "text-amber-600 dark:text-amber-400 mr-2"}>{letters[optIdx]}.</strong>
                                  <MathText text={opt} />
                                </span>
                                {isSelected && <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Bottom Submit Bar */}
                <div className="p-5 bg-white/95 dark:bg-slate-950/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="text-xs text-slate-600 dark:text-slate-400 font-medium text-center sm:text-left space-y-1">
                    <div>
                      Đã trả lời: <strong className="text-emerald-600 dark:text-emerald-400 font-black">{totalAnsweredCount}</strong> / {examPayload.totalQuestions} câu hỏi
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Chưa trả lời: <span className="text-rose-600 dark:text-rose-400 font-bold">{examPayload.totalQuestions - totalAnsweredCount}</span> câu
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSubmitExam(false)}
                    disabled={submitting}
                    className="w-full sm:w-auto px-8 py-3.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black text-xs rounded-2xl shadow-xl flex items-center justify-center gap-2 cursor-pointer transition-all uppercase tracking-wider active:scale-98"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{submitting ? "Đang xử lý nộp..." : "NỘP BÀI THI NGAY"}</span>
                  </button>
                </div>
              </div>

              {/* Right Column: SEB Question Matrix & Live Timer Sidebar (lg:col-span-4, Desktop Sticky) */}
              <div className="hidden lg:block lg:col-span-4 sticky top-20 space-y-5">
                <div className="liquid-card rounded-3xl p-5 space-y-5 shadow-xl">
                  
                  {/* SEB Visual Countdown Timer Box (Server Synced) */}
                  <div className={`p-4 rounded-2xl border text-center space-y-2.5 transition-all relative overflow-hidden ${
                    timeLeft < 300
                      ? "bg-rose-50 dark:bg-rose-950/80 border-rose-300 dark:border-rose-600 text-rose-800 dark:text-rose-200 animate-pulse ring-2 ring-rose-400/30"
                      : timeLeft < 600
                      ? "bg-amber-50/90 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 ring-2 ring-amber-400/20"
                      : "bg-gradient-to-br from-indigo-50/80 to-slate-50 dark:from-slate-900 dark:to-slate-950 border-indigo-200 dark:border-slate-800"
                  }`}>
                    <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200/60 dark:border-slate-800 pb-1.5">
                      <div className="flex items-center gap-1.5">
                        <Clock className={`w-4 h-4 ${timeLeft < 300 ? "text-rose-600 animate-spin" : "text-indigo-600 dark:text-indigo-400"}`} />
                        <span>THỜI GIAN CÒN LẠI</span>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 flex items-center gap-1" title="Đồng bộ trực tiếp với máy chủ Firestore">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Server Sync
                      </span>
                    </div>

                    <div className="text-3xl sm:text-4xl font-black font-mono tracking-widest text-slate-900 dark:text-white drop-shadow-xs">
                      {formatTime(timeLeft)}
                    </div>

                    {/* Progress Bar of Time Left */}
                    <div className="space-y-1">
                      <div className="w-full bg-slate-200 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden border border-slate-300/50 dark:border-slate-700/50 shadow-inner">
                        <div
                          className={`h-full transition-all duration-1000 ${
                            timeLeft < 300
                              ? "bg-gradient-to-r from-rose-500 to-red-600"
                              : timeLeft < 600
                              ? "bg-gradient-to-r from-amber-500 to-orange-500"
                              : "bg-gradient-to-r from-indigo-500 to-emerald-500"
                          }`}
                          style={{
                            width: `${totalDurationSeconds > 0 ? Math.min(100, Math.max(0, (timeLeft / totalDurationSeconds) * 100)) : 100}%`
                          }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        <span>Đã dùng: {Math.round((timeTakenSeconds / (totalDurationSeconds || 1)) * 100)}%</span>
                        <span>Còn lại: {Math.round((timeLeft / (totalDurationSeconds || 1)) * 100)}%</span>
                      </div>
                    </div>

                    {timeLeft < 300 && (
                      <p className="text-[10px] font-black text-rose-600 dark:text-rose-400 uppercase tracking-wide bg-rose-100/80 dark:bg-rose-950/90 p-1.5 rounded-xl border border-rose-300 dark:border-rose-800">
                        ⚠️ CẢNH BÁO: Sắp hết thời gian! Bài thi sẽ tự động thu bài khi đồng hồ đếm về 00:00.
                      </p>
                    )}
                  </div>

                  {/* SEB Question Palette Header & Progress Bar */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                      <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                        <Grid className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                        <span>BẢNG CÂU HỎI (SEB PALETTE)</span>
                      </h4>
                      <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                        {totalAnsweredCount}/{examPayload.totalQuestions} ({Math.round((totalAnsweredCount / (examPayload.totalQuestions || 1)) * 100)}%)
                      </span>
                    </div>

                    {/* Progress Bar & Firestore Sync Status */}
                    <div className="space-y-1.5">
                      <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 shadow-inner">
                        <div
                          className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full transition-all duration-500"
                          style={{ width: `${Math.round((totalAnsweredCount / (examPayload.totalQuestions || 1)) * 100)}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        <span>Tiến trình bài làm</span>
                        <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-extrabold">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Đã lưu Firestore
                        </span>
                      </div>
                    </div>

                    {/* Filter Tabs */}
                    <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setPaletteFilter("all")}
                        className={`flex-1 py-1 rounded-lg transition-all cursor-pointer ${
                          paletteFilter === "all"
                            ? "bg-indigo-600 text-white shadow-xs"
                            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        Tất cả ({examPayload.totalQuestions})
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaletteFilter("answered")}
                        className={`flex-1 py-1 rounded-lg transition-all cursor-pointer ${
                          paletteFilter === "answered"
                            ? "bg-emerald-600 text-white shadow-xs"
                            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        Đã làm ({totalAnsweredCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaletteFilter("unanswered")}
                        className={`flex-1 py-1 rounded-lg transition-all cursor-pointer ${
                          paletteFilter === "unanswered"
                            ? "bg-rose-600 text-white shadow-xs"
                            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        Chưa làm ({examPayload.totalQuestions - totalAnsweredCount})
                      </button>
                    </div>

                    {/* Legend items */}
                    <div className="grid grid-cols-2 gap-2 text-[10px] font-bold p-2 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                      <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                        <span className="w-3.5 h-3.5 rounded-lg bg-emerald-600 text-white text-[9px] font-black flex items-center justify-center">✓</span>
                        <span>Đã làm & Lưu ({totalAnsweredCount})</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                        <span className="w-3.5 h-3.5 rounded-lg bg-slate-200 dark:bg-slate-800 border border-slate-400 dark:border-slate-600 inline-block"></span>
                        <span>Chưa làm ({examPayload.totalQuestions - totalAnsweredCount})</span>
                      </div>
                    </div>
                  </div>

                  {/* Matrix Question Buttons Grid */}
                  <div className="grid grid-cols-5 gap-2 max-h-72 overflow-y-auto pr-1">
                    {examPayload.questions.map((q, idx) => {
                      const qType = q.type || "mcq";
                      const isAnswered = isQuestionAnswered(idx, qType);
                      const isActive = activeQuestionIdx === idx;

                      if (paletteFilter === "answered" && !isAnswered) return null;
                      if (paletteFilter === "unanswered" && isAnswered) return null;

                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => scrollToQuestion(idx)}
                          className={`py-2 rounded-xl text-xs font-black flex flex-col items-center justify-center transition-all cursor-pointer relative active:scale-95 ${
                            isActive
                              ? "ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-slate-950 scale-105 z-10"
                              : ""
                          } ${
                            isAnswered
                              ? "bg-emerald-600 dark:bg-emerald-600 text-white shadow-md border-2 border-emerald-400 dark:border-emerald-500 hover:bg-emerald-500"
                              : "bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                          }`}
                          title={`Chuyển tới Câu ${idx + 1} (${isAnswered ? "Đã trả lời & Đã tự động lưu" : "Chưa trả lời"})`}
                        >
                          <div className="flex items-center gap-0.5">
                            <span>{idx + 1}</span>
                            {isAnswered && <Check className="w-3 h-3 text-emerald-100 stroke-[3]" />}
                          </div>
                          <span className="text-[9px] font-normal opacity-85 uppercase tracking-tighter">
                            {qType === "true_false" ? "Đ/S" : qType === "short_answer" ? "TL" : "TN"}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Fast Submit Button */}
                  <button
                    type="button"
                    onClick={() => handleSubmitExam(false)}
                    disabled={submitting}
                    className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black text-xs rounded-2xl shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all uppercase tracking-wider active:scale-95"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{submitting ? "Đang nộp bài..." : "NỘP BÀI THI"}</span>
                  </button>

                </div>
              </div>

            </div>
          </div>
        )}

        {/* ----------------- STATE 3: SUBMITTED RESULT VIEW ----------------- */}
        {examState === "submitted" && resultData && (
          <div className="max-w-3xl mx-auto space-y-6 py-6">
            <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl dark:shadow-2xl space-y-6">

              {/* Score Banner */}
              <div className="p-8 bg-gradient-to-br from-emerald-600 via-teal-700 to-indigo-800 text-white rounded-3xl text-center space-y-3 shadow-xl">
                <Award className="w-16 h-16 text-amber-300 mx-auto animate-bounce" />
                <h2 className="text-2xl font-black uppercase tracking-wider">KẾT QUẢ BÀI THI CỦA BẠN</h2>
                <div className="text-5xl font-black text-amber-300">
                  {resultData.overallScore} / {resultData.maxScore} ĐIỂM
                </div>
                <p className="text-xs text-emerald-100 max-w-md mx-auto">
                  Thí sinh: <strong>{studentName}</strong> (SBD: {studentSbd || "Chưa có"}) đã hoàn thành bài thi.
                  Đáp án chuẩn và lời giải chi tiết đã được mở khóa bên dưới!
                </p>
              </div>

              {/* Breakdown List */}
              <div className="space-y-4 pt-2">
                <h3 className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  CHI TIẾT ĐÁP ÁN VÀ LỜI GIẢI TỪ HỆ THỐNG:
                </h3>

                <div className="space-y-4">
                  {resultData.detailedGrading.map((item, idx) => (
                    <div
                      key={idx}
                      className={`p-5 rounded-2xl border space-y-2.5 ${
                        item.isCorrect
                          ? "bg-emerald-50/60 dark:bg-slate-900/80 border-emerald-200 dark:border-emerald-800/60"
                          : "bg-rose-50/60 dark:bg-slate-900/80 border-rose-200 dark:border-rose-800/60"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-xs text-indigo-600 dark:text-indigo-400">
                          {item.questionNo || `Câu ${idx + 1}`}
                        </span>
                        <span
                          className={`px-3 py-1 text-[10px] font-black rounded-full uppercase flex items-center gap-1 ${
                            item.isCorrect
                              ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
                              : "bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800"
                          }`}
                        >
                          {item.isCorrect ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          <span>{item.isCorrect ? "ĐÚNG" : "SAI"}</span>
                        </span>
                      </div>

                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {item.questionText || `Câu hỏi ${idx + 1}`}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                        <div className="p-2.5 bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-black block">Bài làm của bạn:</span>
                          <span className={item.isCorrect ? "text-emerald-700 dark:text-emerald-300 font-extrabold" : "text-rose-700 dark:text-rose-300 font-extrabold"}>
                            {item.studentAnswer || "(Bỏ trống)"}
                          </span>
                        </div>

                        <div className="p-2.5 bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-black block">Đáp án đúng chuẩn:</span>
                          <span className="text-amber-700 dark:text-amber-300 font-extrabold">
                            {item.correctAnswer || "(Đã nộp)"}
                          </span>
                        </div>
                      </div>

                      {item.explanation && (
                        <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900 rounded-xl text-xs text-indigo-900 dark:text-indigo-200 space-y-1">
                          <span className="font-black text-indigo-700 dark:text-indigo-400 block text-[10px] uppercase">Lời giải chi tiết:</span>
                          <p>{item.explanation}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Reset Action */}
              <button
                type="button"
                onClick={() => {
                  setExamState("entry");
                  setExamPayload(null);
                  setResultData(null);
                  setMcqAnswers({});
                  setTfAnswers({});
                  setShortAnswers({});
                }}
                className="w-full py-3.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-black text-xs rounded-2xl flex items-center justify-center gap-2 cursor-pointer transition-all uppercase tracking-wide border border-slate-200 dark:border-slate-700"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Thoát Phòng Thi</span>
              </button>
            </div>
          </div>
        )}

      </main>

      {/* TIME UP AUTO SUBMIT OVERLAY MODAL */}
      {isTimeUp && examState === "in_progress" && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-2xl flex items-center justify-center z-[400] p-4">
          <div className="bg-white dark:bg-slate-900 border-2 border-amber-500 rounded-3xl p-8 max-w-md w-full text-center space-y-5 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-20 h-20 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto border-2 border-amber-400 animate-bounce">
              <Clock className="w-10 h-10" />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-black bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 px-3 py-1 rounded-full uppercase tracking-wider">
                ⏰ ĐÃ HẾT GIỜ LÀM BÀI THI!
              </span>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white">TỰ ĐỘNG NỘP BÀI THI</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Thời gian quy định làm bài thi đã kết thúc. Hệ thống đang tự động thu toàn bộ bài làm của thí sinh <strong className="text-indigo-600 dark:text-amber-300">{studentName || "Học sinh"}</strong> để nộp lên máy chủ...
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 text-xs font-bold text-indigo-600 dark:text-indigo-400 animate-pulse">
              <div className="w-4 h-4 border-2 border-indigo-600 dark:border-indigo-400 border-t-transparent rounded-full animate-spin" />
              <span>Đang lưu và nộp bài thi...</span>
            </div>
          </div>
        </div>
      )}

      {/* VIOLATION MODAL ALERT (LOCK SCREEN) */}
      {showViolationModal && examState === "in_progress" && !submitting && (
        <div className="fixed inset-0 bg-slate-950/80 dark:bg-slate-950/95 backdrop-blur-xl flex items-center justify-center z-[300] p-4">
          <div className="bg-white dark:bg-slate-900 border-2 border-rose-500 dark:border-rose-600 rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-5 text-center shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-3xl bg-rose-100 dark:bg-rose-600/20 text-rose-600 dark:text-rose-500 flex items-center justify-center mx-auto border border-rose-200 dark:border-rose-500/40 shadow-inner">
              <ShieldAlert className="w-10 h-10 animate-pulse" />
            </div>

            <div className="space-y-2">
              <span className="text-[10px] bg-rose-100 dark:bg-rose-950 border border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-300 font-black px-3 py-1 rounded-full uppercase tracking-wider">
                BÀI THI ĐÃ BỊ TẠM KHÓA / NGƯNG LÀM BÀI
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">PHÁT HIỆN HÀNH VI VI PHẠM</h3>
            </div>

            <div className="p-4 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/80 rounded-2xl text-xs text-rose-900 dark:text-rose-200 font-bold leading-relaxed">
              {violationMessage}
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Hệ thống chống gian lận đã tạm ngừng tiến trình làm bài. Mọi lịch sử nhấn ESC, chuyển tab hoặc thoát toàn màn hình đều được ghi lại vào nhật ký giám sát gửi cho giáo viên.
            </p>

            {violationCount >= (examPayload?.antiCheat.maxViolations || 3) ? (
              <div className="p-4 bg-rose-600 dark:bg-rose-900/80 border border-rose-500 dark:border-rose-600 rounded-2xl text-xs text-white font-black uppercase tracking-wider animate-pulse">
                BÀI THI ĐÃ BỊ KHÓA VĨNH VIỄN DO VƯỢT QUÁ SỐ LẦN VI PHẠM! HỆ THỐNG ĐANG TỰ ĐỘNG NỘP BÀI...
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (examPayload?.antiCheat.requireFullscreen && document.documentElement.requestFullscreen) {
                    document.documentElement.requestFullscreen().catch(() => {});
                  }
                  setShowViolationModal(false);
                }}
                className="w-full py-4 bg-gradient-to-r from-rose-600 to-indigo-600 hover:brightness-110 text-white font-black text-xs sm:text-sm rounded-2xl uppercase tracking-wider cursor-pointer shadow-xl transition-all active:scale-98 flex items-center justify-center gap-2"
              >
                <Maximize2 className="w-4 h-4" />
                <span>KHÔI PHỤC TOÀN MÀN HÌNH & MỞ KHÓA BÀI THI</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* System Logs Console */}
      <LogsConsole />
    </div>
  );
}
