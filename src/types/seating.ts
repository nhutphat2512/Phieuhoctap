export type AttendanceStatus = 'present' | 'absent' | 'late' | 'unmarked';

export interface DeskPosition {
  id: string; // unique desk id, e.g. "desk-1"
  label: string; // e.g. "Bàn 1", "Bàn 2"
  row: number; // 0-indexed or grid row
  col: number; // 0-indexed or column
  groupName?: string; // e.g. "Dãy 1 - Trái", "Dãy 2 - Giữa", "Dãy 3 - Phải"
  seatCapacity: number; // usually 2 seats per desk, or 1, or 4
  seatStudentIds: (string | null)[]; // studentId for each seat index, e.g. ["stu-1", null]
}

export interface AttitudeBadge {
  id: string;
  label: string;
  emoji: string;
  type: 'positive' | 'neutral' | 'needs_attention';
  points: number; // +1, 0, -1
}

export const PRESET_ATTITUDE_BADGES: AttitudeBadge[] = [
  { id: 'speak_up', label: 'Tích cực phát biểu', emoji: '', type: 'positive', points: 1 },
  { id: 'good_homework', label: 'Làm bài xuất sắc', emoji: '', type: 'positive', points: 1 },
  { id: 'helping_peer', label: 'Hỗ trợ bạn cùng bàn', emoji: '', type: 'positive', points: 1 },
  { id: 'creative_idea', label: 'Ý tưởng sáng tạo', emoji: '', type: 'positive', points: 1 },
  { id: 'focus_loss', label: 'Mất tập trung', emoji: '', type: 'needs_attention', points: -1 },
  { id: 'phone_use', label: 'Dùng điện thoại', emoji: '', type: 'needs_attention', points: -1 },
  { id: 'side_talking', label: 'Nói chuyện riêng', emoji: '', type: 'needs_attention', points: -1 },
  { id: 'late_arrival', label: 'Đi muộn', emoji: '', type: 'needs_attention', points: 0 },
];

export interface StudentSessionAttitude {
  studentId: string;
  dateString: string; // YYYY-MM-DD
  stars: number; // total bonus stars in this session
  badges: string[]; // badge ids
  quickNotes: string[];
  attendanceStatus: AttendanceStatus;
  lastUpdated: string;
}

export interface ClassSeatingLayout {
  className: string;
  layoutTemplate: '3-rows' | 'grid-matrix' | 'u-shape' | 'custom';
  gridRows: number;
  gridCols: number;
  desks: DeskPosition[];
  updatedAt: string;
}
