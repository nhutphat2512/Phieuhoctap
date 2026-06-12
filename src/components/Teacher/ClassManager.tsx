import React, { useState, useMemo } from "react";
import { getDaysInMonth } from "date-fns";
import { cn } from "../../lib/utils";
import {
  useStore,
  Certificate,
  Student,
  AttendanceRecord,
  HomeworkStatus,
} from "../../store";
import {
  Search,
  Plus,
  ListChecks,
  Calendar as CalendarIcon,
  CheckSquare,
  Square,
  Download,
  Settings,
  Trash2,
  Edit2,
} from "lucide-react";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import html2canvas from "html2canvas";

interface Props {
  students: Student[];
  onAddNewStudent: (defaultClass?: string) => void;
  onEditStudent: (id: string) => void;
  onEditDraft: (id: string) => void;
  selectedStudentId?: string;
  onSelectStudent: (id: string) => void;
  previewRef: React.RefObject<HTMLDivElement>;
  setIsGeneratingBatch: (val: boolean) => void;
}

const StudentRow = React.memo(
  ({
    student,
    draft,
    record,
    isSelected,
    onSelect,
    onToggleAttendance,
    onCycleHomework,
    onEditDraft,
    onEditStudent,
    onDelete,
  }: {
    student: Student;
    draft: any;
    record: AttendanceRecord | null;
    isSelected: boolean;
    onSelect: (id: string) => void;
    onToggleAttendance: (student: Student) => void;
    onCycleHomework: (student: Student) => void;
    onEditDraft: (id: string) => void;
    onEditStudent: (id: string) => void;
    onDelete: (id: string) => void;
  }) => {
    const presentDaysList = draft?.attendedDays?.filter((r: any) => !r.isAbsent) || [];
    const presentDays = presentDaysList.length;

    return (
      <div
        className={cn(
          "flex items-center p-3 sm:px-4 lg:px-5 border-b border-slate-100 dark:border-slate-800/80 hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors cursor-pointer gap-2 sm:gap-3 lg:gap-4 w-full group relative z-10",
          isSelected && "bg-indigo-50/50 dark:bg-indigo-900/20"
        )}
        onClick={() => onSelect(student.id)}
      >
        {/* Name Column - Đã dọn sạch tag lớp và nút Zalo dư thừa */}
        <div className="flex-[2] min-w-[200px] pr-2">
          <span className="font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm md:text-base block truncate">
            {student.name || "Chưa nhập tên"}
          </span>
        </div>

        {/* Attendance (Compact) */}
        <div className="flex-[1] min-w-[100px] shrink-0 flex flex-col justify-center items-center">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleAttendance(student);
            }}
            className={cn(
              "w-7 h-7 sm:w-8 sm:h-8 rounded-[8px] sm:rounded-[10px] flex items-center justify-center transition-all border cursor-pointer active:scale-95 shadow-sm md:shadow-none shrink-0",
              !record
                ? "bg-white border-slate-200 dark:bg-slate-800 dark:border-slate-700 text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700"
                : !record.isAbsent
                  ? "bg-emerald-50 md:bg-emerald-100 border-emerald-200 text-emerald-600 dark:bg-emerald-990/30 dark:border-emerald-850/80 dark:text-emerald-400 md:hover:bg-emerald-100"
                  : "bg-rose-50 md:bg-rose-100 border-rose-200 text-rose-600 dark:bg-rose-990/30 dark:border-rose-850/80 dark:text-rose-400 md:hover:bg-rose-100"
            )}
            title="Điểm danh"
          >
            {!record ? (
              <Square className="w-3.5 h-3.5 sm:w-4 sm:h-4 opacity-50 text-slate-300 dark:text-slate-500" />
            ) : !record.isAbsent ? (
              <CheckSquare className="w-4.5 h-4.5 sm:w-5 sm:h-5 drop-shadow-sm text-emerald-600 dark:text-emerald-400" />
            ) : (
              <span className="font-extrabold text-[13px] sm:text-[15px] opacity-90 drop-shadow-sm text-rose-600 dark:text-rose-400">X</span>
            )}
          </button>
        </div>
         
        {/* Homework (Compact) */}
        <div className="flex-[1.2] min-w-[120px] shrink-0 flex flex-col justify-center items-center">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCycleHomework(student);
            }}
            className={cn(
              "w-full max-w-[110px] h-7 sm:h-8 px-1 md:px-2 rounded-[8px] sm:rounded-[10px] text-[8px] sm:text-[10px] md:text-[11px] font-extrabold tracking-tight md:tracking-wider transition-all border cursor-pointer active:scale-95 shadow-sm md:shadow-none flex items-center justify-center text-center leading-tight whitespace-nowrap shrink-0",
              !record || record.homework === "none"
                ? "bg-white md:bg-slate-100 border-slate-200 text-slate-400 md:text-slate-500 dark:bg-slate-800 dark:border-slate-700 md:hover:bg-slate-200"
                : record.homework === "done"
                  ? "bg-emerald-50 md:bg-emerald-100 border-emerald-200 text-emerald-600 dark:bg-emerald-990/30 dark:border-emerald-850/80 md:hover:bg-emerald-100"
                  : record.homework === "late"
                    ? "bg-amber-50 md:bg-amber-100 border-amber-200 text-amber-600 dark:bg-amber-990/30 dark:border-amber-850/80 md:hover:bg-amber-100"
                    : "bg-rose-50 md:bg-rose-100 border-rose-200 text-rose-600 dark:bg-rose-990/30 dark:border-rose-850/80 md:hover:bg-rose-100"
            )}
          >
            {!record || record.homework === "none" ? (
               <span>---</span>
            ) : record.homework === "done" ? (
               <>
                 <span className="sm:hidden">XONG</span>
                 <span className="hidden sm:inline">HOÀN THÀNH</span>
               </>
            ) : record.homework === "late" ? (
               <>
                 <span className="sm:hidden">TRỄ</span>
                 <span className="hidden sm:inline">NỘP MUỘN</span>
               </>
            ) : (
               <>
                 <span className="sm:hidden">THIẾU</span>
                 <span className="hidden sm:inline">CHƯA NỘP</span>
               </>
            )}
          </button>
        </div>

        {/* Session count */}
        <div className="flex-[1] min-w-[80px] shrink-0 flex items-center justify-center">
          <span className="font-bold text-slate-700 dark:text-slate-300 text-xs sm:text-sm md:text-base text-center">
            {presentDays}
          </span>
        </div>

        {/* Actions Column - Đã đập bỏ menu 3 chấm, đưa toàn bộ tính năng dàn hàng ngang trực diện bên ngoài bảng */}
        <div className="flex-[2.5] min-w-[250px] shrink-0 flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (student.phone && student.phone.trim()) {
                const cleanPhone = student.phone.replace(/\D/g, "");
                window.open(`https://zalo.me/${cleanPhone}`, "_blank");
              } else {
                const phoneInput = prompt(
                  `Hãy nhập số điện thoại Zalo của phụ huynh bé ${student.name} để hệ thống tự động lưu vào hồ sơ và khởi chạy chat ngay:`,
                  ""
                );
                if (phoneInput && phoneInput.trim()) {
                  const cleanNum = phoneInput.trim();
                  const updatedStudent = { ...student, phone: cleanNum };
                  useStore.getState().updateStudent(updatedStudent);
                  const cleanPhone = cleanNum.replace(/\D/g, "");
                  window.open(`https://zalo.me/${cleanPhone}`, "_blank");
                }
              }
            }}
            className={cn(
              "h-8 px-2 sm:px-2.5 rounded-lg flex items-center justify-center gap-1 text-[10px] sm:text-xs font-bold transition-all active:scale-90 shadow-sm cursor-pointer shrink-0 border",
              student.phone && student.phone.trim()
                ? "bg-[#0068ff] text-white hover:bg-[#005abe] border-[#0068ff]/30"
                : "bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/20 text-blue-500 dark:text-blue-400 border-blue-100 dark:border-transparent"
            )}
            title={
              student.phone && student.phone.trim()
                ? `Mở chat Zalo phụ huynh (${student.phone})`
                : "Chưa có SĐT Zalo phụ huynh - Nhấp để thêm nhanh"
            }
          >
            {student.phone && student.phone.trim() ? (
              <span className="w-4 h-4 rounded-full bg-white text-[#0068ff] flex items-center justify-center font-black text-[10px] select-none shrink-0 shadow-sm">Z</span>
            ) : (
              <span className="w-4 h-4 rounded-full bg-[#0068ff] text-white flex items-center justify-center font-black text-[10px] select-none shrink-0 shadow-sm">Z</span>
            )}
            <span className="hidden sm:inline">Zalo</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEditStudent(student.id);
            }}
            className="h-8 px-2 sm:px-2.5 rounded-lg text-[10px] sm:text-xs font-bold bg-sky-50 text-sky-600 hover:bg-sky-100 dark:bg-sky-950/20 dark:text-sky-400 dark:hover:bg-sky-900/30 border border-sky-100/50 dark:border-transparent transition-all active:scale-90 shadow-sm flex items-center justify-center gap-1 cursor-pointer shrink-0"
            title="Sửa hồ sơ học sinh"
          >
            <Edit2 className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Sửa</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEditDraft(student.id);
            }}
            className="h-8 px-2 sm:px-2.5 rounded-lg text-[10px] sm:text-xs font-bold bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-950/20 dark:text-indigo-400 dark:hover:bg-indigo-900/30 border border-indigo-100/50 dark:border-transparent transition-all active:scale-90 shadow-sm flex items-center justify-center gap-1 cursor-pointer shrink-0"
            title="Nhận xét và tính học phí"
          >
            <Settings className="w-3.5 h-3.5 shrink-0" />
            <span>Phiếu</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(student.id);
            }}
            className="h-8 px-2 sm:px-2.5 rounded-lg text-[10px] sm:text-xs font-bold bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/20 dark:text-rose-400 dark:hover:bg-rose-900/30 border border-rose-100/50 dark:border-transparent transition-all active:scale-90 shadow-sm flex items-center justify-center gap-1 cursor-pointer shrink-0"
            title="Xoá học sinh"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Xoá</span>
          </button>
        </div>
      </div>
    );
  },
);

export function ClassManager({
  students,
  onAddNewStudent,
  onEditStudent,
  onEditDraft,
  selectedStudentId,
  onSelectStudent,
  previewRef,
  setIsGeneratingBatch,
}: Props) {
  const { drafts, updateDraft, config, deleteStudent } = useStore();
  const [searchTerm, setSearchTerm] = useState("");

  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(
    currentDate.getMonth() + 1,
  );
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [selectedDay, setSelectedDay] = useState(currentDate.getDate());

  const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();

  const classes = useMemo(() => {
    const cls = new Set(students.map((s) => s.className).filter(Boolean));
    return Array.from(cls) as string[];
  }, [students]);

  const [selectedClass, setSelectedClass] = useState<string>("");

  React.useEffect(() => {
    if (selectedStudentId) {
      const activeStudent = students.find((s) => s.id === selectedStudentId);
      if (activeStudent && activeStudent.className) {
        setSelectedClass(activeStudent.className);
      }
    }
  }, [selectedStudentId, students]);

  const filteredStudents = useMemo(() => {
    return students
      .filter((s) => {
        const matchSearch =
          s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (s.className &&
            s.className.toLowerCase().includes(searchTerm.toLowerCase()));
        const matchClass = selectedClass ? s.className === selectedClass : true;
        return matchSearch && matchClass;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [students, searchTerm, selectedClass]);

  const getDraftForUpdate = React.useCallback(
    (student: Student) => {
      const draft = drafts[student.id];
      if (draft) return draft;

      return {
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

  const toggleAttendance = React.useCallback(
    (student: Student) => {
      const draft = getDraftForUpdate(student);

      let records = draft.attendedDays ? [...draft.attendedDays] : [];
      const existingIndex = records.findIndex((r) => r.day === selectedDay);

      if (existingIndex >= 0) {
        const existing = records[existingIndex];
        if (!existing.isAbsent) {
          records[existingIndex] = { ...existing, isAbsent: true };
        } else {
          records.splice(existingIndex, 1);
        }
      } else {
        records.push({ day: selectedDay, homework: "none", isAbsent: false });
      }

      updateDraft(student.id, { ...draft, attendedDays: records });
    },
    [selectedDay, getDraftForUpdate, updateDraft],
  );

  const cycleHomework = React.useCallback(
    (student: Student) => {
      const draft = getDraftForUpdate(student);

      let records = draft.attendedDays ? [...draft.attendedDays] : [];
      const existingIndex = records.findIndex((r) => r.day === selectedDay);

      let currentHw: HomeworkStatus = "none";
      if (existingIndex >= 0) {
        currentHw = records[existingIndex].homework;
      }

      const nextHw: HomeworkStatus =
        currentHw === "none"
          ? "done"
          : currentHw === "done"
            ? "late"
            : currentHw === "late"
              ? "not_done"
              : "none";

      if (existingIndex >= 0) {
        records[existingIndex] = {
          ...records[existingIndex],
          homework: nextHw,
        };
      } else {
        records.push({ day: selectedDay, homework: nextHw, isAbsent: false });
      }

      updateDraft(student.id, { ...draft, attendedDays: records });
    },
    [selectedDay, getDraftForUpdate, updateDraft],
  );

  const getRecord = React.useCallback(
    (studentId: string) => {
      const draft = drafts[studentId];
      if (!draft || !draft.attendedDays) return null;
      return draft.attendedDays.find((r) => r.day === selectedDay) || null;
    },
    [drafts, selectedDay],
  );

  const handleBatchDownload = async () => {
    if (!previewRef.current || filteredStudents.length === 0) return;
    setIsGeneratingBatch(true);

    const zip = new JSZip();
    const folder = zip.folder(`PhieuHocTap_Thang${selectedMonth}_Lop`);

    const batchCloneContainer = document.createElement("div");
    batchCloneContainer.style.position = "absolute";
    batchCloneContainer.style.top = "-9999px";
    batchCloneContainer.style.left = "-9999px";
    batchCloneContainer.style.width = "500px";
    batchCloneContainer.style.background = "transparent";
    document.body.appendChild(batchCloneContainer);

    try {
      if (document.fonts) {
        await document.fonts.ready;
      }

      for (const student of filteredStudents) {
        onSelectStudent(student.id);
        await new Promise((resolve) => setTimeout(resolve, 600));

        const element = previewRef.current;
        if (!element) continue;

        const clonedEl = element.cloneNode(true) as HTMLDivElement;
        clonedEl.style.width = "500px";
        clonedEl.style.maxWidth = "500px";
        clonedEl.style.transform = "none";
        clonedEl.style.margin = "0";

        const texts = clonedEl.querySelectorAll("*");
        texts.forEach((el: any) => {
          el.style.boxSizing = "border-box";
          (el.style as any).webkitTextSizeAdjust = "100%";
          (el.style as any).textSizeAdjust = "100%";
          el.style.letterSpacing = "normal";
          el.style.wordSpacing = "normal";
          el.style.textShadow = "none";
          if (el.className && typeof el.className === "string" && el.className.includes("text-transparent")) {
            el.style.webkitTextFillColor = "initial";
            el.style.color = "#0D9488";
            el.style.background = "none";
          }
        });

        batchCloneContainer.appendChild(clonedEl);
        await new Promise((resolve) => setTimeout(resolve, 100));

        const canvas = await html2canvas(clonedEl, {
          scale: 3,
          useCORS: true,
          allowTaint: false,
          backgroundColor: "#f8fafc",
          logging: false,
          width: 500,
          height: clonedEl.offsetHeight,
          windowWidth: 1200,
          ignoreElements: (el) => el.tagName === 'IFRAME',
        });

        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/png"),
        );
        
        if (blob && folder) {
          folder.file(
            `${student.name.replace(/\s+/g, "_")}_Thang${selectedMonth}.png`,
            blob,
          );
        }

        batchCloneContainer.removeChild(clonedEl);
      }

      const zipBlob = await zip.generateAsync({ type: "blob" });
      saveAs(zipBlob, `Danh_Sach_Phieu_Thang_${selectedMonth}.zip`);
    } catch (err) {
      console.error("Lỗi ZIP hàng loạt:", err);
      alert("Đã xảy ra lỗi khi tạo file ZIP. Hãy tải từng file nếu hệ thống bị quá tải.");
    } {
      document.body.removeChild(batchCloneContainer);
      setIsGeneratingBatch(false);
    }
  };

  const [studentToDelete, setStudentToDelete] = useState<string | null>(null);

  const handleDeleteStudent = React.useCallback((id: string) => {
    setStudentToDelete(id);
  }, []);

  const confirmDelete = () => {
    if (studentToDelete) {
      deleteStudent(studentToDelete);
      setStudentToDelete(null);
    }
  };

  const [classToDelete, setClassToDelete] = useState<{
    name: string;
    students: string[];
  } | null>(null);

  const confirmDeleteClass = () => {
    if (classToDelete) {
      classToDelete.students.forEach((id) => deleteStudent(id));
      setClassToDelete(null);
    }
  };

  const groupedStudents = useMemo(() => {
    const groups: Record<string, Student[]> = {};
    filteredStudents.forEach((s) => {
      const c = s.className || "Chưa xếp lớp";
      if (!groups[c]) groups[c] = [];
      groups[c].push(s);
    });
    return groups;
  }, [filteredStudents]);

  return (
    <div className="flex flex-col space-y-4 w-full min-w-0">
      {/* Confirm Delete Student Modal */}
      {studentToDelete && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 w-full max-w-sm shadow-xl animate-in zoom-in-95 fade-in duration-200">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
              Xác nhận xoá
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
              Bạn có chắc chắn muốn xoá học sinh này ra khỏi lớp không? Dữ liệu
              không thể khôi phục.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setStudentToDelete(null)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-750 dark:text-slate-300 rounded-xl font-bold text-sm transition-colors"
              >
                Huỷ
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold text-sm transition-colors shadow-sm"
              >
                Xoá học sinh
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Class Modal */}
      {classToDelete && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 w-full max-w-sm shadow-xl animate-in zoom-in-95 fade-in duration-200">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
              Xác nhận xoá lớp
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
              Bạn có chắc chắn muốn xoá toàn bộ học sinh trong{" "}
              {classToDelete.name} không? Thao tác này không thể khôi phục.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setClassToDelete(null)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-750 dark:text-slate-300 rounded-xl font-bold text-sm transition-colors"
              >
                Huỷ
              </button>
              <button
                onClick={confirmDeleteClass}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold text-sm transition-colors shadow-sm"
              >
                Xoá lớp
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-3 sm:p-4 flex flex-col sm:flex-row gap-4 items-stretch sm:items-end border border-slate-200 dark:border-slate-800 w-full">
        <div className="flex-1 flex flex-col sm:flex-row gap-3 w-full">
          <div className="flex-1 min-w-0">
            <label className="block text-[11px] sm:text-xs font-bold text-slate-500 uppercase mb-1.5 tracking-wide">
              Tháng / Năm
            </label>
            <div className="flex gap-2">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="w-full flex-1 min-w-0 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg pl-2.5 pr-8 py-2.5 text-xs sm:text-sm font-semibold text-slate-805 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-505 cursor-pointer text-center"
              >
                {Array.from({ length: 12 }).map((_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="w-full flex-1 min-w-0 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg pl-2.5 pr-8 py-2.5 text-xs sm:text-sm font-semibold text-slate-805 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-505 cursor-pointer text-center"
              >
                {[
                  currentDate.getFullYear() - 1,
                  currentDate.getFullYear(),
                  currentDate.getFullYear() + 1,
                ].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <label className="block text-[11px] sm:text-xs font-bold text-slate-500 uppercase mb-1.5 tracking-wide">
              Ngày Điểm Danh
            </label>
            <select
              value={selectedDay}
              onChange={(e) => setSelectedDay(Number(e.target.value))}
              className="w-full min-w-0 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg pl-2.5 pr-8 py-2.5 text-xs sm:text-sm font-semibold text-indigo-600 dark:text-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            >
              {Array.from({ length: daysInMonth }).map((_, i) => (
                <option key={i + 1} value={i + 1}>
                  Ngày {i + 1}
                </option>
              ))}
            </select>
          </div>
        </div>
        <button
          onClick={() => onAddNewStudent(selectedClass || undefined)}
          className="bg-indigo-600 hover:bg-indigo-500 w-full sm:w-auto text-white font-medium px-4 py-2.5 rounded-lg text-sm transition-colors flex items-center justify-center gap-2 mt-2 sm:mt-0 ring-1 ring-indigo-500/20 shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" /> Thêm HS
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 relative w-full">
        <div className="relative flex-1">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
            <Search className="w-4 h-4 text-slate-400" />
          </span>
          <input
            type="text"
            placeholder="Tìm học sinh theo tên..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg pl-9 pr-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-sm text-slate-900 dark:text-white transition-all font-medium"
          />
        </div>
        <select
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value)}
          className="w-full sm:w-1/3 min-w-[150px] bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
        >
          <option value="">Tất cả các lớp</option>
          {classes.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* List Table - Thiết lập responsive cuộn ngang bao rộng rãi */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-950 shadow-sm w-full flex flex-col overflow-x-auto custom-scrollbar">
        <div className="min-w-[850px] flex flex-col">
          {/* Table Header */}
          <div className="flex items-center text-[10px] lg:text-[11px] text-slate-500 bg-slate-50/80 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 font-bold p-3 sm:px-4 lg:px-5 gap-2 sm:gap-3 lg:gap-4 uppercase tracking-widest shrink-0 w-full rounded-t-2xl animate-fade-in">
            <div className="flex-[2] min-w-[200px]">Học sinh</div>
            <div className="flex-[1] min-w-[100px] text-center">Điểm danh</div>
            <div className="flex-[1.2] min-w-[120px] text-center">BTVN</div>
            <div className="flex-[1] min-w-[80px] text-center">Số buổi</div>
            <div className="flex-[2.5] min-w-[250px] text-right">Thao tác</div>
          </div>

          {/* Table Body */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800/60 bg-white dark:bg-slate-900/40 w-full flex flex-col min-w-0 shrink-0">
            {filteredStudents.length === 0 ? (
              <div className="px-4 py-12 text-center text-slate-500 font-medium w-full">
                Chưa có học sinh nào.
              </div>
            ) : (
              (Object.entries(groupedStudents) as [string, Student[]][]).map(
                ([className, classStudents]) => (
                  <React.Fragment key={className}>
                    {/* Header Nhóm Lớp phân ranh giới */}
                    <div className="bg-slate-50/50 dark:bg-slate-800/30 px-3 sm:px-4 lg:px-5 py-2 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 w-full">
                      <span className="font-bold text-slate-700 dark:text-slate-300 text-sm flex-1 pr-2">
                        Lớp: {className} <span className="opacity-70 font-medium text-xs ml-1">({classStudents.length} học sinh)</span>
                      </span>
                      <button
                        onClick={() =>
                          setClassToDelete({
                            name: className,
                            students: classStudents.map((s) => s.id),
                          })
                        }
                        className="text-xs font-bold text-rose-500 hover:text-rose-600 flex items-center gap-1.5 transition-colors px-2 py-1 bg-white dark:bg-slate-900 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> <span>Xoá Lớp</span>
                      </button>
                    </div>
                    
                    {/* Render từng dòng học sinh */}
                    {classStudents.map((student) => {
                      const record = getRecord(student.id);
                      const isSelected = selectedStudentId === student.id;
                      const draft = drafts[student.id] || {};
      
                      return (
                        <StudentRow
                          key={student.id}
                          student={student}
                          draft={draft}
                          record={record}
                          isSelected={isSelected}
                          onSelect={onSelectStudent}
                          onToggleAttendance={toggleAttendance}
                          onCycleHomework={cycleHomework}
                          onEditDraft={onEditDraft}
                          onEditStudent={onEditStudent}
                          onDelete={handleDeleteStudent}
                        />
                      );
                    })}
                  </React.Fragment>
                ),
              )
            )}
          </div>
        </div>
      </div>

      {/* Footer controls */}
      <div className="pt-2 flex flex-col sm:flex-row gap-3 w-full">
        <button
          onClick={handleBatchDownload}
          disabled={filteredStudents.length === 0}
          className="flex-1 w-full bg-slate-900 hover:bg-slate-800 text-white disabled:opacity-50 disabled:bg-slate-400 font-medium py-3 px-4 rounded-xl transition-all active:scale-95 text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          <Download className="w-4 h-4" /> Xuất ZIP Nhóm / Lớp hiện tại
        </button>
      </div>
    </div>
  );
}
