import React, { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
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
  ArrowLeft
} from "lucide-react";
import { useStore } from "../store";

interface SanitizedQuestion {
  id: string;
  question: string;
  type: string;
  options: string[];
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

  // Extract code from query parameter ?code=... or ?examCode=...
  const extractCodeFromUrl = () => {
    const searchParams = new URLSearchParams(location.search);
    let code = searchParams.get("code") || searchParams.get("examCode") || "";
    if (!code && location.hash && location.hash.includes("?")) {
      const hashQuery = location.hash.split("?")[1];
      const hashParams = new URLSearchParams(hashQuery);
      code = hashParams.get("code") || hashParams.get("examCode") || "";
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

  // SEB Palette State
  const [showMobilePalette, setShowMobilePalette] = useState<boolean>(false);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState<number>(0);

  // Server Submission Result
  const [submitting, setSubmitting] = useState<boolean>(false);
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

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Load Exam Payload on mount or when URL changes
  useEffect(() => {
    const code = extractCodeFromUrl();
    if (code) {
      setExamCode(code);
      fetchExamPayload(code);
    }
  }, [location.search, location.hash]);

  // Fetch Sanitized Exam Payload (Answers stripped by server)
  const fetchExamPayload = async (codeToFetch: string) => {
    if (!codeToFetch.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/online-exam/get-student-payload/${encodeURIComponent(codeToFetch.trim())}`);
      let data: any = {};
      const contentType = res.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        data = await res.json();
      } else {
        const text = await res.text();
        throw new Error(text && text.length < 200 ? text : `Lỗi tải dữ liệu phòng thi (${res.status})`);
      }
      if (!res.ok || data.status !== "ok") {
        throw new Error(data.error || "Không tìm thấy phòng thi.");
      }
      setExamPayload(data);
      if (data.examCode) {
        setInputPasscode(data.examCode);
      }
      const totalSecs = (data.durationMinutes || 45) * 60;
      setTimeLeft(totalSecs);
      setTotalDurationSeconds(totalSecs);
    } catch (err: any) {
      setError(err.message || "Không thể tải thông tin phòng thi.");
      setExamPayload(null);
    } finally {
      setLoading(false);
    }
  };

  // Start Exam
  const handleStartExam = () => {
    if (!studentName.trim()) {
      alert("Vui lòng nhập Họ và Tên học sinh trước khi bắt đầu bài thi!");
      return;
    }
    if (!examPayload) return;

    // Verify Passcode / Exam Security Code
    const expectedCode = (examPayload.examCode || "").trim().toUpperCase();
    const enteredCode = inputPasscode.trim().toUpperCase();

    if (expectedCode && enteredCode !== expectedCode) {
      alert(`MÃ BẢO MẬT BÀI THI KHÔNG ĐÚNG!\nVui lòng nhập đúng Mã bảo mật phòng thi (${examPayload.examCode}) để tránh thi hộ.`);
      return;
    }

    // Try Fullscreen if enabled
    if (examPayload.antiCheat.requireFullscreen && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }

    setExamState("in_progress");
  };

  // Anti-Cheat Event Listeners (Tab Lock, Blur, Copy Block, Key Shortcuts, UltraViewer/Remote Desktop, ESC & Fullscreen Lock)
  const lastViolationTimeRef = useRef<number>(0);

  useEffect(() => {
    if (examState !== "in_progress" || !examPayload) return;

    const maxViolations = examPayload.antiCheat.maxViolations || 3;

    const handleTabViolation = (reason: string) => {
      const now = Date.now();
      // Debounce violations within 1.2 seconds to avoid duplicate triggers from ESC + fullscreenchange
      if (now - lastViolationTimeRef.current < 1200) return;
      lastViolationTimeRef.current = now;

      setViolationCount((prev) => {
        const next = prev + 1;
        setViolationMessage(
          `PHÁT HIỆN VI PHẠM: Bài thi đã bị TẠM KHÓA do ${reason}! (Lần vi phạm: ${next}/${maxViolations})`
        );
        setShowViolationModal(true);

        // Auto submit if reached limit
        if (next >= maxViolations) {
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

  // Timer Effect
  useEffect(() => {
    if (examState !== "in_progress") return;

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current as NodeJS.Timeout);
          setIsTimeUp(true);
          handleSubmitExam(true); // auto submit when time expires
          return 0;
        }
        return prev - 1;
      });
      setTimeTakenSeconds((prev) => prev + 1);
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [examState]);

  // Submit Exam
  const handleSubmitExam = async (isAutoSubmit = false) => {
    if (submitting || !examPayload) return;

    if (isAutoSubmit) {
      setIsTimeUp(true);
    } else {
      const confirmSubmit = window.confirm(
        `Bạn có chắc chắn muốn NỘP BÀI THI ngay bây giờ?\n• Đã làm: ${totalAnsweredCount}/${examPayload.totalQuestions} câu\n• Chưa làm: ${examPayload.totalQuestions - totalAnsweredCount} câu`
      );
      if (!confirmSubmit) return;
    }

    if (timerRef.current) clearInterval(timerRef.current);
    setSubmitting(true);

    try {
      const res = await fetch("/api/online-exam/submit", {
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

      let data: any = {};
      const contentType = res.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        data = await res.json();
      } else {
        const text = await res.text();
        throw new Error(text && text.length < 200 ? text : `Lỗi khi nộp bài thi (${res.status})`);
      }
      if (!res.ok || data.status !== "ok") {
        throw new Error(data.error || "Lỗi khi nộp bài thi.");
      }

      setResultData({
        overallScore: data.overallScore,
        maxScore: data.maxScore,
        detailedGrading: data.detailedGrading
      });
      setExamState("submitted");
    } catch (err: any) {
      alert(`❌ Lỗi nộp bài: ${err.message || err}`);
    } finally {
      setSubmitting(false);
      setShowViolationModal(false);
    }
  };

  const formatTime = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins < 10 ? "0" : ""}${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 flex flex-col font-sans select-none transition-colors duration-200">
      {/* HEADER BAR */}
      <header className="bg-white/90 dark:bg-slate-950/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 py-3 sticky top-0 z-40 flex items-center justify-between shadow-sm dark:shadow-none">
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

        <div className="flex items-center gap-3">
          {examState === "in_progress" && (
            <>
              {/* Live Timer Badge */}
              <div className={`px-3 sm:px-4 py-1.5 rounded-2xl border font-black text-xs flex items-center gap-2 ${
                timeLeft < 300
                  ? "bg-rose-50 dark:bg-rose-950/80 border-rose-300 dark:border-rose-500 text-rose-700 dark:text-rose-300 animate-pulse"
                  : "bg-amber-50 dark:bg-slate-800 border-amber-200 dark:border-slate-700 text-amber-800 dark:text-amber-400"
              }`}>
                <Clock className="w-4 h-4" />
                <span className="hidden sm:inline">Thời gian:</span>
                <span>{formatTime(timeLeft)}</span>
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
            </>
          )}

          {/* Light / Dark Mode Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 sm:px-3 sm:py-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-all cursor-pointer flex items-center gap-1.5 text-xs font-bold border border-slate-200 dark:border-slate-700 shadow-sm"
            title={theme === "dark" ? "Chuyển sang Chế độ Sáng" : "Chuyển sang Chế độ Tối"}
          >
            {theme === "dark" ? (
              <>
                <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="hidden sm:inline text-[11px]">Sáng</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-indigo-600 shrink-0" />
                <span className="hidden sm:inline text-[11px]">Tối</span>
              </>
            )}
          </button>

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

            {/* Mobile Sticky Quick Overview Bar (lg:hidden) */}
            <div className="lg:hidden sticky top-[61px] z-30 p-3 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-2xl shadow-lg flex items-center justify-between gap-2">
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
              <div className="lg:hidden bg-white dark:bg-slate-950 border-2 border-indigo-500/30 dark:border-indigo-500/50 rounded-3xl p-4 space-y-3 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <Grid className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span className="text-xs font-black text-slate-800 dark:text-white uppercase tracking-wider">
                      BẢNG CÂU HỎI (SEB PALETTE)
                    </span>
                  </div>
                  <span className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                    {totalAnsweredCount}/{examPayload.totalQuestions} Đã trả lời
                  </span>
                </div>

                {/* Legend Bar */}
                <div className="flex items-center justify-around text-[11px] font-bold py-1 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                    <span className="w-3 h-3 rounded-full bg-emerald-600 inline-block shadow-sm"></span>
                    <span>Đã làm ({totalAnsweredCount})</span>
                  </span>
                  <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                    <span className="w-3 h-3 rounded-full bg-slate-200 dark:bg-slate-700 border border-slate-400 dark:border-slate-600 inline-block"></span>
                    <span>Chưa làm ({examPayload.totalQuestions - totalAnsweredCount})</span>
                  </span>
                </div>

                {/* Matrix Grid */}
                <div className="grid grid-cols-5 sm:grid-cols-8 gap-2 pt-1">
                  {examPayload.questions.map((q, idx) => {
                    const qType = q.type || "mcq";
                    const isAnswered = isQuestionAnswered(idx, qType);

                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          scrollToQuestion(idx);
                          setShowMobilePalette(false);
                        }}
                        className={`py-2 rounded-xl text-xs font-black flex flex-col items-center justify-center transition-all cursor-pointer relative active:scale-95 ${
                          isAnswered
                            ? "bg-emerald-600 text-white shadow-md border border-emerald-500"
                            : "bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 hover:border-indigo-500"
                        }`}
                      >
                        <span>{idx + 1}</span>
                        {isAnswered && <Check className="w-3 h-3 text-emerald-100 mt-0.5 stroke-[3]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Main 2-Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

              {/* Left Column: Questions List (lg:col-span-8) */}
              <div className="lg:col-span-8 space-y-6">
                {examPayload.questions.map((q, idx) => {
                  const qType = q.type || "mcq";
                  const isAnswered = isQuestionAnswered(idx, qType);

                  return (
                    <div
                      key={q.id || idx}
                      id={`question-box-${idx}`}
                      className={`scroll-mt-24 bg-white dark:bg-slate-950 border-2 rounded-3xl p-5 sm:p-6 space-y-4 transition-all duration-300 shadow-md ${
                        activeQuestionIdx === idx
                          ? "border-indigo-500 ring-2 ring-indigo-500/20 shadow-xl"
                          : isAnswered
                          ? "border-emerald-300 dark:border-emerald-900/60"
                          : "border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <span className={`w-8 h-8 rounded-2xl font-black text-xs flex items-center justify-center shrink-0 shadow-md ${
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
                            </div>
                            <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100 leading-relaxed">{q.question}</p>
                          </div>
                        </div>
                      </div>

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
                                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{opt}</span>
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const updated = [...currentTfList];
                                      updated[optIdx] = true;
                                      setTfAnswers({ ...tfAnswers, [idx]: updated });
                                    }}
                                    className={`px-4 py-1.5 rounded-xl text-xs font-black cursor-pointer transition-all ${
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
                                    className={`px-4 py-1.5 rounded-xl text-xs font-black cursor-pointer transition-all ${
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
                            className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-3 text-xs font-extrabold text-indigo-900 dark:text-amber-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                                className={`p-3.5 rounded-2xl text-xs font-bold border transition-all text-left flex items-center justify-between cursor-pointer ${
                                  isSelected
                                    ? "bg-indigo-600 border-indigo-500 text-white shadow-lg ring-2 ring-indigo-400"
                                    : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800/50"
                                }`}
                              >
                                <span>
                                  <strong className={isSelected ? "text-amber-200 mr-2" : "text-amber-600 dark:text-amber-400 mr-2"}>{letters[optIdx]}.</strong>
                                  {opt}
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
                <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 space-y-5 shadow-xl">
                  
                  {/* SEB Timer Visual Box */}
                  <div className={`p-4 rounded-2xl border text-center space-y-2 transition-all ${
                    timeLeft < 300
                      ? "bg-rose-50 dark:bg-rose-950/80 border-rose-300 dark:border-rose-600 text-rose-800 dark:text-rose-200 animate-pulse"
                      : "bg-gradient-to-br from-indigo-50 to-slate-50 dark:from-slate-900 dark:to-slate-950 border-indigo-200 dark:border-slate-800"
                  }`}>
                    <div className="flex items-center justify-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400">
                      <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      <span>THỜI GIAN LÀM BÀI CON LẠI</span>
                    </div>

                    <div className="text-3xl font-black font-mono tracking-widest text-slate-900 dark:text-white">
                      {formatTime(timeLeft)}
                    </div>

                    {/* Progress Bar of Time Left */}
                    <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-1000 ${
                          timeLeft < 300 ? "bg-rose-600" : "bg-indigo-600"
                        }`}
                        style={{
                          width: `${totalDurationSeconds > 0 ? Math.min(100, Math.max(0, (timeLeft / totalDurationSeconds) * 100)) : 100}%`
                        }}
                      />
                    </div>
                    {timeLeft < 300 && (
                      <p className="text-[10px] font-black text-rose-600 dark:text-rose-400 uppercase tracking-wide">
                        ⚠️ CẢNH BÁO: Bài thi sắp hết giờ! Hộp thoại sẽ tự động nộp bài khi đếm về 00:00.
                      </p>
                    )}
                  </div>

                  {/* SEB Question Palette Header */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                      <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                        <Grid className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                        <span>BẢNG CÂU HỎI (SEB PALETTE)</span>
                      </h4>
                      <span className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">
                        {totalAnsweredCount}/{examPayload.totalQuestions}
                      </span>
                    </div>

                    {/* Legend items */}
                    <div className="grid grid-cols-2 gap-2 text-[11px] font-bold p-2 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                      <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                        <span className="w-3.5 h-3.5 rounded-lg bg-emerald-600 text-white text-[9px] font-black flex items-center justify-center">✓</span>
                        <span>Đã làm ({totalAnsweredCount})</span>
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

                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => scrollToQuestion(idx)}
                          className={`py-2.5 rounded-xl text-xs font-black flex flex-col items-center justify-center transition-all cursor-pointer relative active:scale-95 ${
                            isAnswered
                              ? "bg-emerald-600 text-white shadow-md border border-emerald-500 hover:bg-emerald-500"
                              : "bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                          }`}
                          title={`Chuyển tới Câu ${idx + 1} (${isAnswered ? "Đã trả lời" : "Chưa trả lời"})`}
                        >
                          <span>{idx + 1}</span>
                          {isAnswered && <Check className="w-3 h-3 text-emerald-100 mt-0.5 stroke-[3]" />}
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
                        <span className="font-extrabold text-xs text-indigo-600 dark:text-indigo-400">{item.questionNo}</span>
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

                      <p className="text-xs font-bold text-slate-900 dark:text-white">{item.questionText}</p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                        <div className="p-2.5 bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-black block">Bài làm của bạn:</span>
                          <span className={item.isCorrect ? "text-emerald-700 dark:text-emerald-300 font-extrabold" : "text-rose-700 dark:text-rose-300 font-extrabold"}>
                            {item.studentAnswer}
                          </span>
                        </div>

                        <div className="p-2.5 bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-black block">Đáp án đúng chuẩn:</span>
                          <span className="text-amber-700 dark:text-amber-300 font-extrabold">{item.correctAnswer}</span>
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
      {showViolationModal && (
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
    </div>
  );
}
