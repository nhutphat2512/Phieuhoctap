export type AssignmentType = 'quiz' | 'essay' | 'mixed';
export type QuestionType = 'multiple_choice' | 'essay' | 'short_answer' | 'true_false';
export type AssignmentStatus = 'active' | 'closed' | 'draft';
export type SubmissionStatus = 'submitted' | 'graded' | 'needs_review';

export interface TrueFalseStatement {
  id: string;
  label: string; // 'a', 'b', 'c', 'd'
  text: string;
  correctAnswer: boolean; // true = Đúng, false = Sai
  points?: number; // Điểm riêng cho ý này (VD: 0.25đ hoặc theo barem Bộ GD)
}

export interface AssignmentQuestion {
  id: string;
  question: string;
  type: QuestionType;
  options?: string[]; // e.g. ["Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D"]
  correctAnswer?: string; // '0', '1', '2', '3' or text for short_answer or 'true'/'false'
  subQuestions?: TrueFalseStatement[]; // Dành cho câu hỏi Đúng / Sai 4 ý theo chuẩn THPT GDPT 2025 & Azota
  explanation?: string;
  points: number;
  part?: 1 | 2 | 3 | 4; // 1: Trắc nghiệm 4 lựa chọn, 2: Đúng/Sai, 3: Trả lời ngắn, 4: Tự luận
  passageText?: string;
  diagramSvg?: string;
  tableMarkdown?: string;
  audioUrl?: string;
}

export interface Assignment {
  id: string;
  teacherId: string;
  teacherName: string;
  code: string; // e.g. "BT-9A1-4921"
  title: string;
  subject: string;
  grade: string;
  targetClass: string; // 'ALL' or specific class name like '9A1'
  description?: string; // Hướng dẫn làm bài
  dueDate: string; // ISO string format
  allowLateSubmission: boolean;
  showSolutionAfterSubmit: boolean;
  autoGrade: boolean;
  maxScore: number;
  type: AssignmentType;
  questions: AssignmentQuestion[];
  attachmentUrls?: string[];
  audioUrl?: string; // File nghe âm thanh (mp3, wav, m4a) cho môn Tiếng Anh / Ngoại ngữ
  audioTitle?: string;
  createdAt: string;
  updatedAt: string;
  status: AssignmentStatus;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  assignmentCode: string;
  teacherId: string;
  studentName: string;
  studentClass: string;
  studentId?: string;
  submittedAt: string;
  isLate: boolean;
  answers: Record<string, string>; // questionId -> selected option index or string
  subAnswers?: Record<string, Record<string, boolean>>; // questionId -> { 'a': true, 'b': false... }
  essayAnswers?: Record<string, string>; // questionId -> essay text or image url
  attachedImages?: string[]; // File ảnh bài làm do học sinh tải lên (như Azota)
  score?: number;
  maxScore: number;
  teacherFeedback?: string;
  status: SubmissionStatus;
  autoGraded: boolean;
  annotatedImage?: string; // Ảnh bài làm giáo viên đã chấm (vẽ tick/xanh/đỏ)
}
