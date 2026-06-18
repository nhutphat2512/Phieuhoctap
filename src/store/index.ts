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

interface AppState {
  currentUser: User | null;
  users: User[];
  students: Student[];
  certificates: Certificate[];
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
  syncWithServer: (pushState?: boolean, forceCleanData?: any) => Promise<void>;
  createPremiumPaymentLink: () => Promise<void>;
  checkPremiumPaymentStatus: (orderCode: number) => Promise<boolean>;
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
          set((state) => ({ currentUser: adminUser, users: [...state.users.filter(u => u.username !== 'admin@phieuhoctap.com'), adminUser] }));
          return true;
        }
        let success = false;
        set((state) => {
          const user = state.users.find(u => u.username === username && u.password === password);
          if (user) { success = true; return { currentUser: user }; }
          return state;
        });
        return success;
      },
      
      logout: () => set({ currentUser: null, students: [], certificates: [], drafts: {}, deletedIds: [] }),
      
      addCertificate: (cert) => {
        registerLocalMutation();
        set((state) => {
          const nextCertificates = [cert, ...state.certificates];
          setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
          return { certificates: nextCertificates };
        });
      },
      
      updateCertificateStatus: (id, status) => {
        registerLocalMutation();
        set((state) => ({ certificates: state.certificates.map(c => c.id === id ? { ...c, paymentStatus: status } : c) }));
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },

      deleteCertificate: (id) => {
        registerLocalMutation();
        set((state) => {
          const nextCertificates = state.certificates.filter(c => c.id !== id);
          return { certificates: nextCertificates, deletedIds: Array.from(new Set([...state.deletedIds, id])) };
        });
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },

      addUser: (user) => {
        registerLocalMutation();
        set((state) => ({ users: [...state.users, user] }));
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 100);
      },
      
      updateUser: (updated) => {
        registerLocalMutation();
        set((state) => ({ users: state.users.map(u => u.id === updated.id ? updated : u), currentUser: state.currentUser?.id === updated.id ? updated : state.currentUser }));
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },

      deleteUser: (id) => {
        registerLocalMutation();
        set((state) => ({ users: state.users.filter(u => u.id !== id), deletedIds: Array.from(new Set([...state.deletedIds, id])) }));
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },

      addStudent: (student) => {
        registerLocalMutation();
        set((state) => ({ students: [...state.students, student] }));
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },
      
      updateStudent: (updated) => {
        registerLocalMutation();
        set((state) => ({ students: state.students.map(s => s.id === updated.id ? updated : s) }));
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },

      deleteStudent: (id) => {
        registerLocalMutation();
        set((state) => ({ students: state.students.filter(s => s.id !== id), certificates: state.certificates.filter(c => c.studentId !== id), deletedIds: Array.from(new Set([...state.deletedIds, id])) }));
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },

      updateConfig: (config) => {
        registerLocalMutation();
        set({ config });
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },

      addPremiumRequest: (req) => {
        registerLocalMutation();
        set((state) => ({ premiumRequests: [req, ...state.premiumRequests] }));
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },

      approvePremiumRequest: (id) => {
        registerLocalMutation();
        set((state) => {
          let matchedUserId = state.premiumRequests.find(r => r.id === id)?.userId;
          const nextRequests = state.premiumRequests.map(req => req.id === id ? { ...req, status: 'approved' as const } : req);
          const nextUsers = state.users.map(u => u.id === matchedUserId ? { ...u, isPremiumActive: true, premiumExpiresAt: new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString() } : u);
          return { premiumRequests: nextRequests, users: nextUsers, currentUser: state.currentUser?.id === matchedUserId ? { ...state.currentUser, isPremiumActive: true } : state.currentUser };
        });
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 100);
      },

      rejectPremiumRequest: (id) => {
        registerLocalMutation();
        set((state) => ({ premiumRequests: state.premiumRequests.map(req => req.id === id ? { ...req, status: 'rejected' as const } : req) }));
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },

      cancelPremiumRequest: (id) => {
        registerLocalMutation();
        set((state) => ({ premiumRequests: state.premiumRequests.filter(req => req.id !== id), deletedIds: Array.from(new Set([...state.deletedIds, id])) }));
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },
      
      resetData: async () => {
        set({ students: [], certificates: [], drafts: {}, users: mockTeachers, deletedIds: [] });
        await get().syncWithServer(true, { users: mockTeachers, students: [], certificates: [], drafts: {}, deletedIds: [] });
      },

      theme: 'light',
      toggleTheme: () => set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),

      createPremiumPaymentLink: async () => {
        const state = get();
        if (!state.currentUser) return;
        const orderCode = Number(String(Date.now()).slice(-6));
        const rawPrice = state.config.premiumPrice ?? 49000;
        const currentPrice = rawPrice <= 1000 ? rawPrice * 1000 : rawPrice;
        
        try {
          // Dùng corsproxy.io để vượt lỗi CORS khi gọi từ Frontend
          const response = await fetch("https://corsproxy.io/?" + encodeURIComponent("https://api-merchant.payos.vn/v2/payment-requests"), {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-client-id': state.config.payosClientId || '1fa23c2b-5636-45ef-a2d6-f864b528ccfa',
              'x-api-key': state.config.payosApiKey || 'e6551c84-5dcf-40ab-b8c4-98f8ddcc7a87'
            },
            body: JSON.stringify({
              orderCode: orderCode,
              amount: currentPrice,
              description: `PHT PREMIUM ${state.currentUser.id}`.slice(0, 25),
              cancelUrl: window.location.origin + '/teacher',
              returnUrl: window.location.origin + `/teacher?status=success&order=${orderCode}`
            })
          });
          const result = await response.json();
          if (result?.data?.checkoutUrl) window.open(result.data.checkoutUrl, '_self');
          else alert("Lỗi PayOS: " + JSON.stringify(result));
        } catch (err) {
          alert("Lỗi kết nối PayOS!");
        }
      },

      checkPremiumPaymentStatus: async (orderCode: number) => {
        const state = get();
        if (!state.currentUser) return false;
        try {
          const response = await fetch(`https://corsproxy.io/?${encodeURIComponent(`https://api-merchant.payos.vn/v2/payment-requests/${orderCode}`)}`, {
            method: 'GET',
            headers: {
              'x-client-id': state.config.payosClientId || '1fa23c2b-5636-45ef-a2d6-f864b528ccfa',
              'x-api-key': state.config.payosApiKey || 'e6551c84-5dcf-40ab-b8c4-98f8ddcc7a87'
            }
          });
          const result = await response.json();
          if (result?.data?.status === 'PAID') {
            const expiresAt = new Date(); expiresAt.setMonth(expiresAt.getMonth() + 1);
            set({
                users: state.users.map(u => u.id === state.currentUser?.id ? { ...u, isPremiumActive: true, premiumExpiresAt: expiresAt.toISOString() } : u),
                currentUser: { ...state.currentUser, isPremiumActive: true, premiumExpiresAt: expiresAt.toISOString() }
            });
            return true;
          }
          return false;
        } catch (err) { return false; }
      },

      syncWithServer: async (pushState = true, forceCleanData = null) => {
        // Log xử lý đồng bộ...
        try {
           const docRef = doc(db, "app_data", "global_store");
           if(forceCleanData) await setDoc(docRef, forceCleanData);
           else if(pushState) {
              const latest = get();
              await setDoc(docRef, { users: latest.users, students: latest.students, certificates: latest.certificates, drafts: latest.drafts, deletedIds: latest.deletedIds, updatedAt: new Date().toISOString() }, { merge: true });
           } else {
              const docSnap = await getDoc(docRef);
              if(docSnap.exists()) {
                  const data = docSnap.data();
                  set({ users: data.users, students: data.students, certificates: data.certificates, drafts: data.drafts, deletedIds: data.deletedIds });
              }
           }
        } catch(e) { console.error(e); }
      }
    }),
    { name: 'phieuhoctap-storage-v2' }
  )
);
