import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useStore, Student, isUserPremium } from "../../store";
import {
  QrCode,
  Camera,
  CameraOff,
  Check,
  Sparkles,
  Clock,
  Volume2,
  ListChecks,
  Search,
  Bell,
  RefreshCw,
  Copy,
  Lock,
  Upload
} from "lucide-react";
import jsQR from "jsqr";
import confetti from "canvas-confetti";

interface QrAttendanceTabProps {
  students: Student[];
}

export function QrAttendanceTab({ students }: QrAttendanceTabProps) {
  const { drafts, updateDraft, currentUser, config, syncWithServer, createPremiumPaymentLink, checkPremiumPaymentStatus, startFreeTrial } = useStore();

  const premiumPrice = useMemo(() => {
    const rawPrice = config?.premiumPrice ?? 49000;
    return rawPrice <= 1000 ? rawPrice * 1000 : rawPrice;
  }, [config?.premiumPrice]);

  const premiumYearPrice = useMemo(() => {
    const rawPrice = config?.premiumYearPrice ?? 99000;
    return rawPrice <= 1000 ? rawPrice * 1000 : rawPrice;
  }, [config?.premiumYearPrice]);

  const premiumLifetimePrice = useMemo(() => {
    const rawPrice = config?.premiumLifetimePrice ?? 200000;
    return rawPrice <= 1000 ? rawPrice * 1000 : rawPrice;
  }, [config?.premiumLifetimePrice]);

  const premiumBankName = config?.premiumBankName ?? 'MB Bank';
  const premiumAccountNo = config?.premiumAccountNo ?? '0012512049999';
  const premiumAccountName = config?.premiumAccountName ?? 'DOAN NHUT PHAT';

  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [selectedDay, setSelectedDay] = useState(currentDate.getDate());
  
  const [selectedClass, setSelectedClass] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [scanning, setScanning] = useState(false);
  const [useFacingEnvironment, setUseFacingEnvironment] = useState(true);
  const [scanLog, setScanLog] = useState<Array<{ time: string; studentName: string; className: string; status: string; id: string }>>([]);
  const [recentScannedStudent, setRecentScannedStudent] = useState<{ id: string; name: string; className: string; status: string; time: string } | null>(null);
  
  const [simulatedStudentId, setSimulatedStudentId] = useState<string>("");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isDemoUnlocked, setIsDemoUnlocked] = useState(false);

  // 🛠️ Diagnostic State for QR Scanner troubleshooting
  const [diagnosticLogs, setDiagnosticLogs] = useState<Array<{ id: string; time: string; msg: string; type: 'info' | 'warn' | 'error' | 'success' }>>([]);
  const [streamMetrics, setStreamMetrics] = useState<{ resolution: string; fps: number; frameIntervalMs: number; engine: string; lastError: string | null }>({
    resolution: "Đang chờ khởi tạo...",
    fps: 0,
    frameIntervalMs: 0,
    engine: "Chưa xác định",
    lastError: null
  });
  const [showDiagnosticPanel, setShowDiagnosticPanel] = useState<boolean>(true);

  const addDiagLog = useCallback((msg: string, type: 'info' | 'warn' | 'error' | 'success' = 'info', extraData?: any) => {
    const timestamp = new Date().toLocaleTimeString('vi-VN', { hour12: false }) + '.' + String(Date.now() % 1000).padStart(3, '0');
    const logItem = { id: Math.random().toString(36).substring(2, 9), time: timestamp, msg, type };
    
    // Console log output for browser DevTools
    const consolePrefix = `[QR Scanner Diagnostic ${timestamp}]`;
    if (type === 'error') {
      console.error(consolePrefix, msg, extraData || '');
    } else if (type === 'warn') {
      console.warn(consolePrefix, msg, extraData || '');
    } else {
      console.log(consolePrefix, msg, extraData || '');
    }

    setDiagnosticLogs(prev => [logItem, ...prev.slice(0, 49)]);
  }, []);

  const isPremiumActive = !!(currentUser && isUserPremium(currentUser)) || isDemoUnlocked;

  useEffect(() => {
    localStorage.removeItem("premium_qr_unlocked");
    localStorage.removeItem("demo_premium_used");
  }, []);

  // 🌟 Lưu ý: Tiến trình rà soát URL và kích hoạt Premium tự động đã được hợp nhất lên cấp cha (TeacherPage.tsx)
  // để hiển thị Modal kết quả đối soát trực quan, tránh trùng lặp cuộc gọi API.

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
        console.error(e);
      }
    }, 4000);
    return () => clearInterval(checkInterval);
  }, [isPremiumActive, syncWithServer]);

  const [copiedField, setCopiedField] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastScannedRef = useRef<{ id: string; time: number }>({ id: "", time: 0 });
  const toastTimeoutRef = useRef<any>(null);

  const playSuccessSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc1 = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      osc1.connect(gainNode); osc2.connect(gainNode); gainNode.connect(audioCtx.destination);
      osc1.type = "sine"; osc2.type = "sine";
      osc1.frequency.setValueAtTime(523.25, audioCtx.currentTime);
      osc1.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.08);
      osc2.frequency.setValueAtTime(783.99, audioCtx.currentTime);
      osc2.frequency.setValueAtTime(1046.50, audioCtx.currentTime + 0.08);

      gainNode.gain.setValueAtTime(0.06, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);

      osc1.start(); osc2.start();
      osc1.stop(audioCtx.currentTime + 0.4); osc2.stop(audioCtx.currentTime + 0.4);

      confetti({ particleCount: 50, spread: 60, origin: { y: 0.8 } });
    } catch (e) {}
  };

  const classesList = useMemo(() => {
    const classSet = new Set<string>();
    students.forEach((s) => { if (s.className && s.className.trim() !== "") classSet.add(s.className.trim()); });
    return Array.from(classSet).sort();
  }, [students]);

  const getDraftForUpdate = useCallback((student: Student) => {
    const draft = drafts[student.id];
    if (draft) return draft;
    return {
      id: `${student.id}-${selectedMonth}-${selectedYear}`,
      studentId: student.id, studentName: student.name, className: student.className,
      paymentMethod: student.paymentMethod, pricePerSession: student.pricePerSession,
      month: selectedMonth, year: selectedYear, attendedDays: []
    };
  }, [drafts, selectedMonth, selectedYear]);

  const handleScannedData = useCallback((data: string, isSimulation = false) => {
    if (!data) return;
    const cleanData = data.trim();
    if (!cleanData) return;

    // Retrieve latest state of ALL store students as fallback
    const allStoreStudents = useStore.getState().students || [];
    const poolOfStudents = students.length ? students : allStoreStudents;

    const searchTerms: string[] = [cleanData];

    // Extract student ID from standard prefixes "PHIEUHOCTAP-STU-" or "STU-" or "stu_"
    const indexPhieu = cleanData.indexOf("PHIEUHOCTAP-STU-");
    if (indexPhieu !== -1) {
      const extracted = cleanData.substring(indexPhieu + "PHIEUHOCTAP-STU-".length).trim();
      if (extracted) searchTerms.push(extracted);
    }

    const indexStu = cleanData.indexOf("STU-");
    if (indexStu !== -1) {
      const extracted = cleanData.substring(indexStu + "STU-".length).trim();
      if (extracted) searchTerms.push(extracted);
    }

    let student: Student | undefined = undefined;

    // 1. Match by exact or normalized ID across candidate terms
    for (const term of searchTerms) {
      const lowerTerm = term.toLowerCase();
      student = poolOfStudents.find((s) => {
        const sid = s.id.trim().toLowerCase();
        const cleanSid = sid.replace(/^(phieuhoctap-)?stu[-_]?/, "");
        const cleanTerm = lowerTerm.replace(/^(phieuhoctap-)?stu[-_]?/, "");
        return sid === lowerTerm || cleanSid === cleanTerm || (cleanTerm.length >= 3 && cleanSid.includes(cleanTerm));
      });
      if (student) break;
    }

    // 2. Fallback search in ALL store students
    if (!student && allStoreStudents.length > 0) {
      for (const term of searchTerms) {
        const lowerTerm = term.toLowerCase();
        student = allStoreStudents.find((s) => {
          const sid = s.id.trim().toLowerCase();
          const cleanSid = sid.replace(/^(phieuhoctap-)?stu[-_]?/, "");
          const cleanTerm = lowerTerm.replace(/^(phieuhoctap-)?stu[-_]?/, "");
          return sid === lowerTerm || cleanSid === cleanTerm || (cleanTerm.length >= 3 && cleanSid.includes(cleanTerm));
        });
        if (student) break;
      }
    }

    // 3. Try phone number matching if cleanData contains digits
    if (!student) {
      const cleanDigits = cleanData.replace(/\D/g, "");
      if (cleanDigits.length >= 6) {
        student = poolOfStudents.find((s) => {
          const sPhone = (s.phone || "").replace(/\D/g, "");
          return sPhone && (sPhone.includes(cleanDigits) || cleanDigits.includes(sPhone));
        });
      }
    }

    // 4. Try student name matching
    if (!student) {
      const lowerData = cleanData.toLowerCase();
      student = poolOfStudents.find((s) => {
        const sName = s.name.trim().toLowerCase();
        return sName === lowerData || (lowerData.length >= 3 && lowerData.includes(sName)) || (sName.length >= 3 && sName.includes(lowerData));
      });
    }

    const now = Date.now();

    // 🚨 IF NO MATCHING STUDENT FOUND
    if (!student) {
      if (lastScannedRef.current.id === cleanData && now - lastScannedRef.current.time < 2500) {
        return;
      }
      lastScannedRef.current = { id: cleanData, time: now };

      const notFoundStatus = `Mã không khớp: "${cleanData.length > 22 ? cleanData.substring(0, 20) + "..." : cleanData}"`;
      setRecentScannedStudent({
        id: "unknown",
        name: "Mã QR Chưa Khớp Học Sinh",
        className: "N/A",
        status: notFoundStatus,
        time: new Date().toLocaleTimeString('vi-VN')
      });

      setScanLog((prev) => [
        {
          id: "unmatched-" + Date.now(),
          time: new Date().toLocaleTimeString('vi-VN'),
          studentName: "Mã QR Không Thuộc Danh Sách",
          className: cleanData,
          status: "Chưa tìm thấy học sinh"
        },
        ...prev
      ]);

      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = setTimeout(() => setRecentScannedStudent(null), 3500);
      return;
    }

    // 🚨 IF RE-SCANNED TOO QUICKLY (within 2.5s for same student)
    if (lastScannedRef.current.id === student.id && now - lastScannedRef.current.time < 2500) {
      return;
    }

    lastScannedRef.current = { id: student.id, time: now };

    // 🎯 AUTO CHECK-IN IMMEDIATELY ("ĐIỂM DANH LUÔN")
    const draft = getDraftForUpdate(student);
    let records = draft.attendedDays ? [...draft.attendedDays] : [];
    const existingIndex = records.findIndex((r) => r.day === selectedDay);

    let statusText = "";
    if (existingIndex >= 0) {
      const existing = records[existingIndex];
      if (existing.isAbsent) {
        records[existingIndex] = { ...existing, isAbsent: false, homework: existing.homework || "none" };
        statusText = `✅ ĐIỂM DANH LẠI (CÓ MẶT NGÀY ${selectedDay}/${selectedMonth})`;
      } else {
        statusText = `✅ ĐÃ CÓ MẶT TỪ TRƯỚC (NGÀY ${selectedDay}/${selectedMonth})`;
      }
    } else {
      records.push({ day: selectedDay, homework: "none", isAbsent: false });
      statusText = `✅ ĐIỂM DANH CÓ MẶT THÀNH CÔNG (NGÀY ${selectedDay}/${selectedMonth})`;
    }

    updateDraft(student.id, { ...draft, attendedDays: records });
    playSuccessSound();

    setRecentScannedStudent({
      id: student.id,
      name: student.name,
      className: student.className,
      status: statusText,
      time: new Date().toLocaleTimeString('vi-VN')
    });

    setScanLog((prev) => [
      {
        id: student.id + "-" + Date.now(),
        time: new Date().toLocaleTimeString('vi-VN'),
        studentName: student.name,
        className: student.className,
        status: statusText
      },
      ...prev
    ]);

    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setRecentScannedStudent(null), 4500);

  }, [students, selectedDay, selectedMonth, getDraftForUpdate, updateDraft]);

  const handleScannedDataRef = useRef(handleScannedData);
  useEffect(() => {
    handleScannedDataRef.current = handleScannedData;
  }, [handleScannedData]);

  useEffect(() => {
    let animationId: number;
    let streamObj: MediaStream | null = null;
    let active = true;
    let lastScanTime = 0;

    // Check for native browser BarcodeDetector API (Chromium, Android, iOS Safari 17+)
    let barcodeDetector: any = null;
    let engineName = "jsQR (Canvas Rendering Engine)";
    if (typeof window !== "undefined" && "BarcodeDetector" in window) {
      try {
        barcodeDetector = new (window as any).BarcodeDetector({ formats: ["qr_code"] });
        engineName = "Native BarcodeDetector API";
        addDiagLog("Đã khởi tạo engine nhận diện phần cứng: Native BarcodeDetector API", "info");
      } catch (e: any) {
        barcodeDetector = null;
        addDiagLog(`Lỗi khởi tạo BarcodeDetector (chuyển sang jsQR): ${e?.message || e}`, "warn");
      }
    } else {
      addDiagLog("Trình duyệt không hỗ trợ BarcodeDetector native, sử dụng engine jsQR canvas.", "info");
    }

    const startCam = async () => {
      if (!scanning || !videoRef.current) return;
      setCameraError(null);
      addDiagLog("Đang kiểm tra thiết bị và yêu cầu quyền truy cập Camera...", "info");

      if (!navigator?.mediaDevices?.getUserMedia) {
        const noMediaMsg = "Trình duyệt không hỗ trợ API Camera (getUserMedia).";
        addDiagLog(`[LỖI API CAMERA] ${noMediaMsg}`, "error");
        setCameraError(noMediaMsg);
        return;
      }

      try {
        let stream: MediaStream | null = null;
        
        // Attempt 1: Ideal facing mode and resolution
        try { 
          stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
              facingMode: useFacingEnvironment ? { ideal: "environment" } : "user",
              width: { ideal: 1280 },
              height: { ideal: 720 }
            } 
          }); 
          addDiagLog("Đã nhận luồng camera với cấu hình tối ưu.", "success");
        } catch (e1: any) { 
          addDiagLog(`Cấu hình camera ưu tiên không khả thi (${e1?.name || 'Error'}): ${e1?.message || e1}. Thử chế độ cam trước/sau đơn giản...`, "warn");
          
          // Attempt 2: Simple facingMode
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: useFacingEnvironment ? "environment" : "user" }
            });
            addDiagLog("Đã nhận luồng camera theo hướng đơn giản thành công.", "success");
          } catch (e2: any) {
            addDiagLog(`Thử tiếp chế độ camera mặc định bất kỳ (video: true)...`, "warn");
            // Attempt 3: Any video device
            stream = await navigator.mediaDevices.getUserMedia({ video: true }); 
            addDiagLog("Đã nhận luồng camera mặc định.", "success");
          }
        }

        if (!active || !stream) { 
          if (stream) stream.getTracks().forEach(t => t.stop()); 
          return; 
        }
        streamObj = stream;

        // Inspect track settings
        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack) {
          const settings = videoTrack.getSettings ? videoTrack.getSettings() : {};
          const trackLabel = videoTrack.label || "Camera thiết bị";
          addDiagLog(`Đã kết nối camera: "${trackLabel}" (${settings.width || '?'}x${settings.height || '?'})`, "info");
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.setAttribute("playsinline", "true");
          await videoRef.current.play().catch((playErr: any) => {
            addDiagLog(`Lỗi phát video element: ${playErr?.message || playErr}`, "error");
          });
          addDiagLog("Video element đang phát luồng trực tiếp thành công.", "success");
          requestAnimationFrame(tick);
        }
      } catch (err: any) {
        const errCode = err?.name || "CAMERA_ERROR";
        const errMsg = err?.message || "Không thể truy cập camera";
        
        let friendlyMsg = `Lỗi camera (${errCode}): ${errMsg}`;
        if (errCode === 'NotFoundError' || errCode === 'DevicesNotFoundError') {
          friendlyMsg = "Không tìm thấy thiết bị camera trên máy tính / thiết bị này (Requested device not found). Bạn có thể tải tệp ảnh mã QR hoặc chọn nhanh học sinh ở danh sách bên dưới.";
        } else if (errCode === 'NotAllowedError' || errCode === 'PermissionDeniedError') {
          friendlyMsg = "Quyền truy cập Camera đã bị từ chối trong trình duyệt. Vui lòng nhấp vào biểu tượng ổ khóa trên thanh địa chỉ để bật lại camera.";
        }

        addDiagLog(`[LỖI QUYỀN / PHẦN CỨNG CAMERA] ${errCode}: ${errMsg}`, "error", err);
        setCameraError(friendlyMsg);
        setStreamMetrics(prev => ({ ...prev, lastError: `${errCode}: ${errMsg}` }));
      }
    };

    let frameCount = 0;
    let fpsTimer = Date.now();

    const tick = async () => {
      if (!active || !videoRef.current || !scanning) return;
      const video = videoRef.current;

      if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
        const now = Date.now();
        const frameStart = performance.now();

        if (now - lastScanTime > 80) { // Scan at ~12 FPS
          lastScanTime = now;
          frameCount++;
          let scannedCode: string | null = null;

          // Update metrics resolution
          const rawRes = `${video.videoWidth} x ${video.videoHeight}px`;

          // 1. Try Native BarcodeDetector API if available
          if (barcodeDetector) {
            try {
              const barcodes = await barcodeDetector.detect(video);
              if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
                scannedCode = barcodes[0].rawValue;
                addDiagLog(`[Native BarcodeDetector] Đã quét thành công mã: "${scannedCode}"`, "success");
              }
            } catch (e: any) {
              addDiagLog(`Lỗi xử lý khung hình BarcodeDetector: ${e?.message || e}`, "warn");
            }
          }

          // 2. Fallback to jsQR canvas processing if BarcodeDetector didn't detect anything
          if (!scannedCode && canvasRef.current) {
            const canvas = canvasRef.current;
            const ctx = canvas.getContext("2d", { willReadFrequently: true });
            if (ctx) {
              const vw = video.videoWidth;
              const vh = video.videoHeight;
              const maxDim = 800;
              let scale = 1;
              if (vw > maxDim || vh > maxDim) {
                scale = maxDim / Math.max(vw, vh);
              }
              const sw = Math.floor(vw * scale);
              const sh = Math.floor(vh * scale);

              if (canvas.width !== sw || canvas.height !== sh) {
                canvas.width = sw;
                canvas.height = sh;
              }

              ctx.drawImage(video, 0, 0, sw, sh);
              let imgData = ctx.getImageData(0, 0, sw, sh);

              let qrCode = jsQR(imgData.data, sw, sh, {
                inversionAttempts: "attemptBoth",
              });

              // Scan center crop (60% box) at high resolution if full frame failed
              if (!qrCode?.data && sw > 150 && sh > 150) {
                const cropW = Math.floor(sw * 0.6);
                const cropH = Math.floor(sh * 0.6);
                const cropX = Math.floor((sw - cropW) / 2);
                const cropY = Math.floor((sh - cropH) / 2);
                const centerData = ctx.getImageData(cropX, cropY, cropW, cropH);
                qrCode = jsQR(centerData.data, cropW, cropH, {
                  inversionAttempts: "attemptBoth",
                });

                // High-contrast binarization pass (fixes glare when camera points at screen/paper)
                if (!qrCode?.data) {
                  const d = centerData.data;
                  for (let i = 0; i < d.length; i += 4) {
                    const gray = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
                    const bw = gray > 120 ? 255 : 0;
                    d[i] = bw; d[i + 1] = bw; d[i + 2] = bw;
                  }
                  qrCode = jsQR(d, cropW, cropH, {
                    inversionAttempts: "attemptBoth",
                  });
                }
              }

              if (qrCode?.data) {
                scannedCode = qrCode.data;
                addDiagLog(`[jsQR Engine] Đã giải mã QR thành công: "${scannedCode}"`, "success");
              }
            }
          }

          const frameDurationMs = Math.round((performance.now() - frameStart) * 10) / 10;

          // Calculate current FPS over 1 second window
          if (now - fpsTimer >= 1000) {
            const calculatedFps = Math.round((frameCount * 1000) / (now - fpsTimer));
            frameCount = 0;
            fpsTimer = now;

            setStreamMetrics({
              resolution: rawRes,
              fps: calculatedFps,
              frameIntervalMs: frameDurationMs,
              engine: engineName,
              lastError: null
            });
          }

          if (scannedCode) {
            handleScannedDataRef.current(scannedCode, false);
          }
        }
      }
      
      if (active) {
        animationId = requestAnimationFrame(tick);
      }
    };

    if (scanning) startCam();
    return () => {
      active = false;
      if (animationId) cancelAnimationFrame(animationId);
      if (streamObj) streamObj.getTracks().forEach(t => t.stop());
    };
  }, [scanning, useFacingEnvironment]);

  const testTriggerScan = (stId: string) => { if (stId) handleScannedData(`PHIEUHOCTAP-STU-${stId}`, true); };

  const studentsToRender = useMemo(() => {
    return students.filter((s) => (!selectedClass || s.className === selectedClass) && (!searchTerm || s.name.toLowerCase().includes(searchTerm.toLowerCase()) || s.id.toLowerCase().includes(searchTerm.toLowerCase()))).sort((a, b) => a.name.localeCompare(b.name));
  }, [students, selectedClass, searchTerm]);

  const stats = useMemo(() => {
    const classStudents = students.filter(s => !selectedClass || s.className === selectedClass);
    let presentCount = 0;
    classStudents.forEach(s => {
      const record = drafts[s.id]?.attendedDays?.find(r => r.day === selectedDay);
      if (record && !record.isAbsent) presentCount++;
    });
    return { total: classStudents.length, present: presentCount, absent: classStudents.length - presentCount };
  }, [students, selectedClass, drafts, selectedDay]);

  const daysInMonthList = useMemo(() => Array.from({ length: new Date(selectedYear, selectedMonth, 0).getDate() }, (_, i) => i + 1), [selectedMonth, selectedYear]);

  return (
    <div className={`w-full flex flex-col gap-6 relative ${!isPremiumActive ? "h-[550px] overflow-hidden" : ""}`} id="qr-attendance-core-tab">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 shadow-xs">
        <div className="space-y-1">
          <h1 className="text-base sm:text-lg font-black uppercase text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <QrCode className="w-5 h-5 text-emerald-500" /> Bàn Điểm Danh QR Tự Động
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Đặt màn hình cố định ở bàn trước cửa để học viên quét thẻ QR điểm danh.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider shrink-0">Ngày cấu hình:</span>
          <div className="flex gap-2 items-center">
            <select value={selectedDay} onChange={(e) => setSelectedDay(Number(e.target.value))} className="bg-slate-50 dark:bg-slate-950 border text-xs font-black rounded-xl px-2.5 py-1.5 text-slate-700 dark:text-slate-300">{daysInMonthList.map(d => <option key={d} value={d}>Ngày {d}</option>)}</select>
            <select value={selectedMonth} onChange={(e) => setSelectedMonth(Number(e.target.value))} className="bg-slate-50 dark:bg-slate-950 border text-xs font-black rounded-xl px-2.5 py-1.5 text-slate-700 dark:text-slate-300">{Array.from({ length: 12 }, (_, i) => i + 1).map(m => <option key={m} value={m}>Tháng {m}</option>)}</select>
            <select value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} className="bg-slate-50 dark:bg-slate-950 border text-xs font-black rounded-xl px-2.5 py-1.5 text-slate-700 dark:text-slate-300">{[2024, 2025, 2026, 2027, 2028, 2029].map(y => <option key={y} value={y}>Năm {y}</option>)}</select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
              <div className="flex items-center gap-2"><Camera className="w-5 h-5 text-emerald-500 animate-pulse shrink-0" /><h3 className="font-extrabold text-sm sm:text-base">Khung Hình Ống Kính Điểm Danh</h3></div>
              <div className="flex items-center gap-2 flex-wrap">
                <button 
                  type="button" 
                  onClick={() => setUseFacingEnvironment(!useFacingEnvironment)} 
                  className="py-1.5 px-3 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer transition-colors"
                  title="Đổi giữa camera trước và sau"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{useFacingEnvironment ? "Cam Sau" : "Cam Trước"}</span>
                </button>
                <button 
                  type="button"
                  onClick={() => setScanning(!scanning)} 
                  className={`py-1.5 px-3 rounded-xl font-bold text-xs cursor-pointer shadow-sm transition-colors ${scanning ? "bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300" : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300"}`}
                >
                  {scanning ? "Tắt Camera" : "Bật Camera"}
                </button>
              </div>
            </div>

            {scanning ? (
              <div className="relative min-h-[300px] sm:min-h-[380px] aspect-video w-full rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 overflow-hidden flex items-center justify-center border border-slate-800 shadow-inner group">
                {/* Tech Grid Background pattern beneath camera feed */}
                <div 
                  className="absolute inset-0 opacity-20 pointer-events-none"
                  style={{
                    backgroundImage: `radial-gradient(circle at 50% 50%, rgba(16, 185, 129, 0.15) 0%, transparent 70%), linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)`,
                    backgroundSize: '100% 100%, 24px 24px, 24px 24px'
                  }}
                />

                {/* Viewfinder Target Reticle & Animated Laser Line */}
                <div className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center p-4">
                  <div className="w-[160px] h-[160px] sm:w-[210px] sm:h-[210px] border-2 border-dashed border-emerald-400/60 rounded-2xl relative shadow-[0_0_25px_rgba(16,185,129,0.3)] backdrop-blur-[0.5px]">
                    {/* Viewfinder Corner Brackets */}
                    <div className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-emerald-400 rounded-tl" />
                    <div className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 border-emerald-400 rounded-tr" />
                    <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 border-emerald-400 rounded-bl" />
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-emerald-400 rounded-br" />
                  </div>
                </div>

                <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-emerald-400 to-transparent blur-[1px] top-0 animate-[bounce_3.5s_infinite] z-20 pointer-events-none" />

                {/* Live Status Badge */}
                <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 z-20 bg-slate-900/85 backdrop-blur-md px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full border border-slate-700/60 flex items-center gap-2 shadow-lg max-w-[calc(100%-20px)]">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping shrink-0" />
                  <span className="text-[10px] sm:text-[11px] font-bold text-slate-200 uppercase tracking-wider truncate">Ống Kính Điểm Danh Trực Tiếp</span>
                </div>

                {recentScannedStudent && (
                  <div className="absolute inset-x-2.5 bottom-2.5 sm:inset-4 bg-emerald-950/95 border border-emerald-500/50 rounded-2xl p-4 sm:p-6 z-30 flex flex-col items-center justify-center text-center shadow-2xl backdrop-blur-md animate-in fade-in zoom-in-95 duration-150">
                    <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center text-lg sm:text-2xl font-black mb-2 sm:mb-3 shadow-lg shadow-emerald-500/30 shrink-0">
                      <Check className="w-7 h-7 sm:w-10 sm:h-10" />
                    </div>
                    <h1 className="text-white text-base sm:text-xl font-black uppercase truncate max-w-full px-2">{recentScannedStudent.name}</h1>
                    <p className="text-emerald-100 text-[11px] sm:text-xs font-extrabold uppercase mt-1 bg-emerald-900/80 px-3 py-1 rounded-full border border-emerald-700/80">
                      LỚP: {recentScannedStudent.className}
                    </p>
                    <p className="text-emerald-300 text-xs sm:text-sm font-black mt-2 flex items-center gap-1.5">{recentScannedStudent.status}</p>
                  </div>
                )}

                <video ref={videoRef} className="w-full h-full object-cover z-10 relative" autoPlay muted playsInline />
                <canvas ref={canvasRef} className="hidden" />
              </div>
            ) : (
              <div className="relative min-h-[280px] sm:min-h-[340px] aspect-video w-full rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 p-5 sm:p-6 flex flex-col items-center justify-center text-center border border-slate-800 shadow-md overflow-hidden">
                {/* Decorative Educational Background Graphic */}
                <div 
                  className="absolute inset-0 opacity-15 pointer-events-none"
                  style={{
                    backgroundImage: `radial-gradient(circle at 50% 50%, rgba(99, 102, 241, 0.25) 0%, transparent 70%), linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)`,
                    backgroundSize: '100% 100%, 28px 28px, 28px 28px'
                  }}
                />

                <div className="relative z-10 flex flex-col items-center max-w-md">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-3xl bg-indigo-500/10 border border-indigo-400/30 flex items-center justify-center mb-3 shadow-inner text-indigo-400">
                    <Camera className="w-7 h-7 sm:w-8 sm:h-8" />
                  </div>
                  
                  <h4 className="text-sm sm:text-base font-extrabold text-white mb-1">
                    Ống Kính Camera Điểm Danh Tự Động
                  </h4>
                  <p className="text-xs text-slate-300 font-medium mb-5 leading-relaxed">
                    Sẵn sàng quét thẻ QR học viên khi vào lớp. Đặt camera cố định trước cửa lớp để nhận diện tự động tức thì.
                  </p>

                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button 
                      type="button" 
                      onClick={() => setScanning(true)} 
                      className="py-2.5 px-5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl text-xs transition-all active:scale-95 shadow-lg shadow-emerald-950/50 flex items-center gap-2 cursor-pointer"
                    >
                      <Camera className="w-4 h-4" /> Bật Camera Ngay
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-amber-500/5 p-4 rounded-2xl flex flex-col gap-3">
              <h5 className="text-xs font-extrabold text-amber-600 uppercase flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-amber-500 animate-spin" /> VẪY NHANH THẺ HỌC VIÊN CHUẨN XÁC</h5>
              <div className="flex flex-col sm:flex-row gap-2 w-full">
                <select value={simulatedStudentId} onChange={(e) => setSimulatedStudentId(e.target.value)} className="w-full sm:flex-1 bg-white dark:bg-slate-950 border rounded-xl px-3 py-2 text-xs font-bold"><option value="">-- Chọn học viên để vẫy nhanh --</option>{students.map(st => <option key={st.id} value={st.id}>{st.name} ({st.className})</option>)}</select>
                <button type="button" disabled={!simulatedStudentId} onClick={() => testTriggerScan(simulatedStudentId)} className="py-2 px-4 bg-amber-500 disabled:opacity-40 text-white font-black rounded-xl text-xs">Báo Có Mặt Thẻ</button>
              </div>
            </div>

            {/* 🛠️ DIAGNOSTIC LOG & CAMERA STREAM METRICS PANEL */}
            <div className="bg-slate-950 rounded-2xl border border-slate-800 p-4 shadow-lg text-slate-100 space-y-3 font-mono text-xs">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
                  <h4 className="font-extrabold uppercase tracking-wide text-cyan-400 text-xs flex items-center gap-1.5">
                    🔍 Nhật ký chẩn đoán Camera & QR Engine
                  </h4>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    type="button" 
                    onClick={() => {
                      addDiagLog("Đã xóa nhật ký chẩn đoán kỹ thuật.", "info");
                      setDiagnosticLogs([]);
                    }}
                    className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold px-2 py-1 rounded transition-colors"
                  >
                    Xóa Log
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setShowDiagnosticPanel(!showDiagnosticPanel)}
                    className="text-[10px] bg-cyan-950 border border-cyan-800 hover:bg-cyan-900 text-cyan-300 font-bold px-2.5 py-1 rounded transition-colors"
                  >
                    {showDiagnosticPanel ? "Ẩn Nhật Ký" : "Hiện Nhật Ký"}
                  </button>
                </div>
              </div>

              {/* Stream Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                <div className="bg-slate-900/90 border border-slate-800 p-2 rounded-lg">
                  <span className="text-slate-400 text-[10px] block font-semibold uppercase">Độ phân giải luồng</span>
                  <span className="text-emerald-400 font-bold">{streamMetrics.resolution}</span>
                </div>
                <div className="bg-slate-900/90 border border-slate-800 p-2 rounded-lg">
                  <span className="text-slate-400 text-[10px] block font-semibold uppercase">Tần số Quét (FPS)</span>
                  <span className="text-cyan-400 font-bold">{streamMetrics.fps} FPS</span>
                </div>
                <div className="bg-slate-900/90 border border-slate-800 p-2 rounded-lg">
                  <span className="text-slate-400 text-[10px] block font-semibold uppercase">Thời gian xử lý / Frame</span>
                  <span className="text-amber-400 font-bold">{streamMetrics.frameIntervalMs} ms</span>
                </div>
                <div className="bg-slate-900/90 border border-slate-800 p-2 rounded-lg">
                  <span className="text-slate-400 text-[10px] block font-semibold uppercase">Engine Nhận Diện</span>
                  <span className="text-indigo-300 font-bold truncate block">{streamMetrics.engine}</span>
                </div>
              </div>

              {/* Console log list display */}
              {showDiagnosticPanel && (
                <div className="bg-slate-900/80 border border-slate-800/80 rounded-xl p-3 max-h-48 overflow-y-auto space-y-1.5 font-mono text-[11px] leading-relaxed">
                  {diagnosticLogs.length === 0 ? (
                    <p className="text-slate-500 italic text-center py-2">Chưa có nhật ký chẩn đoán nào...</p>
                  ) : (
                    diagnosticLogs.map((log) => {
                      let colorClass = "text-slate-300";
                      if (log.type === "error") colorClass = "text-rose-400 font-bold bg-rose-950/40 p-1 rounded border border-rose-800/40";
                      else if (log.type === "warn") colorClass = "text-amber-300 bg-amber-950/30 p-1 rounded border border-amber-800/30";
                      else if (log.type === "success") colorClass = "text-emerald-400 font-semibold";

                      return (
                        <div key={log.id} className={`flex items-start gap-2 ${colorClass}`}>
                          <span className="text-slate-500 shrink-0 font-bold text-[10px]">[{log.time}]</span>
                          <span className="break-all">{log.msg}</span>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl border p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b pb-3">
              <div className="flex items-center gap-2"><ListChecks className="w-5 h-5 text-indigo-500" /><h3 className="font-extrabold text-sm">Danh sách học sinh</h3></div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)} className="bg-slate-100 dark:bg-slate-950 border text-xs font-black rounded-xl px-2 py-1.5"><option value="">-- Tất cả các Lớp --</option>{classesList.map(cls => <option key={cls} value={cls}>Lớp: {cls}</option>)}</select>
                <div className="relative"><Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" /><input type="text" placeholder="Tìm học sinh..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-7 pr-3 py-1.5 bg-slate-100 dark:bg-slate-950 border rounded-xl text-xs font-bold" /></div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 bg-indigo-50/40 dark:bg-indigo-950/20 rounded-2xl"><span className="text-[10px] font-black text-indigo-500 uppercase block">Sĩ Số</span><span className="text-xl font-black text-indigo-600 dark:text-indigo-400 mt-1 block">{stats.total}</span></div>
              <div className="p-3 bg-emerald-50/40 dark:bg-emerald-950/20 rounded-2xl"><span className="text-[10px] font-black text-emerald-500 uppercase block">Có mặt</span><span className="text-xl font-black text-emerald-600 mt-1 block">{stats.present}</span></div>
              <div className="p-3 bg-rose-50/40 dark:bg-rose-950/20 rounded-2xl"><span className="text-[10px] font-black text-rose-500 uppercase block">Vắng</span><span className="text-xl font-black text-rose-500 mt-1 block">{stats.absent}</span></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 max-h-[290px] overflow-y-auto">
              {studentsToRender.map((student) => {
                const checkInToday = drafts[student.id]?.attendedDays?.find(r => r.day === selectedDay);
                return (
                  <div
                    key={student.id}
                    onClick={() => {
                      const draft = getDraftForUpdate(student); let updatedRecords = [...(draft.attendedDays || [])];
                      const idx = updatedRecords.findIndex(r => r.day === selectedDay);
                      if (idx >= 0) { if (!updatedRecords[idx].isAbsent) updatedRecords[idx] = { ...updatedRecords[idx], isAbsent: true }; else updatedRecords.splice(idx, 1); }
                      else { updatedRecords.push({ day: selectedDay, homework: "none", isAbsent: false }); playSuccessSound(); }
                      updateDraft(student.id, { ...draft, attendedDays: updatedRecords });
                    }}
                    className={`p-3.5 rounded-2xl border flex items-center justify-between transition-all ${checkInToday && !checkInToday.isAbsent ? "bg-emerald-500/8 border-emerald-500 text-emerald-800" : checkInToday?.isAbsent ? "bg-rose-500/8 border-rose-500 text-rose-800" : "bg-slate-50 border-slate-200"}`}
                  >
                    <div className="flex flex-col min-w-0"><span className="text-xs font-black uppercase truncate">{student.name}</span><span className="text-[9px] text-slate-400">Lớp: {student.className}</span></div>
                    <div>{checkInToday && !checkInToday.isAbsent ? <span className="w-5 h-5 rounded bg-emerald-500 text-white flex items-center justify-center font-bold text-[10px]">Có</span> : checkInToday?.isAbsent ? <span className="w-5 h-5 rounded bg-rose-500 text-white flex items-center justify-center font-bold text-[10px]">Vắng</span> : <span className="w-5 h-5 text-slate-400 text-center">-</span>}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-white dark:bg-slate-900 border p-5 rounded-3xl flex flex-col h-[650px]">
            <div className="flex items-center justify-between border-b pb-3 mb-4"><div className="flex items-center gap-2"><Bell className="w-4.5 h-4.5 text-amber-500" /><h3 className="font-extrabold text-sm">Dòng Sự Kiện Vừa Quét QR</h3></div></div>
            <div className="flex-1 overflow-y-auto space-y-3.5">
              {scanLog.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400"><QrCode className="w-6 h-6 animate-pulse mb-2" /><h5 className="text-xs font-extrabold uppercase">Chưa có ai chấm QR</h5></div>
              ) : (
                <div className="divide-y">{scanLog.map((log, idx) => (
                  <div key={idx} className="py-3 flex items-center justify-between text-xs font-medium gap-2">
                    <div className="flex items-center gap-2"><span className="text-[10px] font-mono text-indigo-500 bg-indigo-50 px-1 py-0.5 rounded text-center">{log.time}</span><span className="font-black uppercase truncate max-w-[120px]">{log.studentName}</span></div>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${log.status.includes("Mặt") ? "bg-emerald-100 text-emerald-700" : "bg-indigo-100 text-indigo-750"}`}>{log.status}</span>
                  </div>
                ))}</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 🔒 MÀN HÌNH KHÓA PAYWALL PREMIUM OVERLAY */}
      {!isPremiumActive && (
        <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-xl z-40 flex flex-col items-center justify-center py-6 px-4 rounded-3xl text-white overflow-y-auto">
          <div className="text-center space-y-2 max-w-xl mt-2 mb-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/25 border border-amber-500/45 rounded-full text-xs font-black uppercase text-amber-300">
              <Sparkles className="w-4 h-4 fill-amber-300 text-amber-300 animate-pulse" /> PHIẾU HỌC TẬP PREMIUM VIP
            </span>
            <h2 className="text-xl sm:text-2xl font-black uppercase text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-300">
              Kích Hoạt Bàn Điểm Danh Tự Động
            </h2>
            <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
              Tính năng quét mã QR học sinh để ghi nhận điểm danh và trừ buổi học gói tự động là tính năng Premium VIP. Vui lòng trải nghiệm dùng thử 3 ngày miễn phí hoặc nâng cấp tài khoản.
            </p>
          </div>

          <div className="w-full max-w-2xl grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Gói Dùng Thử 0Đ (Hiển thị nếu chưa từng dùng thử) */}
            {!currentUser?.hasUsedTrial ? (
              <div className="p-6 bg-slate-900/90 rounded-3xl border border-amber-500/40 flex flex-col justify-between text-center space-y-4 shadow-xl">
                <div className="space-y-2">
                  <span className="inline-block text-[10px] uppercase font-extrabold text-amber-400 bg-amber-400/10 px-2.5 py-0.5 rounded-full border border-amber-500/30">
                    DÙNG THỬ MIỄN PHÍ
                  </span>
                  <h3 className="text-2xl font-black text-amber-400">0 đ <span className="text-xs font-bold text-slate-400">/ 3 Ngày</span></h3>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Trải nghiệm 100% tính năng Premium VIP của Bàn quét QR điểm danh hoàn toàn miễn phí trong vòng 3 ngày.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await startFreeTrial();
                  }}
                  className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-black py-3 px-4 rounded-xl shadow-lg shadow-amber-500/20 text-xs uppercase tracking-wider transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4 fill-slate-950 text-slate-950" /> BẮT ĐẦU DÙNG THỬ 3 NGÀY MIỄN PHÍ
                </button>
              </div>
            ) : (
              <div className="p-6 bg-slate-900/50 rounded-3xl border border-slate-800 flex flex-col justify-center items-center text-center space-y-2 opacity-80">
                <Lock className="w-8 h-8 text-amber-400" />
                <h4 className="text-sm font-bold text-slate-300">Đã hết 3 ngày dùng thử</h4>
                <p className="text-[11px] text-slate-400 max-w-[200px]">
                  Mỗi tài khoản được nhận 1 lần dùng thử 3 ngày miễn phí.
                </p>
              </div>
            )}

            {/* Gói Trả Phí Hàng Tháng, Năm & Trọn Đời */}
            <div className="p-6 bg-slate-900/90 rounded-3xl border border-indigo-500/40 flex flex-col justify-between text-center space-y-4 shadow-xl">
              <div className="space-y-2">
                <span className="inline-block text-[10px] uppercase font-extrabold text-amber-400 bg-amber-400/10 px-2.5 py-0.5 rounded-full border border-amber-500/30">
                  GIA HẠN / KÍCH HOẠT VIP
                </span>
                <div className="space-y-1">
                  <h3 className="text-2xl font-black text-amber-400">
                    {(premiumYearPrice || 99000).toLocaleString('vi-VN')} VNĐ <span className="text-xs font-bold text-slate-400">/ 1 Năm</span>
                  </h3>
                  <p className="text-[10px] text-rose-400 font-extrabold">TIẾT KIỆM 83% - CHỈ ~8.250 VNĐ/THÁNG</p>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Tự động xác nhận kích hoạt tức thì qua PayOS: Gói Năm (99.000 VNĐ), Gói Trọn Đời (200.000 VNĐ) hoặc Gói Tháng (49.000 VNĐ).
                </p>
              </div>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={async () => {
                    await createPremiumPaymentLink('year');
                  }}
                  className="w-full bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-slate-950 font-black py-3 px-4 rounded-xl shadow-lg text-xs uppercase tracking-wider transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-2"
                >
                  ĐĂNG KÝ GÓI NĂM (99.000 VNĐ)
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await createPremiumPaymentLink('lifetime');
                    }}
                    className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-black py-2 px-2 rounded-xl text-[10px] uppercase tracking-wide transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1"
                  >
                    Gói Trọn Đời (200.000 VNĐ)
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await createPremiumPaymentLink('month');
                    }}
                    className="w-full bg-slate-800 hover:bg-slate-750 text-slate-200 font-bold py-2 px-2 rounded-xl text-[10px] uppercase tracking-wide transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1"
                  >
                    Gói Tháng (49.000 VNĐ)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
