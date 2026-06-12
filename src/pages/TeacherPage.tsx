import React, { useState, useEffect, useRef, useMemo } from "react";
import { useStore, Student, Certificate } from "../store";
import { ClassManager } from "../components/Teacher/ClassManager";
import { CertificateForm } from "../components/Teacher/CertificateForm";
import { CertificatePreview } from "../components/Teacher/CertificatePreview";
import { TeacherProfileModal } from "../components/Teacher/TeacherProfileModal";
import { StudentModal } from "../components/StudentModal";
import { useNavigate } from "react-router-dom";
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
    logout
  } = useStore();

  const navigate = useNavigate();

  // State controls
  const [selectedStudentId, setSelectedStudentId] = useState<string | undefined>(undefined);
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState<string | undefined>(undefined);
  const [isGeneratingBatch, setIsGeneratingBatch] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isConfirmingLogout, setIsConfirmingLogout] = useState(false);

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

  // Logged-out guard
  useEffect(() => {
    if (!currentUser) {
      navigate("/login");
    }
  }, [currentUser, navigate]);

  // Render teacher initial names if no avatar available
  const initials = useMemo(() => {
    if (!currentUser?.name) return "GV";
    const parts = currentUser.name.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return currentUser.name.slice(0, 2).toUpperCase();
  }, [currentUser]);

  // 🚀 SIÊU HÀM CHỤP ẢNH FOREIGN_OBJECT SVG ĐÃ ĐƯỢC CHUẨN HÓA BẢO MẬT & SỬA LỖI ĐƯỜNG DẪN ẢNH
  const handleDownloadImage = async () => {
    const targetElement = previewRef.current?.querySelector(".print-target") as HTMLDivElement || previewRef.current as HTMLDivElement;

    if (!targetElement) {
      alert("Không tìm thấy phiếu học tập!");
      return;
    }

    try {
      await document.fonts.ready;
      
      // Xử lý các ảnh tương đối trong element trước khi chụp để tránh lỗi bảo mật SVG CORS
      const images = targetElement.querySelectorAll("img");
      images.forEach((img) => {
        if (img.src.startsWith(window.location.origin) || img.src.startsWith("/")) {
          const absoluteUrl = new URL(img.getAttribute("src") || "", window.location.href).href;
          img.src = absoluteUrl;
        }
      });

      const width = 500;
      const height = targetElement.offsetHeight;

      // 1. Nhân bản phần tử ngầm để đóng gói cấu trúc
      const clonedNode = targetElement.cloneNode(true) as HTMLDivElement;
      clonedNode.style.width = `${width}px`;
      clonedNode.style.transform = "none";
      clonedNode.style.margin = "0";
      clonedNode.style.position = "relative";
      clonedNode.style.boxSizing = "border-box";
      clonedNode.style.backgroundColor = "#ffffff"; // Đảm bảo luôn giữ nền trắng kể cả khi bật Dark Mode

      // 2. Thu thập toàn bộ CSS Style thực tế của ứng dụng
      let stylesHtml = "";
      for (const sheet of Array.from(document.styleSheets)) {
        try {
          const rules = Array.from(sheet.cssRules || sheet.rules);
          stylesHtml += rules.map(rule => rule.cssText).join("\n");
        } catch (e) {
          // Bỏ qua lỗi CORS stylesheet bên ngoài nếu có
        }
      }

      // Tuần tự hóa cấu trúc DOM và fix mã hoá ký tự đặc biệt XML tránh vỡ cấu trúc foreignObject
      const htmlString = new XMLSerializer().serializeToString(clonedNode)
        .replace(/&nbsp;/g, "&#160;")
        .replace(/&(?!amp;|lt;|gt;|quot;|apos;|#)/g, "&amp;");

      const svgString = `
        <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
          <defs>
            <style type="text/css">
              ${stylesHtml}
              .print-target { width: 500px !important; max-width: 500px !important; min-width: 500px !important; }
            </style>
          </defs>
          <foreignObject width="100%" height="100%">
            <div xmlns="http://www.w3.org/1999/xhtml" style="font-family: sans-serif; width: 100%; height: 100%; background: white;">
              ${htmlString}
            </div>
          </foreignObject>
        </svg>
      `;

      const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
      const urlHelper = window.URL || (window as any).webkitURL;
      const blobUrl = urlHelper.createObjectURL(svgBlob);

      const img = new Image();
      img.crossOrigin = "anonymous"; // Tránh dính lỗi bảo mật Taint Canvas
      img.src = blobUrl;
      
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const scaleFactor = 3; // Nâng chất lượng siêu sắc nét x3
        canvas.width = width * scaleFactor; 
        canvas.height = height * scaleFactor;
        
        const context = canvas.getContext("2d");
        if (context) {
          context.imageSmoothingEnabled = true;
          context.imageSmoothingQuality = "high";
          context.scale(scaleFactor, scaleFactor);
          context.drawImage(img, 0, 0, width, height);
          
          try {
            const pngUrl = canvas.toDataURL("image/png", 1.0);
            const link = document.createElement("a");
            link.download = `Phieu_Hoc_Tap_${selectedStudent?.name || "HocSinh"}.png`;
            link.href = pngUrl;
            link.click();
          } catch (canvasError) {
            console.error("Lỗi trích xuất base64 từ Canvas:", canvasError);
            alert("Lỗi bảo mật tài nguyên hình ảnh, không thể xuất file. Vui lòng thử lại!");
          }
        }
        urlHelper.revokeObjectURL(blobUrl);
      };

      img.onerror = (e) => {
        console.error("Lỗi dựng ảnh hệ thống SVG:", e);
        alert("Có lỗi xảy ra khi xử lý khối ảnh hình vẽ. Vui lòng sử dụng chức năng 'Xuất file PDF' để thay thế!");
      };

    } catch (error) {
      console.error("Lỗi xuất ảnh hoàn toàn:", error);
      alert("Lỗi tiến trình tải ảnh!");
    }
  };

  // 🖨️ HÀM XỬ LÝ ÉP TRÌNH DUYỆT GIỮ NGUYÊN MÀU SẮC LAYOUT KHI IN / XUẤT FILE PDF
  const handlePrintPDF = () => {
    const style = document.createElement("style");
    style.innerHTML = `
      @media print {
        body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        .no-print { display: none !important; }
      }
    `;
    document.head.appendChild(style);
    
    // Khởi chạy hộp thoại in mặc định của hệ thống máy tính
    window.print();
    
    // Dọn dẹp thẻ style thừa sau khi tắt hộp thoại in để bảo toàn CSS gốc
    document.head.removeChild(style);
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
          
          {/* Brand Logo & Name Area - 03 Custom Logo Request Integrated */}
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
              <h1 className="text-base sm:text-xl md:text-2xl font-black bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-600 dark:from-indigo-400 dark:via-violet-400 dark:to-sky-455 bg-clip-text text-transparent tracking-tight leading-none">
                Phiếu Học Tập
              </h1>
              <span className="text-[8px] sm:text-[10px] md:text-xs font-bold text-slate-400 tracking-widest uppercase mt-1">
                Báo Cáo Học Phí & Điểm Danh
              </span>
            </div>
          </div>

          {/* User Profile Info Control - 04 Clicking triggers Profile Modal directly */}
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
                  // Auto reset after 3 seconds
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
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-4 md:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* Left Side: Student Class list and Attendance (Grid length: 7 on desktop) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <ClassManager
            students={teacherStudents}
            onAddNewStudent={() => {
              setEditingStudentId(undefined);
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

        {/* Right Side: Live preview only, scaled to fit perfectly within its box container (Grid length: 5 on desktop) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 shadow-md p-5 space-y-4 relative lg:sticky lg:top-[120px] z-10">
          
          {selectedStudentId && localDraft ? (
            <div className="space-y-4">
              
              {/* Header Title with Student Details - Minimalist */}
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-2 flex-wrap">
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

              {/* Framed static-size scaled viewport with top alignment to fit perfectly without clipping */}
              <div className="relative bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 rounded-2xl flex items-start justify-center overflow-hidden h-[630px] w-full shadow-inner pt-3">
                <div 
                  style={{
                    transform: 'scale(0.7)',
                    transformOrigin: 'top center',
                    width: '510px',
                    height: '880px',
                    marginBottom: '-260px' // Offset scale blank lines
                  }}
                  className="flex-shrink-0"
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

              {/* Quick Actions grid for rapid invoice transmission */}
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
                  title="Dùng hộp thoại in hệ thống để Xuất file PDF cực nét"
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
            
            /* High-fidelity Empty State Placeholder */
            <div className="py-20 px-6 text-center flex flex-col items-center justify-center space-y-6">
              
              <div className="relative">
                <div className="absolute inset-0 bg-indigo-200 dark:bg-indigo-900/20 blur-xl rounded-full scale-150 opacity-40"></div>
                <div className="w-20 h-20 rounded-3xl bg-indigo-50 dark:bg-slate-850/80 flex items-center justify-center border border-indigo-100 dark:border-slate-800 shadow-md relative z-10">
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
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl max-w-lg w-full flex flex-col max-h-[90vh]">
            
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
        }}
        studentId={editingStudentId}
        defaultClassName={undefined}
        forceTeacherId={currentUser.id}
      />

      {/* Humble aesthetic footer */}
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
