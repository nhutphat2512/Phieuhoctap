import React from "react";
import { motion } from "motion/react";
import { 
  X, 
  Download,
  Monitor,
  Laptop,
  Apple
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

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-55 p-4 transition-all animate-in fade-in duration-300">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-3xl shadow-2xl max-w-[450px] w-full flex flex-col max-h-[90vh] overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800/60 flex items-center justify-between shrink-0">
          <h3 className="text-base font-black text-slate-800 dark:text-slate-100">
            Cài Đặt Phiếu Học Tập
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:text-slate-500 transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action Content Area */}
        <div className="p-5 flex-1 overflow-y-auto custom-scrollbar space-y-4">
          
          {/* 1. DIRECT PWA BROWSER INSTALLATION */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 font-extrabold text-xs">
              <Monitor className="w-4 h-4" />
              <span>1. Tải nhanh vào màn hình chính (PWA)</span>
            </div>
            
            {isInstallable ? (
              <button
                type="button"
                onClick={triggerPwaInstall}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-650 dark:hover:bg-indigo-600 text-white rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
              >
                <Download className="w-4 h-4" />
                CÀI ĐẶT NGAY (1-CLICK)
              </button>
            ) : (
              <div className="bg-indigo-50/30 dark:bg-indigo-950/20 border border-indigo-100/50 dark:border-indigo-900/35 rounded-xl p-3 text-[11px] text-indigo-950 dark:text-indigo-200 leading-relaxed font-semibold">
                Click biểu tượng <strong className="text-indigo-600 dark:text-indigo-400">Cài đặt (Download icon)</strong> ở góc phải thanh địa chỉ Chrome/Edge, hoặc bấm <strong className="text-indigo-600 dark:text-indigo-400">Chia sẻ</strong> rồi chọn <strong className="text-indigo-600 dark:text-indigo-400">Thêm vào màn hình chính</strong> trên Safari.
              </div>
            )}
          </div>

          {/* 2. WINDOWS INSTALLATION */}
          <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800/60 space-y-2">
            <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-extrabold text-xs">
              <Laptop className="w-4 h-4" />
              <span>2. Tải phần mềm cho Windows</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <a
                href="https://github.com/nhutphat2512/Phieuhoctap/releases/download/app-v2.1.0/PhieuHocTap_2.1.0_x64_en-US.msi"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-950/30 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border border-slate-200 dark:border-slate-800 hover:border-blue-200 dark:hover:border-blue-900/60 rounded-xl transition-all group cursor-pointer text-left"
              >
                <div>
                  <div className="text-[11px] font-black text-slate-800 dark:text-slate-200">Bản .MSI</div>
                  <div className="text-[9px] text-slate-400 font-bold">Khuyên dùng</div>
                </div>
                <Download className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-all" />
              </a>

              <a
                href="https://github.com/nhutphat2512/Phieuhoctap/releases/download/app-v2.1.0/PhieuHocTap_2.1.0_x64-setup.exe"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-950/30 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 border border-slate-200 dark:border-slate-800 hover:border-blue-200 dark:hover:border-blue-900/60 rounded-xl transition-all group cursor-pointer text-left"
              >
                <div>
                  <div className="text-[11px] font-black text-slate-800 dark:text-slate-200">Bản .EXE</div>
                  <div className="text-[9px] text-slate-400 font-bold">Dễ cài đặt</div>
                </div>
                <Download className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-all" />
              </a>
            </div>
          </div>

          {/* 3. MACOS INSTALLATION */}
          <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800/60 space-y-2">
            <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-extrabold text-xs">
              <Apple className="w-4 h-4" />
              <span>3. Tải phần mềm cho Mac (macOS)</span>
            </div>

            <a
              href="https://github.com/nhutphat2512/Phieuhoctap/releases/download/app-v2.1.0/PhieuHocTap_2.1.0_universal.dmg"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-950/30 hover:bg-slate-100 dark:hover:bg-slate-850 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-xl transition-all group cursor-pointer text-left w-full"
            >
              <div>
                <div className="text-[11px] font-black text-slate-800 dark:text-slate-200">Bản .DMG (Universal Installer)</div>
                <div className="text-[9px] text-slate-400 font-semibold">Tương thích cả dòng chip Apple Silicon và Intel</div>
              </div>
              <Download className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200 transition-all" />
            </a>
          </div>

        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-950/40 flex items-center justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white rounded-xl font-extrabold text-xs transition-all cursor-pointer shadow-sm active:scale-97"
          >
            Đã Hiểu
          </button>
        </div>
      </motion.div>
    </div>
  );
}
