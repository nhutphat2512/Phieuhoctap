import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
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
  QrCode,
  Camera,
  Check,
  X,
  Video,
  Volume2,
  Sparkles,
  Printer,
  User,
  Users,
  Clock,
  ArrowRight,
  Cloud,
  History,
  Filter,
  Eye,
  RefreshCw,
  FileText,
  Activity,
  CheckCircle2,
  XCircle,
  MoreVertical,
  ChevronDown,
  ChevronLeft,
  CalendarRange
} from "lucide-react";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { exportNodeToCanvas } from "../../utils/styleExporter";
import QRCode from "qrcode";
import jsQR from "jsqr";
import { CombinedReceiptModal } from "./CombinedReceiptModal";

interface Props {
  students: Student[];
  onAddNewStudent: (defaultClass?: string) => void;
  onEditStudent: (id: string) => void;
  onEditDraft: (id: string) => void;
  selectedStudentId?: string;
  onSelectStudent: (id: string) => void;
  previewRef: React.RefObject<HTMLDivElement>;
  setIsGeneratingBatch: (val: boolean) => void;
  onSwitchToQrTab?: () => void;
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
    onShowStudentCard,
    presentDaysInPeriod,
    periodMode = 'month',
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
    onShowStudentCard: (student: Student) => void;
    presentDaysInPeriod?: number;
    periodMode?: 'month' | 'week' | 'custom';
  }) => {
    const [showDropdown, setShowDropdown] = useState(false);
    const presentDaysList = draft?.attendedDays?.filter((r: any) => !r.isAbsent) || [];
    const presentDays = presentDaysInPeriod !== undefined ? presentDaysInPeriod : presentDaysList.length;

    return (
      <div
        className={cn(
          "border-b border-slate-200/70 dark:border-white/10 bg-white dark:bg-slate-900 hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors cursor-pointer w-full group relative",
          showDropdown ? "z-30" : "z-10",
          isSelected && "bg-indigo-50/80 dark:bg-indigo-950/70 ring-1 ring-inset ring-indigo-500/30"
        )}
        onClick={() => onSelect(student.id)}
      >
        {/* ================= DESKTOP / TABLET ROW (sm and up) ================= */}
        <div className="hidden sm:flex items-center w-full">
          {/* 1. Name Column */}
          <div className="flex-1 min-w-[180px] px-3 sm:px-4 py-2.5 sm:py-3 flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-indigo-500/10 dark:bg-indigo-400/20 text-indigo-700 dark:text-indigo-300 font-black text-xs flex items-center justify-center shrink-0 border border-indigo-500/20">
              {student.name ? (student.name.trim().charAt(student.name.trim().lastIndexOf(' ') + 1) || student.name.charAt(0)) : '?'}
            </div>
            <div className="min-w-0 flex-1 flex flex-col justify-center">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm truncate">
                  {student.name || "Chưa nhập tên"}
                </span>
                {student.paymentMethod === 'package' && (
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded-full text-[9px] font-black tracking-tight shrink-0",
                      (student.packageRemainingSessions ?? 0) <= 2
                        ? "bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300 animate-pulse"
                        : "bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300"
                    )}
                    title={`Học sinh theo gói buổi (còn ${student.packageRemainingSessions ?? 0} buổi)`}
                  >
                    Gói {student.packageRemainingSessions ?? 0}b
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                {draft?.paymentStatus === 'paid' ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                    Đã thu phí
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-500 dark:text-rose-400 whitespace-nowrap">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0 animate-pulse" />
                    Chưa thu phí
                  </span>
                )}
                {student.className && (
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium truncate">
                    • {student.className}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 2. Attendance Column */}
          <div className="w-28 sm:w-32 shrink-0 px-2 py-2 sm:py-2.5 flex items-center justify-center">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleAttendance(student);
              }}
              className={cn(
                "w-full h-8 sm:h-9 px-1 rounded-xl text-xs font-bold transition-all border cursor-pointer active:scale-95 flex items-center justify-center gap-1 shadow-2xs",
                !record
                  ? "bg-slate-100/80 border-slate-200 text-slate-400 dark:bg-slate-800 dark:border-slate-700 hover:bg-slate-200/80"
                  : !record.isAbsent
                    ? "bg-emerald-500 border-emerald-600 text-white shadow-emerald-500/20"
                    : "bg-rose-500 border-rose-600 text-white shadow-rose-500/20"
              )}
              title="Điểm danh"
            >
              {!record ? (
                <span className="text-[11px] font-medium text-slate-400">---</span>
              ) : !record.isAbsent ? (
                <>
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                  <span className="text-[11px] inline">Có mặt</span>
                </>
              ) : (
                <>
                  <X className="w-3.5 h-3.5 stroke-[3]" />
                  <span className="text-[11px] inline">Vắng</span>
                </>
              )}
            </button>
          </div>
           
          {/* 3. Homework Column */}
          <div className="w-24 sm:w-28 shrink-0 px-2 py-2 sm:py-2.5 flex items-center justify-center">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCycleHomework(student);
              }}
              className={cn(
                "w-full h-8 sm:h-9 px-1 rounded-xl text-[10px] sm:text-[11px] font-extrabold tracking-tight transition-all border cursor-pointer active:scale-95 shadow-2xs flex items-center justify-center text-center whitespace-nowrap",
                !record || record.homework === "none"
                  ? "bg-slate-100/70 border-slate-200/70 text-slate-400 dark:bg-slate-800/60 dark:border-slate-700/60"
                  : record.homework === "done"
                    ? "bg-sky-500/15 border-sky-500/30 text-sky-600 dark:text-sky-300 font-black"
                    : record.homework === "late"
                      ? "bg-amber-500/15 border-amber-500/30 text-amber-600 dark:text-amber-300 font-black"
                      : "bg-rose-500/15 border-rose-500/30 text-rose-600 dark:text-rose-300 font-black"
              )}
              title="Trạng thái BTVN"
            >
              {!record || record.homework === "none" ? (
                <span>---</span>
              ) : record.homework === "done" ? (
                <span>XONG</span>
              ) : record.homework === "late" ? (
                <span>TRỄ</span>
              ) : (
                <span>THIẾU</span>
              )}
            </button>
          </div>

          {/* 4. Session count Column */}
          <div className="w-14 sm:w-16 shrink-0 px-1 py-2 sm:py-2.5 flex flex-col items-center justify-center">
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-slate-100 font-black text-xs sm:text-sm flex items-center justify-center font-mono">
              {presentDays}
            </span>
            {periodMode !== 'month' && (
              <span className="text-[8px] font-bold text-indigo-600 dark:text-indigo-400 mt-0.5 whitespace-nowrap">
                kỳ
              </span>
            )}
          </div>

          {/* 5. Actions Column */}
          <div className="w-12 shrink-0 px-1 py-2 sm:py-2.5 flex items-center justify-center relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowDropdown(!showDropdown);
              }}
              className={cn(
                "w-8 h-8 rounded-full transition-all active:scale-95 flex items-center justify-center cursor-pointer",
                showDropdown
                  ? "bg-indigo-600 text-white shadow-md"
                  : "apple-btn-glass text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
              )}
              title="Thao tác chi tiết"
            >
              <MoreVertical className="w-4 h-4 shrink-0" />
            </button>

            {/* Desktop Dropdown Popover */}
            {showDropdown && (
              <>
                <div 
                  className="fixed inset-0 z-40 bg-transparent" 
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowDropdown(false);
                  }}
                />
                <div className="absolute right-0 top-full mt-1.5 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-100 divide-y divide-slate-100 dark:divide-slate-800/80">
                  <div className="py-1 space-y-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const currentStatus = draft?.paymentStatus || 'unpaid';
                        const nextStatus = currentStatus === 'paid' ? 'unpaid' : 'paid';
                        useStore.getState().updateDraft(student.id, {
                          ...draft,
                          paymentStatus: nextStatus
                        });
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-bold rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 flex items-center justify-between cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span className="text-slate-700 dark:text-slate-300">Trạng thái HP:</span>
                      </div>
                      <span className={cn(
                        "px-2 py-0.5 rounded-md text-[10px] font-black whitespace-nowrap shrink-0",
                        draft?.paymentStatus === 'paid'
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                      )}>
                        {draft?.paymentStatus === 'paid' ? "🟢 Đã thu" : "🔴 Còn thiếu"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowDropdown(false);
                        if (student.phone && student.phone.trim()) {
                          const cleanPhone = student.phone.replace(/\D/g, "");
                          window.open(`https://zalo.me/${cleanPhone}`, "_blank");
                        } else {
                          const phoneInput = prompt(
                            `Hãy nhập số điện thoại Zalo của phụ huynh bé ${student.name}:`,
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
                      className="w-full text-left px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-600 rounded-xl flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <span className="w-4 h-4 rounded-full bg-[#0068ff] text-white flex items-center justify-center font-black text-[9px] shrink-0 shadow-xs">Z</span>
                      <span className="truncate">Chat Zalo {student.phone ? `(${student.phone})` : "(Thêm SĐT)"}</span>
                    </button>
                  </div>

                  <div className="py-1 space-y-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowDropdown(false);
                        onEditDraft(student.id);
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:text-indigo-600 rounded-xl flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <FileText className="w-4 h-4 text-indigo-500 shrink-0" />
                      <span>Lập Phiếu & Nhận xét</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowDropdown(false);
                        onEditStudent(student.id);
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-sky-50 dark:hover:bg-sky-950/40 hover:text-sky-600 rounded-xl flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <Edit2 className="w-4 h-4 text-sky-500 shrink-0" />
                      <span>Sửa hồ sơ học sinh</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowDropdown(false);
                        onShowStudentCard(student);
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:text-amber-600 rounded-xl flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <QrCode className="w-4 h-4 text-amber-500 shrink-0" />
                      <span>In thẻ QR điểm danh</span>
                    </button>
                  </div>

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowDropdown(false);
                        onDelete(student.id);
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-4 h-4 text-rose-500 shrink-0" />
                      <span>Xoá học sinh khỏi lớp</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* ================= MOBILE ADAPTIVE ROW (< sm) ================= */}
        <div className="sm:hidden p-3 flex flex-col gap-2.5 w-full">
          {/* Top Line: Info + Buổi + More */}
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-8 h-8 rounded-full bg-indigo-500/10 dark:bg-indigo-400/20 text-indigo-700 dark:text-indigo-300 font-black text-xs flex items-center justify-center shrink-0 border border-indigo-500/20">
                {student.name ? (student.name.trim().charAt(student.name.trim().lastIndexOf(' ') + 1) || student.name.charAt(0)) : '?'}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-bold text-slate-900 dark:text-slate-100 text-sm truncate max-w-[150px]">
                    {student.name || "Chưa nhập tên"}
                  </span>
                  {student.paymentMethod === 'package' && (
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded-full text-[9px] font-black tracking-tight shrink-0",
                        (student.packageRemainingSessions ?? 0) <= 2
                          ? "bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300 animate-pulse"
                          : "bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300"
                      )}
                    >
                      Gói {student.packageRemainingSessions ?? 0}b
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  {draft?.paymentStatus === 'paid' ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                      Đã thu
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-500 dark:text-rose-400 whitespace-nowrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0 animate-pulse" />
                      Chưa thu
                    </span>
                  )}
                  {student.className && (
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium truncate">
                      • {student.className}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Session badge + Thao tác */}
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-slate-200 font-black text-xs font-mono">
                {presentDays}b
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowDropdown(true);
                }}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center active:scale-95 cursor-pointer"
                title="Thao tác"
              >
                <MoreVertical className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Bottom Action Bar: Điểm danh & BTVN (Thumb-friendly iOS buttons) */}
          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleAttendance(student);
              }}
              className={cn(
                "h-9 px-2 rounded-xl text-xs font-bold transition-all border cursor-pointer active:scale-95 flex items-center justify-center gap-1.5 shadow-2xs",
                !record
                  ? "bg-slate-100 border-slate-200 text-slate-500 dark:bg-slate-800 dark:border-slate-700"
                  : !record.isAbsent
                    ? "bg-emerald-500 border-emerald-600 text-white shadow-emerald-500/20"
                    : "bg-rose-500 border-rose-600 text-white shadow-rose-500/20"
              )}
            >
              {!record ? (
                <span className="text-slate-400 font-medium">Điểm danh: ---</span>
              ) : !record.isAbsent ? (
                <>
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                  <span>Có mặt</span>
                </>
              ) : (
                <>
                  <X className="w-3.5 h-3.5 stroke-[3]" />
                  <span>Vắng</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCycleHomework(student);
              }}
              className={cn(
                "h-9 px-2 rounded-xl text-xs font-extrabold transition-all border cursor-pointer active:scale-95 shadow-2xs flex items-center justify-center gap-1",
                !record || record.homework === "none"
                  ? "bg-slate-100 border-slate-200 text-slate-400 dark:bg-slate-800 dark:border-slate-700"
                  : record.homework === "done"
                    ? "bg-sky-500/15 border-sky-500/30 text-sky-600 dark:text-sky-300 font-black"
                    : record.homework === "late"
                      ? "bg-amber-500/15 border-amber-500/30 text-amber-600 dark:text-amber-300 font-black"
                      : "bg-rose-500/15 border-rose-500/30 text-rose-600 dark:text-rose-300 font-black"
              )}
            >
              <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500">BTVN:</span>
              {!record || record.homework === "none" ? (
                <span>---</span>
              ) : record.homework === "done" ? (
                <span>XONG</span>
              ) : record.homework === "late" ? (
                <span>TRỄ</span>
              ) : (
                <span>THIẾU</span>
              )}
            </button>
          </div>
        </div>

        {/* ================= MOBILE BOTTOM ACTION SHEET ================= */}
        {showDropdown && (
          <div className="sm:hidden fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm animate-fade-in" onClick={(e) => { e.stopPropagation(); setShowDropdown(false); }}>
            <div 
              className="w-full bg-white dark:bg-slate-900 rounded-t-3xl p-4 shadow-2xl border-t border-slate-200 dark:border-slate-800 space-y-2 animate-in slide-in-from-bottom duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Sheet Drag Indicator */}
              <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-2" />
              
              {/* Sheet Title */}
              <div className="px-2 pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <div className="font-extrabold text-slate-900 dark:text-white text-sm">
                    {student.name}
                  </div>
                  <div className="text-xs text-slate-400">
                    {student.className || "Lớp học"}
                  </div>
                </div>
                <span className={cn(
                  "px-2.5 py-1 rounded-full text-xs font-black shrink-0 whitespace-nowrap",
                  draft?.paymentStatus === 'paid'
                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                    : "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                )}>
                  {draft?.paymentStatus === 'paid' ? "🟢 Đã thu HP" : "🔴 Còn thiếu HP"}
                </span>
              </div>

              {/* Action Buttons List */}
              <div className="space-y-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const currentStatus = draft?.paymentStatus || 'unpaid';
                    const nextStatus = currentStatus === 'paid' ? 'unpaid' : 'paid';
                    useStore.getState().updateDraft(student.id, {
                      ...draft,
                      paymentStatus: nextStatus
                    });
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-left font-bold text-xs flex items-center justify-between text-slate-800 dark:text-slate-200"
                >
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    Đổi trạng thái học phí
                  </span>
                  <span className="text-[11px] text-slate-400 font-normal">Chạm để chuyển</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowDropdown(false);
                    if (student.phone && student.phone.trim()) {
                      const cleanPhone = student.phone.replace(/\D/g, "");
                      window.open(`https://zalo.me/${cleanPhone}`, "_blank");
                    } else {
                      const phoneInput = prompt(`Hãy nhập SĐT Zalo của phụ huynh bé ${student.name}:`, "");
                      if (phoneInput && phoneInput.trim()) {
                        const cleanNum = phoneInput.trim();
                        useStore.getState().updateStudent({ ...student, phone: cleanNum });
                        window.open(`https://zalo.me/${cleanNum.replace(/\D/g, "")}`, "_blank");
                      }
                    }
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-blue-50/80 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300 text-left font-bold text-xs flex items-center gap-2.5"
                >
                  <span className="w-5 h-5 rounded-full bg-[#0068ff] text-white flex items-center justify-center font-black text-[10px] shrink-0">Z</span>
                  <span>Chat Zalo {student.phone ? `(${student.phone})` : "(Thêm SĐT)"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowDropdown(false);
                    onEditDraft(student.id);
                  }}
                  className="w-full py-2.5 px-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left font-bold text-xs flex items-center gap-2.5 text-slate-800 dark:text-slate-200"
                >
                  <FileText className="w-4 h-4 text-indigo-500" />
                  <span>Lập Phiếu & Nhận xét</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowDropdown(false);
                    onEditStudent(student.id);
                  }}
                  className="w-full py-2.5 px-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left font-bold text-xs flex items-center gap-2.5 text-slate-800 dark:text-slate-200"
                >
                  <Edit2 className="w-4 h-4 text-sky-500" />
                  <span>Sửa hồ sơ học sinh</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowDropdown(false);
                    onShowStudentCard(student);
                  }}
                  className="w-full py-2.5 px-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left font-bold text-xs flex items-center gap-2.5 text-slate-800 dark:text-slate-200"
                >
                  <QrCode className="w-4 h-4 text-amber-500" />
                  <span>In thẻ QR điểm danh</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowDropdown(false);
                    onDelete(student.id);
                  }}
                  className="w-full py-2.5 px-3 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 text-left font-bold text-xs flex items-center gap-2.5 text-rose-600 dark:text-rose-400"
                >
                  <Trash2 className="w-4 h-4 text-rose-500" />
                  <span>Xoá học sinh khỏi lớp</span>
                </button>
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => setShowDropdown(false)}
                className="w-full py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 font-extrabold text-xs text-slate-700 dark:text-slate-300 mt-2 active:scale-98 transition-all"
              >
                Đóng
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }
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
  onSwitchToQrTab,
}: Props) {
  const { drafts, updateDraft, config, deleteStudent, deleteStudents, currentUser, updateUser } = useStore();
  
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(
    currentDate.getMonth() + 1,
  );
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [selectedDay, setSelectedDay] = useState(currentDate.getDate());

  const [searchTerm, setSearchTerm] = useState("");
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // 📅 WORKSHEET PERIOD FILTER (THEO THÁNG, THEO TUẦN, KHOẢNG NGÀY TÙY CHỌN TỪ NGÀY - ĐẾN NGÀY)
  const [periodMode, setPeriodMode] = useState<'month' | 'week' | 'custom'>('month');
  const [weekOffset, setWeekOffset] = useState<number>(0);
  const [customStartDate, setCustomStartDate] = useState<string>(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}-01`;
  });
  const [customEndDate, setCustomEndDate] = useState<string>(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });
  const [filterOnlyActiveInPeriod, setFilterOnlyActiveInPeriod] = useState<boolean>(false);

  // Week range calculation (Monday - Sunday)
  const weekRange = useMemo(() => {
    const now = new Date();
    const target = new Date(now);
    target.setDate(now.getDate() + weekOffset * 7);
    const dayOfWeek = target.getDay(); // 0 is Sunday, 1 is Monday ...
    const diffToMonday = (dayOfWeek === 0 ? -6 : 1) - dayOfWeek;
    const monday = new Date(target);
    monday.setDate(target.getDate() + diffToMonday);
    monday.setHours(0, 0, 0, 0);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);

    const dayLabels = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
    const daysInThisWeek = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return {
        dateObj: d,
        dayNumber: d.getDate(),
        month: d.getMonth() + 1,
        year: d.getFullYear(),
        label: dayLabels[i],
        dateFormatted: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
        isToday: d.toDateString() === new Date().toDateString(),
      };
    });

    return { monday, sunday, daysInThisWeek };
  }, [weekOffset]);

  // Active period bounds & human-friendly label
  const activePeriodBounds = useMemo(() => {
    const pad = (n: number) => String(n).padStart(2, '0');
    if (periodMode === 'month') {
      const daysCount = new Date(selectedYear, selectedMonth, 0).getDate();
      const start = new Date(selectedYear, selectedMonth - 1, 1, 0, 0, 0, 0);
      const end = new Date(selectedYear, selectedMonth - 1, daysCount, 23, 59, 59, 999);
      return {
        start,
        end,
        label: `Tháng ${selectedMonth}/${selectedYear}`,
        shortLabel: `T${selectedMonth}/${selectedYear}`,
        totalDays: daysCount,
      };
    } else if (periodMode === 'week') {
      const start = weekRange.monday;
      const end = weekRange.sunday;
      const sStr = `${pad(start.getDate())}/${pad(start.getMonth() + 1)}`;
      const eStr = `${pad(end.getDate())}/${pad(end.getMonth() + 1)}/${end.getFullYear()}`;
      return {
        start,
        end,
        label: `Tuần ${sStr} - ${eStr}`,
        shortLabel: `Tuần ${sStr} - ${eStr}`,
        totalDays: 7,
      };
    } else {
      const start = new Date(customStartDate + "T00:00:00");
      const end = new Date(customEndDate + "T23:59:59");
      const sParts = customStartDate.split('-');
      const eParts = customEndDate.split('-');
      const sStr = sParts.length === 3 ? `${sParts[2]}/${sParts[1]}/${sParts[0]}` : customStartDate;
      const eStr = eParts.length === 3 ? `${eParts[2]}/${eParts[1]}/${eParts[0]}` : customEndDate;
      const diffMs = Math.max(0, end.getTime() - start.getTime());
      const totalDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      return {
        start,
        end,
        label: `Từ ${sStr} đến ${eStr}`,
        shortLabel: `${sStr} - ${eStr}`,
        totalDays: totalDays || 1,
      };
    }
  }, [periodMode, selectedMonth, selectedYear, weekRange, customStartDate, customEndDate]);

  // Retrieve attendance records for a student within the active period
  const getStudentPeriodRecords = useCallback((studentId: string) => {
    const draft = drafts[studentId];
    if (!draft || !draft.attendedDays) return [];

    const m = draft.month || selectedMonth;
    const y = draft.year || selectedYear;

    return draft.attendedDays.filter((record) => {
      let dateObj: Date;
      if (record.timestamp) {
        dateObj = new Date(record.timestamp);
      } else {
        dateObj = new Date(y, m - 1, record.day, 12, 0, 0);
      }
      return dateObj >= activePeriodBounds.start && dateObj <= activePeriodBounds.end;
    });
  }, [drafts, selectedMonth, selectedYear, activePeriodBounds]);

  const getStudentPresentCountInPeriod = useCallback((studentId: string) => {
    const records = getStudentPeriodRecords(studentId);
    return records.filter(r => !r.isAbsent).length;
  }, [getStudentPeriodRecords]);

  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const saveTimeoutRef = useRef<any>(null);

  const triggerSaveStatus = useCallback(() => {
    setSaveStatus('saving');
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      setSaveStatus('saved');
      saveTimeoutRef.current = setTimeout(() => {
        setSaveStatus('idle');
      }, 3000);
    }, 800);
  }, []);

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, []);

  // Detailed Attendance History States
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [historyStudentFilter, setHistoryStudentFilter] = useState("");
  const [historyStartDate, setHistoryStartDate] = useState(() => {
    const d = new Date();
    // Default to start of current month
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}-01T00:00`;
  });
  const [historyEndDate, setHistoryEndDate] = useState(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}T23:59`;
  });

  // Extract all attendance records across all drafts
  const allLogs = useMemo(() => {
    const logs: Array<{
      id: string;
      studentId: string;
      studentName: string;
      className: string;
      day: number;
      month: number;
      year: number;
      isAbsent: boolean;
      homework: HomeworkStatus;
      note?: string;
      timestamp: string;
      dateObj: Date;
    }> = [];

    const myStudentIds = new Set(students.map(s => s.id));

    Object.values(drafts).forEach((draft) => {
      if (!draft || !draft.studentId || !draft.attendedDays) return;

      const sId = draft.studentId;
      // 🔒 LÁ CHẮN BẢO MẬT: Chỉ hiển thị nhật ký/lịch sử của học sinh thuộc quyền quản lý của giáo viên này
      if (!myStudentIds.has(sId)) return;

      const sName = draft.studentName || "Học sinh";
      const cName = draft.className || "Chưa xếp lớp";
      const m = draft.month || selectedMonth;
      const y = draft.year || selectedYear;

      draft.attendedDays.forEach((record) => {
        let dateObj: Date;
        let tsStr = record.timestamp;
        if (tsStr) {
          dateObj = new Date(tsStr);
        } else {
          // Construct fallback date
          const padDay = String(record.day).padStart(2, '0');
          const padMonth = String(m).padStart(2, '0');
          tsStr = `${y}-${padMonth}-${padDay}T08:00:00`;
          dateObj = new Date(tsStr);
        }

        logs.push({
          id: `${sId}-${y}-${m}-${record.day}-${record.isAbsent ? 'absent' : 'present'}`,
          studentId: sId,
          studentName: sName,
          className: cName,
          day: record.day,
          month: m,
          year: y,
          isAbsent: !!record.isAbsent,
          homework: record.homework,
          note: record.note,
          timestamp: tsStr,
          dateObj
        });
      });
    });

    // Sort descending by dateObj
    return logs.sort((a, b) => b.dateObj.getTime() - a.dateObj.getTime());
  }, [drafts, selectedMonth, selectedYear, students]);

  // Filter logs based on filters
  const filteredLogs = useMemo(() => {
    return allLogs.filter((log) => {
      if (historyStudentFilter && log.studentId !== historyStudentFilter) {
        return false;
      }
      if (historyStartDate) {
        const start = new Date(historyStartDate);
        if (log.dateObj < start) return false;
      }
      if (historyEndDate) {
        const end = new Date(historyEndDate);
        if (log.dateObj > end) return false;
      }
      return true;
    });
  }, [allLogs, historyStudentFilter, historyStartDate, historyEndDate]);

  // Quick preset handlers for date-time filters
  const handleQuickPreset = (preset: 'today' | 'week' | 'month' | 'all') => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    if (preset === 'today') {
      setHistoryStartDate(`${year}-${month}-${day}T00:00`);
      setHistoryEndDate(`${year}-${month}-${day}T23:59`);
    } else if (preset === 'week') {
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay() + (now.getDay() === 0 ? -6 : 1)); // Monday
      const sy = startOfWeek.getFullYear();
      const sm = String(startOfWeek.getMonth() + 1).padStart(2, '0');
      const sd = String(startOfWeek.getDate()).padStart(2, '0');
      setHistoryStartDate(`${sy}-${sm}-${sd}T00:00`);
      setHistoryEndDate(`${year}-${month}-${day}T23:59`);
    } else if (preset === 'month') {
      setHistoryStartDate(`${year}-${month}-01T00:00`);
      setHistoryEndDate(`${year}-${month}-${day}T23:59`);
    } else if (preset === 'all') {
      setHistoryStartDate(`${year - 1}-01-01T00:00`);
      setHistoryEndDate(`${year + 1}-12-31T23:59`);
    }
  };

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // --- ONLINE CLASS INTEGRATION STATE & HANDLERS ---
  const [editingClassUrl, setEditingClassUrl] = useState<string | null>(null);

  const handleSaveClassUrl = (className: string, url: string) => {
    if (!currentUser) return;
    
    let finalUrl = url.trim();
    if (finalUrl && !/^https?:\/\//i.test(finalUrl)) {
      finalUrl = "https://" + finalUrl;
    }

    const updatedUrls = {
      ...(currentUser.onlineClassUrls || {}),
      [className]: finalUrl
    };

    updateUser({
      ...currentUser,
      onlineClassUrls: updatedUrls
    });
    setEditingClassUrl(null);
    setSuccessToast(finalUrl ? `Đã lưu liên kết học online cho lớp ${className}` : `Đã xoá liên kết học online của lớp ${className}`);
    setTimeout(() => setSuccessToast(null), 3500);
  };

  const getUrlIcon = (url: string) => {
    if (url.includes("meet.google.com")) {
      return "📹 Meet";
    } else if (url.includes("zoom.us")) {
      return "🔵 Zoom";
    } else if (url.includes("teams.microsoft.com")) {
      return "🟣 Teams";
    }
    return "🎥 Vào lớp";
  };

  // --- QR SCANNERS & CARDS FUNCTIONAL DESIGN SECTIONS ---
  const [isCombinedModalOpen, setIsCombinedModalOpen] = useState(false);
  const [selectedStudentForCard, setSelectedStudentForCard] = useState<Student | null>(null);
  const [studentCardQr, setStudentCardQr] = useState<string>("");
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanLog, setScanLog] = useState<Array<{ time: string; studentName: string; className: string; status: string }>>([]);
  const [recentScannedStudent, setRecentScannedStudent] = useState<{ name: string; className: string; status: string; time: string } | null>(null);
  const [simulatedStudentId, setSimulatedStudentId] = useState<string>("");

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastScannedRef = useRef<{ id: string; time: number }>({ id: "", time: 0 });
  const toastTimeoutRef = useRef<any>(null);

  // Sound generator
  const playSuccessSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      osc.type = "sine";
      // Chime chord
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.08); // A5
      gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.35);
    } catch (e) {
      console.log("Audio play failed on this device container context:", e);
    }
  };

  const getDraftForUpdate = React.useCallback(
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

  const handleShowStudentCard = useCallback(async (st: Student) => {
    setSelectedStudentForCard(st);
    try {
      const dataUrl = await QRCode.toDataURL(`PHIEUHOCTAP-STU-${st.id}`, {
        width: 400,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: "#000000",
          light: "#ffffff",
        },
      });
      setStudentCardQr(dataUrl);
    } catch (err) {
      console.error("QR Student Card generation error:", err);
    }
  }, []);

  const handleScannedData = useCallback((data: string) => {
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
      if (lastScannedRef.current.id === cleanData && now - lastScannedRef.current.time < 3000) {
        return;
      }
      lastScannedRef.current = { id: cleanData, time: now };

      const notFoundStatus = `Mã không khớp: "${cleanData.length > 25 ? cleanData.substring(0, 22) + "..." : cleanData}"`;
      setRecentScannedStudent({
        name: "Mã QR Chưa Khớp",
        className: "N/A",
        status: notFoundStatus,
        time: new Date().toLocaleTimeString()
      });

      setScanLog((prev) => [
        {
          time: new Date().toLocaleTimeString(),
          studentName: "Mã QR Không Thuộc Danh Sách",
          className: cleanData,
          status: "Chưa tìm thấy học sinh",
        },
        ...prev
      ]);

      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = setTimeout(() => {
        setRecentScannedStudent(null);
      }, 4000);
      return;
    }

    // 🚨 IF RE-SCANNED TOO QUICKLY
    if (lastScannedRef.current.id === student.id && now - lastScannedRef.current.time < 3000) {
      setRecentScannedStudent({
        name: student.name,
        className: student.className,
        status: "Vừa quét xong (Đã ghi nhận)",
        time: new Date().toLocaleTimeString()
      });
      return;
    }

    lastScannedRef.current = { id: student.id, time: now };

    // Update Attendance (mark present for activeDay)
    const draft = getDraftForUpdate(student);
    let records = draft.attendedDays ? [...draft.attendedDays] : [];
    const existingIndex = records.findIndex((r) => r.day === selectedDay);

    let statusText = "";
    if (existingIndex >= 0) {
      const existing = records[existingIndex];
      if (existing.isAbsent) {
        records[existingIndex] = { ...existing, isAbsent: false, homework: existing.homework || "none", timestamp: new Date().toISOString() };
        statusText = "Điểm danh (Có mặt)";
      } else {
        statusText = "Đã có mặt";
      }
    } else {
      records.push({ day: selectedDay, homework: "none", isAbsent: false, timestamp: new Date().toISOString() });
      statusText = "Có mặt";
    }

    updateDraft(student.id, { ...draft, attendedDays: records });
    playSuccessSound();
    triggerSaveStatus();

    setRecentScannedStudent({
      name: student.name,
      className: student.className,
      status: statusText,
      time: new Date().toLocaleTimeString()
    });

    setScanLog((prev) => [
      {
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
    }, 3000);
  }, [students, selectedDay, getDraftForUpdate, updateDraft, triggerSaveStatus]);

  // Webcam effect
  const handleScannedDataRef = useRef(handleScannedData);
  useEffect(() => {
    handleScannedDataRef.current = handleScannedData;
  }, [handleScannedData]);

  useEffect(() => {
    let animationId: number;
    let streamObj: MediaStream | null = null;
    let active = true;
    let lastScanTime = 0;

    let barcodeDetector: any = null;
    if (typeof window !== "undefined" && "BarcodeDetector" in window) {
      try {
        barcodeDetector = new (window as any).BarcodeDetector({ formats: ["qr_code"] });
      } catch (e) {
        barcodeDetector = null;
      }
    }

    const startCam = async () => {
      if (!isQrScannerOpen || !scanning || !videoRef.current) return;
      try {
        let stream: MediaStream | null = null;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: "environment" } }
          });
        } catch (e1) {
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: "user" }
            });
          } catch (e2) {
            stream = await navigator.mediaDevices.getUserMedia({
              video: true
            });
          }
        }

        if (!active || !stream) {
          if (stream) stream.getTracks().forEach(t => t.stop());
          return;
        }
        streamObj = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.setAttribute("playsinline", "true");
          await videoRef.current.play().catch(e => console.log("video play error", e));
          requestAnimationFrame(tick);
        }
      } catch (err: any) {
        console.warn(
          "Camera access failed in ClassManager modal:",
          err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError'
            ? "Không tìm thấy thiết bị camera trên máy tính / thiết bị này."
            : err?.message
        );
      }
    };

    const tick = async () => {
      if (!active || !videoRef.current || !isQrScannerOpen || !scanning) return;
      const video = videoRef.current;

      if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
        const now = Date.now();

        if (barcodeDetector) {
          if (now - lastScanTime > 80) {
            lastScanTime = now;
            try {
              const barcodes = await barcodeDetector.detect(video);
              if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
                handleScannedDataRef.current(barcodes[0].rawValue);
              }
            } catch (e) {
              // Ignore frame error
            }
          }
        } else if (canvasRef.current && now - lastScanTime > 100) {
          lastScanTime = now;
          const canvas = canvasRef.current;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (ctx) {
            const vw = video.videoWidth;
            const vh = video.videoHeight;
            const targetW = Math.min(vw, 480);
            const scale = targetW / vw;
            const targetH = Math.floor(vh * scale);

            if (canvas.width !== targetW || canvas.height !== targetH) {
              canvas.width = targetW;
              canvas.height = targetH;
            }

            ctx.drawImage(video, 0, 0, targetW, targetH);
            const imgData = ctx.getImageData(0, 0, targetW, targetH);

            let qrCode = jsQR(imgData.data, targetW, targetH, {
              inversionAttempts: "attemptBoth",
            });

            if (!qrCode?.data) {
              const d = imgData.data;
              for (let i = 0; i < d.length; i += 4) {
                const gray = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
                const bw = gray > 120 ? 255 : 0;
                d[i] = bw; d[i + 1] = bw; d[i + 2] = bw;
              }
              qrCode = jsQR(d, targetW, targetH, {
                inversionAttempts: "attemptBoth",
              });
            }

            if (qrCode && qrCode.data) {
              handleScannedDataRef.current(qrCode.data);
            }
          }
        }
      }

      if (active) {
        animationId = requestAnimationFrame(tick);
      }
    };

    if (isQrScannerOpen && scanning) {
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
  }, [isQrScannerOpen, scanning]);

  const testTriggerScan = (stId: string) => {
    if (!stId) return;
    handleScannedData(`PHIEUHOCTAP-STU-${stId}`);
  };

  const handleDownloadCard = async (studentName: string) => {
    const cardEl = document.getElementById("student-card-render-area");
    if (!cardEl) return;
    try {
      const canvas = await exportNodeToCanvas(cardEl, "400px");
      const imgData = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `The_Hoc_Vien_${studentName.replace(/\s+/g, "_")}.png`;
      link.href = imgData;
      link.click();
    } catch (err) {
      console.error("Error downloading card:", err);
    }
  };

  const handlePrintCardDirectly = () => {
    const cardEl = document.getElementById("student-card-render-area");
    if (!cardEl) return;
    
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>In Thẻ Học Viên</title>
          <style>
            body {
              display: flex;
              justify-content: center;
              align-items: center;
              height: 100vh;
              margin: 0;
              font-family: sans-serif;
              background: #fff;
            }
            .card-wrapper {
              transform: scale(1.2);
              display: inline-block;
            }
          </style>
        </head>
        <body>
          <div class="card-wrapper">
            ${cardEl.outerHTML}
          </div>
          <script>
            setTimeout(() => {
              window.print();
              setTimeout(() => { window.close(); }, 500);
            }, 1000);
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();

  const classes = useMemo(() => {
    const cls = new Set(students.map((s) => s.className).filter(Boolean));
    return Array.from(cls) as string[];
  }, [students]);

  const [selectedClass, setSelectedClass] = useState<string>("");
  const lastSelectedStudentIdRef = React.useRef<string | undefined>(undefined);

  React.useEffect(() => {
    if (selectedStudentId && selectedStudentId !== lastSelectedStudentIdRef.current) {
      lastSelectedStudentIdRef.current = selectedStudentId;
      const activeStudent = students.find((s) => s.id === selectedStudentId);
      if (activeStudent && activeStudent.className) {
        setSelectedClass(activeStudent.className);
      }
    } else if (!selectedStudentId) {
      lastSelectedStudentIdRef.current = undefined;
    }
  }, [selectedStudentId, students]);

  const totalSessionsInPeriod = useMemo(() => {
    let count = 0;
    students.forEach((s) => {
      count += getStudentPresentCountInPeriod(s.id);
    });
    return count;
  }, [students, getStudentPresentCountInPeriod]);

  const filteredStudents = useMemo(() => {
    return students
      .filter((s) => {
        const matchSearch =
          s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (s.className &&
            s.className.toLowerCase().includes(searchTerm.toLowerCase()));
        const matchClass = selectedClass ? s.className === selectedClass : true;
        const matchPeriodActive = filterOnlyActiveInPeriod
          ? getStudentPeriodRecords(s.id).length > 0
          : true;
        return matchSearch && matchClass && matchPeriodActive;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [students, searchTerm, selectedClass, filterOnlyActiveInPeriod, getStudentPeriodRecords]);

  const handleBulkAttendance = React.useCallback((status: 'present' | 'absent' | 'clear') => {
    if (filteredStudents.length === 0) return;
    
    filteredStudents.forEach((student) => {
      const draft = getDraftForUpdate(student);
      let records = draft.attendedDays ? [...draft.attendedDays] : [];
      const existingIndex = records.findIndex((r) => r.day === selectedDay);

      if (status === 'present') {
        if (existingIndex >= 0) {
          records[existingIndex] = { ...records[existingIndex], isAbsent: false, timestamp: records[existingIndex].timestamp || new Date().toISOString() };
        } else {
          records.push({ day: selectedDay, homework: "none", isAbsent: false, timestamp: new Date().toISOString() });
        }
      } else if (status === 'absent') {
        if (existingIndex >= 0) {
          records[existingIndex] = { ...records[existingIndex], isAbsent: true, timestamp: records[existingIndex].timestamp || new Date().toISOString() };
        } else {
          records.push({ day: selectedDay, homework: "none", isAbsent: true, timestamp: new Date().toISOString() });
        }
      } else if (status === 'clear') {
        if (existingIndex >= 0) {
          records.splice(existingIndex, 1);
        }
      }
      
      updateDraft(student.id, { ...draft, attendedDays: records });
    });
    
    try {
      playSuccessSound();
    } catch (e) {}

    triggerSaveStatus();

    const statusText = status === 'present' ? 'Có mặt' : status === 'absent' ? 'Vắng mặt' : 'Xoá điểm danh';
    setSuccessToast(`Đã lưu ${statusText.toLowerCase()} hàng loạt cho ${filteredStudents.length} học sinh.`);
    
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      setSuccessToast(null);
    }, 4500);
  }, [filteredStudents, selectedDay, getDraftForUpdate, updateDraft, triggerSaveStatus]);

  const handleBulkHomework = React.useCallback((status: 'done' | 'clear') => {
    if (filteredStudents.length === 0) return;
    
    filteredStudents.forEach((student) => {
      const draft = getDraftForUpdate(student);
      let records = draft.attendedDays ? [...draft.attendedDays] : [];
      const existingIndex = records.findIndex((r) => r.day === selectedDay);

      if (status === 'done') {
        if (existingIndex >= 0) {
          records[existingIndex] = { ...records[existingIndex], homework: "done" };
        } else {
          records.push({ day: selectedDay, homework: "done", isAbsent: false });
        }
      } else if (status === 'clear') {
        if (existingIndex >= 0) {
          records[existingIndex] = { ...records[existingIndex], homework: "none" };
        }
      }
      
      updateDraft(student.id, { ...draft, attendedDays: records });
    });
    
    try {
      playSuccessSound();
    } catch (e) {}

    triggerSaveStatus();

    const statusText = status === 'done' ? 'Hoàn thành đủ BTVN' : 'Xoá trạng thái BTVN';
    setSuccessToast(`Đã lưu ${statusText.toLowerCase()} hàng loạt cho ${filteredStudents.length} học sinh.`);
    
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      setSuccessToast(null);
    }, 4500);
  }, [filteredStudents, selectedDay, getDraftForUpdate, updateDraft, triggerSaveStatus]);
  const toggleAttendance = React.useCallback(
    (student: Student) => {
      const draft = getDraftForUpdate(student);

      let records = draft.attendedDays ? [...draft.attendedDays] : [];
      const existingIndex = records.findIndex((r) => r.day === selectedDay);

      if (existingIndex >= 0) {
        const existing = records[existingIndex];
        if (!existing.isAbsent) {
          records[existingIndex] = { ...existing, isAbsent: true, timestamp: existing.timestamp || new Date().toISOString() };
        } else {
          records.splice(existingIndex, 1);
        }
      } else {
        records.push({ day: selectedDay, homework: "none", isAbsent: false, timestamp: new Date().toISOString() });
      }

      updateDraft(student.id, { ...draft, attendedDays: records });
      triggerSaveStatus();
    },
    [selectedDay, getDraftForUpdate, updateDraft, triggerSaveStatus],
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
      triggerSaveStatus();
    },
    [selectedDay, getDraftForUpdate, updateDraft, triggerSaveStatus],
  );

  const getRecord = React.useCallback(
    (studentId: string) => {
      const draft = drafts[studentId];
      if (!draft || !draft.attendedDays) return null;
      return draft.attendedDays.find((r) => r.day === selectedDay) || null;
    },
    [drafts, selectedDay],
  );

  const applyPeriodToDraft = useCallback((studentId: string) => {
    const currentDraft = drafts[studentId];
    if (currentDraft && (periodMode === 'custom' || periodMode === 'week')) {
      const pad = (n: number) => String(n).padStart(2, '0');
      const sStr = periodMode === 'custom'
        ? customStartDate
        : `${weekRange.monday.getFullYear()}-${pad(weekRange.monday.getMonth() + 1)}-${pad(weekRange.monday.getDate())}`;
      const eStr = periodMode === 'custom'
        ? customEndDate
        : `${weekRange.sunday.getFullYear()}-${pad(weekRange.sunday.getMonth() + 1)}-${pad(weekRange.sunday.getDate())}`;
      
      updateDraft(studentId, {
        ...currentDraft,
        periodType: periodMode,
        startDate: sStr,
        endDate: eStr,
        periodTitle: activePeriodBounds.label,
      });
    }
  }, [drafts, periodMode, customStartDate, customEndDate, weekRange, activePeriodBounds, updateDraft]);

  const handleOpenStudentDraft = useCallback((studentId: string) => {
    applyPeriodToDraft(studentId);
    onEditDraft(studentId);
  }, [applyPeriodToDraft, onEditDraft]);

  const handleSelectStudentWithPeriod = useCallback((studentId: string) => {
    applyPeriodToDraft(studentId);
    onSelectStudent(studentId);
  }, [applyPeriodToDraft, onSelectStudent]);

  const handleQuickSelectRange = (days: number | 'thisMonth' | 'lastMonth' | 'today') => {
    const pad = (n: number) => String(n).padStart(2, '0');
    const now = new Date();
    if (days === 'today') {
      const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
      setCustomStartDate(todayStr);
      setCustomEndDate(todayStr);
    } else if (days === 'thisMonth') {
      const startStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;
      const endDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      const endStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(endDays)}`;
      setCustomStartDate(startStr);
      setCustomEndDate(endStr);
    } else if (days === 'lastMonth') {
      const lastM = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const startStr = `${lastM.getFullYear()}-${pad(lastM.getMonth() + 1)}-01`;
      const endDays = new Date(lastM.getFullYear(), lastM.getMonth() + 1, 0).getDate();
      const endStr = `${lastM.getFullYear()}-${pad(lastM.getMonth() + 1)}-${pad(endDays)}`;
      setCustomStartDate(startStr);
      setCustomEndDate(endStr);
    } else if (typeof days === 'number') {
      const past = new Date(now);
      past.setDate(now.getDate() - (days - 1));
      const startStr = `${past.getFullYear()}-${pad(past.getMonth() + 1)}-${pad(past.getDate())}`;
      const endStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
      setCustomStartDate(startStr);
      setCustomEndDate(endStr);
    }
  };

  const handleBatchDownload = async () => {
    if (!previewRef.current || filteredStudents.length === 0) return;
    setIsGeneratingBatch(true);

    const zip = new JSZip();
    const folderName = periodMode === 'custom'
      ? `PhieuHocTap_Tu_${customStartDate}_Den_${customEndDate}`
      : periodMode === 'week'
        ? `PhieuHocTap_Tuan_${String(weekRange.monday.getDate()).padStart(2, '0')}-${String(weekRange.monday.getMonth() + 1).padStart(2, '0')}`
        : `PhieuHocTap_Thang${selectedMonth}_Lop`;
    const folder = zip.folder(folderName);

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
        handleSelectStudentWithPeriod(student.id);
        await new Promise((resolve) => setTimeout(resolve, 600));

        const element = previewRef.current;
        if (!element) continue;

        const canvas = await exportNodeToCanvas(element, "510px");

        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/png"),
        );
        
        if (blob && folder) {
          const fileSuffix = periodMode === 'custom'
            ? `Tu_${customStartDate}_Den_${customEndDate}`
            : periodMode === 'week'
              ? `Tuan_${String(weekRange.monday.getDate()).padStart(2, '0')}-${String(weekRange.monday.getMonth() + 1).padStart(2, '0')}`
              : `Thang${selectedMonth}`;
          folder.file(
            `${student.name.replace(/\s+/g, "_")}_${fileSuffix}.png`,
            blob,
          );
        }
      }

      const periodFileSuffix = periodMode === 'custom'
        ? `Tu_${customStartDate}_Den_${customEndDate}`
        : periodMode === 'week'
          ? `Tuan_${String(weekRange.monday.getDate()).padStart(2, '0')}-${String(weekRange.monday.getMonth() + 1).padStart(2, '0')}`
          : `Thang_${selectedMonth}_${selectedYear}`;
      const zipBlob = await zip.generateAsync({ type: "blob" });
      saveAs(zipBlob, `Danh_Sach_Phieu_${periodFileSuffix}.zip`);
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
      deleteStudents(classToDelete.students);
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

      {/* Controls (Apple Card) */}
      <div className="apple-card p-3.5 sm:p-5 flex flex-col md:flex-row gap-3 sm:gap-4 items-stretch md:items-end w-full">
        <div className="flex-1 grid grid-cols-3 gap-1.5 sm:gap-3 w-full min-w-0">
          {/* 1. NGÀY */}
          <div className="min-w-0">
            <label className="block text-[10px] sm:text-xs font-black text-slate-500 dark:text-slate-400 uppercase mb-1.5 tracking-tight whitespace-nowrap">
              Ngày
            </label>
            <div className="relative w-full">
              <select
                value={selectedDay}
                onChange={(e) => setSelectedDay(Number(e.target.value))}
                className="w-full h-9 sm:h-10 apple-select pl-2.5 sm:pl-3 pr-6 sm:pr-7 text-xs sm:text-sm font-black text-indigo-600 dark:text-indigo-400 cursor-pointer appearance-none"
              >
                {Array.from({ length: daysInMonth }).map((_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {String(i + 1).padStart(2, "0")}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-1.5 sm:right-2 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          {/* 2. THÁNG */}
          <div className="min-w-0">
            <label className="block text-[10px] sm:text-xs font-black text-slate-500 dark:text-slate-400 uppercase mb-1.5 tracking-tight whitespace-nowrap">
              Tháng
            </label>
            <div className="relative w-full">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="w-full h-9 sm:h-10 apple-select pl-2.5 sm:pl-3 pr-6 sm:pr-7 text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-100 cursor-pointer appearance-none"
              >
                {Array.from({ length: 12 }).map((_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {String(i + 1).padStart(2, "0")}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-1.5 sm:right-2 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          {/* 3. NĂM */}
          <div className="min-w-0">
            <label className="block text-[10px] sm:text-xs font-black text-slate-500 dark:text-slate-400 uppercase mb-1.5 tracking-tight whitespace-nowrap">
              Năm
            </label>
            <div className="relative w-full">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="w-full h-9 sm:h-10 apple-select pl-2.5 sm:pl-3 pr-6 sm:pr-7 text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-100 cursor-pointer appearance-none"
              >
                {[
                  currentDate.getFullYear() - 3,
                  currentDate.getFullYear() - 2,
                  currentDate.getFullYear() - 1,
                  currentDate.getFullYear(),
                  currentDate.getFullYear() + 1,
                  currentDate.getFullYear() + 2,
                  currentDate.getFullYear() + 3,
                ].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-1.5 sm:right-2 top-1/2 -translate-y-1/2" />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 sm:flex sm:flex-row gap-2 shrink-0 w-full md:w-auto">
          <button
            id="tour-step-add-student"
            onClick={() => onAddNewStudent(selectedClass || undefined)}
            className="flex-1 sm:flex-initial apple-btn-indigo px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm gap-1.5 shrink-0 whitespace-nowrap cursor-pointer shadow-md"
          >
            <Plus className="w-4 h-4 shrink-0" /> <span>Thêm HS</span>
          </button>
          <button
            onClick={() => {
              if (onSwitchToQrTab) {
                onSwitchToQrTab();
              } else {
                setIsQrScannerOpen(true);
                setScanning(true);
              }
            }}
            className="flex-1 sm:flex-initial apple-btn-emerald px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm gap-1.5 shrink-0 whitespace-nowrap cursor-pointer shadow-md"
            title="Điểm danh bằng quét mã QR của thẻ học viên tại cửa"
          >
            <QrCode className="w-4 h-4 shrink-0" /> <span className="hidden sm:inline">Điểm danh QR</span><span className="sm:hidden">Quét QR</span>
          </button>
          <button
            type="button"
            onClick={() => setIsHistoryOpen(!isHistoryOpen)}
            className={cn(
              "flex-1 sm:flex-initial px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm gap-1.5 shrink-0 whitespace-nowrap cursor-pointer transition-all",
              isHistoryOpen
                ? "apple-btn-amber text-white shadow-md"
                : "apple-btn-glass"
            )}
            title="Xem chi tiết lịch sử điểm danh và lọc chuyên cần theo học sinh & thời gian"
          >
            <History className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Lịch sử chi tiết</span>
            <span className="sm:hidden">Lịch sử</span>
          </button>
        </div>
      </div>

      {/* Detailed Attendance History Filter Panel (Apple Card) */}
      {isHistoryOpen && (
        <div className="apple-card p-4 sm:p-5 space-y-4 animate-fade-in w-full">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-amber-500/10 dark:bg-amber-400/15 rounded-xl text-amber-600 dark:text-amber-400 border border-amber-500/20">
                <History className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  Lịch sử Điểm danh & Chuyên cần Chi tiết
                </h3>
                <p className="text-[10px] sm:text-xs text-slate-400 dark:text-slate-500 font-medium">
                  Xem thời gian ghi nhận chính xác đến từng giờ, phút, giây & lọc theo học sinh
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsHistoryOpen(false)}
              className="p-1.5 apple-btn-glass rounded-full text-slate-400 dark:text-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Filters Form */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {/* Filter Student */}
            <div>
              <label className="block text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase mb-1.5 tracking-wide flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-slate-400" />
                Học sinh cụ thể
              </label>
              <select
                value={historyStudentFilter}
                onChange={(e) => setHistoryStudentFilter(e.target.value)}
                className="w-full apple-select px-3 py-2 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                <option value="">-- Tất cả học sinh --</option>
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.name} ({student.className})
                  </option>
                ))}
              </select>
            </div>

            {/* Start Date & Time */}
            <div>
              <label className="block text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase mb-1.5 tracking-wide flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                Từ ngày & giờ (Rõ ràng)
              </label>
              <input
                type="datetime-local"
                value={historyStartDate}
                onChange={(e) => setHistoryStartDate(e.target.value)}
                className="w-full apple-input px-3 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200"
              />
            </div>

            {/* End Date & Time */}
            <div>
              <label className="block text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase mb-1.5 tracking-wide flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                Đến ngày & giờ (Rõ ràng)
              </label>
              <input
                type="datetime-local"
                value={historyEndDate}
                onChange={(e) => setHistoryEndDate(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Quick presets & Clear */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50/50 dark:bg-slate-950/20 p-2 rounded-xl border border-slate-100 dark:border-slate-850">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] sm:text-xs text-slate-400 dark:text-slate-500 font-bold mr-1">
                Chọn nhanh khoảng:
              </span>
              <button
                type="button"
                onClick={() => handleQuickPreset('today')}
                className="px-2 py-1 bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-lg text-[10px] sm:text-xs font-semibold cursor-pointer"
              >
                Hôm nay
              </button>
              <button
                type="button"
                onClick={() => handleQuickPreset('week')}
                className="px-2 py-1 bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-lg text-[10px] sm:text-xs font-semibold cursor-pointer"
              >
                Tuần này
              </button>
              <button
                type="button"
                onClick={() => handleQuickPreset('month')}
                className="px-2 py-1 bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-lg text-[10px] sm:text-xs font-semibold cursor-pointer"
              >
                Tháng này
              </button>
              <button
                type="button"
                onClick={() => handleQuickPreset('all')}
                className="px-2 py-1 bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-lg text-[10px] sm:text-xs font-semibold cursor-pointer"
              >
                Tất cả
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setHistoryStudentFilter("");
                handleQuickPreset('month');
              }}
              className="text-[10px] sm:text-xs text-rose-600 hover:text-rose-500 font-bold cursor-pointer"
            >
              Đặt lại bộ lọc
            </button>
          </div>

          {/* Diligence Statistics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* Total Records */}
            <div className="p-3 bg-slate-50/70 dark:bg-slate-950/30 border border-slate-200/55 dark:border-slate-850 rounded-xl space-y-1">
              <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Tổng lượt điểm danh
              </div>
              <div className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-slate-400" />
                {filteredLogs.length}
              </div>
            </div>

            {/* Present Count */}
            <div className="p-3 bg-emerald-50/20 dark:bg-emerald-950/10 border border-emerald-100/55 dark:border-emerald-900/20 rounded-xl space-y-1">
              <div className="text-[10px] font-bold text-emerald-600/80 dark:text-emerald-400/80 uppercase tracking-wider">
                Số lượt có mặt
              </div>
              <div className="text-base sm:text-lg font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                {filteredLogs.filter((l) => !l.isAbsent).length}
              </div>
            </div>

            {/* Absent Count */}
            <div className="p-3 bg-rose-50/20 dark:bg-rose-950/10 border border-rose-100/55 dark:border-rose-900/20 rounded-xl space-y-1">
              <div className="text-[10px] font-bold text-rose-600/80 dark:text-rose-400/80 uppercase tracking-wider">
                Số lượt vắng mặt
              </div>
              <div className="text-base sm:text-lg font-black text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                <XCircle className="w-4 h-4 text-rose-500" />
                {filteredLogs.filter((l) => l.isAbsent).length}
              </div>
            </div>

            {/* Diligence Rate */}
            <div className="p-3 bg-indigo-50/20 dark:bg-indigo-950/10 border border-indigo-100/55 dark:border-indigo-900/20 rounded-xl space-y-1">
              <div className="text-[10px] font-bold text-indigo-600/80 dark:text-indigo-400/80 uppercase tracking-wider">
                Tỷ lệ chuyên cần
              </div>
              <div className="text-base sm:text-lg font-black text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-500" />
                {filteredLogs.length > 0
                  ? `${Math.round((filteredLogs.filter((l) => !l.isAbsent).length / filteredLogs.length) * 100)}%`
                  : "0%"}
              </div>
            </div>
          </div>

          {/* Logs Table / List */}
          <div className="border border-slate-150 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-50/30 dark:bg-slate-950/10">
            <div className="max-h-[300px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60 scrollbar-thin">
              {filteredLogs.length === 0 ? (
                <div className="p-8 text-center text-slate-400 dark:text-slate-500 text-xs sm:text-sm">
                  Không tìm thấy lịch sử điểm danh phù hợp với điều kiện lọc.
                </div>
              ) : (
                filteredLogs.map((log) => {
                  const dateStr = log.dateObj.toLocaleDateString("vi-VN", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric"
                  });
                  const timeStr = log.dateObj.toLocaleTimeString("vi-VN", {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit"
                  });

                  return (
                    <div
                      key={log.id}
                      className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between p-3 gap-2 hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-colors text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={cn(
                          "w-2 h-10 rounded-full shrink-0",
                          log.isAbsent ? "bg-rose-500" : "bg-emerald-500"
                        )} />

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-extrabold text-slate-900 dark:text-white text-xs sm:text-sm truncate">
                              {log.studentName}
                            </span>
                            <span className="px-1.5 py-0.5 bg-indigo-50 dark:bg-indigo-950/50 text-[9px] text-indigo-600 dark:text-indigo-400 font-extrabold rounded-md uppercase tracking-wider shrink-0">
                              {log.className}
                            </span>
                          </div>
                          
                          <div className="flex items-center gap-2 mt-1 flex-wrap text-[10px] text-slate-400 dark:text-slate-500 font-bold font-mono">
                            <span className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-850 px-1.5 py-0.5 rounded text-slate-500 dark:text-slate-400">
                              📅 {dateStr}
                            </span>
                            <span className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-850 px-1.5 py-0.5 rounded text-indigo-500 dark:text-indigo-400">
                              ⏱️ {timeStr}
                            </span>
                            {log.note && (
                              <span className="text-slate-500 dark:text-slate-400 italic">
                                "{log.note}"
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 justify-end self-end sm:self-center">
                        <span className={cn(
                          "px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-xs",
                          log.isAbsent
                            ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-100 dark:border-rose-900/30"
                            : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30"
                        )}>
                          {log.isAbsent ? "Vắng mặt" : "Có mặt"}
                        </span>

                        <button
                          type="button"
                          onClick={() => {
                            if (onSelectStudent) {
                              onSelectStudent(log.studentId);
                            }
                          }}
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer"
                          title="Xem phiếu học viên"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 relative w-full">
        <div id="tour-step-classes-filter" className="flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-3 w-full">
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
              <Search className="w-4 h-4 text-slate-400" />
            </span>
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Tìm học sinh theo tên..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full apple-input pl-10 pr-4 py-2.5 text-base md:text-sm text-slate-900 dark:text-white font-medium"
            />
          </div>
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="w-full sm:w-1/3 lg:w-full xl:w-1/3 min-w-[120px] sm:min-w-[150px] lg:min-w-0 xl:min-w-[150px] apple-select px-3 py-2.5 text-base md:text-sm font-medium text-slate-700 dark:text-slate-300 font-sans"
          >
            <option value="">Tất cả các lớp</option>
            {classes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {/* Bàn quản lý điểm danh và bài tập hàng loạt thế hệ mới (Apple Glass) */}
        {filteredStudents.length > 0 && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 p-2.5 sm:p-3 apple-glass rounded-2xl animate-fade-in text-xs font-bold text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] sm:text-xs font-bold text-slate-500 shrink-0">Điểm danh:</span>
              <button
                type="button"
                onClick={() => handleBulkAttendance('present')}
                className="apple-btn-emerald px-2.5 py-1 text-[10px] sm:text-[11px] whitespace-nowrap cursor-pointer shadow-xs"
              >
                Có mặt tất cả
              </button>
              <button
                type="button"
                onClick={() => handleBulkAttendance('absent')}
                className="apple-btn-rose px-2.5 py-1 text-[10px] sm:text-[11px] whitespace-nowrap cursor-pointer shadow-xs"
              >
                Vắng tất cả
              </button>
              <button
                type="button"
                onClick={() => handleBulkAttendance('clear')}
                className="apple-btn-glass px-2 py-1 text-[10px] sm:text-[11px] whitespace-nowrap cursor-pointer"
              >
                Xoá
              </button>
            </div>

            <div className="hidden sm:block w-px h-4 bg-slate-200 dark:bg-white/10" />

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] sm:text-xs font-bold text-slate-500 shrink-0">BTVN:</span>
              <button
                type="button"
                onClick={() => handleBulkHomework('done')}
                className="apple-btn-primary px-2.5 py-1 text-[10px] sm:text-[11px] whitespace-nowrap cursor-pointer shadow-xs"
              >
                Hoàn thành BTVN
              </button>
              <button
                type="button"
                onClick={() => handleBulkHomework('clear')}
                className="apple-btn-glass px-2 py-1 text-[10px] sm:text-[11px] whitespace-nowrap cursor-pointer"
              >
                Chưa làm
              </button>
            </div>
          </div>
        )}
      </div>

      {/* List Table - iOS Data Grid Container */}
      <div className="ios-grid w-full flex flex-col overflow-visible">
        <div className="w-full flex flex-col">
          {/* Table Header */}
          {/* 1. Desktop & Tablet Header (sm and up) */}
          <div className="hidden sm:flex items-center text-[11px] text-slate-700 dark:text-slate-300 bg-slate-100/90 dark:bg-white/5 border-b border-slate-200/80 dark:border-white/10 font-bold uppercase tracking-wider shrink-0 w-full animate-fade-in">
            {/* 1. Học sinh Header */}
            <div className="flex-1 min-w-[180px] px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-1.5 min-w-0">
              <span className="whitespace-nowrap font-extrabold">Học sinh</span>
              {saveStatus === 'saving' && (
                <span className="normal-case text-[9px] text-indigo-600 dark:text-indigo-400 font-extrabold flex items-center gap-1 bg-indigo-50 dark:bg-indigo-950/80 px-2 py-0.5 rounded-md animate-pulse whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping" />
                  Đang lưu...
                </span>
              )}
              {saveStatus === 'saved' && (
                <span className="normal-case text-[9px] text-emerald-600 dark:text-emerald-400 font-extrabold flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/80 px-1.5 py-0.5 rounded-md animate-fade-in whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Đã lưu
                </span>
              )}
              {saveStatus === 'idle' && (
                <span className="normal-case text-[9px] text-slate-400 dark:text-slate-500 font-bold hidden sm:flex items-center gap-1 opacity-80 whitespace-nowrap">
                  <Cloud className="w-3 h-3 text-slate-400 dark:text-slate-500 shrink-0" />
                  Tự động lưu
                </span>
              )}
            </div>

            {/* 2. Điểm danh Header */}
            <div className="w-28 sm:w-32 py-2.5 sm:py-3 text-center font-extrabold flex items-center justify-center whitespace-nowrap">
              Điểm danh
            </div>

            {/* 3. BTVN Header */}
            <div className="w-24 sm:w-28 py-2.5 sm:py-3 text-center font-extrabold flex items-center justify-center whitespace-nowrap">
              BTVN
            </div>

            {/* 4. Số buổi Header */}
            <div className="w-14 sm:w-16 py-2.5 sm:py-3 text-center font-extrabold flex items-center justify-center whitespace-nowrap">
              Buổi
            </div>

            {/* 5. Khác Header */}
            <div className="w-12 py-2.5 sm:py-3 text-center font-extrabold flex items-center justify-center whitespace-nowrap">
              Khác
            </div>
          </div>

          {/* 2. Mobile Section Bar (< sm) */}
          <div className="sm:hidden px-3 py-2 bg-slate-100/90 dark:bg-white/5 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
            <span className="font-extrabold uppercase text-[10px] tracking-wider text-slate-500 dark:text-slate-400">
              Danh sách học sinh ({filteredStudents.length})
            </span>
            {saveStatus === 'saving' && (
              <span className="text-[9px] text-indigo-600 dark:text-indigo-400 font-extrabold flex items-center gap-1 bg-indigo-50 dark:bg-indigo-950/80 px-1.5 py-0.5 rounded-md animate-pulse">
                <span className="w-1 h-1 rounded-full bg-indigo-500 animate-ping" />
                Đang lưu...
              </span>
            )}
            {saveStatus === 'saved' && (
              <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-extrabold flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/80 px-1.5 py-0.5 rounded-md">
                <span className="w-1 h-1 rounded-full bg-emerald-500" />
                Đã lưu
              </span>
            )}
          </div>

          {/* Table Body */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800/60 bg-white dark:bg-slate-900 w-full flex flex-col min-w-0 shrink-0">
            {filteredStudents.length === 0 ? (
              <div className="px-4 py-12 text-center text-slate-500 font-medium w-full">
                Chưa có học sinh nào.
              </div>
            ) : (
              (Object.entries(groupedStudents) as [string, Student[]][]).map(
                ([className, classStudents]) => (
                  <React.Fragment key={className}>
                    {/* Header Nhóm Lớp phân ranh giới - iOS Section Header */}
                    <div className="bg-slate-100/80 dark:bg-slate-800/90 backdrop-blur-md px-3 sm:px-4 py-2 flex items-center justify-between gap-3 border-b border-slate-200/80 dark:border-white/10 w-full">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
                        <span className="font-extrabold text-slate-850 dark:text-slate-100 text-xs sm:text-sm truncate">
                          Lớp {className}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-slate-200/60 dark:bg-white/10 text-slate-600 dark:text-slate-300 font-bold text-[10px] sm:text-[11px] shrink-0">
                          {classStudents.length} học sinh
                        </span>
                      </div>

                      <button
                        onClick={() =>
                          setClassToDelete({
                            name: className,
                            students: classStudents.map((s) => s.id),
                          })
                        }
                        className="text-[11px] font-bold text-rose-500 hover:text-rose-600 flex items-center gap-1 transition-colors px-2.5 py-1 bg-white/80 dark:bg-slate-900/80 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg shadow-2xs border border-slate-200/60 dark:border-white/10 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> <span>Xoá Lớp</span>
                      </button>
                    </div>
                    
                    {/* Render từng dòng học sinh */}
                    {classStudents.map((student) => {
                      const record = getRecord(student.id);
                      const isSelected = selectedStudentId === student.id;
                      const draft = drafts[student.id] || {};
      
                      const studentPresentInPeriod = getStudentPresentCountInPeriod(student.id);

                      return (
                        <StudentRow
                          key={student.id}
                          student={student}
                          draft={draft}
                          record={record}
                          isSelected={isSelected}
                          onSelect={handleSelectStudentWithPeriod}
                          onToggleAttendance={toggleAttendance}
                          onCycleHomework={cycleHomework}
                          onEditDraft={handleOpenStudentDraft}
                          onEditStudent={onEditStudent}
                          onDelete={handleDeleteStudent}
                          onShowStudentCard={handleShowStudentCard}
                          presentDaysInPeriod={studentPresentInPeriod}
                          periodMode={periodMode}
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

      {/* Footer controls (Apple Buttons) */}
      <div className="pt-2 flex flex-col sm:flex-row gap-3 w-full">
        <button
          onClick={() => setIsCombinedModalOpen(true)}
          className="flex-1 w-full apple-btn-indigo py-3 px-4 text-sm flex items-center justify-center gap-2 cursor-pointer shadow-md"
        >
          <Users className="w-4 h-4" /> Tính Gộp Phiếu Học Phí Gia Đình (Nhiều Con)
        </button>

        <button
          onClick={handleBatchDownload}
          disabled={filteredStudents.length === 0}
          className="flex-1 w-full apple-btn-glass py-3 px-4 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
        >
          <Download className="w-4 h-4" /> Xuất ZIP Nhóm / Lớp hiện tại
        </button>
      </div>

      {/* Combined Family Receipt Modal */}
      <CombinedReceiptModal
        isOpen={isCombinedModalOpen}
        onClose={() => setIsCombinedModalOpen(false)}
      />

      {/* --- MODAL 1: STUDENT QR CARD --- */}
      {selectedStudentForCard && (
        <div className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl max-w-sm w-full border border-slate-100 dark:border-slate-800 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              <h3 className="font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <QrCode className="w-5 h-5 text-indigo-500" /> Thẻ Học Viên QR
              </h3>
              <button
                onClick={() => setSelectedStudentForCard(null)}
                className="p-1 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Simulated printable boundary block */}
            <div className="flex flex-col items-center justify-center p-2">
              <div 
                id="student-card-render-area" 
                className="w-[270px] bg-slate-50 dark:bg-slate-950 border-2 border-dashed border-indigo-400/80 rounded-2xl p-4 flex flex-col items-center justify-between text-center relative shadow-sm overflow-hidden"
              >
                {/* Visual Accent */}
                <div className="absolute top-0 inset-x-0 h-2.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-600" />
                
                {/* Brand Title */}
                <div className="mt-2.5">
                  <h4 className="text-[12px] font-black uppercase text-indigo-600 dark:text-indigo-400 tracking-wider">
                    {currentUser?.centerName || "Học Viện Phiếu Học Tập"}
                  </h4>
                  <p className="text-[8px] font-semibold text-slate-400 uppercase tracking-widest mt-0.5">
                    {currentUser?.centerSlogan || "Học tập để kiến tạo tương lai"}
                  </p>
                </div>

                {/* Avatar Placeholder / Graphic */}
                <div className="my-3 w-14 h-14 rounded-full bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center border border-indigo-100 dark:border-indigo-900 shadow-inner">
                  <User className="w-7 h-7 text-indigo-500" />
                </div>

                {/* Student Details */}
                <div className="mb-2">
                  <h3 className="text-sm font-black text-slate-800 dark:text-slate-100 px-2 line-clamp-1 uppercase">
                    {selectedStudentForCard.name}
                  </h3>
                  <p className="text-[10px] font-extrabold text-indigo-500 tracking-wider mt-0.5 px-2.5 py-0.5 bg-indigo-50/60 dark:bg-indigo-950/40 rounded-full inline-block">
                    Lớp: {selectedStudentForCard.className}
                  </p>
                </div>

                {/* QR Code Container */}
                <div className="p-1 bg-white rounded-xl border border-slate-200/80 shadow-md">
                  {studentCardQr ? (
                    <img
                      src={studentCardQr}
                      alt="Student Card QR Code"
                      className="w-28 h-28 object-contain"
                      id="card-qr-element"
                    />
                  ) : (
                    <div className="w-28 h-28 bg-slate-100 flex items-center justify-center text-[10px] font-semibold text-slate-400">
                      Đang tạo mã QR...
                    </div>
                  )}
                </div>

                {/* Footer notes on the card */}
                <p className="text-[7px] font-bold text-slate-400 tracking-widest uppercase mt-3">
                  Mã thẻ: PHIEUHOCTAP-STU-{selectedStudentForCard.id}
                </p>
                <div className="text-[6px] text-indigo-400 dark:text-indigo-500 mt-1 font-bold">
                  Vui lòng đưa thẻ này ra trước camera quét khi vào lớp
                </div>
              </div>
            </div>

            {/* Instruction Callout */}
            <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium text-center bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 my-4 leading-relaxed">
              💡 <strong>Mẹo hay:</strong> Bạn có thể tải ảnh này về để in màu, ép dẻo làm thẻ đeo cổ hoặc móc khoá dán lên balo cho bé mang đi quét tiện lợi.
            </p>

            {/* Action buttons */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleDownloadCard(selectedStudentForCard.name)}
                className="flex items-center justify-center gap-1 py-2.5 px-3 bg-[#bd4444] hover:bg-[#a63939] text-white rounded-xl font-bold text-xs cursor-pointer transition-all active:scale-95 shadow-sm"
              >
                <Download className="w-3.5 h-3.5" /> Tải ảnh thẻ
              </button>
              <button
                type="button"
                onClick={() => setSelectedStudentForCard(null)}
                className="flex items-center justify-center gap-1 py-2.5 px-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs cursor-pointer transition-all active:scale-95 border border-slate-200 dark:border-slate-700 shadow-sm"
              >
                Đóng lại
              </button>
            </div>
          </div>
        </div>
      )}

      {successToast && (
        <div className="fixed bottom-5 right-5 bg-slate-900 border border-slate-800 text-white text-xs font-black px-4 py-3 rounded-xl shadow-2xl z-[9999] flex items-center gap-2 animate-fade-in animate-bounce">
          <Check className="w-4 h-4 text-emerald-500" />
          <span>{successToast}</span>
        </div>
      )}
    </div>
  );
}
