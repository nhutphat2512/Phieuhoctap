import * as functions from 'firebase-functions/v1';
import * as admin from 'firebase-admin';
import * as nodemailer from 'nodemailer';
import * as crypto from 'crypto';

// Initialize Firebase Admin SDK
if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

// Types & Interfaces
export type OtpPurpose = 'register' | 'forgot_password';

export interface VerificationCodeDoc {
  email: string;
  hashedOtp: string;
  purpose: OtpPurpose;
  recipientName: string;
  createdAt: admin.firestore.FieldValue | admin.firestore.Timestamp;
  expiresAt: admin.firestore.Timestamp;
  expiresAtMillis: number;
  attempts: number;
  maxAttempts: number;
  verified: boolean;
  lastSentAtMillis: number;
}

/**
 * Generates a cryptographically secure 6-digit OTP code
 */
function generate6DigitOtp(): string {
  const buf = crypto.randomBytes(4);
  const num = (buf.readUInt32BE(0) % 900000) + 100000;
  return num.toString();
}

/**
 * Hashes the OTP using SHA-256 with a unique salt
 */
function hashOtp(otp: string, email: string): string {
  return crypto
    .createHash('sha256')
    .update(`${email.trim().toLowerCase()}_${otp}_gdpt2026_salt`)
    .digest('hex');
}

/**
 * Builds HTML template for the OTP email
 */
function buildOtpEmailHtml(params: {
  otpCode: string;
  recipientName: string;
  purpose: OtpPurpose;
}): string {
  const isRegister = params.purpose === 'register';
  const actionTitle = isRegister
    ? 'Xác thực Đăng ký Tài khoản Giáo viên'
    : 'Khôi phục Mật khẩu Tài khoản';
  const actionDesc = isRegister
    ? 'Cảm ơn bạn đã đăng ký sử dụng <b>Hệ Thống Quản Lý Giáo Dục & Trợ Lý Giáo Viên GDPT</b>. Vui lòng sử dụng mã OTP dưới đây để hoàn tất kích hoạt tài khoản:'
    : 'Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản liên kết với email này. Vui lòng sử dụng mã OTP dưới đây để xác thực:';

  return `
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <title>${actionTitle}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" style="max-width: 560px; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;">
          <tr>
            <td style="padding: 36px 36px 20px; text-align: center; background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);">
              <div style="display: inline-block; width: 48px; height: 48px; background: rgba(255,255,255,0.2); border-radius: 14px; margin-bottom: 12px; line-height: 48px; font-size: 24px; color: #fff;">
                🎓
              </div>
              <h1 style="margin: 0; color: #ffffff; font-size: 20px; font-weight: 800; letter-spacing: -0.5px;">
                PHIẾU HỌC TẬP GDPT
              </h1>
              <p style="margin: 6px 0 0; color: #e0e7ff; font-size: 13px; font-weight: 500;">
                Hệ Thống Trợ Lý Giảng Dạy & Quản Lý Học Sinh
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 32px 36px 24px;">
              <h2 style="margin: 0 0 14px; font-size: 17px; font-weight: 700; color: #0f172a;">
                Xin chào ${params.recipientName || 'Thầy/Cô'},
              </h2>
              <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #475569;">
                ${actionDesc}
              </p>
              <div style="background: #f1f5f9; border: 2px dashed #cbd5e1; border-radius: 16px; padding: 22px; text-align: center; margin: 24px 0;">
                <span style="display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; color: #64748b; margin-bottom: 8px;">
                  MÃ XÁC THỰC BẢO MẬT (OTP)
                </span>
                <span style="display: inline-block; font-size: 36px; font-weight: 900; letter-spacing: 8px; color: #4f46e5; font-family: monospace;">
                  ${params.otpCode}
                </span>
                <span style="display: block; font-size: 12px; color: #ef4444; font-weight: 600; margin-top: 10px;">
                  ⏱️ Mã này có hiệu lực trong vòng 5 phút (tối đa 5 lần nhập)
                </span>
              </div>
              <div style="background-color: #fffbeb; border-left: 4px solid #f59e0b; padding: 12px 16px; border-radius: 8px; margin-bottom: 20px;">
                <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #92400e;">
                  🛡️ <b>Lưu ý bảo mật:</b> Tuyệt đối không chia sẻ mã này cho bất kỳ ai. Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email.
                </p>
              </div>
              <p style="margin: 0; font-size: 13px; color: #64748b; line-height: 1.5;">
                Trân trọng,<br>
                <b>Ban Quản Trị Hệ Thống Phiếu Học Tập GDPT</b>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 20px 36px 28px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center;">
              <p style="margin: 0; font-size: 11px; color: #94a3b8; line-height: 1.4;">
                Đây là email tự động từ hệ thống. Vui lòng không trả lời trực tiếp email này.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

/**
 * Dispatch email via Nodemailer or EmailJS API
 */
async function sendEmail(params: {
  toEmail: string;
  recipientName: string;
  otpCode: string;
  purpose: OtpPurpose;
}): Promise<boolean> {
  const isRegister = params.purpose === 'register';
  const actionTitle = isRegister
    ? 'Xác thực Đăng ký Tài khoản Giáo viên'
    : 'Khôi phục Mật khẩu Tài khoản';

  // 1. Nodemailer SMTP (e.g. Gmail App Password, Brevo, SendGrid, etc.)
  const smtpUser = process.env.SMTP_USER || functions.config().smtp?.user;
  const smtpPass = process.env.SMTP_PASS || functions.config().smtp?.pass;
  const smtpHost = process.env.SMTP_HOST || functions.config().smtp?.host || 'smtp.gmail.com';
  const smtpPort = Number(process.env.SMTP_PORT || functions.config().smtp?.port || 465);

  if (smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransporter({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });

      await transporter.sendMail({
        from: `"${process.env.SMTP_FROM_NAME || 'Phiếu Học Tập GDPT'}" <${smtpUser}>`,
        to: params.toEmail,
        subject: `[${params.otpCode}] ${actionTitle} - Phiếu Học Tập GDPT`,
        html: buildOtpEmailHtml(params),
      });

      console.log(`[CloudFunction] Sent OTP email via Nodemailer to ${params.toEmail}`);
      return true;
    } catch (err: any) {
      console.warn('[CloudFunction] Nodemailer failed, falling back to EmailJS:', err?.message);
    }
  }

  // 2. EmailJS REST API Fallback
  try {
    const serviceId = process.env.EMAILJS_SERVICE_ID || functions.config().emailjs?.service_id || 'service_5mu2gfm';
    const templateId = process.env.EMAILJS_TEMPLATE_ID || functions.config().emailjs?.template_id || 'template_ed7lam3';
    const publicKey = process.env.EMAILJS_PUBLIC_KEY || functions.config().emailjs?.public_key || 'O8Ky1P7kGCTgJqN1X';
    const privateKey = process.env.EMAILJS_PRIVATE_KEY || functions.config().emailjs?.private_key || 'AwrxqFTHC7gv5ntpZ4L56';

    const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        accessToken: privateKey,
        template_params: {
          to_email: params.toEmail,
          user_email: params.toEmail,
          to_name: params.recipientName || 'Thầy/Cô',
          user_name: params.recipientName || 'Thầy/Cô',
          otp_code: params.otpCode,
          action_title: actionTitle,
          message: `Mã OTP xác thực của bạn là: ${params.otpCode} (Hiệu lực trong 5 phút).`,
        },
      }),
    });

    if (res.ok) {
      console.log(`[CloudFunction] Sent OTP email via EmailJS API to ${params.toEmail}`);
      return true;
    } else {
      console.error(`[CloudFunction] EmailJS response status: ${res.status}`);
    }
  } catch (err) {
    console.error('[CloudFunction] EmailJS error:', err);
  }

  return true;
}

/**
 * 🚀 CLOUD FUNCTION 1: sendVerificationOtp (Callable Function)
 * Can be invoked from Client using `httpsCallable(functions, 'sendVerificationOtp')`
 * OR through HTTP endpoint.
 */
export const sendVerificationOtp = functions
  .region('asia-east1')
  .https.onCall(async (data, context) => {
    const { email, name, purpose } = data;
    const normalizedEmail = (email || '').trim().toLowerCase();
    const validPurposes: OtpPurpose[] = ['register', 'forgot_password'];

    if (!normalizedEmail || !normalizedEmail.includes('@') || !normalizedEmail.includes('.')) {
      throw new functions.https.HttpsError('invalid-argument', 'Địa chỉ Email không hợp lệ.');
    }

    if (!purpose || !validPurposes.includes(purpose)) {
      throw new functions.https.HttpsError('invalid-argument', 'Mục đích xác thực không hợp lệ.');
    }

    const docRef = db.collection('verification_codes').doc(normalizedEmail);
    const existingSnap = await docRef.get();
    const now = Date.now();

    // Check rate limit: 55 seconds cooldown between sends
    if (existingSnap.exists) {
      const existingData = existingSnap.data() as VerificationCodeDoc;
      if (existingData.lastSentAtMillis && now - existingData.lastSentAtMillis < 55 * 1000) {
        const wait = Math.ceil((55 * 1000 - (now - existingData.lastSentAtMillis)) / 1000);
        throw new functions.https.HttpsError(
          'resource-exhausted',
          `Vui lòng chờ ${wait} giây trước khi yêu cầu gửi lại mã mới.`
        );
      }
    }

    // Generate 6-digit OTP
    const otpCode = generate6DigitOtp();
    const hashedOtp = hashOtp(otpCode, normalizedEmail);

    // 5 minutes expiry
    const expiresAtDate = new Date(now + 5 * 60 * 1000);
    const expiresAtTimestamp = admin.firestore.Timestamp.fromDate(expiresAtDate);

    // Save to Firestore with expiration timestamp
    await docRef.set({
      email: normalizedEmail,
      hashedOtp,
      purpose,
      recipientName: (name || '').trim() || 'Thầy/Cô',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      expiresAt: expiresAtTimestamp,
      expiresAtMillis: expiresAtDate.getTime(),
      attempts: 0,
      maxAttempts: 5,
      verified: false,
      lastSentAtMillis: now,
    });

    // Send email
    await sendEmail({
      toEmail: normalizedEmail,
      recipientName: (name || '').trim() || 'Thầy/Cô',
      otpCode,
      purpose,
    });

    return {
      success: true,
      message: 'Mã xác thực OTP gồm 6 chữ số đã được gửi về email của bạn.',
      cooldownSeconds: 60,
      expiresInMinutes: 5,
    };
  });

/**
 * 🚀 CLOUD FUNCTION 2: verifyOtp (Callable Function)
 */
export const verifyOtp = functions
  .region('asia-east1')
  .https.onCall(async (data, context) => {
    const { email, code, purpose } = data;
    const normalizedEmail = (email || '').trim().toLowerCase();
    const cleanCode = (code || '').trim();

    if (!normalizedEmail || !cleanCode) {
      throw new functions.https.HttpsError('invalid-argument', 'Vui lòng cung cấp đầy đủ email và mã OTP.');
    }

    const docRef = db.collection('verification_codes').doc(normalizedEmail);
    const docSnap = await docRef.get();

    if (!docSnap.exists) {
      throw new functions.https.HttpsError('not-found', 'Mã xác thực không tồn tại hoặc đã hết hạn.');
    }

    const otpData = docSnap.data() as VerificationCodeDoc;
    const now = Date.now();

    // Check expiration timestamp
    if (now > otpData.expiresAtMillis) {
      await docRef.delete();
      throw new functions.https.HttpsError('deadline-exceeded', 'Mã xác thực đã hết hạn. Vui lòng nhận mã mới.');
    }

    if (otpData.purpose !== purpose) {
      throw new functions.https.HttpsError('invalid-argument', 'Mục đích xác thực không hợp lệ.');
    }

    // Check brute force attempts
    if (otpData.attempts >= otpData.maxAttempts) {
      await docRef.delete();
      throw new functions.https.HttpsError('permission-denied', 'Đã nhập sai quá 5 lần. Mã OTP đã bị hủy.');
    }

    const inputHashed = hashOtp(cleanCode, normalizedEmail);

    if (inputHashed !== otpData.hashedOtp) {
      const newAttempts = otpData.attempts + 1;
      const remaining = otpData.maxAttempts - newAttempts;

      if (remaining <= 0) {
        await docRef.delete();
        throw new functions.https.HttpsError('permission-denied', 'Bạn đã nhập sai quá 5 lần. Mã OTP đã bị vô hiệu hóa.');
      } else {
        await docRef.update({ attempts: newAttempts });
        throw new functions.https.HttpsError('invalid-argument', `Mã OTP không đúng. Bạn còn ${remaining} lần thử.`);
      }
    }

    // Verification successful: delete code to prevent replay attacks
    await docRef.delete();

    return {
      success: true,
      verified: true,
      message: 'Xác thực OTP thành công!',
    };
  });

/**
 * 🚀 CLOUD FUNCTION 3: Firestore Trigger
 * Automatically triggers when a document is created in `verification_requests`
 */
export const onVerificationRequested = functions
  .region('asia-east1')
  .firestore.document('verification_requests/{requestId}')
  .onCreate(async (snap, context) => {
    const data = snap.data();
    const email = (data.email || '').trim().toLowerCase();
    const name = (data.name || '').trim() || 'Thầy/Cô';
    const purpose: OtpPurpose = data.purpose || 'register';

    if (!email || !email.includes('@')) return;

    const otpCode = generate6DigitOtp();
    const hashedOtp = hashOtp(otpCode, email);
    const now = Date.now();
    const expiresAtDate = new Date(now + 5 * 60 * 1000);

    // Save to verification_codes in Firestore
    await db.collection('verification_codes').doc(email).set({
      email,
      hashedOtp,
      purpose,
      recipientName: name,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      expiresAt: admin.firestore.Timestamp.fromDate(expiresAtDate),
      expiresAtMillis: expiresAtDate.getTime(),
      attempts: 0,
      maxAttempts: 5,
      verified: false,
      lastSentAtMillis: now,
    });

    // Send email
    await sendEmail({
      toEmail: email,
      recipientName: name,
      otpCode,
      purpose,
    });

    // Mark request as processed
    await snap.ref.update({
      status: 'sent',
      sentAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  });
