import React, { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Award,
  BookOpen,
  History,
  User,
  Hash,
  Send,
  Flag,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  Play,
  RotateCcw,
  Check,
  X,
  FileText,
  HelpCircle,
  ArrowLeft,
  Search,
  Monitor,
  Sparkles,
  Layers,
  ChevronDown,
  Maximize2,
  Minimize2,
  ShieldAlert,
  Trash2,
  Info,
  Columns,
  Square,
  List,
  Type,
  Sliders,
  Settings2,
  ChevronUp,
  Grid
} from "lucide-react";
import {
  ComputerExam,
  ComputerExamQuestion,
  CandidateInfo,
  QuestionUserAnswer,
  ComputerExamSubmission,
  ComputerExamSubject
} from "../types/computerExam";
import { ComputerExamBankService, INITIAL_COMPUTER_EXAMS } from "../services/computerExamBank";
import { MathText } from "../components/Common/MathText";
import { showAppleNotification } from "../components/Common/AppleNotification";
import { generateStudentExamVariant } from "../utils/examShuffle";

export default function ComputerExamPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { code: routeCode } = useParams<{ code?: string }>();

  // Steps: "select_exam" | "candidate_info" | "testing" | "result" | "not_found"
  const [currentStep, setCurrentStep] = useState<"select_exam" | "candidate_info" | "testing" | "result" | "not_found">("select_exam");
  const [notFoundCode, setNotFoundCode] = useState<string | null>(null);

  // Exam list & Selected Exam
  const [exams, setExams] = useState<ComputerExam[]>([]);
  const [selectedExam, setSelectedExam] = useState<ComputerExam | null>(null);
  const [subjectFilter, setSubjectFilter] = useState<string>("Tất cả");

  // Candidate Profile
  const [candidateInfo, setCandidateInfo] = useState<CandidateInfo>(() => {
    const randomSbd = Math.floor(100000 + Math.random() * 900000).toString();
    return {
      sbd: randomSbd,
      name: "Thí sinh tự do",
      room: "Phòng thi số 01",
      dob: "15/08/2007"
    };
  });

  // Test Running State
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState<number>(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, QuestionUserAnswer>>({});
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number>(5400); // 90 min default
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState<boolean>(false);
  const [finalSubmission, setFinalSubmission] = useState<ComputerExamSubmission | null>(null);

  // Student Examination History & Past Results
  const [pastSubmissions, setPastSubmissions] = useState<ComputerExamSubmission[]>([]);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState<boolean>(false);
  const [historySubjectFilter, setHistorySubjectFilter] = useState<string>("Tất cả");
  const [lobbyExamToDelete, setLobbyExamToDelete] = useState<{ id: string; title: string } | null>(null);

  // Load student history on mount
  useEffect(() => {
    ComputerExamBankService.getStudentSubmissions().then(subs => {
      setPastSubmissions(subs);
    });
  }, []);

  // Audio Listening State (For English)
  const [listeningPlaysLeft, setListeningPlaysLeft] = useState<number>(2);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const speechUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Fullscreen & Anti-cheat lockdown state
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [tabSwitchCount, setTabSwitchCount] = useState<number>(0);
  const [showExitWarningModal, setShowExitWarningModal] = useState<boolean>(false);

  // Mobile Palette Drawer Toggle
  const [isPaletteOpenMobile, setIsPaletteOpenMobile] = useState<boolean>(false);

  // Clean Mode, Flexible Quiz Layout & Screen Readability State
  const [isCleanMode, setIsCleanMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("computer_exam_clean_mode");
      return saved !== null ? saved === "true" : true; // default Clean Mode ON for clean distraction-free testing
    } catch {
      return true;
    }
  });
  const [showExamInfo, setShowExamInfo] = useState<boolean>(false);
  const [quizLayout, setQuizLayout] = useState<"split" | "focus" | "list">(() => {
    try {
      const saved = localStorage.getItem("computer_exam_quiz_layout");
      return (saved as "split" | "focus" | "list") || "split";
    } catch {
      return "split";
    }
  });
  const [fontSizeLevel, setFontSizeLevel] = useState<"standard" | "large" | "xlarge">(() => {
    try {
      const saved = localStorage.getItem("computer_exam_font_size");
      return (saved as "standard" | "large" | "xlarge") || "large";
    } catch {
      return "large";
    }
  });

  const handleToggleCleanMode = () => {
    const next = !isCleanMode;
    setIsCleanMode(next);
    try {
      localStorage.setItem("computer_exam_clean_mode", String(next));
    } catch {}
    showAppleNotification({
      title: next ? "Chế độ Tinh gọn (Clean Mode): BẬT" : "Chế độ Tiêu chuẩn (Standard): BẬT",
      message: next
        ? "Đã chuyển toàn bộ tiêu đề, thông tin và quy chế vào mục Thông Tin Đề Thi để mở rộng tối đa vùng làm bài"
        : "Đã hiển thị lại đầy đủ thanh thông tin đề thi",
      type: "info"
    });
  };

  const handleChangeQuizLayout = (layout: "split" | "focus" | "list") => {
    setQuizLayout(layout);
    try {
      localStorage.setItem("computer_exam_quiz_layout", layout);
    } catch {}
  };

  const handleChangeFontSize = (size: "standard" | "large" | "xlarge") => {
    setFontSizeLevel(size);
    try {
      localStorage.setItem("computer_exam_font_size", size);
    } catch {}
  };

  // Toggle Fullscreen helper
  const requestFullscreenMode = () => {
    try {
      const elem = document.documentElement;
      if (elem.requestFullscreen) {
        elem.requestFullscreen().catch(() => {});
      } else if ((elem as any).webkitRequestFullscreen) {
        (elem as any).webkitRequestFullscreen();
      }
      setIsFullscreen(true);
    } catch (err) {
      console.warn("Fullscreen request error:", err);
    }
  };

  const exitFullscreenMode = () => {
    try {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      } else if ((document as any).webkitExitFullscreen) {
        (document as any).webkitExitFullscreen();
      }
      setIsFullscreen(false);
    } catch (err) {
      console.warn("Exit fullscreen error:", err);
    }
  };

  // Listen to fullscreen changes & monitor tab visibility/cheating
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isCurrentlyFullscreen = Boolean(document.fullscreenElement || (document as any).webkitFullscreenElement);
      setIsFullscreen(isCurrentlyFullscreen);

      if (currentStep === "testing" && !isCurrentlyFullscreen) {
        setShowExitWarningModal(true);
      }
    };

    const handleVisibilityChange = () => {
      if (currentStep === "testing" && document.hidden) {
        setTabSwitchCount(prev => prev + 1);
        setShowExitWarningModal(true);
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [currentStep]);

  // Load exams
  useEffect(() => {
    async function loadData() {
      const list = await ComputerExamBankService.getExams();
      setExams(list);

      // Check if code in URL matches an exam (via route param /thi-thu/:code OR search query ?code=... / ?id=...)
      const searchParams = new URLSearchParams(location.search);
      const queryParamId = (searchParams.get("id") || "").trim().toLowerCase();
      const queryParamCode = (searchParams.get("code") || searchParams.get("exam") || searchParams.get("examCode") || "").trim().toLowerCase();
      const effectiveRouteParam = (routeCode || "").trim().toLowerCase();
      const effectiveCode = (queryParamCode || effectiveRouteParam).trim().toLowerCase();

      if (queryParamId || effectiveCode || effectiveRouteParam) {
        // Priority 1: Match EXACT exam ID (ensures user-uploaded or shared exams open precisely)
        let matched = list.find(e => 
          (queryParamId && e.id.toLowerCase() === queryParamId) || 
          (effectiveRouteParam && e.id.toLowerCase() === effectiveRouteParam) ||
          (effectiveCode && e.id.toLowerCase() === effectiveCode)
        );

        // Priority 2: Match by examCode, but prioritize USER-UPLOADED / custom exams over default mock exams
        if (!matched && effectiveCode) {
          const candidates = list.filter(e => e.examCode.toLowerCase() === effectiveCode);
          if (candidates.length > 0) {
            // Sort user-created exams first, then sort by newest update/creation
            candidates.sort((a, b) => {
              const aIsMock = a.id.startsWith("mock-") ? 1 : 0;
              const bIsMock = b.id.startsWith("mock-") ? 1 : 0;
              if (aIsMock !== bIsMock) return aIsMock - bIsMock;
              const timeA = new Date(a.updatedAt || a.createdAt || 0).getTime();
              const timeB = new Date(b.updatedAt || b.createdAt || 0).getTime();
              return timeB - timeA;
            });
            matched = candidates[0];
          }
        }

        // Priority 3: Exact title match only (strict, never loose substring for short numbers/words)
        if (!matched && effectiveCode && effectiveCode.length >= 6) {
          matched = list.find(e => e.title.toLowerCase() === effectiveCode);
        }

        if (matched) {
          setSelectedExam(matched);
          setCurrentStep("candidate_info");
          showAppleNotification({
            title: "Phòng Thi Trực Tuyến",
            message: `Chào mừng bạn đến phòng thi: ${matched.title} (Mã đề: ${matched.examCode}). Vui lòng nhập thông tin để bắt đầu!`,
            type: "info",
            duration: 4000
          });
        } else {
          // Strict error screen when code is invalid or exam doesn't exist
          setNotFoundCode(effectiveCode || queryParamId || effectiveRouteParam);
          setSelectedExam(null);
          setCurrentStep("not_found");
        }
      }
    }
    loadData();
  }, [routeCode, location.search]);

  // Timer Countdown during Testing
  useEffect(() => {
    if (currentStep !== "testing") return;

    const timer = setInterval(() => {
      setTimeRemainingSeconds(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentStep]);

  // Format seconds to mm:ss or hh:mm:ss
  const formatTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) {
      return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Start Exam
  const handleStartExam = (exam: ComputerExam) => {
    // Intelligently generate dynamic randomized variant for this student (Auto-Shuffle across 40 students)
    const { shuffledExam, assignedCode, isShuffled } = generateStudentExamVariant(exam, candidateInfo);
    const updatedCandidate = {
      ...candidateInfo,
      assignedExamCode: assignedCode
    };
    setCandidateInfo(updatedCandidate);
    setSelectedExam(shuffledExam);
    setTimeRemainingSeconds(shuffledExam.durationMinutes * 60);
    setCurrentQuestionIdx(0);
    setUserAnswers({});
    setListeningPlaysLeft(shuffledExam.maxListeningPlays || 2);
    setTabSwitchCount(0);
    setShowExitWarningModal(false);
    requestFullscreenMode();
    setCurrentStep("testing");

    showAppleNotification({
      title: "Phòng Thi Trực Tuyến",
      message: isShuffled
        ? `Hệ thống đã tự động cấp Mã Đề ${assignedCode} cho bạn (Môn ${shuffledExam.subject}, ${shuffledExam.questions.length} câu - ${shuffledExam.durationMinutes} phút). Chúc bạn làm bài đạt điểm cao!`
        : `Đã phát đề thi môn ${shuffledExam.subject} (${shuffledExam.questions.length} câu - ${shuffledExam.durationMinutes} phút). Chúc bạn làm bài tự tin, đạt kết quả tốt nhất!`,
      type: "info",
      duration: 4500
    });
  };

  // Keyboard navigation shortcuts
  useEffect(() => {
    if (currentStep !== "testing" || !selectedExam) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept when user is typing in short_answer input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.key === "ArrowLeft") {
        setCurrentQuestionIdx(prev => Math.max(0, prev - 1));
      } else if (e.key === "ArrowRight") {
        setCurrentQuestionIdx(prev => Math.min(selectedExam.questions.length - 1, prev + 1));
      } else if (["1", "2", "3", "4"].includes(e.key) || ["a", "b", "c", "d", "A", "B", "C", "D"].includes(e.key)) {
        const curQ = selectedExam.questions[currentQuestionIdx];
        if (curQ && curQ.type === "mcq") {
          let optIdx = -1;
          if (["1", "a", "A"].includes(e.key)) optIdx = 0;
          if (["2", "b", "B"].includes(e.key)) optIdx = 1;
          if (["3", "c", "C"].includes(e.key)) optIdx = 2;
          if (["4", "d", "D"].includes(e.key)) optIdx = 3;
          if (optIdx >= 0) handleSelectMcqOption(curQ.id, optIdx);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentStep, currentQuestionIdx, selectedExam]);

  // Answer Handlers
  const handleSelectMcqOption = (qId: string, optIdx: number) => {
    setUserAnswers(prev => ({
      ...prev,
      [qId]: {
        ...prev[qId],
        questionId: qId,
        selectedOption: optIdx
      }
    }));
  };

  const handleSelectTrueFalse = (qId: string, statementKey: "a" | "b" | "c" | "d", val: boolean) => {
    setUserAnswers(prev => {
      const currentTf = prev[qId]?.tfAnswers || { a: null, b: null, c: null, d: null };
      return {
        ...prev,
        [qId]: {
          ...prev[qId],
          questionId: qId,
          tfAnswers: {
            ...currentTf,
            [statementKey]: val
          }
        }
      };
    });
  };

  const handleShortAnswerChange = (qId: string, val: string) => {
    setUserAnswers(prev => ({
      ...prev,
      [qId]: {
        ...prev[qId],
        questionId: qId,
        shortAnswerInput: val
      }
    }));
  };

  const handleEssayAnswerChange = (qId: string, val: string) => {
    setUserAnswers(prev => ({
      ...prev,
      [qId]: {
        ...prev[qId],
        questionId: qId,
        essayAnswer: val
      }
    }));
  };

  const handleDeleteExamInLobby = (e: React.MouseEvent, examId: string, title: string) => {
    e.stopPropagation();
    setLobbyExamToDelete({ id: examId, title });
  };

  const confirmDeleteExamInLobby = async () => {
    if (!lobbyExamToDelete) return;
    const { id, title } = lobbyExamToDelete;
    await ComputerExamBankService.deleteExam(id);
    setExams(prev => prev.filter(item => item.id !== id));
    setLobbyExamToDelete(null);
    showAppleNotification({
      title: "Đã Xóa Đề Thi",
      message: `Đã xóa "${title}" thành công.`,
      type: "success",
      duration: 3000
    });
  };

  const handleToggleFlag = (qId: string) => {
    setUserAnswers(prev => {
      const willBeFlagged = !prev[qId]?.isFlagged;
      showAppleNotification({
        title: willBeFlagged ? "Đã Gắn Cờ Câu Hỏi" : "Đã Bỏ Đánh Dấu",
        message: willBeFlagged ? "Câu hỏi đã được đánh dấu cờ để bạn rà soát lại trước khi nộp bài." : "Đã bỏ cờ đánh dấu câu hỏi.",
        type: willBeFlagged ? "warning" : "info",
        duration: 1800
      });
      return {
        ...prev,
        [qId]: {
          ...prev[qId],
          questionId: qId,
          isFlagged: willBeFlagged
        }
      };
    });
  };

  // Helper check if question answered
  const isQuestionAnswered = (q: ComputerExamQuestion): boolean => {
    const ans = userAnswers[q.id];
    if (!ans) return false;
    if (q.type === "mcq") {
      return ans.selectedOption !== undefined;
    }
    if (q.type === "true_false") {
      const tf = ans.tfAnswers;
      if (!tf) return false;
      return tf.a !== null || tf.b !== null || tf.c !== null || tf.d !== null;
    }
    if (q.type === "short_answer") {
      return !!ans.shortAnswerInput && ans.shortAnswerInput.trim().length > 0;
    }
    if (q.type === "essay") {
      return !!ans.essayAnswer && ans.essayAnswer.trim().length > 0;
    }
    return false;
  };

  // English Audio Listening Player Handler
  const handlePlayListeningAudio = (transcript?: string, audioUrl?: string) => {
    if (listeningPlaysLeft <= 0) {
      showAppleNotification({
        title: "Giới Hạn Lượt Nghe",
        message: "Bạn đã dùng hết số lần nghe cho phép (Tối đa 2 lần) theo quy chế thi!",
        type: "warning",
        duration: 3500
      });
      return;
    }

    if (audioUrl) {
      const audio = new Audio(audioUrl);
      setIsPlayingAudio(true);
      audio.play();
      audio.onended = () => {
        setIsPlayingAudio(false);
        setListeningPlaysLeft(prev => prev - 1);
      };
      return;
    }

    // Web Speech Synthesis Native Fallback
    if ('speechSynthesis' in window && transcript) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(transcript);
      utterance.lang = "en-US";
      utterance.rate = 0.95;
      utterance.pitch = 1.0;

      // Try selecting en-US or en-GB natural voice
      const voices = window.speechSynthesis.getVoices();
      const engVoice = voices.find(v => v.lang.startsWith("en") && (v.name.includes("Natural") || v.name.includes("Google") || v.name.includes("Samantha")));
      if (engVoice) utterance.voice = engVoice;

      utterance.onstart = () => setIsPlayingAudio(true);
      utterance.onend = () => {
        setIsPlayingAudio(false);
        setListeningPlaysLeft(prev => prev - 1);
      };
      utterance.onerror = () => setIsPlayingAudio(false);

      speechUtteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    } else {
      alert("Thiết bị không hỗ trợ phát âm thanh trực tiếp. Vui lòng đọc transcript bên dưới.");
    }
  };

  const handleStopListeningAudio = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlayingAudio(false);
  };

  // Submit Logic
  const handleAutoSubmit = () => {
    handleSubmitConfirmed();
  };

  const handleSubmitConfirmed = async () => {
    if (!selectedExam) return;

    // Calculate score
    let totalPoints = 0;
    let earnedPoints = 0;
    let correctCount = 0;

    selectedExam.questions.forEach(q => {
      const qWeight = q.points || (10 / selectedExam.questions.length);
      totalPoints += qWeight;
      const ans = userAnswers[q.id];

      if (q.type === "mcq") {
        if (ans && ans.selectedOption === q.correctAnswer) {
          earnedPoints += qWeight;
          correctCount++;
        }
      } else if (q.type === "true_false") {
        if (ans && ans.tfAnswers && q.tfStatements) {
          let subMatches = 0;
          q.tfStatements.forEach(stmt => {
            if (ans.tfAnswers![stmt.label] === stmt.isCorrect) {
              subMatches++;
            }
          });
          // Official scoring for True/False: 1 ý = 0.1đ, 2 ý = 0.25đ, 3 ý = 0.5đ, 4 ý = 1.0đ
          if (subMatches === 1) earnedPoints += 0.1;
          else if (subMatches === 2) earnedPoints += 0.25;
          else if (subMatches === 3) earnedPoints += 0.5;
          else if (subMatches === 4) {
            earnedPoints += 1.0;
            correctCount++;
          }
        }
      } else if (q.type === "short_answer") {
        if (ans && ans.shortAnswerInput && q.shortAnswerKey) {
          const userVal = ans.shortAnswerInput.trim().toLowerCase().replace(/\s+/g, '');
          const keyVal = q.shortAnswerKey.trim().toLowerCase().replace(/\s+/g, '');
          if (userVal === keyVal || userVal.replace(',', '.') === keyVal.replace(',', '.')) {
            earnedPoints += qWeight;
            correctCount++;
          }
        }
      } else if (q.type === "essay") {
        if (ans && ans.essayAnswer && ans.essayAnswer.trim().length > 0) {
          // Essay response is recorded and credited for completion
          earnedPoints += qWeight;
          correctCount++;
        }
      }
    });

    // Scale to standard 10.0 scale
    const finalScore = Math.round((earnedPoints / (totalPoints || 10)) * 100) / 10;

    const submission: ComputerExamSubmission = {
      id: "sub-" + Date.now(),
      examId: selectedExam.id,
      examTitle: selectedExam.title,
      subject: selectedExam.subject,
      teacherId: selectedExam.teacherId,
      teacherEmail: selectedExam.teacherEmail,
      candidate: candidateInfo,
      assignedExamCode: candidateInfo.assignedExamCode || selectedExam.examCode,
      startTime: new Date(Date.now() - (selectedExam.durationMinutes * 60 - timeRemainingSeconds) * 1000).toISOString(),
      submitTime: new Date().toISOString(),
      durationSeconds: selectedExam.durationMinutes * 60 - timeRemainingSeconds,
      score: Math.min(10, Math.max(0, finalScore)),
      totalScore: 10,
      correctCount,
      totalQuestions: selectedExam.questions.length,
      violationsCount: tabSwitchCount,
      answers: userAnswers
    };

    setFinalSubmission(submission);
    setIsSubmitModalOpen(false);
    setCurrentStep("result");

    // Immediately reflect in pastSubmissions list for student history
    setPastSubmissions(prev => [submission, ...prev.filter(s => s.id !== submission.id)]);

    showAppleNotification({
      title: "Nộp Bài Thi Thành Công",
      message: `Bạn đạt ${submission.score}/10 điểm (${submission.correctCount}/${submission.totalQuestions} câu làm đúng). Bảng chi tiết kết quả đã sẵn sàng!`,
      type: "success",
      duration: 5000
    });

    // Save to bank
    await ComputerExamBankService.submitResult(submission);
  };

  // Review a past test from history
  const handleReviewPastSubmission = (sub: ComputerExamSubmission) => {
    setFinalSubmission(sub);
    const matched = exams.find(e => e.id === sub.examId);
    if (matched) {
      setSelectedExam(matched);
    } else {
      // Create a fallback exam view object so the review page can render
      setSelectedExam({
        id: sub.examId,
        title: sub.examTitle,
        subject: sub.subject as any,
        grade: "Lớp 12",
        durationMinutes: Math.round(sub.durationSeconds / 60) || 50,
        examCode: sub.assignedExamCode || "101",
        totalQuestions: sub.totalQuestions,
        published: true,
        createdAt: sub.startTime,
        updatedAt: sub.submitTime,
        questions: []
      });
    }
    setCandidateInfo(sub.candidate);
    setUserAnswers(sub.answers || {});
    setCurrentStep("result");
    setIsHistoryModalOpen(false);
  };

  // Delete a submission from history
  const handleDeletePastSubmission = async (subId: string) => {
    await ComputerExamBankService.deleteSubmission(subId);
    setPastSubmissions(prev => prev.filter(s => s.id !== subId));
    showAppleNotification({
      title: "Đã Xóa Lượt Thi",
      message: "Đã xóa kết quả thi này khỏi lịch sử của bạn.",
      type: "info"
    });
  };

  // Reset to full official mock exams matching official national graduation structure
  const handleResetOfficialExams = async () => {
    showAppleNotification({
      title: "Đang Cập Nhật Đề Thi",
      message: "Đang đồng bộ bộ đề thi tốt nghiệp THPT chuẩn đầy đủ câu hỏi các năm trước...",
      type: "loading",
      duration: 1500
    });
    const refreshed = await ComputerExamBankService.resetToDefaultExams();
    setExams(refreshed);
    setTimeout(() => {
      showAppleNotification({
        title: "Đồng Bộ Thành Công",
        message: "Đã nạp toàn diện các bộ đề chuẩn của Bộ GD&ĐT (Toán 22 câu, Tiếng Anh 40 câu, Hóa Học 28 câu, Vật Lí 28 câu, Lịch Sử 28 câu)!",
        type: "success",
        duration: 4500
      });
    }, 600);
  };

  // Filter exams by subject
  const subjectsList: string[] = ["Tất cả", "Toán Học", "Tiếng Anh", "Hóa Học", "Vật Lí", "Ngữ Văn", "Sinh Học", "Lịch Sử", "Địa Lí", "Tin Học"];
  const filteredExams = exams.filter(e => subjectFilter === "Tất cả" || e.subject === subjectFilter);

  // In-app modal for deleting exams in lobby (bypasses window.confirm for iframe safety)
  const renderDeleteModal = () => {
    if (!lobbyExamToDelete) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
          <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
            <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/80 border border-rose-200 dark:border-rose-800 flex items-center justify-center shrink-0">
              <Trash2 className="w-5 h-5 text-rose-600 dark:text-rose-400" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Xác Nhận Xóa Đề Thi
              </h3>
              <p className="text-xs text-slate-500 font-medium">Hành động này không thể hoàn tác</p>
            </div>
          </div>

          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
            Bạn có chắc chắn muốn xóa đề thi <strong className="text-slate-900 dark:text-white">"{lobbyExamToDelete.title}"</strong> khỏi ngân hàng thi thử không?
          </p>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setLobbyExamToDelete(null)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 transition cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button
              type="button"
              onClick={confirmDeleteExamInLobby}
              className="px-4 py-2 rounded-xl text-xs font-black text-white bg-rose-600 hover:bg-rose-700 shadow-md transition active:scale-95 cursor-pointer flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Xác Nhận Xóa</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  // Student Submissions & Result History Modal
  const renderHistoryModal = () => {
    if (!isHistoryModalOpen) return null;

    const filteredSubs = historySubjectFilter === "Tất cả"
      ? pastSubmissions
      : pastSubmissions.filter(s => s.subject === historySubjectFilter);

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
          {/* Modal Header */}
          <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-200 dark:border-indigo-800">
                <History className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-black text-slate-900 dark:text-white text-base">
                  Lịch Sử Thi & Kết Quả Đã Nộp
                </h3>
                <p className="text-xs text-slate-500">
                  Lưu trữ kết quả thi môn Văn, Hóa, Toán, Tiếng Anh... ({pastSubmissions.length} lượt thi)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsHistoryModalOpen(false)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Subject Filters */}
          <div className="px-4 sm:px-5 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 flex items-center gap-1.5 overflow-x-auto text-xs font-bold">
            {["Tất cả", "Toán Học", "Ngữ Văn", "Hóa Học", "Tiếng Anh", "Vật Lí", "Sinh Học", "Lịch Sử", "Địa Lí"].map(subj => (
              <button
                key={subj}
                type="button"
                onClick={() => setHistorySubjectFilter(subj)}
                className={`px-3 py-1 rounded-lg shrink-0 transition cursor-pointer ${
                  historySubjectFilter === subj
                    ? "bg-indigo-600 text-white font-black shadow-2xs"
                    : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
                }`}
              >
                {subj}
              </button>
            ))}
          </div>

          {/* Submissions List */}
          <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-3">
            {filteredSubs.length === 0 ? (
              <div className="py-12 text-center text-slate-400 space-y-2">
                <History className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700 opacity-60" />
                <p className="font-bold text-sm">Chưa có kết quả thi nào {historySubjectFilter !== "Tất cả" ? `cho môn ${historySubjectFilter}` : ""}.</p>
                <p className="text-xs text-slate-400">Hãy chọn một đề thi và nộp bài để xem điểm số cùng lời giải chi tiết tại đây!</p>
              </div>
            ) : (
              filteredSubs.map(sub => {
                const isPass = sub.score >= 5.0;
                const dateStr = sub.submitTime ? new Date(sub.submitTime).toLocaleString("vi-VN") : "Gần đây";

                return (
                  <div
                    key={sub.id}
                    className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 shadow-2xs hover:border-indigo-300 dark:hover:border-indigo-700 transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                          {sub.subject}
                        </span>
                        <span className="font-mono text-xs text-slate-400 font-bold">
                          Mã đề: {sub.assignedExamCode || "101"}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          • {dateStr}
                        </span>
                      </div>
                      <h4 className="font-black text-sm text-slate-900 dark:text-slate-100 truncate">
                        {sub.examTitle}
                      </h4>
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-3">
                        <span>SBD: <strong className="text-slate-700 dark:text-slate-300">{sub.candidate?.sbd || "—"}</strong> ({sub.candidate?.name || "Thí sinh"})</span>
                        <span>Đúng: <strong className="text-emerald-600">{sub.correctCount}/{sub.totalQuestions}</strong> câu</span>
                        <span>Thời gian: {Math.floor(sub.durationSeconds / 60)}p {sub.durationSeconds % 60}s</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                      <div className="text-right">
                        <span className={`text-xl font-black block leading-none ${isPass ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                          {sub.score} <span className="text-xs font-bold text-slate-400">/ 10</span>
                        </span>
                        <span className="text-[10px] uppercase font-bold text-slate-400 block mt-0.5">
                          {isPass ? "Đạt chuẩn" : "Cần rèn luyện"}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleReviewPastSubmission(sub)}
                        className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-sm transition active:scale-95 cursor-pointer whitespace-nowrap"
                      >
                        Xem Lại Bài Thi
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeletePastSubmission(sub.id)}
                        className="p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition cursor-pointer"
                        title="Xóa bản ghi này"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    );
  };

  // ----------------------------------------------------
  // STEP: EXAM NOT FOUND ERROR
  // ----------------------------------------------------
  if (currentStep === "not_found") {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="liquid-card max-w-md w-full p-8 rounded-3xl border border-rose-200 dark:border-rose-900/60 bg-white/95 dark:bg-slate-900/95 shadow-2xl text-center space-y-5 animate-in fade-in zoom-in-95 duration-200">
          <div className="w-16 h-16 rounded-2xl bg-rose-100 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800 flex items-center justify-center mx-auto text-rose-600 dark:text-rose-400 shadow-sm">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight leading-snug">
              Mã đề thi không tồn tại hoặc phòng thi chưa mở
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Không tìm thấy đề thi với mã <strong className="font-mono text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 px-2 py-0.5 rounded-md border border-rose-200 dark:border-rose-900">{notFoundCode || routeCode || "---"}</strong>. Vui lòng kiểm tra lại đường dẫn phòng thi do giáo viên cung cấp.
            </p>
          </div>
          <div className="pt-2 flex flex-col gap-2.5">
            <button
              onClick={() => {
                setNotFoundCode(null);
                setCurrentStep("select_exam");
                navigate("/thi-thu");
              }}
              className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl transition shadow-md shadow-blue-500/20 cursor-pointer text-sm"
            >
              Xem Danh Sách Đề Thi Khác
            </button>
            <button
              onClick={() => navigate("/")}
              className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold rounded-xl transition cursor-pointer text-xs"
            >
              Về Trang Chủ
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // STEP 1: EXAM SELECTOR LOBBY
  // ----------------------------------------------------
  if (currentStep === "select_exam") {
    return (
      <div className="min-h-screen bg-transparent text-slate-900 dark:text-slate-100 flex flex-col">
        {/* Top Header */}
        <header className="liquid-nav apple-glass-nav sticky top-0 z-30">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate("/")}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition text-slate-600 dark:text-slate-300"
                title="Về trang chủ"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
                  <Monitor className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-800 dark:text-slate-100">
                    Hệ Thống Thi Trực Tuyến Trên Máy Tính
                  </h1>
                  <p className="text-[11px] text-blue-600 dark:text-blue-400 font-bold">
                    Cổng Thi Thử & Rèn Luyện Thao Tác Chuẩn Phòng Thi THPT
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsHistoryModalOpen(true)}
                className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/70 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-xl text-xs font-black flex items-center gap-1.5 transition shadow-2xs cursor-pointer active:scale-95"
                title="Xem lại lịch sử thi và điểm số các môn đã làm"
              >
                <History className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Lịch Sử Thi ({pastSubmissions.length})</span>
              </button>

              <button
                onClick={handleResetOfficialExams}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-sm cursor-pointer"
                title="Đồng bộ lại toàn bộ đề thi chuẩn tốt nghiệp THPT của Bộ GD&ĐT"
              >
                <RotateCcw className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span className="hidden sm:inline">Khôi phục đề chuẩn (22 - 40 câu)</span>
                <span className="sm:hidden">Đồng bộ đề</span>
              </button>

              <span className="hidden md:flex px-3 py-1 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-full text-xs font-bold items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                Máy chủ sẵn sàng
              </span>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 py-6 sm:py-8 flex-1 w-full">
          {/* Information Banner */}
          <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-sky-800 text-white rounded-2xl p-5 sm:p-7 shadow-lg mb-8 relative overflow-hidden">
            <div className="relative z-10 max-w-3xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-bold mb-3">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Chuẩn hóa cấu trúc thi tốt nghiệp mới trên máy tính
              </span>
              <h2 className="text-xl sm:text-2xl font-black mb-2 leading-tight">
                Làm quen với phòng thi máy tính: Tối ưu phản xạ, không bỡ ngỡ
              </h2>
              <p className="text-sm text-blue-100 leading-relaxed">
                Hệ thống mô phỏng đầy đủ giao diện phòng thi thực tế: Chia 3 phần trắc nghiệm chuẩn (Phần I: 4 lựa chọn, Phần II: Đúng/Sai 4 ý, Phần III: Trả lời ngắn), hỗ trợ nghe Tiếng Anh có giới hạn lần nghe, công thức Toán - Lí - Hóa KaTeX và đồ thị vector sắc nét.
              </p>
            </div>
          </div>

          {/* Subject Filter Chips */}
          <div className="mb-6">
            <h3 className="text-xs font-black uppercase text-slate-500 tracking-wider mb-2.5">
              Chọn Môn Thi Cần Thử Sức
            </h3>
            <div className="flex flex-wrap gap-2">
              {subjectsList.map(sub => (
                <button
                  key={sub}
                  onClick={() => setSubjectFilter(sub)}
                  className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${
                    subjectFilter === sub
                      ? "bg-blue-600 text-white shadow-md shadow-blue-500/30 scale-102"
                      : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          </div>

          {/* Exams Grid */}
          {filteredExams.length === 0 ? (
            <div className="liquid-card rounded-3xl p-8 sm:p-12 text-center border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 max-w-xl mx-auto space-y-4 shadow-sm">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
                <FileText className="w-8 h-8" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-lg font-black text-slate-900 dark:text-slate-100">
                  {subjectFilter === "Tất cả" ? "Chưa có đề thi nào trong hệ thống" : `Chưa có đề thi môn ${subjectFilter}`}
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  Thầy/Cô hãy truy cập mục <strong>Quản Lý Đề Thi</strong> để tải lên đề thi từ file Word/PDF hoặc nhập mã đề trực tiếp từ liên kết phòng thi.
                </p>
              </div>
              <div className="pt-2 flex justify-center gap-3">
                <button
                  onClick={() => navigate("/admin/computer-exam-bank")}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition shadow-sm cursor-pointer"
                >
                  Đến Quản Lý Đề Thi
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredExams.map(exam => (
                <div
                  key={exam.id}
                  className="liquid-card rounded-2xl p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="px-2.5 py-1 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-lg text-xs font-black">
                        Môn: {exam.subject}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-500">
                          Mã: <strong className="text-slate-800 dark:text-slate-200">{exam.examCode}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteExamInLobby(e, exam.id, exam.title)}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition cursor-pointer"
                          title="Xóa đề thi này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <h4 className="text-base font-black text-slate-900 dark:text-slate-100 mb-2 line-clamp-2">
                      {exam.title}
                    </h4>

                    <div className="grid grid-cols-2 gap-2 my-4 text-xs font-semibold text-slate-600 dark:text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-amber-500" />
                        <span>{exam.durationMinutes} phút</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-indigo-500" />
                        <span>{exam.totalQuestions || exam.questions.length} câu hỏi</span>
                      </div>
                      <div className="flex items-center gap-1.5 col-span-2">
                        <Layers className="w-4 h-4 text-emerald-500" />
                        <span>Đầy đủ Phần I, II (Đúng/Sai), III (Điền số)</span>
                      </div>
                      {exam.hasListening && (
                        <div className="flex items-center gap-1.5 col-span-2 text-rose-600 dark:text-rose-400">
                          <Volume2 className="w-4 h-4" />
                          <span>Có bài thi Nghe (Tối đa 2 lần nghe)</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setSelectedExam(exam);
                      setCurrentStep("candidate_info");
                    }}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-black text-sm rounded-xl shadow-md transition-all active:scale-98 flex items-center justify-center gap-2 cursor-pointer mt-2"
                  >
                    <span>Bắt Đầu Làm Bài</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </main>

        {renderHistoryModal()}
        {renderDeleteModal()}
      </div>
    );
  }

  // ----------------------------------------------------
  // STEP 2: CANDIDATE INFO & CONFIRMATION
  // ----------------------------------------------------
  if (currentStep === "candidate_info" && selectedExam) {
    return (
      <div className="min-h-screen bg-transparent text-slate-900 dark:text-slate-100 flex flex-col">
        {/* Header */}
        <header className="liquid-nav apple-glass-nav py-4 px-4 sticky top-0 z-30">
          <div className="max-w-4xl mx-auto flex items-center justify-between">
            <button
              onClick={() => setCurrentStep("select_exam")}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Đổi môn thi khác</span>
            </button>
            <h1 className="text-sm sm:text-base font-black uppercase text-blue-700 dark:text-blue-400">
              Xác Nhận Thông Tin Thí Sinh
            </h1>
            <div className="w-16" />
          </div>
        </header>

        <main className="max-w-2xl mx-auto px-4 py-8 flex-1 w-full flex flex-col justify-center">
          <div className="liquid-card rounded-3xl p-6 sm:p-8 shadow-xl space-y-6 border border-white/80 dark:border-white/10">
            <div className="text-center pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-center gap-2 mb-2">
                <span className="px-3 py-1 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold text-xs rounded-full inline-block">
                  Môn Thi: {selectedExam.subject} • Đề Gốc: {selectedExam.examCode}
                </span>
                {selectedExam.autoShuffleForStudents !== false && (
                  <span className="px-3 py-1 bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 font-black text-xs rounded-full inline-flex items-center gap-1.5 shadow-2xs">
                    <Sparkles className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                    Tự động phân phát mã đề ({(selectedExam.variantCodes || ["101", "102", "103", "104"]).join(", ")})
                  </span>
                )}
              </div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100">
                {selectedExam.title}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Thời gian làm bài: <strong>{selectedExam.durationMinutes} phút</strong> | Số lượng câu: <strong>{selectedExam.questions.length} câu</strong>
              </p>
            </div>

            {/* Smart 1-Link Banner for 40 students */}
            {selectedExam.autoShuffleForStudents !== false && (
              <div className="p-3.5 bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-950/40 dark:to-indigo-950/40 border border-purple-200 dark:border-purple-800/60 rounded-2xl text-xs space-y-1 text-purple-950 dark:text-purple-200">
                <div className="font-black flex items-center gap-1.5 text-purple-800 dark:text-purple-300">
                  <Sparkles className="w-4 h-4 text-purple-600 shrink-0" />
                  <span>Chế độ 1 Link Thông Minh cho cả lớp:</span>
                </div>
                <p className="text-[11px] leading-relaxed text-purple-800 dark:text-purple-300 font-medium">
                  Cả lớp 40 học sinh dùng chung 1 đường link này. Khi bạn bấm <strong>"VÀO THI NGAY"</strong>, hệ thống sẽ tự động gán ngẫu nhiên 1 trong các mã đề <strong>{(selectedExam.variantCodes || ["101", "102", "103", "104"]).join(", ")}</strong>, đồng thời xáo trộn câu hỏi và các phương án A, B, C, D để đảm bảo tính khách quan và công bằng tuyệt đối!
                </p>
              </div>
            )}

            {/* Candidate Inputs */}
            <div className="space-y-4">
              <h3 className="text-xs font-black uppercase text-slate-500 tracking-wider">
                1. Thông tin thí sinh dự thi
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400">Họ và Tên (*)</label>
                  <input
                    type="text"
                    value={candidateInfo.name}
                    onChange={(e) => setCandidateInfo(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-bold focus:ring-2 focus:ring-[#0071e3] outline-none"
                    placeholder="Nguyễn Văn A"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400">Số Báo Danh (SBD)</label>
                  <input
                    type="text"
                    value={candidateInfo.sbd}
                    onChange={(e) => setCandidateInfo(prev => ({ ...prev, sbd: e.target.value }))}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-bold font-mono focus:ring-2 focus:ring-[#0071e3] outline-none uppercase"
                    placeholder="120001"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400">Lớp Học</label>
                  <input
                    type="text"
                    value={candidateInfo.classRoom || ""}
                    onChange={(e) => setCandidateInfo(prev => ({ ...prev, classRoom: e.target.value }))}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-bold focus:ring-2 focus:ring-[#0071e3] outline-none"
                    placeholder="12A1, 12A2..."
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400">Phòng Thi</label>
                  <input
                    type="text"
                    value={candidateInfo.room}
                    onChange={(e) => setCandidateInfo(prev => ({ ...prev, room: e.target.value }))}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-bold focus:ring-2 focus:ring-[#0071e3] outline-none"
                    placeholder="Phòng thi số 01"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400">Ngày Sinh (Tùy chọn)</label>
                  <input
                    type="text"
                    value={candidateInfo.dob}
                    onChange={(e) => setCandidateInfo(prev => ({ ...prev, dob: e.target.value }))}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-bold focus:ring-2 focus:ring-[#0071e3] outline-none"
                    placeholder="15/08/2007"
                  />
                </div>
              </div>
            </div>

            {/* Examination Rules */}
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl p-4 text-xs space-y-1.5 text-amber-900 dark:text-amber-200">
              <div className="font-black flex items-center gap-1.5 text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4" />
                <span>Quy định làm bài thi trên máy tính:</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 font-medium">
                <li>Thời gian bắt đầu đếm ngược ngay khi bấm "Vào Thi Ngay".</li>
                <li>Học sinh có thể dùng phím mũi tên <strong>◀ ▶</strong> hoặc bảng danh sách câu hỏi để chuyển câu.</li>
                <li>Nhấn nút <strong>⚑ Đánh dấu</strong> để ghi nhớ các câu phân vân cần kiểm tra lại trước khi nộp.</li>
                {selectedExam.hasListening && (
                  <li>Môn Tiếng Anh có phần Nghe: Mỗi thí sinh được bấm nghe tối đa <strong>2 lần</strong>.</li>
                )}
                <li>Hệ thống tự động thu bài khi đồng hồ đếm ngược về 00:00.</li>
              </ul>
            </div>

            <button
              onClick={() => handleStartExam(selectedExam)}
              className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-base rounded-xl shadow-lg transition-all active:scale-98 flex items-center justify-center gap-2 cursor-pointer uppercase tracking-wider"
            >
              <span>VÀO THI NGAY</span>
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </main>

        {renderHistoryModal()}
      </div>
    );
  }

  // ----------------------------------------------------
  // STEP 3: OFFICIAL COMPUTER EXAM TESTING SCREEN
  // ----------------------------------------------------
  if (currentStep === "testing" && selectedExam) {
    const currentQ = selectedExam.questions[currentQuestionIdx];
    const totalQCount = selectedExam.questions.length;
    const isFlagged = userAnswers[currentQ?.id]?.isFlagged || false;
    const answeredCount = selectedExam.questions.filter(q => isQuestionAnswered(q)).length;
    const isTimeCritical = timeRemainingSeconds < 300; // < 5 minutes

    return (
      <div className="min-h-screen bg-transparent text-slate-900 dark:text-slate-100 flex flex-col select-none">
        {/* =========================================================================
            OFFICIAL COMPUTER EXAM TOP HEADER BAR
            (Adaptive for Clean Mode, Layout Selection, Font Scaling, Timer & Controls)
           ========================================================================= */}
        <header className="bg-blue-900/90 dark:bg-blue-950/80 backdrop-blur-xl text-white border-b border-blue-800/80 dark:border-blue-900/60 shadow-md sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-2 sm:px-4 py-2.5 flex items-center justify-between gap-2">
            {/* System Title & Candidate / Clean Mode Header Left */}
            <div className="flex items-center gap-2 sm:gap-3 overflow-hidden">
              <div className="hidden xl:block border-r border-blue-800 pr-3">
                <span className="text-[10px] uppercase tracking-wider text-blue-300 font-bold block">HỆ THỐNG THI TRỰC TUYẾN</span>
                <span className="text-xs font-black uppercase text-white block">TRÊN MÁY TÍNH</span>
              </div>

              {/* SBD / Candidate Chip */}
              <div className="flex items-center gap-1.5 text-xs font-bold shrink-0">
                <span className="bg-blue-950/90 px-2 py-1 rounded-lg border border-blue-700/70 font-mono text-[11px] sm:text-xs">
                  SBD: <strong className="text-amber-300">{candidateInfo.sbd}</strong>
                </span>
                {!isCleanMode && (
                  <>
                    <span className="hidden md:inline bg-blue-950/90 px-2 py-1 rounded-lg border border-blue-700/70 truncate max-w-[130px]">
                      {candidateInfo.name}
                    </span>
                    <span className="hidden lg:inline bg-blue-800 px-2 py-1 rounded-lg font-black text-amber-300">
                      {selectedExam.subject}
                    </span>
                    <span className="hidden sm:inline bg-blue-950/90 px-2 py-1 rounded-lg border border-blue-700/70 text-[11px]">
                      Mã: <strong>{candidateInfo.assignedExamCode || selectedExam.examCode}</strong>
                      {candidateInfo.assignedExamCode && candidateInfo.assignedExamCode !== selectedExam.examCode && (
                        <span className="ml-1 text-[10px] text-purple-300 font-normal">(ngẫu nhiên)</span>
                      )}
                    </span>
                  </>
                )}
              </div>

              {/* Collapsible 'Exam Info' Trigger Button */}
              <button
                type="button"
                onClick={() => setShowExamInfo(!showExamInfo)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 border cursor-pointer shrink-0 ${
                  showExamInfo
                    ? "bg-blue-600 border-blue-400 text-white shadow-xs"
                    : "bg-blue-950/90 hover:bg-blue-800/90 border-blue-700/80 text-blue-200"
                }`}
                title="Xem hoặc thu gọn thông tin đề thi, thời gian và quy chế thi"
              >
                <Info className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="hidden sm:inline">Exam Info</span>
                {showExamInfo ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            </div>

            {/* Right Controls: Clean Mode Toggle, Flexible Layouts, Font Scaling, Timer & Submit */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              {/* Clean Mode Toggle Button */}
              <button
                type="button"
                onClick={handleToggleCleanMode}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border shrink-0 ${
                  isCleanMode
                    ? "bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-300 font-black shadow-xs active:scale-95"
                    : "bg-blue-950/90 hover:bg-blue-800 border-blue-700 text-blue-200"
                }`}
                title="Chế độ Tinh Gọn (Clean Mode): Thu gọn toàn bộ tiêu đề, thông tin và quy chế vào mục 'Exam Info' để tối ưu không gian đọc câu hỏi"
              >
                <Sparkles className={`w-3.5 h-3.5 ${isCleanMode ? "text-amber-900 fill-amber-900" : "text-amber-400"}`} />
                <span className="hidden md:inline">Clean Mode:</span>
                <span className={`text-[10px] px-1 py-0.5 rounded font-black ${isCleanMode ? "bg-slate-950 text-amber-300" : "bg-blue-800 text-blue-200"}`}>
                  {isCleanMode ? "BẬT" : "TẮT"}
                </span>
              </button>

              {/* Flexible Quiz Layout Selector (Split / Focus / List) */}
              <div className="hidden sm:flex items-center bg-blue-950/90 rounded-lg p-0.5 border border-blue-800" title="Bố cục bài thi">
                <button
                  type="button"
                  onClick={() => handleChangeQuizLayout("split")}
                  className={`p-1.5 rounded-md text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                    quizLayout === "split" ? "bg-blue-600 text-white shadow-xs font-black" : "text-blue-300 hover:text-white"
                  }`}
                  title="Bố cục 2 Cột (Split View): Câu hỏi + Bảng số bên phải"
                >
                  <Columns className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline text-[10px]">2 Cột</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeQuizLayout("focus")}
                  className={`p-1.5 rounded-md text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                    quizLayout === "focus" ? "bg-blue-600 text-white shadow-xs font-black" : "text-blue-300 hover:text-white"
                  }`}
                  title="Bố cục Tập Trung (Focus Card View): 1 Câu hỏi chính giữa màn hình"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline text-[10px]">Tập trung</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeQuizLayout("list")}
                  className={`p-1.5 rounded-md text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                    quizLayout === "list" ? "bg-blue-600 text-white shadow-xs font-black" : "text-blue-300 hover:text-white"
                  }`}
                  title="Bố cục Danh Sách (All Questions List View): Cuộn làm toàn bộ câu hỏi"
                >
                  <List className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline text-[10px]">Danh sách</span>
                </button>
              </div>

              {/* Digital Screen Font Size Scaler */}
              <div className="hidden md:flex items-center bg-blue-950/90 rounded-lg p-0.5 border border-blue-800 text-xs font-bold" title="Cỡ chữ & độ thoáng câu hỏi trên màn hình kỹ thuật số">
                <button
                  type="button"
                  onClick={() => handleChangeFontSize("standard")}
                  className={`px-2 py-1 rounded transition cursor-pointer ${fontSizeLevel === "standard" ? "bg-blue-600 text-white font-black" : "text-blue-300 hover:text-white"}`}
                  title="Cỡ chữ Chuẩn (16px)"
                >
                  A
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeFontSize("large")}
                  className={`px-2 py-1 rounded transition cursor-pointer ${fontSizeLevel === "large" ? "bg-blue-600 text-white font-black" : "text-blue-300 hover:text-white"}`}
                  title="Cỡ chữ Lớn cho Màn Hình Kỹ Thuật Số (18px)"
                >
                  A+
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeFontSize("xlarge")}
                  className={`px-2 py-1 rounded transition cursor-pointer ${fontSizeLevel === "xlarge" ? "bg-blue-600 text-white font-black" : "text-blue-300 hover:text-white"}`}
                  title="Cỡ chữ Rất Lớn / Máy Chiếu (20px+)"
                >
                  A++
                </button>
              </div>

              {/* Digital Timer */}
              <div className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border font-mono font-black text-xs sm:text-sm shadow-inner transition-colors ${
                isTimeCritical
                  ? "bg-rose-600 border-rose-400 text-white animate-pulse"
                  : "bg-blue-950 border-blue-700 text-amber-300"
              }`}>
                <Clock className="w-4 h-4" />
                <span>{formatTime(timeRemainingSeconds)}</span>
              </div>

              {/* Fullscreen Toggle Button */}
              <button
                type="button"
                onClick={isFullscreen ? exitFullscreenMode : requestFullscreenMode}
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-950/80 hover:bg-blue-800 border border-blue-700 text-blue-200 text-xs font-bold cursor-pointer transition-colors"
                title={isFullscreen ? "Thu nhỏ cửa sổ" : "Chế độ toàn màn hình phòng thi (chống gian lận)"}
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                <span className="hidden xl:inline">{isFullscreen ? "Thu nhỏ" : "Toàn màn hình"}</span>
              </button>

              {/* Submit Button */}
              <button
                onClick={() => setIsSubmitModalOpen(true)}
                className="px-3 sm:px-4 py-1.5 sm:py-2 bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-700 hover:to-rose-800 text-white font-black text-xs sm:text-sm rounded-lg shadow border border-red-400 active:scale-95 cursor-pointer uppercase tracking-wider flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>NỘP BÀI</span>
              </button>

              {/* Mobile Palette Toggle Button */}
              <button
                onClick={() => setIsPaletteOpenMobile(!isPaletteOpenMobile)}
                className="lg:hidden p-1.5 bg-blue-800 hover:bg-blue-700 rounded-lg text-white"
                title="Bảng câu hỏi"
              >
                <Hash className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* =========================================================================
            COLLAPSIBLE 'EXAM INFO' & INSTRUCTIONS SECTION
           ========================================================================= */}
        {showExamInfo ? (
          <div className="max-w-7xl mx-auto w-full px-2 sm:px-4 pt-3">
            <div className="bg-white dark:bg-slate-900 border-2 border-blue-200 dark:border-blue-900/80 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xl space-y-4 animate-in fade-in slide-in-from-top-3 duration-200">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md">
                    <Info className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-sm sm:text-base uppercase tracking-wider text-slate-900 dark:text-white">
                      THÔNG TIN & QUY ĐỊNH PHÒNG THI (EXAM INFO)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                      {selectedExam.title}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowExamInfo(false)}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-black hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1.5 cursor-pointer shadow-xs transition"
                >
                  <span>Thu gọn</span>
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Detailed Metadata Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="p-3 bg-slate-50 dark:bg-slate-950/80 rounded-xl border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Môn thi & Khối lớp:</span>
                  <span className="font-black text-slate-800 dark:text-slate-200 text-sm">
                    {selectedExam.subject} (Lớp {selectedExam.grade || 12})
                  </span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-950/80 rounded-xl border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Mã đề thi làm bài:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-black text-blue-600 dark:text-blue-400 text-sm">
                      {candidateInfo.assignedExamCode || selectedExam.examCode}
                    </span>
                    {candidateInfo.assignedExamCode && (
                      <span className="text-[9px] font-bold px-1.5 py-0.2 bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 rounded">
                        Tự động phân phát
                      </span>
                    )}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-950/80 rounded-xl border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Thời gian làm bài:</span>
                  <span className="font-black text-slate-800 dark:text-slate-200 text-sm">
                    {selectedExam.durationMinutes} phút ({totalQCount} câu)
                  </span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-950/80 rounded-xl border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Thí sinh & SBD:</span>
                  <span className="font-black text-amber-600 dark:text-amber-400 text-sm truncate block">
                    {candidateInfo.name} • SBD: {candidateInfo.sbd}
                  </span>
                </div>
              </div>

              {/* Collapsible Exam Instructions & Rules */}
              <div className="bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 rounded-2xl p-3.5 sm:p-4 text-xs text-amber-950 dark:text-amber-200 space-y-2">
                <div className="font-black flex items-center gap-2 text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                  <span className="uppercase tracking-wider">HƯỚNG DẪN & QUY ĐỊNH LÀM BÀI THI TRÊN MÁY TÍNH</span>
                </div>
                <ul className="list-disc pl-5 space-y-1 text-xs text-amber-900/90 dark:text-amber-200 leading-relaxed font-medium">
                  <li>Thí sinh sử dụng chuột hoặc các phím mũi tên <strong>[◀] [▶]</strong> trên bàn phím để chuyển đổi qua lại giữa các câu hỏi.</li>
                  <li>Dữ liệu câu trả lời được <strong>tự động lưu thời gian thực (Realtime Auto-Save)</strong> vào bộ nhớ hệ thống.</li>
                  <li>Bấm <strong>⚑ Đánh dấu câu hỏi</strong> đối với các câu cần rà soát lại trước khi nộp bài.</li>
                  <li>Bật <strong>Clean Mode</strong> trên thanh công cụ để ẩn bớt thanh thông số và tập trung tối đa cho vùng đọc câu hỏi.</li>
                  <li>Khi hết thời gian làm bài ({formatTime(timeRemainingSeconds)}), hệ thống sẽ tự động thu bài thi của thí sinh.</li>
                </ul>
              </div>
            </div>
          </div>
        ) : isCleanMode ? (
          /* Sleek minimalist bar when in Clean Mode and collapsed */
          <div className="max-w-7xl mx-auto w-full px-2 sm:px-4 pt-2.5">
            <button
              type="button"
              onClick={() => setShowExamInfo(true)}
              className="w-full bg-blue-50/90 dark:bg-blue-950/40 hover:bg-blue-100/90 dark:hover:bg-blue-900/50 border border-blue-200/80 dark:border-blue-800/60 rounded-xl px-3 sm:px-4 py-2 flex items-center justify-between text-xs text-left transition shadow-2xs group cursor-pointer"
            >
              <div className="flex items-center gap-2 overflow-hidden">
                <span className="p-1 rounded-md bg-blue-600 text-white shrink-0 group-hover:scale-105 transition-transform">
                  <Info className="w-3.5 h-3.5" />
                </span>
                <span className="font-bold text-blue-900 dark:text-blue-200 truncate">
                  Exam Info: <strong>{selectedExam.title}</strong> • {selectedExam.subject} (Mã: {selectedExam.examCode})
                </span>
                <span className="hidden md:inline text-slate-500 dark:text-slate-400">
                  • {totalQCount} câu • {selectedExam.durationMinutes} phút • SBD: {candidateInfo.sbd}
                </span>
              </div>
              <div className="flex items-center gap-1 text-blue-700 dark:text-blue-300 font-bold shrink-0">
                <span className="hidden sm:inline">Mở Hướng dẫn & Quy chế</span>
                <ChevronDown className="w-3.5 h-3.5 group-hover:translate-y-0.5 transition-transform" />
              </div>
            </button>
          </div>
        ) : null}

        {/* =========================================================================
            REUSABLE QUESTION CONTENT RENDERER WITH DYNAMIC DIGITAL FONT & PADDING
           ========================================================================= */}
        {(() => {
          // Typography & spacing presets for digital screens
          const typography = {
            standard: {
              questionPrompt: "text-base sm:text-lg font-bold leading-relaxed text-slate-900 dark:text-slate-100",
              optionCard: "p-3.5 sm:p-4 rounded-xl",
              optionBadge: "w-8 h-8 text-sm",
              optionText: "text-sm sm:text-base font-semibold",
              cardPadding: isCleanMode ? "p-5 sm:p-7" : "p-4 sm:p-6",
              statementCard: "p-3 sm:p-4",
              statementText: "text-sm font-semibold",
              tfBtn: "px-3.5 py-1.5 text-xs",
              shortInput: "text-base py-2.5 px-3.5"
            },
            large: {
              questionPrompt: "text-lg sm:text-xl font-extrabold leading-relaxed text-slate-900 dark:text-slate-50",
              optionCard: "p-4 sm:p-5 rounded-2xl",
              optionBadge: "w-10 h-10 text-base font-black",
              optionText: "text-base sm:text-lg font-semibold",
              cardPadding: isCleanMode ? "p-6 sm:p-8 lg:p-9" : "p-5 sm:p-7",
              statementCard: "p-4 sm:p-5",
              statementText: "text-base font-semibold",
              tfBtn: "px-5 py-2 text-sm",
              shortInput: "text-lg py-3.5 px-4"
            },
            xlarge: {
              questionPrompt: "text-xl sm:text-2xl lg:text-[26px] font-black leading-relaxed text-slate-900 dark:text-white tracking-tight",
              optionCard: "p-5 sm:p-6 rounded-2xl",
              optionBadge: "w-12 h-12 text-lg font-black",
              optionText: "text-lg sm:text-xl font-bold",
              cardPadding: isCleanMode ? "p-8 sm:p-10 lg:p-12" : "p-6 sm:p-8",
              statementCard: "p-5 sm:p-6",
              statementText: "text-lg font-bold",
              tfBtn: "px-6 py-2.5 text-base font-black",
              shortInput: "text-xl py-4 px-5"
            }
          }[fontSizeLevel];

          const renderSingleQuestionInner = (q: ComputerExamQuestion, qIdx: number, isListMode: boolean = false) => {
            const isQFlagged = userAnswers[q.id]?.isFlagged || false;
            const isQAnswered = isQuestionAnswered(q);

            return (
              <div
                key={q.id ? `${q.id}_single_${qIdx}` : `q_single_${qIdx}`}
                id={`exam-question-${qIdx}`}
                className={`liquid-card rounded-2xl sm:rounded-3xl border border-white/80 dark:border-white/10 shadow-sm flex flex-col overflow-hidden transition-all ${
                  isListMode ? "scroll-mt-20 shadow-md" : "flex-1"
                }`}
              >
                {/* Question Sub-Header */}
                <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/60 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`px-2.5 py-1 text-xs font-black rounded-lg ${isQAnswered ? "bg-emerald-600 text-white shadow-xs" : "bg-blue-600 text-white"}`}>
                      CÂU {q.number} / {totalQCount}
                    </span>
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                      {q.type === "essay" && "Phần Tự Luận / Viết"}
                      {q.type !== "essay" && q.part === "I" && "Phần I: 4 Phương án"}
                      {q.type !== "essay" && q.part === "II" && "Phần II: Đúng / Sai"}
                      {q.type !== "essay" && q.part === "III" && "Phần III: Trả lời ngắn"}
                    </span>
                    <span className="hidden sm:inline text-[11px] text-slate-400 font-semibold">
                      ({q.points || 0.25} điểm)
                    </span>
                    {isQAnswered && (
                      <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-extrabold px-2.5 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800 flex items-center gap-1">
                        <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                        <span>Đã trả lời</span>
                      </span>
                    )}
                  </div>

                  {/* Flag / Bookmark Button */}
                  <button
                    type="button"
                    onClick={() => handleToggleFlag(q.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border cursor-pointer ${
                      isQFlagged
                        ? "bg-amber-100 dark:bg-amber-950 border-amber-400 text-amber-800 dark:text-amber-200 font-black shadow-sm"
                        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    <Flag className={`w-3.5 h-3.5 ${isQFlagged ? "fill-amber-500 text-amber-500" : ""}`} />
                    <span className="hidden sm:inline">{isQFlagged ? "Đã đánh dấu ⚑" : "Đánh dấu ⚑"}</span>
                  </button>
                </div>

                {/* Question Body with Increased Font Size & Padding for Digital Screens */}
                <div className={`${typography.cardPadding} space-y-6 ${isListMode ? "" : "flex-1 overflow-y-auto"}`}>
                  {/* Optional: English Audio Listening Player */}
                  {(q.audioUrl || q.listeningTranscript) && (
                    <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-2xl p-4 sm:p-5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs sm:text-sm font-black text-indigo-900 dark:text-indigo-200 flex items-center gap-2">
                          <Volume2 className="w-4 h-4 text-indigo-600" />
                          Phần Nghe Tiếng Anh (Listening Audio)
                        </span>
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-200 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200">
                          Số lần nghe còn lại: {listeningPlaysLeft} / {selectedExam.maxListeningPlays || 2}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        {isPlayingAudio ? (
                          <button
                            type="button"
                            onClick={handleStopListeningAudio}
                            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow"
                          >
                            <VolumeX className="w-4 h-4" />
                            <span>Dừng nghe</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handlePlayListeningAudio(q.listeningTranscript, q.audioUrl)}
                            disabled={listeningPlaysLeft <= 0}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow disabled:cursor-not-allowed"
                          >
                            <Play className="w-4 h-4 fill-white" />
                            <span>Bấm để nghe bài đọc</span>
                          </button>
                        )}
                        <span className="text-xs text-slate-500 italic">
                          {isPlayingAudio ? "Đang phát bài nghe..." : "Nhấn nút để nghe đoạn đọc hiểu"}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Reading Passage / Ngữ Liệu Đọc Hiểu (Ngữ Văn / Tiếng Anh) */}
                  {(() => {
                    const effectivePassage = q.passageText || (() => {
                      if (!selectedExam) return "";
                      for (let i = qIdx; i >= 0; i--) {
                        const prev = selectedExam.questions[i];
                        if (prev && prev.part === q.part && prev.passageText) {
                          return prev.passageText;
                        }
                      }
                      const inPart = selectedExam.questions.find(item => item.part === q.part && item.passageText);
                      return inPart?.passageText || "";
                    })();

                    if (!effectivePassage) return null;

                    return (
                      <div className="bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-4 sm:p-5 text-sm sm:text-base leading-relaxed text-slate-800 dark:text-slate-200 font-medium space-y-2 max-h-72 overflow-y-auto shadow-2xs">
                        <div className="flex items-center justify-between">
                          <div className="font-black text-amber-800 dark:text-amber-300 text-xs uppercase tracking-wider flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            <span>Ngữ liệu đọc hiểu / Đoạn văn - Đoạn thơ (Hiển thị cho các câu cùng phần):</span>
                          </div>
                          <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/50 px-2 py-0.5 rounded-md">
                            Không cần chuyển câu để xem đề
                          </span>
                        </div>
                        <div className="whitespace-pre-line text-slate-800 dark:text-slate-200 leading-relaxed font-serif italic text-sm sm:text-[15px] border-l-2 border-amber-400 pl-3">
                          {effectivePassage}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Question Text with KaTeX Math Formula Rendering */}
                  <div className={`${typography.questionPrompt} min-w-0 break-words tracking-normal`}>
                    <MathText text={q.question} />
                  </div>

                  {/* Question Diagram / SVG Graph */}
                  {q.diagramSvg && (
                    <div 
                      className="my-4 flex justify-center max-w-full overflow-x-auto p-2 bg-white/60 dark:bg-slate-950/60 rounded-xl border border-slate-200/60 dark:border-slate-800/60"
                      dangerouslySetInnerHTML={{ __html: q.diagramSvg }}
                    />
                  )}

                  {/* Question Image */}
                  {q.imageUrl && (
                    <div className="my-4 flex justify-center max-w-full">
                      <img
                        src={q.imageUrl}
                        alt={`Hình minh họa câu ${q.number}`}
                        className="max-h-84 max-w-full rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm object-contain bg-white p-2.5"
                      />
                    </div>
                  )}

                  {/* Optional Table Markdown */}
                  {q.tableMarkdown && (
                    <div className="my-3 p-3.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto max-w-full">
                      <pre className="text-xs sm:text-sm font-mono whitespace-pre-wrap">{q.tableMarkdown}</pre>
                    </div>
                  )}

                  {/* ====================================================
                      ANSWER SELECTION AREA BY QUESTION TYPE
                     ==================================================== */}
                  
                  {/* TYPE 1: MCQ (PHẦN I - 4 PHƯƠNG ÁN A, B, C, D) */}
                  {q.type === "mcq" && q.options && (
                    <div className="space-y-3 sm:space-y-3.5 pt-2">
                      {q.options.map((optText, optIdx) => {
                        const letter = String.fromCharCode(65 + optIdx); // A, B, C, D
                        const isSelected = userAnswers[q.id]?.selectedOption === optIdx;

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => handleSelectMcqOption(q.id, optIdx)}
                            className={`w-full text-left ${typography.optionCard} border-2 transition-all flex items-start gap-3 sm:gap-4 cursor-pointer ${
                              isSelected
                                ? "border-blue-600 bg-blue-50/90 dark:bg-blue-950/70 shadow-md ring-2 ring-blue-500/20"
                                : "border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 bg-white dark:bg-slate-900/80"
                            }`}
                          >
                            {/* Circular Radio Letter Badge */}
                            <span className={`${typography.optionBadge} rounded-full flex items-center justify-center font-black shrink-0 transition-all ${
                              isSelected
                                ? "bg-blue-600 text-white shadow-md scale-105"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                            }`}>
                              {letter}
                            </span>

                            <div className={`flex-1 min-w-0 pt-1 ${typography.optionText} text-slate-800 dark:text-slate-200 break-words leading-relaxed`}>
                              <MathText text={optText} />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* TYPE 2: TRUE / FALSE (PHẦN II - ĐÚNG / SAI 4 Ý a, b, c, d) */}
                  {q.type === "true_false" && q.tfStatements && (
                    <div className="space-y-3.5 pt-2">
                      <div className="text-xs font-black text-slate-500 uppercase tracking-wider">
                        Lựa chọn Đúng hoặc Sai cho từng khẳng định:
                      </div>

                      <div className="space-y-3">
                        {q.tfStatements.map((stmt) => {
                          const curVal = userAnswers[q.id]?.tfAnswers?.[stmt.label];

                          return (
                            <div
                              key={stmt.id}
                              className={`${typography.statementCard} rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4`}
                            >
                              <div className="flex items-start gap-3 flex-1 min-w-0">
                                <span className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-black text-xs flex items-center justify-center shrink-0 mt-0.5">
                                  {stmt.label})
                                </span>
                                <span className={`${typography.statementText} text-slate-800 dark:text-slate-200 flex-1 min-w-0 break-words leading-relaxed`}>
                                  <MathText text={stmt.text} />
                                </span>
                              </div>

                              <div className="flex items-center gap-2.5 self-end sm:self-center shrink-0">
                                {/* ĐÚNG Button */}
                                <button
                                  type="button"
                                  onClick={() => handleSelectTrueFalse(q.id, stmt.label, true)}
                                  className={`${typography.tfBtn} rounded-xl font-black transition-all flex items-center gap-1.5 cursor-pointer border ${
                                    curVal === true
                                      ? "bg-emerald-600 text-white border-emerald-600 shadow-md ring-2 ring-emerald-500/20"
                                      : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-500"
                                  }`}
                                >
                                  <Check className="w-4 h-4" />
                                  <span>ĐÚNG</span>
                                </button>

                                {/* SAI Button */}
                                <button
                                  type="button"
                                  onClick={() => handleSelectTrueFalse(q.id, stmt.label, false)}
                                  className={`${typography.tfBtn} rounded-xl font-black transition-all flex items-center gap-1.5 cursor-pointer border ${
                                    curVal === false
                                      ? "bg-rose-600 text-white border-rose-600 shadow-md ring-2 ring-rose-500/20"
                                      : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-rose-500"
                                  }`}
                                >
                                  <X className="w-4 h-4" />
                                  <span>SAI</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* TYPE 3: SHORT ANSWER (PHẦN III - TRẢ LỜI NGẮN / ĐIỀN ĐÁP SỐ) */}
                  {q.type === "short_answer" && (() => {
                    const isLiteratureOrLang = 
                      selectedExam?.subject === "Ngữ Văn" || 
                      selectedExam?.subject === "Tiếng Anh" || 
                      selectedExam?.subject === "Lịch Sử" || 
                      selectedExam?.subject === "Địa Lí";

                    return (
                      <div className="space-y-3 pt-2">
                        <label className="block text-xs font-black uppercase text-slate-500 tracking-wider">
                          {isLiteratureOrLang ? "Điền câu trả lời của bạn:" : "Nhập kết quả hoặc đáp số của bạn:"}
                        </label>
                        <div className="max-w-xl">
                          <input
                            type="text"
                            value={userAnswers[q.id]?.shortAnswerInput || ""}
                            onChange={(e) => handleShortAnswerChange(q.id, e.target.value)}
                            placeholder={isLiteratureOrLang ? "Điền câu trả lời vào đây..." : "Ví dụ: 50 hoặc 6.72 hoặc -3..."}
                            className={`w-full bg-slate-50 dark:bg-slate-950 border-2 border-slate-300 dark:border-slate-700 focus:border-blue-600 dark:focus:border-blue-500 rounded-2xl ${typography.shortInput} ${isLiteratureOrLang ? "font-semibold" : "font-black font-mono"} outline-none shadow-inner`}
                          />
                          {!isLiteratureOrLang && (
                            <p className="text-xs text-slate-400 mt-2 font-medium">
                              Thí sinh điền kết quả dạng số thập phân hoặc số nguyên (sử dụng dấu phẩy hoặc chấm).
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {/* TYPE 4: ESSAY (PHẦN TỰ LUẬN - VĂN HỌC / ĐOẠN VĂN / BÀI VIẾT) */}
                  {q.type === "essay" && (
                    <div className="space-y-3 pt-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="block text-xs font-black uppercase text-slate-500 tracking-wider">
                          Câu trả lời / Bài làm của bạn:
                        </label>
                      </div>
                      <textarea
                        rows={8}
                        value={userAnswers[q.id]?.essayAnswer || ""}
                        onChange={(e) => handleEssayAnswerChange(q.id, e.target.value)}
                        placeholder="Điền câu trả lời vào đây..."
                        className="w-full bg-slate-50 dark:bg-slate-950 border-2 border-slate-300 dark:border-slate-700 focus:border-blue-600 dark:focus:border-blue-500 rounded-2xl p-4 sm:p-5 text-sm sm:text-base leading-relaxed text-slate-900 dark:text-white outline-none shadow-inner font-medium"
                      />
                      <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                        <span>
                          Số từ hiện tại:{" "}
                          <strong className="text-slate-900 dark:text-white font-black">
                            {(userAnswers[q.id]?.essayAnswer || "").trim().split(/\s+/).filter(Boolean).length}
                          </strong>{" "}
                          từ
                        </span>
                        {q.essayRubric && (
                          <span className="text-xs text-amber-600 dark:text-amber-400 italic">
                            * Gợi ý barem chấm sẽ hiển thị sau khi nộp bài
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom Navigation for Single Question Views */}
                {!isListMode && (
                  <div className="p-3.5 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/60 flex items-center justify-between">
                    <button
                      type="button"
                      disabled={currentQuestionIdx === 0}
                      onClick={() => setCurrentQuestionIdx(prev => Math.max(0, prev - 1))}
                      className="px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed shadow-sm transition"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Câu trước</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <span className="text-xs sm:text-sm font-bold text-slate-500">
                        Câu <strong className="text-slate-900 dark:text-white font-black">{currentQuestionIdx + 1}</strong> / {totalQCount}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={currentQuestionIdx === totalQCount - 1}
                      onClick={() => setCurrentQuestionIdx(prev => Math.min(totalQCount - 1, prev + 1))}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-xl font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed shadow-sm transition"
                    >
                      <span>Câu tiếp</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            );
          };

          // Reusable Question Palette aside component
          const renderPaletteAside = (isFloatingDrawer: boolean = false) => (
            <aside className={`liquid-card rounded-2xl sm:rounded-3xl shadow-sm flex flex-col p-4 shrink-0 border border-white/80 dark:border-white/10 ${
              isFloatingDrawer
                ? "w-full max-h-[80vh] overflow-hidden"
                : isPaletteOpenMobile
                ? "fixed inset-x-2 bottom-2 top-16 z-50 overflow-hidden shadow-2xl"
                : "hidden lg:flex lg:w-84"
            }`}>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-2.5">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center font-black text-xs">
                    {answeredCount}
                  </div>
                  <div>
                    <h3 className="font-black text-xs uppercase tracking-wider text-slate-800 dark:text-slate-200">
                      BẢNG CÂU HỎI
                    </h3>
                    <span className="text-[10px] text-slate-400 font-semibold">
                      Đã làm {answeredCount} / {totalQCount} câu
                    </span>
                  </div>
                </div>
                {(isPaletteOpenMobile || isFloatingDrawer) && (
                  <button
                    onClick={() => setIsPaletteOpenMobile(false)}
                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Color Legend */}
              <div className="grid grid-cols-2 gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-3 p-2 bg-slate-50/80 dark:bg-slate-950/60 rounded-xl border border-slate-150 dark:border-slate-800/80">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-md bg-emerald-500 shadow-xs inline-block shrink-0" />
                  <span>Đã làm</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-md bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 inline-block shrink-0" />
                  <span>Chưa làm</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-md bg-amber-400 shadow-xs inline-block shrink-0" />
                  <span>Đánh dấu ⚑</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-md border-2 border-blue-600 bg-blue-50 dark:bg-blue-950/60 inline-block shrink-0" />
                  <span>Đang chọn</span>
                </div>
              </div>

              {/* Grid of Question Numbers */}
              <div className="flex-1 overflow-y-auto p-2 rounded-xl bg-slate-50/40 dark:bg-slate-950/30 border border-slate-100 dark:border-slate-800/60 space-y-3">
                {(["I", "II", "III"] as const).some(p => selectedExam.questions.some(q => q.part === p)) ? (
                  (["I", "II", "III"] as const).map((partKey) => {
                    const partQuestions = selectedExam.questions.filter(q => q.part === partKey);
                    if (partQuestions.length === 0) return null;

                    const partTitle = 
                      partKey === "I" ? "Phần I: 4 Phương Án" :
                      partKey === "II" ? "Phần II: Đúng / Sai" : "Phần III: Điền Số / Trả Lời Ngắn";

                    return (
                      <div key={partKey} className="space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1 pt-1">
                          <span>{partTitle}</span>
                          <span className="text-[9px] bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded font-mono font-bold">
                            {partQuestions.filter(q => isQuestionAnswered(q)).length}/{partQuestions.length}
                          </span>
                        </div>
                        <div className="grid grid-cols-5 gap-2 p-1">
                          {partQuestions.map((q) => {
                            const idx = selectedExam.questions.findIndex(item => item.id === q.id);
                            const isCurrent = idx === currentQuestionIdx;
                            const answered = isQuestionAnswered(q);
                            const flagged = userAnswers[q.id]?.isFlagged;

                            let btnClasses = "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600";
                            if (answered) {
                              btnClasses = "bg-emerald-600 text-white border-emerald-600 font-black shadow-xs";
                            }
                            if (flagged) {
                              btnClasses = "bg-amber-400 text-amber-950 border-amber-500 font-black shadow-xs";
                            }
                            if (isCurrent && quizLayout !== "list") {
                              btnClasses += " border-2 border-blue-600 dark:border-blue-500 ring-4 ring-blue-500/20 shadow-md font-black scale-[1.05] z-10";
                            }

                            return (
                              <button
                                key={q.id ? `${q.id}_mob_${idx}` : `q_mob_${idx}`}
                                type="button"
                                onClick={() => {
                                  setCurrentQuestionIdx(idx);
                                  setIsPaletteOpenMobile(false);
                                  if (quizLayout === "list") {
                                    const el = document.getElementById(`exam-question-${idx}`);
                                    if (el) el.scrollIntoView({ behavior: "smooth" });
                                  }
                                }}
                                className={`h-9 rounded-xl border text-xs font-bold transition-all flex items-center justify-center relative cursor-pointer ${btnClasses}`}
                              >
                                <span>{q.number}</span>
                                {flagged && (
                                  <span className="absolute top-0.5 right-0.5 text-[8px] leading-none">⚑</span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="grid grid-cols-5 gap-2 p-1">
                    {selectedExam.questions.map((q, idx) => {
                      const isCurrent = idx === currentQuestionIdx;
                      const answered = isQuestionAnswered(q);
                      const flagged = userAnswers[q.id]?.isFlagged;

                      let btnClasses = "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600";
                      if (answered) {
                        btnClasses = "bg-emerald-600 text-white border-emerald-600 font-black shadow-xs";
                      }
                      if (flagged) {
                        btnClasses = "bg-amber-400 text-amber-950 border-amber-500 font-black shadow-xs";
                      }
                      if (isCurrent && quizLayout !== "list") {
                        btnClasses += " border-2 border-blue-600 dark:border-blue-500 ring-4 ring-blue-500/20 shadow-md font-black scale-[1.05] z-10";
                      }

                      return (
                        <button
                          key={q.id ? `${q.id}_desk_${idx}` : `q_desk_${idx}`}
                          type="button"
                          onClick={() => {
                            setCurrentQuestionIdx(idx);
                            setIsPaletteOpenMobile(false);
                            if (quizLayout === "list") {
                              const el = document.getElementById(`exam-question-${idx}`);
                              if (el) el.scrollIntoView({ behavior: "smooth" });
                            }
                          }}
                          className={`h-9 rounded-xl border text-xs font-bold transition-all flex items-center justify-center relative cursor-pointer ${btnClasses}`}
                        >
                          <span>{q.number}</span>
                          {flagged && (
                            <span className="absolute top-0.5 right-0.5 text-[8px] leading-none">⚑</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Progress Bar & Quick Actions */}
              <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 space-y-2 mt-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-500 dark:text-slate-400">Tiến độ bài làm:</span>
                  <span className="text-blue-600 dark:text-blue-400 font-black">
                    {Math.round((answeredCount / totalQCount) * 100)}% ({answeredCount}/{totalQCount})
                  </span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-blue-600 h-full transition-all duration-300 rounded-full"
                    style={{ width: `${(answeredCount / totalQCount) * 100}%` }}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setIsSubmitModalOpen(true)}
                  className="w-full mt-2 py-2.5 bg-red-600 hover:bg-red-700 active:scale-[0.98] text-white font-black text-xs rounded-xl shadow cursor-pointer uppercase tracking-wider transition-all flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>NỘP BÀI THI</span>
                </button>
              </div>
            </aside>
          );

          // ----------------------------------------------------
          // LAYOUT 1: SPLIT VIEW (Standard 2-Pane: Question + Matrix)
          // ----------------------------------------------------
          if (quizLayout === "split") {
            return (
              <main className="max-w-7xl mx-auto w-full p-2 sm:p-4 flex-1 flex flex-col lg:flex-row gap-4 overflow-hidden">
                <section className="flex-1 flex flex-col overflow-hidden">
                  {renderSingleQuestionInner(currentQ, currentQuestionIdx, false)}
                </section>
                {renderPaletteAside(false)}
              </main>
            );
          }

          // ----------------------------------------------------
          // LAYOUT 2: FOCUS VIEW (Centered Question Card + Maximized Focus)
          // ----------------------------------------------------
          if (quizLayout === "focus") {
            return (
              <main className="max-w-4xl mx-auto w-full p-2 sm:p-4 flex-1 flex flex-col gap-4 overflow-hidden">
                <section className="flex-1 flex flex-col overflow-hidden">
                  {renderSingleQuestionInner(currentQ, currentQuestionIdx, false)}
                </section>

                {/* Floating Quick Action Drawer Bar in Focus Mode */}
                <div className="liquid-card rounded-2xl p-2.5 sm:p-3 border border-white/80 dark:border-white/10 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsPaletteOpenMobile(true)}
                      className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold border border-blue-200 dark:border-blue-800 flex items-center gap-1.5 hover:bg-blue-100 transition cursor-pointer"
                    >
                      <Hash className="w-3.5 h-3.5" />
                      <span>Bảng câu hỏi ({answeredCount}/{totalQCount})</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 font-semibold hidden sm:inline">Chuyển nhanh:</span>
                    <select
                      value={currentQuestionIdx}
                      onChange={(e) => setCurrentQuestionIdx(Number(e.target.value))}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1 text-xs font-black text-slate-800 dark:text-slate-200 outline-none"
                    >
                      {selectedExam.questions.map((q, idx) => (
                        <option key={q.id ? `${q.id}_sel_${idx}` : `q_sel_${idx}`} value={idx}>
                          Câu {q.number} {userAnswers[q.id]?.isFlagged ? "⚑" : isQuestionAnswered(q) ? "✓" : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Palette Modal Drawer when toggled in Focus Mode */}
                {isPaletteOpenMobile && (
                  <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="max-w-md w-full">
                      {renderPaletteAside(true)}
                    </div>
                  </div>
                )}
              </main>
            );
          }

          // ----------------------------------------------------
          // LAYOUT 3: CONTINUOUS LIST VIEW (All Questions Scrollable Feed)
          // ----------------------------------------------------
          return (
            <main className="max-w-7xl mx-auto w-full p-2 sm:p-4 flex-1 flex flex-col lg:flex-row gap-5 items-start">
              {/* Left Column: All questions continuous list */}
              <div className="flex-1 w-full space-y-6">
                {selectedExam.questions.map((q, idx) => renderSingleQuestionInner(q, idx, true))}
              </div>

              {/* Right Column: Sticky Navigation Palette for jumping */}
              <div className="hidden lg:block sticky top-16 shrink-0 w-84">
                {renderPaletteAside(false)}
              </div>
            </main>
          );
        })()}

        {/* =========================================================================
            ANTI-CHEAT / FULLSCREEN LOCKDOWN WARNING MODAL
           ========================================================================= */}
        {showExitWarningModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4">
            <div className="liquid-modal border-2 border-amber-500 max-w-md w-full p-6 sm:p-7 shadow-2xl space-y-4 animate-in fade-in zoom-in duration-200">
              <div className="flex items-center gap-3.5 text-amber-600 dark:text-amber-400">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-800 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wide">
                    Cảnh Báo Chống Gian Lận
                  </h3>
                  <p className="text-xs text-amber-700 dark:text-amber-300 font-semibold">
                    Quy chế thi trực tuyến trên máy tính
                  </p>
                </div>
              </div>

              <div className="liquid-panel p-4 text-xs space-y-2 text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                <p>
                  Hệ thống phát hiện bạn vừa <strong>thoát khỏi chế độ toàn màn hình</strong> hoặc <strong>chuyển sang tab/ứng dụng khác</strong>!
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  Theo quy định của kỳ thi tốt nghiệp THPT trên máy tính, thí sinh <strong>không được phép rời màn hình bài thi</strong> để tra cứu tài liệu.
                </p>
                {tabSwitchCount > 0 && (
                  <div className="text-rose-600 dark:text-rose-400 font-bold text-[11px] pt-1">
                    ⚠️ Số lần phát hiện rời màn hình: {tabSwitchCount} lần
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowExitWarningModal(false);
                  requestFullscreenMode();
                }}
                className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs sm:text-sm rounded-xl shadow-lg cursor-pointer flex items-center justify-center gap-2 uppercase tracking-wider active:scale-98 transition-all"
              >
                <Maximize2 className="w-4 h-4" />
                <span>Quay Lại Toàn Màn Hình Thi</span>
              </button>
            </div>
          </div>
        )}

        {/* =========================================================================
            CONFIRMATION MODAL BEFORE SUBMITTING
           ========================================================================= */}
        {isSubmitModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4">
            <div className="liquid-modal border border-white/80 dark:border-white/10 max-w-md w-full p-6 shadow-2xl space-y-5">
              <div className="flex items-center gap-3 text-red-600">
                <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-950 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-slate-100">
                    Xác Nhận Nộp Bài Thi
                  </h3>
                  <p className="text-xs text-slate-500">
                    Thời gian làm bài còn: <strong>{formatTime(timeRemainingSeconds)}</strong>
                  </p>
                </div>
              </div>

              {/* Status Summary */}
              <div className="liquid-panel p-4 text-xs space-y-2">
                <div className="flex justify-between font-bold">
                  <span className="text-slate-500">Số câu đã trả lời:</span>
                  <span className="text-emerald-600 font-black">{answeredCount} / {totalQCount} câu</span>
                </div>
                <div className="flex justify-between font-bold">
                  <span className="text-slate-500">Số câu CHƯA làm:</span>
                  <span className={`font-black ${totalQCount - answeredCount > 0 ? "text-rose-600" : "text-slate-600"}`}>
                    {totalQCount - answeredCount} câu
                  </span>
                </div>

                {totalQCount - answeredCount > 0 && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                    ⚠️ Thí sinh vẫn còn {totalQCount - answeredCount} câu chưa chọn đáp án! Bạn có chắc chắn muốn nộp bài lúc này?
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsSubmitModalOpen(false)}
                  className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-black text-xs rounded-xl cursor-pointer"
                >
                  Tiếp tục làm bài
                </button>
                <button
                  type="button"
                  onClick={handleSubmitConfirmed}
                  className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white font-black text-xs rounded-xl shadow cursor-pointer uppercase tracking-wider"
                >
                  Xác nhận nộp bài
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ----------------------------------------------------
  // STEP 4: EXAM RESULTS & DETAILED REVIEW
  // ----------------------------------------------------
  if (currentStep === "result" && finalSubmission && selectedExam) {
    const isPass = finalSubmission.score >= 5.0;

    return (
      <div className="min-h-screen bg-transparent text-slate-900 dark:text-slate-100 flex flex-col">
        {/* Header */}
        <header className="liquid-nav apple-glass-nav py-4 px-4 sticky top-0 z-30">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <button
              onClick={() => setCurrentStep("select_exam")}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Về danh sách đề thi</span>
            </button>

            <h1 className="text-sm sm:text-base font-black uppercase text-blue-700 dark:text-blue-400">
              Kết Quả Bài Thi Thử Trên Máy Tính
            </h1>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsHistoryModalOpen(true)}
                className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/70 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-xl font-black text-xs flex items-center gap-1.5 transition shadow-2xs cursor-pointer active:scale-95"
                title="Xem lại lịch sử thi và điểm số các môn đã làm"
              >
                <History className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Lịch Sử Thi ({pastSubmissions.length})</span>
              </button>

              <button
                onClick={() => handleStartExam(selectedExam)}
                className="px-3 py-1.5 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-xl font-bold text-xs flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Thi lại đề này</span>
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 py-6 sm:py-8 flex-1 w-full space-y-6">
          {/* Result Overview Card */}
          <div className="liquid-card rounded-3xl p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 border border-white/80 dark:border-white/10">
            <div className="space-y-1 text-center md:text-left">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                <span className="px-3 py-1 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 rounded-full font-bold text-xs inline-block">
                  Môn: {selectedExam.subject} - Mã Đề Làm Bài: {finalSubmission.assignedExamCode || candidateInfo.assignedExamCode || selectedExam.examCode}
                </span>
                {(finalSubmission.assignedExamCode || candidateInfo.assignedExamCode) && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                    🎲 Mã Phân Phối Tự Động
                  </span>
                )}
              </div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100">
                {selectedExam.title}
              </h2>
              <div className="text-xs text-slate-500 flex flex-wrap items-center gap-3 pt-1">
                <span>Thí sinh: <strong>{candidateInfo.name}</strong></span>
                <span>SBD: <strong>{candidateInfo.sbd}</strong></span>
                <span>Thời gian làm: <strong>{Math.floor(finalSubmission.durationSeconds / 60)} phút {finalSubmission.durationSeconds % 60} giây</strong></span>
                {typeof finalSubmission.violationsCount === "number" && (
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    finalSubmission.violationsCount > 0 
                      ? "bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800" 
                      : "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
                  }`}>
                    {finalSubmission.violationsCount > 0 
                      ? `⚠️ Giám sát: Rời màn hình ${finalSubmission.violationsCount} lần` 
                      : "🛡️ Chấp hành nghiêm túc quy chế"}
                  </span>
                )}
              </div>
            </div>

            {/* Score Big Display */}
            <div className="flex items-center gap-4 shrink-0 liquid-panel p-4">
              <div className="text-center">
                <span className="text-[10px] font-black uppercase text-slate-400 block">ĐIỂM SỐ CHÍNH THỨC</span>
                <span className={`text-4xl font-black ${isPass ? "text-emerald-600" : "text-rose-600"}`}>
                  {finalSubmission.score}
                </span>
                <span className="text-xs font-bold text-slate-400 block">/ 10.0 Điểm</span>
              </div>
              <div className="w-px h-12 bg-slate-200 dark:bg-slate-800" />
              <div className="space-y-1 text-xs font-bold">
                <div className="text-emerald-600 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Đúng: {finalSubmission.correctCount} câu</span>
                </div>
                <div className="text-rose-600 flex items-center gap-1">
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Sai / Chưa đạt: {finalSubmission.totalQuestions - finalSubmission.correctCount} câu</span>
                </div>
              </div>
            </div>
          </div>

          {/* Detailed Question By Question Review */}
          <div className="space-y-4">
            <h3 className="text-sm font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
              Chi Tiết Bài Làm & Lời Giải Chuẩn
            </h3>

            {selectedExam.questions.map((q, idx) => {
              const uAns = userAnswers[q.id];
              let isQCorrect = false;

              if (q.type === "mcq") {
                isQCorrect = uAns?.selectedOption === q.correctAnswer;
              } else if (q.type === "short_answer") {
                isQCorrect = !!(uAns?.shortAnswerInput && q.shortAnswerKey && uAns.shortAnswerInput.trim().toLowerCase() === q.shortAnswerKey.trim().toLowerCase());
              }

              return (
                <div
                  key={q.id ? `${q.id}_rev_${idx}` : `q_rev_${idx}`}
                  className="liquid-card rounded-2xl p-5 shadow-sm space-y-4 border border-white/80 dark:border-white/10"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-black text-sm text-blue-600">Câu {q.number}:</span>
                      <span className="text-xs text-slate-500 font-semibold">
                        {q.part === "I" ? "Trắc nghiệm 4 phương án" : q.part === "II" ? "Trắc nghiệm Đúng/Sai" : "Trả lời ngắn"}
                      </span>
                    </div>
                    {q.type === "mcq" && (
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold flex items-center gap-1 ${
                        isQCorrect ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                      }`}>
                        {isQCorrect ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                        {isQCorrect ? "Chính xác" : "Chưa chính xác"}
                      </span>
                    )}
                  </div>

                  {/* Question Content */}
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    <MathText text={q.question} />
                  </div>

                  {/* Question Diagram / Image if available */}
                  {q.diagramSvg && (
                    <div 
                      className="my-2 flex justify-center max-w-full overflow-x-auto"
                      dangerouslySetInnerHTML={{ __html: q.diagramSvg }}
                    />
                  )}
                  {q.imageUrl && (
                    <div className="my-2 flex justify-center max-w-full">
                      <img
                        src={q.imageUrl}
                        alt={`Hình minh họa câu ${q.number}`}
                        className="max-h-64 max-w-full rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm object-contain bg-white p-2"
                      />
                    </div>
                  )}

                  {/* Essay Answer Review */}
                  {q.type === "essay" && (
                    <div className="space-y-3">
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                        <span className="font-bold text-slate-500 block mb-1 uppercase text-[10px]">Bài làm của thí sinh:</span>
                        <p className="whitespace-pre-line text-slate-800 dark:text-slate-200">
                          {uAns?.essayAnswer || <span className="italic text-slate-400">(Chưa nhập bài làm tự luận)</span>}
                        </p>
                      </div>
                      {q.essayRubric && (
                        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
                          <span className="font-bold block mb-1 text-amber-800 dark:text-amber-300">Barem điểm & Tiêu chí chấm:</span>
                          <p className="whitespace-pre-line leading-relaxed">{q.essayRubric}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Options Review for MCQ */}
                  {q.type === "mcq" && q.options && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-medium">
                      {q.options.map((opt, oIdx) => {
                        const isChosen = uAns?.selectedOption === oIdx;
                        const isRightAnswer = q.correctAnswer === oIdx;

                        let style = "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300";
                        if (isRightAnswer) {
                          style = "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-800 dark:text-emerald-200 font-bold";
                        } else if (isChosen && !isRightAnswer) {
                          style = "bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-800 dark:text-rose-200 font-bold";
                        }

                        return (
                          <div key={oIdx} className={`p-3 rounded-xl border flex items-start gap-2 ${style}`}>
                            <span className="font-mono font-bold shrink-0">{String.fromCharCode(65 + oIdx)}.</span>
                            <div className="flex-1">
                              <MathText text={opt} />
                              {isChosen && (
                                <span className="block text-[10px] uppercase tracking-wide mt-1 text-blue-600 font-black">
                                  [Thí sinh đã chọn]
                                </span>
                              )}
                              {isRightAnswer && (
                                <span className="block text-[10px] uppercase tracking-wide mt-1 text-emerald-600 font-black">
                                  [Đáp án chuẩn xác]
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Explanation Block */}
                  {q.explanation && (
                    <div className="bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded-xl p-3.5 text-xs text-blue-950 dark:text-blue-200 space-y-1">
                      <span className="font-black flex items-center gap-1 text-blue-800 dark:text-blue-300">
                        <Sparkles className="w-3.5 h-3.5" />
                        Lời giải chi tiết & Phương pháp:
                      </span>
                      <p className="leading-relaxed"><MathText text={q.explanation} /></p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </main>

        {renderHistoryModal()}
      </div>
    );
  }

  return null;
}
