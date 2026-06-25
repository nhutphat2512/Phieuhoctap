import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  X, 
  Download,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Monitor,
  Laptop,
  Check,
  Smartphone,
  Sparkles,
  Info
} from "lucide-react";

interface AppInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  deferredPrompt?: any;
  isInstallable?: boolean;
  triggerPwaInstall?: () => void;
}

export function AppInstallModal({ 
  isOpen, 
  onClose,
  deferredPrompt,
  isInstallable = false,
  triggerPwaInstall
}: AppInstallModalProps) {
  const [detectedOS, setDetectedOS] = useState<"windows" | "macos" | "other">("other");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const userAgent = window.navigator.userAgent.toLowerCase();
      if (userAgent.indexOf("win") !== -1) {
        setDetectedOS("windows");
      } else if (userAgent.indexOf("mac") !== -1) {
        setDetectedOS("macos");
      } else {
        setDetectedOS("other");
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-55 p-4 transition-all animate-in fade-in duration-300">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-lg w-full flex flex-col max-h-[90vh] overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-950/40 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400 font-extrabold px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                  Ứng dụng PWA
                </span>
                <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 font-extrabold px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                  Chính thức
                </span>
              </div>
              <h3 className="text-base font-black text-slate-800 dark:text-slate-100 mt-0.5">
                Cài Đặt Phiếu Học Tập
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 dark:text-slate-500 transition-all cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Content Area */}
        <div className="p-6 flex-1 overflow-y-auto custom-scrollbar space-y-5">
          {/* Main Benefits card */}
          <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-2xl p-4 text-xs font-semibold leading-relaxed text-indigo-950 dark:text-indigo-200">
            <div className="flex gap-3">
              <Monitor className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-extrabold uppercase tracking-wider mb-1">Cài đặt trực tiếp trên trình duyệt</h4>
                <p className="text-slate-650 dark:text-slate-300 font-medium leading-relaxed">
                  Trình duyệt sẽ thêm ứng dụng <strong>Phiếu Học Tập</strong> trực tiếp vào màn hình chính (Desktop) của máy tính hoặc điện thoại. Ứng dụng chạy mượt mà, khởi động tức thì, có icon riêng và không chiếm dụng nhiều tài nguyên bộ nhớ.
                </p>
              </div>
            </div>
          </div>

          {/* Action Area: Instant installation or manual guidance */}
          {isInstallable ? (
            <div className="border border-indigo-100 dark:border-indigo-950/60 rounded-2xl bg-indigo-50/40 dark:bg-indigo-950/20 p-5 text-center space-y-3.5">
              <p className="text-xs text-slate-600 dark:text-slate-350 font-bold">
                Trình duyệt của bạn đã sẵn sàng cài đặt ứng dụng bằng một cú nhấp chuột!
              </p>
              <button
                type="button"
                onClick={triggerPwaInstall}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md active:scale-98 hover:scale-[1.01]"
              >
                <Download className="w-4 h-4 animate-bounce" />
                CÀI ĐẶT ỨNG DỤNG NGAY (1-CLICK)
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-slate-50 dark:bg-slate-950/45 border border-slate-150 dark:border-slate-800 rounded-2xl p-4.5 space-y-3">
                <p className="text-xs text-slate-800 dark:text-slate-250 font-black flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping" />
                  Hướng dẫn cài đặt nhanh trên thiết bị của bạn:
                </p>
                
                <div className="space-y-3 text-xs text-slate-650 dark:text-slate-350 leading-relaxed font-semibold">
                  <div className="flex gap-2.5 items-start">
                    <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">1</span>
                    <p className="font-medium text-[11px]">
                      <strong>Trên Chrome / Edge (Windows & macOS):</strong> Nhìn lên góc phải của thanh địa chỉ URL, click vào biểu tượng <strong className="text-indigo-600 dark:text-indigo-400">Cài đặt ứng dụng</strong> (hình màn hình máy tính kèm mũi tên tải xuống), hoặc click dấu 3 chấm rồi chọn <strong className="text-indigo-600 dark:text-indigo-400">"Cài đặt Phiếu Học Tập..."</strong>.
                    </p>
                  </div>

                  <div className="flex gap-2.5 items-start">
                    <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">2</span>
                    <p className="font-medium text-[11px]">
                      <strong>Trên Safari (macOS/Macbook):</strong> Nhấp vào nút <strong className="text-indigo-600 dark:text-indigo-400">Chia sẻ (Share)</strong> ở góc trên bên phải Safari, rồi chọn <strong className="text-indigo-600 dark:text-indigo-400">"Thêm vào Dock" (Add to Dock)</strong>.
                    </p>
                  </div>

                  <div className="flex gap-2.5 items-start">
                    <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">3</span>
                    <p className="font-medium text-[11px]">
                      <strong>Trên Điện thoại (iOS / Android):</strong> Nhấn vào nút chia sẻ hoặc dấu 3 chấm trên trình duyệt, rồi chọn <strong className="text-indigo-600 dark:text-indigo-400">"Thêm vào màn hình chính" (Add to Home Screen)</strong>.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Secure & Lightweight badge */}
          <div className="grid grid-cols-2 gap-3.5 text-center text-[10.5px] font-bold text-slate-500">
            <div className="bg-slate-50/50 dark:bg-slate-950/20 p-2.5 rounded-xl border border-slate-100 dark:border-slate-850 flex flex-col items-center justify-center">
              <span className="text-indigo-600 dark:text-indigo-400 text-xs">100% Bảo mật</span>
              <span className="text-[9px] font-medium text-slate-400 mt-0.5">Không chứa virus hay file độc hại</span>
            </div>
            <div className="bg-slate-50/50 dark:bg-slate-950/20 p-2.5 rounded-xl border border-slate-100 dark:border-slate-850 flex flex-col items-center justify-center">
              <span className="text-emerald-600 dark:text-emerald-400 text-xs">Siêu nhẹ</span>
              <span className="text-[9px] font-medium text-slate-400 mt-0.5">Khởi chạy tức thì không chiếm RAM</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 flex items-center justify-between shrink-0">
          <p className="text-[10px] text-slate-450 dark:text-slate-500 font-semibold">
            Tất cả dữ liệu được đồng bộ hóa thời gian thực!
          </p>
          <button
            onClick={onClose}
            className="px-4.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs transition-all cursor-pointer shadow-md active:scale-97"
          >
            Đã Hiểu
          </button>
        </div>
      </motion.div>
    </div>
  );
}
