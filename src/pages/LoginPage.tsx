import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useStore, User } from '../store';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Eye, EyeOff, UserPlus, LogIn, ArrowRight, Sun, Moon, Mail, ArrowLeft, AlertCircle } from 'lucide-react';
import { Turnstile } from '../components/Turnstile';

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
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  
  const { login, addUser, checkUsernameExists, users, theme, toggleTheme, syncWithServer, config } = useStore();
  const navigate = useNavigate();

  // Reset verification token on form transition
  useEffect(() => {
    setTurnstileToken(null);
    setError('');
    setForgotError('');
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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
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
        const user = useStore.getState().currentUser;
        const isSuperOrAdmin = user?.username === 'admin@phieuhoctap.com' || user?.username === 'nhutphat2512@gmail.com' || user?.role === 'admin';
        if (config?.maintenanceMode && !isSuperOrAdmin) {
          setError('Hệ thống hiện đang bảo trì. Chỉ Quản trị viên mới có thể đăng nhập lúc này.');
          setIsLoading(false);
          return;
        }
        setSuccessMsg(isSuperOrAdmin ? 'Đăng nhập Admin thành công...' : 'Đăng nhập Giáo viên thành công...');
        setTimeout(() => navigate(isSuperOrAdmin ? '/admin' : '/teacher'), 800);
      } else {
        setError('Tài khoản hoặc mật khẩu không chính xác');
        setIsLoading(false);
      }
    } catch (err) {
      setError('Lỗi hệ thống trong quá trình đăng nhập.');
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName || !username || !password) {
      setError('Vui lòng nhập đầy đủ thông tin');
      return;
    }

    const pwdValidation = validatePassword(password);
    if (!pwdValidation.isValid) {
      setError(pwdValidation.error || 'Mật khẩu không hợp lệ.');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const exists = await checkUsernameExists(username);
      if (exists) {
        setError('Tài khoản đã tồn tại, vui lòng chọn tên khác');
        setIsLoading(false);
        return;
      }

      if (!turnstileToken) {
        setError('Vui lòng hoàn thành xác minh bảo mật (Cloudflare Turnstile)');
        setIsLoading(false);
        return;
      }

      const securePasswordHash = await hashPassword(password.trim());
      const newUser: User = {
        id: Math.random().toString(36).substring(2, 9),
        name: regName,
        username,
        password: securePasswordHash,
        role: 'teacher' // 🌟 KHÓA CỨNG AN TOÀN: Ai tự đăng ký cũng chỉ được quyền giáo viên
      };

      await addUser(newUser);
      setSuccessMsg('Tạo tài khoản thành công! Đang chuyển hướng...');
      
      const success = await login(username, securePasswordHash);
      if (success) {
        navigate('/teacher');
      } else {
        setError('Đăng ký thành công nhưng không thể đăng nhập tự động. Vui lòng đăng nhập thủ công.');
        setIsLoading(false);
      }
    } catch (err) {
      setError('Lỗi đăng ký tài khoản mới.');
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
        const isSuperOrAdmin = user.username === 'admin@phieuhoctap.com' || user.username === 'nhutphat2512@gmail.com' || user.role === 'admin';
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

  const handleDemoLogin = async () => {
    setIsLoading(true);
    setError('');

    setTimeout(async () => {
      try {
        const { users, students, addUser, login } = useStore.getState();
        const hashedDemoPassword = sha256Sync('demo123');
        const demoUsername = 'giao_vien_demo';

        // 1. Kiểm tra / tạo tài khoản demo nếu chưa tồn tại
        let demoUser = users.find(u => u.username === demoUsername);
        if (!demoUser) {
          demoUser = {
            id: 'u-demo-teacher',
            name: 'Thầy Ronaldo',
            username: demoUsername,
            password: hashedDemoPassword,
            role: 'teacher',
            isPremiumActive: true,
            premiumExpiresAt: '2030-12-31',
            centerName: 'Trung Tâm Toán & Anh Văn Trí Đức',
            centerSlogan: 'Khởi nguồn tư duy, vững bước tương lai',
            address: '123 Đường Sư Vạn Hạnh, Quận 10, TP. Hồ Chí Minh',
            phone: '0909123456'
          };
          await addUser(demoUser);
        } else if (demoUser.name !== 'Thầy Ronaldo') {
          demoUser = {
            ...demoUser,
            name: 'Thầy Ronaldo'
          };
          const { updateUser } = useStore.getState();
          updateUser(demoUser);
        }

        // 2. Thêm học sinh mẫu nếu chưa có học sinh nào của giáo viên demo
        const hasDemoStudents = students.some(s => s.teacherId === 'u-demo-teacher');
        if (!hasDemoStudents) {
          const demoStudents = [
            {
              id: 's-demo-1',
              teacherId: 'u-demo-teacher',
              name: 'Nguyễn Minh Khang',
              phone: '0901234567',
              className: 'Toán Tư Duy - Lớp 5A',
              paymentMethod: 'package' as const,
              pricePerSession: 150000,
              packageTotalSessions: 12,
              packageRemainingSessions: 8
            },
            {
              id: 's-demo-2',
              teacherId: 'u-demo-teacher',
              name: 'Trần Thị Thanh Vy',
              phone: '0912345678',
              className: 'Tiếng Anh Giao Tiếp - Lớp 3B',
              paymentMethod: 'monthly' as const,
              pricePerSession: 120000
            },
            {
              id: 's-demo-3',
              teacherId: 'u-demo-teacher',
              name: 'Phạm Đức Anh',
              phone: '0987654321',
              className: 'Toán Tư Duy - Lớp 5A',
              paymentMethod: 'package' as const,
              pricePerSession: 150000,
              packageTotalSessions: 10,
              packageRemainingSessions: 4
            },
            {
              id: 's-demo-4',
              teacherId: 'u-demo-teacher',
              name: 'Lê Hoàng Nam',
              phone: '0934567890',
              className: 'Tiếng Anh Giao Tiếp - Lớp 3B',
              paymentMethod: 'monthly' as const,
              pricePerSession: 120000
            }
          ];

          const demoDrafts = {
            's-demo-1': {
              id: 'c-demo-1',
              studentId: 's-demo-1',
              studentName: 'Nguyễn Minh Khang',
              className: 'Toán Tư Duy - Lớp 5A',
              month: 7,
              year: 2026,
              paymentMethod: 'package' as const,
              attendedDays: [
                { day: 1, homework: 'done' as const, note: 'Tập trung học, phát biểu tích cực' },
                { day: 3, homework: 'done' as const, note: 'Tiếp thu bài nhanh' },
                { day: 5, homework: 'not_done' as const, note: 'Quên mang vở bài tập hình học' },
                { day: 8, homework: 'done' as const, note: 'Kiểm tra 15p đạt điểm 10/10' },
                { day: 10, homework: 'late' as const, note: 'Nộp bài trễ nhưng làm đủ' }
              ],
              pricePerSession: 150000,
              additionalFees: 30000,
              feeReason: 'Sách giáo trình toán nâng cao',
              deductions: 0,
              deductionReason: '',
              totalFee: 780000,
              comments: 'Khang học rất thông minh, khả năng tính nhẩm nhanh và cực kỳ nhạy bén với các dạng bài hình học không gian. Em cần rèn luyện tính cẩn thận khi viết lời giải chi tiết để tránh mất điểm trình bày đáng tiếc. Tiếp tục phát huy nhé!',
              paymentStatus: 'unpaid' as const
            },
            's-demo-2': {
              id: 'c-demo-2',
              studentId: 's-demo-2',
              studentName: 'Trần Thị Thanh Vy',
              className: 'Tiếng Anh Giao Tiếp - Lớp 3B',
              month: 7,
              year: 2026,
              paymentMethod: 'monthly' as const,
              attendedDays: [
                { day: 2, homework: 'done' as const, note: 'Phát âm chuẩn từ vựng mới' },
                { day: 4, homework: 'done' as const, note: 'Tự tin thuyết trình nhóm' },
                { day: 9, homework: 'done' as const, note: 'Rất tích cực tương tác' },
                { day: 11, homework: 'done' as const, note: 'Viết bài sạch đẹp, đúng ngữ pháp' }
              ],
              pricePerSession: 120000,
              additionalFees: 0,
              feeReason: '',
              deductions: 0,
              deductionReason: '',
              totalFee: 480000,
              comments: 'Vy học tập rất xuất sắc trong tháng này! Khả năng nghe nói tiếng Anh tự nhiên, phát âm chuẩn ngữ điệu. Em rất hăng hái hỗ trợ các bạn cùng nhóm trong các hoạt động thực hành nói. Rất đáng khen ngợi!',
              paymentStatus: 'paid' as const
            }
          };

          useStore.setState({
            students: [...useStore.getState().students, ...demoStudents],
            drafts: { ...useStore.getState().drafts, ...demoDrafts }
          });
        }

        // 3. Tiến hành đăng nhập
        const success = await login(demoUsername, hashedDemoPassword);
        if (success) {
          setSuccessMsg('Đăng nhập tài khoản DEMO thành công! Trải nghiệm ngay...');
          setTimeout(() => {
            navigate('/teacher');
          }, 850);
        } else {
          setError('Đăng nhập demo thất bại. Vui lòng thử lại.');
          setIsLoading(false);
        }
      } catch (err: any) {
        console.error("Lỗi đăng nhập Demo:", err);
        setError(err.message || 'Lỗi hệ thống khi đăng nhập demo.');
        setIsLoading(false);
      }
    }, 600);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center py-8 sm:py-12 px-4 relative overflow-y-auto font-sans text-slate-900 dark:text-slate-100">
      
      {/* Crisper background banner layer with gentle Ken Burns motion effect */}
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

      {/* Gentle responsive tint overlay that tames bright glares in light mode and preserves contrast */}
      <div 
        className={`absolute inset-0 transition-colors duration-500 ${
          theme === 'dark' 
            ? 'bg-slate-950/75' 
            : 'bg-black/15'
        }`}
      />

      {/* Elegant vignette overlay around the screen edges */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_45%,rgba(0,0,0,0.25))]" />

      {/* Beautiful Animated Floating Green Leaves and Glowing Particles under the Login card */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        {[...Array(28)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ 
              opacity: 0,
              y: "110vh",
              x: `${2 + (i * 3.5)}vw`,
              scale: 0.4 + Math.random() * 0.8,
              rotate: Math.random() * 360
            }}
            animate={{ 
              opacity: [0, 0.85, 0.85, 0],
              y: "-10vh",
              x: [
                `${2 + (i * 3.5)}vw`,
                `${2 + (i * 3.5) + (Math.sin(i) * 12)}vw`,
                `${2 + (i * 3.5) - (Math.sin(i) * 8)}vw`
              ],
              rotate: Math.random() * 360 + 720
            }}
            transition={{
              duration: 12 + Math.random() * 16,
              repeat: Infinity,
              ease: "linear",
              delay: (i % 7) * 1.5
            }}
            className="absolute"
          >
            {i % 4 === 0 ? (
              <div className="w-3 h-3 rounded-full bg-emerald-400/40 blur-[1px]" />
            ) : i % 4 === 1 ? (
              <div className="w-2.5 h-2.5 rounded-full bg-teal-400/40 blur-[1px]" />
            ) : i % 4 === 2 ? (
              <div className="w-2 h-2 rounded-full bg-lime-400/40 blur-[1px]" />
            ) : (
              <div className="w-2 h-2 bg-emerald-300/50 rounded-full blur-[1px] shadow-sm shadow-emerald-400/30" />
            )}
          </motion.div>
        ))}
      </div>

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

      {/* Floating Theme Toggle */}
      <div className="fixed top-4 right-4 sm:top-6 sm:right-6 z-50">
        <motion.button
          type="button"
          onClick={toggleTheme}
          whileHover={{ scale: 1.1, rotate: 15 }}
          whileTap={{ scale: 0.9 }}
          className="p-2 sm:p-2.5 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 shadow-md transition-all flex items-center justify-center cursor-pointer shrink-0"
          title="Giao diện Sáng/Tối"
        >
          {theme === 'dark' ? <Sun className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-amber-400 shrink-0" /> : <Moon className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-slate-700 shrink-0" />}
        </motion.button>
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
        className="w-full max-w-[420px] relative z-10"
      >
        <div className="mb-4 text-center flex flex-col items-center pt-2 sm:pt-4">
          <div className="relative group inline-flex justify-center mb-0 shrink-0">
            <div className="absolute inset-2 bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-300 rounded-full blur-3xl opacity-100 animate-pulse"></div>
            <div className="absolute -inset-3 bg-gradient-to-r from-emerald-300/40 via-sky-200/55 to-indigo-200/25 rounded-full blur-2xl opacity-80"></div>
            <div className="absolute w-36 h-36 bg-cyan-100/30 rounded-full blur-xl mix-blend-overlay top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse"></div>
            <div className="relative inline-flex items-center justify-center w-36 h-36 sm:w-48 sm:h-48 z-10 hover:scale-105 transition-transform duration-300">
              <img 
                src={`/logo.png?v=${Date.now()}`}
                alt="Logo" 
                className="w-full h-full object-contain relative z-10"
                style={{ filter: "url(#remove-white)" }}
              />
            </div>
          </div>
        </div>

        <div className="bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl border border-white/40 dark:border-slate-800 p-5 sm:p-6 md:p-8 rounded-3xl shadow-2xl transition-colors duration-200 apple-glass">
          {config?.maintenanceMode && (
            <div className="mb-6 p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-amber-700 dark:text-amber-400 text-xs font-semibold flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Hệ thống đang bảo trì. Cổng đăng nhập dành riêng cho Quản trị viên (Admin).</span>
            </div>
          )}

          {/* Tabs */}
          {!successMsg && !isForgotPassword && (
            <div className="flex bg-slate-50/50 dark:bg-slate-950/40 p-1.5 rounded-2xl mb-8 border border-slate-200/50 dark:border-slate-800/50 transition-colors duration-300">
              <motion.button
                onClick={() => { setIsRegister(false); setError(''); }}
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-xl transition-all ${
                  !isRegister 
                    ? 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 shadow-sm border border-indigo-200/50 dark:border-indigo-900/40' 
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <LogIn className="w-4 h-4" /> Đăng nhập
              </motion.button>
              <motion.button
                onClick={() => { setIsRegister(true); setError(''); }}
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-xl transition-all ${
                  isRegister 
                    ? 'bg-teal-50 dark:bg-teal-950/30 text-teal-600 dark:text-teal-400 shadow-sm border border-teal-200/50 dark:border-teal-900/40' 
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <UserPlus className="w-4 h-4 " /> Đăng ký
              </motion.button>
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

                {showForgotNewPassword || true ? (
                  <Turnstile onVerify={setTurnstileToken} theme={theme === 'dark' ? 'dark' : 'light'} />
                ) : null}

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
                  className="w-full mt-2 bg-slate-900 hover:bg-slate-800 dark:bg-indigo-650 dark:hover:bg-indigo-550 text-white font-bold rounded-xl py-3.5 text-sm transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-75 cursor-pointer"
                >
                  {isLoading ? (
                    <div className="w-5 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    forgotStep === 1 ? 'Xác minh ngay' : 'Mật khẩu mới hoạt động'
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
                  className="w-full text-center text-xs font-extrabold text-indigo-500 hover:text-indigo-650 py-2 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                  <span>Quay lại đăng nhập</span>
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
                
                <Turnstile onVerify={setTurnstileToken} theme={theme === 'dark' ? 'dark' : 'light'} />

                {error && (
                  <motion.p initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="text-rose-600 dark:text-rose-400 text-sm font-medium text-center bg-rose-50 dark:bg-rose-950/20 border border-rose-250 py-2.5 px-3 rounded-xl">
                    {error}
                  </motion.p>
                )}

                <motion.button
                  type="submit"
                  disabled={isLoading}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full mt-2 group relative overflow-hidden bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 text-white font-bold rounded-xl py-3.5 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed shadow-md cursor-pointer"
                >
                  {isLoading ? (
                    <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} className="w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                  ) : (
                    <>
                      {isRegister ? 'Đăng Ký Ngay' : 'Đăng Nhập'} 
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform shrink-0" />
                    </>
                  )}
                </motion.button>

                {/* 🌟 NÚT ĐĂNG NHẬP NHANH BẢN DEMO ĐẦY ĐỦ TÍNH NĂNG & DỮ LIỆU MẪU */}
                {!isRegister && (
                  <motion.button
                    type="button"
                    onClick={handleDemoLogin}
                    disabled={isLoading}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full mt-3 bg-gradient-to-tr from-amber-500/10 to-orange-500/10 dark:from-amber-400/10 dark:to-orange-400/10 border border-amber-500/20 dark:border-amber-400/25 text-amber-600 dark:text-amber-400 font-black rounded-xl py-3.5 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed shadow-sm cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-amber-500 dark:text-amber-400 animate-pulse" />
                    <span>Dùng thử nhanh bản Demo</span>
                  </motion.button>
                )}

                {/* Hoặc Đăng nhập bằng Gmail */}
                {!isRegister && (
                  <>
                    <div className="flex items-center my-4">
                      <div className="flex-1 border-t border-slate-200 dark:border-slate-800/65"></div>
                      <span className="px-3 text-[10px] text-slate-400 dark:text-slate-500 font-extrabold uppercase tracking-widest">Hoặc</span>
                      <div className="flex-1 border-t border-slate-200 dark:border-slate-800/65"></div>
                    </div>

                    <motion.button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={isLoading}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="w-full bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-200 font-extrabold rounded-xl py-3 border border-slate-200 dark:border-slate-800 shadow-sm transition-all flex items-center justify-center gap-2.5 disabled:opacity-75 cursor-pointer text-sm"
                    >
                      <Mail className="w-4.5 h-4.5 text-rose-500 dark:text-rose-450" />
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
      <footer className="w-full text-center mt-6 sm:mt-8 pb-4 z-10 relative pointer-events-none">
        <span className="inline-block px-3.5 py-1 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md rounded-full border border-slate-200/80 dark:border-slate-800/80 shadow-xs text-slate-700 dark:text-slate-200 font-black text-xs tracking-wide">
          © 2026 Phiếu Học Tập. All rights reserved.
        </span>
      </footer>
    </div>
  );
}
