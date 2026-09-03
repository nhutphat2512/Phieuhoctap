import { collection, doc, setDoc, getDocs, onSnapshot, query, orderBy, limit, deleteDoc, writeBatch } from 'firebase/firestore';
import { db, safeJsonStringify } from '../store';
import { AuditLogEntry, AuditLogCategory, AuditLogSeverity, AuditLogStatus } from '../types/auditLog';

export const AUDIT_COLLECTION = 'audit_logs';

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [];

class AuditLogService {
  private listeners: Array<(logs: AuditLogEntry[]) => void> = [];
  private unsubscribeFirestore: (() => void) | null = null;
  private memoryLogs: AuditLogEntry[] = [];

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
                  isSyncedWithFirestore: true,
                  isSample: data.isSample || doc.id.startsWith('aud_init_')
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
              // Firestore is completely clean - no fake seed to avoid false alarms
              this.memoryLogs = [];
              this.notifyListeners();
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
      isSyncedWithFirestore: false,
      isSample: false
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
   * Clear all sample/mock initial logs from Firestore and memory
   */
  public async clearSampleLogs(): Promise<number> {
    const sampleLogs = this.memoryLogs.filter(l => l.isSample || l.id.startsWith('aud_init_'));
    let deletedCount = 0;

    try {
      const batch = writeBatch(db);
      for (const log of sampleLogs) {
        const docRef = doc(db, AUDIT_COLLECTION, log.id);
        batch.delete(docRef);
        deletedCount++;
      }
      if (sampleLogs.length > 0) {
        await batch.commit();
      }
    } catch (e) {
      console.warn('Failed to batch delete sample logs from Firestore:', e);
    }

    this.memoryLogs = this.memoryLogs.filter(l => !l.isSample && !l.id.startsWith('aud_init_'));
    this.notifyListeners();
    return deletedCount;
  }

  /**
   * Clear all logs (with confirmation)
   */
  public async clearAllLogs(): Promise<void> {
    try {
      const batch = writeBatch(db);
      for (const log of this.memoryLogs) {
        const docRef = doc(db, AUDIT_COLLECTION, log.id);
        batch.delete(docRef);
      }
      if (this.memoryLogs.length > 0) {
        await batch.commit();
      }
    } catch (e) {
      console.warn('Failed to clear all logs from Firestore:', e);
    }

    this.memoryLogs = [];
    this.notifyListeners();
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
    const jsonContent = safeJsonStringify(logs);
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
