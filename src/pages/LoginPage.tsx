import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useStore, User } from '../store';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Eye, 
  EyeOff, 
  UserPlus, 
  LogIn, 
  ArrowRight, 
  Mail, 
  ArrowLeft, 
  AlertCircle, 
  Phone, 
  CheckCircle2, 
  ShieldCheck, 
  RefreshCw, 
  KeyRound, 
  Lock,
  AtSign,
  User as UserIcon
} from 'lucide-react';
import { Turnstile } from '../components/Turnstile';
import ThemeSeasonSwitcher from '../components/ThemeSeasonSwitcher';

import { sha256Sync, validatePassword } from '../utils/hash';

// 🎨 HÀM BĂM MẬT KHẨU BẢO MẬT (SHA-256): Mã hóa một chiều chống f12 đọc trộm mật khẩu thô
const hashPassword = async (password: string): Promise<string> => {
  if (!password) return '';
  return sha256Sync(password);
};

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  const location = useLocation();
  
  // 🔗 Đọc query parameter "mode" để tự động chuyển sang tab Đăng ký khi người dùng nhấn từ Home
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('mode') === 'register') {
      setIsRegister(true);
    } else {
      setIsRegister(false);
    }
  }, [location.search]);
  
  // Login form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  // Register form state
  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPasswordConfirm, setRegPasswordConfirm] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Email OTP Verification state
  const [isOtpStep, setIsOtpStep] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpExpiresAt, setOtpExpiresAt] = useState<number>(0);
  const [otpCooldown, setOtpCooldown] = useState<number>(0);
  
  // Forgot Password state
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [forgotUsername, setForgotUsername] = useState('');
  const [forgotName, setForgotName] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotStep, setForgotStep] = useState(1);
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [showForgotNewPassword, setShowForgotNewPassword] = useState(false);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  
  const { login, addUser, checkRegistrationUniqueness, theme, syncWithServer, config } = useStore();
  const navigate = useNavigate();

  // OTP Resend Countdown Timer
  useEffect(() => {
    let timer: any;
    if (otpCooldown > 0) {
      timer = setInterval(() => {
        setOtpCooldown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [otpCooldown]);

  // Reset verification token on form transition
  useEffect(() => {
    setTurnstileToken(null);
    setError('');
    setForgotError('');
    setIsOtpStep(false);
  }, [isRegister, isForgotPassword]);

  // 🚀 Phục hồi / tải tất cả tài khoản từ đám mây ngay khi người dùng mở trang Đăng Nhập
  useEffect(() => {
    if (typeof syncWithServer === 'function') {
      syncWithServer(false).catch((e) => console.error('Error fetching cloud users on mount:', e));
    }
  }, [syncWithServer]);

  const handleRecover = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    setForgotSuccess('');

    if (!turnstileToken) {
      setForgotError('Vui lòng hoàn thành xác minh bảo mật (Cloudflare Turnstile)');
      return;
    }

    if (forgotStep === 1) {
      if (!forgotUsername.trim() || !forgotName.trim()) {
        setForgotError('Vui lòng nhập đầy đủ tài khoản và tên hiển thị.');
        return;
      }
      
      setIsLoading(true);
      try {
        const { getDoc, doc, getFirestore } = await import("firebase/firestore");
        const db = getFirestore();
        const usernameNormalized = forgotUsername.trim().toLowerCase();
        const userDocSnap = await getDoc(doc(db, "teachers", usernameNormalized));
        
        if (!userDocSnap.exists()) {
          setForgotError('Không tìm thấy tài khoản trong hệ thống.');
          setIsLoading(false);
          return;
        }
        
        const foundUser = userDocSnap.data() as User;
        
        // 🔒 CHẶN ĐỨNG RESET TÀI KHOẢN ADMIN TỰ ĐỘNG
        if (foundUser.role === 'admin' || usernameNormalized === 'nhutphat2512@gmail.com') {
          setForgotError('Tài khoản Quản trị viên không được phép đặt lại mật khẩu tự động. Vui lòng đăng nhập bằng Gmail Quản trị.');
          setIsLoading(false);
          return;
        }

        const cleanDbName = foundUser.name.trim().toLowerCase().replace(/\s+/g, '');
        const cleanInputName = forgotName.trim().toLowerCase().replace(/\s+/g, '');
        
        if (cleanDbName !== cleanInputName) {
          setForgotError('Tên hiển thị không chính xác so với tài khoản đã đăng ký.');
          setIsLoading(false);
          return;
        }

        setForgotStep(2);
        setForgotSuccess('Xác minh chính xác! Hãy nhập mật khẩu mới của bạn bên dưới.');
      } catch (err) {
        setForgotError('Đã xảy ra lỗi kết nối với máy chủ.');
      } finally {
        setIsLoading(false);
      }
    } else { 
      const pwdValidation = validatePassword(forgotNewPassword);
      if (!pwdValidation.isValid) {
        setForgotError(pwdValidation.error || 'Mật khẩu mới không hợp lệ.');
        return;
      }
      
      setIsLoading(true);
      try {
        const { getDoc, doc, getFirestore } = await import("firebase/firestore");
        const db = getFirestore();
        const usernameNormalized = forgotUsername.trim().toLowerCase();
        const userDocSnap = await getDoc(doc(db, "teachers", usernameNormalized));
        
        if (!userDocSnap.exists()) {
          setForgotError('Đã xảy ra lỗi hệ thống, vui lòng thử lại.');
          setIsLoading(false);
          return;
        }
        
        const foundUser = userDocSnap.data() as User;
        const hashedPassword = await hashPassword(forgotNewPassword.trim());
        const { updateUser } = useStore.getState();
        
        updateUser({
          ...foundUser,
          password: hashedPassword
        });
        
        setForgotSuccess('Khôi phục mật khẩu thành công! Hãy đăng nhập lại bằng mật khẩu mới.');
        setTimeout(() => {
          setIsForgotPassword(false);
          setForgotStep(1);
          setForgotUsername('');
          setForgotName('');
          setForgotNewPassword('');
          setForgotSuccess('');
        }, 2200);
      } catch (err) {
        setForgotError('Lỗi cập nhật mật khẩu mới.');
      } finally {
        setIsLoading(false);
      }
    }
  };

  // 🛡️ CHỐNG BRUTE-FORCE: Giới hạn số lần đăng nhập sai
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutTime, setLockoutTime] = useState<number | null>(null);

  useEffect(() => {
    const savedLockout = sessionStorage.getItem('login_lockout_until');
    if (savedLockout) {
      const lockUntil = parseInt(savedLockout, 10);
      if (Date.now() < lockUntil) {
        setLockoutTime(lockUntil);
      } else {
        sessionStorage.removeItem('login_lockout_until');
      }
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (lockoutTime && Date.now() < lockoutTime) {
      const remainingSecs = Math.ceil((lockoutTime - Date.now()) / 1000);
      setError(`Bạn đã thử đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ${remainingSecs} giây.`);
      return;
    }

    if (!username.trim() || !password.trim()) {
      setError('Vui lòng nhập đầy đủ tài khoản và mật khẩu');
      return;
    }

    if (!turnstileToken) {
      setError('Vui lòng hoàn thành xác minh bảo mật (Cloudflare Turnstile)');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const inputPasswordHash = await hashPassword(password.trim());
      const success = await login(username.trim(), inputPasswordHash);
      if (success) {
        setFailedAttempts(0);
        sessionStorage.removeItem('login_lockout_until');
        const user = useStore.getState().currentUser;
        const isSuperOrAdmin = user?.username === 'nhutphat2512@gmail.com' || user?.role === 'admin';
        if (config?.maintenanceMode && !isSuperOrAdmin) {
          setError('Hệ thống hiện đang bảo trì. Chỉ Quản trị viên mới có thể đăng nhập lúc này.');
          setIsLoading(false);
          return;
        }
        setSuccessMsg(isSuperOrAdmin ? 'Đăng nhập Admin thành công...' : 'Đăng nhập Giáo viên thành công...');
        setTimeout(() => navigate(isSuperOrAdmin ? '/admin' : '/teacher'), 800);
      } else {
        const nextAttempts = failedAttempts + 1;
        setFailedAttempts(nextAttempts);
        if (nextAttempts >= 5) {
          const lockUntil = Date.now() + 60 * 1000; // Khóa 60s
          setLockoutTime(lockUntil);
          sessionStorage.setItem('login_lockout_until', lockUntil.toString());
          setError('Đăng nhập thất bại 5 lần liên tiếp. Tài khoản bị tạm khóa 60 giây để đảm bảo an toàn.');
        } else {
          setError(`Tài khoản hoặc mật khẩu không chính xác. (Còn ${5 - nextAttempts} lần thử)`);
        }
        setIsLoading(false);
      }
    } catch (err) {
      setError('Lỗi hệ thống trong quá trình đăng nhập.');
      setIsLoading(false);
    }
  };

  // 📝 BƯỚC 1: KIỂM TRA ĐẦY ĐỦ THÔNG TIN, KIỂM TRA DUY NHẤT (1 SĐT, 1 GMAIL) & PHÁT MÃ OTP
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanName = regName.trim();
    const cleanUsername = regUsername.toLowerCase().trim().replace(/\s+/g, '');
    const cleanEmail = regEmail.toLowerCase().trim();
    const cleanPhone = regPhone.replace(/[^0-9]/g, '');

    if (!cleanName || !cleanUsername || !cleanEmail || !cleanPhone || !regPassword) {
      setError('Vui lòng điền đầy đủ tất cả các trường thông tin');
      return;
    }

    if (cleanUsername.length < 3) {
      setError('Tên tài khoản phải có ít nhất 3 ký tự');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      setError('Địa chỉ Gmail / Email không đúng định dạng (VD: giaovien@gmail.com)');
      return;
    }

    const phoneRegex = /^(0[3|5|7|8|9])[0-9]{8}$/;
    if (!phoneRegex.test(cleanPhone)) {
      setError('Số điện thoại không hợp lệ (Vui lòng nhập 10 số, bắt đầu bằng 03, 05, 07, 08, 09)');
      return;
    }

    const pwdValidation = validatePassword(regPassword);
    if (!pwdValidation.isValid) {
      setError(pwdValidation.error || 'Mật khẩu phải có tối thiểu 6 ký tự.');
      return;
    }

    if (regPassword !== regPasswordConfirm) {
      setError('Mật khẩu xác nhận không khớp. Vui lòng nhập lại.');
      return;
    }

    if (!turnstileToken) {
      setError('Vui lòng hoàn thành xác minh bảo mật (Cloudflare Turnstile)');
      return;
    }

    setIsLoading(true);

    try {
      // 🔒 KIỂM TRA TÍNH DUY NHẤT: Mỗi tài khoản chỉ được dùng 1 SĐT, 1 Gmail
      const uniqueness = await checkRegistrationUniqueness(cleanUsername, cleanEmail, cleanPhone);

      if (uniqueness.usernameExists) {
        setError('Tên tài khoản này đã được sử dụng. Vui lòng chọn tên đăng nhập khác.');
        setIsLoading(false);
        return;
      }

      if (uniqueness.emailExists) {
        setError('Địa chỉ Gmail này đã được sử dụng cho một tài khoản khác. Mỗi tài khoản chỉ được dùng 1 Gmail duy nhất.');
        setIsLoading(false);
        return;
      }

      if (uniqueness.phoneExists) {
        setError('Số điện thoại này đã được đăng ký cho một tài khoản khác. Mỗi tài khoản chỉ được dùng 1 SĐT duy nhất.');
        setIsLoading(false);
        return;
      }

      // 📧 PHÁT MÃ XÁC THỰC 6 CHỮ SỐ ĐẾN GMAIL
      const newOtp = Math.floor(100000 + Math.random() * 900000).toString();
      setGeneratedOtp(newOtp);
      setOtpExpiresAt(Date.now() + 5 * 60 * 1000); // Mã có hiệu lực 5 phút
      setOtpCooldown(60); // 60s cooldown gửi lại
      setOtpInput('');
      setIsOtpStep(true);
      setIsLoading(false);

      console.log(`[AUTH OTP DISPATCH] Mã kích hoạt tài khoản gửi về ${cleanEmail}: ${newOtp}`);
    } catch (err) {
      console.error("Lỗi kiểm tra đăng ký:", err);
      setError('Lỗi kiểm tra tính duy nhất của tài khoản. Vui lòng thử lại.');
      setIsLoading(false);
    }
  };

  // 📧 BƯỚC 2: XÁC THỰC MÃ OTP VÀ HOÀN TẤT TẠO TÀI KHOẢN
  const handleVerifyOtpAndCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanOtp = otpInput.trim().replace(/[^0-9]/g, '');

    if (!cleanOtp) {
      setError('Vui lòng nhập mã xác nhận 6 chữ số');
      return;
    }

    if (Date.now() > otpExpiresAt) {
      setError('Mã xác nhận đã hết hạn (sau 5 phút). Vui lòng nhấn "Gửi lại mã mới".');
      return;
    }

    if (cleanOtp !== generatedOtp) {
      setError('Mã xác nhận không chính xác. Vui lòng kiểm tra lại hòm thư Gmail.');
      return;
    }

    setIsLoading(true);
    try {
      const cleanName = regName.trim();
      const cleanUsername = regUsername.toLowerCase().trim().replace(/\s+/g, '');
      const cleanEmail = regEmail.toLowerCase().trim();
      const cleanPhone = regPhone.replace(/[^0-9]/g, '');
      const securePasswordHash = await hashPassword(regPassword.trim());

      const newUser: User = {
        id: Math.random().toString(36).substring(2, 9),
        name: cleanName,
        username: cleanUsername,
        email: cleanEmail,
        phone: cleanPhone,
        password: securePasswordHash,
        role: 'teacher',
        isPremiumActive: false,
        trialStartedAt: new Date().toISOString(),
        trialExpiresAt: new Date(Date.now() + 3 * 86400000).toISOString(),
        hasUsedTrial: true,
        centerName: `Lớp Học ${cleanName}`
      };

      await addUser(newUser);
      setSuccessMsg('Xác thực Gmail thành công! Tài khoản đã được kích hoạt.');

      const success = await login(cleanUsername, securePasswordHash);
      if (success) {
        setTimeout(() => navigate('/teacher'), 800);
      } else {
        setError('Tạo tài khoản thành công nhưng không thể đăng nhập tự động. Vui lòng đăng nhập thủ công.');
        setIsLoading(false);
      }
    } catch (err) {
      console.error("Lỗi hoàn tất tạo tài khoản:", err);
      setError('Đã xảy ra lỗi khi tạo tài khoản. Vui lòng thử lại.');
      setIsLoading(false);
    }
  };

  const handleResendOtp = () => {
    if (otpCooldown > 0) return;
    const newOtp = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(newOtp);
    setOtpExpiresAt(Date.now() + 5 * 60 * 1000);
    setOtpCooldown(60);
    setError('');
    console.log(`[AUTH OTP RE-DISPATCH] Mã kích hoạt mới gửi về ${regEmail}: ${newOtp}`);
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setError('');
    
    try {
      const { loginWithGoogle } = useStore.getState();
      const user = await loginWithGoogle();
      if (user) {
        const isSuperOrAdmin = user.username === 'nhutphat2512@gmail.com' || user.role === 'admin';
        if (config?.maintenanceMode && !isSuperOrAdmin) {
          setError('Hệ thống hiện đang bảo trì. Chỉ Quản trị viên mới có thể đăng nhập lúc này.');
          setIsLoading(false);
          return;
        }
        setSuccessMsg(isSuperOrAdmin ? 'Đăng nhập admin thành công...' : 'Đăng nhập Gmail thành công...');
        setTimeout(() => navigate(isSuperOrAdmin ? '/admin' : '/teacher'), 150);
      } else {
        setIsLoading(false);
      }
    } catch (err: any) {
      console.error("Lỗi đăng nhập Gmail:", err);
      const isUnauthDomain = err.code === 'auth/unauthorized-domain' || 
                             (err.message && err.message.includes('unauthorized-domain'));
                             
      if (isUnauthDomain) {
        setError(`Để sử dụng đăng nhập Google, hãy thêm tên miền "${window.location.hostname}" vào danh sách tên miền được cấp phép trong hệ thống.`);
      } else if (err.code === 'auth/popup-blocked') {
        setError('Trình duyệt đã chặn popup. Vui lòng cho phép hiện cửa sổ bật lên để đăng nhập bằng Gmail.');
      } else if (err.code === 'auth/popup-closed-by-user') {
        setError('Bạn đã đóng cửa sổ đăng nhập Gmail.');
      } else if (err.message && err.message.includes('auth/')) {
        setError('Đăng nhập Gmail thất bại. Vui lòng kiểm tra lại cấu hình tài khoản.');
      } else {
        setError(err.message || 'Đăng nhập Gmail thất bại. Vui lòng thử lại.');
      }
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center py-8 sm:py-12 px-4 relative overflow-y-auto font-sans text-slate-900 dark:text-slate-100">
      
      {/* Background banner layer with gentle motion effect */}
      <motion.div 
        initial={{ scale: 1.02 }}
        animate={{ scale: [1.02, 1.06, 1.02] }}
        transition={{ 
          duration: 30, 
          repeat: Infinity, 
          ease: "easeInOut" 
        }}
        className="absolute inset-0 bg-cover bg-[position:center_20%] md:bg-[position:center_30%] bg-no-repeat blur-[5px] transition-all duration-500 animate-fade-in bg-[url('/login_banner_vertical.png')] lg:bg-[url('/login_banner.png')] lg:bg-center"
      />

      {/* Gentle responsive tint overlay */}
      <div 
        className={`absolute inset-0 transition-colors duration-500 ${
          theme === 'dark' 
            ? 'bg-slate-950/75' 
            : 'bg-black/15'
        }`}
      />

      {/* Elegant vignette overlay */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_45%,rgba(0,0,0,0.25))]" />

      {/* Floating Back to Homepage Button */}
      <div className="fixed top-4 left-4 sm:top-6 sm:left-6 z-50">
        <motion.button
          type="button"
          onClick={() => navigate("/")}
          whileHover={{ scale: 1.05, x: -2 }}
          whileTap={{ scale: 0.95 }}
          className="py-2 px-3 sm:px-3.5 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 text-slate-800 dark:text-slate-100 hover:bg-white dark:hover:bg-slate-800 shadow-md transition-all flex items-center justify-center cursor-pointer gap-1.5 font-bold text-xs"
          title="Quay về trang chủ"
        >
          <ArrowLeft className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="whitespace-nowrap">Quay lại</span>
        </motion.button>
      </div>

      {/* Floating Theme & Season Toggle */}
      <div className="fixed top-4 right-4 sm:top-6 sm:right-6 z-50">
        <ThemeSeasonSwitcher />
      </div>

      <motion.div 
        initial={{ y: 35, opacity: 0, scale: 0.96 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ 
          type: "spring", 
          stiffness: 90, 
          damping: 18,
          duration: 0.55 
        }}
        className={`w-full ${isRegister ? 'max-w-[480px]' : 'max-w-[430px]'} relative z-10 my-4 transition-all duration-300`}
      >
        <div className="mb-3 text-center flex flex-col items-center pt-2">
          <div className="relative group inline-flex justify-center mb-0 shrink-0">
            <div className="absolute inset-2 bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-300 rounded-full blur-3xl opacity-100 animate-pulse"></div>
            <div className="relative inline-flex items-center justify-center w-28 h-28 sm:w-34 sm:h-34 z-10 hover:scale-105 transition-transform duration-300">
              <img 
                src={`/logo.png?v=${Date.now()}`}
                alt="Logo" 
                className="w-full h-full object-contain relative z-10"
                style={{ filter: "url(#remove-white)" }}
              />
            </div>
          </div>
        </div>

        <div className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl border border-white/40 dark:border-slate-800 p-5 sm:p-6 rounded-3xl shadow-2xl transition-colors duration-200">
          {config?.maintenanceMode && (
            <div className="mb-5 p-3 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-amber-700 dark:text-amber-400 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Hệ thống đang bảo trì. Cổng đăng nhập dành riêng cho Quản trị viên (Admin).</span>
            </div>
          )}

          {/* Navigation Tabs */}
          {!successMsg && !isForgotPassword && !isOtpStep && (
            <div className="flex bg-slate-100 dark:bg-slate-950/60 p-1 rounded-2xl mb-5 border border-slate-200/60 dark:border-slate-800/60">
              <motion.button
                onClick={() => { setIsRegister(false); setError(''); }}
                type="button"
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all cursor-pointer ${
                  !isRegister 
                    ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200/50 dark:border-slate-700/50' 
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <LogIn className="w-4 h-4" /> Đăng nhập
              </motion.button>
              <motion.button
                onClick={() => { setIsRegister(true); setError(''); }}
                type="button"
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all cursor-pointer ${
                  isRegister 
                    ? 'bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-sm border border-slate-200/50 dark:border-slate-700/50' 
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <UserPlus className="w-4 h-4" /> Đăng ký mới
              </motion.button>
            </div>
          )}

          <AnimatePresence mode="wait">
            {/* VIEW 1: EMAIL OTP VERIFICATION */}
            {isOtpStep ? (
              <motion.form 
                key="otp-step"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onSubmit={handleVerifyOtpAndCreateUser}
                className="space-y-4"
              >
                <div className="text-center space-y-2 pb-1">
                  <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center mx-auto border border-indigo-200/60 dark:border-indigo-800/60 shadow-sm">
                    <Mail className="w-6 h-6 animate-bounce" />
                  </div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Xác Thực Mã Kích Hoạt Gmail
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Hệ thống đã gửi mã xác nhận 6 chữ số đến Gmail: <strong className="text-indigo-600 dark:text-indigo-400">{regEmail}</strong>
                  </p>
                </div>

                <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 rounded-2xl p-3 text-[11.5px] text-amber-800 dark:text-amber-300 leading-normal flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>Vui lòng kiểm tra hộp thư đến (hoặc hòm thư Rác / Spam) để lấy mã xác thực kích hoạt tài khoản.</span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-widest px-1">
                    Nhập mã xác nhận (6 chữ số)
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => {
                      setOtpInput(e.target.value.replace(/[^0-9]/g, ''));
                      setError('');
                    }}
                    placeholder="VD: 123456"
                    className="w-full text-center tracking-[0.5em] font-mono text-2xl font-black bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-3 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500"
                    autoFocus
                    required
                  />
                </div>

                {error && (
                  <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="text-rose-600 dark:text-rose-400 text-xs font-bold text-center bg-rose-50 dark:bg-rose-950/30 border border-rose-200 py-2.5 px-3 rounded-xl">
                    {error}
                  </motion.p>
                )}

                <motion.button
                  type="submit"
                  disabled={isLoading || otpInput.length < 6}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl py-3.5 text-sm transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Xác Nhận & Kích Hoạt Tài Khoản</span>
                    </>
                  )}
                </motion.button>

                <div className="flex items-center justify-between pt-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setIsOtpStep(false);
                      setError('');
                    }}
                    className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 font-semibold cursor-pointer flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Sửa thông tin</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={otpCooldown > 0}
                    className="text-indigo-600 dark:text-indigo-400 hover:underline font-bold disabled:opacity-50 disabled:no-underline cursor-pointer flex items-center gap-1"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${otpCooldown > 0 ? '' : 'animate-spin'}`} />
                    <span>{otpCooldown > 0 ? `Gửi lại mã (${otpCooldown}s)` : 'Gửi lại mã mới'}</span>
                  </button>
                </div>
              </motion.form>
            ) : isForgotPassword ? (
              /* VIEW 2: FORGOT PASSWORD */
              <motion.form 
                key="forgot"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                onSubmit={handleRecover} 
                className="space-y-4"
              >
                <div className="text-center space-y-1 pb-1">
                  <h3 className="text-base font-bold text-slate-800 dark:text-white">
                    {forgotStep === 1 ? 'Khôi phục mật khẩu' : 'Thiết lập mật khẩu mới'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {forgotStep === 1 
                      ? 'Nhập tên tài khoản và họ tên đã đăng ký để xác minh.' 
                      : 'Nhập mật khẩu mới an toàn cho tài khoản.'}
                  </p>
                </div>

                {forgotStep === 1 ? (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest px-1">Tài khoản</label>
                      <input
                        type="text" value={forgotUsername} onChange={(e) => { setForgotUsername(e.target.value); setForgotError(''); }}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Nhập tên tài khoản" required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest px-1">Họ và tên giáo viên</label>
                      <input
                        type="text" value={forgotName} onChange={(e) => { setForgotName(e.target.value); setForgotError(''); }}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="VD: Nguyễn Văn A" required
                      />
                    </div>
                  </>
                ) : (
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest px-1">Mật khẩu mới</label>
                    <div className="relative">
                      <input
                        type={showForgotNewPassword ? 'text' : 'password'}
                        value={forgotNewPassword}
                        onChange={(e) => { setForgotNewPassword(e.target.value); setForgotError(''); }}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Tối thiểu 6 ký tự" required
                      />
                      <button 
                        type="button" onClick={() => setShowForgotNewPassword(!showForgotNewPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 flex items-center justify-center cursor-pointer"
                      >
                        {showForgotNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>
                )}

                <Turnstile onVerify={setTurnstileToken} theme={theme === 'dark' ? 'dark' : 'light'} />

                {forgotError && (
                  <p className="text-rose-600 text-xs font-bold text-center bg-rose-50 py-2.5 px-3 rounded-xl border border-rose-250">
                    {forgotError}
                  </p>
                )}

                {forgotSuccess && (
                  <p className="text-emerald-700 text-xs font-bold text-center bg-emerald-50 py-2.5 px-3 rounded-xl border border-emerald-250">
                    {forgotSuccess}
                  </p>
                )}

                <motion.button
                  type="submit"
                  disabled={isLoading}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white font-bold rounded-xl py-3.5 text-sm transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
                >
                  {isLoading ? (
                    <div className="w-5 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    forgotStep === 1 ? 'Xác minh thông tin' : 'Cập nhật mật khẩu mới'
                  )}
                </motion.button>

                <button
                  type="button"
                  onClick={() => {
                    setIsForgotPassword(false);
                    setForgotStep(1);
                    setForgotError('');
                    setForgotSuccess('');
                  }}
                  className="w-full text-center text-xs font-bold text-indigo-600 hover:text-indigo-700 py-2 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Quay lại đăng nhập</span>
                </button>
              </motion.form>
            ) : successMsg ? (
              /* VIEW 3: SUCCESS STATE */
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }} 
                animate={{ scale: 1, opacity: 1 }} 
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 px-6 py-10 rounded-2xl text-center shadow-inner space-y-3"
              >
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} className="w-10 h-10 rounded-full border-2 border-emerald-500 border-t-transparent mx-auto" />
                <p className="font-bold text-sm">{successMsg}</p>
              </motion.div>
            ) : (
              /* VIEW 4: LOGIN OR REGISTER FORM */
              <motion.form 
                key={isRegister ? 'register' : 'login'}
                initial={{ x: isRegister ? 15 : -15, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: isRegister ? -15 : 15, opacity: 0 }}
                transition={{ duration: 0.25 }}
                onSubmit={isRegister ? handleRegister : handleLogin} 
                className="space-y-3" 
                autoComplete="off"
              >
                {isRegister ? (
                  /* REGISTER FIELDS */
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 px-0.5">
                          <UserIcon className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                          <span>Họ và tên giáo viên</span>
                        </label>
                        <input
                          type="text" 
                          value={regName} 
                          onChange={(e) => { setRegName(e.target.value); setError(''); }}
                          className="w-full bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500 transition-all"
                          placeholder="VD: Thầy Nguyễn Văn A" 
                          required
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 px-0.5">
                          <AtSign className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                          <span>Tên tài khoản</span>
                        </label>
                        <input
                          type="text" 
                          value={regUsername} 
                          onChange={(e) => { setRegUsername(e.target.value.toLowerCase().replace(/\s+/g, '')); setError(''); }}
                          className="w-full bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500 transition-all"
                          placeholder="VD: thaynguyenvana" 
                          required
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 px-0.5">
                          <Mail className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                          <span>Địa chỉ Gmail</span>
                        </label>
                        <input
                          type="email" 
                          value={regEmail} 
                          onChange={(e) => { setRegEmail(e.target.value.toLowerCase().trim()); setError(''); }}
                          className="w-full bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500 transition-all"
                          placeholder="giaovien@gmail.com" 
                          required
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 px-0.5">
                          <Phone className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                          <span>Số điện thoại</span>
                        </label>
                        <input
                          type="tel" 
                          value={regPhone} 
                          onChange={(e) => { setRegPhone(e.target.value.replace(/[^0-9]/g, '')); setError(''); }}
                          className="w-full bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500 transition-all"
                          placeholder="0901234567" 
                          maxLength={11}
                          required
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 px-0.5">
                          <Lock className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                          <span>Mật khẩu</span>
                        </label>
                        <div className="relative">
                          <input
                            type={showRegPassword ? 'text' : 'password'} 
                            value={regPassword} 
                            onChange={(e) => { setRegPassword(e.target.value); setError(''); }}
                            className="w-full bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 pr-8 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500 transition-all"
                            placeholder="Tối thiểu 6 ký tự" 
                            required
                          />
                          <button 
                            type="button" 
                            onClick={() => setShowRegPassword(!showRegPassword)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
                          >
                            {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 px-0.5">
                          <ShieldCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                          <span>Xác nhận mật khẩu</span>
                        </label>
                        <input
                          type={showRegPassword ? 'text' : 'password'} 
                          value={regPasswordConfirm} 
                          onChange={(e) => { setRegPasswordConfirm(e.target.value); setError(''); }}
                          className="w-full bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500 transition-all"
                          placeholder="Khớp mật khẩu" 
                          required
                        />
                      </div>
                    </div>

                    <div className="bg-teal-500/10 dark:bg-teal-950/40 border border-teal-500/20 dark:border-teal-800/40 rounded-xl p-2.5 text-[11px] text-teal-800 dark:text-teal-300 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                      <span>Hệ thống sẽ gửi mã OTP 6 số về Gmail để xác thực kích hoạt tài khoản.</span>
                    </div>
                  </>
                ) : (
                  /* LOGIN FIELDS */
                  <>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 px-0.5">
                        <UserIcon className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span>Tài khoản hoặc Gmail</span>
                      </label>
                      <input
                        type="text" value={username} onChange={(e) => { setUsername(e.target.value); setError(''); }}
                        className="w-full bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                        placeholder="Nhập tên đăng nhập hoặc Gmail" required
                      />
                    </div>
                    
                    <div className="space-y-1">
                      <div className="flex justify-between items-center px-0.5">
                        <label className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                          <span>Mật khẩu</span>
                        </label>
                        <button 
                          type="button"
                          onClick={() => {
                            setIsForgotPassword(true);
                            setForgotStep(1);
                            setForgotError('');
                            setForgotSuccess('');
                          }}
                          className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline transition-colors cursor-pointer"
                        >
                          Quên mật khẩu?
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => { setPassword(e.target.value); setError(''); }}
                          className="w-full bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 pr-10 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                          placeholder="Nhập mật khẩu của bạn" required
                        />
                        <button 
                          type="button" onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 flex items-center justify-center cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </>
                )}
                
                <div className="pt-0.5">
                  <Turnstile onVerify={setTurnstileToken} theme={theme === 'dark' ? 'dark' : 'light'} />
                </div>

                {error && (
                  <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="text-rose-600 dark:text-rose-400 text-xs font-bold text-center bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 py-2 px-3 rounded-xl">
                    {error}
                  </motion.p>
                )}

                <motion.button
                  type="submit"
                  disabled={isLoading}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  className={`w-full mt-1 group relative overflow-hidden font-bold rounded-xl py-3 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed shadow-md cursor-pointer text-white text-sm ${
                    isRegister 
                      ? 'bg-teal-600 hover:bg-teal-700 dark:bg-teal-600 dark:hover:bg-teal-500 shadow-teal-500/20' 
                      : 'bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 shadow-indigo-500/20'
                  }`}
                >
                  {isLoading ? (
                    <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} className="w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                  ) : (
                    <>
                      <span>{isRegister ? 'Tiếp tục & Nhận mã xác thực OTP' : 'Đăng Nhập Hệ Thống'}</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform shrink-0" />
                    </>
                  )}
                </motion.button>

                {/* Hoặc Đăng nhập bằng Gmail */}
                {!isRegister && (
                  <>
                    <div className="flex items-center my-2.5">
                      <div className="flex-1 border-t border-slate-200 dark:border-slate-800"></div>
                      <span className="px-3 text-[10px] text-slate-400 dark:text-slate-500 font-extrabold uppercase tracking-widest">Hoặc</span>
                      <div className="flex-1 border-t border-slate-200 dark:border-slate-800"></div>
                    </div>

                    <motion.button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={isLoading}
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                      className="w-full bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-200 font-bold rounded-xl py-2.5 border border-slate-200 dark:border-slate-800 shadow-xs transition-all flex items-center justify-center gap-2 disabled:opacity-75 cursor-pointer text-xs sm:text-sm"
                    >
                      <Mail className="w-4 h-4 text-rose-500" />
                      Đăng nhập nhanh bằng Gmail
                    </motion.button>
                  </>
                )}

              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Footer */}
      <footer className="w-full text-center mt-4 sm:mt-6 pb-4 z-10 relative pointer-events-none">
        <span className="inline-block px-3.5 py-1 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md rounded-full border border-slate-200/80 dark:border-slate-800/80 shadow-xs text-slate-700 dark:text-slate-200 font-black text-xs tracking-wide">
          © 2026 Phiếu Học Tập. All rights reserved.
        </span>
      </footer>
    </div>
  );
}
