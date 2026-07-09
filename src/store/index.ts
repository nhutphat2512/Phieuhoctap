import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc, getDoc } from "firebase/firestore";
import emailjs from '@emailjs/browser';
import { sha256Sync } from '../utils/hash';

const firebaseConfig = {
  apiKey: "AIzaSyCPjXhg6_2oIKMzOwy6G8nNjc-c22pkjyU",
  authDomain: "phieu-hoc-tap.firebaseapp.com",
  projectId: "phieu-hoc-tap",
  storageBucket: "phieu-hoc-tap.firebasestorage.app",
  messagingSenderId: "336052029940",
  appId: "1:336052029940:web:846f0a4d589b55a4e391a1",
  measurementId: "G-DPDYVQS9E2"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export function safeJsonStringify(obj: any): string {
  const seen = new Set();

  function safeClone(value: any): any {
    if (value === null || value === undefined) {
      return value;
    }
    
    const type = typeof value;
    if (type !== 'object') {
      if (type === 'function') return undefined;
      if (type === 'symbol') return undefined;
      return value;
    }

    // Handle DOM elements safely
    if (typeof Node !== 'undefined' && value instanceof Node) {
      return undefined;
    }
    if (typeof value.nodeType === 'number') {
      return undefined;
    }

    // Handle Date object
    if (value instanceof Date) {
      return value.toISOString();
    }

    // Cycle detection
    if (seen.has(value)) {
      return undefined;
    }
    seen.add(value);

    // Arrays
    if (Array.isArray(value)) {
      const clonedArr = [];
      for (const item of value) {
        clonedArr.push(safeClone(item));
      }
      seen.delete(value);
      return clonedArr;
    }

    // If it's a complex window/global/internal object, skip it
    if (typeof window !== 'undefined' && (value === window || value === document)) {
      seen.delete(value);
      return undefined;
    }

    // Create a plain object clone
    const clonedObj: Record<string, any> = {};
    const keys = Object.keys(value);
    for (const key of keys) {
      try {
        const propVal = value[key];
        clonedObj[key] = safeClone(propVal);
      } catch (e) {
        // Ignored throwing getters
      }
    }
    seen.delete(value);
    return clonedObj;
  }

  try {
    const cleaned = safeClone(obj);
    return JSON.stringify(cleaned);
  } catch (error) {
    console.error("Zustand representation serialization failed:", error);
    return "{}";
  }
}

export type UserRole = 'teacher' | 'admin';

export interface User {
  id: string;
  name: string;
  username: string;
  email?: string; 
  password?: string;
  role: UserRole;
  className?: string;
  gender?: 'male' | 'female' | 'other';
  bankConfig?: BankConfig;
  avatarUrl?: string;
  centerName?: string;
  centerSlogan?: string;
  address?: string;
  phone?: string;
  adminPermissions?: string[];
  isPremiumActive?: boolean;
  premiumExpiresAt?: string;
  onlineClassUrls?: Record<string, string>;
  trialStartedAt?: string;
  trialExpiresAt?: string;
  hasUsedTrial?: boolean;
  trialDeviceId?: string;
  trialFingerprint?: string;
}

export function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') return '';
  let id = localStorage.getItem('pht_device_uid_v2');
  if (!id) {
    const screenInfo = `${window.screen.width}x${window.screen.height}x${window.screen.colorDepth}`;
    const language = window.navigator.language || '';
    const userAgent = window.navigator.userAgent || '';
    const random = Math.random().toString(36).substring(2, 15);
    const time = Date.now().toString(36);
    id = `dev-${time}-${random}-${btoa(screenInfo + language + userAgent).substring(0, 16)}`;
    localStorage.setItem('pht_device_uid_v2', id);
  }
  return id;
}

export function getBrowserFingerprint(): string {
  if (typeof window === 'undefined') return '';
  const screenInfo = `${window.screen.width}x${window.screen.height}x${window.screen.colorDepth}`;
  const language = window.navigator.language || '';
  const userAgent = window.navigator.userAgent || '';
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  const rawFingerprint = `${screenInfo}|${language}|${userAgent}|${timezone}`;
  let hash = 0;
  for (let i = 0; i < rawFingerprint.length; i++) {
    const char = rawFingerprint.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return `fp-${Math.abs(hash).toString(36)}`;
}

export function isUserPremium(user: User | null | undefined): boolean {
  if (!user) return false;
  if (user.username === 'giao_vien_demo') {
    if (typeof window !== 'undefined' && localStorage.getItem('demo_premium_used') === 'true') {
      return false;
    }
  }

  // Support 3-day free trial
  if (user.trialExpiresAt) {
    if (new Date(user.trialExpiresAt) > new Date()) {
      return true;
    }
  }

  if (!user.isPremiumActive) return false;
  if (user.premiumExpiresAt) {
    return new Date(user.premiumExpiresAt) > new Date();
  }
  return true;
}

export type PaymentMethod = 'monthly' | 'package';

export interface Student {
  id: string;
  teacherId?: string;
  name: string;
  phone?: string;
  className: string;
  paymentMethod: PaymentMethod;
  pricePerSession: number;
  packageTotalSessions?: number;
  packageRemainingSessions?: number;
}

export type HomeworkStatus = 'done' | 'not_done' | 'late' | 'none';

export interface AttendanceRecord {
  day: number;
  homework: HomeworkStatus;
  note?: string;
  isAbsent?: boolean;
  price?: number;
  timestamp?: string;
}

export interface Certificate {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  month: number;
  year: number;
  paymentMethod: PaymentMethod;
  attendedDays: AttendanceRecord[];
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

export interface BankConfig {
  bankId: string;
  accountNo: string;
  accountName: string;
  customQrUrl?: string;
}

export interface PremiumRequest {
  id: string;
  userId: string;
  userName: string;
  userUsername: string;
  receiptImage: string;
  status: 'pending' | 'approved' | 'rejected';
  dateCreated: string;
  dateUpdated?: string;
  amount?: number;
  paymentMethod?: 'payos' | 'transfer';
  description?: string;
}

export interface SystemConfig {
  commentBank: string[];
  premiumPrice?: number;
  premiumBankName?: string;
  premiumAccountNo?: string;
  premiumAccountName?: string;
  premiumActivationCode?: string;
  payosClientId?: string;
  payosApiKey?: string;
  payosChecksumKey?: string;
}

export interface Schedule {
  id: string;
  teacherId: string;
  className: string;
  dayOfWeek: number; // 2 -> Thứ Hai, 3 -> Thứ Ba, 4 -> Thứ Tư, 5 -> Thứ Năm, 6 -> Thứ Sáu, 7 -> Thứ Bảy, 8 -> Chủ Nhật
  startTime: string; // "08:00"
  endTime: string;   // "09:30"
  location?: string;
  notes?: string;
  isReminderActive: boolean;
  reminderAheadMinutes: number; // 5, 10, 15, 30
}

interface AppState {
  currentUser: User | null;
  users: User[];
  students: Student[];
  certificates: Certificate[];
  schedules: Schedule[]; // 📅 NEW
  drafts: Record<string, Partial<Certificate>>;
  config: SystemConfig;
  deletedIds: string[];
  updateDraft: (studentId: string, updates: Partial<Certificate>) => void;
  clearDraft: (studentId: string) => void;
  login: (username: string, password?: string) => boolean;
  logout: () => void;
  addCertificate: (cert: Certificate) => void;
  updateCertificateStatus: (id: string, status: 'paid' | 'unpaid') => void;
  deleteCertificate: (id: string) => void;
  addUser: (user: User) => void;
  updateUser: (user: User) => void;
  deleteUser: (id: string) => void;
  addStudent: (student: Student) => void;
  updateStudent: (student: Student) => void;
  deleteStudent: (id: string) => void;
  deleteStudents: (ids: string[]) => void;
  updateConfig: (config: SystemConfig) => void;
  resetData: () => Promise<void>; 
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  premiumRequests: PremiumRequest[];
  addPremiumRequest: (req: PremiumRequest) => void;
  approvePremiumRequest: (id: string) => void;
  rejectPremiumRequest: (id: string) => void;
  cancelPremiumRequest: (id: string) => void;
  addSchedule: (schedule: Schedule) => void; // 📅 NEW
  updateSchedule: (schedule: Schedule) => void; // 📅 NEW
  deleteSchedule: (id: string) => void; // 📅 NEW
  syncWithServer: (pushState?: boolean, forceCleanData?: any) => Promise<void>;
  _executeSyncWithServer: (pushState?: boolean, forceCleanData?: any) => Promise<void>;
  createPremiumPaymentLink: () => Promise<void>;
  startFreeTrial: () => Promise<void>;
  checkPremiumPaymentStatus: (orderCode: number) => Promise<boolean>;
  activatePremiumUserManually: (userId: string) => Promise<boolean>;
  getLastLocalMutationTime: () => number;
  loginWithGoogle: () => Promise<User | null>;
}

let lastLocalMutationTime = Date.now();
const registerLocalMutation = () => {
  lastLocalMutationTime = Date.now();
};

const getAdminSessionSignature = () => {
  return sha256Sync('admin_verified_secret_salt_phat251204@' + new Date().toDateString());
};

let syncTimeout: any = null;
let activeSyncPromise: Promise<void> | null = null;
let nextPushStateNeeded = false;
let pendingForceCleanData: any = null;

const mockTeachers: User[] = [
  { id: 'a1', name: 'Quản Trị Viên', username: 'admin@phieuhoctap.com', password: sha256Sync('phat251204@'), role: 'admin' }
];

const mockStudents: Student[] = [];

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      currentUser: null,
      users: mockTeachers,
      students: mockStudents,
      certificates: [],
      schedules: [], // 📅 NEW
      premiumRequests: [],
      drafts: {},
      deletedIds: [],
      config: {
        commentBank: [],
        premiumPrice: 49000,
        premiumBankName: 'MB Bank',
        premiumAccountNo: '0012512049999',
        premiumAccountName: 'DOAN NHUT PHAT',
        premiumActivationCode: 'PREMIUM49K',
        payosClientId: '1fa23c2b-5636-45ef-a2d6-f864b528ccfa',
        payosApiKey: 'e6551c84-5dcf-40ab-b8c4-98f8ddcc7a87',
        payosChecksumKey: 'e37b9738a0aa61c14a984f272e87174c738f034f80acf990b691d62477977016'
      },

      updateDraft: (studentId, updates) => {
        registerLocalMutation();
        set((state) => {
          const nextDrafts = { ...state.drafts, [studentId]: { ...state.drafts[studentId], ...updates } };
          setTimeout(() => get().syncWithServer(true).catch(() => {}), 500);
          return { drafts: nextDrafts };
        });
      },

      clearDraft: (studentId) => {
        registerLocalMutation();
        set((state) => {
          const newDrafts = { ...state.drafts };
          delete newDrafts[studentId];
          setTimeout(() => get().syncWithServer(true).catch(() => {}), 150);
          return { drafts: newDrafts };
        });
      },

      login: (username, password) => {
        const adminPw = 'phat251204@';
        const hashedAdminPw = sha256Sync(adminPw);
        if (username === 'admin@phieuhoctap.com' && (password === adminPw || password === hashedAdminPw)) {
          const adminUser: User = { id: 'a1', name: 'Quản Trị Viên', username: 'admin@phieuhoctap.com', role: 'admin' };
          
          // 🛡️ LÁ CHẮN BẢO MẬT: Đặt chữ ký phiên đăng nhập chính hãng của super admin
          if (typeof window !== 'undefined') {
            sessionStorage.setItem('admin_verified_session', getAdminSessionSignature());
          }

          set((state) => {
            const cleanUsers = state.users.filter(u => u.username !== 'admin' && u.username !== 'Admin');
            const nextUsers = cleanUsers.some(u => u.username === 'admin@phieuhoctap.com') ? cleanUsers : [...cleanUsers, adminUser];
            return { currentUser: adminUser, users: nextUsers };
          });
          setTimeout(() => {
            get().syncWithServer(false).catch(() => {});
          }, 100);
          return true;
        }

        let success = false;
        set((state) => {
          if (username === 'admin' || username === 'Admin') return state;
          const user = state.users.find(u => u.username === username && u.password === password);
          if (user) { success = true; return { currentUser: user }; }
          return state;
        });
        if (success) { 
          setTimeout(() => get().syncWithServer(false).catch(() => {}), 100); 
        }
        return success;
      },
      
      logout: () => set({ currentUser: null, students: [], certificates: [], drafts: {}, deletedIds: [], users: mockTeachers }),
      
      getLastLocalMutationTime: () => lastLocalMutationTime,
      
      loginWithGoogle: async () => {
        try {
          const { getAuth, signInWithPopup, GoogleAuthProvider } = await import("firebase/auth");
          const auth = getAuth(app);
          const provider = new GoogleAuthProvider();
          
          const result = await signInWithPopup(auth, provider);
          const firebaseUser = result.user;
          
          if (!firebaseUser || !firebaseUser.email) {
            throw new Error("Không thể lấy thông tin email từ Google.");
          }
          
          const email = firebaseUser.email;
          const state = get();
          
          // Tìm tài khoản hiện có khớp với email làm username hoặc email field
          let existingUser = state.users.find(u => 
            (u.username && u.username.toLowerCase() === email.toLowerCase()) || 
            (u.email && u.email.toLowerCase() === email.toLowerCase())
          );
          
          if (existingUser) {
            const updatedUser = {
              ...existingUser,
              avatarUrl: existingUser.avatarUrl || firebaseUser.photoURL || undefined
            };
            
            set({ currentUser: updatedUser });
            await get().syncWithServer(true);
            return updatedUser;
          } else {
            // Tạo tài khoản mới cho giáo viên đăng nhập bằng Gmail
            const newUser: User = {
              id: firebaseUser.uid,
              name: firebaseUser.displayName || email.split('@')[0],
              username: email,
              email: email,
              role: 'teacher',
              avatarUrl: firebaseUser.photoURL || undefined
            };
            
            set((state) => ({
              users: [...state.users, newUser],
              currentUser: newUser
            }));
            
            await get().syncWithServer(true);
            return newUser;
          }
        } catch (error) {
          console.error("Lỗi đăng nhập Google:", error);
          throw error;
        }
      },
      
      addCertificate: (cert) => {
        registerLocalMutation();
        return set((state) => {
          let updatedStudents = state.students;
          if (cert.paymentMethod === 'package') {
            updatedStudents = updatedStudents.map(s => {
              if (s.id === cert.studentId && s.packageRemainingSessions !== undefined) {
                const presentDays = cert.attendedDays.filter(d => !d.isAbsent).length;
                return { ...s, packageRemainingSessions: Math.max(0, s.packageRemainingSessions - presentDays) };
              }
              return s;
            });
          }
          const nextCertificates = [cert, ...state.certificates];
          setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
          return { certificates: nextCertificates, students: updatedStudents };
        });
      },
      
      updateCertificateStatus: (id, status) => {
        registerLocalMutation();
        return set((state) => {
          const nextCertificates = state.certificates.map(c => c.id === id ? { ...c, paymentStatus: status } : c);
          setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
          return { certificates: nextCertificates };
        });
      },

      deleteCertificate: (id) => {
        registerLocalMutation();
        return set((state) => {
          const nextCertificates = state.certificates.filter(c => c.id !== id);
          const nextDeletedIds = Array.from(new Set([...(state.deletedIds || []), id]));
          setTimeout(() => get().syncWithServer(true, { users: state.users, students: state.students, certificates: nextCertificates, deletedIds: nextDeletedIds }).catch(() => {}), 50);
          return { certificates: nextCertificates, deletedIds: nextDeletedIds };
        });
      },

      addUser: (user) => {
        registerLocalMutation();
        return set((state) => {
          let securedUser = { ...user };
          // 🛡️ LÁ CHẮN BẢO MẬT TUYỆT ĐỐI: Chỉ tài khoản super-admin (admin@phieuhoctap.com) được phép tạo người dùng role 'admin'
          if (securedUser.role === 'admin') {
            if (!state.currentUser || state.currentUser.username !== 'admin@phieuhoctap.com') {
              console.error("☠️ Phát hiện hành vi nâng quyền Admin trái phép thông qua addUser! Tự động cưỡng bức về giáo viên.");
              securedUser.role = 'teacher';
              securedUser.adminPermissions = [];
            }
          }

          const nextUsers = [...state.users, securedUser];
          setTimeout(() => get().syncWithServer(true).catch(() => {}), 100);
          return { users: nextUsers };
        });
      },
      updateUser: (updated) => {
        registerLocalMutation();
        return set((state) => {
          let securedUpdated = { ...updated };
          const original = state.users.find(u => u.id === updated.id);

          // 🛡️ LÁ CHẮN BẢO MẬT TUYỆT ĐỐI: Chỉ super-admin (admin@phieuhoctap.com) được đổi role của tài khoản khác thành 'admin'
          if (securedUpdated.role === 'admin') {
            if (!state.currentUser || state.currentUser.username !== 'admin@phieuhoctap.com') {
              console.error("☠️ Phát hiện hành vi nâng quyền Admin trái phép thông qua updateUser! Tự động cưỡng bức về cũ.");
              securedUpdated.role = original ? original.role : 'teacher';
              if (securedUpdated.role !== 'admin') {
                securedUpdated.adminPermissions = [];
              } else if (original) {
                securedUpdated.adminPermissions = original.adminPermissions;
              }
            }
          }

          // Chặn đứng hành vi thay đổi thông tin của super-admin từ các tài khoản mạo danh khác
          if (securedUpdated.username === 'admin@phieuhoctap.com') {
            if (!state.currentUser || state.currentUser.username !== 'admin@phieuhoctap.com') {
              console.error("☠️ Phát hiện hành vi can thiệp tài khoản Super Admin trái phép!");
              if (original) {
                securedUpdated = { ...original };
              } else {
                securedUpdated = { ...mockTeachers[0] };
              }
            }
          }

          const nextUsers = state.users.map(u => u.id === securedUpdated.id ? securedUpdated : u);
          const nextCurrentUser = state.currentUser?.id === securedUpdated.id ? securedUpdated : state.currentUser;
          setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
          return { users: nextUsers, currentUser: nextCurrentUser };
        });
      },

      deleteUser: (id) => {
        registerLocalMutation();
        return set((state) => {
          const nextUsers = state.users.filter(u => u.id !== id);
          const nextDeletedIds = Array.from(new Set([...(state.deletedIds || []), id]));
          setTimeout(() => get().syncWithServer(true, { users: nextUsers, students: state.students, certificates: state.certificates, deletedIds: nextDeletedIds }).catch(() => {}), 50);
          return { users: nextUsers, deletedIds: nextDeletedIds };
        });
      },

      addStudent: (student) => {
        registerLocalMutation();
        return set((state) => {
          const nextStudents = [...state.students, student];
          setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
          return { students: nextStudents };
        });
      },
      updateStudent: (updated) => {
        registerLocalMutation();
        return set((state) => {
          const nextStudents = state.students.map(s => s.id === updated.id ? updated : s);
          setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
          return { students: nextStudents };
        });
      },

      deleteStudent: (id) => {
        registerLocalMutation();
        return set((state) => {
          const nextStudents = state.students.filter(s => s.id !== id);
          const nextCertificates = state.certificates.filter(c => c.studentId !== id);
          const nextDeletedIds = Array.from(new Set([...(state.deletedIds || []), id]));
          setTimeout(() => get().syncWithServer(true, { users: state.users, students: nextStudents, certificates: nextCertificates, deletedIds: nextDeletedIds }).catch(() => {}), 50);
          return { students: nextStudents, certificates: nextCertificates, deletedIds: nextDeletedIds };
        });
      },

      deleteStudents: (ids) => {
        if (!ids || ids.length === 0) return;
        registerLocalMutation();
        return set((state) => {
          const nextStudents = state.students.filter(s => !ids.includes(s.id));
          const nextCertificates = state.certificates.filter(c => !ids.includes(c.studentId));
          const nextDeletedIds = Array.from(new Set([...(state.deletedIds || []), ...ids]));
          setTimeout(() => get().syncWithServer(true, { users: state.users, students: nextStudents, certificates: nextCertificates, deletedIds: nextDeletedIds }).catch(() => {}), 50);
          return { students: nextStudents, certificates: nextCertificates, deletedIds: nextDeletedIds };
        });
      },

      addSchedule: (schedule) => {
        registerLocalMutation();
        return set((state) => {
          const nextSchedules = [...(state.schedules || []), schedule];
          setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
          return { schedules: nextSchedules };
        });
      },

      updateSchedule: (updated) => {
        registerLocalMutation();
        return set((state) => {
          const nextSchedules = (state.schedules || []).map(s => s.id === updated.id ? updated : s);
          setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
          return { schedules: nextSchedules };
        });
      },

      deleteSchedule: (id) => {
        registerLocalMutation();
        return set((state) => {
          const nextSchedules = (state.schedules || []).filter(s => s.id !== id);
          const nextDeletedIds = Array.from(new Set([...(state.deletedIds || []), id]));
          setTimeout(() => get().syncWithServer(true, { 
            users: state.users, 
            students: state.students, 
            certificates: state.certificates, 
            schedules: nextSchedules, 
            deletedIds: nextDeletedIds 
          }).catch(() => {}));
          return { schedules: nextSchedules, deletedIds: nextDeletedIds };
        });
      },

      updateConfig: (config) => {
        registerLocalMutation();
        set({ config });
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },

      addPremiumRequest: (req) => {
        registerLocalMutation();
        return set((state) => {
          const nextRequests = [req, ...(state.premiumRequests || [])];
          setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
          return { premiumRequests: nextRequests };
        });
      },

      approvePremiumRequest: (id) => {
        registerLocalMutation();
        return set((state) => {
          let matchedUserId = state.premiumRequests.find(r => r.id === id)?.userId;
          const nextRequests = (state.premiumRequests || []).map(req => req.id === id ? { ...req, status: 'approved' as const, dateUpdated: new Date().toISOString() } : req);
          
          let nextUsers = state.users;
          let nextCurrentUser = state.currentUser;
          if (matchedUserId) {
            const expiresAtStr = new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString();
            nextUsers = state.users.map(u => u.id === matchedUserId ? { ...u, isPremiumActive: true, premiumExpiresAt: expiresAtStr } : u);
            if (state.currentUser?.id === matchedUserId) { nextCurrentUser = { ...state.currentUser, isPremiumActive: true, premiumExpiresAt: expiresAtStr }; }
          }
          setTimeout(() => get().syncWithServer(true).catch(() => {}), 100);
          return { premiumRequests: nextRequests, users: nextUsers, currentUser: nextCurrentUser };
        });
      },

      rejectPremiumRequest: (id) => {
        registerLocalMutation();
        return set((state) => {
          const nextRequests = (state.premiumRequests || []).map(req => req.id === id ? { ...req, status: 'rejected' as const, dateUpdated: new Date().toISOString() } : req);
          setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
          return { premiumRequests: nextRequests };
        });
      },

      cancelPremiumRequest: (id) => {
        registerLocalMutation();
        return set((state) => {
          const nextRequests = (state.premiumRequests || []).filter(req => req.id !== id);
          const nextDeletedIds = Array.from(new Set([...(state.deletedIds || []), id]));
          setTimeout(() => get().syncWithServer(true, { users: state.users, students: state.students, certificates: state.certificates, premiumRequests: nextRequests, deletedIds: nextDeletedIds }).catch(() => {}), 50);
          return { premiumRequests: nextRequests, deletedIds: nextDeletedIds };
        });
      },
      
      resetData: async () => {
        const state = get();
        const nextUsers = state.users.filter(u => u.role === 'admin');
        await state.syncWithServer(true, { users: nextUsers, students: [], certificates: [], drafts: {}, deletedIds: [] }).catch(() => {});
        set({ students: [], certificates: [], drafts: {}, users: nextUsers, deletedIds: [] });
      },

      theme: 'light',
      toggleTheme: () => set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),

      createPremiumPaymentLink: async () => {
        const state = get();
        if (!state.currentUser) return;
        const orderCode = Number(String(Date.now()).slice(-6)); 
        let finalAmount = state.config.premiumPrice || 49000;
        if (finalAmount <= 1000) finalAmount = finalAmount * 1000;

        try {
          const response = await fetch('/api/create-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderPayload: {
                orderCode: orderCode,
                amount: finalAmount,
                description: `PHT PREMIUM ${state.currentUser.id}`,
                cancelUrl: window.location.origin + '/teacher',
                returnUrl: window.location.origin + `/teacher?status=success&order=${orderCode}`
              },
              payosClientId: state.config.payosClientId,
              payosApiKey: state.config.payosApiKey,
              payosChecksumKey: state.config.payosChecksumKey
            })
          });

          const result = await response.json();
          if (result?.data?.checkoutUrl) {
            window.location.href = result.data.checkoutUrl;
          } else {
            console.error("PayOS response error:", result);
            alert("Lỗi tạo hóa đơn tự động từ PayOS!");
          }
        } catch (err) {
          alert("Không thể kết nối cổng thanh toán tự động!");
        }
      },

      startFreeTrial: async () => {
        const state = get();
        if (!state.currentUser) return;
        if (state.currentUser.hasUsedTrial) {
          alert("Tài khoản của bạn đã sử dụng lượt dùng thử miễn phí 3 ngày!");
          return;
        }

        const deviceId = getOrCreateDeviceId();
        const fingerprint = getBrowserFingerprint();

        // 🛡️ Lá chắn chống lạm dụng dùng thử (Anti-Trial Abuse Shield)
        // Kiểm tra xem thiết bị (deviceId) hoặc dấu vân tay trình duyệt (fingerprint) này đã được dùng ở bất kỳ tài khoản nào khác chưa
        const hasDeviceClaimedTrial = (state.users || []).some(u => 
          u.hasUsedTrial && 
          u.id !== state.currentUser?.id && 
          (u.trialDeviceId === deviceId || u.trialFingerprint === fingerprint)
        );

        const hasLocalClaimToken = typeof window !== 'undefined' && localStorage.getItem('pht_trial_claimed_local') === 'true';

        if (hasDeviceClaimedTrial || hasLocalClaimToken) {
          alert("🛡️ Phát hiện lạm dụng dùng thử:\n\nThiết bị hoặc trình duyệt của thầy cô đã từng kích hoạt chương trình dùng thử 3 ngày miễn phí ở một tài khoản khác trên hệ thống.\n\nĐể tiếp tục sử dụng các tính năng cao cấp, thầy cô vui lòng nâng cấp gói chính thức (49k/tháng) hoặc liên hệ Admin để được hỗ trợ kích hoạt thủ công!");
          if (typeof window !== 'undefined') {
            localStorage.setItem('pht_trial_claimed_local', 'true');
          }
          return;
        }

        registerLocalMutation();
        const trialExpires = new Date();
        trialExpires.setDate(trialExpires.getDate() + 3);

        const updatedUser: User = {
          ...state.currentUser,
          trialStartedAt: new Date().toISOString(),
          trialExpiresAt: trialExpires.toISOString(),
          hasUsedTrial: true,
          trialDeviceId: deviceId,
          trialFingerprint: fingerprint,
        };

        if (typeof window !== 'undefined') {
          localStorage.setItem('pht_trial_claimed_local', 'true');
        }

        set({
          users: state.users.map(u => u.id === state.currentUser?.id ? updatedUser : u),
          currentUser: updatedUser
        });
        await get().syncWithServer(true);
      },

      checkPremiumPaymentStatus: async (orderCode: number) => {
        const state = get();
        if (!state.currentUser) return false;

        const emailValue = state.currentUser.email || "";
        const usernameValue = state.currentUser.username || "";
        const targetEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue) ? emailValue : (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(usernameValue) ? usernameValue : null);
        const expiresAtStr = new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString();

        try {
          const response = await fetch('/api/create-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderCode: orderCode,
              payosClientId: state.config.payosClientId,
              payosApiKey: state.config.payosApiKey,
              payosChecksumKey: state.config.payosChecksumKey,
              emailPayload: targetEmail ? {
                customerName: state.currentUser.name || 'Giáo viên',
                customerEmail: targetEmail,
                expiresAtStr: expiresAtStr
              } : null
            })
          });

          const result = await response.json();
          if (result?.data?.status === 'PAID') {
            registerLocalMutation();
            const updatedCurrentUser = { ...state.currentUser, isPremiumActive: true, premiumExpiresAt: expiresAtStr };
            
            const nextRequests = [...(state.premiumRequests || [])];
            const hasExisting = nextRequests.some(r => r.id === `payos-${orderCode}`);
            if (!hasExisting) {
              const newRequest = {
                id: `payos-${orderCode}`,
                userId: state.currentUser.id,
                userName: state.currentUser.name,
                userUsername: state.currentUser.username,
                receiptImage: 'payos',
                status: 'approved' as const,
                dateCreated: new Date().toISOString(),
                dateUpdated: new Date().toISOString(),
                amount: state.config.premiumPrice || 49000,
                paymentMethod: 'payos' as const,
                description: `Thanh toán Gói VIP tự động qua PayOS (Đơn #${orderCode})`
              };
              nextRequests.unshift(newRequest);
            }

            set({ 
              users: state.users.map(u => u.id === state.currentUser?.id ? updatedCurrentUser : u), 
              currentUser: updatedCurrentUser,
              premiumRequests: nextRequests
            });
            await get().syncWithServer(true);
            return true;
          }
          return false;
        } catch (err) { return false; }
      },

      activatePremiumUserManually: async (userId: string) => {
        const state = get();
        registerLocalMutation();
        const expiresAtStr = new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString();
        const targetUser = state.users.find(u => u.id === userId);

        const nextRequests = [...(state.premiumRequests || [])];
        const newRequest = {
          id: `manual-active-${userId}-${Date.now()}`,
          userId: userId,
          userName: targetUser?.name || 'Giáo viên',
          userUsername: targetUser?.username || '',
          receiptImage: 'manual_admin',
          status: 'approved' as const,
          dateCreated: new Date().toISOString(),
          dateUpdated: new Date().toISOString(),
          amount: state.config.premiumPrice || 49000,
          paymentMethod: 'payos' as const,
          description: `Kích hoạt thủ công bởi Quản trị viên`
        };
        nextRequests.unshift(newRequest);

        const updatedUsers = state.users.map(u => u.id === userId ? { ...u, isPremiumActive: true, premiumExpiresAt: expiresAtStr } : u);
        const updatedCurrentUser = state.currentUser?.id === userId ? { ...state.currentUser, isPremiumActive: true, premiumExpiresAt: expiresAtStr } : state.currentUser;
        set({ users: updatedUsers, currentUser: updatedCurrentUser, premiumRequests: nextRequests });
        setTimeout(() => {
          const latest = get();
          get().syncWithServer(true, { users: latest.users, students: latest.students, certificates: latest.certificates, premiumRequests: latest.premiumRequests, deletedIds: latest.deletedIds || [] }).catch(() => {});
        }, 50);
        return true;
      },

      // 🌟 ĐÃ KHÔI PHỤC TOÀN BỘ 100% CƠ CHẾ MERGE HAI CHIỀU GỐC + KHÓA CHẶT QUYỀN SUPER ADMIN
      syncWithServer: async (pushState = true, forceCleanData = null) => {
        if (forceCleanData && (forceCleanData as any).isCriticalRestore) {
          return get()._executeSyncWithServer(pushState, forceCleanData);
        }

        if (forceCleanData) {
          pendingForceCleanData = forceCleanData;
        }

        if (pushState) {
          nextPushStateNeeded = true;
        }

        return new Promise<void>((resolve, reject) => {
          if (syncTimeout) {
            clearTimeout(syncTimeout);
          }

          const delay = pushState ? 1200 : 600;

          syncTimeout = setTimeout(async () => {
            const finalPush = nextPushStateNeeded;
            const finalForceCleanData = pendingForceCleanData;
            nextPushStateNeeded = false;
            pendingForceCleanData = null;
            
            try {
              if (activeSyncPromise) {
                await activeSyncPromise;
              }
              activeSyncPromise = get()._executeSyncWithServer(finalPush, finalForceCleanData);
              await activeSyncPromise;
              activeSyncPromise = null;
              resolve();
            } catch (err) {
              activeSyncPromise = null;
              reject(err);
            }
          }, delay);
        });
      },

      _executeSyncWithServer: async (pushState = true, forceCleanData = null) => {
        try {
          if (typeof navigator !== 'undefined' && !navigator.onLine) {
            console.warn("Network is offline. Firestore sync skipped.");
            return;
          }
          const state = get();
          const docRef = doc(db, "app_data", "global_store");
          
          if (forceCleanData) {
            registerLocalMutation();
            
            const rawUsers = forceCleanData.users !== undefined ? forceCleanData.users : state.users;
            const filteredUsers = (rawUsers || []).filter((u: any) => u && u.id && u.username && u.username !== 'admin' && u.username !== 'Admin');
            if (!filteredUsers.some((u: any) => u && u.username === 'admin@phieuhoctap.com')) {
              filteredUsers.push(mockTeachers[0]);
            }
            
            const mergedDeletedIds = Array.from(new Set([
              ...(state.deletedIds || []),
              ...(forceCleanData.deletedIds || [])
            ]));

            const rawStudents = forceCleanData.students !== undefined ? forceCleanData.students : state.students;
            const rawCertificates = forceCleanData.certificates !== undefined ? forceCleanData.certificates : state.certificates;
            const rawSchedules = forceCleanData.schedules !== undefined ? forceCleanData.schedules : state.schedules;
            const rawPremiumRequests = forceCleanData.premiumRequests !== undefined ? forceCleanData.premiumRequests : state.premiumRequests;
            const rawDrafts = forceCleanData.drafts !== undefined ? forceCleanData.drafts : state.drafts;

            const finalUsersClean = filteredUsers.filter((u: any) => u && u.id && !mergedDeletedIds.includes(u.id));
            const finalStudentsClean = (rawStudents || []).filter((s: any) => s && s.id && !mergedDeletedIds.includes(s.id));
            const finalCertificatesClean = (rawCertificates || []).filter((c: any) => c && c.id && !mergedDeletedIds.includes(c.id));
            const finalSchedulesClean = (rawSchedules || []).filter((s: any) => s && s.id && !mergedDeletedIds.includes(s.id));

            const cleanPayload = JSON.parse(
              safeJsonStringify({
                users: finalUsersClean,
                students: finalStudentsClean,
                certificates: finalCertificatesClean,
                schedules: finalSchedulesClean,
                premiumRequests: rawPremiumRequests || [],
                drafts: rawDrafts || {},
                deletedIds: mergedDeletedIds,
                updatedAt: new Date().toISOString()
              })
            );
            await setDoc(docRef, cleanPayload);
            return;
          }

          let data = null;

          if (pushState) {
            registerLocalMutation();
            const docSnap = await getDoc(docRef);
            const latestState = get();
            
            let cloudDeletedIds: string[] = [];
            let cloudUsers: User[] = [];
            if (docSnap.exists()) {
              const cloudData = docSnap.data();
              if (cloudData && Array.isArray(cloudData.deletedIds)) {
                cloudDeletedIds = cloudData.deletedIds;
              }
              if (cloudData && Array.isArray(cloudData.users)) {
                cloudUsers = cloudData.users.filter((u: any) => u && u.id);
              }
            }

            const mergedDeletedIds = Array.from(new Set([
              ...(latestState.deletedIds || []),
              ...cloudDeletedIds
            ]));

            let mergedUsers = [...(latestState.users || [])].filter((u: any) => u && u.id);
            let mergedStudents = [...(latestState.students || [])].filter((s: any) => s && s.id);
            let mergedCertificates = [...(latestState.certificates || [])].filter((c: any) => c && c.id);
            let mergedSchedules = [...(latestState.schedules || [])].filter((s: any) => s && s.id);
            let mergedDrafts = { ...latestState.drafts };

            if (docSnap.exists()) {
              const cloudData = docSnap.data();
              if (cloudData) {
                cloudUsers.forEach(cu => {
                   if (cu && cu.username && cu.username !== 'admin' && cu.username !== 'Admin' && !mergedUsers.some(mu => mu && mu.id === cu.id)) {
                    mergedUsers.push(cu);
                  }
                });
                
                const cloudStudents: Student[] = (cloudData.students || []).filter((s: any) => s && s.id);
                cloudStudents.forEach(cs => {
                  if (cs && cs.id && !mergedStudents.some(ms => ms && ms.id === cs.id)) {
                    mergedStudents.push(cs);
                  }
                });

                const cloudCerts: Certificate[] = (cloudData.certificates || []).filter((c: any) => c && c.id);
                cloudCerts.forEach(cc => {
                  if (cc && cc.id && !mergedCertificates.some(mc => mc && mc.id === cc.id)) {
                    mergedCertificates.push(cc);
                  }
                });

                const cloudSchedules: Schedule[] = (cloudData.schedules || []).filter((s: any) => s && s.id);
                cloudSchedules.forEach(cs => {
                  if (cs && cs.id && !mergedSchedules.some(ms => ms && ms.id === cs.id)) {
                    mergedSchedules.push(cs);
                   }
                });

                const cloudDrafts: Record<string, any> = cloudData.drafts || {};
                Object.keys(cloudDrafts).forEach(studentId => {
                  if (!mergedDrafts[studentId] || Object.keys(mergedDrafts[studentId]).length === 0) {
                    mergedDrafts[studentId] = cloudDrafts[studentId];
                  } else {
                    mergedDrafts[studentId] = { ...cloudDrafts[studentId], ...mergedDrafts[studentId] };
                  }
                });
              }
            }

            mergedUsers = mergedUsers.filter(u => u && u.id && u.username && u.username !== 'admin' && u.username !== 'Admin' && !mergedDeletedIds.includes(u.id));

            // 🛡️ LÁ CHẮN BẢO MẬT TUYỆT ĐỐI KHÔNG KHƠI PHỤC ADMIN TRÁI PHÉP:
            // Tự động kiểm tra chéo từng tài khoản được yêu cầu đẩy lên với trạng thái thực tế cũ trên cơ sở dữ liệu (cloudUsers).
            // Nếu tài khoản mới đề xuất có role: 'admin' mà người tạo ra việc đồng bộ này không phải Super Admin (admin@phieuhoctap.com)
            // VÀ tài khoản này trên cơ sở dữ liệu gốc chưa từng được cấp quyền admin, chúng ta SẼ GIÁNG CHỨC VỀ 'teacher' ngay lập tức!
            const isSuperAdminPushing = latestState.currentUser?.username === 'admin@phieuhoctap.com';
            mergedUsers = mergedUsers.map((u: any) => {
              if (u.username === 'admin@phieuhoctap.com') {
                return { ...u, role: 'admin' };
              }
              if (u.role === 'admin') {
                if (!isSuperAdminPushing) {
                  const existingCloudUser = cloudUsers.find((cu: any) => cu.id === u.id || cu.username === u.username);
                  if (!existingCloudUser || existingCloudUser.role !== 'admin') {
                    console.error(`🛡️ LÁ CHẮN BẢO MẬT: Từ chối đồng bộ quyền Admin cho người dùng '${u.username}'!`);
                    return {
                      ...u,
                      role: 'teacher',
                      adminPermissions: []
                    };
                  }
                }
              }
              return u;
            });

            mergedStudents = mergedStudents.filter(s => s && s.id && !mergedDeletedIds.includes(s.id));
            mergedCertificates = mergedCertificates.filter(c => c && c.id && !mergedDeletedIds.includes(c.id));
            mergedSchedules = mergedSchedules.filter(s => s && s.id && !mergedDeletedIds.includes(s.id));

            Object.keys(mergedDrafts).forEach(studentId => {
              if (mergedDeletedIds.includes(studentId) || !mergedStudents.some(s => s && s.id === studentId)) {
                delete mergedDrafts[studentId];
              }
            });

            if (!mergedUsers.some(u => u && u.username === 'admin@phieuhoctap.com')) {
              mergedUsers.push(mockTeachers[0]);
            }

            const cleanData = JSON.parse(
              safeJsonStringify({
                users: mergedUsers,
                students: mergedStudents,
                certificates: mergedCertificates,
                premiumRequests: latestState.premiumRequests || [],
                drafts: mergedDrafts,
                schedules: mergedSchedules,
                deletedIds: mergedDeletedIds,
                updatedAt: new Date().toISOString()
              })
            );

            await setDoc(docRef, cleanData, { merge: true });
            data = { users: mergedUsers, students: mergedStudents, certificates: mergedCertificates, premiumRequests: latestState.premiumRequests || [], drafts: mergedDrafts, schedules: mergedSchedules, deletedIds: mergedDeletedIds };
          } else {
            // Ngăn chặn kéo đè dữ liệu từ server nếu giáo viên đang có thao tác chỉnh sửa trong vòng 8 giây qua
            if (Date.now() - lastLocalMutationTime < 8000) {
              return;
            }
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
              data = docSnap.data();
            }
          }

          if (data) {
            set((prev) => {
              let nextCurrentUser = prev.currentUser;
              
              if (prev.currentUser && Array.isArray(data.users)) {
                const refreshed = data.users.find((u: any) => u && u.id === prev.currentUser?.id);
                if (refreshed) {
                  nextCurrentUser = refreshed;
                }
              }

              // 🛡️ LÁ CHẮN LONG MẠCH: Ép chết nick admin@phieuhoctap.com luôn luôn giữ role admin, bất tử trước mọi bug đồng bộ cloud
              if (nextCurrentUser && nextCurrentUser.username === 'admin@phieuhoctap.com') {
                nextCurrentUser.role = 'admin';
              }

              const cloudDeletedIds = Array.isArray(data.deletedIds) ? data.deletedIds : [];
              const mergedDeletedIds = Array.from(new Set([ ...(prev.deletedIds || []), ...cloudDeletedIds ]));

              let finalUsers = Array.isArray(data.users) ? [...data.users].filter((u: any) => u && u.id) : [...prev.users].filter((u: any) => u && u.id);
              prev.users.forEach((localU) => {
                if (localU && localU.id && !mergedDeletedIds.includes(localU.id) && !finalUsers.some((u: any) => u && u.id === localU.id)) {
                  finalUsers.push(localU);
                }
              });
              finalUsers = finalUsers.filter((u: any) => u && u.id && u.username && u.username !== 'admin' && u.username !== 'Admin' && !mergedDeletedIds.includes(u.id));
              
              if (!finalUsers.some((u: any) => u && u.username === 'admin@phieuhoctap.com')) {
                finalUsers = [...finalUsers, mockTeachers[0]];
              }

              const serverStudents = Array.isArray(data.students) ? data.students.filter((s: any) => s && s.id) : prev.students;
              const serverCertificates = Array.isArray(data.certificates) ? data.certificates.filter((c: any) => c && c.id) : prev.certificates;
              const serverSchedules = Array.isArray(data.schedules) ? data.schedules.filter((s: any) => s && s.id) : prev.schedules || [];
              const serverPremiumRequests = Array.isArray(data.premiumRequests) ? data.premiumRequests.filter((pr: any) => pr && pr.id) : prev.premiumRequests || [];

              const finalStudents = serverStudents.filter(s => s && s.id && !mergedDeletedIds.includes(s.id));
              prev.students.forEach((localS) => {
                if (localS && localS.id && !mergedDeletedIds.includes(localS.id) && !finalStudents.some((s) => s && s.id === localS.id)) {
                  finalStudents.push(localS);
                }
              });

              const finalCertificates = serverCertificates.filter(c => c && c.id && !mergedDeletedIds.includes(c.id));
              prev.certificates.forEach((localC) => {
                if (localC && localC.id && !mergedDeletedIds.includes(localC.id) && !finalCertificates.some((c) => c && c.id === localC.id)) {
                  finalCertificates.push(localC);
                }
              });

              const finalSchedules = serverSchedules.filter(s => s && s.id && !mergedDeletedIds.includes(s.id));
              (prev.schedules || []).forEach((localS) => {
                if (localS && localS.id && !mergedDeletedIds.includes(localS.id) && !finalSchedules.some((s) => s && s.id === localS.id)) {
                  finalSchedules.push(localS);
                }
              });

              const finalPremiumRequests = serverPremiumRequests.filter((pr: any) => pr && pr.id && !mergedDeletedIds.includes(pr.id));
              (prev.premiumRequests || []).forEach((localPR) => {
                if (localPR && localPR.id && !mergedDeletedIds.includes(localPR.id) && !finalPremiumRequests.some((pr: any) => pr && pr.id === localPR.id)) {
                  finalPremiumRequests.push(localPR);
                }
              });

              const serverDrafts = data.drafts || {};
              const finalDrafts: Record<string, any> = {};
              Object.keys(serverDrafts).forEach((studentId) => {
                if (!mergedDeletedIds.includes(studentId)) {
                  finalDrafts[studentId] = serverDrafts[studentId];
                }
              });

              Object.keys(finalDrafts).forEach(studentId => {
                if (mergedDeletedIds.includes(studentId) || !finalStudents.some(s => s.id === studentId)) {
                  delete finalDrafts[studentId];
                }
              });

              return {
                users: finalUsers,
                students: finalStudents,
                certificates: finalCertificates,
                schedules: finalSchedules,
                premiumRequests: finalPremiumRequests,
                drafts: finalDrafts,
                currentUser: nextCurrentUser,
                deletedIds: mergedDeletedIds
              };
            });
          }
        } catch (e: any) {
          if (e && (e.message?.includes('offline') || e.code === 'unavailable' || e.message?.includes('get document') || e.message?.includes('Failed to get'))) {
            console.warn("Firestore is currently offline or unavailable. Sync deferred:", e.message);
          } else {
            console.error("Firestore sync error:", e);
          }
        }
      }
    }),
    {
      name: 'phieuhoctap-storage-v2',
      partialize: (state) => ({
        currentUser: state.currentUser,
        users: state.users,
        students: state.students,
        certificates: state.certificates,
        schedules: state.schedules,
        premiumRequests: state.premiumRequests,
        drafts: state.drafts,
        config: state.config,
        deletedIds: state.deletedIds,
        theme: state.theme
      }),
      storage: {
        getItem: (name) => {
          const str = localStorage.getItem(name);
          if (!str) return null;
          try {
            const parsed = JSON.parse(str);
            if (parsed && typeof parsed === 'object' && parsed.state) {
              const s = parsed.state;
              if (Array.isArray(s.users)) {
                s.users = s.users.filter((u: any) => u !== null && u !== undefined && typeof u === 'object' && u.id);
              }
              if (Array.isArray(s.students)) {
                s.students = s.students.filter((st: any) => st !== null && st !== undefined && typeof st === 'object' && st.id);
              }
              if (Array.isArray(s.certificates)) {
                s.certificates = s.certificates.filter((c: any) => c !== null && c !== undefined && typeof c === 'object' && c.id);
              }
              if (Array.isArray(s.schedules)) {
                s.schedules = s.schedules.filter((sch: any) => sch !== null && sch !== undefined && typeof sch === 'object' && sch.id);
              }
              if (Array.isArray(s.premiumRequests)) {
                s.premiumRequests = s.premiumRequests.filter((pr: any) => pr !== null && pr !== undefined && typeof pr === 'object' && pr.id);
              }
              if (s.currentUser !== undefined && (s.currentUser === null || (typeof s.currentUser === 'object' && (!s.currentUser.id || !s.currentUser.role)))) {
                s.currentUser = null;
              }
              
              // 🛡️ BẢO MẬT PHIÊN LÀM VIỆC: Chặn đứng hack chèn currentUser trực tiếp vào localStorage ở ngoài trình duyệt
              if (s.currentUser && s.currentUser.username === 'admin@phieuhoctap.com') {
                const expectedSignature = getAdminSessionSignature();
                if (typeof window !== 'undefined' && sessionStorage.getItem('admin_verified_session') !== expectedSignature) {
                  console.warn("🛡️ LÁ CHẮN BẢO MẬT: Phát hiện đăng nhập Super Admin lậu từ localStorage mà chưa xác thực mật khẩu. Đăng xuất cưỡng bức!");
                  s.currentUser = null;
                }
              }
            }
            return parsed;
          } catch {
            return null;
          }
        },
        setItem: (name, value) => {
          try {
            const str = safeJsonStringify(value);
            localStorage.setItem(name, str);
          } catch (e) {
            console.error("Zustand setItem error:", e);
          }
        },
        removeItem: (name) => {
          localStorage.removeItem(name);
        }
      }
    }
  )
);

if (typeof window !== 'undefined') {
  setInterval(() => {
    if (Date.now() - lastLocalMutationTime > 15000) {
      useStore.getState().syncWithServer(false).catch(() => {});
    }
  }, 15000);
}
