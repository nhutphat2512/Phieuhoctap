import React from 'react';
import { Certificate, Student, SystemConfig, useStore } from '../../store';
import { Star, QrCode, GraduationCap, Lightbulb } from 'lucide-react';

export function CertificatePreview({ 
  draft, 
  teacherName, 
  className,
  students,
  config,
  teacherBank,
  elementRef,
  onZoomQr
}: { 
  draft: Certificate, 
  teacherName: string, 
  className?: string, 
  students: Student[],
  config: SystemConfig,
  teacherBank?: { bankId: string, accountNo: string, accountName: string, customQrUrl?: string },
  elementRef: React.RefObject<HTMLDivElement>,
  onZoomQr?: (qrUrl: string, studentName: string, bankDetails: { bankId: string, accountNo: string, accountName: string, totalFee: number, paymentInfo: string }) => void
}) {
  const globalStudents = useStore.getState().students;
  const student = students.find(s => s.id === draft.studentId) || globalStudents.find(s => s.id === draft.studentId);
  const displayStudentName = student?.name || draft.studentName || '';
  
  const presentDays = draft.attendedDays?.filter(d => !d.isAbsent) || [];
  const absentDaysArr = draft.attendedDays?.filter(d => d.isAbsent) || [];
  const absentDays = absentDaysArr.length;
  const tuitionFee = (presentDays.length || 0) * (draft.pricePerSession || 0);
  const totalFee = (draft.paymentMethod === 'monthly' ? tuitionFee : 0) + (draft.additionalFees || 0) - (draft.deductions || 0);

  const paymentInfo = draft.customPaymentInfo || `Hoc phi Thang ${draft.month || ''} ${displayStudentName.replace(/\s+/g, '')}`;
  const accountNo = teacherBank?.accountNo || '0000000000';
  const bankId = teacherBank?.bankId || 'MB';
  const accountName = teacherBank?.accountName || 'CHUA CAU HINH';
  
  const rQrUrl = teacherBank?.customQrUrl || "";
  const [qrUrl, setQrUrl] = React.useState<string>("");

  React.useEffect(() => {
    if (!rQrUrl) return;
    if (rQrUrl.startsWith('data:')) {
      setQrUrl(rQrUrl);
      return;
    }

    let isMounted = true;
    const fetchBase64 = async () => {
      const separator = rQrUrl.includes("?") ? "&" : "?";
      const cacheBustUrl = `${rQrUrl}${separator}cb=${Date.now()}`;

      const urlsToTry = [
        `/api/proxy-qr?url=${encodeURIComponent(cacheBustUrl)}`,
        `https://images.weserv.nl/?url=${encodeURIComponent(cacheBustUrl)}`,
        cacheBustUrl
      ];

      for (const proxyUrl of urlsToTry) {
        try {
          const res = await fetch(proxyUrl);
          if (res.ok) {
            const blob = await res.blob();
            const base64 = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(reader.result as string);
              reader.onerror = reject;
              reader.readAsDataURL(blob);
            });
            if (isMounted && base64.startsWith("data:image")) {
              setQrUrl(base64);
              return;
            }
          }
        } catch (e) {
          console.warn(`Proxy loader failed: ${proxyUrl}`, e);
        }
      }

      if (isMounted) {
        setQrUrl(rQrUrl);
      }
    };

    fetchBase64();
    return () => {
      isMounted = false;
    };
  }, [rQrUrl]);

  const totalDays = presentDays.length || 0;
  const hWDone = presentDays.filter(d => d.homework === 'done').length || 0;
  const lateDaysObj = presentDays.filter(d => d.homework === 'late') || [];
  const notDoneDaysObj = presentDays.filter(d => d.homework === 'not_done') || [];
  
  const hWLate = lateDaysObj.length;
  const hWNotDone = notDoneDaysObj.length;

  const lateDaysStr = lateDaysObj.map(d => d.day).join(', ');
  const notDoneDaysStr = notDoneDaysObj.map(d => d.day).join(', ');

  return (
    <div className="w-full flex items-center justify-center p-4 overflow-visible">
      {/* 🚀 THIẾT QUÂN LUẬT MÀU HEX: Ép toàn bộ màu nền và text về mã HEX thuần, dẹp bỏ 100% oklch của Tailwind v4 */}
      <div 
        ref={elementRef}
        style={{ 
          width: '500px', 
          minWidth: '500px', 
          maxWidth: '500px', 
          minHeight: '740px',
          boxSizing: 'border-box',
          letterSpacing: '0px', 
          wordSpacing: '0px'
        }}
        className="print-target bg-[#f8fafc] text-[#0f172a] rounded-[40px] overflow-visible relative flex flex-col select-none shadow-lg"
      >
        {/* Background decorations xài màu tĩnh lộng lẫy */}
        <div className="absolute top-0 left-0 right-0 h-[300px] bg-gradient-to-br from-[#e0e7ff] via-[#faf5ff] to-transparent opacity-80 z-0 rounded-t-[40px]"></div>
        <div className="absolute -top-[100px] -right-[100px] w-[300px] h-[300px] bg-[#ccfbf1] rounded-full blur-[80px] z-0"></div>
        
        <div className="relative z-10 flex flex-col p-8 pb-14 w-full flex-1">
          
          {/* Header */}
          <div style={{ textAlign: 'center', width: '100%' }} className="text-center mb-6 flex-shrink-0 flex flex-col items-center justify-center">
            {/* 🌟 ĐÃ FIX: Thêm overflow-hidden và object-cover để ép avatar học sinh tròn trịa, không bị vuông hai bên */}
            <div className="w-16 h-16 bg-[#ffffff]/50 backdrop-blur-md rounded-full flex items-center justify-center shadow-sm mb-4 border border-[#e2e8f0] overflow-hidden">
              <img 
                src={useStore.getState().currentUser?.avatarUrl || "/logo.png"} 
                alt="Logo" 
                className="w-full h-full object-cover" 
              />
            </div>

            {/* 🌟 ĐÃ FIX: Thay thế h1 text-transparent cũ bằng cấu trúc SVG Text Gradient an toàn tuyệt đối để html2canvas chụp ảnh không bị ra ô màu xanh/tím che chữ */}
            <div style={{ width: '100%', display: 'flex', justifyContent: 'center' }} className="select-none mb-2 mt-1.5">
              <svg style={{ width: '260px', height: '36px' }} viewBox="0 0 260 36">
                <defs>
                  <linearGradient id="preview-title-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#14b8a6" />
                    <stop offset="100%" stopColor="#4f46e5" />
                  </linearGradient>
                </defs>
                <text x="50%" y="28" textAnchor="middle" fill="url(#preview-title-grad)" style={{ fontFamily: 'Arial, sans-serif' }} className="text-2xl font-black tracking-tight uppercase">
                  PHIẾU HỌC TẬP
                </text>
              </svg>
            </div>

            {/* 🌟 ĐÃ FIX OCD TÂM Ô TRẮNG: Ép toàn bộ cụm chữ nằm chính giữa trung tâm cái ô theo cả chiều dọc và chiều ngang */}
            <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto', paddingLeft: '24px', paddingRight: '24px', height: '36px', boxSizing: 'border-box' }} className="bg-[#ffffff] backdrop-blur-sm border border-[#e2e8f0] rounded-full shadow-sm gap-2">
              <span style={{ fontSize: '12px', fontFamily: 'Arial, sans-serif', display: 'inline-flex', alignItems: 'center', height: '100%' }} className="text-[#475569] font-bold tracking-wider uppercase">
                Tháng {draft.month || new Date().getMonth() + 1}
              </span>
              <span style={{ fontSize: '10px', display: 'inline-flex', alignItems: 'center', height: '100%', transform: 'translateY(-1px)' }} className="text-[#818cf8] font-bold select-none">
                •
              </span>
              <span style={{ fontSize: '12px', fontFamily: 'Arial, sans-serif', display: 'inline-flex', alignItems: 'center', height: '100%' }} className="text-[#475569] font-bold tracking-wider uppercase">
                Năm {draft.year || new Date().getFullYear()}
              </span>
            </div>
          </div>

          <div className="bg-[#ffffff]/80 backdrop-blur-xl rounded-[28px] p-6 shadow-xl border border-[#e2e8f0] flex-1 flex flex-col relative overflow-visible w-full">
            
            <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-[#14b8a6]/5 rounded-full blur-3xl"></div>

            <div className="flex items-center gap-4 mb-5 pb-5 border-b border-[#e2e8f0] relative z-10 w-full">
              <div className="w-14 h-14 bg-[#f0f4ff] rounded-2xl flex items-center justify-center text-xl shadow-sm border border-[#e0e7ff]">
                <GraduationCap className="w-7 h-7 text-[#4f46e5]" />
              </div>
              <div>
                <p style={{ fontSize: '11px' }} className="text-[#0d9488] font-extrabold uppercase tracking-widest mb-1">Học Sinh</p>
                <p style={{ fontSize: '24px', lineHeight: '32px' }} className="font-black text-[#0f172a] tracking-tight">{displayStudentName || '---'}</p>
              </div>
            </div>

            {/* Detailed Statistics: Attendance & Homework */}
            <div className="grid grid-cols-2 gap-4 mb-6 relative z-10 overflow-visible w-full">
               {/* Attendance Col */}
               <div className="bg-[#f8fafc] p-4 rounded-[24px] border border-[#e2e8f0] text-center shadow-sm flex flex-col justify-between overflow-visible min-h-[160px]">
                  <div className="overflow-visible">
                    <p style={{ fontSize: '11px' }} className="text-[#555555] font-extrabold uppercase tracking-widest mb-2 font-sans whitespace-nowrap">LÊN LỚP & NGHỈ HỌC</p>
                    <div className="flex items-center justify-around my-2 overflow-visible w-full">
                      <div className="text-center overflow-visible flex-1">
                        <p style={{ fontSize: '12px' }} className="font-bold text-[#555555] mb-0.5 leading-normal pb-1 whitespace-nowrap">Số buổi học</p>
                        <p style={{ fontSize: '24px' }} className="font-black text-[#4f46e5] font-mono leading-none">{totalDays}</p>
                      </div>
                      <div className="w-[1px] h-8 bg-[#e2e8f0] shrink-0 mx-2" />
                      <div className="text-center overflow-visible flex-1">
                        <p style={{ fontSize: '12px', color: '#555555' }} className="font-bold mb-0.5 leading-normal pb-1 whitespace-nowrap">Số buổi nghỉ</p>
                        <p style={{ fontSize: '24px' }} className="font-black text-[#f43f5e] font-mono leading-none">{absentDays}</p>
                      </div>
                    </div>
                  </div>
                  {absentDays > 0 ? (
                    <div style={{ fontSize: '12px', paddingBottom: '12px', paddingTop: '8px' }} className="mt-2 font-extrabold bg-[#fff1f2] text-[#e11d48] rounded-lg px-2 border border-[#ffe4e6] flex items-center justify-center gap-1 overflow-visible">
                      Vắng ngày: {absentDaysArr.map(d => d.day).join(', ')}
                    </div>
                  ) : (
                    <div style={{ fontSize: '12px', paddingBottom: '12px', paddingTop: '8px' }} className="mt-2 font-extrabold bg-[#f0fdfa] text-[#0d9488] rounded-lg px-2 border border-[#ccfbf1] overflow-visible text-center">
                       Chuyên cần 100% ✨
                    </div>
                  )}
               </div>

               {/* Homework Col */}
               <div className="bg-[#f8fafc] p-4 rounded-[24px] border border-[#e2e8f0] text-center shadow-sm flex flex-col justify-between overflow-visible min-h-[160px]">
                  <div className="w-full">
                    <p style={{ fontSize: '11px' }} className="text-[#555555] font-extrabold uppercase tracking-widest mb-1.5 font-sans whitespace-nowrap">BÀI TẬP VỀ NHÀ</p>
                    <div style={{ fontSize: '12px' }} className="flex flex-col gap-1 items-start text-[#475569] px-1 w-full">
                      <div className="flex justify-between w-full font-bold whitespace-nowrap">
                        <span className="text-[#0d9488]">✓ Đủ bài:</span>
                        <span className="font-mono">{hWDone} buổi</span>
                      </div>
                      <div className="flex justify-between w-full font-bold whitespace-nowrap">
                        <span className="text-[#d97706]">⏰ Nộp trễ:</span>
                        <span className="font-mono">{hWLate} buổi</span>
                      </div>
                      <div className="flex justify-between w-full font-bold whitespace-nowrap">
                        <span className="text-[#f43f5e]">✗ Thiếu bài:</span>
                        <span className="font-mono">{hWNotDone} buổi</span>
                      </div>
                    </div>
                  </div>
                  {(hWLate > 0 || hWNotDone > 0) ? (
                    <div style={{ paddingBottom: '14px', paddingTop: '10px' }} className="mt-2 text-[11px] font-bold bg-[#ffffff] rounded-lg p-2.5 border border-[#e2e8f0] flex flex-col items-start gap-1.5 text-left w-full shadow-inner overflow-visible">
                      {hWLate > 0 && (
                        <div style={{ fontSize: '11px', lineHeight: '16px' }} className="text-[#b45309] w-full text-left font-extrabold break-words flex items-start gap-1 overflow-visible">
                          <span className="shrink-0">•</span>
                          <span>Trễ ngày: {lateDaysStr}</span>
                        </div>
                      )}
                      {hWNotDone > 0 && (
                        <div style={{ fontSize: '11px', lineHeight: '16px' }} className="text-[#e11d48] w-full text-left font-extrabold break-words flex items-start gap-1 overflow-visible">
                          <span className="shrink-0">•</span>
                          <span>Thiếu ngày: {notDoneDaysStr}</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ fontSize: '12px', paddingBottom: '12px', paddingTop: '8px' }} className="mt-2 font-extrabold bg-[#ecfdf5] text-[#059669] rounded-lg px-2 border border-[#a7f3d0] overflow-visible text-center">
                       Hoàn thành xuất sắc! 🌷
                    </div>
                  )}
               </div>
            </div>

            {/* Teacher's comment / Feedback */}
            {draft.comments && draft.comments.trim() !== '' && (
              <div className="bg-[#f0f4ff] p-5 rounded-[24px] border border-[#e0e7ff] relative mb-5 shadow-sm z-10 w-full">
                 <div className="absolute -top-3 -left-3 bg-[#ffffff] rounded-full p-2 border border-[#c7d2fe] shadow-sm">
                    <Lightbulb className="w-4 h-4 text-[#d97706]" />
                 </div>
                 <p style={{ fontSize: '11px' }} className="text-[#1e3a8a] font-extrabold uppercase tracking-wider mb-2 pl-3">Nhận xét của Giáo viên (Feedback)</p>
                 <p style={{ fontSize: '14px', lineHeight: '22px' }} className="text-[#334155] font-semibold italic pl-3 pr-2 whitespace-pre-wrap">
                    "{draft.comments}"
                 </p>
                 <p className="text-right text-[11px] font-bold text-[#6366f1] mt-2.5 pr-2">— {teacherName} —</p>
              </div>
            )}

            {/* Individual Day Notes */}
            {draft.attendedDays?.filter(d => d.note).length > 0 && (
              <div className="bg-[#f8fafc] p-4 rounded-[20px] border border-[#e2e8f0] mb-5 shadow-sm z-10 w-full">
                <p style={{ fontSize: '11px' }} className="font-bold text-[#0d9488] uppercase tracking-widest mb-3 pb-2 border-b border-[#e2e8f0] flex items-center gap-2">
                  <Star className="w-3 h-3" /> Ghi chú riêng từng buổi
                </p>
                <div className="space-y-2">
                  {draft.attendedDays.filter(d => d.note).map(d => (
                    <p key={d.day} style={{ fontSize: '12px', lineHeight: '16px' }} className="text-[#475569] flex items-start gap-2">
                      <span className="font-bold text-[#1e293b] bg-[#ffffff] px-2 py-0.5 rounded-md border border-[#e2e8f0] shadow-sm">N{d.day}</span> {d.note}
                    </p>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-auto pt-4 relative z-10 overflow-visible w-full">
               {/* Package vs Monthly info */}
               {draft.paymentMethod === 'package' && student?.packageRemainingSessions !== undefined ? (
                  <div style={{ fontSize: '12px' }} className="bg-[#f0fdf4] p-4 rounded-[20px] border border-[#a7f3d0] text-center mb-4 font-semibold w-full">
                    <p className="text-[#047857] font-medium tracking-wide">Số buổi còn lại trong khoá: <span className="font-black text-[#0d9488] ml-1">{student.packageRemainingSessions} buổi</span></p>
                  </div>
               ) : (
                  <div style={{ fontSize: '12px', paddingTop: '12px', paddingBottom: '16px' }} className="bg-[#f8fafc] px-4 rounded-[20px] border border-[#e2e8f0] shadow-sm font-semibold overflow-visible w-full">
                     <div style={{ height: '24px' }} className="flex justify-between items-center text-[#475569] font-bold overflow-visible w-full">
                        <span className="overflow-visible whitespace-nowrap">Học phí ({draft.pricePerSession?.toLocaleString('vi-VN')}đ × {totalDays}):</span>
                        <span style={{ fontSize: '13px' }} className="font-black text-[#0f172a] overflow-visible whitespace-nowrap">{tuitionFee.toLocaleString('vi-VN')} VNĐ</span>
                     </div>
                     {(draft.additionalFees || 0) > 0 && (
                        <div style={{ height: '24px' }} className="flex justify-between items-center text-[#475569] font-bold mt-1 overflow-visible w-full">
                           <span className="whitespace-nowrap">Phụ thu ({draft.feeReason}):</span>
                           <span className="text-[#d97706] whitespace-nowrap">+{draft.additionalFees?.toLocaleString('vi-VN')}</span>
                        </div>
                     )}
                     {(draft.deductions || 0) > 0 && (
                        <div style={{ height: '24px' }} className="flex justify-between items-center text-[#475569] font-bold mt-1 overflow-visible w-full">
                           <span className="whitespace-nowrap">Giảm trừ ({draft.deductionReason}):</span>
                           <span className="text-[#0d9488] whitespace-nowrap">-{draft.deductions?.toLocaleString('vi-VN')}</span>
                        </div>
                     )}
                  </div>
               )}

               <div className="flex gap-4 items-stretch bg-[#ffffff] border border-[#e2e8f0] rounded-[24px] p-3 shadow-md mt-4 overflow-visible w-full">
                  <div style={{ paddingTop: '12px', paddingBottom: '20px' }} className="flex-1 bg-gradient-to-br from-[#f5f3ff] to-[#faf5ff] rounded-[16px] px-4 flex flex-col justify-center border border-[#e0e7ff] overflow-visible">
                    <p style={{ fontSize: '11px' }} className="font-bold text-[#6366f1] uppercase tracking-widest mb-1 whitespace-nowrap">
                      {draft.paymentMethod === 'package' ? 'Tổng Phụ Thu' : 'Tổng Cần Thanh Toán'}
                    </p>
                    <p style={{ fontSize: '24px', lineHeight: '32px' }} className="font-black text-[#0f172a] font-mono tracking-tight mb-1 pb-1 overflow-visible whitespace-nowrap">
                      {totalFee.toLocaleString('vi-VN')} đ
                    </p>
                    <p style={{ fontSize: '11px', paddingTop: '6px', paddingBottom: '12px' }} className="text-[#64748b] font-bold break-words bg-[#ffffff] px-2 rounded-lg border border-[#e2e8f0] shadow-sm overflow-visible w-full">
                      ND: {paymentInfo}
                    </p>
                  </div>

                  {(totalFee > 0 && displayStudentName && rQrUrl) ? (
                    <div className="flex flex-col items-center justify-center flex-shrink-0 gap-1 overflow-visible">
                      <button 
                        type="button"
                        onClick={() => onZoomQr && onZoomQr(qrUrl, displayStudentName, { bankId, accountNo, accountName, totalFee, paymentInfo })}
                        className="w-[140px] h-[140px] bg-[#ffffff] rounded-[16px] p-2 shadow-sm border border-[#c7d2fe] relative overflow-hidden flex flex-col items-center justify-center cursor-zoom-in hover:scale-105 hover:border-[#818cf8] active:scale-95 transition-all group"
                      >
                        {qrUrl ? (
                          <img src={qrUrl} alt="QR Code" className="w-full h-full object-contain rounded-xl" />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center bg-[#f8fafc] rounded-xl border border-dashed border-[#e2e8f0]">
                            <span style={{ fontSize: '10px' }} className="text-[#94a3b8] font-bold animate-pulse">Đang tải QR...</span>
                          </div>
                        )}
                        <div style={{ fontSize: '10px', paddingBottom: '6px', paddingTop: '6px' }} className="absolute inset-x-0 bottom-0 bg-[#4f46e5] font-bold text-white text-center transition-transform translate-y-full group-hover:translate-y-0 flex items-center justify-center gap-1">
                          <QrCode className="w-2.5 h-2.5" /> Phóng To Quét
                        </div>
                      </button>
                      <span className="text-[#4f46e5] font-extrabold tracking-tight animate-pulse flex items-center gap-1 whitespace-nowrap" style={{ fontSize: '11px' }}>
                        🔍 Chạm để phóng to
                      </span>
                    </div>
                  ) : (
                    <div className="w-[140px] h-[140px] bg-[#f8fafc] rounded-[16px] border border-dashed border-[#e2e8f0] flex flex-col items-center justify-center text-[#94a3b8] flex-shrink-0">
                      <QrCode className="w-8 h-8 opacity-50 mb-2" />
                      <span style={{ fontSize: '12px' }} className="font-bold text-center px-3 leading-tight opacity-50">
                        {!rQrUrl 
                          ? 'Chưa cài đặt mã QR cá nhân' 
                          : !displayStudentName 
                            ? 'Vui lòng nhập tên học sinh' 
                            : 'Điểm danh để hiển thị QR'}
                      </span>
                    </div>
                  )}
               </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
