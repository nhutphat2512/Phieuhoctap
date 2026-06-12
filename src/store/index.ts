import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc, getDoc } from "firebase/firestore";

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
  password?: string;
  role: UserRole;
  className?: string;
  gender?: 'male' | 'female' | 'other';
  bankConfig?: BankConfig;
  avatarUrl?: string;
  centerName?: string;
  centerSlogan?: string;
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

export interface SystemConfig {
  commentBank: string[];
}

interface AppState {
  currentUser: User | null;
  users: User[];
  students: Student[];
  certificates: Certificate[];
  drafts: Record<string, Partial<Certificate>>;
  config: SystemConfig;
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
  resetData: () => Promise<void>; // Đổi thành Promise<void> vì là hàm async
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  syncWithServer: (pushState?: boolean, forceCleanData?: any) => Promise<void>;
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
      drafts: {},
      config: {
        commentBank: []
      },

      updateDraft: (studentId, updates) => set((state) => ({
        drafts: {
          ...state.drafts,
          [studentId]: {
            ...state.drafts[studentId],
            ...updates
          }
        }
      })),

      clearDraft: (studentId) => set((state) => {
        const newDrafts = { ...state.drafts };
        delete newDrafts[studentId];
        return { drafts: newDrafts };
      }),

      login: (username, password) => {
        // 🚀 CƠ CHẾ PHÁ KHÓA CƯỠNG BỨC: Gõ đúng tài khoản tối cao là vào thẳng bất chấp Firebase đang lưu gì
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

          // Chủ động đẩy đè dữ liệu sạch lên mây sau 100ms
          setTimeout(() => {
            const latestState = get();
            const cleanPayload = {
              users: latestState.users,
              students: latestState.students,
              certificates: latestState.certificates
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
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 100);
        return success;
      },
      
      logout: () => set({ currentUser: null }),
      
      addCertificate: (cert) => set((state) => {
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
      }),
      
      updateCertificateStatus: (id, status) => set((state) => {
        const nextCertificates = state.certificates.map(c => c.id === id ? { ...c, paymentStatus: status } : c);
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
        return { certificates: nextCertificates };
      }),

      deleteCertificate: (id) => set((state) => {
        const nextCertificates = state.certificates.filter(c => c.id !== id);
        const forceClean = {
          users: state.users,
          students: state.students,
          certificates: nextCertificates
        };
        setTimeout(() => get().syncWithServer(true, forceClean).catch(() => {}), 50);
        return { certificates: nextCertificates };
      }),

      addUser: (user) => set((state) => {
        const nextUsers = [...state.users, user];
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
        return { users: nextUsers };
      }),
      updateUser: (updated) => set((state) => {
        const nextUsers = state.users.map(u => u.id === updated.id ? updated : u);
        const nextCurrentUser = state.currentUser?.id === updated.id ? updated : state.currentUser;
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
        return {
          users: nextUsers,
          currentUser: nextCurrentUser
        };
      }),

      deleteUser: (id) => set((state) => {
        const nextUsers = state.users.filter(u => u.id !== id);
        
        const forceClean = {
          users: nextUsers,
          students: state.students,
          certificates: state.certificates
        };
        
        setTimeout(() => get().syncWithServer(true, forceClean).catch(() => {}), 50);
        return { users: nextUsers };
      }),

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
          
          const forceClean = {
            users: state.users,
            students: nextStudents,
            certificates: nextCertificates
          };

          setTimeout(() => get().syncWithServer(true, forceClean).catch(() => {}), 50);
          
          return { 
            students: nextStudents,
            certificates: nextCertificates
          };
        });
      },

      updateConfig: (config) => {
        set({ config });
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },
      
      // 🚀 FIX TRIỆT ĐỂ: Chuyển resetData thành hàm async cứng, ép ghi đè mây trước khi đổi UI về số 0
      resetData: async () => {
        const state = get();
        const nextUsers = state.users.filter(u => u.role === 'admin');
        
        const forceClean = {
          users: nextUsers,
          students: [],
          certificates: []
        };

        // Đồng bộ cưỡng bức thẳng lên Firebase và bắt hệ thống đợi lệnh này hoàn thành xong xuôi
        await state.syncWithServer(true, forceClean).catch(() => {});

        // Mây đã sạch rác hoàn toàn -> Lúc này mới an toàn đưa các chỉ số giao diện về 0
        set({
          students: [],
          certificates: [],
          users: nextUsers
        });
      },

      theme: 'light',
      toggleTheme: () => set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),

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
            const cleanPayload = JSON.parse(
              JSON.stringify({
                users: filteredUsers,
                students: forceCleanData.students,
                certificates: forceCleanData.certificates,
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
            let mergedUsers = [...latestState.users];
            let mergedStudents = [...latestState.students];
            let mergedCertificates = [...latestState.certificates];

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
              }
            }

            mergedUsers = mergedUsers.filter(u => u.username !== 'admin' && u.username !== 'Admin');
            if (!mergedUsers.some(u => u.username === 'admin@phieuhoctap.com')) {
              mergedUsers.push(mockTeachers[0]);
            }

            const cleanData = JSON.parse(
              JSON.stringify({
                users: mergedUsers,
                students: mergedStudents,
                certificates: mergedCertificates,
                updatedAt: new Date().toISOString()
              })
            );

            await setDoc(docRef, cleanData, { merge: true });
            data = { users: mergedUsers, students: mergedStudents, certificates: mergedCertificates };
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
                  nextCurrentUser = refreshed;
                }
              }

              let finalUsers = Array.isArray(data.users) ? data.users : prev.users;
              finalUsers = finalUsers.filter((u: any) => u.username !== 'admin' && u.username !== 'Admin');
              
              if (!finalUsers.some((u: any) => u.username === 'admin@phieuhoctap.com')) {
                finalUsers = [...finalUsers, mockTeachers[0]];
              }

              const serverStudents = Array.isArray(data.students) ? data.students : prev.students;
              const serverCertificates = Array.isArray(data.certificates) ? data.certificates : prev.certificates;

              const finalStudents = [...serverStudents];
              prev.students.forEach((localS) => {
                if (!finalStudents.some((s) => s.id === localS.id)) {
                  finalStudents.push(localS);
                }
              });

              const finalCertificates = [...serverCertificates];
              prev.certificates.forEach((localC) => {
                if (!finalCertificates.some((c) => c.id === localC.id)) {
                  finalCertificates.push(localC);
                }
              });

              return {
                users: finalUsers,
                students: finalStudents,
                certificates: finalCertificates,
                currentUser: nextCurrentUser
              };
            });
          }
        } catch (e) {
          console.error('[Firebase Sync Error]:', e);
        }
      }
    }),
    {
      name: 'phieubengoan-storage-v2',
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