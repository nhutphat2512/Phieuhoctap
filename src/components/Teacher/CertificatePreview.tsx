import React from 'react';
import { Certificate, Student, SystemConfig } from '../../store';

interface CertificateFormProps {
  draft: Certificate;
  setDraft: React.Dispatch<React.SetStateAction<Certificate | null>>;
  students: Student[];
  config: SystemConfig;
}

export function CertificateForm({ draft, setDraft, students, config }: CertificateFormProps) {
  
  // Hàm xử lý cập nhật số tiền trực tiếp khi gõ
  const handlePriceChange = (day: number, value: string) => {
    const numericValue = parseInt(value.replace(/\D/g, '')) || 0;

    setDraft((prev: any) => {
      if (!prev) return prev;
      
      const updatedDays = prev.attendedDays.map((d: any) => {
        if (d.day === day) {
          return { ...d, pricePerSession: numericValue };
        }
        return d;
      });

      const presentDays = updatedDays.filter((d: any) => !d.isAbsent) || [];
      const tuitionFee = presentDays.reduce((sum: number, d: any) => {
        return sum + (d.pricePerSession !== undefined ? d.pricePerSession : prev.pricePerSession);
      }, 0);

      const calculatedTotal = tuitionFee + (prev.additionalFees || 0) - (prev.deductions || 0);

      return {
        ...prev,
        attendedDays: updatedDays,
        totalFee: calculatedTotal
      };
    });
  };

  // Hàm xử lý cập nhật ghi chú riêng cho từng Slot buổi học
  const handleNoteChange = (day: number, text: string) => {
    setDraft((prev: any) => {
      if (!prev) return prev;
      const updatedDays = prev.attendedDays.map((d: any) => {
        if (d.day === day) {
          return { ...d, note: text };
        }
        return d;
      });
      return { ...prev, attendedDays: updatedDays };
    });
  };

  return (
    <div className="space-y-6 w-full max-w-full overflow-x-hidden">
      
      {/* Khung nhận xét chung của giáo viên */}
      <div className="flex flex-col gap-2 w-full">
        <label className="text-xs font-black text-[#64748b] uppercase tracking-wider select-none">
          Nhận xét giáo viên
        </label>
        <textarea
          value={draft.comments || ''}
          onChange={(e) => setDraft((prev: any) => prev ? { ...prev, comments: e.target.value } : prev)}
          placeholder="Nhập nhận xét tình hình học tập của bé tại đây..."
          className="w-full min-h-[100px] p-3 bg-[#f8fafc] border border-[#e2e8f0] rounded-2xl font-semibold text-sm text-[#334155] focus:outline-none focus:border-[#4f46e5] focus:bg-white transition-all resize-none"
        />
      </div>

      {/* Danh sách quản lý và tùy chỉnh số tiền riêng từng buổi học */}
      <div className="flex flex-col gap-3 w-full">
        <div className="flex items-center justify-between gap-4 mb-1 select-none">
          <label className="text-xs font-black text-[#64748b] uppercase tracking-wider">
            Tùy chỉnh riêng từng buổi học
          </label>
          <span className="text-[11px] font-bold text-[#94a3b8] bg-[#f1f5f9] px-2.5 py-1 rounded-lg border border-[#e2e8f0]">
            Đơn giá gốc: {draft.pricePerSession?.toLocaleString('vi-VN')}đ
          </span>
        </div>

        <div className="space-y-2 w-full">
          {draft.attendedDays?.map((dayObj) => {
            const currentPrice = dayObj.pricePerSession !== undefined ? dayObj.pricePerSession : draft.pricePerSession;

            return (
              <div 
                key={dayObj.day} 
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-[#ffffff] border border-[#e2e8f0] rounded-2xl shadow-sm w-full overflow-hidden transition-all hover:border-[#cbd5e1]"
              >
                {/* Vùng bên trái: Chuyển sang chữ SLOT ngày, Tag trạng thái bài tập */}
                <div className="flex items-center gap-2 shrink-0 min-w-0">
                  <span className="font-bold text-xs sm:text-sm text-[#4f46e5] bg-[#eef2ff] px-3 py-1.5 rounded-xl border border-[#e0e7ff] shadow-sm select-none shrink-0">
                    Slot Ngày {dayObj.day}
                  </span>
                  <span className={`text-[10px] font-extrabold px-2 py-1 rounded-lg border uppercase tracking-wider select-none shrink-0 ${
                    dayObj.homework === 'done' 
                      ? 'bg-[#f0fdf4] text-[#16a34a] border-[#bbf7d0]' 
                      : dayObj.homework === 'late' 
                        ? 'bg-[#fffbeb] text-[#d97706] border-[#fde68a]' 
                        : 'bg-[#f8fafc] text-[#64748b] border-[#e2e8f0]'
                  }`}>
                    {dayObj.homework === 'done' ? '✓ Đủ bài' : dayObj.homework === 'late' ? '⏰ Trễ' : 'K.Có Bài'}
                  </span>
                </div>

                {/* Vùng trung tâm & bên phải: Ô ghi chú kéo dài thông minh và ô nhập tiền co giãn */}
                <div className="flex items-center gap-3 flex-1 min-w-0 justify-end w-full">
                  
                  {/* Ô Ghi chú buổi học kế bên được kéo dài ra tối đa (flex-1) */}
                  <div className="flex-1 min-w-[120px]">
                    <input
                      type="text"
                      value={dayObj.note || ''}
                      onChange={(e) => handleNoteChange(dayObj.day, e.target.value)}
                      placeholder="Ghi chú buổi học (ví dụ: Bé tiếp thu nhanh, quên mang tập...)"
                      className="w-full px-3 py-1.5 bg-[#f8fafc] border border-[#e2e8f0] rounded-xl text-xs font-medium text-[#475569] placeholder-[#94a3b8] focus:outline-none focus:border-[#4f46e5] focus:bg-white transition-all shadow-inner"
                    />
                  </div>
                  
                  {/* Ô nhập tiền sạch sẽ, đã bỏ hẳn chữ "Học phí:" gây rối layout */}
                  <div className="relative w-full max-w-[110px] sm:max-w-[130px] shrink-0">
                    <input
                      type="text"
                      value={currentPrice.toLocaleString('vi-VN')}
                      onChange={(e) => handlePriceChange(dayObj.day, e.target.value)}
                      className="w-full text-right pr-8 pl-2 py-1.5 bg-[#ffffff] border border-[#cbd5e1] rounded-xl font-bold text-sm text-[#4f46e5] font-mono focus:outline-none focus:border-[#4f46e5] focus:ring-1 focus:ring-[#4f46e5]/20 select-all shadow-sm"
                      placeholder="0"
                    />
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#94a3b8] pointer-events-none select-none">
                      đ
                    </span>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      </div>

      {/* Grid thông tin phụ thu và giảm trừ cuối form */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
        <div className="flex flex-col gap-1.5 w-full">
          <label className="text-xs font-black text-[#64748b] uppercase tracking-wider">Phụ thu</label>
          <input
            type="text"
            value={(draft.additionalFees || 0).toLocaleString('vi-VN')}
            onChange={(e) => {
              const val = parseInt(e.target.value.replace(/\D/g, '')) || 0;
              setDraft((prev: any) => {
                if (!prev) return prev;
                return { ...prev, additionalFees: val, totalFee: (prev.totalFee - (prev.additionalFees || 0)) + val };
              });
            }}
            className="w-full p-2.5 bg-[#f8fafc] border border-[#e2e8f0] rounded-xl font-bold text-sm text-[#d97706] font-mono focus:outline-none focus:border-[#d97706] focus:bg-white"
          />
        </div>

        <div className="flex flex-col gap-1.5 w-full">
          <label className="text-xs font-black text-[#64748b] uppercase tracking-wider">Giảm trừ</label>
          <input
            type="text"
            value={(draft.deductions || 0).toLocaleString('vi-VN')}
            onChange={(e) => {
              const val = parseInt(e.target.value.replace(/\D/g, '')) || 0;
              setDraft((prev: any) => {
                if (!prev) return prev;
                return { ...prev, deductions: val, totalFee: (prev.totalFee + (prev.deductions || 0)) - val };
              });
            }}
            className="w-full p-2.5 bg-[#f8fafc] border border-[#e2e8f0] rounded-xl font-bold text-sm text-[#0d9488] font-mono focus:outline-none focus:border-[#0d9488] focus:bg-white"
          />
        </div>
      </div>

    </div>
  );
}
