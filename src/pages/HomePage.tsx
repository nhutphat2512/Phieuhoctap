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
  Users2,
  Award,
  Zap,
  Clock,
  FileText,
  Check,
  Briefcase,
  ChevronRight,
  Download,
  Loader2,
  Smartphone
} from "lucide-react";

export default function HomePage() {
  const { theme, toggleTheme, currentUser } = useStore();
  const navigate = useNavigate();
  const [isDemoLoading, setIsDemoLoading] = useState(false);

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
            centerSlogan: 'Khởi nguồn tư duy, vững bước tương lai 🌟',
            address: '123 Đường Sư Vạn Hạnh, Quận 10, TP. Hồ Chí Minh',
            phone: '0909123456'
          };
          
          await setDoc(doc(db, "teachers", demoUsername), demoUser);
        }

        // 2. Thêm học sinh mẫu nếu chưa có học sinh nào của giáo viên demo trong user_data của demo-teacher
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

          await setDoc(doc(db, "user_data", 'u-demo-teacher'), {
            students: demoStudents,
            drafts: demoDrafts,
            certificates: [],
            schedules: [],
            deletedIds: [],
            updatedAt: new Date().toISOString()
          });
        }

        // 3. Tiến hành đăng nhập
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

  // Calculate dynamic metrics
  const totalSheets = classCount * studentCount * sessionsPerMonth;
  const manualHours = Math.round((totalSheets * 6) / 60); // 6 mins per sheet manual
  const systemHours = Math.round((totalSheets * 0.5) / 60); // 30 sec per sheet system
  const savedHours = Math.max(1, manualHours - systemHours);

  // Interactive testimonial state
  const [selectedQuote, setSelectedQuote] = useState(0);

  // Live Worksheet Simulator Sandbox states
  const [previewName, setPreviewName] = useState("Nguyễn Hoàng Nam");
  const [previewSubject, setPreviewSubject] = useState("Toán");
  const [previewScore, setPreviewScore] = useState(9);
  const [previewHomework, setPreviewHomework] = useState(true);
  const [previewBehavior, setPreviewBehavior] = useState("Hăng hái phát biểu");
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

  // Auto-update preset comments on subject change
  const handleSubjectChange = (sub: string) => {
    setPreviewSubject(sub);
    const presets = subjectPresets[sub];
    if (presets) {
      setPreviewComment(presets.comments[0]);
      setPreviewBehavior(presets.behaviors[0]);
    }
  };

  const triggerDemoExport = () => {
    setIsExportingDemo(true);
    setTimeout(() => {
      setIsExportingDemo(false);
      setShowDemoModal(true);
    }, 1200);
  };

  const testimonials = [
    {
      name: "Cô Minh Thư",
      role: "Giáo viên Tiếng Anh cấp THCS",
      avatar: "👩‍🏫",
      quote: "Trước đây tôi mất nhiều thời gian mỗi tối để ghi nhận điểm số, soạn lời nhận xét và liên lạc thủ công tới phụ huynh qua ứng dụng nhắn tin. Từ khi áp dụng hệ thống này, việc phát hành báo cáo học tập định dạng PDF chuẩn hóa chỉ mất chưa đầy một phút.",
      badge: "Tối ưu hóa 12 giờ/tuần"
    },
    {
      name: "Thầy Quốc Bảo",
      role: "Quản lý Trung tâm Đào tạo Toán",
      avatar: "👨‍🏫",
      quote: "Khi mở rộng quy mô lên nhiều lớp học, công tác đối soát học phí trở nên rất phức tạp. Tính năng tự động tạo mã QR thanh toán tích hợp biểu mẫu giao dịch giúp hoạt động quản trị của chúng tôi diễn ra vô cùng chuẩn xác.",
      badge: "Quản lý hơn 120 học viên"
    },
    {
      name: "Cô Thảo Nguyên",
      role: "Giáo viên Tiểu học chuyên môn Toán & Tiếng Việt",
      avatar: "👩‍🎨",
      quote: "Học sinh rất hợp tác với quy trình quét mã QR để ghi nhận chuyên cần khi vào lớp. Phụ huynh cũng nhận được phiếu báo bài trực tuyến có bố cục khoa học, rõ ràng, giúp tăng mức độ hài lòng và tin cậy.",
      badge: "99% Phụ huynh hài lòng"
    },
    {
      name: "Thầy Hoàng Lâm",
      role: "Giáo viên Vật Lý cấp THPT",
      avatar: "👨‍🎓",
      quote: "Công cụ quản lý chuyên cần bằng mã QR giúp nâng cao ý thức tự giác của học viên lớp luyện thi rất hiệu quả. Phụ huynh yên tâm theo dõi sát sao lộ trình chuyên cần nhờ tính năng thông báo tự động.",
      badge: "Quản lý lớp sĩ số 80+"
    },
    {
      name: "Cô Ánh Tuyết",
      role: "Giáo viên Ngữ Văn cấp THPT",
      avatar: "👩‍💻",
      quote: "Hệ thống sở hữu bộ mẫu nhận xét đa dạng và chuẩn mực sư phạm. Việc tuyển chọn và tinh chỉnh nội dung đánh giá giúp tôi tiết kiệm đáng kể thời gian mà vẫn đảm bảo tính cá nhân hóa cho từng phiếu học sinh.",
      badge: "Soạn lời phê chuẩn hóa"
    },
    {
      name: "Thầy Đức Minh",
      role: "Giáo viên Hóa Học cấp THPT",
      avatar: "👨‍🔬",
      quote: "Hệ thống tự động liên kết mã QR chuyển khoản học phí dựa trên số buổi chuyên cần thực tế đi học của học sinh, hỗ trợ tối đa việc loại bỏ sai sót số liệu sổ sách cuối tháng.",
      badge: "Đối soát tự động 100%"
    },
    {
      name: "Cô Hồng Hạnh",
      role: "Giáo viên Tiểu học & Quản lý bán trú",
      avatar: "👩‍💼",
      quote: "Ứng dụng vận hành ổn định và tối ưu tốt trên nền tảng di động. Sau khi chấm bài, tôi có thể cập nhật kết quả và chuyển tới phụ huynh một cách nhanh chóng, đồng bộ.",
      badge: "Giao diện tối ưu 10/10"
    }
  ];

  // Auto scroll testimonials
  useEffect(() => {
    const timer = setInterval(() => {
      setSelectedQuote((prev) => (prev + 1) % testimonials.length);
    }, 8000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-300 relative overflow-hidden font-sans">
      {/* Dynamic ambient background glow */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-400/10 dark:bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-teal-400/10 dark:bg-teal-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Navigation Header */}
      <nav className="sticky top-0 z-50 bg-white/70 dark:bg-slate-950/70 backdrop-blur-md border-b border-slate-100 dark:border-slate-850 px-3 py-2.5 sm:px-4 sm:py-3.5 transition-colors">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-1.5 sm:gap-2.5 cursor-pointer group transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]" onClick={() => navigate("/")}>
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl overflow-hidden flex items-center justify-center shadow-lg shadow-indigo-600/20 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 transition-all duration-300 group-hover:rotate-6 group-hover:scale-110">
              <img src="/logo.png" alt="Logo" className="w-full h-full object-contain p-1" referrerPolicy="no-referrer" />
            </div>
            <div>
              <span className="font-extrabold text-xs xs:text-sm sm:text-lg text-slate-900 dark:text-white tracking-tight flex items-center gap-1 sm:gap-2 leading-none transition-colors duration-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                Phiếu Học Tập <span className="hidden xs:inline-block text-[9px] sm:text-[10px] bg-indigo-100 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-400 font-black px-1.5 py-0.5 rounded-md ml-1">v2.1</span>
              </span>
              <p className="text-[10px] text-slate-450 dark:text-slate-505 font-semibold mt-0.5 transition-colors duration-200 group-hover:text-slate-600 dark:group-hover:text-slate-350 hidden sm:block">Quản lý lớp học thêm & phiếu nhận xét</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 xs:gap-2.5 sm:gap-4">
            {/* Download App / PWA */}
            <button
              id="pwa-install-nav-btn"
              onClick={() => setIsInstallModalOpen(true)}
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50/50 hover:bg-indigo-100/50 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/40 border border-indigo-100 dark:border-indigo-900/60 rounded-xl text-indigo-600 dark:text-indigo-400 font-extrabold text-[11px] cursor-pointer transition-all hover:scale-105 active:scale-95 duration-200"
              title="Tải App và Cài đặt ứng dụng Phiếu Học Tập"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Tải App về máy</span>
            </button>

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="p-1.5 sm:p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-850 text-slate-600 dark:text-slate-300 rounded-xl transition-all cursor-pointer hover:scale-110 active:scale-95 duration-200"
              title="Thay đổi giao diện sáng/tối"
            >
              {theme === "dark" ? <Sun className="w-4 sm:w-4.5 h-4 sm:h-4.5" /> : <Moon className="w-4 sm:w-4.5 h-4 sm:h-4.5" />}
            </button>

            {currentUser ? (
              <button
                onClick={() => navigate(currentUser.role === "admin" ? "/admin" : "/teacher")}
                className="px-3 sm:px-4 py-1.5 sm:py-2 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white font-bold text-[11px] sm:text-xs rounded-xl shadow-md cursor-pointer transition-all hover:scale-105 active:scale-95 duration-200 flex items-center gap-1 sm:gap-1.5 hover:shadow-indigo-600/30"
              >
                Vào Bảng Điều Khiển <ArrowRight className="w-3 sm:w-3.5 h-3 sm:h-3.5 transition-transform group-hover:translate-x-1" />
              </button>
            ) : (
              <>
                <button
                  onClick={handleDemoLogin}
                  disabled={isDemoLoading}
                  className="hidden xs:flex items-center gap-1 px-2.5 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 font-extrabold text-[11px] sm:text-xs rounded-xl border border-amber-500/20 dark:border-amber-400/30 cursor-pointer transition-all duration-200"
                >
                  {isDemoLoading ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Sparkles className="w-3 h-3 text-amber-500 animate-pulse" />
                  )}
                  <span>Dùng thử Demo</span>
                </button>
                <button
                  onClick={() => navigate("/login")}
                  className="px-2 sm:px-3.5 py-1.5 sm:py-2 text-slate-600 hover:text-indigo-600 dark:text-slate-350 dark:hover:text-indigo-400 font-bold text-[11px] sm:text-xs transition-all hover:scale-105 active:scale-95 duration-200 cursor-pointer"
                >
                  Đăng nhập
                </button>
                <button
                  onClick={() => navigate("/login?mode=register")}
                  className="px-3 sm:px-4 py-1.5 sm:py-2 bg-slate-900 hover:bg-black dark:bg-slate-800 dark:hover:bg-slate-705 text-white font-bold text-[11px] sm:text-xs rounded-xl transition-all hover:scale-105 active:scale-95 duration-200 cursor-pointer shadow-md hover:shadow-lg"
                >
                  Đăng ký ngay
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section with Live Simulator Sandbox */}
      <section className="relative px-4 pt-8 pb-12 md:py-16 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-6 text-left">
          <div className="inline-flex items-center gap-1.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 font-extrabold text-[10px] sm:text-[11px] px-3 py-1 rounded-full border border-indigo-100/50 dark:border-indigo-900/40 uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-spin" /> Giải pháp tối ưu cho giáo viên dạy tự do
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-5xl lg:text-6xl font-black text-slate-900 dark:text-white tracking-tight leading-none">
            Quản lý lớp dạy thêm thông minh
          </h1>

          <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm md:text-base max-w-2xl font-medium leading-relaxed">
            Hợp lý hóa mọi quy trình giảng dạy: Tự động khởi tạo phiếu kết quả, báo bài nhận xét thông minh, quét QR điểm danh nhanh và quản lý học phí trực quan. Mang lại tính chuyên nghiệp tuyệt đối cho phụ huynh học sinh.
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              onClick={() => navigate("/login")}
              className="px-5 py-3 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white font-extrabold text-xs sm:text-sm rounded-xl transition-all shadow-lg shadow-indigo-600/20 active:scale-95 flex items-center gap-2 cursor-pointer hover:scale-105 hover:shadow-xl hover:shadow-indigo-600/35 group"
            >
              Trải nghiệm lớp học ngay <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
            {!currentUser && (
              <button
                onClick={handleDemoLogin}
                disabled={isDemoLoading}
                className="px-4 py-3 bg-gradient-to-tr from-amber-500/15 to-orange-500/15 dark:from-amber-400/15 dark:to-orange-400/15 border border-amber-500/40 dark:border-amber-400/45 text-amber-700 dark:text-amber-400 font-extrabold text-xs sm:text-sm rounded-xl transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer hover:scale-105 hover:bg-amber-500/25"
              >
                {isDemoLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
                )}
                <span>Dùng thử nhanh bản Demo 🌟</span>
              </button>
            )}
            <button
              onClick={() => setIsInstallModalOpen(true)}
              className="px-4 py-3 bg-indigo-50 hover:bg-indigo-100 dark:bg-slate-900 text-indigo-700 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/60 font-extrabold text-xs sm:text-sm rounded-xl transition-all cursor-pointer hover:scale-105 active:scale-95 flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" /> Tải App / Cài đặt
            </button>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200/50 dark:border-slate-850">
            <div className="space-y-1">
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">99%+</div>
              <p className="text-[10px] sm:text-[11px] text-slate-450 dark:text-slate-505 font-bold tracking-tight">PHỤ HUYNH HÀI LÒNG</p>
            </div>
            <div className="space-y-1">
              <div className="text-xl sm:text-2xl font-black text-indigo-600 dark:text-indigo-400">30 Giây</div>
              <p className="text-[10px] sm:text-[11px] text-slate-450 dark:text-slate-505 font-bold tracking-tight">XUẤT PHIẾU ĐÁNH GIÁ</p>
            </div>
            <div className="space-y-1">
              <div className="text-xl sm:text-2xl font-black text-teal-600 dark:text-teal-400">97%</div>
              <p className="text-[10px] sm:text-[11px] text-slate-450 dark:text-slate-505 font-bold tracking-tight">HỌC SINH TIẾN BỘ</p>
            </div>
          </div>
        </div>

        {/* Live Interactive Worksheet Sandbox Column */}
        <div className="lg:col-span-6 relative w-full">
          <div className="absolute inset-0 bg-indigo-500/5 rounded-3xl border border-indigo-500/10 blur-xl pointer-events-none" />
          
          <div className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 rounded-2xl shadow-xl overflow-hidden">
            {/* Sandbox Header / Info tab */}
            <div className="bg-slate-50 dark:bg-slate-950 px-4 py-3 border-b border-slate-200 dark:border-slate-850 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-pulse" />
                <span className="text-[11px] font-black uppercase text-slate-700 dark:text-slate-350 tracking-wider flex items-center gap-1">
                  Trình thử nghiệm phiếu trực quan <Sparkles className="w-3 h-3 text-amber-500" />
                </span>
              </div>
              <span className="text-[10px] bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400 px-2 py-0.5 rounded font-bold">
                Xem Thử Kết Quả Live
              </span>
            </div>

            <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-5">
              {/* Controls Column */}
              <div className="md:col-span-5 space-y-3">
                <h4 className="text-xs font-black text-slate-800 dark:text-slate-250 flex items-center gap-1 pb-1 border-b border-slate-100 dark:border-slate-800/80">
                  <Zap className="w-3.5 h-3.5 text-amber-500" /> Nhập thông tin
                </h4>

                {/* Input Name */}
                <div className="space-y-1 text-left">
                  <label className="text-[10px] font-bold text-slate-450">Tên học sinh:</label>
                  <input
                    type="text"
                    value={previewName}
                    onChange={(e) => setPreviewName(e.target.value)}
                    maxLength={24}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    placeholder="Nguyễn Hoàng Nam"
                  />
                </div>

                {/* Subject Selector */}
                <div className="space-y-1 text-left">
                  <label className="text-[10px] font-bold text-slate-450">Môn học:</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {["Toán", "Tiếng Anh", "Tiếng Việt"].map((sub) => (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => handleSubjectChange(sub)}
                        className={`py-1 text-[10px] font-black rounded-md border transition-all cursor-pointer ${
                          previewSubject === sub
                            ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                            : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-850 hover:bg-slate-100 dark:hover:bg-slate-850 text-slate-600 dark:text-slate-350"
                        }`}
                      >
                        {sub}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Score Slider */}
                <div className="space-y-1 text-left">
                  <div className="flex justify-between items-center text-[10px] font-bold">
                    <span className="text-slate-450">Điểm số:</span>
                    <span className="text-indigo-600 dark:text-indigo-400 font-extrabold">{previewScore}/10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    step="0.5"
                    value={previewScore}
                    onChange={(e) => setPreviewScore(parseFloat(e.target.value))}
                    className="w-full accent-indigo-600 dark:accent-indigo-500 bg-slate-100 dark:bg-slate-950 h-1 rounded-lg outline-none appearance-none cursor-pointer"
                  />
                </div>

                {/* Checklist homework & behavior */}
                <div className="space-y-2 text-left pt-1">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="preview_hw"
                      checked={previewHomework}
                      onChange={(e) => setPreviewHomework(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5 cursor-pointer"
                    />
                    <label htmlFor="preview_hw" className="text-[10px] font-bold text-slate-500 cursor-pointer select-none">
                      Hoàn thành BTVN
                    </label>
                  </div>

                  {/* Quick Preset Comment selections */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-450">Mẫu nhận xét nhanh:</label>
                    <select
                      value={previewComment}
                      onChange={(e) => setPreviewComment(e.target.value)}
                      className="w-full px-1.5 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 text-[10px] font-medium rounded-lg outline-none focus:border-indigo-500"
                    >
                      {subjectPresets[previewSubject]?.comments.map((cm, idx) => (
                        <option key={idx} value={cm}>
                          Nhận xét mẫu {idx + 1}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Dynamic Worksheet Preview Card */}
              <div className="md:col-span-7 bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-150 dark:border-slate-850 flex flex-col justify-between">
                <div className="space-y-3 text-left">
                  {/* Decorative school header */}
                  <div className="flex items-center justify-between pb-2 border-b border-dashed border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-1.5">
                      <div className="w-5 h-5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400 flex items-center justify-center text-[10px] font-black">
                        🎓
                      </div>
                      <span className="text-[9px] font-black text-slate-500 uppercase tracking-tight">
                        LỚP HỌC CHUYÊN NGHIỆP
                      </span>
                    </div>
                    <span className="text-[8px] font-mono text-slate-450">Mã phiếu: #9901</span>
                  </div>

                  {/* Student Title Block */}
                  <div>
                    <h5 className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Phiếu Kết Quả Học Tập</h5>
                    <div className="text-sm font-black text-slate-900 dark:text-white mt-0.5 truncate">
                      {previewName || "Học sinh chưa điền tên"}
                    </div>
                  </div>

                  {/* Core Metrics Visual blocks */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 p-2 rounded-lg flex flex-col justify-center items-center">
                      <span className="text-[8px] text-slate-450 font-bold uppercase">Môn {previewSubject}</span>
                      <span className={`text-base font-black ${previewScore >= 8 ? "text-emerald-600 dark:text-emerald-400" : previewScore >= 5 ? "text-indigo-600" : "text-amber-600"}`}>
                        {previewScore} / 10
                      </span>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 p-2 rounded-lg flex flex-col justify-center items-center text-center">
                      <span className="text-[8px] text-slate-450 font-bold uppercase">Bài Tập Về Nhà</span>
                      <span className={`text-[10px] font-black mt-0.5 ${previewHomework ? "text-emerald-600" : "text-rose-500"}`}>
                        {previewHomework ? "✓ Hoàn thành" : "✗ Chưa hoàn thành"}
                      </span>
                    </div>
                  </div>

                  {/* Comment Bubble styled like real app */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 p-2.5 rounded-lg space-y-1">
                    <span className="text-[8px] text-indigo-600 dark:text-indigo-400 font-black uppercase tracking-wider block">
                      Lời phê của Giáo Viên:
                    </span>
                    <p className="text-[10px] text-slate-650 dark:text-slate-300 italic leading-normal font-semibold">
                      &ldquo;{previewComment}&rdquo;
                    </p>
                  </div>
                </div>

                {/* Try Export Demo action button */}
                <div className="pt-3">
                  <button
                    onClick={triggerDemoExport}
                    disabled={isExportingDemo}
                    className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white font-extrabold text-[11px] rounded-lg shadow transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-80"
                  >
                    {isExportingDemo ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang dựng PDF chuyên nghiệp...
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" /> Xuất thử file PDF nhận xét này
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 🌟 HƯỚNG DẪN NHANH & VIDEO DEMO TRỰC QUAN */}
      <section className="px-4 py-8 max-w-7xl mx-auto">
        <InteractiveGuide />
      </section>

      {/* COMBINED Space-Saving Features, Calculator, and Testimonials Dashboard */}
      <section id="features-dashboard" className="px-4 py-12 bg-white dark:bg-slate-900 border-t border-b border-slate-100 dark:border-slate-850 transition-colors">
        <div className="max-w-7xl mx-auto space-y-10">
          
          <div className="text-center max-w-3xl mx-auto space-y-2">
            <span className="text-xs text-indigo-600 dark:text-indigo-400 font-black uppercase tracking-widest bg-indigo-50 dark:bg-indigo-950/50 px-3 py-1 rounded-full">
              Hệ thống số hóa toàn diện & phản hồi thực tế
            </span>
            <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
              Bảng quản lý lớp học tinh gọn
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium max-w-xl mx-auto">
              Vừa số hóa quản lý lớp học chuyên nghiệp, vừa kiểm soát hiệu suất thời gian và lưu lại phản hồi thực tế chất lượng từ các đồng nghiệp.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            
            {/* Column 1: Tighter Features List (lg:col-span-4) */}
            <div className="lg:col-span-4 space-y-4 flex flex-col justify-between">
              <div>
                <h3 className="text-base font-black text-slate-800 dark:text-slate-100 text-left flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <CheckCircle className="w-4.5 h-4.5 text-indigo-600" /> Tính năng lõi chuyên biệt
                </h3>

                <div className="grid grid-cols-1 gap-3 mt-4">
                  
                  {/* Compact Feature 1 */}
                  <div 
                    onClick={() => navigate("/login")}
                    className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-150 dark:border-slate-850 hover:border-indigo-500/50 hover:shadow transition-all duration-300 cursor-pointer group text-left flex gap-3 items-start"
                  >
                    <div className="w-8 h-8 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-lg flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        Sắp Lịch & Sỹ Số Lớp
                      </h4>
                      <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-snug font-semibold mt-0.5">
                        Quản lý phân loại lớp học biệt lập. Xem lịch học cố định trực quan để phân phối rèn luyện.
                      </p>
                    </div>
                  </div>

                  {/* Compact Feature 2 */}
                  <div 
                    onClick={() => navigate("/login")}
                    className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-150 dark:border-slate-850 hover:border-indigo-500/50 hover:shadow transition-all duration-300 cursor-pointer group text-left flex gap-3 items-start"
                  >
                    <div className="w-8 h-8 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-lg flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        Tạo Phiếu Nhận Xét Nhanh
                      </h4>
                      <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-snug font-semibold mt-0.5">
                        Ghi điểm, chuyên cần, BTVN và tự động xuất tệp PDF lời phê cực đẹp qua vài lượt chọn.
                      </p>
                    </div>
                  </div>

                  {/* Compact Feature 3 */}
                  <div 
                    onClick={() => navigate("/login")}
                    className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-150 dark:border-slate-850 hover:border-indigo-500/50 hover:shadow transition-all duration-300 cursor-pointer group text-left flex gap-3 items-start"
                  >
                    <div className="w-8 h-8 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-lg flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                      <QrCode className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        Điểm Danh Quét Mã QR
                      </h4>
                      <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-snug font-semibold mt-0.5">
                        Xuất mã QR thẻ học sinh thông minh. Các con tự quét khi đến lớp để ghi nhận chuyên cần chuẩn xác.
                      </p>
                    </div>
                  </div>

                  {/* Compact Feature 4 */}
                  <div 
                    onClick={() => navigate("/login")}
                    className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-150 dark:border-slate-850 hover:border-indigo-500/50 hover:shadow transition-all duration-300 cursor-pointer group text-left flex gap-3 items-start"
                  >
                    <div className="w-8 h-8 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-lg flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        Quản Lý Học Phí & QR Pay
                      </h4>
                      <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-snug font-semibold mt-0.5">
                        Báo cáo nộp học phí cực kỳ trực quan theo lượt buổi. Tự động kết nối QR thanh toán chính xác.
                      </p>
                    </div>
                  </div>

                </div>
              </div>
            </div>

            {/* Column 2: Time Saving Interactive Estimator Calculator (lg:col-span-4) */}
            <div className="lg:col-span-4 bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-950 text-white rounded-2xl p-5 border border-slate-800 shadow-xl relative overflow-hidden flex flex-col justify-between">
              <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />
              
              <div className="space-y-4">
                <div className="text-left space-y-1">
                  <span className="text-[9px] text-teal-400 font-bold tracking-widest uppercase bg-teal-950 px-2 py-0.5 rounded border border-teal-900">
                    Bản Tính Tiết Kiệm Thời Gian
                  </span>
                  <h4 className="text-xs sm:text-sm font-black">Lớp dạy thêm của bạn sẽ tối ưu ra sao?</h4>
                </div>

                {/* Calculator sliders in a clean vertical stack */}
                <div className="space-y-3.5 py-1 text-left">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-bold">
                      <span className="text-indigo-250">Số lớp dạy:</span>
                      <span className="text-teal-350 font-black">{classCount} lớp</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={classCount}
                      onChange={(e) => setClassCount(parseInt(e.target.value))}
                      className="w-full accent-teal-400 bg-slate-800 h-1 rounded outline-none cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-bold">
                      <span className="text-indigo-250">Sĩ số trung bình:</span>
                      <span className="text-teal-350 font-black">{studentCount} học sinh</span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="40"
                      value={studentCount}
                      onChange={(e) => setStudentCount(parseInt(e.target.value))}
                      className="w-full accent-teal-400 bg-slate-800 h-1 rounded outline-none cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-bold">
                      <span className="text-indigo-250 font-medium">Số buổi/tháng:</span>
                      <span className="text-teal-350 font-black">{sessionsPerMonth} buổi</span>
                    </div>
                    <input
                      type="range"
                      min="4"
                      max="16"
                      value={sessionsPerMonth}
                      onChange={(e) => setSessionsPerMonth(parseInt(e.target.value))}
                      className="w-full accent-teal-400 bg-slate-800 h-1 rounded outline-none cursor-pointer"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <div className="p-2 bg-slate-900/60 rounded-xl border border-slate-800 text-center">
                    <p className="text-[8px] text-slate-450 font-bold uppercase tracking-wider">Thủ công (6p/phiếu)</p>
                    <div className="text-[13px] font-black text-rose-400 mt-0.5">{manualHours}h / tháng</div>
                  </div>

                  <div className="p-2 bg-indigo-950/20 rounded-xl border border-indigo-900/30 text-center">
                    <p className="text-[8px] text-indigo-300 font-bold uppercase tracking-wider">Hệ thống (30s/phiếu)</p>
                    <div className="text-[13px] font-black text-teal-400 mt-0.5">{systemHours}h / tháng</div>
                  </div>
                </div>

                <div className="bg-emerald-950/20 p-2.5 rounded-xl border border-emerald-900/30 flex items-center gap-2.5">
                  <div className="text-left leading-tight">
                    <h5 className="text-[9px] font-black text-white">Tiết kiệm khoảng:</h5>
                    <span className="text-[11px] font-black text-teal-350">{savedHours} giờ rảnh rỗi / tháng!</span>
                  </div>
                </div>

                <button
                  onClick={() => navigate("/login")}
                  className="w-full py-2 bg-gradient-to-r from-teal-500 to-indigo-600 hover:from-teal-600 hover:to-indigo-700 text-white font-extrabold text-[10px] rounded-lg shadow-lg cursor-pointer transition-all duration-200 hover:scale-[1.02]"
                >
                  Nhận quyền lưu và quản lý lớp miễn phí ngay
                </button>
              </div>
            </div>

            {/* Column 3: Interactive Testimonials Grid / Carousel (lg:col-span-4) - CLEANED OF ICONS */}
            <div className="lg:col-span-4 space-y-4 flex flex-col justify-between">
              <div>
                <h3 className="text-base font-black text-slate-800 dark:text-slate-100 text-left pb-2 border-b border-slate-100 dark:border-slate-800">
                  Thầy Cô đang nói gì?
                </h3>
                
                {/* Active testimonial card */}
                <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-150 dark:border-slate-850 shadow-sm relative min-h-[165px] flex flex-col justify-between transition-colors">
                  <span className="absolute top-1.5 right-3 text-3xl text-indigo-200/50 dark:text-indigo-900/40 font-serif select-none pointer-events-none">“</span>
                  
                  <div className="text-slate-650 dark:text-slate-300 text-[11px] leading-relaxed font-semibold text-left italic">
                    &ldquo;{testimonials[selectedQuote]?.quote}&rdquo;
                  </div>
                  
                  <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-150 dark:border-slate-800">
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-left">
                        <h4 className="text-[11px] font-black text-slate-900 dark:text-white leading-tight">
                          {testimonials[selectedQuote]?.name}
                        </h4>
                        <p className="text-[9px] text-slate-450 dark:text-slate-505 font-bold leading-tight">
                          {testimonials[selectedQuote]?.role}
                        </p>
                      </div>
                    </div>
                    <span className="text-[9px] bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-extrabold px-1.5 py-0.5 rounded text-right shrink-0">
                      {testimonials[selectedQuote]?.badge}
                    </span>
                  </div>
                </div>
              </div>

              {/* Selector & Controller - showing we have a LOT of reviews */}
              <div className="space-y-2 text-left pt-2">
                <span className="text-[9px] font-bold text-slate-450 uppercase tracking-wider block">
                  Đánh giá khác ({testimonials.length} thầy cô nhiệt huyết):
                </span>
                
                {/* Row of clickable teacher names WITHOUT icons */}
                <div className="flex flex-wrap gap-1.5">
                  {testimonials.map((t, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedQuote(idx)}
                      className={`p-1.5 px-2 rounded-lg border flex items-center transition-all cursor-pointer ${
                        idx === selectedQuote
                          ? "bg-indigo-600 dark:bg-indigo-500 border-indigo-600 dark:border-indigo-500 text-white shadow-md shadow-indigo-600/10 scale-105"
                          : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-850 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300"
                      }`}
                      title={`${t.name} - ${t.role}`}
                    >
                      <span className="text-[9.5px] font-extrabold truncate">
                        {t.name}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Auto Play Indicators */}
                <div className="flex items-center gap-1 pt-1 justify-center">
                  {testimonials.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedQuote(idx)}
                      className={`h-1 rounded-full transition-all duration-300 cursor-pointer ${
                        idx === selectedQuote ? "bg-indigo-600 dark:bg-indigo-500 w-4" : "bg-slate-200 dark:bg-slate-850 w-1"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Ultimate CTA Section */}
      <section className="px-4 py-16 bg-gradient-to-b from-white to-indigo-50/20 dark:from-slate-900 dark:to-slate-950 border-t border-slate-200/50 dark:border-slate-850/80 transition-colors">
        <div className="max-w-4xl mx-auto text-center space-y-5">
          <div className="w-11 h-11 bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center mx-auto shadow-sm transition-transform duration-300 hover:rotate-12 hover:scale-110">
            <GraduationCap className="w-5.5 h-5.5" />
          </div>
          
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
            Nâng tầm lớp dạy học thêm của bạn hôm nay
          </h2>
          
          <p className="text-[11px] sm:text-xs md:text-sm text-slate-500 dark:text-slate-400 max-w-lg mx-auto font-medium leading-relaxed">
            Tốn ít thời gian chấm bài & nhắn tin báo cáo hơn. Dành trọn tâm huyết giảng dạy để cùng học trò chinh phục những bài Toán, bài Văn, ngoại ngữ điểm cao.
          </p>

          <div className="pt-2">
            <button
              onClick={() => navigate("/login")}
              className="px-6 py-3.5 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white font-black text-xs sm:text-sm rounded-xl shadow-md transition-all shadow-indigo-600/20 active:scale-95 inline-flex items-center gap-1.5 cursor-pointer hover:scale-105 hover:shadow-xl hover:shadow-indigo-600/30 duration-200 group"
            >
              Vào Thử Nghiệm Ngay <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      </section>

      {/* Clean elegant minimal footer */}
      <footer className="py-8 px-4 border-t border-slate-200/50 dark:border-slate-850/85 bg-slate-50 dark:bg-slate-950/30">
        <div className="max-w-7xl mx-auto flex flex-col items-center justify-center gap-5 text-center">
          
          {/* Centered links section */}
          <div className="flex flex-wrap justify-center items-center gap-x-5 gap-y-2 text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
            <a 
              href="https://www.facebook.com/phieuhoctaponline" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer flex items-center gap-1.5 hover:underline transition-colors"
            >
              Fanpage Facebook
            </a>
            <span className="text-slate-300 dark:text-slate-800 select-none">&middot;</span>
            <span className="hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer transition-colors">Hướng dẫn</span>
            <span className="text-slate-300 dark:text-slate-800 select-none">&middot;</span>
            <span className="hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer transition-colors">Chính sách bảo mật</span>
            <span className="text-slate-300 dark:text-slate-800 select-none">&middot;</span>
            <span className="hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer transition-colors">Hỗ trợ Zalo/Messenger</span>
          </div>

          {/* Centered Copyright & Brand */}
          <div className="max-w-xl mx-auto">
            <span className="text-[11px] font-extrabold text-slate-750 dark:text-slate-300 block">
              Phiếu Học Tập © 2026
            </span>
          </div>
        </div>
      </footer>

      {/* Demo Export Success Dialog / Modal */}
      <AnimatePresence>
        {showDemoModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDemoModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />

            {/* Modal Body */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5 sm:p-6 w-full max-w-lg shadow-2xl space-y-4 text-center"
            >
              {/* Star Badge */}
              <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto text-xl shadow">
                🎉
              </div>

              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  Dựng tệp PDF nhận xét thành công!
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                  Bản mẫu phiếu báo học tập của em <span className="font-extrabold text-indigo-600 dark:text-indigo-400">{previewName}</span> đã được chuyển đổi tối ưu kích thước chuẩn hóa A5/A4 sẵn sàng in ấn.
                </p>
              </div>

              {/* Mini Preview Mockup */}
              <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl space-y-2 text-left relative overflow-hidden">
                <div className="absolute top-1 right-1 bg-indigo-600 text-white font-black text-[8px] px-1 rounded uppercase">
                  Bản Thử
                </div>
                <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold border-b border-dashed border-slate-200 dark:border-slate-800 pb-1.5">
                  <span>Phiếu Học Tập Online</span>
                  <span>Mã: TRIAL_DEMO</span>
                </div>
                <div className="text-[11px] font-black text-slate-800 dark:text-slate-100">
                  Học sinh: {previewName} &middot; Môn {previewSubject}
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10px] font-bold">
                  <div className="p-1.5 bg-white dark:bg-slate-900 rounded border border-slate-150 dark:border-slate-800">
                    Điểm: <span className="text-indigo-600">{previewScore}</span>
                  </div>
                  <div className="p-1.5 bg-white dark:bg-slate-900 rounded border border-slate-150 dark:border-slate-800">
                    BTVN: <span className="text-emerald-600">{previewHomework ? "Đạt" : "Chưa đạt"}</span>
                  </div>
                </div>
                <p className="text-[9px] text-slate-500 italic truncate font-semibold">
                  &ldquo;{previewComment}&rdquo;
                </p>
              </div>

              {/* Prompt to register */}
              <div className="bg-indigo-50 dark:bg-indigo-950/40 p-3 rounded-xl border border-indigo-100 dark:border-indigo-900/30 text-xs text-indigo-700 dark:text-indigo-300 font-semibold leading-relaxed">
                🔔 Để quản lý danh sách học sinh thực tế, gửi kết quả trực tuyến qua Zalo nhanh gọn và lưu trữ lịch sử phiếu học tập không giới hạn, hãy tạo tài khoản miễn phí của bạn!
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                <button
                  onClick={() => {
                    setShowDemoModal(false);
                    navigate("/login?mode=register");
                  }}
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs sm:text-sm rounded-xl transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  Đăng ký tài khoản (Miễn phí)
                </button>
                <button
                  onClick={() => setShowDemoModal(false)}
                  className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl transition-all cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      
      {/* Floating Mascot Donate Button */}
      <DonateButton />

      {/* App Download / Installation Modal (PWA & Native Guides) */}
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
