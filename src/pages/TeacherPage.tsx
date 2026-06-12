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

  // 🚀 SIÊU HÀM TẢI ẢNH - ĐÃ FIX TRIỆT ĐỂ LỖI OKLCH BẰNG CO CHẾ ONCLONE COMPÚTED STYLE
  const handleDownloadImage = async () => {
    const targetElement = previewRef.current?.querySelector(".print-target") as HTMLDivElement || previewRef.current as HTMLDivElement;

    if (!targetElement) {
      alert("Không tìm thấy phiếu học tập!");
      return;
    }

    try {
      await document.fonts.ready;

      // Cấu hình html2canvas vượt rào bảo mật tài nguyên chéo và xử lý mượt mà khối vẽ ảnh
      const canvas = await html2canvas(targetElement, {
        scale: 3, // Tăng chất lượng ảnh x3 siêu sắc nét
        useCORS: true, // Cho phép tải hình từ server khác về canvas (QR, avatar, logo)
        allowTaint: true, // Chấp nhận vẽ các luồng dữ liệu ngoại lai để tránh crash luồng
        backgroundColor: "#ffffff", // Ép luôn giữ màu nền trắng khi xuất ảnh kể cả khi bật Dark Mode
        logging: false,
        onclone: (clonedDoc) => {
          const element = clonedDoc.querySelector(".print-target") as HTMLDivElement;
          if (element) {
            element.style.transform = "none";
            element.style.margin = "0";

            // 🌟 KHÓA CHẶT BUG OKLCH: Duyệt qua tất cả các thẻ con bên trong bản clone để ép màu RGB
            const allElements = element.querySelectorAll("*");
            allElements.forEach((el) => {
              const htmlEl = el as HTMLElement;
              if (htmlEl.style) {
                // Lấy computed style thực tế từ document gốc (trình duyệt tự phân rã oklch ra RGB)
                const origEl = targetElement.querySelector(`.${htmlEl.className.split(' ').join('.')}`) || htmlEl;
                const computed = window.getComputedStyle(origEl);
                
                if (computed.backgroundColor && !computed.backgroundColor.includes("oklch")) {
                  htmlEl.style.backgroundColor = computed.backgroundColor;
                }
                if (computed.color && !computed.color.includes("oklch")) {
                  htmlEl.style.color = computed.color;
                }
                if (computed.borderColor && !computed.borderColor.includes("oklch")) {
                  htmlEl.style.borderColor = computed.borderColor;
                }
              }
            });
          }
        }
      });

      // Trích xuất chuỗi dữ liệu base64 để kích hoạt tải file về máy nhanh chóng
      const pngUrl = canvas.toDataURL("image/png", 1.0);
      const link = document.createElement("a");
      link.download = `Phieu_Hoc_Tap_${selectedStudent?.name || "HocSinh"}.png`;
      link.href = pngUrl;
      link.click();

    } catch (error) {
      console.error("Lỗi xuất ảnh hoàn toàn bằng html2canvas:", error);
      alert("Có lỗi xảy ra khi tải ảnh, b bấm tải lại phát nữa nhen!");
    }
  };

  // 🖨️ HÀM XỬ LÝ ÉP TRÌNH DUYỆT GIỮ NGUYÊN MÀU SẮC LAYOUT KHI IN / XUẤT FILE PDF KHÍT KÍCH THƯỚC VÀ CHUẨN XÁC VỚI BẢN CHIỀU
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
          
          {/* Brand Logo & Name Area */}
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

          {/* User Profile Info Control */}
          <div className="flex items-center gap-1.5 sm:gap-3 md:gap-4 shrink-0">
            
            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="p-1.5 sm:p-2.5 rounded-xl border border-slate-150 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-850 active:scale-95 transition-all text-sm cursor-pointer shadow-sm md:shadow-none"
              title="Đổi giao diện"
            >
              {theme === "dark" ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-slate-
