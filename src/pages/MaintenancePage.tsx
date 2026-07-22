import React from 'react';
import { motion } from 'motion/react';
import { Settings } from 'lucide-react';

export default function MaintenancePage() {
  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-6 relative overflow-hidden font-sans">
      {/* Background Decorative Rings */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
        <div className="absolute -top-[20%] -left-[10%] w-[60%] h-[60%] rounded-full bg-indigo-500/10 blur-[120px]" />
        <div className="absolute -bottom-[20%] -right-[10%] w-[60%] h-[60%] rounded-full bg-amber-500/10 blur-[120px]" />
      </div>

      <div className="max-w-md w-full text-center space-y-8 relative z-10">
        {/* Animated Icon Container */}
        <div className="relative inline-flex items-center justify-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 15, ease: "linear" }}
            className="text-amber-500/20 absolute"
          >
            <Settings className="w-40 h-40" />
          </motion.div>
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ repeat: Infinity, duration: 10, ease: "linear" }}
            className="text-indigo-500/30 absolute"
          >
            <Settings className="w-24 h-24" />
          </motion.div>
          
          <div className="bg-slate-800/80 border border-slate-700/50 p-4 rounded-[32px] shadow-2xl relative z-10 backdrop-blur-md flex items-center justify-center">
            <img src="/logo.png" alt="Logo" className="w-16 h-16 object-contain" />
          </div>
        </div>

        {/* Title & Description */}
        <div className="space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="bg-amber-500/10 text-amber-400 text-xs font-bold px-4 py-1.5 rounded-full border border-amber-500/20 uppercase tracking-widest">
              Hệ Thống Đang Bảo Trì
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
          >
            Hệ Thống Đang <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-indigo-400">Nâng Cấp & Sửa Lỗi</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-sm text-slate-400 leading-relaxed max-w-sm mx-auto"
          >
            Chúng tôi đang thực hiện bảo trì định kỳ để cải thiện hiệu năng và cập nhật các tính năng mới cho ứng dụng. Hệ thống sẽ quay trở lại hoạt động bình thường trong thời gian sớm nhất.
          </motion.p>
        </div>
        {/* Helpful text for users */}
        <div className="space-y-4">
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="text-xs text-slate-500"
          >
            Rất xin lỗi vì sự bất tiện này. Cảm ơn Thầy/Cô đã thông cảm và kiên nhẫn chờ đợi!
          </motion.p>
        </div>

      </div>
    </div>
  );
}
