import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { useStore, User, cleanFirestoreData, normalizeTeacherUser } from "../store";
import DonateButton from "../components/DonateButton";
import { AppInstallModal } from "../components/AppInstallModal";
import { sha256Sync } from "../utils/hash";
import InteractiveGuide from "../components/InteractiveGuide";
import ThemeSeasonSwitcher from "../components/ThemeSeasonSwitcher";
import { SEASON_THEMES } from "../utils/themeSeasons";
import { isDevEnvironment } from "../utils/env";
import {
  Sparkles,
  BookOpen,
  QrCode,
  Calendar,
  CreditCard,
  ArrowRight,
  GraduationCap,
  Users,
  CheckCircle,
  TrendingUp,
  Sun,
  Moon,
  Zap,
  Clock,
  FileText,
  Check,
  ChevronRight,
  Download,
  Loader2,
  X,
  ShieldCheck,
  MessageSquare,
  Headphones,
  Copy,
  ExternalLink,
  MessageCircle,
  PhoneCall,
  Lock,
  FileCheck
} from "lucide-react";

export default function HomePage() {
  const { theme, toggleTheme, seasonTheme, currentUser } = useStore();
  const navigate = useNavigate();

  const currentSeasonConfig = SEASON_THEMES[seasonTheme || 'winter'] || SEASON_THEMES.winter;

  // Modal States for Footer & Quick Actions
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Student Exam Join Portal state
  const [isStudentExamModalOpen, setIsStudentExamModalOpen] = useState(false);
  const [studentExamCodeInput, setStudentExamCodeInput] = useState("");

  const handleJoinExamByCode = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = studentExamCodeInput.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    if (!clean) {
      alert("Vui lòng nhập Mã phòng thi hợp lệ (ví dụ: TOAN12A1)!");
      return;
    }
    setIsStudentExamModalOpen(false);
    navigate(`/eos?code=${encodeURIComponent(clean)}`);
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const scrollToGuide = () => {
    const el = document.getElementById("guide-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  // PWA Install prompt state
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const triggerPwaInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setDeferredPrompt(null);
      setIsInstallable(false);
    }
  };

  // State for interactive savings calculator
  const [classCount, setClassCount] = useState(3);
  const [studentCount, setStudentCount] = useState(15);
  const [sessionsPerMonth, setSessionsPerMonth] = useState(8);

  const totalSheets = classCount * studentCount * sessionsPerMonth;
  const manualHours = Math.round((totalSheets * 6) / 60);
  const systemHours = Math.round((totalSheets * 0.5) / 60);
  const savedHours = Math.max(1, manualHours - systemHours);

  // Interactive testimonial state
  const [selectedQuote, setSelectedQuote] = useState(0);

  const testimonials = [
    {
      name: "Cô Minh Thư",
      role: "Giáo viên Tiếng Anh THCS",
      quote: "Trước đây tôi mất nhiều thời gian mỗi tối để ghi nhận điểm số và liên lạc thủ công. Từ khi áp dụng hệ thống này, việc phát hành báo cáo học tập định dạng PDF chuẩn hóa chỉ mất chưa đầy một phút.",
      badge: "Tối ưu hóa 12h/tuần"
    },
    {
      name: "Thầy Quốc Bảo",
      role: "Quản lý Lớp Toán Trí Đức",
      quote: "Tính năng tự động tạo mã QR thanh toán tích hợp giúp công tác đối soát học phí của chúng tôi diễn ra vô cùng chuẩn xác.",
      badge: "Quản lý 120+ học viên"
    },
    {
      name: "Cô Thảo Nguyên",
      role: "Giáo viên Tiểu Học",
      quote: "Học sinh rất hào hứng với việc quét mã QR chuyên cần khi vào lớp. Phụ huynh nhận phiếu báo bài rõ ràng, chuyên nghiệp.",
      badge: "99% Phụ huynh hài lòng"
    },
    {
      name: "Thầy Hoàng Lâm",
      role: "Giáo viên Vật Lý THPT",
      quote: "Công cụ quản lý chuyên cần bằng mã QR giúp nâng cao ý thức tự giác của học viên lớp luyện thi rất hiệu quả.",
      badge: "Lớp sĩ số 80+"
    },
    {
      name: "Cô Ánh Tuyết",
      role: "Giáo viên Ngữ Văn THPT",
      quote: "Hệ thống sở hữu bộ mẫu nhận xét đa dạng. Việc tuyển chọn lời phê giúp tôi tiết kiệm thời gian mà vẫn đảm bảo tính cá nhân hóa.",
      badge: "Lời phê chuẩn hóa"
    }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setSelectedQuote((prev) => (prev + 1) % testimonials.length);
    }, 7000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-transparent text-slate-800 dark:text-slate-100 transition-colors duration-300 relative overflow-hidden font-sans">
      {/* Ambient background glows */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-500/10 dark:bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 dark:bg-purple-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Navigation Header */}
      <nav className="sticky top-0 z-50 bg-transparent border-b border-slate-200/30 dark:border-slate-800/30 px-4 py-3 transition-colors">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Logo Brand */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div
              onClick={() => navigate("/")}
              className="flex items-center gap-1.5 sm:gap-2.5 cursor-pointer group"
            >
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl overflow-hidden flex items-center justify-center bg-transparent border border-slate-200/60 dark:border-slate-800/60 shadow-xs group-hover:scale-105 transition-transform shrink-0">
                <img src="/logo.png" alt="Logo" className="w-full h-full object-contain p-1" referrerPolicy="no-referrer" />
              </div>
              <div className="shrink-0">
                <span className="font-black text-xs sm:text-lg text-slate-900 dark:text-white tracking-tight flex items-center gap-1.5 leading-none group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors whitespace-nowrap">
                  Phiếu Học Tập
                </span>
                <p className="text-[10px] text-slate-400 font-semibold mt-0.5 hidden sm:block whitespace-nowrap">Quản lý lớp học & Báo cáo học tập</p>
              </div>
            </div>
          </div>

          {/* Action Header Nav Items */}
          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
            {/* 4 Seasons Theme & Dark/Light Mode Switcher */}
            <ThemeSeasonSwitcher />

            {currentUser ? (
              <button
                type="button"
                onClick={() => navigate(currentUser.role === "admin" ? "/admin" : currentUser.role === "parent" ? "/parent" : "/teacher")}
                className="px-2 sm:px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-[11px] sm:text-xs rounded-xl shadow-md cursor-pointer transition-all active:scale-95 shrink-0 whitespace-nowrap"
              >
                <span className="hidden md:inline whitespace-nowrap">Vào Bảng Điều Khiển</span>
                <span className="hidden sm:inline md:hidden whitespace-nowrap">Bảng Điều Khiển</span>
                <span className="inline sm:hidden whitespace-nowrap">Bảng ĐK</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigate("/login")}
                  className="px-1.5 sm:px-3 py-1.5 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 font-bold text-[11px] sm:text-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <span className="whitespace-nowrap">Đăng nhập</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate("/login?mode=register")}
                  className="px-2 sm:px-3.5 py-1.5 bg-slate-900 hover:bg-black dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-black text-[11px] sm:text-xs rounded-xl shadow-md transition-all active:scale-95 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <span className="hidden sm:inline whitespace-nowrap">Đăng ký tài khoản</span>
                  <span className="inline sm:hidden whitespace-nowrap">Đăng ký</span>
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative px-4 pt-6 pb-10 max-w-4xl mx-auto text-center space-y-6">
        <div className="space-y-4">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
            <span>Giải Pháp Quản Lý </span>
            <span className={`text-transparent bg-clip-text bg-gradient-to-r ${currentSeasonConfig.gradientText}`}>
              Lớp Học Chuyên Nghiệp
            </span>
          </h1>

          <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm font-medium leading-relaxed max-w-2xl mx-auto">
            Nền tảng giúp thầy cô quản lý danh sách học sinh, khởi tạo phiếu báo học tập chuyên nghiệp, quét mã QR điểm danh tự động, theo dõi lịch học và công nợ học phí minh bạch.
          </p>

          {/* Action Buttons Grid on Mobile & Flex on Tablet/Desktop */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap justify-center items-stretch gap-2 sm:gap-3 pt-2 max-w-lg sm:max-w-2xl mx-auto">
            <button
              type="button"
              onClick={() => navigate("/login")}
              className={`col-span-1 sm:flex-initial px-3 sm:px-6 py-3 sm:py-3.5 bg-gradient-to-r ${currentSeasonConfig.gradientButton} hover:${currentSeasonConfig.gradientButtonHover} text-white font-black text-xs sm:text-sm rounded-2xl shadow-lg active:scale-95 cursor-pointer transition-all flex items-center justify-center text-center btn-pulse-indigo animate-subtle-pulse`}
            >
              <span>Vào Lớp Học</span>
            </button>

            <button
              type="button"
              onClick={() => navigate("/login?mode=register")}
              className="col-span-1 sm:flex-initial px-3 sm:px-5 py-3 sm:py-3.5 bg-slate-900 hover:bg-black dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-black text-xs sm:text-sm rounded-2xl active:scale-95 cursor-pointer transition-all shadow-md flex items-center justify-center text-center"
            >
              <span>Đăng Ký</span>
            </button>

            <button
              type="button"
              onClick={() => setIsStudentExamModalOpen(true)}
              className="col-span-1 sm:flex-initial px-3 sm:px-5 py-3 sm:py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm rounded-2xl active:scale-95 cursor-pointer transition-all shadow-md shadow-emerald-600/20 flex items-center justify-center text-center btn-pulse-emerald"
            >
              <span className="sm:hidden">Phòng Thi HS</span>
              <span className="hidden sm:inline">Vào Phòng Thi (Học Sinh)</span>
            </button>

            {isDevEnvironment() && (
              <button
                type="button"
                onClick={() => navigate("/parent")}
                className="col-span-1 sm:flex-initial px-3 sm:px-5 py-3 sm:py-3.5 bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 text-white font-bold text-xs sm:text-sm rounded-2xl active:scale-95 cursor-pointer transition-all shadow-md shadow-rose-500/20 flex items-center justify-center text-center gap-1.5"
              >
                <span>Kết Nối Gia Sư</span>
                <span className="text-[9px] bg-white/20 px-1 py-0.2 rounded-full font-bold">Dev</span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-center gap-6 sm:gap-10 pt-6 border-t border-slate-200/40 dark:border-slate-800/40 max-w-xl mx-auto">
            <div className="space-y-0.5">
              <div className="text-base sm:text-lg font-black text-slate-900 dark:text-white">Tối Ưu</div>
              <p className="text-[10px] text-slate-400 font-black uppercase">Tự động hóa</p>
            </div>
            <div className="space-y-0.5">
              <div className="text-base sm:text-lg font-black text-indigo-600 dark:text-indigo-400">Nhanh Chóng</div>
              <p className="text-[10px] text-slate-400 font-black uppercase">Tạo phiếu & mã đề</p>
            </div>
            <div className="space-y-0.5">
              <div className="text-base sm:text-lg font-black text-emerald-600 dark:text-emerald-400">Tin Dùng</div>
              <p className="text-[10px] text-slate-400 font-black uppercase">Phụ huynh & Học sinh</p>
            </div>
          </div>
        </div>
      </section>

      {/* Guide Interactive Section */}
      <section id="guide-section" className="px-4 py-4 max-w-7xl mx-auto">
        <InteractiveGuide />
      </section>

      {/* Footer Links with Real Functional Modals */}
      <footer className="py-6 px-4 border-t border-slate-200/30 dark:border-slate-800/30 bg-transparent text-center">
        <div className="max-w-7xl mx-auto space-y-3.5">
          <div className="flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-6 gap-y-2 text-xs font-bold text-slate-600 dark:text-slate-400">
            <a
              href="https://www.facebook.com/phieuhoctaponline"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer flex items-center gap-1.5 transition-colors"
            >
              <span>Fanpage Facebook</span>
              <ExternalLink className="w-3 h-3" />
            </a>

            <span className="hidden sm:inline text-slate-300 dark:text-slate-800">&middot;</span>

            <button
              type="button"
              onClick={scrollToGuide}
              className="hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer transition-colors"
            >
              Hướng dẫn sử dụng
            </button>

            <span className="hidden sm:inline text-slate-300 dark:text-slate-800">&middot;</span>

            <button
              type="button"
              onClick={() => setIsPrivacyModalOpen(true)}
              className="hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer transition-colors"
            >
              Chính sách bảo mật
            </button>

            <span className="hidden sm:inline text-slate-300 dark:text-slate-800">&middot;</span>

            <button
              type="button"
              onClick={() => setIsSupportModalOpen(true)}
              className="hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer transition-colors"
            >
              Hỗ trợ Zalo / Messenger
            </button>
          </div>

          <div className="pt-1">
            <div className="text-xs font-black text-slate-700 dark:text-slate-200 bg-transparent px-3.5 py-1 rounded-full border border-slate-200/40 dark:border-slate-800/40 shadow-xs inline-block">
              Phiếu Học Tập © 2026
            </div>
          </div>
        </div>
      </footer>

      {/* 📜 PRIVACY POLICY MODAL */}
      <AnimatePresence>
        {isPrivacyModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsPrivacyModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-xl shadow-2xl space-y-4 text-left max-h-[85vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-500" />
                  <h3 className="font-black text-slate-900 dark:text-white text-base">
                    Chính Sách Bảo Mật & Dữ Liệu
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPrivacyModalOpen(false)}
                  className="p-1 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                <p>
                  <strong>1. Cam kết bảo mật dữ liệu giáo viên & học sinh:</strong> Tất cả thông tin học sinh, điểm số, lịch sử học tập và học phí đều được lưu trữ an toàn mã hóa trên nền tảng cơ sở dữ liệu điện toán đám mây an toàn, bảo mật.
                </p>
                <p>
                  <strong>2. Tính riêng tư thông tin:</strong> Hệ thống tuyệt đối không chia sẻ, mua bán hoặc tiết lộ thông tin danh tính hay số điện thoại phụ huynh/học sinh cho bất kỳ bên thứ ba nào khác.
                </p>
                <p>
                  <strong>3. Quyền sở hữu dữ liệu:</strong> Giáo viên giữ toàn quyền xuất file báo cáo, tải dữ liệu hoặc yêu cầu xóa dữ liệu cá nhân bất kỳ lúc nào trực tiếp trong tài khoản của mình.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsPrivacyModalOpen(false)}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl cursor-pointer"
              >
                Tôi Đã Hiểu & Đóng
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 💬 SUPPORT & ZALO MODAL */}
      <AnimatePresence>
        {isSupportModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSupportModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4 text-left"
            >
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2">
                  <Headphones className="w-5 h-5 text-indigo-500" />
                  <h3 className="font-black text-slate-900 dark:text-white text-base">
                    Trung Tâm Hỗ Trợ Kỹ Thuật
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSupportModalOpen(false)}
                  className="p-1 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3">
                {/* Zalo / Phone Item */}
                <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 flex items-center justify-center">
                      <PhoneCall className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold block">Hotline & Zalo Hỗ Trợ:</span>
                      <span className="text-xs font-black text-slate-800 dark:text-slate-100">0374 527 815</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy("0374527815", "SĐT Zalo")}
                    className="p-2 bg-white dark:bg-slate-900 border rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 cursor-pointer text-xs font-bold flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedText === "SĐT Zalo" ? "Đã chép!" : "Copy"}</span>
                  </button>
                </div>

                {/* Facebook Item */}
                <a
                  href="https://www.facebook.com/phieuhoctaponline"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between hover:border-indigo-500 cursor-pointer transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 flex items-center justify-center">
                      <MessageCircle className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold block">Fanpage Facebook:</span>
                      <span className="text-xs font-black text-slate-800 dark:text-slate-100">Phiếu Học Tập</span>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-slate-400" />
                </a>
              </div>

              <button
                type="button"
                onClick={() => setIsSupportModalOpen(false)}
                className="w-full py-2.5 bg-indigo-600 text-white font-black text-xs rounded-xl cursor-pointer"
              >
                Đóng
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* STUDENT ONLINE EXAM JOIN MODAL */}
      <AnimatePresence>
        {isStudentExamModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsStudentExamModalOpen(false)}
              className="absolute inset-0 bg-slate-900/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white dark:bg-slate-900 border-2 border-emerald-500/40 rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl space-y-5 text-left overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-500 text-white flex items-center justify-center shadow-md">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wider">
                      Cổng Thi Trực Tuyến Học Sinh
                    </h3>
                    <p className="text-xs text-slate-500 font-medium">
                      Nhập Mã phòng thi do Giáo viên cung cấp để làm bài
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsStudentExamModalOpen(false)}
                  className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-xl transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Input */}
              <form onSubmit={handleJoinExamByCode} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                    Mã Phòng Thi / Mã Đề Thi (Exam Code):
                  </label>
                  <input
                    type="text"
                    autoFocus
                    value={studentExamCodeInput}
                    onChange={(e) => setStudentExamCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))}
                    placeholder="Ví dụ: TOAN12A1, KIEMTRA15P, THI-123456..."
                    className="w-full bg-slate-50 dark:bg-slate-950 border-2 border-emerald-300 dark:border-emerald-800/80 rounded-2xl px-4 py-3.5 text-base font-black text-emerald-600 dark:text-emerald-400 placeholder:font-normal placeholder:text-slate-400 uppercase tracking-wider text-center focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-inner"
                  />
                  <p className="text-[11px] text-slate-500 text-center">
                    Gợi ý: Mã do Giáo viên tạo ra và gửi qua Zalo / Facebook / Lớp học.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-2xl text-[11px] text-slate-600 dark:text-slate-300 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-600 dark:text-emerald-400 uppercase text-[10px]">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Lưu ý quan trọng cho học sinh trước khi thi:</span>
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                    <li>Đảm bảo kết nối Internet ổn định trong suốt quá trình làm bài.</li>
                    <li>Không chuyển tab hoặc thoát màn hình quá số lần cho phép (Hệ thống tự động nộp bài nếu vi phạm).</li>
                    <li>Nộp bài đúng giờ để hệ thống chấm điểm và gửi kết quả về Giáo viên.</li>
                  </ul>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="submit"
                    className="flex-1 py-3.5 bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 hover:brightness-110 text-white font-black text-xs sm:text-sm rounded-2xl shadow-xl flex items-center justify-center gap-2 cursor-pointer transition-all uppercase tracking-wider active:scale-95"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>XÁC NHẬN VÀO THI NGAY</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsStudentExamModalOpen(false)}
                    className="px-4 py-3.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-2xl transition cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <DonateButton />
      <AppInstallModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        deferredPrompt={deferredPrompt}
        isInstallable={isInstallable}
        triggerPwaInstall={triggerPwaInstall}
      />
    </div>
  );
}
