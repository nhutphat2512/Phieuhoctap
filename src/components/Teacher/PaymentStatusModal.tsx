import React, { useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Check, X, Loader2, Sparkles, CheckCircle2, ShieldAlert, BadgePercent, QrCode, CloudLightning } from "lucide-react";
import confetti from "canvas-confetti";

interface PaymentStatusModalProps {
  status: "idle" | "verifying" | "success" | "failed";
  orderCode: string | null;
  onClose: () => void;
  onRetry: () => void;
}

export function PaymentStatusModal({
  status,
  orderCode,
  onClose,
  onRetry
}: PaymentStatusModalProps) {
  // Fire confetti upon successful payment activation
  useEffect(() => {
    if (status === "success") {
      // Create confetti burst multiple times for max satisfaction
      const duration = 2.5 * 1000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 25, spread: 360, ticks: 50, zIndex: 100 };

      const randomInRange = (min: number, max: number) => {
        return Math.random() * (max - min) + min;
      };

      const interval: any = setInterval(() => {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          return clearInterval(interval);
        }

        const particleCount = 40 * (timeLeft / duration);
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
        });
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
        });
      }, 250);

      return () => clearInterval(interval);
    }
  }, [status]);

  if (status === "idle") return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-[100] p-4 font-sans select-none animate-in fade-in duration-250">
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 15 }}
          transition={{ type: "spring", duration: 0.4 }}
          className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[32px] max-w-md w-full p-8 shadow-2xl relative overflow-hidden"
        >
          {/* Top Decorative Glow */}
          <div className={`absolute top-0 left-1/2 -translate-x-1/2 w-64 h-32 blur-[60px] opacity-25 rounded-full pointer-events-none ${
            status === "success" 
              ? "bg-emerald-500" 
              : status === "failed" 
              ? "bg-rose-500" 
              : "bg-indigo-500"
          }`} />

          {/* Close button (only available if check completes or fails) */}
          {status !== "verifying" && (
            <button
              onClick={onClose}
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-slate-50 dark:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-750 flex items-center justify-center border border-slate-200/40 dark:border-slate-700/40 cursor-pointer shadow-xs transition-all active:scale-90"
              title="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <div className="text-center relative z-10 space-y-6 pt-2">
            
            {/* 🌀 Icon / Status representation */}
            <div className="flex justify-center">
              {status === "verifying" && (
                <div className="relative flex items-center justify-center">
                  <div className="w-20 h-20 rounded-full bg-indigo-50 dark:bg-indigo-950/30 flex items-center justify-center border border-indigo-100/50 dark:border-indigo-900/30">
                    <Loader2 className="w-10 h-10 text-indigo-500 dark:text-indigo-400 animate-spin" />
                  </div>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 8, ease: "linear" }}
                    className="absolute -inset-1.5 border-2 border-dashed border-indigo-500/20 rounded-full"
                  />
                </div>
              )}

              {status === "success" && (
                <motion.div
                  initial={{ scale: 0.5, rotate: -15 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 200, damping: 12 }}
                  className="relative flex items-center justify-center"
                >
                  <div className="w-20 h-20 rounded-full bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center border border-emerald-100 dark:border-emerald-850 shadow-lg shadow-emerald-500/10">
                    <CheckCircle2 className="w-12 h-12 text-emerald-500 dark:text-emerald-400 fill-emerald-500/10" />
                  </div>
                  <motion.div
                    animate={{ scale: [1, 1.15, 1], opacity: [0.5, 0, 0.5] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="absolute -inset-2 border-2 border-emerald-500/20 rounded-full pointer-events-none"
                  />
                </motion.div>
              )}

              {status === "failed" && (
                <motion.div
                  initial={{ scale: 0.5 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 200, damping: 15 }}
                  className="relative flex items-center justify-center"
                >
                  <div className="w-20 h-20 rounded-full bg-rose-50 dark:bg-rose-950/30 flex items-center justify-center border border-rose-100 dark:border-rose-900 shadow-lg shadow-rose-500/10">
                    <ShieldAlert className="w-10 h-10 text-rose-500 dark:text-rose-400" />
                  </div>
                </motion.div>
              )}
            </div>

            {/* 📝 Status text header */}
            <div className="space-y-2">
              <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
                {status === "verifying" && "Đang đối soát giao dịch..."}
                {status === "success" && "Nâng cấp Premium Thành Công!"}
                {status === "failed" && "Chưa ghi nhận giao dịch thanh toán"}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 px-2 leading-relaxed font-medium">
                {status === "verifying" && "Hệ thống đang tự động đối soát giao dịch chuyển khoản qua cổng ngân hàng. Tiến trình thường hoàn tất sau 2 - 5 giây."}
                {status === "success" && "Chào mừng Thầy/Cô gia nhập đội ngũ Hội Viên VIP! Tài khoản của Thầy/Cô đã được kích hoạt VIP Premium vĩnh viễn / tự động thành công."}
                {status === "failed" && "Hệ thống chưa tìm thấy giao dịch chuyển khoản trùng khớp với mã hóa đơn của Thầy/Cô. Nếu Thầy/Cô vừa hoàn tất chuyển khoản, vui lòng chờ trong giây lát và kiểm tra lại."}
              </p>
            </div>

            {/* 🏷️ Info card & perks */}
            {status === "success" && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="bg-slate-50/80 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 text-left space-y-3"
              >
                <div className="text-[10px] uppercase tracking-wider font-black text-indigo-500 dark:text-indigo-400">
                  Quyền lợi Premium VIP được mở khóa:
                </div>
                <div className="space-y-2.5 text-xs text-slate-650 dark:text-slate-350">
                  <div className="flex items-start gap-2.5">
                    <QrCode className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Mở khóa 100% tính năng <strong>Điểm danh QR Code</strong> siêu tốc không giới hạn.</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <CloudLightning className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Hóa đơn sao lưu và đồng bộ cloud instant 2 chiều cực kỳ bảo mật.</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Sparkles className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Trải nghiệm mượt mà không quảng cáo, mở giới hạn sĩ số lớp học.</span>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Metadata (Order code / Transaction refer) */}
            {orderCode && (
              <div className="text-[10px] text-slate-400 dark:text-slate-500 font-bold font-mono uppercase tracking-widest bg-slate-50/40 dark:bg-slate-950/10 py-1.5 px-3 rounded-xl border border-slate-100 dark:border-slate-800 inline-block">
                Mã hóa đơn: #{orderCode}
              </div>
            )}

            {/* 🎯 Action Buttons */}
            <div className="pt-2">
              {status === "verifying" && (
                <div className="text-xs font-semibold text-slate-400 dark:text-slate-500 flex items-center justify-center gap-1.5 animate-pulse select-none">
                  Vui lòng không đóng cửa sổ này...
                </div>
              )}

              {status === "success" && (
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full bg-gradient-to-r from-emerald-500 via-teal-600 to-emerald-600 hover:from-emerald-600 hover:to-teal-700 text-white font-black py-3.5 px-6 rounded-2xl shadow-lg shadow-emerald-500/15 text-xs uppercase tracking-wider select-none cursor-pointer transition-all active:scale-98 flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4 animate-pulse" /> Trải Nghiệm Premium Ngay!
                </button>
              )}

              {status === "failed" && (
                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={onRetry}
                    className="w-full bg-gradient-to-r from-indigo-500 via-purple-600 to-pink-500 hover:from-indigo-600 hover:to-pink-600 text-white font-black py-3.5 px-6 rounded-2xl shadow-lg shadow-indigo-500/15 text-xs uppercase tracking-wider select-none cursor-pointer transition-all active:scale-98 flex items-center justify-center gap-2"
                  >
                    <Loader2 className="w-4 h-4 animate-spin shrink-0 hidden group-hover:block" /> KIỂM TRA LẠI GIAO DỊCH
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 font-bold py-2.5 rounded-xl text-xs select-none cursor-pointer transition-all active:scale-98"
                    >
                      Bỏ qua
                    </button>
                    <a
                      href="https://www.facebook.com/phieuhoctaponline"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 bg-sky-50 dark:bg-sky-950/20 hover:bg-sky-100 text-sky-650 dark:text-sky-400 font-bold py-2.5 rounded-xl text-xs text-center select-none shadow-xs active:scale-98"
                    >
                      Hỗ trợ Fanpage 24/7
                    </a>
                  </div>
                </div>
              )}
            </div>

          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
