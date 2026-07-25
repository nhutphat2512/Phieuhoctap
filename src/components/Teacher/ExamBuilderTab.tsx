import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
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
  Maximize2
} from "lucide-react";
import { isUserPremium, useStore } from "../../store";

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

// Sample pre-loaded exam so teacher can test instantly
const SAMPLE_EXAM: ExamData = PRESET_EXAMS_BANK.toan12_2026;

export function ExamBuilderTab() {
  const { currentUser } = useStore();
  const isVip = isUserPremium(currentUser);

  // Active view mode: 'scan' | 'edit' | 'shuffle' | 'preview' | 'student-online'
  const [activeSubTab, setActiveSubTab] = useState<"scan" | "edit" | "shuffle" | "preview" | "student-online">("scan");

  // Current Exam State
  const [exam, setExam] = useState<ExamData>(() => {
    const saved = localStorage.getItem("ai_studio_current_exam");
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { }
    }
    return SAMPLE_EXAM;
  });

  // Save changes to localStorage
  useEffect(() => {
    localStorage.setItem("ai_studio_current_exam", JSON.stringify(exam));
  }, [exam]);

  // Scan & Parsing State
  const [scanFile, setScanFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [rawTextPrompt, setRawTextPrompt] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgressMsg, setScanProgressMsg] = useState("");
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

  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Helper: File Base64 Convert
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        const base64 = result.split(",")[1];
        resolve(base64);
      };
      reader.onerror = (err) => reject(err);
    });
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
    showToast("📌 Đã thay đổi trạng thái khóa vị trí câu hỏi!");
  };

  // Handle File Input Change
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setScanFile(file);
      if (file.type.startsWith("image/")) {
        setFilePreview(URL.createObjectURL(file));
      } else {
        setFilePreview(null);
      }
    }
  };

  // 🚀 AI SCAN & PARSE EXAM
  const handleScanExam = async () => {
    if (!scanFile && !rawTextPrompt.trim()) {
      showToast("⚠️ Vui lòng chọn tệp ảnh/PDF/Word hoặc dán văn bản đề thi!");
      return;
    }

    setIsScanning(true);
    setScanProgressMsg("🤖 Đang kết nối Gemini AI quét tài liệu...");

    try {
      let bodyData: any = { rawText: rawTextPrompt.trim() };

      if (scanFile) {
        setScanProgressMsg(`📄 Đang xử lý tệp: ${scanFile.name}...`);
        const base64 = await fileToBase64(scanFile);
        bodyData = {
          fileBase64: base64,
          mimeType: scanFile.type,
          fileName: scanFile.name,
          promptCustom: rawTextPrompt.trim()
        };
      }

      setScanProgressMsg("✨ AI đang phân tích từng câu hỏi, đáp án & lời giải...");

      const response = await fetch("/api/parse-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyData)
      });

      const resData = await response.json();

      if (!response.ok || resData.error) {
        throw new Error(resData.error || "Không thể phân tích đề thi.");
      }

      if (resData.data && resData.data.questions && resData.data.questions.length > 0) {
        const newExam: ExamData = {
          id: "exam-" + Date.now(),
          title: resData.data.title || "Đề Thi AI Trích Xuất - " + new Date().toLocaleDateString("vi-VN"),
          subject: resData.data.subject || "Tổng hợp",
          grade: resData.data.grade || "Lớp 9",
          durationMinutes: resData.data.durationMinutes || 45,
          schoolName: "Trường THCS / THPT",
          createdDate: new Date().toLocaleDateString("vi-VN"),
          questions: resData.data.questions.map((q: any, idx: number) => ({
            id: `q-${Date.now()}-${idx}`,
            question: q.question,
            options: Array.isArray(q.options) && q.options.length === 4 ? q.options : ["A", "B", "C", "D"],
            correctAnswer: typeof q.correctAnswer === "number" ? q.correctAnswer : 0,
            explanation: q.explanation || "Chưa có lời giải chi tiết.",
            difficulty: q.difficulty || "Medium"
          }))
        };

        setExam(newExam);
        setActiveSubTab("edit");
        showToast(`🎉 Thành công! AI đã trích xuất được ${newExam.questions.length} câu hỏi!`);
      } else {
        showToast("❌ Không tìm thấy câu hỏi trắc nghiệm nào trong tài liệu này.");
      }
    } catch (err: any) {
      console.error(err);
      showToast(`❌ Lỗi: ${err.message || "Không thể kết nối AI."}`);
    } finally {
      setIsScanning(false);
      setScanProgressMsg("");
    }
  };

  // 🚀 AI GENERATE NEW QUESTIONS
  const handleAiGenerateQuestions = async () => {
    setIsAiGenerating(true);
    try {
      const response = await fetch("/api/generate-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: aiTopic,
          subject: aiSubject,
          grade: aiGrade,
          count: aiCount
        })
      });

      const resData = await response.json();
      if (!response.ok || resData.error) throw new Error(resData.error || "Lỗi tạo câu hỏi");

      if (resData.data && resData.data.questions) {
        const created: ExamQuestion[] = resData.data.questions.map((q: any, idx: number) => ({
          id: `ai-gen-${Date.now()}-${idx}`,
          question: q.question,
          options: q.options || ["A", "B", "C", "D"],
          correctAnswer: q.correctAnswer ?? 0,
          explanation: q.explanation || "Lời giải từ AI.",
          difficulty: q.difficulty || "Medium"
        }));

        setExam((prev) => ({
          ...prev,
          questions: [...prev.questions, ...created]
        }));

        showToast(`✨ Đã sinh thêm ${created.length} câu hỏi AI thành công!`);
      }
    } catch (err: any) {
      showToast(`❌ Lỗi sinh câu hỏi: ${err.message}`);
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
    showToast("📋 Đã sao chép bảng ma trận đáp án (dạng CSV) vào Clipboard!");
  };

  // 🚀 SHUFFLE EXAM INTO MULTIPLE VARIANTS
  const generateVariants = () => {
    if (!exam.questions || exam.questions.length === 0) {
      showToast("⚠️ Đề thi hiện chưa có câu hỏi nào để trộn!");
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
              Quét & Soạn Trộn Đề AI Siêu Tốc
            </h1>
            <p className="text-xs sm:text-sm text-indigo-200 leading-relaxed font-medium">
              Chụp ảnh đề thi thô, tải tệp PDF/Word hoặc dán văn bản. AI Gemini sẽ tự động bóc tách từng câu hỏi, lập lời giải chi tiết, tạo hàng loạt mã đề tráo vị trí thông minh và xuất bảng đáp án chấm bài trong 3 giây!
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

        {/* Navigation Tabs Bar */}
        <div className="flex items-center gap-2 mt-6 overflow-x-auto pb-1 scrollbar-none pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => setActiveSubTab("scan")}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
              activeSubTab === "scan"
                ? "bg-white text-indigo-900 shadow-md scale-102"
                : "bg-white/10 hover:bg-white/20 text-white"
            }`}
          >
            <Camera className="w-4 h-4 text-indigo-500" />
            <span>1. Quét & Nhập Đề AI</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("edit")}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
              activeSubTab === "edit"
                ? "bg-white text-indigo-900 shadow-md scale-102"
                : "bg-white/10 hover:bg-white/20 text-white"
            }`}
          >
            <Edit3 className="w-4 h-4 text-indigo-500" />
            <span>2. Soạn & Sửa Đề ({exam.questions.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("shuffle")}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
              activeSubTab === "shuffle"
                ? "bg-amber-400 text-slate-950 shadow-md font-extrabold scale-102"
                : "bg-white/10 hover:bg-white/20 text-white"
            }`}
          >
            <Shuffle className="w-4 h-4 text-slate-950" />
            <span>3. Trộn Đề Siêu Tốc</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("preview")}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
              activeSubTab === "preview"
                ? "bg-white text-indigo-900 shadow-md scale-102"
                : "bg-white/10 hover:bg-white/20 text-white"
            }`}
          >
            <Printer className="w-4 h-4 text-indigo-500" />
            <span>4. In & Xuất Đề Chuẩn</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("student-online")}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
              activeSubTab === "student-online"
                ? "bg-emerald-400 text-slate-950 shadow-md font-extrabold scale-102"
                : "bg-white/10 hover:bg-white/20 text-white"
            }`}
          >
            <BookOpen className="w-4 h-4 text-slate-950" />
            <span>5. Cho Học Sinh Làm Online</span>
          </button>
        </div>
      </div>

      {/* ------------------- TAB 1: QUÉT & NHẬP ĐỀ AI ------------------- */}
      {activeSubTab === "scan" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          
          {/* Quick Preset Exams Bank Bar */}
          <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-3xl p-5 shadow-sm space-y-3 border border-indigo-900/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-amber-400" />
                <h3 className="text-sm font-black text-white">Nạp Nhanh Ngân Hàng Đề Thi Mẫu GDPT 2026+ (1-Click)</h3>
              </div>
              <span className="text-[10px] text-amber-300 font-bold uppercase tracking-wider bg-amber-500/20 px-2.5 py-0.5 rounded-full border border-amber-500/30">
                Chuẩn Cấu Trúc Đề Mới 2026+
              </span>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => handleLoadPreset("toan5")}
                className="p-3 bg-white/5 hover:bg-white/15 border border-white/10 rounded-2xl text-left cursor-pointer transition-all space-y-1 group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-emerald-300 group-hover:text-emerald-200">Cấp 1: Toán Lớp 5</span>
                  <span className="text-[10px] bg-emerald-400/20 text-emerald-300 px-2 py-0.5 rounded font-bold">3 câu Mẫu</span>
                </div>
                <p className="text-[11px] text-indigo-200 line-clamp-1 font-medium">Đề mẫu tiêu chuẩn Tiểu Học (Cấp 1)</p>
              </button>

              <button
                type="button"
                onClick={() => handleLoadPreset("toan9")}
                className="p-3 bg-white/5 hover:bg-white/15 border border-white/10 rounded-2xl text-left cursor-pointer transition-all space-y-1 group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-amber-300 group-hover:text-amber-200">Cấp 2: Toán Lớp 9</span>
                  <span className="text-[10px] bg-amber-400/20 text-amber-300 px-2 py-0.5 rounded font-bold">3 câu Mẫu</span>
                </div>
                <p className="text-[11px] text-indigo-200 line-clamp-1 font-medium">Đề mẫu chất lượng THCS (Cấp 2)</p>
              </button>

              <button
                type="button"
                onClick={() => handleLoadPreset("toan12_2026")}
                className="p-3 bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-400/40 rounded-2xl text-left cursor-pointer transition-all space-y-1 group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-sky-300 group-hover:text-sky-200">Cấp 3: Toán 12 (GDPT 2026+)</span>
                  <span className="text-[10px] bg-sky-400/30 text-sky-200 px-2 py-0.5 rounded font-black">4 câu / 3 Phần</span>
                </div>
                <p className="text-[11px] text-indigo-100 line-clamp-1 font-semibold">Cấu trúc mới: MCQ + Đúng/Sai + Trả lời ngắn</p>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* File & Camera Upload Card */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-sm">Chụp ảnh / Upload Tệp Đề Thi</h3>
                  <p className="text-[11px] text-slate-400 font-medium">Hỗ trợ ảnh chụp camera (.jpg, .png), tệp PDF hoặc tệp Word (.docx)</p>
                </div>
              </div>

              {/* Upload Dropzone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-indigo-200 dark:border-slate-700 hover:border-indigo-500 rounded-2xl p-6 text-center cursor-pointer transition-all bg-indigo-50/20 dark:bg-slate-950/40 hover:bg-indigo-50/50 group"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*,.pdf,.docx,.txt"
                  className="hidden"
                />

                {filePreview ? (
                  <div className="space-y-3">
                    <img src={filePreview} alt="Preview" className="max-h-48 mx-auto rounded-xl shadow-md border object-contain" />
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 block">Nhấp để chọn ảnh khác</span>
                  </div>
                ) : scanFile ? (
                  <div className="space-y-2 py-4">
                    <FileCheck className="w-10 h-10 text-emerald-500 mx-auto" />
                    <p className="text-xs font-black text-slate-700 dark:text-slate-200">{scanFile.name}</p>
                    <span className="text-[10px] text-slate-400">({(scanFile.size / 1024 / 1024).toFixed(2)} MB)</span>
                  </div>
                ) : (
                  <div className="space-y-3 py-4">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-950 flex items-center justify-center mx-auto text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform">
                      <Upload className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-slate-700 dark:text-slate-200">Kéo thả hoặc Nhấp để tải tệp đề thi</p>
                      <span className="text-[10px] text-slate-400">Hình ảnh đề thi, PDF, tệp Word hoặc file TXT</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Prompt Instruction Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-600 dark:text-slate-400 uppercase tracking-wider block">
                  Dán đề thi dạng văn bản hoặc Lời dặn AI (Tuỳ chọn)
                </label>
                <textarea
                  rows={4}
                  value={rawTextPrompt}
                  onChange={(e) => setRawTextPrompt(e.target.value)}
                  placeholder="Dán nội dung câu hỏi đề thi vào đây, hoặc ghi lời dặn AI (ví dụ: Hãy trích xuất 10 câu trắc nghiệm Toán 9 từ ảnh trên...)"
                  className="w-full bg-slate-50 focus:bg-white dark:bg-slate-950 dark:focus:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs font-medium outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100"
                />
              </div>

              {/* Submit Scan Button */}
              <button
                type="button"
                disabled={isScanning}
                onClick={handleScanExam}
                className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-black text-xs rounded-2xl shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 disabled:opacity-50"
              >
                {isScanning ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>{scanProgressMsg || "Đang quét đề bằng AI..."}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>AI Quét & Trích Xuất Đề Thi Ngay</span>
                  </>
                )}
              </button>
            </div>

            {/* AI Question Generator Card with Bloom Taxonomy Matrix */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/50 flex items-center justify-center text-purple-600 dark:text-purple-400">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-sm">Tự Động Sinh Đề Thi Theo Ma Trận Bloom AI</h3>
                  <p className="text-[11px] text-slate-400 font-medium">Nhập môn học và phân bổ mức độ nhận thức theo định hướng thi 2025</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400">Môn Học</label>
                  <input
                    type="text"
                    value={aiSubject}
                    onChange={(e) => setAiSubject(e.target.value)}
                    placeholder="Toán, Lý, Hóa, Tiếng Anh..."
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400">Khối Lớp</label>
                  <input
                    type="text"
                    value={aiGrade}
                    onChange={(e) => setAiGrade(e.target.value)}
                    placeholder="Lớp 9, Lớp 12..."
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400">Chủ đề bài học / Nội dung kiến thức</label>
                <input
                  type="text"
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="Ví dụ: Phương trình bậc hai, Thì Quá Khứ Đơn, Định luật Ohm..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400">Tỉ lệ Ma trận Bloom</label>
                  <select
                    value={bloomRatio}
                    onChange={(e) => setBloomRatio(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold"
                  >
                    <option value="40-30-20-10">40% NB - 30% TH - 20% VD - 10% VDC (Chuẩn)</option>
                    <option value="50-30-20-0">50% NB - 30% TH - 20% VD (Cơ bản)</option>
                    <option value="30-30-30-10">30% NB - 30% TH - 30% VD - 10% VDC (Nâng cao)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400">Số lượng câu muốn sinh</label>
                  <select
                    value={aiCount}
                    onChange={(e) => setAiCount(Number(e.target.value))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold"
                  >
                    <option value={3}>3 Câu hỏi</option>
                    <option value={5}>5 Câu hỏi</option>
                    <option value={10}>10 Câu hỏi</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                disabled={isAiGenerating}
                onClick={handleAiGenerateQuestions}
                className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-black text-xs rounded-2xl shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 disabled:opacity-50 mt-2"
              >
                {isAiGenerating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>AI đang biên soạn theo Ma Trận...</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span>Sinh Câu Hỏi Theo Ma Trận AI Vào Đề Thi</span>
                  </>
                )}
              </button>
            </div>

          </div>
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
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-xs font-extrabold text-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400">Tên Trường / Trung Tâm</label>
              <input
                type="text"
                value={exam.schoolName || ""}
                onChange={(e) => setExam({ ...exam, schoolName: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-xs font-bold"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400">Thời gian làm bài (Phút)</label>
              <input
                type="number"
                value={exam.durationMinutes}
                onChange={(e) => setExam({ ...exam, durationMinutes: Number(e.target.value) })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-xs font-bold"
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

            <div className="flex items-center gap-2">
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
            {exam.questions.map((q, idx) => (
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

                    <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">{q.question}</span>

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
                          <span>{opt}</span>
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
                      <span>🔑 Đáp số đúng / Từ khóa ngắn:</span>
                      <span className="font-black text-sm text-indigo-600 dark:text-indigo-400 bg-white dark:bg-slate-900 px-3 py-1 rounded-lg border">
                        {q.shortAnswerKey || "Chưa nhập đáp số"}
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
                            {opt}
                          </span>
                          {isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Explanation block */}
                {q.explanation && (
                  <div className="pl-9 text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-850">
                    <strong className="text-indigo-600 dark:text-indigo-400 mr-1">💡 Lời giải:</strong>
                    {q.explanation}
                  </div>
                )}
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* ------------------- TAB 3: TRỘN ĐỀ THI SIÊU TỐC ------------------- */}
      {activeSubTab === "shuffle" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          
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
                    Mở Chế Độ Làm Online
                  </button>
                </div>
              </div>
            ))}
          </div>

        </motion.div>
      )}

      {/* ------------------- TAB 4: IN & XUẤT ĐỀ THI CHUẨN A4 ------------------- */}
      {activeSubTab === "preview" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          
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
                      {q.question}
                    </p>

                    {qType === "true_false" ? (
                      <div className="space-y-1 pl-4 text-xs font-medium">
                        {(q.options || []).map((opt, optIdx) => (
                          <div key={optIdx} className="flex items-center justify-between">
                            <span>{opt}</span>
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
                              <strong>{letters[optIdx]}.</strong> {opt}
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

        </motion.div>
      )}

      {/* ------------------- TAB 5: CHO HỌC SINH LÀM ONLINE ------------------- */}
      {activeSubTab === "student-online" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-black text-slate-800 dark:text-slate-100 text-base flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-emerald-500" />
                  <span>Giao Diện Học Sinh Làm Bài Thi Online</span>
                </h3>
                <p className="text-xs text-slate-400">Trải nghiệm thi trực tuyến thực tế, tính giờ đếm ngược và chấm điểm ngay lập tức</p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500">Mã đề:</span>
                <select
                  value={selectedVariantCode}
                  onChange={(e) => {
                    setSelectedVariantCode(e.target.value);
                    setStudentMcqAnswers({});
                    setStudentTfAnswers({});
                    setStudentShortAnswers({});
                    setExamSubmitted(false);
                    setStudentScore(null);
                  }}
                  className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs font-black text-emerald-600"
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

            {/* Score Result Card when submitted */}
            {examSubmitted && studentScore !== null && (
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="p-6 bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-2xl shadow-xl text-center space-y-2"
              >
                <Award className="w-12 h-12 text-amber-300 mx-auto animate-bounce" />
                <h2 className="text-xl font-black">KẾT QUẢ BÀI THI CỦA BẠN</h2>
                <div className="text-4xl font-black text-amber-300">{studentScore} / 10 ĐIỂM</div>
                <p className="text-xs text-emerald-100">
                  Đã hoàn thành đề thi {exam.title} (Mã đề {selectedVariantCode}). Xem chi tiết đáp án và lời giải phía dưới!
                </p>
              </motion.div>
            )}

            {/* Interactive Questions List for Student */}
            <div className="space-y-6 pt-2">
              {(variants.find((v) => v.code === selectedVariantCode)?.questions || exam.questions).map((q, idx) => {
                const qType = q.type || "mcq";

                return (
                  <div
                    key={idx}
                    className="p-5 bg-slate-50 dark:bg-slate-950/60 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-3"
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                        <span className="text-indigo-600 dark:text-indigo-400 mr-1.5">Câu {idx + 1}:</span>
                        {q.question}
                      </span>
                      {qType === "true_false" && (
                        <span className="text-[10px] bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-extrabold px-2 py-0.5 rounded">
                          Đúng / Sai
                        </span>
                      )}
                      {qType === "short_answer" && (
                        <span className="text-[10px] bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-extrabold px-2 py-0.5 rounded">
                          Trả Lời Ngắn / Điền Đáp Số
                        </span>
                      )}
                    </div>

                    {/* True/False Student Interactive View */}
                    {qType === "true_false" ? (
                      <div className="space-y-2">
                        {(q.options || []).map((opt, optIdx) => {
                          const currentTfList = studentTfAnswers[idx] || [true, true, true, true];
                          const userVal = currentTfList[optIdx];
                          const correctVal = (q.tfAnswers || [true, false, true, false])[optIdx];

                          return (
                            <div
                              key={optIdx}
                              className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{opt}</span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={examSubmitted}
                                  onClick={() => {
                                    const updated = [...currentTfList];
                                    updated[optIdx] = true;
                                    setStudentTfAnswers({ ...studentTfAnswers, [idx]: updated });
                                  }}
                                  className={`px-3 py-1 rounded-lg text-xs font-black cursor-pointer transition-all ${
                                    userVal === true
                                      ? "bg-emerald-600 text-white shadow-xs"
                                      : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                                  }`}
                                >
                                  ĐÚNG
                                </button>
                                <button
                                  type="button"
                                  disabled={examSubmitted}
                                  onClick={() => {
                                    const updated = [...currentTfList];
                                    updated[optIdx] = false;
                                    setStudentTfAnswers({ ...studentTfAnswers, [idx]: updated });
                                  }}
                                  className={`px-3 py-1 rounded-lg text-xs font-black cursor-pointer transition-all ${
                                    userVal === false
                                      ? "bg-rose-600 text-white shadow-xs"
                                      : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                                  }`}
                                >
                                  SAI
                                </button>
                                {examSubmitted && (
                                  <span
                                    className={`text-[10px] font-black px-2 py-0.5 rounded ml-1 ${
                                      userVal === correctVal ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                                    }`}
                                  >
                                    Đá/án: {correctVal ? "ĐÚNG" : "SAI"}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : qType === "short_answer" ? (
                      /* Short Answer Student Fill-in view */
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <label className="text-xs font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            Đáp số / Câu trả lời của bạn:
                          </label>
                          <input
                            type="text"
                            disabled={examSubmitted}
                            placeholder="Nhập giá trị số hoặc từ khóa ngắn (Ví dụ: 4 hoặc -3.5)..."
                            value={studentShortAnswers[idx] || ""}
                            onChange={(e) => setStudentShortAnswers({ ...studentShortAnswers, [idx]: e.target.value })}
                            className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs font-extrabold text-indigo-600 dark:text-indigo-400 focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                        {examSubmitted && (
                          <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800">
                            🔑 Đáp án đúng chuẩn: <strong>{q.shortAnswerKey}</strong>
                          </div>
                        )}
                      </div>
                    ) : (
                      /* MCQ Options Grid */
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt, optIdx) => {
                          const letters = ["A", "B", "C", "D"];
                          const isSelected = studentMcqAnswers[idx] === optIdx;
                          const isCorrect = q.correctAnswer === optIdx;

                          let btnStyle = "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-400";
                          if (isSelected) {
                            btnStyle = "bg-indigo-600 border-indigo-600 text-white font-black shadow-sm";
                          }
                          if (examSubmitted) {
                            if (isCorrect) {
                              btnStyle = "bg-emerald-600 border-emerald-600 text-white font-black shadow-sm";
                            } else if (isSelected && !isCorrect) {
                              btnStyle = "bg-rose-600 border-rose-600 text-white font-black";
                            }
                          }

                          return (
                            <button
                              key={optIdx}
                              type="button"
                              disabled={examSubmitted}
                              onClick={() => setStudentMcqAnswers({ ...studentMcqAnswers, [idx]: optIdx })}
                              className={`p-3 rounded-xl text-xs font-bold border transition-all text-left flex items-center justify-between cursor-pointer ${btnStyle}`}
                            >
                              <span>
                                <strong className="mr-2">{letters[optIdx]}.</strong>
                                {opt}
                              </span>
                              {examSubmitted && isCorrect && <Check className="w-4 h-4 text-white shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Show solution if submitted */}
                    {examSubmitted && (
                      <div className="mt-2 text-[11px] text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 p-3 rounded-xl border border-indigo-100 dark:border-slate-800 space-y-1">
                        <p className="text-slate-500 dark:text-slate-400">💡 Lời giải chi tiết: {q.explanation}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Submit Button */}
            {!examSubmitted && (
              <button
                type="button"
                onClick={handleStudentSubmit}
                className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm rounded-2xl shadow-xl flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 uppercase tracking-wider"
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>NỘP BÀI THI & XEM ĐIỂM SỐ</span>
              </button>
            )}
          </div>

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
      </AnimatePresence>
    </div>
  );
}
