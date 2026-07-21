import React, { useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Copy, Check, Download, ExternalLink, Sparkles, Coffee } from "lucide-react";
import html2canvas from "html2canvas";
import { saveAs } from "file-saver";

export default function DonateButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const bankDetails = {
    bankId: "MB Bank",
    accountNo: "0012512049999",
    accountName: "DOAN NHUT PHAT",
    qrUrl: "https://img.vietqr.io/image/970422-0012512049999-compact2.jpg?accountName=DOAN%20NHUT%20PHAT&amount=0&addInfo=Moi%20cafe%20DNP",
  };

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleDownloadCard = async () => {
    if (!cardRef.current || isDownloading) return;
    try {
      setIsDownloading(true);
      
      const element = cardRef.current;
      
      const canvas = await html2canvas(element, {
        scale: 3,
        useCORS: true,
        allowTaint: false,
        backgroundColor: null,
        scrollX: 0,
        scrollY: 0,
      });

      canvas.toBlob((blob) => {
        if (blob) {
          saveAs(blob, `Donate_DOAN_NHUT_PHAT_MBBank.png`);
        }
      }, "image/png");
    } catch (error) {
      console.error("Lỗi khi tải ảnh QR:", error);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <>
      {/* Floating Button */}
      <motion.button
        id="donate-floating-button"
        onClick={() => setIsOpen(true)}
        className="fixed right-5 bottom-5 md:right-6 md:bottom-6 z-50 w-14 h-14 md:w-16 md:h-16 rounded-full flex items-center justify-center cursor-pointer bg-transparent outline-none group"
        animate={{
          y: [0, -8, 0],
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        whileHover={{ scale: 1.15 }}
        whileTap={{ scale: 0.95 }}
      >
        {/* Glow behind the mascot */}
        <div className="absolute inset-2 rounded-full bg-amber-500/25 dark:bg-amber-500/15 blur-md opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all duration-300 animate-pulse pointer-events-none" />
        <div className="absolute inset-3 rounded-full bg-rose-500/20 dark:bg-rose-500/10 blur-lg opacity-60 group-hover:opacity-100 transition-all duration-300 pointer-events-none" />
        
        {/* Animated Custom Mascot */}
        <div className="relative flex items-center justify-center w-12 h-12 md:w-14 md:h-14 overflow-visible rounded-full">
          <img 
            src="/mascot.png" 
            alt="Mascot" 
            className="w-full h-full object-contain filter drop-shadow-[0_0_10px_rgba(245,158,11,0.85)] dark:drop-shadow-[0_0_12px_rgba(245,158,11,0.7)] group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 bg-transparent"
          />
        </div>

        {/* Hover label - Đã cập nhật câu chữ tinh tế, lịch sự */}
        <div className="absolute right-16 px-3 py-1.5 rounded-lg bg-slate-900/95 text-white text-[11px] font-bold tracking-wide shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap hidden sm:block">
          Tiếp sức cùng dự án ❤️
        </div>
      </motion.button>

      {/* Donate Modal */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
            {/* Backdrop with premium blur */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="absolute inset-0 bg-slate-950/40 backdrop-blur-md"
            />

            {/* Modal Body */}
            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0, y: 15 }}
              transition={{ type: "spring", duration: 0.5 }}
              className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md overflow-hidden relative z-10 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col max-h-[92vh]"
            >
              {/* Header inside popup */}
              <div className="p-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between z-20 shrink-0">
                <span className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-xs tracking-wider uppercase">
                  <Sparkles className="w-4 h-4 fill-indigo-100 dark:fill-indigo-950/20" /> Cảm ơn bạn rất nhiều!
                </span>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable Container */}
              <div className="p-6 overflow-y-auto custom-scrollbar flex flex-col items-center flex-1 space-y-5">
                {/* Custom Message Card with Mascot */}
                <div className="relative bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100/70 dark:border-indigo-900/40 rounded-2xl p-4 text-center w-full flex flex-col items-center">
                  <div className="w-16 h-16 overflow-hidden rounded-full mb-2 flex items-center justify-center bg-transparent">
                    <img src="/mascot.png" alt="Mascot Banner" className="w-full h-full object-contain" />
                  </div>
                  <p className="text-zinc-700 dark:text-zinc-300 text-sm font-medium leading-relaxed flex flex-col items-center gap-1.5">
                    <span className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 font-extrabold"><Coffee className="w-4 h-4 text-amber-500 fill-amber-500/15 animate-pulse" /> Mời Mình Ly Cà Phê nha!</span>
                    <span>Dự án này được phát triển độc lập. Nếu bạn thấy hữu ích, mời mình một ly cà phê nha, để duy trì server và tiếp tục update web. <Sparkles className="w-3.5 h-3.5 text-indigo-500 inline ml-1" /></span>
                  </p>
                </div>

                {/* Stunning Lunar New Year Styled QR Card */}
                <div 
                  ref={cardRef}
                  id="donate-red-card"
                  className="relative w-full max-w-[325px] aspect-[1/1.6] bg-gradient-to-b from-[#bd1e24] via-[#850b10] to-[#400003] rounded-[32px] p-5 shadow-xl border-4 border-amber-500/20 overflow-hidden flex flex-col justify-between text-white select-none shrink-0"
                >
                  {/* Decorative Cherry Blossoms Branch */}
                  <div className="absolute top-0 right-0 w-36 h-36 opacity-30 pointer-events-none">
                    <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" className="w-full h-full text-amber-200">
                      <path d="M100,0 C80,20 60,10 40,30 C30,40 25,55 10,60" strokeWidth="1.5" strokeLinecap="round" />
                      <circle cx="85" cy="15" r="4" fill="#fcb316" />
                      <circle cx="65" cy="15" r="3" fill="#fbc316" />
                      <circle cx="45" cy="25" r="4" fill="#fcb316" />
                      <circle cx="35" cy="35" r="3" fill="#fbc316" />
                    </svg>
                  </div>
                  
                  <div className="absolute top-4 left-6 w-2 h-2 rounded-full bg-amber-400 opacity-50 animate-ping" />
                  <div className="absolute bottom-20 right-8 w-1.5 h-1.5 rounded-full bg-amber-400/60" />

                  {/* Top Banner */}
                  <div className="bg-white/95 rounded-2xl p-3 flex items-center justify-between shadow-md relative z-10 mt-1">
                    <div className="flex flex-col text-left">
                      <span className="text-[10px] font-bold text-rose-800 tracking-wider uppercase">Chủ tài khoản</span>
                      <span className="text-[14px] font-extrabold text-stone-900 leading-tight">DOAN NHUT PHAT</span>
                      <span className="text-[11px] font-bold text-stone-500 font-mono tracking-wide mt-0.5">0012512049999</span>
                    </div>
                    <div className="bg-rose-50 rounded-xl p-1.5 flex items-center justify-center border border-rose-100 flex-shrink-0">
                      <span className="text-xs font-black text-rose-600 font-sans tracking-tighter">MB Bank</span>
                    </div>
                  </div>

                  {/* Central QR Code in White Card */}
                  <div className="bg-white rounded-[26px] p-3.5 my-4 mx-2 shadow-2xl relative z-10 flex flex-col items-center border border-amber-500/10">
                    <div className="w-full flex justify-between items-center px-1 mb-2">
                      <span className="text-[10px] font-black text-indigo-700 tracking-tight">Chuyển Khoản Nhanh</span>
                      <span className="text-[10px] font-black tracking-widest text-[#004e9c] flex items-center gap-0.5">
                        <span className="text-rose-600">★</span> MB
                      </span>
                    </div>

                    {/* QR Code Frame */}
                    <div className="relative w-full aspect-square bg-[#f8f9fa] rounded-2xl p-2 flex items-center justify-center border border-slate-100 select-none">
                      <img 
                        src={bankDetails.qrUrl} 
                        alt="Donation QR Code" 
                        className="w-full h-full object-contain rounded-lg"
                        crossOrigin="anonymous"
                      />
                    </div>

                    <div className="w-full flex justify-between items-center px-1 mt-2 text-[8px] font-extrabold text-stone-400 uppercase tracking-widest leading-none">
                      <span>Quét Mã</span>
                      <span>Chuyển Khoản</span>
                      <span>Nhanh Chóng</span>
                    </div>
                  </div>

                  {/* Galloping Horse Vector & Year of the Horse Accents */}
                  <div className="relative w-full h-11 flex justify-center items-end opacity-85 z-10 mb-0.5 select-none">
                    <svg viewBox="0 0 160 40" fill="none" stroke="currentColor" className="w-[150px] h-full text-amber-200">
                      <path d="M10,25 C25,25 35,30 50,22 C65,15 75,28 90,20 C105,12 115,22 130,22 C145,22 150,26 160,25" strokeWidth="1.5" strokeLinecap="round" />
                      <path d="M15,20 C25,12 35,5 45,15 C55,25 65,12 75,20 C85,28 95,15 105,15 C115,15 125,15 135,18" strokeWidth="1" strokeDasharray="3 3" />
                      <path d="M60,25 C62,21 65,19 68,20 C71,21 73,19 75,17 C78,15 80,18 82,19 C84,20 86,18 88,18 C90,18 92,20 94,22" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                    <span className="absolute text-[8px] font-black text-amber-250 uppercase tracking-[0.25em] bottom-0">THANKS FOR SUPPORT</span>
                  </div>
                </div>

                {/* Bank Account Copy Info Rows */}
                <div className="w-full space-y-2 border-t border-slate-100 dark:border-slate-800/80 pt-4">
                  <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800/80">
                    <div className="flex flex-col text-left">
                      <span className="text-[10px] text-stone-400 dark:text-stone-500 font-extrabold uppercase tracking-wider">Số Tài Khoản (MB)</span>
                      <span className="text-sm font-bold text-slate-800 dark:text-neutral-200 font-mono mt-0.5">{bankDetails.accountNo}</span>
                    </div>
                    <button
                      onClick={() => handleCopy(bankDetails.accountNo, "accountNo")}
                      className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-xl transition-all cursor-pointer relative"
                    >
                      {copiedField === "accountNo" ? (
                        <Check className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                      {copiedField === "accountNo" && (
                        <div className="absolute right-0 -top-8 bg-emerald-600 text-[10px] text-white font-bold px-2 py-1 rounded-md shadow-md whitespace-nowrap animate-bounce">
                          Đã chép!
                        </div>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800/80">
                    <div className="flex flex-col text-left">
                      <span className="text-[10px] text-stone-400 dark:text-stone-500 font-extrabold uppercase tracking-wider">Chủ Tài Khoản</span>
                      <span className="text-sm font-bold text-slate-800 dark:text-neutral-200 mt-0.5">{bankDetails.accountName}</span>
                    </div>
                    <button
                      onClick={() => handleCopy(bankDetails.accountName, "accountName")}
                      className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-xl transition-all cursor-pointer relative"
                    >
                      {copiedField === "accountName" ? (
                        <Check className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                      {copiedField === "accountName" && (
                        <div className="absolute right-0 -top-8 bg-emerald-600 text-[10px] text-white font-bold px-2 py-1 rounded-md shadow-md whitespace-nowrap animate-bounce">
                          Đã chép!
                        </div>
                      )}
                    </button>
                  </div>
                </div>

                {/* Download Button */}
                <button
                  onClick={handleDownloadCard}
                  disabled={isDownloading}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold text-sm tracking-wide rounded-2xl transition-all shadow-md cursor-pointer mt-2"
                >
                  <Download className="w-4 h-4" />
                  {isDownloading ? "Đang xử lý ảnh..." : "Tải ảnh QR chuyển khoản"}
                </button>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950/40 border-t border-slate-100 dark:border-slate-800/80 flex justify-center shrink-0">
                <button
                  onClick={() => setIsOpen(false)}
                  className="px-6 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-750 dark:text-slate-200 font-bold text-xs rounded-xl cursor-pointer transition-all"
                >
                  Đóng
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
