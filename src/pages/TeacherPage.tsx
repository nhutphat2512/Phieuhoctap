import React, { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useStore, Student, Certificate } from "../store";
import { ClassManager } from "../components/Teacher/ClassManager";
import { CertificateForm } from "../components/Teacher/CertificateForm";
import { QrAttendanceTab } from "../components/Teacher/QrAttendanceTab";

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
  ChevronDown,
  MonitorPlay,
  Heart,
  FileText,
  X,
  Download,
  Printer,
  QrCode,
  Calendar,
  ArrowLeft,
  Menu,
  MessageSquare,
  Facebook,
  ChevronLeft,
  Lock,
  Coffee,
  Gift,
  Smile,
  Copy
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
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [activeTab, setActiveTab] = useState<'workspace' | 'qr'>('workspace');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Mascot Donate States
  const [isDonateModalOpen, setIsDonateModalOpen] = useState(false);
  const [isMascotMinimized, setIsMascotMinimized] = useState(true);
  const [copiedText, setCopiedText] = useState<'stk' | 'ten' | 'noidung' | null>(null);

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
    setShowExportMenu(false);
  }, [selectedStudentId, activeDraft]);

  // Close export dropdown when clicking anywhere else on window
  useEffect(() => {
    if (!showExportMenu) return;
    const handleCloseMenu = () => {
      setShowExportMenu(false);
    };
    window.addEventListener("click", handleCloseMenu);
    return () => {
      window.removeEventListener("click", handleCloseMenu);
    };
  }, [showExportMenu]);

  // Sync back local edits to system store
  const handleSetLocalDraft = (updater: React.SetStateAction<any>) => {
    if (!selectedStudentId) return;
    const next = typeof updater === 'function' ? updater(localDraft) : updater;
    setLocalDraft(next);
    updateDraft(selectedStudentId, next);
  };

  // Tự động kích hoạt đồng bộ dữ liệu đám mây khi giáo viên vào trang
  const currentUserId = currentUser?.id;
  useEffect(() => {
    if (!currentUserId) {
      navigate("/login");
    } else {
      if (typeof syncWithServer === "function") {
        syncWithServer(false).catch(() => {});
      }
    }
  }, [currentUserId, navigate, syncWithServer]);

  // Render teacher initial names if no avatar available
  const initials = useMemo(() => {
    if (!currentUser?.name) return "GV";
    const parts = currentUser.name.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return currentUser.name.slice(0, 2).toUpperCase();
  }, [currentUser]);

  // Mascot Donate Helper config & methods
  const premiumBankName = config?.premiumBankName ?? 'MB Bank';
  const premiumAccountNo = config?.premiumAccountNo ?? '0012512049999';
  const premiumAccountName = config?.premiumAccountName ?? 'DOAN NHUT PHAT';

  const handleCopy = (text: string, type: 'stk' | 'ten' | 'noidung') => {
    navigator.clipboard.writeText(text);
    setCopiedText(type);
    setTimeout(() => setCopiedText(null), 1500);
  };

  const getDonateQrUrl = () => {
    const bankId = premiumBankName.toLowerCase().includes('mb') ? '970422' : '970415';
    const info = encodeURIComponent(`Ung ho Phieu Hoc Tap ${currentUser?.username || 'GiaoVien'}`);
    return `https://img.vietqr.io/image/${bankId}-${premiumAccountNo}-compact2.jpg?accountName=${encodeURIComponent(premiumAccountName)}&addInfo=${info}`;
  };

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
      allowTaint: false,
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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col lg:flex-row font-sans transition-colors duration-300">
      
      {/* 📱 Mobile Top Header */}
      <header className="lg:hidden bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800/80 sticky top-0 z-40 transition-all shadow-xs h-14 sm:h-16 flex items-center justify-between px-3 sm:px-6 w-full shrink-0">
        <div className="flex items-center gap-2">
          {/* Menu Hamburger Toggle */}
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(true)}
            className="p-2 bg-slate-100 dark:bg-slate-850 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl border border-slate-200/50 dark:border-slate-750 text-slate-600 dark:text-slate-350 cursor-pointer active:scale-95 transition-all"
            aria-label="Mở menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          
          <div className="flex items-center gap-1.5">
            <img
              src="/logo.png"
              alt="Logo"
              className="h-8 w-auto object-contain"
              onError={(e) => {
                e.currentTarget.src = "/mascot.png";
              }}
            />
            <span className="text-sm font-black bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
              Phiếu Học Tập
            </span>
          </div>
        </div>

        {/* Quick controls on header right */}
        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className="p-1.5 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-150 dark:border-slate-800 text-slate-500 dark:text-slate-455 cursor-pointer"
          >
            {theme === "dark" ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-slate-600" />}
          </button>

          <button
            onClick={() => setIsProfileModalOpen(true)}
            className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-violet-500 text-white flex items-center justify-center font-bold text-xs shadow-xs overflow-hidden border border-white/20"
          >
            {currentUser.avatarUrl ? (
              <img src={currentUser.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              initials
            )}
          </button>
        </div>
      </header>

      {/* 🗺️ Left Sidebar Navigation Collapsible (Desktop Sidebar + Mobile Slideout Drawer) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800/85 transition-all duration-300 shadow-xl lg:shadow-none ${
          isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } ${
          isSidebarCollapsed ? "lg:w-[76px]" : "lg:w-72"
        } w-72 h-full shrink-0`}
      >
        {/* Sidebar Header */}
        <div className="relative p-4 flex items-center border-b border-slate-150/60 dark:border-slate-800/60 shrink-0 h-16 sm:h-20 transition-all duration-300">
          <div className={`flex items-center transition-all duration-300 w-full overflow-hidden ${
            isSidebarCollapsed && !isMobileSidebarOpen ? "justify-center" : "gap-2.5"
          }`}>
            <div className="p-1 bg-indigo-50/50 dark:bg-slate-850/80 rounded-xl border border-slate-200/20 dark:border-slate-800 shrink-0">
              <img
                src="/logo.png"
                alt="Logo Phiếu Học Tập"
                className="h-8 sm:h-10 w-auto object-contain transition-transform group-hover:scale-105"
                onError={(e) => {
                  e.currentTarget.src = "/mascot.png";
                }}
              />
            </div>
            
            <div className={`flex flex-col transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap ${
              isSidebarCollapsed && !isMobileSidebarOpen
                ? "opacity-0 max-w-0"
                : "opacity-100 max-w-[150px] ml-1.5"
            }`}>
              <span className="text-base font-black tracking-tight bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-600 bg-clip-text text-transparent">
                Phiếu Học Tập
              </span>
              <span className="text-[9px] font-black tracking-widest text-slate-400 dark:text-slate-500 uppercase leading-none">
                Bản Giáo Viên
              </span>
            </div>
          </div>

          {/* Desktop Expansion Toggle - Floats gracefully on the right border line */}
          <button
            type="button"
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="hidden lg:flex items-center justify-center w-6 h-6 rounded-full bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-850 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-350 transition-all border border-slate-200 dark:border-slate-800 cursor-pointer absolute -right-3 top-1/2 -translate-y-1/2 z-55 shadow-md hover:scale-110 active:scale-95"
            title={isSidebarCollapsed ? "Mở rộng menu" : "Thu gọn menu"}
          >
            {isSidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
          </button>

          {/* Close trigger for mobile */}
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(false)}
            className="lg:hidden flex items-center justify-center p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-slate-650 dark:text-slate-500 dark:hover:text-slate-300 cursor-pointer ml-auto"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs Area */}
        <div className="flex-1 px-3 py-4 space-y-2 overflow-y-auto scrollbar-none">
          
          {/* Tab 1: Class Config & Printing Workspace */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('workspace');
              setIsMobileSidebarOpen(false);
            }}
            className={`w-full flex items-center rounded-2xl text-sm font-black transition-all duration-300 cursor-pointer ${
              activeTab === 'workspace'
                ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/10 active:scale-95"
                : "hover:bg-slate-100/80 dark:hover:bg-slate-850/65 text-slate-600 dark:text-slate-350"
            } ${
              isSidebarCollapsed && !isMobileSidebarOpen
                ? "justify-center p-3 gap-0"
                : "px-3.5 py-3 gap-3"
            }`}
            title="Cấu Hình Lớp & In Phiếu"
          >
            <Calendar className="w-5 h-5 shrink-0" />
            <span className={`truncate text-sm font-black transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap ${
              isSidebarCollapsed && !isMobileSidebarOpen
                ? "opacity-0 max-w-0"
                : "opacity-100 max-w-[200px]"
            }`}>
              Cấu Hình Lớp & In Phiếu
            </span>
          </button>

          {/* Tab 2: Attendance Board QR */}
          <button
            id="qr-scanner-tab-trigger"
            type="button"
            onClick={() => {
              setActiveTab('qr');
              setIsMobileSidebarOpen(false);
            }}
            className={`w-full flex items-center rounded-2xl text-sm font-black transition-all duration-300 cursor-pointer relative ${
              activeTab === 'qr'
                ? "bg-emerald-600 text-white shadow-lg shadow-emerald-600/10 active:scale-95"
                : "hover:bg-slate-100/80 dark:hover:bg-slate-850/65 text-slate-600 dark:text-slate-350"
            } ${
              isSidebarCollapsed && !isMobileSidebarOpen
                ? "justify-center p-3 gap-0"
                : "px-3.5 py-3 gap-3"
            }`}
            title="Bàn Điểm Danh Học Viên QR"
          >
            <QrCode className="w-5 h-5 shrink-0" />
            <span className={`truncate transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap ${
              isSidebarCollapsed && !isMobileSidebarOpen
                ? "opacity-0 max-w-0"
                : "opacity-100 max-w-[200px]"
            }`}>
              Bàn Điểm Danh QR
            </span>
            
            {/* Lock badge or pulsating reminder */}
            {!currentUser?.isPremiumActive ? (
              <span className={`absolute ${
                isSidebarCollapsed && !isMobileSidebarOpen 
                  ? "top-1.5 right-1.5" 
                  : "top-1/2 -translate-y-1/2 right-4.5"
              } flex items-center shrink-0`}>
                <Lock className="w-3.5 h-3.5 text-amber-500 fill-amber-500/10" strokeWidth={2.5} />
              </span>
            ) : (
              activeTab !== 'qr' && (
                <span className={`absolute ${
                  isSidebarCollapsed && !isMobileSidebarOpen 
                    ? "top-1.5 right-1.5" 
                    : "top-1/2 -translate-y-1/2 right-4.5"
                } flex h-2 w-2 transition-all duration-300`}>
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
              )
            )}
          </button>

          {/* Tab 3: Facebook Fanpage Support Link */}
          <a
            href="https://www.facebook.com/phieuhoctaponline"
            target="_blank"
            rel="noopener noreferrer"
            className={`w-full flex items-center rounded-2xl text-[13px] font-black transition-all duration-300 border border-slate-150/40 dark:border-slate-800/40 hover:border-sky-200/50 dark:hover:border-sky-950/40 bg-sky-50/40 hover:bg-sky-50 dark:bg-sky-950/10 dark:hover:bg-sky-950/20 text-sky-700 dark:text-sky-400 ${
              isSidebarCollapsed && !isMobileSidebarOpen 
                ? "justify-center p-3 gap-0 bg-transparent hover:bg-sky-50/20 border-transparent dark:border-transparent" 
                : "px-3.5 py-3 gap-3"
            }`}
            title="Liên hệ trang Fanpage Facebook hỗ trợ"
          >
            <MessageSquare className="w-5 h-5 shrink-0 text-sky-500" />
            <div className={`flex flex-col items-start min-w-0 transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap ${
              isSidebarCollapsed && !isMobileSidebarOpen
                ? "opacity-0 max-w-0"
                : "opacity-100 max-w-[170px]"
            }`}>
              <span className="truncate text-slate-700 dark:text-slate-300 leading-tight">Liên hệ hỗ trợ</span>
              <span className="text-[10px] text-sky-550 dark:text-sky-450 leading-none mt-0.5 truncate font-bold">Fanpage Facebook</span>
            </div>
          </a>

          {/* Teacher Profile Trigger Card */}
          <div 
            onClick={() => setIsProfileModalOpen(true)}
            className={`w-full flex items-center rounded-xl border border-indigo-100/50 dark:border-slate-800/80 bg-indigo-50/25 dark:bg-slate-950/40 hover:bg-indigo-50/50 dark:hover:bg-slate-950 text-left cursor-pointer transition-all duration-300 active:scale-98 shadow-xs overflow-hidden ${
              isSidebarCollapsed && !isMobileSidebarOpen ? "justify-center p-1 gap-0" : "p-1.5 gap-2.5"
            }`}
            title="Sửa thông tin tài khoản & QR ngân hàng"
          >
            <div className="w-8 sm:w-9 h-8 sm:h-9 rounded-lg bg-gradient-to-tr from-indigo-500 to-violet-500 text-white flex items-center justify-center font-bold text-xs sm:text-sm shadow-md shrink-0 overflow-hidden border border-white/20">
              {currentUser.avatarUrl ? (
                <img src={currentUser.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                initials
              )}
            </div>
            
            <div className={`flex flex-col min-w-0 transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap ${
              isSidebarCollapsed && !isMobileSidebarOpen ? "opacity-0 max-w-0" : "opacity-100 max-w-[150px] pr-1"
            }`}>
              <div className="flex items-center gap-1 min-w-0">
                <span className="text-xs font-black text-slate-800 dark:text-slate-100 truncate flex-1">
                  {currentUser.name}
                </span>
                {currentUser.isPremiumActive ? (
                  <span className="inline-flex items-center px-1.5 py-0.5 bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-[8px] font-black rounded uppercase tracking-wider shrink-0 scale-90 origin-left">
                    PRO 🌟
                  </span>
                ) : (
                  <span className="inline-flex items-center px-1 py-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200/50 dark:border-slate-700/50 text-slate-500 dark:text-slate-400 text-[8px] font-black rounded uppercase tracking-wider shrink-0 scale-90 origin-left">
                    THƯỜNG
                  </span>
                )}
              </div>
              <span className="text-[9px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wide truncate block">
                Cấu Hình Thông Tin & QR
              </span>
            </div>
          </div>

          {/* Theme switcher */}
          <div className="h-px bg-slate-150/40 dark:bg-slate-800/40 my-2 transition-all duration-300" />
          <button
            type="button"
            onClick={toggleTheme}
            className={`w-full flex items-center rounded-2xl text-sm font-black transition-all duration-300 cursor-pointer text-slate-600 dark:text-slate-350 hover:bg-slate-100/80 dark:hover:bg-slate-850/65 ${
              isSidebarCollapsed && !isMobileSidebarOpen
                ? "justify-center p-3 gap-0"
                : "px-3.5 py-3 gap-3"
            }`}
            title="Đổi màu nền tối / sáng"
          >
            {theme === "dark" ? (
              <>
                <Sun className="w-5 h-5 shrink-0 text-amber-500 group-hover:rotate-45 transition-transform" />
                <span className={`truncate text-sm font-black transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "opacity-0 max-w-0"
                    : "opacity-100 max-w-[200px]"
                }`}>
                  Giao diện sáng
                </span>
              </>
            ) : (
              <>
                <Moon className="w-5 h-5 shrink-0 text-slate-500 dark:text-slate-400 group-hover:-rotate-12 transition-transform" />
                <span className={`truncate text-sm font-black transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "opacity-0 max-w-0"
                    : "opacity-100 max-w-[200px]"
                }`}>
                  Giao diện tối
                </span>
              </>
            )}
          </button>

          {/* Log out */}
          <button
            type="button"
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
            className={`w-full flex items-center rounded-xl border font-black text-xs cursor-pointer shadow-xs active:scale-95 transition-all duration-300 ${
              isConfirmingLogout
                ? "bg-rose-500 hover:bg-rose-600 text-white border-rose-500 animate-pulse !justify-center p-2 gap-2"
                : "border-rose-100 dark:border-slate-800/80 text-rose-500 dark:text-rose-450 hover:bg-rose-50/70 dark:hover:bg-rose-955/20 " +
                  (isSidebarCollapsed && !isMobileSidebarOpen ? "justify-center p-2 gap-0" : "p-2 gap-2.5")
            }`}
            title={isConfirmingLogout ? "Nhấn thêm 1 lần nữa để Đăng xuất!" : "Đăng xuất"}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span className={`truncate transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap ${
              isSidebarCollapsed && !isMobileSidebarOpen && !isConfirmingLogout
                ? "opacity-0 max-w-0"
                : "opacity-100 max-w-[120px]"
            }`}>
              {isConfirmingLogout ? "Đăng xuất?" : "Đăng xuất"}
            </span>
          </button>

        </div>
      </aside>

      {/* 📱 Mobile Backdrop Overlay */}
      {isMobileSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs z-45 lg:hidden animate-in fade-in duration-200"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      {/* 💻 Main Workspace (Padded by Sidebar width on desktop) */}
      <div className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${
        isSidebarCollapsed ? "lg:pl-[76px]" : "lg:pl-72"
      }`}>

      <AnimatePresence mode="wait">
        {activeTab === 'qr' ? (
          <motion.main
            key="qr-tab-content"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-4 md:p-6 lg:p-8"
          >
            <QrAttendanceTab students={teacherStudents} />
          </motion.main>
        ) : (
          <motion.main
            key="workspace-tab-content"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-4 md:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
          >
          
          {/* Left Side: Student Class list and Attendance */}
          <div className={`lg:col-span-7 flex flex-col gap-4 ${selectedStudentId ? "hidden lg:flex" : "flex"}`}>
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
              onSwitchToQrTab={() => setActiveTab('qr')}
            />
          </div>

        {/* Right Side: Live preview */}
        <div className={`lg:col-span-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 shadow-md p-5 space-y-4 relative lg:sticky lg:top-[120px] z-10 ${selectedStudentId ? "block" : "hidden lg:block"}`}>
          
          {selectedStudentId && localDraft ? (
            <div className="space-y-4">
              
              {/* Header Title with Student Details & Dynamic Zoom controls */}
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-2.5 flex-wrap">
                <div className="flex items-center gap-2">
                  {/* Back button on mobile */}
                  <button
                    type="button"
                    onClick={() => setSelectedStudentId(undefined)}
                    className="lg:hidden flex items-center justify-center gap-1.5 py-1.5 px-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-black text-xs cursor-pointer active:scale-95 transition-all shadow-xs border border-slate-200/50 dark:border-slate-750"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Quay lại</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Học sinh:
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-indigo-50/80 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400 rounded-lg font-extrabold text-xs border border-indigo-100/20 shadow-sm">
                      <Award className="w-3.5 h-3.5 shrink-0 text-indigo-500" />
                      <span>{selectedStudent?.name} ({selectedStudent?.className})</span>
                    </span>
                  </div>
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
                    centerName={currentUser.centerName}
                    centerSlogan={currentUser.centerSlogan}
                    address={currentUser.address}
                    phone={currentUser.phone}
                    elementRef={previewRef}
                  />
                </div>
              </div>

              {/* Quick Actions grid */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                
                {/* Sửa nhận xét */}
                <button
                  type="button"
                  onClick={() => setIsReportModalOpen(true)}
                  className="flex flex-col items-center justify-center gap-1 p-2 rounded-xl border border-slate-200/60 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700 bg-slate-50/40 hover:bg-slate-50 dark:bg-slate-950/40 dark:hover:bg-slate-950 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-all active:scale-95 cursor-pointer text-center group h-full"
                  title="Sửa chi tiết nhận xét & phụ thu"
                >
                  <Sparkles className="w-4 h-4 text-amber-500 group-hover:scale-110 transition-transform" />
                  <span className="text-[10px] font-black leading-tight text-center">Sửa nhận xét</span>
                </button>

                {/* Tải Phiếu (Ảnh / PDF) - Gộp chung vô 1 tránh rườm rà */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowExportMenu(!showExportMenu);
                    }}
                    className="w-full flex flex-col items-center justify-center gap-1 p-2 rounded-xl border border-slate-200/60 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700 bg-slate-50/40 hover:bg-slate-50 dark:bg-slate-950/40 dark:hover:bg-slate-950 text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all active:scale-95 cursor-pointer text-center group h-full"
                    title="Tải phiếu dưới dạng ảnh sắc nét hoặc tệp PDF chuẩn"
                  >
                    <Download className="w-4 h-4 text-indigo-500 group-hover:scale-110 transition-transform" />
                    <span className="text-[10px] font-black leading-tight text-center flex items-center justify-center gap-0.5">
                      Tải Phiếu <ChevronDown className="w-2.5 h-2.5 shrink-0" />
                    </span>
                  </button>

                  {showExportMenu && (
                    <div 
                      onClick={(e) => e.stopPropagation()}
                      className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-1.5 shadow-xl z-50 flex flex-col gap-1.5 animate-in slide-in-from-bottom-2 fade-in duration-100"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setShowExportMenu(false);
                          handleDownloadImage();
                        }}
                        className="flex items-center gap-2 w-full p-2 text-left rounded-xl hover:bg-indigo-50/60 dark:hover:bg-indigo-950/30 text-slate-700 dark:text-slate-300 transition-colors text-[10px] font-extrabold cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        <span>Tải ảnh (PNG)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowExportMenu(false);
                          handlePrintPDF();
                        }}
                        className="flex items-center gap-2 w-full p-2 text-left rounded-xl hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30 text-slate-700 dark:text-slate-300 transition-colors text-[10px] font-extrabold cursor-pointer border-t border-slate-100 dark:border-slate-800/80 pt-1.5"
                      >
                        <Printer className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span>Tải file PDF</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Gửi Zalo */}
                <button
                  type="button"
                  onClick={handleOpenZalo}
                  className="flex flex-col items-center justify-center gap-1 p-2 rounded-xl border border-[#0068ff]/30 hover:border-[#0068ff]/60 bg-[#0068ff]/5 hover:bg-[#0068ff]/10 text-slate-600 dark:text-slate-400 hover:text-[#0068ff] transition-all active:scale-95 cursor-pointer text-center group h-full"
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
      </motion.main>
      )}
      </AnimatePresence>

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
      <div id="floating-mascot-donate" className="fixed bottom-6 right-6 z-40 flex flex-col items-end">
        <motion.button
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1, y: [0, -6, 0] }}
          transition={{
            y: {
              repeat: Infinity,
              duration: 2.5,
              ease: "easeInOut"
            },
            scale: { duration: 0.18 },
            opacity: { duration: 0.18 }
          }}
          type="button"
          onClick={() => setIsDonateModalOpen(true)}
          className="group relative flex items-center justify-center w-16 h-16 bg-transparent cursor-pointer focus:outline-none select-none"
          title="Nuôi em Mascot & Ủng Hộ Tác Giả 💖"
        >
          <img
            src="/mascot.png"
            alt="Mascot"
            className="w-14 h-14 object-contain filter drop-shadow-[0_0_8px_rgba(245,158,11,0.85)] dark:drop-shadow-[0_0_10px_rgba(129,140,248,0.85)] group-hover:scale-115 group-hover:rotate-6 transition-all duration-300"
            onError={(e) => {
              e.currentTarget.src = "/logo.png";
            }}
          />
        </motion.button>
      </div>

      {/* 💖 STUNNING DONATE MODAL */}
      {isDonateModalOpen && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center z-55 p-4 transition-all animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/85 rounded-3xl p-6 shadow-2xl max-w-xl md:max-w-3xl w-full flex flex-col max-h-[92vh] overflow-hidden relative transition-all scale-in">
            
            {/* Top Close */}
            <button
              onClick={() => setIsDonateModalOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-50 dark:bg-slate-850 text-slate-400 hover:text-slate-650 dark:hover:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center border border-slate-200/50 dark:border-slate-750/50 cursor-pointer shadow-xs transition-all active:scale-90"
              title="Thoát"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Simple Elegant Title */}
            <h3 className="text-sm font-black text-slate-800 dark:text-slate-100 tracking-tight select-none pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2 mb-1">
              <span className="text-base animate-pulse">☕</span>
              <span>Đồng Hành &amp; Ủng Hộ Phiếu Học Tập 💖</span>
            </h3>

            {/* Body contents scrollable */}
            <div className="flex-1 overflow-y-auto custom-scrollbar pt-3 pr-1 space-y-4 text-left">
              
              <div className="bg-gradient-to-tr from-indigo-50/40 via-violet-50/15 to-pink-50/15 dark:from-indigo-950/20 dark:via-purple-955/10 dark:to-slate-900 rounded-2xl border border-indigo-100/30 dark:border-slate-800/40 p-4 space-y-2 text-xs text-slate-650 dark:text-slate-300 leading-relaxed shadow-xs">
                <p className="font-bold flex items-center gap-2 text-indigo-700 dark:text-indigo-300 text-sm">
                  <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
                  <span>Kính gửi Quý Thầy Cô,</span>
                </p>
                <p>
                  Hệ thống <strong>Phiếu Học Tập</strong> được phát triển với tâm huyết sâu sắc nhằm cung cấp bộ công cụ ưu việt, đồng hành và giảm bớt gánh nặng công việc giảng dạy của Quý Thầy Cô.
                </p>
                <p>
                  Sự đồng hành và tiếp sức từ Quý Thầy Cô là nguồn động viên vô giá và thiết thực nhất, giúp chúng tôi trang trải chi phí vận hành máy chủ đám mây tốc độ cao 24/7, duy trì dữ liệu học sinh an toàn, trơn tru, đồng thời tiếp thêm động lực để liên tục nâng cấp hệ thống ngày một tốt hơn.
                </p>
                <p className="font-medium text-indigo-650 dark:text-indigo-400 italic">
                  Xin chân thành bày tỏ lòng biết ơn sâu sắc đến Quý Thầy Cô! Kính chúc Quý Thầy Cô luôn dồi dào sức khỏe và gặt hái thật nhiều thành quả tuyệt vời trong sự nghiệp trồng người!
                </p>
              </div>

              {/* Split layout: Account Details (Left) + VietQR code (Right) */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
                
                {/* Account details copy block */}
                <div className="md:col-span-6 space-y-2">
                  
                  {/* Ngân hàng */}
                  <div className="relative bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-150 dark:border-slate-800 p-2 flex items-center justify-between">
                    <div className="min-w-0 pr-2 pl-1.5">
                      <span className="block text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider leading-none">Cổng thụ hưởng</span>
                      <span className="text-xs font-black text-slate-800 dark:text-slate-100 truncate mt-0.5 block">{premiumBankName}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(premiumBankName, 'stk')}
                      className="p-1 px-2.5 rounded-lg text-[9px] font-black bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-650 dark:text-slate-350 flex items-center gap-1 active:scale-95 transition-all cursor-pointer shadow-xs"
                    >
                      {copiedText === 'stk' ? (
                        <span className="text-emerald-500 block">Đã chép</span>
                      ) : (
                        <>
                          <Copy className="w-2.5 h-2.5 text-slate-400" />
                          <span>Sao chép</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Số tài khoản */}
                  <div className="relative bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-150 dark:border-slate-800 p-2 flex items-center justify-between">
                    <div className="min-w-0 pr-2 pl-1.5">
                      <span className="block text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider leading-none font-sans">Số Tài Khoản</span>
                      <span className="text-xs font-black text-indigo-600 dark:text-indigo-400 font-mono tracking-wide mt-0.5 block">{premiumAccountNo}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(premiumAccountNo, 'stk')}
                      className="p-1 px-2.5 rounded-lg text-[9px] font-black bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-650 dark:text-slate-350 flex items-center gap-1 active:scale-95 transition-all cursor-pointer shadow-xs"
                    >
                      {copiedText === 'stk' ? (
                        <span className="text-emerald-500 block">Đã chép</span>
                      ) : (
                        <>
                          <Copy className="w-2.5 h-2.5 text-slate-400" />
                          <span>Sao chép</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Tên chủ tài khoản */}
                  <div className="relative bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-150 dark:border-slate-800 p-2 flex items-center justify-between">
                    <div className="min-w-0 pr-2 pl-1.5">
                      <span className="block text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider leading-none">Chủ Tài Khoản</span>
                      <span className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase truncate mt-0.5 block">{premiumAccountName}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(premiumAccountName, 'ten')}
                      className="p-1 px-2.5 rounded-lg text-[9px] font-black bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-650 dark:text-slate-350 flex items-center gap-1 active:scale-95 transition-all cursor-pointer shadow-xs"
                    >
                      {copiedText === 'ten' ? (
                        <span className="text-emerald-500 block">Đã chép</span>
                      ) : (
                        <>
                          <Copy className="w-2.5 h-2.5 text-slate-400" />
                          <span>Sao chép</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Nội dung lời nhắn */}
                  <div className="relative bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-150 dark:border-slate-800 p-2 flex items-center justify-between">
                    <div className="min-w-0 pr-2 pl-1.5">
                      <span className="block text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider leading-none">Nội dung Lời Nhắn</span>
                      <span className="text-xs font-black text-slate-700 dark:text-slate-250 truncate mt-0.5 block">Ung ho Phieu Hoc Tap {currentUser?.username || "GiaoVien"}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(`Ung ho Phieu Hoc Tap ${currentUser?.username || "GiaoVien"}`, 'noidung')}
                      className="p-1 px-2.5 rounded-lg text-[9px] font-black bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-650 dark:text-slate-350 flex items-center gap-1 active:scale-95 transition-all cursor-pointer shadow-xs"
                    >
                      {copiedText === 'noidung' ? (
                        <span className="text-emerald-500 block">Đã chép</span>
                      ) : (
                        <>
                          <Copy className="w-2.5 h-2.5 text-slate-400" />
                          <span>Sao chép</span>
                        </>
                      )}
                    </button>
                  </div>

                </div>

                {/* Live dynamic VietQR display card (Right) */}
                <div className="md:col-span-6 flex flex-col items-center justify-center p-3.5 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-dashed border-indigo-200 dark:border-slate-800 text-center shadow-xs">

                  <div className="relative w-full max-w-[320px] aspect-square bg-white rounded-2xl p-2.5 shadow-sm flex items-center justify-center border border-slate-100 overflow-hidden">
                    <img
                      src={getDonateQrUrl()}
                      alt="VietQR Mascot Support"
                      className="w-full h-full object-contain rounded-xl"
                    />
                  </div>

                </div>

              </div>

            </div>

            {/* Modal Footer */}
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row gap-2 justify-between items-center shrink-0 font-sans">
              <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                <Gift className="w-3.5 h-3.5 text-pink-500 animate-pulse" />
                <span>Chúc Quý Thầy Cô giảng dạy thành công tuyệt vời!</span>
              </span>
              <button
                onClick={() => setIsDonateModalOpen(false)}
                className="w-full sm:w-auto px-5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs shadow-xs active:scale-98 transition-all cursor-pointer"
              >
                Đóng
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="py-6 border-t border-slate-100 dark:border-slate-100/10 mt-12 bg-white dark:bg-slate-950/20 text-center">
        <p className="text-[11px] text-slate-400 font-semibold tracking-wider uppercase flex items-center justify-center gap-2">
          <span>Phiếu Học Tập</span>
        </p>
      </footer>

      </div>
    </div>
  );
}
