import React from "react";
import { motion } from "motion/react";
import { 
  X, 
  Download,
  Monitor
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
  if (!isOpen) return null;

  const handleInstallClick = () => {
    if (triggerPwaInstall) {
      triggerPwaInstall();
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-55 p-4 transition-all animate-in fade-in duration-300">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-[24px] shadow-2xl max-w-[380px] w-full flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-3.5 border-b border-slate-100 dark:border-slate-800/60 flex items-center justify-between shrink-0">
          <div className="space-y-0.5">
            <h3 className="text-base font-black text-slate-800 dark:text-slate-100">
              Cài Đặt Phiếu Học Tập
            </h3>
            <p className="text-[10px] text-indigo-600 dark:text-indigo-400 font-extrabold tracking-wide uppercase">
              Ứng dụng PWA siêu tốc
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:text-slate-500 transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action Content Area */}
        <div className="p-5 space-y-4">
          {/* Benefit introduction */}
          <div className="bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-100/50 dark:border-indigo-900/35 rounded-2xl p-4 text-xs text-indigo-950 dark:text-indigo-200 leading-relaxed font-semibold">
            <div className="flex gap-2.5">
              <Monitor className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
              <p className="text-slate-600 dark:text-slate-350 font-medium leading-relaxed text-[11px]">
                Thêm ứng dụng trực tiếp ra màn hình chính (Desktop / Điện thoại) chỉ với 1-Click rất tiện lợi, an toàn và không tốn dung lượng ổ cứng.
              </p>
            </div>
          </div>

          {/* Core Action Button */}
          <div>
            <button
              type="button"
              onClick={handleInstallClick}
              className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-650 dark:hover:bg-indigo-600 text-white rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-indigo-600/15 active:scale-98 hover:scale-[1.01]"
            >
              <Download className="w-4 h-4 animate-bounce" />
              CÀI ĐẶT NHANH (PWA 1-CLICK)
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-950/40 flex items-center justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white rounded-lg font-extrabold text-xs transition-all cursor-pointer active:scale-97 shadow-sm"
          >
            Đã Hiểu
          </button>
        </div>
      </motion.div>
    </div>
  );
}
