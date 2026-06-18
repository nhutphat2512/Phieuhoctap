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
          const nextDrafts = {
            ...state.drafts,
            [studentId]: {
              ...state.drafts[studentId],
              ...updates
            }
          };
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
            const nextUsers = cleanUsers.some(u => u.username === 'admin@phieuhoctap.com') 
              ? cleanUsers 
              : [...cleanUsers, adminUser];
            
            return { 
              currentUser: adminUser,
              users: nextUsers
            };
          });

          setTimeout(() => {
            const latestState = get();
            const cleanPayload = {
              users: latestState.users,
              students: latestState.students,
              certificates: latestState.certificates,
              deletedIds: latestState.deletedIds || []
            };
            get().syncWithServer(true, cleanPayload).catch(() => {});
          }, 100);

          return true;
        }

        let success = false;
        set((state) => {
          if (username === 'admin' || username === 'Admin') return state;
          
          const user = state.users.find(u => u.username === username && u.password === password);
          if (user) {
            success = true;
            return { currentUser: user };
          }
          return state;
        });
        if (success) {
          setTimeout(() => get().syncWithServer(false).catch(() => {}), 100);
        }
        return success;
      },
      
      logout: () => set({ 
        currentUser: null,
        students: [],
        certificates: [],
        drafts: {},
        deletedIds: []
      }),
      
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
          return { 
            certificates: nextCertificates,
            students: updatedStudents 
          };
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
          const forceClean = {
            users: state.users,
            students: state.students,
            certificates: nextCertificates,
            deletedIds: nextDeletedIds
          };
          setTimeout(() => get().syncWithServer(true, forceClean).catch(() => {}), 50);
          return { 
            certificates: nextCertificates,
            deletedIds: nextDeletedIds
          };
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
          return {
            users: nextUsers,
            currentUser: nextCurrentUser
          };
        });
      },

      deleteUser: (id) => {
        registerLocalMutation();
        return set((state) => {
          const nextUsers = state.users.filter(u => u.id !== id);
          const nextDeletedIds = Array.from(new Set([...(state.deletedIds || []), id]));
          
          const forceClean = {
            users: nextUsers,
            students: state.students,
            certificates: state.certificates,
            deletedIds: nextDeletedIds
          };
          
          setTimeout(() => get().syncWithServer(true, forceClean).catch(() => {}), 50);
          return { 
            users: nextUsers,
            deletedIds: nextDeletedIds
          };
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
          
          const forceClean = {
            users: state.users,
            students: nextStudents,
            certificates: nextCertificates,
            deletedIds: nextDeletedIds
          };

          setTimeout(() => get().syncWithServer(true, forceClean).catch(() => {}), 50);
          
          return { 
            students: nextStudents,
            certificates: nextCertificates,
            deletedIds: nextDeletedIds
          };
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
          let matchedUserId: string | undefined;
          const nextRequests = (state.premiumRequests || []).map((req) => {
            if (req.id === id) {
              matchedUserId = req.userId;
              return { ...req, status: 'approved' as const, dateUpdated: new Date().toISOString() };
            }
            return req;
          });

          let nextUsers = state.users;
          let nextCurrentUser = state.currentUser;

          if (matchedUserId) {
            const userId = matchedUserId;
            const expiresAt = new Date();
            expiresAt.setMonth(expiresAt.getMonth() + 1);
            const expiresAtStr = expiresAt.toISOString();
            nextUsers = state.users.map((u) => {
              if (u.id === userId) {
                return { ...u, isPremiumActive: true, premiumExpiresAt: expiresAtStr };
              }
              return u;
            });
            if (state.currentUser && state.currentUser.id === userId) {
              nextCurrentUser = { ...state.currentUser, isPremiumActive: true, premiumExpiresAt: expiresAtStr };
            }
          }

          setTimeout(() => get().syncWithServer(true).catch(() => {}), 100);
          return { 
            premiumRequests: nextRequests,
            users: nextUsers,
            currentUser: nextCurrentUser
          };
        });
      },

      rejectPremiumRequest: (id) => {
        registerLocalMutation();
        return set((state) => {
          const nextRequests = (state.premiumRequests || []).map((req) => {
            if (req.id === id) {
              return { ...req, status: 'rejected' as const, dateUpdated: new Date().toISOString() };
            }
            return req;
          });
          setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
          return { premiumRequests: nextRequests };
        });
      },

      cancelPremiumRequest: (id) => {
        registerLocalMutation();
        return set((state) => {
          const nextRequests = (state.premiumRequests || []).filter((req) => req.id !== id);
          const nextDeletedIds = Array.from(new Set([...(state.deletedIds || []), id]));
          
          const forceClean = {
            users: state.users,
            students: state.students,
            certificates: state.certificates,
            premiumRequests: nextRequests,
            deletedIds: nextDeletedIds
          };
          
          setTimeout(() => get().syncWithServer(true, forceClean).catch(() => {}), 50);
          return { 
            premiumRequests: nextRequests,
            deletedIds: nextDeletedIds
          };
        });
      },
      
      resetData: async () => {
        const state = get();
        const nextUsers = state.users.filter(u => u.role === 'admin');
        
        const forceClean = {
          users: nextUsers,
          students: [],
          certificates: [],
          drafts: {},
          deletedIds: []
        };

        await state.syncWithServer(true, forceClean).catch(() => {});

        set({
          students: [],
          certificates: [],
          drafts: {},
          users: nextUsers,
          deletedIds: []
        });
      },

      theme: 'light',
      toggleTheme: () => set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),

      createPremiumPaymentLink: async () => {
        const state = get();
        if (!state.currentUser) return;

        const orderCode = Number(String(Date.now()).slice(-6)); 

        let finalAmount = state.config.premiumPrice || 49000;
        if (finalAmount <= 1000) {
          finalAmount = finalAmount * 1000;
        }

        const orderPayload = {
          orderCode: orderCode,
          amount: finalAmount,
          description: `PHT PREMIUM ${state.currentUser.id}`, 
          cancelUrl: window.location.origin + '/teacher',
          returnUrl: window.location.origin + `/teacher?status=success&order=${orderCode}`,
          payosClientId: state.config.payosClientId || '1fa23c2b-5636-45ef-a2d6-f864b528ccfa',
          payosApiKey: state.config.payosApiKey || 'e6551c84-5dcf-40ab-b8c4-98f8ddcc7a87',
          payosChecksumKey: state.config.payosChecksumKey || 'e37b9738a0aa61c14a984f272e87174c738f034f80acf990b691d62477977016'
        };

        try {
          const response = await fetch('/api/create-payment-link', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(orderPayload)
          });

          const result = await response.json();
          if (result && result.data && result.data.checkoutUrl) {
            window.location.href = result.data.checkoutUrl;
          } else {
            console.error("PayOS response error:", result);
            alert("Lỗi tạo hóa đơn tự động từ PayOS!");
          }
        } catch (err) {
          console.error("PayOS Error:", err);
          alert("Không thể kết nối cổng thanh toán tự động!");
        }
      },

      checkPremiumPaymentStatus: async (orderCode: number) => {
        const state = get();
        if (!state.currentUser) return false;

        try {
          const response = await fetch('/api/check-payment-status', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              orderCode: orderCode,
              payosClientId: state.config.payosClientId || '1fa23c2b-5636-45ef-a2d6-f864b528ccfa',
              payosApiKey: state.config.payosApiKey || 'e6551c84-5dcf-40ab-b8c4-98f8ddcc7a87',
              payosChecksumKey: state.config.payosChecksumKey || 'e37b9738a0aa61c14a984f272e87174c738f034f80acf990b691d62477977016'
            })
          });

          const result = await response.json();
          if (result && result.data && result.data.status === 'PAID') {
            registerLocalMutation();
            
            const userId = state.currentUser.id;
            const expiresAt = new Date();
            expiresAt.setMonth(expiresAt.getMonth() + 1);
            const expiresAtStr = expiresAt.toISOString();
            const updatedUsers = state.users.map(u => u.id === userId ? { ...u, isPremiumActive: true, premiumExpiresAt: expiresAtStr } : u);
            const updatedCurrentUser = { ...state.currentUser, isPremiumActive: true, premiumExpiresAt: expiresAtStr };

            set({
              users: updatedUsers,
              currentUser: updatedCurrentUser
            });

            const emailValue = updatedCurrentUser ? (updatedCurrentUser.email || "") : "";
            const usernameValue = updatedCurrentUser ? (updatedCurrentUser.username || "") : "";
            const targetEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)
              ? emailValue
              : (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(usernameValue) ? usernameValue : null);

            if (targetEmail) {
              const emailTemplateParams = {
                user_name: updatedCurrentUser ? updatedCurrentUser.name : 'Giáo viên',
                to_name: updatedCurrentUser ? updatedCurrentUser.name : 'Giáo viên',
                username: updatedCurrentUser ? updatedCurrentUser.name : 'Giáo viên',
                recipient_name: updatedCurrentUser ? updatedCurrentUser.name : 'Giáo viên',
                to_email: targetEmail,
                email: targetEmail,
                user_email: targetEmail,
                message: `Tài khoản của bạn đã được kích hoạt thành công tính năng Premium VIP!`,
                expiry_date: new Date(expiresAtStr).toLocaleDateString('vi-VN'),
              };

              emailjs.send(
                 'service_7orlchd',     
                 'template_ed7lam3',    
                 emailTemplateParams,
                 'O8Ky1P7kGCTgJqN1X'   // 🌟 ĐÃ CẬP NHẬT CHÍNH XÁC PUBLIC KEY BỒ VỪA GỬI
              )
              .then(() => {
                console.log('Đã gửi email kích hoạt Premium thành công!');
              })
              .catch((error) => {
                console.error('Lỗi bắn mail EmailJS:', error);
              });
            } else {
              console.warn('Không gửi được email do không tìm thấy email hợp lệ của khách hàng.');
            }

            setTimeout(() => {
              const latestState = get();
              const cleanPayload = {
                users: latestState.users,
                students: latestState.students,
                certificates: latestState.certificates,
                deletedIds: latestState.deletedIds || []
              };
              get().syncWithServer(true, cleanPayload).catch(() => {});
            }, 50);

            return true;
          }
          return false;
        } catch (err) {
          console.error("Check payment err:", err);
          return false;
        }
      },

      activatePremiumUserManually: async (userId: string) => {
        const state = get();
        registerLocalMutation();

        const expiresAt = new Date();
        expiresAt.setMonth(expiresAt.getMonth() + 1);
        const expiresAtStr = expiresAt.toISOString();

        const updatedUsers = state.users.map((u) => {
          if (u.id === userId) {
            return { ...u, isPremiumActive: true, premiumExpiresAt: expiresAtStr };
          }
          return u;
        });

        const targetUser = state.users.find(u => u.id === userId);
        const updatedCurrentUser = state.currentUser && state.currentUser.id === userId
          ? { ...state.currentUser, isPremiumActive: true, premiumExpiresAt: expiresAtStr }
          : state.currentUser;

        set({
          users: updatedUsers,
          currentUser: updatedCurrentUser
        });

        const userToNotify = targetUser || state.currentUser;
        if (userToNotify) {
          const emailValue = userToNotify.email || "";
          const usernameValue = userToNotify.username || "";
          const targetEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)
            ? emailValue
            : (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(usernameValue) ? usernameValue : null);

          if (targetEmail) {
            const emailTemplateParams = {
              user_name: userToNotify.name,
              to_name: userToNotify.name,
              username: userToNotify.name,
              recipient_name: userToNotify.name,
              to_email: targetEmail,
              email: targetEmail,
              user_email: targetEmail,
              message: `Tài khoản của bạn đã được kích hoạt thành công tính năng Premium VIP!`,
              expiry_date: new Date(expiresAtStr).toLocaleDateString('vi-VN'),
            };

            emailjs.send(
              'service_7orlchd',     
              'template_ed7lam3',    
              emailTemplateParams,
              'O8Ky1P7kGCTgJqN1X'
            )
            .then(() => {
              console.log('Đã gửi email kích hoạt Premium thành công!');
            })
            .catch((error) => {
              console.error('Lỗi bắn mail EmailJS:', error);
            });
          } else {
            console.warn('Không tìm thấy tài khoản email hợp lệ nhận thư của khách hàng.');
          }
        }

        setTimeout(() => {
          const latestState = get();
          const cleanPayload = {
            users: latestState.users,
            students: latestState.students,
            certificates: latestState.certificates,
            deletedIds: latestState.deletedIds || []
          };
          get().syncWithServer(true, cleanPayload).catch(() => {});
        }, 50);

        return true;
      },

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

            const cleanPayload = JSON.parse(
              JSON.stringify({
                users: finalUsersClean,
                students: finalStudentsClean,
                certificates: finalCertificatesClean,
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

                const cloudDrafts: Record<string, any> = cloudData.drafts || {};
                Object.keys(cloudDrafts).forEach(studentId => {
                  if (!mergedDrafts[studentId] || Object.keys(mergedDrafts[studentId]).length === 0) {
                    mergedDrafts[studentId] = cloudDrafts[studentId];
                  } else {
                    mergedDrafts[studentId] = {
                      ...cloudDrafts[studentId],
                      ...mergedDrafts[studentId]
                    };
                  }
                });
              }
            }

            mergedUsers = mergedUsers.filter(u => u.username !== 'admin' && u.username !== 'Admin' && !mergedDeletedIds.includes(u.id));
            mergedStudents = mergedStudents.filter(s => !mergedDeletedIds.includes(s.id));
            mergedCertificates = mergedCertificates.filter(c => !mergedDeletedIds.includes(c.id));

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
                deletedIds: mergedDeletedIds,
                updatedAt: new Date().toISOString()
              })
            );

            await setDoc(docRef, cleanData, { merge: true });
            data = { 
              users: mergedUsers, 
              students: mergedStudents, 
              certificates: mergedCertificates,
              premiumRequests: latestState.premiumRequests || [],
              drafts: mergedDrafts,
              deletedIds: mergedDeletedIds
            };
          } else {
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
              data = docSnap.data();
            }
          }

          if (data) {
            set((prev) => {
              let nextCurrentUser = prev.currentUser;
              
              if (prev.currentUser && (prev.currentUser.username === 'admin' || prev.currentUser.username === 'Admin')) {
                nextCurrentUser = null;
              } else if (prev.currentUser && Array.isArray(data.users)) {
                const refreshed = data.users.find((u: any) => u.id === prev.currentUser?.id);
                if (refreshed) {
                  const hasChanged = JSON.stringify(refreshed) !== JSON.stringify(prev.currentUser);
                  if (hasChanged) {
                    nextCurrentUser = refreshed;
                  }
                }
              }

              const cloudDeletedIds = Array.isArray(data.deletedIds) ? data.deletedIds : [];
              const mergedDeletedIds = Array.from(new Set([
                ...(prev.deletedIds || []),
                ...cloudDeletedIds
              ]));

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
                premiumRequests: finalPremiumRequests,
                drafts: finalDrafts,
                currentUser: nextCurrentUser,
                deletedIds: mergedDeletedIds
              };
            });
          }
        } catch (e) {
          console.error('[Firebase Sync Error]:', e);
        }
      }
    }),
    {
      name: 'phieuhoctap-storage-v2',
    }
  )
);

if (typeof window !== 'undefined') {
  setTimeout(() => {
    if (Date.now() - lastLocalMutationTime > 6500) {
      useStore.getState().syncWithServer(false).catch(() => {});
    }
  }, 1000);

  setInterval(() => {
    if (Date.now() - lastLocalMutationTime > 6500) {
      useStore.getState().syncWithServer(false).catch(() => {});
    }
  }, 4500);
}