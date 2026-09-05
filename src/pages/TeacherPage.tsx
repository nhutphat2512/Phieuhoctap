import React, { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useStore, Student, Certificate, isUserPremium, db } from "../store";
import { doc, setDoc } from "firebase/firestore";
import { ClassManager } from "../components/Teacher/ClassManager";
import { CertificateForm } from "../components/Teacher/CertificateForm";
import { QrAttendanceTab } from "../components/Teacher/QrAttendanceTab";
import { DashboardTab } from "../components/Teacher/DashboardTab";
import { OnlineClassTab } from "../components/Teacher/OnlineClassTab";
import { PremiumTab } from "../components/Teacher/PremiumTab";
import { ExamBuilderTab } from "../components/Teacher/ExamBuilderTab";
import { SchoolTeachingTab } from "../components/Teacher/SchoolTeachingTab";
import { TeacherRepositoryTab } from "../components/Teacher/TeacherRepositoryTab";
import { SeatingLayoutTab } from "../components/Teacher/SeatingLayoutTab";
import { AssignmentManagerTab } from "../components/Teacher/AssignmentManagerTab";
import { TutorMatchingTab } from "../components/Teacher/TutorMatchingTab";
import { AssignmentService } from "../services/assignmentService";
import { Assignment } from "../types/assignment";
import { ExamUploadService } from "../services/examUploadService";
import { isDevEnvironment } from "../utils/env";
import { apiFetch } from "../utils/apiClient";

// 🌟 CHỈ CẦN DUY NHẤT DÒNG NÀY ĐỂ FIX LỖI BUILD (BỎ NGOẶC NHỌN)
import CertificatePreview from "../components/Teacher/CertificatePreview";

import { TeacherProfileModal } from "../components/Teacher/TeacherProfileModal";
import { PaymentStatusModal } from "../components/Teacher/PaymentStatusModal";
import { ScheduleTab, playSyntheticChime } from "../components/Teacher/ScheduleTab"; // 📅 NEW
import { StudentModal } from "../components/StudentModal";
import { CombinedReceiptModal } from "../components/Teacher/CombinedReceiptModal";
import ZaloBatchSenderModal from "../components/Teacher/ZaloBatchSenderModal";
import { AppInstallModal } from "../components/AppInstallModal";
import ThemeSeasonSwitcher from "../components/ThemeSeasonSwitcher";
import { addLog } from "../lib/logger";
import { useNavigate, useSearchParams } from "react-router-dom"; // 🌟 ĐÃ THÊM: useSearchParams để bắt link thành công
import { jsPDF } from "jspdf";
import { saveAs } from "file-saver";
import { exportNodeToCanvas } from "../utils/styleExporter";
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
  GraduationCap,
  FileText,
  X,
  Download,
  Printer,
  QrCode,
  Calendar,
  ArrowLeft,
  Clock,
  Bell,
  Menu,
  Loader2,
  MessageSquare,
  Facebook,
  ChevronLeft,
  Lock,
  ShieldCheck,
  ShieldAlert,
  AlertCircle,
  Coffee,
  Gift,
  Smile,
  Copy,
  Check,
  TrendingUp,
  Plus,
  Coins,
  DollarSign,
  Wallet,
  Smartphone,
  Video,
  Crown,
  Share2,
  School,
  Grid,
  LayoutGrid,
  MoreHorizontal,
  Bot,
  Eye,
  EyeOff,
  Send,
  FolderArchive,
  FileCheck,
  CheckSquare,
  FlaskConical,
  LayoutDashboard,
  Settings,
  UserPlus
} from "lucide-react";

export default function TeacherPage() {
  const {
    currentUser,
    students,
    certificates,
    drafts,
    updateDraft,
    config,
    theme,
    toggleTheme,
    logout,
    syncWithServer,
    schedules, // 📅 NEW
    adminNotifications, // 🔔
    // 🌟 ĐÃ THÊM: Kéo 2 hàm kết nối tự động PayOS từ Store ra xài
    createPremiumPaymentLink,
    checkPremiumPaymentStatus,
    startFreeTrial
  } = useStore();

  const navigate = useNavigate();
  const [searchParams] = useSearchParams(); // 🌟 ĐÃ THÊM: Để bóc tách biến ?status=success trên URL

  // State controls
  const [selectedStudentId, setSelectedStudentId] = useState<string | undefined>(undefined);
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileModalTab, setProfileModalTab] = useState<"profile" | "bank" | "password" | "notifications" | "sessions">("profile");
  const [editingStudentId, setEditingStudentId] = useState<string | undefined>(undefined);
  const [addWithClassName, setAddWithClassName] = useState<string | undefined>(undefined);
  const [isGeneratingBatch, setIsGeneratingBatch] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isZaloBatchModalOpen, setIsZaloBatchModalOpen] = useState(false);
  const [isConfirmingLogout, setIsConfirmingLogout] = useState(false);
  const [zoomOffset, setZoomOffset] = useState<number>(0);
  const viewportContainerRef = useRef<HTMLDivElement>(null);
  const [viewportWidth, setViewportWidth] = useState<number>(510);

  // States for Payment Status Modal
  const [paymentModalStatus, setPaymentModalStatus] = useState<'idle' | 'verifying' | 'success' | 'failed'>('idle');
  const [paymentOrderCode, setPaymentOrderCode] = useState<string | null>(null);
  const [mobileImageModalUrl, setMobileImageModalUrl] = useState<string | null>(null);

  // 🏛️ ROOM CREATION STATE & ROBUST FIRESTORE ERROR HANDLING
  const [isCreatingRoom, setIsCreatingRoom] = useState<boolean>(false);
  const [roomCreationStep, setRoomCreationStep] = useState<string>("");
  const [roomErrorCode, setRoomErrorCode] = useState<string | null>(null);
  const [roomErrorMessage, setRoomErrorMessage] = useState<string | null>(null);

  /**
   * createRoom - Robust Firestore write handler with explicit error capturing & state loading indicators.
   * Captures exact Firestore error codes before triggering the Logs Console.
   */
  const createRoom = async (options: {
    roomCode?: string;
    title: string;
    subject?: string;
    grade?: string;
    type?: "exam" | "class";
    durationMinutes?: number;
    antiCheat?: any;
    questions?: any[];
  }) => {
    const code = options.roomCode?.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "") || `ROOM-${Math.floor(100000 + Math.random() * 900000)}`;
    const collectionName = options.type === "class" ? "online_classes" : "online_exams";

    setIsCreatingRoom(true);
    setRoomCreationStep(`Đang kiểm tra và khởi tạo phòng: ${code}...`);
    setRoomErrorCode(null);
    setRoomErrorMessage(null);

    addLog("info", `[createRoom] Bắt đầu khởi tạo phòng (${options.type || "exam"}): ${code}`, `Tiêu đề: ${options.title}, Thời lượng: ${options.durationMinutes || 45} phút`);

    // Async check Firebase Storage status for diagnostics
    ExamUploadService.testStorageConnection().then((diag) => {
      if (diag.ok) {
        addLog("info", `[StorageDiagnostics] Firebase Storage kết nối tốt`, diag.bucket);
      } else {
        addLog("warn", `[StorageDiagnostics] Firebase Storage lưu ý`, diag.message);
      }
    }).catch(() => {});

    const sessionBody = {
      examCode: code,
      roomCode: code,
      title: options.title,
      subject: options.subject || "Chung",
      grade: options.grade || "Khác",
      durationMinutes: options.durationMinutes || 45,
      antiCheat: options.antiCheat || {
        lockTab: true,
        maxViolations: 3,
        requireFullscreen: true,
        blockCopyPaste: true
      },
      createdAt: new Date().toISOString(),
      secretQuestions: options.questions || [],
      submissions: []
    };

    let roomCreatedOk = false;
    let detectedErrorCode: string | null = null;
    let detectedErrorMsg: string | null = null;

    // 1. Write to Firestore via Client SDK (guarantees cross-device persistence on phieu-hoc-tap)
    try {
      setRoomCreationStep("Đang lưu phòng thi lên Firestore Cloud Database...");
      
      // 🌟 Lưu vào user_data (bộ nhớ mây luôn mở quyền ghi đọc an toàn trên phieuhoctap.online)
      await setDoc(doc(db, "user_data", `exam_${code}`), {
        type: "online_exam",
        examCode: code,
        title: options.title,
        subject: options.subject || "Chung",
        grade: options.grade || "12",
        durationMinutes: options.durationMinutes || 45,
        antiCheat: sessionBody.antiCheat,
        dataJson: JSON.stringify(sessionBody),
        updatedAt: new Date().toISOString()
      });

      await setDoc(doc(db, "user_data", `online_exam_${code}`), {
        type: "online_exam",
        examCode: code,
        title: options.title,
        dataJson: JSON.stringify(sessionBody),
        updatedAt: new Date().toISOString()
      });

      // Lưu song song dạng Assignment để Cổng Làm Bài Tập & Quiz phieuhoctap.online tìm thấy ngay lập tức
      try {
        const assignmentObj: Assignment = {
          id: code,
          teacherId: currentUser?.id || "teacher",
          teacherName: currentUser?.name || "Giáo viên",
          code: code,
          title: options.title,
          subject: options.subject || "Chung",
          grade: options.grade || "12",
          targetClass: "ALL",
          description: `Phòng thi trực tuyến có giám sát, thời gian làm bài ${options.durationMinutes} phút.`,
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          allowLateSubmission: true,
          showSolutionAfterSubmit: true,
          autoGrade: true,
          maxScore: 10,
          type: "quiz",
          status: "active",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          questions: (options.questions || []).map((q: any, qIdx: number) => ({
            id: q.id || `q_${qIdx}`,
            question: q.question,
            type: (q.type === 'true_false' ? 'true_false' : q.type === 'short_answer' ? 'short_answer' : 'multiple_choice') as any,
            options: q.options || [],
            correctAnswer: q.correctAnswer !== undefined ? String(q.correctAnswer) : (q.shortAnswerKey || ''),
            explanation: q.explanation || '',
            points: 10 / Math.max(1, (options.questions || []).length)
          }))
        };
        await AssignmentService.saveAssignment(assignmentObj);
      } catch (asErr) {
        console.warn("Lưu qua AssignmentService phụ:", asErr);
      }

      roomCreatedOk = true;
      addLog("success", `[createRoom] Đã lưu phòng thi lên cơ sở dữ liệu mây!`, `Mã phòng: ${code}`);
    } catch (fsErr: any) {
      addLog("warn", `[createRoom] Cảnh báo lưu dữ liệu mây: ${fsErr?.message || fsErr}`, "Thử lưu qua máy chủ...");
    }

    // 2. Call Server API Backend (for server-side memory & /tmp storage)
    try {
      setRoomCreationStep("Đang đồng bộ phòng thi với máy chủ...");
      const apiRes = await apiFetch("/api/online-exam/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customCode: code,
          title: options.title,
          subject: options.subject,
          grade: options.grade,
          durationMinutes: options.durationMinutes,
          questions: options.questions || [],
          antiCheat: sessionBody.antiCheat
        })
      });

      if (apiRes.ok) {
        roomCreatedOk = true;
        addLog("success", `[createRoom] Đồng bộ máy chủ thành công!`, `Mã phòng: ${code}`);
      }
    } catch (apiErr: any) {
      addLog("warn", `[createRoom] Cảnh báo đồng bộ máy chủ`, apiErr?.message || String(apiErr));
    }

    // 3. Backup to local store
    try {
      localStorage.setItem(`online_exam_${code}`, JSON.stringify(sessionBody));
      addLog("info", `[createRoom] Đã lưu bản sao phòng vào bộ nhớ máy`, `Mã phòng: ${code}`);
    } catch (e) {}

    setIsCreatingRoom(false);

    if (!roomCreatedOk) {
      throw new Error(`[CREATE_ROOM_FAILED]: Khởi tạo phòng thi không thành công. Vui lòng thử lại.`);
    }

    const safeUrls = ExamUploadService.generateSafeExamUrls(code);
    return { success: true, roomCode: code, shareUrl: safeUrls.quizUrl, directExamUrl: safeUrls.eosUrl };
  };

  // 🌟 ĐÃ THÊM: Tự động rà soát tài khoản ngân hàng lúc user thanh toán xong quay lại web (State-based Modal & Toast)
  useEffect(() => {
    const status = searchParams.get('status');
    const code = searchParams.get('code');
    const orderCode = searchParams.get('order') || searchParams.get('orderCode');

    if ((status === 'success' || status === 'PAID' || code === '00') && orderCode) {
      setPaymentOrderCode(orderCode);
      setPaymentModalStatus('verifying');
      
      const verify = async () => {
        try {
          const planFromUrl = (searchParams.get('plan') as ('month' | 'year' | 'lifetime' | null)) || undefined;
          const isPaid = await checkPremiumPaymentStatus(Number(orderCode), planFromUrl);
          if (isPaid) {
            setPaymentModalStatus('success');
          } else {
            setPaymentModalStatus('failed');
          }
        } catch (err) {
          console.error("Lỗi tự động đối soát URL thành công:", err);
          setPaymentModalStatus('failed');
        }
      };
      
      verify();
    }
  }, [searchParams, checkPremiumPaymentStatus]);

  const handleRetryPaymentCheck = async () => {
    if (!paymentOrderCode) return;
    setPaymentModalStatus('verifying');
    try {
      const planFromUrl = (searchParams.get('plan') as ('month' | 'year' | 'lifetime' | null)) || undefined;
      const isPaid = await checkPremiumPaymentStatus(Number(paymentOrderCode), planFromUrl);
      if (isPaid) {
        setPaymentModalStatus('success');
      } else {
        setPaymentModalStatus('failed');
      }
    } catch (err) {
      console.error(err);
      setPaymentModalStatus('failed');
    }
  };

  const handleClosePaymentModal = () => {
    setPaymentModalStatus('idle');
    setPaymentOrderCode(null);
    // Xóa sạch dấu vết param URL không reload
    window.history.replaceState({}, document.title, window.location.pathname);
  };

  useEffect(() => {
    if (!viewportContainerRef.current) return;
    const handleResize = () => {
      if (viewportContainerRef.current) {
        const currentWidth = viewportContainerRef.current.clientWidth;
        setViewportWidth((prev) => {
          // If previous value is default or zero, allow updating instantly
          if (prev === 510 || prev === 0) {
            return currentWidth;
          }
          // Ignore small width changes (<= 24px) likely caused by scrollbar toggles to prevent flickering loops
          if (Math.abs(currentWidth - prev) <= 24) {
            return prev;
          }
          return currentWidth;
        });
      }
    };
    handleResize();
    const observer = new ResizeObserver(() => {
      handleResize();
    });
    observer.observe(viewportContainerRef.current);
    return () => {
      observer.disconnect();
    };
  }, [selectedStudentId]);

  const calculatedScale = useMemo(() => {
    const availableWidth = viewportWidth - 28; // 14px padding * 2
    const fitScale = parseFloat((availableWidth / 510).toFixed(3));
    return Math.min(1.1, Math.max(0.4, fitScale));
  }, [viewportWidth]);

  useEffect(() => {
    setZoomOffset(0);
  }, [selectedStudentId]);

  // ⏰ DỊCH VỤ CHẠY NGẦM RÀ SOÁT LỊCH DẠY CHUỘT REO TRÊN MỌI THIẾT BỊ
  useEffect(() => {
    if (!currentUser) return;
    
    // Lưu các mốc đã thông báo để tránh thông báo lặp lại liên tục trong cùng 1 phút
    const triggeredKeys = new Set<string>();

    const checkReminders = () => {
      const state = useStore.getState();
      const userSchedules = (state.schedules || []).filter(
        (s) => s.teacherId === state.currentUser?.id && s.isReminderActive
      );
      
      if (userSchedules.length === 0) return;

      const now = new Date();
      const jsDay = now.getDay();
      const currentDayOfWeek = jsDay === 0 ? 8 : jsDay + 1;
      
      const currentHour = now.getHours();
      const currentMin = now.getMinutes();
      const todayString = now.toDateString();

      userSchedules.forEach((slot) => {
        if (slot.dayOfWeek !== currentDayOfWeek) return;

        // Phân tách thời gian bắt đầu "HH:MM"
        const [schHour, schMin] = slot.startTime.split(":").map(Number);
        if (isNaN(schHour) || isNaN(schMin)) return;

        // Tính tổng số phút từ đầu ngày
        const currentTotalMinutes = currentHour * 60 + currentMin;
        const startTotalMinutes = schHour * 60 + schMin;
        
        const diffMinutes = startTotalMinutes - currentTotalMinutes;

        // Nếu khớp đúng với thời điểm báo trước
        if (diffMinutes === slot.reminderAheadMinutes) {
          const reminderKey = `${slot.id}-${todayString}-${currentHour}-${currentMin}`;
          if (triggeredKeys.has(reminderKey)) return;
          
          triggeredKeys.add(reminderKey);

          // Phát nhạc chuông báo
          playSyntheticChime();

          // Đẩy Notification trình duyệt nếu được phép
          if ("Notification" in window && Notification.permission === "granted") {
            new Notification(`⏰ Sắp Đến Giờ Dạy Lớp: ${slot.className}!`, {
              body: `Ca dạy của thầy cô sẽ bắt đầu trong ${slot.reminderAheadMinutes} phút nữa (${slot.startTime} - ${slot.endTime}). Chuẩn bị đón học sinh và tài liệu nhé! 🚀`,
              icon: "/favicon.ico"
            });
          } else {
            // Hiển thị alert in-app khẩn cấp nếu chưa bật được Notification trình duyệt
            alert(`⏰ [NHẮC LỊCH DẠY] Ca dạy lớp "${slot.className}" sẽ bắt đầu trong ${slot.reminderAheadMinutes} phút nữa (${slot.startTime} - ${slot.endTime})!`);
          }
        }
      });
    };

    checkReminders();
    const intervalId = setInterval(checkReminders, 30000); // 30 giây rà soát một lần

    return () => clearInterval(intervalId);
  }, [currentUser, schedules]);

  const zoomLevel = useMemo(() => {
    return parseFloat((calculatedScale + zoomOffset).toFixed(3));
  }, [calculatedScale, zoomOffset]);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [activeTab, setActiveTab] = useState<'workspace' | 'school' | 'qr' | 'seating' | 'schedule' | 'dashboard' | 'online' | 'premium' | 'exam' | 'repository' | 'assignment' | 'tutor-match'>('workspace');
  const [showMascot, setShowMascot] = useState<boolean>(() => {
    return localStorage.getItem('show_mascot') !== 'false';
  });

  const toggleMascot = (show: boolean) => {
    setShowMascot(show);
    localStorage.setItem('show_mascot', show ? 'true' : 'false');
  };
  const [isLoading, setIsLoading] = useState(true);
  const [isStudentLoading, setIsStudentLoading] = useState(false);

  useEffect(() => {
    if (selectedStudentId) {
      setIsStudentLoading(true);
      const timer = setTimeout(() => {
        setIsStudentLoading(false);
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setIsStudentLoading(false);
    }
  }, [selectedStudentId]);

  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 450);
    return () => clearTimeout(timer);
  }, [activeTab]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+N to add new student (Workspace tab only)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        if (activeTab === 'workspace') {
          e.preventDefault();
          setEditingStudentId(undefined);
          setAddWithClassName(undefined);
          setIsStudentModalOpen(true);
        }
      }
      // Ctrl+S to save/close ReportModal
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        if (isReportModalOpen) {
          e.preventDefault();
          setIsReportModalOpen(false);
        }
      }
      // Escape to close ReportModal
      else if (e.key === 'Escape') {
        if (isReportModalOpen) {
          setIsReportModalOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeTab, isReportModalOpen]);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  useEffect(() => {
    const handleWindowResize = () => {
      if (window.innerWidth < 1200) {
        setIsSidebarCollapsed(true);
      } else {
        setIsSidebarCollapsed(false);
      }
    };
    handleWindowResize();
    window.addEventListener("resize", handleWindowResize);
    return () => window.removeEventListener("resize", handleWindowResize);
  }, []);

  // Mascot Donate States
  const [isDonateModalOpen, setIsDonateModalOpen] = useState(false);
  const [mascotModalTab, setMascotModalTab] = useState<'donate' | 'premium'>('donate');
  const [isMascotMinimized, setIsMascotMinimized] = useState(true);
  const [copiedText, setCopiedText] = useState<'stk' | 'ten' | 'noidung' | null>(null);

  // PWA Install states
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const triggerPwaInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setDeferredPrompt(null);
      setIsInstallable(false);
    }
  };

  // 🚀 Floating Action Button (FAB) & Quick Action Modals States
  const [isFabOpen, setIsFabOpen] = useState(false);
  const [isCreateDockMenuOpen, setIsCreateDockMenuOpen] = useState(false);
  const createDockMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isCreateDockMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (createDockMenuRef.current && !createDockMenuRef.current.contains(e.target as Node)) {
        setIsCreateDockMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isCreateDockMenuOpen]);

  const [isQuickWorksheetModalOpen, setIsQuickWorksheetModalOpen] = useState(false);
  const [isQuickPaymentModalOpen, setIsQuickPaymentModalOpen] = useState(false);
  const [isCombinedReceiptModalOpen, setIsCombinedReceiptModalOpen] = useState(false);
  const [quickSearchTerm, setQuickSearchTerm] = useState("");
  const [isDownloadingPng, setIsDownloadingPng] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const previewRef = useRef<HTMLDivElement>(null);

  // Filter students belonging to the current teacher (roles support)
  const teacherStudents = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'admin') return students;
    return students.filter((s) => s.teacherId === currentUser.id);
  }, [students, currentUser]);

  const classesList = useMemo(() => {
    return Array.from(new Set(teacherStudents.map(s => s.className).filter(Boolean)));
  }, [teacherStudents]);

  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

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
    
    // Clean up parenthetical details often added by teachers (e.g. "Thầy Minh (Dạy Toán)")
    let cleanName = currentUser.name.replace(/\([^)]*\)/g, "").replace(/\[[^\]]*\]/g, "").trim();
    if (!cleanName) {
      cleanName = currentUser.name.trim();
    }

    // Keep only letters and spaces
    const regex = /[^a-zA-ZĂÂĐÊÔƠƯăâđêôơưÀÁẢẠÃẦẤẨẬẪẰẤẨẬẪÈÉẺẸẼỀẾỂỆỄÌÍỈỊĨÒÓỎỌÕỒỐỔỘỖỜỚỞỢỠÙÚỦỤŨỪỨỬỰỮỲÝỶYỸỳýỷỹ\s]/g;
    const sanitized = cleanName.replace(regex, "");
    const parts = sanitized.split(/\s+/).filter(Boolean);
    
    if (parts.length === 0) return "GV";
    
    // If the name is long or has more than 2 parts, return just 1 clean letter
    if (cleanName.length > 10 || parts.length > 2) {
      const mainPart = parts[parts.length - 1] || parts[0];
      return mainPart[0].toUpperCase();
    }
    
    if (parts.length >= 2) {
      return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    
    return parts[0].slice(0, 1).toUpperCase();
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
    const info = encodeURIComponent('Dong gop Phieu Hoc Tap');
    return `https://img.vietqr.io/image/${bankId}-${premiumAccountNo}-compact2.jpg?accountName=${encodeURIComponent(premiumAccountName)}&addInfo=${info}`;
  };

  const generateCleanCanvas = async (targetElement: HTMLDivElement) => {
    // Chụp chính xác toàn bộ thẻ CertificatePreview (thẻ bao quanh phiếu)
    const rootCard = (previewRef.current || targetElement) as HTMLDivElement;
    return await exportNodeToCanvas(rootCard, "480px");
  };

  const handleShareMobileImage = async (url: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const file = new File([blob], `Phieu_Hoc_Tap_${selectedStudent?.name || "HocSinh"}.png`, { type: "image/png" });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "Phiếu Học Tập",
          text: `Gửi phiếu học tập của học sinh ${selectedStudent?.name || "Học sinh"}`
        });
      } else {
        alert("Trình duyệt này không hỗ trợ nút chia sẻ nhanh. Bạn hãy nhấn giữ trực tiếp vào ảnh ở trên để Lưu/Chia sẻ thủ công nhé!");
      }
    } catch (error) {
      console.error("Lỗi chia sẻ:", error);
      alert("Nút chia sẻ nhanh bị lỗi hoặc bị chặn. Bạn hãy nhấn giữ trực tiếp vào ảnh ở trên để Lưu/Chia sẻ thủ công nhé!");
    }
  };

  const handleDownloadImage = async () => {
    if (isDownloadingPng) return;
    const targetElement = previewRef.current?.querySelector(".print-target") as HTMLDivElement || previewRef.current as HTMLDivElement;

    if (!targetElement) {
      alert("Không tìm thấy phiếu học tập!");
      return;
    }

    try {
      setIsDownloadingPng(true);
      await document.fonts.ready;
      const canvas = await generateCleanCanvas(targetElement);

      const pngUrl = canvas.toDataURL("image/png", 1.0);
      
      canvas.toBlob((blob) => {
        if (blob) {
          saveAs(blob, `Phieu_Hoc_Tap_${selectedStudent?.name || "HocSinh"}.png`);
        } else {
          const link = document.createElement("a");
          link.download = `Phieu_Hoc_Tap_${selectedStudent?.name || "HocSinh"}.png`;
          link.href = pngUrl;
          link.click();
        }
      }, "image/png");
    } catch (error) {
      console.error("Lỗi tiến trình chụp ảnh:", error);
      alert("Không thể dựng ảnh lúc này.");
    } finally {
      setIsDownloadingPng(false);
    }
  };

  const handlePrintPDF = async () => {
    if (isDownloadingPdf) return;
    const targetElement = previewRef.current?.querySelector(".print-target") as HTMLDivElement || previewRef.current as HTMLDivElement;

    if (!targetElement) {
      alert("Không tìm thấy phiếu học tập!");
      return;
    }

    try {
      setIsDownloadingPdf(true);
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
    } finally {
      setIsDownloadingPdf(false);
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

  // ������ Helper functions for FAB Quick Action Modals
  const getStudentDraftTotalFee = (student: Student) => {
    const storeDraft = drafts[student.id] || {};
    const presentDays = storeDraft.attendedDays?.filter((d: any) => !d.isAbsent) || [];
    const tuitionFee = (presentDays.length || 0) * (storeDraft.pricePerSession !== undefined ? storeDraft.pricePerSession : student.pricePerSession);
    const calculatedTotal = tuitionFee + (storeDraft.additionalFees || 0) - (storeDraft.deductions || 0);
    return calculatedTotal;
  };

  const getStudentDraftPaymentStatus = (student: Student) => {
    const storeDraft = drafts[student.id] || {};
    return storeDraft.paymentStatus || "unpaid";
  };

  const toggleStudentDraftPaymentStatus = (student: Student) => {
    if (!currentUser) return;
    const storeDraft = drafts[student.id] || {};
    const currentStatus = storeDraft.paymentStatus || "unpaid";
    const nextStatus = currentStatus === "paid" ? "unpaid" : "paid";
    
    updateDraft(student.id, {
      ...storeDraft,
      id: storeDraft.id || `${student.id}-draft`,
      studentId: student.id,
      studentName: student.name,
      className: student.className,
      paymentStatus: nextStatus,
      teacherId: currentUser.id,
      teacherName: currentUser.name,
      month: storeDraft.month || new Date().getMonth() + 1,
      year: storeDraft.year || new Date().getFullYear(),
    });
  };

  if (!currentUser) return null;

  return (
    <div className="min-h-screen bg-transparent text-slate-800 dark:text-slate-100 flex flex-col lg:flex-row font-sans transition-colors duration-300">
      
      {/* 📱 Mobile Top Header (Apple Glassmorphism) */}
      <header className="lg:hidden apple-glass-nav sticky top-0 z-[48] transition-all h-14 flex items-center justify-between px-3 sm:px-4 w-full shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(true)}
            className="p-2 bg-white/70 dark:bg-slate-800/70 hover:bg-white dark:hover:bg-slate-750 rounded-2xl border border-white/80 dark:border-white/10 text-slate-700 dark:text-slate-200 cursor-pointer active:scale-95 transition-all shadow-xs shrink-0"
            aria-label="Mở menu"
          >
            <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
          
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/logo.png"
              alt="Logo"
              className="h-7 sm:h-8 w-auto object-contain shrink-0 drop-shadow-xs"
              onError={(e) => {
                e.currentTarget.src = "/mascot.png";
              }}
            />
            <span className="text-xs sm:text-sm font-black bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 bg-clip-text text-transparent whitespace-nowrap truncate tracking-tight">
              Phiếu Học Tập
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* 🧪 Demo Lab Dedicated Page Launcher */}
          <button
            type="button"
            onClick={() => navigate("/demo-lab")}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-purple-50/80 dark:bg-purple-950/50 hover:bg-purple-100/90 dark:hover:bg-purple-900/60 border border-purple-200/80 dark:border-purple-800/60 text-purple-700 dark:text-purple-300 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
            title="Mở phòng thực nghiệm & tương tác công nghệ"
          >
            <FlaskConical className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
            <span className="hidden md:inline">Demo Lab</span>
          </button>

          {/* 🔔 Mobile Notification Bell */}
          <button
            type="button"
            onClick={() => {
              setProfileModalTab("notifications");
              setIsProfileModalOpen(true);
            }}
            className="p-2 bg-white/70 dark:bg-slate-800/70 hover:bg-white dark:hover:bg-slate-750 rounded-2xl border border-white/80 dark:border-white/10 text-slate-700 dark:text-slate-200 cursor-pointer relative shrink-0 shadow-xs active:scale-95 transition-all"
            title="Thông báo hệ thống"
          >
            <Bell className="w-4 h-4 text-indigo-500" />
            {adminNotifications && adminNotifications.filter(n => !n.isRead).length > 0 && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-500 border-2 border-white dark:border-slate-900 rounded-full animate-bounce shadow-xs" />
            )}
          </button>

          <button
            onClick={() => {
              setProfileModalTab("profile");
              setIsProfileModalOpen(true);
            }}
            className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-500 text-white flex items-center justify-center font-bold text-xs shadow-xs overflow-hidden border border-white/40 dark:border-white/20 shrink-0 cursor-pointer active:scale-95 transition-all"
          >
            {currentUser.avatarUrl ? (
              <img src={currentUser.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              initials
            )}
          </button>
        </div>
      </header>

      {/* 🗺️ Left Sidebar Navigation Collapsible (Apple Glassmorphism) */}
      <aside
        id="tour-step-sidebar-navigation"
        className={`fixed inset-y-0 left-0 z-50 flex flex-col apple-glass border-r border-white/60 dark:border-white/10 transition-all duration-300 shadow-[4px_0_30px_rgba(0,0,0,0.04)] lg:shadow-none ${
          isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } ${
          isSidebarCollapsed ? "lg:w-[76px]" : "lg:w-72"
        } w-72 h-full shrink-0`}
      >
        <div className="p-3 sm:p-4 flex flex-row items-center justify-between border-b border-slate-150/60 dark:border-slate-800/60 shrink-0 h-16 sm:h-20 transition-all duration-300 relative">
          <div className={`flex items-center transition-all duration-300 overflow-hidden ${
            isSidebarCollapsed && !isMobileSidebarOpen ? "justify-center w-full" : "gap-2.5 min-w-0"
          }`}>
            <div className="p-1 bg-indigo-50/50 dark:bg-slate-850/80 rounded-xl border border-slate-200/20 dark:border-slate-800 shrink-0">
              <img
                src="/logo.png"
                alt="Logo"
                className="h-8 sm:h-10 w-auto object-contain"
                onError={(e) => {
                  e.currentTarget.src = "/mascot.png";
                }}
              />
            </div>
            
            <div className={`flex flex-col transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap ${
              isSidebarCollapsed && !isMobileSidebarOpen
                ? "opacity-0 max-w-0"
                : "opacity-100 max-w-[180px] ml-1.5"
            }`}>
              <span className="text-base font-black tracking-tight bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-600 bg-clip-text text-transparent">
                Phiếu Học Tập
              </span>
              <span className="text-[9px] font-black tracking-widest text-slate-400 dark:text-slate-500 uppercase leading-none">
                Bản Giáo Viên
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="hidden lg:flex items-center justify-center w-6 h-6 rounded-full bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-850 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-350 transition-all border border-slate-200 dark:border-slate-800 cursor-pointer absolute -right-3 top-1/2 -translate-y-1/2 z-55 shadow-md hover:scale-110 active:scale-95"
            title={isSidebarCollapsed ? "Mở rộng menu" : "Thu gọn menu"}
          >
            {isSidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(false)}
            className="lg:hidden flex items-center justify-center p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-slate-650 dark:text-slate-500 dark:hover:text-slate-300 cursor-pointer shrink-0 ml-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 px-2.5 py-2.5 space-y-3 overflow-y-auto scrollbar-none">
          
          {/* Group 1: GIẢNG DẠY */}
          <div>
            <div className={`px-2 pb-1.5 transition-all duration-200 ${
              isSidebarCollapsed && !isMobileSidebarOpen ? "hidden" : "block"
            }`}>
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Giảng Dạy & Lớp Học
              </span>
            </div>
            <div className="space-y-1">
              {/* Workspace Tab */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('workspace');
                  setIsMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer ${
                  activeTab === 'workspace'
                    ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/30 active:scale-98"
                    : "hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300"
                } ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "justify-center p-2.5 gap-0"
                    : "px-3 py-2 gap-2.5"
                }`}
                title="Cấu Hình Lớp & In Phiếu"
              >
                <Calendar className="w-4 h-4 shrink-0" />
                <span className={`truncate transition-all duration-200 ease-in-out overflow-hidden whitespace-nowrap ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "opacity-0 max-w-0"
                    : "opacity-100 max-w-[200px]"
                }`}>
                  Cấu Hình Lớp & In Phiếu
                </span>
              </button>

              {/* School Tab */}
              <button
                id="school-tab-trigger"
                type="button"
                onClick={() => {
                  setActiveTab('school');
                  setIsMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer relative ${
                  activeTab === 'school'
                    ? "bg-blue-600 text-white shadow-sm shadow-blue-600/30 active:scale-98"
                    : "hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300"
                } ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "justify-center p-2.5 gap-0"
                    : "pl-3 pr-6 py-2 gap-2.5"
                }`}
                title="Giảng Dạy Trường Học: Sổ điểm TT22/27, Giáo án 5512, Sổ đầu bài"
              >
                <School className={`w-4 h-4 shrink-0 ${activeTab === 'school' ? 'text-white' : 'text-blue-500'}`} />
                <span className={`truncate transition-all duration-200 ease-in-out overflow-hidden whitespace-nowrap ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "opacity-0 max-w-0"
                    : "opacity-100 max-w-[200px]"
                }`}>
                  Giảng Dạy Ở Trường
                </span>
                <span className={`absolute ${
                  isSidebarCollapsed && !isMobileSidebarOpen 
                    ? "top-1.5 right-1.5" 
                    : "top-1/2 -translate-y-1/2 right-2.5"
                } flex h-2 w-2`}>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500 animate-pulse"></span>
                </span>
              </button>

              {/* Online Class Tab with Google Meet Integration */}
              <button
                id="online-tab-trigger"
                type="button"
                onClick={() => {
                  setActiveTab('online');
                  setIsMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer relative ${
                  activeTab === 'online'
                    ? "bg-gradient-to-r from-sky-600 to-indigo-600 text-white shadow-md shadow-sky-600/25 active:scale-98"
                    : "hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300"
                } ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "justify-center p-2.5 gap-0"
                    : "pl-3 pr-4 py-2 gap-2.5"
                }`}
                title="Quản lý Lớp học trực tuyến & Tích hợp Google Meet"
              >
                <div className="relative shrink-0 flex items-center justify-center">
                  <Video className="w-4 h-4" />
                </div>
                <div className={`flex items-center gap-1.5 truncate transition-all duration-200 ease-in-out overflow-hidden whitespace-nowrap ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "opacity-0 max-w-0"
                    : "opacity-100 max-w-[200px]"
                }`}>
                  <span>Lớp Học Online</span>
                  <span className={`text-[9px] px-1.5 py-0.2 rounded-md font-black tracking-tight ${
                    activeTab === 'online'
                      ? "bg-white/20 text-white"
                      : "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40"
                  }`}>
                    Meet
                  </span>
                </div>
                <span className={`absolute ${
                  isSidebarCollapsed && !isMobileSidebarOpen 
                    ? "top-1.5 right-1.5" 
                    : "top-1/2 -translate-y-1/2 right-2"
                } flex h-2 w-2`}>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 animate-pulse"></span>
                </span>
              </button>
            </div>
          </div>

          <div className="h-px bg-slate-200/60 dark:bg-slate-800/80 my-1" />

          {/* Group 2: CÔNG CỤ HOẠT ĐỘNG */}
          <div>
            <div className={`px-2 pb-1.5 transition-all duration-200 ${
              isSidebarCollapsed && !isMobileSidebarOpen ? "hidden" : "block"
            }`}>
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Công Cụ & Lịch Dạy
              </span>
            </div>
            <div className="space-y-1">
              {/* Repository Tab */}
              <button
                id="repository-tab-trigger"
                type="button"
                onClick={() => {
                  setActiveTab('repository');
                  setIsMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer relative ${
                  activeTab === 'repository'
                    ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/30 active:scale-98"
                    : "hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300"
                } ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "justify-center p-2.5 gap-0"
                    : "pl-3 pr-6 py-2 gap-2.5"
                }`}
                title="Kho Lưu Trữ Đề Thi & Giáo Án Thông Minh"
              >
                <FolderArchive className={`w-4 h-4 shrink-0 ${activeTab === 'repository' ? 'text-white' : 'text-emerald-500'}`} />
                <span className={`truncate transition-all duration-200 ease-in-out overflow-hidden whitespace-nowrap ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "opacity-0 max-w-0"
                    : "opacity-100 max-w-[200px]"
                }`}>
                  Kho Đề & Học Liệu
                </span>
                <span className={`absolute ${
                  isSidebarCollapsed && !isMobileSidebarOpen 
                    ? "top-1.5 right-1.5" 
                    : "top-1/2 -translate-y-1/2 right-2.5"
                } flex h-2 w-2`}>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400 animate-pulse"></span>
                </span>
              </button>

              {/* Exam Builder Tab */}
              <button
                id="exam-tab-trigger"
                type="button"
                onClick={() => {
                  setActiveTab('exam');
                  setIsMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer relative ${
                  activeTab === 'exam'
                    ? "bg-purple-600 text-white shadow-sm shadow-purple-600/30 active:scale-98"
                    : "hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300"
                } ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "justify-center p-2.5 gap-0"
                    : "pl-3 pr-6 py-2 gap-2.5"
                }`}
                title="Soạn Đề & Trộn Đề Thi AI Siêu Tốc"
              >
                <Sparkles className={`w-4 h-4 shrink-0 ${activeTab === 'exam' ? 'text-amber-300' : 'text-purple-500'}`} />
                <span className={`truncate transition-all duration-200 ease-in-out overflow-hidden whitespace-nowrap ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "opacity-0 max-w-0"
                    : "opacity-100 max-w-[200px]"
                }`}>
                  Soạn & Trộn Đề AI
                </span>
                <span className={`absolute ${
                  isSidebarCollapsed && !isMobileSidebarOpen 
                    ? "top-1.5 right-1.5" 
                    : "top-1/2 -translate-y-1/2 right-2.5"
                } flex h-2 w-2`}>
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500"></span>
                </span>
              </button>

              {/* Assignment & Homework Tab (GIAO & CHẤM BÀI TẬP) */}
              <button
                id="assignment-tab-trigger"
                type="button"
                onClick={() => {
                  setActiveTab('assignment');
                  setIsMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer relative ${
                  activeTab === 'assignment'
                    ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/30 active:scale-98"
                    : "hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300"
                } ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "justify-center p-2.5 gap-0"
                    : "pl-3 pr-6 py-2 gap-2.5"
                }`}
                title="Giao bài tập & Học sinh làm bài online"
              >
                <FileCheck className={`w-4 h-4 shrink-0 ${activeTab === 'assignment' ? 'text-white' : 'text-indigo-500'}`} />
                <span className={`truncate transition-all duration-200 ease-in-out overflow-hidden whitespace-nowrap ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "opacity-0 max-w-0"
                    : "opacity-100 max-w-[200px]"
                }`}>
                  Giao & Chấm Bài Tập
                </span>
                <span className={`absolute ${
                  isSidebarCollapsed && !isMobileSidebarOpen 
                    ? "top-1.5 right-1.5" 
                    : "top-1/2 -translate-y-1/2 right-2.5"
                } flex h-2 w-2`}>
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
                </span>
              </button>

              {/* Schedule Tab */}
              <button
                id="schedule-tab-trigger"
                type="button"
                onClick={() => {
                  setActiveTab('schedule');
                  setIsMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer relative ${
                  activeTab === 'schedule'
                    ? "bg-amber-600 text-white shadow-sm shadow-amber-600/30 active:scale-98"
                    : "hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300"
                } ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "justify-center p-2.5 gap-0"
                    : "pl-3 pr-6 py-2 gap-2.5"
                }`}
                title="Lên lịch dạy & chuông nhắc nhở"
              >
                <Clock className="w-4 h-4 shrink-0" />
                <span className={`truncate transition-all duration-200 ease-in-out overflow-hidden whitespace-nowrap ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "opacity-0 max-w-0"
                    : "opacity-100 max-w-[200px]"
                }`}>
                  Thời Khóa Biểu
                </span>
                <span className={`absolute ${
                  isSidebarCollapsed && !isMobileSidebarOpen 
                    ? "top-1.5 right-1.5" 
                    : "top-1/2 -translate-y-1/2 right-2.5"
                } flex h-2 w-2`}>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500 animate-pulse"></span>
                </span>
              </button>

              {/* QR Scanner Tab */}
              <button
                id="qr-scanner-tab-trigger"
                type="button"
                onClick={() => {
                  setActiveTab('qr');
                  setIsMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer relative ${
                  activeTab === 'qr'
                    ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/30 active:scale-98"
                    : "hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300"
                } ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "justify-center p-2.5 gap-0"
                    : "pl-3 pr-6 py-2 gap-2.5"
                }`}
                title="Bàn Điểm Danh Học Viên QR"
              >
                <QrCode className="w-4 h-4 shrink-0" />
                <span className={`truncate transition-all duration-200 ease-in-out overflow-hidden whitespace-nowrap ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "opacity-0 max-w-0"
                    : "opacity-100 max-w-[200px]"
                }`}>
                  Bàn Điểm Danh QR
                </span>
                
                {!isUserPremium(currentUser) && (
                  <span className={`absolute ${
                    isSidebarCollapsed && !isMobileSidebarOpen 
                      ? "top-1.5 right-1.5" 
                      : "top-1/2 -translate-y-1/2 right-2.5"
                  } flex items-center shrink-0`}>
                    <Lock className="w-3.5 h-3.5 text-amber-500 fill-amber-500/10" strokeWidth={2.5} />
                  </span>
                )}
              </button>

              {/* Seating Layout Tab (Sơ Đồ Bàn Học) - PUBLISHED */}
              <button
                id="seating-tab-trigger"
                type="button"
                onClick={() => {
                  setActiveTab('seating');
                  setIsMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer relative ${
                  activeTab === 'seating'
                    ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/30 active:scale-98"
                    : "hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300"
                } ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "justify-center p-2.5 gap-0"
                    : "px-3 py-2 gap-2.5"
                }`}
                title="Sơ Đồ Bàn Học & Điểm Danh Trực Quan"
              >
                <LayoutGrid className={`w-4 h-4 shrink-0 transition-colors ${
                  activeTab === 'seating' ? 'text-white' : 'text-indigo-500'
                }`} />
                <span className={`truncate transition-all duration-200 ease-in-out overflow-hidden whitespace-nowrap flex items-center gap-1.5 ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "opacity-0 max-w-0"
                    : "opacity-100 max-w-[200px]"
                }`}>
                  <span>Sơ Đồ Bàn Học</span>
                  <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                    Mới
                  </span>
                </span>
              </button>

              {/* Tutor & Class Matching Tab (Kết Nối Lớp & Gia Sư - Đã chính thức mở) */}
              <button
                id="tutor-matching-tab-trigger"
                type="button"
                onClick={() => {
                  setActiveTab('tutor-match');
                  setIsMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer relative ${
                  activeTab === 'tutor-match'
                    ? "bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white shadow-md shadow-indigo-500/30 ring-2 ring-indigo-400/50 active:scale-98"
                    : "bg-gradient-to-r from-indigo-50/90 via-purple-50/60 to-pink-50/40 dark:from-indigo-950/50 dark:via-purple-950/40 dark:to-pink-950/30 text-indigo-900 dark:text-indigo-200 border border-indigo-400/70 dark:border-indigo-500/60 shadow-xs shadow-indigo-500/15 ring-1 ring-indigo-500/30 hover:border-indigo-500 hover:ring-2 hover:ring-indigo-500/40 hover:shadow-indigo-500/25"
                } ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "justify-center p-2.5 gap-0"
                    : "pl-3 pr-6 py-2 gap-2.5"
                }`}
                title="Tìm Lớp & Kết Nối Gia Sư - Nhận lớp & Đăng tin tìm gia sư"
              >
                <GraduationCap className={`w-4 h-4 shrink-0 ${activeTab === 'tutor-match' ? 'text-white' : 'text-indigo-600 dark:text-indigo-400'}`} />
                <span className={`truncate transition-all duration-200 ease-in-out overflow-hidden whitespace-nowrap flex items-center gap-1.5 ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "opacity-0 max-w-0"
                    : "opacity-100 max-w-[200px]"
                }`}>
                  <span>Tìm Lớp & Gia Sư</span>
                  <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full flex items-center gap-0.5 shadow-2xs ${
                    activeTab === 'tutor-match'
                      ? "bg-white/20 text-white border border-white/30"
                      : "bg-gradient-to-r from-rose-500 to-pink-500 text-white border border-rose-400/40 animate-pulse"
                  }`}>
                    <Sparkles className="w-2.5 h-2.5" />
                    MỚI
                  </span>
                </span>
                <span className={`absolute ${
                  isSidebarCollapsed && !isMobileSidebarOpen 
                    ? "top-1.5 right-1.5" 
                    : "top-1/2 -translate-y-1/2 right-2.5"
                } flex h-2 w-2`}>
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
                </span>
              </button>
            </div>
          </div>

          <div className="h-px bg-slate-200/60 dark:bg-slate-800/80 my-1" />

          {/* Group 3: THỐNG KÊ & TÀI KHOẢN */}
          <div>
            <div className={`px-2 pb-1.5 transition-all duration-200 ${
              isSidebarCollapsed && !isMobileSidebarOpen ? "hidden" : "block"
            }`}>
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Thống Kê & Gói Cước
              </span>
            </div>
            <div className="space-y-1">
              {/* Dashboard Tab */}
              <button
                id="dashboard-tab-trigger"
                type="button"
                onClick={() => {
                  setActiveTab('dashboard');
                  setIsMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer relative ${
                  activeTab === 'dashboard'
                    ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/30 active:scale-98"
                    : "hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300"
                } ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "justify-center p-2.5 gap-0"
                    : "px-3 py-2 gap-2.5"
                }`}
                title="Thống kê học phí & doanh thu"
              >
                <TrendingUp className="w-4 h-4 shrink-0" />
                <span className={`truncate transition-all duration-200 ease-in-out overflow-hidden whitespace-nowrap ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "opacity-0 max-w-0"
                    : "opacity-100 max-w-[200px]"
                }`}>
                  Thống Kê Học Phí
                </span>
              </button>

              {/* Premium Tab */}
              <button
                id="premium-tab-trigger"
                type="button"
                onClick={() => {
                  setActiveTab('premium');
                  setIsMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer relative ${
                  activeTab === 'premium'
                    ? "bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/30 active:scale-98"
                    : "hover:bg-amber-500/10 hover:text-amber-700 dark:hover:bg-amber-950/20 text-slate-700 dark:text-slate-300"
                } ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "justify-center p-2.5 gap-0"
                    : "pl-3 pr-6 py-2 gap-2.5"
                }`}
                title="Đăng ký & Quản lý Gói VIP"
              >
                <Crown className={`w-4 h-4 shrink-0 ${activeTab === 'premium' ? 'fill-slate-950 text-slate-950' : 'text-amber-500 fill-amber-500/10'}`} />
                <span className={`truncate transition-all duration-200 ease-in-out overflow-hidden whitespace-nowrap ${
                  isSidebarCollapsed && !isMobileSidebarOpen
                    ? "opacity-0 max-w-0"
                    : "opacity-100 max-w-[200px]"
                }`}>
                  Đăng Ký Gói VIP
                </span>
                {activeTab !== 'premium' && (
                  <span className={`absolute ${
                    isSidebarCollapsed && !isMobileSidebarOpen 
                      ? "top-1.5 right-1.5" 
                      : "top-1/2 -translate-y-1/2 right-2.5"
                  } flex h-2 w-2`}>
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                  </span>
                )}
              </button>
            </div>
          </div>

          <div className="h-px bg-slate-200/60 dark:bg-slate-800/80 my-1" />

          {/* Quick links at bottom */}
          <div className="space-y-1 pt-0.5">
            <button
              type="button"
              onClick={() => toggleMascot(!showMascot)}
              className={`w-full flex items-center rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer ${
                showMascot 
                  ? "text-amber-600 dark:text-amber-400 hover:bg-amber-50/60 dark:hover:bg-amber-950/30"
                  : "text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80"
              } ${
                isSidebarCollapsed && !isMobileSidebarOpen
                  ? "justify-center p-2.5 gap-0"
                  : "px-3 py-2 gap-2.5"
              }`}
              title={showMascot ? "Tắt trợ lý Mascot nổi" : "Bật trợ lý Mascot nổi"}
            >
              {showMascot ? (
                <Bot className="w-4 h-4 shrink-0 text-amber-500" />
              ) : (
                <EyeOff className="w-4 h-4 shrink-0 text-slate-400" />
              )}
              <span className={`truncate text-xs font-bold transition-all duration-200 ease-in-out overflow-hidden whitespace-nowrap ${
                isSidebarCollapsed && !isMobileSidebarOpen
                  ? "opacity-0 max-w-0"
                  : "opacity-100 max-w-[200px]"
              }`}>
                {showMascot ? "Mascot Trợ Lý: Đang Bật" : "Mascot Trợ Lý: Đã Tắt"}
              </span>
            </button>

            <a
              href="https://www.facebook.com/phieuhoctaponline"
              target="_blank"
              rel="noopener noreferrer"
              className={`w-full flex items-center rounded-xl text-xs font-bold transition-all duration-200 hover:bg-sky-50/60 dark:hover:bg-sky-950/20 text-sky-700 dark:text-sky-400 ${
                isSidebarCollapsed && !isMobileSidebarOpen 
                  ? "justify-center p-2.5 gap-0 bg-transparent hover:bg-sky-50/20" 
                  : "px-3 py-2 gap-2.5"
              }`}
              title="Liên hệ trang Fanpage Facebook hỗ trợ"
            >
              <MessageSquare className="w-4 h-4 shrink-0 text-sky-500" />
              <div className={`flex flex-col items-start min-w-0 transition-all duration-200 ease-in-out overflow-hidden whitespace-nowrap ${
                isSidebarCollapsed && !isMobileSidebarOpen
                  ? "opacity-0 max-w-0"
                  : "opacity-100 max-w-[170px]"
              }`}>
                <span className="truncate text-slate-700 dark:text-slate-300 leading-tight">Liên hệ hỗ trợ</span>
                <span className="text-[10px] text-sky-550 dark:text-sky-450 leading-none mt-0.5 truncate font-semibold">Fanpage Facebook</span>
              </div>
            </a>
          </div>

          <div 
            onClick={() => setIsProfileModalOpen(true)}
            className={`w-full flex items-center rounded-2xl text-left cursor-pointer transition-all duration-300 active:scale-98 overflow-hidden apple-card shadow-xs ${
              isUserPremium(currentUser)
                ? "hover:bg-amber-500/10 dark:hover:bg-amber-950/20 border border-amber-300/60 dark:border-amber-500/30"
                : "hover:bg-white/90 dark:hover:bg-slate-800/80"
            } ${
              isSidebarCollapsed && !isMobileSidebarOpen ? "justify-center p-1.5 gap-0" : "p-2 gap-2.5"
            }`}
            title="Sửa thông tin tài khoản & QR ngân hàng"
          >
            <div className={`w-8 sm:w-9 h-8 sm:h-9 rounded-xl text-white flex items-center justify-center font-bold text-xs sm:text-sm shrink-0 overflow-hidden ${
              isUserPremium(currentUser)
                ? "bg-gradient-to-tr from-amber-500 to-yellow-400 border border-amber-300 shadow-sm ring-2 ring-amber-400/50"
                : "bg-gradient-to-tr from-indigo-500 to-violet-500 border border-white/40 shadow-sm"
            }`}>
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
                <span className={`text-xs font-black truncate ${
                  isUserPremium(currentUser)
                    ? "text-amber-600 dark:text-amber-400 font-black drop-shadow-[0_1px_4px_rgba(245,158,11,0.2)]"
                    : "text-slate-800 dark:text-slate-100"
                }`}>
                  {currentUser.name}
                </span>
                {isUserPremium(currentUser) ? (
                  <span className="inline-flex items-center px-1.5 py-0.5 bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 text-[8px] font-extrabold rounded-full uppercase tracking-wider shrink-0 scale-90 origin-left border border-amber-300 shadow-sm shadow-amber-500/20">
                    PRO
                  </span>
                ) : (
                  <span className="inline-flex items-center px-1 py-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200/50 dark:border-slate-700/50 text-slate-500 dark:text-slate-400 text-[8px] font-black rounded uppercase tracking-wider shrink-0 scale-90 origin-left">
                    THƯỜNG
                  </span>
                )}
              </div>
              <span className={`text-[9px] font-bold uppercase tracking-wide truncate block ${
                isUserPremium(currentUser)
                  ? "text-amber-500/90 dark:text-amber-400/90"
                  : "text-indigo-500 dark:text-indigo-400"
              }`}>
                Cấu Hình Thông Tin & QR
              </span>
            </div>
          </div>

          <div className="h-px bg-slate-150/40 dark:bg-slate-800/40 my-2 transition-all duration-300" />
          <button
            type="button"
            onClick={toggleTheme}
            className={`w-full flex items-center rounded-2xl text-sm font-black transition-all duration-300 cursor-pointer text-slate-600 dark:text-slate-350 hover:bg-white/80 dark:hover:bg-slate-800/80 border border-transparent hover:border-white/60 dark:hover:border-white/10 hover:shadow-xs active:scale-98 ${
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

      {isMobileSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs z-[49] lg:hidden animate-in fade-in duration-200"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      <div className={`flex-1 flex flex-col min-w-0 transition-all duration-300 pb-[calc(6.5rem+env(safe-area-inset-bottom,0px))] lg:pb-[calc(6.5rem+env(safe-area-inset-bottom,0px))] ${
        isSidebarCollapsed ? "lg:pl-[76px]" : "lg:pl-72"
      }`}>

        {/* Top Frosted Glass Header */}
        <header className="hidden lg:flex sticky top-0 z-40 apple-glass-nav px-6 py-2.5 items-center justify-between transition-all">
          <div className="flex items-center gap-3">
            {/* Active Tab Title */}
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-indigo-50/80 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold text-xs border border-indigo-200/60 dark:border-indigo-800/60 shadow-2xs">
                {activeTab === 'workspace' ? 'Cấu Hình Lớp & In Phiếu' :
                 activeTab === 'school' ? 'Quản Lý Giảng Dạy & Điểm Danh' :
                 activeTab === 'qr' ? 'Điểm Danh QR Siêu Tốc' :
                 activeTab === 'seating' ? 'Sơ Đồ Lớp Học & Chỗ Ngồi' :
                 activeTab === 'schedule' ? 'Thời Khóa Biểu & Lịch Dạy' :
                 activeTab === 'repository' ? 'Kho Đề & Học Liệu' :
                 activeTab === 'exam' ? 'Soạn Đề & Chấm Bài Tự Động' :
                 activeTab === 'assignment' ? 'Giao Bài Tập & Thu Bài' :
                 activeTab === 'online' ? 'Lớp Học Trực Tuyến' :
                 activeTab === 'dashboard' ? 'Báo Cáo & Thống Kê' :
                 activeTab === 'premium' ? 'Gói Nâng Cấp Pro / VIP' :
                 activeTab === 'tutor-match' ? 'Kết Nối Gia Sư' : 'Không gian làm việc'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Notification Bell */}
            <button
              type="button"
              onClick={() => {
                setProfileModalTab("notifications");
                setIsProfileModalOpen(true);
              }}
              className="apple-btn-glass p-2 relative cursor-pointer"
              title="Thông báo hệ thống"
            >
              <Bell className="w-4 h-4 text-indigo-500" />
              {adminNotifications && adminNotifications.filter(n => !n.isRead).length > 0 && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-500 border-2 border-white dark:border-slate-900 rounded-full animate-bounce" />
              )}
            </button>

            <ThemeSeasonSwitcher />

            {/* Teacher Profile Pill */}
            <button
              type="button"
              onClick={() => {
                setProfileModalTab("profile");
                setIsProfileModalOpen(true);
              }}
              className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/70 dark:bg-slate-800/70 border border-white/80 dark:border-white/10 hover:bg-white dark:hover:bg-slate-750 transition-all cursor-pointer shadow-2xs active:scale-95"
            >
              <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-indigo-500 to-violet-500 text-white flex items-center justify-center font-bold text-[10px] overflow-hidden">
                {currentUser.avatarUrl ? (
                  <img src={currentUser.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  initials
                )}
              </div>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 max-w-[120px] truncate">
                {currentUser.name}
              </span>
            </button>
          </div>
        </header>

      <AnimatePresence mode="wait">
        {isLoading ? (
          <motion.main
            key="teacher-skeleton"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-4 md:p-6 lg:p-8 space-y-6 animate-pulse"
          >
            {/* Action panel header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
              <div className="space-y-2">
                <div className="h-7 w-56 bg-slate-200 dark:bg-slate-800 rounded-lg" />
                <div className="h-4 w-80 bg-slate-150 dark:bg-slate-850 rounded-lg" />
              </div>
              <div className="flex items-center gap-3">
                <div className="h-10 w-24 bg-slate-200 dark:bg-slate-800 rounded-xl" />
                <div className="h-10 w-32 bg-slate-200 dark:bg-slate-800 rounded-xl" />
              </div>
            </div>

            {/* Content grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Main List Panel */}
              <div className="lg:col-span-7 space-y-4">
                <div className="p-4 sm:p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="h-5 w-40 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-8 w-24 bg-slate-150 dark:bg-slate-850 rounded-lg" />
                  </div>
                  <div className="space-y-3">
                    {[1, 2, 3, 4].map((idx) => (
                      <div key={idx} className="p-3 sm:p-4 bg-slate-50 dark:bg-slate-950/40 rounded-xl flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-slate-200 dark:bg-slate-800" />
                          <div className="space-y-2">
                            <div className="h-4 w-32 bg-slate-200 dark:bg-slate-800 rounded" />
                            <div className="h-3 w-48 bg-slate-150 dark:bg-slate-850 rounded" />
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <div className="w-7 h-7 rounded bg-slate-200 dark:bg-slate-800" />
                          <div className="w-7 h-7 rounded bg-slate-200 dark:bg-slate-800" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Detail Panel */}
              <div className="lg:col-span-5 p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl space-y-6">
                <div className="flex items-center gap-4 border-b border-slate-100 dark:border-slate-800/70 pb-4">
                  <div className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-800" />
                  <div className="space-y-2">
                    <div className="h-5 w-36 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-3.5 w-24 bg-slate-150 dark:bg-slate-850 rounded" />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="h-4 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-slate-50 dark:bg-slate-950/40 rounded-xl space-y-2">
                      <div className="h-3 w-16 bg-slate-150 dark:bg-slate-850 rounded" />
                      <div className="h-5 w-12 bg-slate-200 dark:bg-slate-800 rounded" />
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-950/40 rounded-xl space-y-2">
                      <div className="h-3 w-16 bg-slate-150 dark:bg-slate-850 rounded" />
                      <div className="h-5 w-12 bg-slate-200 dark:bg-slate-800 rounded" />
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <div className="h-4 w-32 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-20 w-full bg-slate-50 dark:bg-slate-950/40 rounded-xl" />
                </div>

                <div className="pt-2">
                  <div className="h-10 w-full bg-indigo-100 dark:bg-indigo-950/40 rounded-xl" />
                </div>
              </div>
            </div>
          </motion.main>
        ) : activeTab === 'school' ? (
          <motion.main
            key="school-tab-content"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-4 md:p-6 lg:p-8"
          >
            <SchoolTeachingTab />
          </motion.main>
        ) : activeTab === 'qr' ? (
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
        ) : activeTab === 'seating' ? (
          <motion.main
            key="seating-tab-content"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-4 md:p-6 lg:p-8"
          >
            <SeatingLayoutTab
              students={teacherStudents}
              onOpenDraft={(studentId) => {
                setSelectedStudentId(studentId);
                setActiveTab('workspace');
              }}
            />
          </motion.main>
        ) : activeTab === 'schedule' ? (
          <motion.main
            key="schedule-tab-content"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-4 md:p-6 lg:p-8"
          >
            <ScheduleTab />
          </motion.main>
        ) : activeTab === 'repository' ? (
          <motion.main
            key="repository-tab-content"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-4 md:p-6 lg:p-8"
          >
            <TeacherRepositoryTab 
              onNavigateToExamBuilder={(initialContent, title) => {
                setActiveTab('exam');
              }}
            />
          </motion.main>
        ) : activeTab === 'exam' ? (
          <motion.main
            key="exam-tab-content"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-4 md:p-6 lg:p-8"
          >
            <ExamBuilderTab createRoom={createRoom} />
          </motion.main>
        ) : activeTab === 'assignment' ? (
          <motion.main
            key="assignment-tab-content"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-4 md:p-6 lg:p-8"
          >
            <AssignmentManagerTab />
          </motion.main>
        ) : activeTab === 'online' ? (
          <motion.main
            key="online-tab-content"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-4 md:p-6 lg:p-8"
          >
            <OnlineClassTab />
          </motion.main>
        ) : activeTab === 'dashboard' ? (
          <motion.main
            key="dashboard-tab-content"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-4 md:p-6 lg:p-8"
          >
            <DashboardTab onSwitchToPremiumTab={() => setActiveTab('premium')} />
          </motion.main>
        ) : activeTab === 'premium' ? (
          <motion.main
            key="premium-tab-content"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-4 md:p-6 lg:p-8"
          >
            <PremiumTab />
          </motion.main>
        ) : activeTab === 'tutor-match' ? (
          <motion.main
            key="tutor-match-tab-content"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-4 md:p-6 lg:p-8"
          >
            <TutorMatchingTab />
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
            
          <div className={`lg:col-span-7 min-w-0 flex flex-col gap-4 ${selectedStudentId ? "hidden lg:flex" : "flex"}`}>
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

        <div className={`lg:col-span-5 self-start h-fit min-w-0 apple-card p-3 sm:p-5 space-y-3 relative lg:sticky lg:top-[68px] z-10 ${selectedStudentId ? "block" : "hidden lg:block"}`}>
          
          {/* Preview Panel Titlebar */}
          <div className="flex items-center justify-between pb-2 border-b border-slate-150/60 dark:border-white/10">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 tracking-wide flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-indigo-500" />
                Xem Trước & Đánh Giá Phiếu
              </span>
            </div>
            <span className="apple-badge bg-indigo-50/80 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200/50 dark:border-indigo-800/50">
              Live Preview
            </span>
          </div>

          <AnimatePresence mode="wait">
            {selectedStudentId && localDraft ? (
              <motion.div
                key="student-selected"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="space-y-3"
              >
                
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5 min-w-0 flex-wrap sm:flex-nowrap">
                  <div className="flex items-center gap-2 min-w-0 flex-1 max-w-full">
                    <button
                      type="button"
                      onClick={() => setSelectedStudentId(undefined)}
                      className="lg:hidden apple-btn-glass py-1 px-2.5 text-[11px] gap-1 shrink-0 cursor-pointer"
                      title="Quay lại danh sách"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Quay lại</span>
                    </button>

                    <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 shrink-0 hidden sm:inline">
                        Học sinh:
                      </span>
                      <div className="inline-flex items-center px-2 py-0.5 bg-indigo-50/90 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 rounded-lg font-extrabold text-xs border border-indigo-100/30 dark:border-indigo-900/40 shadow-xs min-w-0 max-w-full truncate">
                        <span className="truncate font-black">{selectedStudent?.name}</span>
                        {selectedStudent?.className && (
                          <span className="text-[10px] opacity-75 font-semibold shrink-0 ml-1 whitespace-nowrap">({selectedStudent?.className})</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 apple-segmented-track text-[11px] font-black shrink-0 select-none ml-auto">
                    <button 
                      type="button"
                      onClick={() => setZoomOffset(prev => Math.max(-0.4, parseFloat((prev - 0.05).toFixed(3))))} 
                      className="w-7 h-7 apple-btn-glass rounded-lg font-mono font-bold text-sm"
                      title="Thu nhỏ xem dưới dạng thu gọn"
                    >
                      -
                    </button>
                    <span className="min-w-[40px] text-center text-slate-700 dark:text-slate-300 font-mono text-xs font-black">
                      {Math.round(zoomLevel * 100)}%
                    </span>
                    <button 
                      type="button"
                      onClick={() => setZoomOffset(prev => Math.min(0.4, parseFloat((prev + 0.05).toFixed(3))))}
                      className="w-7 h-7 apple-btn-glass rounded-lg font-mono font-bold text-sm"
                      title="Phóng to để nhìn chữ siêu lớn"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div 
                  ref={viewportContainerRef} 
                  className="relative bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 rounded-2xl flex items-center justify-center overflow-x-hidden overflow-y-auto h-auto w-full shadow-inner p-2 sm:p-4 transition-all min-w-0"
                >
                  <AnimatePresence mode="wait">
                    {isStudentLoading || !localDraft ? (
                      <motion.div
                        key="student-skeleton-preview"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15, ease: "easeInOut" }}
                        style={{
                          transform: zoomLevel !== 1 ? `scale(${zoomLevel})` : undefined,
                          transformOrigin: 'top center',
                          width: '100%',
                          maxWidth: '480px'
                        }}
                        className="w-full max-w-[480px] bg-white dark:bg-slate-900 border-8 border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between relative animate-pulse rounded-2xl h-[550px]"
                      >
                        {/* Elegant Double Border Mock */}
                        <div className="absolute inset-1 border border-slate-200 dark:border-slate-800/50 pointer-events-none"></div>
                        
                        {/* Header skeleton */}
                        <div className="flex flex-col items-center justify-center border-b-2 border-slate-100 dark:border-slate-800 pb-4 mb-4 select-none text-center">
                          <div className="w-full text-center mb-3 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/50 space-y-2">
                            <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/3 mx-auto"></div>
                            <div className="h-3 bg-slate-150 dark:bg-slate-850 rounded w-2/3 mx-auto"></div>
                          </div>
                          
                          <div className="w-14 h-14 bg-slate-200 dark:bg-slate-800 rounded-full mb-3"></div>
                          <div className="h-7 bg-slate-200 dark:bg-slate-800 rounded w-1/2 mb-2"></div>
                          <div className="h-6 bg-slate-150 dark:bg-slate-850 rounded-full w-1/3"></div>
                        </div>

                        {/* Middle body skeleton */}
                        <div className="flex-1 space-y-6 py-4">
                          {/* Student identity skeleton */}
                          <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-950/40 p-4 rounded-xl border border-slate-150 dark:border-slate-850/50">
                            <div className="w-10 h-10 bg-slate-200 dark:bg-slate-800 rounded-lg"></div>
                            <div className="space-y-2 flex-1">
                              <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/3"></div>
                              <div className="h-3 bg-slate-150 dark:bg-slate-850 rounded w-1/4"></div>
                            </div>
                          </div>

                          {/* Attendance & Homework stats grids */}
                          <div className="grid grid-cols-2 gap-4">
                            <div className="p-3 bg-slate-50 dark:bg-slate-950/40 rounded-xl border border-slate-150 dark:border-slate-850/50 space-y-2">
                              <div className="h-3 bg-slate-150 dark:bg-slate-850 rounded w-1/2"></div>
                              <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-1/3"></div>
                            </div>
                            <div className="p-3 bg-slate-50 dark:bg-slate-950/40 rounded-xl border border-slate-150 dark:border-slate-850/50 space-y-2">
                              <div className="h-3 bg-slate-150 dark:bg-slate-850 rounded w-1/2"></div>
                              <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-1/3"></div>
                            </div>
                          </div>

                          {/* Comments skeleton */}
                          <div className="p-4 bg-slate-50/50 dark:bg-slate-950/20 rounded-xl border border-slate-150 dark:border-slate-850/50 space-y-2">
                            <div className="h-3.5 bg-slate-200 dark:bg-slate-800 rounded w-1/4"></div>
                            <div className="h-3 bg-slate-150 dark:bg-slate-850 rounded w-full"></div>
                            <div className="h-3 bg-slate-150 dark:bg-slate-850 rounded w-5/6"></div>
                          </div>
                        </div>

                        {/* Footer bank & signature skeleton */}
                        <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex justify-between items-end">
                          <div className="space-y-2 flex-1 max-w-[240px]">
                            <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/2"></div>
                            <div className="h-3 bg-slate-150 dark:bg-slate-850 rounded w-full"></div>
                            <div className="h-3 bg-slate-150 dark:bg-slate-850 rounded w-2/3"></div>
                          </div>
                          <div className="w-20 h-20 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div 
                        key={selectedStudentId}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15, ease: "easeInOut" }}
                        style={{
                          transform: zoomLevel !== 1 ? `scale(${zoomLevel})` : undefined,
                          transformOrigin: 'top center',
                          width: '100%',
                          maxWidth: '480px'
                        }}
                        className="w-full max-w-[480px] mx-auto flex flex-col justify-start"
                      >
                        <CertificatePreview
                          draft={localDraft}
                          teacherName={currentUser.name}
                          className={selectedStudent?.className}
                          students={teacherStudents}
                          config={config}
                          teacherBank={{
                            bankId: currentUser.bankConfig?.bankId || "MB Bank",
                            accountNo: currentUser.bankConfig?.accountNo || "0374527815",
                            accountName: currentUser.bankConfig?.accountName || "NGUYEN VAN A",
                            customQrUrl: currentUser.bankConfig?.customQrUrl || ""
                          }}
                          centerName={currentUser.centerName}
                          centerSlogan={currentUser.centerSlogan}
                          address={currentUser.address}
                          phone={currentUser.phone}
                          elementRef={previewRef}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-2 pt-1">
                  
                  <button
                    type="button"
                    onClick={() => setIsReportModalOpen(true)}
                    className="flex items-center justify-center gap-1.5 py-2 px-1.5 rounded-xl border border-slate-200/60 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700 bg-slate-50/40 hover:bg-slate-50 dark:bg-slate-950/40 dark:hover:bg-slate-950 text-slate-755 dark:text-slate-200 hover:text-slate-900 dark:hover:text-slate-100 transition-all active:scale-95 cursor-pointer text-center font-black text-[10px] md:text-[11px] h-full"
                    title="Sửa chi tiết nhận xét & phụ thu"
                  >
                    <FileText className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    <span>Sửa nhận xét</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadImage}
                    disabled={isDownloadingPng}
                    className="flex items-center justify-center gap-1.5 py-2 px-1.5 rounded-xl border border-slate-200/60 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700 bg-slate-50/40 hover:bg-slate-50 dark:bg-slate-950/40 dark:hover:bg-slate-950 text-slate-755 dark:text-slate-200 hover:text-indigo-650 dark:hover:text-indigo-400 transition-all active:scale-95 cursor-pointer text-center font-black text-[10px] md:text-[11px] h-full disabled:opacity-60 disabled:cursor-not-allowed"
                    title="Tải ảnh PNG sắc nét"
                  >
                    {isDownloadingPng ? (
                      <Loader2 className="w-3.5 h-3.5 text-emerald-500 animate-spin shrink-0" />
                    ) : (
                      <Download className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    )}
                    <span>{isDownloadingPng ? "Đang tạo..." : "Tải ảnh PNG"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePrintPDF}
                    disabled={isDownloadingPdf}
                    className="flex items-center justify-center gap-1.5 py-2 px-1.5 rounded-xl border border-slate-200/60 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700 bg-slate-50/40 hover:bg-slate-50 dark:bg-slate-950/40 dark:hover:bg-slate-950 text-slate-755 dark:text-slate-200 hover:text-indigo-650 dark:hover:text-indigo-400 transition-all active:scale-95 cursor-pointer text-center font-black text-[10px] md:text-[11px] h-full disabled:opacity-60 disabled:cursor-not-allowed"
                    title="Tải tệp PDF chuẩn"
                  >
                    {isDownloadingPdf ? (
                      <Loader2 className="w-3.5 h-3.5 text-sky-500 animate-spin shrink-0" />
                    ) : (
                      <Printer className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                    )}
                    <span>{isDownloadingPdf ? "Đang tạo..." : "Tải file PDF"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenZalo}
                    className="flex items-center justify-center gap-1.5 py-2 px-1.5 rounded-xl border border-[#0068ff]/30 hover:border-[#0068ff]/60 bg-[#0068ff]/5 hover:bg-[#0068ff]/10 text-[#0068ff] transition-all active:scale-95 cursor-pointer text-center font-black text-[10px] md:text-[11px] h-full"
                    title={selectedStudent?.phone ? `Mở Zalo nhắn gửi (${selectedStudent.phone})` : "Thêm SĐT & mở chat nhanh"}
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-[#0068ff] shrink-0" />
                    <span>Nhắn Zalo</span>
                  </button>

                </div>

              </motion.div>
            ) : (
              <motion.div
                key="student-empty"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="py-20 px-6 text-center flex flex-col items-center justify-center space-y-6"
              >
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
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </motion.main>
        )}
      </AnimatePresence>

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

      {isReportModalOpen && selectedStudentId && localDraft && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl max-w-2xl md:max-w-3xl w-full flex flex-col max-h-[90vh]">
            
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

            <div className="flex-1 overflow-y-auto custom-scrollbar pr-1">
              <CertificateForm
                draft={localDraft}
                setDraft={handleSetLocalDraft}
                students={teacherStudents}
                config={config}
              />
            </div>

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

      <TeacherProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        initialTab={profileModalTab}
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

      {/* 💖 MODAL THANH TOÁN PREMIUM AUTOMATION */}
      {isDonateModalOpen && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center z-55 p-4 transition-all animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/85 rounded-3xl p-6 shadow-2xl max-w-xl md:max-w-3xl w-full flex flex-col max-h-[92vh] overflow-hidden relative transition-all scale-in">
            
            <button
              onClick={() => setIsDonateModalOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-50 dark:bg-slate-850 text-slate-400 hover:text-slate-650 dark:hover:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center border border-slate-200/50 dark:border-slate-750/50 cursor-pointer shadow-xs transition-all active:scale-90"
              title="Thoát"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-sm font-black text-slate-800 dark:text-slate-100 tracking-tight select-none pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2 mb-1">
              <Heart className="w-4 h-4 text-rose-500 fill-rose-500/10 animate-pulse" />
              <span>Đồng Hành &amp; Ủng Hộ Phiếu Học Tập</span>
            </h3>

            {/* Tap Switcher bar */}
            <div className="flex border-b border-slate-105 dark:border-slate-800 mt-2 select-none shrink-0 bg-slate-50/50 dark:bg-slate-950/20 rounded-xl p-1 gap-1">
              <button
                type="button"
                onClick={() => setMascotModalTab('donate')}
                className={`flex-1 py-2.5 text-xs font-extrabold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  mascotModalTab === 'donate'
                    ? 'bg-white dark:bg-slate-850 text-indigo-650 dark:text-indigo-400 shadow-sm border border-slate-150 dark:border-slate-800'
                    : 'text-slate-450 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 bg-transparent border border-transparent'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${mascotModalTab === 'donate' ? 'text-rose-500 fill-rose-500/15' : 'text-slate-400'}`} />
                <span>Đóng Góp Ủng Hộ (Donate)</span>
              </button>
              <button
                type="button"
                onClick={() => setMascotModalTab('premium')}
                className={`flex-1 py-2.5 text-xs font-extrabold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  mascotModalTab === 'premium'
                    ? 'bg-white dark:bg-slate-850 text-indigo-650 dark:text-indigo-400 shadow-sm border border-slate-150 dark:border-slate-800'
                    : 'text-slate-450 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 bg-transparent border border-transparent'
                }`}
              >
                <Sparkles className={`w-3.5 h-3.5 ${mascotModalTab === 'premium' ? 'text-amber-500 fill-amber-500/15' : 'text-slate-400'}`} />
                <span>Nâng Cấp VIP Premium (Tự Động)</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar pt-3 pr-1 space-y-4 text-left">
              {mascotModalTab === 'donate' ? (
                <div className="space-y-4">
                  <div className="bg-gradient-to-tr from-rose-50/40 via-violet-50/15 to-indigo-50/15 dark:from-rose-950/10 dark:via-purple-955/10 dark:to-slate-900 rounded-2xl border border-rose-100/30 dark:border-slate-800/40 p-4 space-y-2 text-xs text-slate-650 dark:text-slate-300 leading-relaxed shadow-xs">
                    <p className="font-bold flex items-center gap-2 text-rose-600 dark:text-rose-400 text-sm">
                      <Heart className="w-4 h-4 text-rose-500 fill-rose-500/15 animate-pulse" />
                      <span>Đồng Hành Góp Sức Cùng Dự Án!</span>
                    </p>
                    <p>
                      Phiếu Học Tập được xây dựng nhằm hỗ trợ các thầy cô giáo tối ưu hóa thời gian soạn bài và quản lý lớp học. Mọi sự đóng góp từ quý thầy cô đều được trân trọng hết mực và sử dụng hoàn toàn để duy trì hạ tầng máy chủ, dịch vụ sao lưu dữ liệu lâu dài.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch pt-2">
                    {/* QR Code Column */}
                    <div className="col-span-1 md:col-span-5 flex flex-col items-center justify-center p-4 bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-800 rounded-3xl text-center relative select-none">
                      <div className="relative group shrink-0">
                        <img
                          src={getDonateQrUrl()}
                          alt="QR Donate"
                          className="w-44 h-44 md:w-48 md:h-48 block rounded-2xl border border-slate-200 dark:border-slate-800 bg-white p-2 shadow-md md:hover:scale-105 transition-all duration-300"
                        />
                        <div className="absolute inset-0 border border-indigo-500/10 rounded-2xl pointer-events-none" />
                      </div>
                      <span className="text-[10px] text-slate-400 font-extrabold tracking-widest uppercase mt-3">Quét mã QR để ủng hộ</span>
                    </div>

                    {/* Copy Info Column */}
                    <div className="col-span-1 md:col-span-7 flex flex-col justify-between space-y-3 p-5 bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-800 rounded-3xl">
                      <div className="space-y-3 text-xs">
                        <div className="flex flex-col gap-1 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900/60 transition-all">
                          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Ngân Hàng Trực Thuộc</span>
                          <span className="font-extrabold text-slate-750 dark:text-slate-200 text-sm">{premiumBankName}</span>
                        </div>

                        {/* STK detail */}
                        <div className="flex flex-col gap-1 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900/60 transition-all relative group">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Số Tài Khoản Nhận</span>
                            <button
                              onClick={() => handleCopy(premiumAccountNo, 'stk')}
                              className="text-indigo-500 hover:text-indigo-600 dark:text-indigo-400 dark:hover:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 px-2 py-0.5 rounded-lg text-[10px] font-extrabold cursor-pointer transition-all flex items-center gap-1 active:scale-95 shrink-0"
                            >
                              {copiedText === 'stk' ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-500 animate-in zoom-in" />
                                  <span className="text-emerald-500">Đã chép!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Sao chép</span>
                                </>
                              )}
                            </button>
                          </div>
                          <span className="font-mono text-base font-extrabold text-indigo-650 dark:text-indigo-400 tracking-wider">
                            {premiumAccountNo}
                          </span>
                        </div>

                        {/* Chủ tài khoản */}
                        <div className="flex flex-col gap-1 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900/60 transition-all">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Tên Chủ Tài Khoản</span>
                            <button
                              onClick={() => handleCopy(premiumAccountName, 'ten')}
                              className="text-indigo-500 hover:text-indigo-600 dark:text-indigo-400 dark:hover:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 px-2 py-0.5 rounded-lg text-[10px] font-extrabold cursor-pointer transition-all flex items-center gap-1 active:scale-95 shrink-0"
                            >
                              {copiedText === 'ten' ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-500 animate-in zoom-in" />
                                  <span className="text-emerald-500">Đã chép!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Sao chép</span>
                                </>
                              )}
                            </button>
                          </div>
                          <span className="font-extrabold text-slate-750 dark:text-slate-200">{premiumAccountName}</span>
                        </div>

                        {/* Nội dung chuyển khoản */}
                        <div className="flex flex-col gap-1 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900/60 transition-all">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Nội Dung Chuyển Khoản</span>
                            <button
                              onClick={() => handleCopy('Dong gop Phieu Hoc Tap', 'noidung')}
                              className="text-indigo-500 hover:text-indigo-600 dark:text-indigo-400 dark:hover:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 px-2 py-0.5 rounded-lg text-[10px] font-extrabold cursor-pointer transition-all flex items-center gap-1 active:scale-95 shrink-0"
                            >
                              {copiedText === 'noidung' ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-500 animate-in zoom-in" />
                                  <span className="text-emerald-500">Đã chép!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Sao chép</span>
                                </>
                              )}
                            </button>
                          </div>
                          <span className="font-mono text-[11px] font-extrabold text-amber-650 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 px-2 py-1.5 rounded-lg border border-amber-100/40 truncate">
                            Dong gop Phieu Hoc Tap
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-amber-500/10 border border-amber-500/20 p-3 rounded-2xl text-[10.5px] leading-relaxed text-amber-700 dark:text-amber-300">
                    <strong>Lưu ý:</strong> Chuyển khoản ủng hộ (Donate) là sự gửi tặng tự nguyện không có thời hạn áp dụng cứng hay kích hoạt tự động. Nếu thầy cô muốn được <strong>Kích hoạt nâng cấp tự động có kích hoạt tài khoản VIP trên hệ thống tức thì</strong>, vui lòng chọn tab <strong>"Nâng Cấp VIP Premium"</strong> phía trên nhé!
                  </div>
                </div>
              ) : (
                <>
                  <div className="bg-gradient-to-tr from-indigo-50/40 via-violet-50/15 to-pink-50/15 dark:from-indigo-950/20 dark:via-purple-955/10 dark:to-slate-900 rounded-2xl border border-indigo-100/30 dark:border-slate-800/40 p-4 space-y-2 text-xs text-slate-650 dark:text-slate-300 leading-relaxed shadow-xs">
                    <p className="font-bold flex items-center gap-2 text-indigo-700 dark:text-indigo-300 text-sm">
                      <Sparkles className="w-4 h-4 text-amber-500 fill-amber-500/10" />
                      <span>Quyền lợi tài khoản VIP Premium:</span>
                    </p>
                    <p>
                      • Mở khóa 100% tính năng <strong>Bàn Điểm Danh Bằng Mã QR</strong> bảo mật cao.<br />
                      • Lưu trữ không giới hạn số lượng học sinh và phiếu học phí trên máy chủ Cloud.<br />
                      • Đồng bộ hóa sao lưu real-time tốc độ cao, không lo mất mát dữ liệu.
                    </p>
                  </div>

                  {isUserPremium(currentUser) ? (
                    <div className="space-y-4 max-w-xl mx-auto pt-4 text-center">
                      <div className="p-6 bg-emerald-500/10 border border-emerald-500/20 rounded-3xl space-y-3">
                        <div className="w-12 h-12 bg-emerald-500/20 text-emerald-500 rounded-full flex items-center justify-center mx-auto">
                          <Check className="w-6 h-6 stroke-[3]" />
                        </div>
                        <h4 className="text-lg font-black text-emerald-600 dark:text-emerald-400">TÀI KHOẢN ĐÃ KÍCH HOẠT PREMIUM</h4>
                        
                        {currentUser?.trialExpiresAt && new Date(currentUser.trialExpiresAt) > new Date() ? (
                          <div className="space-y-1">
                            <p className="text-xs text-amber-600 dark:text-amber-400 font-bold">
                              Bạn đang trải nghiệm DÙNG THỬ MIỄN PHÍ 3 NGÀY (0đ)
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              Ngày kết thúc dùng thử: <span className="font-bold">{new Date(currentUser.trialExpiresAt).toLocaleDateString('vi-VN')} {new Date(currentUser.trialExpiresAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span>
                            </p>
                            <p className="text-[11.5px] text-slate-600 dark:text-slate-350 max-w-md mx-auto pt-2">
                              Sau khi kết thúc 3 ngày dùng thử, thầy cô có thể đăng ký gói chính thức: <strong>Gói Năm (99.000 VNĐ)</strong>, <strong>Gói Trọn Đời (200.000 VNĐ)</strong> hoặc <strong>Gói Tháng (49.000 VNĐ)</strong> để tiếp tục sử dụng tất cả quyền lợi VIP Premium.
                            </p>
                          </div>
                        ) : (
                          <p className="text-xs text-slate-650 dark:text-slate-350">
                            Hạn bản quyền Premium của thầy cô đến ngày: <span className="font-extrabold text-slate-800 dark:text-white">{currentUser?.premiumExpiresAt ? new Date(currentUser.premiumExpiresAt).toLocaleDateString('vi-VN') : 'Không giới hạn'}</span>
                          </p>
                        )}
                      </div>

                      {/* Nút đăng ký sớm / gia hạn thêm tháng */}
                      <div className="pt-2">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block mb-2">Đăng ký gia hạn gói</span>
                        <div className="space-y-2">
                          <button
                            type="button"
                            onClick={async () => {
                              setIsDonateModalOpen(false);
                              await createPremiumPaymentLink('year');
                            }}
                            className="w-full bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-black py-3 px-4 rounded-2xl shadow-lg text-xs uppercase tracking-wider transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-2"
                          >
                            Gia hạn Gói Năm (99.000 VNĐ) - Tiết Kiệm 83%
                          </button>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                setIsDonateModalOpen(false);
                                await createPremiumPaymentLink('lifetime');
                              }}
                              className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-black py-2.5 px-3 rounded-xl text-[11px] uppercase tracking-wide transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1"
                            >
                              Gói Trọn Đời (200.000 VNĐ)
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                setIsDonateModalOpen(false);
                                await createPremiumPaymentLink('month');
                              }}
                              className="w-full bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold py-2.5 px-3 rounded-xl text-[11px] uppercase tracking-wide transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1"
                            >
                              Gói Tháng (49.000 VNĐ)
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4 max-w-xl mx-auto pt-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Option 1: Trial (If eligible) */}
                        {!currentUser?.hasUsedTrial ? (
                          <div className="p-4 bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-amber-500/30 flex flex-col justify-between text-center space-y-3">
                            <div className="space-y-1">
                              <span className="inline-block text-[8px] uppercase font-black text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                                LƯỢT DÙNG THỬ 0 VNĐ
                              </span>
                              <h4 className="text-lg font-black text-slate-800 dark:text-white">Dùng Thử 3 Ngày</h4>
                              <p className="text-emerald-500 font-extrabold text-sm">Miễn Phí 0 VNĐ</p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                Trải nghiệm toàn bộ tính năng VIP trong 3 ngày trước khi quyết định nâng cấp.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                await startFreeTrial();
                              }}
                              className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-650 hover:to-yellow-650 text-slate-950 font-black py-2.5 px-4 rounded-xl text-[11px] uppercase tracking-wide transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
                            >
                              Bắt đầu 3 ngày dùng thử (0 VNĐ)
                            </button>
                          </div>
                        ) : (
                          <div className="p-4 bg-slate-50/50 dark:bg-slate-950/20 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 flex flex-col justify-center items-center text-center space-y-1.5 opacity-60">
                            <Lock className="w-6 h-6 text-slate-400" />
                            <span className="text-[9px] uppercase font-bold text-slate-400">DÙNG THỬ MIỄN PHÍ</span>
                            <h4 className="text-xs font-bold text-slate-400">Đã hết lượt dùng thử</h4>
                            <p className="text-[10px] text-slate-500 max-w-[150px]">
                              Chương trình dùng thử 3 ngày miễn phí 0 VNĐ chỉ áp dụng một lần cho mỗi tài khoản.
                            </p>
                          </div>
                        )}

                        {/* Option 2: Subscriptions (Month, Year, Lifetime) */}
                        <div className="p-4 bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-indigo-500/30 flex flex-col justify-between text-center space-y-3">
                          <div className="space-y-1">
                            <span className="inline-block text-[8px] uppercase font-black text-indigo-500 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20">
                              HỘI VIÊN CHÍNH THỨC
                            </span>
                            <h4 className="text-lg font-black text-slate-800 dark:text-white">Premium VIP</h4>
                            <div className="text-xs space-y-1">
                              <p className="text-amber-500 font-extrabold">
                                Gói Năm: {((config.premiumYearPrice && config.premiumYearPrice <= 1000 ? config.premiumYearPrice * 1000 : config.premiumYearPrice) || 99000).toLocaleString('vi-VN')} VNĐ <span className="text-[10px] text-rose-500 font-black">(TIẾT KIỆM 83%)</span>
                              </p>
                              <p className="text-purple-500 font-extrabold">
                                Gói Trọn Đời: {((config.premiumLifetimePrice && config.premiumLifetimePrice <= 1000 ? config.premiumLifetimePrice * 1000 : config.premiumLifetimePrice) || 200000).toLocaleString('vi-VN')} VNĐ <span className="text-[10px] text-slate-400 font-normal">(Vĩnh viễn)</span>
                              </p>
                              <p className="text-slate-600 dark:text-slate-400 font-semibold text-[11px]">
                                Gói Tháng: {((config.premiumPrice && config.premiumPrice <= 1000 ? config.premiumPrice * 1000 : config.premiumPrice) || 49000).toLocaleString('vi-VN')} VNĐ / Tháng
                              </p>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <button
                              type="button"
                              onClick={async () => {
                                setIsDonateModalOpen(false);
                                await createPremiumPaymentLink('year');
                              }}
                              className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-black py-2 px-3 rounded-xl text-[11px] uppercase tracking-wide transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
                            >
                              Đăng ký Gói Năm (99.000 VNĐ)
                            </button>

                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  setIsDonateModalOpen(false);
                                  await createPremiumPaymentLink('lifetime');
                                }}
                                className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-black py-1.5 px-2 rounded-xl text-[10px] uppercase tracking-wide transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1"
                              >
                                Gói Trọn Đời (200.000 VNĐ)
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  setIsDonateModalOpen(false);
                                  await createPremiumPaymentLink('month');
                                }}
                                className="w-full bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold py-1.5 px-2 rounded-xl text-[10px] uppercase tracking-wide transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1"
                              >
                                Gói Tháng (49.000 VNĐ)
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="bg-slate-50 dark:bg-slate-950/40 p-4 rounded-2xl border border-slate-150 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 text-left space-y-2">
                        <p className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-indigo-500 inline" />
                          <span>Bảo mật &amp; Giao dịch tự động:</span>
                        </p>
                        <p>• Nhận diện giao dịch cực kỳ chuẩn xác và xử lý tức thì qua cổng thanh toán PayOS.</p>
                        <p>• Mở khóa hoàn toàn tính năng điểm danh QR &amp; quản lý học sinh cloud.</p>
                        <p>• Hệ thống sẽ tự động gửi email thông báo xác nhận thành công ngay lập tức sau 1-2 phút.</p>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row gap-2 justify-between items-center shrink-0 font-sans">
              <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                <Smile className="w-3.5 h-3.5 text-indigo-500 animate-bounce" />
                <span>Cảm ơn sự đóng góp quý báu của thầy cô dành cho Phiếu Học Tập!</span>
              </span>
              <button
                type="button"
                onClick={() => setIsDonateModalOpen(false)}
                className="w-full sm:w-auto px-5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs shadow-xs active:scale-98 transition-all cursor-pointer"
              >
                Đóng
              </button>
            </div>

          </div>
        </div>
      )}

      {/* 🔮 MODAL ĐỐI SOÁT TRẠNG THÁI THANH TOÁN TỰ ĐỘNG */}
      {paymentModalStatus !== 'idle' && (
        <PaymentStatusModal
          status={paymentModalStatus}
          orderCode={paymentOrderCode}
          onClose={handleClosePaymentModal}
          onRetry={handleRetryPaymentCheck}
        />
      )}

      {/* ========================================== */}
      {/* 🚀 FAB: FLOATING ACTION MENU FOR TEACHERS (INTEGRATED WITH MASCOT) */}
      {/* ========================================== */}
      {showMascot && (
        <div className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-35 flex flex-col items-end">
          <AnimatePresence>
            {isFabOpen && (
              <motion.div
                initial={{ opacity: 0, y: 15, scale: 0.85 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 15, scale: 0.85 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="flex flex-col items-end gap-3.5 mb-4 pr-1"
              >
                {/* Quick Action 1: Create New Worksheet */}
                <button
                  type="button"
                  onClick={() => {
                    setIsFabOpen(false);
                    setQuickSearchTerm("");
                    setIsQuickWorksheetModalOpen(true);
                  }}
                  className="flex items-center gap-3 group/item cursor-pointer focus:outline-none"
                >
                  <span className="opacity-0 group-hover/item:opacity-100 transition-opacity duration-200 bg-slate-900/90 text-white text-[11px] font-bold px-2.5 py-1.5 rounded-lg shadow-sm border border-slate-800 whitespace-nowrap select-none">
                    Tạo Phiếu Nhận Xét
                  </span>
                  <div className="w-11 h-11 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-all">
                    <FileText className="w-5 h-5" />
                  </div>
                </button>

                {/* Quick Action 2: Take Attendance */}
                <button
                  type="button"
                  onClick={() => {
                    setIsFabOpen(false);
                    setActiveTab("seating");
                    setTimeout(() => {
                      document.getElementById("seating-tab-trigger")?.scrollIntoView({ behavior: "smooth" });
                    }, 100);
                  }}
                  className="flex items-center gap-3 group/item cursor-pointer focus:outline-none"
                >
                  <span className="opacity-0 group-hover/item:opacity-100 transition-opacity duration-200 bg-slate-900/90 text-white text-[11px] font-bold px-2.5 py-1.5 rounded-lg shadow-sm border border-slate-800 whitespace-nowrap select-none">
                    Sơ Đồ Bàn Học & Điểm Danh
                  </span>
                  <div className="w-11 h-11 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-all">
                    <Grid className="w-5 h-5" />
                  </div>
                </button>

                {/* Quick Action 3: QR Attendance */}
                <button
                  type="button"
                  onClick={() => {
                    setIsFabOpen(false);
                    setActiveTab("qr");
                    setTimeout(() => {
                      document.getElementById("qr-attendance-tab")?.scrollIntoView({ behavior: "smooth" });
                    }, 100);
                  }}
                  className="flex items-center gap-3 group/item cursor-pointer focus:outline-none"
                >
                  <span className="opacity-0 group-hover/item:opacity-100 transition-opacity duration-200 bg-slate-900/90 text-white text-[11px] font-bold px-2.5 py-1.5 rounded-lg shadow-sm border border-slate-800 whitespace-nowrap select-none">
                    Điểm Danh QR
                  </span>
                  <div className="w-11 h-11 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-all">
                    <QrCode className="w-5 h-5" />
                  </div>
                </button>

                {/* Quick Action 3: Log Payment */}
                <button
                  type="button"
                  onClick={() => {
                    setIsFabOpen(false);
                    setQuickSearchTerm("");
                    setIsQuickPaymentModalOpen(true);
                  }}
                  className="flex items-center gap-3 group/item cursor-pointer focus:outline-none"
                >
                  <span className="opacity-0 group-hover/item:opacity-100 transition-opacity duration-200 bg-slate-900/90 text-white text-[11px] font-bold px-2.5 py-1.5 rounded-lg shadow-sm border border-slate-800 whitespace-nowrap select-none">
                    Ghi Nhận Học Phí
                  </span>
                  <div className="w-11 h-11 bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-all">
                    <Coins className="w-5 h-5" />
                  </div>
                </button>

                {/* Quick Action 4: Donate/VIP Upgrade */}
                <button
                  type="button"
                  onClick={() => {
                    setIsFabOpen(false);
                    setIsDonateModalOpen(true);
                  }}
                  className="flex items-center gap-3 group/item cursor-pointer focus:outline-none"
                >
                  <span className="opacity-0 group-hover/item:opacity-100 transition-opacity duration-200 bg-slate-900/90 text-white text-[11px] font-bold px-2.5 py-1.5 rounded-lg shadow-sm border border-slate-800 whitespace-nowrap select-none">
                    Nâng Cấp VIP Premium
                  </span>
                  <div className="w-11 h-11 bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-600 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-all">
                    <Heart className="w-5 h-5 animate-pulse text-white" />
                  </div>
                </button>

                {/* Quick Action 5: Hide Mascot */}
                <button
                  type="button"
                  onClick={() => {
                    setIsFabOpen(false);
                    toggleMascot(false);
                  }}
                  className="flex items-center gap-3 group/item cursor-pointer focus:outline-none"
                >
                  <span className="opacity-0 group-hover/item:opacity-100 transition-opacity duration-200 bg-slate-900/90 text-white text-[11px] font-bold px-2.5 py-1.5 rounded-lg shadow-sm border border-slate-800 whitespace-nowrap select-none">
                    Tắt Trợ Lý Mascot
                  </span>
                  <div className="w-11 h-11 bg-slate-600 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-all">
                    <EyeOff className="w-5 h-5" />
                  </div>
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Mascot Combined Trigger Button */}
          <motion.button
            animate={isFabOpen ? { scale: 1 } : { y: [0, -4, 0] }}
            transition={isFabOpen ? {} : {
              y: {
                repeat: Infinity,
                duration: 2.5,
                ease: "easeInOut"
              }
            }}
            type="button"
            onClick={() => setIsFabOpen(!isFabOpen)}
            className={`group relative flex items-center justify-center w-16 h-16 bg-transparent cursor-pointer focus:outline-none select-none transition-all duration-300 ${
              isFabOpen ? "scale-105" : ""
            }`}
            title="Menu Tác Vụ Nhanh & VIP"
          >
            {/* Circular glow background or pulse */}
            <div className={`absolute inset-0 rounded-full transition-all duration-300 blur-md ${
              isFabOpen 
                ? "bg-rose-500/25 dark:bg-rose-500/15 scale-110" 
                : "bg-indigo-500/20 dark:bg-indigo-500/10 group-hover:scale-105"
            }`} />

            {/* Mascot Image */}
            <img
              src="/mascot.png"
              alt="Mascot"
              className={`w-14 h-14 object-contain filter drop-shadow-[0_0_8px_rgba(245,158,11,0.85)] dark:drop-shadow-[0_0_10px_rgba(129,140,248,0.85)] group-hover:scale-110 transition-all duration-300 ${
                isFabOpen ? "rotate-12 scale-105" : ""
              }`}
              onError={(e) => {
                e.currentTarget.src = "/logo.png";
              }}
            />
            
            {/* Tiny close 'X' badge if menu is open */}
            {isFabOpen && (
              <div className="absolute -bottom-1 -right-1 bg-rose-600 text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shadow-md border-2 border-white dark:border-slate-900 animate-in zoom-in-50">
                ✕
              </div>
            )}
          </motion.button>
        </div>
      )}

      {/* ========================================== */}
      {/* 🔮 MODAL 1: CREATE NEW WORKSHEET (QUICK) */}
      {/* ========================================== */}
      {isQuickWorksheetModalOpen && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center z-55 p-4 transition-all animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200/85 dark:border-slate-800 rounded-3xl p-6 shadow-2xl max-w-lg w-full flex flex-col max-h-[85vh] scale-in">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-4 shrink-0">
              <div className="flex flex-col">
                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-500 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" /> Thầy Cô Tác Vụ Nhanh
                </span>
                <h3 className="text-base font-black text-slate-800 dark:text-slate-100">
                  Tạo Phiếu Nhận Xét Mới
                </h3>
              </div>
              <button
                onClick={() => setIsQuickWorksheetModalOpen(false)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 text-slate-400 dark:text-slate-500 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative mb-4 shrink-0">
              <input
                type="text"
                value={quickSearchTerm}
                onChange={(e) => setQuickSearchTerm(e.target.value)}
                placeholder="Nhập tên học sinh hoặc tên lớp để tìm kiếm..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl pl-10 pr-4 py-3 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-slate-100 placeholder-slate-400 font-bold"
              />
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                🔍
              </span>
              {quickSearchTerm && (
                <button
                  type="button"
                  onClick={() => setQuickSearchTerm("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 font-bold text-xs"
                >
                  Xóa
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 space-y-2">
              {teacherStudents.filter(s => 
                !quickSearchTerm.trim() || 
                s.name.toLowerCase().includes(quickSearchTerm.toLowerCase().trim()) || 
                s.className.toLowerCase().includes(quickSearchTerm.toLowerCase().trim())
              ).length === 0 ? (
                <div className="text-center py-10 text-slate-400 font-bold text-xs">
                  Không tìm thấy học sinh nào phù hợp 🔍
                </div>
              ) : (
                teacherStudents
                  .filter(s => 
                    !quickSearchTerm.trim() || 
                    s.name.toLowerCase().includes(quickSearchTerm.toLowerCase().trim()) || 
                    s.className.toLowerCase().includes(quickSearchTerm.toLowerCase().trim())
                  )
                  .map((student) => (
                    <button
                      key={student.id}
                      onClick={() => {
                        setIsQuickWorksheetModalOpen(false);
                        setSelectedStudentId(student.id);
                        setActiveTab("workspace");
                        setIsReportModalOpen(true);
                      }}
                      className="w-full p-3 bg-slate-50 hover:bg-indigo-50/50 dark:bg-slate-950/40 dark:hover:bg-slate-850/80 rounded-2xl flex items-center justify-between border border-slate-150 dark:border-slate-800/60 hover:border-indigo-200 dark:hover:border-indigo-900 text-left transition-all duration-200 group/item cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-950/45 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-extrabold text-sm shrink-0">
                          {student.name[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="font-extrabold text-slate-800 dark:text-slate-200 text-xs group-hover/item:text-indigo-600 dark:group-hover/item:text-indigo-400 transition-colors">
                            {student.name}
                          </p>
                          <p className="text-[10px] text-slate-400 dark:text-slate-550 font-bold">
                            Lớp: {student.className} &middot; SĐT: {student.phone || "Chưa cập nhật"}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover/item:translate-x-1 transition-transform" />
                    </button>
                  ))
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end shrink-0">
              <button
                onClick={() => setIsQuickWorksheetModalOpen(false)}
                className="px-4.5 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs active:scale-98 transition-all cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* 🔮 MODAL 2: LOG PAYMENT (QUICK) */}
      {/* ========================================== */}
      {isQuickPaymentModalOpen && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center z-55 p-4 transition-all animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200/85 dark:border-slate-800 rounded-3xl p-6 shadow-2xl max-w-xl w-full flex flex-col max-h-[85vh] scale-in">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-4 shrink-0">
              <div className="flex flex-col">
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-500 flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5" /> Thầy Cô Tác Vụ Nhanh
                </span>
                <h3 className="text-base font-black text-slate-800 dark:text-slate-100">
                  Ghi Nhận Học Phí & Đóng Học Phí Nhanh
                </h3>
              </div>
              <button
                onClick={() => setIsQuickPaymentModalOpen(false)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 text-slate-400 dark:text-slate-500 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative mb-4 shrink-0">
              <input
                type="text"
                value={quickSearchTerm}
                onChange={(e) => setQuickSearchTerm(e.target.value)}
                placeholder="Nhập tên học sinh hoặc tên lớp để tìm kiếm..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl pl-10 pr-4 py-3 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-slate-100 placeholder-slate-400 font-bold"
              />
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                🔍
              </span>
              {quickSearchTerm && (
                <button
                  type="button"
                  onClick={() => setQuickSearchTerm("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 font-bold text-xs"
                >
                  Xóa
                </button>
              )}
            </div>

            <div className="bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 text-indigo-700 dark:text-indigo-300 p-3 rounded-2xl text-[10.5px] font-bold mb-3 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-500 shrink-0" />
                <p>1 Phụ huynh có 2 con trở lên theo học? Thầy cô có thể <strong>Tính Gộp Phiếu Học Phí</strong> trong 1 thao tác!</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsQuickPaymentModalOpen(false);
                  setIsCombinedReceiptModalOpen(true);
                }}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs rounded-xl flex items-center gap-1 shrink-0 cursor-pointer shadow-md transition-all active:scale-95"
              >
                <span>Tính Phiếu Gộp</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 p-3 rounded-2xl text-[10.5px] font-bold mb-3 flex items-start gap-2 shrink-0">
              <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
              <p>Thầy cô có thể click trực tiếp vào nút trạng thái học phí của mỗi bé bên dưới để chuyển đổi qua lại nhanh giữa <strong className="text-emerald-600 dark:text-emerald-400">Đã đóng</strong> và <strong className="text-rose-500">Chưa đóng</strong> mà không cần tải lại trang!</p>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 space-y-2">
              {teacherStudents.filter(s => 
                !quickSearchTerm.trim() || 
                s.name.toLowerCase().includes(quickSearchTerm.toLowerCase().trim()) || 
                s.className.toLowerCase().includes(quickSearchTerm.toLowerCase().trim())
              ).length === 0 ? (
                <div className="text-center py-10 text-slate-400 font-bold text-xs">
                  Không tìm thấy học sinh nào phù hợp 🔍
                </div>
              ) : (
                teacherStudents
                  .filter(s => 
                    !quickSearchTerm.trim() || 
                    s.name.toLowerCase().includes(quickSearchTerm.toLowerCase().trim()) || 
                    s.className.toLowerCase().includes(quickSearchTerm.toLowerCase().trim())
                  )
                  .map((student) => {
                    const totalFee = getStudentDraftTotalFee(student);
                    const isPaid = getStudentDraftPaymentStatus(student) === "paid";
                    
                    return (
                      <div
                        key={student.id}
                        className="w-full p-3 bg-slate-50 dark:bg-slate-950/40 rounded-2xl flex items-center justify-between border border-slate-150 dark:border-slate-800/60 transition-all duration-200"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/45 text-amber-600 dark:text-amber-400 flex items-center justify-center font-extrabold text-sm shrink-0">
                            {student.name[0].toUpperCase()}
                          </div>
                          <div>
                            <p className="font-extrabold text-slate-800 dark:text-slate-200 text-xs">
                              {student.name}
                            </p>
                            <p className="text-[10px] text-slate-450 dark:text-slate-500 font-bold">
                              Lớp: {student.className} &middot; Học phí cơ bản: {student.pricePerSession.toLocaleString("vi-VN")}đ
                            </p>
                            <p className="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400 mt-0.5">
                              Tổng học phí tính tới hiện tại: {totalFee.toLocaleString("vi-VN")} đ
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleStudentDraftPaymentStatus(student)}
                          className={`px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all duration-200 active:scale-95 cursor-pointer shadow-xs border flex items-center gap-1 ${
                            isPaid
                              ? "bg-emerald-500 text-white border-emerald-400 hover:bg-emerald-600"
                              : "bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-900/40 dark:hover:bg-rose-950/65"
                          }`}
                        >
                          {isPaid ? (
                            <>
                              <Check className="w-3 h-3 stroke-[3]" />
                              <span>Đã Đóng</span>
                            </>
                          ) : (
                            <>
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 dark:bg-rose-400 animate-pulse"></span>
                              <span>Chưa Đóng</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2 shrink-0">
              <button
                onClick={() => {
                  setIsQuickPaymentModalOpen(false);
                  setActiveTab("dashboard");
                }}
                className="px-4 py-2.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:hover:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-xl font-bold text-xs transition-all cursor-pointer"
              >
                Xem chi tiết ở Bảng Thống Kê
              </button>
              <button
                onClick={() => setIsQuickPaymentModalOpen(false)}
                className="px-4.5 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 rounded-xl font-bold text-xs active:scale-98 transition-all cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="py-6 border-t border-slate-100 dark:border-slate-100/10 mt-12 bg-white dark:bg-slate-950/20 text-center">
        <p className="text-[11px] text-slate-400 font-semibold tracking-wider uppercase flex items-center justify-center gap-2">
          <span>Phiếu Học Tập</span>
        </p>
      </header>

      </div>

      {/* Mobile Image Download & Long Press Save Modal */}
      {mobileImageModalUrl && (
        <div className="fixed inset-0 bg-black/85 z-[9999] flex flex-col items-center justify-center p-4 backdrop-blur-md animate-fadeIn font-sans">
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl p-6 shadow-2xl relative border border-slate-150 dark:border-slate-800 flex flex-col items-center">
            <button 
              onClick={() => setMobileImageModalUrl(null)} 
              className="absolute top-4 right-4 p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 rounded-full cursor-pointer transition-all"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-950/50 rounded-full flex items-center justify-center mb-3">
              <Download className="w-6 h-6 text-emerald-600 dark:text-emerald-400 animate-bounce" />
            </div>

            <h3 className="text-base font-black text-slate-800 dark:text-slate-100 text-center mb-1">
              Ảnh Phiếu Học Tập Sẵn Sàng!
            </h3>
            
            <p className="text-[11.5px] text-slate-500 dark:text-slate-400 text-center mb-4 leading-relaxed px-2">
              Bạn đang dùng thiết bị di động. Hãy <strong className="text-indigo-600 dark:text-indigo-400">nhấn giữ (chạm và đè)</strong> vào ảnh phía dưới rồi chọn <strong className="text-emerald-600 dark:text-emerald-400">"Lưu hình ảnh"</strong> hoặc <strong className="text-emerald-600 dark:text-emerald-400">"Chia sẻ"</strong> để gửi qua Zalo nhen!
            </p>

            {/* RENDERED IMAGE STYLED FOR LONG-PRESS */}
            <div className="w-full max-h-[350px] overflow-y-auto border border-slate-150 dark:border-slate-800 rounded-2xl shadow-inner bg-slate-50 p-1 mb-4 flex justify-center">
              <img 
                src={mobileImageModalUrl} 
                alt="Phiếu học tập" 
                className="w-full h-auto rounded-xl max-w-[240px] pointer-events-auto select-all" 
                style={{ WebkitUserSelect: 'auto', userSelect: 'auto' }}
              />
            </div>

            <button
              onClick={() => handleShareMobileImage(mobileImageModalUrl)}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs py-3 px-4 rounded-xl flex items-center justify-center gap-1.5 shadow-md active:scale-97 transition-all cursor-pointer"
            >
              <Share2 className="w-4 h-4" /> Chia Sẻ Nhanh (Zalo, Messenger)
            </button>
          </div>
        </div>
      )}

      {/* 🍏 iOS Floating Dock at Bottom of Screen (Apple Glassmorphism + Safe-Area Insets) */}
      <div 
        ref={createDockMenuRef}
        className="fixed z-40 left-1/2 -translate-x-1/2 w-[calc(100%-1.25rem)] max-w-md sm:max-w-lg pointer-events-none select-none transition-all duration-300 apple-floating-dock-safe"
        style={{
          bottom: "max(0.75rem, calc(0.5rem + env(safe-area-inset-bottom, 0px)))"
        }}
      >
        {/* iOS Action Sheet for 'Create' button */}
        <AnimatePresence>
          {isCreateDockMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.94 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto mb-3 mx-auto w-full max-w-xs sm:max-w-sm apple-card p-3 shadow-2xl border border-white/60 dark:border-white/15 bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl rounded-3xl"
            >
              <div className="flex items-center justify-between px-2 pb-2 mb-1.5 border-b border-slate-150/70 dark:border-slate-800/80">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                  <Plus className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>Tạo Nhanh Tác Vụ</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreateDockMenuOpen(false)}
                  className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  title="Đóng menu"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {/* 1. Tạo Phiếu Học Tập */}
                <button
                  type="button"
                  onClick={() => {
                    setIsCreateDockMenuOpen(false);
                    setQuickSearchTerm("");
                    setIsQuickWorksheetModalOpen(true);
                  }}
                  className="flex flex-col items-start p-2.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 hover:bg-indigo-100/80 dark:hover:bg-indigo-900/50 border border-indigo-200/60 dark:border-indigo-800/50 transition-all cursor-pointer group active:scale-95 text-left"
                >
                  <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs mb-1.5 group-hover:scale-105 transition-transform">
                    <FileText className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-bold text-indigo-900 dark:text-indigo-200 leading-tight">
                    Phiếu Nhận Xét
                  </span>
                  <span className="text-[9px] text-indigo-600/80 dark:text-indigo-400/80 mt-0.5">
                    Tạo phiếu học tập
                  </span>
                </button>

                {/* 2. Thêm Học Sinh Mới */}
                <button
                  type="button"
                  onClick={() => {
                    setIsCreateDockMenuOpen(false);
                    setEditingStudentId(undefined);
                    setIsStudentModalOpen(true);
                  }}
                  className="flex flex-col items-start p-2.5 rounded-2xl bg-teal-50/70 dark:bg-teal-950/40 hover:bg-teal-100/80 dark:hover:bg-teal-900/50 border border-teal-200/60 dark:border-teal-800/50 transition-all cursor-pointer group active:scale-95 text-left"
                >
                  <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-xs mb-1.5 group-hover:scale-105 transition-transform">
                    <UserPlus className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-bold text-teal-900 dark:text-teal-200 leading-tight">
                    Học Sinh Mới
                  </span>
                  <span className="text-[9px] text-teal-600/80 dark:text-teal-400/80 mt-0.5">
                    Thêm hồ sơ & QR
                  </span>
                </button>

                {/* 3. Soạn Đề Thi AI */}
                <button
                  type="button"
                  onClick={() => {
                    setIsCreateDockMenuOpen(false);
                    setActiveTab('exam');
                    setIsMobileSidebarOpen(false);
                  }}
                  className="flex flex-col items-start p-2.5 rounded-2xl bg-purple-50/70 dark:bg-purple-950/40 hover:bg-purple-100/80 dark:hover:bg-purple-900/50 border border-purple-200/60 dark:border-purple-800/50 transition-all cursor-pointer group active:scale-95 text-left"
                >
                  <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-xs mb-1.5 group-hover:scale-105 transition-transform">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-bold text-purple-900 dark:text-purple-200 leading-tight">
                    Soạn Đề AI
                  </span>
                  <span className="text-[9px] text-purple-600/80 dark:text-purple-400/80 mt-0.5">
                    Đề trắc nghiệm & tự luận
                  </span>
                </button>

                {/* 4. Thêm Lịch Dạy */}
                <button
                  type="button"
                  onClick={() => {
                    setIsCreateDockMenuOpen(false);
                    setActiveTab('schedule');
                    setIsMobileSidebarOpen(false);
                  }}
                  className="flex flex-col items-start p-2.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/40 hover:bg-amber-100/80 dark:hover:bg-amber-900/50 border border-amber-200/60 dark:border-amber-800/50 transition-all cursor-pointer group active:scale-95 text-left"
                >
                  <div className="w-8 h-8 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-xs mb-1.5 group-hover:scale-105 transition-transform">
                    <Clock className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-bold text-amber-900 dark:text-amber-200 leading-tight">
                    Lịch & Ca Học
                  </span>
                  <span className="text-[9px] text-amber-600/80 dark:text-amber-400/80 mt-0.5">
                    Thời khóa biểu 7 ngày
                  </span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Primary Dock Bar */}
        <nav 
          aria-label="Thanh điều hướng nổi iOS" 
          className="pointer-events-auto apple-floating-dock px-3 py-2 sm:px-4 sm:py-2.5 flex items-center justify-between touch-manipulation shadow-2xl relative"
        >
          {/* Action 1: Lớp Học (Workspace) */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('workspace');
              setIsMobileSidebarOpen(false);
              setIsCreateDockMenuOpen(false);
            }}
            className={`flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-2xl transition-all duration-200 cursor-pointer active:scale-90 relative ${
              activeTab === 'workspace'
                ? "text-indigo-600 dark:text-indigo-400 font-black"
                : "text-slate-500 dark:text-slate-400 font-medium hover:text-slate-800 dark:hover:text-slate-200"
            }`}
            title="Quản lý lớp học & in phiếu"
          >
            <div className={`p-1.5 rounded-xl transition-all duration-300 ${
              activeTab === 'workspace' ? 'bg-indigo-600 text-white shadow-[0_4px_12px_rgba(79,70,229,0.35)] scale-105' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}>
              <LayoutGrid className={`w-4.5 h-4.5 ${activeTab === 'workspace' ? 'text-white' : ''}`} />
            </div>
            <span className="text-[10px] mt-0.5 tracking-tight leading-none font-bold">Lớp Học</span>
          </button>

          {/* Action 2: Dashboard (Báo Cáo / Thống Kê) */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('dashboard');
              setIsMobileSidebarOpen(false);
              setIsCreateDockMenuOpen(false);
            }}
            className={`flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-2xl transition-all duration-200 cursor-pointer active:scale-90 relative ${
              activeTab === 'dashboard'
                ? "text-indigo-600 dark:text-indigo-400 font-black"
                : "text-slate-500 dark:text-slate-400 font-medium hover:text-slate-800 dark:hover:text-slate-200"
            }`}
            title="Báo cáo & Thống kê doanh thu, sĩ số"
          >
            <div className={`p-1.5 rounded-xl transition-all duration-300 ${
              activeTab === 'dashboard' ? 'bg-indigo-600 text-white shadow-[0_4px_12px_rgba(79,70,229,0.35)] scale-105' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}>
              <LayoutDashboard className={`w-4.5 h-4.5 ${activeTab === 'dashboard' ? 'text-white' : ''}`} />
            </div>
            <span className="text-[10px] mt-0.5 tracking-tight leading-none font-bold">Dashboard</span>
          </button>

          {/* Action 3: Create (Tạo Mới) - Central Primary Elevated Action Button */}
          <div className="flex flex-col items-center justify-center px-1.5 sm:px-3">
            <button
              type="button"
              onClick={() => setIsCreateDockMenuOpen(!isCreateDockMenuOpen)}
              className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl sm:rounded-3xl flex items-center justify-center text-white shadow-[0_6px_20px_rgba(99,102,241,0.5)] transition-all duration-300 cursor-pointer active:scale-90 relative group ${
                isCreateDockMenuOpen
                  ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 rotate-45 scale-105"
                  : "bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-600 hover:scale-105"
              }`}
              title="Tạo mới: Phiếu bài tập, Học sinh, Đề AI, Lịch dạy"
            >
              <Plus className="w-5 h-5 sm:w-6 sm:h-6 transition-transform duration-300" />
            </button>
            <span className="text-[10px] mt-0.5 tracking-tight leading-none font-extrabold text-indigo-600 dark:text-indigo-400">
              Create
            </span>
          </div>

          {/* Action 4: Lịch Dạy (Schedule) */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('schedule');
              setIsMobileSidebarOpen(false);
              setIsCreateDockMenuOpen(false);
            }}
            className={`flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-2xl transition-all duration-200 cursor-pointer active:scale-90 relative ${
              activeTab === 'schedule'
                ? "text-amber-600 dark:text-amber-400 font-black"
                : "text-slate-500 dark:text-slate-400 font-medium hover:text-slate-800 dark:hover:text-slate-200"
            }`}
            title="Lịch dạy & thời khóa biểu"
          >
            <div className={`p-1.5 rounded-xl transition-all duration-300 ${
              activeTab === 'schedule' ? 'bg-amber-600 text-white shadow-[0_4px_12px_rgba(217,119,6,0.35)] scale-105' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}>
              <Clock className={`w-4.5 h-4.5 ${activeTab === 'schedule' ? 'text-white' : ''}`} />
            </div>
            <span className="text-[10px] mt-0.5 tracking-tight leading-none font-bold">Lịch Dạy</span>
          </button>

          {/* Apple Vertical Divider */}
          <div className="h-6 w-px bg-slate-200/80 dark:bg-slate-700/80 mx-0.5 shrink-0" />

          {/* Action 5: Settings (Cài Đặt) */}
          <button
            type="button"
            onClick={() => {
              setProfileModalTab("profile");
              setIsProfileModalOpen(true);
              setIsCreateDockMenuOpen(false);
            }}
            className={`flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-2xl transition-all duration-200 cursor-pointer active:scale-90 relative ${
              isProfileModalOpen
                ? "text-indigo-600 dark:text-indigo-400 font-black"
                : "text-slate-500 dark:text-slate-400 font-medium hover:text-slate-800 dark:hover:text-slate-200"
            }`}
            title="Cài đặt hệ thống, tài khoản & mã VietQR"
          >
            <div className={`p-1.5 rounded-xl transition-all duration-300 ${
              isProfileModalOpen ? 'bg-slate-800 text-white dark:bg-white dark:text-slate-900 shadow-[0_4px_12px_rgba(0,0,0,0.25)] scale-105' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}>
              <Settings className="w-4.5 h-4.5" />
            </div>
            <span className="text-[10px] mt-0.5 tracking-tight leading-none font-bold">Settings</span>
          </button>
        </nav>
      </div>

      {/* App Download / Installation Modal (PWA & Native Guides) */}
      <AppInstallModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        deferredPrompt={deferredPrompt}
        isInstallable={isInstallable}
        triggerPwaInstall={triggerPwaInstall}
      />

      {/* State-Based Room Creation Loading & Error Indicator Banner */}
      <AnimatePresence>
        {(isCreatingRoom || roomErrorCode) && (
          <div className="fixed top-20 right-4 sm:right-6 z-[90] max-w-md w-full px-2">
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              className={`p-4 rounded-2xl shadow-2xl border backdrop-blur-xl ${
                roomErrorCode
                  ? "bg-red-950/95 border-red-700 text-red-100 shadow-red-950/50"
                  : "bg-slate-900/95 border-emerald-500/50 text-slate-100 shadow-emerald-950/50"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 font-bold text-xs uppercase tracking-wider">
                  {isCreatingRoom ? (
                    <div className="w-4 h-4 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin shrink-0" />
                  ) : (
                    <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 animate-bounce" />
                  )}
                  <span>
                    {isCreatingRoom ? "Đang Khởi Tạo Phòng Thi..." : `Mã Lỗi Firestore: [${roomErrorCode}]`}
                  </span>
                </div>
                {roomErrorCode && (
                  <button
                    type="button"
                    onClick={() => { setRoomErrorCode(null); setRoomErrorMessage(null); }}
                    className="p-1 hover:bg-red-900/50 rounded-lg transition text-red-300 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="mt-2 text-xs font-mono space-y-1.5">
                {isCreatingRoom && (
                  <p className="text-emerald-300 font-sans font-medium">{roomCreationStep}</p>
                )}
                {roomErrorCode && (
                  <p className="text-red-200 font-mono text-[11px] bg-red-900/50 p-2.5 rounded-xl border border-red-800/80 leading-relaxed break-words">
                    {roomErrorMessage}
                  </p>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Combined Family Receipt Modal */}
      <CombinedReceiptModal
        isOpen={isCombinedReceiptModalOpen}
        onClose={() => setIsCombinedReceiptModalOpen(false)}
      />

      {/* Zalo Batch Message Sender Modal */}
      <ZaloBatchSenderModal
        isOpen={isZaloBatchModalOpen}
        onClose={() => setIsZaloBatchModalOpen(false)}
        certificates={certificates}
        students={teacherStudents}
        currentUser={currentUser}
        selectedMonth={currentMonth}
        selectedYear={currentYear}
        classesList={classesList}
        drafts={drafts}
      />
    </div>
  );
}
