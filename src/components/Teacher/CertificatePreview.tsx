import React from 'react';
import { Certificate, Student, SystemConfig } from '../../store';
import { Award, Calendar, CheckCircle2, FileText, Landmark, User, Wallet } from 'lucide-react';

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
}

export default function CertificatePreview({
  draft,
  teacherName,
  className,
  students,
  config,
  teacherBank,
  elementRef
}: CertificatePreviewProps) {

  // Tính số buổi đi học (không vắng)
  const attendedDaysCount = draft.attendedDays?.filter(d => !d.isAbsent).length || 0;
  
  // Tạo nội dung thông tin chuyển khoản mặc định
  const txInfo = `Hoc phi thang ${draft.month} cua ${draft.studentName}`;

  // Tạo URL VietQR hoặc lấy custom QR
  let qrCodeUrl = "";
  if (teacherBank.customQrUrl) {
    qrCodeUrl = teacherBank.customQrUrl;
  } else if (teacherBank.bankId && teacherBank.accountNo) {
    qrCodeUrl = `https://img.vietqr.io/image/${teacherBank.bankId}-${teacherBank.accountNo}-compact2.jpg?accountName=${encodeURIComponent(teacherBank.accountName)}&amount=${draft.totalFee}&addInfo=${encodeURIComponent(txInfo)}`;
  }

  return (
    <div 
      ref={elementRef} 
      className="bg-white text-slate-900 w-[510px] min-h-[840px] p-1 shadow-md rounded-none overflow-hidden flex flex-col animate-fadeIn font-sans"
    >
      {/* Thẻ in chính thức với viền học thuật cổ điển */}
      <div className="print-target border-8 border-[#1e293b] p-6 flex flex-col justify-between bg-white relative flex-1">
        {/* Viền đôi góc cách điệu kiểu hoàng gia cổ điển */}
        <div className="absolute inset-1 border border-amber-500/40 pointer-events-none"></div>
        <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-amber-500"></div>
        <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-amber-500"></div>
        <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-amber-500"></div>
        <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-amber-500"></div>
 
        {/* PHẦN ĐẦU TRANG: Logo & Tiêu đề chính */}
        <div>
          <div className="flex flex-col items-center justify-center border-b-2 border-amber-500/30 pb-4 mb-4 select-none text-center">
            <div className="mb-2">
              <img 
                src="/logo.png" 
                alt="Logo" 
                className="w-14 h-14 object-contain mx-auto" 
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
            <h1 className="text-2xl font-black text-[#1e293b] tracking-wider uppercase font-serif">
              Phiếu Học Tập
            </h1>
            <div className="mt-1.5 flex items-center justify-center gap-1.5 bg-slate-150 text-[#1e293b] px-3 py-1 rounded-full border border-amber-500/30 shadow-xs">
              <Calendar className="w-3.5 h-3.5 text-amber-500" />
              <span className="text-[10px] font-black uppercase tracking-wider font-mono">Tháng {draft.month} / {draft.year}</span>
            </div>
          </div>
 
          {/* THÔNG TIN HỌC SINH & GIÁO VIÊN */}
          <div className="bg-slate-50 border border-slate-200/65 rounded-xl p-4 grid grid-cols-2 gap-4 mb-5 select-none">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <User className="w-4 h-4 text-slate-500 shrink-0" />
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Học sinh</span>
              </div>
              <p className="text-base font-black text-[#1e293b]">{draft.studentName}</p>
              <div className="flex items-center gap-1">
                <span className="text-[11px] font-bold text-slate-600 bg-slate-200/60 px-2 py-0.5 rounded">
                  Lớp: {className || draft.className}
                </span>
              </div>
            </div>
 
            <div className="space-y-1.5 border-l border-slate-200 pl-4">
              <div className="flex items-center gap-1.5">
                <Award className="w-4 h-4 text-slate-500 shrink-0" />
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Giáo viên phụ trách</span>
              </div>
              <p className="text-base font-black text-[#1e293b]">{teacherName}</p>
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200/30">
                Đã đồng bộ hệ thống
              </span>
            </div>
          </div>
 
          {/* TIÊU ĐỀ BẢNG ĐIỂM DANH & CHUYÊN CẦN */}
          <div className="flex justify-between items-center mb-3 select-none">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#1e293b]" />
              <span className="text-[12px] font-black text-[#1e293b] uppercase tracking-wider">Báo cáo chuyên cần & học tập</span>
            </div>
          </div>
 
          {/* CHỈ TIÊU CHI TIẾT TỔNG HỢP DANH SÁCH - 3 MỤC RÕ RÀNG */}
          {(() => {
            const attendedDays = draft.attendedDays || [];
            const presentDays = attendedDays.filter(d => !d.isAbsent);
            const absentDaysList = attendedDays.filter(d => d.isAbsent);
 
            const presentDaysStr = presentDays.map(d => d.day).join(', ');
            const absentDaysStr = absentDaysList.map(d => d.day).join(', ');
 
            const doneHomeworkDays = presentDays.filter(d => d.homework === 'done');
            const lateHomeworkDays = presentDays.filter(d => d.homework === 'late');
            const notDoneHomeworkDays = presentDays.filter(d => d.homework === 'not_done');
 
            const doneHomeworkStr = doneHomeworkDays.map(d => d.day).join(', ');
            const lateHomeworkStr = lateHomeworkDays.map(d => d.day).join(', ');
            const notDoneHomeworkStr = notDoneHomeworkDays.map(d => d.day).join(', ');
 
            return (
              <div className="bg-slate-50 border border-slate-200/65 rounded-xl p-4.5 space-y-4 mb-5 select-none animate-fadeIn">
                {/* Mục 1: Có mặt */}
                <div className="space-y-1">
                  <h4 className="text-[13px] font-black text-slate-700 uppercase tracking-wider">✓ Đi học (Có mặt):</h4>
                  <p className="text-[14.5px] font-bold text-slate-800 leading-relaxed">
                    Có mặt <span className="text-emerald-700 font-extrabold">{presentDays.length} buổi</span>
                    {presentDays.length > 0 ? (
                      <span className="text-slate-500 font-medium"> (Chi tiết buổi: {presentDaysStr})</span>
                    ) : (
                      <span className="text-rose-500 font-medium"> (Chưa đi học buổi nào)</span>
                    )}
                  </p>
                </div>
 
                {/* Mục 2: Vắng mặt */}
                <div className="space-y-1 border-t border-slate-200/50 pt-3">
                  <h4 className="text-[13px] font-black text-slate-700 uppercase tracking-wider">✗ Nghỉ học (Vắng mặt):</h4>
                  <p className="text-[14.5px] font-bold text-slate-800 leading-relaxed">
                    Vắng <span className="text-rose-700 font-extrabold">{absentDaysList.length} buổi</span>
                    {absentDaysList.length > 0 ? (
                      <span className="text-slate-500 font-medium"> (Chi tiết buổi: {absentDaysStr})</span>
                    ) : (
                      <span className="text-slate-400 font-medium italic"> (Không vắng buổi nào)</span>
                    )}
                  </p>
                </div>
 
                {/* Mục 3: Bài tập về nhà */}
                <div className="space-y-1.5 border-t border-slate-200/50 pt-3">
                  <h4 className="text-[13px] font-black text-slate-700 uppercase tracking-wider">✎ Tình hình làm bài tập về nhà (BTVN):</h4>
                  <div className="text-[13.5px] font-bold space-y-1 pl-1">
                    {doneHomeworkDays.length > 0 && (
                      <div className="text-slate-800 font-semibold text-[13px]">
                        • Hoàn thành: <span className="text-emerald-700 font-black">{doneHomeworkDays.length} buổi</span> <span className="text-slate-400 font-medium text-[11.5px]">(Buổi: {doneHomeworkStr})</span>
                      </div>
                    )}
                    {lateHomeworkDays.length > 0 && (
                      <div className="text-slate-800 font-semibold text-[13px]">
                        • Nộp muộn Đủ: <span className="text-amber-700 font-black">{lateHomeworkDays.length} buổi</span> <span className="text-slate-400 font-medium text-[11.5px]">(Buổi: {lateHomeworkStr})</span>
                      </div>
                    )}
                    {notDoneHomeworkDays.length > 0 && (
                      <div className="text-slate-800 font-semibold text-[13px]">
                        • Chưa hoàn thành: <span className="text-rose-700 font-black">{notDoneHomeworkDays.length} buổi</span> <span className="text-slate-400 font-medium text-[11.5px]">(Buổi: {notDoneHomeworkStr})</span>
                      </div>
                    )}
                    {doneHomeworkDays.length === 0 && lateHomeworkDays.length === 0 && notDoneHomeworkDays.length === 0 && (
                      <div className="text-slate-400 italic font-semibold">• Chưa ghi nhận thông tin làm bài tập.</div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
 
          {/* NHẬN XÉT CỦA GIÁO VIÊN */}
          <div className="mb-5">
            <div className="flex items-center gap-1.5 mb-1.5 select-none font-sans">
              <FileText className="w-4 h-4 text-[#1e293b]" />
              <span className="text-[11px] font-black text-[#1e293b] uppercase tracking-wider">Nhận xét của giáo viên</span>
            </div>
            <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-xl shadow-sm">
              <p className="text-[13px] text-slate-850 italic font-bold leading-relaxed whitespace-pre-line">
                {draft.comments || "Bé học tập tiến bộ, có tinh thần tương tác tốt trong lớp. Luôn cố gắng tự làm bài tập và lắng nghe bài giảng cẩn thận."}
              </p>
            </div>
          </div>
        </div>
 
        {/* PHẦN DƯỚI: SỔ HỌC PHÍ & QR CHUYỂN KHOẢN */}
        <div>
          <div className="grid grid-cols-[1.15fr_0.85fr] gap-3.5 border-t-2 border-slate-100 pt-4 mt-2 mb-2">
            
            {/* THÔNG TIN CHI TIẾT TIỀN HỌC PHÍ */}
            <div className="flex flex-col justify-start select-none space-y-2">
              <div className="flex items-center gap-1.5">
                <Wallet className="w-4 h-4 text-slate-700" />
                <span className="text-[11px] font-black text-[#1e293b] uppercase tracking-wider">Bảng kê học phí</span>
              </div>
              
              <div className="space-y-1.5 text-[11px] font-semibold text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200/60">
                <div className="flex justify-between items-center gap-2 whitespace-nowrap">
                  <span>Số buổi học:</span>
                  <span className="font-black text-[#1e293b]">{attendedDaysCount} buổi</span>
                </div>
                <div className="flex justify-between items-center gap-2 whitespace-nowrap">
                  <span>Học phí mỗi buổi:</span>
                  <span className="font-black text-[#1e293b]">{draft.pricePerSession?.toLocaleString('vi-VN')} đ</span>
                </div>
                {draft.additionalFees > 0 && (
                  <div className="flex justify-between items-center gap-2 text-yellow-800 whitespace-nowrap">
                    <span>Phụ thu ({draft.feeReason || "Khác"}):</span>
                    <span className="font-black">+{draft.additionalFees?.toLocaleString('vi-VN')} đ</span>
                  </div>
                )}
                {draft.deductions > 0 && (
                  <div className="flex justify-between items-center gap-2 text-emerald-700 whitespace-nowrap">
                    <span>Giảm trừ ({draft.deductionReason || "Phép"}):</span>
                    <span className="font-black">-{draft.deductions?.toLocaleString('vi-VN')} đ</span>
                  </div>
                )}
                
                <div className="border-t border-slate-200 my-1.5 pb-1.5"></div>
                
                {/* Học phí cần thanh toán trên 1 dòng duy nhất */}
                <div className="flex justify-between items-center gap-1.5 text-[11px] whitespace-nowrap">
                  <span className="font-black text-[#1e293b] uppercase tracking-wide text-[10px] shrink-0">Cần thanh toán:</span>
                  <span className="font-black text-rose-600 text-[14px] font-mono shrink-0 select-all">
                    {draft.totalFee?.toLocaleString('vi-VN')} đ
                  </span>
                </div>
              </div>
            </div>
 
            {/* THÔNG TIN THANH TOÁN QR */}
            <div className="flex flex-col space-y-2">
              <div className="flex items-center gap-1.5">
                <Landmark className="w-4 h-4 text-slate-700" />
                <span className="text-[11px] font-black text-[#1e293b] uppercase tracking-wider">Thông tin chuyển khoản</span>
              </div>
 
              <div className="flex gap-2 bg-slate-50 p-2 border border-slate-200/60 rounded-xl items-center min-h-[140px] select-none">
                {qrCodeUrl ? (
                  <div className="relative w-18 h-18 bg-white p-1 rounded-lg border border-slate-200 flex items-center justify-center shadow-sm shrink-0">
                    <img 
                      src={qrCodeUrl} 
                      alt="VietQR code" 
                      className="w-full h-full object-contain" 
                      crossOrigin="anonymous" 
                    />
                  </div>
                ) : (
                  <div className="w-18 h-18 bg-slate-100 border border-slate-200 rounded-lg flex flex-col items-center justify-center shrink-0">
                    <Wallet className="w-5 h-5 text-slate-300" />
                    <span className="text-[7px] font-bold text-center text-slate-400 uppercase mt-1">Chưa có QR</span>
                  </div>
                )}
 
                <div className="text-[10px] font-bold text-slate-750 leading-relaxed flex-1 min-w-0">
                  {teacherBank.bankId ? (
                    <div className="space-y-0.5">
                      <p className="text-slate-900 font-extrabold text-[10px] whitespace-nowrap overflow-hidden text-ellipsis leading-tight" title={teacherBank.bankId}>{teacherBank.bankId}</p>
                      <p className="font-mono text-[#1e293b] select-all text-[11px] whitespace-nowrap leading-tight">STK: <span className="font-black text-rose-600">{teacherBank.accountNo}</span></p>
                      <p className="uppercase text-slate-500 font-extrabold text-[8.5px] whitespace-nowrap overflow-hidden text-ellipsis leading-tight" title={teacherBank.accountName}>{teacherBank.accountName}</p>
                      <div className="text-[9px] font-bold text-[#d97706] bg-amber-50/70 border border-amber-200/50 p-1.5 rounded-md mt-1 select-all whitespace-normal break-words leading-normal">
                        <span className="text-amber-800 uppercase text-[7.5px] tracking-wider block font-black mb-0.5">Nội dung (ND):</span>
                        <span className="font-mono">{txInfo}</span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-slate-400 leading-normal italic text-[10px]">
                      Chưa cấu hình thông tin ngân hàng.
                    </p>
                  )}
                </div>
              </div>
 
            </div>
 
          </div>
        </div>
 
      </div>
    </div>
  );
}
