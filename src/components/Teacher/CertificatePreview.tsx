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
      className="bg-[#ffffff] text-[#0f172a] w-[510px] min-h-[840px] p-1 shadow-md rounded-none overflow-hidden flex flex-col animate-fadeIn font-sans"
    >
      {/* Thẻ in chính thức với viền học thuật cổ điển */}
      <div className="print-target border-8 border-[#1e293b] p-6 flex flex-col justify-between bg-[#ffffff] relative flex-1">
        {/* Viền đôi góc cách điệu kiểu hoàng gia cổ điển */}
        <div className="absolute inset-1 border border-[#f59e0b]/40 pointer-events-none"></div>
        <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-[#f59e0b]"></div>
        <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-[#f59e0b]"></div>
        <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-[#f59e0b]"></div>
        <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-[#f59e0b]"></div>
 
        {/* PHẦN ĐẦU TRANG: Logo & Tiêu đề chính */}
        <div>
          <div className="flex flex-col items-center justify-center border-b-2 border-[#f59e0b]/30 pb-4 mb-4 select-none text-center">
            
            {/* Tên trung tâm & Liên hệ nếu có */}
            {(centerName || address || phone) && (
              <div className="w-full text-center mb-3 text-[11px] font-bold text-[#475569]/80 uppercase tracking-widest bg-[#f8fafc]/60 p-2.5 rounded-xl border border-[#f1f5f9]">
                {centerName && <span className="block text-xs font-black text-[#1e293b] tracking-normal mb-0.5 uppercase">{centerName}</span>}
                {centerSlogan && <span className="block text-[10px] italic text-[#64748b]/90 font-medium normal-case tracking-normal mb-0.5">"{centerSlogan}"</span>}
                {(address || phone) && (
                  <span className="block text-[9px] font-semibold text-[#64748b]/80 normal-case tracking-normal leading-tight">
                    {address && <span>Địa chỉ: {address}</span>}
                    {address && phone && <span className="mx-1">•</span>}
                    {phone && <span>Hotline: {phone}</span>}
                  </span>
                )}
              </div>
            )}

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
            <h1 className="text-2xl font-black text-[#1e293b] font-sans">
              PHIẾU HỌC TẬP
            </h1>
            {/* 🌟 ĐÃ FIX: Viên thuốc Tháng/Năm bù trừ cao độ trục dọc pt-1 pb-1.5 chống tụt chữ */}
            <div className="mt-1.5 inline-flex flex-row items-center justify-center bg-[#ebf0f5] text-[#1e293b] px-3 pt-1 pb-1.5 rounded-full border border-[#f59e0b]/30 shadow-xs leading-normal">
              <Calendar className="w-3.5 h-3.5 text-[#f59e0b] shrink-0 mr-1.5" />
              <div className="text-[10px] font-black uppercase tracking-wider font-mono">Tháng {draft.month} / {draft.year}</div>
            </div>
          </div>
 
          {/* THÔNG TIN HỌC SINH & GIÁO VIÊN */}
          <div className="bg-[#f8fafc] border border-[#e2e8f0]/65 rounded-xl p-4 flex flex-row mb-5 select-none w-full items-stretch">
            <div className="w-1/2 space-y-1.5 pr-2">
              <div className="flex items-center">
                <User className="w-4 h-4 text-[#64748b] shrink-0 mr-1.5" />
                <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider">Học sinh</span>
              </div>
              <p className="text-base font-black text-[#1e293b] truncate">{draft.studentName}</p>
              <div className="flex items-center">
                {/* 🌟 FIX: Hộp tag Lớp với whitespace-nowrap */}
                <div className="text-[11px] font-bold text-[#475569] bg-[#e2e8f0]/60 px-2.5 py-1 rounded inline-block leading-normal whitespace-nowrap">
                  Lớp: {className || draft.className}
                </div>
              </div>
            </div>
 
            <div className="w-1/2 space-y-1.5 border-l border-[#e2e8f0] pl-4">
              <div className="flex items-center">
                <Award className="w-4 h-4 text-[#64748b] shrink-0 mr-1.5" />
                <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider">Giáo viên phụ trách</span>
              </div>
              <p className="text-base font-black text-[#1e293b] truncate">{teacherName}</p>
              {/* Tag Trạng Thái Thanh Toán */}
              {draft.paymentStatus === 'paid' ? (
                <div className="text-[11px] font-black text-[#047857] bg-[#ecfdf5] px-2.5 py-1 rounded border border-[#a7f3d0]/80 text-center inline-block leading-normal whitespace-nowrap">
                  ✓ ĐÃ THANH TOÁN
                </div>
              ) : (
                <div className="text-[11px] font-black text-[#be123c] bg-[#fff1f2] px-2.5 py-1 rounded border border-[#fecdd3]/80 text-center inline-block leading-normal whitespace-nowrap">
                  ⚠ CHƯA THANH TOÁN
                </div>
              )}
            </div>
          </div>
 
          {/* TIÊU ĐỀ BẢNG ĐIỂM DANH & CHUYÊN CẦN */}
          <div className="flex justify-between items-center mb-3 select-none">
            <div className="flex items-center">
              <CheckCircle2 className="w-4 h-4 text-[#1e293b] mr-1.5" />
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
              <div className="bg-[#f8fafc] border border-[#e2e8f0]/65 rounded-xl p-4.5 space-y-4 mb-5 select-none animate-fadeIn">
                {/* Mục 1: Có mặt */}
                <div className="space-y-1">
                  <h4 className="text-[13px] font-black text-[#334155] uppercase tracking-wider">✓ Đi học (Có mặt):</h4>
                  <p className="text-[14.5px] font-bold text-[#1e293b] leading-relaxed">
                    Có mặt <span className="text-[#047857] font-extrabold">{presentDays.length} buổi</span>
                    {presentDays.length > 0 ? (
                      <span className="text-[#64748b] font-medium"> (Chi tiết buổi: {presentDaysStr})</span>
                    ) : (
                      <span className="text-[#f43f5e] font-medium"> (Chưa đi học buổi nào)</span>
                    )}
                  </p>
                </div>
 
                {/* Mục 2: Vắng mặt */}
                <div className="space-y-1 border-t border-[#e2e8f0]/50 pt-3">
                  <h4 className="text-[13px] font-black text-[#334155] uppercase tracking-wider">✗ Nghỉ học (Vắng mặt):</h4>
                  <p className="text-[14.5px] font-bold text-[#1e293b] leading-relaxed">
                    Vắng <span className="text-[#be123c] font-extrabold">{absentDaysList.length} buổi</span>
                    {absentDaysList.length > 0 ? (
                      <span className="text-[#64748b] font-medium"> (Chi tiết buổi: {absentDaysStr})</span>
                    ) : (
                      <span className="text-[#94a3b8] font-medium italic"> (Không vắng buổi nào)</span>
                    )}
                  </p>
                </div>
 
                {/* Mục 3: Bài tập về nhà */}
                <div className="space-y-1.5 border-t border-[#e2e8f0]/50 pt-3">
                  <h4 className="text-[13px] font-black text-[#334155] uppercase tracking-wider">✎ Tình hình làm bài tập về nhà (BTVN):</h4>
                  <div className="text-[13.5px] font-bold space-y-1 pl-1">
                    {doneHomeworkDays.length > 0 && (
                      <div className="text-[#1e293b] font-semibold text-[13px]">
                        • Hoàn thành: <span className="text-[#047857] font-black">{doneHomeworkDays.length} buổi</span> <span className="text-[#94a3b8] font-medium text-[11.5px]">(Buổi: {doneHomeworkStr})</span>
                      </div>
                    )}
                    {lateHomeworkDays.length > 0 && (
                      <div className="text-[#1e293b] font-semibold text-[13px]">
                        • Nộp muộn Đủ: <span className="text-[#b45309] font-black">{lateHomeworkDays.length} buổi</span> <span className="text-[#94a3b8] font-medium text-[11.5px]">(Buổi: {lateHomeworkStr})</span>
                      </div>
                    )}
                    {notDoneHomeworkDays.length > 0 && (
                      <div className="text-[#1e293b] font-semibold text-[13px]">
                        • Chưa hoàn thành: <span className="text-[#be123c] font-black">{notDoneHomeworkDays.length} buổi</span> <span className="text-[#94a3b8] font-medium text-[11.5px]">(Buổi: {notDoneHomeworkStr})</span>
                      </div>
                    )}
                    {doneHomeworkDays.length === 0 && lateHomeworkDays.length === 0 && notDoneHomeworkDays.length === 0 && (
                      <div className="text-[#94a3b8] italic font-semibold">• Chưa ghi nhận thông tin làm bài tập.</div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
 
          {/* NHẬN XÉT CỦA GIÁO VIÊN */}
          {draft.comments && draft.comments.trim() && (
            <div className="mb-5">
              <div className="flex items-center mb-1.5 select-none font-sans">
                <FileText className="w-4 h-4 text-[#1e293b] mr-1.5" />
                <span className="text-[11px] font-black text-[#1e293b] uppercase tracking-wider">Nhận xét của giáo viên</span>
              </div>
              <div className="bg-[#f8fafc] border border-[#e2e8f0]/60 p-4 rounded-xl shadow-sm">
                <p className="text-[13px] text-[#151f32] italic font-bold leading-relaxed whitespace-pre-line">
                  {draft.comments}
                </p>
              </div>
            </div>
          )}
        </div>
 
        {/* PHẦN DƯỚI: SỔ HỌC PHÍ & QR CHUYỂN KHOẢN */}
        <div>
          <div className="border-t-2 border-[#f1f5f9] pt-4 mt-2 mb-2 w-full">
            <div className="grid grid-cols-2 gap-3 w-full items-stretch">
              
              {/* THÔNG TIN CHI TIẾT TIỀN HỌC PHÍ */}
              <div className="flex flex-col justify-start select-none space-y-2 min-w-0">
                <div className="flex items-center">
                  <Wallet className="w-4 h-4 text-[#334155] shrink-0 mr-1.5" />
                  <span className="text-[11px] font-black text-[#1e293b] uppercase tracking-wider whitespace-nowrap">Bảng kê học phí</span>
                </div>
                
                <div className="space-y-1.5 text-[11px] font-semibold text-[#475569] bg-[#f8fafc] p-3 rounded-xl border border-[#e2e8f0]/60 flex-1 flex flex-col justify-between min-w-0">
                  <div className="space-y-1.5 w-full">
                    <div className="flex flex-row justify-between items-center gap-1.5 w-full min-w-0">
                      <span className="text-[#475569] font-bold shrink-0 whitespace-nowrap">Số buổi học:</span>
                      <span className="font-black text-[#1e293b] shrink-0 whitespace-nowrap">{attendedDaysCount} buổi</span>
                    </div>
                    <div className="flex flex-row justify-between items-center gap-1.5 w-full min-w-0">
                      <span className="text-[#475569] font-bold shrink-0 whitespace-nowrap">Học phí mỗi buổi:</span>
                      <span className="font-black text-[#1e293b] shrink-0 whitespace-nowrap">{draft.pricePerSession?.toLocaleString('vi-VN')} đ</span>
                    </div>
                    {draft.additionalFees > 0 && (
                      <div className="flex flex-row justify-between items-center gap-1.5 text-[#854d0e] w-full min-w-0">
                        <span className="font-bold truncate pr-1" title={draft.feeReason || "Khác"}>Phụ thu ({draft.feeReason || "Khác"}):</span>
                        <span className="font-black shrink-0 whitespace-nowrap">+{draft.additionalFees?.toLocaleString('vi-VN')} đ</span>
                      </div>
                    )}
                    {draft.deductions > 0 && (
                      <div className="flex flex-row justify-between items-center gap-1.5 text-[#047857] w-full min-w-0">
                        <span className="font-bold truncate pr-1" title={draft.deductionReason || "Phép"}>Giảm trừ ({draft.deductionReason || "Phép"}):</span>
                        <span className="font-black shrink-0 whitespace-nowrap">-{draft.deductions?.toLocaleString('vi-VN')} đ</span>
                      </div>
                    )}
                  </div>
                  
                  <div>
                    <div className="border-t border-[#e2e8f0] my-1.5"></div>
                    <div className="flex flex-row justify-between items-center gap-1 text-[11px] w-full min-w-0">
                      <span className="font-black text-[#1e293b] uppercase tracking-wide text-[10px] shrink-0 whitespace-nowrap">Cần thanh toán:</span>
                      <span className="font-black text-[#e11d48] text-[13.5px] font-mono shrink-0 select-all whitespace-nowrap">
                        {draft.totalFee?.toLocaleString('vi-VN')} đ
                      </span>
                    </div>
                  </div>
                </div>
              </div>
   
              {/* THÔNG TIN THANH TOÁN QR */}
              <div className="flex flex-col justify-start select-none space-y-2 min-w-0">
                <div className="flex items-center">
                  <Landmark className="w-4 h-4 text-[#334155] shrink-0 mr-1.5" />
                  <span className="text-[11px] font-black text-[#1e293b] uppercase tracking-wider whitespace-nowrap">Thông tin chuyển khoản</span>
                </div>
   
                <div className="bg-[#f8fafc] p-2.5 border border-[#e2e8f0]/60 rounded-xl flex flex-row items-center flex-1 min-w-0 select-none w-full">
                  {qrCodeUrl ? (
                    <div className="relative w-16 h-16 bg-[#ffffff] p-1 rounded-lg border border-[#e2e8f0] flex items-center justify-center shadow-sm shrink-0 mr-2">
                      <img 
                        src={qrCodeUrl} 
                        alt="QR code" 
                        className="w-full h-full object-contain" 
                        crossOrigin="anonymous" 
                      />
                    </div>
                  ) : (
                    <div className="w-16 h-16 bg-[#f1f5f9] border border-[#e2e8f0]/60 rounded-lg flex flex-col items-center justify-center shrink-0 mr-2 p-1 text-center">
                      <Wallet className="w-5 h-5 text-[#cbd5e1]" />
                      <span className="text-[7.5px] font-bold text-[#94a3b8] uppercase mt-1 leading-tight">Chưa có QR</span>
                    </div>
                  )}
   
                  <div className="text-[10px] font-bold text-[#243242] flex-1 min-w-0 flex flex-col justify-center space-y-0.5">
                    {teacherBank.bankId ? (
                      <div className="w-full block">
                        <div className="text-[#0f172a] font-black text-[11px] tracking-wide block leading-snug uppercase truncate">
                          {teacherBank.bankId}
                        </div>
                        <div className="font-mono text-[#1e293b] text-[10px] block leading-snug font-bold truncate">
                          STK: <span className="font-black text-[#e11d48] select-all">{teacherBank.accountNo}</span>
                        </div>
                        <div className="uppercase text-[#64748b] font-extrabold text-[8px] block leading-snug truncate pt-0.5">
                          {teacherBank.accountName}
                        </div>
                        <div className="text-[8.5px] font-bold text-[#d97706] bg-[#fef3c7]/70 border border-[#fde68a]/50 p-1 rounded-md mt-1 block leading-tight w-full select-all">
                          <span className="text-[#92400e] uppercase text-[7px] tracking-wider block font-black mb-0.5">Nội dung (ND):</span>
                          <span className="font-mono block break-all leading-tight text-[8px]">{txInfo}</span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-[#94a3b8] leading-normal italic text-[9.5px] block">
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
    </div>
  );
}
