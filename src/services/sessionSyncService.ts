import { doc, getDoc, setDoc, onSnapshot, getFirestore } from "firebase/firestore";
import { RealDeviceService } from "./realDeviceService";
import { UserRole, safeJsonStringify } from "../store";

export interface UserDeviceSession {
  id: string;
  deviceId: string;
  userId: string;
  userName: string;
  userEmail: string;
  userRole: UserRole;
  deviceType: 'desktop' | 'mobile' | 'tablet' | 'laptop';
  deviceName: string;
  os: string;
  browser: string;
  ipAddress: string;
  location: string;
  loginTime: string;
  lastActive: string;
  lastActiveTimestamp: number;
  isCurrentDevice?: boolean;
  tokenFingerprint: string;
  status: 'active' | 'revoked';
  shardedBlocksCount?: number;
}

export class SessionSyncService {
  private static localDeviceIdKey = 'edu_device_uid_v2026';

  /**
   * Chuẩn hóa khóa nhận diện tài khoản để đồng bộ chính xác 100% giữa các thiết bị
   */
  public static getUserKey(userOrId: { id?: string; username?: string; email?: string } | string): string {
    if (!userOrId) return 'guest_user';
    if (typeof userOrId === 'string') {
      return userOrId.toLowerCase().trim().replace(/[^a-zA-Z0-9_@.-]/g, '_');
    }
    const rawKey = userOrId.email || userOrId.username || userOrId.id || 'default_user';
    return rawKey.toLowerCase().trim().replace(/[^a-zA-Z0-9_@.-]/g, '_');
  }

  /**
   * Lấy hoặc khởi tạo ID thiết bị duy nhất cho trình duyệt này
   */
  public static getOrCreateDeviceId(): string {
    if (typeof window === 'undefined') return 'server_dev';
    let deviceId = localStorage.getItem(this.localDeviceIdKey);
    if (!deviceId) {
      const screenInfo = `${window.screen.width}x${window.screen.height}`;
      const userAgent = window.navigator.userAgent || '';
      const randomStr = Math.random().toString(36).substring(2, 10);
      const timestamp = Date.now().toString(36);
      
      let hashNum = 0;
      for (let i = 0; i < (screenInfo + userAgent).length; i++) {
        hashNum = (hashNum * 31 + (screenInfo + userAgent).charCodeAt(i)) >>> 0;
      }
      deviceId = `dev_${timestamp}_${randomStr}_${hashNum.toString(16)}`;
      localStorage.setItem(this.localDeviceIdKey, deviceId);
    }
    return deviceId;
  }

  /**
   * Đăng ký hoặc cập nhật phiên đăng nhập thực tế của thiết bị này vào Firestore
   */
  public static async registerOrUpdateSession(
    user: { id: string; name?: string; username?: string; email?: string; role?: UserRole }
  ): Promise<UserDeviceSession> {
    const deviceId = this.getOrCreateDeviceId();
    const realHardware = RealDeviceService.getRealHardwareDeviceProfile();
    const token = realHardware.fingerprint.substring(0, 16);
    const userKey = this.getUserKey(user);

    let cleanDeviceTitle = realHardware.hardwareModel || realHardware.os;
    if (cleanDeviceTitle.length > 36) {
      cleanDeviceTitle = cleanDeviceTitle.substring(0, 36) + '...';
    }

    const currentSession: UserDeviceSession = {
      id: `sess_${userKey}_${deviceId}`,
      deviceId,
      userId: user.id,
      userName: user.name || user.username || 'Người dùng',
      userEmail: user.email || user.username || '',
      userRole: user.role || 'teacher',
      deviceType: realHardware.deviceType,
      deviceName: `${cleanDeviceTitle} • ${realHardware.browser.split(' ')[0]}`,
      os: realHardware.os,
      browser: realHardware.browser,
      ipAddress: realHardware.deviceType === 'mobile' ? 'Thiết bị Di động' : 'Máy tính Trình duyệt',
      location: 'Trực tuyến',
      loginTime: new Date().toLocaleString('vi-VN'),
      lastActive: new Date().toLocaleString('vi-VN'),
      lastActiveTimestamp: Date.now(),
      tokenFingerprint: token,
      status: 'active'
    };

    // 1. Lưu bản sao cục bộ
    try {
      localStorage.setItem(`edu_session_curr_${userKey}`, safeJsonStringify(currentSession));
    } catch {}

    // 2. Đồng bộ lên Firestore để các thiết bị khác nhìn thấy nhau ngay lập tức
    try {
      const db = getFirestore();
      const userSessionsDocRef = doc(db, "user_sessions", userKey);
      const snap = await getDoc(userSessionsDocRef);
      
      let existingSessions: UserDeviceSession[] = [];
      if (snap.exists()) {
        const data = snap.data();
        if (Array.isArray(data.sessions)) {
          existingSessions = data.sessions;
        }
      }

      // Giữ lại các phiên khác của các thiết bị khác, cập nhật phiên thiết bị này
      const filtered = existingSessions.filter(s => s && s.deviceId !== deviceId);
      const updatedSessions = [currentSession, ...filtered];

      await setDoc(userSessionsDocRef, {
        userId: user.id,
        userKey,
        updatedAt: new Date().toISOString(),
        sessions: updatedSessions
      }, { merge: true });

    } catch (err) {
      console.warn("Lỗi đồng bộ phiên thiết bị lên Firestore:", err);
    }

    return currentSession;
  }

  /**
   * Lắng nghe danh sách phiên làm việc của tài khoản theo thời gian thực (Real-time)
   */
  public static subscribeToUserSessions(
    userOrId: { id?: string; username?: string; email?: string } | string,
    onUpdate: (sessions: UserDeviceSession[]) => void
  ): () => void {
    const currentDeviceId = this.getOrCreateDeviceId();
    const userKey = this.getUserKey(userOrId);

    try {
      const db = getFirestore();
      const userSessionsDocRef = doc(db, "user_sessions", userKey);

      const unsubscribe = onSnapshot(userSessionsDocRef, (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data.sessions)) {
            const list: UserDeviceSession[] = data.sessions.map((s: UserDeviceSession) => ({
              ...s,
              isCurrentDevice: s.deviceId === currentDeviceId
            }));
            onUpdate(list);
            return;
          }
        }
        // Nếu Firestore chưa có, fallback đọc từ local
        this.fetchLocalSessions(userKey, onUpdate);
      }, (err) => {
        console.warn("Lỗi realtime subscribe sessions:", err);
        this.fetchLocalSessions(userKey, onUpdate);
      });

      return unsubscribe;
    } catch (e) {
      console.warn("Không thể thiết lập Firestore listener:", e);
      this.fetchLocalSessions(userKey, onUpdate);
      return () => {};
    }
  }

  /**
   * Đăng xuất từ xa / Hủy phiên của một thiết bị
   */
  public static async revokeSession(
    userOrId: { id?: string; username?: string; email?: string } | string, 
    targetDeviceId: string
  ): Promise<boolean> {
    const userKey = this.getUserKey(userOrId);
    try {
      const db = getFirestore();
      const userSessionsDocRef = doc(db, "user_sessions", userKey);
      const snap = await getDoc(userSessionsDocRef);

      if (snap.exists()) {
        const data = snap.data();
        let sessions: UserDeviceSession[] = Array.isArray(data.sessions) ? data.sessions : [];

        sessions = sessions.map(s => {
          if (s.deviceId === targetDeviceId) {
            return { ...s, status: 'revoked', lastActive: 'Đã bị thu hồi từ xa' };
          }
          return s;
        });

        await setDoc(userSessionsDocRef, {
          userKey,
          updatedAt: new Date().toISOString(),
          sessions
        }, { merge: true });
        return true;
      }
    } catch (e) {
      console.error("Lỗi khi hủy phiên thiết bị:", e);
    }
    return false;
  }

  /**
   * Xóa hoàn toàn phiên đã thu hồi khỏi danh sách
   */
  public static async deleteSession(
    userOrId: { id?: string; username?: string; email?: string } | string, 
    targetDeviceId: string
  ): Promise<boolean> {
    const userKey = this.getUserKey(userOrId);
    try {
      const db = getFirestore();
      const userSessionsDocRef = doc(db, "user_sessions", userKey);
      const snap = await getDoc(userSessionsDocRef);

      if (snap.exists()) {
        const data = snap.data();
        let sessions: UserDeviceSession[] = Array.isArray(data.sessions) ? data.sessions : [];
        sessions = sessions.filter(s => s.deviceId !== targetDeviceId);

        await setDoc(userSessionsDocRef, {
          userKey,
          updatedAt: new Date().toISOString(),
          sessions
        }, { merge: true });
        return true;
      }
    } catch (e) {
      console.error("Lỗi xóa phiên:", e);
    }
    return false;
  }

  /**
   * Đăng xuất tất cả các thiết bị khác ngoại trừ thiết bị hiện tại
   */
  public static async revokeOtherSessions(
    userOrId: { id?: string; username?: string; email?: string } | string
  ): Promise<number> {
    const currentDeviceId = this.getOrCreateDeviceId();
    const userKey = this.getUserKey(userOrId);
    try {
      const db = getFirestore();
      const userSessionsDocRef = doc(db, "user_sessions", userKey);
      const snap = await getDoc(userSessionsDocRef);

      if (snap.exists()) {
        const data = snap.data();
        let sessions: UserDeviceSession[] = Array.isArray(data.sessions) ? data.sessions : [];
        let count = 0;

        sessions = sessions.map(s => {
          if (s.deviceId !== currentDeviceId && s.status === 'active') {
            count++;
            return { ...s, status: 'revoked', lastActive: 'Đã bị thu hồi từ xa' };
          }
          return s;
        });

        await setDoc(userSessionsDocRef, {
          userKey,
          updatedAt: new Date().toISOString(),
          sessions
        }, { merge: true });
        return count;
      }
    } catch (e) {
      console.error("Lỗi revoke all other sessions:", e);
    }
    return 0;
  }

  private static fetchLocalSessions(
    userKey: string,
    onUpdate: (sessions: UserDeviceSession[]) => void
  ) {
    const currentDeviceId = this.getOrCreateDeviceId();
    try {
      const raw = localStorage.getItem(`edu_session_curr_${userKey}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed) {
          onUpdate([{ ...parsed, isCurrentDevice: true }]);
          return;
        }
      }
    } catch {}
    onUpdate([]);
  }
}
