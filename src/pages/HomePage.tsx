import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { useStore, User } from "../store";
import DonateButton from "../components/DonateButton";
import { AppInstallModal } from "../components/AppInstallModal";
import { sha256Sync } from "../utils/hash";
import InteractiveGuide from "../components/InteractiveGuide";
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
  const { theme, toggleTheme, currentUser } = useStore();
  const navigate = useNavigate();
  const [isDemoLoading, setIsDemoLoading] = useState(false);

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

  const handleDemoLogin = async () => {
    setIsDemoLoading(true);

    setTimeout(async () => {
      try {
        const { login } = useStore.getState();
        const { getDoc, doc, setDoc, getFirestore } = await import("firebase/firestore");
        const db = getFirestore();
        const demoUsername = 'giao_vien_demo';
        const hashedDemoPassword = sha256Sync('demo123');

        // 1. Kiểm tra / tạo tài khoản demo nếu chưa tồn tại trong Firestore
        const demoUserDoc = await getDoc(doc(db, "teachers", demoUsername));
        let demoUser = demoUserDoc.exists() ? demoUserDoc.data() as User : null;
        
        if (!demoUser) {
          demoUser = {
            id: 'u-demo-teacher',
            name: 'Thầy Minh Trí (Demo)',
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
          
          await setDoc(doc(db, "teachers", demoUsername), demoUser);
        }

        // 2. Thêm học sinh mẫu nếu chưa có học sinh nào của giáo viên demo
        const demoUserDataDoc = await getDoc(doc(db, "user_data", 'u-demo-teacher'));
        const hasDemoData = demoUserDataDoc.exists() && demoUserDataDoc.data()?.students?.length > 0;
        
        if (!hasDemoData) {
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
              comments: 'Khang học rất thông minh, khả năng tính nhẩm nhanh và cực kỳ nhạy bén với các dạng bài hình học không gian. Em cần rèn luyện tính cẩn thận khi viết lời giải chi tiết để tránh mất điểm trình bày đáng tiếc.',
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
              comments: 'Vy học tập rất xuất sắc trong tháng này! Khả năng nghe nói tiếng Anh tự nhiên, phát âm chuẩn ngữ điệu.',
              paymentStatus: 'paid' as const
            }
          };

          await setDoc(doc(db, "user_data", 'u-demo-teacher'), {
            students: demoStudents,
            drafts: demoDrafts,
            certificates: [],
            schedules: [],
            deletedIds: [],
            updatedAt: new Date().toISOString()
          });
        }

        const success = await login(demoUsername, hashedDemoPassword);
        if (success) {
          navigate('/teacher');
        } else {
          alert('Đăng nhập demo thất bại. Vui lòng thử lại.');
        }
      } catch (err: any) {
        console.error("Lỗi đăng nhập Demo:", err);
        alert(err.message || 'Lỗi hệ thống khi đăng nhập demo.');
      } finally {
        setIsDemoLoading(false);
      }
    }, 600);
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

  // Live Worksheet Simulator Sandbox states
  const [previewName, setPreviewName] = useState("Nguyễn Hoàng Nam");
  const [previewSubject, setPreviewSubject] = useState("Toán");
  const [previewScore, setPreviewScore] = useState(9);
  const [previewHomework, setPreviewHomework] = useState(true);
  const [previewComment, setPreviewComment] = useState("Con chú ý lắng nghe, tư duy Toán nhanh, nắm chắc bài phân số.");
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [isExportingDemo, setIsExportingDemo] = useState(false);

  // Subject presets
  const subjectPresets: Record<string, { comments: string[]; behaviors: string[] }> = {
    "Toán": {
      comments: [
        "Con chú ý lắng nghe, tư duy Toán nhanh, nắm chắc bài phân số.",
        "Làm bài tập đầy đủ, tuy nhiên cần cẩn thận hơn ở các phép toán nhân chia.",
        "Tiến bộ rõ rệt trong tuần này, giải toán hình học có nhiều sáng tạo."
      ],
      behaviors: ["Hăng hái phát biểu", "Tự giác làm bài", "Tập trung cao độ"]
    },
    "Tiếng Anh": {
      comments: [
        "Excellent speaking skills, good pronunciation, active in class activities.",
        "Con cần luyện viết thêm từ vựng mới và tập trung nghe giảng hơn.",
        "Nắm từ vựng rất nhanh, tự tin giao tiếp cùng thầy cô bản xứ."
      ],
      behaviors: ["Active speaking", "Good listening", "Completed homework"]
    },
    "Tiếng Việt": {
      comments: [
        "Con viết chữ sạch đẹp, chuẩn bị bài đầy đủ, phát biểu to rõ.",
        "Đọc trôi chảy, diễn đạt mạch lạc nhưng cần chú ý dấu thanh khi đặt câu.",
        "Học tập nghiêm túc, có khiếu làm văn miêu tả rất sinh động."
      ],
      behaviors: ["Chữ viết nắn nót", "Học bài đầy đủ", "Hòa đồng giúp đỡ bạn"]
    }
  };

  const handleSubjectChange = (sub: string) => {
    setPreviewSubject(sub);
    const presets = subjectPresets[sub];
    if (presets) {
      setPreviewComment(presets.comments[0]);
    }
  };

  const triggerDemoExport = () => {
    setIsExportingDemo(true);
    setTimeout(() => {
      setIsExportingDemo(false);
      setShowDemoModal(true);
    }, 1000);
  };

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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-300 relative overflow-hidden font-sans">
      {/* Ambient background glows */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-500/10 dark:bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 dark:bg-purple-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Navigation Header */}
      <nav className="sticky top-0 z-50 bg-white/80 dark:bg-slate-950/80 backdrop-blur-lg border-b border-slate-200/60 dark:border-slate-800/80 px-4 py-3 transition-colors">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Logo Brand */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div
              onClick={() => navigate("/")}
              className="flex items-center gap-1.5 sm:gap-2.5 cursor-pointer group"
            >
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl overflow-hidden flex items-center justify-center bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs group-hover:scale-105 transition-transform shrink-0">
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
            {/* Student Exam Join Portal Button */}
            <button
              type="button"
              onClick={() => setIsStudentExamModalOpen(true)}
              className="flex items-center gap-1 px-2 sm:px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white font-black text-[11px] sm:text-xs rounded-xl shadow-md cursor-pointer transition-all active:scale-95 animate-pulse shrink-0 whitespace-nowrap"
              title="Nhập mã phòng thi để làm bài trực tuyến"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline whitespace-nowrap">Vào Phòng Thi</span>
              <span className="inline md:hidden whitespace-nowrap">Phòng Thi</span>
            </button>

            <button
              type="button"
              onClick={() => setIsInstallModalOpen(true)}
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 border border-indigo-200/60 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-extrabold text-xs rounded-xl cursor-pointer transition-all active:scale-95 shrink-0 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span className="whitespace-nowrap">Tải App về máy</span>
            </button>

            {/* Theme switch */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-1.5 sm:p-2 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl transition-all cursor-pointer active:scale-95 shrink-0"
              title="Chuyển chế độ Sáng/Tối"
            >
              {theme === "dark" ? <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" /> : <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-700" />}
            </button>

            {currentUser ? (
              <button
                type="button"
                onClick={() => navigate(currentUser.role === "admin" ? "/admin" : "/teacher")}
                className="px-2 sm:px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-[11px] sm:text-xs rounded-xl shadow-md cursor-pointer transition-all active:scale-95 flex items-center gap-1 shrink-0 whitespace-nowrap"
              >
                <span className="hidden md:inline whitespace-nowrap">Vào Bảng Điều Khiển</span>
                <span className="hidden sm:inline md:hidden whitespace-nowrap">Bảng Điều Khiển</span>
                <span className="inline sm:hidden whitespace-nowrap">Bảng ĐK</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleDemoLogin}
                  disabled={isDemoLoading}
                  className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-700 dark:text-amber-400 font-extrabold text-xs rounded-xl cursor-pointer transition-all active:scale-95 shrink-0 whitespace-nowrap"
                >
                  {isDemoLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-pulse shrink-0" />
                  )}
                  <span className="whitespace-nowrap">Dùng thử Demo</span>
                </button>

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
                  <span className="hidden sm:inline whitespace-nowrap">Đăng ký miễn phí</span>
                  <span className="inline sm:hidden whitespace-nowrap">Đăng ký</span>
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative px-4 pt-8 pb-12 md:py-16 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-6 text-left">
          <div className="inline-flex items-center gap-2 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/60 dark:border-indigo-800/60 text-indigo-700 dark:text-indigo-300 font-bold text-xs px-3.5 py-1.5 rounded-full uppercase tracking-wider shadow-xs">
            <GraduationCap className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Giải Pháp Quản Lý Lớp Dạy Thêm & Báo Bài Chuyên Nghiệp</span>
          </div>

          <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight whitespace-nowrap">
            Quản Lý Lớp Dạy Thêm
          </h1>

          <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm md:text-base font-medium leading-relaxed max-w-2xl">
            Nền tảng giúp thầy cô quản lý danh sách học sinh, khởi tạo phiếu báo học tập chuyên nghiệp, quét mã QR điểm danh tự động, theo dõi lịch học và công nợ học phí minh bạch.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="px-6 py-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-black text-xs sm:text-sm rounded-2xl shadow-lg shadow-indigo-600/25 active:scale-95 flex items-center gap-2 cursor-pointer transition-all hover:scale-102"
            >
              <span>Vào Lớp Học Ngay</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {!currentUser && (
              <button
                type="button"
                onClick={handleDemoLogin}
                disabled={isDemoLoading}
                className="px-5 py-3.5 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-700 dark:text-amber-400 font-extrabold text-xs sm:text-sm rounded-2xl active:scale-95 flex items-center gap-2 cursor-pointer transition-all"
              >
                {isDemoLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4 text-amber-500 animate-bounce" />
                )}
                <span>Dùng Thử Nhanh Demo</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsStudentExamModalOpen(true)}
              className="px-5 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm rounded-2xl active:scale-95 flex items-center gap-2 cursor-pointer transition-all shadow-md shadow-emerald-600/20"
            >
              <BookOpen className="w-4 h-4" />
              <span>Vào Phòng Thi (Học Sinh)</span>
            </button>

            <button
              type="button"
              onClick={scrollToGuide}
              className="px-5 py-3.5 bg-slate-200/80 dark:bg-slate-800/80 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-extrabold text-xs sm:text-sm rounded-2xl active:scale-95 flex items-center gap-2 cursor-pointer transition-all"
            >
              <BookOpen className="w-4 h-4 text-indigo-500" />
              <span>Xem Hướng Dẫn</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200 dark:border-slate-800">
            <div className="space-y-0.5">
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">100%</div>
              <p className="text-[10px] text-slate-400 font-black uppercase">Tự động hóa</p>
            </div>
            <div className="space-y-0.5">
              <div className="text-xl sm:text-2xl font-black text-indigo-600 dark:text-indigo-400">3 Giây</div>
              <p className="text-[10px] text-slate-400 font-black uppercase">Trộn mã đề AI</p>
            </div>
            <div className="space-y-0.5">
              <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400">99%</div>
              <p className="text-[10px] text-slate-400 font-black uppercase">Phụ huynh hài lòng</p>
            </div>
          </div>
        </div>

        {/* Live Simulator Sandbox Column */}
        <div className="lg:col-span-6 relative w-full">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl overflow-hidden">
            {/* Header */}
            <div className="bg-slate-100 dark:bg-slate-950 px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                <span className="text-xs font-black uppercase text-slate-700 dark:text-slate-200 tracking-wider">
                  Trình Thử Nghiệm Tạo Phiếu Trực Quan
                </span>
              </div>
              <span className="text-[10px] bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400 font-black px-2 py-0.5 rounded-md">
                Live Preview
              </span>
            </div>

            <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-5">
              {/* Controls */}
              <div className="md:col-span-5 space-y-3">
                <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 border-b pb-1 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-amber-500" />
                  <span>Điều chỉnh thông số</span>
                </h4>

                <div className="space-y-1 text-left">
                  <label className="text-[10px] font-bold text-slate-400">Tên học sinh:</label>
                  <input
                    type="text"
                    value={previewName}
                    onChange={(e) => setPreviewName(e.target.value)}
                    maxLength={25}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-bold outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-1 text-left">
                  <label className="text-[10px] font-bold text-slate-400">Môn học:</label>
                  <div className="grid grid-cols-3 gap-1">
                    {["Toán", "Tiếng Anh", "Tiếng Việt"].map((sub) => (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => handleSubjectChange(sub)}
                        className={`py-1 text-[10px] font-black rounded-lg border cursor-pointer transition-all ${
                          previewSubject === sub
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {sub}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1 text-left">
                  <div className="flex justify-between text-[10px] font-bold">
                    <span className="text-slate-400">Điểm số:</span>
                    <span className="text-indigo-600 font-black">{previewScore}/10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    step="0.5"
                    value={previewScore}
                    onChange={(e) => setPreviewScore(parseFloat(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </div>

                <div className="space-y-2 text-left pt-1">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="hw_chk"
                      checked={previewHomework}
                      onChange={(e) => setPreviewHomework(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 cursor-pointer"
                    />
                    <label htmlFor="hw_chk" className="text-[11px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
                      Hoàn thành BTVN
                    </label>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400">Lời phê mẫu:</label>
                    <select
                      value={previewComment}
                      onChange={(e) => setPreviewComment(e.target.value)}
                      className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[10px] font-bold rounded-xl outline-none"
                    >
                      {subjectPresets[previewSubject]?.comments.map((cm, idx) => (
                        <option key={idx} value={cm}>
                          Mẫu {idx + 1}: {cm.slice(0, 25)}...
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Preview Card */}
              <div className="md:col-span-7 bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between text-left space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between border-b pb-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase">PHIẾU KẾT QUẢ MẪU</span>
                    <span className="text-[9px] font-mono text-indigo-500 font-bold">#2026-DEMO</span>
                  </div>

                  <h3 className="text-sm font-black text-slate-900 dark:text-white truncate">
                    {previewName || "Học sinh mẫu"}
                  </h3>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-center">
                      <span className="text-[9px] text-slate-400 font-bold block">MÔN {previewSubject}</span>
                      <span className="text-base font-black text-indigo-600 dark:text-indigo-400">{previewScore}/10</span>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-center">
                      <span className="text-[9px] text-slate-400 font-bold block">BTVN</span>
                      <span className={`text-xs font-black ${previewHomework ? "text-emerald-500" : "text-rose-500"}`}>
                        {previewHomework ? "✓ Đạt" : "✗ Chưa làm"}
                      </span>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                    <span className="text-[9px] font-black text-indigo-500 uppercase block mb-0.5">Lời phê:</span>
                    <p className="text-slate-600 dark:text-slate-300 italic font-medium leading-relaxed">
                      &ldquo;{previewComment}&rdquo;
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={triggerDemoExport}
                  disabled={isExportingDemo}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl shadow-md transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-70"
                >
                  {isExportingDemo ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang dựng file PDF...</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      <span>Xuất Thử File PDF Nhận Xét</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Guide Interactive Section */}
      <section id="guide-section" className="px-4 py-12 max-w-7xl mx-auto">
        <InteractiveGuide />
      </section>

      {/* Features & Testimonials Grid */}
      <section className="px-4 py-12 bg-white dark:bg-slate-900 border-t border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs text-indigo-600 dark:text-indigo-400 font-black uppercase tracking-widest bg-indigo-50 dark:bg-indigo-950 px-3 py-1 rounded-full">
              Hệ thống quản lý lớp học & Báo cáo số hóa
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              Tính Năng Trọng Tâm Cho Giáo Viên
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Feature 1 */}
            <div
              onClick={() => navigate("/login")}
              className="p-6 bg-slate-50 dark:bg-slate-950 rounded-3xl border border-slate-200 dark:border-slate-800 hover:border-indigo-500 cursor-pointer transition-all space-y-3 group text-left"
            >
              <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-base font-black text-slate-900 dark:text-white group-hover:text-indigo-600">
                1. Phiếu Báo Bài & Nhận Xét Định Kỳ
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                Tự động tổng hợp điểm số, tình hình làm bài tập và nhận xét sư phạm cá nhân hóa. Xuất file PDF hoặc gửi ảnh qua Zalo cho phụ huynh tức thì.
              </p>
            </div>

            {/* Feature 2 */}
            <div
              onClick={() => navigate("/login")}
              className="p-6 bg-slate-50 dark:bg-slate-950 rounded-3xl border border-slate-200 dark:border-slate-800 hover:border-indigo-500 cursor-pointer transition-all space-y-3 group text-left"
            >
              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <QrCode className="w-6 h-6" />
              </div>
              <h3 className="text-base font-black text-slate-900 dark:text-white group-hover:text-indigo-600">
                2. Điểm Danh QR & Thẻ Học Sinh
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                In thẻ học sinh có mã QR riêng. Học sinh chỉ cần quét thẻ qua camera điện thoại/máy tính của thầy cô để ghi nhận ngày học chuẩn xác.
              </p>
            </div>

            {/* Feature 3 */}
            <div
              onClick={() => navigate("/login")}
              className="p-6 bg-slate-50 dark:bg-slate-950 rounded-3xl border border-slate-200 dark:border-slate-800 hover:border-indigo-500 cursor-pointer transition-all space-y-3 group text-left"
            >
              <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <CreditCard className="w-6 h-6" />
              </div>
              <h3 className="text-base font-black text-slate-900 dark:text-white group-hover:text-indigo-600">
                3. Học Phí Tự Động & QR Pay
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                Tự động tính tiền học theo gói buổi hoặc theo tháng. Khởi tạo mã VietQR thanh toán đúng số tiền kèm nội dung để phụ huynh chuyển khoản.
              </p>
            </div>

          </div>

          {/* Testimonials Carousel */}
          <div className="bg-slate-50 dark:bg-slate-950 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 text-left space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-black text-slate-900 dark:text-white text-base flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-indigo-500" />
                <span>Đánh giá từ Giáo viên thực tế</span>
              </h3>
              <span className="text-xs font-bold text-indigo-600">{testimonials[selectedQuote].badge}</span>
            </div>

            <p className="text-sm text-slate-700 dark:text-slate-200 italic font-medium leading-relaxed">
              &ldquo;{testimonials[selectedQuote].quote}&rdquo;
            </p>

            <div className="flex items-center justify-between pt-2">
              <div>
                <span className="font-black text-xs text-slate-900 dark:text-white block">
                  {testimonials[selectedQuote].name}
                </span>
                <span className="text-[10px] text-slate-400 font-bold">
                  {testimonials[selectedQuote].role}
                </span>
              </div>

              <div className="flex items-center gap-1">
                {testimonials.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedQuote(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === selectedQuote ? "w-6 bg-indigo-600" : "w-2 bg-slate-300 dark:bg-slate-800"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Footer Section */}
      <section className="px-4 py-16 text-center space-y-6">
        <div className="max-w-3xl mx-auto space-y-4">
          <h2 className="text-3xl font-black text-slate-900 dark:text-white">
            Bắt Đầu Số Hóa Lớp Dạy Thêm Của Bạn Ngay Hôm Nay
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium max-w-lg mx-auto">
            Trải nghiệm toàn bộ tính năng quản lý lớp, tạo phiếu báo bài & quét trộn đề AI hoàn toàn miễn phí!
          </p>
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm rounded-2xl shadow-xl shadow-indigo-600/30 active:scale-95 cursor-pointer transition-all"
          >
            Tạo Tài Khoản Giáo Viên Ngay
          </button>
        </div>
      </section>

      {/* Footer Links with Real Functional Modals */}
      <footer className="py-8 px-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-center">
        <div className="max-w-7xl mx-auto space-y-4">
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-bold text-slate-600 dark:text-slate-400">
            <a
              href="https://www.facebook.com/phieuhoctaponline"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer flex items-center gap-1.5 transition-colors"
            >
              <span>Fanpage Facebook</span>
              <ExternalLink className="w-3 h-3" />
            </a>

            <span className="text-slate-300 dark:text-slate-800">&middot;</span>

            <button
              type="button"
              onClick={scrollToGuide}
              className="hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer transition-colors"
            >
              Hướng dẫn sử dụng
            </button>

            <span className="text-slate-300 dark:text-slate-800">&middot;</span>

            <button
              type="button"
              onClick={() => setIsPrivacyModalOpen(true)}
              className="hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer transition-colors"
            >
              Chính sách bảo mật
            </button>

            <span className="text-slate-300 dark:text-slate-800">&middot;</span>

            <button
              type="button"
              onClick={() => setIsSupportModalOpen(true)}
              className="hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer transition-colors"
            >
              Hỗ trợ Zalo / Messenger
            </button>
          </div>

          <div className="text-[11px] font-extrabold text-slate-400">
            Phiếu Học Tập © 2026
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

      {/* DEMO EXPORT MODAL */}
      <AnimatePresence>
        {showDemoModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDemoModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4 text-center"
            >
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Dựng Tệp PDF Nhận Xét Thành Công!
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Phiếu học tập của em <strong className="text-indigo-600">{previewName}</strong> đã hoàn thành. Hãy đăng ký tài khoản miễn phí để sử dụng thực tế cho lớp học của bạn!
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowDemoModal(false);
                    navigate("/login?mode=register");
                  }}
                  className="flex-1 py-2.5 bg-indigo-600 text-white font-black text-xs rounded-xl cursor-pointer"
                >
                  Đăng Ký Tài Khoản Miễn Phí
                </button>
                <button
                  type="button"
                  onClick={() => setShowDemoModal(false)}
                  className="py-2.5 px-4 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
                >
                  Đóng
                </button>
              </div>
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
