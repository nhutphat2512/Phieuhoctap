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
  const [regRole, setRegRole] = useState<'teacher' | 'parent'>('teacher');
  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPasswordConfirm, setRegPasswordConfirm] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Read URL query params
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('role') === 'parent') {
      setRegRole('parent');
    }
  }, [location.search]);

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

  // Reset verification token on form transition
  useEffect(() => {
    setTurnstileToken(null);
    setError('');
    setForgotError('');
  }, [isRegister, isForgotPassword]);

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
        setForgotError('Vui lòng nhập đầy đủ tài khoản và họ tên hiển thị.');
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
          setForgotError('Họ tên hiển thị không chính xác so với tài khoản đã đăng ký.');
          setIsLoading(false);
          return;
        }

        setForgotStep(2);
        setForgotSuccess('Xác minh chính xác! Hãy nhập mật khẩu mới của bạn bên dưới.');
      } catch (err) {
        console.error("Lỗi xác minh tài khoản quên mật khẩu:", err);
        setForgotError('Đã xảy ra lỗi kết nối với máy chủ. Vui lòng thử lại.');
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
        
        await updateUser({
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
        const isParent = user?.role === 'parent';
        if (config?.maintenanceMode && !isSuperOrAdmin) {
          setError('Hệ thống hiện đang bảo trì. Chỉ Quản trị viên mới có thể đăng nhập lúc này.');
          setIsLoading(false);
          return;
        }
        setSuccessMsg(
          isSuperOrAdmin 
            ? 'Đăng nhập Admin thành công...' 
            : isParent 
            ? 'Đăng nhập Cổng Phụ Huynh thành công...' 
            : 'Đăng nhập Giáo viên thành công...'
        );
        const destination = isSuperOrAdmin ? '/admin' : isParent ? '/parent' : '/teacher';
        navigate(destination, { replace: true });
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

  // 📝 ĐĂNG KÝ TÀI KHOẢN TRỰC TIẾP (1 GMAIL DUY NHẤT)
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanName = regName.trim();
    const cleanUsername = regUsername.toLowerCase().trim().replace(/\s+/g, '');
    const cleanEmail = regEmail.toLowerCase().trim();

    if (!cleanName || !cleanUsername || !cleanEmail || !regPassword) {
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

    const pwdValidation = validatePassword(regPassword);
    if (!pwdValidation.isValid) {
      setError(pwdValidation.error || 'Mật khẩu phải có tối thiểu 8 ký tự.');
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
      // 🔒 KIỂM TRA TÍNH DUY NHẤT: Mỗi tài khoản chỉ được dùng 1 Gmail
      const uniqueness = await checkRegistrationUniqueness(cleanUsername, cleanEmail);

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

      const securePasswordHash = await hashPassword(regPassword.trim());

      const newUser: User = {
        id: Math.random().toString(36).substring(2, 9),
        name: cleanName,
        username: cleanUsername,
        email: cleanEmail,
        phone: '',
        password: securePasswordHash,
        role: regRole,
        isPremiumActive: regRole === 'parent' ? true : false,
        trialStartedAt: '',
        trialExpiresAt: '',
        hasUsedTrial: false,
        centerName: regRole === 'parent' ? `Gia Đình ${cleanName}` : `Lớp Học ${cleanName}`
      };

      await addUser(newUser);
      setSuccessMsg('Đăng ký tài khoản thành công! Đang chuyển hướng...');

      const success = await login(cleanUsername, securePasswordHash);
      if (success) {
        navigate(regRole === 'parent' ? '/parent' : '/teacher', { replace: true });
      } else {
        setError('Tạo tài khoản thành công! Vui lòng chuyển sang tab Đăng Nhập để tiếp tục.');
        setIsLoading(false);
      }
    } catch (err) {
      console.error("Lỗi đăng ký tài khoản:", err);
      setError('Đã xảy ra lỗi khi tạo tài khoản. Vui lòng thử lại.');
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setError('');
    
    try {
      const { loginWithGoogle } = useStore.getState();
      const user = await loginWithGoogle();
      if (user) {
        const isSuperOrAdmin = user.username === 'nhutphat2512@gmail.com' || user.role === 'admin';
        const isParent = user.role === 'parent';
        if (config?.maintenanceMode && !isSuperOrAdmin) {
          setError('Hệ thống hiện đang bảo trì. Chỉ Quản trị viên mới có thể đăng nhập lúc này.');
          setIsLoading(false);
          return;
        }
        setSuccessMsg(isSuperOrAdmin ? 'Đăng nhập admin thành công...' : isParent ? 'Đăng nhập Phụ Huynh thành công...' : 'Đăng nhập Gmail thành công...');
        navigate(isSuperOrAdmin ? '/admin' : isParent ? '/parent' : '/teacher', { replace: true });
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
    <div className="min-h-screen flex flex-col justify-between py-3 sm:py-6 px-3 sm:px-6 relative overflow-y-auto font-sans text-slate-900 dark:text-slate-100">
      
      {/* Background banner layer with clean, crisp, static rendering */}
      <div 
        className="absolute inset-0 bg-cover bg-[position:center_20%] md:bg-[position:center_30%] bg-no-repeat blur-[3px] bg-[url('/login_banner_vertical.png')] lg:bg-[url('/login_banner.png')] lg:bg-center pointer-events-none"
      />

      {/* Gentle responsive tint overlay */}
      <div 
        className={`absolute inset-0 pointer-events-none transition-colors duration-300 ${
          theme === 'dark' 
            ? 'bg-slate-950/80' 
            : 'bg-slate-900/35'
        }`}
      />

      {/* Elegant vignette overlay */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_45%,rgba(0,0,0,0.3))]" />

      {/* Top Header Navigation Bar (Back Button + Theme & Season Toggle) */}
      <header className="w-full max-w-7xl mx-auto flex items-center justify-between z-30 relative shrink-0 pt-1 pb-2">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="py-2 px-3 sm:px-3.5 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 text-slate-800 dark:text-slate-100 hover:bg-white dark:hover:bg-slate-800 shadow-md active:scale-95 transition-all flex items-center justify-center cursor-pointer gap-1.5 font-bold text-xs"
          title="Quay về trang chủ"
        >
          <ArrowLeft className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="whitespace-nowrap">Quay lại</span>
        </button>

        <div>
          <ThemeSeasonSwitcher />
        </div>
      </header>

      {/* Main Authentication Card */}
      <main className="w-full max-w-[450px] mx-auto relative z-10 my-auto py-2">
        {/* Brand Header */}
        <div className="mb-4 text-center flex flex-col items-center pt-2">
          {/* Logo with Vibrant Radiant Glow */}
          <div className="relative group inline-flex justify-center mb-2 shrink-0">
            {/* Luminous Multilayer Glow */}
            <div className="absolute -inset-3 bg-gradient-to-r from-teal-300 via-cyan-300 to-indigo-400 dark:from-teal-400 dark:via-cyan-400 dark:to-indigo-500 rounded-full blur-2xl opacity-90 animate-pulse pointer-events-none"></div>
            <div className="absolute -inset-1 bg-white/40 dark:bg-teal-400/20 rounded-full blur-md pointer-events-none"></div>
            
            {/* Bright Crystal Glass Container for Maximum Clarity */}
            <div className="relative inline-flex items-center justify-center w-24 h-24 sm:w-28 sm:h-28 z-10 p-2.5 sm:p-3 rounded-3xl bg-white/95 dark:bg-slate-900/90 border border-white/80 dark:border-teal-400/40 shadow-2xl shadow-teal-500/30 ring-4 ring-teal-400/30 hover:scale-105 transition-all duration-300 backdrop-blur-md">
              <img 
                src="/logo.png" 
                alt="Logo" 
                className="w-full h-full object-contain relative z-10 filter brightness-105 contrast-105 drop-shadow-[0_2px_8px_rgba(0,0,0,0.15)]"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>

          {/* Glowing Title & Radiant Tagline */}
          <div className="flex flex-col items-center">
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-wider uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] [text-shadow:_0_2px_12px_rgba(0,0,0,0.95),_0_0_25px_rgba(45,212,191,0.6)]">
              PHIẾU HỌC TẬP
            </h1>
            <p className="text-[11px] sm:text-xs font-bold text-emerald-100 mt-1.5 px-4 py-1 rounded-full bg-slate-950/70 backdrop-blur-md border border-emerald-500/30 shadow-lg shadow-black/40">
              Hệ thống tạo & chấm phiếu học tập trực tuyến
            </p>
          </div>
        </div>

        {/* Card Box */}
        <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 rounded-3xl shadow-xl transition-colors duration-200">
          {config?.maintenanceMode && (
            <div className="mb-4 p-3 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-amber-700 dark:text-amber-400 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Hệ thống đang bảo trì. Cổng đăng nhập dành riêng cho Quản trị viên (Admin).</span>
            </div>
          )}

          {/* Navigation Tabs */}
          {!successMsg && !isForgotPassword && (
            <div className="grid grid-cols-2 bg-slate-100 dark:bg-slate-950/70 p-1 rounded-2xl mb-5 border border-slate-200/60 dark:border-slate-800/60">
              <button
                onClick={() => { setIsRegister(false); setError(''); }}
                type="button"
                className={`flex items-center justify-center gap-2 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all cursor-pointer ${
                  !isRegister 
                    ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200/50 dark:border-slate-700/50' 
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span>Đăng nhập</span>
              </button>
              <button
                onClick={() => { setIsRegister(true); setError(''); }}
                type="button"
                className={`flex items-center justify-center gap-2 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all cursor-pointer ${
                  isRegister 
                    ? 'bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-sm border border-slate-200/50 dark:border-slate-700/50' 
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                <span>Đăng ký mới</span>
              </button>
            </div>
          )}

          <AnimatePresence mode="wait">
            {isForgotPassword ? (
              /* VIEW 2: FORGOT PASSWORD */
              <motion.form 
                key="forgot"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                onSubmit={handleRecover} 
                className="space-y-3.5"
              >
                <div className="text-center space-y-1 pb-1">
                  <h3 className="text-base font-bold text-slate-800 dark:text-white flex items-center justify-center gap-2">
                    <KeyRound className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                    <span>{forgotStep === 1 ? 'Khôi phục mật khẩu tài khoản' : 'Thiết lập mật khẩu mới'}</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {forgotStep === 1 
                      ? 'Nhập tên tài khoản và họ tên giáo viên đã đăng ký để xác minh.' 
                      : 'Nhập mật khẩu mới an toàn cho tài khoản.'}
                  </p>
                </div>

                {forgotStep === 1 ? (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 px-0.5">
                        <AtSign className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span>Tên đăng nhập</span>
                      </label>
                      <input
                        type="text" 
                        value={forgotUsername} 
                        onChange={(e) => { setForgotUsername(e.target.value); setForgotError(''); }}
                        className="w-full bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
                        placeholder="VD: thaynguyenvana" 
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 px-0.5">
                        <UserIcon className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span>Họ và tên giáo viên</span>
                      </label>
                      <input
                        type="text" 
                        value={forgotName} 
                        onChange={(e) => { setForgotName(e.target.value); setForgotError(''); }}
                        className="w-full bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
                        placeholder="Nhập họ tên chính xác khi đăng ký" 
                        required
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 px-0.5">
                      <Lock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      <span>Mật khẩu mới</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showForgotNewPassword ? 'text' : 'password'}
                        value={forgotNewPassword}
                        onChange={(e) => { setForgotNewPassword(e.target.value); setForgotError(''); }}
                        className="w-full bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 pr-10 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
                        placeholder="Tối thiểu 8 ký tự" required
                      />
                      <button 
                        type="button" onClick={() => setShowForgotNewPassword(!showForgotNewPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 flex items-center justify-center cursor-pointer"
                      >
                        {showForgotNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                <div className="pt-1 flex justify-center">
                  <Turnstile onVerify={setTurnstileToken} theme={theme === 'dark' ? 'dark' : 'light'} />
                </div>

                {forgotError && (
                  <p className="text-rose-600 dark:text-rose-400 text-xs font-bold text-center bg-rose-50 dark:bg-rose-950/20 py-2.5 px-3 rounded-xl border border-rose-200 dark:border-rose-900/40">
                    {forgotError}
                  </p>
                )}

                {forgotSuccess && (
                  <p className="text-emerald-700 dark:text-emerald-300 text-xs font-bold text-center bg-emerald-50 dark:bg-emerald-950/20 py-2.5 px-3 rounded-xl border border-emerald-200 dark:border-emerald-900/40">
                    {forgotSuccess}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white font-bold rounded-xl py-3 text-sm transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-60 active:scale-[0.99]"
                >
                  {isLoading ? (
                    <div className="w-5 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    forgotStep === 1 ? 'Xác thực tài khoản' : 'Cập nhật mật khẩu mới'
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsForgotPassword(false);
                    setForgotStep(1);
                    setForgotError('');
                    setForgotSuccess('');
                  }}
                  className="w-full text-center text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline py-1.5 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Quay lại đăng nhập</span>
                </button>
              </motion.form>
            ) : successMsg ? (
              /* VIEW 3: SUCCESS STATE */
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }} 
                animate={{ scale: 1, opacity: 1 }} 
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 px-6 py-10 rounded-2xl text-center shadow-inner space-y-3"
              >
                <div className="w-10 h-10 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin mx-auto" />
                <p className="font-bold text-sm">{successMsg}</p>
              </motion.div>
            ) : (
              /* VIEW 4: LOGIN OR REGISTER FORM */
              <motion.form 
                key={isRegister ? 'register' : 'login'}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                onSubmit={isRegister ? handleRegister : handleLogin} 
                className="space-y-3.5" 
                autoComplete="off"
              >
                {isRegister ? (
                  /* REGISTER FIELDS */
                  <div className="space-y-3">
                    {/* Role Selection Toggle */}
                    <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setRegRole('teacher')}
                        className={`py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                          regRole === 'teacher'
                            ? 'bg-white dark:bg-slate-700 text-teal-600 dark:text-teal-300 shadow-xs'
                            : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                        }`}
                      >
                        Tôi là Giáo Viên / Gia Sư
                      </button>
                      <button
                        type="button"
                        onClick={() => setRegRole('parent')}
                        className={`py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                          regRole === 'parent'
                            ? 'bg-white dark:bg-slate-700 text-rose-500 dark:text-rose-400 shadow-xs'
                            : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                        }`}
                      >
                        Tôi là Phụ Huynh
                      </button>
                    </div>

                    {/* Họ và tên */}
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 px-0.5">
                        <UserIcon className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                        <span>{regRole === 'parent' ? 'Họ và tên phụ huynh' : 'Họ và tên giáo viên'}</span>
                      </label>
                      <input
                        type="text" 
                        value={regName} 
                        onChange={(e) => { setRegName(e.target.value); setError(''); }}
                        className="w-full bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500 transition-all"
                        placeholder={regRole === 'parent' ? 'VD: Chị Mai Lan' : 'VD: Thầy Nguyễn Văn A'} 
                        required
                      />
                    </div>

                    {/* Tên tài khoản */}
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 px-0.5">
                        <AtSign className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                        <span>Tên tài khoản (viết liền, không dấu)</span>
                      </label>
                      <input
                        type="text" 
                        value={regUsername} 
                        onChange={(e) => { setRegUsername(e.target.value.toLowerCase().replace(/\s+/g, '')); setError(''); }}
                        className="w-full bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500 transition-all"
                        placeholder="VD: thaynguyenvana" 
                        required
                      />
                    </div>

                    {/* Địa chỉ Gmail */}
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 px-0.5">
                        <Mail className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                        <span>Địa chỉ Gmail</span>
                      </label>
                      <input
                        type="email" 
                        value={regEmail} 
                        onChange={(e) => { setRegEmail(e.target.value.toLowerCase().trim()); setError(''); }}
                        className="w-full bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500 transition-all"
                        placeholder="VD: giaovien@gmail.com" 
                        required
                      />
                    </div>

                    {/* Mật khẩu & Xác nhận mật khẩu - 2 Cột Cân Đối */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 px-0.5">
                          <Lock className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                          <span>Mật khẩu</span>
                        </label>
                        <div className="relative">
                          <input
                            type={showRegPassword ? 'text' : 'password'} 
                            value={regPassword} 
                            onChange={(e) => { setRegPassword(e.target.value); setError(''); }}
                            className="w-full bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 pr-9 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500 transition-all"
                            placeholder="Tối thiểu 8 ký tự" 
                            required
                          />
                          <button 
                            type="button" 
                            onClick={() => setShowRegPassword(!showRegPassword)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
                          >
                            {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 px-0.5">
                          <ShieldCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                          <span>Xác nhận mật khẩu</span>
                        </label>
                        <input
                          type={showRegPassword ? 'text' : 'password'} 
                          value={regPasswordConfirm} 
                          onChange={(e) => { setRegPasswordConfirm(e.target.value); setError(''); }}
                          className="w-full bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500 transition-all"
                          placeholder="Nhập lại mật khẩu" 
                          required
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  /* LOGIN FIELDS */
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 px-0.5">
                        <UserIcon className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span>Tài khoản hoặc Gmail</span>
                      </label>
                      <input
                        type="text" 
                        value={username} 
                        onChange={(e) => { setUsername(e.target.value); setError(''); }}
                        className="w-full bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                        placeholder="Nhập tên đăng nhập hoặc Gmail" 
                        required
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
                          type={showPassword ? 'text' : 'password'} 
                          value={password} 
                          onChange={(e) => { setPassword(e.target.value); setError(''); }}
                          className="w-full bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 pr-10 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                          placeholder="Nhập mật khẩu của bạn" 
                          required
                        />
                        <button 
                          type="button" 
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 flex items-center justify-center cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
                
                <div className="pt-1 flex justify-center">
                  <Turnstile onVerify={setTurnstileToken} theme={theme === 'dark' ? 'dark' : 'light'} />
                </div>

                {error && (
                  <p className="text-rose-600 dark:text-rose-400 text-xs font-bold text-center bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 py-2.5 px-3 rounded-xl">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className={`w-full mt-1 font-bold rounded-xl py-3 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed shadow-md cursor-pointer text-white text-sm active:scale-[0.99] animate-subtle-pulse ${
                    isRegister 
                      ? 'bg-teal-600 hover:bg-teal-700 dark:bg-teal-600 dark:hover:bg-teal-500 shadow-teal-500/20 btn-pulse-emerald' 
                      : 'bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 shadow-indigo-500/20 btn-pulse-indigo'
                  }`}
                >
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>{isRegister ? 'Đăng Ký Tài Khoản' : 'Đăng Nhập Hệ Thống'}</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </>
                  )}
                </button>

                {/* Hoặc Đăng nhập bằng Gmail */}
                {!isRegister && (
                  <>
                    <div className="flex items-center my-3">
                      <div className="flex-1 border-t border-slate-200 dark:border-slate-800"></div>
                      <span className="px-3 text-[10px] text-slate-400 dark:text-slate-500 font-extrabold uppercase tracking-widest">Hoặc</span>
                      <div className="flex-1 border-t border-slate-200 dark:border-slate-800"></div>
                    </div>

                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={isLoading}
                      className="w-full bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-200 font-bold rounded-xl py-2.5 border border-slate-200 dark:border-slate-800 shadow-xs transition-all flex items-center justify-center gap-2 disabled:opacity-75 cursor-pointer text-xs sm:text-sm active:scale-[0.99]"
                    >
                      <Mail className="w-4 h-4 text-rose-500" />
                      <span>Đăng nhập nhanh bằng Gmail</span>
                    </button>
                  </>
                )}

              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full text-center mt-4 sm:mt-6 pb-4 z-10 relative pointer-events-none">
        <span className="inline-block px-3.5 py-1 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md rounded-full border border-slate-200/80 dark:border-slate-800/80 shadow-xs text-slate-700 dark:text-slate-200 font-black text-xs tracking-wide">
          © 2026 Phiếu Học Tập. All rights reserved.
        </span>
      </footer>
    </div>
  );
}
