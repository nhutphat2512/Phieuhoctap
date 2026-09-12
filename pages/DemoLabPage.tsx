import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { useStore } from "../store";
import { InteractiveDemoLab } from "../components/Common/InteractiveDemoLab";
import ThemeSeasonSwitcher from "../components/ThemeSeasonSwitcher";
import { SEASON_THEMES } from "../utils/themeSeasons";
import {
  FlaskConical,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  QrCode,
  Eye,
  Bot,
  CreditCard,
  Layers,
  GraduationCap,
  Play,
  CheckCircle2,
  Users,
  Award,
  Zap,
  Lock,
  ExternalLink,
  ChevronRight
} from "lucide-react";

export default function DemoLabPage() {
  const { currentUser, theme, seasonTheme } = useStore();
  const navigate = useNavigate();
  const currentSeasonConfig = SEASON_THEMES[seasonTheme || 'winter'] || SEASON_THEMES.winter;

  const [activeLabTab, setActiveLabTab] = useState<"sharding" | "qr_attendance" | "anticheat" | "ai_grading" | "vietqr">("sharding");

  const featureCards = [
    {
      id: "sharding",
      title: "Bảo Mật & Phân Mảnh Dữ Liệu",
      badge: "Security Core",
      icon: ShieldCheck,
      color: "from-emerald-500 to-teal-600",
      textColor: "text-emerald-600 dark:text-emerald-400",
      bgLight: "bg-emerald-50 dark:bg-emerald-950/30",
      borderColor: "border-emerald-200/80 dark:border-emerald-800/60",
      description: "Mã hóa AES-256 và băm nhỏ dữ liệu học sinh thành các gói 128B phân tán, ngăn ngừa tuyệt đối rò rỉ thông tin cá nhân."
    },
    {
      id: "qr_attendance",
      title: "Điểm Danh QR & Báo Bài Tức Thì",
      badge: "1 Chạm Tự Động",
      icon: QrCode,
      color: "from-indigo-500 to-blue-600",
      textColor: "text-indigo-600 dark:text-indigo-400",
      bgLight: "bg-indigo-50 dark:bg-indigo-950/30",
      borderColor: "border-indigo-200/80 dark:border-indigo-800/60",
      description: "Quét thẻ học sinh bằng camera thời gian thực, tự động trừ số buổi và đồng bộ tin nhắn điểm danh gửi phụ huynh qua Zalo."
    },
    {
      id: "anticheat",
      title: "Phòng Thi EOS Chống Gian Lận",
      badge: "Anti-Cheat Pro",
      icon: Eye,
      color: "from-rose-500 to-red-600",
      textColor: "text-rose-600 dark:text-rose-400",
      bgLight: "bg-rose-50 dark:bg-rose-950/30",
      borderColor: "border-rose-200/80 dark:border-rose-800/60",
      description: "Giám sát toàn màn hình, phát hiện chuyển tab, khóa phím tắt và khóa bài thi ngay lập tức khi vi phạm quy chế."
    },
    {
      id: "ai_grading",
      title: "Soạn Đề AI & Chấm Điểm Tự Động",
      badge: "AI Engine",
      icon: Bot,
      color: "from-purple-500 to-violet-600",
      textColor: "text-purple-600 dark:text-purple-400",
      bgLight: "bg-purple-50 dark:bg-purple-950/30",
      borderColor: "border-purple-200/80 dark:border-purple-800/60",
      description: "Tạo ngân hàng câu hỏi, trộn 4-8 mã đề tự động và phân tích bài làm học sinh với độ chính xác cao."
    },
    {
      id: "vietqr",
      title: "VietQR Động & Đối Soát Học Phí",
      badge: "FinTech 24/7",
      icon: CreditCard,
      color: "from-amber-500 to-orange-600",
      textColor: "text-amber-600 dark:text-amber-400",
      bgLight: "bg-amber-50 dark:bg-amber-950/30",
      borderColor: "border-amber-200/80 dark:border-amber-800/60",
      description: "Tạo mã VietQR chuẩn Napas 247 chính xác số tiền và nội dung cho từng học sinh, gạch nợ học phí tức thì."
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-300 relative overflow-hidden font-sans">
      {/* Background Gradients */}
      <div className="absolute top-0 left-1/3 w-[600px] h-[600px] bg-purple-500/10 dark:bg-purple-600/5 rounded-full blur-3xl pointer-events-none -translate-y-1/2" />
      <div className="absolute top-1/2 right-10 w-[500px] h-[500px] bg-indigo-500/10 dark:bg-indigo-600/5 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header Navigation */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200/70 dark:border-slate-800/70 px-4 sm:px-6 py-3 transition-colors shadow-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-all cursor-pointer"
              title="Quay lại Trang Chủ"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate("/")}>
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 p-0.5 shadow-md flex items-center justify-center text-white">
                <FlaskConical className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-black text-sm sm:text-base text-slate-900 dark:text-white tracking-tight">
                    Demo Lab & Thực Nghiệm
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-600 dark:text-purple-400 font-extrabold text-[10px] uppercase border border-purple-500/30">
                    Live Simulator
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 font-semibold hidden sm:block">
                  Trải nghiệm tương tác trực tiếp các công nghệ cốt lõi của Phiếu Học Tập
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeSeasonSwitcher />

            {currentUser ? (
              <button
                type="button"
                onClick={() => navigate(currentUser.role === "admin" ? "/admin" : currentUser.role === "parent" ? "/parent" : "/teacher")}
                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl shadow-md cursor-pointer transition-all active:scale-95 whitespace-nowrap"
              >
                Vào Bảng Điều Khiển
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="px-3.5 py-1.5 bg-slate-900 hover:bg-black dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-black text-xs rounded-xl shadow-md transition-all active:scale-95 cursor-pointer whitespace-nowrap"
              >
                Đăng Nhập / Đăng Ký
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <section className="px-4 sm:px-6 pt-8 pb-6 max-w-7xl mx-auto text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-50 dark:bg-purple-950/50 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 text-xs font-black shadow-xs">
          <Sparkles className="w-3.5 h-3.5 text-purple-500" />
          <span>Phòng Thí Nghiệm Công Nghệ Tương Tác</span>
        </div>

        <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight max-w-4xl mx-auto">
          Trực Quan Hóa Sức Mạnh Của <br className="hidden sm:inline" />
          <span className="bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 bg-clip-text text-transparent">
            Hệ Thống Quản Lý Giáo Dục 4.0
          </span>
        </h1>

        <p className="text-xs sm:text-base text-slate-500 dark:text-slate-400 font-medium max-w-2xl mx-auto leading-relaxed">
          Thử nghiệm trực tiếp các giải pháp: Phân mảnh bảo mật dữ liệu học sinh, Điểm danh QR 1 chạm, Giám sát phòng thi chống gian lận EOS và Đối soát VietQR tự động.
        </p>

        {/* Quick Jump Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          {featureCards.map((feat) => {
            const Icon = feat.icon;
            const isSelected = activeLabTab === feat.id;
            return (
              <button
                key={feat.id}
                type="button"
                onClick={() => {
                  setActiveLabTab(feat.id as any);
                  const el = document.getElementById("interactive-lab-container");
                  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black transition-all cursor-pointer border ${
                  isSelected
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950 border-slate-900 dark:border-white shadow-md scale-105"
                    : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 shadow-2xs"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isSelected ? "" : feat.textColor}`} />
                <span>{feat.title}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Interactive Demo Container */}
      <main id="interactive-lab-container" className="px-4 sm:px-6 pb-16 max-w-7xl mx-auto">
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 shadow-xl overflow-hidden">
          <InteractiveDemoLab
            initialTab={activeLabTab}
          />
        </div>
      </main>

      {/* Feature Highlights Grid */}
      <section className="px-4 sm:px-6 py-12 bg-white/60 dark:bg-slate-900/60 border-t border-slate-200/60 dark:border-slate-800/60">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-white">
              Tính Năng Đã Sẵn Sàng Ứng Dụng Thực Tế
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium max-w-xl mx-auto">
              Không chỉ là ý tưởng trên bản vẽ, mọi công nghệ trên đã được tích hợp hoàn chỉnh trong Bảng Điều Khiển Giáo Viên.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {featureCards.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.id}
                  onClick={() => {
                    setActiveLabTab(feat.id as any);
                    const el = document.getElementById("interactive-lab-container");
                    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800/80 hover:border-indigo-400/80 dark:hover:border-indigo-600/80 transition-all hover:shadow-lg cursor-pointer group flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className={`p-2.5 rounded-xl ${feat.bgLight} border ${feat.borderColor}`}>
                        <Icon className={`w-5 h-5 ${feat.textColor}`} />
                      </div>
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        {feat.badge}
                      </span>
                    </div>
                    <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {feat.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                      {feat.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 text-xs font-black text-indigo-600 dark:text-indigo-400 group-hover:translate-x-1 transition-transform">
                    <span>Thử nghiệm trong Lab</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              );
            })}

            {/* CTA Card */}
            <div className="p-6 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-700 text-white shadow-xl flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-black uppercase">
                  Bắt Đầu Miễn Phí
                </span>
                <h3 className="text-lg font-black leading-snug">
                  Đưa Lớp Học Của Thầy Cô Lên Tầm Cao Mới Ngay Hôm Nay
                </h3>
                <p className="text-xs text-indigo-100/90 font-medium leading-relaxed">
                  Tạo tài khoản chỉ với 30 giây để bắt đầu quản lý danh sách học sinh, in phiếu học tập và điểm danh QR.
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate("/login?mode=register")}
                className="w-full py-3 bg-white text-indigo-900 hover:bg-indigo-50 rounded-xl font-black text-xs shadow-md transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>Đăng Ký Tài Khoản Giáo Viên</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400 dark:text-slate-500 font-medium">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© {new Date().getFullYear()} Phiếu Học Tập. Bản Quyền & Phát Triển Bởi ThS. Đoàn Nhựt Phát.</p>
          <div className="flex items-center gap-4">
            <button onClick={() => navigate("/")} className="hover:text-indigo-500 transition-colors">Trang Chủ</button>
            <button onClick={() => navigate("/login")} className="hover:text-indigo-500 transition-colors">Đăng Nhập</button>
            <button onClick={() => navigate("/parent")} className="hover:text-indigo-500 transition-colors">Cổng Phụ Huynh</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
