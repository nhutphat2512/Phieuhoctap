import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  School,
  BookOpen,
  Award,
  FileText,
  CheckCircle2,
  Clock,
  Sparkles,
  Plus,
  Trash2,
  Edit3,
  Download,
  Shuffle,
  Play,
  Pause,
  RotateCcw,
  Star,
  Users,
  Search,
  Check,
  X,
  FileSpreadsheet,
  Zap,
  ChevronRight,
  ClipboardList,
  GraduationCap,
  Crown,
  Trophy,
  Flag,
  Flame,
  Waves,
  Sliders,
  UploadCloud,
  Minus,
  MinusCircle
} from "lucide-react";
import { ExcelImportModal, ImportedStudentItem } from "./ExcelImportModal";

// Duck SVG Component for River Race
const DuckSVG = ({ className = "w-9 h-9", isLeader = false }: { className?: string; isLeader?: boolean }) => (
  <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <ellipse cx="32" cy="52" rx="26" ry="6" fill="#38BDF8" fillOpacity="0.35" className="animate-pulse" />
    <ellipse cx="32" cy="52" rx="18" ry="4" fill="#0284C7" fillOpacity="0.5" />
    {isLeader && (
      <circle cx="32" cy="30" r="26" stroke="#F59E0B" strokeWidth="2.5" strokeDasharray="4 4" fill="none" className="animate-spin" />
    )}
    <path d="M14 36C14 26 24 22 36 22C46 22 54 26 54 36C54 46 42 50 32 50C20 50 14 44 14 36Z" fill="#FACC15" />
    <path d="M24 34C24 30 32 30 38 34C38 40 30 42 24 34Z" fill="#EAB308" />
    <path d="M14 34C10 30 8 32 6 36C10 38 12 38 14 34Z" fill="#FACC15" />
    <circle cx="44" cy="20" r="11" fill="#FACC15" />
    <circle cx="47" cy="18" r="2.2" fill="#0F172A" />
    <circle cx="48" cy="17" r="0.8" fill="#FFFFFF" />
    <path d="M52 20C58 19 62 21 60 25C56 26 52 24 52 20Z" fill="#F97316" />
    <path d="M42 9C44 5 46 6 45 10" stroke="#FACC15" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

// Lily Pad SVG Component
const LilyPadSVG = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <path d="M16 2A14 14 0 1 0 29.8 18L16 16V2Z" fill="#10B981" fillOpacity="0.75" />
    <circle cx="16" cy="16" r="2" fill="#047857" />
  </svg>
);
import { useStore } from "../../store";

// Mock student grade entry for school class
interface SchoolClass {
  id: string;
  name: string;
  role: "Chủ nhiệm" | "Bộ môn";
  gradeLevel: string;
}

const INITIAL_CLASSES: SchoolClass[] = [];

const INITIAL_SUBJECTS: string[] = [
  "Toán Học",
  "Ngữ Văn / Tiếng Việt",
  "Tiếng Anh",
  "Vật Lý",
  "Hóa Học",
  "Sinh Học",
  "Khoa Học Tự Nhiên",
  "Lịch Sử",
  "Địa Lý",
  "Lịch Sử & Địa Lý",
  "Tin Học",
  "Công Nghệ",
  "Giáo Dục Công Dân",
  "Kinh Tế & Pháp Luật",
  "Đạo Đức",
  "Tự Nhiên & Xã Hội",
  "Khoa Học",
  "Âm Nhạc",
  "Mỹ Thuật",
  "Giáo Dục Thể Chất",
  "Hoạt Động Trải Nghiệm",
  "Giáo Dục Quốc Phòng & An Ninh"
];

interface SchoolGradeItem {
  id: string;
  name: string;
  sbd: string;
  tx1: number | string;
  tx2: number | string;
  tx3: number | string;
  gk: number | string;
  ck: number | string;
  behavior: "Tốt" | "Khá" | "Đạt" | "Cần cố gắng";
  comment: string;
  stars: number;
  penalties?: number;
}

// Initial class gradebook
const INITIAL_STUDENTS_GRADEBOOK: SchoolGradeItem[] = [];

// Lesson Plan item 5512
interface LessonPlan5512 {
  id: string;
  week: number;
  period: number;
  title: string;
  grade: string;
  subject: string;
  objectives: string;
  equipment: string;
  steps: {
    transfer: string;
    execution: string;
    report: string;
    conclusion: string;
  };
}

const INITIAL_LESSON_PLANS: LessonPlan5512[] = [
  {
    id: "lp-1",
    week: 1,
    period: 1,
    title: "Tiết 1: Mệnh Đề & Tập Hợp (Chương I)",
    grade: "Lớp 10",
    subject: "Toán Học",
    objectives: "Học sinh hiểu khái niệm mệnh đề toán học, mệnh đề chứa biến và các phép toán tập hợp.",
    equipment: "Máy chiếu, phiếu học tập nhóm, thước kẻ, máy tính bỏ túi.",
    steps: {
      transfer: "GV giao câu hỏi tình huống: Hãy chỉ ra câu nào trong các câu sau là đúng hoặc sai rõ ràng.",
      execution: "HS thảo luận theo nhóm 4 người trong 5 phút, ghi kết quả ra bảng phụ.",
      report: "Đại diện nhóm 1 và nhóm 3 lên bảng trình bày, các nhóm khác nhận xét phản biện.",
      conclusion: "GV chốt kiến thức chuẩn về mệnh đề, cho điểm cộng nhóm có lời giải chính xác nhất."
    }
  }
];

export function SchoolTeachingTab() {
  const { currentUser, addAdminNotification } = useStore();
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };
  const [activeSubTab, setActiveSubTab] = useState<"gradebook" | "lesson_plan" | "in_class_tools" | "duck_race">("gradebook");

  // Classes & Subjects Management State
  const [classList, setClassList] = useState<SchoolClass[]>(INITIAL_CLASSES);
  const [subjectList, setSubjectList] = useState<string[]>(INITIAL_SUBJECTS);

  // Selected Class & Subject
  const [selectedClass, setSelectedClass] = useState<string>(classList[0]?.name || "");
  const [selectedSubject, setSelectedSubject] = useState<string>("Toán Học");

  // Manage Classes Modal state
  const [isManageClassesOpen, setIsManageClassesOpen] = useState(false);
  const [newClassName, setNewClassName] = useState("");
  const [newClassRole, setNewClassRole] = useState<"Chủ nhiệm" | "Bộ môn">("Chủ nhiệm");
  const [newClassGrade, setNewClassGrade] = useState("Lớp 10");
  const [editingClassId, setEditingClassId] = useState<string | null>(null);

  // Add Subject state
  const [newSubjectName, setNewSubjectName] = useState("");

  // Student Modal state
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [isExcelImportModalOpen, setIsExcelImportModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<SchoolGradeItem | null>(null);
  const [studentFormName, setStudentFormName] = useState("");
  const [studentFormSbd, setStudentFormSbd] = useState("");
  const [studentFormTx1, setStudentFormTx1] = useState<number | string>("");
  const [studentFormTx2, setStudentFormTx2] = useState<number | string>("");
  const [studentFormTx3, setStudentFormTx3] = useState<number | string>("");
  const [studentFormGk, setStudentFormGk] = useState<number | string>("");
  const [studentFormCk, setStudentFormCk] = useState<number | string>("");
  const [studentFormBehavior, setStudentFormBehavior] = useState<"Tốt" | "Khá" | "Đạt" | "Cần cố gắng">("Tốt");
  const [studentFormComment, setStudentFormComment] = useState("");
  const [studentFormStars, setStudentFormStars] = useState<number>(0);
  const [studentFormPenalties, setStudentFormPenalties] = useState<number>(0);

  // Class Management Handlers
  const handleSaveClass = () => {
    if (!newClassName.trim()) {
      showToast("Vui lòng nhập tên lớp!");
      return;
    }
    const formattedName = newClassName.trim().startsWith("Lớp") ? newClassName.trim() : `Lớp ${newClassName.trim()}`;

    if (editingClassId) {
      setClassList((prev) =>
        prev.map((c) => (c.id === editingClassId ? { ...c, name: formattedName, role: newClassRole, gradeLevel: newClassGrade } : c))
      );
      if (selectedClass === classList.find((c) => c.id === editingClassId)?.name) {
        setSelectedClass(formattedName);
      }
      showToast("Đã cập nhật thông tin lớp thành công!");
    } else {
      const created: SchoolClass = {
        id: `class-${Date.now()}`,
        name: formattedName,
        role: newClassRole,
        gradeLevel: newClassGrade
      };
      setClassList((prev) => [...prev, created]);
      setSelectedClass(created.name);
      if (typeof addAdminNotification === "function") {
        addAdminNotification({
          title: "Lớp học mới được khởi tạo",
          message: `Giáo viên ${currentUser?.name || "Giáo viên"} vừa mở lớp học mới "${created.name}" (${created.role})`,
          type: "classroom_created",
          teacherName: currentUser?.name || "Giáo viên",
          details: `Phân loại: ${created.role} • Khối: ${created.gradeLevel}`
        });
      }
      showToast(`Đã thêm lớp mới: ${created.name} (${created.role})!`);
    }
    setNewClassName("");
    setEditingClassId(null);
  };

  const handleStartEditClass = (c: SchoolClass) => {
    setEditingClassId(c.id);
    setNewClassName(c.name.replace("Lớp ", ""));
    setNewClassRole(c.role);
    setNewClassGrade(c.gradeLevel);
  };

  const handleDeleteClass = (cId: string, cName: string) => {
    const remaining = classList.filter((c) => c.id !== cId);
    setClassList(remaining);
    if (selectedClass === cName) {
      setSelectedClass(remaining.length > 0 ? remaining[0].name : "");
    }
    showToast(`Đã xóa ${cName}`);
  };

  const handleSaveSubject = () => {
    if (!newSubjectName.trim()) return;
    const sub = newSubjectName.trim();
    if (subjectList.includes(sub)) {
      showToast("Môn học này đã có trong danh sách!");
      return;
    }
    setSubjectList((prev) => [...prev, sub]);
    setSelectedSubject(sub);
    setNewSubjectName("");
    showToast(`Đã thêm môn học mới: ${sub}`);
  };

  const handleDeleteSubject = (sub: string) => {
    if (subjectList.length <= 1) {
      showToast("Cần giữ lại ít nhất 1 môn học!");
      return;
    }
    const remaining = subjectList.filter((s) => s !== sub);
    setSubjectList(remaining);
    if (selectedSubject === sub && remaining.length > 0) {
      setSelectedSubject(remaining[0]);
    }
    showToast(`Đã xóa môn ${sub}`);
  };

  // Student Management Handlers
  const handleOpenAddStudent = () => {
    setEditingStudent(null);
    setStudentFormName("");
    setStudentFormSbd(`${selectedClass.replace("Lớp ", "")}-${(students.length + 1).toString().padStart(2, "0")}`);
    setStudentFormTx1("");
    setStudentFormTx2("");
    setStudentFormTx3("");
    setStudentFormGk("");
    setStudentFormCk("");
    setStudentFormBehavior("Tốt");
    setStudentFormComment("Ngoan ngoãn, hoàn thành tốt nhiệm vụ học tập.");
    setStudentFormStars(0);
    setStudentFormPenalties(0);
    setIsStudentModalOpen(true);
  };

  const handleOpenEditStudent = (s: SchoolGradeItem) => {
    setEditingStudent(s);
    setStudentFormName(s.name);
    setStudentFormSbd(s.sbd);
    setStudentFormTx1(s.tx1);
    setStudentFormTx2(s.tx2);
    setStudentFormTx3(s.tx3);
    setStudentFormGk(s.gk);
    setStudentFormCk(s.ck);
    setStudentFormBehavior(s.behavior);
    setStudentFormComment(s.comment);
    setStudentFormStars(s.stars || 0);
    setStudentFormPenalties(s.penalties || 0);
    setIsStudentModalOpen(true);
  };

  const handleSaveStudent = () => {
    if (!studentFormName.trim()) {
      showToast("Vui lòng nhập họ tên học sinh!");
      return;
    }

    if (editingStudent) {
      setStudents((prev) =>
        prev.map((s) =>
          s.id === editingStudent.id
            ? {
                ...s,
                name: studentFormName.trim(),
                sbd: studentFormSbd.trim(),
                tx1: studentFormTx1 !== "" ? Number(studentFormTx1) : "",
                tx2: studentFormTx2 !== "" ? Number(studentFormTx2) : "",
                tx3: studentFormTx3 !== "" ? Number(studentFormTx3) : "",
                gk: studentFormGk !== "" ? Number(studentFormGk) : "",
                ck: studentFormCk !== "" ? Number(studentFormCk) : "",
                behavior: studentFormBehavior,
                comment: studentFormComment,
                stars: studentFormStars,
                penalties: studentFormPenalties
              }
            : s
        )
      );
      showToast(`Đã cập nhật điểm số & thông tin học sinh ${studentFormName.trim()}`);
    } else {
      const created: SchoolGradeItem = {
        id: `s-${Date.now()}`,
        name: studentFormName.trim(),
        sbd: studentFormSbd.trim() || `HS-${Date.now().toString().slice(-4)}`,
        tx1: studentFormTx1 !== "" ? Number(studentFormTx1) : "",
        tx2: studentFormTx2 !== "" ? Number(studentFormTx2) : "",
        tx3: studentFormTx3 !== "" ? Number(studentFormTx3) : "",
        gk: studentFormGk !== "" ? Number(studentFormGk) : "",
        ck: studentFormCk !== "" ? Number(studentFormCk) : "",
        behavior: studentFormBehavior,
        comment: studentFormComment,
        stars: studentFormStars || 0,
        penalties: studentFormPenalties || 0
      };
      setStudents((prev) => [...prev, created]);
      showToast(`Đã thêm học sinh mới: ${created.name}`);
    }
    setIsStudentModalOpen(false);
  };

  const handleImportExcelStudents = (imported: ImportedStudentItem[], mode: 'append' | 'replace') => {
    const formatted: SchoolGradeItem[] = imported.map((item, idx) => ({
      id: `s-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 4)}`,
      name: item.name,
      sbd: item.sbd,
      tx1: item.tx1,
      tx2: item.tx2,
      tx3: item.tx3,
      gk: item.gk,
      ck: item.ck,
      behavior: item.behavior,
      comment: item.comment,
      stars: 0,
      penalties: 0
    }));

    if (mode === 'replace') {
      setStudents(formatted);
      showToast(`📊 Đã nhập và thay thế toàn bộ danh sách ${formatted.length} học sinh từ file Excel!`);
    } else {
      setStudents((prev) => [...prev, ...formatted]);
      showToast(`📊 Đã thêm thành công ${formatted.length} học sinh từ file Excel vào lớp!`);
    }
  };

  const handleDeleteStudent = (sId: string, sName: string) => {
    setStudents((prev) => prev.filter((s) => s.id !== sId));
    showToast(`Đã xóa học sinh ${sName}`);
  };

  // Gradebook State
  const [students, setStudents] = useState<SchoolGradeItem[]>(INITIAL_STUDENTS_GRADEBOOK);
  const [searchTerm, setSearchTerm] = useState("");
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);

  // Lesson Plans State
  const [lessonPlans, setLessonPlans] = useState<LessonPlan5512[]>(INITIAL_LESSON_PLANS);
  const [newLessonTitle, setNewLessonTitle] = useState("");
  const [newLessonObjectives, setNewLessonObjectives] = useState("");
  const [isAiGeneratingPlan, setIsAiGeneratingPlan] = useState(false);

  // In-Class Interactive Tools State
  // 1. Student List Source & Custom Names
  const [studentListSource, setStudentListSource] = useState<"class_roster" | "custom_input">("class_roster");
  const [customStudentsText, setCustomStudentsText] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        const cleanNames = text
          .split(/\r?\n/)
          .map((line) => line.replace(/^[0-9+.\-\s,;\t]+/, "").trim())
          .filter((line) => line.length > 0)
          .join("\n");

        setCustomStudentsText(cleanNames);
        const count = cleanNames.split("\n").filter(Boolean).length;
        showToast(`Đã tải lên ${count} học sinh từ file "${file.name}"!`);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        const cleanNames = text
          .split(/\r?\n/)
          .map((line) => line.replace(/^[0-9+.\-\s,;\t]+/, "").trim())
          .filter((line) => line.length > 0)
          .join("\n");
        setCustomStudentsText(cleanNames);
        const count = cleanNames.split("\n").filter(Boolean).length;
        showToast(`Đã dán ${count} học sinh từ bộ nhớ tạm!`);
      } else {
        showToast("Bộ nhớ tạm đang trống!");
      }
    } catch (err) {
      showToast("Hãy nhấn tổ hợp phím Ctrl+V (Cmd+V) trực tiếp vào ô nhập!");
    }
  };

  const handleClearEmptyLines = () => {
    if (!customStudentsText.trim()) return;
    const cleaned = customStudentsText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
      .join("\n");
    setCustomStudentsText(cleaned);
    showToast("Đã dọn dẹp các dòng trống!");
  };

  // 2. Interactive Mini-Game Race
  const [gameMode, setGameMode] = useState<"duck_race" | "car_race" | "wheel">("duck_race");
  const [isRacing, setIsRacing] = useState(false);
  const [raceDuration, setRaceDuration] = useState<number>(10); // default 10 seconds
  const [raceTimeRemaining, setRaceTimeRemaining] = useState<number>(10);
  const [winnerName, setWinnerName] = useState<string | null>(null);
  const [raceCommentary, setRaceCommentary] = useState<string>("Bấm 'Thả Vịt Xuống Sông' để bốc thăm học sinh ngẫu nhiên!");
  const [racers, setRacers] = useState<Array<{ name: string; progress: number; laneColor: string; rank: number }>>([]);
  const [isCompactView, setIsCompactView] = useState<boolean>(true);
  const [sortByRank, setSortByRank] = useState<boolean>(false);
  const [searchRacerQuery, setSearchRacerQuery] = useState<string>("");

  // Audio synthesizer for immersive racing sound effects
  const playRaceSound = (type: "tick" | "win" | "boost") => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();

      if (type === "tick") {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(280 + Math.random() * 120, ctx.currentTime);
        gain.gain.setValueAtTime(0.03, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.05);
      } else if (type === "boost") {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(400, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.15);
      } else if (type === "win") {
        const notes = [523.25, 659.25, 783.99, 1046.50];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.1);
          gain.gain.setValueAtTime(0.2, ctx.currentTime + idx * 0.1);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.1 + 0.35);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + idx * 0.1);
          osc.stop(ctx.currentTime + idx * 0.1 + 0.35);
        });
      }
    } catch (e) {}
  };

  // 3. Countdown Timer
  const [timerSeconds, setTimerSeconds] = useState(300); // 5 mins
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [customTimerMinutes, setCustomTimerMinutes] = useState<number>(15);
  const [customTimerSeconds, setCustomTimerSeconds] = useState<number>(0);
  const timerRef = useRef<any>(null);

  const formatDisplayTime = (totalSec: number) => {
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (h > 0) {
      return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
    }
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const handleApplyCustomTimer = () => {
    const mins = Math.max(0, customTimerMinutes || 0);
    const secs = Math.max(0, Math.min(59, customTimerSeconds || 0));
    const total = mins * 60 + secs;
    if (total <= 0) {
      showToast("Vui lòng nhập thời gian lớn hơn 0!");
      return;
    }
    setIsTimerRunning(false);
    setTimerSeconds(total);
    showToast(`⏱️ Đã đặt đồng hồ đếm ngược: ${mins} phút ${secs > 0 ? secs + " giây" : ""}`);
  };

  const handleAdjustTimer = (secondsToAdd: number) => {
    setTimerSeconds((prev) => Math.max(0, prev + secondsToAdd));
  };

  useEffect(() => {
    if (isTimerRunning) {
      timerRef.current = setInterval(() => {
        setTimerSeconds((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            setIsTimerRunning(false);
            showToast("🔔 Hết giờ thảo luận làm bài!");
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }

    return () => clearInterval(timerRef.current);
  }, [isTimerRunning]);

  // Calculate Average Score
  const calculateTBM = (s: SchoolGradeItem) => {
    const tx1 = Number(s.tx1) || 0;
    const tx2 = Number(s.tx2) || 0;
    const tx3 = Number(s.tx3) || 0;
    const gk = Number(s.gk) || 0;
    const ck = Number(s.ck) || 0;

    if (!tx1 && !gk && !ck) return "-";
    // Formula: (TX1 + TX2 + TX3 + GK*2 + CK*3) / 8
    const avg = (tx1 + tx2 + tx3 + gk * 2 + ck * 3) / 8;
    return avg.toFixed(1);
  };

  // Add / Subtract Point / Star to student
  const handleAddStar = (sId: string) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === sId ? { ...s, stars: (s.stars || 0) + 1 } : s))
    );
    showToast("⭐ Đã thưởng +1 sao tích cực cho học sinh!");
  };

  const handleSubtractStar = (sId: string) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === sId ? { ...s, stars: Math.max(0, (s.stars || 0) - 1) } : s))
    );
  };

  // Add / Subtract Penalty points for student
  const handleAddPenalty = (sId: string) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === sId ? { ...s, penalties: (s.penalties || 0) + 1 } : s))
    );
    showToast("⚠️ Đã ghi nhận +1 điểm trừ / nhắc nhở cho học sinh!");
  };

  const handleSubtractPenalty = (sId: string) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === sId ? { ...s, penalties: Math.max(0, (s.penalties || 0) - 1) } : s))
    );
  };

  // Get active participants for games
  const getActiveStudentNames = (): string[] => {
    if (studentListSource === "class_roster") {
      const namesFromClass = students.map((s) => s.name.trim()).filter(Boolean);
      if (namesFromClass.length > 0) return namesFromClass;
    }
    const customList = customStudentsText
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);
    return customList;
  };

  // Interactive Game Start Handler (Duck Race / Car Race / Wheel)
  const handleStartRaceGame = () => {
    const allNames = getActiveStudentNames();
    if (allNames.length === 0) {
      showToast("Vui lòng nhập danh sách tên học sinh!");
      return;
    }

    const duration = Math.max(3, raceDuration || 10);
    setIsRacing(true);
    setWinnerName(null);
    setRaceTimeRemaining(duration);

    // Auto switch to compact view if class is large (> 12 students)
    if (allNames.length > 12) {
      setIsCompactView(true);
    }

    // Include ALL students in the class (35, 40, or 50)
    const shuffled = [...allNames].sort(() => 0.5 - Math.random());
    const selected = shuffled;

    // Fairly pre-select winner
    const winningIndex = Math.floor(Math.random() * selected.length);

    const colors = [
      "from-amber-400 to-amber-600",
      "from-rose-400 to-rose-600",
      "from-blue-400 to-blue-600",
      "from-emerald-400 to-emerald-600",
      "from-purple-400 to-purple-600",
      "from-indigo-400 to-indigo-600",
      "from-cyan-400 to-cyan-600",
      "from-orange-400 to-orange-600"
    ];

    // Generate custom speed curve seeds for each racer to create dynamic overtaking
    const racerSeeds = selected.map((name, idx) => ({
      name,
      isWinner: idx === winningIndex,
      freqMultiplier: 1.5 + Math.random() * 2.5,
      phaseOffset: Math.random() * Math.PI * 2,
      boostFactor: idx === winningIndex ? 1.0 : 0.85 + Math.random() * 0.15,
      laneColor: colors[idx % colors.length]
    }));

    let currentRacers = selected.map((name, idx) => ({
      name,
      progress: 0,
      laneColor: colors[idx % colors.length],
      rank: idx + 1
    }));

    setRacers(currentRacers);
    setRaceCommentary(`Đàn vịt đã lao xuống sông! Thời gian đua ${duration}s lướt sóng bứt phá kịch tính...`);

    const startTime = Date.now();
    const durationMs = duration * 1000;
    let audioTickCounter = 0;

    const raceTimer = setInterval(() => {
      const elapsedMs = Date.now() - startTime;
      const progressRatio = Math.min(1, elapsedMs / durationMs);
      const remainingSec = Math.max(0, (durationMs - elapsedMs) / 1000);
      setRaceTimeRemaining(Number(remainingSec.toFixed(1)));

      // Audio tick every ~200ms
      audioTickCounter++;
      if (audioTickCounter % 4 === 0 && progressRatio < 0.95) {
        playRaceSound("tick");
      }

      // Compute realistic progress with sine wave fluctuations for overtaking
      const updatedRacers = racerSeeds.map((seed, idx) => {
        let p = 0;

        if (progressRatio >= 1) {
          // At the end
          p = seed.isWinner ? 100 : Math.min(97, 85 + (idx % 3) * 4);
        } else {
          // Smooth base progression
          const baseProgress = progressRatio * 90;
          // Fluctuation wave causes racer position swapping during race
          const fluctuation = Math.sin(progressRatio * Math.PI * seed.freqMultiplier + seed.phaseOffset) * 12;

          if (seed.isWinner) {
            // Winner starts normal, stays in top pack, then accelerates in the last 25%
            const finishBoost = progressRatio > 0.75 ? Math.pow((progressRatio - 0.75) / 0.25, 2) * 18 : 0;
            p = Math.min(99.5, baseProgress + fluctuation * 0.5 + finishBoost);
          } else {
            p = Math.max(2, Math.min(95, (baseProgress + fluctuation) * seed.boostFactor));
          }
        }

        return {
          name: seed.name,
          progress: Math.max(0, p),
          laneColor: seed.laneColor,
          rank: 1
        };
      });

      // Calculate dynamic ranks
      const sortedByProgress = [...updatedRacers].sort((a, b) => b.progress - a.progress);
      const rankedRacers = updatedRacers.map((r) => {
        const rankIndex = sortedByProgress.findIndex((s) => s.name === r.name);
        return { ...r, rank: rankIndex + 1 };
      });

      setRacers(rankedRacers);

      // Dynamic commentary updates based on leader
      if (sortedByProgress.length > 0 && progressRatio < 0.95) {
        const leader = sortedByProgress[0].name;
        if (progressRatio > 0.75) {
          setRaceCommentary(`CHẶNG CUỐI: Vịt của ${leader} đang tăng tốc nước rút lướt sóng dẫn đầu!`);
        } else if (progressRatio > 0.4) {
          setRaceCommentary(`RƯỢT ĐUỔI NGHẸT THỞ: Vịt của ${leader} vừa bứt phá vươn lên vị trí #1!`);
        }
      }

      if (progressRatio >= 1) {
        clearInterval(raceTimer);
        setIsRacing(false);
        const victorName = racerSeeds[winningIndex].name;
        setWinnerName(victorName);
        setRaceCommentary(`XIN CHÚC MỪNG HỌC SINH CHIẾN THẮNG: ${victorName}!`);
        showToast(`Học sinh bốc thăm trúng tuyển: ${victorName}!`);
        playRaceSound("win");
      }
    }, 50);
  };

  // Auto Generate AI Lesson Plan 5512
  const handleGenerateAiLessonPlan = () => {
    if (!newLessonTitle.trim()) {
      showToast("Vui lòng nhập tên bài dạy trước khi sinh giáo án!");
      return;
    }

    setIsAiGeneratingPlan(true);
    setTimeout(() => {
      const newPlan: LessonPlan5512 = {
        id: `lp-${Date.now()}`,
        week: lessonPlans.length + 1,
        period: lessonPlans.length + 1,
        title: newLessonTitle,
        grade: "Lớp 10",
        subject: selectedSubject,
        objectives: newLessonObjectives || "Học sinh làm chủ kiến thức cốt lõi, phát triển năng lực tự học và giải quyết vấn đề thực tiễn.",
        equipment: "SGK, Máy chiếu projector, Phiếu bài tập phân hóa 3 cấp độ.",
        steps: {
          transfer: "GV chiếu video/hình ảnh thực tế ngắn 2 phút liên quan đến bài học và đặt câu hỏi mở đầu.",
          execution: "HS làm việc độc lập 3 phút, sau đó ghép cặp chia sẻ câu trả lời và ghi nhận ý kiến.",
          report: "GV gọi ngẫu nhiên 2 nhóm đại diện trình bày kết quả lên bảng tương tác.",
          conclusion: "GV tổng kết, chốt kiến thức trọng tâm, giao bài tập luyện tập về nhà trên phiếu."
        }
      };

      setLessonPlans([newPlan, ...lessonPlans]);
      setIsAiGeneratingPlan(false);
      setNewLessonTitle("");
      setNewLessonObjectives("");
      showToast("✨ AI đã biên soạn Kế hoạch bài dạy (KHBD 5512) thành công!");
    }, 1500);
  };

  // Export Gradebook CSV
  const handleExportGradebookCSV = () => {
    let csv = "STT,SBD,Ho_Va_Ten,TX1,TX2,TX3,Giua_Ky,Cuoi_Ky,TBM,Hanh_Kiem,Nhan_Xet,Thuong_Sao,Tru_Diem\n";
    students.forEach((s, idx) => {
      csv += `${idx + 1},${s.sbd},"${s.name}",${s.tx1},${s.tx2},${s.tx3},${s.gk},${s.ck},${calculateTBM(s)},${s.behavior},"${s.comment}",${s.stars || 0},${s.penalties || 0}\n`;
    });

    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Bang_Diem_${selectedClass}_${selectedSubject}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("📊 Đã xuất Bảng điểm chính khóa ra file Excel/CSV thành công!");
  };

  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.sbd.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 relative">
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-5 right-5 z-[999] bg-slate-900 text-white font-extrabold text-xs px-4 py-3 rounded-2xl shadow-xl border border-slate-700 flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Top Banner: School Teaching Focus */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-3xl p-6 shadow-md border border-blue-800/40 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 bg-blue-500/20 border border-blue-400/30 text-blue-300 font-extrabold text-[11px] px-3 py-1 rounded-full uppercase tracking-wider">
              <School className="w-3.5 h-3.5 text-blue-400" />
              <span>Nền Tảng Giảng Dạy Trường Học & Chính Khóa</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Sổ Điện Tử, Giáo Án 5512 & Công Cụ Lớp Học
            </h1>
            <p className="text-xs text-blue-200 font-medium max-w-2xl">
              Hỗ trợ toàn diện cho giáo viên: Sổ điểm Thông tư 22/27, Kế hoạch bài dạy KHBD 5512 và Trò chơi bốc thăm ngẫu nhiên (Đua vịt / Đua xe) sôi nổi tại lớp.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-center shrink-0">
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="bg-white/10 hover:bg-white/20 border border-white/20 text-white font-extrabold text-xs rounded-xl px-3 py-2 cursor-pointer transition-all"
            >
              {classList.map((c) => (
                <option key={c.id} value={c.name} className="text-slate-900">
                  {c.name} ({c.role})
                </option>
              ))}
            </select>

            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="bg-white/10 hover:bg-white/20 border border-white/20 text-white font-extrabold text-xs rounded-xl px-3 py-2 cursor-pointer transition-all"
            >
              {subjectList.map((sub) => (
                <option key={sub} value={sub} className="text-slate-900">
                  Môn {sub}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setEditingClassId(null);
                setNewClassName("");
                setIsManageClassesOpen(true);
              }}
              className="bg-amber-500 hover:bg-amber-600 text-white font-black text-xs rounded-xl px-3 py-2 flex items-center gap-1.5 shadow-md cursor-pointer transition-all hover:scale-105"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Quản Lý Lớp & Môn</span>
            </button>
          </div>
        </div>

        {/* Sub-Tabs Switcher */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => setActiveSubTab("gradebook")}
            className={`px-4 py-2 rounded-xl font-black text-xs transition-all cursor-pointer flex items-center gap-2 ${
              activeSubTab === "gradebook"
                ? "bg-white text-blue-900 shadow-md"
                : "bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            <GraduationCap className="w-4 h-4 text-blue-600" />
            <span>1. Sổ Điểm Điện Tử (TT 22/27)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("lesson_plan")}
            className={`px-4 py-2 rounded-xl font-black text-xs transition-all cursor-pointer flex items-center gap-2 ${
              activeSubTab === "lesson_plan"
                ? "bg-white text-blue-900 shadow-md"
                : "bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            <BookOpen className="w-4 h-4 text-purple-600" />
            <span>2. Giáo Án Điện Tử (KHBD 5512)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("in_class_tools")}
            className={`px-4 py-2 rounded-xl font-black text-xs transition-all cursor-pointer flex items-center gap-2 ${
              activeSubTab === "in_class_tools"
                ? "bg-white text-blue-900 shadow-md"
                : "bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            <Clock className="w-4 h-4 text-emerald-400" />
            <span>3. Đồng Hồ Đếm Giờ Thảo Luận</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("duck_race")}
            className={`px-4 py-2 rounded-xl font-black text-xs transition-all cursor-pointer flex items-center gap-2 ${
              activeSubTab === "duck_race"
                ? "bg-amber-400 text-slate-950 shadow-md font-extrabold"
                : "bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            <Waves className="w-4 h-4 text-amber-300" />
            <span>4. Bốc Thăm & Trò Chơi Đua Vịt Sông</span>
          </button>
        </div>
      </div>

      {/* ------------------- SUB-TAB 1: SỔ ĐIỂM ĐIỆN TỬ (TT 22/27) ------------------- */}
      {activeSubTab === "gradebook" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
            
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h3 className="font-black text-slate-800 dark:text-slate-100 text-base flex items-center gap-2">
                  <Award className="w-5 h-5 text-indigo-600" />
                  Sổ Điểm Điện Tử {selectedClass} - Môn {selectedSubject}
                </h3>
                <p className="text-xs text-slate-400 font-medium">Theo quy chuẩn đánh giá Thông tư 22 (THCS & THPT) / Thông tư 27 (Tiểu học)</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsExcelImportModalOpen(true)}
                  className="px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white font-black text-xs rounded-xl flex items-center gap-1.5 shadow-sm cursor-pointer transition-all hover:scale-105"
                  title="Nhập danh sách học sinh từ file Excel hoặc dán bảng"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>Nhập Từ File Excel</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenAddStudent}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl flex items-center gap-1.5 shadow-sm cursor-pointer transition-all hover:scale-105"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm Học Sinh Mới</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportGradebookCSV}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Xuất File (Excel)</span>
                </button>
              </div>
            </div>

            {/* Search & Filter Bar */}
            <div className="flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-950 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Tìm học sinh theo tên, SBD..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs font-bold"
                />
              </div>

              <div className="text-xs font-bold text-slate-500">
                Sĩ số: <span className="text-indigo-600 dark:text-indigo-400 font-black">{students.length} học sinh</span>
              </div>
            </div>

            {/* Gradebook Table */}
            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-black">
                    <th className="p-3 border-b">STT</th>
                    <th className="p-3 border-b">Họ và tên học sinh</th>
                    <th className="p-3 border-b text-center">TX1</th>
                    <th className="p-3 border-b text-center">TX2</th>
                    <th className="p-3 border-b text-center">TX3</th>
                    <th className="p-3 border-b text-center bg-indigo-50 dark:bg-slate-900 text-indigo-700 dark:text-indigo-300">Giữa Kỳ</th>
                    <th className="p-3 border-b text-center bg-purple-50 dark:bg-slate-900 text-purple-700 dark:text-purple-300">Cuối Kỳ</th>
                    <th className="p-3 border-b text-center bg-emerald-50 dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 font-black">TBM</th>
                    <th className="p-3 border-b text-center">Hạnh Kiểm</th>
                    <th className="p-3 border-b">Nhận Xét Sư Phạm</th>
                    <th className="p-3 border-b text-center bg-amber-50/50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300">Thưởng Sao</th>
                    <th className="p-3 border-b text-center bg-rose-50/50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-300">Cột Trừ</th>
                    <th className="p-3 border-b text-center">Thao Tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={13} className="py-12 text-center text-slate-400">
                        <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p className="font-extrabold text-sm text-slate-600 dark:text-slate-300">Chưa có học sinh nào trong sổ điểm</p>
                        <p className="text-xs text-slate-400 mt-1">Bấm "Thêm Học Sinh Mới" ở trên để bắt đầu nhập danh sách lớp!</p>
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((s, idx) => {
                      const tbm = calculateTBM(s);
                      return (
                        <tr key={s.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="p-3 font-bold text-slate-400">{idx + 1}</td>
                          <td className="p-3">
                            <div className="font-extrabold text-slate-900 dark:text-white">{s.name}</div>
                            <div className="text-[10px] text-slate-400 font-bold">{s.sbd}</div>
                          </td>
                          <td className="p-3 text-center font-bold text-slate-700 dark:text-slate-300">{s.tx1 !== "" ? s.tx1 : "-"}</td>
                          <td className="p-3 text-center font-bold text-slate-700 dark:text-slate-300">{s.tx2 !== "" ? s.tx2 : "-"}</td>
                          <td className="p-3 text-center font-bold text-slate-700 dark:text-slate-300">{s.tx3 !== "" ? s.tx3 : "-"}</td>
                          <td className="p-3 text-center font-extrabold text-indigo-600 dark:text-indigo-400 bg-indigo-50/40 dark:bg-slate-900/40">{s.gk !== "" ? s.gk : "-"}</td>
                          <td className="p-3 text-center font-extrabold text-purple-600 dark:text-purple-400 bg-purple-50/40 dark:bg-slate-900/40">{s.ck !== "" ? s.ck : "-"}</td>
                          <td className="p-3 text-center font-black text-sm text-emerald-600 dark:text-emerald-400 bg-emerald-50/40 dark:bg-slate-900/40">
                            {tbm}
                          </td>
                          <td className="p-3 text-center">
                            <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-extrabold px-2 py-0.5 rounded-full">
                              {s.behavior}
                            </span>
                          </td>
                          <td className="p-3 max-w-xs text-slate-600 dark:text-slate-300 text-[11px] font-medium leading-relaxed">
                            {s.comment}
                          </td>
                          <td className="p-3 text-center">
                            <div className="inline-flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleSubtractStar(s.id)}
                                disabled={!s.stars || s.stars <= 0}
                                className="w-5 h-5 flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-amber-100 hover:text-amber-700 dark:hover:bg-amber-950/60 dark:hover:text-amber-300 disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer transition-colors text-xs font-bold"
                                title="Bớt 1 sao"
                              >
                                <Minus className="w-2.5 h-2.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAddStar(s.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 rounded-xl font-black text-xs hover:scale-105 active:scale-95 cursor-pointer transition-transform shadow-xs"
                                title="Thưởng +1 sao tích cực"
                              >
                                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                                <span>{s.stars || 0}</span>
                              </button>
                            </div>
                          </td>
                          <td className="p-3 text-center">
                            <div className="inline-flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleSubtractPenalty(s.id)}
                                disabled={!s.penalties || s.penalties <= 0}
                                className="w-5 h-5 flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-rose-100 hover:text-rose-700 dark:hover:bg-rose-950/60 dark:hover:text-rose-300 disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer transition-colors text-xs font-bold"
                                title="Bớt 1 điểm trừ"
                              >
                                <Minus className="w-2.5 h-2.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAddPenalty(s.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 rounded-xl font-black text-xs hover:scale-105 active:scale-95 cursor-pointer transition-transform shadow-xs"
                                title="Ghi nhận +1 điểm trừ / nhắc nhở"
                              >
                                <MinusCircle className="w-3.5 h-3.5 text-rose-500" />
                                <span>{s.penalties || 0}</span>
                              </button>
                            </div>
                          </td>
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenEditStudent(s)}
                                className="p-1.5 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-100 cursor-pointer"
                                title="Sửa điểm & thông tin"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteStudent(s.id, s.name)}
                                className="p-1.5 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 rounded-lg hover:bg-rose-100 cursor-pointer"
                                title="Xóa học sinh"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

          </div>
        </motion.div>
      )}

      {/* ------------------- SUB-TAB 2: GIÁO ÁN ĐIỆN TỬ (KHBD 5512) ------------------- */}
      {activeSubTab === "lesson_plan" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* AI Lesson Plan Generator Card */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/50 flex items-center justify-center text-purple-600">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-sm">Biên Soạn Giáo Án KHBD 5512 AI</h3>
                  <p className="text-[11px] text-slate-400 font-medium">Chuẩn cấu trúc 4 bước hoạt động dạy học của Bộ GD&ĐT</p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="space-y-1">
                  <label className="font-extrabold text-slate-700 dark:text-slate-300">Tên Tên Bài Dạy / Tiết Học</label>
                  <input
                    type="text"
                    placeholder="Ví dụ: Tiết 12 - Phương Trình Bậc Hai Nhất Ẩn..."
                    value={newLessonTitle}
                    onChange={(e) => setNewLessonTitle(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-extrabold text-slate-700 dark:text-slate-300">Mục Tiêu Cần Đạt (Yêu cầu cần đạt)</label>
                  <textarea
                    rows={3}
                    placeholder="Nhập yêu cầu cần đạt về năng lực toán học và phẩm chất..."
                    value={newLessonObjectives}
                    onChange={(e) => setNewLessonObjectives(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs font-medium"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleGenerateAiLessonPlan}
                  disabled={isAiGeneratingPlan}
                  className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-black rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  {isAiGeneratingPlan ? (
                    <>
                      <Clock className="w-4 h-4 animate-spin" />
                      <span>Gemini AI Đang Soạn Giáo Án 5512...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-amber-300" />
                      <span>Sinh Giáo Án Chuẩn Công Văn 5512</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Lesson Plans List View */}
            <div className="lg:col-span-7 space-y-4">
              {lessonPlans.map((plan) => (
                <div key={plan.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div>
                      <span className="text-[10px] bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-extrabold px-2.5 py-0.5 rounded-full uppercase">
                        Tuần {plan.week} - Tiết {plan.period} &middot; {plan.grade}
                      </span>
                      <h4 className="font-black text-slate-900 dark:text-white text-base mt-1">{plan.title}</h4>
                    </div>

                    <button
                      type="button"
                      onClick={() => showToast("📥 Đã tải xuống giáo án file Word .docx!")}
                      className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl flex items-center gap-1.5 hover:bg-slate-200 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Xuất File Word</span>
                    </button>
                  </div>

                  {/* 4 Steps KHBD 5512 */}
                  <div className="space-y-3 text-xs">
                    <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1">
                      <span className="font-extrabold text-purple-600 dark:text-purple-400 block">I. CHUYỂN GIAO NHIỆM VỤ DẠY HỌC:</span>
                      <p className="text-slate-600 dark:text-slate-300 font-medium leading-relaxed">{plan.steps.transfer}</p>
                    </div>

                    <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1">
                      <span className="font-extrabold text-blue-600 dark:text-blue-400 block">II. THỰC HIỆN NHIỆM VỤ DẠY HỌC:</span>
                      <p className="text-slate-600 dark:text-slate-300 font-medium leading-relaxed">{plan.steps.execution}</p>
                    </div>

                    <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1">
                      <span className="font-extrabold text-amber-600 dark:text-amber-400 block">III. BÁO CÁO & THẢO LUẬN:</span>
                      <p className="text-slate-600 dark:text-slate-300 font-medium leading-relaxed">{plan.steps.report}</p>
                    </div>

                    <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1">
                      <span className="font-extrabold text-emerald-600 dark:text-emerald-400 block">IV. KẾT LUẬN & ĐÁNH GIÁ:</span>
                      <p className="text-slate-600 dark:text-slate-300 font-medium leading-relaxed">{plan.steps.conclusion}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

          </div>
        </motion.div>
      )}

      {/* ------------------- SUB-TAB 4: BỐC THĂM & TRÒ CHƠI ĐUA VỊT SÔNG ------------------- */}
      {activeSubTab === "duck_race" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 w-full">
          
          {/* TOP PANEL: Configuration & Race Launcher Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center text-amber-500 shrink-0 shadow-xs">
                  <Waves className="w-5 h-5 text-amber-500" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-sm sm:text-base flex items-center gap-2">
                    <span>Cấu Hình Bốc Thăm & Trò Chơi Đua Vịt Sông</span>
                    <span className="text-[10px] bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300 font-extrabold px-2 py-0.5 rounded-full border border-sky-200 dark:border-sky-800">
                      Hỗ trợ 30 - 50 HS
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 font-medium">Bốc thăm học sinh ngẫu nhiên kịch tính bằng đua vịt vượt sóng</p>
                </div>
              </div>

              {/* Start Race Button */}
              <button
                type="button"
                onClick={handleStartRaceGame}
                disabled={isRacing}
                className="w-full lg:w-auto px-6 py-3.5 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-700 text-white font-black text-sm rounded-2xl shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-[1.02] shrink-0"
              >
                <Flame className={`w-5 h-5 ${isRacing ? "animate-bounce text-yellow-200" : ""}`} />
                <span>{isRacing ? `Đàn Vịt Đang Lướt Sóng (${raceTimeRemaining}s)...` : "Thả Vịt Xuống Sông - Bắt Đầu Đua!"}</span>
              </button>
            </div>

            {/* Controls Row: Student Source & Duration */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              
              {/* Student Source Selector */}
              <div className="md:col-span-7 space-y-1.5">
                <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span>1. Nguồn Danh Sách Học Sinh</span>
                  <span className="text-[10px] text-slate-400 font-medium">Lớp hiện tại: {selectedClass}</span>
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl">
                  <button
                    type="button"
                    onClick={() => setStudentListSource("class_roster")}
                    className={`py-2 px-3 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      studentListSource === "class_roster"
                        ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"
                        : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Lớp {selectedClass} ({students.length} HS)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStudentListSource("custom_input")}
                    className={`py-2 px-3 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      studentListSource === "custom_input"
                        ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"
                        : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Nhập Tự Do</span>
                  </button>
                </div>
              </div>

              {/* Race Duration Config */}
              <div className="md:col-span-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300">2. Thời Gian Đua</label>
                  <span className="text-[11px] font-black text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-900 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-amber-500" />
                    <span>{raceDuration}s</span>
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {[5, 10, 15, 20].map((dur) => (
                    <button
                      key={dur}
                      type="button"
                      onClick={() => setRaceDuration(dur)}
                      className={`py-2 rounded-xl text-xs transition-all cursor-pointer ${
                        raceDuration === dur
                          ? "bg-amber-500 text-white font-black shadow-sm"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold hover:bg-slate-200 dark:hover:bg-slate-700"
                      }`}
                    >
                      {dur}s
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Custom Input Textarea if selected */}
            {studentListSource === "custom_input" && (
              <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                {/* Hidden File Input */}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept=".txt,.csv,.tsv,.xlsx,.xls,.docx,.doc"
                  className="hidden"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                      Danh Sách Học Sinh Tham Gia (Mỗi dòng một tên):
                    </label>
                    <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-900/60">
                      {customStudentsText.split(/\r?\n/).filter((s) => s.trim().length > 0).length} học sinh
                    </span>
                  </div>

                  {/* Toolbar buttons for Clipboard Paste, File Upload, Clear */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={handlePasteFromClipboard}
                      className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-bold text-xs rounded-xl border border-blue-200/80 dark:border-blue-800/80 transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                      title="Dán danh sách đã copy từ Excel hoặc Word"
                    >
                      <ClipboardList className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      <span>Dán từ Bộ Nhớ Tạm</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 font-bold text-xs rounded-xl border border-emerald-200/80 dark:border-emerald-800/80 transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                      title="Tải file chứa danh sách lớp từ máy tính (.txt, .csv, .xlsx)"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Tải File Lên (.xlsx, .txt, .csv)</span>
                    </button>

                    {customStudentsText.trim() && (
                      <>
                        <button
                          type="button"
                          onClick={handleClearEmptyLines}
                          className="px-2 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold text-xs rounded-xl transition-all flex items-center gap-1 cursor-pointer"
                          title="Làm sạch danh sách"
                        >
                          <Sparkles className="w-3 h-3 text-amber-500" />
                          <span>Lọc dòng trống</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setCustomStudentsText("")}
                          className="px-2 py-1.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-bold text-xs rounded-xl transition-all flex items-center gap-1 cursor-pointer"
                          title="Xóa tất cả"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Xóa trắng</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Textarea */}
                <textarea
                  rows={5}
                  value={customStudentsText}
                  onChange={(e) => setCustomStudentsText(e.target.value)}
                  placeholder={"1. Nguyễn Văn A\n2. Trần Thị B\n3. Lê Văn C\n\n(Mẹo: Bấm nút 'Dán từ Bộ Nhớ Tạm' hoặc 'Tải File Lên' ở trên để điền nhanh từ Excel / Word)"}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 shadow-inner"
                />
              </div>
            )}
          </div>

          {/* BOTTOM PANEL: Gamified River Race Arena - Full Width */}
          <div className="w-full space-y-6">
              
              {/* Racetrack River Card */}
              <div className="bg-gradient-to-b from-cyan-950 via-sky-900 to-blue-950 border-2 border-sky-600/40 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4 text-white relative overflow-hidden">
                
                {/* River Waves Water Surface Background Decor */}
                <div className="absolute inset-0 opacity-15 pointer-events-none overflow-hidden">
                  <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 1200 400" fill="none">
                    <path d="M0 100 C 300 150, 600 50, 1200 100 L 1200 400 L 0 400 Z" fill="#0284C7" />
                    <path d="M0 200 C 400 250, 800 150, 1200 200 L 1200 400 L 0 400 Z" fill="#0891B2" />
                  </svg>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-sky-800/80 pb-3 gap-3 relative z-10">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-sky-500/20 border border-sky-400/30 rounded-xl text-sky-300">
                      <Waves className="w-5 h-5 animate-pulse" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-sm text-sky-200">Đường Đua Vịt Trên Sông Nước</h3>
                      <p className="text-[11px] text-sky-300/80 font-medium">{raceCommentary}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isRacing && (
                      <span className="text-[11px] bg-emerald-500/20 text-emerald-300 font-black px-3 py-1 rounded-full border border-emerald-500/40 animate-pulse font-mono flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-emerald-400 animate-spin" />
                        <span>Còn lại: {raceTimeRemaining}s</span>
                      </span>
                    )}
                    <span className="text-[10px] bg-sky-500/20 text-sky-200 font-extrabold px-2.5 py-1 rounded-full border border-sky-400/30 flex items-center gap-1">
                      <DuckSVG className="w-4 h-4" />
                      <span>{racers.length > 0 ? `${racers.length} Vịt Đua` : "Đua Vịt Sông"}</span>
                    </span>
                  </div>
                </div>

                {/* Toolbar Controls for Large Classes (30-50 HS) */}
                {racers.length > 0 && (
                  <div className="p-2.5 bg-sky-950/70 border border-sky-700/50 rounded-2xl flex flex-wrap items-center justify-between gap-2 text-xs relative z-10 backdrop-blur-sm">
                    <div className="flex items-center gap-2">
                      {/* Compact View Toggle */}
                      <button
                        type="button"
                        onClick={() => setIsCompactView(!isCompactView)}
                        className={`px-2.5 py-1 rounded-xl font-bold text-[11px] border transition-all cursor-pointer flex items-center gap-1 ${
                          isCompactView
                            ? "bg-amber-500 text-slate-900 border-amber-400 shadow-sm font-black"
                            : "bg-sky-900/60 text-sky-200 border-sky-700 hover:bg-sky-800"
                        }`}
                        title="Bật/Tắt chế độ hiển thị siêu gọn dành cho lớp đông 30 - 50 học sinh"
                      >
                        <Sliders className="w-3.5 h-3.5" />
                        <span>{isCompactView ? "⚡ Chế độ gọn (30-50 HS)" : "🌊 Chế độ tiêu chuẩn"}</span>
                      </button>

                      {/* Sort by Rank Toggle */}
                      <button
                        type="button"
                        onClick={() => setSortByRank(!sortByRank)}
                        className={`px-2.5 py-1 rounded-xl font-bold text-[11px] border transition-all cursor-pointer flex items-center gap-1 ${
                          sortByRank
                            ? "bg-amber-500 text-slate-900 border-amber-400 shadow-sm font-black"
                            : "bg-sky-900/60 text-sky-200 border-sky-700 hover:bg-sky-800"
                        }`}
                        title="Xếp tự động theo thứ hạng dẫn đầu"
                      >
                        <Trophy className="w-3.5 h-3.5 text-amber-300" />
                        <span>{sortByRank ? "🏆 Xếp theo thứ hạng" : "📋 Theo danh sách"}</span>
                      </button>
                    </div>

                    {/* Quick Search Student Name in Class */}
                    {racers.length > 10 && (
                      <div className="relative flex-1 min-w-[130px] max-w-[180px]">
                        <Search className="w-3.5 h-3.5 text-sky-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={searchRacerQuery}
                          onChange={(e) => setSearchRacerQuery(e.target.value)}
                          placeholder="Tìm tên học sinh..."
                          className="w-full bg-sky-900/80 border border-sky-700 rounded-xl pl-8 pr-2 py-1 text-[11px] font-medium text-white placeholder-sky-400 focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Sticky Top 3 Leaderboard Banner */}
                {racers.length > 0 && (
                  <div className="p-2.5 bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-amber-500/20 border border-amber-400/40 rounded-2xl flex items-center justify-between text-xs relative z-10 backdrop-blur-md">
                    <div className="flex items-center gap-1.5 font-black text-amber-300 text-[11px] uppercase tracking-wider">
                      <Crown className="w-4 h-4 text-amber-400 animate-bounce" />
                      <span>Top 3 Dẫn Đầu:</span>
                    </div>

                    <div className="flex items-center gap-2 overflow-x-auto text-[11px] font-extrabold">
                      {[...racers].sort((a, b) => a.rank - b.rank).slice(0, 3).map((topRacer, i) => (
                        <div
                          key={i}
                          className={`px-2.5 py-0.5 rounded-lg border flex items-center gap-1 whitespace-nowrap shadow-xs ${
                            topRacer.rank === 1
                              ? "bg-amber-400 text-slate-950 border-amber-300 font-black"
                              : topRacer.rank === 2
                              ? "bg-slate-200 text-slate-900 border-slate-300 font-black"
                              : "bg-amber-800 text-amber-100 border-amber-700 font-bold"
                          }`}
                        >
                          <span>{topRacer.rank === 1 ? "🥇 #1" : topRacer.rank === 2 ? "🥈 #2" : "🥉 #3"}</span>
                          <span>{topRacer.name}</span>
                          <span className="opacity-80 font-mono text-[10px]">({Math.floor(topRacer.progress)}%)</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Winner Celebration Modal Overlay */}
                {winnerName && (
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="p-6 bg-gradient-to-br from-amber-500 via-orange-500 to-amber-600 rounded-3xl text-center space-y-3 shadow-2xl border-2 border-yellow-300 relative z-20"
                  >
                    <Trophy className="w-14 h-14 text-yellow-100 mx-auto animate-bounce drop-shadow-lg" />
                    <span className="text-[11px] bg-slate-900 text-yellow-300 font-black px-4 py-1 rounded-full uppercase tracking-widest border border-yellow-400/50 flex items-center justify-center gap-1.5 w-max mx-auto">
                      <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
                      HỌC SINH ĐƯỢC CHỌN LÊN BẢNG
                    </span>
                    <h2 className="text-3xl sm:text-4xl font-black text-white drop-shadow-md">
                      {winnerName}
                    </h2>
                    <p className="text-xs text-amber-100 font-extrabold flex items-center justify-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-yellow-200" />
                      Xin chúc mừng! Mời em lên trả lời câu hỏi bài học hôm nay.
                    </p>
                  </motion.div>
                )}

                {/* River Bank Top Edge Decor */}
                <div className="flex justify-between items-center px-2 py-1 text-[10px] font-extrabold text-emerald-400/80 border-b border-sky-800/50">
                  <div className="flex items-center gap-2">
                    <LilyPadSVG className="w-5 h-5" />
                    <span>BỜ SÔNG XUẤT PHÁT</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span>ĐÍCH ĐẾN BỐC THĂM</span>
                    <LilyPadSVG className="w-5 h-5" />
                  </div>
                </div>

                {/* River Water Lanes Container (Expanded Height up to 720px for Large Classes) */}
                <div className="space-y-2.5 py-2 relative z-10 max-h-[650px] sm:max-h-[720px] min-h-[380px] overflow-y-auto pr-2 custom-scrollbar">
                  {racers.length === 0 ? (
                    <div className="py-14 text-center space-y-3">
                      <Flag className="w-10 h-10 text-sky-400 mx-auto animate-pulse" />
                      <p className="text-xs text-sky-200 font-extrabold">Bấm "Thả Vịt Xuống Sông - Bắt Đầu Đua!" để khởi động đường đua kịch tính!</p>
                    </div>
                  ) : (
                    (() => {
                      let list = [...racers];
                      if (searchRacerQuery.trim()) {
                        list = list.filter((r) => r.name.toLowerCase().includes(searchRacerQuery.toLowerCase().trim()));
                      }
                      if (sortByRank) {
                        list.sort((a, b) => a.rank - b.rank);
                      }

                      if (list.length === 0) {
                        return (
                          <div className="py-8 text-center text-xs font-bold text-sky-300">
                            Không tìm thấy học sinh tên "{searchRacerQuery}" trên đường đua
                          </div>
                        );
                      }

                      return list.map((racer, idx) => {
                        const isLeader = racer.rank === 1;

                        return (
                          <div key={idx} className="space-y-1">
                            <div className="flex justify-between items-center text-[11px] font-extrabold px-1">
                              <div className="flex items-center gap-2 truncate pr-2">
                                <span
                                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-black flex items-center gap-0.5 shrink-0 ${
                                    racer.rank === 1
                                      ? "bg-amber-400 text-slate-900 shadow-sm"
                                      : racer.rank === 2
                                      ? "bg-slate-300 text-slate-900"
                                      : racer.rank === 3
                                      ? "bg-amber-700 text-white"
                                      : "bg-slate-800 text-sky-300"
                                  }`}
                                >
                                  {racer.rank === 1 ? (
                                    <>
                                      <Crown className="w-3 h-3 text-amber-900" />
                                      <span>#1</span>
                                    </>
                                  ) : (
                                    <>
                                      <Award className="w-3 h-3 opacity-80" />
                                      <span>#{racer.rank}</span>
                                    </>
                                  )}
                                </span>
                                <span className="text-slate-100 font-bold truncate text-[11px] sm:text-xs">{racer.name}</span>
                              </div>

                              <span className="text-amber-400 font-mono font-bold text-[11px] shrink-0">{Math.floor(racer.progress)}%</span>
                            </div>

                            <div
                              className={`${
                                isCompactView ? "h-8" : "h-12"
                              } bg-sky-950/60 rounded-2xl relative overflow-hidden border border-sky-500/30 p-1 flex items-center shadow-inner backdrop-blur-sm transition-all`}
                            >
                              {/* Water Current Lines */}
                              <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:16px_16px]" />

                              {/* Checkered Finish Line Banner Arch */}
                              <div className="absolute right-2.5 top-0 bottom-0 flex flex-col justify-center items-center text-sky-300 font-mono text-xs z-10 bg-sky-900/60 px-1.5 border-l-2 border-dashed border-amber-400">
                                <Flag className={`${isCompactView ? "w-3 h-3" : "w-4 h-4"} text-amber-400 animate-pulse`} />
                                {!isCompactView && <span className="text-[9px] font-black text-amber-300">ĐÍCH</span>}
                              </div>

                              {/* Progress River Water Current Track */}
                              <motion.div
                                className="h-full bg-gradient-to-r from-cyan-600/60 via-sky-500/80 to-blue-600/90 rounded-xl relative transition-all duration-75 border-r-2 border-amber-300"
                                style={{ width: `${Math.max(10, racer.progress)}%` }}
                              >
                                {/* Duck Swimming on Water Surface */}
                                <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 flex items-center gap-0.5 drop-shadow-lg z-20">
                                  {isRacing && isLeader && (
                                    <Flame className={`${isCompactView ? "w-3 h-3" : "w-4 h-4"} text-orange-400 animate-bounce`} />
                                  )}
                                  <DuckSVG
                                    className={`${isCompactView ? "w-6 h-6" : "w-9 h-9"} ${isRacing ? "animate-pulse" : ""}`}
                                    isLeader={isLeader}
                                  />
                                </div>
                              </motion.div>
                            </div>
                          </div>
                        );
                      });
                    })()
                  )}
                </div>
              </div>
            </div>
        </motion.div>
      )}

      {/* ------------------- SUB-TAB 3: ĐỒNG HỒ ĐẾM GIỜ THẢO LUẬN ------------------- */}
      {activeSubTab === "in_class_tools" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 w-full">
          {/* Group Activity Countdown Timer */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4 text-center">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-2 text-left">
                    <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/50 flex items-center justify-center text-blue-600">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-sm">Đồng Hồ Đếm Ngược Thảo Luận Nhóm</h3>
                      <p className="text-[11px] text-slate-400 font-medium">Chiếu trên bảng máy chiếu cho cả lớp làm bài</p>
                    </div>
                  </div>
                </div>

                {/* Big Timer Display */}
                <div className="py-6 px-4 bg-slate-900 text-white rounded-3xl space-y-4 font-mono shadow-inner border border-slate-800">
                  <div className="text-4xl sm:text-6xl font-black tracking-widest text-emerald-400 drop-shadow-md">
                    {formatDisplayTime(timerSeconds)}
                  </div>

                  {/* Preset Buttons for common classroom durations */}
                  <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                    {[
                      { label: "3p", sec: 180 },
                      { label: "5p", sec: 300 },
                      { label: "10p", sec: 600 },
                      { label: "15p", sec: 900 },
                      { label: "20p", sec: 1200 },
                      { label: "30p", sec: 1800 },
                      { label: "45p", sec: 2700 },
                      { label: "60p", sec: 3600 }
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setIsTimerRunning(false);
                          setTimerSeconds(preset.sec);
                          setCustomTimerMinutes(preset.sec / 60);
                          setCustomTimerSeconds(0);
                        }}
                        className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          timerSeconds === preset.sec
                            ? "bg-emerald-500 text-slate-950 font-black shadow-sm"
                            : "bg-white/10 hover:bg-white/20 text-white"
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  {/* Quick Adjust Buttons (+/-) */}
                  <div className="flex flex-wrap justify-center items-center gap-2 pt-1 text-xs">
                    <span className="text-[11px] font-bold text-slate-400">Chỉnh nhanh:</span>
                    <button
                      type="button"
                      onClick={() => handleAdjustTimer(-300)}
                      className="px-2.5 py-1 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 rounded-xl text-[11px] font-bold cursor-pointer"
                    >
                      -5p
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAdjustTimer(-60)}
                      className="px-2.5 py-1 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 rounded-xl text-[11px] font-bold cursor-pointer"
                    >
                      -1p
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAdjustTimer(60)}
                      className="px-2.5 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 rounded-xl text-[11px] font-bold cursor-pointer"
                    >
                      +1p
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAdjustTimer(300)}
                      className="px-2.5 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 rounded-xl text-[11px] font-bold cursor-pointer"
                    >
                      +5p
                    </button>
                  </div>
                </div>

                {/* Custom Time Input Box for 20p, 30p, 45p, 90p, etc. */}
                <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5 text-left">
                  <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-blue-500" />
                    <span>Đặt Thời Gian Tự Chọn (Ví dụ 20, 30, 45, 90 phút...)</span>
                  </span>

                  <div className="flex items-center gap-2">
                    <div className="flex-1 flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2">
                      <input
                        type="number"
                        min={0}
                        max={300}
                        value={customTimerMinutes}
                        onChange={(e) => setCustomTimerMinutes(Math.max(0, Number(e.target.value)))}
                        className="w-full text-center text-sm font-black bg-transparent focus:outline-none"
                      />
                      <span className="text-xs font-extrabold text-slate-400">Phút</span>
                    </div>

                    <span className="font-bold text-slate-400">:</span>

                    <div className="flex-1 flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2">
                      <input
                        type="number"
                        min={0}
                        max={59}
                        value={customTimerSeconds}
                        onChange={(e) => setCustomTimerSeconds(Math.max(0, Math.min(59, Number(e.target.value))))}
                        className="w-full text-center text-sm font-black bg-transparent focus:outline-none"
                      />
                      <span className="text-xs font-extrabold text-slate-400">Giây</span>
                    </div>

                    <button
                      type="button"
                      onClick={handleApplyCustomTimer}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-black text-xs rounded-xl shadow-sm transition-all cursor-pointer whitespace-nowrap"
                    >
                      Áp Dụng
                    </button>
                  </div>
                </div>

                {/* Timer Controls */}
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsTimerRunning(!isTimerRunning)}
                    className={`flex-1 py-3.5 font-black rounded-2xl shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all ${
                      isTimerRunning
                        ? "bg-amber-500 hover:bg-amber-600 text-white"
                        : "bg-emerald-600 hover:bg-emerald-700 text-white"
                    }`}
                  >
                    {isTimerRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                    <span>{isTimerRunning ? "Tạm Dừng" : "Bắt Đầu Đếm Ngược"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsTimerRunning(false);
                      setTimerSeconds(300);
                    }}
                    className="p-3.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-2xl hover:bg-slate-200 cursor-pointer"
                    title="Đặt lại 5 phút"
                  >
                    <RotateCcw className="w-5 h-5" />
                  </button>
                </div>
              </div>
        </motion.div>
      )}

      {/* ------------------- MODAL 1: QUẢN LÝ LỚP CHỦ NHIỆM & BỘ MÔN ------------------- */}
      <AnimatePresence>
        {isManageClassesOpen && (
          <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl max-w-2xl w-full space-y-6 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center font-black">
                    <School className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 dark:text-white text-base">
                      Quản Lý Lớp Dạy & Môn Học
                    </h3>
                    <p className="text-xs text-slate-400 font-medium">Thêm, chỉnh sửa hoặc thiết lập Lớp Chủ Nhiệm / Lớp Bộ Môn</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsManageClassesOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Add/Edit Class */}
              <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-3">
                <h4 className="font-black text-xs text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  {editingClassId ? <Edit3 className="w-3.5 h-3.5 text-blue-600" /> : <Plus className="w-3.5 h-3.5 text-amber-600" />}
                  <span>{editingClassId ? "Chỉnh Sửa Thông Tin Lớp" : "Thêm Lớp Dạy Mới"}</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400">Tên Lớp (ví dụ: 10A1, 11B2)</label>
                    <input
                      type="text"
                      placeholder="10A1"
                      value={newClassName}
                      onChange={(e) => setNewClassName(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400">Vai Trò Dạy</label>
                    <select
                      value={newClassRole}
                      onChange={(e) => setNewClassRole(e.target.value as "Chủ nhiệm" | "Bộ môn")}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold"
                    >
                      <option value="Chủ nhiệm">Lớp Chủ Nhiệm</option>
                      <option value="Bộ môn">Lớp Bộ Môn</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400">Khối Lớp (Cấp 1, 2, 3)</label>
                    <select
                      value={newClassGrade}
                      onChange={(e) => setNewClassGrade(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold"
                    >
                      <optgroup label="Cấp 1 (Tiểu Học)">
                        <option value="Lớp 1">Khối 1</option>
                        <option value="Lớp 2">Khối 2</option>
                        <option value="Lớp 3">Khối 3</option>
                        <option value="Lớp 4">Khối 4</option>
                        <option value="Lớp 5">Khối 5</option>
                      </optgroup>
                      <optgroup label="Cấp 2 (THCS)">
                        <option value="Lớp 6">Khối 6</option>
                        <option value="Lớp 7">Khối 7</option>
                        <option value="Lớp 8">Khối 8</option>
                        <option value="Lớp 9">Khối 9</option>
                      </optgroup>
                      <optgroup label="Cấp 3 (THPT)">
                        <option value="Lớp 10">Khối 10</option>
                        <option value="Lớp 11">Khối 11</option>
                        <option value="Lớp 12">Khối 12</option>
                      </optgroup>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  {editingClassId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingClassId(null);
                        setNewClassName("");
                      }}
                      className="px-3 py-1.5 bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
                    >
                      Hủy
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveClass}
                    className="px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-black text-xs rounded-xl shadow-sm cursor-pointer flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>{editingClassId ? "Cập Nhật Lớp" : "Thêm Lớp Mới"}</span>
                  </button>
                </div>
              </div>

              {/* Class List Table */}
              <div className="space-y-2">
                <h4 className="font-black text-xs text-slate-700 dark:text-slate-300">Danh Sách Lớp Đang Giảng Dạy ({classList.length})</h4>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                  {classList.map((c) => (
                    <div key={c.id} className="p-3 bg-white dark:bg-slate-900 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors">
                      <div className="flex items-center gap-3">
                        <span className="font-extrabold text-slate-900 dark:text-white text-xs">{c.name}</span>
                        <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                          c.role === "Chủ nhiệm"
                            ? "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300"
                            : "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                        }`}>
                          {c.role === "Chủ nhiệm" ? <Crown className="w-3 h-3" /> : <BookOpen className="w-3 h-3" />}
                          <span>{c.role === "Chủ nhiệm" ? "Lớp Chủ Nhiệm" : "Lớp Bộ Môn"}</span>
                        </span>
                        <span className="text-[10px] text-slate-400 font-bold">{c.gradeLevel}</span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleStartEditClass(c)}
                          className="p-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 cursor-pointer"
                          title="Chỉnh sửa thông tin"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClass(c.id, c.name)}
                          className="p-1.5 bg-rose-50 text-rose-600 rounded-lg hover:bg-rose-100 cursor-pointer"
                          title="Xóa lớp"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Subject Management Section */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <h4 className="font-black text-xs text-slate-700 dark:text-slate-300">Quản Lý Danh Sách Môn Học Giảng Dạy</h4>
                
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Nhập tên môn học mới (ví dụ: Hóa Học, Ngữ Văn)..."
                    value={newSubjectName}
                    onChange={(e) => setNewSubjectName(e.target.value)}
                    className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold"
                  />
                  <button
                    type="button"
                    onClick={handleSaveSubject}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl shadow-sm cursor-pointer whitespace-nowrap"
                  >
                    + Thêm Môn
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {subjectList.map((sub) => (
                    <div key={sub} className="bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                      <span>Môn {sub}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteSubject(sub)}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsManageClassesOpen(false)}
                  className="px-5 py-2.5 bg-slate-900 text-white font-black text-xs rounded-xl cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ------------------- MODAL 2: THÊM / SỬA HỌC SINH & ĐIỂM SỐ ------------------- */}
      <AnimatePresence>
        {isStudentModalOpen && (
          <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl max-w-xl w-full space-y-5 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center font-black">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 dark:text-white text-base">
                      {editingStudent ? "Chỉnh Sửa Điểm & Hồ Sơ Học Sinh" : `Thêm Học Sinh Mới - ${selectedClass}`}
                    </h3>
                    <p className="text-xs text-slate-400 font-medium">Nhập điểm đánh giá thường xuyên (TX), giữa kỳ (GK) & cuối kỳ (CK)</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsStudentModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400">Họ và tên học sinh *</label>
                    <input
                      type="text"
                      placeholder="Nguyễn Văn A"
                      value={studentFormName}
                      onChange={(e) => setStudentFormName(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400">Số báo danh / Mã HS</label>
                    <input
                      type="text"
                      placeholder="10A1-01"
                      value={studentFormSbd}
                      onChange={(e) => setStudentFormSbd(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold"
                    />
                  </div>
                </div>

                {/* Score Inputs */}
                <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-3">
                  <label className="text-[11px] font-extrabold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider block">
                    Bảng Điểm Môn {selectedSubject}
                  </label>

                  <div className="grid grid-cols-5 gap-2">
                    <div className="space-y-1 text-center">
                      <label className="text-[10px] font-extrabold text-slate-500">TX1</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="10"
                        placeholder="-"
                        value={studentFormTx1}
                        onChange={(e) => setStudentFormTx1(e.target.value)}
                        className="w-full text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2 text-xs font-bold"
                      />
                    </div>

                    <div className="space-y-1 text-center">
                      <label className="text-[10px] font-extrabold text-slate-500">TX2</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="10"
                        placeholder="-"
                        value={studentFormTx2}
                        onChange={(e) => setStudentFormTx2(e.target.value)}
                        className="w-full text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2 text-xs font-bold"
                      />
                    </div>

                    <div className="space-y-1 text-center">
                      <label className="text-[10px] font-extrabold text-slate-500">TX3</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="10"
                        placeholder="-"
                        value={studentFormTx3}
                        onChange={(e) => setStudentFormTx3(e.target.value)}
                        className="w-full text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2 text-xs font-bold"
                      />
                    </div>

                    <div className="space-y-1 text-center">
                      <label className="text-[10px] font-extrabold text-indigo-600">Giữa Kỳ</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="10"
                        placeholder="-"
                        value={studentFormGk}
                        onChange={(e) => setStudentFormGk(e.target.value)}
                        className="w-full text-center bg-indigo-50 dark:bg-slate-900 border border-indigo-200 dark:border-slate-800 rounded-xl py-2 text-xs font-black text-indigo-700"
                      />
                    </div>

                    <div className="space-y-1 text-center">
                      <label className="text-[10px] font-extrabold text-purple-600">Cuối Kỳ</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="10"
                        placeholder="-"
                        value={studentFormCk}
                        onChange={(e) => setStudentFormCk(e.target.value)}
                        className="w-full text-center bg-purple-50 dark:bg-slate-900 border border-purple-200 dark:border-slate-800 rounded-xl py-2 text-xs font-black text-purple-700"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400">Xếp loại Hạnh kiểm / Rèn luyện</label>
                  <select
                    value={studentFormBehavior}
                    onChange={(e) => setStudentFormBehavior(e.target.value as any)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold"
                  >
                    <option value="Tốt">Tốt</option>
                    <option value="Khá">Khá</option>
                    <option value="Đạt">Đạt</option>
                    <option value="Cần cố gắng">Cần cố gắng</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold text-amber-700 dark:text-amber-400 flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                      <span>Thưởng Sao (Tích cực)</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={studentFormStars}
                      onChange={(e) => setStudentFormStars(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full bg-amber-50/40 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60 rounded-xl px-3 py-2 text-xs font-bold text-amber-800 dark:text-amber-300"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold text-rose-700 dark:text-rose-400 flex items-center gap-1">
                      <MinusCircle className="w-3.5 h-3.5 text-rose-500" />
                      <span>Điểm Trừ (Nhắc nhở)</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={studentFormPenalties}
                      onChange={(e) => setStudentFormPenalties(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full bg-rose-50/40 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800/60 rounded-xl px-3 py-2 text-xs font-bold text-rose-800 dark:text-rose-300"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400">Nhận xét sư phạm của giáo viên</label>
                  <textarea
                    rows={2}
                    placeholder="Viết nhận xét về tinh thần học tập, ưu điểm và điểm cần cố gắng..."
                    value={studentFormComment}
                    onChange={(e) => setStudentFormComment(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs font-medium"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsStudentModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-200 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleSaveStudent}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingStudent ? "Lưu Thay Đổi" : "Thêm Học Sinh"}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Excel Import Modal */}
        <ExcelImportModal
          isOpen={isExcelImportModalOpen}
          onClose={() => setIsExcelImportModalOpen(false)}
          classNameTitle={selectedClass}
          subjectTitle={selectedSubject}
          onImportSuccess={handleImportExcelStudents}
        />
      </AnimatePresence>

    </div>
  );
}
