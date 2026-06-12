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

  // 🚀 SIÊU HÀM CHỤP ẢNH FOREIGN_OBJECT SVG GỐC - CHẤP HẾT MỌI LOẠI OKLAB/OKLCH CỦA TAILWIND V4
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

      // 1. Nhân bản phần tử ngầm để đóng gói cấu trúc
      const clonedNode = targetElement.cloneNode(true) as HTMLDivElement;
      clonedNode.style.width = `${width}px`;
      clonedNode.style.transform = "none";
      clonedNode.style.margin = "0";
      clonedNode.style.position = "relative";
      clonedNode.style.boxSizing = "border-box";

      // 2. Thu thập toàn bộ CSS Style thực tế của ứng dụng (bao gồm Tailwind v4) để nhúng thẳng vào khối ảnh
      let stylesHtml = "";
      for (const sheet of Array.from(document.styleSheets)) {
        try {
          const rules = Array.from(sheet.cssRules || sheet.rules);
          stylesHtml += rules.map(rule => rule.cssText).join("\n");
        } catch (e) {
          // Bỏ qua lỗi CORS bảo mật nếu có stylesheet bên ngoài
        }
      }

      // Sửa lại các ký tự đặc biệt nguy hiểm trong text XML để tránh lỗi thẻ SVG
      const htmlString = new XMLSerializer().serializeToString(clonedNode)
        .replace(/&nbsp;/g, "&#160;");

      // 3. Khởi tạo cấu trúc chuỗi SVG thuần (Vượt qua mọi rào cản sập nguồn của thư viện cũ)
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

      // 4. Đẩy chuỗi vào Canvas của trình duyệt để kết xuất ra file PNG siêu nét x3
      const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
      const urlHelper = window.URL || (window as any).webkitURL;
      const blobUrl = urlHelper.createObjectURL(svgBlob);

      const img = new Image();
      img.src = blobUrl;
      
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = width * 3; // Nâng chất lượng x3 nét căng đét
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
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Xóa toàn bộ nhận xét mẫu?")) {
                  useStore
                    .getState()
                    .updateConfig({
                      ...config,
                      commentBank: [],
                    });
                }
              }}
              className="text-[11px] font-bold text-rose-500"
            >
              Xóa tất cả
            </button>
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
          className="w-full min-h-[120px] bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm resize-none outline-none"
        />
      </div>

      {/* Sessions Details editor */}
      {draft.studentId && draft.attendedDays && draft.attendedDays.filter((d: any) => !d.isAbsent).length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 md:p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-2">
            <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-indigo-50 text-indigo-600 text-xs font-black">✓</span>
              Tùy chỉnh riêng từng buổi học
            </h4>
            <span className="text-xs text-slate-400 font-medium bg-slate-50 px-2 py-1 rounded-lg">
              Đơn giá cơ bản: {(draft.pricePerSession || 0).toLocaleString("vi-VN")}đ
            </span>
          </div>

          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
            {draft.attendedDays
              .filter((d: any) => !d.isAbsent)
              .sort((a: any, b: any) => a.day - b.day)
              .map((dayRecord: any) => (
                <div 
                  key={dayRecord.day} 
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 bg-slate-55 border border-slate-200/60 rounded-xl gap-3"
                >
                  <div className="flex items-center gap-2.5 shrink-0 justify-between sm:justify-start">
                    <span className="font-extrabold text-slate-700 bg-white px-2.5 py-1 text-xs rounded-lg border border-slate-200 shadow-sm shrink-0">
                      Buổi Ngày {dayRecord.day}
                    </span>
                    <span className={`text-[9px] font-black px-2 py-0.5 rounded tracking-wide uppercase shrink-0 ${
                      dayRecord.homework === "done" ? "bg-emerald-50 text-emerald-600 border border-emerald-100" :
                      dayRecord.homework === "late" ? "bg-amber-50 text-amber-600 border border-amber-100" :
                      dayRecord.homework === "not_done" ? "bg-rose-50 text-rose-500 border border-rose-100" :
                      "bg-slate-100 text-slate-400"
                    }`}>
                      {dayRecord.homework === "done" ? "Đủ bài" : dayRecord.homework === "late" ? "Nộp trễ" : dayRecord.homework === "not_done" ? "Thiếu bài" : "K.Có bài"}
                    </span>
                  </div>

                  <div className="flex flex-col min-[480px]:flex-row min-[480px]:items-center gap-2.5 w-full flex-1">
                    <input
                      type="text"
                      value={dayRecord.note || ""}
                      onChange={(e) => {
                        const newAttendedDays = draft.attendedDays.map((d: any) =>
                          d.day === dayRecord.day ? { ...d, note: e.target.value } : d
                        );
                        setDraft({ ...draft, attendedDays: newAttendedDays });
                      }}
                      placeholder="Ghi chú (nhận xét nhanh buổi học)..."
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
                    />

                    <div className="flex items-center gap-1.5 shrink-0 justify-between min-[480px]:justify-end w-full min-[480px]:w-auto">
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Học phí:</span>
                      <div className="flex items-center gap-1">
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
                          className="w-24 text-right bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                        <span className="text-[10px] text-slate-400 font-extrabold">đ</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Financial */}
      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 md:p-6 shadow-sm overflow-hidden relative">
        <div className="relative z-10 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1">
                Đơn giá/buổi
              </label>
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
                className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1">
                Phụ thu
              </label>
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
                className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm"
              />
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
