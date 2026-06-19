import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc, getDoc } from "firebase/firestore";
import emailjs from '@emailjs/browser';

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
}

export function isUserPremium(user: User | null | undefined): boolean {
  if (!user) return false;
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
  createPremiumPaymentLink: () => Promise<void>;
  checkPremiumPaymentStatus: (orderCode: number) => Promise<boolean>;
  activatePremiumUserManually: (userId: string) => Promise<boolean>;
}

let lastLocalMutationTime = 0;
const registerLocalMutation = () => {
  lastLocalMutationTime = Date.now();
};

const mockTeachers: User[] = [
  { id: 'a1', name: 'Quản Trị Viên', username: 'admin@phieuhoctap.com', password: 'phat251204@', role: 'admin' }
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
        if (username === 'admin@phieuhoctap.com' && password === 'phat251204@') {
          const adminUser: User = { id: 'a1', name: 'Quản Trị Viên', username: 'admin@phieuhoctap.com', role: 'admin' };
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
          const nextUsers = [...state.users, user];
          setTimeout(() => get().syncWithServer(true).catch(() => {}), 100);
          return { users: nextUsers };
        });
      },
      updateUser: (updated) => {
        registerLocalMutation();
        return set((state) => {
          const nextUsers = state.users.map(u => u.id === updated.id ? updated : u);
          const nextCurrentUser = state.currentUser?.id === updated.id ? updated : state.currentUser;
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
            set({ users: state.users.map(u => u.id === state.currentUser?.id ? updatedCurrentUser : u), currentUser: updatedCurrentUser });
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
        const updatedUsers = state.users.map(u => u.id === userId ? { ...u, isPremiumActive: true, premiumExpiresAt: expiresAtStr } : u);
        const updatedCurrentUser = state.currentUser?.id === userId ? { ...state.currentUser, isPremiumActive: true, premiumExpiresAt: expiresAtStr } : state.currentUser;
        set({ users: updatedUsers, currentUser: updatedCurrentUser });
        setTimeout(() => {
          const latest = get();
          get().syncWithServer(true, { users: latest.users, students: latest.students, certificates: latest.certificates, deletedIds: latest.deletedIds || [] }).catch(() => {});
        }, 50);
        return true;
      },

      // 🌟 ĐÃ KHÔI PHỤC TOÀN BỘ 100% CƠ CHẾ MERGE HAI CHIỀU GỐC + KHÓA CHẶT QUYỀN SUPER ADMIN
      syncWithServer: async (pushState = true, forceCleanData = null) => {
        try {
          const state = get();
          const docRef = doc(db, "app_data", "global_store");
          
          if (forceCleanData) {
            registerLocalMutation();
            const filteredUsers = forceCleanData.users.filter((u: any) => u.username !== 'admin' && u.username !== 'Admin');
            if (!filteredUsers.some((u: any) => u.username === 'admin@phieuhoctap.com')) {
              filteredUsers.push(mockTeachers[0]);
            }
            
            const mergedDeletedIds = Array.from(new Set([
              ...(state.deletedIds || []),
              ...(forceCleanData.deletedIds || [])
            ]));

            const finalUsersClean = filteredUsers.filter((u: any) => !mergedDeletedIds.includes(u.id));
            const finalStudentsClean = forceCleanData.students.filter((s: any) => !mergedDeletedIds.includes(s.id));
            const finalCertificatesClean = forceCleanData.certificates.filter((c: any) => !mergedDeletedIds.includes(c.id));
            const finalSchedulesClean = (forceCleanData.schedules || []).filter((s: any) => !mergedDeletedIds.includes(s.id));

            const cleanPayload = JSON.parse(
              JSON.stringify({
                users: finalUsersClean,
                students: finalStudentsClean,
                certificates: finalCertificatesClean,
                schedules: finalSchedulesClean,
                premiumRequests: forceCleanData.premiumRequests || [],
                drafts: forceCleanData.drafts || {},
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
            if (docSnap.exists()) {
              const cloudData = docSnap.data();
              if (cloudData && Array.isArray(cloudData.deletedIds)) {
                cloudDeletedIds = cloudData.deletedIds;
              }
            }

            const mergedDeletedIds = Array.from(new Set([
              ...(latestState.deletedIds || []),
              ...cloudDeletedIds
            ]));

            let mergedUsers = [...latestState.users];
            let mergedStudents = [...latestState.students];
            let mergedCertificates = [...latestState.certificates];
            let mergedSchedules = [...(latestState.schedules || [])];
            let mergedDrafts = { ...latestState.drafts };

            if (docSnap.exists()) {
              const cloudData = docSnap.data();
              if (cloudData) {
                const cloudUsers: User[] = cloudData.users || [];
                cloudUsers.forEach(cu => {
                   if (cu.username !== 'admin' && cu.username !== 'Admin' && !mergedUsers.some(mu => mu.id === cu.id)) {
                    mergedUsers.push(cu);
                  }
                });
                
                const cloudStudents: Student[] = cloudData.students || [];
                cloudStudents.forEach(cs => {
                  if (!mergedStudents.some(ms => ms.id === cs.id)) {
                    mergedStudents.push(cs);
                  }
                });

                const cloudCerts: Certificate[] = cloudData.certificates || [];
                cloudCerts.forEach(cc => {
                  if (!mergedCertificates.some(mc => mc.id === cc.id)) {
                    mergedCertificates.push(cc);
                  }
                });

                const cloudSchedules: Schedule[] = cloudData.schedules || [];
                cloudSchedules.forEach(cs => {
                  if (!mergedSchedules.some(ms => ms.id === cs.id)) {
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

            mergedUsers = mergedUsers.filter(u => u.username !== 'admin' && u.username !== 'Admin' && !mergedDeletedIds.includes(u.id));
            mergedStudents = mergedStudents.filter(s => !mergedDeletedIds.includes(s.id));
            mergedCertificates = mergedCertificates.filter(c => !mergedDeletedIds.includes(c.id));
            mergedSchedules = mergedSchedules.filter(s => !mergedDeletedIds.includes(s.id));

            Object.keys(mergedDrafts).forEach(studentId => {
              if (mergedDeletedIds.includes(studentId) || !mergedStudents.some(s => s.id === studentId)) {
                delete mergedDrafts[studentId];
              }
            });

            if (!mergedUsers.some(u => u.username === 'admin@phieuhoctap.com')) {
              mergedUsers.push(mockTeachers[0]);
            }

            const cleanData = JSON.parse(
              JSON.stringify({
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
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
              data = docSnap.data();
            }
          }

          if (data) {
            set((prev) => {
              let nextCurrentUser = prev.currentUser;
              
              if (prev.currentUser && Array.isArray(data.users)) {
                const refreshed = data.users.find((u: any) => u.id === prev.currentUser?.id);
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

              let finalUsers = Array.isArray(data.users) ? [...data.users] : [...prev.users];
              prev.users.forEach((localU) => {
                if (!mergedDeletedIds.includes(localU.id) && !finalUsers.some((u: any) => u.id === localU.id)) {
                  finalUsers.push(localU);
                }
              });
              finalUsers = finalUsers.filter((u: any) => u.username !== 'admin' && u.username !== 'Admin' && !mergedDeletedIds.includes(u.id));
              
              if (!finalUsers.some((u: any) => u.username === 'admin@phieuhoctap.com')) {
                finalUsers = [...finalUsers, mockTeachers[0]];
              }

              const serverStudents = Array.isArray(data.students) ? data.students : prev.students;
              const serverCertificates = Array.isArray(data.certificates) ? data.certificates : prev.certificates;
              const serverSchedules = Array.isArray(data.schedules) ? data.schedules : prev.schedules || [];
              const serverPremiumRequests = Array.isArray(data.premiumRequests) ? data.premiumRequests : prev.premiumRequests || [];

              const finalStudents = serverStudents.filter(s => !mergedDeletedIds.includes(s.id));
              prev.students.forEach((localS) => {
                if (!mergedDeletedIds.includes(localS.id) && !finalStudents.some((s) => s.id === localS.id)) {
                  finalStudents.push(localS);
                }
              });

              const finalCertificates = serverCertificates.filter(c => !mergedDeletedIds.includes(c.id));
              prev.certificates.forEach((localC) => {
                if (!mergedDeletedIds.includes(localC.id) && !finalCertificates.some((c) => c.id === localC.id)) {
                  finalCertificates.push(localC);
                }
              });

              const finalSchedules = serverSchedules.filter(s => !mergedDeletedIds.includes(s.id));
              (prev.schedules || []).forEach((localS) => {
                if (!mergedDeletedIds.includes(localS.id) && !finalSchedules.some((s) => s.id === localS.id)) {
                  finalSchedules.push(localS);
                }
              });

              const finalPremiumRequests = serverPremiumRequests.filter((pr: any) => !mergedDeletedIds.includes(pr.id));
              (prev.premiumRequests || []).forEach((localPR) => {
                if (!mergedDeletedIds.includes(localPR.id) && !finalPremiumRequests.some((pr: any) => pr.id === localPR.id)) {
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
        } catch (e) { console.error(e); }
      }
    }),
    { name: 'phieuhoctap-storage-v2' }
  )
);

if (typeof window !== 'undefined') {
  setInterval(() => {
    if (Date.now() - lastLocalMutationTime > 6500) {
      useStore.getState().syncWithServer(false).catch(() => {});
    }
  }, 4500);
}
