import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  QrCode, 
  FileSpreadsheet, 
  Send, 
  Play, 
  CheckCircle, 
  Sparkles, 
  ChevronRight, 
  Smartphone, 
  Camera, 
  Check, 
  CreditCard,
  Wifi
} from "lucide-react";

interface GuideStep {
  id: string;
  title: string;
  subtitle: string;
  icon: any;
  color: string;
  badge: string;
  description: string;
  details: string[];
}

export default function InteractiveGuide() {
  const [activeStep, setActiveStep] = useState<string>("qr");
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [simState, setSimState] = useState<number>(0);
  const [selectedStudentIdx, setSelectedStudentIdx] = useState<number>(0);
  const [scannedHistory, setScannedHistory] = useState<any[]>([]);

  const SIM_STUDENTS = [
    {
      id: "STU-DE-01",
      name: "Đức Huy",
      class: "Toán 9",
      score: "9.0",
      prevScore: "7.5",
      link: "huy726",
      code: "HUY726",
      lessons: 8,
      missing: 0,
      homework: "Hoàn thành",
      comment: "Em Huy hiểu bài tốt, làm bài đầy đủ, tiếp thu nhanh."
    },
    {
      id: "STU-DE-02",
      name: "Lan Anh",
      class: "Anh 10",
      score: "9.5",
      prevScore: "8.0",
      link: "anh10",
      code: "ANH10",
      lessons: 10,
      missing: 1,
      homework: "Xuất sắc",
      comment: "Em Lan Anh rất năng nổ phát biểu, bài tập ngữ pháp đạt điểm tuyệt đối."
    },
    {
      id: "STU-DE-03",
      name: "Minh Quân",
      class: "Vật Lý 11",
      score: "8.5",
      prevScore: "7.0",
      link: "quan11",
      code: "QUAN11",
      lessons: 12,
      missing: 0,
      homework: "Khá",
      comment: "Quân hiểu công thức nhanh, cần chú ý tính toán cẩn thận hơn."
    },
    {
      id: "STU-DE-04",
      name: "Phương Vy",
      class: "Hóa 10",
      score: "8.8",
      prevScore: "7.8",
      link: "vy10",
      code: "VY10",
      lessons: 8,
      missing: 0,
      homework: "Hoàn thành",
      comment: "Vy nắm vững lý thuyết chuỗi phản ứng, kỹ năng trình bày bài tự luận tốt."
    },
    {
      id: "STU-DE-05",
      name: "Tuấn Kiệt",
      class: "Toán 12",
      score: "9.2",
      prevScore: "8.2",
      link: "kiet12",
      code: "KIET12",
      lessons: 12,
      missing: 1,
      homework: "Hoàn thành",
      comment: "Kiệt tiếp thu tốt các dạng toán tích phân nâng cao, cần chú ý tốc độ làm bài."
    },
    {
      id: "STU-DE-06",
      name: "Bảo Ngọc",
      class: "Văn 9",
      score: "9.0",
      prevScore: "8.0",
      link: "ngoc9",
      code: "NGOC9",
      lessons: 10,
      missing: 0,
      homework: "Xuất sắc",
      comment: "Ngọc có tư duy nghị luận xã hội sắc bén, bài viết giàu cảm xúc và sáng tạo."
    }
  ];

  const currentStudent = SIM_STUDENTS[selectedStudentIdx];

  const steps: GuideStep[] = [
    {
      id: "qr",
      title: "Ghi Nhận Chuyên Cần Bằng QR",
      subtitle: "Hệ thống quét mã định danh học viên tự động thông qua camera thiết bị",
      icon: QrCode,
      color: "from-emerald-500 to-teal-600",
      badge: "Tối Ưu Thời Gian",
      description: "Học viên được cung cấp mã QR định danh riêng biệt gắn kèm dụng cụ học tập hoặc thẻ học sinh. Khi đến lớp, học viên quét mã trước camera của thiết bị ghi nhận. Hệ thống sẽ tự động xác minh danh tính, phát tín hiệu âm thanh và ghi nhận nhật ký chuyên cần lên cơ sở dữ liệu thời gian thực.",
      details: [
        "Xác nhận tự động thông qua tín hiệu âm thanh và phản hồi đồ họa trực quan",
        "Tự động hạch toán khấu trừ số buổi học đối với học viên đăng ký theo gói",
        "Hỗ trợ ghi nhận chuyên cần bổ sung hoặc cập nhật thủ công linh hoạt"
      ]
    },
    {
      id: "worksheet",
      title: "Thiết Lập Phiếu Đánh Giá Học Tập",
      subtitle: "Thiết lập báo cáo kết quả và lời phê chuẩn mực theo tiêu chuẩn sư phạm",
      icon: FileSpreadsheet,
      color: "from-indigo-500 to-purple-600",
      badge: "Quy Chuẩn Đồng Bộ",
      description: "Giáo viên ghi nhận kết quả kiểm tra định kỳ, kết hợp lựa chọn danh mục nhận xét chuẩn mực từ hệ thống cơ sở dữ liệu tích hợp. Phần mềm tự động tổng hợp thông tin, chuẩn hóa bố cục và kết xuất báo cáo học tập trực quan.",
      details: [
        "Kho dữ liệu nhận xét phong phú, phân loại chuẩn hóa theo môn học và năng lực",
        "Hệ thống hóa biểu đồ thống kê mức độ chuyên cần và tỷ lệ hoàn thành bài tập",
        "Hỗ trợ kết xuất định dạng hình ảnh chất lượng cao để chia sẻ trực tiếp với phụ huynh"
      ]
    },
    {
      id: "tuition",
      title: "Thu Phí Chuyển Khoản Tự Động",
      subtitle: "Phát hành phiếu học tập và tích hợp thanh toán học phí trực tuyến",
      icon: Send,
      color: "from-blue-500 to-indigo-600",
      badge: "Tuyệt Đối An Toàn",
      description: "Hệ thống hỗ trợ tính năng chia sẻ liên kết trực tiếp tới phụ huynh học sinh. Báo cáo học tập tích hợp sẵn mã QR thanh toán thông minh với đầy đủ thông tin số tiền cần nộp và cú pháp giao dịch được chuẩn hóa.",
      details: [
        "Hạch toán học phí chính xác dựa trên dữ liệu điểm danh thực tế của từng học viên",
        "Tự động khởi tạo mã QR thanh toán chứa thông tin giao dịch được mã hóa riêng biệt",
        "Hỗ trợ đối soát và ghi nhận trạng thái hoàn tất học phí tự động trên hệ thống"
      ]
    }
  ];

  // Live simulation looping to show dynamic action and cycle students
  useEffect(() => {
    let timer: any;
    if (isPlaying) {
      timer = setInterval(() => {
        setSimState((prev) => {
          const next = (prev + 1) % 4;
          if (next === 0) {
            setSelectedStudentIdx((prevIdx) => (prevIdx + 1) % SIM_STUDENTS.length);
          }
          return next;
        });
      }, 3000);
    }
    return () => clearInterval(timer);
  }, [isPlaying, activeStep]);

  // Update dynamic scanned history log entries when simState updates to success state
  useEffect(() => {
    if (activeStep === "qr" && simState === 3) {
      const student = SIM_STUDENTS[selectedStudentIdx];
      const now = new Date();
      const timeStr = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;
      
      setScannedHistory((prev) => {
        // Prevent adding duplicate entries for the same scan event
        if (prev.length > 0 && prev[0].studentId === student.id && prev[0].scanCycle === selectedStudentIdx) {
          return prev;
        }
        
        const newEntry = {
          id: `scan-${Date.now()}-${student.id}`,
          studentId: student.id,
          scanCycle: selectedStudentIdx,
          name: student.name,
          time: timeStr,
          isNew: true
        };
        
        // Mark all older logs as isNew = false so only the fresh entry lights up green
        const updatedPrev = prev.map(p => ({ ...p, isNew: false }));
        return [newEntry, ...updatedPrev].slice(0, 5);
      });
    }
  }, [simState, selectedStudentIdx, activeStep]);

  // Reset simulation state when switching tabs
  const handleTabChange = (id: string) => {
    setActiveStep(id);
    setSimState(0);
    if (id === "qr") {
      setScannedHistory([]);
    }
  };

  const activeStepData = steps.find(s => s.id === activeStep) || steps[0];

  return (
    <div className="bg-slate-50 dark:bg-slate-950 rounded-3xl border border-slate-150 dark:border-slate-850 p-6 sm:p-8 shadow-sm">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-150 dark:border-slate-800 pb-5 mb-8">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-full text-[10px] font-black uppercase tracking-wider mb-2">
            MÔ PHỎNG NGHIỆP VỤ
          </span>
          <h3 className="text-xl sm:text-2xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
            Hướng Dẫn & Trải Nghiệm Quy Trình Tự Động Hóa
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl mt-1">
            Quy trình vận hành khép kín giúp chuẩn hóa công tác quản lý, tinh giản thủ tục hành chính và nâng cao chất lượng kết nối với phụ huynh.
          </p>
        </div>

        <button 
          onClick={() => setIsPlaying(!isPlaying)}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black transition-all cursor-pointer shadow-xs ${
            isPlaying 
              ? "bg-indigo-600 text-white hover:bg-indigo-700" 
              : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700"
          }`}
        >
          {isPlaying ? (
            <>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              Đang Chạy Mô Phỏng
            </>
          ) : (
            <>
              Kích Hoạt Mô Phỏng
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left column: Tabs & explanations */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex flex-col gap-2.5">
            {steps.map((step) => {
              const isSelected = step.id === activeStep;
              return (
                <button
                  key={step.id}
                  onClick={() => handleTabChange(step.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all duration-200 cursor-pointer ${
                    isSelected
                      ? "bg-white dark:bg-slate-900 border-indigo-600 dark:border-indigo-500 shadow-md ring-1 ring-indigo-500/10"
                      : "bg-slate-50/50 dark:bg-slate-950/20 border-slate-150 dark:border-slate-850 hover:bg-white dark:hover:bg-slate-900/40"
                  }`}
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-black text-slate-800 dark:text-slate-200 leading-tight uppercase tracking-wide">
                        {step.title}
                      </span>
                      <span className={`text-[8.5px] font-black px-1.5 py-0.5 rounded-full shrink-0 ${
                        isSelected 
                          ? "bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400" 
                          : "bg-slate-200/60 dark:bg-slate-800 text-slate-500"
                      }`}>
                        {step.badge}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-450 dark:text-slate-500 font-bold truncate">
                      {step.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeStep}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="bg-white dark:bg-slate-900/60 p-5 rounded-2xl border border-slate-150 dark:border-slate-850 space-y-3.5 text-left"
            >
              <p className="text-[11.5px] text-slate-650 dark:text-slate-300 leading-relaxed font-semibold">
                {activeStepData.description}
              </p>

              <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                {activeStepData.details.map((detail, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-[10.5px] font-bold text-slate-600 dark:text-slate-400">
                    <span className="text-emerald-500 shrink-0 select-none">•</span>
                    <span className="leading-tight">{detail}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Right column: The Simulator Screen */}
        <div className="lg:col-span-7 flex flex-col items-center gap-3.5 w-full">
          {/* Beautiful Premium iPhone 16 Pro Titanium Simulator Casing - Lighter & Brighter Silver Titanium color */}
          <div className="relative bg-slate-100 dark:bg-slate-900 rounded-[38px] p-[8px] shadow-[0_20px_50px_-12px_rgba(0,0,0,0.15),0_0_0_1px_rgba(0,0,0,0.05)] dark:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5),0_0_0_1px_rgba(255,255,255,0.08)] border-[6px] border-slate-300 dark:border-slate-700 w-full max-w-[290px] h-[385px] flex flex-col justify-between overflow-hidden shrink-0 transition-all duration-300">
            {/* Screen Glass Reflection Shine */}
            <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-transparent pointer-events-none z-40 rounded-[28px]" />

            {/* Phone Status Bar with Integrated & Aligned Dynamic Island - Ultra Realistic High-Contrast */}
            <div className="relative w-full h-7 flex justify-between items-center px-4 pt-1 z-30 text-[8.5px] font-sans text-slate-800 dark:text-slate-200 font-extrabold select-none">
              {/* Left Side: Time */}
              <span className="tracking-tight leading-none">9:53</span>

              {/* Center: iPhone Dynamic Island - Perfectly centered and horizontally aligned */}
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-18 h-3.5 bg-black rounded-full flex items-center justify-between px-2.5 py-0.5 shadow-sm">
                <div className="w-[3px] h-[3px] rounded-full bg-slate-900 border border-slate-800" />
                <div className="flex items-center gap-[2px]">
                  <span className="w-[3px] h-[3px] rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[4px] text-slate-400 font-black tracking-widest leading-none">LIVE</span>
                </div>
              </div>

              {/* Right Side: Status Icons */}
              <div className="flex items-center gap-1.5 h-3">
                {/* Signal strength bars */}
                <div className="flex items-end gap-[1px] h-[6.5px]">
                  <span className="w-[1.5px] h-[2px] bg-slate-800 dark:bg-slate-200 rounded-[0.5px]" />
                  <span className="w-[1.5px] h-[3.5px] bg-slate-800 dark:bg-slate-200 rounded-[0.5px]" />
                  <span className="w-[1.5px] h-[5px] bg-slate-800 dark:bg-slate-200 rounded-[0.5px]" />
                  <span className="w-[1.5px] h-[6.5px] bg-slate-800 dark:bg-slate-200 rounded-[0.5px]" />
                </div>
                {/* Wifi icon representation */}
                <Wifi className="w-2.5 h-2.5 text-slate-800 dark:text-slate-200 shrink-0" strokeWidth={3} />
                {/* Battery icon representation */}
                <div className="flex items-center gap-0.5 h-full">
                  <span className="text-[7.5px] font-extrabold text-slate-800 dark:text-slate-200 leading-none">100%</span>
                  <div className="w-[14px] h-[8px] border border-slate-800 dark:border-slate-200 rounded-[2.5px] p-[0.7px] flex items-center relative bg-transparent shrink-0">
                    <div className="h-full w-full bg-emerald-500 rounded-[1.5px]" />
                    <div className="absolute -right-[1.5px] top-[1.5px] w-[1px] h-[3px] bg-slate-800 dark:bg-slate-200 rounded-r-[0.5px]" />
                  </div>
                </div>
              </div>
            </div>

            {/* Inner Phone Screen */}
            <div className="flex-1 bg-slate-50 dark:bg-slate-950 rounded-[24px] overflow-hidden flex flex-col relative p-2">
              
              {/* SCREEN CONTENT BY TYPE */}
              {activeStep === "qr" && (
                <div className="flex-1 flex flex-col justify-between text-left font-sans h-full">
                  {/* Mock camera view */}
                  <div className="relative aspect-video rounded-lg bg-slate-950 border border-slate-850 overflow-hidden flex items-center justify-center">
                    {/* Scanner bounds */}
                    <div className="absolute inset-0 z-10 flex items-center justify-center">
                      <div className="w-20 h-20 relative flex items-center justify-center">
                        {/* Futuristic scanner corners */}
                        <div className="absolute top-0 left-0 w-2.5 h-2.5 border-t-2 border-l-2 border-emerald-500 rounded-tl-[1px]" />
                        <div className="absolute top-0 right-0 w-2.5 h-2.5 border-t-2 border-r-2 border-emerald-500 rounded-tr-[1px]" />
                        <div className="absolute bottom-0 left-0 w-2.5 h-2.5 border-b-2 border-l-2 border-emerald-500 rounded-bl-[1px]" />
                        <div className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b-2 border-r-2 border-emerald-500 rounded-br-[1px]" />
                        
                        {/* Dynamic glow in the scan box */}
                        <div className="absolute inset-[1px] bg-emerald-500/5 animate-pulse rounded-[1px]" />

                        {simState === 0 && (
                          <div className="flex flex-col items-center gap-0.5">
                            <span className="text-[7px] text-emerald-400 font-extrabold uppercase tracking-wider animate-pulse">Scanning</span>
                            <span className="text-[5px] text-emerald-500/60 font-mono tracking-tight">READY</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Futuristic Moving Laser line scan (Z-index 25 to be on top of QR card) */}
                    <motion.div
                      className="absolute left-0 right-0 h-[2.5px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent z-25 pointer-events-none shadow-[0_0_8px_1.5px_rgba(52,211,153,0.8)]"
                      animate={{
                        top: ["0%", "100%", "0%"]
                      }}
                      transition={{
                        duration: 2.2,
                        repeat: Infinity,
                        ease: "linear"
                      }}
                    >
                      {/* Laser flare indicator */}
                      <div className="absolute inset-0 bg-emerald-400 blur-[1px] opacity-80" />
                    </motion.div>

                    {/* Gradient highlight beam running behind laser */}
                    <motion.div
                      className="absolute left-0 right-0 w-full bg-gradient-to-b from-transparent to-emerald-500/10 z-24 pointer-events-none"
                      animate={{
                        top: ["-30%", "70%", "-30%"],
                        height: ["30%", "30%", "30%"]
                      }}
                      transition={{
                        duration: 2.2,
                        repeat: Infinity,
                        ease: "linear"
                      }}
                    />

                    {/* Simulating card waving */}
                    <AnimatePresence>
                      {simState === 1 && (
                        <motion.div 
                          initial={{ opacity: 0, scale: 0.8, y: 20, rotate: -3 }}
                          animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
                          exit={{ opacity: 0, scale: 0.8, y: -15 }}
                          className="z-20 bg-white p-1.5 rounded-md border-2 border-emerald-500 shadow-md text-center flex flex-col items-center gap-0.5"
                        >
                          <div className="w-8 h-8 border border-slate-300 rounded flex items-center justify-center font-mono text-[9px] text-slate-700 font-bold bg-slate-50 shadow-inner">QR</div>
                          <div className="text-[7px] font-black uppercase text-slate-600 bg-slate-100 px-1 rounded">{currentStudent.id}</div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Success Scanned Alert on screen */}
                    <AnimatePresence>
                      {simState >= 2 && (
                        <motion.div 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="absolute inset-0 bg-emerald-950/95 flex flex-col items-center justify-center text-center p-2.5 z-30"
                        >
                          <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-black mb-1 animate-bounce">
                            ✓
                          </div>
                          <h1 className="text-white text-[11px] font-black uppercase">{currentStudent.name}</h1>
                          <p className="text-emerald-300 text-[7.5px] font-black uppercase">Lớp: {currentStudent.class}</p>
                          <span className="text-white bg-emerald-800 px-1.5 py-0.5 rounded text-[7px] font-extrabold mt-1">ĐIỂM DANH THÀNH CÔNG</span>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="absolute top-1 left-1 bg-black/60 px-1 py-0.5 rounded text-[7px] text-slate-350 font-mono">
                      Camera active
                    </div>
                  </div>

                  {/* Log panel */}
                  <div className="flex-1 mt-2 bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-850 rounded-lg p-2 flex flex-col justify-between min-h-0">
                    <span className="text-[8px] font-black uppercase text-slate-400 block border-b pb-0.5 mb-1">
                      Sự kiện vừa qua:
                    </span>
                    
                    <div className="flex-1 space-y-[2px] overflow-hidden max-h-[82px] pr-0.5 scrollbar-none flex flex-col justify-end">
                      {scannedHistory.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-[7.5px] text-slate-400 dark:text-slate-500 italic py-4 gap-0.5">
                          <span>Đang chờ quét thẻ định danh...</span>
                          <span className="text-[6px] font-mono not-italic text-slate-350 dark:text-slate-600 uppercase tracking-widest">SYSTEM READY</span>
                        </div>
                      ) : (
                        <AnimatePresence initial={false}>
                          {scannedHistory.map((item, index) => {
                            const isJustScanned = item.isNew;
                            return (
                              <motion.div
                                key={item.id}
                                initial={{ opacity: 0, y: -8, scale: 0.95 }}
                                animate={{ 
                                  opacity: 1 - index * 0.18, 
                                  y: 0, 
                                  scale: 1 
                                }}
                                exit={{ opacity: 0, scale: 0.9, y: 8 }}
                                transition={{ type: "spring", stiffness: 350, damping: 25 }}
                                className={`flex items-center justify-between text-[7px] px-1.5 py-0.5 rounded border ${
                                  isJustScanned
                                    ? "bg-emerald-50/85 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/65 text-emerald-900 dark:text-emerald-200"
                                    : "bg-slate-50/60 dark:bg-slate-900/20 border-slate-100/50 dark:border-slate-900/30 text-slate-750 dark:text-slate-350"
                                }`}
                              >
                                <div className="flex items-center gap-1">
                                  <span className={`font-mono text-[5.5px] px-0.5 rounded font-black ${
                                    isJustScanned 
                                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" 
                                      : "bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400"
                                  }`}>
                                    {item.time}
                                  </span>
                                  <span className={`font-extrabold uppercase ${
                                    isJustScanned 
                                      ? "text-emerald-800 dark:text-emerald-300" 
                                      : "text-slate-600 dark:text-slate-400"
                                  }`}>
                                    {item.name}
                                  </span>
                                </div>
                                <span className={`text-[5.5px] font-black px-1 rounded uppercase ${
                                  isJustScanned 
                                    ? "text-emerald-700 bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300" 
                                    : "text-slate-500 bg-slate-100/80 dark:bg-slate-800/40 dark:text-slate-400"
                                  }`}>
                                  Có mặt
                                </span>
                              </motion.div>
                            );
                          })}
                        </AnimatePresence>
                      )}
                    </div>

                    <div className="bg-amber-500/10 p-1 rounded text-[8px] font-bold text-amber-700 dark:text-amber-400 leading-tight mt-1">
                      💡 Thầy cô có thể in mã QR dán lên vở để các bé tự quét tiện lợi.
                    </div>
                  </div>
                </div>
              )}

              {activeStep === "worksheet" && (
                <div className="flex-1 flex flex-col justify-between text-left font-sans h-full">
                  {/* Mock Slider and checkboxes */}
                  <div className="bg-white dark:bg-slate-900 p-1.5 rounded-lg border border-slate-150 dark:border-slate-850 space-y-1">
                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-wide block">Nhập Nhận Xét</span>
                    
                    <div className="space-y-0.5">
                      <div className="flex justify-between text-[8px] font-bold text-slate-650">
                        <span>Điểm số:</span>
                        <span className="text-indigo-600 font-extrabold">{simState >= 1 ? currentStudent.score : currentStudent.prevScore} / 10</span>
                      </div>
                      <div className="h-1 w-full bg-slate-100 dark:bg-slate-950 rounded-full overflow-hidden">
                        <motion.div 
                          animate={{ width: simState >= 1 ? `${parseFloat(currentStudent.score) * 10}%` : `${parseFloat(currentStudent.prevScore) * 10}%` }}
                          className="h-full bg-indigo-600 rounded-full" 
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-1 text-[8px] font-bold text-slate-650">
                      <div className={`w-2.5 h-2.5 rounded border flex items-center justify-center text-white ${simState >= 2 ? "bg-emerald-500 border-emerald-500" : "bg-slate-100"}`}>
                        {simState >= 2 && <span className="text-[7px] font-black">✓</span>}
                      </div>
                      <span>Hoàn thành bài tập về nhà</span>
                    </div>

                    <div className="space-y-0.5">
                      <span className="text-[7.5px] text-slate-400 font-bold block">Nhận xét mẫu:</span>
                      <div className="p-0.5 bg-slate-50 dark:bg-slate-950 rounded text-[7.5px] font-bold text-slate-700 dark:text-slate-350 italic border border-slate-100">
                        {simState >= 3 ? `“${currentStudent.name} học tốt, làm bài đầy đủ, tiếp thu nhanh.”` : "“Nhấn chọn mẫu phê tự động ở đây để tiết kiệm thời gian...”"}
                      </div>
                    </div>
                  </div>

                  {/* Arrow Indicator transition */}
                  <div className="flex justify-center text-[8px] text-slate-300 font-bold">▼</div>

                  {/* Mock generated Worksheet layout sheet - Designed to match the actual printed certificate style perfectly */}
                  <motion.div 
                    animate={{ scale: simState >= 3 ? 1.01 : 1 }}
                    className="bg-white text-slate-900 border-4 border-[#1e293b] p-1.5 rounded-none shadow-sm space-y-1 flex-1 flex flex-col justify-between relative"
                  >
                    {/* Academic double-line gold corner bracket styles from CertificatePreview */}
                    <div className="absolute inset-[1px] border border-[#f59e0b]/30 pointer-events-none" />
                    <div className="absolute top-0.5 left-0.5 w-1.5 h-1.5 border-t border-l border-[#f59e0b]" />
                    <div className="absolute top-0.5 right-0.5 w-1.5 h-1.5 border-t border-r border-[#f59e0b]" />
                    <div className="absolute bottom-0.5 left-0.5 w-1.5 h-1.5 border-b border-l border-[#f59e0b]" />
                    <div className="absolute bottom-0.5 right-0.5 w-1.5 h-1.5 border-b border-r border-[#f59e0b]" />

                    <div className="flex flex-col items-center border-b border-[#f59e0b]/20 pb-1 select-none text-center">
                      <span className="text-[8px] font-black text-[#1e293b] uppercase tracking-wide leading-none">📚 PHIẾU HỌC TẬP</span>
                      <div className="mt-[2px] inline-flex items-center justify-center bg-[#ebf0f5] text-[#1e293b] px-1 py-[1px] rounded-full border border-[#f59e0b]/20 text-[5px] font-bold leading-none font-mono">
                        THÁNG 07 / 2026
                      </div>
                    </div>

                    {/* Student & Teacher Information card */}
                    <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded p-1 flex flex-row select-none items-stretch text-[5.5px] leading-normal gap-1">
                      <div className="w-[50%] space-y-0.5 pr-0.5">
                        <span className="text-[4.5px] font-bold text-[#94a3b8] uppercase block leading-none">Học sinh</span>
                        <p className="text-[6.5px] font-black text-[#1e293b] truncate">{currentStudent.name}</p>
                        <div className="text-[5px] font-bold text-[#475569] bg-[#e2e8f0]/50 px-1 rounded inline-block leading-none">
                          Lớp: {currentStudent.class}
                        </div>
                      </div>
                      <div className="w-[50%] space-y-0.5 border-l border-[#e2e8f0] pl-1">
                        <span className="text-[4.5px] font-bold text-[#94a3b8] uppercase block leading-none">Giáo viên phụ trách</span>
                        <p className="text-[6.5px] font-black text-[#1e293b] truncate">Thầy Lâm</p>
                        <div className="text-[5px] font-bold text-[#047857] bg-[#ecfdf5] px-1 rounded border border-[#a7f3d0]/30 inline-block leading-none">
                          Đã đồng bộ
                        </div>
                      </div>
                    </div>

                    {/* Detailed evaluation parameters */}
                    <div className="space-y-[2px] text-[5.5px] border-t border-dashed border-[#e2e8f0] pt-1">
                      <div className="flex justify-between items-center text-[#334155] font-semibold leading-none">
                        <span>✓ Có mặt: <strong className="text-[#047857]">{currentStudent.lessons} buổi</strong></span>
                        <span>✗ Vắng: <strong className="text-[#be123c]">{currentStudent.missing} buổi</strong></span>
                      </div>
                      <div className="flex justify-between items-center text-[#334155] font-semibold leading-none">
                        <span>Bài tập: <strong className="text-indigo-600">{currentStudent.homework}</strong></span>
                        <span>Điểm số: <strong className="text-indigo-600">{simState >= 1 ? currentStudent.score : currentStudent.prevScore} / 10</strong></span>
                      </div>
                    </div>

                    <div className="bg-[#f8fafc] border border-[#e2e8f0] p-1 rounded text-[5.8px] leading-tight italic text-slate-700">
                      <strong className="text-[#f59e0b] block text-[5px] not-italic font-black uppercase">Lời phê giáo viên:</strong>
                      {simState >= 3 ? currentStudent.comment : "Đang chờ cập nhật..."}
                    </div>
                  </motion.div>
                </div>
              )}

              {activeStep === "tuition" && (
                <div className="flex-1 flex flex-col justify-between text-left font-sans h-full">
                  {/* Simulated Messenger notification bubble */}
                  <div className="space-y-1 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="text-[8px] font-black text-slate-400 uppercase tracking-wide block mb-0.5">Điện thoại Phụ huynh</span>
                      
                      {/* Fake Chat notification bubble */}
                      <div className="bg-white dark:bg-slate-900 border p-1.5 rounded-lg shadow-xs space-y-0.5">
                        <div className="flex items-center gap-1 border-b pb-0.5 mb-0.5">
                          <div className="w-3.5 h-3.5 bg-indigo-600 rounded-full flex items-center justify-center text-white text-[7.5px] font-black">HT</div>
                          <div className="leading-tight">
                            <h4 className="text-[8.5px] font-black text-slate-700 dark:text-slate-200">Lớp Học Thầy Lâm</h4>
                            <p className="text-[7px] text-emerald-500 font-bold">Vừa gửi phiếu</p>
                          </div>
                        </div>

                        <div className="bg-indigo-50 dark:bg-indigo-950/40 p-1 rounded text-[8px] leading-tight font-bold text-slate-700 dark:text-slate-350 border border-indigo-100">
                          Chào anh/chị, em gửi phiếu của bé <strong>{currentStudent.name}</strong>: 
                          <span className="text-indigo-600 block mt-0.5 underline font-black truncate">https://phieuloctap.vn/phi/{currentStudent.link}</span>
                        </div>
                      </div>
                    </div>

                    {/* Arrow Indicator transition */}
                    <div className="flex justify-center text-[8px] text-slate-300 font-bold">▼</div>

                    {/* Parent clicks link, opening payment view with QR */}
                    <motion.div 
                      initial={{ scale: 0.95, opacity: 0.8 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="bg-white dark:bg-slate-900 border-2 border-indigo-600 p-1.5 rounded-lg shadow-sm space-y-1 flex flex-col justify-between"
                    >
                      <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-950 p-0.5 rounded">
                        <span className="text-[7.5px] font-black text-slate-500 uppercase">HỌC PHÍ THÁNG 7 ({currentStudent.lessons} buổi)</span>
                        <span className="text-[8.5px] font-black text-indigo-600">{(currentStudent.lessons * 40000).toLocaleString("vi-VN")} đ</span>
                      </div>

                      <div className="flex gap-1.5 items-center">
                        {/* Simulated QR code without brand text */}
                        <div className="w-9 h-9 bg-white border p-0.5 rounded shrink-0 relative flex items-center justify-center shadow-inner">
                          <div className="w-full h-full bg-slate-100 border border-slate-300 rounded flex items-center justify-center font-mono text-[8px] text-slate-500 font-bold">QR</div>
                          <div className="absolute top-0.5 right-0.5 w-1 h-1 bg-indigo-600 rounded-full animate-ping" />
                        </div>

                        <div className="text-[7.5px] leading-tight space-y-0.5 text-slate-650">
                          <p className="font-extrabold text-slate-800 dark:text-slate-200">Đóng Phí Chuyển Khoản Tự Động</p>
                          <p className="font-semibold text-slate-500">Tài khoản: MB - 0012512049999</p>
                          <p className="font-bold text-indigo-600">Nội dung: PHT {currentStudent.code}</p>
                        </div>
                      </div>

                      {/* Payment success simulated toast */}
                      <AnimatePresence>
                        {simState >= 2 && (
                          <motion.div 
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -5 }}
                            className="bg-emerald-500 text-white p-0.5 rounded text-center text-[7.5px] font-black flex items-center justify-center"
                          >
                            ĐÃ ĐỐI SOÁT & THU PHÍ THÀNH CÔNG!
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  </div>
                </div>
              )}

            </div>

            {/* Simulated Phone Home Indicator */}
            <div className="w-20 h-1 bg-slate-700 rounded-full mx-auto mb-1 mt-1" />
          </div>
        </div>
      </div>
    </div>
  );
}
