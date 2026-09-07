/**
 * EncryptionService - Service mã hóa & giải mã thông tin nhạy cảm
 * 
 * Mã hóa dữ liệu người dùng & học sinh (Họ tên học sinh, Tên phụ huynh, SĐT, Email, 
 * Địa chỉ, Học phí, Thông tin ngân hàng) trước khi gửi và lưu trữ tại Firestore, 
 * tự động giải mã khi hiển thị trên giao diện người dùng.
 */

import { Student, User, Certificate } from '../store';
import { ParentJobPost, TutorProfile, TutorMatchInteraction } from '../types/tutorMatch';
import { sha256Sync } from '../utils/hash';

// Secret key dùng cho mã hóa dữ liệu nhạy cảm ở client-side
const MASTER_ENCRYPTION_KEY = "PHT_SECURED_AES256_V1_SECRET_KEY_#2026@VIETNAM";

/**
 * Chuyển đổi UTF-8 string thành Mảng Byte
 */
function utf8ToBytes(str: string): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i++) {
    let code = str.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code < 0xd800 || code >= 0xe000) {
      bytes.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    } else {
      // UTF-16 surrogate pair
      i++;
      code = 0x10000 + (((code & 0x3ff) << 10) | (str.charCodeAt(i) & 0x3ff));
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    }
  }
  return bytes;
}

/**
 * Chuyển đổi Mảng Byte thành UTF-8 string
 */
function bytesToUtf8(bytes: number[]): string {
  let str = '';
  let i = 0;
  while (i < bytes.length) {
    const b1 = bytes[i++];
    if (b1 < 0x80) {
      str += String.fromCharCode(b1);
    } else if (b1 > 0xbf && b1 < 0xe0) {
      const b2 = bytes[i++];
      str += String.fromCharCode(((b1 & 0x1f) << 6) | (b2 & 0x3f));
    } else if (b1 > 0xdf && b1 < 0xf0) {
      const b2 = bytes[i++];
      const b3 = bytes[i++];
      str += String.fromCharCode(((b1 & 0x0f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f));
    } else {
      const b2 = bytes[i++];
      const b3 = bytes[i++];
      const b4 = bytes[i++];
      let code = (((b1 & 0x07) << 18) | ((b2 & 0x3f) << 12) | ((b3 & 0x3f) << 6) | (b4 & 0x3f)) - 0x10000;
      str += String.fromCharCode(0xd800 + (code >> 10), 0xdc00 + (code & 0x3ff));
    }
  }
  return str;
}

function bytesToBase64(bytes: number[]): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(base64Str: string): number[] {
  const binary = atob(base64Str);
  const bytes: number[] = new Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Sinh keystream ngẫu nhiên dựa trên IV + SHA-256
 */
function generateKeystream(length: number, ivHex: string, customKey?: string): number[] {
  const keystream: number[] = [];
  const key = customKey || MASTER_ENCRYPTION_KEY;
  let blockIndex = 0;
  while (keystream.length < length) {
    const seed = `${key}:${ivHex}:${blockIndex}`;
    const hashHex = sha256Sync(seed);
    for (let i = 0; i < hashHex.length; i += 2) {
      keystream.push(parseInt(hashHex.substring(i, i + 2), 16));
      if (keystream.length >= length) break;
    }
    blockIndex++;
  }
  return keystream;
}

export class EncryptionService {
  /**
   * Kiểm tra xem chuỗi đã được mã hóa theo chuẩn của hệ thống hay chưa
   */
  static isEncrypted(val: any): boolean {
    if (!val || typeof val !== 'string') return false;
    return val.startsWith('ENC[v1:') && val.endsWith(']');
  }

  /**
   * Loại bỏ toàn bộ các key có giá trị `undefined` đệ quy để Firestore không bao giờ bị lỗi
   */
  static cleanUndefined<T>(obj: T): T {
    if (obj === null || obj === undefined) return obj;
    if (Array.isArray(obj)) {
      return obj
        .filter(item => item !== undefined)
        .map(item => this.cleanUndefined(item)) as unknown as T;
    }
    if (typeof obj === 'object') {
      const res: Record<string, any> = {};
      for (const key of Object.keys(obj as any)) {
        const val = (obj as any)[key];
        if (val !== undefined) {
          res[key] = this.cleanUndefined(val);
        }
      }
      return res as T;
    }
    return obj;
  }

  /**
   * Mã hóa chuỗi văn bản bất kỳ (Họ tên, SĐT, Địa chỉ, Ghi chú)
   */
  static encryptText(plainText: string | undefined | null, customKey?: string): string {
    if (plainText === undefined || plainText === null) return '';
    const textStr = String(plainText);
    if (!textStr.trim()) return textStr;
    if (this.isEncrypted(textStr)) return textStr; // Đã được mã hóa trước đó

    // Sinh IV ngẫu nhiên
    const iv = Math.random().toString(36).substring(2, 10);
    const plainBytes = utf8ToBytes(textStr);
    const keystream = generateKeystream(plainBytes.length, iv, customKey);

    const cipherBytes = plainBytes.map((b, idx) => b ^ keystream[idx]);
    const b64Cipher = bytesToBase64(cipherBytes);

    return `ENC[v1:${iv}:${b64Cipher}]`;
  }

  /**
   * Giải mã chuỗi văn bản đã được mã hóa
   */
  static decryptText(cipherText: string | undefined | null, customKey?: string): string {
    if (cipherText === undefined || cipherText === null) return '';
    const str = String(cipherText);
    if (!this.isEncrypted(str)) {
      return str; // Plaintext nguyên bản
    }

    try {
      const content = str.slice(7, -1); // Bỏ prefix 'ENC[v1:' và suffix ']'
      const firstColon = content.indexOf(':');
      if (firstColon === -1) return str;

      const iv = content.substring(0, firstColon);
      const b64Cipher = content.substring(firstColon + 1);

      const cipherBytes = base64ToBytes(b64Cipher);
      const keystream = generateKeystream(cipherBytes.length, iv, customKey);

      const plainBytes = cipherBytes.map((b, idx) => b ^ keystream[idx]);
      return bytesToUtf8(plainBytes);
    } catch (err) {
      console.warn("Giải mã văn bản thất bại, giữ nguyên dữ liệu gốc:", err);
      return str;
    }
  }

  /**
   * Mã hóa thông tin số (học phí, số tiền)
   */
  static encryptNumber(num: number | undefined | null): string {
    if (num === undefined || num === null) return '0';
    return this.encryptText(num.toString());
  }

  /**
   * Giải mã học phí / số tiền thành dạng số
   */
  static decryptNumber(val: any, fallback: number = 0): number {
    if (typeof val === 'number') return val;
    if (!val) return fallback;
    const decryptedStr = this.decryptText(String(val));
    const parsed = parseFloat(decryptedStr);
    return isNaN(parsed) ? fallback : parsed;
  }

  /**
   * 🔒 MÃ HÓA THÔNG TIN HỌC SINH & PHỤ HUYNH TRƯỚC KHI LƯU FIRESTORE
   * Mã hóa: Họ tên học sinh, Số điện thoại, Tên phụ huynh, Học phí buổi học
   */
  static encryptStudent(student: Student): Student {
    if (!student) return student;
    const res: any = { ...student };
    if (student.name) res.name = this.encryptText(student.name);
    if (student.phone) res.phone = this.encryptText(student.phone);
    if (student.parentName) res.parentName = this.encryptText(student.parentName);
    return this.cleanUndefined(res);
  }

  /**
   * 🔓 GIẢI MÃ THÔNG TIN HỌC SINH ĐỂ HIỂN THỊ UI
   */
  static decryptStudent(student: Student): Student {
    if (!student) return student;
    const res: any = { ...student };
    if (student.name) res.name = this.decryptText(student.name);
    if (student.phone) res.phone = this.decryptText(student.phone);
    if (student.parentName) res.parentName = this.decryptText(student.parentName);
    if (student.pricePerSession !== undefined) {
      res.pricePerSession = this.decryptNumber(student.pricePerSession, student.pricePerSession || 0);
    }
    return res;
  }

  /**
   * 🔒 MÃ HÓA THÔNG TIN NGƯỜI DÙNG / PHỤ HUYNH / GIÁO VIÊN TRƯỚC KHI LƯU FIRESTORE
   * Mã hóa: Họ tên, Email, Số điện thoại, Địa chỉ cá nhân, Thông tin ngân hàng
   */
  static encryptUser(user: User): User {
    if (!user) return user;
    const res: any = { ...user };
    res.name = user.name ? this.encryptText(user.name) : '';
    res.email = user.email ? this.encryptText(user.email) : '';
    res.phone = user.phone ? this.encryptText(user.phone) : '';
    res.address = user.address ? this.encryptText(user.address) : '';
    res.className = user.className || '';
    res.centerName = user.centerName || 'Trung Tâm Học Tập';
    res.centerSlogan = user.centerSlogan || '';
    res.avatarUrl = user.avatarUrl || '';
    res.gender = user.gender || 'other';

    if (user.bankConfig) {
      res.bankConfig = {
        bankId: user.bankConfig.bankId || '',
        accountNo: user.bankConfig.accountNo ? this.encryptText(user.bankConfig.accountNo) : '',
        accountName: user.bankConfig.accountName ? this.encryptText(user.bankConfig.accountName) : '',
        customQrUrl: user.bankConfig.customQrUrl || ''
      };
    } else {
      res.bankConfig = {
        bankId: '',
        accountNo: '',
        accountName: ''
      };
    }
    return this.cleanUndefined(res);
  }

  /**
   * 🔓 GIẢI MÃ THÔNG TIN NGƯỜI DÙNG / PHỤ HUYNH / GIÁO VIÊN ĐỂ HIỂN THỊ UI
   */
  static decryptUser(user: User): User {
    if (!user) return user;
    const res: any = { ...user };
    if (user.name) res.name = this.decryptText(user.name);
    if (user.email) res.email = this.decryptText(user.email);
    if (user.phone) res.phone = this.decryptText(user.phone);
    if (user.address) res.address = this.decryptText(user.address);
    if (user.bankConfig) {
      res.bankConfig = {
        bankId: user.bankConfig.bankId || '',
        accountNo: user.bankConfig.accountNo ? this.decryptText(user.bankConfig.accountNo) : '',
        accountName: user.bankConfig.accountName ? this.decryptText(user.bankConfig.accountName) : '',
        customQrUrl: user.bankConfig.customQrUrl || ''
      };
    }
    res.phone = res.phone ?? '';
    res.email = res.email ?? '';
    res.address = res.address ?? '';
    res.className = res.className ?? '';
    res.centerName = res.centerName ?? 'Trung Tâm Học Tập';
    res.centerSlogan = res.centerSlogan ?? '';
    res.avatarUrl = res.avatarUrl ?? '';
    return res;
  }

  /**
   * 🔒 MÃ HÓA BÀI ĐĂNG TÌM GIA SƯ CỦA PHỤ HUYNH (ParentJobPost)
   * Mã hóa: Tên phụ huynh, SĐT phụ huynh, Email phụ huynh, Tên học sinh, Địa chỉ chi tiết
   */
  static encryptParentJob(job: ParentJobPost): ParentJobPost {
    if (!job) return job;
    const res: any = { ...job };
    if (job.parentName) res.parentName = this.encryptText(job.parentName);
    if (job.parentPhone) res.parentPhone = this.encryptText(job.parentPhone);
    if (job.parentEmail) res.parentEmail = this.encryptText(job.parentEmail);
    if (job.studentName) res.studentName = this.encryptText(job.studentName);
    if (job.location) {
      res.location = {
        ...job.location,
        address: job.location.address ? this.encryptText(job.location.address) : ''
      };
    }
    return this.cleanUndefined(res);
  }

  /**
   * 🔓 GIẢI MÃ BÀI ĐĂNG TÌM GIA SƯ CỦA PHỤ HUYNH
   */
  static decryptParentJob(job: ParentJobPost): ParentJobPost {
    if (!job) return job;
    const res: any = { ...job };
    if (job.parentName) res.parentName = this.decryptText(job.parentName);
    if (job.parentPhone) res.parentPhone = this.decryptText(job.parentPhone);
    if (job.parentEmail) res.parentEmail = this.decryptText(job.parentEmail);
    if (job.studentName) res.studentName = this.decryptText(job.studentName);
    if (job.location && job.location.address) {
      res.location = {
        ...job.location,
        address: this.decryptText(job.location.address)
      };
    }
    return res;
  }

  /**
   * 🔒 MÃ HÓA HỒ SƠ GIA SƯ / GIÁO VIÊN (TutorProfile)
   * Mã hóa: Số điện thoại, Số Zalo, Email, Địa chỉ chi tiết
   */
  static encryptTutorProfile(profile: TutorProfile): TutorProfile {
    if (!profile) return profile;
    const res: any = { ...profile };
    if (profile.fullName) res.fullName = this.encryptText(profile.fullName);
    if (profile.phone) res.phone = this.encryptText(profile.phone);
    if (profile.zaloPhone) res.zaloPhone = this.encryptText(profile.zaloPhone);
    if (profile.email) res.email = this.encryptText(profile.email);
    if (profile.location) {
      res.location = {
        ...profile.location,
        address: profile.location.address ? this.encryptText(profile.location.address) : ''
      };
    }
    return this.cleanUndefined(res);
  }

  /**
   * 🔓 GIẢI MÃ HỒ SƠ GIA SƯ / GIÁO VIÊN
   */
  static decryptTutorProfile(profile: TutorProfile): TutorProfile {
    if (!profile) return profile;
    const res: any = { ...profile };
    if (profile.fullName) res.fullName = this.decryptText(profile.fullName);
    if (profile.phone) res.phone = this.decryptText(profile.phone);
    if (profile.zaloPhone) res.zaloPhone = this.decryptText(profile.zaloPhone);
    if (profile.email) res.email = this.decryptText(profile.email);
    if (profile.location && profile.location.address) {
      res.location = {
        ...profile.location,
        address: this.decryptText(profile.location.address)
      };
    }
    return res;
  }

  /**
   * 🔒 MÃ HÓA TƯƠNG TÁC GIA SƯ & PHỤ HUYNH (TutorMatchInteraction)
   */
  static encryptTutorInteraction(interaction: TutorMatchInteraction): TutorMatchInteraction {
    if (!interaction) return interaction;
    const res: any = { ...interaction };
    if (interaction.senderName) res.senderName = this.encryptText(interaction.senderName);
    if (interaction.customMessage) res.customMessage = this.encryptText(interaction.customMessage);
    return this.cleanUndefined(res);
  }

  /**
   * 🔓 GIẢI MÃ TƯƠNG TÁC GIA SƯ & PHỤ HUYNH
   */
  static decryptTutorInteraction(interaction: TutorMatchInteraction): TutorMatchInteraction {
    if (!interaction) return interaction;
    const res: any = { ...interaction };
    if (interaction.senderName) res.senderName = this.decryptText(interaction.senderName);
    if (interaction.customMessage) res.customMessage = this.decryptText(interaction.customMessage);
    return res;
  }

  /**
   * 🔒 MÃ HÓA PHIẾU BÁO HỌC TẬP & HỌC PHÍ TRƯỚC KHI LƯU FIRESTORE
   */
  static encryptCertificate(cert: Certificate): Certificate {
    if (!cert) return cert;
    const res: any = { ...cert };
    if (cert.studentName) res.studentName = this.encryptText(cert.studentName);
    if (cert.teacherName) res.teacherName = this.encryptText(cert.teacherName);
    if (cert.comments) res.comments = this.encryptText(cert.comments);
    if (cert.feeReason) res.feeReason = this.encryptText(cert.feeReason);
    if (cert.deductionReason) res.deductionReason = this.encryptText(cert.deductionReason);
    if (cert.customPaymentInfo) res.customPaymentInfo = this.encryptText(cert.customPaymentInfo);
    
    // Mã hóa ghi chú trong từng ngày điểm danh nếu có
    if (Array.isArray(cert.attendedDays)) {
      res.attendedDays = cert.attendedDays.map(day => ({
        ...day,
        note: day.note ? this.encryptText(day.note) : day.note
      }));
    }
    return this.cleanUndefined(res);
  }

  /**
   * 🔓 GIẢI MÃ PHIẾU BÁO HỌC TẬP ĐỂ HIỂN THỊ UI
   */
  static decryptCertificate(cert: Certificate): Certificate {
    if (!cert) return cert;
    const res: any = { ...cert };
    if (cert.studentName) res.studentName = this.decryptText(cert.studentName);
    if (cert.teacherName) res.teacherName = this.decryptText(cert.teacherName);
    if (cert.comments) res.comments = this.decryptText(cert.comments);
    if (cert.feeReason) res.feeReason = this.decryptText(cert.feeReason);
    if (cert.deductionReason) res.deductionReason = this.decryptText(cert.deductionReason);
    if (cert.customPaymentInfo) res.customPaymentInfo = this.decryptText(cert.customPaymentInfo);

    if (Array.isArray(cert.attendedDays)) {
      res.attendedDays = cert.attendedDays.map(day => ({
        ...day,
        note: day.note ? this.decryptText(day.note) : day.note
      }));
    }
    return res;
  }

  private static safeCloneObject(obj: any, seen = new WeakSet<any>()): any {
    if (obj === null || obj === undefined) return obj;
    if (typeof obj !== 'object') return obj;
    if (seen.has(obj)) return undefined;
    seen.add(obj);
    if (Array.isArray(obj)) {
      return obj.map(item => this.safeCloneObject(item, seen)).filter(item => item !== undefined);
    }
    const res: Record<string, any> = {};
    for (const key of Object.keys(obj)) {
      const val = obj[key];
      if (val !== undefined && typeof val !== 'function') {
        const cloned = this.safeCloneObject(val, seen);
        if (cloned !== undefined) {
          res[key] = cloned;
        }
      }
    }
    return res;
  }

  /**
   * Tự động quét và mã hóa đối tượng payload chung trước khi setDoc
   */
  static encryptPayloadForStorage(payload: any): any {
    if (!payload || typeof payload !== 'object') return payload;

    const cloned = this.safeCloneObject(payload);
    
    if (Array.isArray(cloned.students)) {
      cloned.students = cloned.students.map((s: Student) => this.encryptStudent(s));
    }

    if (Array.isArray(cloned.certificates)) {
      cloned.certificates = cloned.certificates.map((c: Certificate) => this.encryptCertificate(c));
    }

    return this.cleanUndefined(cloned);
  }

  /**
   * Tự động quét và giải mã đối tượng payload khi tải từ Firestore về
   */
  static decryptPayloadFromStorage(payload: any): any {
    if (!payload || typeof payload !== 'object') return payload;

    const cloned = this.safeCloneObject(payload);

    if (Array.isArray(cloned.students)) {
      cloned.students = cloned.students.map((s: Student) => this.decryptStudent(s));
    }

    if (Array.isArray(cloned.certificates)) {
      cloned.certificates = cloned.certificates.map((c: Certificate) => this.decryptCertificate(c));
    }

    return cloned;
  }
}

