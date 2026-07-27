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
  RotateCcw
} from "lucide-react";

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
  const location = useLocation();
  const navigate = useNavigate();

  // Extract code from query parameter ?code=... or ?examCode=...
  const queryParams = new URLSearchParams(location.search);
  const initialCode = (queryParams.get("code") || queryParams.get("examCode") || "").toUpperCase();

  const [examCode, setExamCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [examPayload, setExamPayload] = useState<ExamPayload | null>(null);

  // Student Info State
  const [studentName, setStudentName] = useState("");
  const [studentSbd, setStudentSbd] = useState("");
  const [studentClass, setStudentClass] = useState("");

  // Exam Status: 'entry' | 'in_progress' | 'submitted'
  const [examState, setExamState] = useState<"entry" | "in_progress" | "submitted">("entry");

  // Answers State
  const [mcqAnswers, setMcqAnswers] = useState<Record<number, number>>({});
  const [tfAnswers, setTfAnswers] = useState<Record<number, boolean[]>>({});
  const [shortAnswers, setShortAnswers] = useState<Record<number, string>>({});

  // Timer & Anti-cheat State
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [timeTakenSeconds, setTimeTakenSeconds] = useState<number>(0);
  const [violationCount, setViolationCount] = useState<number>(0);
  const [showViolationModal, setShowViolationModal] = useState<boolean>(false);
  const [violationMessage, setViolationMessage] = useState<string>("");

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

  // Load Exam Payload on mount if code exists
  useEffect(() => {
    if (initialCode) {
      fetchExamPayload(initialCode);
    }
  }, [initialCode]);

  // Fetch Sanitized Exam Payload (Answers stripped by server)
  const fetchExamPayload = async (codeToFetch: string) => {
    if (!codeToFetch.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/online-exam/get-student-payload/${encodeURIComponent(codeToFetch.trim())}`);
      const data = await res.json();
      if (!res.ok || data.status !== "ok") {
        throw new Error(data.error || "Không tìm thấy phòng thi.");
      }
      setExamPayload(data);
      setTimeLeft(data.durationMinutes * 60);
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
      alert("⚠️ Vui lòng nhập Họ và Tên học sinh trước khi bắt đầu bài thi!");
      return;
    }
    if (!examPayload) return;

    // Try Fullscreen if enabled
    if (examPayload.antiCheat.requireFullscreen && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }

    setExamState("in_progress");
  };

  // Anti-Cheat Event Listeners (Tab Lock, Blur, Copy Block, Key Shortcuts, ESC & Fullscreen Lock)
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
          `⚠️ PHÁT HIỆN VI PHẠM: Bài thi đã bị TẠM KHÓA do ${reason}! (Lần vi phạm: ${next}/${maxViolations})`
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

    const onVisibilityChange = () => {
      if (document.hidden && examPayload.antiCheat.lockTab) {
        handleTabViolation("Chuyển sang Tab khác hoặc thu nhỏ cửa sổ trình duyệt");
      }
    };

    const onWindowBlur = () => {
      if (examPayload.antiCheat.lockTab) {
        handleTabViolation("Thoát ứng dụng / Mất tập trung khỏi màn hình làm bài");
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
    };

    const onKeyDown = (e: KeyboardEvent) => {
      // Catch ESC Key press immediately
      if (e.key === "Escape" || e.key === "Esc") {
        e.preventDefault();
        e.stopPropagation();
        handleTabViolation("Nhấn phím ESC để thoát màn hình làm bài");
        return;
      }

      if (!examPayload.antiCheat.blockCopyPaste) return;

      // Block F12, Ctrl+Shift+I, Ctrl+U, Ctrl+C, Ctrl+V, Alt+Tab
      if (
        e.key === "F12" ||
        (e.ctrlKey && e.shiftKey && (e.key === "I" || e.key === "i" || e.key === "J" || e.key === "j")) ||
        (e.ctrlKey && (e.key === "u" || e.key === "U" || e.key === "c" || e.key === "C" || e.key === "v" || e.key === "V"))
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onWindowBlur);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onWindowBlur);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [examState, examPayload]);

  // Timer Effect
  useEffect(() => {
    if (examState !== "in_progress") return;

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current as NodeJS.Timeout);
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

    if (!isAutoSubmit) {
      const confirmSubmit = window.confirm("Bạn có chắc chắn muốn NỘP BÀI THI ngay bây giờ?");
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

      const data = await res.json();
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
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans select-none">
      {/* HEADER BAR */}
      <header className="bg-slate-950/80 backdrop-blur-md border-b border-slate-800 px-4 py-3 sticky top-0 z-40 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-black text-sm shadow-md">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-black text-sm text-slate-100 tracking-wide flex items-center gap-2">
              <span>HỆ THỐNG THI ONLINE BẢO MẬT</span>
              <span className="text-[10px] bg-indigo-950 border border-indigo-700 text-indigo-300 font-bold px-2 py-0.5 rounded-full uppercase">
                Anti-Cheat Locked
              </span>
            </h1>
            {examPayload && (
              <p className="text-[11px] text-slate-400 font-medium truncate max-w-md">
                {examPayload.title} • Mã phòng: <strong className="text-amber-400">{examPayload.examCode}</strong>
              </p>
            )}
          </div>
        </div>

        {examState === "in_progress" && (
          <div className="flex items-center gap-4">
            {/* Live Timer Badge */}
            <div className={`px-4 py-1.5 rounded-2xl border font-black text-xs flex items-center gap-2 ${
              timeLeft < 300 ? "bg-rose-950/80 border-rose-500 text-rose-300 animate-pulse" : "bg-slate-800 border-slate-700 text-amber-400"
            }`}>
              <Clock className="w-4 h-4" />
              <span>Thời gian còn lại: {formatTime(timeLeft)}</span>
            </div>

            {/* Violation Badge */}
            <div className={`px-3 py-1.5 rounded-2xl border font-black text-xs flex items-center gap-1.5 ${
              violationCount > 0 ? "bg-rose-950 border-rose-600 text-rose-300" : "bg-emerald-950 border-emerald-700 text-emerald-300"
            }`}>
              <ShieldAlert className="w-4 h-4" />
              <span>Vi phạm: {violationCount}/{examPayload?.antiCheat.maxViolations || 3}</span>
            </div>
          </div>
        )}
      </header>

      {/* MAIN CONTAINER */}
      <main className={`flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 space-y-6 transition-all duration-300 ${
        showViolationModal ? "pointer-events-none blur-md select-none opacity-40" : ""
      }`}>

        {/* ----------------- STATE 1: ENTRY SCREEN ----------------- */}
        {examState === "entry" && (
          <div className="max-w-2xl mx-auto space-y-6 py-6">
            <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">

              {/* Header Title */}
              <div className="text-center space-y-2">
                <div className="w-14 h-14 rounded-2xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center mx-auto shadow-inner">
                  <FileText className="w-7 h-7" />
                </div>
                <h2 className="text-2xl font-black text-white">Vào Phòng Thi Trực Tuyến</h2>
                <p className="text-xs text-slate-400">
                  Nhập Mã phòng thi và Họ tên học sinh để bắt đầu bài thi chống gian lận
                </p>
              </div>

              {/* Code Input Box */}
              {!examPayload ? (
                <div className="space-y-4 pt-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 flex items-center gap-1">
                      <Hash className="w-4 h-4 text-indigo-400" />
                      <span>MÃ PHÒNG THI (DO GIÁO VIÊN CUNG CẤP):</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Ví dụ: THI-892101"
                        value={examCode}
                        onChange={(e) => setExamCode(e.target.value.toUpperCase())}
                        className="flex-1 bg-slate-900 border border-slate-700 rounded-2xl px-4 py-3.5 text-sm font-black text-amber-300 uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                    <div className="p-4 bg-rose-950/60 border border-rose-800 rounded-2xl text-xs text-rose-300 font-medium flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                      <span>{error}</span>
                    </div>
                  )}
                </div>
              ) : (
                /* EXAM INFO & STUDENT DETAILS FORM */
                <div className="space-y-6 pt-2">
                  {/* Exam Summary Banner */}
                  <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-2">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="text-xs font-black text-indigo-400 uppercase tracking-wider">THÔNG TIN ĐỀ THI</span>
                      <button
                        type="button"
                        onClick={() => setExamPayload(null)}
                        className="text-[11px] font-bold text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Đổi mã đề</span>
                      </button>
                    </div>
                    <h3 className="text-lg font-black text-white">{examPayload.title}</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-slate-300 font-medium pt-1">
                      <div>📌 Môn: <strong className="text-slate-100">{examPayload.subject}</strong></div>
                      <div>⏱️ Thời gian: <strong className="text-amber-400">{examPayload.durationMinutes} phút</strong></div>
                      <div>❓ Số câu: <strong className="text-emerald-400">{examPayload.totalQuestions} câu</strong></div>
                    </div>
                  </div>

                  {/* Anti-Cheat Warning Rules Box */}
                  <div className="p-4 bg-amber-950/30 border border-amber-800/60 rounded-2xl space-y-2">
                    <div className="flex items-center gap-2 text-amber-400 font-black text-xs uppercase tracking-wide">
                      <ShieldAlert className="w-4 h-4" />
                      <span>QUY ĐỊNH PHÒNG THI CHỐNG GIAN LẬN (ANTI-CHEAT)</span>
                    </div>
                    <ul className="text-xs text-slate-300 space-y-1 font-medium list-disc list-inside">
                      <li>Không được thoát khỏi màn hình, mở tab mới hoặc chuyển sang ứng dụng khác.</li>
                      <li>
                        Số lần rời màn hình tối đa cho phép: <strong className="text-rose-400">{examPayload.antiCheat.maxViolations} lần</strong>. Quá giới hạn bài sẽ tự động bị nộp!
                      </li>
                      <li>Khóa tính năng Sao chép (Copy/Paste), Chuột phải & Phím tắt kiểm tra.</li>
                      <li>Đáp án được bảo mật 100% trên hệ thống server, không thể lộ lọt.</li>
                    </ul>
                  </div>

                  {/* Student Information Form */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-black text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <User className="w-4 h-4 text-indigo-400" />
                      <span>NHẬP THÔNG TIN THÍ SINH DỰ THI:</span>
                    </h4>

                    <div className="space-y-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">
                          Họ và Tên Học Sinh (<span className="text-rose-400">*Bắt buộc</span>):
                        </label>
                        <input
                          type="text"
                          placeholder="Nhập đầy đủ Họ và Tên của bạn..."
                          value={studentName}
                          onChange={(e) => setStudentName(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-4 py-3 text-sm font-black text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] font-bold text-slate-400 block mb-1">Số Báo Danh (SBD):</label>
                          <input
                            type="text"
                            placeholder="Ví dụ: SBD102"
                            value={studentSbd}
                            onChange={(e) => setStudentSbd(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-4 py-3 text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-slate-400 block mb-1">Lớp Học:</label>
                          <input
                            type="text"
                            placeholder="Ví dụ: Lớp 12A1"
                            value={studentClass}
                            onChange={(e) => setStudentClass(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-4 py-3 text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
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

            {/* Questions Container */}
            <div className="space-y-6">
              {examPayload.questions.map((q, idx) => {
                const qType = q.type || "mcq";

                return (
                  <div
                    key={q.id || idx}
                    className="bg-slate-950 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-lg"
                  >
                    <div className="flex items-start gap-3">
                      <span className="w-8 h-8 rounded-2xl bg-indigo-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-md">
                        {idx + 1}
                      </span>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-black text-indigo-400 uppercase tracking-wide">
                            {qType === "true_false" ? "Câu Hỏi Đúng / Sai" : qType === "short_answer" ? "Câu Trả Lời Ngắn" : "Trắc Nghiệm Nhanh"}
                          </span>
                        </div>
                        <p className="text-sm font-extrabold text-slate-100 leading-relaxed">{q.question}</p>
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
                              className="p-3 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                              <span className="text-xs font-semibold text-slate-200">{opt}</span>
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
                                      : "bg-slate-800 text-slate-400 hover:text-white"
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
                                      : "bg-slate-800 text-slate-400 hover:text-white"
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
                        <label className="text-xs font-bold text-slate-400 block">
                          Nhập kết quả / từ khóa câu trả lời của bạn:
                        </label>
                        <input
                          type="text"
                          placeholder="Ví dụ: -3.5 hoặc 124..."
                          value={shortAnswers[idx] || ""}
                          onChange={(e) => setShortAnswers({ ...shortAnswers, [idx]: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-4 py-3 text-xs font-extrabold text-amber-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                                  : "bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700"
                              }`}
                            >
                              <span>
                                <strong className="text-amber-400 mr-2">{letters[optIdx]}.</strong>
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
            </div>

            {/* Bottom Submit Bar */}
            <div className="sticky bottom-4 z-30 p-4 bg-slate-950/90 backdrop-blur-md border border-slate-800 rounded-3xl shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-slate-400 font-medium text-center sm:text-left">
                Đã trả lời: <strong className="text-emerald-400">{Object.keys(mcqAnswers).length + Object.keys(tfAnswers).length + Object.keys(shortAnswers).length}</strong> / {examPayload.totalQuestions} câu hỏi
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
        )}

        {/* ----------------- STATE 3: SUBMITTED RESULT VIEW ----------------- */}
        {examState === "submitted" && resultData && (
          <div className="max-w-3xl mx-auto space-y-6 py-6">
            <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">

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
                <h3 className="text-xs font-black text-slate-300 uppercase tracking-wider">
                  CHI TIẾT ĐÁP ÁN VÀ LỜI GIẢI TỪ HỆ THỐNG:
                </h3>

                <div className="space-y-4">
                  {resultData.detailedGrading.map((item, idx) => (
                    <div
                      key={idx}
                      className={`p-5 rounded-2xl border space-y-2.5 ${
                        item.isCorrect
                          ? "bg-slate-900/80 border-emerald-800/60"
                          : "bg-slate-900/80 border-rose-800/60"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-xs text-indigo-400">{item.questionNo}</span>
                        <span
                          className={`px-3 py-1 text-[10px] font-black rounded-full uppercase flex items-center gap-1 ${
                            item.isCorrect
                              ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                              : "bg-rose-950 text-rose-300 border border-rose-800"
                          }`}
                        >
                          {item.isCorrect ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          <span>{item.isCorrect ? "ĐÚNG" : "SAI"}</span>
                        </span>
                      </div>

                      <p className="text-xs font-bold text-white">{item.questionText}</p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                        <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800">
                          <span className="text-[10px] text-slate-400 uppercase font-black block">Bài làm của bạn:</span>
                          <span className={item.isCorrect ? "text-emerald-300 font-extrabold" : "text-rose-300 font-extrabold"}>
                            {item.studentAnswer}
                          </span>
                        </div>

                        <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800">
                          <span className="text-[10px] text-slate-400 uppercase font-black block">Đáp án đúng chuẩn:</span>
                          <span className="text-amber-300 font-extrabold">{item.correctAnswer}</span>
                        </div>
                      </div>

                      {item.explanation && (
                        <div className="p-3 bg-indigo-950/40 border border-indigo-900 rounded-xl text-xs text-indigo-200 space-y-1">
                          <span className="font-black text-indigo-400 block text-[10px] uppercase">💡 Lời giải chi tiết:</span>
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
                className="w-full py-3.5 bg-slate-800 hover:bg-slate-700 text-white font-black text-xs rounded-2xl flex items-center justify-center gap-2 cursor-pointer transition-all uppercase tracking-wide"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Thoát Phòng Thi</span>
              </button>
            </div>
          </div>
        )}

      </main>

      {/* VIOLATION MODAL ALERT (LOCK SCREEN) */}
      {showViolationModal && (
        <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-xl flex items-center justify-center z-[300] p-4">
          <div className="bg-slate-900 border-2 border-rose-600 rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-5 text-center shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-3xl bg-rose-600/20 text-rose-500 flex items-center justify-center mx-auto border border-rose-500/40 shadow-inner">
              <ShieldAlert className="w-10 h-10 animate-pulse" />
            </div>

            <div className="space-y-2">
              <span className="text-[10px] bg-rose-950 border border-rose-700 text-rose-300 font-black px-3 py-1 rounded-full uppercase tracking-wider">
                🔒 BÀI THI ĐÃ BỊ TẠM KHÓA / NGƯNG LÀM BÀI
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-white">PHÁT HIỆN HÀNH VI VI PHẠM</h3>
            </div>

            <div className="p-4 bg-rose-950/60 border border-rose-800/80 rounded-2xl text-xs text-rose-200 font-bold leading-relaxed">
              {violationMessage}
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Hệ thống chống gian lận đã tạm ngừng tiến trình làm bài. Mọi lịch sử nhấn ESC, chuyển tab hoặc thoát toàn màn hình đều được ghi lại vào nhật ký giám sát gửi cho giáo viên.
            </p>

            {violationCount >= (examPayload?.antiCheat.maxViolations || 3) ? (
              <div className="p-4 bg-rose-900/80 border border-rose-600 rounded-2xl text-xs text-white font-black uppercase tracking-wider animate-pulse">
                🛑 BÀI THI ĐÃ BỊ KHÓA VĨNH VIỄN DO VƯỢT QUÁ SỐ LẦN VI PHẠM! HỆ THỐNG ĐANG TỰ ĐỘNG NỘP BÀI...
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
