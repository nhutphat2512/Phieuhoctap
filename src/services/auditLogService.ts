import { collection, doc, setDoc, getDocs, onSnapshot, query, orderBy, limit, deleteDoc, writeBatch } from 'firebase/firestore';
import { db } from '../store';
import { AuditLogEntry, AuditLogCategory, AuditLogSeverity, AuditLogStatus } from '../types/auditLog';

export const AUDIT_COLLECTION = 'audit_logs';

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud_init_1',
    timestamp: Date.now() - 1000 * 60 * 5,
    timeFormatted: new Date(Date.now() - 1000 * 60 * 5).toLocaleString('vi-VN'),
    adminId: 'adm_super_01',
    adminName: 'Super Admin',
    adminEmail: 'admin@phieutoan.edu.vn',
    adminRole: 'Super Admin',
    action: 'SECURITY_LOCKDOWN_STATUS_CHECK',
    category: 'security',
    severity: 'low',
    details: 'Kiểm tra trạng thái toàn vẹn tường lửa Firestore & chế độ phòng thủ cấp cao',
    targetResource: 'security_policy/global',
    ip: '113.161.42.18',
    location: 'Hà Nội, VN',
    userAgent: 'Chrome 128 / macOS Sonoma',
    status: 'success',
    metadata: { checksPassed: 6, score: 99 }
  },
  {
    id: 'aud_init_2',
    timestamp: Date.now() - 1000 * 60 * 32,
    timeFormatted: new Date(Date.now() - 1000 * 60 * 32).toLocaleString('vi-VN'),
    adminId: 'adm_super_01',
    adminName: 'Super Admin',
    adminEmail: 'admin@phieutoan.edu.vn',
    adminRole: 'Super Admin',
    action: 'UPDATE_SECURITY_POLICY',
    category: 'security',
    severity: 'high',
    details: 'Cập nhật chính sách mã hóa AES-256 Firestore & Bật chế độ nhận diện thiết bị Fingerprint',
    targetResource: 'security_policy',
    ip: '113.161.42.18',
    location: 'Hà Nội, VN',
    userAgent: 'Chrome 128 / macOS Sonoma',
    status: 'success',
    metadata: { algorithm: 'AES-256-GCM', autoKeyRotationDays: 90 }
  },
  {
    id: 'aud_init_3',
    timestamp: Date.now() - 1000 * 60 * 120,
    timeFormatted: new Date(Date.now() - 1000 * 60 * 120).toLocaleString('vi-VN'),
    adminId: 'adm_super_01',
    adminName: 'Super Admin',
    adminEmail: 'admin@phieutoan.edu.vn',
    adminRole: 'Super Admin',
    action: 'APPROVE_PREMIUM_UPGRADE',
    category: 'admin',
    severity: 'medium',
    details: 'Duyệt kích hoạt gói VIP Premium Giáo viên (#RECEIPT_9928)',
    targetResource: 'teacher_sub_u_demo_teacher',
    ip: '113.161.42.18',
    location: 'Hà Nội, VN',
    userAgent: 'Chrome 128 / macOS',
    status: 'success',
    metadata: { plan: 'Lifetime Pro', amount: 49000 }
  },
  {
    id: 'aud_init_4',
    timestamp: Date.now() - 1000 * 60 * 360,
    timeFormatted: new Date(Date.now() - 1000 * 60 * 360).toLocaleString('vi-VN'),
    adminId: 'adm_super_01',
    adminName: 'Super Admin',
    adminEmail: 'admin@phieutoan.edu.vn',
    adminRole: 'Super Admin',
    action: 'DLP_WATERMARK_ENFORCED',
    category: 'security',
    severity: 'medium',
    details: 'Kích hoạt chính sách chống rò rỉ đề thi DLP Watermark tự động cho toàn bộ kỳ thi',
    targetResource: 'exam_dlp_rules',
    ip: '113.161.42.18',
    location: 'Hà Nội, VN',
    userAgent: 'Chrome 128 / macOS',
    status: 'success',
    metadata: { watermarkTemplate: '[GV: TÊN_GIÁO_VIÊN] • [IP] • [BẢN QUYỀN]' }
  },
  {
    id: 'aud_init_5',
    timestamp: Date.now() - 1000 * 60 * 720,
    timeFormatted: new Date(Date.now() - 1000 * 60 * 720).toLocaleString('vi-VN'),
    adminId: 'adm_super_01',
    adminName: 'Super Admin',
    adminEmail: 'admin@phieutoan.edu.vn',
    adminRole: 'Super Admin',
    action: 'FIREWALL_IP_BLOCK',
    category: 'security',
    severity: 'critical',
    details: 'Tường lửa tự động chặn IP 192.241.220.10 do vượt ngưỡng 10 lần thử đăng nhập sai',
    targetResource: 'firewall_blacklist',
    ip: '192.241.220.10',
    location: 'Frankfurt, DE (Tor Exit)',
    userAgent: 'Python-requests/2.31',
    status: 'warning',
    metadata: { failedAttempts: 10, lockoutMinutes: 60 }
  },
  {
    id: 'aud_init_6',
    timestamp: Date.now() - 1000 * 60 * 1440,
    timeFormatted: new Date(Date.now() - 1000 * 60 * 1440).toLocaleString('vi-VN'),
    adminId: 'adm_super_01',
    adminName: 'Super Admin',
    adminEmail: 'admin@phieutoan.edu.vn',
    adminRole: 'Super Admin',
    action: 'ADMIN_RBAC_ROLE_CHANGE',
    category: 'admin',
    severity: 'high',
    details: 'Cấp quyền Quản lý đề thi & Khóa phòng thi cho Quản trị viên phụ',
    targetResource: 'users/adm_sub_02',
    ip: '113.161.42.18',
    location: 'Hà Nội, VN',
    userAgent: 'Edge 127 / Windows 11',
    status: 'success',
    metadata: { targetUser: 'Cô Trần Thị B', role: 'admin_deputy' }
  }
];

class AuditLogService {
  private listeners: Array<(logs: AuditLogEntry[]) => void> = [];
  private unsubscribeFirestore: (() => void) | null = null;
  private memoryLogs: AuditLogEntry[] = [...INITIAL_AUDIT_LOGS];

  /**
   * Subscribe to real-time audit logs from Firestore 'audit_logs' collection
   */
  public subscribeToRealtimeLogs(callback: (logs: AuditLogEntry[]) => void): () => void {
    this.listeners.push(callback);
    callback(this.memoryLogs);

    if (!this.unsubscribeFirestore) {
      try {
        const auditQuery = query(
          collection(db, AUDIT_COLLECTION),
          orderBy('timestamp', 'desc'),
          limit(200)
        );

        this.unsubscribeFirestore = onSnapshot(
          auditQuery,
          (snapshot) => {
            if (!snapshot.empty) {
              const firestoreLogs: AuditLogEntry[] = snapshot.docs.map(doc => {
                const data = doc.data();
                return {
                  id: doc.id,
                  timestamp: data.timestamp || Date.now(),
                  timeFormatted: data.timeFormatted || new Date(data.timestamp || Date.now()).toLocaleString('vi-VN'),
                  adminId: data.adminId || 'adm_system',
                  adminName: data.adminName || 'Quản Trị Viên',
                  adminEmail: data.adminEmail || '',
                  adminRole: data.adminRole || 'Admin',
                  action: data.action || 'ADMIN_ACTION',
                  category: data.category || 'admin',
                  severity: data.severity || 'low',
                  details: data.details || '',
                  targetResource: data.targetResource,
                  ip: data.ip || '127.0.0.1',
                  location: data.location || 'Việt Nam',
                  userAgent: data.userAgent || navigator.userAgent,
                  status: data.status || 'success',
                  metadata: data.metadata || {},
                  isSyncedWithFirestore: true
                } as AuditLogEntry;
              });

              // Merge Firestore logs with memory logs ensuring no duplicates
              const logMap = new Map<string, AuditLogEntry>();
              firestoreLogs.forEach(l => logMap.set(l.id, l));
              this.memoryLogs.forEach(l => {
                if (!logMap.has(l.id)) {
                  logMap.set(l.id, l);
                }
              });

              const merged = Array.from(logMap.values()).sort((a, b) => b.timestamp - a.timestamp);
              this.memoryLogs = merged;
              this.notifyListeners();
            } else {
              // Firestore is empty -> seed initial logs to Firestore for a rich initial state
              this.seedInitialLogs();
            }
          },
          (error) => {
            console.warn('Realtime listener on audit_logs fallback to memory:', error);
          }
        );
      } catch (err) {
        console.warn('Error setting up audit_logs onSnapshot:', err);
      }
    }

    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
      if (this.listeners.length === 0 && this.unsubscribeFirestore) {
        this.unsubscribeFirestore();
        this.unsubscribeFirestore = null;
      }
    };
  }

  private notifyListeners() {
    this.listeners.forEach(cb => cb(this.memoryLogs));
  }

  /**
   * Log a new sensitive administrative action directly to Firestore 'audit_logs' collection
   */
  public async logAction(entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'timeFormatted' | 'isSyncedWithFirestore'>): Promise<AuditLogEntry> {
    const timestamp = Date.now();
    const timeFormatted = new Date(timestamp).toLocaleString('vi-VN');
    const logId = `aud_${timestamp}_${Math.random().toString(36).substr(2, 6)}`;

    const newLog: AuditLogEntry = {
      ...entry,
      id: logId,
      timestamp,
      timeFormatted,
      isSyncedWithFirestore: false
    };

    // Update memory first for instant UI response
    this.memoryLogs = [newLog, ...this.memoryLogs];
    this.notifyListeners();

    // Persist asynchronously to Firestore
    try {
      const docRef = doc(db, AUDIT_COLLECTION, logId);
      const cleanedData = {
        ...newLog,
        isSyncedWithFirestore: true
      };
      await setDoc(docRef, cleanedData);
      
      // Update sync flag
      newLog.isSyncedWithFirestore = true;
      this.notifyListeners();
    } catch (err) {
      console.warn('Failed to write audit log to Firestore:', err);
    }

    return newLog;
  }

  /**
   * Seed initial logs to Firestore if collection is fresh
   */
  private async seedInitialLogs() {
    try {
      for (const log of INITIAL_AUDIT_LOGS) {
        const docRef = doc(db, AUDIT_COLLECTION, log.id);
        await setDoc(docRef, { ...log, isSyncedWithFirestore: true }, { merge: true });
      }
    } catch (e) {
      console.warn('Failed to seed initial audit logs to Firestore:', e);
    }
  }

  /**
   * Export logs as CSV
   */
  public exportToCSV(logs: AuditLogEntry[]): void {
    const headers = ["ID", "Thời Gian", "Quản Trị Viên", "Email", "Vai Trò", "Mã Thao Tác", "Phân Loại", "Mức Độ", "Chi Tiết", "Tài Nguyên Đích", "Địa Chỉ IP", "Vị Trí", "Trạng Thái"];
    const rows = logs.map(l => [
      `"${l.id}"`,
      `"${l.timeFormatted}"`,
      `"${l.adminName.replace(/"/g, '""')}"`,
      `"${l.adminEmail.replace(/"/g, '""')}"`,
      `"${l.adminRole}"`,
      `"${l.action}"`,
      `"${l.category}"`,
      `"${l.severity}"`,
      `"${l.details.replace(/"/g, '""')}"`,
      `"${(l.targetResource || '').replace(/"/g, '""')}"`,
      `"${l.ip}"`,
      `"${(l.location || '').replace(/"/g, '""')}"`,
      `"${l.status}"`
    ]);

    const csvContent = "\uFEFF" + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit_logs_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Export logs as JSON
   */
  public exportToJSON(logs: AuditLogEntry[]): void {
    const jsonContent = JSON.stringify(logs, null, 2);
    const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit_logs_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
}

export const auditLogService = new AuditLogService();
