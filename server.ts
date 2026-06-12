import { create } from 'zustand';

// Định nghĩa cấu trúc TypeScript chuẩn theo cơ sở dữ liệu server.ts
export interface AttendedDay {
  day: number;
  isAbsent: boolean;
  homework: 'done' | 'late' | 'not_done';
  note?: string;
}

export interface Certificate {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  month: number;
  year: number;
  paymentMethod: 'monthly' | 'package';
  attendedDays: AttendedDay[];
  pricePerSession: number;
  additionalFees: number;
  feeReason: string;
  deductions: number;
  deductionReason: string;
  totalFee: number;
  teacherId: string;
  teacherName: string;
  comments: string;
  dateCreated: string;
  paymentStatus: 'paid' | 'unpaid';
  customPaymentInfo?: string;
}

export interface Student {
  id: string;
  name: string;
  className: string;
  teacherId: string;
  pricePerSession: number;
  paymentMethod?: 'monthly' | 'package';
  phone?: string;
  packageRemainingSessions?: number;
}

export interface User {
  id: string;
  name: string;
  username: string;
  role: 'admin' | 'teacher';
  avatarUrl?: string;
  bankConfig?: {
    bankId: string;
    accountNo: string;
    accountName: string;
    customQrUrl?: string;
  };
}

export interface SystemConfig {
  [key: string]: any;
}

interface StoreState {
  currentUser: User | null;
  students: Student[];
  drafts: Record<string, Certificate>; // Ánh xạ cục bộ studentId -> Certificate để Frontend chạy mượt
  config: SystemConfig;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  logout: () => void;
  updateDraft: (studentId: string, nextDraftData: Certificate) => Promise<void>;
  syncFromCloud: () => Promise<void>;
  updateStudent: (updatedStudent: Student) => void;
}

export const useStore = create<StoreState>((set, get) => ({
  currentUser: null,
  students: [],
  drafts: {},
  config: {},
  theme: 'light',

  toggleTheme: () => set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),
  
  logout: () => set({ currentUser: null, students: [], drafts: {} }),

  updateStudent: (updatedStudent: Student) => set((state) => ({
    students: state.students.map(s => s.id === updatedStudent.id ? updatedStudent : s)
  })),

  // 🔄 HÀM 1: TỰ ĐỘNG KÉO TOÀN BỘ DỮ LIỆU TỪ ĐÁM MÂY VỀ MÁY (PULL)
  // Gọi trực tiếp API GET /api/db của server.ts để đồng bộ sang điện thoại
  syncFromCloud: async () => {
    try {
      const response = await fetch('/api/db');
      if (!response.ok) throw new Error("Giao thức mạng phản hồi lỗi");
      
      const cloudDb = await response.json();
      
      // Chuyển đổi mảng certificates từ server.ts thành cấu trúc object drafts cục bộ để giao diện không bị vỡ
      const localDrafts: Record<string, Certificate> = {};
      if (Array.isArray(cloudDb.certificates)) {
        cloudDb.certificates.forEach((cert: Certificate) => {
          if (cert && cert.studentId) {
            localDrafts[cert.studentId] = cert;
          }
        });
      }

      set({
        students: Array.isArray(cloudDb.students) ? cloudDb.students : [],
        drafts: localDrafts
      });
      console.log("[Store] Đã kéo dữ liệu điểm danh mới nhất từ mây về thiết bị thành công!");
    } catch (error) {
      console.error("[Store] Lỗi khi tự động kéo đồng bộ đám mây:", error);
    }
  },

  // 🚀 HÀM 2: ĐẨY DỮ LIỆU ĐIỂM DANH / SỐ BUỔI MỚI NHẤT LÊN ĐÁM MÂY (PUSH)
  // Tích hợp trực tiếp cấu trúc Merge mạng của endpoint POST /api/db trên server.ts
  updateDraft: async (studentId: string, nextDraftData: Certificate) => {
    // Bước A: Cập nhật state cục bộ ngay lập tức trên màn hình để giáo viên bấm không bị delay
    set((state) => {
      const updatedDrafts = {
        ...state.drafts,
        [studentId]: nextDraftData,
      };

      // Bước B: Chuyển đổi toàn bộ danh sách drafts ngược thành mảng certificates chuẩn theo server.ts cần nhận
      const certificatesArray = Object.values(updatedDrafts);

      // Bước C: Gọi API POST /api/db để đẩy luồng dữ liệu chạy ngầm lưu cứng vào RAM server và file database.json
      fetch('/api/db', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          certificates: certificatesArray
        }),
      })
      .then(async (res) => {
        if (res.ok) {
          console.log("[Store] Đã đẩy luồng dữ liệu đồng bộ lên đám mây thành công!");
        } else {
          console.warn("[Store] Server trả về trạng thái từ chối đồng bộ");
        }
      })
      .catch((err) => {
        console.error("[Store] Lỗi mất kết nối mạng ngầm, không thể đẩy dữ liệu lên mây:", err);
      });

      return { drafts: updatedDrafts };
    });
  },
}));
