import React, { useMemo, useState } from "react";
import { getDaysInMonth } from "date-fns";
import { Save, X, Download, Share2, CheckCircle2, XCircle, Users, Loader2 } from "lucide-react";
import { saveAs } from "file-saver";
import { exportNodeToCanvas } from "../../utils/styleExporter";
import { CombinedReceiptModal } from "./CombinedReceiptModal";
import { VoiceDictationButton, InlineVoiceInputButton } from "./VoiceDictationButton";

import {
  useStore,
  Certificate,
  Student,
  SystemConfig,
  AttendanceRecord,
} from "../../store";

export function CertificateForm({
  draft,
  setDraft,
  students,
  config,
}: {
  draft: Certificate;
  setDraft: React.Dispatch<React.SetStateAction<any>>;
  students: Student[];
  onSelectStudent?: (id: string) => void;
  onAddNew?: () => void;
  onEditStudent?: (id: string) => void;
  config: SystemConfig;
}) {
  const [searchTerm] = useState("");
  const [isConfirmingClearComments, setIsConfirmingClearComments] = useState(false);
  const [mobileImageModalUrl, setMobileImageModalUrl] = useState<string | null>(null);
  const [isCombinedModalOpen, setIsCombinedModalOpen] = useState(false);

  const filteredStudents = useMemo(() => {
    if (!searchTerm.trim()) return students;

    const lower = searchTerm.toLowerCase().trim();

    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(lower) ||
        s.className.toLowerCase().includes(lower),
    );
  }, [students, searchTerm]);

  const daysInMonth = useMemo(() => {
    return getDaysInMonth(new Date(draft.year, draft.month - 1));
  }, [draft.year, draft.month]);

  const daysArray = Array.from(
    { length: daysInMonth },
    (_, i) => i + 1,
  );

  const globalStudents = useStore((state) => state.students);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  const student = useMemo(() => {
    return students.find((s) => s.id === draft.studentId) || globalStudents.find((s) => s.id === draft.studentId);
  }, [students, globalStudents, draft.studentId]);

  const handleSaveCertificate = async () => {
    if (!draft.studentId) return;
    try {
      setIsSaving(true);
      const studentObj = student || globalStudents.find((s) => s.id === draft.studentId);
      const attendedList = draft.attendedDays?.filter((d: any) => !d.isAbsent) || [];
      const sessionFee = attendedList.reduce(
        (sum: number, d: any) =>
          sum + (d.price !== undefined && d.price !== null ? d.price : (draft.pricePerSession || studentObj?.pricePerSession || 0)),
        0
      );
      const totalFee = Math.max(0, sessionFee + (draft.additionalFees || 0) - (draft.deductions || 0));

      const certMonth = draft.month || (new Date().getMonth() + 1);
      const certYear = draft.year || new Date().getFullYear();

      const certToSave: Certificate = {
        ...draft,
        id: draft.id || `${draft.studentId}-${certYear}-${certMonth}`,
        studentId: draft.studentId,
        studentName: draft.studentName || studentObj?.name || "",
        className: draft.className || studentObj?.className || "",
        month: certMonth,
        year: certYear,
        paymentMethod: draft.paymentMethod || studentObj?.paymentMethod || "monthly",
        attendedDays: draft.attendedDays || [],
        pricePerSession: draft.pricePerSession ?? studentObj?.pricePerSession ?? 0,
        additionalFees: draft.additionalFees || 0,
        feeReason: draft.feeReason || "",
        deductions: draft.deductions || 0,
        deductionReason: draft.deductionReason || "",
        totalFee: totalFee,
        teacherId: useStore.getState().currentUser?.id || "",
        teacherName: useStore.getState().currentUser?.name || "",
        comments: draft.comments || "",
        dateCreated: draft.dateCreated || new Date().toISOString(),
        paymentStatus: draft.paymentStatus || "unpaid",
        customPaymentInfo: draft.customPaymentInfo || "",
      };

      // Lưu chính thức vào danh sách chứng chỉ & cập nhật bản nháp học sinh
      useStore.getState().addCertificate(certToSave);
      useStore.getState().updateDraft(draft.studentId, draft);
      await useStore.getState().syncWithServer(true);

      setSaveSuccessMsg(`Đã lưu phiếu học tập tháng ${certMonth}/${certYear} và đồng bộ đám mây Firestore thành công!`);
      setTimeout(() => setSaveSuccessMsg(null), 4000);
    } catch (err) {
      console.error("Lỗi khi lưu phiếu:", err);
      alert("Có lỗi khi lưu phiếu. Vui lòng thử lại!");
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenZalo = () => {
    if (student) {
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
    }
  };

  const handleShareMobileImage = async (url: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const file = new File([blob], `Phieu_Hoc_Tap_${draft.studentName || "HocSinh"}.png`, { type: "image/png" });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "Phiếu Học Tập",
          text: `Gửi phiếu học tập của học sinh ${draft.studentName || "Học sinh"}`
        });
      } else {
        alert("Trình duyệt này không hỗ trợ nút chia sẻ nhanh. Bạn hãy nhấn giữ trực tiếp vào ảnh ở trên để Lưu/Chia sẻ thủ công nhé!");
      }
    } catch (error) {
      console.error("Lỗi chia sẻ:", error);
      alert("Nút chia sẻ nhanh bị lỗi hoặc bị chặn. Bạn hãy nhấn giữ trực tiếp vào ảnh ở trên để Lưu/Chia sẻ thủ công nhé!");
    }
  };

  // 🚀 HÀM CHỤP ẢNH HTML2CANVAS CHUẨN KÍCH THƯỚC PREVIEW
  const handleDownloadImage = async () => {
    if (isDownloading) return;
    const targetElement = document.querySelector(
      ".print-target"
    ) as HTMLDivElement;

    if (!targetElement) {
      alert("Không tìm thấy phiếu học tập!");
      return;
    }

    try {
      setIsDownloading(true);
      await document.fonts.ready;
      
      const rootCard = (targetElement.parentElement || targetElement) as HTMLDivElement;
      const canvas = await exportNodeToCanvas(rootCard, "510px");

      const pngUrl = canvas.toDataURL("image/png", 1.0);
      canvas.toBlob((blob) => {
        if (blob) {
          saveAs(blob, `Phieu_Hoc_Tap_${draft.studentName || "HocSinh"}.png`);
        } else {
          const link = document.createElement("a");
          link.download = `Phieu_Hoc_Tap_${draft.studentName || "HocSinh"}.png`;
          link.href = pngUrl;
          link.click();
        }
      }, "image/png");

      // Tự động lưu phiếu vào hệ thống và đồng bộ Firestore khi tải ảnh
      handleSaveCertificate().catch(() => {});
    } catch (error) {
      console.error("Lỗi xuất ảnh:", error);
      alert("Không thể dựng ảnh lúc này!");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="space-y-6 w-full overflow-x-hidden px-2 sm:px-4 pb-32">
      {/* Toast thông báo lưu thành công */}
      {saveSuccessMsg && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex items-center gap-3 text-emerald-700 dark:text-emerald-300 font-bold text-xs sm:text-sm animate-in fade-in duration-200 shadow-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{saveSuccessMsg}</span>
        </div>
      )}

      {/* Download & Save Buttons */}
      {draft.studentId && (
        <div className="flex flex-col sm:flex-row justify-end gap-3 w-full">
          <button
            type="button"
            onClick={handleSaveCertificate}
            disabled={isSaving}
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm py-3 px-5 rounded-2xl shadow-md transition-all active:scale-95 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed border border-emerald-500/20"
            title="Lưu phiếu học tập vào sổ phiếu và đồng bộ ngay lên đám mây Firestore"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Save className="w-4 h-4 shrink-0" />
            )}
            <span>{isSaving ? "Đang lưu..." : "Lưu Phiếu Vào Hệ Thống"}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenZalo}
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-[#0068ff] hover:bg-[#005abe] text-white font-bold text-sm py-3 px-5 rounded-2xl shadow-md transition-all active:scale-95 cursor-pointer border border-[#0068ff]/20"
            title="Mở chat Zalo với phụ huynh học sinh này"
          >
            <div className="w-4.5 h-4.5 rounded-full bg-white text-[#0068ff] flex items-center justify-center font-black text-[11px] shrink-0 select-none">
              Z
            </div>
            <span>Mở Zalo Gửi Phụ Huynh</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadImage}
            disabled={isDownloading}
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-sm py-3 px-5 rounded-2xl shadow-md transition-all active:scale-95 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isDownloading ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Download className="w-4 h-4 shrink-0" />
            )}
            <span>{isDownloading ? "Đang xuất ảnh..." : "Tải ảnh phiếu học tập"}</span>
          </button>
        </div>
      )}

      {/* Month / Year & Custom Period Filter */}
      {draft.studentId && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 md:p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              📅 Khoảng thời gian áp dụng cho phiếu
            </span>
            <div className="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl text-[11px] font-bold">
              <button
                type="button"
                onClick={() => {
                  setDraft({
                    ...draft,
                    periodType: 'month',
                    startDate: undefined,
                    endDate: undefined,
                    periodTitle: undefined,
                  });
                }}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  !draft.periodType || draft.periodType === 'month'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                }`}
              >
                Theo Tháng
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  const d = now.getDay();
                  const diffToMonday = (d === 0 ? -6 : 1) - d;
                  const mon = new Date(now);
                  mon.setDate(now.getDate() + diffToMonday);
                  const sun = new Date(mon);
                  sun.setDate(mon.getDate() + 6);
                  const pad = (n: number) => String(n).padStart(2, '0');
                  const sStr = `${mon.getFullYear()}-${pad(mon.getMonth() + 1)}-${pad(mon.getDate())}`;
                  const eStr = `${sun.getFullYear()}-${pad(sun.getMonth() + 1)}-${pad(sun.getDate())}`;
                  const pTitle = `Tuần ${pad(mon.getDate())}/${pad(mon.getMonth() + 1)} - ${pad(sun.getDate())}/${pad(sun.getMonth() + 1)}/${sun.getFullYear()}`;
                  setDraft({
                    ...draft,
                    periodType: 'week',
                    startDate: sStr,
                    endDate: eStr,
                    periodTitle: pTitle,
                  });
                }}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  draft.periodType === 'week'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                }`}
              >
                Theo Tuần
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  const pad = (n: number) => String(n).padStart(2, '0');
                  const sStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;
                  const eStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
                  const pTitle = `Từ ${pad(1)}/${pad(now.getMonth() + 1)} đến ${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;
                  setDraft({
                    ...draft,
                    periodType: 'custom',
                    startDate: draft.startDate || sStr,
                    endDate: draft.endDate || eStr,
                    periodTitle: draft.periodTitle || pTitle,
                  });
                }}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  draft.periodType === 'custom'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                }`}
              >
                Từ Ngày - Đến Ngày
              </button>
            </div>
          </div>

          {/* Month / Year inputs if month mode */}
          {(!draft.periodType || draft.periodType === 'month') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="min-w-0">
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1 ml-1">
                  Tháng
                </label>
                <select
                  value={draft.month}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      month: Number(e.target.value),
                    })
                  }
                  className="w-full min-w-0 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 shadow-xs"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                    <option key={m} value={m} className="dark:bg-slate-800 dark:text-slate-100">
                      Tháng {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="min-w-0">
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1 ml-1">
                  Năm
                </label>
                <input
                  type="number"
                  value={draft.year}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      year: Number(e.target.value),
                    })
                  }
                  className="w-full min-w-0 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 shadow-xs"
                />
              </div>
            </div>
          )}

          {/* Custom Date Range inputs if custom or week mode */}
          {(draft.periodType === 'custom' || draft.periodType === 'week') && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="min-w-0">
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1 ml-1">
                    Từ ngày
                  </label>
                  <input
                    type="date"
                    value={draft.startDate || ""}
                    onChange={(e) => {
                      const newStart = e.target.value;
                      const parts = newStart.split('-');
                      const sFormatted = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : newStart;
                      const eFormatted = draft.endDate ? draft.endDate.split('-').reverse().join('/') : "";
                      setDraft({
                        ...draft,
                        startDate: newStart,
                        periodTitle: eFormatted ? `Từ ${sFormatted} đến ${eFormatted}` : `Từ ngày ${sFormatted}`,
                      });
                    }}
                    className="w-full min-w-0 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 shadow-xs"
                  />
                </div>

                <div className="min-w-0">
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1 ml-1">
                    Đến ngày
                  </label>
                  <input
                    type="date"
                    value={draft.endDate || ""}
                    onChange={(e) => {
                      const newEnd = e.target.value;
                      const parts = newEnd.split('-');
                      const eFormatted = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : newEnd;
                      const sFormatted = draft.startDate ? draft.startDate.split('-').reverse().join('/') : "";
                      setDraft({
                        ...draft,
                        endDate: newEnd,
                        periodTitle: sFormatted ? `Từ ${sFormatted} đến ${eFormatted}` : `Đến ngày ${eFormatted}`,
                      });
                    }}
                    className="w-full min-w-0 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 shadow-xs"
                  />
                </div>
              </div>

              {/* Quick range presets */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mr-1">
                  Chọn nhanh:
                </span>
                {[
                  { label: "7 ngày qua", days: 7 },
                  { label: "14 ngày qua", days: 14 },
                  { label: "30 ngày qua", days: 30 },
                ].map((item) => (
                  <button
                    key={item.days}
                    type="button"
                    onClick={() => {
                      const now = new Date();
                      const start = new Date(now);
                      start.setDate(now.getDate() - item.days + 1);
                      const pad = (n: number) => String(n).padStart(2, '0');
                      const sStr = `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`;
                      const eStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
                      const pTitle = `Từ ${pad(start.getDate())}/${pad(start.getMonth() + 1)} đến ${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;
                      setDraft({
                        ...draft,
                        startDate: sStr,
                        endDate: eStr,
                        periodTitle: pTitle,
                      });
                    }}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-indigo-50 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 hover:text-indigo-600 rounded-lg text-xs font-semibold transition-all cursor-pointer border border-slate-200 dark:border-slate-700"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Teacher Comment */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 md:p-5 shadow-sm space-y-4 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <label className="text-xs font-semibold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
            <span>Nhận xét giáo viên</span>
          </label>
          <div className="flex items-center gap-2 flex-wrap">
            <VoiceDictationButton
              currentText={draft.comments || ""}
              onTextChange={(newText) => {
                setDraft({
                  ...draft,
                  comments: newText,
                });
              }}
              size="sm"
              label="Đọc nhận xét (Micro)"
            />
            {config.commentBank.length > 0 && (
              <div className="flex items-center gap-1.5">
                {isConfirmingClearComments ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        useStore
                          .getState()
                          .updateConfig({
                            ...config,
                            commentBank: [],
                          });
                        setIsConfirmingClearComments(false);
                      }}
                      className="text-[11px] font-black text-rose-600 animate-pulse bg-rose-50 dark:bg-rose-950/40 px-2 py-1 rounded-lg cursor-pointer"
                    >
                      Chắc chắn xóa?
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsConfirmingClearComments(false)}
                      className="text-[11px] font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 px-2 py-1 rounded-lg cursor-pointer"
                    >
                      Hủy
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsConfirmingClearComments(true)}
                    className="text-[11px] font-bold text-rose-500 hover:text-rose-600 px-2 py-1 rounded-lg cursor-pointer bg-rose-50/40 sm:bg-transparent"
                  >
                    Xóa tất cả
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <textarea
          value={draft.comments}
          onChange={(e) =>
            setDraft({
              ...draft,
              comments: e.target.value,
            })
          }
          placeholder="Nhập nhận xét học sinh hoặc bấm nút 'Đọc nhận xét (Micro)' ở trên để nói trực tiếp..."
          className="w-full min-h-[85px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl px-3.5 py-2.5 text-base md:text-xs resize-none outline-none focus:bg-white dark:focus:bg-slate-800 focus:ring-1 focus:ring-indigo-500 transition-all placeholder-slate-400 text-slate-800 dark:text-slate-100"
        />

        {/* Trợ lý Gợi ý Lời Phê Động Viên Nhanh */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-3.5 bg-indigo-500 rounded-full"></span>
            <span className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              Gợi ý nhận xét động lực nhanh
            </span>
          </div>
          
          <div className="space-y-2.5">
            {/* Category 1 */}
            <div>
              <span className="text-[9px] font-black text-indigo-500 tracking-wider uppercase block mb-1">Thái độ & Kỷ luật</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Bé học tập rất chủ động, hăng hái phát biểu xây dựng bài.",
                  "Con vô cùng lễ phép, nghe giảng chăm chú và làm bài tự giác.",
                  "Bé tiếp thu nhanh, rất cá tính và hợp tác tốt với giáo viên.",
                  "Rất có trách nhiệm với việc học tập, đi học đúng giờ và nề nếp."
                ].map((txt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      const currentVal = draft.comments || "";
                      const space = currentVal ? " " : "";
                      setDraft({
                        ...draft,
                        comments: currentVal + space + txt
                      });
                    }}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-indigo-300 dark:hover:border-indigo-800 bg-white dark:bg-slate-800 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 text-[11px] font-bold transition-all cursor-pointer shadow-xs whitespace-nowrap overflow-hidden text-ellipsis max-w-[200px]"
                    title={txt}
                  >
                    {txt}
                  </button>
                ))}
              </div>
            </div>

            {/* Category 2 */}
            <div>
              <span className="text-[9px] font-black text-teal-600 dark:text-teal-500 tracking-wider uppercase block mb-1">Học thuật & Tiến bộ</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Thầy cô nhận thấy con có tiến bộ rõ rệt qua từng buổi học.",
                  "Trình bày bài tập cẩn thận hơn, nét chữ rõ ràng sạch đẹp hơn.",
                  "Nắm vững kiến thức trọng tâm bài học, làm đúng bài tập thực hành.",
                  "Bé có tư duy tốt nhạy bén, nhớ từ vựng và cấu trúc rất nhanh."
                ].map((txt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      const currentVal = draft.comments || "";
                      const space = currentVal ? " " : "";
                      setDraft({
                        ...draft,
                        comments: currentVal + space + txt
                      });
                    }}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-teal-300 dark:hover:border-teal-850 bg-white dark:bg-slate-800 hover:bg-teal-50/40 dark:hover:bg-teal-950/40 text-slate-700 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 text-[11px] font-bold transition-all cursor-pointer shadow-xs whitespace-nowrap overflow-hidden text-ellipsis max-w-[200px]"
                    title={txt}
                  >
                    {txt}
                  </button>
                ))}
              </div>
            </div>

            {/* Category 3 */}
            <div>
              <span className="text-[9px] font-black text-rose-500 dark:text-rose-400 tracking-wider uppercase block mb-1">Động viên bứt phá</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Con thông minh lắm, cẩn thận thêm xíu nữa là đạt điểm tuyệt đối nha!",
                  "Thầy cô mong con tự tin phát biểu nhiều hơn nữa để bứt phá học kỳ tới.",
                  "Luyện tập thêm ở nhà để nhớ bài lâu hơn nhé, thầy cô tin con làm được!",
                  "Chúc mừng con đã hoàn thành xuất sắc tháng học với sự nỗ lực đáng mong đợi!"
                ].map((txt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      const currentVal = draft.comments || "";
                      const space = currentVal ? " " : "";
                      setDraft({
                        ...draft,
                        comments: currentVal + space + txt
                      });
                    }}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-rose-300 dark:hover:border-rose-850 bg-white dark:bg-slate-800 hover:bg-rose-50/40 dark:hover:bg-rose-950/40 text-slate-700 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 text-[11px] font-bold transition-all cursor-pointer shadow-xs whitespace-nowrap overflow-hidden text-ellipsis max-w-[200px]"
                    title={txt}
                  >
                    {txt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sessions Details editor - ĐÃ TỐI ƯU CHUYỂN THÀNH SLOT, XÓA Ô TRÒN RÁC, BỎ CHỮ HỌC PHÍ, KÉO DÀI GHI CHÚ CHỐNG TRÀN */}
      {draft.studentId && draft.attendedDays && draft.attendedDays.filter((d: any) => !d.isAbsent).length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 md:p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 dark:border-slate-850 pb-3 gap-2 select-none">
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 text-xs font-black">✓</span>
              Tùy chỉnh riêng từng buổi học
            </h4>
            <span className="text-xs text-slate-400 dark:text-slate-500 font-medium bg-slate-50 dark:bg-slate-950 px-2 py-1 rounded-lg">
              Đơn giá cơ bản: {(draft.pricePerSession || 0).toLocaleString("vi-VN")}đ
            </span>
          </div>

          <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
            {draft.attendedDays
              .filter((d: any) => !d.isAbsent)
              .sort((a: any, b: any) => a.day - b.day)
              .map((dayRecord: any) => (
                <div 
                  key={dayRecord.day} 
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/80 rounded-2xl gap-2.5 sm:gap-3 shadow-sm transition-all hover:border-slate-300 dark:hover:border-slate-650 w-full"
                >
                  {/* Cột trái: 3 cái gồm Ngày, BTVN, Ô tiền */}
                  <div className="grid grid-cols-3 gap-1.5 sm:flex sm:items-center sm:justify-start sm:gap-2 shrink-0 select-none w-full sm:w-auto">
                    <span className="font-extrabold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-1.5 text-xs rounded-xl border border-indigo-100 dark:border-indigo-900/60 shadow-sm shrink-0 text-center flex items-center justify-center h-8">
                      Ngày {dayRecord.day}
                    </span>
                    <span className={`text-[10px] font-black px-1.5 py-1 rounded-xl tracking-wide uppercase shrink-0 text-center flex items-center justify-center border h-8 ${
                      dayRecord.homework === "done" ? "bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900/40" :
                      dayRecord.homework === "late" ? "bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/40" :
                      dayRecord.homework === "not_done" ? "bg-rose-50 text-rose-500 border-rose-100 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-900/40" :
                      "bg-slate-100 text-slate-400 dark:bg-slate-950 dark:text-slate-600 border-slate-200 dark:border-slate-800"
                    }`}>
                      {dayRecord.homework === "done" ? "Đủ bài" : dayRecord.homework === "late" ? "Nộp trễ" : dayRecord.homework === "not_done" ? "Thiếu bài" : "K.Có bài"}
                    </span>
                    
                    {/* Ô tiền nhỏ gọn đặt cạnh trạng thái bài tập */}
                    <div className="flex items-center gap-1.5 relative w-full sm:w-[95px] shrink-0 h-8">
                      <input
                        type="text"
                        value={
                          dayRecord.price === undefined || dayRecord.price === null
                            ? ""
                            : dayRecord.price.toLocaleString("vi-VN")
                        }
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, "");
                          const numVal = val ? Number(val) : undefined;
                          const newAttendedDays = draft.attendedDays.map((d: any) =>
                            d.day === dayRecord.day ? { ...d, price: numVal } : d
                          );
                          setDraft({ ...draft, attendedDays: newAttendedDays });
                        }}
                        placeholder={(draft.pricePerSession || 0).toLocaleString("vi-VN")}
                        className="w-full h-full text-right pr-6 pl-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-indigo-600 dark:text-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 shadow-sm"
                      />
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-slate-400 dark:text-slate-500 font-extrabold pointer-events-none">đ</span>
                    </div>
                  </div>

                  {/* Cột phải: Ô lớn để nhận xét/ghi chú nhanh + Micro đọc giọng nói */}
                  <div className="w-full sm:flex-1 min-w-0 flex items-center gap-1.5">
                    <input
                      type="text"
                      value={dayRecord.note || ""}
                      onChange={(e) => {
                        const newAttendedDays = draft.attendedDays.map((d: any) =>
                          d.day === dayRecord.day ? { ...d, note: e.target.value } : d
                        );
                        setDraft({ ...draft, attendedDays: newAttendedDays });
                      }}
                      placeholder="Ghi chú, nhận xét nhanh buổi học..."
                      className="flex-1 min-w-0 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium transition-all focus:bg-white dark:focus:bg-slate-800 placeholder-slate-400 text-slate-800 dark:text-slate-100"
                    />
                    <InlineVoiceInputButton
                      title={`Đọc nhận xét ngày ${dayRecord.day}`}
                      onTextAppend={(spokenText) => {
                        const currentVal = dayRecord.note || "";
                        const separator = currentVal.trim().length > 0 ? " " : "";
                        const newNote = `${currentVal}${separator}${spokenText}`;
                        const newAttendedDays = draft.attendedDays.map((d: any) =>
                          d.day === dayRecord.day ? { ...d, note: newNote } : d
                        );
                        setDraft({ ...draft, attendedDays: newAttendedDays });
                      }}
                    />
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Financial */}
      <div className="bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 md:p-6 shadow-sm overflow-hidden relative">
        <div className="relative z-10 space-y-5">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="w-full sm:max-w-[200px]">
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                Đơn giá/buổi
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={
                    draft.pricePerSession === 0
                      ? ""
                      : draft.pricePerSession.toLocaleString("vi-VN")
                  }
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "");
                    setDraft({
                      ...draft,
                      pricePerSession: Number(val),
                    });
                  }}
                  className="w-full bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-700 rounded-2xl pl-4 pr-10 py-3 text-sm font-bold text-slate-900 dark:text-slate-100 shadow-sm"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 dark:text-slate-500 pointer-events-none">đ</span>
              </div>
            </div>

            <div className="w-full sm:max-w-[200px]">
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                Phụ thu
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={
                    draft.additionalFees === 0
                      ? ""
                      : draft.additionalFees.toLocaleString("vi-VN")
                  }
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "");
                    setDraft({
                      ...draft,
                      additionalFees: Number(val),
                    });
                  }}
                  className="w-full bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-700 rounded-2xl pl-4 pr-10 py-3 text-sm font-bold text-slate-900 dark:text-slate-100 shadow-sm"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 dark:text-slate-500 pointer-events-none">đ</span>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm text-slate-600 dark:text-slate-400">
              <span>
                Tiền học ({draft.attendedDays?.filter((d: any) => !d.isAbsent).length || 0} buổi)
              </span>
              <span className="font-bold text-slate-900 dark:text-slate-200">
                {(draft.attendedDays?.filter((d: any) => !d.isAbsent) || []).reduce((sum: number, d: any) => sum + (d.price !== undefined && d.price !== null ? d.price : (draft.pricePerSession || 0)), 0).toLocaleString("vi-VN")} VNĐ
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-lg font-extrabold text-rose-600 dark:text-rose-500">
              <span>TỔNG CẦN ĐÓNG</span>
              <span>
                {((draft.attendedDays?.filter((d: any) => !d.isAbsent) || []).reduce((sum: number, d: any) => sum + (d.price !== undefined && d.price !== null ? d.price : (draft.pricePerSession || 0)), 0) + draft.additionalFees - draft.deductions).toLocaleString("vi-VN")} VNĐ
              </span>
            </div>

            {/* Trạng thái đóng học phí */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Trạng Thái Thu Học Phí (Tháng {draft.month}/{draft.year})
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, paymentStatus: 'paid' })}
                  className={`py-3 px-4 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 border transition-all cursor-pointer shadow-xs ${
                    draft.paymentStatus === 'paid'
                      ? "bg-emerald-500 text-white border-emerald-600 shadow-md shadow-emerald-500/20 scale-[1.02]"
                      : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>🟢 ĐÃ THU HỌC PHÍ</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, paymentStatus: 'unpaid' })}
                  className={`py-3 px-4 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 border transition-all cursor-pointer shadow-xs ${
                    draft.paymentStatus === 'unpaid' || !draft.paymentStatus
                      ? "bg-rose-500 text-white border-rose-600 shadow-md shadow-rose-500/20 scale-[1.02]"
                      : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  }`}
                >
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>🔴 CHƯA THU / CÒN THIẾU</span>
                </button>
              </div>

              {/* Combined Receipt Link */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setIsCombinedModalOpen(true)}
                  className="w-full py-2.5 px-3 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs"
                >
                  <Users className="w-4 h-4 text-indigo-500" />
                  <span>Phụ huynh có 2+ con theo học? Bấm để Tính Gộp Phiếu Học Phí</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <CombinedReceiptModal
        isOpen={isCombinedModalOpen}
        onClose={() => setIsCombinedModalOpen(false)}
        preSelectedStudentIds={draft.studentId ? [draft.studentId] : []}
      />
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
    </div>
  );
}
