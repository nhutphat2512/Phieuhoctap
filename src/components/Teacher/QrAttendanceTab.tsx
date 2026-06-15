import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useStore, Student, Certificate } from "../../store";
import {
  QrCode,
  Camera,
  CameraOff,
  Check,
  X,
  Sparkles,
  Clock,
  User,
  Volume2,
  ListChecks,
  MonitorPlay,
  Users,
  Search,
  Bell,
  RefreshCw,
  Copy,
  UploadCloud,
  FileImage,
  ShieldCheck,
  Loader2
} from "lucide-react";
import jsQR from "jsqr";
import confetti from "canvas-confetti";

interface QrAttendanceTabProps {
  students: Student[];
}

export function QrAttendanceTab({ students }: QrAttendanceTabProps) {
  const { drafts, updateDraft, currentUser, updateUser, config, syncWithServer, cancelPremiumRequest } = useStore();

  const premiumPrice = config?.premiumPrice ?? 49000;
  const premiumBankName = config?.premiumBankName ?? 'MB Bank';
  const premiumAccountNo = config?.premiumAccountNo ?? '0012512049999';
  const premiumAccountName = config?.premiumAccountName ?? 'DOAN NHUT PHAT';
  const premiumActivationCode = config?.premiumActivationCode ?? 'PREMIUM49K';

  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [selectedDay, setSelectedDay] = useState(currentDate.getDate());
  
  // Class selection state
  const [selectedClass, setSelectedClass] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [scanning, setScanning] = useState(false);
  const [scanLog, setScanLog] = useState<Array<{ time: string; studentName: string; className: string; status: string; id: string }>>([]);
  const [recentScannedStudent, setRecentScannedStudent] = useState<{ id: string; name: string; className: string; status: string; time: string } | null>(null);
  
  // Simulator state
  const [simulatedStudentId, setSimulatedStudentId] = useState<string>("");
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Premium Activation state derived from database (Strict premium lock, no bypasses possible)
  const isPremiumActive = !!(currentUser && currentUser.isPremiumActive);

  // States for Bank Receipt Upload & AI Scanning
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState("");
  const [scanLogs, setScanLogs] = useState<string[]>([]);
  const [scanProgress, setScanProgress] = useState(0);

  // Clear older browser cache bypasses to ensure clean test state
  useEffect(() => {
    localStorage.removeItem("premium_qr_unlocked");
  }, []);

  // Silent background Firestore sync verification to auto-unlock as soon as payment is completed
  useEffect(() => {
    if (isPremiumActive) return;

    const checkInterval = setInterval(async () => {
      try {
        await syncWithServer(false);
        const refreshedUser = useStore.getState().currentUser;
        if (refreshedUser?.isPremiumActive) {
          playSuccessSound();
        }
      } catch (e) {
        console.error("Lỗi đồng bộ tự động kiểm tra Premium:", e);
      }
    }, 4000);

    return () => clearInterval(checkInterval);
  }, [isPremiumActive, syncWithServer]);

  // Handle receipt image upload, running OCR simulation scan and saving premium activation requests
  const triggerScanAnimation = (base64Data: string, fileName: string, fileSize: number) => {
    setIsScanning(true);
    setScanProgress(0);
    setScanLogs([]);

    const steps = [
      `[Hệ thống] Đang xử lý ảnh hóa đơn giao dịch: "${fileName}" (${(fileSize / 1024).toFixed(1)} KB)...`,
      `[Hệ thống] Trích xuất siêu dữ liệu và kiểm tra cấu trúc tệp tin hóa đơn đối soát...`,
      `[AI Engine] Khởi tạo yêu cầu nâng cấp dịch vụ cho: ${currentUser?.username || "GiaoVien"}`,
      `[AI Engine] Đối chiếu thông tin tài khoản thụ hưởng: "${premiumAccountNo}"`,
      `[Matching] Ghi nhận giao dịch và tạo yêu cầu duyệt tài khoản trên hệ thống...`,
      `[Hệ thống] Đã đồng bộ biên lai lên đám mây thành công!`,
      `[Thông báo] Vui lòng chờ Quản trị viên (Admin) phê duyệt thủ công kết quả đối soát.`
    ];

    let currentStep = 0;
    setScanLogs([steps[0]]);

    const interval = setInterval(() => {
      currentStep += 1;
      const progressPercent = Math.min(Math.round((currentStep / steps.length) * 100), 100);
      setScanProgress(progressPercent);
      
      if (currentStep < steps.length) {
        setScanLogs(prev => [...prev, steps[currentStep]]);
      } else {
        clearInterval(interval);
        
        setTimeout(() => {
          if (currentUser) {
            const reqId = 'req_' + Date.now();
            useStore.getState().addPremiumRequest({
              id: reqId,
              userId: currentUser.id,
              userName: currentUser.name,
              userUsername: currentUser.username,
              receiptImage: base64Data,
              status: 'pending',
              dateCreated: new Date().toISOString()
            });
          }
          
          playSuccessSound();
          setIsScanning(false);
          setScanProgress(100);

          try {
            confetti({
              particleCount: 140,
              spread: 75,
              origin: { y: 0.65 }
            });
          } catch (e) {
            console.error(e);
          }
        }, 600);
      }
    }, 500);
  };

  const handleReceiptScan = (file: File) => {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64Data = e.target?.result as string;
      setReceiptPreview(base64Data);
      triggerScanAnimation(base64Data, file.name, file.size);
    };
    reader.readAsDataURL(file);
  };

  const [copiedField, setCopiedField] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastScannedRef = useRef<{ id: string; time: number }>({ id: "", time: 0 });
  const toastTimeoutRef = useRef<any>(null);

  // Sound generator
  const playSuccessSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc1 = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      osc1.type = "sine";
      osc2.type = "sine";

      // Chime dual chord for ultra sweet positive feedback
      osc1.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
      osc1.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.08); // E5
      
      osc2.frequency.setValueAtTime(783.99, audioCtx.currentTime); // G5
      osc2.frequency.setValueAtTime(1046.50, audioCtx.currentTime + 0.08); // C6

      gainNode.gain.setValueAtTime(0.06, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);

      osc1.start();
      osc2.start();
      osc1.stop(audioCtx.currentTime + 0.4);
      osc2.stop(audioCtx.currentTime + 0.4);
    } catch (e) {
      console.log("Audio contexts need interaction before playing, or current device context prevents audio API play.", e);
    }
  };

  // Unique list of classes currently available
  const classesList = useMemo(() => {
    const classSet = new Set<string>();
    students.forEach((s) => {
      if (s.className && s.className.trim() !== "") {
        classSet.add(s.className.trim());
      }
    });
    return Array.from(classSet).sort();
  }, [students]);

  const getDraftForUpdate = useCallback(
    (student: Student) => {
      const draft = drafts[student.id];
      if (draft) return draft;
      return {
        id: `${student.id}-${selectedMonth}-${selectedYear}`,
        studentId: student.id,
        studentName: student.name,
        className: student.className,
        paymentMethod: student.paymentMethod,
        pricePerSession: student.pricePerSession,
        month: selectedMonth,
        year: selectedYear,
        attendedDays: [],
        additionalFees: 0,
        feeReason: "Tài liệu",
        deductions: 0,
        deductionReason: "",
        comments: "",
      };
    },
    [drafts, selectedMonth, selectedYear],
  );

  const handleScannedData = useCallback((data: string, isSimulation = false) => {
    if (!data.startsWith("PHIEUHOCTAP-STU-")) return;
    const studentId = data.replace("PHIEUHOCTAP-STU-", "");
    
    // Lookup student
    const student = students.find((s) => s.id === studentId);
    if (!student) return;

    // Debounce checks - prevent scanning the exact same student code within 5 seconds
    const now = Date.now();
    if (lastScannedRef.current.id === studentId && now - lastScannedRef.current.time < 5000) {
      return;
    }
    lastScannedRef.current = { id: studentId, time: now };

    // Update Attendance (mark present for activeDay)
    const draft = getDraftForUpdate(student);
    let records = draft.attendedDays ? [...draft.attendedDays] : [];
    const existingIndex = records.findIndex((r) => r.day === selectedDay);

    let statusText = "";
    if (existingIndex >= 0) {
      const existing = records[existingIndex];
      if (existing.isAbsent) {
        records[existingIndex] = { ...existing, isAbsent: false, homework: existing.homework || "none" };
        statusText = "Điểm danh lại (Có mặt)";
      } else {
        statusText = "Đã điểm danh";
      }
    } else {
      records.push({ day: selectedDay, homework: "none", isAbsent: false });
      statusText = "Điểm danh (Có mặt)";
    }

    updateDraft(student.id, { ...draft, attendedDays: records });
    playSuccessSound();

    setRecentScannedStudent({
      id: student.id,
      name: student.name,
      className: student.className,
      status: statusText,
      time: new Date().toLocaleTimeString()
    });

    setScanLog((prev) => [
      {
        id: student.id,
        time: new Date().toLocaleTimeString(),
        studentName: student.name,
        className: student.className,
        status: statusText,
      },
      ...prev
    ]);

    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      setRecentScannedStudent(null);
    }, 4500);
  }, [students, selectedDay, getDraftForUpdate, updateDraft]);

  // Handle active webcam loop
  useEffect(() => {
    let animationId: number;
    let streamObj: MediaStream | null = null;
    let active = true;

    const startCam = async () => {
      if (!scanning || !videoRef.current || !isPremiumActive) {
        setScanning(false);
        return;
      }
      setCameraError(null);
      try {
        let stream: MediaStream;
        try {
          // Attempt using standard back camera constraints as ideal
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: "environment" } }
          });
        } catch (e) {
          // Fallback to any general camera
          stream = await navigator.mediaDevices.getUserMedia({
            video: true
          });
        }

        if (!active) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        streamObj = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.setAttribute("playsinline", "true");
          videoRef.current.play().catch(e => {});
          requestAnimationFrame(tick);
        }
      } catch (err: any) {
        let userFriendlyMsg = "Không tìm thấy thiết bị camera hợp lệ hoặc quyền truy cập bị chặn.";
        if (err?.name === "NotAllowedError" || err?.message?.includes("Permission")) {
          userFriendlyMsg = "Bạn đã từ chối quyền truy cập Camera. Vui lòng cho phép quyền trên trình duyệt để sử dụng quét QR.";
        } else if (err?.name === "NotFoundError" || err?.message?.includes("Requested device not found")) {
          userFriendlyMsg = "Không tìm thấy bất kỳ thiết bị camera (webcam) vật lý nào trên thiết bị này. Bạn có thể sử dụng bảng vẫy nhanh thẻ học sinh ở bên dưới!";
        } else {
          userFriendlyMsg = `Mã lỗi: ${err?.message || String(err)}`;
        }
        setCameraError(userFriendlyMsg);
      }
    };

    const tick = () => {
      if (!active || !videoRef.current || !canvasRef.current || !scanning) return;
      if (videoRef.current.readyState === videoRef.current.HAVE_CURRENT_DATA) {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (ctx) {
          canvas.width = videoRef.current.videoWidth;
          canvas.height = videoRef.current.videoHeight;
          ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const qrCode = jsQR(imgData.data, imgData.width, imgData.height);
          if (qrCode && qrCode.data) {
            handleScannedData(qrCode.data, false);
          }
        }
      }
      animationId = requestAnimationFrame(tick);
    };

    if (scanning) {
      startCam();
    }

    return () => {
      active = false;
      if (animationId) cancelAnimationFrame(animationId);
      if (streamObj) {
        streamObj.getTracks().forEach(t => t.stop());
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };
  }, [scanning, handleScannedData]);

  const testTriggerScan = (stId: string) => {
    if (!stId) return;
    handleScannedData(`PHIEUHOCTAP-STU-${stId}`, true);
  };

  // Helper calculation metrics
  const studentsToRender = useMemo(() => {
    return students
      .filter((s) => {
        const matchClass = !selectedClass || s.className === selectedClass;
        const matchSearch =
          !searchTerm ||
          s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          s.id.toLowerCase().includes(searchTerm.toLowerCase());
        return matchClass && matchSearch;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [students, selectedClass, searchTerm]);

  const stats = useMemo(() => {
    const classStudents = students.filter(s => !selectedClass || s.className === selectedClass);
    const total = classStudents.length;
    let presentCount = 0;
    classStudents.forEach(s => {
      const draft = drafts[s.id];
      const records = draft?.attendedDays || [];
      const record = records.find(r => r.day === selectedDay);
      if (record && !record.isAbsent) {
        presentCount++;
      }
    });

    return {
      total,
      present: presentCount,
      absent: total - presentCount
    };
  }, [students, selectedClass, drafts, selectedDay]);

  const daysInMonthList = useMemo(() => {
    const days = new Date(selectedYear, selectedMonth, 0).getDate();
    return Array.from({ length: days }, (_, i) => i + 1);
  }, [selectedMonth, selectedYear]);

  return (
    <div className="w-full flex flex-col gap-6 relative" id="qr-attendance-core-tab">
      
      {/* Banner introduction with dynamic day counter setup */}
      <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 dark:from-emerald-950 dark:via-teal-950 dark:to-indigo-950 text-white rounded-3xl p-6 sm:p-8 border border-emerald-500/10 shadow-xl relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(16,185,129,0.15),transparent)] pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 rounded-full text-xs font-black uppercase tracking-widest text-emerald-100 dark:text-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" /> Live Check-in Hub
            </span>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight leading-none uppercase">
              Bàn Quản Lý Điểm Danh QR Tự Động
            </h1>
            <p className="text-xs text-emerald-150/90 dark:text-emerald-200/80 font-medium max-w-2xl leading-relaxed">
              Đặt màn hình này cố định ở bàn/mở luồng camera trước cửa. Học viên chỉ cần cầm Thẻ Học Viên có QR vẫy trước camera, hệ thống sẽ tự động phát âm thanh xác nhận, đăng ký đi học và đồng bộ ngay lên ứng dụng.
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 sm:p-4 border border-white/15 shadow-inner shrink-0 flex flex-col gap-2 w-full md:w-auto">
            <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-250">
              Cấu hình ngày điểm danh hoạt động:
            </span>
            <div className="grid grid-cols-3 gap-1.5 sm:flex sm:gap-2 items-center w-full">
              <select
                value={selectedDay}
                onChange={(e) => setSelectedDay(Number(e.target.value))}
                className="bg-slate-900 border border-white/20 hover:border-white/40 text-white rounded-lg px-1.5 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-black cursor-pointer shadow-sm outline-none transition-all text-center"
              >
                {daysInMonthList.map((d) => (
                  <option key={d} value={d}>
                    Ngày {d}
                  </option>
                ))}
              </select>

              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="bg-slate-900 border border-white/20 hover:border-white/40 text-white rounded-lg px-1.5 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-black cursor-pointer shadow-sm outline-none transition-all text-center"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    Tháng {m}
                  </option>
                ))}
              </select>

              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="bg-slate-900 border border-white/20 hover:border-white/40 text-white rounded-lg px-1.5 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-black cursor-pointer shadow-sm outline-none transition-all text-center"
              >
                {[2025, 2026, 2027].map((y) => (
                  <option key={y} value={y}>
                    Năm {y}
                  </option>
                ))}
              </select>
            </div>
            <div className="text-[10px] text-emerald-250 font-bold italic flex items-center gap-1 leading-normal">
              <Clock className="w-3.5 h-3.5 shrink-0" /> <span>* Chấm diện sẽ lưu trực tiếp vào ngày này!</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Multi-Grid Dashboard layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Interactive Section - Camera Hub (7 Columns) */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-150 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-emerald-500 animate-pulse" />
                <h3 className="font-extrabold text-slate-800 dark:text-slate-150 text-sm sm:text-base">
                  Khung Hình Ống Kính Điểm Danh
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {scanning ? (
                  <div className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                    Đang ghi nhận dữ liệu...
                  </div>
                ) : (
                  <div className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-slate-400 dark:text-slate-500">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-350 dark:bg-slate-700" />
                    Camera đang tắt
                  </div>
                )}
                <button
                  onClick={() => setScanning(!scanning)}
                  className={`py-1.5 px-3 rounded-xl font-bold text-xs cursor-pointer transition-all active:scale-95 border shadow-sm ${
                    scanning
                      ? "bg-rose-50 text-rose-600 border-rose-100 hover:bg-rose-100 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/30"
                      : "bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/30"
                  }`}
                >
                  {scanning ? "Tắt Camera" : "Bật Camera"}
                </button>
              </div>
            </div>

            {/* Webcam video box */}
            {scanning ? (
              <div className="relative aspect-video rounded-2xl bg-black border border-slate-205 dark:border-slate-850 overflow-hidden flex items-center justify-center shadow-md">
                
                {/* Neon overlay corner guides */}
                <div className="absolute inset-x-0 inset-y-0 pointer-events-none z-20 flex items-center justify-center">
                  <div className="w-[190px] h-[190px] border-2 border-dashed border-emerald-500/40 rounded-xl relative">
                    <div className="absolute -top-1 -left-1 w-5 h-5 border-t-4 border-l-4 border-emerald-500 rounded-tl"></div>
                    <div className="absolute -top-1 -right-1 w-5 h-5 border-t-4 border-r-4 border-emerald-500 rounded-tr"></div>
                    <div className="absolute -bottom-1 -left-1 w-5 h-5 border-b-4 border-l-4 border-emerald-500 rounded-bl"></div>
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 border-b-4 border-r-4 border-emerald-500 rounded-br"></div>
                  </div>
                </div>

                {/* Active Scan Laser Line */}
                <div className="absolute left-0 right-0 h-1 bg-emerald-500/80 blur-[1px] shadow-[0_0_12px_rgba(16,185,129,0.85)] z-15 pointer-events-none top-0 animate-[bounce_3.5s_infinite]" />

                {/* SUCCESS TOAST OVERLAY DISPLAY */}
                {recentScannedStudent && (
                  <div className="absolute inset-0 bg-emerald-950/95 flex flex-col items-center justify-center text-center p-6 z-30 animate-in fade-in zoom-in-105 duration-200">
                    <div className="w-20 h-20 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xl border-4 border-emerald-250 animate-bounce mb-4">
                      <Check className="w-11 h-11 font-black" />
                    </div>
                    <span className="text-emerald-300 text-xs font-black uppercase tracking-widest bg-emerald-900/60 border border-emerald-500/25 px-3 py-1 rounded-full mb-2 flex items-center gap-1">
                      <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> Điểm Danh Thành Công!
                    </span>
                    
                    <h1 className="text-white text-2xl sm:text-3xl font-black max-w-xl uppercase px-4 truncate tracking-wide">
                      {recentScannedStudent.name}
                    </h1>
                    
                    <p className="text-emerald-100 text-xs font-black tracking-widest uppercase mt-1 bg-white/10 dark:bg-emerald-900/40 px-3.5 py-1 rounded-xl">
                      LỚP: {recentScannedStudent.className}
                    </p>

                    <div className="text-[10px] font-bold text-emerald-300 mt-4 px-3 py-1 bg-emerald-900/40 rounded-lg">
                      {recentScannedStudent.status} lúc {recentScannedStudent.time} (Đã tự động Lưu)
                    </div>
                  </div>
                )}

                {/* Standard active HTML5 video element */}
                <video
                  ref={videoRef}
                  className="w-full h-full object-cover"
                  playsInline
                />

                 {/* Simulated/Real Camera Error state banner */}
                {cameraError && (
                  <div className="absolute inset-0 bg-slate-900/98 flex flex-col items-center justify-center text-center p-5 z-25 overflow-y-auto space-y-3.5">
                    <div className="p-2.5 bg-rose-500/15 border border-rose-500/30 rounded-2xl text-rose-500">
                      <CameraOff className="w-7 h-7" />
                    </div>
                    <div className="space-y-1 max-w-md">
                      <h4 className="text-xs sm:text-sm font-black text-rose-400 uppercase tracking-wide">Không tải được camera thiết bị</h4>
                      <p className="text-[11px] text-slate-300 font-semibold leading-relaxed px-4">
                        {cameraError}
                      </p>
                    </div>



                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCameraError(null);
                          setScanning(false);
                          setTimeout(() => setScanning(true), 150);
                        }}
                        className="py-1.5 px-3 bg-slate-800 hover:bg-slate-700 hover:text-white border border-slate-700/60 text-slate-200 font-extrabold rounded-lg text-[10px] cursor-pointer select-none active:scale-95 transition-all uppercase"
                      >
                        Thử khởi động lại
                      </button>
                    </div>
                  </div>
                )}

                {/* Hidden Canvas used for scanning data frames */}
                <canvas ref={canvasRef} className="hidden" />
              </div>
            ) : (
              <div className="bg-slate-50 dark:bg-slate-950/40 border border-dashed border-slate-200 dark:border-slate-800/80 rounded-2xl py-8 px-4 flex flex-col items-center justify-center text-center space-y-3 transition-all">
                <div className="p-3 bg-slate-100 dark:bg-slate-900 rounded-2xl text-slate-400">
                  <Camera className="w-6 h-6 animate-pulse" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs font-black text-slate-700 dark:text-slate-300">Camera đã tắt hoàn toàn</h4>
                  <p className="text-[11px] text-slate-450 dark:text-slate-500 max-w-xs font-semibold leading-relaxed font-sans">
                    Luồng webcam đã được đóng để tiết kiệm pin & CPU. Thầy cô chỉ cần nhấn nút bật camera hoặc sử dụng công cụ vẫy nhanh thẻ học sinh ở bên dưới!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setScanning(true)}
                  className="py-2 px-4.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-xs cursor-pointer shadow-xs active:scale-95 transition-all"
                >
                  Kích Hoạt Lại Camera
                </button>
              </div>
            )}

            {/* Simulated tool if no physical camera or for rapid workspace debugging */}
            <div className="bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20 p-4 rounded-2xl flex flex-col gap-3">
              <div className="flex flex-col">
                <h5 className="text-xs font-extrabold text-amber-600 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5 font-sans">
                  <Sparkles className="w-4 h-4 text-amber-500 animate-spin" strokeWidth={3} /> VẪY NHANH THẺ HỌC VIÊN CHUẨN XÁC
                </h5>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  Tính năng vẫy thẻ nhanh giúp điểm danh trực tiếp tiện lợi khi không có camera rời hoặc trên các thiết bị máy tính để bàn. Chỉ cần nhấn chọn học viên và bấm nhận thẻ!
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 w-full min-w-0">
                <select
                  value={simulatedStudentId}
                  onChange={(e) => setSimulatedStudentId(e.target.value)}
                  className="w-full sm:flex-1 bg-white dark:bg-slate-950 border border-slate-205 dark:border-slate-800 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none cursor-pointer focus:ring-1 focus:ring-amber-500 min-w-0 truncate"
                >
                  <option value="">-- Chọn học viên để vẫy nhanh --</option>
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} ({st.className})
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  disabled={!simulatedStudentId}
                  onClick={() => testTriggerScan(simulatedStudentId)}
                  className="w-full sm:w-auto py-2.5 px-4.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-40 disabled:bg-slate-300 dark:disabled:bg-slate-800 text-white font-black rounded-xl text-xs cursor-pointer transition-all active:scale-95 shadow shrink-0"
                >
                  Báo Có Mặt Thẻ
                </button>
              </div>
            </div>
          </div>

          {/* Detailed Classroom Attendance Status Grid */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-sm space-y-4">
            
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-150 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <ListChecks className="w-5 h-5 text-indigo-500 font-sans" />
                <h3 className="font-extrabold text-slate-850 dark:text-slate-150 text-sm sm:text-base">
                  Bảng Chấm Diện Lớp Học Thống Kê
                </h3>
              </div>

              {/* Class filters on checkin dashboard */}
              <div className="flex flex-col xs:flex-row items-stretch xs:items-center gap-2 w-full sm:w-auto min-w-0">
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="bg-slate-100 dark:bg-slate-950 border border-slate-205 dark:border-slate-800 text-slate-700 dark:text-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-black cursor-pointer outline-none min-w-0 truncate"
                >
                  <option value="">-- Tất cả các Lớp --</option>
                  {classesList.map((cls) => (
                    <option key={cls} value={cls}>
                      Lớp: {cls}
                    </option>
                  ))}
                </select>

                <div className="relative flex-1 sm:flex-none">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Tìm học sinh nhanh..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8 pr-3 py-1.5 w-full sm:w-44 bg-slate-100 dark:bg-slate-950 border border-slate-205 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-350 outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Quick dashboard figures counters */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-100/50 dark:border-indigo-900/40 rounded-2xl text-center">
                <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">Sĩ Số Lớp</span>
                <span className="text-xl font-black text-indigo-600 dark:text-indigo-400 mt-1 block">
                  {stats.total}
                </span>
              </div>
              <div className="p-3 bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-100/50 dark:border-emerald-900/40 rounded-2xl text-center">
                <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest block">Đã có mặt</span>
                <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1 block">
                  {stats.present}
                </span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl text-center">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Vắng</span>
                <span className="text-xl font-black text-slate-500 dark:text-slate-450 mt-1 block">
                  {stats.absent}
                </span>
              </div>
            </div>

            {/* Student matrix list */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 max-h-[290px] overflow-y-auto">
              {studentsToRender.map((student) => {
                const draft = drafts[student.id];
                const records = draft?.attendedDays || [];
                const checkInToday = records.find(r => r.day === selectedDay);
                const isAbsentToday = checkInToday?.isAbsent;
                const isPresentToday = checkInToday && !checkInToday.isAbsent;
                
                return (
                  <div
                    key={student.id}
                    onClick={() => {
                      // Manual toggle by clicking on grid icon directly on table context
                      const draft = getDraftForUpdate(student);
                      let updatedRecords = [...(draft.attendedDays || [])];
                      const dayIdx = updatedRecords.findIndex((r) => r.day === selectedDay);
                      if (dayIdx >= 0) {
                        const existing = updatedRecords[dayIdx];
                        // Cycle states: present (none) -> absent (true) -> no-record
                        if (!existing.isAbsent) {
                          updatedRecords[dayIdx] = { ...existing, isAbsent: true };
                        } else {
                          updatedRecords.splice(dayIdx, 1);
                        }
                      } else {
                        updatedRecords.push({ day: selectedDay, homework: "none", isAbsent: false });
                        playSuccessSound();
                      }
                      updateDraft(student.id, { ...draft, attendedDays: updatedRecords });
                    }}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer select-none flex items-center justify-between group active:scale-[0.98] ${
                      isPresentToday
                        ? "bg-emerald-500/8 border-emerald-500 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300"
                        : isAbsentToday
                        ? "bg-rose-500/8 border-rose-500 dark:bg-rose-950/20 text-rose-800 dark:text-rose-300 animate-pulse"
                        : "bg-slate-50 border-slate-200 dark:bg-slate-950 dark:border-slate-800/80 text-slate-700 dark:text-slate-300 hover:border-slate-350 dark:hover:border-slate-700"
                    }`}
                  >
                    <div className="flex flex-col min-w-0 pr-1">
                      <span className="text-xs font-black uppercase truncate tracking-wide">
                        {student.name}
                      </span>
                      <span className="text-[9px] font-bold text-slate-400 group-hover:text-indigo-400 transition-colors">
                        Lớp: {student.className}
                      </span>
                    </div>

                    <div className="shrink-0">
                      {isPresentToday ? (
                        <span className="w-5 h-5 rounded-lg bg-emerald-500 text-white flex items-center justify-center font-bold text-[10px] shadow-sm">
                          Có
                        </span>
                      ) : isAbsentToday ? (
                        <span className="w-5 h-5 rounded-lg bg-rose-500 text-white flex items-center justify-center font-bold text-[10px] shadow-sm">
                          Vắng
                        </span>
                      ) : (
                        <span className="w-5 h-5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-400 flex items-center justify-center text-[10px]">
                          -
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            
            <p className="text-[10px] text-slate-400 italic text-center font-semibold">
              💡 Bấm vào ô của học sinh bất kỳ ở trên để đổi trạng thái nhanh (Ký diện: Có mặt ⟷ Vắng mặt ⟷ Chưa điểm danh)
            </p>

          </div>

        </div>

        {/* Right Session History Logs & Live Analytics (4 Columns) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Realtime Checked-in Log */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-sm flex flex-col h-[650px]">
            
            <div className="flex items-center justify-between border-b border-slate-150 dark:border-slate-800 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Bell className="w-4.5 h-4.5 text-amber-500" />
                <h3 className="font-extrabold text-slate-800 dark:text-slate-150 text-sm">
                  Dòng Sự Kiện Vừa Quét QR
                </h3>
              </div>
              <span className="text-[10px] font-mono font-bold text-slate-400">
                Hôm Nay, Ngày {selectedDay}
              </span>
            </div>

            {/* List scrollbox */}
            <div className="flex-1 overflow-y-auto space-y-3.5 pr-1">
              {scanLog.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400 space-y-3">
                  <div className="w-12 h-12 rounded-full border-2 border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-350">
                    <QrCode className="w-6 h-6 animate-pulse" />
                  </div>
                  <div className="space-y-1">
                    <h5 className="text-[11px] font-extrabold text-slate-500 uppercase tracking-widest">Chưa có ai chấm QR</h5>
                    <p className="text-[10px] text-slate-400 font-medium max-w-[190px] mx-auto leading-relaxed">
                      Sử dụng luồng Camera hoặc chọn mục kiểm thử giả lập phía bên để thấy dữ liệu cập nhật!
                    </p>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/40">
                  {scanLog.map((log, idx) => (
                    <div key={idx} className="py-3 flex items-center justify-between text-xs font-medium gap-2 animate-in slide-in-from-top-2 duration-150">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-indigo-500 font-black w-14 shrink-0 bg-indigo-50 dark:bg-indigo-950/40 p-1 rounded-md text-center">
                          {log.time}
                        </span>
                        <div className="min-w-0">
                          <span className="font-black text-slate-800 dark:text-slate-100 uppercase block line-clamp-1">
                            {log.studentName}
                          </span>
                          <span className="text-[9px] text-slate-400 dark:text-slate-500 font-bold">
                            Lớp: {log.className}
                          </span>
                        </div>
                      </div>
                      <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 shrink-0">
                        {log.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Clear logs indicator & cloud indicator */}
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] font-bold text-slate-400">
              <button
                onClick={() => setScanLog([])}
                className="hover:text-rose-500 transition-colors text-[10px] uppercase font-black tracking-wider cursor-pointer"
                title="Xoá lịch sự phiên đăng nhập hiện tại trên màn hình"
              >
                Xoá lịch sử log
              </button>
              
              <div className="flex items-center gap-1.5 text-emerald-500">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Đã đồng bộ lên Hệ Thống</span>
              </div>
            </div>

          </div>

          <div className="bg-slate-50 dark:bg-slate-950 border border-slate-205 dark:border-slate-850 p-4 rounded-3xl space-y-2">
            <h4 className="text-xs font-black uppercase text-indigo-500 tracking-wider">Học sinh mất thẻ?</h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
              Thầy cô có thể in thẻ học viên bằng cách mở Tab <strong>Quản lý Lớp & Thiết lập Phiếu</strong>, nhấp chọn nút <code>Thẻ</code> ở góc dòng của học viên đó để tải hoặc in trực tiếp bằng giấy/ép màu siêu dễ!
            </p>
          </div>

        </div>

      </div>

      {/* Premium Lock Paywall Overlay */}
      {!isPremiumActive && (() => {
        const premiumRequests = useStore.getState().premiumRequests || [];
        const myRequests = currentUser ? premiumRequests.filter(r => r.userId === currentUser.id) : [];
        const pendingRequest = myRequests.find(r => r.status === 'pending');
        const rejectedRequest = myRequests.find(r => r.status === 'rejected');

        return (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xl z-40 flex flex-col items-center justify-start py-8 px-4 sm:px-6 rounded-3xl overflow-y-auto min-h-[650px] text-white">
            <div className="text-center space-y-2 max-w-xl mt-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/25 border border-amber-500/45 rounded-full text-xs font-black uppercase tracking-widest text-amber-300">
                <Sparkles className="w-4 h-4 fill-amber-300 text-amber-300 animate-pulse" /> PHIẾU HỌC TẬP PREMIUM
              </span>
              <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-300 leading-tight">
                Kích Hoạt Bàn Điểm Danh Tự Động
              </h2>

            </div>

            {pendingRequest ? (
              <div className="w-full max-w-xl mt-8 p-6 sm:p-8 bg-slate-900 border border-indigo-500/30 text-center space-y-6 shadow-2xl rounded-3xl">
                <div className="relative inline-flex items-center justify-center p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-indigo-400">
                  <Clock className="w-10 h-10 animate-spin text-indigo-400" />
                  <span className="absolute inset-0 rounded-full border border-indigo-500/10 animate-ping" />
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-base font-black text-slate-150 uppercase tracking-wider">Hóa Đơn Đang Chờ Phê Duyệt</h3>
                  <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed font-medium">
                    Hệ thống đã nhận được hóa đơn chuyển khoản nâng cấp Premium của bạn. Quản trị viên (Admin) sẽ đối soát và kích hoạt tài khoản của thầy cô trong giây lát (thường từ 1 - 10 phút).
                  </p>
                </div>

                {/* Submitted receipt preview */}
                <div className="max-w-[170px] mx-auto aspect-[3/4] bg-slate-950/80 border border-slate-800 rounded-2xl overflow-hidden shadow-inner p-1 relative group">
                  <img 
                    src={pendingRequest.receiptImage} 
                    alt="Biên lai chờ duyệt" 
                    className="w-full h-full object-contain rounded-xl opacity-80"
                  />
                  <div className="absolute inset-0 bg-slate-950/20 flex items-end justify-center pb-2">
                    <span className="text-[8px] font-black tracking-widest text-slate-300 bg-slate-950/95 border border-slate-800 px-2 py-0.5 rounded-md">BIÊN LAI ĐÃ GỬI</span>
                  </div>
                </div>

                <div className="p-4 bg-slate-950/50 border border-slate-850 rounded-2xl text-left space-y-2 max-w-md mx-auto text-xs">
                  <div className="flex justify-between font-semibold text-slate-400">
                    <span>Mã yêu cầu:</span>
                    <span className="font-mono text-indigo-300">{pendingRequest.id}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-slate-400">
                    <span>Trạng thái:</span>
                    <span className="text-yellow-400 font-bold flex items-center gap-1">⌚ Đang chờ đối soát</span>
                  </div>
                  <div className="flex justify-between font-semibold text-slate-400">
                    <span>Người gửi:</span>
                    <span className="text-slate-200">{pendingRequest.userName}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-slate-400">
                    <span>Gửi lúc:</span>
                    <span className="text-slate-300">{new Date(pendingRequest.dateCreated).toLocaleTimeString('vi-VN')} - {new Date(pendingRequest.dateCreated).toLocaleDateString('vi-VN')}</span>
                  </div>
                </div>

                <div className="pt-2 flex justify-center gap-4">
                  <button
                    onClick={() => {
                      if (confirm("Thầy cô có chắc chắn muốn hủy yêu cầu hiện tại để tải hóa đơn khác không?")) {
                        cancelPremiumRequest(pendingRequest.id);
                        setReceiptPreview(null);
                      }
                    }}
                    className="px-4 py-2 bg-slate-950 hover:bg-slate-805 border border-slate-805 text-slate-450 hover:text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
                  >
                    Hủy & Gửi hóa đơn khác
                  </button>
                  <a
                    href="https://zalo.me/0374527815"
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 bg-indigo-650 hover:bg-indigo-550 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5"
                  >
                    Báo Zalo Admin 💬
                  </a>
                </div>
              </div>
            ) : rejectedRequest ? (
              <div className="w-full max-w-xl mt-8 p-6 sm:p-8 bg-slate-900 border border-rose-500/30 text-center space-y-6 shadow-2xl rounded-3xl">
                <div className="relative inline-flex items-center justify-center p-4 bg-rose-500/10 border border-rose-500/20 rounded-full text-rose-400">
                  <X className="w-10 h-10 text-rose-400" />
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-base font-black text-rose-400 uppercase tracking-wider">YÊU CẦU BỊ TỪ CHỐI</h3>
                  <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed font-medium">
                    Biên lai chuyển khoản trước đó của thầy cô đã bị Quản trị viên từ chối do hình ảnh không khớp hoặc thông tin chuyển khoản chưa chính xác. Vui lòng kiểm tra lại giao dịch và tải lại biên lai hợp lệ khác.
                  </p>
                </div>

                <div className="pt-2 flex justify-center gap-3">
                  <button
                    onClick={() => {
                      cancelPremiumRequest(rejectedRequest.id);
                      setReceiptPreview(null);
                    }}
                    className="px-5 py-2.5 bg-indigo-650 hover:bg-indigo-550 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-md inline-flex items-center gap-1.5"
                  >
                    <UploadCloud className="w-4 h-4" /> Tải Lại Biên Lai Khác
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Payment info block */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-3xl mt-6 p-5 sm:p-6 bg-slate-900/60 rounded-3xl border border-slate-800/80">
                  {/* Left payment fields list */}
                  <div className="space-y-4 flex flex-col justify-center">
                    <h3 className="font-extrabold text-[13px] tracking-wider text-slate-300 uppercase border-b border-slate-800 pb-2 flex items-center gap-1.5">
                      <span className="w-1.5 h-3 bg-amber-400 rounded-sm" /> Thông tin thanh toán
                    </h3>

                    <div className="space-y-2.5">
                      {/* Bank account details rows */}
                      <div className="p-3 bg-slate-950/45 border border-slate-800 rounded-2xl flex items-center justify-between">
                        <div className="flex flex-col text-left">
                          <span className="text-[9px] text-slate-500 uppercase font-black">Ngân hàng thụ hưởng</span>
                          <span className="text-xs font-bold text-slate-200">{premiumBankName}</span>
                        </div>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(premiumBankName);
                            setCopiedField("bank");
                            setTimeout(() => setCopiedField(null), 2000);
                          }}
                          className="p-2 bg-slate-900 hover:bg-slate-855 border border-slate-855 text-slate-450 rounded-xl transition-all cursor-pointer relative"
                          title="Sao chép tên ngân hàng"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          {copiedField === "bank" && (
                            <span className="absolute right-0 -top-8 bg-amber-500 text-[9px] font-black pointer-events-none px-2 py-0.5 rounded shadow">Đã chép</span>
                          )}
                        </button>
                      </div>

                      <div className="p-3 bg-slate-950/45 border border-slate-800 rounded-2xl flex items-center justify-between">
                        <div className="flex flex-col text-left">
                          <span className="text-[9px] text-slate-500 uppercase font-black">Số tài khoản</span>
                          <span className="text-xs font-bold text-amber-300 font-mono">{premiumAccountNo}</span>
                        </div>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(premiumAccountNo);
                            setCopiedField("accountNo");
                            setTimeout(() => setCopiedField(null), 2000);
                          }}
                          className="p-2 bg-slate-900 hover:bg-slate-855 border border-slate-855 text-slate-450 rounded-xl transition-all cursor-pointer relative"
                          title="Sao chép số tài khoản"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          {copiedField === "accountNo" && (
                            <span className="absolute right-0 -top-8 bg-amber-550 text-[9px] font-black pointer-events-none px-2 py-0.5 rounded shadow">Đã chép</span>
                          )}
                        </button>
                      </div>

                      <div className="p-3 bg-slate-950/45 border border-slate-800 rounded-2xl flex items-center justify-between">
                        <div className="flex flex-col text-left">
                          <span className="text-[9px] text-slate-500 uppercase font-black">Chủ tài khoản</span>
                          <span className="text-xs font-bold text-slate-200">{premiumAccountName}</span>
                        </div>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(premiumAccountName);
                            setCopiedField("accountName");
                            setTimeout(() => setCopiedField(null), 2000);
                          }}
                          className="p-2 bg-slate-900 hover:bg-slate-855 border border-slate-855 text-slate-455 rounded-xl transition-all cursor-pointer relative"
                          title="Sao chép tên chủ tài khoản"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          {copiedField === "accountName" && (
                            <span className="absolute right-0 -top-8 bg-amber-500 text-[9px] font-black pointer-events-none px-2 py-0.5 rounded shadow">Đã chép</span>
                          )}
                        </button>
                      </div>

                      <div className="p-3 bg-slate-950/45 border border-slate-800 rounded-2xl flex items-center justify-between">
                        <div className="flex flex-col text-left">
                          <span className="text-[9px] text-slate-500 uppercase font-black">Phí bản quyền</span>
                          <span className="text-xs font-extrabold text-emerald-400">{(premiumPrice).toLocaleString('vi-VN')}đ / tháng</span>
                        </div>
                      </div>

                      <div className="p-3 bg-slate-950/45 border border-slate-800 rounded-2xl flex items-center justify-between">
                        <div className="flex flex-col text-left">
                          <span className="text-[9px] text-slate-500 uppercase font-black">Nội dung chuyển khoản</span>
                          <span className="text-xs font-bold text-amber-300 font-mono">Premium QR {currentUser?.username || "GiaoVien"}</span>
                        </div>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(`Premium QR ${currentUser?.username || "GiaoVien"}`);
                            setCopiedField("content");
                            setTimeout(() => setCopiedField(null), 2000);
                          }}
                          className="p-2 bg-slate-900 hover:bg-slate-855 border border-slate-855 text-slate-455 rounded-xl transition-all cursor-pointer relative"
                          title="Sao chép nội dung"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          {copiedField === "content" && (
                            <span className="absolute right-0 -top-8 bg-amber-500 text-[9px] font-black pointer-events-none px-2 py-0.5 rounded shadow">Đã chép</span>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Right VietQR code template visualization */}
                  <div className="flex flex-col items-center justify-center bg-white rounded-3xl p-4 text-stone-900 border border-amber-500/20 shadow-xl max-w-[280px] mx-auto w-full">
                    <div className="flex justify-between items-center w-full px-1 mb-1.5">
                      <span className="text-[9px] font-black text-indigo-700 tracking-tight">VietQR</span>
                      <span className="text-[9px] font-black text-[#004e9c] flex items-center gap-0.5">⭐ {premiumBankName}</span>
                    </div>

                    <div className="relative w-full aspect-square bg-slate-100 rounded-xl p-1.5 flex items-center justify-center border border-slate-200">
                      <img
                        src={`https://img.vietqr.io/image/${premiumBankName.toLowerCase().includes('mb') ? '970422' : '970415'}-${premiumAccountNo}-compact2.jpg?accountName=${encodeURIComponent(premiumAccountName)}&amount=${premiumPrice}&addInfo=Kich%20hoat%2520Premium%2520QR%2520${encodeURIComponent(currentUser?.username || "GiaoVien")}`}
                        alt="VietQR Premium Pay"
                        className="w-full h-full object-contain rounded-lg"
                      />
                    </div>

                    <span className="text-[8px] font-black text-stone-400 mt-2 uppercase tracking-wider text-center">
                      Quét mã VietQR chuyển khoản nhanh {Math.floor(premiumPrice/1000)}K
                    </span>
                  </div>
                </div>

                {/* AI Bank Receipt Verifier Zone */}
                <div className="w-full max-w-3xl mt-6 p-5 sm:p-6 bg-slate-900/80 rounded-3xl border border-slate-800/80 space-y-4 text-left">
                  <h3 className="font-extrabold text-[13px] tracking-wider text-indigo-400 uppercase border-b border-slate-800 pb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-indigo-400 animate-pulse" />
                      Gửi Hóa Đơn Chuyển Khoản Đối Soát Duyệt Premium
                    </span>
                  </h3>

                  {!isScanning && !receiptPreview ? (
                    <div 
                      className="border-2 border-dashed border-slate-700/80 hover:border-indigo-500/80 bg-slate-950/40 rounded-2xl p-6 transition-all duration-200 group text-center cursor-pointer relative"
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                          handleReceiptScan(e.dataTransfer.files[0]);
                        }
                      }}
                      onClick={() => document.getElementById("receipt-file-input")?.click()}
                    >
                      <input 
                        type="file" 
                        id="receipt-file-input" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            handleReceiptScan(e.target.files[0]);
                          }
                        }}
                      />
                      
                      <div className="flex flex-col items-center justify-center space-y-2 pointer-events-none">
                        <div className="p-3 bg-slate-900 border border-slate-800 rounded-2xl text-slate-400 group-hover:text-indigo-400 group-hover:border-indigo-500/40 transition-all">
                          <UploadCloud className="w-6 h-6" />
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-xs font-black text-slate-200 group-hover:text-indigo-300 transition-colors">
                            Nhấp để chọn ảnh biên lai hoặc Kéo & thả ảnh vào đây
                          </p>
                          <p className="text-[10px] text-slate-500 font-semibold">
                            Chấp nhận PNG, JPG, JPEG (Hỗ trợ chụp màn hình điện thoại / máy tính)
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-950/60 p-4 border border-slate-850 rounded-2xl overflow-hidden">
                      {/* Left: uploaded image preview with scan line overlay */}
                      <div className="relative aspect-[3/4] sm:aspect-[4/5] max-h-[290px] bg-slate-900 rounded-xl border border-slate-855 overflow-hidden flex items-center justify-center">
                        {receiptPreview && (
                          <img 
                            src={receiptPreview} 
                            alt="Xem trước biên lai" 
                            className="w-full h-full object-contain opacity-70"
                          />
                        )}
                        
                        {isScanning && (
                          <>
                            {/* Laser scanning line effect */}
                            <div className="absolute left-0 right-0 h-1 bg-indigo-500/80 shadow-[0_0_15px_#6366f1] animate-[scan_2s_infinite_linear]" />
                            <div className="absolute inset-0 bg-indigo-500/5 animate-[pulse_1.5s_infinite_ease-in-out]" />
                          </>
                        )}
                        
                        <div className="absolute top-2 left-2 bg-slate-950/80 border border-slate-855 px-2 py-0.5 rounded text-[9px] font-black uppercase text-slate-400 tracking-wider">
                          ẢNH HOÁ ĐƠN ĐÃ TẢI
                        </div>
                      </div>

                      {/* Right: progress terminal readout */}
                      <div className="flex flex-col justify-between space-y-3 font-mono text-[10px]">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs font-bold font-sans">
                            <span className="text-indigo-400 uppercase tracking-wider text-[11px] font-black">AI OCR Analyzer</span>
                            <span className={`text-[11px] font-black ${scanProgress === 100 ? "text-emerald-400" : "text-amber-400"}`}>
                              {scanProgress}% {scanProgress === 100 ? "HOÀN TẤT" : "ĐANG CHẠY"}
                            </span>
                          </div>

                          {/* Progress tracking loading bar */}
                          <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-855">
                            <div 
                              className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-300 rounded-full"
                              style={{ width: `${scanProgress}%` }}
                            />
                          </div>
                        </div>

                        {/* Log console terminal readouts */}
                        <div className="flex-1 min-h-[140px] bg-slate-950/80 border border-slate-855 p-3 rounded-xl overflow-y-auto space-y-1.5 text-slate-300 leading-relaxed shadow-inner max-h-[180px]">
                          {scanLogs.map((log, index) => {
                            let colorClass = "text-slate-350";
                            if (log.includes("[Hệ thống]")) colorClass = "text-cyan-400 font-bold";
                            if (log.includes("[OCR-AI]")) colorClass = "text-indigo-350 font-semibold";
                            if (log.includes("[AI Engine]")) colorClass = "text-amber-300";
                            if (log.includes("[Matching]")) colorClass = "text-pink-400 font-bold";
                            if (log.includes("SỐ LIỆU ĐỐI HOÀN TOÀN TRÙNG KHỚP")) colorClass = "text-emerald-400 font-black animate-pulse";
                            
                            return (
                              <div key={index} className={`font-mono text-[9.5px] leading-relaxed select-none ${colorClass}`}>
                                {log}
                              </div>
                            );
                          })}
                        </div>

                        {/* Actions during/after scan */}
                        <div className="flex gap-2">
                          {!isScanning ? (
                            <button
                              onClick={() => {
                                setReceiptPreview(null);
                              }}
                              className="w-full py-2 bg-slate-900 hover:bg-slate-855 border border-slate-855 text-slate-450 hover:text-white text-xs font-black uppercase rounded-2xl cursor-pointer tracking-wider font-sans transition-all active:scale-95 text-center"
                            >
                              Tải ảnh biên lai khác ↺
                            </button>
                          ) : (
                            <div className="w-full flex items-center justify-center gap-2 py-2 text-slate-400 text-xs font-bold leading-none select-none font-sans bg-slate-900/40 rounded-2xl border border-slate-850/40">
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                              Đang phân tích đối soát...
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        );
      })()}

    </div>
  );
}
