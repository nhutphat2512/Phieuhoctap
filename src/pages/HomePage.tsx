import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { useStore } from "../store";
import DonateButton from "../components/DonateButton";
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
  ChevronRight
} from "lucide-react";

export default function HomePage() {
  const { theme, toggleTheme, currentUser } = useStore();
  const navigate = useNavigate();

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

  const testimonials = [
    {
      name: "Cô Minh Thư",
      role: "Giáo viên Tiếng Anh cấp THCS (Tự do)",
      avatar: "👩‍🏫",
      quote: "Trước đây tôi tốn cả tiếng đồng hồ mỗi tối để chấm điểm, nhận xét và nhắn tin từng nhóm Zalo phụ huynh. Từ khi dùng hệ thống này, tôi tạo phiếu đánh giá xuất sắc bằng PDF chỉ trong 30 giây!",
      badge: "Tiết kiệm 12h/tuần"
    },
    {
      name: "Thầy Quốc Bảo",
      role: "Chủ Trung tâm Toán Tư Duy",
      avatar: "👨‍🏫",
      quote: "Khi mở rộng lên 5 lớp dạy thêm, việc đối soát học phí là cực hình. Tính năng tự tạo mã QR và báo cáo thu chi hàng tháng giúp trung tâm chúng tôi hoạt động vô cùng trơn tru.",
      badge: "Quản lý 120 học sinh"
    },
    {
      name: "Cô Thảo Nguyên",
      role: "Giáo viên Toán & Tiếng Việt Tiểu học",
      avatar: "👩‍🎨",
      quote: "Các em học sinh rất thích quét mã QR điểm danh mỗi khi đến lớp. Phụ huynh cũng nhận được phiếu báo bài qua Zalo vô cùng chỉn chu, chuyên nghiệp như trường quốc tế.",
      badge: "99% Phụ huynh hài lòng"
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
          <div className="flex items-center gap-2 sm:gap-2.5 cursor-pointer group transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]" onClick={() => navigate("/")}>
            <div className="w-8.5 h-8.5 sm:w-10 sm:h-10 rounded-xl overflow-hidden flex items-center justify-center shadow-lg shadow-indigo-600/20 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 transition-all duration-300 group-hover:rotate-6 group-hover:scale-110">
              <img src="/logo.png" alt="Logo" className="w-full h-full object-contain p-1" referrerPolicy="no-referrer" />
            </div>
            <div>
              <span className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white tracking-tight flex items-center gap-2 sm:gap-2.5 leading-none transition-colors duration-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                Phiếu Học Tập <span className="text-[9px] sm:text-[10px] bg-indigo-100 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-400 font-black px-1.5 py-0.5 rounded-md ml-1">v2.1</span>
              </span>
              <p className="text-[10px] text-slate-450 dark:text-slate-505 font-semibold mt-0.5 transition-colors duration-200 group-hover:text-slate-600 dark:group-hover:text-slate-350 hidden sm:block">Quản lý lớp học thêm & phiếu nhận xét</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4">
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

      {/* Hero Section */}
      <section className="relative px-4 pt-10 pb-16 md:py-20 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-6 text-left">
          <div className="inline-flex items-center gap-1.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 font-extrabold text-[11px] px-3 py-1 rounded-full border border-indigo-100/50 dark:border-indigo-900/40 uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-spin" /> Giải pháp tối ưu cho giáo viên dạy tự do
          </div>

          <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-slate-900 dark:text-white tracking-tight leading-none">
            Quản lý thông minh. <br />
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-teal-500 dark:from-indigo-400 dark:via-purple-400 dark:to-teal-400 bg-clip-text text-transparent">
              Hiện đại hóa lớp dạy thêm
            </span>
          </h1>

          <p className="text-slate-600 dark:text-slate-300 text-sm md:text-base max-w-2xl font-medium leading-relaxed">
            Hợp lý hóa mọi quy trình giảng dạy: Tự động khởi tạo phiếu kết quả, báo bài nhận xét thông minh, quét QR điểm danh nhanh và quản lý học phí trực quan. Mang lại tính chuyên nghiệp tuyệt đối cho phụ huynh học sinh.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={() => navigate("/login")}
              className="px-6 py-3.5 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white font-extrabold text-sm rounded-xl transition-all shadow-lg shadow-indigo-600/20 active:scale-95 flex items-center gap-2 cursor-pointer hover:scale-105 hover:shadow-xl hover:shadow-indigo-600/35 group"
            >
              Trải nghiệm lớp học ngay <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
            <button
              onClick={() => {
                const el = document.getElementById("features-calculator");
                el?.scrollIntoView({ behavior: "smooth" });
              }}
              className="px-5 py-3.5 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-indigo-50/50 dark:hover:bg-slate-800/80 border border-slate-200/60 dark:border-slate-800/80 font-bold text-sm rounded-xl transition-all cursor-pointer hover:border-indigo-400 dark:hover:border-indigo-800/80 hover:text-indigo-600 dark:hover:text-indigo-400 hover:scale-105 active:scale-95 hover:shadow-sm"
            >
              Xem tính toán tiết kiệm
            </button>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200/50 dark:border-slate-850">
            <div className="space-y-1">
              <div className="text-2xl font-black text-slate-900 dark:text-white">99%+</div>
              <p className="text-[11px] text-slate-450 dark:text-slate-505 font-bold tracking-tight">PHỤ HUYNH HÀI LÒNG</p>
            </div>
            <div className="space-y-1">
              <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400">30 Giây</div>
              <p className="text-[11px] text-slate-450 dark:text-slate-505 font-bold tracking-tight">XUẤT PHIẾU ĐÁNH GIÁ</p>
            </div>
            <div className="space-y-1">
              <div className="text-2xl font-black text-teal-600 dark:text-teal-400">0đ</div>
              <p className="text-[11px] text-slate-450 dark:text-slate-505 font-bold tracking-tight">KHOẢN PHÍ ẨN GIẤU</p>
            </div>
          </div>
        </div>

        {/* Hero Decorative Visual (Floating Interactive Mockup Card Grid) */}
        <div className="lg:col-span-5 relative w-full h-[380px] md:h-[420px] flex items-center justify-center">
          <div className="absolute inset-0 bg-indigo-500/5 rounded-3xl border border-indigo-500/10 blur-xl pointer-events-none" />
          
          {/* Decorative floating grids */}
          <div className="absolute top-0 right-4 w-24 h-24 bg-teal-500/10 rounded-full blur-2xl" />
          <div className="absolute -bottom-6 left-4 w-32 h-32 bg-purple-500/10 rounded-full blur-2xl" />

          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.6 }}
            className="relative w-full max-w-sm space-y-4"
          >
            {/* Attendance QR Card */}
            <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/60 dark:border-slate-805 shadow-xl rotate-[-2deg] hover:rotate-0 transition-all duration-300">
              <div className="flex items-center justify-between mb-3.5">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-lg">
                    <QrCode className="w-4 h-4" />
                  </span>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">Điểm danh thông minh</h4>
                    <p className="text-[9px] text-slate-400 mt-0.5">Lớp Toán Tư Duy - Thứ 2</p>
                  </div>
                </div>
                <span className="text-[9px] bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded-full font-extrabold uppercase tracking-wide">
                  Đã quét QR
                </span>
              </div>
              <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-950/60 p-2 rounded-xl border border-slate-100 dark:border-slate-850">
                <span className="text-[10px] text-slate-500 font-semibold">Học sinh: Nguyễn Hoàng Nam</span>
                <span className="text-[10px] text-emerald-600 font-extrabold">Có mặt lúc 17:32</span>
              </div>
            </div>

            {/* Assessment Worksheet Review Card */}
            <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/60 dark:border-slate-805 shadow-xl translate-x-4 md:translate-x-8 rotate-[2deg] hover:rotate-0 transition-all duration-300">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-lg">
                    <Award className="w-4 h-4" />
                  </span>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">Phiếu Đánh Giá Học Tập</h4>
                    <p className="text-[9px] text-slate-500 mt-0.5">Số: 2312 - Xuất PDF thành công</p>
                  </div>
                </div>
                <Sparkles className="w-4 h-4 text-amber-500" />
              </div>
              
              <div className="space-y-1.5 border-t border-slate-100 dark:border-slate-850 pt-3">
                <div className="flex justify-between text-[10px] font-bold">
                  <span className="text-slate-500">Chuyên cần:</span>
                  <span className="text-emerald-600 font-black">10/10 (Xuất sắc)</span>
                </div>
                <div className="flex justify-between text-[10px] font-bold">
                  <span className="text-slate-500">Bài tập về nhà:</span>
                  <span className="text-indigo-600 dark:text-indigo-400 font-black">Hoàn thành tốt</span>
                </div>
                <p className="text-[9px] bg-slate-50 dark:bg-slate-950/60 p-2 border border-slate-100 dark:border-slate-850 rounded-lg text-slate-600 dark:text-slate-300 leading-relaxed italic">
                  &ldquo;Con chú ý lắng nghe, tư duy Toán nhanh, nắm chắc bài phân số.&rdquo;
                </p>
              </div>
            </div>

            {/* Tuition balance bar mini-card */}
            <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/60 dark:border-slate-805 shadow-lg -translate-x-4 rotate-[-1deg] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-ping" />
                <span className="text-[10px] font-extrabold text-slate-700 dark:text-slate-200">Báo cáo học phí tự động</span>
              </div>
              <span className="text-[10px] font-mono text-indigo-700 dark:text-indigo-400 font-extrabold bg-indigo-50 dark:bg-indigo-950/50 px-2 py-0.5 rounded">
                +15.2M / Tháng
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Bento Grid Feature Section */}
      <section className="px-4 py-16 bg-white dark:bg-slate-900 border-t border-b border-slate-100 dark:border-slate-850 transition-colors">
        <div className="max-w-7xl mx-auto space-y-12">
          
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="text-xs text-indigo-600 dark:text-indigo-400 font-black uppercase tracking-widest bg-indigo-50 dark:bg-indigo-950/50 px-3.5 py-1.5 rounded-full">
              Hệ Thống Tính Năng Toàn Diện
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
              Tất cả những gì bạn cần cho một lớp học hoàn hảo
            </h2>
            <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 font-medium">
              Thiết kế dành riêng cho quý Thầy Cô dạy ôn tập kiến thức, rèn luyện kỹ năng, ôn thi chuyển cấp hoặc ôn thi Đại học.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Feature 1 */}
            <div 
              onClick={() => navigate("/login")}
              className="p-6 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200/40 dark:border-slate-850/60 hover:shadow-xl hover:scale-[1.02] hover:-translate-y-1 hover:border-indigo-500/50 dark:hover:border-indigo-500/50 transition-all duration-300 flex flex-col justify-between cursor-pointer group"
            >
              <div>
                <div className="w-11 h-11 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-xl flex items-center justify-center mb-5 shadow-sm">
                  <Calendar className="w-5.5 h-5.5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">Thứ Tự & Sắp Lịch</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                  Tổ chức học sinh theo từng Lớp học biệt lập. Thiết lập lịch học cố định, quản lý danh sách học sinh sĩ số rõ ràng.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-200/40 dark:border-slate-850 flex items-center text-[11px] text-rose-600 font-bold gap-1">
                Xem thêm <ChevronRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* Feature 2 */}
            <div 
              onClick={() => navigate("/login")}
              className="p-6 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200/40 dark:border-slate-850/60 hover:shadow-xl hover:scale-[1.02] hover:-translate-y-1 hover:border-indigo-500/50 dark:hover:border-indigo-500/50 transition-all duration-300 flex flex-col justify-between cursor-pointer group"
            >
              <div>
                <div className="w-11 h-11 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center mb-5 shadow-sm">
                  <FileText className="w-5.5 h-5.5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">Tạo Phiếu Nhận Xét</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                  Ghi nhận điểm số, tình hình làm bài về nhà, thái độ học tập và vinh danh học sinh chuyên cần trong tuần. Xuất file PDF cực đẹp.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-200/40 dark:border-slate-850 flex items-center text-[11px] text-indigo-600 dark:text-indigo-400 font-bold gap-1">
                Xem thêm <ChevronRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* Feature 3 */}
            <div 
              onClick={() => navigate("/login")}
              className="p-6 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200/40 dark:border-slate-850/60 hover:shadow-xl hover:scale-[1.02] hover:-translate-y-1 hover:border-indigo-500/50 dark:hover:border-indigo-500/50 transition-all duration-300 flex flex-col justify-between cursor-pointer group"
            >
              <div>
                <div className="w-11 h-11 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center mb-5 shadow-sm">
                  <QrCode className="w-5.5 h-5.5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">Điểm Danh Bằng Mã QR</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                  Tải mã QR riêng biệt cho từng em học sinh. Học sinh chỉ cần quét đầu giờ là lập tức cập nhật trạng thái có mặt/trễ học.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-200/40 dark:border-slate-850 flex items-center text-[11px] text-emerald-600 font-bold gap-1">
                Xem thêm <ChevronRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* Feature 4 */}
            <div 
              onClick={() => navigate("/login")}
              className="p-6 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200/40 dark:border-slate-850/60 hover:shadow-xl hover:scale-[1.02] hover:-translate-y-1 hover:border-indigo-500/50 dark:hover:border-indigo-500/50 transition-all duration-300 flex flex-col justify-between cursor-pointer group"
            >
              <div>
                <div className="w-11 h-11 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-xl flex items-center justify-center mb-5 shadow-sm">
                  <CreditCard className="w-5.5 h-5.5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">Quản Lý Thống Kê Học Phí</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                  Báo cáo nộp học phí minh bạch theo gói (số tuần) hoặc theo lượt buổi học. Tự tạo mã QR nhận tiền chuyển khoản cực nhanh.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-200/40 dark:border-slate-850 flex items-center text-[11px] text-amber-600 font-bold gap-1">
                Xem thêm <ChevronRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Interactive Estimator / Saving Calculator Section ("Sinh động & Đa dạng") */}
      <section id="features-calculator" className="px-4 py-16 max-w-7xl mx-auto">
        <div className="bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-950 text-white rounded-3xl p-6 md:p-10 shadow-2xl relative overflow-hidden">
          {/* Subtle decorations */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            <div className="lg:col-span-6 space-y-4 text-left">
              <span className="text-[10px] text-teal-400 font-bold tracking-widest uppercase bg-teal-900/45 px-3 py-1 rounded-full border border-teal-800/30">
                Lớp Học Của Bạn Tiết Kiệm Bao Nhiêu Giờ?
              </span>
              <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                Hệ thống giúp bạn tiết kiệm hàng chục giờ lặp đi lặp lại
              </h2>
              <p className="text-xs text-indigo-200 font-medium leading-relaxed">
                Di chuyển thanh trượt mô phỏng quy mô lớp học dạy thêm hiện tại của bạn để so sánh ngay lập tức thời gian lập báo cáo nhận xét thủ công hàng tháng so với giải pháp số hóa.
              </p>

              {/* Calculator sliders */}
              <div className="space-y-4 pt-4">
                {/* Slider 1 */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-indigo-250">Số lượng lớp dạy thêm:</span>
                    <span className="text-teal-350">{classCount} Lớp</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={classCount}
                    onChange={(e) => setClassCount(parseInt(e.target.value))}
                    className="w-full accent-teal-400 bg-slate-800/70 py-1 h-1 rounded-lg outline-none appearance-none cursor-pointer"
                  />
                </div>

                {/* Slider 2 */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-indigo-250">Sĩ số trung bình/lớp:</span>
                    <span className="text-teal-350">{studentCount} Học sinh</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="40"
                    value={studentCount}
                    onChange={(e) => setStudentCount(parseInt(e.target.value))}
                    className="w-full accent-teal-400 bg-slate-800/70 py-1 h-1 rounded-lg outline-none appearance-none cursor-pointer"
                  />
                </div>

                {/* Slider 3 */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-indigo-250">Số buổi học trong một tháng:</span>
                    <span className="text-teal-350">{sessionsPerMonth} Buổi</span>
                  </div>
                  <input
                    type="range"
                    min="4"
                    max="16"
                    value={sessionsPerMonth}
                    onChange={(e) => setSessionsPerMonth(parseInt(e.target.value))}
                    className="w-full accent-teal-400 bg-slate-800/70 py-1 h-1 rounded-lg outline-none appearance-none cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 bg-slate-900/60 p-6 md:p-8 rounded-2xl border border-slate-800/80 flex flex-col justify-between h-full relative">
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-indigo-900/40">
                  <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Thống kê khối lượng công việc</span>
                  <span className="text-xs text-indigo-400 font-bold">Tổng: {totalSheets} phiếu / tháng</span>
                </div>

                <div className="grid grid-cols-2 gap-4 text-center">
                  <div className="p-3 bg-slate-950/50 rounded-xl border border-slate-800">
                    <p className="text-[10px] text-slate-450 font-bold uppercase tracking-wider">Làm tay truyền thống</p>
                    <div className="text-2xl font-black text-rose-400 mt-1">{manualHours} giờ</div>
                    <span className="text-[9px] text-slate-500 font-semibold">(Tốn 6 phút/phiếu báo bài)</span>
                  </div>

                  <div className="p-3 bg-indigo-950/20 rounded-xl border border-indigo-900/30">
                    <p className="text-[10px] text-indigo-300 font-bold uppercase tracking-wider">Qua cổng Web phiếuhọctập</p>
                    <div className="text-2xl font-black text-teal-400 mt-1">{systemHours} giờ</div>
                    <span className="text-[9px] text-indigo-400/90 font-semibold">(Tốn 30 giây rà soát)</span>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-emerald-950/30 to-teal-950/30 p-4 rounded-xl border border-emerald-900/30 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                    <Clock className="w-5.5 h-5.5" />
                  </div>
                  <div className="text-left">
                    <h4 className="text-xs font-black text-white">Bạn sẽ tiết kiệm được khoảng:</h4>
                    <span className="text-lg font-black text-teal-350">{savedHours} giờ đồng hồ / tháng!</span>
                    <p className="text-[9px] text-slate-400 mt-0.5">Thời gian dư dả để cải thiện bài học hoặc nghỉ ngơi bên gia đình.</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-slate-805 text-center">
                <button
                  onClick={() => navigate("/login")}
                  className="w-full py-2.5 bg-gradient-to-r from-teal-500 to-indigo-600 hover:from-teal-600 hover:to-indigo-700 text-white font-extrabold text-xs rounded-xl shadow-lg transition-all hover:scale-[1.03] active:scale-[0.98] cursor-pointer hover:shadow-indigo-500/25 duration-250"
                >
                  Nhận quyền lưu và tạo phiếu miễn phí ngay
                </button>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Testimonials Quote Section */}
      <section className="px-4 py-16 bg-slate-50 dark:bg-slate-950 border-t border-slate-200/40 dark:border-slate-900 transition-colors">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <div className="space-y-2">
            <span className="text-xs text-indigo-600 dark:text-indigo-400 font-extrabold uppercase tracking-wide">Phản Hồi Thực Tế</span>
            <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Thầy Cô đang nói gì về chúng tôi?</h2>
          </div>

          <div className="relative min-h-[180px] flex items-center justify-center">
            {testimonials.map((t, idx) => (
              <div
                key={idx}
                className={`absolute transition-all duration-700 transform p-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-850 rounded-2xl shadow-xl w-full max-w-2xl ${
                  idx === selectedQuote ? "opacity-100 scale-100 relative z-10" : "opacity-0 scale-95 pointer-events-none"
                }`}
              >
                <div className="text-slate-600 dark:text-slate-350 text-xs md:text-sm italic leading-relaxed text-center mb-6">
                  &ldquo;{t.quote}&rdquo;
                </div>
                
                <div className="flex items-center justify-between pt-4 border-t border-slate-150 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{t.avatar}</span>
                    <div className="text-left">
                      <h4 className="text-xs font-black text-slate-905 dark:text-white">{t.name}</h4>
                      <p className="text-[10px] text-slate-450 dark:text-slate-505 font-bold">{t.role}</p>
                    </div>
                  </div>
                  <span className="text-[10px] bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-extrabold px-2.5 py-1 rounded-lg border border-indigo-100 dark:border-indigo-900/30">
                    {t.badge}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Dots controller */}
          <div className="flex items-center justify-center gap-2 pt-2">
            {testimonials.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedQuote(idx)}
                className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer hover:bg-indigo-400 dark:hover:bg-indigo-600 ${
                  idx === selectedQuote 
                    ? "bg-indigo-600 dark:bg-indigo-500 w-6 hover:scale-x-110" 
                    : "bg-slate-300 dark:bg-slate-800 w-2.5 hover:scale-125"
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Ultimate CTA Section */}
      <section className="px-4 py-20 bg-gradient-to-b from-white to-indigo-50/20 dark:from-slate-900 dark:to-slate-950 border-t border-slate-200/50 dark:border-slate-850/80 transition-colors">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center mx-auto shadow-md transition-transform duration-300 hover:rotate-12 hover:scale-110">
            <GraduationCap className="w-6 h-6" />
          </div>
          
          <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
            Nâng tầm lớp dạy học thêm của bạn hôm nay
          </h2>
          
          <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 max-w-lg mx-auto font-medium">
            Tốn ít thời gian chấm bài & nhắn tin báo cáo hơn. Dành trọn tâm huyết giảng dạy để cùng học trò chinh phục những bài Toán, bài Văn, ngoại ngữ điểm cao.
          </p>

          <div className="pt-4">
            <button
              onClick={() => navigate("/login")}
              className="px-8 py-4 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white font-black text-sm rounded-xl shadow-lg transition-all shadow-indigo-600/20 active:scale-95 inline-flex items-center gap-2 cursor-pointer hover:scale-105 hover:shadow-2xl hover:shadow-indigo-600/30 duration-200 group"
            >
              Vào Thử Nghiệm Ngay <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Clean elegant minimal footer */}
      <footer className="py-8 px-4 border-t border-slate-200/50 dark:border-slate-850/85">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div>
            <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">Phiếu Học Tập © 2026</span>
            <p className="text-[9px] text-slate-450 dark:text-slate-505 font-semibold mt-0.5 mt-1 max-w-sm">
              Đồng hành cùng Thầy Cô nâng cao phong thái sư phạm chuyên nghiệp, số hóa hoạt động và gia tăng uy tín bền vững.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-4 text-[10px] font-bold text-slate-500 dark:text-slate-400">
            <a 
              href="https://www.facebook.com/phieuhoctaponline" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer flex items-center gap-1.5 hover:underline"
            >
              Fanpage Facebook
            </a>
            <span>&middot;</span>
            <span className="hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer">Hướng dẫn</span>
            <span>&middot;</span>
            <span className="hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer">Chính sách bảo mật</span>
            <span>&middot;</span>
            <span className="hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer">Hỗ trợ Zalo/Messenger</span>
          </div>
        </div>
      </footer>
      
      {/* Floating Mascot Donate Button */}
      <DonateButton />
    </div>
  );
}
