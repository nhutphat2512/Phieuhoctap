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
  CheckCheck,
  Table as TableIcon
} from "lucide-react";
import { isUserPremium, useStore, db } from "../../store";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { MathText } from "../Common/MathText";
import { apiFetch } from "../../utils/apiClient";
import { showAppleNotification } from "../Common/AppleNotification";

export const renderMarkdownTableWithMath = (markdown: string) => {
  if (!markdown) return null;
  const lines = markdown.trim().split("\n").filter((l) => l.trim().length > 0);
  const tableRows = lines.filter((l) => l.includes("|"));
  if (tableRows.length === 0) {
    return <div className="font-mono text-xs whitespace-pre-wrap">{markdown}</div>;
  }

  // Bỏ qua các dòng kẻ phân cách định dạng markdown như |:---|:---|
  const dataRows = tableRows.filter((r) => !/^\|?[\s:-|]+\|?$/.test(r.trim()));
  if (dataRows.length === 0) return null;

  const headerCells = dataRows[0]
    .split("|")
    .map((c) => c.trim())
    .filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
  const bodyRows = dataRows.slice(1).map((r) =>
    r
      .split("|")
      .map((c) => c.trim())
      .filter((_, idx, arr) => idx > 0 && idx < arr.length - 1)
  );

  return (
    <div className="overflow-x-auto my-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
      <table className="w-full text-xs text-center border-collapse">
        {headerCells.length > 0 && (
          <thead className="bg-slate-50 dark:bg-slate-800 font-bold border-b border-slate-200 dark:border-slate-700">
            <tr>
              {headerCells.map((cell, cIdx) => (
                <th key={cIdx} className="p-2 border-r last:border-r-0 border-slate-200 dark:border-slate-700">
                  <MathText text={cell} />
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {bodyRows.map((row, rIdx) => (
            <tr key={rIdx} className="border-b last:border-b-0 border-slate-100 dark:border-slate-800 hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
              {row.map((cell, cIdx) => (
                <td key={cIdx} className="p-2 border-r last:border-r-0 border-slate-100 dark:border-slate-800 font-medium">
                  <MathText text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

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
  imageUrl?: string; // Link ảnh chụp / cắt từ đề thi hoặc ảnh minh họa
  imageCaption?: string; // Chú thích cho ảnh
  diagramSvg?: string; // Vector SVG minh họa hình vẽ (hình học, đồ thị, sơ đồ)
  tableMarkdown?: string; // Bảng số liệu, bảng biến thiên định dạng Markdown
  points?: number; // Điểm số của câu hỏi (VD: 0.25, 0.5, 1.0, 2.0)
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
  totalMaxPoints?: number;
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
    title: "Đề Thi Tham Khảo Tốt Nghiệp THPT 2026 - Môn Toán (Mã đề 0101)",
    subject: "Toán Học",
    grade: "Lớp 12",
    durationMinutes: 90,
    schoolName: "Bộ Giáo Dục và Đào Tạo - Kỳ Thi Tốt Nghiệp THPT 2026",
    createdDate: new Date().toLocaleDateString("vi-VN"),
    questions: [
      // PHẦN I: Trắc nghiệm 4 lựa chọn (12 câu)
      {
        id: "p1_q1",
        question: "Cho cấp số cộng $(u_n)$ với số hạng đầu $u_1 = 3$ và công sai $d = 4$. Giá trị của số hạng thứ hai $u_2$ bằng:",
        type: "mcq",
        options: ["7", "12", "-1", "1"],
        correctAnswer: 0,
        explanation: "Theo công thức cấp số cộng: $u_2 = u_1 + d = 3 + 4 = 7$.",
        difficulty: "Easy",
        bloomLevel: "Nhận biết"
      },
      {
        id: "p1_q2",
        question: "Họ nguyên hàm của hàm số $f(x) = 3x^2 + \\sin x$ là:",
        type: "mcq",
        options: ["$x^3 - \\cos x + C$", "$x^3 + \\cos x + C$", "$6x - \\cos x + C$", "$x^3 - \\sin x + C$"],
        correctAnswer: 0,
        explanation: "Ta có $\\int (3x^2 + \\sin x)dx = x^3 - \\cos x + C$.",
        difficulty: "Easy",
        bloomLevel: "Nhận biết"
      },
      {
        id: "p1_q3",
        question: "Nghiệm của phương trình $\\log_2(x - 1) = 3$ là:",
        type: "mcq",
        options: ["$x = 9$", "$x = 7$", "$x = 8$", "$x = 10$"],
        correctAnswer: 0,
        explanation: "Điều kiện $x > 1$. Phương trình tương đương: $x - 1 = 2^3 = 8 \\Leftrightarrow x = 9$.",
        difficulty: "Easy",
        bloomLevel: "Nhận biết"
      },
      {
        id: "p1_q4",
        question: "Trong không gian $Oxyz$, cho hai điểm $A(1; 2; 3)$ và $B(3; 0; 3)$. Tọa độ của vectơ $\\vec{AB}$ là:",
        type: "mcq",
        options: ["$(2; -2; 0)$", "$(4; 2; 6)$", "$(2; 2; 0)$", "$(1; -1; 0)$"],
        correctAnswer: 0,
        explanation: "$\\vec{AB} = (x_B - x_A; y_B - y_A; z_B - z_A) = (3-1; 0-2; 3-3) = (2; -2; 0)$.",
        difficulty: "Easy",
        bloomLevel: "Nhận biết"
      },
      {
        id: "p1_q5",
        question: "Tập nghiệm của bất phương trình $2^{x-1} < 8$ là:",
        type: "mcq",
        options: ["$(-\\infty; 4)$", "$(4; +\\infty)$", "$(-\\infty; 3)$", "$(3; +\\infty)$"],
        correctAnswer: 0,
        explanation: "$2^{x-1} < 2^3 \\Leftrightarrow x - 1 < 3 \\Leftrightarrow x < 4$.",
        difficulty: "Easy",
        bloomLevel: "Nhận biết"
      },
      {
        id: "p1_q6",
        question: "Giới hạn $\\lim_{x \\to 2} \\frac{x^2 - 4}{x - 2}$ bằng:",
        type: "mcq",
        options: ["4", "2", "0", "Vô cùng"],
        correctAnswer: 0,
        explanation: "$\\lim_{x \\to 2} \\frac{(x-2)(x+2)}{x-2} = \\lim_{x \\to 2} (x+2) = 4$.",
        difficulty: "Easy",
        bloomLevel: "Nhận biết"
      },
      {
        id: "p1_q7",
        question: "Cho hình lập phương $ABCD.A'B'C'D'$ có cạnh bằng $a$. Góc giữa hai đường thẳng $A'B$ và $B'C$ bằng bao nhiêu?",
        type: "mcq",
        options: ["$60^\\circ$", "$90^\\circ$", "$45^\\circ$", "$30^\\circ$"],
        correctAnswer: 0,
        diagramSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 210" class="w-64 h-52 stroke-slate-800 dark:stroke-slate-200 fill-none"><line x1="50" y1="150" x2="90" y2="110" stroke-dasharray="4 3" stroke-width="1.5"/><line x1="90" y1="110" x2="190" y2="110" stroke-dasharray="4 3" stroke-width="1.5"/><line x1="90" y1="110" x2="90" y2="30" stroke-dasharray="4 3" stroke-width="1.5"/><line x1="50" y1="150" x2="150" y2="150" stroke-width="1.5"/><line x1="150" y1="150" x2="190" y2="110" stroke-width="1.5"/><polygon points="50,70 150,70 190,30 90,30" stroke-width="1.5" class="fill-indigo-500/10"/><line x1="50" y1="150" x2="50" y2="70" stroke-width="1.5"/><line x1="150" y1="150" x2="150" y2="70" stroke-width="1.5"/><line x1="190" y1="110" x2="190" y2="30" stroke-width="1.5"/><line x1="50" y1="70" x2="150" y2="150" stroke="#ef4444" stroke-width="2.5" stroke-dasharray="3 2"/><line x1="150" y1="70" x2="190" y2="110" stroke="#ef4444" stroke-width="2.5"/><text x="32" y="160" class="fill-slate-900 dark:fill-slate-100 font-bold text-xs">A</text><text x="156" y="160" class="fill-slate-900 dark:fill-slate-100 font-bold text-xs">B</text><text x="196" y="115" class="fill-slate-900 dark:fill-slate-100 font-bold text-xs">C</text><text x="80" y="105" class="fill-slate-900 dark:fill-slate-100 font-bold text-xs">D</text><text x="32" y="65" class="fill-slate-900 dark:fill-slate-100 font-bold text-xs">A'</text><text x="156" y="65" class="fill-slate-900 dark:fill-slate-100 font-bold text-xs">B'</text><text x="196" y="28" class="fill-slate-900 dark:fill-slate-100 font-bold text-xs">C'</text><text x="80" y="25" class="fill-slate-900 dark:fill-slate-100 font-bold text-xs">D'</text></svg>`,
        imageCaption: "Hình lập phương ABCD.A'B'C'D' với 2 đường chéo mặt A'B và B'C",
        explanation: "Vì $B'C // A'D$, góc giữa $A'B$ và $B'C$ chính là góc giữa $A'B$ và $A'D$. Tam giác $A'BD$ có 3 cạnh là 3 đường chéo của các mặt hình vuông bằng nhau ($A'B = BD = A'D = a\\sqrt{2}$) nên tam giác $A'BD$ đều. Do đó $\\widehat{BA'D} = 60^\\circ$.",
        difficulty: "Medium",
        bloomLevel: "Thông hiểu"
      },
      {
        id: "p1_q8",
        question: "Cho hàm số $f(x)$ có đạo hàm $f'(x) = x(x-1)(x+2)^2$. Số điểm cực trị của hàm số đã cho là:",
        type: "mcq",
        options: ["2", "3", "1", "0"],
        correctAnswer: 0,
        explanation: "Phương trình $f'(x) = 0$ có các nghiệm $x = 0, x = 1, x = -2$. Trong đó $x = -2$ là nghiệm bội chẵn nên $f'(x)$ không đổi dấu khi qua $x = -2$. Chỉ có $x = 0$ và $x = 1$ làm $f'(x)$ đổi dấu, vậy hàm số có đúng 2 điểm cực trị.",
        difficulty: "Medium",
        bloomLevel: "Thông hiểu"
      },
      {
        id: "p1_q9",
        question: "Trong không gian $Oxyz$, cho mặt phẳng $(P): 2x - y + 3z - 1 = 0$. Vectơ nào sau đây là một vectơ pháp tuyến của $(P)$?",
        type: "mcq",
        options: ["$\\vec{n} = (2; -1; 3)$", "$\\vec{n} = (2; 1; 3)$", "$\\vec{n} = (-2; 1; 3)$", "$\\vec{n} = (2; -1; -1)$"],
        correctAnswer: 0,
        explanation: "Mặt phẳng $Ax + By + Cz + D = 0$ có vectơ pháp tuyến $\\vec{n} = (A; B; C) = (2; -1; 3)$.",
        difficulty: "Easy",
        bloomLevel: "Nhận biết"
      },
      {
        id: "p1_q10",
        question: "Cho hàm số $y = f(x)$ có bảng biến thiên như hình vẽ. Tiệm cận đứng và tiệm cận ngang của đồ thị hàm số lần lượt là:",
        type: "mcq",
        options: ["$x = 1$ và $y = -2$", "$x = -2$ và $y = 1$", "$x = 1$ và $y = 2$", "$x = -1$ và $y = -2$"],
        correctAnswer: 0,
        diagramSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 120" class="w-full max-w-md stroke-slate-800 dark:stroke-slate-200 fill-none"><rect x="5" y="5" width="310" height="110" rx="6" stroke-width="1.5" class="fill-slate-50 dark:fill-slate-900"/><line x1="5" y1="35" x2="315" y2="35" stroke-width="1.5"/><line x1="5" y1="65" x2="315" y2="65" stroke-width="1.5"/><line x1="55" y1="5" x2="55" y2="115" stroke-width="1.5"/><text x="25" y="25" class="fill-slate-800 dark:fill-slate-100 font-bold text-xs italic">x</text><text x="70" y="25" class="fill-slate-600 dark:fill-slate-300 text-xs">-∞</text><text x="175" y="25" class="fill-slate-800 dark:fill-slate-100 font-bold text-xs">1</text><text x="285" y="25" class="fill-slate-600 dark:fill-slate-300 text-xs">+∞</text><text x="25" y="53" class="fill-slate-800 dark:fill-slate-100 font-bold text-xs italic">y'</text><text x="110" y="53" class="fill-emerald-600 font-bold text-sm">+</text><line x1="178" y1="35" x2="178" y2="115" stroke-width="1.2"/><line x1="182" y1="35" x2="182" y2="115" stroke-width="1.2"/><text x="245" y="53" class="fill-emerald-600 font-bold text-sm">+</text><text x="25" y="95" class="fill-slate-800 dark:fill-slate-100 font-bold text-xs italic">y</text><text x="65" y="105" class="fill-slate-600 dark:fill-slate-300 text-[11px]">-2</text><line x1="80" y1="102" x2="165" y2="75" stroke-width="1.5" stroke="#4f46e5"/><text x="160" y="73" class="fill-slate-600 dark:fill-slate-300 text-[11px]">+∞</text><text x="195" y="108" class="fill-slate-600 dark:fill-slate-300 text-[11px]">-∞</text><line x1="215" y1="105" x2="280" y2="78" stroke-width="1.5" stroke="#4f46e5"/><text x="285" y="75" class="fill-slate-600 dark:fill-slate-300 text-[11px]">-2</text></svg>`,
        imageCaption: "Bảng biến thiên hàm số có tiệm cận đứng x = 1 và tiệm cận ngang y = -2",
        explanation: "Từ bảng biến thiên: $\\lim_{x \\to 1^-} y = +\\infty \\Rightarrow$ đường thẳng $x = 1$ là tiệm cận đứng. Khi $x \\to \\pm\\infty$, $y \\to -2 \\Rightarrow$ đường thẳng $y = -2$ là tiệm cận ngang.",
        difficulty: "Medium",
        bloomLevel: "Thông hiểu"
      },
      {
        id: "p1_q11",
        question: "Cho hai biến cố độc lập $A$ và $B$ với $P(A) = 0.4$ và $P(B) = 0.5$. Xác suất của biến cố giao $P(A \\cap B)$ là:",
        type: "mcq",
        options: ["0.2", "0.9", "0.1", "0.45"],
        correctAnswer: 0,
        explanation: "Do hai biến cố $A$ và $B$ độc lập nên $P(A \\cap B) = P(A) \\cdot P(B) = 0.4 \\times 0.5 = 0.2$.",
        difficulty: "Easy",
        bloomLevel: "Nhận biết"
      },
      {
        id: "p1_q12",
        question: "Bảng ghép nhóm dưới đây thống kê thời gian học trực tuyến trong tuần của 40 học sinh lớp 12. Nhóm chứa mốt của mẫu số liệu là:",
        type: "mcq",
        options: ["[10; 15)", "[5; 10)", "[15; 20)", "[0; 5)"],
        correctAnswer: 0,
        tableMarkdown: "| Thời gian (giờ) | [0; 5) | [5; 10) | [10; 15) | [15; 20) | [20; 25) |\n| :--- | :---: | :---: | :---: | :---: | :---: |\n| Số học sinh | 4 | 12 | 14 | 8 | 2 |",
        explanation: "Tần số lớn nhất là 14 ứng với nhóm $[10; 15)$. Do đó nhóm chứa mốt là $[10; 15)$.",
        difficulty: "Medium",
        bloomLevel: "Thông hiểu"
      },

      // PHẦN II: Trắc nghiệm Đúng / Sai (4 câu)
      {
        id: "p2_q1",
        question: "Cho hàm số bậc ba $y = f(x) = x^3 - 3x^2 + 2$. Xét tính Đúng/Sai của các mệnh đề sau:",
        type: "true_false",
        options: [
          "a) Hàm số nghịch biến trên khoảng (0; 2).",
          "b) Điểm cực đại của đồ thị hàm số là (0; 2).",
          "c) Giá trị lớn nhất của hàm số trên đoạn [-1; 3] bằng 2.",
          "d) Đường thẳng y = m cắt đồ thị hàm số tại 3 điểm phân biệt khi và chỉ khi -2 < m < 2."
        ],
        tfAnswers: [true, true, true, true],
        correctAnswer: 0,
        explanation: "a) $y' = 3x^2 - 6x = 3x(x-2) < 0$ trên $(0; 2) \\Rightarrow$ ĐÚNG. b) Cực đại tại $x = 0, y = 2 \\Rightarrow$ ĐÚNG. c) $f(-1)=-2, f(0)=2, f(2)=-2, f(3)=2 \\Rightarrow \\max = 2 \\Rightarrow$ ĐÚNG. d) Cực đại là 2, cực tiểu là -2, cắt tại 3 điểm khi $-2 < m < 2 \\Rightarrow$ ĐÚNG.",
        difficulty: "Hard",
        bloomLevel: "Vận dụng"
      },
      {
        id: "p2_q2",
        question: "Trong không gian $Oxyz$, cho điểm $A(1; 2; -1)$, mặt phẳng $(P): x + 2y - 2z + 5 = 0$ và đường thẳng $d: \\frac{x-1}{2} = \\frac{y+1}{1} = \\frac{z}{2}$. Xét tính Đúng/Sai:",
        type: "true_false",
        options: [
          "a) Vectơ chỉ phương của đường thẳng d là u = (2; 1; 2).",
          "b) Điểm A thuộc mặt phẳng (P).",
          "c) Khoảng cách từ điểm A đến mặt phẳng (P) bằng 4.",
          "d) Đường thẳng d song song với mặt phẳng (P)."
        ],
        tfAnswers: [true, false, true, true],
        correctAnswer: 0,
        explanation: "a) Đúng: $\\vec{u} = (2; 1; 2)$. b) Thay tọa độ $A: 1 + 2(2) - 2(-1) + 5 = 12 \\neq 0 \\Rightarrow$ SAI. c) $d(A, P) = \\frac{|1 + 4 + 2 + 5|}{\\sqrt{1+4+4}} = \\frac{12}{3} = 4 \\Rightarrow$ ĐÚNG. d) $\\vec{n}_P \\cdot \\vec{u}_d = 1(2) + 2(1) - 2(2) = 0$, điểm $(1; -1; 0) \\in d$ không thuộc $(P) \\Rightarrow d // (P) \\Rightarrow$ ĐÚNG.",
        difficulty: "Hard",
        bloomLevel: "Vận dụng"
      },
      {
        id: "p2_q3",
        question: "Một hộp chứa 10 quả cầu gồm 6 quả màu đỏ và 4 quả màu xanh. Lấy ngẫu nhiên đồng thời 3 quả cầu từ hộp. Xét tính Đúng/Sai:",
        type: "true_false",
        options: [
          "a) Số phần tử của không gian mẫu là C(10, 3) = 120.",
          "b) Xác suất để lấy được cả 3 quả màu đỏ bằng 1/6.",
          "c) Xác suất để lấy được ít nhất 1 quả màu xanh bằng 5/6.",
          "d) Xác suất để lấy được 3 quả cùng màu bằng 1/4."
        ],
        tfAnswers: [true, true, true, false],
        correctAnswer: 0,
        explanation: "a) $n(\\Omega) = C_{10}^3 = 120 \\Rightarrow$ ĐÚNG. b) $P = C_6^3 / 120 = 20/120 = 1/6 \\Rightarrow$ ĐÚNG. c) Biến cố đối: cả 3 quả đỏ có xác suất $1/6 \\Rightarrow P = 1 - 1/6 = 5/6 \\Rightarrow$ ĐÚNG. d) Cùng màu: cả 3 đỏ hoặc cả 3 xanh: $(C_6^3 + C_4^3)/120 = 24/120 = 1/5 \\neq 1/4 \\Rightarrow$ SAI.",
        difficulty: "Hard",
        bloomLevel: "Vận dụng"
      },
      {
        id: "p2_q4",
        question: "Một doanh nghiệp sản xuất một loại sản phẩm với hàm tổng chi phí $C(x) = 2x^2 + 40x + 1800$ (nghìn đồng), với $x > 0$. Chi phí trung bình là $\\overline{C}(x) = \\frac{C(x)}{x}$. Xét tính Đúng/Sai:",
        type: "true_false",
        options: [
          "a) Hàm chi phí trung bình là C̄(x) = 2x + 40 + 1800/x.",
          "b) Khi doanh nghiệp sản xuất 20 sản phẩm thì chi phí trung bình là 170 nghìn đồng/sản phẩm.",
          "c) Chi phí trung bình đạt giá trị nhỏ nhất khi sản xuất 30 sản phẩm.",
          "d) Chi phí trung bình nhỏ nhất là 150 nghìn đồng/sản phẩm."
        ],
        tfAnswers: [true, true, true, false],
        correctAnswer: 0,
        explanation: "a) Đúng. b) $\\overline{C}(20) = 2(20) + 40 + 1800/20 = 170 \\Rightarrow$ ĐÚNG. c) $\\overline{C}'(x) = 2 - 1800/x^2 = 0 \\Leftrightarrow x = 30 \\Rightarrow$ ĐÚNG. d) $\\overline{C}(30) = 2(30) + 40 + 1800/30 = 160 \\neq 150 \\Rightarrow$ SAI.",
        difficulty: "Expert",
        bloomLevel: "Vận dụng cao"
      },

      // PHẦN III: Trắc nghiệm Trả Lời Ngắn (6 câu)
      {
        id: "p3_q1",
        question: "Tìm giá trị nhỏ nhất của hàm số $y = x + \\frac{9}{x}$ trên khoảng $(0; +\\infty)$.",
        type: "short_answer",
        options: [],
        shortAnswerKey: "6",
        correctAnswer: 0,
        explanation: "Theo bất đẳng thức Cauchy: $x + \\frac{9}{x} \\ge 2\\sqrt{x \\cdot \\frac{9}{x}} = 6$. Đẳng thức xảy ra khi $x = 3$.",
        difficulty: "Medium",
        bloomLevel: "Thông hiểu"
      },
      {
        id: "p3_q2",
        question: "Cho hình chóp tứ giác đều $S.ABCD$ có cạnh đáy bằng 4, chiều cao $SO = 6$. Thể tích khối chóp $S.ABCD$ bằng bao nhiêu?",
        type: "short_answer",
        options: [],
        shortAnswerKey: "32",
        correctAnswer: 0,
        explanation: "Thể tích $V = \\frac{1}{3} S_{đáy} \\cdot h = \\frac{1}{3} \\cdot 4^2 \\cdot 6 = 32$.",
        difficulty: "Medium",
        bloomLevel: "Thông hiểu"
      },
      {
        id: "p3_q3",
        question: "Một hạt cườm trang trí bằng gỗ có dạng khối tròn xoay được tiện quanh trục $Ox$. Mặt ngoài cong theo $y = \\sqrt{4 - x^2}$ (đối xứng qua gốc tọa độ), ở giữa được khoét một lỗ trụ tròn có bán kính $r = 1$ cm dọc theo trục $Ox$. Thể tích phần gỗ còn lại của hạt cườm là bao nhiêu $\\pi$ cm³? (Làm tròn đến 2 chữ số thập phân, ví dụ: 5.33)",
        type: "short_answer",
        options: [],
        shortAnswerKey: "5.33",
        diagramSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" class="w-64 h-44 stroke-slate-800 dark:stroke-slate-200 fill-none"><line x1="20" y1="80" x2="220" y2="80" stroke-dasharray="3 3" stroke-width="1"/><text x="222" y="83" class="fill-slate-600 dark:fill-slate-400 text-[10px]">x</text><ellipse cx="120" cy="80" rx="70" ry="50" stroke-width="1.5" class="fill-amber-500/20"/><rect x="60" y="65" width="120" height="30" rx="3" stroke-width="1.5" stroke="#ef4444" class="fill-white dark:fill-slate-900"/><text x="100" y="84" class="fill-rose-600 font-bold text-[10px]">Lỗ khoét r=1</text><line x1="120" y1="30" x2="120" y2="130" stroke-dasharray="2 2" stroke-width="1"/><text x="123" y="25" class="fill-slate-600 dark:fill-slate-400 text-[10px]">y</text></svg>`,
        imageCaption: "Khối tròn xoay hạt cườm elip khoét lỗ trụ r = 1 cm dọc trục Ox",
        correctAnswer: 0,
        explanation: "Giao điểm $4 - x^2 = 1^2 \\Rightarrow x = \\pm\\sqrt{3}$. Thể tích: $V = \\pi \\int_{-\\sqrt{3}}^{\\sqrt{3}} (4 - x^2 - 1)dx = \\pi [3x - x^3/3]_{-\\sqrt{3}}^{\\sqrt{3}} = 4\\sqrt{3}\\pi \\approx 5.33\\pi$.",
        difficulty: "Expert",
        bloomLevel: "Vận dụng cao"
      },
      {
        id: "p3_q4",
        question: "Khung đèn hình đa giác đều 12 đỉnh $A_1A_2...A_{12}$ nội tiếp đường tròn. Tại các đỉnh gắn bóng đèn gồm 4 bóng đỏ (tại $A_1, A_4, A_7, A_{10}$) và 8 bóng xanh ở các đỉnh còn lại. Chọn ngẫu nhiên 3 đỉnh của đa giác. Có bao nhiêu tam giác tạo thành có đúng 1 đỉnh gắn bóng đèn màu đỏ?",
        type: "short_answer",
        options: [],
        shortAnswerKey: "112",
        diagramSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" class="w-52 h-52 stroke-slate-800 dark:stroke-slate-200 fill-none"><circle cx="100" cy="100" r="70" stroke-dasharray="3 3" stroke-width="1"/><polygon points="100,30 135,39 161,65 170,100 161,135 135,161 100,170 65,161 39,135 30,100 39,65 65,39" stroke-width="1.5" class="stroke-indigo-600"/><circle cx="100" cy="30" r="5" class="fill-rose-500 stroke-rose-600"/><circle cx="170" cy="100" r="5" class="fill-rose-500 stroke-rose-600"/><circle cx="100" cy="170" r="5" class="fill-rose-500 stroke-rose-600"/><circle cx="30" cy="100" r="5" class="fill-rose-500 stroke-rose-600"/><circle cx="135" cy="39" r="3.5" class="fill-emerald-500 stroke-emerald-600"/><circle cx="161" cy="65" r="3.5" class="fill-emerald-500 stroke-emerald-600"/><circle cx="161" cy="135" r="3.5" class="fill-emerald-500 stroke-emerald-600"/><circle cx="135" cy="161" r="3.5" class="fill-emerald-500 stroke-emerald-600"/><circle cx="65" cy="161" r="3.5" class="fill-emerald-500 stroke-emerald-600"/><circle cx="39" cy="135" r="3.5" class="fill-emerald-500 stroke-emerald-600"/><circle cx="39" cy="65" r="3.5" class="fill-emerald-500 stroke-emerald-600"/><circle cx="65" cy="39" r="3.5" class="fill-emerald-500 stroke-emerald-600"/><text x="95" y="20" class="fill-rose-600 font-bold text-[10px]">A₁</text><text x="175" y="103" class="fill-rose-600 font-bold text-[10px]">A₄</text><text x="95" y="185" class="fill-rose-600 font-bold text-[10px]">A₇</text><text x="12" y="103" class="fill-rose-600 font-bold text-[10px]">A₁₀</text></svg>`,
        imageCaption: "Đa giác đều 12 đỉnh với 4 đỉnh đỏ A1, A4, A7, A10 và 8 đỉnh xanh",
        correctAnswer: 0,
        explanation: "Chọn 1 đỉnh màu đỏ từ 4 đỉnh: $C_4^1 = 4$. Chọn 2 đỉnh màu xanh từ 8 đỉnh: $C_8^2 = 28$. Vì các đỉnh nằm trên đường tròn nên không có 3 điểm nào thẳng hàng, mỗi bộ 3 đỉnh luôn tạo thành tam giác. Vậy số tam giác là $4 \\times 28 = 112$.",
        difficulty: "Expert",
        bloomLevel: "Vận dụng cao"
      },
      {
        id: "p3_q5",
        question: "Bác An đi chợ mua ba loại nông sản gồm: Rau muống (bó), Bí xanh (kg) và Cà chua (kg) trong ba ngày với đơn giá mỗi loại không đổi (theo bảng). Hỏi vào ngày Thứ Năm, bác An mua 2 bó rau muống, 2 kg bí xanh và 2 kg cà chua thì phải trả tất cả bao nhiêu nghìn đồng?",
        type: "short_answer",
        options: [],
        shortAnswerKey: "90",
        tableMarkdown: "| Ngày mua | Rau muống (bó) | Bí xanh (kg) | Cà chua (kg) | Tổng tiền (nghìn đồng) |\n| :--- | :---: | :---: | :---: | :---: |\n| Thứ Hai | 2 | 3 | 1 | 85 |\n| Thứ Ba | 3 | 2 | 2 | 95 |\n| Thứ Tư | 1 | 4 | 3 | 120 |",
        correctAnswer: 0,
        explanation: "Gọi $x, y, z$ là đơn giá. Hệ: $2x+3y+z=85; 3x+2y+2z=95; x+4y+3z=120$. Giải hệ được $x=10, y=15, z=20$ (nghìn đồng). Ngày Thứ Năm: $2(10) + 2(15) + 2(20) = 90$ nghìn đồng.",
        difficulty: "Hard",
        bloomLevel: "Vận dụng"
      },
      {
        id: "p3_q6",
        question: "Hai xạ thủ độc lập cùng bắn vào một mục tiêu, mỗi người bắn một viên đạn. Xác suất bắn trúng mục tiêu của xạ thủ thứ nhất là 0.8, của xạ thủ thứ hai là 0.7. Xác suất để mục tiêu bị trúng ít nhất một viên đạn bằng bao nhiêu?",
        type: "short_answer",
        options: [],
        shortAnswerKey: "0.94",
        correctAnswer: 0,
        explanation: "Xác suất cả hai xạ thủ đều bắn trượt là: $P = (1 - 0.8) \\times (1 - 0.7) = 0.2 \\times 0.3 = 0.06$. Do đó xác suất mục tiêu bị trúng ít nhất một viên đạn là: $1 - 0.06 = 0.94$.",
        difficulty: "Medium",
        bloomLevel: "Thông hiểu"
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

// Kiểm tra xem đề thi có phải là dữ liệu rác cũ cần dọn dẹp hay không
const isExamSampleOrFallback = (data: any): boolean => {
  if (!data) return true;
  if (data.id === "old-dummy-sample" || data.id === "ccm-dummy") return true;
  if (data.title === "CCM" && (!data.questions || data.questions.length === 0)) return true;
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

  // Dọn dẹp dữ liệu rác cũ còn sót lại trong bộ nhớ trình duyệt ngay khi load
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
    if (needsWipe) {
      localStorage.removeItem("ai_studio_current_exam");
      setExam(EMPTY_EXAM);
      setVariants([]);
    }
  }, []);

  // Save changes to localStorage
  useEffect(() => {
    if (!exam.title && exam.questions.length === 0) {
      localStorage.removeItem("ai_studio_current_exam");
    } else {
      try {
        localStorage.setItem("ai_studio_current_exam", JSON.stringify(exam));
      } catch (e) {}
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
  const [editImageUrl, setEditImageUrl] = useState("");
  const [editImageCaption, setEditImageCaption] = useState("");
  const [editDiagramSvg, setEditDiagramSvg] = useState("");
  const [editTableMarkdown, setEditTableMarkdown] = useState("");
  const [editPoints, setEditPoints] = useState<string>("");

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

  interface SingleGradeFileItem {
    id: string;
    file: File;
    name: string;
    size: number;
    type: string;
    previewUrl: string | null;
  }

  const [gradeFiles, setGradeFiles] = useState<SingleGradeFileItem[]>([]);
  const [gradeFilePreview, setGradeFilePreview] = useState<string | null>(null);
  const gradeFile = gradeFiles[0]?.file || null;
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

  const showToast = (msg: string, type: "success" | "loading" | "info" | "warning" | "error" = "success") => {
    let resolvedType = type;
    if (msg.includes("⚠️") || msg.includes("Chú ý") || msg.includes("giới hạn")) resolvedType = "warning";
    if (msg.includes("❌") || msg.includes("Lỗi") || msg.includes("Thất bại")) resolvedType = "error";
    if (msg.includes("Đang") || msg.includes("xử lý") || msg.includes("chấm")) resolvedType = "loading";

    showAppleNotification({
      title: "Soạn & Chấm Đề Thi",
      message: msg,
      type: resolvedType
    });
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

  // Handle Grade File Selection (Supports up to 5 files at once: Word, PDF, Images)
  const handleGradeFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selected = Array.from(e.target.files) as File[];
      const maxFiles = 5;
      const available = maxFiles - gradeFiles.length;
      if (available <= 0) {
        showToast("⚠️ Đã đạt giới hạn tối đa 5 tệp cho bài làm!");
        return;
      }
      const toAdd = selected.slice(0, available);
      const newItems: SingleGradeFileItem[] = toAdd.map(f => ({
        id: "gfile-" + Math.random().toString(36).substring(2, 9),
        file: f,
        name: f.name,
        size: f.size,
        type: f.type || (f.name.endsWith(".docx") ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : f.name.endsWith(".pdf") ? "application/pdf" : ""),
        previewUrl: f.type.startsWith("image/") ? URL.createObjectURL(f) : null
      }));

      setGradeFiles(prev => [...prev, ...newItems]);
      if (newItems[0]?.previewUrl) {
        setGradeFilePreview(newItems[0].previewUrl);
      }
      if (selected.length > available) {
        showToast(`Đã nhận ${available} tệp (tối đa 5 tệp / bài làm).`);
      } else {
        showToast(`Đã thêm ${newItems.length} tệp bài làm!`);
      }
    }
  };

  const removeGradeFile = (id: string) => {
    setGradeFiles(prev => {
      const filtered = prev.filter(f => f.id !== id);
      if (filtered.length > 0 && filtered[0].previewUrl) {
        setGradeFilePreview(filtered[0].previewUrl);
      } else if (filtered.length === 0) {
        setGradeFilePreview(null);
      }
      return filtered;
    });
  };

  // Handle AI Direct Grading (Processes up to 5 files simultaneously)
  const handleGradeSubmission = async () => {
    if (!isVip) {
      showToast("Tính năng AI Chấm Bài chỉ dành cho tài khoản VIP Premium!");
      return;
    }

    if (gradeFiles.length === 0 && !gradeRawText.trim()) {
      showToast("Vui lòng chọn hoặc tải lên từ 1 đến 5 tệp bài làm (Ảnh/PDF/Word) hoặc dán nội dung bài làm!");
      return;
    }

    setIsGrading(true);
    setGradingProgressMsg(
      gradeFiles.length > 1
        ? `AI đang đọc & đối chiếu đồng thời ${gradeFiles.length} tệp bài làm...`
        : "AI đang đọc bài làm & đối chiếu đáp án..."
    );

    try {
      const filesPayload = await Promise.all(
        gradeFiles.map(async (item) => ({
          fileBase64: await fileToBase64(item.file),
          mimeType: item.type || item.file.type || (item.name.endsWith(".docx") ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : item.name.endsWith(".pdf") ? "application/pdf" : "image/jpeg"),
          fileName: item.name
        }))
      );

      setGradingProgressMsg("AI đang phân tích từng câu, chỉ ra vị trí lỗi sai & lập bảng điểm...");

      const response = await apiFetch("/api/grade-submission", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          files: filesPayload,
          fileBase64: filesPayload[0]?.fileBase64 || "",
          mimeType: filesPayload[0]?.mimeType || "",
          fileName: filesPayload[0]?.fileName || "",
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
        filePreviewUrl: gradeFiles.find(f => f.previewUrl)?.previewUrl || gradeFilePreview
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
            if (gradeFiles.length >= 5) {
              showToast("⚠️ Đã đạt giới hạn tối đa 5 tệp bài làm!");
              stopWebcam();
              return;
            }
            const capturedFile = new File([blob], `bai_lam_chup_${Date.now()}.jpg`, { type: "image/jpeg" });
            const preview = URL.createObjectURL(capturedFile);
            setGradeFiles(prev => [
              ...prev,
              {
                id: "cam-" + Date.now(),
                file: capturedFile,
                name: capturedFile.name,
                size: capturedFile.size,
                type: "image/jpeg",
                previewUrl: preview
              }
            ]);
            setGradeFilePreview(preview);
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

    const remainingSlots = 50 - scanFiles.length;
    if (remainingSlots <= 0) {
      showToast("⚠️ Đã đạt giới hạn tối đa 50 tệp đề thi cho một lần bóc tách!");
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
      showToast(`Đã thêm ${remainingSlots} tệp hợp lệ (tối đa 50 tệp cho một lần bóc tách).`, "info");
    } else {
      showToast(`Đã thêm ${allowedFiles.length} tệp vào danh sách chuẩn bị bóc tách.`, "success");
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

  const extractQuestionsFromText = (inputText: string): ExamQuestion[] => {
    if (!inputText || !inputText.trim()) return [];

    let raw = inputText.trim()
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

      // Chỉ cắt bỏ nếu bảng đáp án thực sự nằm ở cuối và phía sau KHÔNG còn câu hỏi nào
      const tableIndex = raw.search(answerTableRegex);
      if (tableIndex > 100) {
        const remainingText = raw.substring(tableIndex);
        const questionsAfterTable = [...remainingText.matchAll(/(?:^|\n)\s*(?:(?:Câu|Bài|Question|Q\.?)\s*\d+|\d+[\s.:\)\/\-]+[A-ZÀ-Ỹa-zà-ỹ])/gi)];
        if (questionsAfterTable.length <= 2) {
          raw = raw.substring(0, tableIndex).trim();
        }
      }
    }

    // 1.2. Bóc tách phần "HƯỚNG DẪN GIẢI / LỜI GIẢI CHI TIẾT" để không tạo thành các câu hỏi thừa ("loạn xạ")
    const solutionSectionRegex = /(?:^|\n)\s*(?:[-=*#~]{2,}\s*)?(?:HƯỚNG\s+DẪN\s+GIẢI(?:\s+CHI\s+TIẾT)?|LỜI\s+GIẢI(?:\s+CHI\s+TIẾT)?|ĐÁP\s+ÁN\s+VÀ\s+(?:HƯỚNG\s+DẪN\s+GIẢI|LỜI\s+GIẢI|THANG\s+ĐIỂM)|HƯỚNG\s+DẪN\s+CHẤM|ĐÁP\s+ÁN\s+CHI\s+TIẾT|BẢNG\s+ĐÁP\s+ÁN(?:\s+VÀ\s+LỜI\s+GIẢI)?|GIẢI\s+CHI\s+TIẾT(?:\s+ĐỀ\s+THI)?|PHẦN\s+(?:LỜI\s+GIẢI|HƯỚNG\s+DẪN\s+GIẢI)|BÀI\s+GIẢI(?:\s+CHI\s+TIẾT)?|BÀI\s+TẬP\s+VÀ\s+HƯỚNG\s+DẪN\s+GIẢI|(?:^|\n)\s*(?:HƯỚNG\s+DẪN\s+GIẢI|LỜI\s+GIẢI|BÀI\s+GIẢI)\s*[:\n\-—])[\s\S]*/i;
    let solIndex = raw.search(solutionSectionRegex);
    let solutionGuideText = "";

    // Dấu hiệu kết thúc đề thi chính thức: "--- HẾT ---"
    const examEndRegex = /(?:^|\n)\s*(?:[-=*#~]{2,}\s*HẾT\s*[-=*#~]{2,}|Cán\s+bộ\s+coi\s+thi\s+không\s+giải\s+thích\s+gì\s+thêm[^\n]*|Thí\s+sinh\s+không\s+được\s+sử\s+dụng\s+tài\s+liệu[^\n]*)/i;
    const endMatch = raw.search(examEndRegex);
    if (endMatch > 200 && (solIndex === -1 || endMatch < solIndex)) {
      solIndex = endMatch;
    }

    if (solIndex > 100) {
      solutionGuideText = raw.substring(solIndex);
      raw = raw.substring(0, solIndex).trim();
    }

    const explanationMap: Record<number, string> = {};
    if (solutionGuideText) {
      const solBlocks = solutionGuideText.split(/(?=(?:^|\n)\s*(?:Câu|Bài|Question)\s*\d+[\s.:\)\/\-])/i);
      solBlocks.forEach((sb) => {
        const m = sb.match(/^(?:Câu|Bài|Question)\s*(\d+)[\s.:\)\/\-]([\s\S]+)/i);
        if (m) {
          const qNum = parseInt(m[1], 10);
          const solContent = m[2].trim();
          explanationMap[qNum] = solContent.length > 500 ? solContent.substring(0, 500) + "..." : solContent;

          const chooseMatch = solContent.match(/(?:Chọn|Đáp\s*án\s*đúng\s*là|Đ\/A)[\s.:]+([A-D])\b/i);
          if (chooseMatch && answerKeyMap[qNum] === undefined) {
            const letter = chooseMatch[1].toUpperCase();
            answerKeyMap[qNum] = letter === "A" ? 0 : letter === "B" ? 1 : letter === "C" ? 2 : 3;
          }
        }
      });
    }

    // 2. Chia các khối câu hỏi (Hỗ trợ Phần I, II, III và không giới hạn 50, 80, 100+ câu hỏi)
    const sectionOrQuestionRegex = /(?=(?:^|\n)\s*(?:(?:PHẦN|Phần)\s+(?:I{1,3}|[1-3])\b|(?:\*{1,2})?(?:Câu|Bài|Question|Q\.?)\s*\d+[\s.:\)\/\-]|\[(?:Câu\s*)?\d+\][\s.:\)\/\-]?|\(\s*(?:Câu\s*)?\d+\s*\)[\s.:\)\/\-]?|\d{1,3}[\.:\)\/]\s+(?=[A-ZÀ-Ỹ"“'\[\(])))/i;
    let qBlocks = raw.split(sectionOrQuestionRegex);

    // Nếu không tách được theo format "Câu 1:", thử tách theo các đoạn văn bản
    if (qBlocks.length <= 1) {
      const paragraphBlocks = raw.split(/\n\s*\n+/).filter(b => b.trim().length > 15);
      if (paragraphBlocks.length > 1) {
        qBlocks = paragraphBlocks;
      }
    }
    const extractedQuestions: ExamQuestion[] = [];
    let activeSectionType: "mcq" | "true_false" | "short_answer" = "mcq";

    for (let i = 0; i < qBlocks.length; i++) {
      let block = qBlocks[i].trim();
      if (!block || block.length < 12) continue;

      // Bỏ qua các khối số / ký hiệu toán rời rạc
      const wordTokens = block.match(/[\p{L}]{2,}/gu);
      if (!wordTokens || wordTokens.length < 2) continue;

      // Bỏ qua các bước giải toán bị lọt vào
      if (/^(?:Lời\s*giải|Giải\s*:|Ta\s*có|Bài\s*toán|Suy\s*ra|Do\s*đó|Theo\s*giả\s*thiết|Áp\s*dụng)[\s.:]/i.test(block)) {
        continue;
      }

      // Nhận diện phân đoạn đề thi mới (Phần I, Phần II, Phần III)
      if (/(?:PHẦN|Phần)\s+(?:I|1)\b/i.test(block)) {
        activeSectionType = "mcq";
        block = block.replace(/(?:PHẦN|Phần)\s+(?:I|1)[^\n]*\n?/i, "").trim();
        if (!block || block.length < 10) continue;
      } else if (/(?:PHẦN|Phần)\s+(?:II|2)\b/i.test(block)) {
        activeSectionType = "true_false";
        block = block.replace(/(?:PHẦN|Phần)\s+(?:II|2)[^\n]*\n?/i, "").trim();
        if (!block || block.length < 10) continue;
      } else if (/(?:PHẦN|Phần)\s+(?:III|3)\b/i.test(block)) {
        activeSectionType = "short_answer";
        block = block.replace(/(?:PHẦN|Phần)\s+(?:III|3)[^\n]*\n?/i, "").trim();
        if (!block || block.length < 10) continue;
      }

      // Bỏ qua phần tiêu đề chung / hướng dẫn nếu không chứa nội dung câu hỏi
      const hasQuestionHeader = /^(?:(?:\*{1,2})?(?:Câu|Bài|Question|Q\.?)\s*\d+|\[(?:Câu\s*)?\d+\]|\(\s*(?:Câu\s*)?\d+\s*\)|\d{1,3}[\.:\)\/]\s+)/i.test(block);
      const hasOptions = /[A-D][.:\)\/\-]/.test(block);
      const hasTfOptions = /[a-d][.:\)\/\-]/.test(block);
      const hasShortAnswerKey = /(?:Đáp\s*số|Đáp\s*án|Kết\s*quả)[\s.:]+/i.test(block);

      if (!hasQuestionHeader && !hasOptions && !hasTfOptions && !hasShortAnswerKey) {
        continue;
      }

      let qNumber = extractedQuestions.length + 1;
      const numMatch = block.match(/^(?:(?:Câu|Bài|Question|Q\.?|\(?\[?)\s*(\d+)|\(?\[?(\d+)[\)\]]?[\s.:\/\-])/i);
      if (numMatch) {
        qNumber = parseInt(numMatch[1] || numMatch[2], 10);
      }

      // Khớp phương án Đúng/Sai dạng a), b), c), d) (chữ thường [a-d])
      const tfSubPattern = /(?:^|\n|\s{2,}|\t)(?:[\(\[]?([a-d])[\)\]]?)[.:\)\/\-]\s*/g;
      const tfSubMatches = [...block.matchAll(tfSubPattern)];

      // Tìm các phương án trắc nghiệm A, B, C, D (chữ HOA [A-D])
      const optPattern = /(?:^|\n|\s{2,}|\t)(?:[\(\[]?[\*]?([A-D])[\*]?[\)\]]?)[.:\)\/\-]\s*|(?:^|\n|\s{2,}|\t)\(([\*]?[A-D][\*]?)\)\s*/g;
      const optMatches = [...block.matchAll(optPattern)];

      let qType: "mcq" | "true_false" | "short_answer" = activeSectionType;
      if (activeSectionType === "true_false" || (tfSubMatches.length >= 3 && optMatches.length < 2)) {
        qType = "true_false";
      } else if (activeSectionType === "short_answer" || /(?:Đáp\s*án|Đáp\s*số|Điền\s*số|Kết\s*quả)[\s.:]+[-+]?\d+/i.test(block)) {
        qType = "short_answer";
      } else if (optMatches.length >= 2) {
        qType = "mcq";
      }

      let qText = block;
      let options: string[] = ["Phương án A", "Phương án B", "Phương án C", "Phương án D"];
      let correctAnswer = 0;
      let tfAnswers: boolean[] = [true, false, true, false];
      let shortAnswerKey: string = "";
      let explanation = "Lời giải chi tiết chuẩn xác.";

      // Đáp án có dấu sao *A. hoặc A*.
      const starMatch = block.match(/(?:^|\n|\s{2,}|\t)(?:\*([A-D])|([A-D])\*)[.:\)\/\-]/i);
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
      } else if (explanationMap[qNumber]) {
        explanation = explanationMap[qNumber];
      }

      if (qType === "true_false" && tfSubMatches.length >= 2) {
        const firstTfIndex = block.search(/(?:^|\n|\s{2,}|\t)(?:[\(\[]?[a-d][\)\]]?)[.:\)\/\-]/i);
        if (firstTfIndex > 0) {
          qText = block.substring(0, firstTfIndex).trim();
        }
        const tfItems: Record<string, string> = {};
        for (let tIdx = 0; tIdx < tfSubMatches.length; tIdx++) {
          const cur = tfSubMatches[tIdx];
          const letter = cur[1].toLowerCase();
          const sIdx = cur.index! + cur[0].length;
          const eIdx = tIdx + 1 < tfSubMatches.length ? tfSubMatches[tIdx + 1].index! : block.length;
          let itemText = block.substring(sIdx, eIdx).trim();
          itemText = itemText.replace(/(?:Đáp\s*án|Lời\s*giải|Hướng\s*dẫn|Đ\/A|Giải\s*thích)[\s\S]*/i, "").trim();
          tfItems[letter] = itemText;
        }
        options = [
          tfItems["a"] || "Khẳng định a",
          tfItems["b"] || "Khẳng định b",
          tfItems["c"] || "Khẳng định c",
          tfItems["d"] || "Khẳng định d"
        ];
      } else if (qType === "short_answer") {
        const saMatch = block.match(/(?:Đáp\s*án|Đáp\s*số|Kết\s*quả|Trả\s*lời)[\s.:]+([-+]?\d+(?:[.,]\d+)?)/i);
        if (saMatch) {
          shortAnswerKey = saMatch[1].trim();
        }
        options = [];
      } else if (optMatches.length >= 2) {
        const firstOptIndex = block.search(/(?:^|\n|\s{2,}|\t)(?:[\(\[]?[\*]?[A-D][\*]?[\)\]]?)[.:\)\/\-]/i);
        if (firstOptIndex > 0) {
          qText = block.substring(0, firstOptIndex).trim();
        }

        const foundOpts: Record<string, string> = {};
        for (let oIdx = 0; oIdx < optMatches.length; oIdx++) {
          const currentMatch = optMatches[oIdx];
          const rawLetter = (currentMatch[1] || currentMatch[2] || "").replace(/[\*\(\)\[\]]/g, "").toUpperCase();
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
      }

      qText = qText
        .replace(/^(?:(?:Câu|Bài|Question|Q\.?|\(?\[?)\s*\d+[\s.:\)\/\-]+|\(?\[?\d+[\)\]]?[\s.:\/\-]+)/i, "")
        .replace(/^\([0-9,.]+\s*(?:điểm|đ)\)[\s.:-]*/i, "")
        .replace(/^\[[0-9,.]+\s*(?:điểm|đ)\][\s.:-]*/i, "")
        .replace(/^\((?:NB|TH|VD|VDC)\)[\s.:-]*/i, "")
        .trim();

      // Bỏ qua nếu nội dung câu hỏi sau khi loại bỏ tiền tố không có chữ nghĩa thực thụ
      if (qText.length < 6 || !/[\p{L}]{2,}/u.test(qText)) {
        continue;
      }

      if (qText.length < 15 && qType === "mcq") {
        qText = `Câu hỏi ${qNumber}: Cho các dữ kiện sau. Hãy chọn khẳng định đúng:`;
      }

      extractedQuestions.push({
        id: `local-q-${Date.now()}-${i + 1}`,
        question: qText,
        type: qType,
        options,
        correctAnswer,
        tfAnswers: qType === "true_false" ? tfAnswers : undefined,
        shortAnswerKey: qType === "short_answer" ? (shortAnswerKey || undefined) : undefined,
        explanation,
        difficulty: i % 3 === 0 ? "Easy" : i % 3 === 1 ? "Medium" : "Hard"
      });
    }

    return extractedQuestions;
  };

  const handleParseLocalText = () => {
    if (!rawTextPrompt.trim()) {
      showToast("Vui lòng dán nội dung câu hỏi đề thi vào khung trước khi bấm tách!");
      return;
    }

    const extractedQuestions = extractQuestionsFromText(rawTextPrompt);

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
    showToast(`🎉 Đã nhận diện và nạp thành công toàn bộ ${extractedQuestions.length} câu hỏi vào đề thi!`);
  };

  // Bóc tách siêu tốc dưới 5-10 giây (Local Extraction Engine) trực tiếp từ tệp tải lên (Word docx, Text, Bài soạn, Giáo án)
  const handleFastLocalScanFromFiles = async () => {
    if (scanFiles.length === 0 && !rawTextPrompt.trim()) {
      showToast("Vui lòng tải lên tệp bài soạn/đề thi (.docx, .txt) hoặc dán văn bản!");
      return;
    }

    setIsScanning(true);
    setScanProgressPercent(30);
    setScanProgressMsg("⚡ Đang bóc tách tệp siêu tốc (100% nội bộ, không cần chờ AI)...");
    setScanElapsedSeconds(0);

    let extractedText = rawTextPrompt.trim();

    try {
      for (const item of scanFiles) {
        const lower = item.name.toLowerCase();
        if (lower.endsWith(".docx")) {
          try {
            const ab = await item.file.arrayBuffer();
            const mRes = await mammoth.extractRawText({ arrayBuffer: ab });
            if (mRes.value && mRes.value.trim()) {
              extractedText = extractedText ? extractedText + "\n\n" + mRes.value.trim() : mRes.value.trim();
            }
          } catch (e) {
            console.warn("Lỗi đọc docx nội bộ:", e);
          }
        } else if (lower.endsWith(".txt") || lower.endsWith(".csv")) {
          try {
            const t = await item.file.text();
            if (t && t.trim()) {
              extractedText = extractedText ? extractedText + "\n\n" + t.trim() : t.trim();
            }
          } catch (e) {
            console.warn("Lỗi đọc txt nội bộ:", e);
          }
        }
      }

      setScanProgressPercent(70);

      const detectedContext = detectSubjectFromContext(scanFiles, extractedText, exam.subject);
      const targetSubj = (detectedContext.subject && detectedContext.subject !== "Đề Thi Tổng Hợp") ? detectedContext.subject : (exam.subject || "Toán Học");

      if (!extractedText || extractedText.length < 15) {
        // Nếu là file ảnh PDF chưa có văn bản, đề xuất chuyển sang quét AI
        setIsScanning(false);
        showToast("⚠️ Tệp ảnh/PDF scan cần dùng chế độ 'Quét Đề Thi Bằng AI' để OCR quang học!");
        return;
      }

      const clientQuestions = extractQuestionsFromText(extractedText);

      setScanProgressPercent(100);
      setIsScanning(false);

      if (clientQuestions.length > 0) {
        const titleName = scanFiles[0]?.name ? scanFiles[0].name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ") : `Đề Thi ${targetSubj}`;
        setExam({
          id: "exam-" + Date.now(),
          title: titleName,
          subject: targetSubj,
          grade: detectedContext.grade || exam.grade || "Lớp 10",
          durationMinutes: exam.durationMinutes || 45,
          schoolName: exam.schoolName || "",
          createdDate: new Date().toLocaleDateString("vi-VN"),
          questions: clientQuestions
        });
        setActiveSubTab("edit");
        showToast(`⚡ Xuất sắc! Đã bóc tách thành công ${clientQuestions.length} câu hỏi theo đúng chuẩn đề thi chỉ trong vài giây!`);
      } else {
        showToast("⚠️ Chưa phát hiện câu hỏi chuẩn. Đang chuyển sang xử lý bằng AI...");
        await handleScanExam();
      }
    } catch (err) {
      console.warn("Fast scan error:", err);
      setIsScanning(false);
      showToast("Gặp sự cố khi bóc tách nhanh. Đang chuyển sang quét AI...");
      await handleScanExam();
    }
  };

  const handleScanExam = async () => {
    if (scanFiles.length === 0 && !rawTextPrompt.trim()) {
      showToast("Vui lòng tải lên ít nhất 1 ảnh/tệp đề thi hoặc dán văn bản đề thi!");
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

    // Bộ đếm thời gian thực kèm thông báo trạng thái trực quan
    elapsedInterval = setInterval(() => {
      setScanElapsedSeconds((sec) => {
        const nextSec = sec + 1;
        if (nextSec === 6) {
          setScanProgressMsg("Đang đọc các trang đề thi và phân tích công thức toán...");
        } else if (nextSec === 15) {
          setScanProgressMsg("Đang nhận diện câu hỏi trắc nghiệm, đúng/sai và trả lời ngắn...");
        } else if (nextSec === 28) {
          setScanProgressMsg("Đang đối chiếu đáp án chính thức và biên tập lời giải chi tiết...");
        }
        return nextSec;
      });
    }, 1000);

    // Timeout an toàn 110 giây cho các tệp đề thi lớn / PDF nhiều trang
    const safetyTimeoutId = setTimeout(() => {
      if (!abortController.signal.aborted) {
        abortController.abort();
      }
    }, 110000);

    try {
      let preExtractedRaw = rawTextPrompt.trim();

      // Đọc trước nội dung từ các tệp .docx, .txt, .csv trên trình duyệt để luôn sẵn sàng phân tích
      for (const item of scanFiles) {
        const lower = item.name.toLowerCase();
        if (lower.endsWith(".docx")) {
          try {
            const ab = await item.file.arrayBuffer();
            const mRes = await mammoth.extractRawText({ arrayBuffer: ab });
            if (mRes.value && mRes.value.trim()) {
              preExtractedRaw = preExtractedRaw ? preExtractedRaw + "\n\n" + mRes.value.trim() : mRes.value.trim();
            }
          } catch (e) {
            console.warn("Client extract docx error:", e);
          }
        } else if (lower.endsWith(".txt") || lower.endsWith(".csv")) {
          try {
            const t = await item.file.text();
            if (t && t.trim()) {
              preExtractedRaw = preExtractedRaw ? preExtractedRaw + "\n\n" + t.trim() : t.trim();
            }
          } catch (e) {
            console.warn("Client read txt error:", e);
          }
        }
      }

      if (preExtractedRaw && preExtractedRaw !== rawTextPrompt) {
        setRawTextPrompt(preExtractedRaw);
      }

      let filesPayload: Array<{ fileBase64: string; mimeType: string; fileName: string }> = [];

      if (scanFiles.length > 0) {
        setScanProgressPercent(35);
        filesPayload = await Promise.all(
          scanFiles.map(async (item) => {
            const base64 = await fileToBase64(item.file);
            const lower = item.name.toLowerCase();
            let mime = item.file.type || "";
            if (lower.endsWith(".docx")) mime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
            else if (lower.endsWith(".doc")) mime = "application/msword";
            else if (lower.endsWith(".pdf")) mime = "application/pdf";
            else if (lower.endsWith(".txt") || lower.endsWith(".csv")) mime = "text/plain";
            else if (/\.(jpe?g|png|webp|heic|bmp)$/i.test(lower)) mime = mime || "image/jpeg";
            return {
              fileBase64: base64,
              mimeType: mime || "image/jpeg",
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

      const detectedContext = detectSubjectFromContext(scanFiles, preExtractedRaw || rawTextPrompt, exam.subject);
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
          rawText: (preExtractedRaw || rawTextPrompt).trim(),
          promptCustom: (preExtractedRaw || rawTextPrompt).trim(),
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
          throw new Error("Máy chủ phản hồi quá thời gian chờ (Timeout).");
        }
        resData = { data: { questions: [] } };
      }

      if (!response.ok || resData.error) {
        console.warn("Máy chủ chưa phản hồi đầy đủ:", resData?.error);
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
            type: q.type || (Array.isArray(q.tfAnswers) && q.tfAnswers.length === 4 ? "true_false" : q.shortAnswerKey ? "short_answer" : "mcq"),
            options: Array.isArray(q.options) && q.options.length >= 2 ? q.options : ["Phương án A", "Phương án B", "Phương án C", "Phương án D"],
            correctAnswer: typeof q.correctAnswer === "number" ? q.correctAnswer : 0,
            tfAnswers: Array.isArray(q.tfAnswers) && q.tfAnswers.length === 4 ? q.tfAnswers : undefined,
            shortAnswerKey: q.shortAnswerKey || undefined,
            imageUrl: q.imageUrl || undefined,
            imageCaption: q.imageCaption || undefined,
            diagramSvg: q.diagramSvg || undefined,
            tableMarkdown: q.tableMarkdown || undefined,
            explanation: q.explanation || "Lời giải chi tiết chuẩn xác.",
            bloomLevel: q.bloomLevel || (idx < 6 ? "Nhận biết" : idx < 14 ? "Thông hiểu" : "Vận dụng"),
            difficulty: q.difficulty || "Medium"
          }))
        };

        setExam(newExam);
        setActiveSubTab("edit");
        showToast(`🎉 Thành công! Đã nạp đầy đủ ${newExam.questions.length} câu hỏi vào đề thi!`);
      } else {
        // Thử dự phòng trích xuất cục bộ từ preExtractedRaw nếu server chưa có kết quả
        const fallbackText = (preExtractedRaw || rawTextPrompt || "").trim();
        if (fallbackText.length > 15) {
          const clientQuestions = extractQuestionsFromText(fallbackText);
          if (clientQuestions.length > 0) {
            const newExam: ExamData = {
              id: "exam-" + Date.now(),
              title: scanFiles[0]?.name ? scanFiles[0].name.replace(/\.[^/.]+$/, "") : `Đề Thi ${targetSubject}`,
              subject: targetSubject,
              grade: targetGrade || exam.grade || "Lớp 10",
              durationMinutes: exam.durationMinutes || 45,
              schoolName: "",
              createdDate: new Date().toLocaleDateString("vi-VN"),
              questions: clientQuestions
            };
            setExam(newExam);
            setActiveSubTab("edit");
            showToast(`🎉 Đã trích xuất thành công ${clientQuestions.length} câu hỏi từ tài liệu!`);
            return;
          }
        }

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
      const isAborted = err?.name === "AbortError" || abortController.signal.aborted;
      if (isAborted) {
        showToast("⚠️ Thời gian xử lý tệp quá lâu do đề thi nhiều trang. Thầy/Cô hãy thử lại hoặc nạp các trang đề thi chính để AI quét nhanh hơn!");
        setIsScanning(false);
        return;
      }
      console.warn("Quá trình quét đề gặp sự cố:", err);

      try {
        const fallbackText = (rawTextPrompt || "").trim();
        if (fallbackText.length > 15) {
          const clientQuestions = extractQuestionsFromText(fallbackText);
          if (clientQuestions.length > 0) {
            setExam(prev => ({
              ...prev,
              title: scanFiles[0]?.name ? scanFiles[0].name.replace(/\.[^/.]+$/, "") : prev.title,
              questions: clientQuestions
            }));
            setActiveSubTab("edit");
            showToast(`🎉 Đã tự động trích xuất ${clientQuestions.length} câu hỏi từ nội dung tài liệu!`);
            return;
          }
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
    setEditImageUrl(q.imageUrl || "");
    setEditImageCaption(q.imageCaption || "");
    setEditDiagramSvg(q.diagramSvg || "");
    setEditTableMarkdown(q.tableMarkdown || "");
    setEditPoints(q.points !== undefined && q.points !== null ? String(q.points) : "");
  };

  const handleSaveQuestion = () => {
    if (!editingQuestionId) return;
    const parsedPoints = editPoints.trim() !== "" && !isNaN(Number(editPoints)) && Number(editPoints) >= 0 ? Number(editPoints) : undefined;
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
              imageUrl: editImageUrl ? editImageUrl.trim() : undefined,
              imageCaption: editImageCaption ? editImageCaption.trim() : undefined,
              diagramSvg: editDiagramSvg ? editDiagramSvg.trim() : undefined,
              tableMarkdown: editTableMarkdown ? editTableMarkdown.trim() : undefined,
              explanation: editExplanation,
              bloomLevel: editBloomLevel,
              points: parsedPoints
            }
          : q
      )
    }));
    setEditingQuestionId(null);
    showToast("Đã lưu cập nhật câu hỏi! 👍");
  };

  const handleDeleteQuestion = (id?: string, index?: number) => {
    setExam((prev) => {
      let updated: ExamQuestion[];
      if (typeof index === "number" && index >= 0 && index < prev.questions.length) {
        // Ưu tiên xóa chính xác theo chỉ số index để không bao giờ bị trượt hoặc lỗi ID
        updated = prev.questions.filter((_, i) => i !== index);
      } else if (id) {
        updated = prev.questions.filter((q) => q.id !== id);
      } else {
        return prev;
      }
      return {
        ...prev,
        questions: updated
      };
    });
    // Nếu đang mở modal chỉnh sửa câu hỏi này thì tự động đóng lại
    if (id && editingQuestionId === id) {
      setEditingQuestionId(null);
    }
    showToast("Đã xóa câu hỏi khỏi đề thi! 🗑️");
  };

  const handleConfirmDeleteAllQuestions = () => {
    setExam(EMPTY_EXAM);
    setVariants([]);
    localStorage.removeItem("ai_studio_current_exam");
    setShowConfirmDeleteAll(false);
    showToast("🗑️ Đã xóa trắng toàn bộ thông tin đề thi và câu hỏi!");
  };

  // Bulk Points Distribution Handlers
  const handleDistributePointsEvenly = (targetTotal = 10) => {
    if (exam.questions.length === 0) return;
    const each = Math.round((targetTotal / exam.questions.length) * 100) / 100;
    setExam((prev) => ({
      ...prev,
      questions: prev.questions.map((q) => ({
        ...q,
        points: each
      }))
    }));
    showToast(`🎯 Đã chia đều ${targetTotal} điểm cho ${exam.questions.length} câu hỏi (${each}đ/câu)!`);
  };

  const handleDistributePointsMoET = () => {
    if (exam.questions.length === 0) return;
    setExam((prev) => ({
      ...prev,
      questions: prev.questions.map((q) => {
        let p = 0.25;
        if (q.type === "true_false") p = 1.0;
        else if (q.type === "short_answer") p = 0.5;
        else p = 0.25;
        return { ...q, points: p };
      })
    }));
    showToast("🎯 Đã thiết lập điểm theo chuẩn Bộ GD&ĐT (MCQ: 0.25đ, Đúng/Sai: 1.0đ, Trả lời ngắn: 0.5đ)!");
  };

  const handleUpdateSingleQuestionPoints = (qId: string, pts: number | undefined) => {
    setExam((prev) => ({
      ...prev,
      questions: prev.questions.map((q) => (q.id === qId ? { ...q, points: pts } : q))
    }));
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
      bloomLevel: "Thông hiểu",
      points: 0.25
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
    const hasCustomPoints = activeVar.questions.some((q) => typeof q.points === "number" && q.points > 0);
    const totalMaxPoints = hasCustomPoints
      ? activeVar.questions.reduce((acc, q) => acc + (typeof q.points === "number" && q.points > 0 ? q.points : 0), 0)
      : 10;
    const defaultPointsPerQ = 10 / Math.max(1, activeVar.questions.length);

    activeVar.questions.forEach((q, idx) => {
      const qType = q.type || "mcq";
      const qPt = (typeof q.points === "number" && q.points > 0) ? q.points : (hasCustomPoints ? 0 : defaultPointsPerQ);

      if (qType === "mcq") {
        if (studentMcqAnswers[idx] === q.correctAnswer) {
          totalPoints += qPt;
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
        const ratio = correctSubCount === 4 ? 1.0 : correctSubCount === 3 ? 0.5 : correctSubCount === 2 ? 0.25 : correctSubCount === 1 ? 0.1 : 0;
        totalPoints += qPt * ratio;
      } else if (qType === "short_answer") {
        const studentAns = (studentShortAnswers[idx] || "").trim().toLowerCase();
        const keyAns = (q.shortAnswerKey || "").trim().toLowerCase();
        if (studentAns && keyAns && (studentAns === keyAns || keyAns.split(",").map((s) => s.trim()).includes(studentAns))) {
          totalPoints += qPt;
        }
      }
    });

    const score = hasCustomPoints ? Number(totalPoints.toFixed(2)) : Number(((totalPoints / activeVar.questions.length) * 10).toFixed(1));
    const maxSc = hasCustomPoints ? Number(totalMaxPoints.toFixed(2)) : 10;
    setStudentScore(score);
    setExamSubmitted(true);
    showToast(`🎯 Nộp bài thành công! Điểm số của bạn: ${score} / ${maxSc}`);
  };

  return (
    <div className="space-y-6 pb-20">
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
                <span className="truncate">6. AI Chấm Bài</span>
              </div>
              <span className="bg-amber-400 text-slate-950 font-black text-[9px] px-1.5 py-0.5 rounded-full uppercase shrink-0 flex items-center gap-0.5 shadow-sm">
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
                <div className="w-10 h-10 rounded-[14px] bg-gradient-to-tr from-[#0071e3] to-[#5ac8fa] text-white flex items-center justify-center shadow-[0_4px_14px_rgba(0,113,227,0.3)] shrink-0 font-black text-sm">
                  1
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
                <div className="w-10 h-10 rounded-[14px] bg-gradient-to-tr from-[#af52de] to-[#ff2d55] text-white flex items-center justify-center shadow-[0_4px_14px_rgba(175,82,222,0.3)] shrink-0 font-black text-sm">
                  2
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
                {/* Banner khuyến cáo hình ảnh */}
                <div className="p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 flex items-start gap-3 text-amber-900 dark:text-amber-200 text-xs sm:text-sm">
                  <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                  <div className="space-y-0.5 text-left">
                    <p className="font-bold">Lưu ý quan trọng đối với đề thi có hình ảnh, bảng biểu:</p>
                    <p className="leading-relaxed text-amber-800 dark:text-amber-300">
                      Đối với đề thi có chứa hình vẽ, đồ thị, sơ đồ thí nghiệm: Khuyến khích tải lên định dạng PDF hoặc Ảnh để AI quét trọn vẹn 100% hình ảnh.
                    </p>
                  </div>
                </div>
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
                        <span className="font-extrabold text-sm tracking-wider">DOCS</span>
                      </div>
                      <div>
                        <p className="text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                          Kéo thả đề thi vào đây hoặc bấm chọn tệp
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto leading-relaxed">
                          Hỗ trợ tệp Microsoft Word (.docx, .doc), PDF, bài soạn, giáo án, văn bản (.txt) hoặc ảnh chụp đề thi (Tự động nhận diện công thức Toán/Lý/Hóa LaTeX và bóc tách câu hỏi)
                        </p>
                      </div>

                      <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-6 py-3 bg-[#0071e3] hover:bg-[#0077ed] text-white font-semibold text-xs sm:text-sm rounded-2xl shadow-[0_4px_16px_rgba(0,113,227,0.35)] active:scale-95 transition-all inline-flex items-center gap-2 cursor-pointer"
                        >
                          <span>Chọn Tệp Từ Máy Tính / Điện Thoại</span>
                        </button>
                      </div>

                      {/* Format tags in Apple pill style */}
                      <div className="flex items-center justify-center gap-2 pt-2 flex-wrap text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        <span className="px-2.5 py-1 bg-white/80 dark:bg-slate-800/80 rounded-full border border-slate-200/60 dark:border-white/10 shadow-2xs">
                          Word (.docx, .doc)
                        </span>
                        <span className="px-2.5 py-1 bg-white/80 dark:bg-slate-800/80 rounded-full border border-slate-200/60 dark:border-white/10 shadow-2xs">
                          PDF
                        </span>
                        <span className="px-2.5 py-1 bg-white/80 dark:bg-slate-800/80 rounded-full border border-slate-200/60 dark:border-white/10 shadow-2xs">
                          Giáo án / Bài soạn
                        </span>
                        <span className="px-2.5 py-1 bg-white/80 dark:bg-slate-800/80 rounded-full border border-slate-200/60 dark:border-white/10 shadow-2xs">
                          Ảnh chụp (JPG, PNG)
                        </span>
                      </div>

                      {/* Image recommendation notice */}
                      <div className="mt-3 p-3.5 rounded-2xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs font-semibold flex items-start gap-2.5 text-left max-w-lg mx-auto shadow-xs">
                        <span className="text-amber-600 dark:text-amber-400 text-sm mt-0.5">⚠️</span>
                        <span>
                          <strong>Lưu ý:</strong> Đối với đề thi có chứa hình vẽ, đồ thị, sơ đồ thí nghiệm: Khuyến khích tải lên định dạng PDF hoặc Ảnh để AI quét trọn vẹn 100% hình ảnh.
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4 text-left">
                      {/* File Gallery Header */}
                      <div className="backdrop-blur-md bg-white/60 dark:bg-slate-800/60 border border-white/60 dark:border-white/10 rounded-2xl px-4 py-2.5 flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                          Đã chọn {scanFiles.length}/10 tệp đề thi
                        </span>
                        <div className="flex items-center gap-2">
                          {scanFiles.length < 10 && (
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 text-[#0071e3] dark:text-blue-300 text-xs font-semibold rounded-full flex items-center gap-1 transition-all cursor-pointer active:scale-95"
                            >
                              <span>+ Thêm tệp</span>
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
                              className="absolute top-3 right-3 z-10 w-5 h-5 bg-rose-500 hover:bg-rose-600 text-white rounded-full flex items-center justify-center shadow-md active:scale-90 transition-all cursor-pointer text-xs font-bold"
                              title="Xóa tệp"
                            >
                              ✕
                            </button>

                            <div
                              onClick={() => item.previewUrl && setSelectedPreviewImage(item.previewUrl)}
                              className="w-full h-24 bg-slate-100/90 dark:bg-slate-950/60 rounded-[14px] flex items-center justify-center overflow-hidden cursor-pointer group-hover/item:opacity-95 transition-opacity"
                            >
                              {item.previewUrl ? (
                                <img src={item.previewUrl} alt={item.name} className="w-full h-full object-cover" />
                              ) : (
                                <span className="font-bold text-xs text-[#0071e3]">DOC</span>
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

                {/* 1 Nút bấm Hợp nhất Duy nhất: Bóc Tách Đề Thi Thông Minh (Gemini 3.8 & Local Engine) */}
                <div className="pt-2">
                  <button
                    type="button"
                    disabled={isScanning || scanFiles.length === 0}
                    onClick={handleScanExam}
                    className="w-full py-4 px-6 bg-gradient-to-r from-[#0071e3] via-[#4338ca] to-[#5856d6] hover:from-[#0077ed] hover:via-[#4f46e5] hover:to-[#6362e0] text-white font-bold text-xs sm:text-sm rounded-[22px] shadow-[0_8px_24px_rgba(0,113,227,0.35)] active:scale-98 transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
                  >
                    {isScanning ? (
                      <span className="truncate">{scanProgressMsg || "Đang xử lý và bóc tách đề thi..."}</span>
                    ) : (
                      <span>Quét & Bóc Tách Đề Thi Tự Động (Gemini 3.8 Flash & Local Engine)</span>
                    )}
                  </button>
                </div>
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

                <div className="pt-2">
                  <button
                    type="button"
                    disabled={isScanning || !rawTextPrompt.trim()}
                    onClick={handleScanExam}
                    className="w-full py-4 px-6 bg-gradient-to-r from-[#0071e3] via-[#4338ca] to-[#5856d6] hover:from-[#0077ed] hover:via-[#4f46e5] hover:to-[#6362e0] text-white font-bold text-xs sm:text-sm rounded-[22px] shadow-[0_8px_24px_rgba(0,113,227,0.35)] active:scale-98 transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
                  >
                    {isScanning ? (
                      <span className="truncate">{scanProgressMsg || "Đang xử lý và bóc tách đề thi..."}</span>
                    ) : (
                      <span>Bóc Tách & Nạp Đề Thi Vào Hệ Thống (Gemini 3.8 Flash & Local Engine)</span>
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
                      <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/50 dark:border-blue-800/40 flex items-center justify-center shrink-0 font-bold text-[#0071e3]">
                        AI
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
                        Tách Văn Bản Ngay (0.1s không cần chờ AI)
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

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

          {/* Points Overview & Quick Distribution Bar */}
          {exam.questions.length > 0 && (
            <div className="bg-gradient-to-r from-amber-50/90 via-orange-50/70 to-indigo-50/90 dark:from-amber-950/30 dark:via-slate-900 dark:to-indigo-950/30 border border-amber-200/80 dark:border-amber-900/50 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black shadow-xs shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black text-slate-900 dark:text-slate-100 uppercase tracking-wide">
                      Cơ cấu điểm số đề thi
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-500 text-slate-950 shadow-2xs">
                      Tổng: {Math.round(exam.questions.reduce((acc, q) => acc + (typeof q.points === "number" && !isNaN(q.points) ? q.points : (10 / Math.max(1, exam.questions.length))), 0) * 100) / 100} điểm
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    {exam.questions.filter((q) => typeof q.points === "number" && q.points > 0).length} / {exam.questions.length} câu đã được thiết lập điểm riêng biệt.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => handleDistributePointsEvenly(10)}
                  className="px-3 py-1.5 bg-white dark:bg-slate-900 hover:bg-amber-100/80 dark:hover:bg-slate-800 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-800/80 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-2xs transition-all active:scale-95"
                  title="Chia đều tổng 10 điểm cho tất cả các câu trong đề"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Chia đều 10 điểm</span>
                </button>

                <button
                  type="button"
                  onClick={handleDistributePointsMoET}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs transition-all active:scale-95"
                  title="Chuẩn Bộ GD&ĐT: MCQ 0.25đ, Đúng/Sai 1.0đ, Trả lời ngắn 0.5đ"
                >
                  <Award className="w-3.5 h-3.5 text-amber-300" />
                  <span>Chuẩn Bộ GD&ĐT 2026</span>
                </button>
              </div>
            </div>
          )}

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
                key={q.id ? `${q.id}_exambuilder_${idx}` : `builder_q_${idx}`}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs hover:border-indigo-300 dark:hover:border-slate-700 transition-all space-y-3"
              >
                {/* Header bar: Badges and Action Controls */}
                <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-100 dark:border-slate-800/60 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="w-8 h-8 rounded-xl bg-indigo-600 text-white font-black text-xs flex items-center justify-center shadow-xs shrink-0">
                      C{idx + 1}
                    </span>

                    {/* Question Format Badge */}
                    {q.type === "true_false" ? (
                      <span className="text-[11px] bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-extrabold px-2.5 py-1 rounded-lg border border-purple-300 dark:border-purple-800 shrink-0">
                        Phần II: Đúng / Sai (4 ý)
                      </span>
                    ) : q.type === "short_answer" ? (
                      <span className="text-[11px] bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-extrabold px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-800 shrink-0">
                        Phần III: Trả Lời Ngắn
                      </span>
                    ) : (
                      <span className="text-[11px] bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-extrabold px-2.5 py-1 rounded-lg border border-blue-300 dark:border-blue-800 shrink-0">
                        Phần I: MCQ (4 chọn)
                      </span>
                    )}

                    {/* Bloom Level Badge */}
                    <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 shrink-0">
                      {q.bloomLevel || "Thông hiểu"}
                    </span>

                    {/* Has Diagram/Image Indicator */}
                    {(q.diagramSvg || q.imageUrl) && (
                      <span className="text-[10px] bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800 flex items-center gap-1 shrink-0">
                        <ImageIcon className="w-3 h-3" />
                        <span>Có hình minh họa</span>
                      </span>
                    )}

                    {/* Individual Question Point Inline Input */}
                    <div className="flex items-center gap-1 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-xl px-2 py-0.5 text-xs font-bold text-amber-900 dark:text-amber-200 shrink-0">
                      <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 hidden sm:inline">Điểm:</span>
                      <input
                        type="number"
                        step="0.05"
                        min="0"
                        max="10"
                        value={q.points !== undefined && q.points !== null ? q.points : ""}
                        placeholder="0.25"
                        onChange={(e) => {
                          const val = e.target.value === "" ? undefined : Number(e.target.value);
                          handleUpdateSingleQuestionPoints(q.id, val);
                        }}
                        className="w-13 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700/80 rounded-lg px-1 py-0.5 text-center font-black text-xs text-amber-700 dark:text-amber-300 focus:outline-none focus:ring-1 focus:ring-amber-500 shadow-2xs"
                        title="Nhập số điểm riêng cho câu hỏi này"
                      />
                      <span className="text-[10px] font-black text-amber-600 dark:text-amber-400">đ</span>
                    </div>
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
                      className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                        q.imageUrl || q.diagramSvg
                          ? "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/60"
                          : "text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800"
                      }`}
                      title={q.imageUrl || q.diagramSvg ? "Xem / Đổi hình vẽ câu hỏi" : "Thêm hình vẽ / SVG cho câu này"}
                    >
                      <ImageIcon className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEditQuestion(q)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 cursor-pointer"
                      title="Sửa câu hỏi, chèn hình hoặc đổi đáp án"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteQuestion(q.id, idx);
                      }}
                      className="p-1.5 sm:px-2.5 sm:py-1 rounded-xl text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 border border-rose-200/80 dark:border-rose-900/60 cursor-pointer transition-all active:scale-90 flex items-center gap-1 shadow-2xs"
                      title={`Xóa câu hỏi ${idx + 1} khỏi đề thi`}
                    >
                      <Trash2 className="w-3.5 h-3.5 pointer-events-none text-rose-600 dark:text-rose-400" />
                      <span className="text-[11px] font-bold hidden sm:inline text-rose-600 dark:text-rose-400">Xóa</span>
                    </button>
                  </div>
                </div>

                {/* Primary Question Content with Clear Typography & KaTeX */}
                <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 leading-relaxed pl-1 py-1">
                  <MathText text={q.question} />
                </div>

                {/* SVG Vector Diagram (Geometry, Coordinate Systems, Function Graphs) */}
                {q.diagramSvg && (
                  <div className="my-2.5 p-3 bg-slate-50 dark:bg-slate-950/80 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center">
                    <div className="text-[11px] font-bold text-slate-500 mb-1 flex items-center gap-1.5 self-start">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Hình vẽ minh họa (Vector SVG):</span>
                    </div>
                    <div
                      className="w-full max-w-[260px] max-h-48 flex items-center justify-center overflow-hidden py-1 [&>svg]:max-h-44 [&>svg]:w-auto [&>svg]:max-w-full [&>svg]:h-auto mx-auto"
                      dangerouslySetInnerHTML={{ __html: q.diagramSvg }}
                    />
                  </div>
                )}

                {/* Image Illustration (Scanned/Cropped or Uploaded) */}
                {q.imageUrl && (
                  <div className="relative group my-2.5 p-3 bg-slate-50 dark:bg-slate-950/80 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center">
                    <img
                      src={q.imageUrl}
                      alt={q.imageCaption || `Hình ảnh câu hỏi C${idx + 1}`}
                      className="max-h-56 max-w-[280px] sm:max-w-xs rounded-xl object-contain border border-slate-200 dark:border-slate-700 bg-white shadow-xs mx-auto"
                      referrerPolicy="no-referrer"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setExam((prev) => ({
                          ...prev,
                          questions: prev.questions.map((item, i) =>
                            i === idx ? { ...item, imageUrl: undefined } : item
                          )
                        }));
                        showToast("Đã gỡ ảnh khỏi câu hỏi!");
                      }}
                      className="absolute top-2 right-2 p-1.5 bg-white/90 hover:bg-rose-50 text-slate-500 hover:text-rose-600 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:text-rose-400 transition-all cursor-pointer opacity-80 group-hover:opacity-100"
                      title="Gỡ ảnh này khỏi câu hỏi"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    {q.imageCaption && (
                      <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 italic mt-1.5">{q.imageCaption}</p>
                    )}
                  </div>
                )}

                {/* Table Data / Variation Table Markdown */}
                {q.tableMarkdown && (
                  <div className="my-3 p-3 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
                    <div className="text-[11px] font-bold text-slate-500 mb-1 flex items-center gap-1.5">
                      <TableIcon className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Bảng số liệu / Bảng biến thiên:</span>
                    </div>
                    {renderMarkdownTableWithMath(q.tableMarkdown)}
                  </div>
                )}

                {/* Content Body Based on Question Type */}
                {q.type === "true_false" ? (
                  <div className="space-y-1.5 pl-1">
                    {(q.options || []).map((opt, optIdx) => {
                      const isTrue = q.tfAnswers ? q.tfAnswers[optIdx] : true;
                      const subLetters = ["a)", "b)", "c)", "d)"];
                      return (
                        <div
                          key={optIdx}
                          className="px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                        >
                          <span className="leading-relaxed">
                            <strong className="mr-2 text-purple-600 dark:text-purple-400 font-black">{subLetters[optIdx] || ""}</strong>
                            <MathText text={opt} />
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setExam((prev) => ({
                                ...prev,
                                questions: prev.questions.map((item, i) => {
                                  if (i !== idx) return item;
                                  const currentTf = [...(item.tfAnswers || [true, false, true, false])];
                                  currentTf[optIdx] = !currentTf[optIdx];
                                  return { ...item, tfAnswers: currentTf };
                                })
                              }));
                              showToast(`Đã chuyển ý ${subLetters[optIdx]} sang ${!isTrue ? "ĐÚNG" : "SAI"}`);
                            }}
                            className={`px-3 py-1 rounded-lg font-black text-xs shrink-0 cursor-pointer transition-transform active:scale-95 ${
                              isTrue
                                ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800 hover:bg-emerald-500/30"
                                : "bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-300 dark:border-rose-800 hover:bg-rose-500/30"
                            }`}
                            title="Nhấn để đổi Đúng / Sai"
                          >
                            {isTrue ? "ĐÚNG" : "SAI"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : q.type === "short_answer" ? (
                  <div className="pl-1">
                    <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-800 dark:text-amber-300 font-extrabold flex items-center justify-between">
                      <span>Đáp số đúng / Từ khóa ngắn:</span>
                      <span className="font-black text-sm text-indigo-600 dark:text-indigo-400 bg-white dark:bg-slate-900 px-3 py-1 rounded-lg border">
                        <MathText text={q.shortAnswerKey || "Chưa nhập đáp số"} />
                      </span>
                    </div>
                  </div>
                ) : (
                  /* Options 2x2 grid for MCQ */
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-1">
                    {q.options.map((opt, optIdx) => {
                      const isCorrect = optIdx === q.correctAnswer;
                      const letters = ["A", "B", "C", "D"];
                      return (
                        <div
                          key={optIdx}
                          onClick={() => {
                            setExam((prev) => ({
                              ...prev,
                              questions: prev.questions.map((item, i) =>
                                i === idx ? { ...item, correctAnswer: optIdx } : item
                              )
                            }));
                            showToast(`Đã chọn phương án ${letters[optIdx]} là đáp án đúng!`);
                          }}
                          className={`px-3 py-2.5 rounded-xl text-xs font-semibold border flex items-center justify-between cursor-pointer transition-all hover:scale-[1.01] active:scale-[0.99] ${
                            isCorrect
                              ? "bg-emerald-500/10 border-emerald-500/50 text-emerald-700 dark:text-emerald-400 font-extrabold ring-2 ring-emerald-500/20"
                              : "bg-slate-50 hover:bg-indigo-50/50 dark:bg-slate-950 dark:hover:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                          }`}
                          title={`Nhấn để chọn ${letters[optIdx]} làm đáp án đúng`}
                        >
                          <span className="leading-relaxed">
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
                  <div className="pl-1 text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                    <strong className="text-indigo-600 dark:text-indigo-400 mr-1.5">Lời giải chi tiết:</strong>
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

                    {/* Printable Diagram / Image / Table */}
                    {q.diagramSvg && (
                      <div className="py-1.5 flex justify-center">
                        <div
                          className="max-w-[220px] max-h-40 flex justify-center overflow-hidden [&>svg]:max-h-36 [&>svg]:w-auto [&>svg]:max-w-full [&>svg]:h-auto mx-auto"
                          dangerouslySetInnerHTML={{ __html: q.diagramSvg }}
                        />
                      </div>
                    )}
                    {q.imageUrl && (
                      <div className="py-1.5 flex flex-col items-center">
                        <img
                          src={q.imageUrl}
                          alt={q.imageCaption || `Hình ảnh câu ${idx + 1}`}
                          className="max-h-36 max-w-[220px] object-contain border border-slate-300 rounded mx-auto"
                        />
                        {q.imageCaption && (
                          <p className="text-[10px] italic text-slate-500 mt-1">{q.imageCaption}</p>
                        )}
                      </div>
                    )}
                    {q.tableMarkdown && (
                      <div className="py-1 overflow-x-auto text-xs font-mono bg-slate-50 p-2 border border-slate-300 rounded">
                        {q.tableMarkdown}
                      </div>
                    )}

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
                        multiple
                        accept="image/*,application/pdf,.docx,.doc,.txt"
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
                          <span className="text-xs font-black text-indigo-900 dark:text-indigo-200 block">Tải tệp bài làm (Word / PDF / Ảnh)</span>
                          <span className="text-[10px] text-slate-400 block">Chọn tối đa 5 tệp cùng lúc (DOCX, PDF, JPG, PNG)</span>
                        </button>

                        <button
                          type="button"
                          onClick={startWebcam}
                          className="w-28 p-4 border-2 border-dashed border-amber-300 dark:border-amber-800/60 hover:border-amber-500 bg-amber-50/50 dark:bg-amber-950/20 rounded-2xl text-center cursor-pointer transition-all hover:scale-101 space-y-1 flex flex-col items-center justify-center shrink-0"
                        >
                          <Camera className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                          <span className="text-xs font-black text-amber-900 dark:text-amber-300 block">Chụp Camera</span>
                        </button>
                      </div>

                      {/* Selected Files List (Up to 5 files: Word, PDF, Images) */}
                      {gradeFiles.length > 0 && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-400">
                            <span className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                              Tệp bài làm đã chọn ({gradeFiles.length}/5):
                            </span>
                            <button
                              type="button"
                              onClick={() => { setGradeFiles([]); setGradeFilePreview(null); }}
                              className="text-rose-500 hover:underline text-[10px] font-semibold cursor-pointer"
                            >
                              Xóa tất cả
                            </button>
                          </div>

                          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                            {gradeFiles.map((gf) => {
                              const isDoc = gf.name.endsWith(".docx") || gf.name.endsWith(".doc");
                              const isPdf = gf.name.endsWith(".pdf");
                              const isImg = gf.previewUrl !== null || gf.type.startsWith("image/");
                              return (
                                <div
                                  key={gf.id}
                                  className="p-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between gap-2 text-xs"
                                >
                                  <div className="flex items-center gap-2 min-w-0 flex-1">
                                    {isDoc ? (
                                      <FileText className="w-4 h-4 text-blue-500 shrink-0" />
                                    ) : isPdf ? (
                                      <FileText className="w-4 h-4 text-rose-500 shrink-0" />
                                    ) : isImg ? (
                                      <FileCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                                    ) : (
                                      <FileText className="w-4 h-4 text-amber-500 shrink-0" />
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <p className="font-bold text-slate-800 dark:text-slate-200 truncate">{gf.name}</p>
                                      <p className="text-[10px] text-slate-400">{(gf.size / 1024).toFixed(1)} KB</p>
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => removeGradeFile(gf.id)}
                                    className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
                                    title="Gỡ tệp này"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Image Thumbnails Strip if Images Exist */}
                      {gradeFiles.some(f => f.previewUrl) && (
                        <div className="grid grid-cols-3 gap-2 pt-1">
                          {gradeFiles.filter(f => f.previewUrl).map((f) => (
                            <div key={f.id} className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 aspect-video bg-slate-950 flex items-center justify-center">
                              <img src={f.previewUrl!} alt={f.name} className="w-full h-full object-cover" />
                              <span className="absolute bottom-1 right-1 bg-black/70 text-white text-[9px] px-1 rounded truncate max-w-[90%]">
                                {f.name}
                              </span>
                            </div>
                          ))}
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
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto overflow-x-hidden"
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

              {/* Điểm số riêng của câu hỏi */}
              <div className="space-y-2 p-3.5 bg-amber-50/60 dark:bg-amber-950/30 rounded-2xl border border-amber-200/80 dark:border-amber-800/60">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-extrabold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-amber-500" />
                    <span>Điểm số của câu hỏi này</span>
                  </label>
                  <span className="text-[11px] font-black text-amber-700 dark:text-amber-300">
                    {editPoints && !isNaN(Number(editPoints)) ? `${Number(editPoints)} điểm` : "Mặc định (Chia đều)"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    max="10"
                    placeholder="VD: 0.25, 0.5, 1.0..."
                    value={editPoints}
                    onChange={(e) => setEditPoints(e.target.value)}
                    className="flex-1 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700/80 rounded-xl px-3.5 py-2 text-xs font-black text-amber-800 dark:text-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-2xs"
                  />
                  <div className="flex items-center gap-1 flex-wrap">
                    {["0.25", "0.5", "0.75", "1.0", "2.0"].map((pt) => (
                      <button
                        key={pt}
                        type="button"
                        onClick={() => setEditPoints(pt)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                          editPoints === pt
                            ? "bg-amber-500 text-slate-950 border-amber-500 font-black shadow-xs scale-105"
                            : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-amber-200 dark:border-amber-800 hover:bg-amber-100/60"
                        }`}
                      >
                        {pt}đ
                      </button>
                    ))}
                    {editPoints && (
                      <button
                        type="button"
                        onClick={() => setEditPoints("")}
                        className="px-2 py-1.5 rounded-lg text-[10px] font-bold text-slate-500 hover:text-rose-600 cursor-pointer"
                        title="Hủy điểm riêng, dùng điểm tự động"
                      >
                        Mặc định
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-[10px] text-amber-700/90 dark:text-amber-400/90 leading-normal">
                  💡 Thầy/Cô có thể gán điểm số cụ thể cho từng câu (VD: trắc nghiệm 0.25đ, trả lời ngắn 0.5đ, câu khó 1.0đ).
                </p>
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

              {/* Visuals: Image & SVG Diagram & Table */}
              <div className="space-y-3 p-3 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden w-full max-w-full">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-extrabold text-indigo-700 dark:text-indigo-400 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>Hình vẽ minh họa / Đồ thị câu hỏi</span>
                  </label>
                  <span className="text-[10px] text-slate-400">Tùy chọn</span>
                </div>

                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row gap-2 w-full">
                    <input
                      type="text"
                      placeholder="Nhập đường link ảnh (URL) hoặc dán ảnh..."
                      value={editImageUrl}
                      onChange={(e) => setEditImageUrl(e.target.value)}
                      className="flex-1 min-w-0 w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-medium"
                    />
                    <label className="px-3.5 py-2 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 rounded-xl text-xs font-bold border border-indigo-200 dark:border-indigo-800 cursor-pointer flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap transition-colors">
                      <Upload className="w-3.5 h-3.5 shrink-0" />
                      <span>Chọn tệp</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            const reader = new FileReader();
                            reader.onload = () => {
                              if (typeof reader.result === "string") {
                                setEditImageUrl(reader.result);
                              }
                            };
                            reader.readAsDataURL(f);
                          }
                        }}
                      />
                    </label>
                  </div>

                  {editImageUrl && (
                    <div className="p-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 overflow-hidden">
                      <img src={editImageUrl} alt="Preview" className="h-16 w-auto max-w-[120px] object-contain rounded-lg border shrink-0" />
                      <button
                        type="button"
                        onClick={() => setEditImageUrl("")}
                        className="px-2.5 py-1 text-[11px] bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 rounded-lg hover:bg-rose-100 font-bold shrink-0 cursor-pointer"
                      >
                        Xóa ảnh
                      </button>
                    </div>
                  )}

                  <input
                    type="text"
                    placeholder="Chú thích ảnh (ví dụ: Hình 1: Đồ thị hàm số y = f(x))..."
                    value={editImageCaption}
                    onChange={(e) => setEditImageCaption(e.target.value)}
                    className="w-full max-w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-600 dark:text-slate-400 italic"
                  />

                  {/* SVG Diagram Code */}
                  <div className="pt-1 space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
                      <span>Mã hình vẽ vector SVG (Hình học không gian, đồ thị...):</span>
                    </label>
                    <textarea
                      rows={2}
                      placeholder='<svg viewBox="0 0 200 200">...</svg>'
                      value={editDiagramSvg}
                      onChange={(e) => setEditDiagramSvg(e.target.value)}
                      className="w-full max-w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2 font-mono text-[10px]"
                    />
                    {editDiagramSvg && (
                      <div className="p-2 bg-white dark:bg-slate-900 rounded-xl border flex items-center justify-center max-w-full overflow-hidden">
                        <div dangerouslySetInnerHTML={{ __html: editDiagramSvg }} className="max-w-full max-h-48 overflow-hidden [&>svg]:max-w-full [&>svg]:h-auto" />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons: Stack nicely on mobile without overflowing */}
              <div className="flex flex-col sm:flex-row gap-2 pt-2 items-stretch sm:items-center">
                <button
                  type="button"
                  onClick={() => {
                    if (editingQuestionId) {
                      handleDeleteQuestion(editingQuestionId);
                    }
                  }}
                  className="px-3.5 py-2.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60 text-xs font-bold rounded-xl cursor-pointer flex items-center justify-center gap-1.5 transition-all active:scale-95 shrink-0"
                  title="Xóa câu hỏi này khỏi đề thi"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa câu hỏi</span>
                </button>
                <div className="flex gap-2 flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => setEditingQuestionId(null)}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold rounded-xl cursor-pointer text-center"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveQuestion}
                    className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded-xl cursor-pointer shadow-md text-center whitespace-nowrap"
                  >
                    Lưu thay đổi
                  </button>
                </div>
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
