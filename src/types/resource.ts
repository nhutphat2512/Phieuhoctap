export type ResourceCategory =
  | 'all'
  | 'test_15m'     // Đề kiểm tra 15 phút
  | 'test_1period' // Đề kiểm tra 1 tiết / Giữa kỳ
  | 'exam_final'   // Đề thi Học kỳ / Tuyển sinh 10 / THPT QG
  | 'lesson_plan'  // Giáo án 5512 & Kế hoạch bài dạy
  | 'slides'       // Slide bài giảng PowerPoint / Canva
  | 'worksheet'    // Phiếu bài tập / Chuyên đề bồi dưỡng
  | 'multimedia'   // Video & Tư liệu dạy học
  | 'custom'       // Thư mục tự tạo
  | 'other';       // Tài liệu khác

export type FileType =
  | 'pdf'
  | 'docx'
  | 'doc'
  | 'xlsx'
  | 'pptx'
  | 'image'
  | 'video'
  | 'text'
  | 'zip'
  | 'other';

export interface ResourceFolder {
  id: string;
  teacherId?: string;
  name: string;
  category: ResourceCategory;
  color?: string;
  icon?: string;
  description?: string;
  parentId?: string | null;
  createdAt: string;
}

export interface ResourceItem {
  id: string;
  teacherId?: string;
  folderId?: string | null;
  title: string;
  description?: string;
  category: ResourceCategory;
  subject?: string;       // Toán, Văn, Tiếng Anh, Vật Lý, Hóa Học, Sinh Học, Lịch Sử, Địa Lý, Tin Học, GDCD, KHTN, KHXH...
  grade?: string;         // Lớp 6, Lớp 7, Lớp 8, Lớp 9, Lớp 10, Lớp 11, Lớp 12, Đại học, Luyện thi...
  semester?: 'HK1' | 'HK2' | 'CaNam' | 'He';
  schoolYear?: string;    // 2025-2026, 2026-2027...
  tags: string[];         // e.g. ['Ma trận đề', 'HSG', 'Chuẩn 5512', 'Chương 1', 'Trọng tâm']
  fileType: FileType;
  fileSize?: number;      // byte
  fileUrl?: string;       // base64 Data URL or remote URL
  fileName: string;
  fileContentText?: string; // Text content for full-text search, previews and AI analysis
  isPinned?: boolean;
  isFavorite?: boolean;
  isPublic?: boolean;     // Can share via public link / QR code
  shareCode?: string;     // Unique public access code
  isTrashed?: boolean;    // In recycle bin
  trashedAt?: string;
  viewCount: number;
  downloadCount: number;
  aiSummary?: string;     // AI generated summary & key points
  aiExtractedQuestionsCount?: number; // Count of extracted questions
  aiKeyTakeaways?: string[]; // Bullet points of core learning notes
  matrixStructure?: {
    knowledgeLevels?: { name: string; percentage: number; questionCount: number }[];
    topics?: string[];
  };
  createdAt: string;
  updatedAt: string;
}
