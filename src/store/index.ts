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

// ... (Các interface User, Student, Certificate, v.v. giữ nguyên như cũ của bồ)
export type UserRole = 'teacher' | 'admin';
export interface User { id: string; name: string; username: string; email?: string; password?: string; role: UserRole; isPremiumActive?: boolean; premiumExpiresAt?: string; }
export interface SystemConfig { commentBank: string[]; premiumPrice?: number; premiumBankName?: string; premiumAccountNo?: string; premiumAccountName?: string; payosClientId?: string; payosApiKey?: string; }

interface AppState {
  currentUser: User | null;
  users: User[];
  students: any[];
  certificates: any[];
  drafts: Record<string, any>;
  config: SystemConfig;
  deletedIds: string[];
  syncWithServer: (pushState?: boolean, forceCleanData?: any) => Promise<void>;
  createPremiumPaymentLink: () => Promise<void>;
  checkPremiumPaymentStatus: (orderCode: number) => Promise<boolean>;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      currentUser: null,
      users: [{ id: 'a1', name: 'Quản Trị Viên', username: 'admin@phieuhoctap.com', password: 'phat251204@', role: 'admin' }],
      students: [],
      certificates: [],
      drafts: {},
      deletedIds: [],
      config: {
        commentBank: [],
        premiumPrice: 49000,
        premiumBankName: 'MB Bank',
        premiumAccountNo: '0012512049999',
        premiumAccountName: 'DOAN NHUT PHAT',
        payosClientId: '1fa23c2b-5636-45ef-a2d6-f864b528ccfa',
        payosApiKey: 'e6551c84-5dcf-40ab-b8c4-98f8ddcc7a87'
      },

      syncWithServer: async (pushState = true, forceCleanData = null) => {
        try {
          const docRef = doc(db, "app_data", "global_store");
          if (forceCleanData) await setDoc(docRef, forceCleanData);
          else if (pushState) {
            const state = get();
            await setDoc(docRef, { users: state.users, students: state.students, certificates: state.certificates, drafts: state.drafts, deletedIds: state.deletedIds, updatedAt: new Date().toISOString() }, { merge: true });
          } else {
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) set(docSnap.data() as any);
          }
        } catch (e) { console.error(e); }
      },

      createPremiumPaymentLink: async () => {
        const state = get();
        if (!state.currentUser) return;

        const orderCode = Number(String(Date.now()).slice(-6)); 
        const rawPrice = state.config.premiumPrice ?? 49000;
        const currentPrice = rawPrice <= 1000 ? rawPrice * 1000 : rawPrice;

        try {
          // GỌI QUA API ROUTE VERCEL (File api/create-payment.ts)
          const response = await fetch('/api/create-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderPayload: {
                orderCode,
                amount: currentPrice,
                description: `PHT PREMIUM ${state.currentUser.id}`.slice(0, 25),
                cancelUrl: window.location.origin + '/teacher',
                returnUrl: window.location.origin + `/teacher?status=success&order=${orderCode}`
              },
              payosClientId: state.config.payosClientId,
              payosApiKey: state.config.payosApiKey
            })
          });

          const result = await response.json();
          if (result?.data?.checkoutUrl) {
            window.open(result.data.checkoutUrl, '_self'); 
          } else {
            alert("Lỗi PayOS: " + (result.message || "Không thể tạo đơn hàng"));
          }
        } catch (err) {
          alert("Lỗi kết nối tới Server API!");
        }
      },

      checkPremiumPaymentStatus: async (orderCode: number) => {
        const state = get();
        try {
          const response = await fetch(`/api/check-payment?orderCode=${orderCode}`);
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

      // ... (Giữ lại các hàm login, logout, updateDraft, v.v. của bồ)
    }),
    { name: 'phieuhoctap-storage-v2' }
  )
);
