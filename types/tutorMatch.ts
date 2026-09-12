export interface GeoLocation {
  address: string;
  district?: string;
  city?: string;
  lat: number;
  lng: number;
}

export type TeachingMode = 'offline' | 'online' | 'both';

export interface TutorProfile {
  id: string;
  teacherId: string;
  fullName: string;
  gender: 'male' | 'female' | 'other';
  birthYear?: number;
  phone: string;
  zaloPhone?: string;
  email?: string;
  avatarUrl: string;
  coverUrl?: string;
  headline: string; // VD: "Cử nhân ĐH Sư Phạm Toán - 5 năm kinh nghiệm luyện thi vào 10"
  bio: string;
  subjects: string[]; // VD: ["Toán", "Vật Lý", "Khoa học tự nhiên"]
  grades: string[]; // VD: ["Lớp 6", "Lớp 7", "Lớp 8", "Lớp 9", "Luyện thi vào 10"]
  teachingModes: TeachingMode;
  hourlyRate: number; // VNĐ / buổi hoặc VNĐ / giờ
  rateUnit: 'buổi' | 'giờ' | 'tháng';
  location: GeoLocation;
  maxTravelDistanceKm: number; // Bán kính nhận dạy tối đa (km)
  experienceYears: number;
  educationDegree: string; // VD: "Cử nhân Sư Phạm Toán", "Thạc sĩ Ngôn ngữ Anh", "Sinh viên xuất sắc ĐH Bách Khoa"
  university?: string;
  achievements?: string[]; // VD: ["IELTS 8.0", "Thủ khoa đầu vào", "Giáo viên dạy giỏi cấp Tỉnh"]
  availableDays?: string[]; // VD: ["Thứ 2 tối", "Thứ 4 tối", "Thứ 7 chiều", "Chủ nhật"]
  verified: boolean; // Đã xác minh bằng cấp & căn cước
  rating: number; // 4.9/5
  reviewCount: number;
  totalStudentsTaught: number;
  isActive: boolean; // Đang sẵn sàng nhận lớp
  createdAt: string;
  updatedAt?: string;
}

export interface ParentJobPost {
  id: string;
  parentId: string;
  parentName: string;
  parentPhone: string;
  parentEmail?: string;
  parentAvatar?: string;
  studentName: string;
  studentGender: 'male' | 'female' | 'other';
  studentGrade: string; // VD: "Lớp 9"
  subject: string; // VD: "Toán & Tiếng Anh"
  learningGoals: string; // VD: "Củng cố kiến thức gốc và luyện thi vào trường chuyên Lê Hồng Phong"
  currentLevel?: string; // VD: "Khá", "Trung bình cần kèm sát"
  proposedFee: number; // Mức học phí chi trả (VNĐ / buổi)
  sessionsPerWeek: number; // Số buổi / tuần
  sessionDurationHours: number; // Thời lượng mỗi buổi (VD: 1.5h, 2h)
  preferredSchedule: string; // VD: "Tối T3, T5, T7 từ 18h30 - 20h"
  teachingMode: TeachingMode;
  location: GeoLocation;
  requirements: string; // VD: "Ưu tiên giáo viên hoặc sinh viên Sư phạm nhiệt tình, kiên nhẫn, có phương pháp sư phạm dễ hiểu"
  status: 'open' | 'matched' | 'closed';
  applicantsCount?: number;
  createdAt: string;
  updatedAt?: string;
}

export type SwipeAction = 'like' | 'pass' | 'super_like';

export interface TutorMatchInteraction {
  id: string;
  senderType: 'parent' | 'tutor';
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  targetType: 'tutor' | 'job';
  targetId: string; // ID của tutorProfile hoặc parentJob
  action: SwipeAction;
  customMessage?: string;
  isMutualMatch: boolean; // Cả hai bên cùng bày tỏ quan tâm (Mutual Connection)
  matchedAt?: string;
  status: 'pending' | 'matched' | 'declined' | 'contacted';
  createdAt: string;
}

export interface LocationPreset {
  name: string;
  city: string;
  lat: number;
  lng: number;
}
