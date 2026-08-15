import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { Certificate, Student, SystemConfig } from '../../store';
import { Award, Calendar, CheckCircle2, FileText, Landmark, User, Wallet, Sparkles } from 'lucide-react';

interface CertificatePreviewProps {
  draft: Certificate;
  teacherName: string;
  className?: string;
  students: Student[];
  config: SystemConfig;
  teacherBank: {
    bankId: string;
    accountNo: string;
    accountName: string;
    customQrUrl: string;
  };
  elementRef: React.RefObject<HTMLDivElement | null>;
  centerName?: string;
  centerSlogan?: string;
  address?: string;
  phone?: string;
}

export default function CertificatePreview({
  draft,
  teacherName,
  className,
  students,
  config,
  teacherBank,
  elementRef,
  centerName,
  centerSlogan,
  address,
  phone
}: CertificatePreviewProps) {

  // Tính số buổi đi học (không vắng)
  const attendedDaysCount = draft.attendedDays?.filter(d => !d.isAbsent).length || 0;
  
  // Tạo nội dung thông tin chuyển khoản mặc định
  const periodDesc = draft.periodTitle 
    ? draft.periodTitle 
    : (draft.startDate && draft.endDate)
      ? `${draft.startDate} den ${draft.endDate}`
      : `T${draft.month}`;
  const txInfo = `Hoc phi ${periodDesc} ${draft.studentName}`;

  // State lưu Base64 Data URI cho QR Code để đảm bảo 100% không bị dính lỗi CORS khi xuất canvas
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');

  useEffect(() => {
    let active = true;

    if (teacherBank.customQrUrl) {
      setQrCodeUrl(teacherBank.customQrUrl);
      return;
    }

    const bankCode = (teacherBank.bankId || 'MB Bank').toLowerCase().includes('mb') ? '970422' : (teacherBank.bankId || '970415');
    const accNo = teacherBank.accountNo || '0374527815';
    const accName = teacherBank.accountName || 'NGUYEN VAN A';
    const amount = draft.totalFee || 0;

    const vietQrUrl = `https://img.vietqr.io/image/${bankCode}-${accNo}-compact2.jpg?accountName=${encodeURIComponent(accName)}&amount=${amount}&addInfo=${encodeURIComponent(txInfo)}`;

    // Thử fetch ảnh VietQR và chuyển sang Base64 Data URI
    fetch(vietQrUrl)
      .then(res => {
        if (!res.ok) throw new Error("CORS or network error");
        return res.blob();
      })
      .then(blob => {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (active && typeof reader.result === 'string') {
            setQrCodeUrl(reader.result);
          }
        };
        reader.readAsDataURL(blob);
      })
      .catch(() => {
        // Fallback tạo QR bằng thư viện qrcode local thành Base64 Data URI
        const payload = `STK: ${accNo} (${teacherBank.bankId || 'MBBank'}) - CTK: ${accName} - ND: ${txInfo}`;
        QRCode.toDataURL(payload, { margin: 1, width: 200, color: { dark: '#0f172a', light: '#ffffff' } })
          .then(dataUrl => {
            if (active) setQrCodeUrl(dataUrl);
          })
          .catch(() => {});
      });

    return () => { active = false; };
  }, [draft.month, draft.studentName, draft.totalFee, teacherBank.bankId, teacherBank.accountNo, teacherBank.accountName, teacherBank.customQrUrl, txInfo]);

  const attendedDays = draft.attendedDays || [];
  const presentDays = attendedDays.filter(d => !d.isAbsent);
  const absentDaysList = attendedDays.filter(d => d.isAbsent);

  const presentDaysStr = presentDays.map(d => String(d.day).trim()).join(', ');
  const absentDaysStr = absentDaysList.map(d => String(d.day).trim()).join(', ');

  const doneHomeworkDays = presentDays.filter(d => d.homework === 'done');
  const lateHomeworkDays = presentDays.filter(d => d.homework === 'late');
  const notDoneHomeworkDays = presentDays.filter(d => d.homework === 'not_done');

  return (
    <div 
      ref={elementRef} 
      className="bg-white text-slate-900 w-full max-w-[480px] p-2.5 sm:p-3 shadow-2xl rounded-3xl overflow-hidden flex flex-col font-sans border border-slate-200/90 dark:border-slate-800 transition-all my-0"
    >
      {/* THẺ PHIẾU GỌN GÀNG, CHUẨN SẮC NÉT KHÔNG BỊ TRÚNG HÌNH LỖI */}
      <div className="print-target border border-slate-200/90 p-3 sm:p-4 flex flex-col justify-between bg-white relative rounded-2xl shadow-xs space-y-2.5 sm:space-y-3 min-w-0 w-full">
        
        {/* HEADER: LOGO & TIÊU ĐỀ BÁO CÁO */}
        <div className="border-b border-slate-150 pb-2.5 space-y-1.5 min-w-0">
          {centerName && (
            <div className="text-center text-[9.5px] sm:text-[10px] font-black text-slate-600 uppercase tracking-widest bg-slate-50 p-1.5 sm:p-2 rounded-xl border border-slate-100 leading-tight min-w-0 break-words">
              <span>{centerName}</span>
              {phone && <span className="text-slate-400 font-semibold normal-case block mt-0.5">Hotline: {phone}</span>}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center p-1 shrink-0">
                <img 
                  src="/logo.png" 
                  alt="Logo" 
                  className="w-full h-full object-contain" 
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              </div>
              <div className="min-w-0 py-0.5">
                <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-snug py-0.5 truncate">PHIẾU HỌC TẬP</h1>
                <p className="text-[10px] sm:text-[10.5px] font-bold text-slate-500 mt-0.5 flex items-center gap-1 font-mono truncate">
                  <Calendar className="w-3 h-3 text-indigo-600 shrink-0" />
                  <span>
                    {draft.periodTitle
                      ? draft.periodTitle
                      : (draft.startDate && draft.endDate)
                        ? `Từ ${draft.startDate} đến ${draft.endDate}`
                        : `Tháng ${draft.month} / ${draft.year}`}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* THÔNG TIN HỌC SINH & LỚP (Gọn gàng 2 cột) */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-2.5 sm:p-3 grid grid-cols-2 gap-2 text-xs min-w-0">
          <div className="space-y-0.5 pr-2 border-r border-slate-200/80 min-w-0">
            <span className="text-[9px] sm:text-[9.5px] font-bold text-slate-400 uppercase tracking-wider block truncate">Học Sinh</span>
            <p className="font-extrabold text-xs sm:text-sm text-slate-900 truncate leading-snug py-0.5">{draft.studentName}</p>
            <span className="inline-block text-[9.5px] sm:text-[10px] font-bold text-slate-600 bg-white px-1.5 sm:px-2 py-0.5 rounded-md border border-slate-200 truncate max-w-full">
              Lớp: {className || draft.className}
            </span>
          </div>

          <div className="space-y-0.5 pl-1 min-w-0">
            <span className="text-[9px] sm:text-[9.5px] font-bold text-slate-400 uppercase tracking-wider block truncate">Giáo Viên</span>
            <p className="font-extrabold text-xs sm:text-sm text-slate-900 truncate leading-snug py-0.5">{teacherName}</p>
            <span className="inline-block text-[9.5px] sm:text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 sm:px-2 py-0.5 rounded-md border border-indigo-100 truncate max-w-full">
              {presentDays.length} buổi có mặt
            </span>
          </div>
        </div>

        {/* TỔNG HỢP CHUYÊN CẦN & BTVN (3 Badges cực kì ngắn gọn) */}
        <div className="space-y-1.5 sm:space-y-2 min-w-0">
          <span className="text-[10px] sm:text-[10.5px] font-black text-slate-800 uppercase tracking-wider flex items-center gap-1 truncate">
            <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span>Kết quả chuyên cần & Bài tập</span>
          </span>

          <div className="grid grid-cols-3 gap-1 sm:gap-1.5 text-center min-w-0">
            <div className="bg-emerald-50 border border-emerald-200/80 p-1.5 sm:p-2 rounded-xl min-w-0">
              <span className="block text-[8.5px] sm:text-[9px] font-bold text-emerald-800 uppercase truncate">Có Mặt</span>
              <span className="font-black text-xs sm:text-sm text-emerald-700 font-mono truncate block">{presentDays.length} buổi</span>
            </div>

            <div className="bg-rose-50 border border-rose-200/80 p-1.5 sm:p-2 rounded-xl min-w-0">
              <span className="block text-[8.5px] sm:text-[9px] font-bold text-rose-800 uppercase truncate">Vắng Mặt</span>
              <span className="font-black text-xs sm:text-sm text-rose-700 font-mono truncate block">{absentDaysList.length} buổi</span>
            </div>

            <div className="bg-indigo-50 border border-indigo-200/80 p-1.5 sm:p-2 rounded-xl min-w-0">
              <span className="block text-[8.5px] sm:text-[9px] font-bold text-indigo-800 uppercase truncate">BTVN Đạt</span>
              <span className="font-black text-xs sm:text-sm text-indigo-700 font-mono truncate block">{doneHomeworkDays.length}/{presentDays.length}</span>
            </div>
          </div>

          {/* Chi tiết từng ngày đi học & ngày vắng mặt minh bạch */}
          <div className="text-[10px] sm:text-[10.5px] bg-slate-50 border border-slate-200/90 p-2 sm:p-2.5 rounded-xl text-slate-700 space-y-1 leading-snug min-w-0 break-words">
            <p className="break-words">
              <strong className="font-extrabold text-emerald-700 inline-flex items-center gap-1">
                <span>🟢 Đi học ({presentDays.length} buổi):</span>
              </strong>{" "}
              <span className="font-semibold text-slate-800 font-mono">
                {presentDaysStr ? `Ngày ${presentDaysStr}` : "Chưa ghi nhận ngày đi học"}
              </span>
            </p>

            <p className="break-words">
              <strong className="font-extrabold text-rose-600 inline-flex items-center gap-1">
                <span>🔴 Vắng học ({absentDaysList.length} buổi):</span>
              </strong>{" "}
              <span className="font-semibold text-slate-800 font-mono">
                {absentDaysList.length > 0 ? `Ngày ${absentDaysStr}` : "Không vắng buổi nào"}
              </span>
            </p>

            {lateHomeworkDays.length > 0 && (
              <p className="break-words text-amber-800">
                <strong className="font-extrabold text-amber-700">⚠️ BTVN nộp muộn:</strong>{" "}
                <span className="font-mono">Ngày {lateHomeworkDays.map((d) => String(d.day).trim()).join(", ")}</span>
              </p>
            )}

            {notDoneHomeworkDays.length > 0 && (
              <p className="break-words text-rose-800">
                <strong className="font-extrabold text-rose-700">❌ BTVN chưa làm:</strong>{" "}
                <span className="font-mono">Ngày {notDoneHomeworkDays.map((d) => String(d.day).trim()).join(", ")}</span>
              </p>
            )}
          </div>
        </div>

        {/* NHẬN XÉT GIÁO VIÊN */}
        {draft.comments && draft.comments.trim() && (
          <div className="space-y-1 min-w-0">
            <span className="text-[9.5px] sm:text-[10px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1 truncate">
              <FileText className="w-3 h-3 text-slate-400 shrink-0" />
              <span>Nhận xét từ giáo viên</span>
            </span>
            <div className="bg-amber-50/60 border border-amber-200/70 p-2 sm:p-2.5 rounded-xl text-[11px] sm:text-xs text-slate-800 font-medium leading-relaxed italic whitespace-pre-line min-w-0 break-words">
              "{draft.comments}"
            </div>
          </div>
        )}

        {/* BẢNG KÊ HỌC PHÍ & VIETQR CHUYỂN KHOẢN */}
        <div className="border-t border-slate-200 pt-2.5 space-y-2 min-w-0">
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2 sm:gap-2.5 items-stretch min-w-0">
            
            {/* Cột Trái: Chi tiết học phí */}
            <div className="bg-slate-50 border border-slate-200 p-2 sm:p-2.5 rounded-2xl flex flex-col justify-between space-y-1.5 text-xs min-w-0">
              <span className="text-[9.5px] sm:text-[10px] font-black text-slate-800 uppercase tracking-wider block truncate">Bảng kê học phí</span>
              
              <div className="space-y-1 text-[10px] sm:text-[11px] text-slate-600">
                <div className="flex justify-between items-center gap-1 min-w-0">
                  <span className="shrink-0 font-medium">Số buổi học:</span>
                  <strong className="text-slate-900 font-mono shrink-0">{attendedDaysCount} buổi</strong>
                </div>
                <div className="flex justify-between items-center gap-1 min-w-0">
                  <span className="shrink-0 font-medium">Đơn giá:</span>
                  <strong className="text-slate-900 font-mono shrink-0">{(draft.pricePerSession || 0).toLocaleString('vi-VN')}đ</strong>
                </div>
                {draft.additionalFees > 0 && (
                  <div className="flex justify-between items-center gap-1 text-amber-700 min-w-0">
                    <span className="shrink-0 font-medium">Phụ thu:</span>
                    <strong className="font-mono shrink-0">+{draft.additionalFees.toLocaleString('vi-VN')}đ</strong>
                  </div>
                )}
              </div>

              <div className="border-t border-slate-200/80 pt-1 flex justify-between items-center gap-1 min-w-0">
                <span className="font-extrabold text-slate-900 text-[10px] sm:text-[11px] uppercase shrink-0">Tổng cộng:</span>
                <span className="font-black text-rose-600 text-xs sm:text-sm font-mono shrink-0 whitespace-nowrap">
                  {(draft.totalFee || 0).toLocaleString('vi-VN')}đ
                </span>
              </div>
            </div>

            {/* Cột Phải: QR chuyển khoản */}
            <div className="bg-slate-50 border border-slate-200 p-2 sm:p-2.5 rounded-2xl flex items-center gap-2 min-w-0 overflow-hidden">
              {qrCodeUrl ? (
                <div className="w-13 h-13 sm:w-16 sm:h-16 bg-white p-1 rounded-xl border border-slate-200 shrink-0 flex items-center justify-center shadow-2xs">
                  <img 
                    src={qrCodeUrl} 
                    alt="QR chuyển khoản" 
                    className="w-full h-full object-contain" 
                    crossOrigin="anonymous" 
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent('MBBank 0374527815 NGUYEN VAN A ' + txInfo)}`;
                    }}
                  />
                </div>
              ) : (
                <div className="w-12 h-12 sm:w-16 sm:h-16 bg-slate-100 rounded-xl flex items-center justify-center shrink-0">
                  <Wallet className="w-5 h-5 sm:w-6 sm:h-6 text-slate-300" />
                </div>
              )}

              <div className="min-w-0 flex-1 text-[9.5px] sm:text-[10px] space-y-0.5 overflow-hidden">
                {teacherBank.bankId ? (
                  <>
                    <p className="font-black text-slate-900 truncate uppercase leading-tight">{teacherBank.bankId}</p>
                    <p className="font-mono font-extrabold text-rose-600 text-[10px] sm:text-[11px] truncate leading-tight">STK: {teacherBank.accountNo}</p>
                    <p className="text-slate-500 font-bold truncate uppercase leading-tight">{teacherBank.accountName}</p>
                    <p className="text-[8px] sm:text-[8.5px] font-mono text-amber-800 bg-amber-100/80 px-1 py-0.5 rounded truncate mt-0.5 block" title={`ND: ${txInfo}`}>
                      ND: {txInfo}
                    </p>
                  </>
                ) : (
                  <p className="text-slate-400 italic text-[9.5px] sm:text-[10px] leading-snug break-words">Chưa cài đặt TK ngân hàng</p>
                )}
              </div>
            </div>

          </div>
        </div>

        {/* FOOTER */}
        <div className="text-center pt-1">
          <p className="text-[10px] font-bold text-slate-500 italic">
            ❤️ Trân trọng cảm ơn Quý Phụ huynh đã luôn tin tưởng & đồng hành cùng {centerName || "Nhà trường"}!
          </p>
        </div>

      </div>
    </div>
  );
}

