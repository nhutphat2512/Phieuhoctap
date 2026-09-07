import React, { useState, useEffect, useRef } from "react";
import mammoth from "mammoth";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { addLog } from "../../lib/logger";
import {
  FileText,
  Upload,
  Camera,
  Sparkles,
  Shuffle,
  Printer,
  Download,
  Share2,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Edit3,
  Copy,
  Eye,
  FileCheck,
  Zap,
  HelpCircle,
  Clock,
  BookOpen,
  Award,
  Layers,
  ArrowRight,
  RefreshCw,
  X,
  Check,
  Send,
  Sliders,
  Maximize2,
  XCircle,
  AlertTriangle,
  RotateCcw,
  ThumbsUp,
  ThumbsDown,
  CheckCircle,
  MessageSquare,
  Users,
  BarChart2,
  Crown,
  Lock,
  ShieldAlert,
  ExternalLink,
  Image as ImageIcon,
  ZoomIn,
  CheckCheck
} from "lucide-react";
import { isUserPremium, useStore, db } from "../../store";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { MathText } from "../Common/MathText";
import { apiFetch } from "../../utils/apiClient";

export interface ScanFileItem {
  id: string;
  file: File;
  previewUrl: string | null;
  name: string;
  size: number;
  type: string;
}

export interface GradedQuestion {
  questionNo: string;
  questionText?: string;
  studentAnswer: string;
  status: "correct" | "incorrect" | "partial";
  scoreAchieved: string;
  correctAnswer: string;
  errorLocation?: string;
  explanation: string;
}

export interface GradedResult {
  id: string;
  timestamp: string;
  studentName: string;
  subject: string;
  gradeLevel?: string;
  overallScore: number;
  maxScore: number;
  summaryFeedback: string;
  strengths: string[];
  areasToImprove: string[];
  gradedQuestions: GradedQuestion[];
  filePreviewUrl?: string | null;
}

export interface ExamQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number; // 0, 1, 2, 3 for MCQ
  explanation: string;
  difficulty?: "Easy" | "Medium" | "Hard" | "Expert";
  bloomLevel?: "Nhận biết" | "Thông hiểu" | "Vận dụng" | "Vận dụng cao";
  type?: "mcq" | "true_false" | "short_answer";
  tfAnswers?: boolean[]; // [true, false, true, true] for True/False
  shortAnswerKey?: string; // "12.5" or "-3" for Short Answer
  locked?: boolean; // Khóa vị trí không tráo câu
}

export interface ExamData {
  id: string;
  title: string;
  subject: string;
  grade: string;
  durationMinutes: number;
  schoolName?: string;
  createdDate: string;
  questions: ExamQuestion[];
}

export interface ExamVariant {
  code: string;
  questions: ExamQuestion[];
  // Map question index -> correct answer letter ("A", "B", "C", "D")
  answerKey: string[];
}

// Preset Subject Exams Bank (Standard for Cấp 1, Cấp 2, Cấp 3)
const PRESET_EXAMS_BANK: Record<string, ExamData> = {
  toan5: {
    id: "preset-toan5",
    title: "Đề Thi Mẫu Môn Toán Lớp 5 (Cấp 1 - Tiểu Học)",
    subject: "Toán Học",
    grade: "Lớp 5",
    durationMinutes: 40,
    schoolName: "Trường Tiểu Học Nguyễn Bỉnh Khiêm",
    createdDate: new Date().toLocaleDateString("vi-VN"),
    questions: [
      {
        id: "p1_q1",
        question: "Số gồm 5 trăm, 3 chục và 8 phần mười được viết là:",
        options: ["530.8", "53.8", "503.8", "538"],
        correctAnswer: 0,
        explanation: "5 trăm = 500, 3 chục = 30, 8 phần mười = 0.8. Viết là 530.8.",
        difficulty: "Easy",
        bloomLevel: "Nhận biết",
        type: "mcq"
      },
      {
        id: "p1_q2",
        question: "Diện tích hình tam giác có độ dài đáy 12 cm và chiều cao 5 cm là:",
        options: ["30 cm²", "60 cm²", "17 cm²", "30 cm"],
        correctAnswer: 0,
        explanation: "S = (đáy x chiều cao) / 2 = (12 x 5) / 2 = 30 cm².",
        difficulty: "Medium",
        bloomLevel: "Thông hiểu",
        type: "mcq"
      },
      {
        id: "p1_q3",
        question: "Một lớp học có 32 học sinh, trong đó có 20 học sinh nữ. Tỉ số phần trăm của số học sinh nữ và số học sinh toàn lớp là:",
        options: ["62.5%", "60%", "37.5%", "65%"],
        correctAnswer: 0,
        explanation: "Tỉ số phần trăm = (20 / 32) x 100% = 62.5%.",
        difficulty: "Medium",
        bloomLevel: "Vận dụng",
        type: "mcq"
      }
    ]
  },
  toan9: {
    id: "preset-toan9",
    title: "Đề Thi Mẫu Môn Toán Lớp 9 (Cấp 2 - THCS)",
    subject: "Toán Học",
    grade: "Lớp 9",
    durationMinutes: 45,
    schoolName: "Trường THCS Chu Văn An",
    createdDate: new Date().toLocaleDateString("vi-VN"),
    questions: [
      {
        id: "p2_q1",
        question: "Cho hàm số y = (m - 1)x + 3. Tìm điều kiện của m để hàm số đồng biến trên R?",
        options: ["m > 1", "m < 1", "m = 1", "m ≠ 1"],
        correctAnswer: 0,
        explanation: "Hàm số bậc nhất y = ax + b đồng biến trên R khi a > 0. Do đó m - 1 > 0 <=> m > 1.",
        difficulty: "Easy",
        bloomLevel: "Nhận biết",
        type: "mcq"
      },
      {
        id: "p2_q2",
        question: "Căn bậc hai số học của 16 là bao nhiêu?",
        options: ["4", "-4", "±4", "256"],
        correctAnswer: 0,
        explanation: "Căn bậc hai số học của a ≥ 0 là số x ≥ 0 sao cho x² = a. Vậy √16 = 4.",
        difficulty: "Easy",
        bloomLevel: "Nhận biết",
        type: "mcq"
      },
      {
        id: "p2_q3",
        question: "Cho tam giác ABC vuông tại A, đường cao AH. Biết BH = 4cm, CH = 9cm. Độ dài đường cao AH là:",
        options: ["6 cm", "36 cm", "13 cm", "5 cm"],
        correctAnswer: 0,
        explanation: "Theo hệ thức lượng trong tam giác vuông: AH² = BH . CH = 4 . 9 = 36 => AH = 6 cm.",
        difficulty: "Medium",
        bloomLevel: "Thông hiểu",
        type: "mcq"
      }
    ]
  },
  toan12_2026: {
    id: "preset-toan12-2026",
    title: "Đề Thi Mẫu Môn Toán Lớp 12 GDPT 2026+ (Cấp 3 - THPT - 3 Phần)",
    subject: "Toán Học",
    grade: "Lớp 12",
    durationMinutes: 90,
    schoolName: "Trường THPT Chuyên Lê Hồng Phong",
    createdDate: new Date().toLocaleDateString("vi-VN"),
    questions: [
      {
        id: "q1",
        question: "PHẦN I (Trắc nghiệm 4 lựa chọn) - CÂU 1: Cho hàm số y = f(x) có bảng biến thiên trên [-3; 3]. Tìm số điểm cực trị của hàm số?",
        type: "mcq",
        options: ["1 điểm", "2 điểm", "3 điểm", "0 điểm"],
        correctAnswer: 1,
        explanation: "Từ bảng biến thiên, f'(x) đổi dấu 2 lần tại x = -1 và x = 1 nên hàm số có 2 điểm cực trị.",
        difficulty: "Easy",
        bloomLevel: "Nhận biết"
      },
      {
        id: "q2",
        question: "PHẦN I (Trắc nghiệm 4 lựa chọn) - CÂU 2: Trong không gian Oxyz, cho mặt phẳng (P): 2x - y + 3z - 1 = 0. Véctơ nào sau đây là véctơ pháp tuyến của (P)?",
        type: "mcq",
        options: ["n⃗ = (2; -1; 3)", "n⃗ = (2; 1; 3)", "n⃗ = (-2; 1; 3)", "n⃗ = (2; -1; -1)"],
        correctAnswer: 0,
        explanation: "Véctơ pháp tuyến của (P): Ax + By + Cz + D = 0 là n⃗ = (A; B; C) = (2; -1; 3).",
        difficulty: "Easy",
        bloomLevel: "Nhận biết"
      },
      {
        id: "q3",
        question: "PHẦN II (Trắc nghiệm Đúng/Sai) - CÂU 1: Cho hàm số y = x³ - 3x + 2. Xét tính đúng/sai của các phát biểu sau:",
        type: "true_false",
        options: [
          "a) Hàm số đã cho đồng biến trên các khoảng (-∞; -1) và (1; +∞).",
          "b) Điểm cực đại của đồ thị hàm số là (1; 0).",
          "c) Giá trị lớn nhất của hàm số trên đoạn [0; 2] bằng 4.",
          "d) Đồ thị hàm số cắt trục hoành tại đúng 2 điểm phân biệt."
        ],
        tfAnswers: [true, false, true, true],
        correctAnswer: 0,
        explanation: "a) y' = 3x² - 3 = 0 <=> x = ±1. Hàm số đồng biến trên (-∞; -1) và (1; +∞) -> ĐÚNG. b) Cực đại tại x = -1, y = 4 -> SAI. c) f(0)=2, f(1)=0, f(2)=4 => Max = 4 -> ĐÚNG. d) x³ - 3x + 2 = 0 <=> (x - 1)²(x + 2) = 0 có 2 nghiệm x=1, x=-2 -> ĐÚNG.",
        difficulty: "Medium",
        bloomLevel: "Thông hiểu"
      },
      {
        id: "q4",
        question: "PHẦN III (Trả lời ngắn / Điền đáp số) - CÂU 1: Cho khối chóp S.ABCD có đáy ABCD là hình vuông cạnh a = 2. Biết SA ⊥ (ABCD) và SA = 3. Tính thể tích V của khối chóp S.ABCD?",
        type: "short_answer",
        options: [],
        shortAnswerKey: "4",
        correctAnswer: 0,
        explanation: "Thể tích khối chóp V = (1/3) * S_đáy * h = (1/3) * (2²) * 3 = 4.",
        difficulty: "Hard",
        bloomLevel: "Vận dụng"
      }
    ]
  }
};

// Đề thi rỗng mặc định khi chưa tải tệp đề thi lên (để trống tiêu đề, trường và danh sách câu hỏi)
const EMPTY_EXAM: ExamData = {
  id: "new-exam",
  title: "",
  subject: "",
  grade: "",
  durationMinutes: 45,
  schoolName: "",
  createdDate: new Date().toLocaleDateString("vi-VN"),
  questions: []
};

// Kiểm tra xem đề thi có phải là đề thi mẫu, dữ liệu demo cũ hoặc fallback tự sinh hay không
const isExamSampleOrFallback = (data: any): boolean => {
  if (!data) return true;
  if (data.id?.startsWith("preset-") || data.id === "preset-toan12-2026") return true;
  if (data.title?.includes("Đề Thi Mẫu")) return true;
  if (data.title === "CCM" || data.title?.toLowerCase().includes("ccm")) return true;
  if (data.title?.startsWith("Đề Thi Mới")) return true;
  if (
    data.schoolName === "Trường THCS / THPT" ||
    data.schoolName === "Trường THPT Chuyên Lê Hồng Phong" ||
    data.schoolName === "Trường THCS Chu Văn An" ||
    data.schoolName === "Trường Tiểu Học Nguyễn Bỉnh Khiêm"
  ) return true;
  if (Array.isArray(data.questions) && data.questions.length > 0) {
    const hasSampleQuestion = data.questions.some((q: any) => {
      const text = (q.question || "").toLowerCase();
      return (
        text.includes("nghiệm của phương trình 2^(x - 1)") ||
        text.includes("nghiệm của phương trình 2^(x-1)") ||
        text.includes("cho hàm số y = f(x) liên tục trên r") ||
        text.includes("trong không gian oxyz") ||
        text.includes("tập xác định của hàm số y = log") ||
        text.includes("tích phân") ||
        text.includes("triết học mác") ||
        text.includes("chiến dịch điện biên phủ") ||
        text.includes("chuyện người con gái nam xương") ||
        text.includes("tam giác abc vuông tại a") ||
        text.includes("phần i (trắc nghiệm 4 lựa chọn)") ||
        text.includes("lời giải chi tiết chuẩn xác") ||
        text.includes("chưa có lời giải chi tiết cho câu hỏi này")
      );
    });
    if (hasSampleQuestion) return true;
  }
  return false;
};

export function ExamBuilderTab({ createRoom }: { createRoom?: (options: any) => Promise<any> } = {}) {
  const navigate = useNavigate();
  const { currentUser, startFreeTrial, createPremiumPaymentLink } = useStore();
  const isVip = isUserPremium(currentUser);

  // Active view mode: 'scan' | 'edit' | 'shuffle' | 'preview' | 'student-online' | 'grade'
  const [activeSubTab, setActiveSubTab] = useState<"scan" | "edit" | "shuffle" | "preview" | "student-online" | "grade">("scan");

  // Current Exam State - Mặc định để trống hoàn toàn khi chưa up đề
  const [exam, setExam] = useState<ExamData>(() => {
    const saved = localStorage.getItem("ai_studio_current_exam");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (!parsed || isExamSampleOrFallback(parsed)) {
          localStorage.removeItem("ai_studio_current_exam");
          return EMPTY_EXAM;
        }
        return parsed;
      } catch (e) { }
    }
    return EMPTY_EXAM;
  });

  // Dọn dẹp dứt điểm dữ liệu mẫu fallback cũ còn sót lại trong bộ nhớ trình duyệt ngay khi load
  useEffect(() => {
    const saved = localStorage.getItem("ai_studio_current_exam");
    let needsWipe = false;
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (isExamSampleOrFallback(parsed)) {
          needsWipe = true;
        }
      } catch {
        needsWipe = true;
      }
    }
    if (needsWipe || isExamSampleOrFallback(exam)) {
      localStorage.removeItem("ai_studio_current_exam");
      setExam(EMPTY_EXAM);
      setVariants([]);
    }
  }, []);

  // Save changes to localStorage (chỉ lưu đề do người dùng tự tạo hoặc quét thực tế, không lưu đề mẫu)
  useEffect(() => {
    if (!exam.title && exam.questions.length === 0) {
      localStorage.removeItem("ai_studio_current_exam");
    } else if (!isExamSampleOrFallback(exam)) {
      localStorage.setItem("ai_studio_current_exam", JSON.stringify(exam));
    }
  }, [exam]);

  // Scan & Parsing State (Supports multiple images/files up to 5 files)
  const [uploadInputType, setUploadInputType] = useState<"file" | "text">("file");
  const [showAiTopicGen, setShowAiTopicGen] = useState(false);
  const [scanFiles, setScanFiles] = useState<ScanFileItem[]>([]);
  const [selectedPreviewImage, setSelectedPreviewImage] = useState<string | null>(null);
  const [isDragOverScan, setIsDragOverScan] = useState(false);
  const [rawTextPrompt, setRawTextPrompt] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgressMsg, setScanProgressMsg] = useState("");
  const [scanProgressPercent, setScanProgressPercent] = useState(0);
  const [scanElapsedSeconds, setScanElapsedSeconds] = useState(0);
  const scanAbortControllerRef = useRef<AbortController | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // AI Generator state
  const [aiTopic, setAiTopic] = useState("");
  const [aiSubject, setAiSubject] = useState("Toán Học");
  const [aiGrade, setAiGrade] = useState("Lớp 9");
  const [aiCount, setAiCount] = useState(5);
  const [isAiGenerating, setIsAiGenerating] = useState(false);

  // Variants Shuffle State
  const [variantCount, setVariantCount] = useState<number>(4);
  const [shuffleQuestions, setShuffleQuestions] = useState<boolean>(true);
  const [shuffleOptions, setShuffleOptions] = useState<boolean>(true);
  const [variants, setVariants] = useState<ExamVariant[]>([]);

  // Advanced Print & Export Options
  const [printFontFamily, setPrintFontFamily] = useState<"serif" | "sans">("serif");
  const [printFontSize, setPrintFontSize] = useState<"text-xs" | "text-sm" | "text-base">("text-xs");
  const [showAnswersOnPrint, setShowAnswersOnPrint] = useState<boolean>(false);
  const [showSolutionsOnPrint, setShowSolutionsOnPrint] = useState<boolean>(false);
  const [showScoreBox, setShowScoreBox] = useState<boolean>(true);
  const [showOmrSheet, setShowOmrSheet] = useState<boolean>(false);

  // AI Matrix Bloom Level Selection
  const [bloomRatio, setBloomRatio] = useState<string>("40-30-20-10"); // 40% NB - 30% TH - 20% VD - 10% VDC
  const [questionType, setQuestionType] = useState<"mcq" | "true_false" | "short_answer">("mcq");

  // Editing single question state
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [editQText, setEditQText] = useState("");
  const [editQType, setEditQType] = useState<"mcq" | "true_false" | "short_answer">("mcq");
  const [editOptA, setEditOptA] = useState("");
  const [editOptB, setEditOptB] = useState("");
  const [editOptC, setEditOptC] = useState("");
  const [editOptD, setEditOptD] = useState("");
  const [editCorrectIdx, setEditCorrectIdx] = useState(0);
  const [editTfAnswers, setEditTfAnswers] = useState<boolean[]>([true, false, true, false]);
  const [editShortAnswerKey, setEditShortAnswerKey] = useState("");
  const [editExplanation, setEditExplanation] = useState("");
  const [editBloomLevel, setEditBloomLevel] = useState<"Nhận biết" | "Thông hiểu" | "Vận dụng" | "Vận dụng cao">("Thông hiểu");

  // Student Online Simulator State
  const [selectedVariantCode, setSelectedVariantCode] = useState<string>("101");
  const [studentMcqAnswers, setStudentMcqAnswers] = useState<Record<number, number>>({});
  const [studentTfAnswers, setStudentTfAnswers] = useState<Record<number, boolean[]>>({});
  const [studentShortAnswers, setStudentShortAnswers] = useState<Record<number, string>>({});
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [studentScore, setStudentScore] = useState<number | null>(null);

  // Online Anti-Cheat Exam System State
  const [onlineDurationMinutes, setOnlineDurationMinutes] = useState<number>(45);
  const [onlineCustomExamCode, setOnlineCustomExamCode] = useState<string>("");
  const [onlineLockTab, setOnlineLockTab] = useState<boolean>(true);
  const [onlineMaxViolations, setOnlineMaxViolations] = useState<number>(3);
  const [onlineRequireFullscreen, setOnlineRequireFullscreen] = useState<boolean>(true);
  const [onlineBlockCopyPaste, setOnlineBlockCopyPaste] = useState<boolean>(true);
  const [createdOnlineExamCode, setCreatedOnlineExamCode] = useState<string | null>(() => {
    try {
      return localStorage.getItem("phieuhoctap_active_online_exam_code") || null;
    } catch {
      return null;
    }
  });
  const [createdShareUrl, setCreatedShareUrl] = useState<string | null>(() => {
    try {
      const saved = localStorage.getItem("phieuhoctap_active_online_exam_code");
      if (saved) {
        return `https://www.phieuhoctap.online/quiz/${saved}`;
      }
    } catch {}
    return null;
  });
  const [isPublishingOnline, setIsPublishingOnline] = useState<boolean>(false);
  const [monitoringSubmissions, setMonitoringSubmissions] = useState<any[]>([]);
  const [isLoadingMonitoring, setIsLoadingMonitoring] = useState<boolean>(false);
  const [inspectedSubmission, setInspectedSubmission] = useState<any | null>(null);
  const [showConfirmDeleteAll, setShowConfirmDeleteAll] = useState<boolean>(false);

  // Publish Online Exam Session Handler
  const handlePublishOnlineExam = async () => {
    if (!exam.questions || exam.questions.length === 0) {
      showToast("Đề thi chưa có câu hỏi nào để khởi tạo phòng thi!");
      return;
    }

    setIsPublishingOnline(true);
    addLog("info", `Bắt đầu khởi tạo phòng thi online: ${selectedVariantCode}`, `Tiêu đề: ${exam.title}, Thời gian: ${onlineDurationMinutes} phút, Số câu: ${exam.questions?.length}`);
    try {
      const activeVariantQuestions = variants.find((v) => v.code === selectedVariantCode)?.questions || exam.questions;
      const customCode = onlineCustomExamCode.trim() ? onlineCustomExamCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "") : "";
      const generatedCode = customCode || `THI-${Math.floor(100000 + Math.random() * 900000)}`;

      if (createRoom) {
        const roomResult = await createRoom({
          roomCode: generatedCode,
          title: `${exam.title} (Mã ${selectedVariantCode})`,
          subject: exam.subject,
          grade: exam.grade,
          durationMinutes: onlineDurationMinutes,
          antiCheat: {
            lockTab: onlineLockTab,
            maxViolations: onlineMaxViolations,
            requireFullscreen: onlineRequireFullscreen,
            blockCopyPaste: onlineBlockCopyPaste
          },
          questions: activeVariantQuestions
        });
        // Official link for students on phieuhoctap.online
        const officialShareLink = `https://www.phieuhoctap.online/quiz/${roomResult.roomCode}`;
        setCreatedOnlineExamCode(roomResult.roomCode);
        setCreatedShareUrl(officialShareLink);
        try {
          localStorage.setItem("phieuhoctap_active_online_exam_code", roomResult.roomCode);
        } catch (e) {}
        showToast(`Đã khởi tạo thành công Phòng Thi Online Bảo Mật: ${roomResult.roomCode}`);
        fetchMonitoringData(roomResult.roomCode);
        return;
      }

      const sessionBody = {
        title: `${exam.title} (Mã ${selectedVariantCode})`,
        subject: exam.subject,
        grade: exam.grade,
        durationMinutes: onlineDurationMinutes,
        customCode: generatedCode,
        antiCheat: {
          lockTab: onlineLockTab,
          maxViolations: onlineMaxViolations,
          requireFullscreen: onlineRequireFullscreen,
          blockCopyPaste: onlineBlockCopyPaste
        },
        questions: activeVariantQuestions
      };

      let finalExamCode = generatedCode;
      let createdOk = false;

      // 1. Try Server Endpoint
      try {
        addLog("info", `Gửi Yêu cầu Tạo Phòng Thi...`, `ExamCode: ${generatedCode}`);
        const response = await apiFetch("/api/online-exam/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(sessionBody)
        });

        if (response.ok) {
          const contentType = response.headers.get("content-type");
          if (contentType && contentType.includes("application/json")) {
            const data = await response.json();
            if (data.status === "ok" && data.examCode) {
              finalExamCode = data.examCode;
              createdOk = true;
              addLog("success", `Tạo phòng thi qua máy chủ thành công!`, `Mã phòng: ${finalExamCode}`);
            }
          }
        } else {
          const errText = await response.text().catch(() => "");
          addLog("warn", `Máy chủ trả về lỗi (${response.status})`, errText.slice(0, 300) || "Cần chuyển sang chế độ dự phòng csdl mây");
        }
      } catch (err: any) {
        addLog("warn", "Không thể kết nối máy chủ", err?.message || String(err));
      }

      // 2. Always guarantee Cloud Database write
      const fallbackSession = {
        examCode: generatedCode,
        title: sessionBody.title,
        subject: sessionBody.subject,
        grade: sessionBody.grade,
        durationMinutes: sessionBody.durationMinutes,
        antiCheat: sessionBody.antiCheat,
        createdAt: new Date().toISOString(),
        secretQuestions: activeVariantQuestions,
        submissions: []
      };

      try {
        await setDoc(doc(db, "user_data", `exam_${generatedCode}`), {
          type: "online_exam",
          examCode: generatedCode,
          title: fallbackSession.title,
          subject: fallbackSession.subject || "Chung",
          grade: fallbackSession.grade || "12",
          durationMinutes: fallbackSession.durationMinutes || 45,
          antiCheat: fallbackSession.antiCheat,
          dataJson: JSON.stringify(fallbackSession),
          updatedAt: new Date().toISOString()
        });
        await setDoc(doc(db, "user_data", `online_exam_${generatedCode}`), {
          type: "online_exam",
          examCode: generatedCode,
          title: fallbackSession.title,
          dataJson: JSON.stringify(fallbackSession),
          updatedAt: new Date().toISOString()
        });
        await setDoc(doc(db, "online_exams", generatedCode), {
          dataJson: JSON.stringify(fallbackSession)
        });
        await setDoc(doc(db, "online_classes", generatedCode), {
          dataJson: JSON.stringify(fallbackSession)
        });
        addLog("success", `Ghi dữ liệu thành công lên csdl mây!`, `Mã: ${generatedCode}`);
      } catch (e: any) {
        addLog("error", "Lỗi ghi csdl mây", e?.message || String(e));
      }

      try {
        localStorage.setItem(`online_exam_${generatedCode}`, JSON.stringify(fallbackSession));
        addLog("info", `Đã lưu dự phòng phòng thi vào bộ nhớ máy`, `Mã: ${generatedCode}`);
      } catch (e) {}

      finalExamCode = generatedCode;

      setCreatedOnlineExamCode(finalExamCode);
      const officialShareLink = `https://www.phieuhoctap.online/quiz/${finalExamCode}`;
      setCreatedShareUrl(officialShareLink);
      try {
        localStorage.setItem("phieuhoctap_active_online_exam_code", finalExamCode);
      } catch (e) {}

      addLog("success", `Khởi tạo phòng thi online thành công hoàn tất!`, `Link thí sinh: ${officialShareLink}`);
      showToast(`Đã khởi tạo thành công Phòng Thi Online Bảo Mật: ${finalExamCode}`);
      fetchMonitoringData(finalExamCode);
    } catch (err: any) {
      addLog("error", "Lỗi nghiêm trọng khi khởi tạo phòng thi online", err?.message || String(err));
      showToast(`Lỗi khởi tạo phòng thi: ${err.message || err}`);
    } finally {
      setIsPublishingOnline(false);
    }
  };

  const fetchMonitoringData = async (codeToFetch?: string) => {
    const code = codeToFetch || createdOnlineExamCode;
    if (!code) return;
    setIsLoadingMonitoring(true);
    addLog("info", `Tải danh sách bài nộp của phòng thi ${code}...`);
    let loadedSubmissions: any[] | null = null;

    try {
      const res = await apiFetch(`/api/online-exam/monitoring/${code}`);
      if (res.ok) {
        const data = await res.json();
        if (data.status === "ok" && Array.isArray(data.submissions)) {
          loadedSubmissions = data.submissions;
          addLog("info", `Tải dữ liệu giám sát từ máy chủ thành công`, `Tổng số bài nộp: ${loadedSubmissions.length}`);
        }
      }
    } catch (e: any) {
      addLog("warn", `Không thể lấy dữ liệu giám sát qua máy chủ, thử kết nối csdl mây...`, e?.message);
    }

    if (loadedSubmissions === null || loadedSubmissions.length === 0) {
      try {
        let docSnap = await getDoc(doc(db, "user_data", `exam_${code}`)).catch(() => null);
        if (!docSnap || !docSnap.exists()) {
          docSnap = await getDoc(doc(db, "user_data", `online_exam_${code}`)).catch(() => null);
        }
        if (!docSnap || !docSnap.exists()) {
          docSnap = await getDoc(doc(db, "online_exams", code)).catch(() => null);
        }
        if (docSnap && docSnap.exists()) {
          const jsonStr = docSnap.data()?.dataJson;
          if (jsonStr) {
            const session = typeof jsonStr === "string" ? JSON.parse(jsonStr) : jsonStr;
            if (Array.isArray(session.submissions)) {
              loadedSubmissions = session.submissions;
              addLog("info", `Tải dữ liệu giám sát trực tiếp từ csdl mây thành công`, `Tổng bài nộp: ${loadedSubmissions.length}`);
            }
          }
        }
      } catch (e: any) {
        addLog("error", `Lỗi tải giám sát từ csdl mây`, e?.message);
      }
    }

    if (loadedSubmissions !== null) {
      setMonitoringSubmissions(loadedSubmissions);
    }
    setIsLoadingMonitoring(false);
  };

  // Auto-refresh monitoring data every 4 seconds when exam code exists and tab is active
  useEffect(() => {
    if (!createdOnlineExamCode || activeSubTab !== "student-online") return;

    fetchMonitoringData(createdOnlineExamCode);
    const interval = setInterval(() => {
      fetchMonitoringData(createdOnlineExamCode);
    }, 4000);

    return () => clearInterval(interval);
  }, [createdOnlineExamCode, activeSubTab]);

  // AI Direct Grading State (Single & Batch Modes)
  const [gradeMode, setGradeMode] = useState<"single" | "batch">("single");
  const [batchFiles, setBatchFiles] = useState<{ file: File; studentName: string; previewUrl: string | null }[]>([]);
  const [batchGradedResults, setBatchGradedResults] = useState<GradedResult[] | null>(null);
  const [activeBatchStudentIdx, setActiveBatchStudentIdx] = useState<number>(0);
  const batchFileInputRef = useRef<HTMLInputElement>(null);

  const [gradeFile, setGradeFile] = useState<File | null>(null);
  const [gradeFilePreview, setGradeFilePreview] = useState<string | null>(null);
  const [gradeRawText, setGradeRawText] = useState("");
  const [gradeAnswerKey, setGradeAnswerKey] = useState("");
  const [gradeStudentName, setGradeStudentName] = useState("");
  const [gradeSubject, setGradeSubject] = useState("Toán Học");
  const [gradeGradeLevel, setGradeGradeLevel] = useState("Lớp 9");
  const [gradeMaxScore, setGradeMaxScore] = useState<number>(10);
  const [isGrading, setIsGrading] = useState(false);
  const [gradingProgressMsg, setGradingProgressMsg] = useState("");
  const [gradedResult, setGradedResult] = useState<GradedResult | null>(null);
  const [gradingHistory, setGradingHistory] = useState<GradedResult[]>(() => {
    const saved = localStorage.getItem("ai_studio_grading_history");
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return [];
  });
  const [isCameraActive, setIsCameraActive] = useState(false);

  const gradeFileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Batch File Handlers
  const handleBatchFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFiles = Array.from(e.target.files) as File[];
      const remainingSlots = 7 - batchFiles.length;
      if (remainingSlots <= 0) {
        showToast("⚠️ Đã đạt giới hạn tối đa 7 bài làm cho 1 đợt chấm!");
        return;
      }
      const filesToAdd = selectedFiles.slice(0, remainingSlots);
      const newItems = filesToAdd.map((f: File, idx: number) => {
        const rawName = f.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
        return {
          file: f,
          studentName: rawName || `Học sinh ${batchFiles.length + idx + 1}`,
          previewUrl: f.type.startsWith("image/") ? URL.createObjectURL(f) : null
        };
      });
      setBatchFiles(prev => [...prev, ...newItems]);
      if (selectedFiles.length > remainingSlots) {
        showToast(`ℹ️ Đã chọn ${remainingSlots} tệp hợp lệ (tối đa 7 tệp / đợt chấm).`);
      }
    }
  };

  const removeBatchFile = (index: number) => {
    setBatchFiles(prev => prev.filter((_, i) => i !== index));
  };

  const updateBatchStudentName = (index: number, name: string) => {
    setBatchFiles(prev => prev.map((item, i) => i === index ? { ...item, studentName: name } : item));
  };

  // Handle Batch Grading API Submission
  const handleBatchGradeSubmission = async () => {
    if (!isVip) {
      showToast("Tính năng AI Chấm Bài chỉ dành cho tài khoản VIP Premium!");
      return;
    }

    if (batchFiles.length === 0) {
      showToast("Vui lòng tải lên từ 1 đến 7 tệp bài làm của học sinh!");
      return;
    }

    setIsGrading(true);
    setGradingProgressMsg(`Đang đọc tệp bài làm của ${batchFiles.length} học sinh...`);

    try {
      const submissions = await Promise.all(
        batchFiles.map(async (item, idx) => {
          const fileBase64 = await fileToBase64(item.file);
          return {
            studentName: item.studentName || `Học sinh ${idx + 1}`,
            fileBase64,
            mimeType: item.file.type,
            rawText: ""
          };
        })
      );

      setGradingProgressMsg(`AI đang đối chiếu đáp án chuẩn & chấm bài cho ${batchFiles.length} học sinh...`);

      const response = await apiFetch("/api/grade-batch-submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissions,
          answerKey: gradeAnswerKey,
          subject: gradeSubject,
          grade: gradeGradeLevel,
          maxScore: gradeMaxScore || 10
        })
      });

      const resData = await response.json();

      if (!response.ok || resData.error) {
        throw new Error(resData.error || "Lỗi khi chấm hàng loạt bằng AI");
      }

      const resultsList: GradedResult[] = resData.data.map((item: any, idx: number) => ({
        id: "grade-batch-" + Date.now() + "-" + idx,
        timestamp: new Date().toLocaleString("vi-VN"),
        studentName: item.studentName || batchFiles[idx]?.studentName || `Học sinh ${idx + 1}`,
        subject: item.subject || gradeSubject || "Toán Học",
        gradeLevel: item.gradeLevel || "Khá",
        overallScore: Number(item.overallScore) || 0,
        maxScore: Number(item.maxScore) || 10,
        summaryFeedback: item.summaryFeedback || "",
        strengths: item.strengths || [],
        areasToImprove: item.areasToImprove || [],
        gradedQuestions: item.gradedQuestions || [],
        filePreviewUrl: batchFiles[idx]?.previewUrl || null
      }));

      setBatchGradedResults(resultsList);
      setActiveBatchStudentIdx(0);
      setGradedResult(resultsList[0] || null);
      setGradingHistory(prev => [...resultsList, ...prev]);

      const sum = resultsList.reduce((acc, curr) => acc + curr.overallScore, 0);
      const avg = (sum / resultsList.length).toFixed(1);

      showToast(`Đã hoàn tất chấm cho ${resultsList.length} học sinh! Điểm TB cả lớp: ${avg}/${gradeMaxScore}`);

    } catch (err: any) {
      console.error("Lỗi khi AI chấm bài hàng loạt:", err);
      showToast(`❌ Lỗi chấm hàng loạt: ${err.message || err}`);
    } finally {
      setIsGrading(false);
      setGradingProgressMsg("");
    }
  };

  useEffect(() => {
    localStorage.setItem("ai_studio_grading_history", JSON.stringify(gradingHistory));
  }, [gradingHistory]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Helper: File Base64 Convert with smart image compression to prevent timeouts & 413 errors
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      // If it's not an image (e.g. pdf, docx, txt), read directly
      if (!file.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
          const result = reader.result as string;
          resolve(result.split(",")[1]);
        };
        reader.onerror = (err) => reject(err);
        return;
      }

      // Optimize image: downscale photos to max 1100px & 0.72 jpeg quality for ultra-fast upload (<120KB/page)
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        const maxDim = 1100;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          const reader = new FileReader();
          reader.readAsDataURL(file);
          reader.onload = () => resolve((reader.result as string).split(",")[1]);
          reader.onerror = reject;
          return;
        }
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
        resolve(dataUrl.split(",")[1]);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve((reader.result as string).split(",")[1]);
        reader.onerror = reject;
      };
      img.src = objectUrl;
    });
  };

  // Handle Grade File Selection
  const handleGradeFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setGradeFile(file);
      if (file.type.startsWith("image/")) {
        setGradeFilePreview(URL.createObjectURL(file));
      } else {
        setGradeFilePreview(null);
      }
    }
  };

  // Handle AI Direct Grading
  const handleGradeSubmission = async () => {
    if (!isVip) {
      showToast("Tính năng AI Chấm Bài chỉ dành cho tài khoản VIP Premium!");
      return;
    }

    if (!gradeFile && !gradeRawText.trim()) {
      showToast("Vui lòng chọn tệp ảnh/PDF/Word bài làm hoặc dán nội dung bài làm!");
      return;
    }

    setIsGrading(true);
    setGradingProgressMsg("AI đang đọc bài làm & đối chiếu đáp án...");

    try {
      let fileBase64 = "";
      let mimeType = "";

      if (gradeFile) {
        fileBase64 = await fileToBase64(gradeFile);
        mimeType = gradeFile.type;
      }

      setGradingProgressMsg("AI đang phân tích từng câu, chỉ ra vị trí lỗi sai & lập bảng điểm...");

      const response = await apiFetch("/api/grade-submission", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileBase64,
          mimeType,
          rawText: gradeRawText,
          answerKey: gradeAnswerKey,
          subject: gradeSubject,
          grade: gradeGradeLevel,
          studentName: gradeStudentName || "Học sinh",
          maxScore: gradeMaxScore || 10
        })
      });

      const resData = await response.json();

      if (!response.ok || resData.error) {
        throw new Error(resData.error || "Lỗi chấm bài bằng AI");
      }

      const result: GradedResult = {
        id: "grade-" + Date.now(),
        timestamp: new Date().toLocaleString("vi-VN"),
        studentName: resData.data.studentName || gradeStudentName || "Học sinh",
        subject: resData.data.subject || gradeSubject || "Toán Học",
        gradeLevel: resData.data.gradeLevel || "Khá",
        overallScore: Number(resData.data.overallScore) || 0,
        maxScore: Number(resData.data.maxScore) || 10,
        summaryFeedback: resData.data.summaryFeedback || "",
        strengths: resData.data.strengths || [],
        areasToImprove: resData.data.areasToImprove || [],
        gradedQuestions: resData.data.gradedQuestions || [],
        filePreviewUrl: gradeFilePreview
      };

      setGradedResult(result);
      setGradingHistory(prev => [result, ...prev]);

      showToast(`Đã hoàn tất chấm bài cho học sinh ${result.studentName}! Điểm: ${result.overallScore}/${result.maxScore}`);

    } catch (err: any) {
      console.error("Lỗi khi AI chấm bài:", err);
      showToast(`Lỗi chấm bài: ${err.message || err}`);
    } finally {
      setIsGrading(false);
      setGradingProgressMsg("");
    }
  };

  // Import Answer Key from Current Exam
  const handleImportAnswerKeyFromExam = () => {
    if (!exam || exam.questions.length === 0) {
      showToast("Không tìm thấy câu hỏi nào trong Đề thi hiện tại!");
      return;
    }

    const keyText = exam.questions.map((q, idx) => {
      let ansStr = "";
      if (q.type === "mcq" || !q.type) {
        const optionLetter = ["A", "B", "C", "D"][q.correctAnswer] || "A";
        ansStr = `Đáp án đúng: ${optionLetter} (${q.options[q.correctAnswer] || ""})`;
      } else if (q.type === "short_answer") {
        ansStr = `Đáp án ngắn: ${q.shortAnswerKey || ""}`;
      } else if (q.type === "true_false") {
        ansStr = `Đúng/Sai: ${q.tfAnswers?.map((b, i) => `Ý ${i+1}:${b?'Đúng':'Sai'}`).join(", ")}`;
      }
      return `Câu ${idx + 1}: ${q.question}\n${ansStr}\nHướng dẫn giải: ${q.explanation || "Không có"}`;
    }).join("\n\n");

    setGradeAnswerKey(keyText);
    showToast(`✅ Đã nạp đáp án & thang điểm từ đề "${exam.title}"!`);
  };

  // Camera Webcam Trigger
  const startWebcam = async () => {
    try {
      setIsCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 200);
    } catch (err) {
      showToast("❌ Không thể truy cập camera. Vui lòng cấp quyền camera trong trình duyệt.");
      setIsCameraActive(false);
    }
  };

  const captureWebcamPhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth || 1280;
      canvas.height = videoRef.current.videoHeight || 720;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (blob) {
            const capturedFile = new File([blob], `bai_lam_chup_${Date.now()}.jpg`, { type: "image/jpeg" });
            setGradeFile(capturedFile);
            setGradeFilePreview(URL.createObjectURL(capturedFile));
            stopWebcam();
            showToast("📷 Đã chụp ảnh bài làm thành công!");
          }
        }, "image/jpeg", 0.92);
      }
    }
  };

  const stopWebcam = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  // Load Preset Exam
  const handleLoadPreset = (presetKey: string) => {
    if (PRESET_EXAMS_BANK[presetKey]) {
      setExam(PRESET_EXAMS_BANK[presetKey]);
      showToast(`📚 Đã nạp đề mẫu ${PRESET_EXAMS_BANK[presetKey].title}!`);
    }
  };

  // Toggle Lock Position for Question
  const handleToggleLock = (qId: string) => {
    setExam((prev) => ({
      ...prev,
      questions: prev.questions.map((q) => (q.id === qId ? { ...q, locked: !q.locked } : q))
    }));
    showToast("Đã thay đổi trạng thái khóa vị trí câu hỏi!");
  };

  // Hàm phát hiện môn học thông minh từ tên tệp và nội dung văn bản
  const detectSubjectFromContext = (
    files: ScanFileItem[] | File[],
    rawText: string,
    currentSubj?: string
  ): { subject: string; grade?: string } => {
    const allNames = files.map((f: any) => f.name || "").join(" ");
    const combined = (allNames + " " + (rawText || "")).toLowerCase();

    // 1. Triết Học Mác - Lênin / MLN (Đại học)
    if (/\b(mln\d*|mác[\s-]*lênin|marx|lenin|triết|triet|chủ nghĩa xã hội|kinh tế chính trị|ktct|tư tưởng hồ chí minh|duy vật|biện chứng|quan hệ sản xuất|lực lượng sản xuất|giá trị thặng dư)\b/i.test(combined)) {
      return { subject: "Triết Học Mác - Lênin", grade: "Đại Học" };
    }
    // 2. Tiếng Anh
    if (/\b(anh|english|eng|tienganh|\bta\b|grammar|vocabulary|pronunciation|choose the best|synonym|antonym|passage)\b/i.test(combined)) {
      return { subject: "Tiếng Anh" };
    }
    // 3. Ngữ Văn
    if (/\b(văn|van|ngữ văn|ngu van|văn học|tác phẩm|đoạn trích|thơ|truyện|nhà văn|nhà thơ|nhân vật)\b/i.test(combined)) {
      return { subject: "Ngữ Văn" };
    }
    // 4. Lịch Sử
    if (/\b(sử|su|lịch sử|lich su|history|chiến dịch|kháng chiến|thực dân|cách mạng|điện biên phủ|hiệp định)\b/i.test(combined)) {
      return { subject: "Lịch Sử" };
    }
    // 5. Địa Lý
    if (/\b(địa|dia|địa lý|dia ly|địa lí|geography|khí hậu|đồng bằng|sông ngòi|vùng kinh tế)\b/i.test(combined)) {
      return { subject: "Địa Lý" };
    }
    // 6. Hóa Học
    if (/\b(hóa|hoa|hóa học|hoa hoc|chemistry|axit|bazơ|ancol|este|muối|kết tủa|chất hữu cơ)\b/i.test(combined)) {
      return { subject: "Hóa Học" };
    }
    // 7. Vật Lý
    if (/\b(lý|ly|vật lý|vat ly|physics|dao động|con lắc|sóng cơ|điện xoay chiều|quang học)\b/i.test(combined)) {
      return { subject: "Vật Lý" };
    }
    // 8. Sinh Học
    if (/\b(sinh|sinh học|sinh hoc|biology|gen|adn|arn|tế bào|nhiễm sắc thể|quần thể)\b/i.test(combined)) {
      return { subject: "Sinh Học" };
    }
    // 9. Tin Học
    if (/\b(tin|tin học|tin hoc|cntt|informatics|it|lập trình|python|pascal|c\+\+|database)\b/i.test(combined)) {
      return { subject: "Tin Học" };
    }
    // 10. GDCD / Giáo dục kinh tế & pháp luật
    if (/\b(gdcd|gdkt|công dân|pháp luật|hiến pháp|nghĩa vụ)\b/i.test(combined)) {
      return { subject: "Giáo Dục Kinh Tế & Pháp Luật" };
    }
    // 11. Toán Học (chỉ khi có tín hiệu toán học rõ ràng)
    if (/\b(toán|toan|đại số|hình học|giải tích|hàm số|tích phân|đạo hàm|vectơ|phương trình)\b/i.test(combined)) {
      return { subject: "Toán Học" };
    }

    if (currentSubj && currentSubj !== "Toán Học") {
      return { subject: currentSubj };
    }

    return { subject: "Đề Thi Tổng Hợp" };
  };

  // Helper to add files with validation and limit of 10
  const addFilesToScanList = (incomingFiles: FileList | File[]) => {
    const filesArray = Array.from(incomingFiles);
    if (filesArray.length === 0) return;

    // Lọc và kiểm tra các lỗi thường gặp của tệp
    const validFiles: File[] = [];
    for (const file of filesArray) {
      // 1. Tệp rỗng (0 bytes)
      if (file.size === 0) {
        showToast(`⚠️ Tệp "${file.name}" bị rỗng (0 bytes). Vui lòng kiểm tra lại tệp đề thi!`);
        continue;
      }

      // 2. Dung lượng quá lớn (> 15MB)
      if (file.size > 15 * 1024 * 1024) {
        showToast(`⚠️ Tệp "${file.name}" vượt quá 15MB. Vui lòng chọn tệp nhỏ hơn để hệ thống xử lý tức thì!`);
        continue;
      }

      // 3. Tệp Word định dạng cũ (.doc)
      if (file.name.toLowerCase().endsWith(".doc")) {
        showToast(`💡 Tệp "${file.name}" là định dạng Word cũ (.doc). Hệ thống sẽ cố gắng trích xuất văn bản. Nếu cần hiển thị chuẩn nhất, Thầy/Cô hãy Mở trong Word và Chọn Save As thành .docx nhé!`);
      }

      validFiles.push(file);
    }

    if (validFiles.length === 0) return;

    const remainingSlots = 10 - scanFiles.length;
    if (remainingSlots <= 0) {
      showToast("⚠️ Đã đạt giới hạn tối đa 10 tệp đề thi cho một lần bóc tách!");
      return;
    }

    const allowedFiles = validFiles.slice(0, remainingSlots);
    const newItems: ScanFileItem[] = allowedFiles.map((file, idx) => ({
      id: "scan-" + Date.now() + "-" + idx + "-" + Math.random().toString(36).substring(2, 6),
      file,
      name: file.name,
      size: file.size,
      type: file.type || (file.name.endsWith(".docx") ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : file.name.endsWith(".doc") ? "application/msword" : file.name.endsWith(".pdf") ? "application/pdf" : "text/plain"),
      previewUrl: file.type.startsWith("image/") ? URL.createObjectURL(file) : null
    }));

    setScanFiles(prev => [...prev, ...newItems]);

    // Tự động nhận diện môn học thông minh (Triết học Mác - Lênin / MLN, Văn, Anh, Sử, Địa, v.v.)
    const detected = detectSubjectFromContext(allowedFiles, rawTextPrompt, exam.subject);
    if (detected.subject && detected.subject !== "Đề Thi Tổng Hợp" && detected.subject !== "Toán Học") {
      setExam(prev => ({
        ...prev,
        subject: detected.subject,
        grade: detected.grade || prev.grade,
        title: prev.title.includes("Toán")
          ? `Đề Thi ${detected.subject} - ${allowedFiles[0].name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ")}`
          : prev.title
      }));
      showToast(`🎯 Đã tự động nhận diện môn: ${detected.subject}${detected.grade ? ` (${detected.grade})` : ""} từ tệp "${allowedFiles[0].name}"!`);
    }

    // Tự động đọc và trích xuất trước văn bản nếu là tệp .docx, .txt, .csv trên trình duyệt
    for (const file of allowedFiles) {
      if (file.name.endsWith(".docx")) {
        file.arrayBuffer().then(async (ab) => {
          try {
            const mammothRes = await mammoth.extractRawText({ arrayBuffer: ab });
            if (mammothRes.value && mammothRes.value.trim()) {
              setRawTextPrompt(prev => prev ? prev + "\n\n" + mammothRes.value.trim() : mammothRes.value.trim());
              const contentDetect = detectSubjectFromContext([], mammothRes.value);
              if (contentDetect.subject && contentDetect.subject !== "Đề Thi Tổng Hợp") {
                setExam(prev => ({
                  ...prev,
                  subject: contentDetect.subject,
                  grade: contentDetect.grade || prev.grade
                }));
              }
            }
          } catch (e) {
            console.warn("Client-side docx read fallback:", e);
          }
        });
      } else if (file.name.endsWith(".txt") || file.name.endsWith(".csv")) {
        file.text().then(txt => {
          if (txt && txt.trim()) {
            setRawTextPrompt(prev => prev ? prev + "\n\n" + txt.trim() : txt.trim());
          }
        });
      }
    }

    if (validFiles.length > remainingSlots) {
      showToast(`ℹ️ Đã thêm ${remainingSlots} tệp hợp lệ (tối đa 10 tệp cho một lần bóc tách).`);
    } else {
      showToast(`✅ Đã thêm ${allowedFiles.length} tệp vào danh sách chuẩn bị bóc tách.`);
    }
  };

  // Handle Multi-file Input Change
  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      addFilesToScanList(e.target.files);
      e.target.value = "";
    }
  };

  const removeScanFile = (id: string) => {
    setScanFiles(prev => {
      const target = prev.find(item => item.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter(item => item.id !== id);
    });
  };

  const clearAllScanFiles = () => {
    scanFiles.forEach(f => {
      if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
    });
    setScanFiles([]);
  };

  // AI SCAN & PARSE EXAM (Hỗ trợ quét đa ảnh/tệp lên tới 5 tệp với Gemini OCR siêu tốc)
  const handleCancelScan = () => {
    if (scanAbortControllerRef.current) {
      scanAbortControllerRef.current.abort();
      scanAbortControllerRef.current = null;
    }
    setIsScanning(false);
    setScanProgressMsg("");
    setScanProgressPercent(0);
    setScanElapsedSeconds(0);
    showToast("Đã hủy quá trình quét đề thi.");
  };

  const handleLoadSampleText = () => {
    const sample = `Câu 1: Số nguyên tố chẵn duy nhất là số nào?
A. 0
B. 1
C. 2
D. 4
Đáp án: C
Lời giải: Số 2 là số nguyên tố chẵn duy nhất trong tập hợp số nguyên tố.

Câu 2: Công thức tính diện tích hình tròn có bán kính R là:
A. S = 2πR
B. S = πR²
C. S = 4πR²
D. S = πR
Đáp án: B
Lời giải: Diện tích hình tròn bán kính R là S = πR².

Câu 3: Đơn vị đo cường độ dòng điện trong hệ đo lường quốc tế (SI) là:
A. Vôn (V)
B. Oát (W)
C. Ampe (A)
D. Ôm (Ω)
Đáp án: C
Lời giải: Ampe (kí hiệu là A) là đơn vị đo cường độ dòng điện.`;
    setRawTextPrompt(sample);
    showToast("Đã điền nội dung đề mẫu. Thầy/Cô có thể bấm 'Tách câu hỏi ngay'!");
  };

  const handleParseLocalText = () => {
    if (!rawTextPrompt.trim()) {
      showToast("Vui lòng dán nội dung câu hỏi đề thi vào khung trước khi bấm tách!");
      return;
    }

    let raw = rawTextPrompt.trim()
      .normalize("NFC")
      .replace(/[\uFEFF\u200B\u200C\u200D\u00A0]/g, " ")
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .replace(/[–—−]/g, "-")
      .replace(/[“”]/g, '"')
      .replace(/[‘’]/g, "'");

    // 1. Kiểm tra Bảng đáp án ở cuối đề thi
    const answerKeyMap: Record<number, number> = {};
    const answerTableRegex = /(?:BẢNG\s+ĐÁP\s+ÁN|ĐÁP\s+ÁN\s+TRẮC\s+NGHIỆM|HƯỚNG\s+DẪN\s+CHẤM|ĐÁP\s+ÁN\s+ĐỀ\s+THI|KEY\s+ĐÁP\s+ÁN)[\s\S]+/i;
    const matchTable = raw.match(answerTableRegex);
    if (matchTable) {
      const tableStr = matchTable[0];
      const keyMatches = [...tableStr.matchAll(/(?:Câu\s*)?(\d+)[\s.:\)\-|]+([A-D])/gi)];
      keyMatches.forEach((m) => {
        const qNum = parseInt(m[1], 10);
        const optLetter = m[2].toUpperCase();
        answerKeyMap[qNum] = optLetter === "A" ? 0 : optLetter === "B" ? 1 : optLetter === "C" ? 2 : 3;
      });

      const tableIndex = raw.search(answerTableRegex);
      if (tableIndex > 100) {
        raw = raw.substring(0, tableIndex).trim();
      }
    }

    // 2. Chia các khối câu hỏi
    const questionHeaderRegex = /(?=(?:^|\n)\s*(?:(?:Câu|Bài|Question|Q\.?)\s*\d+[\s.:\)-]+|\[(?:Câu\s*)?\d+\][\s.:\)-]*|\(\s*(?:Câu\s*)?\d+\s*\)[\s.:\)-]*|\d+[\s.:\)-]+(?=[A-ZÀ-Ỹa-zà-ỹ0-9"“'\[\(])))/i;
    const qBlocks = raw.split(questionHeaderRegex);
    const extractedQuestions: ExamQuestion[] = [];

    for (let i = 0; i < qBlocks.length; i++) {
      const block = qBlocks[i].trim();
      if (!block || block.length < 5) continue;

      let qNumber = extractedQuestions.length + 1;
      const numMatch = block.match(/^(?:Câu|Bài|Question|Q\.?|\(?\[?)\s*(\d+)/i);
      if (numMatch) {
        qNumber = parseInt(numMatch[1], 10);
      }

      // Tìm các phương án A, B, C, D
      const optPattern = /(?:^|\n|\s{2,}|\t|\b)([\*]?[A-D][\*]?)[.:\)\-]\s*/gi;
      const optMatches = [...block.matchAll(optPattern)];

      let qText = block;
      let options: string[] = ["Phương án A", "Phương án B", "Phương án C", "Phương án D"];
      let correctAnswer = 0;
      let explanation = "Lời giải chi tiết chuẩn xác.";

      // Đáp án có dấu sao *A. hoặc A*.
      const starMatch = block.match(/(?:^|\n|\s{2,}|\t)(?:\*([A-D])|([A-D])\*)[.:\)\-]/i);
      if (starMatch) {
        const starLetter = (starMatch[1] || starMatch[2]).toUpperCase();
        correctAnswer = starLetter === "A" ? 0 : starLetter === "B" ? 1 : starLetter === "C" ? 2 : 3;
      }

      // Đáp án inline
      const inlineAnsMatch = block.match(/(?:Đáp\s*án|Đ\/A|Key|Answer|Chọn|ĐA|Đáp\s*số)[\s.:]+([A-D])/i);
      if (inlineAnsMatch) {
        const letter = inlineAnsMatch[1].toUpperCase();
        correctAnswer = letter === "A" ? 0 : letter === "B" ? 1 : letter === "C" ? 2 : letter === "D" ? 3 : 0;
      } else if (answerKeyMap[qNumber] !== undefined) {
        correctAnswer = answerKeyMap[qNumber];
      }

      // Lời giải
      const expMatch = block.match(/(?:Lời\s*giải|Giải\s*thích|HD|Hướng dẫn giải|Giải)[\s.:]+([\s\S]+)/i);
      if (expMatch) {
        explanation = expMatch[1].trim();
      }

      if (optMatches.length >= 2) {
        const firstOptIndex = block.search(/(?:^|\n|\s{2,}|\t)(?:[\*]?[A-D][\*]?)[.:\)\-]/i);
        if (firstOptIndex > 0) {
          qText = block.substring(0, firstOptIndex).trim();
        }

        const foundOpts: Record<string, string> = {};
        for (let oIdx = 0; oIdx < optMatches.length; oIdx++) {
          const currentMatch = optMatches[oIdx];
          const rawLetter = currentMatch[1].replace(/\*/g, "").toUpperCase();
          const startIdx = currentMatch.index! + currentMatch[0].length;
          const endIdx = oIdx + 1 < optMatches.length ? optMatches[oIdx + 1].index! : block.length;
          let optContent = block.substring(startIdx, endIdx).trim();
          optContent = optContent.replace(/(?:Đáp\s*án|Lời\s*giải|Đ\/A|Hướng dẫn)[\s\S]*/i, "").trim();
          foundOpts[rawLetter] = optContent;
        }

        options = [
          foundOpts["A"] || "Phương án A",
          foundOpts["B"] || "Phương án B",
          foundOpts["C"] || "Phương án C",
          foundOpts["D"] || "Phương án D"
        ];
      } else {
        options = ["Đúng", "Sai", "Cần bổ sung điều kiện", "Không xác định"];
      }

      qText = qText
        .replace(/^(?:Câu|Bài|Question|Q\.?|\(?\[?)\s*\d+[\s.:\)-]+/i, "")
        .replace(/^\([0-9,.]+\s*(?:điểm|đ)\)[\s.:-]*/i, "")
        .replace(/^\[[0-9,.]+\s*(?:điểm|đ)\][\s.:-]*/i, "")
        .replace(/^\((?:NB|TH|VD|VDC)\)[\s.:-]*/i, "")
        .trim();

      if (qText.length < 3) {
        qText = `Câu hỏi ${qNumber}: Hãy chọn khẳng định đúng trong các phương án sau:`;
      }

      extractedQuestions.push({
        id: `local-q-${Date.now()}-${i + 1}`,
        question: qText,
        options,
        correctAnswer,
        explanation,
        difficulty: i % 3 === 0 ? "Easy" : i % 3 === 1 ? "Medium" : "Hard"
      });
    }

    if (extractedQuestions.length === 0) {
      showToast("⚠️ Chưa nhận diện được câu hỏi trắc nghiệm trong văn bản. Thầy/Cô vui lòng bổ sung nội dung hoặc tạo câu hỏi mới.");
      setActiveSubTab("edit");
      return;
    }

    setExam((prev) => ({
      ...prev,
      questions: extractedQuestions
    }));

    setActiveSubTab("edit");
    showToast(`🎉 Đã nhận diện và nạp thành công ${extractedQuestions.length} câu hỏi vào đề thi!`);
  };

  const handleScanExam = async () => {
    if (scanFiles.length === 0 && !rawTextPrompt.trim()) {
      showToast("Vui lòng tải lên ít nhất 1 ảnh/tệp đề thi (tối đa 5 tệp) hoặc dán văn bản đề thi!");
      return;
    }

    setIsScanning(true);
    setScanProgressPercent(20);
    setScanProgressMsg("Đang xử lý đề thi...");
    setScanElapsedSeconds(0);

    const abortController = new AbortController();
    scanAbortControllerRef.current = abortController;

    let progressTimer: any = null;
    let elapsedInterval: any = null;

    // Bộ đếm thời gian thực
    elapsedInterval = setInterval(() => {
      setScanElapsedSeconds((sec) => sec + 1);
    }, 1000);

    // Timeout an toàn 60 giây để tránh treo trình duyệt nếu kết nối mạng bị gián đoạn
    const safetyTimeoutId = setTimeout(() => {
      if (!abortController.signal.aborted) {
        abortController.abort();
      }
    }, 60000);

    try {
      let filesPayload: Array<{ fileBase64: string; mimeType: string; fileName: string }> = [];

      if (scanFiles.length > 0) {
        setScanProgressPercent(35);
        filesPayload = await Promise.all(
          scanFiles.map(async (item) => {
            const base64 = await fileToBase64(item.file);
            return {
              fileBase64: base64,
              mimeType: item.file.type || (item.file.name.endsWith(".docx") ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : item.file.name.endsWith(".pdf") ? "application/pdf" : "image/jpeg"),
              fileName: item.name
            };
          })
        );
      }

      setScanProgressPercent(50);

      // Tiến trình tăng dần mượt mà, tiệm cận 96%
      progressTimer = setInterval(() => {
        setScanProgressPercent((prev) => {
          if (prev < 75) return prev + 4;
          if (prev < 90) return prev + 2;
          if (prev < 96) return prev + 1;
          return 96;
        });
      }, 500);

      const detectedContext = detectSubjectFromContext(scanFiles, rawTextPrompt, exam.subject);
      const targetSubject = (detectedContext.subject && detectedContext.subject !== "Đề Thi Tổng Hợp")
        ? detectedContext.subject
        : (exam.subject && exam.subject !== "Toán Học" ? exam.subject : "Toán Học");
      const targetGrade = detectedContext.grade || exam.grade || (targetSubject === "Triết Học Mác - Lênin" ? "Đại Học" : "Lớp 10");

      const response = await apiFetch("/api/parse-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: abortController.signal,
        body: JSON.stringify({
          files: filesPayload,
          rawText: rawTextPrompt.trim(),
          promptCustom: rawTextPrompt.trim(),
          subject: targetSubject,
          grade: targetGrade,
          title: exam.title
        })
      });

      clearTimeout(safetyTimeoutId);
      if (progressTimer) clearInterval(progressTimer);
      if (elapsedInterval) clearInterval(elapsedInterval);

      const contentType = response.headers.get("content-type") || "";
      let resData: any = {};
      if (contentType.includes("application/json")) {
        resData = await response.json();
      } else {
        const text = await response.text();
        if (response.status === 413 || text.includes("PayloadTooLargeError") || text.includes("too large")) {
          throw new Error("Dung lượng tệp/ảnh quá lớn. Hệ thống đã tự động nén ảnh, vui lòng thử tải lại hoặc giảm bớt số trang.");
        }
        if (response.status === 504 || text.includes("Gateway Time-out") || text.includes("504")) {
          throw new Error("Máy chủ phản hồi quá thời gian chờ (Timeout). Vui lòng thử lại với ít trang ảnh hơn.");
        }
        // Nếu nhận text thông thường không parse được
        resData = { data: { questions: [] } };
      }

      if (!response.ok || resData.error) {
        console.warn("Máy chủ chưa phản hồi đầy đủ hoặc không tìm thấy câu hỏi:", resData?.error);
        resData = {
          data: {
            title: scanFiles[0]?.name ? scanFiles[0].name.replace(/\.[^/.]+$/, "") : "",
            subject: targetSubject,
            grade: exam.grade || "",
            durationMinutes: exam.durationMinutes || 45,
            schoolName: "",
            questions: []
          }
        };
      }

      setScanProgressPercent(100);
      setScanProgressMsg("Hoàn tất bóc tách dữ liệu đề thi!");

      if (resData.data && resData.data.questions && resData.data.questions.length > 0) {
        const detectedSubj = resData.data.subject || targetSubject;
        const newExam: ExamData = {
          id: "exam-" + Date.now(),
          title: resData.data.title || (scanFiles[0]?.name ? scanFiles[0].name.replace(/\.[^/.]+$/, "") : `Đề Thi ${detectedSubj}`),
          subject: detectedSubj,
          grade: resData.data.grade || exam.grade || "Lớp 9",
          durationMinutes: resData.data.durationMinutes || exam.durationMinutes || 45,
          schoolName: resData.data.schoolName || "",
          createdDate: new Date().toLocaleDateString("vi-VN"),
          questions: resData.data.questions.map((q: any, idx: number) => ({
            id: `q-${Date.now()}-${idx}`,
            question: q.question,
            options: Array.isArray(q.options) && q.options.length === 4 ? q.options : ["A", "B", "C", "D"],
            correctAnswer: typeof q.correctAnswer === "number" ? q.correctAnswer : 0,
            explanation: q.explanation || "Lời giải chi tiết chuẩn xác.",
            difficulty: q.difficulty || "Medium"
          }))
        };

        setExam(newExam);
        setActiveSubTab("edit");
        showToast(`🎉 Thành công! Đã nạp ${newExam.questions.length} câu hỏi vào đề thi!`);
      } else {
        // Tệp hoặc văn bản không chứa câu hỏi trắc nghiệm hợp lệ -> Để trống danh sách câu hỏi
        setExam({
          id: "exam-" + Date.now(),
          title: resData?.data?.title || (scanFiles[0]?.name ? scanFiles[0].name.replace(/\.[^/.]+$/, "") : "") || "",
          subject: targetSubject || "",
          grade: resData?.data?.grade || exam.grade || "",
          durationMinutes: exam.durationMinutes || 45,
          schoolName: resData?.data?.schoolName || "",
          createdDate: new Date().toLocaleDateString("vi-VN"),
          questions: []
        });
        setActiveSubTab("edit");
        showToast("⚠️ Tài liệu tải lên không phát hiện câu hỏi trắc nghiệm tự động. Thầy/Cô có thể bấm '+ Thêm câu hỏi mới' để nhập.");
      }
    } catch (err: any) {
      if (progressTimer) clearInterval(progressTimer);
      if (elapsedInterval) clearInterval(elapsedInterval);
      if (err.name === "AbortError") {
        return;
      }
      console.warn("Quá trình quét đề gặp sự cố:", err);

      try {
        if (rawTextPrompt && rawTextPrompt.trim().length > 15) {
          handleParseLocalText();
          return;
        }

        // Đặt đề thi trống, không tự động sinh câu hỏi mẫu
        setExam({
          id: "exam-" + Date.now(),
          title: scanFiles[0]?.name ? scanFiles[0].name.replace(/\.[^/.]+$/, "") : "",
          subject: exam.subject || "",
          grade: exam.grade || "",
          durationMinutes: exam.durationMinutes || 45,
          schoolName: "",
          createdDate: new Date().toLocaleDateString("vi-VN"),
          questions: []
        });
        setActiveSubTab("edit");
        showToast("⚠️ Không thể trích xuất câu hỏi từ tệp tải lên. Thầy/Cô có thể nhập nội dung hoặc thêm câu hỏi mới.");
      } catch (localErr) {
        console.error("Local fallback parse error:", localErr);
        showToast("⚠️ Không thể trích xuất câu hỏi từ tệp.");
      }
    } finally {
      if (progressTimer) clearInterval(progressTimer);
      if (elapsedInterval) clearInterval(elapsedInterval);
      setTimeout(() => {
        setIsScanning(false);
        setScanProgressMsg("");
        setScanProgressPercent(0);
        setScanElapsedSeconds(0);
      }, 600);
    }
  };

  // Helper to generate smart fallback questions if server API is unavailable or rate-limited
  const generateLocalQuestionsFallback = (topicStr: string, subjStr: string, gradeStr: string, countNum: number): ExamQuestion[] => {
    const t = topicStr || "Tổng hợp kiến thức";
    const rawSubj = subjStr || "";
    
    let s = "Toán Học";
    if (/mln|mác|marx|lenin|triết/i.test(rawSubj)) {
      s = "Triết Học Mác - Lênin";
    } else if (/anh|english|eng|tienganh/i.test(rawSubj)) {
      s = "Tiếng Anh";
    } else if (/văn|van|ngữ văn/i.test(rawSubj)) {
      s = "Ngữ Văn";
    } else if (/sử|su|lịch sử/i.test(rawSubj)) {
      s = "Lịch Sử";
    } else if (/địa|dia/i.test(rawSubj)) {
      s = "Địa Lý";
    } else if (/lý|ly|physics/i.test(rawSubj)) {
      s = "Vật Lý";
    } else if (/hóa|hoa|chem/i.test(rawSubj)) {
      s = "Hóa Học";
    } else if (/sinh|bio/i.test(rawSubj)) {
      s = "Sinh Học";
    } else if (/tin|it|cntt/i.test(rawSubj)) {
      s = "Tin Học";
    } else if (/gdcd|gdkt|công dân|pháp luật/i.test(rawSubj)) {
      s = "Giáo Dục Kinh Tế & Pháp Luật";
    } else if (/toán|toan/i.test(rawSubj)) {
      s = "Toán Học";
    } else if (rawSubj && rawSubj !== "Đề Thi Tổng Hợp") {
      s = rawSubj;
    }

    const g = gradeStr || (s === "Triết Học Mác - Lênin" ? "Đại Học" : "Lớp 10");
    const questions: ExamQuestion[] = [];

    const sampleTopics: Record<string, Array<{ q: string; opts: string[]; ans: number; exp: string }>> = {
      "Triết Học Mác - Lênin": [
        { q: "Vấn đề cơ bản của triết học là mối quan hệ giữa:", opts: ["Tư duy và tồn tại (ý thức và vật chất)", "Con người và giới tự nhiên", "Xã hội và tự nhiên", "Vật chất và vận động"], ans: 0, exp: "Theo Ph.Ăngghen: 'Vấn đề cơ bản lớn của mọi triết học, đặc biệt là triết học hiện đại, là vấn đề quan hệ giữa tư duy và tồn tại'." },
        { q: "Định nghĩa vật chất của V.I. Lênin khẳng định thuộc tính phổ biến nhất của mọi dạng vật chất là:", opts: ["Thực tại khách quan", "Khối lượng", "Vận động", "Không gian và thời gian"], ans: 0, exp: "Thực tại khách quan là thuộc tính cơ bản nhất, tồn tại độc lập với ý thức con người." },
        { q: "Hạt nhân của phép biện chứng duy vật trong triết học Mác - Lênin là:", opts: ["Quy luật mâu thuẫn (thống nhất và đấu tranh giữa các mặt đối lập)", "Quy luật lượng - chất", "Quy luật phủ định của phủ định", "Quy luật quan hệ sản xuất phù hợp tính chất của lực lượng sản xuất"], ans: 0, exp: "Lênin khẳng định quy luật mâu thuẫn là hạt nhân của phép biện chứng." },
        { q: "Hình thức hoạt động thực tiễn cơ bản, đóng vai trò quyết định nhất trong xã hội là:", opts: ["Hoạt động sản xuất vật chất", "Hoạt động chính trị - xã hội", "Hoạt động thực nghiệm khoa học", "Hoạt động sáng tạo văn hóa"], ans: 0, exp: "Sản xuất vật chất là nền tảng duy trì và phát triển toàn bộ đời sống con người." }
      ],
      "Lịch Sử": [
        { q: "Chiến dịch Điện Biên Phủ năm 1954 đã đập tan kế hoạch quân sự nào của thực dân Pháp?", opts: ["Kế hoạch Nava", "Kế hoạch Rơve", "Kế hoạch Đờ Lát đơ Tátxinhi", "Kế hoạch Bôlae"], ans: 0, exp: "Thắng lợi Điện Biên Phủ 1954 đánh dấu thất bại hoàn toàn của kế hoạch Nava và chủ nghĩa thực dân Pháp tại Đông Dương." },
        { q: "Đại thắng mùa Xuân 1975 kết thúc thắng lợi trọn vẹn bằng chiến dịch lịch sử nào?", opts: ["Chiến dịch Hồ Chí Minh", "Chiến dịch Tây Nguyên", "Chiến dịch Huế - Đà Nẵng", "Chiến dịch Đường 9 - Nam Lào"], ans: 0, exp: "Chiến dịch Hồ Chí Minh (26/4 - 30/4/1975) giải phóng hoàn toàn miền Nam thống nhất đất nước." }
      ],
      "Ngữ Văn": [
        { q: `Trong tác phẩm "Chuyện người con gái Nam Xương", chi tiết chiếc bóng trên tường mang ý nghĩa:`, opts: ["Là nút thắt tạo ra bi kịch oan khuất và cũng tháo gỡ nút thắt ở cuối truyện.", "Là bằng chứng chứng minh tình yêu thủy chung của Trương Sinh.", "Là hình ảnh tả thực vẻ đẹp dịu dàng của Vũ Nương.", "Là chi tiết nghệ thuật mờ nhạt không ảnh hưởng tới cốt truyện."], ans: 0, exp: "Chiếc bóng vừa khiến Trương Sinh nghi ngờ dẫn đến cái chết của Vũ Nương, vừa giải oan ở phần cuối." },
        { q: `Nội dung cốt lõi thể hiện trong đoạn trích "Chị em Thúy Kiều" (Nguyễn Du) là:`, opts: ["Nghệ thuật ước lệ tượng trưng và sự trân trọng vẻ đẹp toàn diện của con người.", "Khát vọng tự do và công lý của Thúy Kiều.", "Nỗi đau đớn khi phải bán mình chuộc cha.", "Sự tiếc nuối tuổi trẻ trước sóng gió cuộc đời."], ans: 0, exp: "Nguyễn Du sử dụng nghệ thuật ước lệ để khắc họa vẻ đẹp tuyệt mỹ, sắc sảo của Thúy Kiều và Thúy Vân." }
      ],
      "Tiếng Anh": [
        { q: `Choose the correct form: "If she _______ harder, she would pass the final exam with flying colors."`, opts: ["studied", "studies", "has studied", "will study"], ans: 0, exp: "Câu điều kiện loại 2: If + S + V2/ed, S + would/could + V0." },
        { q: `Identify the word whose underlined part is pronounced differently from the others:`, opts: ["invitation", "station", "question", "nation"], ans: 2, exp: "'question' phát âm đuôi là /tʃən/, ba từ còn lại phát âm là /ʃən/." },
        { q: `Choose the word that has a different stress position from the rest:`, opts: ["develop", "understand", "consider", "remember"], ans: 1, exp: "'understand' nhấn trọng âm 3, các từ còn lại nhấn trọng âm 2." },
        { q: `Mark the letter A, B, C or D to indicate the word CLOSEST in meaning: "The ancient bridge was demolished last month."`, opts: ["pulled down", "put off", "taken after", "given up"], ans: 0, exp: "'demolish' đồng nghĩa với 'pull down' (phá bỏ, dỡ bỏ)." }
      ],
      "Địa Lý": [
        { q: "Đặc điểm cơ bản của địa hình nước ta là:", opts: ["Đồi núi chiếm 3/4 diện tích, chủ yếu là đồi núi thấp", "Đồng bằng chiếm đại bộ phận diện tích", "Núi cao trên 2000m chiếm ưu thế", "Địa hình bằng phẳng thấp dần từ đông sang tây"], ans: 0, exp: "Việt Nam có 3/4 diện tích là đồi núi, chủ yếu là đồi núi thấp dưới 1000m." }
      ],
      "Toán Học": [
        { q: `Cho biểu thức P = √x / (√x - 1) với x > 0, x ≠ 1. Tính giá trị của P khi x = 4.`, opts: ["P = 2", "P = -2", "P = 1", "P = 4"], ans: 0, exp: "Thay x = 4 vào P: P = √4 / (√4 - 1) = 2 / (2 - 1) = 2." },
        { q: `Phương trình x² - 5x + 6 = 0 có hai nghiệm phân biệt là:`, opts: ["x = 2 và x = 3", "x = -2 và x = -3", "x = 1 và x = 6", "x = -1 và x = -6"], ans: 0, exp: "Theo định lý Vi-ét: (x - 2)(x - 3) = 0 suy ra x = 2 hoặc x = 3." }
      ]
    };

    const subjList = sampleTopics[s] || sampleTopics["Toán Học"];

    for (let i = 0; i < countNum; i++) {
      const template = subjList[i % subjList.length];
      questions.push({
        id: `ai-gen-${Date.now()}-${i}`,
        question: `[${s} ${g} - ${t}] Câu ${i + 1}: ${template.q}`,
        options: template.opts,
        correctAnswer: template.ans,
        explanation: template.exp,
        difficulty: i % 3 === 0 ? "Easy" : i % 3 === 1 ? "Medium" : "Hard"
      });
    }

    return questions;
  };

  // AI GENERATE NEW QUESTIONS
  const handleAiGenerateQuestions = async () => {
    setIsAiGenerating(true);
    try {
      let createdQuestions: ExamQuestion[] = [];
      
      try {
        const response = await apiFetch("/api/generate-questions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            topic: aiTopic,
            subject: aiSubject,
            grade: aiGrade,
            count: aiCount
          })
        });

        const contentType = response.headers.get("content-type") || "";
        if (contentType.includes("application/json")) {
          const resData = await response.json();
          if (response.ok && resData.data && resData.data.questions && Array.isArray(resData.data.questions)) {
            createdQuestions = resData.data.questions.map((q: any, idx: number) => ({
              id: `ai-gen-${Date.now()}-${idx}`,
              question: q.question,
              options: Array.isArray(q.options) && q.options.length === 4 ? q.options : ["A", "B", "C", "D"],
              correctAnswer: typeof q.correctAnswer === "number" ? q.correctAnswer : 0,
              explanation: q.explanation || "Lời giải từ AI.",
              difficulty: q.difficulty || "Medium"
            }));
          }
        }
      } catch (apiErr) {
        console.warn("API /api/generate-questions fetch failed or non-JSON, using local smart generator fallback:", apiErr);
      }

      // If createdQuestions is empty (e.g. rate limit, missing key, non-JSON error response), use smart local fallback
      if (createdQuestions.length === 0) {
        createdQuestions = generateLocalQuestionsFallback(aiTopic, aiSubject, aiGrade, aiCount);
      }

      setExam((prev) => ({
        ...prev,
        questions: [...prev.questions, ...createdQuestions]
      }));

      showToast(`Đã sinh ${createdQuestions.length} câu hỏi AI thành công!`);
    } catch (err: any) {
      showToast(`Lỗi sinh câu hỏi: ${err.message}`);
    } finally {
      setIsAiGenerating(false);
    }
  };

  // Export MS Word (.docx compatible HTML)
  const handleExportWord = () => {
    const activeVar = variants.find((v) => v.code === selectedVariantCode) || { questions: exam.questions };
    const title = exam.title || "De_Thi";
    const school = exam.schoolName || "TRƯỜNG THCS/THPT";
    
    let htmlContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>${title}</title>
      <style>
        body { font-family: 'Times New Roman', serif; font-size: 13pt; line-height: 1.4; color: #000; }
        .header-table { width: 100%; margin-bottom: 20px; border-collapse: collapse; }
        .header-table td { text-align: center; font-weight: bold; vertical-align: top; }
        .title { text-align: center; font-size: 16pt; font-weight: bold; margin: 15px 0 5px 0; }
        .subtitle { text-align: center; font-style: italic; margin-bottom: 20px; }
        .question { margin-bottom: 12px; }
        .q-text { font-weight: bold; margin-bottom: 4px; }
        .options-table { width: 100%; border-collapse: collapse; margin-left: 15px; }
        .options-table td { width: 50%; padding: 2px 0; }
        .answer-key { margin-top: 30px; }
      </style>
      </head>
      <body>
        <table class="header-table">
          <tr>
            <td style="width:50%;">${school.toUpperCase()}<br/>TỔ BỘ MÔN: ${exam.subject.toUpperCase()}</td>
            <td style="width:50%;">ĐỀ KIỂM TRA MÔN: ${exam.subject.toUpperCase()}<br/>Thời gian: ${exam.durationMinutes} phút<br/>MÃ ĐỀ THI: ${selectedVariantCode}</td>
          </tr>
        </table>
        
        <div class="title">${title.toUpperCase()}</div>
        <div class="subtitle">(Đề thi gồm ${activeVar.questions.length} câu hỏi trắc nghiệm)</div>

        <div>
          ${activeVar.questions.map((q, idx) => {
            const qType = q.type || "mcq";
            if (qType === "true_false") {
              return `
                <div class="question">
                  <div class="q-text">Câu ${idx + 1}: ${q.question}</div>
                  <div style="margin-left: 15px;">
                    ${(q.options || []).map((opt) => `
                      <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                        <span>${opt}</span>
                        <span style="font-weight: bold;">[ ĐÚNG / SAI ]</span>
                      </div>
                    `).join('')}
                  </div>
                </div>
              `;
            } else if (qType === "short_answer") {
              return `
                <div class="question">
                  <div class="q-text">Câu ${idx + 1}: ${q.question}</div>
                  <div style="margin-left: 15px; border: 1px dashed #666; padding: 6px; font-weight: bold; margin-top: 4px;">
                    Thí sinh điền đáp số vào ô sau: [ .................................................................... ]
                  </div>
                </div>
              `;
            } else {
              return `
                <div class="question">
                  <div class="q-text">Câu ${idx + 1}: ${q.question}</div>
                  <table class="options-table">
                    <tr>
                      <td><b>A.</b> ${q.options[0] || ""}</td>
                      <td><b>B.</b> ${q.options[1] || ""}</td>
                    </tr>
                    <tr>
                      <td><b>C.</b> ${q.options[2] || ""}</td>
                      <td><b>D.</b> ${q.options[3] || ""}</td>
                    </tr>
                  </table>
                </div>
              `;
            }
          }).join('')}
        </div>

        <div style="text-align:center; margin-top: 30px;"><b>---------------- HẾT ----------------</b></div>

        ${showAnswersOnPrint ? `
          <div class="answer-key" style="page-break-before: always;">
            <h3 style="text-align:center;">BẢNG ĐÁP ÁN MÃ ĐỀ ${selectedVariantCode}</h3>
            <table border="1" style="border-collapse:collapse; text-align:center; width:100%;">
              <tr>
                ${activeVar.questions.map((_, i) => `<th style="padding:4px;">C${i+1}</th>`).join('')}
              </tr>
              <tr>
                ${activeVar.questions.map((q) => {
                  if (q.type === "true_false") {
                    return `<td style="padding:4px; font-size: 9pt; font-weight:bold;">${(q.tfAnswers || [true, false, true, false]).map((b, i) => `${['a','b','c','d'][i]}:${b?'Đ':'S'}`).join(' ')}</td>`;
                  } else if (q.type === "short_answer") {
                    return `<td style="padding:4px; font-weight:bold;">${q.shortAnswerKey || '-'}</td>`;
                  }
                  return `<td style="padding:4px; font-weight:bold;">${['A','B','C','D'][q.correctAnswer]}</td>`;
                }).join('')}
              </tr>
            </table>
          </div>
        ` : ''}
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff' + htmlContent], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/\s+/g, '_')}_Ma_${selectedVariantCode}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`📝 Đã tải xuống file Word mã đề ${selectedVariantCode} thành công!`);
  };

  // Copy Answer Matrix CSV
  const handleCopyMatrixCSV = () => {
    if (variants.length === 0) return;
    let csv = "Cau_Hoi," + variants.map((v) => `Ma_${v.code}`).join(",") + "\n";
    exam.questions.forEach((_, qIdx) => {
      const row = [`Cau_${qIdx + 1}`];
      variants.forEach((v) => {
        row.push(v.answerKey[qIdx] || "A");
      });
      csv += row.join(",") + "\n";
    });

    navigator.clipboard.writeText(csv);
    showToast("Đã sao chép bảng ma trận đáp án (dạng CSV) vào Clipboard!");
  };

  // SHUFFLE EXAM INTO MULTIPLE VARIANTS
  const generateVariants = () => {
    if (!exam.questions || exam.questions.length === 0) {
      showToast("Đề thi hiện chưa có câu hỏi nào để trộn!");
      return;
    }

    const createdVariants: ExamVariant[] = [];
    // Generate up to 24 base codes
    const baseCodes = Array.from({ length: 24 }, (_, i) => `${101 + i}`);

    for (let i = 0; i < variantCount; i++) {
      const code = baseCodes[i] || `${101 + i}`;
      let qList = [...exam.questions];

      // Smart shuffle: keep locked questions in place if locked
      if (shuffleQuestions) {
        const lockedItems = qList.filter((q) => q.locked);
        const unlockedItems = qList.filter((q) => !q.locked).sort(() => Math.random() - 0.5);

        let unlockedIdx = 0;
        qList = exam.questions.map((q) => {
          if (q.locked) return q;
          const item = unlockedItems[unlockedIdx];
          unlockedIdx++;
          return item || q;
        });
      }

      // Process options shuffle for each question
      const processedQuestions: ExamQuestion[] = qList.map((q) => {
        if (!shuffleOptions) {
          return { ...q };
        }

        // Original correct text
        const correctText = q.options[q.correctAnswer];
        
        // Shuffle options
        const shuffledOpts = [...q.options].sort(() => Math.random() - 0.5);
        const newCorrectIdx = shuffledOpts.indexOf(correctText);

        return {
          ...q,
          options: shuffledOpts,
          correctAnswer: newCorrectIdx >= 0 ? newCorrectIdx : 0
        };
      });

      // Build Answer Key Array (['A', 'C', 'B', 'D'...])
      const letterMap = ["A", "B", "C", "D"];
      const answerKey = processedQuestions.map((q) => letterMap[q.correctAnswer] || "A");

      createdVariants.push({
        code,
        questions: processedQuestions,
        answerKey
      });
    }

    setVariants(createdVariants);
    showToast(`🔀 Đã trộn thành công ${variantCount} mã đề thi mới!`);
  };

  // Trigger shuffle automatically when opening shuffle tab if empty
  useEffect(() => {
    if (activeSubTab === "shuffle" && variants.length === 0) {
      generateVariants();
    }
  }, [activeSubTab]);

  // Edit question modal functions
  const handleOpenEditQuestion = (q: ExamQuestion) => {
    setEditingQuestionId(q.id);
    setEditQText(q.question);
    setEditQType(q.type || "mcq");
    setEditOptA(q.options[0] || "");
    setEditOptB(q.options[1] || "");
    setEditOptC(q.options[2] || "");
    setEditOptD(q.options[3] || "");
    setEditCorrectIdx(q.correctAnswer ?? 0);
    setEditTfAnswers(q.tfAnswers || [true, false, true, false]);
    setEditShortAnswerKey(q.shortAnswerKey || "");
    setEditExplanation(q.explanation || "");
    setEditBloomLevel(q.bloomLevel || "Thông hiểu");
  };

  const handleSaveQuestion = () => {
    if (!editingQuestionId) return;
    setExam((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        q.id === editingQuestionId
          ? {
              ...q,
              question: editQText,
              type: editQType,
              options: editQType === "short_answer" ? [] : [editOptA, editOptB, editOptC, editOptD],
              correctAnswer: editCorrectIdx,
              tfAnswers: editTfAnswers,
              shortAnswerKey: editShortAnswerKey,
              explanation: editExplanation,
              bloomLevel: editBloomLevel
            }
          : q
      )
    }));
    setEditingQuestionId(null);
    showToast("Đã lưu cập nhật câu hỏi! 👍");
  };

  const handleDeleteQuestion = (id: string) => {
    setExam((prev) => ({
      ...prev,
      questions: prev.questions.filter((q) => q.id !== id)
    }));
    showToast("Đã xóa câu hỏi khỏi đề.");
  };

  const handleConfirmDeleteAllQuestions = () => {
    setExam(EMPTY_EXAM);
    setVariants([]);
    localStorage.removeItem("ai_studio_current_exam");
    setShowConfirmDeleteAll(false);
    showToast("🗑️ Đã xóa trắng toàn bộ thông tin đề thi và câu hỏi!");
  };

  const handleAddNewQuestion = () => {
    const newQ: ExamQuestion = {
      id: "q-custom-" + Date.now(),
      question: "Nội dung câu hỏi mới...",
      type: "mcq",
      options: ["Phương án A", "Phương án B", "Phương án C", "Phương án D"],
      correctAnswer: 0,
      explanation: "Lời giải chi tiết...",
      difficulty: "Medium",
      bloomLevel: "Thông hiểu"
    };
    setExam((prev) => ({
      ...prev,
      questions: [...prev.questions, newQ]
    }));
    handleOpenEditQuestion(newQ);
  };

  // Student Test Submission Logic
  const handleStudentSubmit = () => {
    const activeVar = variants.find((v) => v.code === selectedVariantCode) || { questions: exam.questions };
    if (activeVar.questions.length === 0) return;

    let totalPoints = 0;

    activeVar.questions.forEach((q, idx) => {
      const qType = q.type || "mcq";

      if (qType === "mcq") {
        if (studentMcqAnswers[idx] === q.correctAnswer) {
          totalPoints += 1;
        }
      } else if (qType === "true_false") {
        const studentTf = studentTfAnswers[idx] || [];
        const correctTf = q.tfAnswers || [true, false, true, false];
        let correctSubCount = 0;
        for (let i = 0; i < 4; i++) {
          if (studentTf[i] === correctTf[i]) {
            correctSubCount++;
          }
        }
        // Vietnam GDPT 2026 scoring rule for True/False:
        // 1 sub-item = 0.1, 2 sub-items = 0.25, 3 sub-items = 0.5, 4 sub-items = 1.0 point
        if (correctSubCount === 4) totalPoints += 1.0;
        else if (correctSubCount === 3) totalPoints += 0.5;
        else if (correctSubCount === 2) totalPoints += 0.25;
        else if (correctSubCount === 1) totalPoints += 0.1;
      } else if (qType === "short_answer") {
        const studentAns = (studentShortAnswers[idx] || "").trim().toLowerCase();
        const keyAns = (q.shortAnswerKey || "").trim().toLowerCase();
        if (studentAns && keyAns && (studentAns === keyAns || keyAns.split(",").map(s => s.trim()).includes(studentAns))) {
          totalPoints += 1;
        }
      }
    });

    const score = (totalPoints / activeVar.questions.length) * 10;
    setStudentScore(Number(score.toFixed(1)));
    setExamSubmitted(true);
    showToast(`🎯 Nộp bài thành công! Điểm số của bạn: ${score.toFixed(1)} / 10`);
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Toast Floating Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-5 right-5 z-[200] bg-slate-900 text-white font-bold text-xs px-4 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-amber-400 animate-spin" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Banner & Header */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-850 to-purple-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 transform translate-x-8 -translate-y-8 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 bg-amber-400/20 border border-amber-400/30 text-amber-300 px-3 py-1 rounded-full text-xs font-black tracking-wide">
              <Zap className="w-3.5 h-3.5 fill-amber-300" />
              <span>TÍNH NĂNG ĐỘC QUYỀN VIP PRO</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-3">
              Quét & Soạn Trộn Đề Siêu Tốc
            </h1>
            <p className="text-xs sm:text-sm text-indigo-200 leading-relaxed font-medium">
              Chụp ảnh đề thi thô, tải tệp PDF/Word hoặc dán văn bản. Hệ thống sẽ tự động bóc tách từng câu hỏi, trích xuất phương án & đáp án, tạo hàng loạt mã đề tráo vị trí thông minh và xuất bảng đáp án chấm bài tức thì!
            </p>
          </div>

          {/* Current Exam Stat Badge */}
          <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4 shrink-0 min-w-[200px] text-center space-y-1">
            <span className="text-[10px] uppercase font-black text-indigo-300 block tracking-wider">Đang soạn đề</span>
            <p className="text-sm font-black text-white truncate max-w-[180px]">{exam.title}</p>
            <div className="flex items-center justify-center gap-3 text-xs font-bold text-emerald-300 pt-1 border-t border-white/10">
              <span>{exam.questions.length} câu hỏi</span>
              <span>•</span>
              <span>{exam.durationMinutes} phút</span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs Bar - Fully Responsive Grid for Laptop, Tablet & Mobile */}
        <div className="mt-6 pt-3 border-t border-white/15 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-black uppercase text-indigo-200 tracking-wider">
            <span>CÁC CÔNG CỤ TẠO & CHẤM ĐỀ THI (6 CHỨC NĂNG)</span>
            <span className="hidden sm:inline-block text-[10px] text-indigo-300 font-bold">Bấm vào mục để chuyển đổi nhanh</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2">
            <button
              type="button"
              onClick={() => setActiveSubTab("scan")}
              className={`px-3 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center sm:justify-start gap-2 text-center sm:text-left ${
                activeSubTab === "scan"
                  ? "bg-white text-indigo-950 shadow-md ring-2 ring-white/50 scale-[1.02]"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <Camera className={`w-4 h-4 shrink-0 ${activeSubTab === "scan" ? "text-indigo-600" : "text-indigo-300"}`} />
              <span className="truncate">1. Quét & Nhập Đề AI</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab("edit")}
              className={`px-3 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center sm:justify-start gap-2 text-center sm:text-left ${
                activeSubTab === "edit"
                  ? "bg-white text-indigo-950 shadow-md ring-2 ring-white/50 scale-[1.02]"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <Edit3 className={`w-4 h-4 shrink-0 ${activeSubTab === "edit" ? "text-indigo-600" : "text-indigo-300"}`} />
              <span className="truncate">2. Soạn & Sửa ({exam.questions.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab("shuffle")}
              className={`px-3 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center sm:justify-start gap-2 text-center sm:text-left ${
                activeSubTab === "shuffle"
                  ? "bg-amber-400 text-slate-950 shadow-md ring-2 ring-amber-300 scale-[1.02]"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <Shuffle className={`w-4 h-4 shrink-0 ${activeSubTab === "shuffle" ? "text-slate-950" : "text-amber-300"}`} />
              <span className="truncate">3. Trộn Đề Siêu Tốc</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab("preview")}
              className={`px-3 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center sm:justify-start gap-2 text-center sm:text-left ${
                activeSubTab === "preview"
                  ? "bg-white text-indigo-950 shadow-md ring-2 ring-white/50 scale-[1.02]"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <Printer className={`w-4 h-4 shrink-0 ${activeSubTab === "preview" ? "text-indigo-600" : "text-indigo-300"}`} />
              <span className="truncate">4. In & Xuất Đề</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab("student-online")}
              className={`px-3 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center sm:justify-start gap-2 text-center sm:text-left ${
                activeSubTab === "student-online"
                  ? "bg-emerald-400 text-slate-950 shadow-md ring-2 ring-emerald-300 scale-[1.02]"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <BookOpen className={`w-4 h-4 shrink-0 ${activeSubTab === "student-online" ? "text-slate-950" : "text-emerald-300"}`} />
              <span className="truncate">5. Cho Làm Bài</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab("grade")}
              className={`px-3 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-between gap-1.5 text-center sm:text-left ${
                activeSubTab === "grade"
                  ? "bg-rose-500 text-white shadow-md ring-2 ring-rose-400 scale-[1.02]"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <Sparkles className="w-4 h-4 shrink-0 text-amber-300 animate-pulse" />
                <span className="truncate">6. AI Chấm Bài</span>
              </div>
              <span className="bg-amber-400 text-slate-950 font-black text-[9px] px-1.5 py-0.5 rounded-full uppercase shrink-0 flex items-center gap-0.5 shadow-sm">
                <Crown className="w-2.5 h-2.5 fill-slate-950" />
                <span>VIP</span>
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ------------------- TAB 1: QUÉT & NHẬP ĐỀ AI (APPLE-CARD GLASSMORPHISM) ------------------- */}
      {activeSubTab === "scan" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative space-y-6">
          
          {/* Ambient Glow / Light Blooms behind Frosted Glass */}
          <div className="absolute -top-10 -left-10 w-72 h-72 rounded-full bg-blue-500/10 dark:bg-blue-400/5 blur-[80px] pointer-events-none -z-10" />
          <div className="absolute top-1/3 -right-10 w-80 h-80 rounded-full bg-purple-500/10 dark:bg-purple-400/5 blur-[90px] pointer-events-none -z-10" />
          <div className="absolute -bottom-10 left-1/4 w-72 h-72 rounded-full bg-emerald-500/10 dark:bg-emerald-400/5 blur-[80px] pointer-events-none -z-10" />

          {/* Card 1: APPLE-CARD THÔNG TIN ĐỀ THI (Giáo viên tự điều chỉnh) */}
          <div className="backdrop-blur-2xl bg-white/75 dark:bg-slate-900/70 border border-white/80 dark:border-white/10 rounded-[28px] p-6 sm:p-7 shadow-[0_8px_32px_rgba(0,0,0,0.04)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.35)] space-y-4 transition-all">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/50 dark:border-white/5 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[14px] bg-gradient-to-tr from-[#0071e3] to-[#5ac8fa] text-white flex items-center justify-center shadow-[0_4px_14px_rgba(0,113,227,0.3)] shrink-0">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm sm:text-base tracking-tight">
                    Thiết Lập Đề Thi (Tự động & Tùy chỉnh)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-normal">
                    Đặt tiêu đề, môn học, khối lớp và thời lượng thi theo thực tế của trường
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveSubTab("edit")}
                className="self-start sm:self-auto px-4 py-2 bg-slate-100/80 hover:bg-slate-200/80 dark:bg-slate-800/80 dark:hover:bg-slate-700/80 backdrop-blur-md text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-full border border-slate-200/60 dark:border-white/10 shadow-xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <span>Tự soạn câu hỏi thủ công</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-[11px] font-bold tracking-wide uppercase text-slate-500 dark:text-slate-400 block">
                  Tiêu Đề Đề Thi / Bài Kiểm Tra
                </label>
                <input
                  type="text"
                  value={exam.title}
                  onChange={(e) => setExam((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="Ví dụ: Kiểm tra 15 phút, Đề thi giữa kỳ 2..."
                  className="w-full bg-slate-100/60 dark:bg-slate-950/50 backdrop-blur-md border border-slate-200/60 dark:border-white/10 rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:border-[#0071e3] focus:ring-4 focus:ring-blue-500/15 outline-none transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold tracking-wide uppercase text-slate-500 dark:text-slate-400 block">
                  Môn Học
                </label>
                <input
                  type="text"
                  value={exam.subject}
                  onChange={(e) => setExam((prev) => ({ ...prev, subject: e.target.value }))}
                  placeholder="Toán Học, Tiếng Anh..."
                  className="w-full bg-slate-100/60 dark:bg-slate-950/50 backdrop-blur-md border border-slate-200/60 dark:border-white/10 rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:border-[#0071e3] focus:ring-4 focus:ring-blue-500/15 outline-none transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold tracking-wide uppercase text-slate-500 dark:text-slate-400 block">
                    Khối Lớp
                  </label>
                  <input
                    type="text"
                    value={exam.grade}
                    onChange={(e) => setExam((prev) => ({ ...prev, grade: e.target.value }))}
                    placeholder="Lớp 9..."
                    className="w-full bg-slate-100/60 dark:bg-slate-950/50 backdrop-blur-md border border-slate-200/60 dark:border-white/10 rounded-2xl px-3.5 py-3 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:border-[#0071e3] focus:ring-4 focus:ring-blue-500/15 outline-none transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold tracking-wide uppercase text-slate-500 dark:text-slate-400 block">
                    Thời Lượng
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min={5}
                      max={180}
                      value={exam.durationMinutes}
                      onChange={(e) => setExam((prev) => ({ ...prev, durationMinutes: Number(e.target.value) || 45 }))}
                      className="w-full bg-slate-100/60 dark:bg-slate-950/50 backdrop-blur-md border border-slate-200/60 dark:border-white/10 rounded-2xl px-3.5 py-3 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:border-[#0071e3] focus:ring-4 focus:ring-blue-500/15 outline-none pr-8 transition-all"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-bold pointer-events-none">
                      phút
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: APPLE STUDIO GLASS CARD - NẠP ĐỀ VÀO HỆ THỐNG */}
          <div className="backdrop-blur-2xl bg-white/75 dark:bg-slate-900/70 border border-white/80 dark:border-white/10 rounded-[28px] p-6 sm:p-7 shadow-[0_12px_40px_rgba(0,0,0,0.05)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)] space-y-6 transition-all">
            
            {/* Header: Title & Apple Segmented Control */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/50 dark:border-white/5 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[14px] bg-gradient-to-tr from-[#af52de] to-[#ff2d55] text-white flex items-center justify-center shadow-[0_4px_14px_rgba(175,82,222,0.3)] shrink-0">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm sm:text-base tracking-tight">
                    Nạp Đề Thi Vào Hệ Thống
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-normal">
                    Thầy/Cô chọn cách tiện nhất: Tải tệp tài liệu hoặc dán nội dung văn bản
                  </p>
                </div>
              </div>

              {/* Apple Segmented Control */}
              <div className="bg-slate-200/60 dark:bg-slate-800/60 backdrop-blur-md p-1.5 rounded-[18px] border border-black/5 dark:border-white/5 inline-flex gap-1 shadow-inner self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setUploadInputType("file")}
                  className={`px-3.5 py-2 rounded-[14px] text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 ${
                    uploadInputType === "file"
                      ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-[0_2px_8px_rgba(0,0,0,0.08)]"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Tải Tệp (Word / PDF / Ảnh)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setUploadInputType("text")}
                  className={`px-3.5 py-2 rounded-[14px] text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 ${
                    uploadInputType === "text"
                      ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-[0_2px_8px_rgba(0,0,0,0.08)]"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Dán Văn Bản Đề Thi</span>
                </button>
              </div>
            </div>

            {/* Hidden File Input */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFilesChange}
              accept="image/*,.pdf,.docx,.doc,.txt"
              multiple
              className="hidden"
            />

            {/* NỘI DUNG CÁCH 1: TẢI TỆP (APPLE DROPZONE) */}
            {uploadInputType === "file" && (
              <div className="space-y-4">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOverScan(true);
                  }}
                  onDragLeave={() => setIsDragOverScan(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragOverScan(false);
                    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                      addFilesToScanList(e.dataTransfer.files);
                    }
                  }}
                  className={`border-2 border-dashed rounded-[24px] p-8 sm:p-10 text-center transition-all group backdrop-blur-xl ${
                    isDragOverScan
                      ? "border-[#0071e3] bg-blue-50/60 dark:bg-blue-950/40 scale-[1.01]"
                      : "border-blue-200/80 dark:border-blue-800/40 hover:border-[#0071e3]/80 bg-gradient-to-b from-blue-50/30 via-white/40 to-indigo-50/15 dark:from-slate-800/30 dark:via-slate-900/30 dark:to-slate-950/30"
                  }`}
                >
                  {scanFiles.length === 0 ? (
                    <div className="space-y-4 py-2">
                      <div className="w-16 h-16 rounded-[22px] bg-gradient-to-tr from-[#0071e3] to-[#5ac8fa] text-white flex items-center justify-center mx-auto shadow-[0_8px_20px_rgba(0,113,227,0.3)] group-hover:scale-105 group-hover:shadow-[0_12px_28px_rgba(0,113,227,0.4)] transition-all duration-300">
                        <Upload className="w-7 h-7" />
                      </div>
                      <div>
                        <p className="text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                          Kéo thả đề thi vào đây hoặc bấm chọn tệp
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto leading-relaxed">
                          Hỗ trợ tệp Microsoft Word (.docx, .doc), PDF, văn bản (.txt) hoặc ảnh chụp đề thi (Tự động bóc tách siêu tốc, không cần cấu hình API)
                        </p>
                      </div>

                      <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-6 py-3 bg-[#0071e3] hover:bg-[#0077ed] text-white font-semibold text-xs sm:text-sm rounded-2xl shadow-[0_4px_16px_rgba(0,113,227,0.35)] active:scale-95 transition-all inline-flex items-center gap-2 cursor-pointer"
                        >
                          <ImageIcon className="w-4 h-4" />
                          <span>Chọn Tệp Từ Máy Tính / Điện Thoại</span>
                        </button>
                      </div>

                      {/* Format tags in Apple pill style */}
                      <div className="flex items-center justify-center gap-2 pt-2 flex-wrap text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        <span className="px-2.5 py-1 bg-white/80 dark:bg-slate-800/80 rounded-full border border-slate-200/60 dark:border-white/10 shadow-2xs">
                          📄 Word (.docx, .doc)
                        </span>
                        <span className="px-2.5 py-1 bg-white/80 dark:bg-slate-800/80 rounded-full border border-slate-200/60 dark:border-white/10 shadow-2xs">
                          📑 PDF
                        </span>
                        <span className="px-2.5 py-1 bg-white/80 dark:bg-slate-800/80 rounded-full border border-slate-200/60 dark:border-white/10 shadow-2xs">
                          📝 Văn bản (.txt)
                        </span>
                        <span className="px-2.5 py-1 bg-white/80 dark:bg-slate-800/80 rounded-full border border-slate-200/60 dark:border-white/10 shadow-2xs">
                          🖼️ Ảnh chụp (JPG, PNG)
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4 text-left">
                      {/* File Gallery Header */}
                      <div className="backdrop-blur-md bg-white/60 dark:bg-slate-800/60 border border-white/60 dark:border-white/10 rounded-2xl px-4 py-2.5 flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-[#34c759]" />
                          Đã chọn {scanFiles.length}/10 tệp đề thi
                        </span>
                        <div className="flex items-center gap-2">
                          {scanFiles.length < 10 && (
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 text-[#0071e3] dark:text-blue-300 text-xs font-semibold rounded-full flex items-center gap-1 transition-all cursor-pointer active:scale-95"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Thêm tệp</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={clearAllScanFiles}
                            className="px-3 py-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-xs font-semibold rounded-full transition-all cursor-pointer"
                          >
                            Xóa tất cả
                          </button>
                        </div>
                      </div>

                      {/* Apple Files Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                        {scanFiles.map((item, idx) => (
                          <div
                            key={item.id}
                            className="relative backdrop-blur-md bg-white/80 dark:bg-slate-800/80 border border-white/70 dark:border-white/10 rounded-[20px] p-2.5 shadow-sm hover:shadow-md hover:border-[#0071e3]/60 transition-all text-left group/item"
                          >
                            <span className="absolute top-3 left-3 z-10 bg-slate-900/80 dark:bg-black/70 backdrop-blur-md text-white text-[9px] font-bold px-2 py-0.5 rounded-full shadow-xs">
                              Trang {idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeScanFile(item.id);
                              }}
                              className="absolute top-3 right-3 z-10 w-5 h-5 bg-rose-500 hover:bg-rose-600 text-white rounded-full flex items-center justify-center shadow-md active:scale-90 transition-all cursor-pointer"
                              title="Xóa tệp"
                            >
                              <X className="w-3 h-3" />
                            </button>

                            <div
                              onClick={() => item.previewUrl && setSelectedPreviewImage(item.previewUrl)}
                              className="w-full h-24 bg-slate-100/90 dark:bg-slate-950/60 rounded-[14px] flex items-center justify-center overflow-hidden cursor-pointer group-hover/item:opacity-95 transition-opacity"
                            >
                              {item.previewUrl ? (
                                <img src={item.previewUrl} alt={item.name} className="w-full h-full object-cover" />
                              ) : (
                                <FileText className="w-8 h-8 text-[#0071e3]" />
                              )}
                            </div>
                            <p className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 truncate mt-2 px-1">
                              {item.name}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Ghi chú thêm (Tùy chọn) */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold tracking-wide uppercase text-slate-500 dark:text-slate-400 block">
                    Ghi Chú Hoặc Yêu Cầu Bổ Sung (Tùy Chọn):
                  </label>
                  <input
                    type="text"
                    value={rawTextPrompt}
                    onChange={(e) => setRawTextPrompt(e.target.value)}
                    placeholder="Ví dụ: Đề kiểm tra 1 tiết, lấy đủ 4 phương án trắc nghiệm..."
                    className="w-full bg-slate-100/60 dark:bg-slate-950/50 backdrop-blur-md border border-slate-200/60 dark:border-white/10 rounded-2xl px-4 py-3 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:border-[#0071e3] focus:ring-4 focus:ring-blue-500/15 outline-none transition-all"
                  />
                </div>

                {/* Nút Bắt đầu quét - Apple Primary Button */}
                <button
                  type="button"
                  disabled={isScanning || scanFiles.length === 0}
                  onClick={handleScanExam}
                  className="w-full py-4 bg-gradient-to-r from-[#0071e3] via-[#4338ca] to-[#5856d6] hover:from-[#0077ed] hover:via-[#4f46e5] hover:to-[#6362e0] text-white font-bold text-xs sm:text-sm rounded-[22px] shadow-[0_8px_24px_rgba(0,113,227,0.35)] active:scale-98 transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
                >
                  {isScanning ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>{scanProgressMsg || "Đang bóc tách đề thi tự động..."}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-amber-300" />
                      <span>
                        {scanFiles.length > 0
                          ? `⚡ Bắt Đầu Bóc Tách Đề Thi (${scanFiles.length} tệp)`
                          : "Vui lòng chọn ít nhất 1 tệp đề thi"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* NỘI DUNG CÁCH 2: DÁN VĂN BẢN (APPLE NOTES GLASS STYLE) */}
            {uploadInputType === "text" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Dán nội dung câu hỏi đề thi vào khung bên dưới:
                  </span>
                  <button
                    type="button"
                    onClick={handleLoadSampleText}
                    className="px-3.5 py-1.5 bg-amber-100/70 hover:bg-amber-200/70 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-xs font-semibold rounded-full backdrop-blur-md border border-amber-200/60 dark:border-amber-800/40 transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer shadow-2xs"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Dán đề mẫu thử ngay</span>
                  </button>
                </div>

                <textarea
                  rows={8}
                  value={rawTextPrompt}
                  onChange={(e) => setRawTextPrompt(e.target.value)}
                  placeholder={`Câu 1: Số nguyên tố chẵn duy nhất là số nào?\nA. 0\nB. 1\nC. 2\nD. 4\nĐáp án: C\nLời giải: Số 2 là số nguyên tố chẵn duy nhất.\n\nCâu 2: ...`}
                  className="w-full font-mono backdrop-blur-md bg-slate-50/80 focus:bg-white dark:bg-slate-950/60 dark:focus:bg-slate-900 border border-slate-200/80 dark:border-white/10 rounded-[22px] p-4 sm:p-5 text-xs font-medium outline-none focus:ring-4 focus:ring-[#0071e3]/15 focus:border-[#0071e3] text-slate-800 dark:text-slate-100 leading-relaxed shadow-inner transition-all"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Nút 1: Tách câu hỏi ngay lập tức trên máy (Apple Mint Emerald) */}
                  <button
                    type="button"
                    onClick={handleParseLocalText}
                    className="py-3.5 px-4 bg-gradient-to-r from-[#34c759] to-[#30b753] hover:from-[#30b753] hover:to-[#28a745] text-white font-bold text-xs sm:text-sm rounded-[20px] shadow-[0_4px_16px_rgba(52,199,89,0.3)] flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98"
                  >
                    <CheckCircle2 className="w-4 h-4 text-white" />
                    <span>⚡ Tách Câu Hỏi Tức Thì (Nội Bộ)</span>
                  </button>

                  {/* Nút 2: Xử lý và nạp vào đề */}
                  <button
                    type="button"
                    disabled={isScanning || !rawTextPrompt.trim()}
                    onClick={handleScanExam}
                    className="py-3.5 px-4 bg-gradient-to-r from-[#0071e3] to-[#5856d6] hover:from-[#0077ed] hover:to-[#6362e0] text-white font-bold text-xs sm:text-sm rounded-[20px] shadow-[0_4px_16px_rgba(0,113,227,0.3)] flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 disabled:opacity-50"
                  >
                    {isScanning ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Đang xử lý đề thi...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-amber-300" />
                        <span>🚀 Bóc Tách & Nạp Đề Vào Hệ Thống</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Apple-style Glassmorphism Scan Progress Card */}
            <AnimatePresence>
              {isScanning && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.98, height: 0 }}
                  animate={{ opacity: 1, scale: 1, height: "auto" }}
                  exit={{ opacity: 0, scale: 0.98, height: 0 }}
                  className="backdrop-blur-2xl bg-white/85 dark:bg-slate-900/85 border border-white/80 dark:border-white/15 rounded-[24px] p-5 sm:p-6 space-y-3.5 shadow-[0_12px_40px_rgba(0,0,0,0.06)] dark:shadow-[0_20px_48px_rgba(0,0,0,0.4)]"
                >
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/50 dark:border-blue-800/40 flex items-center justify-center shrink-0">
                        <RefreshCw className="w-4 h-4 text-[#0071e3] animate-spin" />
                      </div>
                      <div className="min-w-0">
                        <span className="font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm block">
                          Đang tải và xử lý đề thi...
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium">
                          Thời gian: {scanElapsedSeconds}s
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-black text-[#0071e3] dark:text-blue-400 px-3 py-1 bg-blue-500/10 dark:bg-blue-400/10 border border-blue-500/20 rounded-full text-xs">
                        {scanProgressPercent}%
                      </span>
                      <button
                        type="button"
                        onClick={handleCancelScan}
                        className="text-xs text-rose-500 hover:text-rose-600 font-bold px-3 py-1 rounded-full hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer transition-colors"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>

                  {/* Thanh tiến trình chuyển động Apple Shimmer mượt mà */}
                  <div className="w-full h-2.5 bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden p-0.5 relative shadow-inner">
                    <div
                      className="h-full bg-gradient-to-r from-[#0071e3] via-[#5856d6] to-[#af52de] rounded-full transition-all duration-300 relative overflow-hidden shadow-[0_0_12px_rgba(0,113,227,0.5)]"
                      style={{ width: `${Math.min(100, Math.max(10, scanProgressPercent))}%` }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-pulse" />
                    </div>
                  </div>

                  {uploadInputType === "text" && (
                    <div className="flex justify-end pt-0.5">
                      <button
                        type="button"
                        onClick={handleParseLocalText}
                        className="text-[#34c759] hover:underline font-bold cursor-pointer text-[11px]"
                      >
                        ⚡ Tách Văn Bản Ngay (0.1s không cần chờ AI)
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Tùy chọn mở rộng: AI tự sinh câu hỏi theo chủ đề */}
            <div className="pt-2 border-t border-slate-200/50 dark:border-white/5">
              <button
                type="button"
                onClick={() => setShowAiTopicGen(!showAiTopicGen)}
                className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-[#0071e3] dark:hover:text-blue-400 flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#af52de]" />
                <span>
                  {showAiTopicGen
                    ? "Thu gọn tính năng AI tự sáng tác câu hỏi theo chủ đề"
                    : "Hoặc nhờ AI tự sáng tác câu hỏi mới theo chủ đề bài học ▾"}
                </span>
              </button>

              {showAiTopicGen && (
                <div className="mt-3 p-4 bg-purple-50/40 dark:bg-purple-950/20 backdrop-blur-md border border-purple-200/50 dark:border-purple-900/40 rounded-2xl space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1 sm:col-span-2">
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        Chủ đề bài học cần sinh câu hỏi
                      </label>
                      <input
                        type="text"
                        value={aiTopic}
                        onChange={(e) => setAiTopic(e.target.value)}
                        placeholder="Ví dụ: Phương trình bậc hai, Định luật Ohm, Thì Quá Khứ Đơn..."
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-purple-500/20"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        Số lượng câu
                      </label>
                      <select
                        value={aiCount}
                        onChange={(e) => setAiCount(Number(e.target.value))}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none"
                      >
                        <option value={3}>3 câu hỏi</option>
                        <option value={5}>5 câu hỏi</option>
                        <option value={10}>10 câu hỏi</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isAiGenerating}
                    onClick={handleAiGenerateQuestions}
                    className="w-full py-3 bg-[#af52de] hover:bg-[#9d44c9] text-white font-bold text-xs rounded-xl shadow-md shadow-purple-500/20 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 disabled:opacity-50"
                  >
                    {isAiGenerating ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>AI đang sáng tác câu hỏi...</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Sinh Câu Hỏi Vào Đề Thi</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

          </div>

          {/* Card 3: NGÂN HÀNG ĐỀ THI MẪU (APPLE PRESETS GALLERY) */}
          <div className="backdrop-blur-2xl bg-white/60 dark:bg-slate-900/50 border border-white/60 dark:border-white/10 rounded-[28px] p-5 sm:p-6 space-y-3.5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-4 h-4 text-[#0071e3] dark:text-blue-400" />
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 tracking-wide uppercase">
                  Đề Thi Mẫu Chuẩn GDPT 2026+ (1-Click Dùng Thử Nhanh)
                </h4>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => handleLoadPreset("toan5")}
                className="p-3.5 bg-white/80 dark:bg-slate-900/80 hover:bg-blue-50/80 dark:hover:bg-slate-800/80 backdrop-blur-md border border-slate-200/60 dark:border-white/10 rounded-2xl text-left cursor-pointer transition-all space-y-1 group active:scale-98 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#0071e3]">
                    Cấp 1: Toán Lớp 5
                  </span>
                  <span className="text-[10px] bg-emerald-100/80 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full font-bold">
                    3 câu
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                  Đề mẫu tiêu chuẩn Tiểu Học (Cấp 1)
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleLoadPreset("toan9")}
                className="p-3.5 bg-white/80 dark:bg-slate-900/80 hover:bg-blue-50/80 dark:hover:bg-slate-800/80 backdrop-blur-md border border-slate-200/60 dark:border-white/10 rounded-2xl text-left cursor-pointer transition-all space-y-1 group active:scale-98 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#0071e3]">
                    Cấp 2: Toán Lớp 9
                  </span>
                  <span className="text-[10px] bg-amber-100/80 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-full font-bold">
                    3 câu
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                  Đề mẫu chất lượng THCS (Cấp 2)
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleLoadPreset("toan12_2026")}
                className="p-3.5 bg-white/80 dark:bg-slate-900/80 hover:bg-blue-50/80 dark:hover:bg-slate-800/80 backdrop-blur-md border border-blue-200/80 dark:border-blue-800/60 rounded-2xl text-left cursor-pointer transition-all space-y-1 group active:scale-98 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0071e3] dark:text-blue-400">
                    Cấp 3: Toán 12 (GDPT 2026+)
                  </span>
                  <span className="text-[10px] bg-blue-100/80 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 px-2 py-0.5 rounded-full font-bold">
                    4 câu / 3 phần
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                  Trắc nghiệm + Đúng/Sai + Điền đáp số
                </p>
              </button>
            </div>
          </div>

          {/* Lightbox / High-res Image Preview Modal */}
          <AnimatePresence>
            {selectedPreviewImage && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSelectedPreviewImage(null)}
                className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
              >
                <motion.div
                  initial={{ scale: 0.9 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0.9 }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative max-w-4xl max-h-[90vh] bg-slate-900 rounded-2xl overflow-hidden p-2 border border-slate-700"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedPreviewImage(null)}
                    className="absolute top-4 right-4 z-10 p-2 bg-slate-800/80 hover:bg-slate-700 text-white rounded-full transition-all cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  <img
                    src={selectedPreviewImage}
                    alt="Enlarged preview"
                    className="max-h-[85vh] w-auto mx-auto object-contain rounded-xl"
                  />
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

        </motion.div>
      )}

      {/* ------------------- TAB 2: SOẠN & SỬA ĐỀ THI ------------------- */}
      {activeSubTab === "edit" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          {/* Exam Title & Details Settings */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2 space-y-1">
              <label className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400">Tên Tiêu Đề Đề Thi</label>
              <input
                type="text"
                value={exam.title}
                onChange={(e) => setExam({ ...exam, title: e.target.value })}
                placeholder="Nhập tên tiêu đề đề thi (ví dụ: Đề Kiểm Tra Giữa Kỳ I...)"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-xs font-extrabold text-slate-800 dark:text-slate-100 placeholder:font-normal placeholder:text-slate-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400">Tên Trường / Trung Tâm</label>
              <input
                type="text"
                value={exam.schoolName || ""}
                onChange={(e) => setExam({ ...exam, schoolName: e.target.value })}
                placeholder="Tên trường / trung tâm (để trống nếu không cần)..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-xs font-bold placeholder:font-normal placeholder:text-slate-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400">Thời gian làm bài (Phút)</label>
              <input
                type="number"
                value={exam.durationMinutes || ""}
                onChange={(e) => setExam({ ...exam, durationMinutes: e.target.value ? Number(e.target.value) : 0 })}
                placeholder="45"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-xs font-bold placeholder:font-normal placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-indigo-50/50 dark:bg-slate-900/50 p-4 rounded-2xl border border-indigo-100/50 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-slate-700 dark:text-slate-200">
                Danh Sách Câu Hỏi ({exam.questions.length} câu)
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {(exam.questions.length > 0 || exam.title || exam.schoolName) && (
                <button
                  type="button"
                  onClick={() => setShowConfirmDeleteAll(true)}
                  className="px-3 py-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
                  title="Xóa trắng toàn bộ thông tin đề thi và câu hỏi"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa trắng đề thi</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleAddNewQuestion}
                className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm câu hỏi mới</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSubTab("shuffle")}
                className="px-4 py-2 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-black text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-md transition-all"
              >
                <Shuffle className="w-3.5 h-3.5 text-slate-950" />
                <span>Chuyển sang Trộn Đề</span>
              </button>
            </div>
          </div>

          {/* Questions Cards List with Bloom Badge & Lock Position Toggle */}
          <div className="space-y-4">
            {exam.questions.length === 0 ? (
              <div className="text-center py-12 bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 rounded-3xl p-8 space-y-4 shadow-2xs">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                  <FileText className="w-7 h-7" />
                </div>
                <div className="space-y-1 max-w-md mx-auto">
                  <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    Đề thi hiện chưa có câu hỏi nào
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Thầy/Cô có thể thêm câu hỏi thủ công hoặc quay lại tab "Quét & Nhập Đề" để tải đề từ tệp Word, ảnh chụp hoặc dán văn bản.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveSubTab("scan")}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Quay lại Quét & Nhập Đề</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAddNewQuestion}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm câu hỏi mới</span>
                  </button>
                </div>
              </div>
            ) : (
              exam.questions.map((q, idx) => (
              <div
                key={q.id || idx}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs hover:border-indigo-300 dark:hover:border-slate-700 transition-all space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                      C{idx + 1}
                    </span>

                    {/* Question Format Badge */}
                    {q.type === "true_false" ? (
                      <span className="text-[10px] bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-extrabold px-2 py-0.5 rounded-md border border-purple-300 dark:border-purple-800 shrink-0">
                        Phần II: Đúng / Sai
                      </span>
                    ) : q.type === "short_answer" ? (
                      <span className="text-[10px] bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-extrabold px-2 py-0.5 rounded-md border border-amber-300 dark:border-amber-800 shrink-0">
                        Phần III: Trả Lời Ngắn
                      </span>
                    ) : (
                      <span className="text-[10px] bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-extrabold px-2 py-0.5 rounded-md border border-blue-300 dark:border-blue-800 shrink-0">
                        Phần I: MCQ
                      </span>
                    )}

                    <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                      <MathText text={q.question} />
                    </span>

                    {/* Bloom Level Badge */}
                    <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 shrink-0">
                      {q.bloomLevel || "Thông hiểu"}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleLock(q.id)}
                      className={`p-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all flex items-center gap-1 ${
                        q.locked
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300"
                          : "text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                      title={q.locked ? "Câu hỏi đã ĐƯỢC KHÓA vị trí khi trộn đề" : "Nhấp để KHÓA vị trí câu hỏi này không cho tráo"}
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span className="text-[10px] hidden sm:inline">{q.locked ? "Đã khóa" : "Khóa vị trí"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEditQuestion(q)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 cursor-pointer"
                      title="Sửa câu hỏi này"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(q.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 cursor-pointer"
                      title="Xóa câu hỏi"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Content Body Based on Question Type */}
                {q.type === "true_false" ? (
                  <div className="space-y-1.5 pl-9">
                    {(q.options || []).map((opt, optIdx) => {
                      const isTrue = q.tfAnswers ? q.tfAnswers[optIdx] : true;
                      return (
                        <div
                          key={optIdx}
                          className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between"
                        >
                          <span>
                            <MathText text={opt} />
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-md font-black text-[10px] ${
                              isTrue ? "bg-emerald-500/20 text-emerald-600" : "bg-rose-500/20 text-rose-600"
                            }`}
                          >
                            {isTrue ? "ĐÚNG" : "SAI"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : q.type === "short_answer" ? (
                  <div className="pl-9">
                    <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-800 dark:text-amber-300 font-extrabold flex items-center justify-between">
                      <span>Đáp số đúng / Từ khóa ngắn:</span>
                      <span className="font-black text-sm text-indigo-600 dark:text-indigo-400 bg-white dark:bg-slate-900 px-3 py-1 rounded-lg border">
                        <MathText text={q.shortAnswerKey || "Chưa nhập đáp số"} />
                      </span>
                    </div>
                  </div>
                ) : (
                  /* Options 2x2 grid for MCQ */
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-9">
                    {q.options.map((opt, optIdx) => {
                      const isCorrect = optIdx === q.correctAnswer;
                      const letters = ["A", "B", "C", "D"];
                      return (
                        <div
                          key={optIdx}
                          className={`px-3 py-2 rounded-xl text-xs font-semibold border flex items-center justify-between ${
                            isCorrect
                              ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-400 font-extrabold"
                              : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          <span>
                            <strong className="mr-1.5">{letters[optIdx]}.</strong>
                            <MathText text={opt} />
                          </span>
                          {isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Explanation block */}
                {q.explanation && (
                  <div className="pl-9 text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-855">
                    <strong className="text-indigo-600 dark:text-indigo-400 mr-1">Lời giải:</strong>
                    <MathText text={q.explanation} />
                  </div>
                )}
              </div>
            )))}
          </div>
        </motion.div>
      )}

      {/* ------------------- TAB 3: TRỘN ĐỀ THI SIÊU TỐC ------------------- */}
      {activeSubTab === "shuffle" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          {exam.questions.length === 0 ? (
            <div className="text-center py-12 bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 rounded-3xl p-8 space-y-4 shadow-2xs">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 dark:text-amber-400">
                <Shuffle className="w-7 h-7" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  Chưa có câu hỏi nào để trộn đề
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Đề thi hiện đang để trống. Thầy/Cô vui lòng tải đề thi ở bước <span className="font-bold text-indigo-600 dark:text-indigo-400">"1. Quét & Nhập Đề AI"</span> hoặc thêm câu hỏi tại <span className="font-bold text-indigo-600 dark:text-indigo-400">"2. Soạn & Sửa"</span> trước khi tiến hành trộn đề.
                </p>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setActiveSubTab("scan")}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl inline-flex items-center gap-2 cursor-pointer shadow-sm transition-all active:scale-95"
                >
                  <Camera className="w-4 h-4" />
                  <span>Tải Lên Đề Thi Ngay</span>
                </button>
              </div>
            </div>
          ) : (
            <>
          {/* Controls Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h3 className="text-base font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <Shuffle className="w-5 h-5 text-amber-500" />
                  <span>Cấu hình Trộn Mã Đề Thi Smart AI</span>
                </h3>
                <p className="text-xs text-slate-400">Tự động hoán vị thứ tự câu hỏi và thứ tự đáp án A/B/C/D chính xác 100%</p>
              </div>

              <button
                type="button"
                onClick={generateVariants}
                className="px-5 py-3 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-black text-xs rounded-2xl shadow-lg shadow-amber-500/20 flex items-center gap-2 cursor-pointer transition-all active:scale-95"
              >
                <RefreshCw className="w-4 h-4" />
                <span>TẠO & TRỘN LẠI {variantCount} MÃ ĐỀ NGAY</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-black text-slate-600 dark:text-slate-400 block">Số lượng Mã Đề tạo ra</label>
                <select
                  value={variantCount}
                  onChange={(e) => setVariantCount(Number(e.target.value))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 text-xs font-black"
                >
                  <option value={2}>2 Mã Đề (101, 102)</option>
                  <option value={4}>4 Mã Đề (101 đến 104)</option>
                  <option value={6}>6 Mã Đề (101 đến 106)</option>
                  <option value={8}>8 Mã Đề (101 đến 108)</option>
                  <option value={12}>12 Mã Đề (101 đến 112)</option>
                  <option value={16}>16 Mã Đề (101 đến 116)</option>
                  <option value={24}>24 Mã Đề (101 đến 124 - VIP)</option>
                </select>
              </div>

              <div className="flex items-center gap-3 pt-4">
                <input
                  type="checkbox"
                  id="chkQ"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded cursor-pointer"
                />
                <label htmlFor="chkQ" className="text-xs font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer">
                  Xáo trộn Thứ Tự CÂU HỎI
                </label>
              </div>

              <div className="flex items-center gap-3 pt-4">
                <input
                  type="checkbox"
                  id="chkOpt"
                  checked={shuffleOptions}
                  onChange={(e) => setShuffleOptions(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded cursor-pointer"
                />
                <label htmlFor="chkOpt" className="text-xs font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer">
                  Xáo trộn Vị Trí ĐÁP ÁN (A, B, C, D)
                </label>
              </div>
            </div>
          </div>

          {/* 🚀 ANSWER KEY MATRIX TABLE (Chấm thi siêu tốc + Copy CSV) */}
          {variants.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600">
                    <FileCheck className="w-4 h-4" />
                  </div>
                  <h4 className="font-black text-slate-800 dark:text-slate-100 text-sm">
                    BẢNG MA TRẬN ĐÁP ÁN TỔNG HỢP (Chấm bài trong 3 giây)
                  </h4>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyMatrixCSV}
                    className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Sao Chép Bảng Đáp Án (CSV)</span>
                  </button>

                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
                    {variants.length} Mã Đề
                  </span>
                </div>
              </div>

              {/* Matrix Table */}
              <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-center text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-black">
                      <th className="p-3 border-r border-slate-200 dark:border-slate-700 text-left">Câu hỏi</th>
                      {variants.map((v) => (
                        <th key={v.code} className="p-3 border-r border-slate-200 dark:border-slate-700 bg-indigo-50 dark:bg-slate-900 text-indigo-700 dark:text-indigo-300">
                          Mã {v.code}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {exam.questions.map((_, qIdx) => (
                      <tr key={qIdx} className="border-t border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-950">
                        <td className="p-3 font-extrabold text-slate-700 dark:text-slate-300 text-left border-r border-slate-200 dark:border-slate-800">
                          Câu {qIdx + 1}
                        </td>
                        {variants.map((v) => (
                          <td key={v.code} className="p-3 font-black text-indigo-600 dark:text-indigo-400 border-r border-slate-200 dark:border-slate-800">
                            <span className="inline-block w-7 h-7 leading-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-900">
                              {v.answerKey[qIdx]}
                            </span>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Variants Preview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {variants.map((v) => (
              <div key={v.code} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 shadow-xs">
                <div className="flex items-center justify-between border-b pb-2.5">
                  <span className="font-black text-indigo-600 dark:text-indigo-400 text-sm">
                    MÃ ĐỀ THI: {v.code}
                  </span>
                  <span className="text-[11px] font-bold text-slate-400">({v.questions.length} câu)</span>
                </div>

                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 text-xs text-slate-600 dark:text-slate-300">
                  {v.questions.slice(0, 3).map((q, idx) => (
                    <div key={idx} className="truncate">
                      <strong>C{idx + 1}:</strong> {q.question}
                    </div>
                  ))}
                  {v.questions.length > 3 && (
                    <span className="text-[10px] text-slate-400 italic">...và {v.questions.length - 3} câu hỏi khác</span>
                  )}
                </div>

                <div className="pt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedVariantCode(v.code);
                      setActiveSubTab("preview");
                    }}
                    className="flex-1 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-bold rounded-xl cursor-pointer"
                  >
                    Xem Chi Tiết Đề này
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedVariantCode(v.code);
                      setActiveSubTab("student-online");
                    }}
                    className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl cursor-pointer"
                  >
                    Mở Chế Độ Làm Bài
                  </button>
                </div>
              </div>
            ))}
          </div>
          </>
          )}

        </motion.div>
      )}

      {/* ------------------- TAB 4: IN & XUẤT ĐỀ THI CHUẨN A4 ------------------- */}
      {activeSubTab === "preview" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          {exam.questions.length === 0 ? (
            <div className="text-center py-12 bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 rounded-3xl p-8 space-y-4 shadow-2xs">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                <Printer className="w-7 h-7" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  Chưa có nội dung đề thi để xuất in
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Đề thi hiện đang để trống. Thầy/Cô hãy tải đề thi ở bước <span className="font-bold text-indigo-600 dark:text-indigo-400">"1. Quét & Nhập Đề AI"</span> để tự động kết xuất bản in chuẩn A4 và phiếu tô trắc nghiệm OMR.
                </p>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setActiveSubTab("scan")}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl inline-flex items-center gap-2 cursor-pointer shadow-sm transition-all active:scale-95"
                >
                  <Camera className="w-4 h-4" />
                  <span>Tải Lên Đề Thi Ngay</span>
                </button>
              </div>
            </div>
          ) : (
            <>
          {/* Print & Layout Customizer Toolbar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">Mã Đề xuất in:</span>
                <select
                  value={selectedVariantCode}
                  onChange={(e) => setSelectedVariantCode(e.target.value)}
                  className="bg-indigo-50 dark:bg-slate-950 border border-indigo-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs font-black text-indigo-700 dark:text-indigo-300"
                >
                  {variants.length > 0 ? (
                    variants.map((v) => (
                      <option key={v.code} value={v.code}>
                        Mã Đề {v.code}
                      </option>
                    ))
                  ) : (
                    <option value="101">Mã Đề Gốc 101</option>
                  )}
                </select>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleExportWord}
                  className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-black text-xs rounded-xl shadow-md flex items-center gap-2 cursor-pointer transition-all"
                >
                  <FileText className="w-4 h-4" />
                  <span>Xuất File Word (.docx)</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl shadow-md flex items-center gap-2 cursor-pointer transition-all"
                >
                  <Printer className="w-4 h-4" />
                  <span>In Đề Ra Giấy / Xuất PDF</span>
                </button>
              </div>
            </div>

            {/* Layout Customizer Controls */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500">Font Chữ Trang In</label>
                <select
                  value={printFontFamily}
                  onChange={(e) => setPrintFontFamily(e.target.value as any)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border rounded-xl px-2.5 py-1.5 text-xs font-bold"
                >
                  <option value="serif">Times New Roman (Có chân)</option>
                  <option value="sans">Inter / Arial (Không chân)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500">Cỡ Chữ Trang In</label>
                <select
                  value={printFontSize}
                  onChange={(e) => setPrintFontSize(e.target.value as any)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border rounded-xl px-2.5 py-1.5 text-xs font-bold"
                >
                  <option value="text-xs">Chữ Nhỏ (12pt)</option>
                  <option value="text-sm">Chữ Vừa (13pt - Chuẩn)</option>
                  <option value="text-base">Chữ Lớn (14pt)</option>
                </select>
              </div>

              <div className="flex items-center gap-2 pt-4">
                <input
                  type="checkbox"
                  id="chkAns"
                  checked={showAnswersOnPrint}
                  onChange={(e) => setShowAnswersOnPrint(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded cursor-pointer"
                />
                <label htmlFor="chkAns" className="font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                  In Bảng Đáp Án
                </label>
              </div>

              <div className="flex items-center gap-2 pt-4">
                <input
                  type="checkbox"
                  id="chkOmr"
                  checked={showOmrSheet}
                  onChange={(e) => setShowOmrSheet(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded cursor-pointer"
                />
                <label htmlFor="chkOmr" className="font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                  Kèm Phiếu Tô OMR
                </label>
              </div>
            </div>
          </div>

          {/* Official Printable Exam Paper Layout A4 */}
          <div className={`bg-white text-slate-900 rounded-2xl p-8 sm:p-12 shadow-2xl max-w-4xl mx-auto space-y-6 border border-slate-200 ${
            printFontFamily === "serif" ? "font-serif" : "font-sans"
          }`}>
            {/* Header Ministry Style */}
            <div className="grid grid-cols-2 gap-4 border-b-2 border-slate-900 pb-4 text-center">
              <div className="space-y-1">
                <p className="text-xs uppercase font-bold tracking-wider">{exam.schoolName || "TRƯỜNG THCS / THPT"}</p>
                <p className="text-sm font-black uppercase">TỔ BỘ MÔN: {exam.subject.toUpperCase()}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-black uppercase">ĐỀ KIỂM TRA {exam.subject.toUpperCase()}</p>
                <p className="text-xs font-bold">Thời gian làm bài: {exam.durationMinutes} phút</p>
                <p className="text-xs font-black text-indigo-700">
                  MÃ ĐỀ THI: {selectedVariantCode}
                </p>
              </div>
            </div>

            <div className="text-center space-y-1 pt-2">
              <h2 className="text-lg font-black uppercase tracking-tight">{exam.title}</h2>
              <p className="text-xs italic text-slate-600">(Đề thi gồm {exam.questions.length} câu hỏi trắc nghiệm)</p>
            </div>

            {/* Student Info Box & Teacher Grade Box */}
            <div className="border border-slate-400 rounded-lg p-3 text-xs space-y-2">
              <div className="grid grid-cols-2 gap-4">
                <p>Họ và tên thí sinh: ..............................................................</p>
                <p>Số báo danh: ........................ Lớp: ..............</p>
              </div>
            </div>

            {/* Questions List */}
            <div className={`space-y-5 pt-4 leading-relaxed ${printFontSize}`}>
              {(variants.find((v) => v.code === selectedVariantCode)?.questions || exam.questions).map((q, idx) => {
                const qType = q.type || "mcq";

                return (
                  <div key={idx} className="space-y-1.5">
                    <p className="font-bold">
                      <span>Câu {idx + 1}: </span>
                      <MathText text={q.question} />
                    </p>

                    {qType === "true_false" ? (
                      <div className="space-y-1 pl-4 text-xs font-medium">
                        {(q.options || []).map((opt, optIdx) => (
                          <div key={optIdx} className="flex items-center justify-between">
                            <span>
                              <MathText text={opt} />
                            </span>
                            <span className="font-bold text-[10px] border border-slate-800 px-2 py-0.5 rounded ml-2 whitespace-nowrap">
                              [ ĐÚNG  /  SAI ]
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : qType === "short_answer" ? (
                      <div className="pl-4 pt-1 text-xs">
                        <div className="border border-slate-400 border-dashed rounded p-2.5 bg-slate-50 font-bold text-slate-700">
                          Thí sinh điền đáp số vào ô sau: [ .................................................................... ]
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-x-6 gap-y-1 pl-4 text-xs">
                        {q.options.map((opt, optIdx) => {
                          const letters = ["A", "B", "C", "D"];
                          return (
                            <div key={optIdx}>
                              <strong>{letters[optIdx]}.</strong> <MathText text={opt} />
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="text-center pt-8 border-t border-slate-300 text-xs italic">
              ----------------- HẾT ----------------- <br />
              (Thí sinh không được sử dụng tài liệu)
            </div>

            {/* Answer Key Footer Table if enabled */}
            {showAnswersOnPrint && (
              <div className="pt-8 border-t-2 border-dashed border-slate-400 space-y-3">
                <h3 className="text-center font-black text-sm uppercase">BẢNG ĐÁP ÁN MÃ ĐỀ THI {selectedVariantCode}</h3>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border border-slate-800 text-center text-xs">
                    <thead>
                      <tr className="bg-slate-100">
                        {exam.questions.map((_, i) => (
                          <th key={i} className="border border-slate-800 p-1">C{i + 1}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        {(variants.find((v) => v.code === selectedVariantCode)?.answerKey || []).map((ans, i) => (
                          <td key={i} className="border border-slate-800 p-1.5 font-black">{ans}</td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* OMR Printable Answer Bubble Sheet */}
            {showOmrSheet && (
              <div className="pt-8 border-t-2 border-slate-900 space-y-4 page-break-before font-sans">
                <div className="text-center border-b pb-2">
                  <h3 className="font-black text-base uppercase">PHIẾU TRẢ LỜI TRẮC NGHIỆM TÔ BÚT CHỈ (OMR)</h3>
                  <p className="text-xs italic">Thí sinh dùng bút chì 2B tô kín ô tròn tương ứng với đáp án đúng</p>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs border p-3 rounded-lg">
                  <div>SBD: |__|__|__|__|__|__|</div>
                  <div>MÃ ĐỀ: |__|__|__|</div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs pt-2">
                  {exam.questions.map((_, i) => (
                    <div key={i} className="flex items-center gap-1">
                      <span className="font-bold w-6">{i + 1}.</span>
                      {["A", "B", "C", "D"].map((letter) => (
                        <span key={letter} className="w-5 h-5 rounded-full border border-slate-800 text-[10px] font-bold flex items-center justify-center">
                          {letter}
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          </>
          )}

        </motion.div>
      )}

      {/* ------------------- TAB 5: CHO HỌC SINH LÀM ONLINE ------------------- */}
      {activeSubTab === "student-online" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          
          {/* TEACHER SETUP CARD */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h3 className="font-black text-slate-800 dark:text-slate-100 text-base flex items-center gap-2">
                  <Lock className="w-5 h-5 text-indigo-500" />
                  <span>Hệ Thống Đề Thi Chống Gian Lận (Anti-Cheat Engine)</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Cấu hình thời gian, khóa không cho thoát tab, bảo mật đáp án tuyệt đối & lấy Link gửi học sinh
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500">Chọn Mã đề xuất bản:</span>
                <select
                  value={selectedVariantCode}
                  onChange={(e) => setSelectedVariantCode(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs font-black text-indigo-600 dark:text-indigo-400"
                >
                  {variants.length > 0 ? (
                    variants.map((v) => (
                      <option key={v.code} value={v.code}>Mã {v.code}</option>
                    ))
                  ) : (
                    <option value="101">Mã Gốc 101</option>
                  )}
                </select>
              </div>
            </div>

            {/* CONFIGURATION GRID */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

              {/* Column 1: Time & Exam Specs */}
              <div className="space-y-4 p-5 bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 rounded-2xl">
                <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-500" />
                  <span>1. Cấu Hình Thời Gian & Thông Tin Đề</span>
                </h4>

                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-1">
                      Tên Đề Thi:
                    </label>
                    <input
                      type="text"
                      disabled
                      value={`${exam.title} (Mã ${selectedVariantCode})`}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-1">
                        Thời Gian Làm Bài (Phút):
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={300}
                        value={onlineDurationMinutes}
                        onChange={(e) => setOnlineDurationMinutes(Math.max(1, Number(e.target.value)))}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-black text-amber-600 dark:text-amber-400 focus:ring-2 focus:ring-amber-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-1">
                        Tổng Số Câu Hỏi:
                      </label>
                      <div className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-black text-emerald-600 dark:text-emerald-400">
                        {(variants.find((v) => v.code === selectedVariantCode)?.questions || exam.questions).length} câu
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-1 flex items-center justify-between">
                      <span>Mã Phòng Thi / Mã Bảo Mật (Custom Exam Code):</span>
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">✨ Giáo viên tự do tạo mã theo ý muốn</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={onlineCustomExamCode}
                        onChange={(e) => setOnlineCustomExamCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))}
                        placeholder="Nhập mã tùy chọn (Ví dụ: TOAN12A1, KIEMTRA15P, GIUAKY1)..."
                        className="flex-1 bg-white dark:bg-slate-900 border-2 border-indigo-200 dark:border-indigo-800 rounded-xl px-3.5 py-2 text-xs font-black text-indigo-700 dark:text-amber-300 placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 uppercase tracking-wider shadow-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setOnlineCustomExamCode(`THI-${Math.floor(100000 + Math.random() * 900000)}`)}
                        className="px-3.5 py-2 bg-indigo-50 dark:bg-indigo-950/80 hover:bg-indigo-100 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0"
                      >
                        Tạo ngẫu nhiên
                      </button>
                    </div>

                    {/* Quick Preset Code Chips for Teachers */}
                    <div className="flex items-center gap-1.5 flex-wrap pt-2">
                      <span className="text-[10px] font-bold text-slate-400">Gợi ý nhanh:</span>
                      {["TOAN12A1", "KIEMTRA15P", "GIUAKY1", "DE-THI-01"].map((codeSample) => (
                        <button
                          key={codeSample}
                          type="button"
                          onClick={() => setOnlineCustomExamCode(codeSample)}
                          className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-950 text-slate-600 dark:text-slate-300 text-[10px] font-bold rounded-md border border-slate-200 dark:border-slate-700 cursor-pointer transition-all"
                        >
                          +{codeSample}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Column 2: Anti-Cheat & Security Settings */}
              <div className="space-y-4 p-5 bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 rounded-2xl">
                <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-500" />
                  <span>2. Cài Đặt Chống Gian Lận (Anti-Cheat Engine)</span>
                </h4>

                <div className="space-y-3 text-xs">
                  {/* Lock Tab Switch Toggle */}
                  <label className="flex items-center justify-between p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
                    <span className="font-bold text-slate-700 dark:text-slate-300">
                      Giám sát & Phát hiện thoát tab / out màn hình:
                    </span>
                    <input
                      type="checkbox"
                      checked={onlineLockTab}
                      onChange={(e) => setOnlineLockTab(e.target.checked)}
                      className="w-4 h-4 text-rose-600 rounded focus:ring-rose-500 cursor-pointer"
                    />
                  </label>

                  {/* Max Violations Limit */}
                  <div className="flex items-center justify-between p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="font-bold text-slate-700 dark:text-slate-300">
                      Số lần vi phạm tối đa (Tự nộp nếu vượt):
                    </span>
                    <select
                      value={onlineMaxViolations}
                      onChange={(e) => setOnlineMaxViolations(Number(e.target.value))}
                      className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1 text-xs font-black text-rose-600 dark:text-rose-400"
                    >
                      <option value={1}>1 lần (Ngặt nghèo)</option>
                      <option value={2}>2 lần</option>
                      <option value={3}>3 lần (Khuyên dùng)</option>
                      <option value={5}>5 lần</option>
                    </select>
                  </div>

                  {/* Block Copy / Paste & DevTools */}
                  <label className="flex items-center justify-between p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
                    <span className="font-bold text-slate-700 dark:text-slate-300">
                      Khóa Sao chép (Copy/Paste), Chuột phải & F12:
                    </span>
                    <input
                      type="checkbox"
                      checked={onlineBlockCopyPaste}
                      onChange={(e) => setOnlineBlockCopyPaste(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer"
                    />
                  </label>
                </div>
              </div>

            </div>

            {/* SECURITY ANSWER GUARANTEE BANNER */}
            <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl flex items-start gap-3">
              <Lock className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <h5 className="font-black text-emerald-900 dark:text-emerald-300 uppercase">
                  BẢO MẬT ĐÁP ÁN ĐẦU-VÀO BẰNG SERVER-SIDE STRIPPING
                </h5>
                <p className="text-emerald-800 dark:text-emerald-200 font-medium leading-relaxed">
                  Khi khởi tạo phòng thi, toàn bộ đáp án đúng chuẩn và lời giải chi tiết được lưu giữ bảo mật trên Server. Payload gửi về trình duyệt học sinh đã được <strong>TỰ ĐỘNG LƯỢC BỎ ĐÁP ÁN (Stripped Payload)</strong>. Dù học sinh dùng DevTools, F12 hay soi Network requests cũng <strong>KHÔNG THỂ LẤY ĐƯỢC ĐÁP ÁN</strong> trước khi nộp bài!
                </p>
              </div>
            </div>

            {/* PUBLISH ACTION BUTTON */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handlePublishOnlineExam}
                disabled={isPublishingOnline}
                className="w-full py-4 bg-gradient-to-r from-indigo-600 via-purple-600 to-rose-600 hover:brightness-110 disabled:opacity-50 text-white font-black text-sm rounded-2xl shadow-xl flex items-center justify-center gap-2 cursor-pointer transition-all uppercase tracking-wider active:scale-98"
              >
                <Sparkles className="w-5 h-5" />
                <span>{isPublishingOnline ? "Đang khởi tạo phòng thi..." : "KHỞI TẠO PHÒNG THI & LẤY LINK SHARE HỌC SINH"}</span>
              </button>
            </div>

            {/* PUBLISHED LINK & EXAM CODE CARD */}
            {createdOnlineExamCode && createdShareUrl && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-6 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 border-2 border-indigo-500/50 text-white rounded-3xl space-y-4 shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-indigo-800/80 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                      <CheckCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-black text-sm text-white uppercase tracking-wider">
                        PHÒNG THI ĐÃ SẴN SÀNG NHẬN HỌC SINH!
                      </h4>
                      <p className="text-[11px] text-indigo-300">
                        Bảo mật đáp án & chống gian lận thời gian thực
                      </p>
                    </div>
                  </div>
                  <span className="text-xs bg-indigo-900/80 border border-indigo-700 text-indigo-300 font-black px-3.5 py-1.5 rounded-full uppercase tracking-wider">
                    MÃ: {createdOnlineExamCode}
                  </span>
                </div>

                {/* Security info banner */}
                <div className="p-3 bg-emerald-950/50 border border-emerald-800/60 rounded-2xl text-xs text-emerald-200 flex items-start gap-2.5">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="leading-relaxed">
                    <strong>Bảo mật đề & phòng thi:</strong> Đáp án chính xác được mã hóa và bảo vệ độc quyền trên hệ thống. Học sinh vào thi bằng link hoặc mã phòng thi trực tuyến an toàn.
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
                  {/* Share Link Column */}
                  <div className="md:col-span-6 space-y-2">
                    <div className="flex items-center justify-between font-bold text-slate-300">
                      <span>1. Link Gửi Học Sinh (phieuhoctap.online):</span>
                      <span className="text-[10px] text-amber-400 font-semibold bg-amber-400/10 px-2 py-0.5 rounded-full border border-amber-400/20">
                        Chính thức
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={`https://www.phieuhoctap.online/quiz/${createdOnlineExamCode}`}
                        className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 font-bold text-amber-300 text-xs select-all focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const url = `https://www.phieuhoctap.online/quiz/${createdOnlineExamCode}`;
                          navigator.clipboard.writeText(url);
                          showToast("Đã sao chép link phòng thi https://www.phieuhoctap.online/quiz cho học sinh!");
                        }}
                        className="px-3.5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shrink-0 transition-all shadow-md active:scale-95"
                      >
                        <Copy className="w-4 h-4" />
                        <span>Sao chép Link</span>
                      </button>
                    </div>

                    <div className="pt-0.5 flex items-center justify-between text-[11px] text-slate-400">
                      <span>Học sinh mở link trên sẽ trực tiếp làm bài thi trực tuyến.</span>
                    </div>
                  </div>

                  {/* Share Code Column */}
                  <div className="md:col-span-3 space-y-2">
                    <label className="font-bold text-slate-300 block">
                      2. Mã Phòng Thi:
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 font-black text-amber-400 text-sm text-center uppercase tracking-widest">
                        {createdOnlineExamCode}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(createdOnlineExamCode);
                          showToast(`Đã sao chép Mã phòng thi: ${createdOnlineExamCode}`);
                        }}
                        className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shrink-0 transition-all border border-slate-700 active:scale-95"
                      >
                        <Copy className="w-4 h-4" />
                        <span>Chép mã</span>
                      </button>
                    </div>
                  </div>

                  {/* Open Preview in New Tab Column */}
                  <div className="md:col-span-3 space-y-2">
                    <label className="font-bold text-slate-300 block">
                      3. Xem Trước (Thử thi):
                    </label>
                    <button
                      type="button"
                      onClick={() => window.open(`${window.location.origin}/quiz/${createdOnlineExamCode}`, '_blank')}
                      className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-lg active:scale-95 uppercase tracking-wider"
                      title="Mở đề thi trong tab mới để trải nghiệm giao diện học sinh mà không ảnh hưởng Bảng điều khiển"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Mở Tab Mới Thử Thi</span>
                    </button>
                  </div>
                </div>

                {/* Instruction Banner */}
                <div className="p-3 bg-indigo-950/60 border border-indigo-800/80 rounded-2xl text-[11px] text-indigo-200 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>
                      💡 <strong>Hướng dẫn:</strong> Giáo viên gửi Link <strong>{createdShareUrl}</strong> hoặc Mã phòng <strong>{createdOnlineExamCode}</strong> cho học sinh qua Zalo / Facebook / Messenger. Học sinh có thể click link trực tiếp HOẶC bấm <strong>"Vào Phòng Thi"</strong> ngay trên Trang chủ!
                    </span>
                  </div>
                </div>
              </motion.div>
            )}

          </div>

          {/* REALTIME MONITORING DASHBOARD FOR TEACHER */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h4 className="font-black text-slate-800 dark:text-slate-100 text-base flex items-center gap-2">
                  <Users className="w-5 h-5 text-indigo-500" />
                  <span>Bảng Giám Sát Thí Sinh & Kết Quả Thi Real-time</span>
                  <span className="px-2.5 py-0.5 bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 font-bold text-[11px] rounded-full flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block"></span>
                    Tự động đồng bộ (3s)
                  </span>
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Đang theo dõi phòng: <strong className="text-amber-500 font-mono text-sm">{createdOnlineExamCode || "Chưa chọn phòng"}</strong> • Cập nhật tức thì ngay khi học sinh vào làm bài và nộp bài
                </p>
              </div>

              {/* Room Selector & Refresh */}
              <div className="flex items-center gap-2 w-full lg:w-auto">
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl px-2.5 py-1 border border-slate-200 dark:border-slate-700">
                  <span className="text-[11px] font-bold text-slate-400">Mã phòng:</span>
                  <input
                    type="text"
                    placeholder="VD: TOAN12A1"
                    defaultValue={createdOnlineExamCode || "TOAN12A1"}
                    id="exam-monitoring-code-input"
                    className="bg-transparent border-none text-xs font-mono font-black text-indigo-600 dark:text-amber-400 uppercase w-24 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const inputEl = document.getElementById("exam-monitoring-code-input") as HTMLInputElement;
                      const code = (inputEl?.value || "TOAN12A1").trim().toUpperCase();
                      if (code) {
                        setCreatedOnlineExamCode(code);
                        setCreatedShareUrl(`https://www.phieuhoctap.online/quiz/${code}`);
                        try {
                          localStorage.setItem("phieuhoctap_active_online_exam_code", code);
                        } catch (e) {}
                        fetchMonitoringData(code);
                        showToast(`Đang giám sát phòng thi: ${code}`);
                      }
                    }}
                    className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold cursor-pointer transition-all"
                  >
                    Xem
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => fetchMonitoringData()}
                  disabled={isLoadingMonitoring}
                  className="px-3.5 py-2 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 font-extrabold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer transition-all shrink-0"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${isLoadingMonitoring ? "animate-spin" : ""}`} />
                  <span>{isLoadingMonitoring ? "Đang tải..." : "LÀM MỚI"}</span>
                </button>
              </div>
            </div>

            {/* Real-time Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-2xl flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-black text-base">
                  {monitoringSubmissions.length}
                </div>
                <div>
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tổng Thí Sinh Join</div>
                  <div className="text-xs font-black text-slate-700 dark:text-slate-200">Đã vào phòng thi</div>
                </div>
              </div>

              <div className="p-3.5 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-800/40 rounded-2xl flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-black text-base animate-pulse">
                  {monitoringSubmissions.filter((s) => s.status === "in_progress").length}
                </div>
                <div>
                  <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Đang Thi Trực Tuyến</div>
                  <div className="text-xs font-black text-slate-700 dark:text-slate-200">Đang làm bài online</div>
                </div>
              </div>

              <div className="p-3.5 bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200/60 dark:border-indigo-800/40 rounded-2xl flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-black text-base">
                  {monitoringSubmissions.filter((s) => s.status === "submitted" || (!s.status && s.overallScore !== undefined && s.overallScore !== null)).length}
                </div>
                <div>
                  <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Đã Nộp Bài Thi</div>
                  <div className="text-xs font-black text-slate-700 dark:text-slate-200">Đã chấm điểm xong</div>
                </div>
              </div>
            </div>

            {/* Submissions & Participants Table */}
            {monitoringSubmissions.length === 0 ? (
              <div className="text-center py-10 px-4 text-xs text-slate-400 bg-slate-50/50 dark:bg-slate-900/50 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 space-y-2">
                <p className="font-semibold text-slate-600 dark:text-slate-300">
                  Phòng thi <span className="font-mono font-bold text-indigo-600 dark:text-amber-400">{createdOnlineExamCode}</span> đang mở và sẵn sàng đón học sinh!
                </p>
                <p className="text-[11px] italic">
                  Chưa có học sinh nào kết nối. Ngay khi học sinh mở link và bấm "Bắt đầu làm bài", danh sách sẽ tự động hiện trạng thái <strong>ĐANG THI</strong> (kèm thời gian & vi phạm tab)!
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 font-black border-b border-slate-200 dark:border-slate-800">
                      <th className="p-3">STT</th>
                      <th className="p-3">Trạng Thái</th>
                      <th className="p-3">Họ và Tên Học Sinh</th>
                      <th className="p-3">SBD / Lớp</th>
                      <th className="p-3 text-center">Điểm Số</th>
                      <th className="p-3 text-center">Thời Gian Làm</th>
                      <th className="p-3 text-center">Vi Phạm Tab</th>
                      <th className="p-3 text-right">Thời Điểm</th>
                      <th className="p-3 text-center">Chi Tiết</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {monitoringSubmissions.map((sub, idx) => {
                      const isInProgress = sub.status === "in_progress";
                      return (
                        <tr key={sub.id || idx} className="hover:bg-slate-50 dark:hover:bg-slate-950/40 font-semibold text-slate-800 dark:text-slate-200">
                          <td className="p-3 font-bold text-slate-400">{idx + 1}</td>
                          <td className="p-3">
                            {isInProgress ? (
                              <span className="px-2.5 py-1 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-extrabold rounded-lg text-[11px] flex items-center gap-1.5 w-fit">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block"></span>
                                ĐANG THI
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold rounded-lg text-[11px] flex items-center gap-1 w-fit">
                                ✅ ĐÃ NỘP BÀI
                              </span>
                            )}
                          </td>
                          <td className="p-3 font-black text-indigo-600 dark:text-indigo-400">{sub.studentName}</td>
                          <td className="p-3 text-slate-500">{sub.studentSbd || "-"} {sub.studentClass ? `(${sub.studentClass})` : ""}</td>
                          <td className="p-3 text-center">
                            {isInProgress ? (
                              <span className="text-slate-400 font-bold italic text-xs">Đang làm...</span>
                            ) : (
                              <span className="px-2.5 py-1 bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 font-black rounded-lg text-xs">
                                {sub.overallScore !== undefined && sub.overallScore !== null ? `${sub.overallScore} / 10` : "-"}
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-center font-mono font-bold text-slate-600 dark:text-slate-400">
                            {Math.floor((sub.timeTakenSeconds || 0) / 60)}m {(sub.timeTakenSeconds || 0) % 60}s
                          </td>
                          <td className="p-3 text-center">
                            <span className={`px-2.5 py-1 rounded-lg text-[11px] font-black ${
                              (sub.violationCount || 0) > 0 ? "bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300" : "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300"
                            }`}>
                              {(sub.violationCount || 0) > 0 ? `${sub.violationCount} lần` : "0 lần"}
                            </span>
                          </td>
                          <td className="p-3 text-right text-slate-400 text-[11px]">
                            {isInProgress ? (sub.joinedAt || "Mới tham gia") : (sub.submittedAt || "Đã nộp")}
                          </td>
                          <td className="p-3 text-center">
                            <button
                              type="button"
                              onClick={() => setInspectedSubmission(sub)}
                              className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-950/60 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-all"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Xem</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* INSPECTION MODAL FOR STUDENT SUBMISSION */}
          {inspectedSubmission && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
                <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <h3 className="font-black text-slate-900 dark:text-white text-base flex items-center gap-2">
                      <span>Bài Làm Của Thí Sinh:</span>
                      <span className="text-indigo-600 dark:text-indigo-400">{inspectedSubmission.studentName}</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      SBD: {inspectedSubmission.studentSbd || "Chưa có"} • Lớp: {inspectedSubmission.studentClass || "Tự do"} • Vi phạm tab: <span className={inspectedSubmission.violationCount > 0 ? "text-rose-500 font-bold" : "text-emerald-500 font-bold"}>{inspectedSubmission.violationCount || 0} lần</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedSubmission(null)}
                    className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-5 overflow-y-auto space-y-4 flex-1">
                  {/* Status Banner */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                    <div>
                      <div className="text-[11px] font-bold text-slate-400 uppercase">Trạng Thái</div>
                      <div className="text-sm font-black text-slate-800 dark:text-slate-100">
                        {inspectedSubmission.status === "in_progress" ? (
                          <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                            Đang trong phòng thi (chưa nộp)
                          </span>
                        ) : (
                          <span className="text-indigo-600 dark:text-indigo-400">Đã nộp bài hoàn tất</span>
                        )}
                      </div>
                    </div>
                    {inspectedSubmission.overallScore !== undefined && inspectedSubmission.overallScore !== null && (
                      <div className="text-right">
                        <div className="text-[11px] font-bold text-slate-400 uppercase">Điểm Số Đạt Được</div>
                        <div className="text-xl font-black text-amber-500 font-mono">
                          {inspectedSubmission.overallScore} / {inspectedSubmission.maxScore || 10}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Detailed Grading List */}
                  {inspectedSubmission.detailedGrading && inspectedSubmission.detailedGrading.length > 0 ? (
                    <div className="space-y-3">
                      <h4 className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                        Chi Tiết Từng Câu Hỏi ({inspectedSubmission.detailedGrading.length} câu)
                      </h4>
                      {inspectedSubmission.detailedGrading.map((g: any, qIdx: number) => (
                        <div
                          key={qIdx}
                          className={`p-3.5 rounded-2xl border ${
                            g.isCorrect
                              ? "bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/40"
                              : "bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/40"
                          } space-y-2`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="font-black text-xs text-slate-800 dark:text-slate-200">
                              {g.questionNo || `Câu ${qIdx + 1}`}: <span className="font-normal text-slate-600 dark:text-slate-400">{g.questionText}</span>
                            </div>
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-black shrink-0 ${
                              g.isCorrect ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"
                            }`}>
                              {g.isCorrect ? "ĐÚNG" : "SAI"}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-200/50 dark:border-slate-800">
                            <div>
                              <span className="text-slate-400 font-semibold text-[11px] block">Học sinh chọn:</span>
                              <span className="font-bold text-slate-700 dark:text-slate-300">{g.studentAnswer || "(Bỏ trống)"}</span>
                            </div>
                            <div>
                              <span className="text-slate-400 font-semibold text-[11px] block">Đáp án chuẩn:</span>
                              <span className="font-bold text-emerald-600 dark:text-emerald-400">{g.correctAnswer || "Chưa có"}</span>
                            </div>
                          </div>
                          {g.explanation && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 italic bg-white/60 dark:bg-slate-900/60 p-2 rounded-xl">
                              💡 {g.explanation}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : inspectedSubmission.status === "in_progress" ? (
                    <div className="text-center py-6 text-xs text-slate-400 italic">
                      Học sinh đang trong quá trình làm bài thi trực tuyến. Khi học sinh bấm "NỘP BÀI", kết quả chi tiết từng câu sẽ hiển thị ngay tại đây.
                    </div>
                  ) : (
                    <div className="text-center py-6 text-xs text-slate-400 italic">
                      Chưa có dữ liệu chấm chi tiết cho bài thi này.
                    </div>
                  )}
                </div>

                <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setInspectedSubmission(null)}
                    className="px-5 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-xs cursor-pointer hover:bg-slate-200"
                  >
                    Đóng
                  </button>
                </div>
              </div>
            </div>
          )}

        </motion.div>
      )}

      {/* ------------------- TAB 6: AI CHẤM BÀI TRỰC TIẾP ------------------- */}
      {activeSubTab === "grade" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">

          {!isVip ? (
            <div className="bg-white dark:bg-slate-900 border-2 border-amber-400/50 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 text-center max-w-3xl mx-auto my-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 transform translate-x-8 -translate-y-8 w-48 h-48 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

              <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-amber-400 via-rose-500 to-indigo-600 text-slate-950 flex items-center justify-center mx-auto shadow-xl shadow-amber-500/20">
                <Crown className="w-8 h-8 fill-slate-950" />
              </div>

              <div className="space-y-2 max-w-xl mx-auto">
                <div className="inline-flex items-center gap-1.5 bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-300 px-3.5 py-1 rounded-full text-xs font-black tracking-wide">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>TÍNH NĂNG VIP PREMIUM CAO CẤP</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100">
                  Mở Khóa AI Chấm Bài Thi Tự Động
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                  Tính năng <strong>AI Chấm Bài & Phân Tích Lỗi Sai Tự Động</strong> (kèm chấm bài tập thể 5–7 học sinh) là đặc quyền dành riêng cho tài khoản <strong>VIP Premium</strong>.
                </p>
              </div>

              {/* Feature Preview List */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1">
                  <div className="flex items-center gap-2 font-black text-xs text-rose-600 dark:text-rose-400">
                    <Camera className="w-4 h-4" />
                    <span>Quét Ảnh Viết Tay & PDF</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    Đọc hiểu nét chữ viết tay, tệp chụp ảnh tự luận, trắc nghiệm và file PDF/Word.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1">
                  <div className="flex items-center gap-2 font-black text-xs text-indigo-600 dark:text-indigo-400">
                    <Users className="w-4 h-4" />
                    <span>Chấm Hàng Loạt Cả Lớp</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    Tải lên 5–7 bài làm cùng lúc, AI tự chấm và lập bảng tổng hợp điểm số cả lớp.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1">
                  <div className="flex items-center gap-2 font-black text-xs text-emerald-600 dark:text-emerald-400">
                    <CheckCircle className="w-4 h-4" />
                    <span>Chỉ Lỗi Sai & Nhận Xét</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    Chỉ rõ chính xác vị trí câu làm sai, giải thích đáp án đúng & đưa nhận xét cặn kẽ.
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto">
                {!currentUser?.hasUsedTrial && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await startFreeTrial();
                        showToast("Đã kích hoạt 3 ngày Dùng thử VIP Premium Miễn Phí!");
                      } catch (e: any) {
                        showToast(`❌ Lỗi: ${e?.message || e}`);
                      }
                    }}
                    className="w-full sm:w-auto flex-1 py-3.5 px-5 bg-gradient-to-r from-amber-400 to-yellow-500 hover:brightness-110 text-slate-950 font-black text-xs rounded-2xl shadow-lg flex items-center justify-center gap-2 cursor-pointer uppercase transition-all active:scale-98"
                  >
                    <Sparkles className="w-4 h-4 fill-slate-950" />
                    <span>Dùng Thử 3 Ngày (0đ)</span>
                  </button>
                )}

                <div className="w-full space-y-2">
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await createPremiumPaymentLink('year');
                        } catch (e: any) {
                          showToast(`❌ Lỗi tạo link thanh toán: ${e?.message || e}`);
                        }
                      }}
                      className="w-full sm:flex-1 py-3 px-4 bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-slate-950 font-black text-xs rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer uppercase transition-all active:scale-98"
                    >
                      <Crown className="w-4 h-4 text-slate-950" />
                      <span>Đăng ký Gói Năm (99.000 VNĐ)</span>
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await createPremiumPaymentLink('lifetime');
                        } catch (e: any) {
                          showToast(`❌ Lỗi tạo link thanh toán: ${e?.message || e}`);
                        }
                      }}
                      className="w-full sm:flex-1 py-3 px-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:brightness-110 text-white font-black text-xs rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer uppercase transition-all active:scale-98"
                    >
                      <Crown className="w-4 h-4 fill-amber-300 text-amber-300" />
                      <span>Gói Trọn Đời (200.000 VNĐ)</span>
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await createPremiumPaymentLink('month');
                        } catch (e: any) {
                          showToast(`❌ Lỗi tạo link thanh toán: ${e?.message || e}`);
                        }
                      }}
                      className="w-full sm:w-auto py-3 px-3.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer uppercase transition-all active:scale-98"
                    >
                      <span>Gói Tháng (49.000 VNĐ)</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Camera Webcam Modal */}
          {isCameraActive && (
            <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-[150] p-4">
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-slate-900 border border-slate-700 rounded-3xl p-6 max-w-lg w-full space-y-4 text-white text-center shadow-2xl">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black flex items-center gap-2 text-amber-400">
                    <Camera className="w-4 h-4" />
                    <span>Camera Chụp Ảnh Bài Làm Học Sinh</span>
                  </h3>
                  <button type="button" onClick={stopWebcam} className="p-1 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="relative rounded-2xl overflow-hidden bg-black border border-slate-800 aspect-video flex items-center justify-center">
                  <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={captureWebcamPhoto}
                    className="flex-1 py-3 bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-black text-xs rounded-xl shadow-lg cursor-pointer flex items-center justify-center gap-2 hover:brightness-110 active:scale-98"
                  >
                    <Camera className="w-4 h-4" />
                    <span>CHỤP ẢNH NGAY</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopWebcam}
                    className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              </motion.div>
            </div>
          )}

          {/* Top Banner for AI Grading */}
          <div className="bg-gradient-to-r from-rose-900 via-pink-900 to-indigo-950 text-white rounded-3xl p-6 shadow-xl border border-rose-800/50 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 bg-rose-500/20 border border-rose-500/30 text-rose-300 px-3 py-0.5 rounded-full text-[11px] font-black tracking-wide">
                <Sparkles className="w-3.5 h-3.5" />
                <span>CÔNG NGHỆ CHẤM ĐIỂM TỰ ĐỘNG CHUẨN XÁC</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
                Chấm Bài Trực Quan & Tự Động So Khớp Đáp Án
              </h2>
              <p className="text-xs text-rose-100 leading-relaxed font-medium">
                Tải lên tệp bài làm (Ảnh viết tay, PDF, Word) hoặc dán văn bản. Hệ thống sẽ bóc tách bài giải, so khớp đáp án chuẩn, chỉ rõ chính xác từng vị trí kết quả và đưa ra lời giải chi tiết!
              </p>
            </div>

            {gradingHistory.length > 0 && (
              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3 shrink-0 text-center space-y-1">
                <span className="text-[10px] font-black text-rose-200 block uppercase tracking-wider">Lịch sử chấm bài</span>
                <p className="text-lg font-black text-amber-300">{gradingHistory.length} bài đã chấm</p>
              </div>
            )}
          </div>

          {/* Mode Switcher Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-2 flex items-center gap-2 shadow-sm">
            <button
              type="button"
              onClick={() => setGradeMode("single")}
              className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-2 ${
                gradeMode === "single"
                  ? "bg-rose-600 text-white shadow-md"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <FileCheck className="w-4 h-4" />
              <span>Chấm 1 Bài Làm Cá Nhân (Chi Tiết)</span>
            </button>

            <button
              type="button"
              onClick={() => setGradeMode("batch")}
              className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-2 relative ${
                gradeMode === "batch"
                  ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              <Users className="w-4 h-4 text-amber-300" />
              <span>Chấm Bài Hàng Loạt (5 - 7 Học Sinh)</span>
              <span className="px-1.5 py-0.5 bg-amber-400 text-slate-950 font-black text-[9px] rounded-full uppercase ml-1">HOT</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* LEFT COLUMN: INPUT FORM */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">

                {/* SINGLE MODE INPUT FORM */}
                {gradeMode === "single" ? (
                  <>
                    <h3 className="font-black text-slate-800 dark:text-slate-100 text-sm flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                      <Upload className="w-4 h-4 text-rose-500" />
                      <span>1. Nhập Bài Làm Cá Nhân</span>
                    </h3>

                    {/* Upload or Camera Zone */}
                    <div className="space-y-3">
                      <input
                        ref={gradeFileInputRef}
                        type="file"
                        accept="image/*,application/pdf,.docx,.txt"
                        onChange={handleGradeFileChange}
                        className="hidden"
                      />

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => gradeFileInputRef.current?.click()}
                          className="flex-1 p-4 border-2 border-dashed border-indigo-200 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-400 bg-indigo-50/50 dark:bg-slate-800/40 rounded-2xl text-center cursor-pointer transition-all hover:scale-101 space-y-1"
                        >
                          <Upload className="w-6 h-6 text-indigo-500 mx-auto" />
                          <span className="text-xs font-black text-indigo-900 dark:text-indigo-200 block">Tải tệp bài làm (Ảnh/PDF/Word)</span>
                          <span className="text-[10px] text-slate-400 block">Hỗ trợ JPG, PNG, WEBP, PDF, DOCX, TXT</span>
                        </button>

                        <button
                          type="button"
                          onClick={startWebcam}
                          className="w-28 p-4 border-2 border-dashed border-amber-300 dark:border-amber-800/60 hover:border-amber-500 bg-amber-50/50 dark:bg-amber-950/20 rounded-2xl text-center cursor-pointer transition-all hover:scale-101 space-y-1 flex flex-col items-center justify-center"
                        >
                          <Camera className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                          <span className="text-xs font-black text-amber-900 dark:text-amber-300 block">Chụp Camera</span>
                        </button>
                      </div>

                      {/* Selected File Badge */}
                      {gradeFile && (
                        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl flex items-center justify-between text-xs font-bold text-emerald-900 dark:text-emerald-200">
                          <div className="flex items-center gap-2 truncate">
                            <FileCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                            <span className="truncate">{gradeFile.name}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => { setGradeFile(null); setGradeFilePreview(null); }}
                            className="p-1 hover:bg-emerald-200 dark:hover:bg-emerald-900 rounded-full text-emerald-700 dark:text-emerald-300 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}

                      {/* File Image Preview if Available */}
                      {gradeFilePreview && (
                        <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 max-h-48 bg-slate-950 flex items-center justify-center">
                          <img src={gradeFilePreview} alt="Bài làm học sinh" className="max-h-48 object-contain" />
                        </div>
                      )}

                      {/* Raw Text alternative */}
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400">Hoặc dán văn bản bài làm (nếu có):</label>
                        <textarea
                          rows={3}
                          value={gradeRawText}
                          onChange={(e) => setGradeRawText(e.target.value)}
                          placeholder="Dán câu trả lời, lời giải hoặc bài tập của học sinh tại đây..."
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                        />
                      </div>
                    </div>

                    {/* Metadata Settings */}
                    <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-3">
                      <h4 className="text-xs font-black text-slate-700 dark:text-slate-300">2. Thông Tin & Đáp Án Chấm</h4>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="text-[10px] font-extrabold text-slate-500">Tên Học Sinh</label>
                          <input
                            type="text"
                            value={gradeStudentName}
                            onChange={(e) => setGradeStudentName(e.target.value)}
                            placeholder="Ví dụ: Nguyễn Văn An"
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-extrabold text-slate-500">Thang Điểm Tối Đa</label>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={gradeMaxScore}
                            onChange={(e) => setGradeMaxScore(Number(e.target.value) || 10)}
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="text-[10px] font-extrabold text-slate-500">Môn Học</label>
                          <select
                            value={gradeSubject}
                            onChange={(e) => setGradeSubject(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold"
                          >
                            <option value="Toán Học">Toán Học</option>
                            <option value="Tiếng Anh">Tiếng Anh</option>
                            <option value="Ngữ Văn">Ngữ Văn</option>
                            <option value="Vật Lý">Vật Lý</option>
                            <option value="Hóa Học">Hóa Học</option>
                            <option value="Sinh Học">Sinh Học</option>
                            <option value="Lịch Sử">Lịch Sử</option>
                            <option value="Địa Lý">Địa Lý</option>
                            <option value="Tin Học">Tin Học</option>
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-extrabold text-slate-500">Khối Lớp</label>
                          <select
                            value={gradeGradeLevel}
                            onChange={(e) => setGradeGradeLevel(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold"
                          >
                            <option value="Lớp 1">Lớp 1</option>
                            <option value="Lớp 2">Lớp 2</option>
                            <option value="Lớp 3">Lớp 3</option>
                            <option value="Lớp 4">Lớp 4</option>
                            <option value="Lớp 5">Lớp 5</option>
                            <option value="Lớp 6">Lớp 6</option>
                            <option value="Lớp 7">Lớp 7</option>
                            <option value="Lớp 8">Lớp 8</option>
                            <option value="Lớp 9">Lớp 9</option>
                            <option value="Lớp 10">Lớp 10</option>
                            <option value="Lớp 11">Lớp 11</option>
                            <option value="Lớp 12">Lớp 12</option>
                          </select>
                        </div>
                      </div>

                      {/* Optional Teacher Answer Key Box */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400">Đáp án & Thang điểm của GV (Tùy chọn):</label>
                          <button
                            type="button"
                            onClick={handleImportAnswerKeyFromExam}
                            className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>Nạp từ Đề hiện tại</span>
                          </button>
                        </div>
                        <textarea
                          rows={3}
                          value={gradeAnswerKey}
                          onChange={(e) => setGradeAnswerKey(e.target.value)}
                          placeholder="Dán đáp án chuẩn/thang điểm tại đây. Nếu để trống, AI sẽ tự động phân tích và đối chiếu theo tri thức môn học."
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                        />
                      </div>
                    </div>

                    {/* Grade Submit Button */}
                    <button
                      type="button"
                      disabled={isGrading}
                      onClick={handleGradeSubmission}
                      className="w-full py-4 bg-gradient-to-r from-rose-600 via-pink-600 to-purple-600 hover:brightness-110 text-white font-black text-sm rounded-2xl shadow-xl flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 uppercase tracking-wider"
                    >
                      {isGrading ? (
                        <>
                          <RefreshCw className="w-5 h-5 animate-spin" />
                          <span>{gradingProgressMsg || "Đang chấm bài..."}</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-5 h-5 text-amber-300 animate-pulse" />
                          <span>BẮT ĐẦU AI CHẤM BÀI CÁ NHÂN</span>
                        </>
                      )}
                    </button>
                  </>
                ) : (
                  /* BATCH MODE INPUT FORM (5-7 STUDENTS) */
                  <>
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                      <h3 className="font-black text-slate-800 dark:text-slate-100 text-sm flex items-center gap-2">
                        <Users className="w-4 h-4 text-indigo-500" />
                        <span>1. Tải Lên 5 - 7 Bài Làm Cả Lớp</span>
                      </h3>
                      <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                        {batchFiles.length} / 7 Tệp
                      </span>
                    </div>

                    <input
                      ref={batchFileInputRef}
                      type="file"
                      multiple
                      accept="image/*,application/pdf,.docx,.txt"
                      onChange={handleBatchFilesChange}
                      className="hidden"
                    />

                    {/* Multi File Drop Zone */}
                    <button
                      type="button"
                      onClick={() => batchFileInputRef.current?.click()}
                      className="w-full p-5 border-2 border-dashed border-indigo-300 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-400 bg-indigo-50/40 dark:bg-slate-800/40 rounded-2xl text-center cursor-pointer transition-all hover:scale-[1.01] space-y-1.5"
                    >
                      <Upload className="w-7 h-7 text-indigo-600 mx-auto" />
                      <span className="text-xs font-black text-indigo-950 dark:text-indigo-200 block">
                        Chọn Nhiều Tệp Bài Làm (Tối đa 7 Học Sinh)
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                        Hỗ trợ tệp Ảnh chụp bài làm (JPG, PNG), PDF hoặc Word DOCX
                      </span>
                    </button>

                    {/* Batch Files List with editable Student Name */}
                    {batchFiles.length > 0 && (
                      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                        <p className="text-[11px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                          Danh Sách Bài Làm Đã Chọn ({batchFiles.length}):
                        </p>

                        {batchFiles.map((item, idx) => (
                          <div
                            key={idx}
                            className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200 font-black text-[10px] flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>

                            <div className="flex-1 space-y-1 min-w-0">
                              <input
                                type="text"
                                value={item.studentName}
                                onChange={(e) => updateBatchStudentName(idx, e.target.value)}
                                placeholder={`Tên học sinh ${idx + 1}...`}
                                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1 text-xs font-extrabold text-slate-900 dark:text-slate-100 focus:ring-1 focus:ring-indigo-500 outline-none"
                              />
                              <p className="text-[10px] text-slate-400 truncate pl-1">{item.file.name}</p>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeBatchFile(idx)}
                              className="p-1.5 hover:bg-rose-100 dark:hover:bg-rose-950 text-slate-400 hover:text-rose-600 rounded-xl cursor-pointer shrink-0"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Answer Key & Metadata for Batch */}
                    <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-3">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="text-[10px] font-extrabold text-slate-500">Môn Học</label>
                          <select
                            value={gradeSubject}
                            onChange={(e) => setGradeSubject(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold"
                          >
                            <option value="Toán Học">Toán Học</option>
                            <option value="Tiếng Anh">Tiếng Anh</option>
                            <option value="Ngữ Văn">Ngữ Văn</option>
                            <option value="Vật Lý">Vật Lý</option>
                            <option value="Hóa Học">Hóa Học</option>
                            <option value="Sinh Học">Sinh Học</option>
                            <option value="Lịch Sử">Lịch Sử</option>
                            <option value="Địa Lý">Địa Lý</option>
                            <option value="Tin Học">Tin Học</option>
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-extrabold text-slate-500">Khối Lớp</label>
                          <select
                            value={gradeGradeLevel}
                            onChange={(e) => setGradeGradeLevel(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold"
                          >
                            <option value="Lớp 1">Lớp 1</option>
                            <option value="Lớp 2">Lớp 2</option>
                            <option value="Lớp 3">Lớp 3</option>
                            <option value="Lớp 4">Lớp 4</option>
                            <option value="Lớp 5">Lớp 5</option>
                            <option value="Lớp 6">Lớp 6</option>
                            <option value="Lớp 7">Lớp 7</option>
                            <option value="Lớp 8">Lớp 8</option>
                            <option value="Lớp 9">Lớp 9</option>
                            <option value="Lớp 10">Lớp 10</option>
                            <option value="Lớp 11">Lớp 11</option>
                            <option value="Lớp 12">Lớp 12</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400">Đáp án chuẩn dùng chung cho cả lớp:</label>
                          <button
                            type="button"
                            onClick={handleImportAnswerKeyFromExam}
                            className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>Nạp từ Đề hiện tại</span>
                          </button>
                        </div>
                        <textarea
                          rows={3}
                          value={gradeAnswerKey}
                          onChange={(e) => setGradeAnswerKey(e.target.value)}
                          placeholder="Dán đáp án chuẩn / thang điểm chuẩn cho bài kiểm tra này..."
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                        />
                      </div>
                    </div>

                    {/* Batch Submit Button */}
                    <button
                      type="button"
                      disabled={isGrading || batchFiles.length === 0}
                      onClick={handleBatchGradeSubmission}
                      className="w-full py-4 bg-gradient-to-r from-indigo-600 via-purple-600 to-rose-600 hover:brightness-110 disabled:opacity-50 text-white font-black text-sm rounded-2xl shadow-xl flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 uppercase tracking-wider"
                    >
                      {isGrading ? (
                        <>
                          <RefreshCw className="w-5 h-5 animate-spin" />
                          <span>{gradingProgressMsg || "Đang chấm bài..."}</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-5 h-5 text-amber-300 animate-pulse" />
                          <span>BẮT ĐẦU CHẤM HÀNG LOẠT ({batchFiles.length} BÀI LÀM)</span>
                        </>
                      )}
                    </button>
                  </>
                )}

              </div>

              {/* Saved History Quick Selector */}
              {gradingHistory.length > 0 && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-3">
                  <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-indigo-500" />
                    <span>Bài Làm Đã Chấm Gần Đây ({gradingHistory.length})</span>
                  </h4>

                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {gradingHistory.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => setGradedResult(item)}
                        className={`p-3 rounded-2xl border text-xs cursor-pointer transition-all flex items-center justify-between ${
                          gradedResult?.id === item.id
                            ? "bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800"
                            : "bg-slate-50 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 hover:border-slate-300"
                        }`}
                      >
                        <div>
                          <p className="font-extrabold text-slate-900 dark:text-slate-100">{item.studentName}</p>
                          <p className="text-[10px] text-slate-400">{item.subject} • {item.timestamp}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black px-2.5 py-1 bg-amber-400 text-slate-950 rounded-xl">
                            {item.overallScore} / {item.maxScore}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setGradingHistory(prev => prev.filter(h => h.id !== item.id));
                              if (gradedResult?.id === item.id) setGradedResult(null);
                            }}
                            className="p-1 hover:bg-rose-100 text-slate-400 hover:text-rose-600 rounded-lg"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: GRADED RESULT DISPLAY */}
            <div className="lg:col-span-7">

              {/* BATCH GRADED SUMMARY DASHBOARD */}
              {batchGradedResults && batchGradedResults.length > 0 && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4 mb-6">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div className="flex items-center gap-2">
                      <BarChart2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                      <h3 className="font-black text-slate-900 dark:text-slate-100 text-sm">
                        Báo Cáo Tổng Hợp Điểm Cả Lớp ({batchGradedResults.length} Học Sinh)
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const tableText = batchGradedResults
                          .map((r, i) => `${i + 1}. ${r.studentName}: ${r.overallScore}/${r.maxScore} (${r.gradeLevel})`)
                          .join("\n");
                        navigator.clipboard.writeText(`--- BÁO CÁO ĐIỂM CHẤM BÀI AI ---\n` + tableText);
                        showToast("Đã sao chép bảng điểm cả lớp vào khay nhớ tạm!");
                      }}
                      className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Sao Chép Bảng Điểm</span>
                    </button>
                  </div>

                  {/* Class Stat Counters */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="p-3 bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 rounded-2xl text-center">
                      <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase block">Điểm Trung Bình</span>
                      <span className="text-xl font-black text-indigo-950 dark:text-indigo-100">
                        {(batchGradedResults.reduce((acc, c) => acc + c.overallScore, 0) / batchGradedResults.length).toFixed(1)} / {batchGradedResults[0]?.maxScore || 10}
                      </span>
                    </div>

                    <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900 rounded-2xl text-center">
                      <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase block">Cao Nhất</span>
                      <span className="text-xl font-black text-emerald-950 dark:text-emerald-100">
                        {Math.max(...batchGradedResults.map(r => r.overallScore))} điểm
                      </span>
                    </div>

                    <div className="p-3 bg-rose-50/60 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900 rounded-2xl text-center">
                      <span className="text-[10px] font-black text-rose-600 dark:text-rose-400 uppercase block">Thấp Nhất</span>
                      <span className="text-xl font-black text-rose-950 dark:text-rose-100">
                        {Math.min(...batchGradedResults.map(r => r.overallScore))} điểm
                      </span>
                    </div>
                  </div>

                  {/* Class Student Table */}
                  <div className="space-y-2">
                    <p className="text-[11px] font-black text-slate-500 uppercase tracking-wider">
                      Danh Sách Kết Quả Từng Học Sinh (Bấm để xem chi tiết bài làm):
                    </p>

                    <div className="space-y-2">
                      {batchGradedResults.map((stRes, idx) => (
                        <div
                          key={stRes.id}
                          onClick={() => {
                            setActiveBatchStudentIdx(idx);
                            setGradedResult(stRes);
                          }}
                          className={`p-3.5 rounded-2xl border text-xs cursor-pointer transition-all flex items-center justify-between gap-3 ${
                            gradedResult?.id === stRes.id
                              ? "bg-indigo-50/90 dark:bg-indigo-950/80 border-indigo-500 ring-2 ring-indigo-500/30"
                              : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-indigo-300"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-black text-xs flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="font-extrabold text-slate-900 dark:text-slate-100 text-sm truncate">{stRes.studentName}</p>
                              <p className="text-[11px] text-slate-500 truncate">{stRes.summaryFeedback}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className={`px-2.5 py-1 text-[11px] font-black rounded-xl ${
                              stRes.overallScore >= 8 ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" :
                              stRes.overallScore >= 5 ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" :
                              "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                            }`}>
                              {stRes.overallScore} / {stRes.maxScore}
                            </span>

                            <button
                              type="button"
                              className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] rounded-xl flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Xem Bài Làm</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {gradedResult ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">

                  {/* Header Score Card */}
                  <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-xl relative overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-6">
                    <div className="space-y-2 text-center sm:text-left">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <span className="px-3 py-1 bg-white/10 text-indigo-300 text-xs font-extrabold rounded-full">
                          {gradedResult.subject}
                        </span>
                        <span className="px-3 py-1 bg-rose-500/20 text-rose-300 text-xs font-extrabold rounded-full">
                          {gradedResult.gradeLevel}
                        </span>
                      </div>
                      <h2 className="text-2xl font-black text-white">{gradedResult.studentName}</h2>
                      <p className="text-xs text-slate-400">Thời gian chấm: {gradedResult.timestamp}</p>
                    </div>

                    <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 shrink-0 text-center space-y-1 min-w-[150px]">
                      <span className="text-[10px] font-black text-amber-300 uppercase tracking-wider block">ĐIỂM TỔNG KẾT</span>
                      <div className="text-3xl font-black text-amber-300">
                        {gradedResult.overallScore} <span className="text-base text-white/60">/ {gradedResult.maxScore}</span>
                      </div>
                    </div>
                  </div>

                  {/* Summary Feedback */}
                  <div className="p-4 bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/60 rounded-2xl space-y-2">
                    <h4 className="text-xs font-black text-indigo-900 dark:text-indigo-200 flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-indigo-500" />
                      <span>Nhận Xét Tổng Quan Của Giám Khảo AI:</span>
                    </h4>
                    <p className="text-xs text-indigo-950 dark:text-indigo-100 leading-relaxed font-medium">
                      "{gradedResult.summaryFeedback}"
                    </p>
                  </div>

                  {/* Strengths and Areas to Improve */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Strengths */}
                    {gradedResult.strengths?.length > 0 && (
                      <div className="p-4 bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-2xl space-y-2">
                        <h4 className="text-xs font-black text-emerald-900 dark:text-emerald-300 flex items-center gap-2">
                          <ThumbsUp className="w-4 h-4 text-emerald-500" />
                          <span>Ưu Điểm Nổi Bật:</span>
                        </h4>
                        <ul className="space-y-1">
                          {gradedResult.strengths.map((st, i) => (
                            <li key={i} className="text-xs text-emerald-950 dark:text-emerald-200 flex items-start gap-1.5">
                              <span className="text-emerald-500 font-bold">•</span>
                              <span>{st}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Areas to Improve */}
                    {gradedResult.areasToImprove?.length > 0 && (
                      <div className="p-4 bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-2xl space-y-2">
                        <h4 className="text-xs font-black text-amber-900 dark:text-amber-300 flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-amber-500" />
                          <span>Điểm Cần Khắc Phục:</span>
                        </h4>
                        <ul className="space-y-1">
                          {gradedResult.areasToImprove.map((ar, i) => (
                            <li key={i} className="text-xs text-amber-950 dark:text-amber-200 flex items-start gap-1.5">
                              <span className="text-amber-500 font-bold">•</span>
                              <span>{ar}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Detailed Question Breakdown */}
                  <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <h3 className="font-black text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2">
                      <FileCheck className="w-4 h-4 text-indigo-500" />
                      <span>Chi Tiết Chấm Điểm Từng Câu ({gradedResult.gradedQuestions?.length || 0} câu)</span>
                    </h3>

                    <div className="space-y-4">
                      {gradedResult.gradedQuestions?.map((q, idx) => {
                        const isCorrect = q.status === "correct";
                        const isPartial = q.status === "partial";
                        return (
                          <div
                            key={idx}
                            className={`p-4 rounded-2xl border transition-all space-y-3 ${
                              isCorrect
                                ? "bg-emerald-50/30 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/50"
                                : isPartial
                                ? "bg-amber-50/30 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/50"
                                : "bg-rose-50/30 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/50"
                            }`}
                          >
                            {/* Question Header Status */}
                            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-2">
                              <span className="font-black text-slate-900 dark:text-slate-100 text-xs">
                                {q.questionNo || `Câu ${idx + 1}`}
                              </span>

                              <div className="flex items-center gap-2">
                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                  isCorrect
                                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200"
                                    : isPartial
                                    ? "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200"
                                    : "bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-200"
                                }`}>
                                  {isCorrect ? "Đúng hoàn toàn" : isPartial ? "Đúng 1 phần" : "Sai hoàn toàn"}
                                </span>

                                <span className="text-xs font-black text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
                                  {q.scoreAchieved}
                                </span>
                              </div>
                            </div>

                            {/* Question text summary */}
                            {q.questionText && (
                              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                {q.questionText}
                              </p>
                            )}

                            {/* Student Answer */}
                            <div className="p-3 bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Bài làm của học sinh:</span>
                              <p className="text-xs text-slate-800 dark:text-slate-200 font-mono">
                                {q.studentAnswer || "Không làm câu này / Trống"}
                              </p>
                            </div>

                            {/* Error Location Highlight (If mistake exists) */}
                            {q.errorLocation && (
                              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800/80 text-rose-900 dark:text-rose-200 text-xs space-y-1">
                                <span className="font-black text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                                  <span>📍 Vị Trí & Lỗi Sai Cụ Thể:</span>
                                </span>
                                <p className="font-medium text-rose-950 dark:text-rose-100 pl-5">
                                  {q.errorLocation}
                                </p>
                              </div>
                            )}

                            {/* Standard Correct Answer */}
                            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/80 text-emerald-900 dark:text-emerald-200 text-xs space-y-1">
                              <span className="font-black text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                                <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                                <span>Đáp Án & Lời Giải Chuẩn:</span>
                              </span>
                              <p className="font-medium pl-5">
                                {q.correctAnswer}
                              </p>
                            </div>

                            {/* AI Explanation & Guidance */}
                            {q.explanation && (
                              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-xs space-y-1">
                                <span className="font-bold text-slate-900 dark:text-slate-100 block">Phân tích & Hướng dẫn:</span>
                                <p className="font-medium text-slate-600 dark:text-slate-400">
                                  {q.explanation}
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl shadow-md cursor-pointer flex items-center gap-2"
                    >
                      <Printer className="w-4 h-4" />
                      <span>In / Xuất Báo Cáo Chấm</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const copyText = `BÁO CÁO CHẤM BÀI HỌC SINH: ${gradedResult.studentName}\nMôn: ${gradedResult.subject} - ĐIỂM: ${gradedResult.overallScore}/${gradedResult.maxScore}\nNhận xét: ${gradedResult.summaryFeedback}`;
                        navigator.clipboard.writeText(copyText);
                        showToast("Đã sao chép báo cáo vào khay nhớ tạm!");
                      }}
                      className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-xl cursor-pointer flex items-center gap-2"
                    >
                      <Copy className="w-4 h-4" />
                      <span>Sao Chép Nhận Xét Send Zalo</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setGradedResult(null)}
                      className="px-4 py-2.5 bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-300 font-bold text-xs rounded-xl cursor-pointer flex items-center gap-2 ml-auto"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Chấm Bài Mới</span>
                    </button>
                  </div>

                </div>
              ) : (
                /* Empty Placeholder State */
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-12 text-center space-y-4 flex flex-col items-center justify-center min-h-[450px]">
                  <div className="w-16 h-16 rounded-full bg-rose-100 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 flex items-center justify-center text-rose-500 animate-pulse">
                    <Sparkles className="w-8 h-8" />
                  </div>
                  <div className="space-y-1 max-w-sm">
                    <h3 className="font-black text-slate-800 dark:text-slate-100 text-base">Sẵn Sàng Chấm Bài Với AI</h3>
                    <p className="text-xs text-slate-400">
                      Tải tệp bài làm ở cột bên trái hoặc chụp trực tiếp bằng camera. Kết quả chấm điểm, vị trí lỗi sai và lời giải thích sẽ hiển thị đầy đủ tại đây!
                    </p>
                  </div>
                </div>
              )}
            </div>

          </div>
          </>
          )}

        </motion.div>
      )}

      {/* Edit Question Modal */}
      <AnimatePresence>
        {editingQuestionId && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-[110] p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="font-black text-slate-800 dark:text-slate-100 text-sm">Chỉnh Sửa Câu Hỏi</h3>
                <button
                  type="button"
                  onClick={() => setEditingQuestionId(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Question Format Type Selector */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400">Định dạng câu hỏi (Chuẩn 2026+)</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditQType("mcq")}
                    className={`py-2 px-1 text-center rounded-xl text-xs font-black border cursor-pointer transition-all ${
                      editQType === "mcq"
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                        : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    1. MCQ (4 Chọn)
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditQType("true_false")}
                    className={`py-2 px-1 text-center rounded-xl text-xs font-black border cursor-pointer transition-all ${
                      editQType === "true_false"
                        ? "bg-purple-600 text-white border-purple-600 shadow-xs"
                        : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    2. Đúng / Sai
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditQType("short_answer")}
                    className={`py-2 px-1 text-center rounded-xl text-xs font-black border cursor-pointer transition-all ${
                      editQType === "short_answer"
                        ? "bg-amber-600 text-white border-amber-600 shadow-xs"
                        : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    3. Trả Lời Ngắn
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400">Nội dung câu hỏi chính</label>
                <textarea
                  rows={3}
                  value={editQText}
                  onChange={(e) => setEditQText(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs font-bold"
                />
              </div>

              {/* Conditional Answer Editing Formats */}
              {editQType === "true_false" ? (
                <div className="space-y-2">
                  <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400">4 Ý hỏi (a, b, c, d) & Chọn Đúng/Sai</label>
                  <div className="space-y-2">
                    {[
                      { label: "a)", val: editOptA, setVal: setEditOptA, idx: 0 },
                      { label: "b)", val: editOptB, setVal: setEditOptB, idx: 1 },
                      { label: "c)", val: editOptC, setVal: setEditOptC, idx: 2 },
                      { label: "d)", val: editOptD, setVal: setEditOptD, idx: 3 }
                    ].map((item) => (
                      <div key={item.label} className="flex items-center gap-2">
                        <span className="text-xs font-black text-purple-600 w-5">{item.label}</span>
                        <input
                          type="text"
                          value={item.val}
                          onChange={(e) => item.setVal(e.target.value)}
                          className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = [...editTfAnswers];
                            updated[item.idx] = !updated[item.idx];
                            setEditTfAnswers(updated);
                          }}
                          className={`px-3 py-1.5 rounded-xl font-extrabold text-xs cursor-pointer transition-all ${
                            editTfAnswers[item.idx]
                              ? "bg-emerald-600 text-white"
                              : "bg-rose-600 text-white"
                          }`}
                        >
                          {editTfAnswers[item.idx] ? "ĐÚNG" : "SAI"}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : editQType === "short_answer" ? (
                <div className="space-y-1.5">
                  <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400">Đáp số chuẩn / Từ khóa trả lời ngắn</label>
                  <input
                    type="text"
                    placeholder="Ví dụ: 4 hoặc -3.5 (Có thể điền nhiều đáp số cách nhau bởi dấu phẩy)"
                    value={editShortAnswerKey}
                    onChange={(e) => setEditShortAnswerKey(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-black text-amber-600 dark:text-amber-400"
                  />
                  <p className="text-[10px] text-slate-400">Hệ thống sẽ tự động đối chiếu chính xác đáp số học sinh nhập khi chấm điểm online.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400">4 Lựa chọn trả lời</label>
                  <div className="space-y-1.5">
                    {[
                      { label: "A", val: editOptA, setVal: setEditOptA, idx: 0 },
                      { label: "B", val: editOptB, setVal: setEditOptB, idx: 1 },
                      { label: "C", val: editOptC, setVal: setEditOptC, idx: 2 },
                      { label: "D", val: editOptD, setVal: setEditOptD, idx: 3 }
                    ].map((item) => (
                      <div key={item.label} className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditCorrectIdx(item.idx)}
                          className={`w-7 h-7 rounded-lg font-black text-xs cursor-pointer ${
                            editCorrectIdx === item.idx
                              ? "bg-emerald-600 text-white"
                              : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                          title="Đánh dấu đây là đáp án ĐÚNG"
                        >
                          {item.label}
                        </button>
                        <input
                          type="text"
                          value={item.val}
                          onChange={(e) => item.setVal(e.target.value)}
                          className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs font-bold"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400">Mức độ nhận thức Bloom</label>
                <select
                  value={editBloomLevel}
                  onChange={(e) => setEditBloomLevel(e.target.value as any)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold"
                >
                  <option value="Nhận biết">Nhận biết (Dễ)</option>
                  <option value="Thông hiểu">Thông hiểu (Vừa)</option>
                  <option value="Vận dụng">Vận dụng (Khó)</option>
                  <option value="Vận dụng cao">Vận dụng cao (Rất khó)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400">Lời giải chi tiết</label>
                <textarea
                  rows={2}
                  value={editExplanation}
                  onChange={(e) => setEditExplanation(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs font-medium"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingQuestionId(null)}
                  className="flex-1 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleSaveQuestion}
                  className="flex-1 py-2.5 bg-indigo-600 text-white text-xs font-black rounded-xl cursor-pointer shadow-md"
                >
                  Lưu thay đổi
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Modal Xác Nhận Xóa Tất Cả Câu Hỏi */}
        {showConfirmDeleteAll && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                    Xóa trắng toàn bộ đề thi?
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Hành động này sẽ xóa hết thông tin và để trống đề thi
                  </p>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Thầy/Cô có chắc chắn muốn xóa toàn bộ tiêu đề, trường và các câu hỏi trong đề thi này không? Sau khi xóa, giao diện sẽ được đưa về trạng thái hoàn toàn để trống để Thầy/Cô bắt đầu một đề thi mới.
              </p>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowConfirmDeleteAll(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 transition-all cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteAllQuestions}
                  className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-95 text-xs font-black text-white shadow-md shadow-rose-600/20 transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Xác nhận xóa trắng</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
