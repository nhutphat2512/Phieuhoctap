import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc, getDoc, collection, getDocs, deleteDoc, query, where, onSnapshot } from "firebase/firestore";
import { getAuth, signInWithPopup, GoogleAuthProvider, signOut } from "firebase/auth";
import { getStorage } from "firebase/storage";
import emailjs from '@emailjs/browser';
import { sha256Sync } from '../utils/hash';
import { EncryptionService } from '../services/encryptionService';
import { ResourceCategory, FileType, ResourceFolder, ResourceItem } from '../types/resource';
import { presetFolders, presetResources, PRESET_DEMO_RESOURCE_IDS } from '../data/presetResources';
import { SeasonTheme, SeasonTwoColors, SeasonThemeCustomMap } from '../utils/themeSeasons';
import { TutorProfile, ParentJobPost, TutorMatchInteraction, GeoLocation, SwipeAction } from '../types/tutorMatch';
import { presetTutors, presetParentJobs } from '../data/presetTutorMatches';
import { DEFAULT_USER_LOCATION, calculateDistanceKm } from '../utils/geoUtils';

export type { ResourceCategory, FileType, ResourceFolder, ResourceItem, SeasonTheme, SeasonTwoColors, SeasonThemeCustomMap, TutorProfile, ParentJobPost, TutorMatchInteraction, GeoLocation, SwipeAction };

const firebaseConfig = {
  apiKey: "AIzaSyCPjXhg6_2oIKMzOwy6G8nNjc-c22pkjyU",
  authDomain: "phieu-hoc-tap.firebaseapp.com",
  projectId: "phieu-hoc-tap",
  storageBucket: "phieu-hoc-tap.firebasestorage.app",
  messagingSenderId: "336052029940",
  appId: "1:336052029940:web:846f0a4d589b55a4e391a1",
  measurementId: "G-DPDYVQS9E2"
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);

export function safeJsonStringify(obj: any): string {
  const seen = new WeakSet<any>();

  function safeClone(value: any): any {
    if (value === null || value === undefined) {
      return value;
    }
    
    const type = typeof value;
    if (type !== 'object') {
      return type === 'function' || type === 'symbol' ? undefined : value;
    }

    // Filter out DOM nodes, Window, Document, Events, Audio, Image, Canvas, etc.
    if (
      (typeof Node !== 'undefined' && value instanceof Node) ||
      (typeof Event !== 'undefined' && value instanceof Event) ||
      (typeof window !== 'undefined' && (value === window || value === document)) ||
      (typeof HTMLImageElement !== 'undefined' && value instanceof HTMLImageElement) ||
      (typeof HTMLCanvasElement !== 'undefined' && value instanceof HTMLCanvasElement) ||
      (typeof AudioContext !== 'undefined' && value instanceof AudioContext) ||
      (typeof MediaStream !== 'undefined' && value instanceof MediaStream) ||
      typeof value.nodeType === 'number' ||
      typeof value.ownerDocument !== 'undefined' ||
      value.$$typeof ||
      value._reactName ||
      value._owner ||
      value._store
    ) {
      return undefined;
    }

    // Handle Date object
    if (value instanceof Date) {
      return value.toISOString();
    }

    // Cycle detection across whole object graph
    if (seen.has(value)) {
      return undefined;
    }

    const isArray = Array.isArray(value);
    const isPlainObject = Object.prototype.toString.call(value) === '[object Object]' && 
      (!value.constructor || value.constructor.name === 'Object');

    if (!isArray && !isPlainObject) {
      return undefined;
    }

    seen.add(value);

    if (isArray) {
      const clonedArr: any[] = [];
      for (let i = 0; i < value.length; i++) {
        try {
          const item = safeClone(value[i]);
          clonedArr.push(item === undefined ? null : item);
        } catch {
          clonedArr.push(null);
        }
      }
      return clonedArr;
    }

    // Plain object
    const clonedObj: Record<string, any> = {};
    try {
      const keys = Object.keys(value);
      for (const key of keys) {
        if (key.startsWith('_') || key.startsWith('$$')) continue;
        try {
          const propVal = value[key];
          const clonedVal = safeClone(propVal);
          if (clonedVal !== undefined) {
            clonedObj[key] = clonedVal;
          }
        } catch {
          // ignore getter throwing
        }
      }
    } catch {
      return {};
    }

    return clonedObj;
  }

  try {
    const cleaned = safeClone(obj);
    const stringifySeen = new WeakSet();
    return JSON.stringify(cleaned, (_k, v) => {
      if (typeof v === 'object' && v !== null) {
        if (
          (v.constructor && (v.constructor.name === 'Y2' || v.constructor.name === 'Ka' || v.constructor.name === 'hd')) ||
          stringifySeen.has(v)
        ) {
          return undefined;
        }
        stringifySeen.add(v);
      }
      return v;
    });
  } catch (error) {
    console.warn("Safe serialization fallback triggered:", error);
    try {
      const fallbackSeen = new WeakSet();
      return JSON.stringify(obj, (key, value) => {
        if (typeof value === 'object' && value !== null) {
          if (
            key.startsWith('_') ||
            key.startsWith('$$') ||
            (value.constructor && (value.constructor.name === 'Y2' || value.constructor.name === 'Ka' || value.constructor.name === 'hd')) ||
            (typeof Event !== 'undefined' && value instanceof Event) ||
            (typeof Node !== 'undefined' && value instanceof Node) ||
            fallbackSeen.has(value)
          ) {
            return undefined;
          }
          fallbackSeen.add(value);
        }
        return value;
      });
    } catch {
      return "{}";
    }
  }
}

/**
 * Loại bỏ tất cả các field có giá trị undefined hoặc circular structure trước khi đẩy vào Firestore.
 * Tránh lỗi 'Function setDoc() called with invalid data. Unsupported field value: undefined'
 * hoặc 'Converting circular structure to JSON'.
 */
export function cleanFirestoreData<T>(obj: T, seen = new WeakSet<any>()): T {
  if (obj === null || obj === undefined) return obj;
  
  const type = typeof obj;
  if (type === 'function' || type === 'symbol') {
    return undefined as unknown as T;
  }

  if (type === 'object') {
    // Drop DOM nodes, Events, Window, Document, Audio, Canvas, etc.
    if (
      (typeof Node !== 'undefined' && obj instanceof Node) ||
      (typeof Event !== 'undefined' && obj instanceof Event) ||
      (typeof window !== 'undefined' && (obj === window || obj === document)) ||
      (typeof HTMLImageElement !== 'undefined' && obj instanceof HTMLImageElement) ||
      (typeof HTMLCanvasElement !== 'undefined' && obj instanceof HTMLCanvasElement) ||
      typeof (obj as any).nodeType === 'number' ||
      typeof (obj as any).ownerDocument !== 'undefined' ||
      (obj as any).$$typeof ||
      (obj as any)._reactName ||
      (obj as any)._owner
    ) {
      return undefined as unknown as T;
    }

    if (obj instanceof Date) {
      return (obj as Date).toISOString() as unknown as T;
    }

    if (seen.has(obj as any)) {
      return undefined as unknown as T;
    }
    seen.add(obj as any);

    if (Array.isArray(obj)) {
      return obj
        .filter(item => item !== undefined)
        .map(item => cleanFirestoreData(item, seen))
        .filter(item => item !== undefined) as unknown as T;
    }

    const isPlainObject = Object.prototype.toString.call(obj) === '[object Object]' && 
      (!(obj as any).constructor || (obj as any).constructor.name === 'Object');

    if (!isPlainObject) {
      return undefined as unknown as T;
    }

    const res: Record<string, any> = {};
    try {
      for (const key of Object.keys(obj as any)) {
        if (key.startsWith('_') || key.startsWith('$$')) continue;
        try {
          const val = (obj as any)[key];
          if (val !== undefined) {
            const cleaned = cleanFirestoreData(val, seen);
            if (cleaned !== undefined) {
              res[key] = cleaned;
            }
          }
        } catch {
          // ignore getter error
        }
      }
    } catch {
      return {} as T;
    }
    return res as T;
  }
  return obj;
}

export type UserRole = 'teacher' | 'admin' | 'parent';

export interface BannedEntry {
  id: string;
  type: 'email' | 'username' | 'ip';
  value: string;
  reason: string;
  bannedAt: string;
  bannedBy: string;
  expiresAt?: string | null;
  duration?: 'permanent' | '1d' | '3d' | '7d' | '30d' | '90d' | string;
  status?: 'active' | 'revoked' | 'expired';
}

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
  isBanned?: boolean;
  bannedReason?: string;
  bannedAt?: string;
  bannedBy?: string;
  createdAt?: string;
  createdTimestamp?: number;
}

/**
 * Chuẩn hóa đối tượng người dùng / giáo viên / phụ huynh trước khi lưu Firestore.
 * Đảm bảo tất cả các trường dữ liệu (như phone, email, address, className,...)
 * đều có giá trị mặc định là chuỗi rỗng ('') hoặc cấu hình mặc định thay vì undefined.
 */
export function normalizeTeacherUser(partialUser: Partial<User>): User {
  const normalizedUsername = (partialUser.username || partialUser.email || '').toLowerCase().trim();
  const isSuperAdmin = normalizedUsername === 'nhutphat2512@gmail.com';
  const role: UserRole = partialUser.role || (isSuperAdmin ? 'admin' : 'teacher');

  const defaultName = isSuperAdmin 
    ? (partialUser.name && !['nhutphat2512', 'nhutphat2512@gmail.com', 'admin'].includes(partialUser.name.toLowerCase().trim()) ? partialUser.name : 'Đoàn Nhựt Phát')
    : (partialUser.name || (role === 'parent' ? 'Phụ huynh' : (normalizedUsername ? normalizedUsername.split('@')[0] : 'Giáo viên')));

  return {
    id: partialUser.id || Math.random().toString(36).substring(2, 9),
    name: defaultName,
    username: normalizedUsername,
    email: partialUser.email !== undefined && partialUser.email !== null 
      ? partialUser.email 
      : (normalizedUsername.includes('@') ? normalizedUsername : ''),
    password: partialUser.password || '',
    role,
    phone: partialUser.phone ?? '',
    address: partialUser.address ?? '',
    className: partialUser.className ?? '',
    gender: partialUser.gender ?? 'other',
    avatarUrl: partialUser.avatarUrl ?? '',
    centerName: partialUser.centerName ?? 'Trung Tâm Học Tập',
    centerSlogan: partialUser.centerSlogan ?? '',
    bankConfig: {
      bankId: partialUser.bankConfig?.bankId ?? '',
      accountNo: partialUser.bankConfig?.accountNo ?? '',
      accountName: partialUser.bankConfig?.accountName ?? ''
    },
    adminPermissions: Array.isArray(partialUser.adminPermissions) 
      ? partialUser.adminPermissions 
      : (role === 'admin' ? ['all'] : []),
    isPremiumActive: isSuperAdmin ? true : (partialUser.isPremiumActive === true),
    premiumExpiresAt: partialUser.premiumExpiresAt ?? '',
    onlineClassUrls: partialUser.onlineClassUrls ?? {},
    trialStartedAt: partialUser.trialStartedAt ?? '',
    trialExpiresAt: partialUser.trialExpiresAt ?? '',
    hasUsedTrial: partialUser.hasUsedTrial ?? false,
    trialDeviceId: partialUser.trialDeviceId ?? '',
    trialFingerprint: partialUser.trialFingerprint ?? '',
    isBanned: partialUser.isBanned === true,
    bannedReason: partialUser.bannedReason ?? '',
    bannedAt: partialUser.bannedAt ?? '',
    bannedBy: partialUser.bannedBy ?? '',
    createdAt: partialUser.createdAt || new Date().toISOString(),
    createdTimestamp: typeof partialUser.createdTimestamp === 'number' && partialUser.createdTimestamp > 0 
      ? partialUser.createdTimestamp 
      : (partialUser.createdAt ? new Date(partialUser.createdAt).getTime() : Date.now())
  };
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
  const username = (user.username || user.email || '').toLowerCase().trim();
  if (username === 'nhutphat2512@gmail.com') {
    return true;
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
  parentName?: string;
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
  periodType?: 'month' | 'week' | 'custom';
  startDate?: string;
  endDate?: string;
  periodTitle?: string;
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
  logoUrl?: string;
  premiumPrice?: number;
  premiumYearPrice?: number;
  premiumLifetimePrice?: number;
  premiumBankName?: string;
  premiumAccountNo?: string;
  premiumAccountName?: string;
  premiumActivationCode?: string;
  payosClientId?: string;
  payosApiKey?: string;
  payosChecksumKey?: string;
  maintenanceMode?: boolean;
  customSeasonColors?: Partial<SeasonThemeCustomMap>;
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
  googleEventId?: string;
  googleMeetUrl?: string;
}

export interface BroadcastAnnouncement {
  id: string;
  title: string;
  content: string;
  type: 'info' | 'urgent' | 'feature' | 'policy';
  target: 'all' | 'teachers' | 'students';
  date: string;
  active: boolean;
  author?: string;
}

export interface AdminNotification {
  id: string;
  title: string;
  message: string;
  type: 'classroom_created' | 'config_changed' | 'system' | 'user_action' | 'broadcast';
  teacherName?: string;
  createdAt: string;
  isRead: boolean;
  details?: string;
}

export interface SecurityLog {
  id: string;
  type: 'auth_failed' | 'fee_change' | 'data_deleted' | 'config_change' | 'auth_success';
  level: 'info' | 'warn' | 'danger';
  actor: string;
  title: string;
  details: string;
  timestamp: string;
  ip?: string;
}

export interface EncryptionPolicy {
  fieldLevelEncryptionEnabled: boolean;
  algorithm: 'AES-256-CBC' | 'ChaCha20-Poly1305' | 'AES-GCM';
  keyRotationIntervalDays: number;
  encryptedFields: {
    students: string[];
    teachers: string[];
    certificates: string[];
  };
  autoDecryptForAuthorizedRoles: boolean;
}

export interface RoleAccessPolicy {
  admin: {
    canManageTeachers: boolean;
    canManageStudents: boolean;
    canManageSystemConfig: boolean;
    canManageSecurityPolicy: boolean;
    canViewAuditLogs: boolean;
    canExportData: boolean;
    canManagePayments: boolean;
    canForceResetData: boolean;
    sessionTimeoutMinutes: number;
    twoFactorRequired: boolean;
  };
  teacher: {
    canViewOwnStudentsOnly: boolean;
    canCreateCertificates: boolean;
    canEditOwnProfile: boolean;
    canAccessAI: boolean;
    canExportOwnReports: boolean;
    maxStudentsAllowed: number;
    sessionTimeoutMinutes: number;
  };
  student: {
    canViewOwnAttendance: boolean;
    canViewOwnCertificates: boolean;
    canSubmitFeedback: boolean;
    sessionTimeoutMinutes: number;
  };
}

export interface NetworkFirewallPolicy {
  ipWhitelist: string[];
  ipBlacklist: string[];
  maxFailedLoginsBeforeLockout: number;
  lockoutDurationMinutes: number;
  enforceDeviceFingerprinting: boolean;
  requireHttpsOnly: boolean;
}

export interface AuthSecurityPolicy {
  allowGoogleSSO: boolean;
  allowPasswordLogin: boolean;
  allowMultipleSessions: boolean;
  idleAutoLockMinutes: number;
  passwordMinLength: number;
  requireSpecialChars: boolean;
}

export interface SecurityPolicy {
  id: string;
  version: string;
  lastUpdated: string;
  updatedBy: string;
  encryption: EncryptionPolicy;
  accessControl: RoleAccessPolicy;
  firewall: NetworkFirewallPolicy;
  authPolicy: AuthSecurityPolicy;
}

export const defaultSecurityPolicy: SecurityPolicy = {
  id: 'global',
  version: '2026.1.0',
  lastUpdated: new Date().toISOString(),
  updatedBy: 'Hệ thống Quản trị',
  encryption: {
    fieldLevelEncryptionEnabled: true,
    algorithm: 'AES-256-CBC',
    keyRotationIntervalDays: 90,
    encryptedFields: {
      students: ['name', 'phone', 'parentName', 'pricePerSession'],
      teachers: ['name', 'email', 'phone', 'address', 'bankConfig.accountNo'],
      certificates: ['studentName', 'totalFee']
    },
    autoDecryptForAuthorizedRoles: true
  },
  accessControl: {
    admin: {
      canManageTeachers: true,
      canManageStudents: true,
      canManageSystemConfig: true,
      canManageSecurityPolicy: true,
      canViewAuditLogs: true,
      canExportData: true,
      canManagePayments: true,
      canForceResetData: true,
      sessionTimeoutMinutes: 120,
      twoFactorRequired: false
    },
    teacher: {
      canViewOwnStudentsOnly: true,
      canCreateCertificates: true,
      canEditOwnProfile: true,
      canAccessAI: true,
      canExportOwnReports: true,
      maxStudentsAllowed: 500,
      sessionTimeoutMinutes: 480
    },
    student: {
      canViewOwnAttendance: true,
      canViewOwnCertificates: true,
      canSubmitFeedback: true,
      sessionTimeoutMinutes: 60
    }
  },
  firewall: {
    ipWhitelist: [],
    ipBlacklist: [],
    maxFailedLoginsBeforeLockout: 5,
    lockoutDurationMinutes: 15,
    enforceDeviceFingerprinting: true,
    requireHttpsOnly: true
  },
  authPolicy: {
    allowGoogleSSO: true,
    allowPasswordLogin: true,
    allowMultipleSessions: true,
    idleAutoLockMinutes: 30,
    passwordMinLength: 6,
    requireSpecialChars: false
  }
};

interface AppState {
  currentUser: User | null;
  users: User[];
  students: Student[];
  certificates: Certificate[];
  schedules: Schedule[]; // 📅 NEW
  resources: ResourceItem[]; // 📚 KHO HỌC LIỆU & ĐỀ THI
  resourceFolders: ResourceFolder[]; // 📂 THƯ MỤC HỌC LIỆU
  drafts: Record<string, Partial<Certificate>>;
  config: SystemConfig;
  deletedIds: string[];
  securityLogs: SecurityLog[];
  addSecurityLog: (log: Omit<SecurityLog, 'id' | 'timestamp'> & { id?: string; timestamp?: string }) => void;
  clearSecurityLogs: () => void;
  adminNotifications: AdminNotification[];
  addAdminNotification: (notif: Omit<AdminNotification, 'id' | 'createdAt' | 'isRead'> & { id?: string; createdAt?: string; isRead?: boolean }) => void;
  markAdminNotificationAsRead: (id: string) => void;
  markAllAdminNotificationsAsRead: () => void;
  clearAdminNotifications: () => void;
  deleteAdminNotification: (id: string) => void;
  announcements: BroadcastAnnouncement[];
  addAnnouncement: (ann: Omit<BroadcastAnnouncement, 'id' | 'date'> & { id?: string; date?: string }) => Promise<void>;
  deleteAnnouncement: (id: string) => Promise<void>;
  toggleAnnouncementActive: (id: string) => Promise<void>;
  fetchAnnouncements: () => Promise<void>;
  googleAccessToken: string | null;
  setGoogleAccessToken: (token: string | null) => void;
  updateDraft: (studentId: string, updates: Partial<Certificate>) => void;
  clearDraft: (studentId: string) => void;
  login: (username: string, password?: string) => Promise<boolean>;
  checkUsernameExists: (username: string) => Promise<boolean>;
  checkRegistrationUniqueness: (username: string, email: string, phone?: string) => Promise<{ usernameExists: boolean; emailExists: boolean; phoneExists: boolean }>;
  logout: () => void;
  addCertificate: (cert: Certificate) => void;
  updateCertificateStatus: (id: string, status: 'paid' | 'unpaid') => void;
  deleteCertificate: (id: string) => void;
  addUser: (user: User) => Promise<void>;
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
  seasonTheme: SeasonTheme;
  setSeasonTheme: (season: SeasonTheme) => void;
  customSeasonColors?: Partial<SeasonThemeCustomMap>;
  setSeasonCustomColors: (colors: Partial<SeasonThemeCustomMap>) => void;
  resetSeasonCustomColors: (season?: SeasonTheme) => void;
  premiumRequests: PremiumRequest[];
  addPremiumRequest: (req: PremiumRequest) => void;
  approvePremiumRequest: (id: string) => void;
  rejectPremiumRequest: (id: string) => void;
  cancelPremiumRequest: (id: string) => void;
  addSchedule: (schedule: Schedule) => void; // 📅 NEW
  updateSchedule: (schedule: Schedule) => void; // 📅 NEW
  deleteSchedule: (id: string) => void; // 📅 NEW
  addResource: (item: ResourceItem) => Promise<void>; // 📚 NEW
  updateResource: (item: ResourceItem) => Promise<void>; // 📚 NEW
  deleteResource: (id: string, permanent?: boolean) => Promise<void>; // 📚 NEW
  restoreResource: (id: string) => Promise<void>; // 📚 NEW
  emptyTrash: () => Promise<void>; // 📚 NEW
  addResourceFolder: (folder: ResourceFolder) => Promise<void>; // 📂 NEW
  updateResourceFolder: (folder: ResourceFolder) => Promise<void>; // 📂 NEW
  deleteResourceFolder: (id: string) => Promise<void>; // 📂 NEW
  deleteAllResourceFolders: (folderIds?: string[]) => Promise<void>; // 📂 NEW (XÓA TOÀN BỘ)
  togglePinResource: (id: string) => void; // 📌 NEW
  toggleFavoriteResource: (id: string) => void; // ⭐ NEW
  incrementResourceView: (id: string) => void; // 👁️ NEW
  incrementResourceDownload: (id: string) => void; // ⬇️ NEW
  isSyncing: boolean;
  setIsSyncing: (val: boolean) => void;
  isHydrated: boolean;
  syncWithServer: (pushState?: boolean, forceCleanData?: any) => Promise<void>;
  _executeSyncWithServer: (pushState?: boolean, forceCleanData?: any) => Promise<void>;
  createPremiumPaymentLink: (planType?: 'month' | 'year' | 'lifetime') => Promise<void>;
  startFreeTrial: () => Promise<void>;
  checkPremiumPaymentStatus: (orderCode: number, explicitPlan?: 'month' | 'year' | 'lifetime') => Promise<boolean>;
  activatePremiumUserManually: (userId: string, planType?: 'month' | 'year' | 'lifetime') => Promise<boolean>;
  resetAllProAccounts: () => Promise<void>;
  getLastLocalMutationTime: () => number;
  loginWithGoogle: () => Promise<User | null>;
  fetchSystemConfig: () => Promise<void>;
  securityPolicy: SecurityPolicy;
  updateSecurityPolicy: (policy: Partial<SecurityPolicy>) => Promise<void>;
  fetchSecurityPolicy: () => Promise<SecurityPolicy>;
  
  // 🎓 KẾT NỐI GIA SƯ & PHỤ HUYNH (TUTOR & CLASS DIRECTORY)
  tutorProfiles: TutorProfile[];
  parentJobs: ParentJobPost[];
  tutorInteractions: TutorMatchInteraction[];
  userLocation: GeoLocation;
  setUserLocation: (location: GeoLocation) => void;
  saveTutorProfile: (profile: TutorProfile) => Promise<void>;
  createParentJob: (job: ParentJobPost) => Promise<void>;
  updateParentJob: (job: ParentJobPost) => Promise<void>;
  deleteParentJob: (jobId: string) => Promise<void>;
  recordSwipeInteraction: (interaction: Omit<TutorMatchInteraction, 'id' | 'createdAt'>) => { interaction: TutorMatchInteraction; isMutualMatch: boolean };
  resetTutorSwipes: (senderType: 'parent' | 'tutor', senderId: string) => void;

  // 🛡️ QUẢN LÝ CẤM TÀI KHOẢN / EMAIL / IP (BLACKlIST & BANS)
  bannedList: BannedEntry[];
  banAccount: (entry: Omit<BannedEntry, 'id' | 'bannedAt'>) => Promise<void>;
  unbanAccount: (idOrValue: string) => Promise<void>;
  checkIsBanned: (target: { email?: string; username?: string; ip?: string }) => { isBanned: boolean; reason?: string };
  fetchBannedList: () => Promise<void>;
}

let lastLocalMutationTime = Date.now();
const registerLocalMutation = () => {
  lastLocalMutationTime = Date.now();
};

export const getAdminSessionSignature = (user?: User | null) => {
  const id = user?.id || 'admin';
  const pwd = user?.password || '';
  return sha256Sync(`admin_session_auth_${id}_${pwd}_${new Date().toDateString()}`);
};

let syncTimeout: any = null;
let activeSyncPromise: Promise<void> | null = null;
let nextPushStateNeeded = false;
let pendingForceCleanData: any = null;

const mockTeachers: User[] = [];

const mockStudents: Student[] = [];

// 🧹 Dọn dẹp hoàn toàn và triệt để các dữ liệu tài liệu demo cũ khỏi LocalStorage của trình duyệt
if (typeof window !== 'undefined') {
  try {
    const raw = localStorage.getItem('phieuhoctap-storage-v2');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.state) {
        let changed = false;
        if (Array.isArray(parsed.state.resources)) {
          const cleaned = parsed.state.resources.filter((r: any) => r && r.id && !PRESET_DEMO_RESOURCE_IDS.has(r.id));
          if (cleaned.length !== parsed.state.resources.length) {
            parsed.state.resources = cleaned;
            changed = true;
          }
        }
        if (Array.isArray(parsed.state.resourceFolders)) {
          const cleaned = parsed.state.resourceFolders.filter((f: any) => f && f.id && !PRESET_DEMO_RESOURCE_IDS.has(f.id));
          if (cleaned.length !== parsed.state.resourceFolders.length) {
            parsed.state.resourceFolders = cleaned;
            changed = true;
          }
        }
        if (changed) {
          localStorage.setItem('phieuhoctap-storage-v2', JSON.stringify(parsed));
        }
      }
    }
  } catch {
    // ignore
  }
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      currentUser: null,
      users: mockTeachers,
      students: mockStudents,
      certificates: [],
      schedules: [], // 📅 NEW
      resources: [], // 📚 KHO HỌC LIỆU & ĐỀ THI (Để trống hoàn toàn)
      resourceFolders: [], // 📂 THƯ MỤC HỌC LIỆU (Để trống hoàn toàn)
      premiumRequests: [],
      drafts: {},
      deletedIds: [],
      adminNotifications: [],
      announcements: [],
      securityPolicy: defaultSecurityPolicy,
      isSyncing: false,
      isHydrated: true,
      setIsSyncing: (val: boolean) => set({ isSyncing: val }),

      // 🎓 Kết Nối Gia Sư & Phụ Huynh Initial State
      tutorProfiles: presetTutors,
      parentJobs: presetParentJobs,
      tutorInteractions: [],
      userLocation: DEFAULT_USER_LOCATION,

      setUserLocation: (location: GeoLocation) => {
        set({ userLocation: location });
      },

      saveTutorProfile: async (profile: TutorProfile) => {
        registerLocalMutation();
        const currentProfiles = get().tutorProfiles || [];
        const index = currentProfiles.findIndex(p => p.id === profile.id || (p.teacherId && p.teacherId === profile.teacherId));
        let updated: TutorProfile[];
        if (index >= 0) {
          updated = [...currentProfiles];
          updated[index] = { ...profile, updatedAt: new Date().toISOString() };
        } else {
          updated = [{ ...profile, createdAt: new Date().toISOString() }, ...currentProfiles];
        }
        set({ tutorProfiles: updated });
        try {
          const encryptedProfile = EncryptionService.encryptTutorProfile(profile);
          await setDoc(doc(db, "tutor_profiles", profile.id), cleanFirestoreData(encryptedProfile), { merge: true });
        } catch (e) {
          console.warn("Error syncing tutor profile to Firestore:", e);
        }
      },

      createParentJob: async (job: ParentJobPost) => {
        registerLocalMutation();
        const currentJobs = get().parentJobs || [];
        const updated = [{ ...job, createdAt: new Date().toISOString(), status: 'open' as const }, ...currentJobs];
        set({ parentJobs: updated });
        try {
          const encryptedJob = EncryptionService.encryptParentJob(job);
          await setDoc(doc(db, "parent_jobs", job.id), cleanFirestoreData(encryptedJob), { merge: true });
        } catch (e) {
          console.warn("Error creating parent job on Firestore:", e);
        }
      },

      updateParentJob: async (job: ParentJobPost) => {
        registerLocalMutation();
        const currentJobs = get().parentJobs || [];
        const updated = currentJobs.map(j => j.id === job.id ? { ...job, updatedAt: new Date().toISOString() } : j);
        set({ parentJobs: updated });
        try {
          const encryptedJob = EncryptionService.encryptParentJob(job);
          await setDoc(doc(db, "parent_jobs", job.id), cleanFirestoreData(encryptedJob), { merge: true });
        } catch (e) {
          console.warn("Error updating parent job on Firestore:", e);
        }
      },

      deleteParentJob: async (jobId: string) => {
        registerLocalMutation();
        const currentJobs = get().parentJobs || [];
        const updated = currentJobs.filter(j => j.id !== jobId);
        set({ parentJobs: updated });
        try {
          await deleteDoc(doc(db, "parent_jobs", jobId));
        } catch (e) {
          console.warn("Error deleting parent job on Firestore:", e);
        }
      },

      recordSwipeInteraction: (interactionData: Omit<TutorMatchInteraction, 'id' | 'createdAt'>) => {
        registerLocalMutation();
        const currentInteractions = get().tutorInteractions || [];
        const existingInteractions = [...currentInteractions];

        // Check if there is an inverse like from the other party (Mutual Match)
        let isMutualMatch = false;
        if (interactionData.action === 'like' || interactionData.action === 'super_like') {
          // If sender is parent, check if target tutor previously liked any of this parent's jobs
          if (interactionData.senderType === 'parent') {
            const parentJobs = (get().parentJobs || []).filter(j => j.parentId === interactionData.senderId);
            const parentJobIds = new Set(parentJobs.map(j => j.id));
            const tutorLiked = existingInteractions.find(
              i => i.senderType === 'tutor' && 
                   i.senderId === interactionData.targetId && 
                   parentJobIds.has(i.targetId) && 
                   (i.action === 'like' || i.action === 'super_like')
            );
            if (tutorLiked) {
              isMutualMatch = true;
              tutorLiked.isMutualMatch = true;
              tutorLiked.status = 'matched';
              tutorLiked.matchedAt = new Date().toISOString();
            }
          } else {
            // Sender is tutor swiping on a parent job: check if the parent of this job previously liked this tutor
            const targetJob = (get().parentJobs || []).find(j => j.id === interactionData.targetId);
            if (targetJob) {
              const parentLiked = existingInteractions.find(
                i => i.senderType === 'parent' && 
                     i.senderId === targetJob.parentId && 
                     i.targetId === interactionData.senderId && 
                     (i.action === 'like' || i.action === 'super_like')
              );
              if (parentLiked) {
                isMutualMatch = true;
                parentLiked.isMutualMatch = true;
                parentLiked.status = 'matched';
                parentLiked.matchedAt = new Date().toISOString();
              }
            }
          }
        }

        const newInteraction: TutorMatchInteraction = {
          ...interactionData,
          id: 'int_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
          isMutualMatch,
          matchedAt: isMutualMatch ? new Date().toISOString() : undefined,
          status: isMutualMatch ? 'matched' : 'pending',
          createdAt: new Date().toISOString()
        };

        // Filter out duplicate swipe for same sender & target
        const filtered = existingInteractions.filter(
          i => !(i.senderId === interactionData.senderId && i.targetId === interactionData.targetId)
        );

        set({ tutorInteractions: [newInteraction, ...filtered] });

        // Add admin/user notification if matched
        if (isMutualMatch) {
          get().addAdminNotification({
            title: `🎓 Kết nối lớp dạy thành công!`,
            message: `Bạn và ${interactionData.senderType === 'parent' ? 'Gia sư' : 'Phụ huynh'} đã bày tỏ quan tâm và đồng ý kết nối. Hãy mở chi tiết để trao đổi lịch học và học phí!`,
            type: 'system',
            teacherName: 'Kết Nối Gia Sư'
          });
        }

        return { interaction: newInteraction, isMutualMatch };
      },

      resetTutorSwipes: (senderType: 'parent' | 'tutor', senderId: string) => {
        const currentInteractions = get().tutorInteractions || [];
        const filtered = currentInteractions.filter(i => !(i.senderType === senderType && i.senderId === senderId));
        set({ tutorInteractions: filtered });
      },

      addAnnouncement: async (ann) => {
        registerLocalMutation();
        const newAnn: BroadcastAnnouncement = {
          id: ann.id || 'ann_' + Date.now(),
          title: ann.title.trim(),
          content: ann.content.trim(),
          type: ann.type || 'info',
          target: ann.target || 'teachers',
          date: ann.date || (new Date().toLocaleDateString('vi-VN') + ' ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })),
          active: ann.active ?? true,
          author: ann.author || get().currentUser?.name || 'Ban Quản Trị'
        };
        
        const updatedAnnouncements = [newAnn, ...(get().announcements || []).filter(a => a.id !== newAnn.id)];
        
        // Also generate an AdminNotification item so teacher & student notification bells light up immediately
        const notifItem: AdminNotification = {
          id: 'notif_ann_' + newAnn.id,
          title: `[Thông Báo ${newAnn.type === 'urgent' ? 'Khẩn Cấp' : newAnn.type === 'feature' ? 'Tính Năng Mới' : newAnn.type === 'policy' ? 'Quy Định' : 'Hệ Thống'}] ${newAnn.title}`,
          message: newAnn.content,
          type: 'broadcast',
          teacherName: newAnn.author || 'Ban Quản Trị',
          createdAt: newAnn.date,
          isRead: false,
          details: `Phát sóng tới: ${newAnn.target === 'all' ? 'Toàn bộ' : newAnn.target === 'teachers' ? 'Giáo viên' : 'Học sinh'}`
        };
        
        const updatedNotifs = [notifItem, ...(get().adminNotifications || []).filter(n => n.id !== notifItem.id)];
        
        set({
          announcements: updatedAnnouncements,
          adminNotifications: updatedNotifs
        });

        try {
          await setDoc(doc(db, "system_announcements", "broadcasts"), cleanFirestoreData({
            items: updatedAnnouncements,
            updatedAt: new Date().toISOString()
          }), { merge: true });
        } catch (e) {
          console.warn("Error saving announcement to Firestore:", e);
        }
      },

      deleteAnnouncement: async (id) => {
        registerLocalMutation();
        const updated = (get().announcements || []).filter(a => a.id !== id);
        const updatedNotifs = (get().adminNotifications || []).filter(n => n.id !== 'notif_ann_' + id && n.id !== id);
        set({
          announcements: updated,
          adminNotifications: updatedNotifs
        });
        try {
          await setDoc(doc(db, "system_announcements", "broadcasts"), cleanFirestoreData({
            items: updated,
            updatedAt: new Date().toISOString()
          }), { merge: true });
        } catch (e) {
          console.warn("Error deleting announcement from Firestore:", e);
        }
      },

      toggleAnnouncementActive: async (id) => {
        registerLocalMutation();
        const updated = (get().announcements || []).map(a => a.id === id ? { ...a, active: !a.active } : a);
        set({ announcements: updated });
        try {
          await setDoc(doc(db, "system_announcements", "broadcasts"), cleanFirestoreData({
            items: updated,
            updatedAt: new Date().toISOString()
          }), { merge: true });
        } catch (e) {
          console.warn("Error toggling announcement in Firestore:", e);
        }
      },

      fetchAnnouncements: async () => {
        try {
          const snap = await getDoc(doc(db, "system_announcements", "broadcasts"));
          if (snap.exists()) {
            const data = snap.data();
            if (Array.isArray(data.items)) {
              const items: BroadcastAnnouncement[] = data.items;
              const currentNotifs = get().adminNotifications || [];
              const readNotifIds = new Set(currentNotifs.filter(n => n.isRead).map(n => n.id));

              const newNotifs: AdminNotification[] = [];
              items.forEach(ann => {
                if (ann.active) {
                  const notifId = 'notif_ann_' + ann.id;
                  const isRead = readNotifIds.has(notifId);
                  newNotifs.push({
                    id: notifId,
                    title: `[Thông Báo ${ann.type === 'urgent' ? 'Khẩn Cấp' : ann.type === 'feature' ? 'Tính Năng Mới' : ann.type === 'policy' ? 'Quy Định' : 'Hệ Thống'}] ${ann.title}`,
                    message: ann.content,
                    type: 'broadcast',
                    teacherName: ann.author || 'Ban Quản Trị',
                    createdAt: ann.date,
                    isRead: isRead,
                    details: `Phát sóng tới: ${ann.target === 'all' ? 'Toàn bộ' : ann.target === 'teachers' ? 'Giáo viên' : 'Học sinh'}`
                  });
                }
              });

              const otherNotifs = currentNotifs.filter(n => !n.id.startsWith('notif_ann_'));
              set({
                announcements: items,
                adminNotifications: [...newNotifs, ...otherNotifs]
              });
            }
          }
        } catch (e) {
          console.warn("Error fetching announcements:", e);
        }
      },

      addAdminNotification: (notif) => {
        registerLocalMutation();
        const newNotif: AdminNotification = {
          id: notif.id || 'notif_' + Date.now(),
          title: notif.title,
          message: notif.message,
          type: notif.type,
          teacherName: notif.teacherName || 'Hệ thống',
          createdAt: notif.createdAt || (new Date().toLocaleDateString('vi-VN') + ' ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })),
          isRead: notif.isRead ?? false,
          details: notif.details || ''
        };
        set((state) => ({
          adminNotifications: [newNotif, ...(state.adminNotifications || [])]
        }));
      },

      markAdminNotificationAsRead: (id) => {
        registerLocalMutation();
        set((state) => ({
          adminNotifications: (state.adminNotifications || []).map(n => n.id === id ? { ...n, isRead: true } : n)
        }));
      },

      markAllAdminNotificationsAsRead: () => {
        registerLocalMutation();
        set((state) => ({
          adminNotifications: (state.adminNotifications || []).map(n => ({ ...n, isRead: true }))
        }));
      },

      clearAdminNotifications: () => {
        registerLocalMutation();
        set({ adminNotifications: [] });
      },

      deleteAdminNotification: (id) => {
        registerLocalMutation();
        set((state) => ({
          adminNotifications: (state.adminNotifications || []).filter(n => n.id !== id)
        }));
      },

      googleAccessToken: null,
      setGoogleAccessToken: (token: string | null) => set({ googleAccessToken: token }),
      
      securityLogs: [],

      addSecurityLog: (log) => {
        registerLocalMutation();
        const newLog: SecurityLog = {
          id: log.id || `sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: log.timestamp || new Date().toLocaleString('vi-VN'),
          ip: log.ip || '113.190.22.10',
          ...log
        };
        set((state) => ({
          securityLogs: [newLog, ...(state.securityLogs || [])].slice(0, 100)
        }));
      },

      clearSecurityLogs: () => {
        registerLocalMutation();
        set({ securityLogs: [] });
      },

      // 🛡️ BANNED ACCOUNTS & FIREWALL BLACKLIST IMPLEMENTATION
      bannedList: [],

      banAccount: async (entry) => {
        registerLocalMutation();
        const state = get();

        let expiresAt = entry.expiresAt || null;
        if (!expiresAt && entry.duration && entry.duration !== 'permanent') {
          const d = new Date();
          if (entry.duration === '1d') d.setDate(d.getDate() + 1);
          else if (entry.duration === '3d') d.setDate(d.getDate() + 3);
          else if (entry.duration === '7d') d.setDate(d.getDate() + 7);
          else if (entry.duration === '30d') d.setDate(d.getDate() + 30);
          else if (entry.duration === '90d') d.setDate(d.getDate() + 90);
          expiresAt = d.toISOString();
        }

        const newEntry: BannedEntry = {
          id: `ban_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          type: entry.type,
          value: entry.value.trim().toLowerCase(),
          reason: entry.reason || 'Vi phạm chính sách hệ thống',
          bannedAt: new Date().toISOString(),
          bannedBy: entry.bannedBy || state.currentUser?.name || 'Ban Quản Trị',
          expiresAt: expiresAt,
          duration: entry.duration || (expiresAt ? 'custom' : 'permanent'),
          status: 'active'
        };

        const updatedList = [newEntry, ...(state.bannedList || []).filter(b => b.value.toLowerCase() !== newEntry.value)];
        
        // Cập nhật trạng thái isBanned trên đối tượng người dùng tương ứng
        const updatedUsers = (state.users || []).map(u => {
          const uEmail = (u.email || '').toLowerCase().trim();
          const uUsername = (u.username || '').toLowerCase().trim();
          const targetVal = newEntry.value;
          if (
            (newEntry.type === 'email' && (uEmail === targetVal || uUsername === targetVal)) ||
            (newEntry.type === 'username' && uUsername === targetVal)
          ) {
            return {
              ...u,
              isBanned: true,
              bannedReason: newEntry.reason,
              bannedAt: newEntry.bannedAt,
              bannedBy: newEntry.bannedBy
            };
          }
          return u;
        });

        set({ bannedList: updatedList, users: updatedUsers });

        get().addSecurityLog({
          type: 'config_change',
          level: 'danger',
          actor: state.currentUser?.name || state.currentUser?.username || 'Super Admin',
          title: `Cấm truy cập / Ban ${newEntry.type.toUpperCase()}: ${newEntry.value}`,
          details: `Đã đưa ${newEntry.value} vào danh sách cấm đăng nhập (${newEntry.duration === 'permanent' ? 'Vĩnh viễn' : `Thời hạn: ${newEntry.duration}`}). Lý do: ${newEntry.reason}`
        });

        try {
          await setDoc(doc(db, "system_bans", "global"), cleanFirestoreData({
            items: updatedList,
            updatedAt: new Date().toISOString()
          }), { merge: true });

          // Ghi bản ghi riêng vào ban_records
          await setDoc(doc(db, "ban_records", newEntry.id), cleanFirestoreData(newEntry), { merge: true });

          // Lưu trạng thái isBanned vào tài liệu teacher trên Firestore
          for (const u of updatedUsers.filter(u => u.isBanned)) {
            if (u.username) {
              await setDoc(doc(db, "teachers", u.username.toLowerCase().trim()), cleanFirestoreData(EncryptionService.encryptUser(u)), { merge: true });
            }
          }
        } catch (e) {
          console.error("Error persisting ban to Firestore:", e);
        }
      },

      unbanAccount: async (idOrValue) => {
        registerLocalMutation();
        const state = get();
        const targetEntry = (state.bannedList || []).find(b => b.id === idOrValue || b.value.toLowerCase() === idOrValue.toLowerCase());
        const updatedList = (state.bannedList || []).filter(b => b.id !== idOrValue && b.value.toLowerCase() !== idOrValue.toLowerCase());

        const targetVal = targetEntry ? targetEntry.value.toLowerCase() : idOrValue.toLowerCase();

        const updatedUsers = (state.users || []).map(u => {
          const uEmail = (u.email || '').toLowerCase().trim();
          const uUsername = (u.username || '').toLowerCase().trim();
          if (uEmail === targetVal || uUsername === targetVal || u.id === idOrValue) {
            return {
              ...u,
              isBanned: false,
              bannedReason: '',
              bannedAt: '',
              bannedBy: ''
            };
          }
          return u;
        });

        set({ bannedList: updatedList, users: updatedUsers });

        get().addSecurityLog({
          type: 'config_change',
          level: 'info',
          actor: state.currentUser?.name || state.currentUser?.username || 'Super Admin',
          title: `Gỡ cấm truy cập cho: ${targetVal}`,
          details: `Đã xóa ${targetVal} khỏi danh sách cấm tài khoản/IP/Gmail.`
        });

        try {
          await setDoc(doc(db, "system_bans", "global"), cleanFirestoreData({
            items: updatedList,
            updatedAt: new Date().toISOString()
          }), { merge: true });

          if (targetEntry) {
            await setDoc(doc(db, "ban_records", targetEntry.id), cleanFirestoreData({
              ...targetEntry,
              status: 'revoked',
              revokedAt: new Date().toISOString()
            }), { merge: true });
          }

          for (const u of updatedUsers.filter(u => !u.isBanned && (u.email?.toLowerCase() === targetVal || u.username.toLowerCase() === targetVal))) {
            await setDoc(doc(db, "teachers", u.username.toLowerCase().trim()), cleanFirestoreData(EncryptionService.encryptUser(u)), { merge: true });
          }
        } catch (e) {
          console.error("Error unbanning in Firestore:", e);
        }
      },

      checkIsBanned: (target) => {
        const state = get();
        const list = state.bannedList || [];
        const cleanEmail = (target.email || '').toLowerCase().trim();
        const cleanUsername = (target.username || '').toLowerCase().trim();
        const cleanIp = (target.ip || '').toLowerCase().trim();

        for (const item of list) {
          if (item.status === 'revoked') continue;
          if (item.expiresAt) {
            const expTime = new Date(item.expiresAt).getTime();
            if (!isNaN(expTime) && Date.now() > expTime) {
              continue; // Expired ban
            }
          }

          const itemVal = item.value.toLowerCase().trim();
          const isMatched = 
            (item.type === 'email' && cleanEmail && (cleanEmail === itemVal || cleanUsername === itemVal)) ||
            (item.type === 'username' && cleanUsername && cleanUsername === itemVal) ||
            (item.type === 'ip' && cleanIp && cleanIp === itemVal);

          if (isMatched) {
            const expiryText = item.expiresAt 
              ? ` (Thời hạn đến: ${new Date(item.expiresAt).toLocaleString('vi-VN')})` 
              : ' (Thời hạn: Vĩnh viễn)';
            return { 
              isBanned: true, 
              reason: `${item.reason || 'Vi phạm chính sách hệ thống'}${expiryText}` 
            };
          }
        }

        if (cleanUsername) {
          const u = (state.users || []).find(usr => (usr.username || '').toLowerCase().trim() === cleanUsername || (usr.email || '').toLowerCase().trim() === cleanUsername);
          if (u && u.isBanned) {
            return { isBanned: true, reason: u.bannedReason || 'Tài khoản đã bị cấm bởi Quản trị viên' };
          }
        }

        return { isBanned: false };
      },

      fetchBannedList: async () => {
        try {
          const snap = await getDoc(doc(db, "system_bans", "global"));
          if (snap.exists()) {
            const data = snap.data();
            if (Array.isArray(data.items)) {
              set({ bannedList: data.items });
            }
          }
        } catch (e) {
          console.warn("Error fetching banned list:", e);
        }
      },

      config: {
        commentBank: [],
        premiumPrice: 49000,
        premiumYearPrice: 99000,
        premiumLifetimePrice: 200000,
        premiumBankName: 'MB Bank',
        premiumAccountNo: '0012512049999',
        premiumAccountName: 'DOAN NHUT PHAT',
        premiumActivationCode: 'PREMIUM49K',
        maintenanceMode: false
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

      login: async (username, password) => {
        // Sign out of Firebase Auth to prevent conflict with custom logins
        try {
          if (auth.currentUser) {
            signOut(auth).catch(() => {});
          }
        } catch (e) {
          console.warn("Failed to clean up Firebase Auth session before custom login:", e);
        }

        const usernameNormalized = username.toLowerCase().trim();

        // 🛡️ Kiểm tra danh sách cấm (Ban check)
        const banCheck = get().checkIsBanned({ username: usernameNormalized });
        if (banCheck.isBanned) {
          get().addSecurityLog({
            type: 'auth_failed',
            level: 'danger',
            actor: usernameNormalized,
            title: 'Chặn đăng nhập (Tài khoản bị cấm)',
            details: `Tài khoản "${usernameNormalized}" bị từ chối đăng nhập do nằm trong danh sách cấm.`
          });
          return false;
        }

        // Authenticate user against secure database credentials
        try {
          const userDocSnap = await getDoc(doc(db, "teachers", usernameNormalized));
          
          if (userDocSnap.exists()) {
            const rawUser = userDocSnap.data() as User;
            const user = EncryptionService.decryptUser(rawUser);

            if (user.isBanned) {
              get().addSecurityLog({
                type: 'auth_failed',
                level: 'danger',
                actor: user.username,
                title: 'Chặn đăng nhập (Tài khoản bị cấm)',
                details: `Tài khoản ${user.username} đã bị từ chối đăng nhập.`
              });
              return false;
            }

            const emailBanCheck = get().checkIsBanned({ email: user.email, username: user.username });
            if (emailBanCheck.isBanned) {
              return false;
            }

            if (user.password === password) {
              // Bảo lưu quyền admin nếu tài khoản được Super Admin cấp role 'admin' trong Firestore
              const isAdmin = user.role === 'admin' || user.username === 'nhutphat2512@gmail.com';
              if (isAdmin) {
                user.role = 'admin';
                if (typeof window !== 'undefined') {
                  sessionStorage.setItem('admin_verified_session', getAdminSessionSignature(user));
                }
              } else {
                user.role = 'teacher';
              }

              set({ 
                currentUser: user,
                students: user.role === 'admin' ? get().students : [],
                certificates: user.role === 'admin' ? get().certificates : [],
                schedules: user.role === 'admin' ? get().schedules : [],
                resources: user.role === 'admin' ? (get().resources || []).filter(r => !PRESET_DEMO_RESOURCE_IDS.has(r.id)) : [],
                resourceFolders: user.role === 'admin' ? (get().resourceFolders || []).filter(f => !PRESET_DEMO_RESOURCE_IDS.has(f.id)) : [],
                drafts: user.role === 'admin' ? get().drafts : {}
              });
              get().addSecurityLog({
                type: 'auth_success',
                level: 'info',
                actor: user.username,
                title: 'Đăng nhập thành công',
                details: `${user.role === 'admin' ? 'Quản trị viên' : 'Giáo viên'} ${user.name} đăng nhập thành công vào hệ thống.`
              });
              // Force pull data
              setTimeout(() => get().syncWithServer(false).catch(() => {}), 100);
              return true;
            }
          }
        } catch (err: any) {
          console.error("Login firestore error:", err);
        }
        
        get().addSecurityLog({
          type: 'auth_failed',
          level: 'warn',
          actor: username || 'Chưa xác định',
          title: 'Đăng nhập sai thông tin',
          details: `Thử đăng nhập tài khoản "${username}" không thành công. Mật khẩu không chính xác hoặc chưa tồn tại.`
        });

        return false;
      },

      checkUsernameExists: async (username: string) => {
        try {
          const usernameNormalized = username.toLowerCase().trim();
          const userDocSnap = await getDoc(doc(db, "teachers", usernameNormalized));
          return userDocSnap.exists();
        } catch (err) {
          console.error("Error checking username existence:", err);
          return false;
        }
      },

      checkRegistrationUniqueness: async (username: string, email: string, phone: string = '') => {
        try {
          const usernameNorm = username.toLowerCase().trim();
          const emailNorm = email.toLowerCase().trim();
          const phoneNorm = phone.replace(/[^0-9]/g, '');

          // 🛡️ Kiểm tra danh sách cấm trước khi đăng ký
          const banCheck = get().checkIsBanned({ email: emailNorm, username: usernameNorm });
          if (banCheck.isBanned) {
            throw new Error('Thông tin đăng ký không hợp lệ hoặc đã bị chặn.');
          }

          const localUsers = get().users || [];
          let usernameExists = localUsers.some(u => (u.username || '').toLowerCase().trim() === usernameNorm);
          let emailExists = emailNorm ? localUsers.some(u => 
            (u.email || '').toLowerCase().trim() === emailNorm || 
            (u.username || '').toLowerCase().trim() === emailNorm
          ) : false;
          let phoneExists = phoneNorm.length >= 9 ? localUsers.some(u => 
            (u.phone || '').replace(/[^0-9]/g, '') === phoneNorm
          ) : false;

          // 1. Kiểm tra tài khoản trong Firestore
          if (!usernameExists) {
            const userDocSnap = await getDoc(doc(db, "teachers", usernameNorm));
            if (userDocSnap.exists()) {
              usernameExists = true;
            }
          }

          // 2. Quét kiểm tra trùng Email hoặc SĐT trong Firestore teachers
          try {
            const teachersSnap = await getDocs(collection(db, "teachers"));
            teachersSnap.forEach((snap) => {
              const rawData = snap.data() as User;
              const decUser = EncryptionService.decryptUser(rawData);
              const uEmail = (decUser.email || decUser.username || '').toLowerCase().trim();
              const uPhone = (decUser.phone || '').replace(/[^0-9]/g, '');

              if (emailNorm && uEmail === emailNorm) {
                emailExists = true;
              }
              if (phoneNorm && phoneNorm.length >= 9 && uPhone === phoneNorm) {
                phoneExists = true;
              }
            });
          } catch (queryErr) {
            console.warn("Lỗi kiểm tra toàn diện trùng email/sđt Firestore:", queryErr);
          }

          return { usernameExists, emailExists, phoneExists };
        } catch (err) {
          console.error("Error in checkRegistrationUniqueness:", err);
          return { usernameExists: false, emailExists: false, phoneExists: false };
        }
      },
      
      logout: () => {
        try {
          if (auth.currentUser) {
            signOut(auth).catch((err) => console.error("Error signing out from Firebase Auth:", err));
          }
        } catch (e) {
          console.error("Failed to sign out of Firebase Auth on logout:", e);
        }
        set({ currentUser: null, students: [], certificates: [], schedules: [], resources: [], resourceFolders: [], drafts: {}, deletedIds: [], users: mockTeachers, googleAccessToken: null });
      },
      
      getLastLocalMutationTime: () => lastLocalMutationTime,
      
      loginWithGoogle: async () => {
        try {
          const provider = new GoogleAuthProvider();
          // Thêm các scope cần thiết cho Đăng nhập, Google Calendar và Google Meet
          provider.addScope("profile");
          provider.addScope("email");
          provider.addScope("https://www.googleapis.com/auth/calendar.events");
          provider.addScope("https://www.googleapis.com/auth/calendar");
          provider.addScope("https://www.googleapis.com/auth/meetings.space.created");
          
          const result = await signInWithPopup(auth, provider);
          const credential = GoogleAuthProvider.credentialFromResult(result);
          const googleAccessToken = credential?.accessToken || null;
          if (googleAccessToken) {
            set({ googleAccessToken });
          }

          const firebaseUser = result.user;
          
          if (!firebaseUser || !firebaseUser.email) {
            throw new Error("Không thể lấy thông tin email từ Google.");
          }
          
          const email = firebaseUser.email;
          const usernameNormalized = email.toLowerCase().trim();

          // 🛡️ Kiểm tra danh sách cấm đối với Gmail đăng nhập
          const banCheck = get().checkIsBanned({ email: usernameNormalized, username: usernameNormalized });
          if (banCheck.isBanned) {
            get().addSecurityLog({
              type: 'auth_failed',
              level: 'danger',
              actor: usernameNormalized,
              title: 'Chặn đăng nhập Google (Gmail bị cấm)',
              details: `Địa chỉ Gmail ${usernameNormalized} bị từ chối truy cập hệ thống.`
            });
            try {
              if (auth.currentUser) await signOut(auth);
            } catch {}
            get().logout();
            return false as any;
          }
          
          // Fast lookup in existing local store users first
          const storeState = get();
          let existingUser: User | null = storeState.users?.find(u => 
            (u.username || '').toLowerCase().trim() === usernameNormalized || 
            (u.email || '').toLowerCase().trim() === usernameNormalized
          ) || null;

          // Non-blocking / fast-timeout Firestore check if not cached locally
          if (!existingUser) {
            try {
              const fetchPromise = getDoc(doc(db, "teachers", usernameNormalized));
              const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 500));
              const userDocSnap = await Promise.race([fetchPromise, timeoutPromise]);
              if (userDocSnap && userDocSnap.exists()) {
                existingUser = EncryptionService.decryptUser(userDocSnap.data() as User);
              }
            } catch (fetchErr) {
              console.warn("Could not fetch user document immediately, proceeding with auth profile:", fetchErr);
            }
          }

          if (existingUser?.isBanned) {
            try {
              if (auth.currentUser) await signOut(auth);
            } catch {}
            get().logout();
            return false as any;
          }
          
          let role = existingUser?.role || (usernameNormalized === 'nhutphat2512@gmail.com' ? 'admin' : 'teacher');
          if (usernameNormalized === 'nhutphat2512@gmail.com') {
            role = 'admin';
          }

          const nowIso = new Date().toISOString();
          const nowTs = Date.now();

          const updatedUser: User = normalizeTeacherUser(existingUser ? {
            ...existingUser,
            role,
            avatarUrl: existingUser.avatarUrl || firebaseUser.photoURL || ''
          } : {
            id: firebaseUser.uid,
            name: firebaseUser.displayName || email.split('@')[0],
            username: email,
            email: email,
            role,
            avatarUrl: firebaseUser.photoURL || '',
            centerName: 'Trung Tâm Học Tập',
            centerSlogan: '',
            phone: '',
            address: '',
            className: '',
            gender: 'other',
            isPremiumActive: role === 'admin',
            createdAt: nowIso,
            createdTimestamp: nowTs
          });
          
          if (role === 'admin' && typeof window !== 'undefined') {
            sessionStorage.setItem('admin_verified_session', getAdminSessionSignature(updatedUser));
          }

          set((state) => ({
            currentUser: updatedUser,
            users: Array.from(new Map([...state.users, updatedUser].map(u => [u.id || u.username, u])).values())
          }));

          // Asynchronous non-blocking persistence and sync
          setDoc(doc(db, "teachers", usernameNormalized), cleanFirestoreData(EncryptionService.encryptUser(updatedUser)), { merge: true }).catch(e => console.error("Async setDoc teacher err:", e));
          get().syncWithServer(false).catch(e => console.error("Background sync error:", e));

          return updatedUser;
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
          const filtered = state.certificates.filter(c => c.id !== cert.id);
          const nextCertificates = [cert, ...filtered];
          setTimeout(() => get().syncWithServer(true, { users: state.users, students: updatedStudents, certificates: nextCertificates, deletedIds: state.deletedIds || [] }).catch(() => {}), 50);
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
        const state = get();
        const certToDelete = state.certificates.find(c => c.id === id);
        get().addSecurityLog({
          type: 'data_deleted',
          level: 'danger',
          actor: state.currentUser?.name || state.currentUser?.username || 'Giáo viên',
          title: 'Xóa phiếu báo học tập',
          details: `Đã xóa phiếu báo học tập ID: ${id}${certToDelete?.studentName ? ` (Học sinh: ${certToDelete.studentName})` : ''}`
        });
        return set((state) => {
          const nextCertificates = state.certificates.filter(c => c.id !== id);
          const nextDeletedIds = Array.from(new Set([...(state.deletedIds || []), id]));
          setTimeout(() => get().syncWithServer(true, { users: state.users, students: state.students, certificates: nextCertificates, deletedIds: nextDeletedIds }).catch(() => {}), 50);
          return { certificates: nextCertificates, deletedIds: nextDeletedIds };
        });
      },

      addUser: async (user) => {
        registerLocalMutation();
        
        let securedUser = normalizeTeacherUser(user);
        // 🛡️ LÁ CHẮN BẢO MẬT TUYỆT ĐỐI: Chỉ tài khoản super-admin nhutphat2512@gmail.com được phép tạo người dùng role 'admin'
        if (securedUser.role === 'admin') {
          const state = get();
          const isSuper = state.currentUser && state.currentUser.username === 'nhutphat2512@gmail.com';
          if (!isSuper) {
            console.error("☠️ Phát hiện hành vi nâng quyền Admin trái phép thông qua addUser! Tự động cưỡng bức về giáo viên.");
            securedUser.role = 'teacher';
            securedUser.adminPermissions = [];
          }
        }

        // Securely write new user profile
        const userDocRef = doc(db, "teachers", securedUser.username.toLowerCase().trim());
        
        // Initialize empty private user_data
        const dataDocRef = doc(db, "user_data", securedUser.id);

        try {
          await Promise.all([
            setDoc(userDocRef, cleanFirestoreData(EncryptionService.encryptUser(securedUser))),
            setDoc(dataDocRef, {
              students: [],
              certificates: [],
              schedules: [],
              drafts: {},
              deletedIds: [],
              updatedAt: new Date().toISOString()
            })
          ]);
        } catch (err) {
          console.error("Error writing user to Firestore during addUser (proceeding with local user):", err);
        }

        set((state) => {
          const filtered = state.users.filter(u => u.id !== securedUser.id && u.username.toLowerCase().trim() !== securedUser.username.toLowerCase().trim());
          return { users: [...filtered, securedUser] };
        });

        if (get().currentUser) {
          await get().syncWithServer(true).catch(() => {});
        }
      },
      updateUser: (updated) => {
        registerLocalMutation();
        return set((state) => {
          let securedUpdated = normalizeTeacherUser(updated);
          const original = state.users.find(u => u.id === updated.id);

          // 🛡️ LÁ CHẮN BẢO MẬT TUYỆT ĐỐI: Chỉ super-admin nhutphat2512@gmail.com được đổi role của tài khoản khác thành 'admin'
          if (securedUpdated.role === 'admin') {
            const isSuper = state.currentUser && state.currentUser.username === 'nhutphat2512@gmail.com';
            if (!isSuper) {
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
          if (securedUpdated.username === 'nhutphat2512@gmail.com') {
            const isSuper = state.currentUser && state.currentUser.username === 'nhutphat2512@gmail.com';
            if (!isSuper) {
              console.error("☠️ Phát hiện hành vi can thiệp tài khoản Super Admin trái phép!");
              if (original) {
                securedUpdated = { ...original };
              }
            }
          }

          const nextUsers = state.users.map(u => u.id === securedUpdated.id ? securedUpdated : u);
          const nextCurrentUser = state.currentUser?.id === securedUpdated.id ? securedUpdated : state.currentUser;
          
          // Securely update user profile in Firestore
          const userDocRef = doc(db, "teachers", securedUpdated.username.toLowerCase().trim());
          setDoc(userDocRef, cleanFirestoreData(EncryptionService.encryptUser(securedUpdated))).catch(err => console.error("Error updating user profile in Firestore:", err));
          
          setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
          return { users: nextUsers, currentUser: nextCurrentUser };
        });
      },

      deleteUser: (id) => {
        registerLocalMutation();
        const state = get();
        const userToDelete = state.users.find(u => u.id === id);
        if (userToDelete) {
          get().addSecurityLog({
            type: 'data_deleted',
            level: 'danger',
            actor: state.currentUser?.name || state.currentUser?.username || 'Quản trị viên',
            title: 'Xóa tài khoản người dùng',
            details: `Đã xóa vĩnh viễn tài khoản giáo viên/người dùng: ${userToDelete.name} (${userToDelete.username})`
          });
        }
        return set((state) => {
          const userToDelete = state.users.find(u => u.id === id);
          const nextUsers = state.users.filter(u => u.id !== id);
          const nextDeletedIds = Array.from(new Set([...(state.deletedIds || []), id]));
          
          // Securely delete from Firestore
          if (userToDelete) {
            deleteDoc(doc(db, "teachers", userToDelete.username.toLowerCase().trim())).catch(() => {});
            deleteDoc(doc(db, "user_data", id)).catch(() => {});
          }
          
          setTimeout(() => get().syncWithServer(true, { users: nextUsers, students: state.students, certificates: state.certificates, deletedIds: nextDeletedIds }).catch(() => {}), 50);
          return { users: nextUsers, deletedIds: nextDeletedIds };
        });
      },

      addStudent: (student) => {
        registerLocalMutation();
        return set((state) => {
          const teacherId = student.teacherId || state.currentUser?.id;
          const studentWithTeacher = { ...student, teacherId };
          const nextStudents = [...state.students, studentWithTeacher];
          setTimeout(() => get().syncWithServer(true, { users: state.users, students: nextStudents, certificates: state.certificates, deletedIds: state.deletedIds || [] }).catch(() => {}), 50);
          return { students: nextStudents };
        });
      },
      updateStudent: (updated) => {
        registerLocalMutation();
        const state = get();
        const oldStudent = state.students.find(s => s.id === updated.id);
        const oldFee = oldStudent ? (oldStudent.pricePerSession || 0) : 0;
        const newFee = (updated.pricePerSession || 0);
        if (oldStudent && oldFee !== newFee) {
          get().addSecurityLog({
            type: 'fee_change',
            level: 'warn',
            actor: state.currentUser?.name || state.currentUser?.username || 'Giáo viên',
            title: 'Thay đổi học phí học sinh',
            details: `Cập nhật mức học phí học sinh "${updated.name}" từ ${oldFee.toLocaleString('vi-VN')} đ sang ${newFee.toLocaleString('vi-VN')} đ`
          });
        }
        return set((state) => {
          const teacherId = updated.teacherId || state.currentUser?.id;
          const updatedStudent = { ...updated, teacherId };
          const nextStudents = state.students.map(s => s.id === updatedStudent.id ? updatedStudent : s);
          setTimeout(() => get().syncWithServer(true, { users: state.users, students: nextStudents, certificates: state.certificates, deletedIds: state.deletedIds || [] }).catch(() => {}), 50);
          return { students: nextStudents };
        });
      },

      deleteStudent: (id) => {
        registerLocalMutation();
        const state = get();
        const studentToDelete = state.students.find(s => s.id === id);
        get().addSecurityLog({
          type: 'data_deleted',
          level: 'danger',
          actor: state.currentUser?.name || state.currentUser?.username || 'Giáo viên',
          title: 'Xóa dữ liệu học sinh',
          details: `Đã xóa học sinh "${studentToDelete?.name || id}" cùng dữ liệu phiếu học liên quan.`
        });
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
        const state = get();
        get().addSecurityLog({
          type: 'data_deleted',
          level: 'danger',
          actor: state.currentUser?.name || state.currentUser?.username || 'Giáo viên',
          title: 'Xóa dữ liệu hàng loạt',
          details: `Đã xóa hàng loạt ${ids.length} học sinh khỏi danh sách lớp học.`
        });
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

      addResource: async (item) => {
        registerLocalMutation();
        const state = get();
        const teacherId = item.teacherId || state.currentUser?.id;
        const itemWithTeacher = { ...item, teacherId };
        const nextResources = [itemWithTeacher, ...(state.resources || [])];
        set({ resources: nextResources });
        get().addSecurityLog({
          type: 'config_change',
          level: 'info',
          actor: state.currentUser?.name || 'Giáo viên',
          title: 'Tải lên học liệu / đề thi mới',
          details: `Đã thêm tài liệu "${item.title}" (${item.fileName}) vào kho lưu trữ.`
        });
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },

      updateResource: async (updated) => {
        registerLocalMutation();
        const state = get();
        const nextResources = (state.resources || []).map(r => r.id === updated.id ? { ...updated, updatedAt: new Date().toISOString() } : r);
        set({ resources: nextResources });
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },

      deleteResource: async (id, permanent = false) => {
        registerLocalMutation();
        const state = get();
        if (permanent) {
          const nextResources = (state.resources || []).filter(r => r.id !== id);
          const nextDeletedIds = Array.from(new Set([...(state.deletedIds || []), id]));
          set({ resources: nextResources, deletedIds: nextDeletedIds });
          setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
        } else {
          // Chuyển vào thùng rác an toàn
          const nextResources = (state.resources || []).map(r => r.id === id ? { ...r, isTrashed: true, trashedAt: new Date().toISOString() } : r);
          set({ resources: nextResources });
          setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
        }
      },

      restoreResource: async (id) => {
        registerLocalMutation();
        const state = get();
        const nextResources = (state.resources || []).map(r => r.id === id ? { ...r, isTrashed: false, trashedAt: undefined } : r);
        set({ resources: nextResources });
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },

      emptyTrash: async () => {
        registerLocalMutation();
        const state = get();
        const trashedIds = (state.resources || []).filter(r => r.isTrashed).map(r => r.id);
        const nextResources = (state.resources || []).filter(r => !r.isTrashed);
        const nextDeletedIds = Array.from(new Set([...(state.deletedIds || []), ...trashedIds]));
        set({ resources: nextResources, deletedIds: nextDeletedIds });
        get().addSecurityLog({
          type: 'data_deleted',
          level: 'danger',
          actor: state.currentUser?.name || 'Giáo viên',
          title: 'Dọn sạch thùng rác học liệu',
          details: `Đã xóa vĩnh viễn ${trashedIds.length} tệp tài liệu trong thùng rác.`
        });
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },

      addResourceFolder: async (folder) => {
        registerLocalMutation();
        const state = get();
        const teacherId = folder.teacherId || state.currentUser?.id;
        const folderWithTeacher = { ...folder, teacherId };
        const nextFolders = [...(state.resourceFolders || []), folderWithTeacher];
        set({ resourceFolders: nextFolders });
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },

      updateResourceFolder: async (updated) => {
        registerLocalMutation();
        const state = get();
        const nextFolders = (state.resourceFolders || []).map(f => f.id === updated.id ? updated : f);
        set({ resourceFolders: nextFolders });
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },

      deleteResourceFolder: async (id) => {
        registerLocalMutation();
        const state = get();
        const nextFolders = (state.resourceFolders || []).filter(f => f.id !== id);
        const nextResources = (state.resources || []).map(r => r.folderId === id ? { ...r, folderId: null } : r);
        const nextDeletedIds = Array.from(new Set([...(state.deletedIds || []), id]));
        set({ resourceFolders: nextFolders, resources: nextResources, deletedIds: nextDeletedIds });
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },

      deleteAllResourceFolders: async (folderIds?: string[]) => {
        registerLocalMutation();
        const state = get();
        const targetIds = folderIds && folderIds.length > 0
          ? folderIds
          : (state.resourceFolders || []).map(f => f.id);
        const nextFolders = (state.resourceFolders || []).filter(f => !targetIds.includes(f.id));
        const nextResources = (state.resources || []).map(r => targetIds.includes(r.folderId || '') ? { ...r, folderId: null } : r);
        const nextDeletedIds = Array.from(new Set([...(state.deletedIds || []), ...targetIds]));
        set({ resourceFolders: nextFolders, resources: nextResources, deletedIds: nextDeletedIds });
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },

      togglePinResource: (id) => {
        registerLocalMutation();
        const state = get();
        const nextResources = (state.resources || []).map(r => r.id === id ? { ...r, isPinned: !r.isPinned } : r);
        set({ resources: nextResources });
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },

      toggleFavoriteResource: (id) => {
        registerLocalMutation();
        const state = get();
        const nextResources = (state.resources || []).map(r => r.id === id ? { ...r, isFavorite: !r.isFavorite } : r);
        set({ resources: nextResources });
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },

      incrementResourceView: (id) => {
        const state = get();
        const nextResources = (state.resources || []).map(r => r.id === id ? { ...r, viewCount: (r.viewCount || 0) + 1 } : r);
        set({ resources: nextResources });
      },

      incrementResourceDownload: (id) => {
        const state = get();
        const nextResources = (state.resources || []).map(r => r.id === id ? { ...r, downloadCount: (r.downloadCount || 0) + 1 } : r);
        set({ resources: nextResources });
      },

      updateConfig: async (config) => {
        registerLocalMutation();
        set({ config });
        const user = get().currentUser;
        get().addSecurityLog({
          type: 'config_change',
          level: 'warn',
          actor: user?.name || user?.username || 'Quản trị viên',
          title: 'Thay đổi cấu hình hệ thống / Học phí VIP',
          details: `Cập nhật cấu hình hệ thống (Gói VIP Premium: ${config.premiumPrice?.toLocaleString('vi-VN')} đ, MB Bank: ${config.premiumAccountNo})`
        });
        try {
          await setDoc(doc(db, "system_config", "global"), cleanFirestoreData(config), { merge: true });
        } catch (err) {
          console.error("Error writing system_config to Firestore:", err);
        }
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },

      fetchSystemConfig: async () => {
        try {
          const configSnap = await getDoc(doc(db, "system_config", "global"));
          if (configSnap.exists()) {
            const data = configSnap.data();
            set((state) => ({
              config: { ...state.config, ...data }
            }));
          }
        } catch (err) {
          console.error("Error fetching system configuration:", err);
        }
      },

      updateSecurityPolicy: async (policyUpdates) => {
        registerLocalMutation();
        const current = get().securityPolicy || defaultSecurityPolicy;
        const updatedPolicy: SecurityPolicy = {
          ...current,
          ...policyUpdates,
          lastUpdated: new Date().toISOString(),
          updatedBy: get().currentUser?.name || get().currentUser?.username || 'Super Admin',
          encryption: { 
            ...current.encryption, 
            ...(policyUpdates.encryption || {}),
            encryptedFields: {
              ...current.encryption.encryptedFields,
              ...(policyUpdates.encryption?.encryptedFields || {})
            }
          },
          accessControl: { 
            admin: { ...current.accessControl.admin, ...(policyUpdates.accessControl?.admin || {}) },
            teacher: { ...current.accessControl.teacher, ...(policyUpdates.accessControl?.teacher || {}) },
            student: { ...current.accessControl.student, ...(policyUpdates.accessControl?.student || {}) }
          },
          firewall: { 
            ...current.firewall, 
            ...(policyUpdates.firewall || {}) 
          },
          authPolicy: { 
            ...current.authPolicy, 
            ...(policyUpdates.authPolicy || {}) 
          }
        };

        set({ securityPolicy: updatedPolicy });
        get().addSecurityLog({
          type: 'config_change',
          level: 'warn',
          actor: get().currentUser?.name || 'Admin',
          title: 'Cập nhật Chính sách Bảo mật (Security Policy)',
          details: `Đã cập nhật thiết lập mã hóa dữ liệu, ma trận phân quyền RBAC và kiểm soát truy cập trên Firestore`
        });

        try {
          await setDoc(doc(db, "security_policy", "global"), cleanFirestoreData(updatedPolicy), { merge: true });
        } catch (err) {
          console.error("Error saving security_policy to Firestore:", err);
        }
        setTimeout(() => get().syncWithServer(true).catch(() => {}), 50);
      },

      fetchSecurityPolicy: async () => {
        try {
          const snap = await getDoc(doc(db, "security_policy", "global"));
          if (snap.exists()) {
            const data = snap.data() as SecurityPolicy;
            const merged: SecurityPolicy = {
              ...defaultSecurityPolicy,
              ...data,
              encryption: {
                ...defaultSecurityPolicy.encryption,
                ...(data.encryption || {}),
                encryptedFields: {
                  ...defaultSecurityPolicy.encryption.encryptedFields,
                  ...(data.encryption?.encryptedFields || {})
                }
              },
              accessControl: {
                admin: { ...defaultSecurityPolicy.accessControl.admin, ...(data.accessControl?.admin || {}) },
                teacher: { ...defaultSecurityPolicy.accessControl.teacher, ...(data.accessControl?.teacher || {}) },
                student: { ...defaultSecurityPolicy.accessControl.student, ...(data.accessControl?.student || {}) }
              },
              firewall: { ...defaultSecurityPolicy.firewall, ...(data.firewall || {}) },
              authPolicy: { ...defaultSecurityPolicy.authPolicy, ...(data.authPolicy || {}) }
            };
            set({ securityPolicy: merged });
            return merged;
          } else {
            // Khởi tạo tài liệu 'security_policy/global' lần đầu tiên
            await setDoc(doc(db, "security_policy", "global"), cleanFirestoreData(defaultSecurityPolicy), { merge: true });
            set({ securityPolicy: defaultSecurityPolicy });
            return defaultSecurityPolicy;
          }
        } catch (err) {
          console.warn("Error fetching security_policy from Firestore:", err);
          return get().securityPolicy || defaultSecurityPolicy;
        }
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
      seasonTheme: (typeof window !== 'undefined' && (localStorage.getItem('phieu_season_theme') as SeasonTheme)) || 'festive_vn',
      setSeasonTheme: (season: SeasonTheme) => {
        try {
          localStorage.setItem('phieu_season_theme', season);
          document.documentElement.setAttribute('data-season', season);
        } catch (e) {}
        set({ seasonTheme: season });
      },
      customSeasonColors: undefined,
      setSeasonCustomColors: (colors) => {
        set((state) => {
          const nextColors = { ...(state.customSeasonColors || {}), ...colors };
          const nextConfig = { ...state.config, customSeasonColors: nextColors };
          return {
            customSeasonColors: nextColors,
            config: nextConfig
          };
        });
        const currentConfig = get().config;
        get().updateConfig({ ...currentConfig, customSeasonColors: get().customSeasonColors });
      },
      resetSeasonCustomColors: (season) => {
        set((state) => {
          let nextColors: Partial<SeasonThemeCustomMap> | undefined = { ...(state.customSeasonColors || {}) };
          if (season) {
            delete nextColors[season];
            if (Object.keys(nextColors).length === 0) nextColors = undefined;
          } else {
            nextColors = undefined;
          }
          const nextConfig = { ...state.config, customSeasonColors: nextColors };
          return {
            customSeasonColors: nextColors,
            config: nextConfig
          };
        });
        const currentConfig = get().config;
        get().updateConfig({ ...currentConfig, customSeasonColors: get().customSeasonColors });
      },

      createPremiumPaymentLink: async (planType: 'month' | 'year' | 'lifetime' = 'month') => {
        const state = get();
        if (!state.currentUser) return;
        const orderCode = Number(String(Date.now()).slice(-8)); 
        
        let finalAmount = 49000;
        if (planType === 'year') {
          const cfg = Number(state.config?.premiumYearPrice);
          finalAmount = (!isNaN(cfg) && cfg > 0) ? (cfg <= 1000 ? cfg * 1000 : cfg) : 99000;
        } else if (planType === 'lifetime') {
          const cfg = Number(state.config?.premiumLifetimePrice);
          finalAmount = (!isNaN(cfg) && cfg > 0) ? (cfg <= 1000 ? cfg * 1000 : cfg) : 200000;
        } else {
          const cfg = Number(state.config?.premiumPrice);
          finalAmount = (!isNaN(cfg) && cfg > 0) ? (cfg <= 1000 ? cfg * 1000 : cfg) : 49000;
        }

        try {
          if (typeof window !== 'undefined') {
            try {
              localStorage.setItem('pht_pending_plan', JSON.stringify({
                orderCode,
                plan: planType,
                amount: finalAmount,
                userId: state.currentUser.id,
                time: Date.now()
              }));
            } catch (e) {}
          }

          const response = await fetch('/api/create-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderPayload: {
                orderCode: orderCode,
                amount: finalAmount,
                description: `PHT ${planType.toUpperCase().slice(0, 4)} ${state.currentUser.id}`.slice(0, 25),
                cancelUrl: window.location.origin + '/teacher',
                returnUrl: window.location.origin + `/teacher?status=success&order=${orderCode}&plan=${planType}`
              }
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

        const userId = state.currentUser.id;
        const userEmail = (state.currentUser.email || state.currentUser.username || '').toLowerCase().trim();
        const localClaimedById = typeof window !== 'undefined' && Boolean(
          localStorage.getItem(`pht_trial_${userId}`) === 'true' ||
          localStorage.getItem(`pht_trial_${userEmail}`) === 'true' ||
          localStorage.getItem('pht_trial_claimed_local') === 'true'
        );

        // Strict 1-time per account rule
        if (
          state.currentUser.hasUsedTrial ||
          Boolean(state.currentUser.trialStartedAt) ||
          Boolean(state.currentUser.trialExpiresAt) ||
          localClaimedById
        ) {
          alert("Tài khoản của quý Thầy/Cô đã sử dụng lượt dùng thử 3 ngày miễn phí trước đó. Mỗi tài khoản chỉ được kích hoạt dùng thử duy nhất 1 lần. Quý Thầy/Cô vui lòng nâng cấp gói VIP để tiếp tục sử dụng dịch vụ!");
          return;
        }

        const deviceId = getOrCreateDeviceId();
        const fingerprint = getBrowserFingerprint();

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
          try {
            localStorage.setItem(`pht_trial_${userId}`, 'true');
            localStorage.setItem(`pht_trial_${userEmail}`, 'true');
            localStorage.setItem('pht_trial_claimed_local', 'true');
          } catch (e) {}
        }

        set((prev) => {
          const nextUsers = (prev.users || []).map(u => 
            (u.id === prev.currentUser?.id || u.username === prev.currentUser?.username) ? updatedUser : u
          );
          return {
            users: nextUsers,
            currentUser: updatedUser
          };
        });

        try {
          await get().syncWithServer(true);
        } catch (e) {
          console.error("Error syncing trial status:", e);
        }
      },

      checkPremiumPaymentStatus: async (orderCode: number, explicitPlan?: 'month' | 'year' | 'lifetime') => {
        const state = get();
        if (!state.currentUser) return false;

        let plan: 'month' | 'year' | 'lifetime' = explicitPlan || 'month';
        if (typeof window !== 'undefined') {
          try {
            const urlParams = new URLSearchParams(window.location.search);
            const urlPlan = urlParams.get('plan') as ('month' | 'year' | 'lifetime' | null);
            if (urlPlan && ['month', 'year', 'lifetime'].includes(urlPlan)) {
              plan = urlPlan;
            } else {
              const stored = localStorage.getItem('pht_pending_plan');
              if (stored) {
                const parsed = JSON.parse(stored);
                if (parsed && Number(parsed.orderCode) === Number(orderCode) && parsed.plan) {
                  plan = parsed.plan;
                }
              }
            }
          } catch (e) {}
        }

        const emailValue = state.currentUser.email || "";
        const usernameValue = state.currentUser.username || "";
        const targetEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue) ? emailValue : (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(usernameValue) ? usernameValue : null);
        
        let expiresAtStr: string;
        let planAmount = 49000;
        let planTitle = "Gói VIP 1 Tháng (49.000 VNĐ)";

        if (plan === 'lifetime') {
          const d = new Date();
          d.setFullYear(d.getFullYear() + 100);
          expiresAtStr = d.toISOString();
          const cfg = Number(state.config?.premiumLifetimePrice);
          planAmount = (!isNaN(cfg) && cfg > 0) ? (cfg <= 1000 ? cfg * 1000 : cfg) : 200000;
          planTitle = "Gói VIP Trọn Đời (200.000 VNĐ - Vĩnh Viễn)";
        } else if (plan === 'year') {
          const d = new Date();
          d.setFullYear(d.getFullYear() + 1);
          expiresAtStr = d.toISOString();
          const cfg = Number(state.config?.premiumYearPrice);
          planAmount = (!isNaN(cfg) && cfg > 0) ? (cfg <= 1000 ? cfg * 1000 : cfg) : 99000;
          planTitle = "Gói VIP 1 Năm (99.000 VNĐ)";
        } else {
          const d = new Date();
          d.setMonth(d.getMonth() + 1);
          expiresAtStr = d.toISOString();
          const cfg = Number(state.config?.premiumPrice);
          planAmount = (!isNaN(cfg) && cfg > 0) ? (cfg <= 1000 ? cfg * 1000 : cfg) : 49000;
          planTitle = "Gói VIP 1 Tháng (49.000 VNĐ)";
        }

        try {
          const response = await fetch('/api/create-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderCode: orderCode,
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
                amount: planAmount,
                paymentMethod: 'payos' as const,
                description: `Thanh toán ${planTitle} tự động qua PayOS (Đơn #${orderCode})`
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

      activatePremiumUserManually: async (userId: string, planType: 'month' | 'year' | 'lifetime' = 'month') => {
        const state = get();
        registerLocalMutation();
        
        let expiresAtStr: string;
        let amount = 49000;
        let planTitle = "Gói VIP 1 Tháng (49.000 VNĐ)";

        if (planType === 'lifetime') {
          const d = new Date();
          d.setFullYear(d.getFullYear() + 100);
          expiresAtStr = d.toISOString();
          const cfg = Number(state.config?.premiumLifetimePrice);
          amount = (!isNaN(cfg) && cfg > 0) ? (cfg <= 1000 ? cfg * 1000 : cfg) : 200000;
          planTitle = "Gói VIP Trọn Đời (200.000 VNĐ - Vĩnh Viễn)";
        } else if (planType === 'year') {
          const d = new Date();
          d.setFullYear(d.getFullYear() + 1);
          expiresAtStr = d.toISOString();
          const cfg = Number(state.config?.premiumYearPrice);
          amount = (!isNaN(cfg) && cfg > 0) ? (cfg <= 1000 ? cfg * 1000 : cfg) : 99000;
          planTitle = "Gói VIP 1 Năm (99.000 VNĐ)";
        } else {
          const d = new Date();
          d.setMonth(d.getMonth() + 1);
          expiresAtStr = d.toISOString();
          const cfg = Number(state.config?.premiumPrice);
          amount = (!isNaN(cfg) && cfg > 0) ? (cfg <= 1000 ? cfg * 1000 : cfg) : 49000;
          planTitle = "Gói VIP 1 Tháng (49.000 VNĐ)";
        }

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
          amount: amount,
          paymentMethod: 'payos' as const,
          description: `Kích hoạt thủ công bởi Quản trị viên: ${planTitle}`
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

      resetAllProAccounts: async () => {
        registerLocalMutation();
        const state = get();
        
        const isSuper = (u: User | null | undefined) => {
          if (!u) return false;
          const un = (u.username || u.email || '').toLowerCase().trim();
          return un === 'nhutphat2512@gmail.com';
        };

        const updatedUsers = (state.users || []).map(u => {
          if (isSuper(u)) {
            return u;
          }
          return {
            ...u,
            isPremiumActive: false,
            premiumExpiresAt: '',
            trialStartedAt: '',
            trialExpiresAt: '',
            hasUsedTrial: true
          };
        });

        let updatedCurrentUser = state.currentUser;
        if (updatedCurrentUser && !isSuper(updatedCurrentUser)) {
          updatedCurrentUser = {
            ...updatedCurrentUser,
            isPremiumActive: false,
            premiumExpiresAt: '',
            trialStartedAt: '',
            trialExpiresAt: '',
            hasUsedTrial: true
          };
        }

        if (typeof window !== 'undefined') {
          localStorage.removeItem('pht_trial_claimed_local');
        }

        set({
          users: updatedUsers,
          currentUser: updatedCurrentUser
        });

        get().addSecurityLog({
          type: 'config_change',
          level: 'danger',
          actor: state.currentUser?.name || state.currentUser?.username || 'Super Admin',
          title: 'Thu hồi toàn bộ quyền Pro / VIP hệ thống',
          details: 'Đã thiết lập lại toàn bộ tài khoản giáo viên về gói Cơ bản. Giáo viên chỉ kích hoạt Pro khi tự nâng cấp hoặc được Admin cấp quyền thủ công.'
        });

        try {
          for (const u of updatedUsers) {
            if (u && u.username && !isSuper(u)) {
              await setDoc(
                doc(db, "teachers", u.username.toLowerCase().trim()),
                cleanFirestoreData(EncryptionService.encryptUser(u)),
                { merge: true }
              );
            }
          }
        } catch (err) {
          console.error("Error writing reset teachers to firestore:", err);
        }

        await get().syncWithServer(true, { users: updatedUsers });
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
          if (!state.currentUser) return;
          set({ isSyncing: true });

          const isAdmin = state.currentUser.username === 'nhutphat2512@gmail.com' || state.currentUser.role === 'admin';

          if (isAdmin) {
            // ==========================================
            // 🛡️ LUỒNG ĐỒNG BỘ CHO QUẢN TRỊ VIÊN (ADMIN)
            // ==========================================
            // Parallelize top-level Firestore fetches
            const [teachersSnap, userDataSnap, premiumSnap, configSnap, tutorSnap, parentJobSnap] = await Promise.all([
              getDocs(collection(db, "teachers")),
              getDocs(collection(db, "user_data")),
              getDocs(collection(db, "premium_requests")),
              getDoc(doc(db, "system_config", "global")),
              getDocs(collection(db, "tutor_profiles")).catch(() => null),
              getDocs(collection(db, "parent_jobs")).catch(() => null)
            ]);

            const allUsers = teachersSnap.docs.map(d => {
              const raw = d.data() as User;
              const data = EncryptionService.decryptUser(raw);
              if (!data.id) data.id = d.id;
              if (!data.username) data.username = d.id;
              if (!data.role) data.role = 'teacher';
              return data;
            });
            
            let allStudents: Student[] = [];
            let allCertificates: Certificate[] = [];
            let allSchedules: Schedule[] = [];
            let allResources: ResourceItem[] = [];
            let allResourceFolders: ResourceFolder[] = [];
            let allDrafts: Record<string, Partial<Certificate>> = {};
            let allDeletedIds: string[] = [];
            
            const allTutorProfiles: TutorProfile[] = (tutorSnap && !tutorSnap.empty)
              ? tutorSnap.docs.map(docSnap => EncryptionService.decryptTutorProfile(docSnap.data() as TutorProfile)).filter(Boolean)
              : (get().tutorProfiles || []);

            const allParentJobs: ParentJobPost[] = (parentJobSnap && !parentJobSnap.empty)
              ? parentJobSnap.docs.map(docSnap => EncryptionService.decryptParentJob(docSnap.data() as ParentJobPost)).filter(Boolean)
              : (get().parentJobs || []);
            
            userDataSnap.docs.forEach(docSnap => {
              const d = docSnap.data();
              const teacherId = docSnap.id;
              if (Array.isArray(d.students)) {
                d.students.forEach((s: Student) => {
                  if (s && s.id) {
                    const decryptedStudent = EncryptionService.decryptStudent(s);
                    allStudents.push({ ...decryptedStudent, teacherId: decryptedStudent.teacherId || teacherId });
                  }
                });
              }
              if (Array.isArray(d.certificates)) {
                d.certificates.forEach((c: Certificate) => {
                  if (c && c.id) {
                    const decryptedCert = EncryptionService.decryptCertificate(c);
                    allCertificates.push({ ...decryptedCert, teacherId: decryptedCert.teacherId || teacherId });
                  }
                });
              }
              if (Array.isArray(d.schedules)) {
                d.schedules.forEach((sch: Schedule) => {
                  if (sch && sch.id) {
                    allSchedules.push({ ...sch, teacherId: sch.teacherId || teacherId });
                  }
                });
              }
              if (Array.isArray(d.resources)) {
                d.resources.forEach((res: ResourceItem) => {
                  if (res && res.id && !PRESET_DEMO_RESOURCE_IDS.has(res.id)) {
                    allResources.push({ ...res, teacherId: res.teacherId || teacherId });
                  }
                });
              }
              if (Array.isArray(d.resourceFolders)) {
                d.resourceFolders.forEach((f: ResourceFolder) => {
                  if (f && f.id && !PRESET_DEMO_RESOURCE_IDS.has(f.id)) {
                    allResourceFolders.push({ ...f, teacherId: f.teacherId || teacherId });
                  }
                });
              }
              if (d.drafts) Object.assign(allDrafts, d.drafts);
              if (Array.isArray(d.deletedIds)) allDeletedIds.push(...d.deletedIds);
            });
            
            const allPremiumRequests = premiumSnap.docs.map(d => d.data() as PremiumRequest);
            
            let systemConfig = state.config;
            if (configSnap.exists()) {
              systemConfig = { ...state.config, ...configSnap.data() };
            }
            
            if (pushState) {
              const latestState = get();
              const pushOps: Promise<any>[] = [];
              for (const req of (latestState.premiumRequests || [])) {
                pushOps.push(setDoc(doc(db, "premium_requests", req.id), cleanFirestoreData(req), { merge: true }));
              }
              for (const u of (latestState.users || [])) {
                if (u && u.username) {
                  pushOps.push(setDoc(doc(db, "teachers", u.username.toLowerCase().trim()), cleanFirestoreData(EncryptionService.encryptUser(u)), { merge: true }));
                }
              }

              // 🌟 ĐỒNG BỘ TOÀN BỘ HỌC SINH/PHIẾU/THỜI KHÓA BIỂU/HỌC LIỆU SANG DỮ LIỆU CÁC GIÁO VIÊN
              const teacherIds = new Set<string>();
              (latestState.users || []).forEach(u => u?.id && teacherIds.add(u.id));
              (latestState.students || []).forEach(s => s?.teacherId && teacherIds.add(s.teacherId));
              if (state.currentUser?.id) teacherIds.add(state.currentUser.id);

              for (const tId of Array.from(teacherIds)) {
                const tStudents = (latestState.students || []).filter(s => s && (s.teacherId === tId || (!s.teacherId && tId === state.currentUser?.id)));
                const tCertificates = (latestState.certificates || []).filter(c => c && (c.teacherId === tId || (!c.teacherId && tId === state.currentUser?.id)));
                const tSchedules = (latestState.schedules || []).filter(sch => sch && (sch.teacherId === tId || (!sch.teacherId && tId === state.currentUser?.id)));
                const tResources = (latestState.resources || []).filter(res => res && (res.teacherId === tId || (!res.teacherId && tId === state.currentUser?.id)) && !PRESET_DEMO_RESOURCE_IDS.has(res.id));
                const tResourceFolders = (latestState.resourceFolders || []).filter(f => f && (f.teacherId === tId || (!f.teacherId && tId === state.currentUser?.id)) && !PRESET_DEMO_RESOURCE_IDS.has(f.id));
                
                const encryptedStudents = tStudents.map(s => EncryptionService.encryptStudent(s));
                const encryptedCerts = tCertificates.map(c => EncryptionService.encryptCertificate(c));

                pushOps.push(
                  setDoc(doc(db, "user_data", tId), cleanFirestoreData({
                    students: encryptedStudents,
                    certificates: encryptedCerts,
                    schedules: tSchedules,
                    resources: tResources,
                    resourceFolders: tResourceFolders,
                    deletedIds: latestState.deletedIds || [],
                    updatedAt: new Date().toISOString()
                  }), { merge: true })
                );
              }
              await Promise.all(pushOps);
            }

            // Hợp nhất danh sách Users & Students giữa server & local state
            const mergedUsersMap = new Map<string, User>();
            allUsers.forEach(u => {
              const key = u.id || u.username;
              if (key) mergedUsersMap.set(key, u);
            });
            (get().users || []).forEach(u => {
              const key = u?.id || u?.username;
              if (key && !mergedUsersMap.has(key)) {
                mergedUsersMap.set(key, u);
              }
            });

            const mergedStudentsMap = new Map<string, Student>();
            allStudents.forEach(s => {
              if (s && s.id && !allDeletedIds.includes(s.id)) {
                mergedStudentsMap.set(s.id, s);
              }
            });
            (get().students || []).forEach(s => {
              if (s && s.id && !allDeletedIds.includes(s.id) && !mergedStudentsMap.has(s.id)) {
                mergedStudentsMap.set(s.id, s);
              }
            });

            const mergedResourcesMap = new Map<string, ResourceItem>();
            [...allResources, ...(get().resources || [])].forEach(r => {
              if (r && r.id && !allDeletedIds.includes(r.id) && !PRESET_DEMO_RESOURCE_IDS.has(r.id)) {
                mergedResourcesMap.set(r.id, r);
              }
            });

            const mergedFoldersMap = new Map<string, ResourceFolder>();
            [...allResourceFolders, ...(get().resourceFolders || [])].forEach(f => {
              if (f && f.id && !allDeletedIds.includes(f.id) && !PRESET_DEMO_RESOURCE_IDS.has(f.id)) {
                mergedFoldersMap.set(f.id, f);
              }
            });
            
            set({
              users: Array.from(mergedUsersMap.values()),
              students: Array.from(mergedStudentsMap.values()),
              certificates: allCertificates,
              schedules: allSchedules,
              resources: Array.from(mergedResourcesMap.values()),
              resourceFolders: Array.from(mergedFoldersMap.values()),
              premiumRequests: allPremiumRequests,
              drafts: allDrafts,
              tutorProfiles: allTutorProfiles,
              parentJobs: allParentJobs,
              config: systemConfig
            });
            
            await get().fetchAnnouncements().catch(() => {});
          } else {
            // ==========================================
            // 🔒 LUỒNG ĐỒNG BỘ RIÊNG TƯ (STANDARD TEACHER)
            // ==========================================
            const userId = state.currentUser.id;
            const docRef = doc(db, "user_data", userId);
            
            if (pushState) {
              const latestState = get();
              const myProfile = latestState.currentUser || state.currentUser;
              const myStudents = (latestState.students || []).filter(s => s && s.teacherId === userId);
              const myCertificates = (latestState.certificates || []).filter(c => c && c.teacherId === userId);
              const mySchedules = (latestState.schedules || []).filter(s => s && s.teacherId === userId);
              const myResources = (latestState.resources || []).filter(r => r && (r.teacherId === userId || !r.teacherId) && !PRESET_DEMO_RESOURCE_IDS.has(r.id));
              const myResourceFolders = (latestState.resourceFolders || []).filter(f => f && (f.teacherId === userId || !f.teacherId) && !PRESET_DEMO_RESOURCE_IDS.has(f.id));
              
              const myDrafts = { ...latestState.drafts };
              Object.keys(myDrafts).forEach(studentId => {
                if (!myStudents.some(s => s.id === studentId)) {
                  delete myDrafts[studentId];
                }
              });
              
              const encryptedStudents = myStudents.map(s => EncryptionService.encryptStudent(s));
              const encryptedCerts = myCertificates.map(c => EncryptionService.encryptCertificate(c));

              const cleanData = JSON.parse(
                safeJsonStringify({
                  students: encryptedStudents,
                  certificates: encryptedCerts,
                  schedules: mySchedules,
                  resources: myResources,
                  resourceFolders: myResourceFolders,
                  drafts: myDrafts,
                  deletedIds: latestState.deletedIds || [],
                  updatedAt: new Date().toISOString()
                })
              );
              
              const pushOps: Promise<any>[] = [
                setDoc(docRef, cleanFirestoreData(cleanData), { merge: true })
              ];

              if (myProfile?.username) {
                pushOps.push(
                  setDoc(doc(db, "teachers", myProfile.username.toLowerCase().trim()), cleanFirestoreData(EncryptionService.encryptUser(myProfile)), { merge: true })
                );
              }

              const myPremiumRequests = (latestState.premiumRequests || []).filter(r => r.userId === userId);
              for (const req of myPremiumRequests) {
                pushOps.push(setDoc(doc(db, "premium_requests", req.id), cleanFirestoreData(req), { merge: true }));
              }

              await Promise.all(pushOps);
            } else {
              // Concurrently fetch global config, teacher profile and user data in 1 round trip
              const [configSnap, profileSnap, docSnap, tutorSnap, parentJobSnap] = await Promise.all([
                getDoc(doc(db, "system_config", "global")),
                getDoc(doc(db, "teachers", state.currentUser.username.toLowerCase().trim())),
                getDoc(docRef),
                getDocs(collection(db, "tutor_profiles")).catch(() => null),
                getDocs(collection(db, "parent_jobs")).catch(() => null)
              ]);

              let systemConfig = state.config;
              if (configSnap.exists()) {
                systemConfig = { ...state.config, ...configSnap.data() };
              }

              const serverTutorProfiles: TutorProfile[] = (tutorSnap && !tutorSnap.empty)
                ? tutorSnap.docs.map(docSnap => EncryptionService.decryptTutorProfile(docSnap.data() as TutorProfile)).filter(Boolean)
                : (get().tutorProfiles || []);

              const serverParentJobs: ParentJobPost[] = (parentJobSnap && !parentJobSnap.empty)
                ? parentJobSnap.docs.map(docSnap => EncryptionService.decryptParentJob(docSnap.data() as ParentJobPost)).filter(Boolean)
                : (get().parentJobs || []);

              let refreshedProfile = state.currentUser;
              if (profileSnap.exists()) {
                const serverData = EncryptionService.decryptUser(profileSnap.data() as User);
                const hasClaimedTrial = Boolean(
                  serverData.hasUsedTrial ||
                  state.currentUser.hasUsedTrial ||
                  serverData.trialStartedAt ||
                  state.currentUser.trialStartedAt ||
                  serverData.trialExpiresAt ||
                  state.currentUser.trialExpiresAt
                );
                refreshedProfile = {
                  ...state.currentUser,
                  ...serverData,
                  hasUsedTrial: hasClaimedTrial,
                  trialStartedAt: serverData.trialStartedAt || state.currentUser.trialStartedAt,
                  trialExpiresAt: serverData.trialExpiresAt || state.currentUser.trialExpiresAt,
                };
              }

              if (Date.now() - lastLocalMutationTime < 1500) {
                return;
              }
              
              if (docSnap.exists()) {
                const data = docSnap.data();
                
                set((prev) => {
                  const cloudDeletedIds = Array.isArray(data.deletedIds) ? data.deletedIds : [];
                  const mergedDeletedIds = Array.from(new Set([ ...(prev.deletedIds || []), ...cloudDeletedIds ]));
                  
                  const serverStudents = Array.isArray(data.students) 
                    ? data.students.filter(s => s).map((s: Student) => EncryptionService.decryptStudent(s)) 
                    : [];
                  const finalMyStudents = serverStudents.filter(s => s && s.id && !mergedDeletedIds.includes(s.id));
                  
                  const serverCertificates = Array.isArray(data.certificates) 
                    ? data.certificates.filter(c => c).map((c: Certificate) => EncryptionService.decryptCertificate(c)) 
                    : [];
                  const finalMyCertificates = serverCertificates.filter(c => c && c.id && !mergedDeletedIds.includes(c.id));
                  
                  const serverSchedules = Array.isArray(data.schedules) ? data.schedules.filter(s => s) : [];
                  const finalMySchedules = serverSchedules.filter(s => s && s.id && !mergedDeletedIds.includes(s.id));
                  
                  const serverResources = Array.isArray(data.resources) ? data.resources.filter(r => r && !PRESET_DEMO_RESOURCE_IDS.has(r.id)) : [];
                  const finalMyResources = (serverResources.length > 0 ? serverResources : (prev.resources || []).filter(r => !PRESET_DEMO_RESOURCE_IDS.has(r.id))).filter(r => r && r.id && !mergedDeletedIds.includes(r.id));

                  const serverFolders = Array.isArray(data.resourceFolders) ? data.resourceFolders.filter(f => f && !PRESET_DEMO_RESOURCE_IDS.has(f.id)) : [];
                  const finalMyFolders = (serverFolders.length > 0 ? serverFolders : (prev.resourceFolders || []).filter(f => !PRESET_DEMO_RESOURCE_IDS.has(f.id))).filter(f => f && f.id && !mergedDeletedIds.includes(f.id));

                  const myPremiumRequestsInState = (prev.premiumRequests || []).filter(r => r && r.userId === userId);
                  const serverDrafts = data.drafts || {};
                  
                  return {
                    students: finalMyStudents,
                    certificates: finalMyCertificates,
                    schedules: finalMySchedules,
                    resources: finalMyResources,
                    resourceFolders: finalMyFolders,
                    premiumRequests: myPremiumRequestsInState,
                    drafts: serverDrafts,
                    tutorProfiles: serverTutorProfiles.length > 0 ? serverTutorProfiles : prev.tutorProfiles,
                    parentJobs: serverParentJobs.length > 0 ? serverParentJobs : prev.parentJobs,
                    currentUser: refreshedProfile,
                    config: systemConfig,
                    deletedIds: mergedDeletedIds,
                    users: Array.from(new Map([...(prev.users || []), refreshedProfile].map(u => [u.id || u.username, u])).values())
                  };
                });
              } else {
                set((prev) => ({ 
                  currentUser: refreshedProfile, 
                  students: [],
                  certificates: [],
                  schedules: [],
                  resources: [],
                  resourceFolders: [],
                  drafts: {},
                  tutorProfiles: serverTutorProfiles.length > 0 ? serverTutorProfiles : prev.tutorProfiles,
                  parentJobs: serverParentJobs.length > 0 ? serverParentJobs : prev.parentJobs,
                  config: systemConfig, 
                  users: Array.from(new Map([...(prev.users || []), refreshedProfile].map(u => [u.id || u.username, u])).values())
                }));
              }
            }
          }
        } catch (e: any) {
          console.warn("Firestore sync note:", e?.message || e);
        } finally {
          set({ isSyncing: false });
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
        resources: (state.resources || []).filter(r => r && r.id && !PRESET_DEMO_RESOURCE_IDS.has(r.id)),
        resourceFolders: (state.resourceFolders || []).filter(f => f && f.id && !PRESET_DEMO_RESOURCE_IDS.has(f.id)),
        premiumRequests: state.premiumRequests,
        drafts: state.drafts,
        config: state.config,
        deletedIds: state.deletedIds,
        theme: state.theme,
        seasonTheme: state.seasonTheme,
        customSeasonColors: state.customSeasonColors,
        adminNotifications: state.adminNotifications,
        announcements: state.announcements,
        tutorProfiles: state.tutorProfiles,
        parentJobs: state.parentJobs,
        tutorInteractions: state.tutorInteractions,
        userLocation: state.userLocation,
        bannedList: state.bannedList || []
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
              if (Array.isArray(s.resources)) {
                s.resources = s.resources.filter((r: any) => r && r.id && !PRESET_DEMO_RESOURCE_IDS.has(r.id));
              } else {
                s.resources = [];
              }
              if (Array.isArray(s.resourceFolders)) {
                s.resourceFolders = s.resourceFolders.filter((f: any) => f && f.id && !PRESET_DEMO_RESOURCE_IDS.has(f.id));
              } else {
                s.resourceFolders = [];
              }
              if (Array.isArray(s.premiumRequests)) {
                s.premiumRequests = s.premiumRequests.filter((pr: any) => pr !== null && pr !== undefined && typeof pr === 'object' && pr.id);
              }
              if (Array.isArray(s.tutorProfiles)) {
                s.tutorProfiles = s.tutorProfiles.filter((t: any) => t && t.id && !t.id.startsWith('tutor-') && !t.id.startsWith('preset-'));
              } else {
                s.tutorProfiles = [];
              }
              if (Array.isArray(s.parentJobs)) {
                s.parentJobs = s.parentJobs.filter((j: any) => j && j.id && !j.id.startsWith('job-') && !j.id.startsWith('preset-') && j.parentId !== 'p-1' && j.parentId !== 'p-2' && j.parentId !== 'p-3' && j.parentId !== 'p-4');
              } else {
                s.parentJobs = [];
              }
              if (!Array.isArray(s.tutorInteractions)) {
                s.tutorInteractions = [];
              }
              if (s.currentUser !== undefined && (s.currentUser === null || (typeof s.currentUser === 'object' && (!s.currentUser.id || !s.currentUser.role)))) {
                s.currentUser = null;
              }
              
              // 🛡️ BẢO MẬT PHIÊN LÀM VIỆC: Chặn đứng hack chèn currentUser trực tiếp vào localStorage ở ngoài trình duyệt
              if (s.currentUser && (s.currentUser.role === 'admin' || s.currentUser.username === 'nhutphat2512@gmail.com')) {
                const expectedSignature = getAdminSessionSignature(s.currentUser);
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

let activeUnsubscribers: Array<() => void> = [];
let currentListeningUserId: string | null = null;

function setupRealtimeListeners() {
  const store = useStore.getState();
  const currentUser = store.currentUser;
  const targetId = currentUser ? (currentUser.id || currentUser.username) : null;

  if (currentListeningUserId === targetId) return;

  activeUnsubscribers.forEach(unsub => {
    try { unsub(); } catch {}
  });
  activeUnsubscribers = [];
  currentListeningUserId = targetId;

  // 📢 Real-time Announcement Listener for all sessions (Teacher, Admin, Demo, Guest)
  try {
    const unsubAnnouncements = onSnapshot(doc(db, "system_announcements", "broadcasts"), (docSnap) => {
      if (!docSnap.exists()) return;
      const data = docSnap.data();
      if (Array.isArray(data.items)) {
        const items: BroadcastAnnouncement[] = data.items;
        const state = useStore.getState();
        const currentNotifs = state.adminNotifications || [];
        const readNotifIds = new Set(currentNotifs.filter(n => n.isRead).map(n => n.id));

        const newNotifs: AdminNotification[] = [];
        items.forEach(ann => {
          if (ann.active) {
            const notifId = 'notif_ann_' + ann.id;
            const isRead = readNotifIds.has(notifId);
            newNotifs.push({
              id: notifId,
              title: `[Thông Báo ${ann.type === 'urgent' ? 'Khẩn Cấp' : ann.type === 'feature' ? 'Tính Năng Mới' : ann.type === 'policy' ? 'Quy Định' : 'Hệ Thống'}] ${ann.title}`,
              message: ann.content,
              type: 'broadcast',
              teacherName: ann.author || 'Ban Quản Trị',
              createdAt: ann.date,
              isRead: isRead,
              details: `Phát sóng tới: ${ann.target === 'all' ? 'Toàn bộ' : ann.target === 'teachers' ? 'Giáo viên' : 'Học sinh'}`
            });
          }
        });

        const otherNotifs = currentNotifs.filter(n => !n.id.startsWith('notif_ann_'));
        useStore.setState({
          announcements: items,
          adminNotifications: [...newNotifs, ...otherNotifs]
        });
      }
    }, (err) => {
      console.warn("Realtime listener error on announcements:", err);
    });
    activeUnsubscribers.push(unsubAnnouncements);
  } catch (e) {
    console.warn("Realtime error setting up announcements snapshot:", e);
  }

  // 🛡️ Real-time Ban List Listener
  try {
    const unsubBans = onSnapshot(doc(db, "system_bans", "global"), (docSnap) => {
      if (!docSnap.exists()) return;
      const data = docSnap.data();
      if (Array.isArray(data.items)) {
        const items: BannedEntry[] = data.items;
        useStore.setState({ bannedList: items });

        // Tự động kiểm tra và đăng xuất ngay lập tức nếu phiên làm việc hiện tại bị Admin cấm
        const state = useStore.getState();
        if (state.currentUser && state.currentUser.role !== 'admin') {
          const userEmail = (state.currentUser.email || '').toLowerCase().trim();
          const userUsername = (state.currentUser.username || '').toLowerCase().trim();
          const matchBan = items.find(b => 
            (b.type === 'email' && (b.value.toLowerCase() === userEmail || b.value.toLowerCase() === userUsername)) ||
            (b.type === 'username' && b.value.toLowerCase() === userUsername)
          );
          if (matchBan) {
            state.logout();
            if (typeof window !== 'undefined') {
              window.location.href = '/login';
            }
          }
        }
      }
    }, (err) => {
      console.warn("Realtime listener error on bans:", err);
    });
    activeUnsubscribers.push(unsubBans);
  } catch (e) {
    console.warn("Realtime error setting up bans snapshot:", e);
  }

  if (!currentUser) return;

  const isAdmin = currentUser.username === 'nhutphat2512@gmail.com' || currentUser.role === 'admin';

  if (isAdmin) {
    try {
      const unsub1 = onSnapshot(collection(db, "teachers"), () => {
        useStore.getState().syncWithServer(false).catch(() => {});
      }, (err) => {
        console.warn("Realtime listener error on teachers:", err);
      });
      activeUnsubscribers.push(unsub1);
    } catch (e) {
      console.warn("Realtime error setting up teachers snapshot:", e);
    }

    try {
      const unsub2 = onSnapshot(collection(db, "user_data"), () => {
        useStore.getState().syncWithServer(false).catch(() => {});
      }, (err) => {
        console.warn("Realtime listener error on user_data:", err);
      });
      activeUnsubscribers.push(unsub2);
    } catch (e) {
      console.warn("Realtime error setting up user_data snapshot:", e);
    }
  } else {
    const userId = currentUser.id;
    if (userId) {
      try {
        const unsubUserDoc = onSnapshot(doc(db, "user_data", userId), (docSnap) => {
          if (!docSnap.exists()) return;
          if (Date.now() - lastLocalMutationTime < 1500) return;

          const data = docSnap.data();
          const currentState = useStore.getState();
          const cloudDeletedIds = Array.isArray(data.deletedIds) ? data.deletedIds : [];
          const mergedDeletedIds = Array.from(new Set([ ...(currentState.deletedIds || []), ...cloudDeletedIds ]));

          const serverStudents = Array.isArray(data.students) 
            ? data.students.filter(s => s).map((s: Student) => EncryptionService.decryptStudent(s)) 
            : [];
          const finalMyStudents = serverStudents.filter(s => s && s.id && !mergedDeletedIds.includes(s.id));

          const serverCertificates = Array.isArray(data.certificates) 
            ? data.certificates.filter(c => c).map((c: Certificate) => EncryptionService.decryptCertificate(c)) 
            : [];
          const finalMyCertificates = serverCertificates.filter(c => c && c.id && !mergedDeletedIds.includes(c.id));

          const serverSchedules = Array.isArray(data.schedules) ? data.schedules.filter(s => s) : [];
          const finalMySchedules = serverSchedules.filter(s => s && s.id && !mergedDeletedIds.includes(s.id));

          useStore.setState({
            students: finalMyStudents,
            certificates: finalMyCertificates,
            schedules: finalMySchedules,
            deletedIds: mergedDeletedIds,
            drafts: data.drafts || currentState.drafts
          });
        }, (err) => {
          console.warn("Realtime listener error on user_data doc:", err);
        });
        activeUnsubscribers.push(unsubUserDoc);
      } catch (e) {
        console.warn("Realtime error setting up user_data snapshot:", e);
      }
    }
  }
}

if (typeof window !== 'undefined') {
  useStore.subscribe(() => {
    setupRealtimeListeners();
  });

  setTimeout(() => {
    setupRealtimeListeners();
    useStore.getState().syncWithServer(false).catch(() => {});
  }, 100);

  setInterval(() => {
    const state = useStore.getState();
    if (state.currentUser && Date.now() - lastLocalMutationTime > 5000) {
      state.syncWithServer(false).catch(() => {});
    }
  }, 15000);
}
