import React, { useMemo, useState } from "react";
import { getDaysInMonth } from "date-fns";
import { Save, X } from "lucide-react";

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
  const student = useMemo(() => {
    return students.find((s) => s.id === draft.studentId) || globalStudents.find((s) => s.id === draft.studentId);
  }, [students, globalStudents, draft.studentId]);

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

  // 🚀 SIÊU HÀM CHỤP ẢNH FOREIGN_OBJECT SVG GỐC
  const handleDownloadImage = async () => {
    const targetElement = document.querySelector(
      ".print-target"
    ) as HTMLDivElement;

    if (!targetElement) {
      alert("Không tìm thấy phiếu học tập!");
      return;
    }

    try {
      await document.fonts.ready;
      
      const width = 500;
      const height = targetElement.offsetHeight;

      const clonedNode = targetElement.cloneNode(true) as HTMLDivElement;
      clonedNode.style.width = `${width}px`;
      clonedNode.style.transform = "none";
      clonedNode.style.margin = "0";
      clonedNode.style.position = "relative";
      clonedNode.style.boxSizing = "border-box";

      let stylesHtml = "";
      for (const sheet of Array.from(document.styleSheets)) {
        try {
          const rules = Array.from(sheet.cssRules || sheet.rules);
          stylesHtml += rules.map(rule => rule.cssText).join("\n");
        } catch (e) {
          // Bỏ qua lỗi CORS
        }
      }

      const htmlString = new XMLSerializer().serializeToString(clonedNode)
        .replace(/&nbsp;/g, "&#160;");

      const svgString = `
        <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
          <defs>
            <style type="text/css">
              ${stylesHtml}
              .print-target { width: 500px !important; max-width: 500px !important; min-width: 500px !important; }
            </style>
          </defs>
          <foreignObject width="100%" height="100%">
            <div xmlns="http://www.w3.org/1999/xhtml" style="font-family: sans-serif; width: 100%; height: 100%;">
              ${htmlString}
            </div>
          </foreignObject>
        </svg>
      `;

      const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
      const urlHelper = window.URL || (window as any).webkitURL;
      const blobUrl = urlHelper.createObjectURL(svgBlob);

      const img = new Image();
      img.src = blobUrl;
      
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = width * 3;
        canvas.height = height * 3;
        
        const context = canvas.getContext("2d");
        if (context) {
          context.scale(3, 3);
          context.drawImage(img, 0, 0, width, height);
          
          const pngUrl = canvas.toDataURL("image/png", 1.0);
          const link = document.createElement("a");
          link.download = `Phieu_Hoc_Tap_${draft.studentName || "HocSinh"}.png`;
          link.href = pngUrl;
          link.click();
        }
        urlHelper.revokeObjectURL(blobUrl);
      };

      img.onerror = (e) => {
        console.error("Lỗi dựng ảnh SVG:", e);
        alert("Trình duyệt đang bận xử lý, b bấm tải lại phát nữa nhen b!");
      };

    } catch (error) {
      console.error("Lỗi xuất ảnh:", error);
      alert("Lỗi tiến trình tải ảnh!");
    }
  };

  return (
    <div className="space-y-6 w-full overflow-x-hidden px-2 sm:px-4 pb-32">
      {/* Download */}
      {draft.studentId && (
        <div className="flex flex-col sm:flex-row justify-end gap-3 w-full">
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
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-sm py-3 px-5 rounded-2xl shadow-md transition-all active:scale-95 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Tải ảnh phiếu học tập
          </button>
        </div>
      )}

      {/* Month / Year */}
      {draft.studentId && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="min-w-0">
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1 ml-1">
              Tháng
            </label>
            <select
              value={draft.month}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  month: Number(e.target.value),
                  attendedDays: [],
                })
              }
              className="w-full min-w-0 bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-900 shadow-sm"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  Tháng {m}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1 ml-1">
              Năm
            </label>
            <input
              type="number"
              value={draft.year}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  year: Number(e.target.value),
                  attendedDays: [],
                })
              }
              className="w-full min-w-0 bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-900 shadow-sm"
            />
          </div>
        </div>
      )}

      {/* Teacher Comment */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 md:p-5 shadow-sm space-y-4 overflow-hidden">
        <div className="flex items-center justify-between gap-3">
          <label className="text-xs font-semibold text-slate-500 uppercase tracking-widest">
            Nhận xét giáo viên
          </label>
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

        <textarea
          value={draft.comments}
          onChange={(e) =>
            setDraft({
              ...draft,
              comments: e.target.value,
            })
          }
          placeholder="Nhập nhận xét học sinh..."
          className="w-full min-h-[85px] bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 text-base md:text-xs resize-none outline-none focus:bg-white focus:ring-1 focus:ring-indigo-500 transition-all placeholder-slate-400"
        />

        {/* Trợ lý Gợi ý Lời Phê Động Viên Nhanh */}
        <div className="pt-2 border-t border-slate-100 space-y-3">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-3.5 bg-indigo-500 rounded-full"></span>
            <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">
              Gợi ý nhận xét động lực nhanh
            </span>
          </div>
          
          <div className="space-y-2.5">
            {/* Category 1 */}
            <div>
              <span className="text-[9px] font-black text-indigo-500 tracking-wider uppercase block mb-1">🌟 Thái độ & Kỷ luật</span>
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
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 hover:border-indigo-300 bg-white hover:bg-indigo-50/40 text-slate-700 hover:text-indigo-600 text-[11px] font-bold transition-all cursor-pointer shadow-xs whitespace-nowrap overflow-hidden text-ellipsis max-w-[200px]"
                    title={txt}
                  >
                    {txt}
                  </button>
                ))}
              </div>
            </div>

            {/* Category 2 */}
            <div>
              <span className="text-[9px] font-black text-teal-600 tracking-wider uppercase block mb-1">📈 Học thuật & Tiến bộ</span>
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
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 hover:border-teal-300 bg-white hover:bg-teal-50/40 text-slate-700 hover:text-teal-600 text-[11px] font-bold transition-all cursor-pointer shadow-xs whitespace-nowrap overflow-hidden text-ellipsis max-w-[200px]"
                    title={txt}
                  >
                    {txt}
                  </button>
                ))}
              </div>
            </div>

            {/* Category 3 */}
            <div>
              <span className="text-[9px] font-black text-rose-500 tracking-wider uppercase block mb-1">💪 Động viên bứt phá</span>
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
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 hover:border-rose-300 bg-white hover:bg-rose-50/40 text-slate-700 hover:text-rose-600 text-[11px] font-bold transition-all cursor-pointer shadow-xs whitespace-nowrap overflow-hidden text-ellipsis max-w-[200px]"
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
        <div className="bg-white rounded-2xl border border-slate-200 p-4 md:p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-2 select-none">
            <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-indigo-50 text-indigo-600 text-xs font-black">✓</span>
              Tùy chỉnh riêng từng buổi học
            </h4>
            <span className="text-xs text-slate-400 font-medium bg-slate-50 px-2 py-1 rounded-lg">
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
                  className="flex flex-row items-center justify-between p-2.5 bg-white border border-slate-200/70 rounded-2xl gap-3 shadow-sm transition-all hover:border-slate-300 w-full"
                >
                  {/* Cột trái: 3 cái nằm kế nhau gồm Ngày, BTVN, Ô tiền */}
                  <div className="flex items-center gap-2 shrink-0 select-none">
                    <span className="font-extrabold text-indigo-600 bg-indigo-50 px-2.5 py-1.5 text-xs rounded-xl border border-indigo-100 shadow-sm shrink-0">
                      Ngày {dayRecord.day}
                    </span>
                    <span className={`text-[9px] font-black px-1.5 py-1 rounded tracking-wide uppercase shrink-0 ${
                      dayRecord.homework === "done" ? "bg-emerald-50 text-emerald-600 border border-emerald-100" :
                      dayRecord.homework === "late" ? "bg-amber-50 text-amber-600 border border-amber-100" :
                      dayRecord.homework === "not_done" ? "bg-rose-50 text-rose-500 border border-rose-100" :
                      "bg-slate-100 text-slate-400"
                    }`}>
                      {dayRecord.homework === "done" ? "Đủ bài" : dayRecord.homework === "late" ? "Nộp trễ" : dayRecord.homework === "not_done" ? "Thiếu bài" : "K.Có bài"}
                    </span>
                    
                    {/* Ô tiền nhỏ gọn đặt cạnh trạng thái bài tập */}
                    <div className="flex items-center gap-1.5 relative w-[95px] shrink-0">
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
                        className="w-full text-right pr-6 pl-2 py-1.5 bg-white border border-slate-200 rounded-xl text-base md:text-xs font-bold text-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 shadow-sm"
                      />
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-slate-400 font-extrabold pointer-events-none">đ</span>
                    </div>
                  </div>

                  {/* Cột phải: Ô lớn để nhận xét/ghi chú nhanh */}
                  <div className="flex-1 min-w-0">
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
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-base md:text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium transition-all focus:bg-white placeholder-slate-400"
                    />
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Financial */}
      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 md:p-6 shadow-sm overflow-hidden relative">
        <div className="relative z-10 space-y-5">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="w-full sm:max-w-[200px]">
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">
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
                  className="w-full bg-white border border-slate-200 rounded-2xl pl-4 pr-10 py-3 text-sm font-bold text-slate-900 shadow-sm"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 pointer-events-none">đ</span>
              </div>
            </div>

            <div className="w-full sm:max-w-[200px]">
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">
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
                  className="w-full bg-white border border-slate-200 rounded-2xl pl-4 pr-10 py-3 text-sm font-bold text-slate-900 shadow-sm"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 pointer-events-none">đ</span>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm text-slate-600">
              <span>
                Tiền học ({draft.attendedDays?.filter((d: any) => !d.isAbsent).length || 0} buổi)
              </span>
              <span className="font-bold text-slate-900">
                {(draft.attendedDays?.filter((d: any) => !d.isAbsent) || []).reduce((sum: number, d: any) => sum + (d.price !== undefined && d.price !== null ? d.price : (draft.pricePerSession || 0)), 0).toLocaleString("vi-VN")} VNĐ
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-lg font-extrabold text-rose-600">
              <span>TỔNG CẦN ĐÓNG</span>
              <span>
                {((draft.attendedDays?.filter((d: any) => !d.isAbsent) || []).reduce((sum: number, d: any) => sum + (d.price !== undefined && d.price !== null ? d.price : (draft.pricePerSession || 0)), 0) + draft.additionalFees - draft.deductions).toLocaleString("vi-VN")} VNĐ
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
