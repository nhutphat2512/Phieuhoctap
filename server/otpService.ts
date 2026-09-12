import crypto from 'crypto';

interface OtpEntry {
  hashedOtp: string;
  email: string;
  purpose: 'register' | 'forgot_password';
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
}

// In-memory OTP Store (auto cleans expired entries)
const otpStore = new Map<string, OtpEntry>();

// Anti-Spam Rate Limit per email: max 5 requests / hour, min 55 seconds cooldown
const rateLimitStore = new Map<string, { count: number; windowStart: number }>();

function cleanExpired() {
  const now = Date.now();
  for (const [key, val] of otpStore.entries()) {
    if (now > val.expiresAt) {
      otpStore.delete(key);
    }
  }
}

// Run cleanup every 2 minutes
setInterval(cleanExpired, 2 * 60 * 1000);

export function generateSecure6DigitOtp(): string {
  // Cryptographically secure 6-digit number between 100000 and 999999
  const buf = crypto.randomBytes(4);
  const num = buf.readUInt32BE(0) % 900000 + 100000;
  return num.toString();
}

export function hashOtp(otp: string, email: string): string {
  return crypto.createHash('sha256').update(`${email.trim().toLowerCase()}_${otp}_gdpt2026_salt`).digest('hex');
}

export function checkRateLimit(email: string): { allowed: boolean; waitSeconds?: number; message?: string } {
  const normalizedEmail = email.trim().toLowerCase();
  const now = Date.now();
  const existing = otpStore.get(normalizedEmail);

  // Check 55 seconds cooldown between consecutive OTP sends
  if (existing && now - existing.lastSentAt < 55 * 1000) {
    const wait = Math.ceil((55 * 1000 - (now - existing.lastSentAt)) / 1000);
    return {
      allowed: false,
      waitSeconds: wait,
      message: `Vui lòng chờ ${wait} giây trước khi yêu cầu gửi lại mã mới.`
    };
  }

  // Check hourly limit (5 per hour)
  const userRate = rateLimitStore.get(normalizedEmail) || { count: 0, windowStart: now };
  if (now - userRate.windowStart > 60 * 60 * 1000) {
    userRate.count = 0;
    userRate.windowStart = now;
  }

  if (userRate.count >= 6) {
    return {
      allowed: false,
      message: 'Bạn đã yêu cầu gửi mã quá nhiều lần trong 1 giờ. Vui lòng thử lại sau.'
    };
  }

  return { allowed: true };
}

/**
 * Persist OTP in Firestore collection `verification_codes`
 */
async function syncToFirestore(email: string, hashedOtp: string, purpose: 'register' | 'forgot_password', expiresAt: number) {
  try {
    const firestoreProjectId = process.env.FIREBASE_PROJECT_ID || 'phieu-hoc-tap';
    // Use Firestore REST API to write verification code document
    const docPath = `https://firestore.googleapis.com/v1/projects/${firestoreProjectId}/databases/(default)/documents/verification_codes/${encodeURIComponent(email)}`;
    await fetch(docPath, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          email: { stringValue: email },
          hashedOtp: { stringValue: hashedOtp },
          purpose: { stringValue: purpose },
          expiresAt: { timestampValue: new Date(expiresAt).toISOString() },
          expiresAtMillis: { integerValue: expiresAt.toString() },
          attempts: { integerValue: "0" },
          maxAttempts: { integerValue: "5" },
          verified: { booleanValue: false },
          createdAt: { timestampValue: new Date().toISOString() }
        }
      })
    });
  } catch (err) {
    // Non-blocking firestore sync
  }
}

/**
 * Remove OTP from Firestore on verification or expiration
 */
async function removeFromFirestore(email: string) {
  try {
    const firestoreProjectId = process.env.FIREBASE_PROJECT_ID || 'phieu-hoc-tap';
    const docPath = `https://firestore.googleapis.com/v1/projects/${firestoreProjectId}/databases/(default)/documents/verification_codes/${encodeURIComponent(email)}`;
    await fetch(docPath, { method: 'DELETE' });
  } catch (err) {
    // Non-blocking
  }
}

export function recordOtpSend(email: string, otp: string, purpose: 'register' | 'forgot_password') {
  const normalizedEmail = email.trim().toLowerCase();
  const now = Date.now();
  const hashedOtp = hashOtp(otp, normalizedEmail);
  const expiresAt = now + 5 * 60 * 1000;

  // Expire in 5 minutes (300,000 ms)
  otpStore.set(normalizedEmail, {
    hashedOtp,
    email: normalizedEmail,
    purpose,
    expiresAt,
    attempts: 0,
    lastSentAt: now
  });

  // Track rate limit
  const userRate = rateLimitStore.get(normalizedEmail) || { count: 0, windowStart: now };
  userRate.count += 1;
  rateLimitStore.set(normalizedEmail, userRate);

  // Sync to Firestore verification_codes collection with expiration timestamp
  syncToFirestore(normalizedEmail, hashedOtp, purpose, expiresAt);
}

export function verifyOtpCode(email: string, code: string, purpose: 'register' | 'forgot_password'): { success: boolean; message: string; remainingAttempts?: number } {
  const normalizedEmail = email.trim().toLowerCase();
  const cleanCode = code.trim();
  const now = Date.now();

  const entry = otpStore.get(normalizedEmail);

  if (!entry) {
    return { success: false, message: 'Mã xác thực không tồn tại hoặc đã hết hạn (5 phút). Vui lòng yêu cầu gửi lại mã.' };
  }

  if (now > entry.expiresAt) {
    otpStore.delete(normalizedEmail);
    removeFromFirestore(normalizedEmail);
    return { success: false, message: 'Mã xác thực đã hết hạn. Vui lòng nhận mã mới.' };
  }

  if (entry.purpose !== purpose) {
    return { success: false, message: 'Mục đích xác thực không hợp lệ.' };
  }

  // Anti-Brute force: max 5 failed attempts
  if (entry.attempts >= 5) {
    otpStore.delete(normalizedEmail);
    removeFromFirestore(normalizedEmail);
    return { success: false, message: 'Đã nhập sai quá 5 lần. Mã OTP đã bị hủy để đảm bảo an toàn. Vui lòng yêu cầu mã mới.' };
  }

  const inputHashed = hashOtp(cleanCode, normalizedEmail);

  if (inputHashed !== entry.hashedOtp) {
    entry.attempts += 1;
    const remaining = 5 - entry.attempts;
    if (remaining <= 0) {
      otpStore.delete(normalizedEmail);
      removeFromFirestore(normalizedEmail);
      return { success: false, message: 'Bạn đã nhập sai quá 5 lần. Mã OTP đã bị vô hiệu hóa.' };
    }
    return { 
      success: false, 
      remainingAttempts: remaining,
      message: `Mã OTP không chính xác. Bạn còn ${remaining} lần thử.` 
    };
  }

  // Success: destroy OTP to prevent replay attacks
  otpStore.delete(normalizedEmail);
  removeFromFirestore(normalizedEmail);
  return { success: true, message: 'Xác thực mã OTP thành công!' };
}

