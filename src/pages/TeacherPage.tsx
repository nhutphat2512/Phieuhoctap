import React, { useState, useEffect, useRef, useMemo } from "react";
import { useStore, Student, Certificate } from "../store";
import { ClassManager } from "../components/Teacher/ClassManager";
import { CertificateForm } from "../components/Teacher/CertificateForm";

// 🌟 CHỈ CẦN DUY NHẤT DÒNG NÀY ĐỂ FIX LỖI BUILD (BỎ NGOẶC NHỌN)
import CertificatePreview from "../components/Teacher/CertificatePreview";

import { TeacherProfileModal } from "../components/Teacher/TeacherProfileModal";
import { StudentModal } from "../components/StudentModal";
import { useNavigate } from "react-router-dom";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import {
  LogOut,
  User as UserIcon,
  CreditCard,
  Sun,
  Moon,
  Sparkles,
  Award,
  ChevronRight,
  MonitorPlay,
  Heart,
  FileText,
  X,
  Download,
  Printer
} from "lucide-react";

export default function TeacherPage() {
  const {
    currentUser,
    students,
    drafts,
    updateDraft,
    config,
    theme,
    toggleTheme,
    logout,
    syncWithServer
  } = useStore();

  const navigate = useNavigate();

  // State controls
  const [selectedStudentId, setSelectedStudentId] = useState<string | undefined>(undefined);
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState<string | undefined>(undefined);
  const [addWithClassName, setAddWithClassName] = useState<string | undefined>(undefined);
  const [isGeneratingBatch, setIsGeneratingBatch] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isConfirmingLogout, setIsConfirmingLogout] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1.0);

  const previewRef = useRef<HTMLDivElement>(null);

  // Filter students belonging to the current teacher (roles support)
  const teacherStudents = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'admin') return students;
    return students.filter((s) => s.teacherId === currentUser.id);
  }, [students, currentUser]);

  const selectedStudent = useMemo(() => {
    return teacherStudents.find((s) => s.id === selectedStudentId);
  }, [teacherStudents, selectedStudentId]);

  // Generate / Compile Draft Certificate for Selected Student
  const activeDraft = useMemo(() => {
    if (!selectedStudent || !currentUser) return null;
    const storeDraft = drafts[selectedStudent.id] || {};

    const presentDays = storeDraft.attendedDays?.filter(d => !d.isAbsent) || [];
    const tuitionFee = (presentDays.length || 0) * (storeDraft.pricePerSession !== undefined ? storeDraft.pricePerSession : selectedStudent.pricePerSession);
    const calculatedTotal = tuitionFee + (storeDraft.additionalFees || 0) - (storeDraft.deductions || 0);

    return {
      id: storeDraft.id || `${selectedStudent.id}-draft`,
      studentId: selectedStudent.id,
      studentName: selectedStudent.name,
      className: selectedStudent.className,
      month: storeDraft.month || new Date().getMonth() + 1,
      year: storeDraft.year || new Date().getFullYear(),
      paymentMethod: storeDraft.paymentMethod || selectedStudent.paymentMethod || "monthly",
      attendedDays: storeDraft.attendedDays || [],
      pricePerSession: storeDraft.pricePerSession !== undefined ? storeDraft.pricePerSession : selectedStudent.pricePerSession,
      additionalFees: storeDraft.additionalFees || 0,
      feeReason: storeDraft.feeReason || "",
      deductions: storeDraft.deductions || 0,
      deductionReason: storeDraft.deductionReason || "",
      totalFee: calculatedTotal,
      teacherId: currentUser.id,
      teacherName: currentUser.name,
      comments: storeDraft.comments || "",
      dateCreated: storeDraft.dateCreated || new Date().toISOString(),
      paymentStatus: storeDraft.paymentStatus || "unpaid",
      customPaymentInfo: storeDraft.customPaymentInfo || ""
    } as Certificate;
  }, [selectedStudent, drafts, currentUser]);

  // Locally state-controlled draft mutator to feed CertificateForm
  const [localDraft, setLocalDraft] = useState<Certificate | null>(null);

  useEffect(() => {
    if (activeDraft) {
      setLocalDraft(activeDraft);
    } else {
      setLocalDraft(null);
    }
  }, [selectedStudentId, activeDraft]);

  // Sync back local edits to system store
  const handleSetLocalDraft = (updater: React.SetStateAction<any>) => {
    if (!selectedStudentId) return;
    const next = typeof updater === 'function' ? updater(localDraft) : updater;
    setLocalDraft(next);
    updateDraft(selectedStudentId, next);
  };

  // Tự động kích hoạt đồng bộ dữ liệu đám mây khi giáo viên vào trang
  useEffect(() => {
    if (!currentUser) {
      navigate("/login");
    } else {
      if (typeof syncWithServer === "function") {
        syncWithServer(false).catch(() => {});
      }
    }
  }, [currentUser, navigate, syncWithServer]);

  // Render teacher initial names if no avatar available
  const initials = useMemo(() => {
    if (!currentUser?.name) return "GV";
    const parts = currentUser.name.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return currentUser.name.slice(0, 2).toUpperCase();
  }, [currentUser]);

  // ============================================================
  // 🎨 BỘ KHỬ MÀU CSS4 (oklch/oklab/lab/lch/color(...)) -> RGB
  // html2canvas KHÔNG hỗ trợ parse các hàm màu CSS hiện đại.
  // Tailwind v4 dùng oklch/oklab cho rất nhiều biến màu, và
  // getComputedStyle trên Chrome mới VẪN trả về dạng oklch/oklab
  // (không tự convert sang rgb), nên gán thẳng lại vẫn lỗi.
  //
  // => Dùng "mẹo Canvas 2D": gán màu vào ctx.fillStyle, trình
  // duyệt sẽ tự chuẩn hoá nội bộ, đọc lại ctx.fillStyle luôn ra
  // dạng #rrggbb hoặc rgba(...) — không bao giờ còn oklch/oklab.
  // Áp dụng cho từng "hàm màu" tìm được bằng regex, để xử lý
  // được cả các giá trị phức tạp như gradient, box-shadow.
  // ============================================================

  // Regex tìm các hàm màu CSS Color Module 4 chưa được html2canvas hỗ trợ
  const MODERN_COLOR_FN_REGEX = /(oklch|oklab|lch|lab|color)\([^)]*\)/gi;

  let _conversionCtx: CanvasRenderingContext2D | null = null;
  const getConversionCtx = (): CanvasRenderingContext2D | null => {
    if (_conversionCtx) return _conversionCtx;
    const c = document.createElement("canvas");
    c.width = 1;
    c.height = 1;
    _conversionCtx = c.getContext("2d");
    return _conversionCtx;
  };

  // Convert 1 đoạn màu (ví dụ "oklch(0.6 0.1 250)") -> rgb tương đương
  const toRgbColor = (raw: string): string => {
    const ctx = getConversionCtx();
    if (!ctx) return raw;
    try {
      // Reset về 1 màu mặc định trước, để nếu gán thất bại thì biết ngay
      ctx.fillStyle = "#000000";
      ctx.fillStyle = raw;
      return ctx.fillStyle; // Luôn trả về #rrggbb hoặc rgba(...)
    } catch {
      return raw;
    }
  };

  // Tìm & convert TẤT CẢ hàm màu CSS4 nằm trong 1 chuỗi style
  // (xử lý được cả gradient nhiều màu, box-shadow nhiều lớp...)
  const sanitizeColorString = (value: string): string => {
    if (!value || value === "none" || value === "transparent") return value;
    if (!/(oklch|oklab|lch|lab|color)\(/i.test(value)) return value;
    return value.replace(MODERN_COLOR_FN_REGEX, (match) => toRgbColor(match));
  };

  // Các thuộc tính có thể chứa hàm màu cần khử
  const COLOR_PROPS = [
    "color",
    "backgroundColor",
    "background",
    "backgroundImage",
    "borderColor",
    "borderTopColor",
    "borderRightColor",
    "borderBottomColor",
    "borderLeftColor",
    "outlineColor",
    "textDecorationColor",
    "boxShadow",
    "fill",
    "stroke",
    "caretColor",
    "accentColor"
  ] as const;

  // Đệ quy đi qua cây gốc <-> cây clone, ép inline style đã được khử màu
  const sanitizeColors = (originalEl: Element, clonedEl: Element) => {
    const computed = window.getComputedStyle(originalEl as Element);
    const htmlClonedEl = clonedEl as HTMLElement;

    COLOR_PROPS.forEach((prop) => {
      try {
        const cssProp = prop.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());
        const value = computed.getPropertyValue(cssProp);
        if (!value) return;

        const cleaned = sanitizeColorString(value);
        if (cleaned !== value) {
          (htmlClonedEl.style as any)[prop] = cleaned;
        }
      } catch {
        // ignore unsupported / readonly props
      }
    });

    // Đệ quy cho toàn bộ phần tử con
    const originalChildren = originalEl.children;
    const clonedChildren = clonedEl.children;
    for (let i = 0; i < originalChildren.length; i++) {
      if (clonedChildren[i]) {
        sanitizeColors(originalChildren[i], clonedChildren[i]);
      }
    }
  };

  // 🔄 HÀM KHỞI TẠO VÀ XỬ LÝ CANVAS ẨN CHUẨN XÁC CAO
  const generateCleanCanvas = async (targetElement: HTMLDivElement) => {
    const hiddenContainer = document.createElement("div");
    hiddenContainer.style.position = "fixed";
    hiddenContainer.style.top = "-9999px";
    hiddenContainer.style.left = "-9999px";
    hiddenContainer.style.width = "510px";
    document.body.appendChild(hiddenContainer);

    const clonedNode = targetElement.cloneNode(true) as HTMLDivElement;
    clonedNode.style.transform = "none";
    clonedNode.style.transformOrigin = "initial";
    clonedNode.style.margin = "0";
    clonedNode.style.width = "510px";
    clonedNode.style.display = "block";
    hiddenContainer.appendChild(clonedNode);

    // ⚠️ Khử toàn bộ oklch/oklab/lab/lch/color(...) -> rgb trước khi render canvas
    sanitizeColors(targetElement, clonedNode);

    const canvas = await html2canvas(clonedNode, {
      scale: 3, // Giữ độ phân giải siêu nét x3
      useCORS: true,
      allowTaint: true,
      backgroundColor: "#ffffff",
      logging: false
    });

    document.body.removeChild(hiddenContainer);
    return canvas;
  };

  // 🚀 CHỨC NĂNG 1: TẢI ẢNH (PNG)
  const handleDownloadImage = async () => {
    const targetElement = previewRef.current?.querySelector(".print-target") as HTMLDivElement || previewRef.current as HTMLDivElement;

    if (!targetElement) {
      alert("Không tìm thấy phiếu học tập!");
      return;
    }

    try {
      await document.fonts.ready;
      const canvas = await generateCleanCanvas(targetElement);

      const pngUrl = canvas.toDataURL("image/png", 1.0);
      const link = document.createElement("a");
      link.download = `Phieu_Hoc_Tap_${selectedStudent?.name || "HocSinh"}.png`;
      link.href = pngUrl;
      link.click();
    } catch (error) {
      console.error("Lỗi tiến trình chụp ảnh:", error);
      alert("Không thể dựng ảnh lúc này.");
    }
  };

  // 🖨️ CHỨC NĂNG 2: XUẤT FILE PDF (Y NHƯ ẢNH, CHỈ ĐỔI ĐỊNH DẠNG)
  const handlePrintPDF = async () => {
    const targetElement = previewRef.current?.querySelector(".print-target") as HTMLDivElement || previewRef.current as HTMLDivElement;

    if (!targetElement) {
      alert("Không tìm thấy phiếu học tập!");
      return;
    }

    try {
      await document.fonts.ready;
      const canvas = await generateCleanCanvas(targetElement);
      const imgData = canvas.toDataURL("image/png", 1.0);
      
      const imgWidth = canvas.width / 3; 
      const imgHeight = canvas.height / 3;

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "pt",
        format: [imgWidth, imgHeight]
      });

      pdf.addImage(imgData, "PNG", 0, 0, imgWidth, imgHeight);
      pdf.save(`Phieu_Hoc_Tap_${selectedStudent?.name || "HocSinh"}.pdf`);

    } catch (error) {
      console.error("Lỗi tiến trình xuất PDF:", error);
      alert("Có lỗi xảy ra khi đóng gói tệp PDF.");
    }
  };

  const handleOpenZalo = () => {
    if (selectedStudent) {
      if (selectedStudent.phone && selectedStudent.phone.trim()) {
        const cleanPhone = selectedStudent.phone.replace(/\D/g, "");
        window.open(`https://zalo.me/${cleanPhone}`, "_blank");
      } else {
        const phoneInput = prompt(
          `Hãy nhập số điện thoại Zalo của phụ huynh bé ${selectedStudent.name} để hệ thống tự động lưu vào hồ sơ và khởi chạy chat ngay:`,
          ""
        );
        if (phoneInput && phoneInput.trim()) {
          const cleanNum = phoneInput.trim();
          const updatedStudent = { ...selectedStudent, phone: cleanNum };
          useStore.getState().updateStudent(updatedStudent);
          const cleanPhone = cleanNum.replace(/\D/g, "");
          window.open(`https://zalo.me/${cleanPhone}`, "_blank");
        }
      }
    }
  };

  if (!currentUser) return null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col font-sans transition-colors duration-300">
      
      {/* Premium Header */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800/80 sticky top-0 z-40 transition-all shadow-sm">
        <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-2 sm:py-3.5 flex items-center justify-between gap-2 sm:gap-4">
          
          {/* Brand Logo Area Area */}
          <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
            <div className="relative group flex items-center justify-center p-1 bg-gradient-to-tr from-indigo-50 to-sky-50 dark:from-slate-800 dark:to-slate-900 rounded-2xl shadow-inner border border-slate-100 dark:border-slate-850">
              <img
                src="/logo.png"
                alt="Logo Phiếu Học Tập"
                className="h-10 sm:h-14 md:h-16 w-auto object-contain transition-transform duration-300 group-hover:scale-105 select-none"
                style={{ filter: "drop-shadow(0 4px 6px rgba(0, 0, 0, 0.05))" }}
                onError={(e) => {
                  e.currentTarget.src = "/mascot.png";
                }}
              />
            </div>
            <div className="flex flex-col">
              <svg className="w-[130px] sm:w-[170px] md:w-[190px] h-[20px] sm:h-[26px] md:h-[30px]" select-none="true">
                <defs>
                  <linearGradient id="brand-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#4f46e5" />
                    <stop offset="50%" stopColor="#7c3aed" />
                    <stop offset="100%" stopColor="#0284c7" />
                  </linearGradient>
                </defs>
                <text x="0" y="80%" fill="url(#brand-grad)" className="text-base sm:text-xl md:text-2xl font-black tracking-tight font-sans">
                  Phiếu Học Tập
                </text>
              </svg>
              <span className="text-[8px] sm:text-[10px] md:text-xs font-bold text-slate-400 tracking-widest uppercase mt-0.5">
                Báo Cáo Học Phí & Điểm Danh
              </span>
            </div>
          </div>

          {/* User Profile Info Control */}
          <div className="flex items-center gap-1.5 sm:gap-3 md:gap-4 shrink-0">
            
            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="p-1.5 sm:p-2.5 rounded-xl border border-slate-150 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-850 active:scale-95 transition-all text-sm cursor-pointer shadow-sm md:shadow-none"
              title="Đổi giao diện"
            >
              {theme === "dark" ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-slate-600" />}
            </button>

            {/* Profile Entry Trigger Card */}
            <div 
              onClick={() => setIsProfileModalOpen(true)}
              className="flex items-center gap-1.5 sm:gap-2 p-1 sm:px-3 sm:py-1.5 rounded-xl border border-indigo-100/50 dark:border-slate-800 bg-indigo-50/20 dark:bg-slate-850/30 hover:bg-indigo-50/50 dark:hover:bg-slate-800 text-left cursor-pointer transition-all duration-200 active:scale-98 shadow-sm hover:shadow group"
              title="Nhấn vào đây để xem/chỉnh sửa thông tin và tài khoản ngân hàng QR"
            >
              <div className="w-7 sm:w-9 h-7 sm:h-9 rounded-lg bg-gradient-to-tr from-indigo-500 to-violet-500 text-white flex items-center justify-center font-bold text-xs sm:text-sm shadow-md group-hover:scale-103 transition-transform overflow-hidden border border-white/20 dark:border-transparent">
                {currentUser.avatarUrl ? (
                  <img src={currentUser.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  initials
                )}
              </div>
              <div className="hidden sm:flex flex-col pr-1">
                <span className="text-xs font-black text-slate-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                  {currentUser.name}
                </span>
                <span className="text-[9px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider">
                  Cấu Hình Thông Tin & QR
                </span>
              </div>
            </div>

            {/* Logout */}
            <button
              onClick={() => {
                if (isConfirmingLogout) {
                  logout();
                  navigate("/login");
                } else {
                  setIsConfirmingLogout(true);
                  setTimeout(() => {
                    setIsConfirmingLogout(false);
                  }, 3000);
                }
              }}
              className={`flex items-center gap-1 p-1.5 sm:p-2.5 rounded-xl border transition-all text-sm cursor-pointer shadow-sm md:shadow-none active:scale-95 ${
                isConfirmingLogout
                  ? "bg-rose-500 hover:bg-rose-600 text-white border-rose-500 animate-pulse px-2 sm:px-3"
                  : "border-rose-100 dark:border-slate-800 text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20"
              }`}
              title={isConfirmingLogout ? "Nhấn thêm 1 lần nữa để Đăng xuất!" : "Đăng xuất"}
            >
              <LogOut className="w-4 h-4" />
              {isConfirmingLogout && (
                <span className="text-[10px] font-bold whitespace-nowrap leading-none">Thoát?</span>
              )}
            </button>
          </div>

        </div>
      </header>

      {/* Main Workspace Frame */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-4 md:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* Left Side: Student Class list and Attendance */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <ClassManager
            students={teacherStudents}
            onAddNewStudent={(defaultClass) => {
              setEditingStudentId(undefined);
              setAddWithClassName(defaultClass);
              setIsStudentModalOpen(true);
            }}
            onEditStudent={(studentId) => {
              setEditingStudentId(studentId);
              setIsStudentModalOpen(true);
            }}
            onEditDraft={(studentId) => {
              setSelectedStudentId(studentId);
              setIsReportModalOpen(true);
            }}
            selectedStudentId={selectedStudentId}
            onSelectStudent={(studentId) => {
              setSelectedStudentId(studentId);
            }}
            previewRef={previewRef}
            setIsGeneratingBatch={setIsGeneratingBatch}
          />
        </div>

        {/* Right Side: Live preview */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 shadow-md p-5 space-y-4 relative lg:sticky lg:top-[120px] z-10">
          
          {selectedStudentId && localDraft ? (
            <div className="space-y-4">
              
              {/* Header Title with Student Details & Dynamic Zoom controls */}
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-2.5 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Học sinh:
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-indigo-50/80 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400 rounded-lg font-extrabold text-xs border border-indigo-100/20 shadow-sm">
                    <Award className="w-3.5 h-3.5 shrink-0 text-indigo-500" />
                    <span>{selectedStudent?.name} ({selectedStudent?.className})</span>
                  </span>
                </div>

                {/* Intelligent Zoom System */}
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 text-[11px] font-black shadow-xs">
                  <button 
                    type="button"
                    onClick={() => setZoomLevel(prev => Math.max(0.6, parseFloat((prev - 0.1).toFixed(2))))} 
                    className="w-5 h-5 flex items-center justify-center rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 bg-white dark:bg-slate-900 border border-slate-200/40 dark:border-slate-700 text-slate-700 dark:text-slate-200 shadow-xs cursor-pointer active:scale-90 select-none transition-all font-mono"
                    title="Thu nhỏ xem dưới dạng thu gọn"
                  >
                    -
                  </button>
                  <span className="min-w-[34px] text-center text-slate-700 dark:text-slate-300 font-mono">
                    {Math.round(zoomLevel * 100)}%
                  </span>
                  <button 
                    type="button"
                    onClick={() => setZoomLevel(prev => Math.min(1.2, parseFloat((prev + 0.1).toFixed(2))))}
                    className="w-5 h-5 flex items-center justify-center rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 bg-white dark:bg-slate-900 border border-slate-200/40 dark:border-slate-700 text-slate-700 dark:text-slate-200 shadow-xs cursor-pointer active:scale-90 select-none transition-all font-mono"
                    title="Phóng to để nhìn chữ siêu lớn"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Framed static-size scaled viewport - upgraded to overflow-auto and smooth scroll */}
              <div className="relative bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 rounded-2xl flex items-start justify-center overflow-auto h-auto min-h-[880px] w-full shadow-inner p-3.5 scrollbar-thin">
                <div 
                  style={{
                    transform: `scale(${zoomLevel})`,
                    transformOrigin: 'top center',
                    width: '510px',
                    height: '840px',
                    marginBottom: `${840 * (zoomLevel - 1)}px`
                  }}
                  className="flex-shrink-0 transition-transform duration-200 ease-out"
                >
                  <CertificatePreview
                    draft={localDraft}
                    teacherName={currentUser.name}
                    className={selectedStudent?.className}
                    students={teacherStudents}
                    config={config}
                    teacherBank={{
                      bankId: currentUser.bankConfig?.bankId || "",
                      accountNo: currentUser.bankConfig?.accountNo || "",
                      accountName: currentUser.bankConfig?.accountName || "",
                      customQrUrl: currentUser.bankConfig?.customQrUrl || ""
                    }}
                    elementRef={previewRef}
                  />
                </div>
              </div>

              {/* Quick Actions grid */}
              <div className="grid grid-cols-4 gap-2 pt-1">
                
                {/* Sửa nhận xét */}
                <button
                  type="button"
                  onClick={() => setIsReportModalOpen(true)}
                  className="flex flex-col items-center justify-center gap-1 p-2 rounded-xl border border-slate-200/60 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700 bg-slate-50/40 hover:bg-slate-50 dark:bg-slate-950/40 dark:hover:bg-slate-950 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-all active:scale-95 cursor-pointer text-center group"
                  title="Sửa chi tiết nhận xét & phụ thu"
                >
                  <Sparkles className="w-4 h-4 text-amber-500 group-hover:scale-110 transition-transform" />
                  <span className="text-[10px] font-black leading-tight text-center">Sửa nhận xét</span>
                </button>

                {/* Tải ảnh (PNG) */}
                <button
                  type="button"
                  onClick={handleDownloadImage}
                  className="flex flex-col items-center justify-center gap-1 p-2 rounded-xl border border-slate-200/60 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700 bg-slate-50/40 hover:bg-slate-50 dark:bg-slate-950/40 dark:hover:bg-slate-950 text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all active:scale-95 cursor-pointer text-center group"
                  title="Tải ảnh PNG x3 sắc nét để gửi Zalo"
                >
                  <Download className="w-4 h-4 text-indigo-500 group-hover:scale-110 transition-transform" />
                  <span className="text-[10px] font-black leading-tight text-center">Tải ảnh</span>
                </button>

                {/* In / PDF */}
                <button
                  type="button"
                  onClick={handlePrintPDF}
                  className="flex flex-col items-center justify-center gap-1 p-2 rounded-xl border border-slate-200/60 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700 bg-slate-50/40 hover:bg-slate-50 dark:bg-slate-950/40 dark:hover:bg-slate-950 text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-all active:scale-95 cursor-pointer text-center group"
                  title="Xuất file PDF cực nét trùng khớp 100% với file ảnh"
                >
                  <Printer className="w-4 h-4 text-emerald-500 group-hover:scale-110 transition-transform" />
                  <span className="text-[10px] font-black leading-tight text-center">Xuất file PDF</span>
                </button>

                {/* Gửi Zalo */}
                <button
                  type="button"
                  onClick={handleOpenZalo}
                  className="flex flex-col items-center justify-center gap-1 p-2 rounded-xl border border-[#0068ff]/30 hover:border-[#0068ff]/60 bg-[#0068ff]/5 hover:bg-[#0068ff]/10 text-slate-600 dark:text-slate-400 hover:text-[#0068ff] transition-all active:scale-95 cursor-pointer text-center group"
                  title={selectedStudent?.phone ? `Mở Zalo nhắn gửi (${selectedStudent.phone})` : "Thêm SĐT & mở chat nhanh"}
                >
                  <div className="w-4 h-4 rounded-full bg-[#0068ff] text-white flex items-center justify-center font-black text-[9px] group-hover:scale-110 transition-transform select-none shrink-0">
                    Z
                  </div>
                  <span className="text-[10px] font-black leading-tight text-[#0068ff]">Nhắn Zalo</span>
                </button>

              </div>

            </div>
          ) : (
            
            /* Empty State Placeholder */
            <div className="py-20 px-6 text-center flex flex-col items-center justify-center space-y-6">
              <div className="relative">
                <div className="absolute inset-0 bg-indigo-200 dark:bg-indigo-900/20 blur-xl rounded-full scale-150 opacity-40"></div>
                <div className="w-20 h-20 rounded-3xl bg-indigo-50 dark:bg-slate-850/80 flex items-center justify-center border border-indigo-100/20 dark:border-slate-800 shadow-md relative z-10">
                  <FileText className="w-10 h-10 text-indigo-500" />
                </div>
              </div>

              <div className="space-y-2 max-w-sm">
                <h4 className="text-base font-black text-slate-800 dark:text-slate-100">
                  Chưa chọn học sinh nào
                </h4>
                <p className="text-xs text-slate-400 dark:text-slate-500 font-medium leading-relaxed">
                  Nhấp vào tên bất kỳ học sinh nào trong danh sách điểm danh ở bên trái để chỉnh sửa thông báo nhận xét, học phí và xem trước Phiếu Học Tập.
                </p>
              </div>

              <div className="pt-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-850 text-[10px] text-slate-500 font-bold border border-slate-200/50 dark:border-slate-800/50 uppercase tracking-widest">
                  <MonitorPlay className="w-3.5 h-3.5" /> Workspace Ready
                </div>
              </div>
            </div>
          )}

        </div>
      </main>

      {/* Floating status loader for Batch Generation */}
      {isGeneratingBatch && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl max-w-md w-full flex flex-col items-center justify-center text-center space-y-4">
            <div className="relative">
              <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
            <div className="space-y-1">
              <h4 className="font-extrabold text-slate-950 dark:text-slate-100">Đang xuất hàng loạt...</h4>
              <p className="text-xs text-slate-400 dark:text-slate-500 font-semibold">
                Quá trình đóng gói toàn bộ phiếu học sinh vào file ZIP đang được xử lý. Vui lòng không đóng cửa sổ này.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Report Form / Certificate Config Modal */}
      {isReportModalOpen && selectedStudentId && localDraft && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl max-w-2xl md:max-w-3xl w-full flex flex-col max-h-[90vh]">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
              <div className="flex flex-col">
                <span className="text-[10px] font-extrabold text-indigo-500 uppercase tracking-widest flex items-center gap-1">
                  <Award className="w-3.5 h-3.5" /> Phiếu học phí & Nhận xét
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-slate-100">
                  {selectedStudent?.name} ({selectedStudent?.className})
                </h3>
              </div>
              <button
                onClick={() => setIsReportModalOpen(false)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 text-slate-400 dark:text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body with CertificateForm */}
            <div className="flex-1 overflow-y-auto custom-scrollbar pr-1">
              <CertificateForm
                draft={localDraft}
                setDraft={handleSetLocalDraft}
                students={teacherStudents}
                config={config}
              />
            </div>

            {/* Modal Footer */}
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setIsReportModalOpen(false)}
                className="px-5 py-2.5 bg-gradient-to-tr from-indigo-600 to-violet-600 text-white rounded-xl font-bold text-sm shadow-md hover:from-indigo-700 hover:to-violet-700 active:scale-98 transition-all cursor-pointer"
              >
                Hoàn thành & Xem phiếu
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Modals injection */}
      <TeacherProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />

      <StudentModal
        isOpen={isStudentModalOpen}
        onClose={() => {
          setIsStudentModalOpen(false);
          setEditingStudentId(undefined);
          setAddWithClassName(undefined);
        }}
        studentId={editingStudentId}
        defaultClassName={addWithClassName}
        forceTeacherId={currentUser?.id}
      />

      {/* Footer */}
      <footer className="py-6 border-t border-slate-100 dark:border-slate-100/10 mt-12 bg-white dark:bg-slate-950/20 text-center">
        <p className="text-[11px] text-slate-400 font-semibold tracking-wider uppercase flex items-center justify-center gap-2">
          <span>Phiếu Học Tập</span>
          <span className="opacity-50">•</span>
          <span className="flex items-center gap-1 lowercase text-rose-500 font-medium">
            <Heart className="w-3 h-3 fill-current" /> trao lòng biết ơn đến quý thầy cô
          </span>
        </p>
      </footer>

    </div>
  );
}
