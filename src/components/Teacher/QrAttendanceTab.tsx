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
  Lock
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
  const [scanLog, setScanLog] = useState<Array<{ time: string; studentName: string; className: string; status: string; id: string }>>([]);
  const [recentScannedStudent, setRecentScannedStudent] = useState<{ id: string; name: string; className: string; status: string; time: string } | null>(null);
  
  const [simulatedStudentId, setSimulatedStudentId] = useState<string>("");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isDemoUnlocked, setIsDemoUnlocked] = useState(false);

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
    const cleanData = data.trim();
    let studentId = "";
    
    const index = cleanData.indexOf("PHIEUHOCTAP-STU-");
    if (index !== -1) {
      studentId = cleanData.substring(index + "PHIEUHOCTAP-STU-".length).trim();
    } else {
      // 1. Try case-insensitive direct or substring match on student ID
      const lowerData = cleanData.toLowerCase();
      const matchingStudentById = students.find(s => {
        const sid = s.id.trim().toLowerCase();
        return sid === lowerData || lowerData.includes(sid) || sid.includes(lowerData);
      });
      
      if (matchingStudentById) {
        studentId = matchingStudentById.id;
      } else {
        // 2. Try matching by phone number (clean up non-digits)
        const cleanDigits = cleanData.replace(/\D/g, "");
        if (cleanDigits.length >= 6) {
          const matchingByPhone = students.find(s => {
            const sPhone = (s.phone || "").replace(/\D/g, "");
            return sPhone && (sPhone.includes(cleanDigits) || cleanDigits.includes(sPhone));
          });
          if (matchingByPhone) {
            studentId = matchingByPhone.id;
          }
        }
        
        // 3. Try matching by student name (case-insensitive, trimmed)
        if (!studentId) {
          const matchingByName = students.find(s => {
            const sName = s.name.trim().toLowerCase();
            return sName === lowerData || lowerData.includes(sName) || sName.includes(lowerData);
          });
          if (matchingByName) {
            studentId = matchingByName.id;
          }
        }
      }
    }

    if (!studentId) return;
    const student = students.find((s) => s.id === studentId || s.id.trim() === studentId.trim());
    if (!student) return;

    const now = Date.now();
    if (lastScannedRef.current.id === studentId && now - lastScannedRef.current.time < 5000) return;
    lastScannedRef.current = { id: studentId, time: now };

    const draft = getDraftForUpdate(student);
    let records = draft.attendedDays ? [...draft.attendedDays] : [];
    const existingIndex = records.findIndex((r) => r.day === selectedDay);

    let statusText = "";
    if (existingIndex >= 0) {
      const existing = records[existingIndex];
      if (existing.isAbsent) {
        records[existingIndex] = { ...existing, isAbsent: false, homework: existing.homework || "none" };
        statusText = "Điểm danh lại (Có mặt)";
      } else { statusText = "Đã điểm danh"; }
    } else {
      records.push({ day: selectedDay, homework: "none", isAbsent: false });
      statusText = "Điểm danh (Có mặt)";
    }

    updateDraft(student.id, { ...draft, attendedDays: records });
    playSuccessSound();

    setRecentScannedStudent({ id: student.id, name: student.name, className: student.className, status: statusText, time: new Date().toLocaleTimeString() });
    setScanLog((prev) => [{ id: student.id, time: new Date().toLocaleTimeString(), studentName: student.name, className: student.className, status: statusText }, ...prev]);

    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setRecentScannedStudent(null), 4500);

    // Limit demo user premium status on this device
    if (currentUser?.username === 'giao_vien_demo' && !isDemoUnlocked) {
      localStorage.setItem('demo_premium_used', 'true');
      useStore.setState({ currentUser: { ...currentUser } });
      alert("🎉 Bạn đã trải nghiệm tính năng điểm danh QR Premium thành công!\n\nVì đây là tài khoản Demo công cộng, mỗi thiết bị chỉ được thử nghiệm tính năng Premium 1 lần duy nhất để tránh bị lạm dụng. Để tiếp tục sử dụng trọn vẹn tất cả tính năng cao cấp không giới hạn, xin vui lòng đăng ký tài khoản của riêng bạn!");
    }
  }, [students, selectedDay, getDraftForUpdate, updateDraft, currentUser, isDemoUnlocked]);

  useEffect(() => {
    let animationId: number; let streamObj: MediaStream | null = null; let active = true;
    const startCam = async () => {
      if (!scanning || !videoRef.current || !isPremiumActive) { setScanning(false); return; }
      setCameraError(null);
      try {
        let stream: MediaStream;
        try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } } }); }
        catch (e) { stream = await navigator.mediaDevices.getUserMedia({ video: true }); }
        if (!active) { stream.getTracks().forEach(t => t.stop()); return; }
        streamObj = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.setAttribute("playsinline", "true");
          videoRef.current.play().catch(e => {});
          requestAnimationFrame(tick);
        }
      } catch (err: any) {
        setCameraError("Không truy cập được Camera thiết bị.");
      }
    };

    const tick = () => {
      if (!active || !videoRef.current || !canvasRef.current || !scanning) return;
      if (videoRef.current.readyState === videoRef.current.HAVE_CURRENT_DATA) {
        const canvas = canvasRef.current; const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (ctx) {
          canvas.width = videoRef.current.videoWidth; canvas.height = videoRef.current.videoHeight;
          ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const qrCode = jsQR(imgData.data, imgData.width, imgData.height);
          if (qrCode?.data) handleScannedData(qrCode.data, false);
        }
      }
      animationId = requestAnimationFrame(tick);
    };

    if (scanning) startCam();
    return () => { active = false; if (animationId) cancelAnimationFrame(animationId); if (streamObj) streamObj.getTracks().forEach(t => t.stop()); };
  }, [scanning, handleScannedData, isPremiumActive]);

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
    <div className={`w-full flex flex-col gap-6 relative ${!isPremiumActive ? "h-[500px] overflow-hidden" : ""}`} id="qr-attendance-core-tab">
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
            <select value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} className="bg-slate-50 dark:bg-slate-950 border text-xs font-black rounded-xl px-2.5 py-1.5 text-slate-700 dark:text-slate-300">{[2025, 2026, 2027].map(y => <option key={y} value={y}>Năm {y}</option>)}</select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2"><Camera className="w-5 h-5 text-emerald-500 animate-pulse" /><h3 className="font-extrabold text-sm sm:text-base">Khung Hình Ống Kính Điểm Danh</h3></div>
              <button onClick={() => setScanning(!scanning)} className={`py-1.5 px-3 rounded-xl font-bold text-xs cursor-pointer shadow-sm ${scanning ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-600"}`}>{scanning ? "Tắt Camera" : "Bật Camera"}</button>
            </div>

            {scanning ? (
              <div className="relative aspect-video rounded-2xl bg-black overflow-hidden flex items-center justify-center">
                <div className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center"><div className="w-[190px] h-[190px] border-2 border-dashed border-emerald-500/40 rounded-xl"></div></div>
                <div className="absolute left-0 right-0 h-1 bg-emerald-500/80 blur-[1px] top-0 animate-[bounce_3.5s_infinite]" />
                {recentScannedStudent && (
                  <div className="absolute inset-0 bg-emerald-950/95 flex flex-col items-center justify-center text-center p-6 z-30 animate-in fade-in duration-200">
                    <div className="w-20 h-20 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xl font-black mb-4"><Check className="w-11 h-11" /></div>
                    <h1 className="text-white text-2xl font-black uppercase truncate">{recentScannedStudent.name}</h1>
                    <p className="text-emerald-100 text-xs font-black uppercase mt-1">LỚP: {recentScannedStudent.className}</p>
                  </div>
                )}
                <video ref={videoRef} className="w-full h-full object-cover" playsInline />
                <canvas ref={canvasRef} className="hidden" />
              </div>
            ) : (
              <div className="bg-slate-50 dark:bg-slate-950/40 border border-dashed rounded-2xl py-8 text-center"><button type="button" onClick={() => setScanning(true)} className="py-2 px-4 bg-emerald-600 text-white font-black rounded-xl text-xs">Kích Hoạt Lại Camera</button></div>
            )}

            <div className="bg-amber-500/5 p-4 rounded-2xl flex flex-col gap-3">
              <h5 className="text-xs font-extrabold text-amber-600 uppercase flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-amber-500 animate-spin" /> VẪY NHANH THẺ HỌC VIÊN CHUẨN XÁC</h5>
              <div className="flex flex-col sm:flex-row gap-2 w-full">
                <select value={simulatedStudentId} onChange={(e) => setSimulatedStudentId(e.target.value)} className="w-full sm:flex-1 bg-white dark:bg-slate-950 border rounded-xl px-3 py-2 text-xs font-bold"><option value="">-- Chọn học viên để vẫy nhanh --</option>{students.map(st => <option key={st.id} value={st.id}>{st.name} ({st.className})</option>)}</select>
                <button type="button" disabled={!simulatedStudentId} onClick={() => testTriggerScan(simulatedStudentId)} className="py-2 px-4 bg-amber-500 disabled:opacity-40 text-white font-black rounded-xl text-xs">Báo Có Mặt Thẻ</button>
              </div>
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
              <Sparkles className="w-4 h-4 fill-amber-300 text-amber-300 animate-pulse" /> PHIẾU HỌC TẬP PREMIUM
            </span>
            <h2 className="text-xl sm:text-2xl font-black uppercase text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-300">
              Kích Hoạt Bàn Điểm Danh Tự Động
            </h2>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Sử dụng camera quét mã QR của học sinh để ghi nhận điểm danh và trừ buổi học gói thông minh, tự động đồng bộ real-time.
            </p>
          </div>

          <div className="w-full max-w-2xl grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Gói Dùng Thử 0Đ (Hiển thị nếu chưa từng dùng thử) */}
            {!currentUser?.hasUsedTrial ? (
              <div className="p-6 bg-slate-900/85 rounded-3xl border border-amber-500/30 flex flex-col justify-between text-center space-y-4">
                <div className="space-y-2">
                  <span className="inline-block text-[9px] uppercase font-extrabold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                    DÙNG THỬ MIỄN PHÍ
                  </span>
                  <h3 className="text-2xl font-black text-amber-400">0 đ <span className="text-xs font-bold text-slate-400">/ 3 Ngày</span></h3>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Trải nghiệm 105% tính năng Premium VIP của hệ thống hoàn toàn miễn phí trong vòng 3 ngày để kiểm nghiệm hiệu quả.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await startFreeTrial();
                  }}
                  className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-black py-3 px-4 rounded-xl shadow-lg shadow-amber-500/10 text-xs uppercase tracking-wider transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4 fill-slate-950 text-slate-950" /> BẮT ĐẦU DÙNG THỬ 3 NGÀY MIỄN PHÍ
                </button>
              </div>
            ) : (
              <div className="p-6 bg-slate-900/50 rounded-3xl border border-slate-800/80 flex flex-col justify-center items-center text-center space-y-2 opacity-60">
                <Lock className="w-8 h-8 text-slate-500" />
                <h4 className="text-sm font-bold text-slate-400">Lượt dùng thử đã sử dụng</h4>
                <p className="text-[11px] text-slate-500 max-w-[200px]">
                  Mỗi tài khoản chỉ được kích hoạt chương trình dùng thử 3 ngày miễn phí một lần duy nhất.
                </p>
              </div>
            )}

            {/* Gói Trả Phí Hàng Tháng */}
            <div className="p-6 bg-slate-900/85 rounded-3xl border border-indigo-500/30 flex flex-col justify-between text-center space-y-4">
              <div className="space-y-2">
                <span className="inline-block text-[9px] uppercase font-extrabold text-indigo-400 bg-indigo-400/10 px-2 py-0.5 rounded-full border border-indigo-500/20">
                  GIA HẠN PREMIUM VIP
                </span>
                <h3 className="text-2xl font-black text-emerald-400">{(premiumPrice || 49000).toLocaleString('vi-VN')} đ <span className="text-xs font-bold text-slate-400">/ Tháng</span></h3>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Đăng ký gia hạn hoặc kích hoạt tài khoản VIP chính thức an toàn, tự động kích hoạt tức thì qua cổng chuyển khoản tự động.
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await createPremiumPaymentLink();
                }}
                className="w-full bg-gradient-to-r from-indigo-500 via-purple-600 to-pink-500 text-white font-black py-3 px-4 rounded-xl shadow-lg text-xs uppercase tracking-wider transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-2"
              >
                <QrCode className="w-4 h-4 animate-bounce" /> THANH TOÁN TỰ ĐỘNG PAYOS
              </button>
            </div>
          </div>


        </div>
      )}
    </div>
  );
}
