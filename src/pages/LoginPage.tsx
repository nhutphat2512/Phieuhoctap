import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore, User } from '../store';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Eye, EyeOff, UserPlus, LogIn, ArrowRight, Sun, Moon } from 'lucide-react';

// 🎨 HÀM BĂM MẬT KHẨU BẢO MẬT (SHA-256): Mã hóa một chiều chống f12 đọc trộm mật khẩu thô
const hashPassword = async (password: string): Promise<string> => {
  if (!password) return '';
  const msgBuffer = new TextEncoder().encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  
  // Login form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  // Register form state
  const [regName, setRegName] = useState('');
  const [regClassName, setRegClassName] = useState('');
  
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
  
  const { login, addUser, users, theme, toggleTheme } = useStore();
  const navigate = useNavigate();

  const handleRecover = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    setForgotSuccess('');

    if (forgotStep === 1) {
      if (!forgotUsername.trim() || !forgotName.trim()) {
        setForgotError('Vui lòng nhập đầy đủ tài khoản và tên hiển thị.');
        return;
      }
      const foundUser = users.find(u => u.username.toLowerCase() === forgotUsername.trim().toLowerCase());
      if (!foundUser) {
        setForgotError('Không tìm thấy tài khoản trong hệ thống.');
        return;
      }

      const cleanDbName = foundUser.name.trim().toLowerCase().replace(/\s+/g, '');
      const cleanInputName = forgotName.trim().toLowerCase().replace(/\s+/g, '');
      if (cleanDbName !== cleanInputName) {
        setForgotError('Tên hiển thị không chính xác so với tài khoản đã đăng ký.');
        return;
      }

      setForgotStep(2);
      setForgotSuccess('Xác minh chính xác! Hãy nhập mật khẩu mới của bạn bên dưới.');
    } {
      if (!forgotNewPassword.trim() || forgotNewPassword.length < 4) {
        setForgotError('Mật khẩu mới phải có tối thiểu 4 ký tự.');
        return;
      }
      const foundUser = users.find(u => u.username.toLowerCase() === forgotUsername.trim().toLowerCase());
      if (!foundUser) {
        setForgotError('Đã xảy ra lỗi hệ thống, vui lòng thử lại.');
        return;
      }

      setIsLoading(true);
      // 🌟 ĐÃ FIX: Chuyển callback thành async để thực hiện băm mật khẩu mới khi khôi phục
      setTimeout(async () => {
        const hashedPassword = await hashPassword(forgotNewPassword.trim());
        const { updateUser } = useStore.getState();
        updateUser({
          ...foundUser,
          password: hashedPassword
        });
        setIsLoading(false);
        setForgotSuccess('Khôi phục mật khẩu thành công! Hãy đăng nhập lại bằng mật khẩu mới.');
        setTimeout(() => {
          setIsForgotPassword(false);
          setForgotStep(1);
          setForgotUsername('');
          setForgotName('');
          setForgotNewPassword('');
          setForgotSuccess('');
        }, 2200);
      }, 800);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Vui lòng nhập đầy đủ tài khoản và mật khẩu');
      return;
    }

    setIsLoading(true);
    setError('');

    // 🌟 ĐÃ FIX: Chuyển callback thành async để băm mật khẩu đầu vào trước khi gọi hàm login đối chiếu
    setTimeout(async () => {
      const inputPasswordHash = await hashPassword(password.trim());
      const success = login(username.trim(), inputPasswordHash);
      if (success) {
        const user = useStore.getState().currentUser;
        setSuccessMsg(user?.role === 'admin' ? 'Đăng nhập Admin thành công...' : 'Đăng nhập Giáo viên thành công...');
        setTimeout(() => navigate(user?.role === 'admin' ? '/admin' : '/teacher'), 800);
      } else {
        setError('Tài khoản hoặc mật khẩu không chính xác');
        setIsLoading(false);
      }
    }, 600);
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName || !regClassName || !username || !password) {
      setError('Vui lòng nhập đầy đủ thông tin');
      return;
    }
    
    if (users.find(u => u.username === username)) {
      setError('Tài khoản đã tồn tại, vui lòng chọn tên khác');
      return;
    }

    setIsLoading(true);
    setError('');

    // 🌟 ĐÃ FIX: Chuyển callback thành async để mã hóa mật khẩu đăng ký tự do ban đầu trước khi lưu
    setTimeout(async () => {
      const securePasswordHash = await hashPassword(password.trim());
      const newUser: User = {
        id: Math.random().toString(36).substring(2, 9),
        name: regName,
        className: regClassName,
        username,
        password: securePasswordHash,
        role: 'teacher'
      };

      addUser(newUser);
      setSuccessMsg('Tạo tài khoản thành công! Đang chuyển hướng...');
      
      setTimeout(() => {
        login(username, securePasswordHash);
        navigate('/teacher');
      }, 1000);
    }, 800);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-transparent transition-colors duration-300 relative overflow-hidden font-sans text-slate-900 dark:text-slate-100">
      
      {/* Floating Theme Toggle */}
      <div className="absolute top-6 right-6 z-50">
        <button
          type="button"
          onClick={toggleTheme}
          className="p-3 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shadow-sm transition-all flex items-center justify-center cursor-pointer"
          title="Giao diện Sáng/Tối"
        >
          {theme === 'dark' ? <Sun className="w-5 h-5 text-slate-400" /> : <Moon className="w-5 h-5 text-slate-500" />}
        </button>
      </div>

      <motion.div 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-[420px] relative z-10"
      >
        <div className="mb-6 text-center flex flex-col items-center pt-8">
          <div className="relative group inline-flex justify-center mb-0 shrink-0">
            {/* Multi-layered neon glowing background */}
            <div className="absolute inset-2 bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-300 rounded-full blur-3xl opacity-100 animate-pulse"></div>
            <div className="absolute -inset-3 bg-gradient-to-r from-emerald-300/40 via-sky-200/55 to-indigo-200/25 rounded-full blur-2xl opacity-80"></div>
            <div className="absolute w-36 h-36 bg-cyan-100/30 rounded-full blur-xl mix-blend-overlay top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse"></div>
            <div className="relative inline-flex items-center justify-center w-48 h-48 sm:w-60 sm:h-60 z-10 hover:scale-105 transition-transform duration-300">
              <img 
                src={`/logo.png?v=${Date.now()}`}
                alt="Logo" 
                className="w-full h-full object-contain relative z-10"
                style={{ filter: "url(#remove-white)" }}
              />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 md:p-8 rounded-2xl shadow-sm transition-colors duration-200">
          {/* Tabs */}
          {!successMsg && !isForgotPassword && (
            <div className="flex bg-slate-50 dark:bg-slate-950 p-1.5 rounded-2xl mb-8 border border-slate-200 dark:border-slate-800 transition-colors duration-300">
              <button
                onClick={() => { setIsRegister(false); setError(''); }}
                type="button"
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-xl transition-all ${
                  !isRegister 
                    ? 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 shadow-sm border border-indigo-200/50 dark:border-indigo-900/40' 
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <LogIn className="w-4 h-4" /> Đăng nhập
              </button>
              <button
                onClick={() => { setIsRegister(true); setError(''); }}
                type="button"
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-xl transition-all ${
                  isRegister 
                    ? 'bg-teal-50 dark:bg-teal-950/30 text-teal-600 dark:text-teal-400 shadow-sm border border-teal-200/50 dark:border-teal-900/40' 
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <UserPlus className="w-4 h-4 " /> Đăng ký
              </button>
            </div>
          )}

          <AnimatePresence mode="wait">
            {isForgotPassword ? (
              <motion.form
                key="forgot"
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -20, opacity: 0 }}
                transition={{ duration: 0.3 }}
                onSubmit={handleRecover}
                className="space-y-4"
                autoComplete="off"
              >
                <div className="text-center pb-2">
                  <h3 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">Khôi phục mật khẩu</h3>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Xác minh tài khoản để khôi phục mật khẩu giáo viên</p>
                </div>

                {forgotStep === 1 ? (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest px-1">Tài khoản</label>
                      <input
                        type="text" value={forgotUsername} onChange={(e) => { setForgotUsername(e.target.value); setForgotError(''); }}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                        placeholder="Tên đăng nhập đã đăng ký" autoComplete="off"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest px-1">Tên hiển thị (Tên giáo viên)</label>
                      <input
                        type="text" value={forgotName} onChange={(e) => { setForgotName(e.target.value); setForgotError(''); }}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                        placeholder="Ví dụ: Nguyễn Văn A (Nhập chính xác)" autoComplete="off"
                      />
                    </div>
                  </>
                ) : (
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest px-1">Mật khẩu mới</label>
                    <div className="relative">
                      <input
                        type={showForgotNewPassword ? 'text' : 'password'} value={forgotNewPassword} onChange={(e) => { setForgotNewPassword(e.target.value); setForgotError(''); }}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 pr-12 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                        placeholder="Tối thiểu 4 ký tự" autoComplete="new-password"
                      />
                      <button
                        type="button" onClick={() => setShowForgotNewPassword(!showForgotNewPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 flex items-center justify-center hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                      >
                        {showForgotNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>
                )}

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

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full mt-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl py-3.5 text-sm transition-all flex items-center justify-center gap-2 shadow-sm active:scale-95 disabled:opacity-75"
                >
                  {isLoading ? (
                    <div className="w-5 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    forgotStep === 1 ? 'Xác minh ngay' : 'Mật khẩu mới hoạt động'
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
                  className="w-full text-center text-xs font-extrabold text-indigo-500 hover:text-indigo-650 py-2 transition-colors cursor-pointer"
                >
                  Quay lại đăng nhập
                </button>
              </motion.form>
            ) : successMsg ? (
               <motion.div 
                  initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                  className="bg-emerald-50 border border-emerald-200 text-emerald-600 px-6 py-10 rounded-2xl text-center shadow-inner"
               >
                  <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} className="w-12 h-12 rounded-full border-2 border-emerald-500 border-t-transparent mx-auto mb-4" />
                  <p className="font-semibold">{successMsg}</p>
               </motion.div>
            ) : (
              <motion.form 
                key={isRegister ? 'register' : 'login'}
                initial={{ x: isRegister ? 20 : -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: isRegister ? -20 : 20, opacity: 0 }}
                transition={{ duration: 0.3 }}
                onSubmit={isRegister ? handleRegister : handleLogin} 
                className="space-y-5" 
                autoComplete="off"
              >
                {isRegister && (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest px-1">Tên giáo viên</label>
                      <input
                        type="text" value={regName} onChange={(e) => { setRegName(e.target.value); setError(''); }}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                        placeholder="VD: Nguyễn Văn A" autoComplete="new-password"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest px-1">Lớp (Môn)</label>
                      <input
                        type="text" value={regClassName} onChange={(e) => { setRegClassName(e.target.value); setError(''); }}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                        placeholder="VD: Toán Lớp 9A" autoComplete="new-password"
                      />
                    </div>
                  </>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest px-1">Tài khoản</label>
                  <input
                    type="text" value={username} onChange={(e) => { setUsername(e.target.value); setError(''); }}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                    placeholder="Nhập tên tài khoản" autoComplete="new-password"
                  />
                </div>
                
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center px-1">
                    <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Mật khẩu</label>
                    {!isRegister && (
                      <button 
                        type="button"
                        onClick={() => {
                          setIsForgotPassword(true);
                          setForgotStep(1);
                          setForgotError('');
                          setForgotSuccess('');
                        }}
                        className="text-xs font-bold text-indigo-500 dark:text-indigo-400 hover:text-indigo-650 dark:hover:text-indigo-300 transition-colors"
                      >
                        Quên mật khẩu?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => { setPassword(e.target.value); setError(''); }}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 pr-12 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                      placeholder="Nhập mật khẩu" autoComplete="new-password"
                    />
                    <button 
                      type="button" onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 flex items-center justify-center hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
                
                {error && (
                  <motion.p initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="text-rose-600 dark:text-rose-400 text-sm font-medium text-center bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/30 py-2.5 px-3 rounded-xl">
                    {error}
                  </motion.p>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full mt-2 group relative overflow-hidden bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 text-white font-bold rounded-xl py-3.5 transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed shadow-md"
                >
                  {isLoading ? (
                    <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} className="w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                  ) : (
                    <>
                      {isRegister ? 'Đăng Ký Ngay' : 'Đăng Nhập'} 
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>

              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Footer */}
      <footer className="absolute bottom-6 left-0 right-0 text-center text-xs text-slate-400 dark:text-slate-500 font-medium tracking-wide z-10">
        © 2026 Phiếu Học Tập. All rights reserved.
      </footer>
    </div>
  );
}
