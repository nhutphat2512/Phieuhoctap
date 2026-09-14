export type ComputerExamSubject = 
  | "Toán Học"
  | "Tiếng Anh"
  | "Vật Lí"
  | "Hóa Học"
  | "Sinh Học"
  | "Ngữ Văn"
  | "Lịch Sử"
  | "Địa Lí"
  | "Tin Học"
  | "Giáo Dục Kinh Tế & Pháp Luật";

export type QuestionPartType = "I" | "II" | "III" | "IV";

export interface TrueFalseStatement {
  id: string;
  label: "a" | "b" | "c" | "d";
  text: string;
  isCorrect: boolean; // True nếu khẳng định đúng, False nếu khẳng định sai
}

export interface ComputerExamQuestion {
  id: string;
  number: number;
  part: QuestionPartType; // I: MCQ 4 lựa chọn, II: Đúng/Sai, III: Trả lời ngắn, IV: Tự luận (Văn)
  type: "mcq" | "true_false" | "short_answer" | "essay";
  question: string;
  options?: string[]; // Dành cho Phần I (4 phương án A, B, C, D)
  correctAnswer?: number; // 0 (A), 1 (B), 2 (C), 3 (D)
  tfStatements?: TrueFalseStatement[]; // Dành cho Phần II (4 ý a, b, c, d)
  shortAnswerKey?: string; // Dành cho Phần III (Đáp số điền số)
  essayRubric?: string; // Dành cho Tự luận Ngữ Văn (Gợi ý dàn ý và biểu điểm chấm)
  essayMinWords?: number; // Số từ tối thiểu cho bài nghị luận
  diagramSvg?: string; // Mã SVG cho đồ thị hàm số, hình học không gian 3D, mạch điện
  imageUrl?: string; // Hình ảnh biểu đồ, bảng biến thiên, công thức cấu tạo hóa học
  tableMarkdown?: string; // Bảng biến thiên, bảng số liệu thực nghiệm
  audioUrl?: string; // Tệp mp3/audio dành cho môn Tiếng Anh Listening
  listeningTranscript?: string; // Lời thoại nghe dự phòng bằng giọng đọc AI Speech
  passageText?: string; // Đoạn văn đọc hiểu (dành cho Tiếng Anh / Ngữ Văn)
  explanation: string; // Lời giải chi tiết chuẩn xác
  points: number; // Điểm của câu (ví dụ 0.25đ hoặc 1.0đ)
}

export interface ComputerExam {
  id: string;
  title: string;
  subject: ComputerExamSubject;
  grade: string;
  durationMinutes: number; // 50, 90, 120 phút
  examCode: string; // Mã đề: 101, 102, 103...
  totalQuestions: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
  hasListening?: boolean;
  maxListeningPlays?: number; // Chuẩn thi tiếng Anh: tối đa 2 lần nghe
  questions: ComputerExamQuestion[];
}

export interface CandidateInfo {
  sbd: string; // Số báo danh
  name: string; // Họ và tên
  room: string; // Phòng thi
  dob?: string; // Ngày sinh
}

export interface QuestionUserAnswer {
  questionId: string;
  selectedOption?: number; // 0..3 cho Phần I
  tfAnswers?: Record<"a" | "b" | "c" | "d", boolean | null>; // Cho Phần II
  shortAnswerInput?: string; // Cho Phần III
  essayAnswer?: string; // Bài làm tự luận cho môn Ngữ Văn
  isFlagged?: boolean; // Cờ đánh dấu xem lại
}

export interface ComputerExamSubmission {
  id: string;
  examId: string;
  examTitle: string;
  subject: string;
  candidate: CandidateInfo;
  startTime: string;
  submitTime: string;
  durationSeconds: number;
  score: number;
  totalScore: number;
  correctCount: number;
  totalQuestions: number;
  answers: Record<string, QuestionUserAnswer>;
}
