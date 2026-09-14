import React from 'react';
import { MessageSquare, Users, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// Thiết lập kiểu dữ liệu cho Học sinh
interface HocSinh {
  id: number;
  tenHS: string;
  tenPH: string;
  sdtPH: string;
}

const DanhSachLop: React.FC = () => {
  const navigate = useNavigate();
  // Mẫu danh sách học sinh, bạn có thể sửa tên và SĐT ở đây nha
  const danhSach: HocSinh[] = [
    { id: 1, tenHS: "Nguyễn Văn A", tenPH: "Ông Nguyễn Văn B", sdtPH: "0901234567" },
    { id: 2, tenHS: "Trần Thị C", tenPH: "Bà Lê Thị D", sdtPH: "0987654321" },
    { id: 3, tenHS: "Lê Hoàng M", tenPH: "Ông Lê Hoàng N", sdtPH: "0911223344" }
  ];

  return (
    <div className="min-h-screen bg-transparent p-4 sm:p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="px-3.5 py-2 rounded-xl liquid-card border border-white/80 dark:border-white/10 text-xs font-bold flex items-center gap-1.5 hover:bg-white/90 dark:hover:bg-slate-800/90 transition-all cursor-pointer text-slate-700 dark:text-slate-200"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại</span>
        </button>

        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
            <Users className="w-4 h-4" />
          </div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
            Danh Sách Lớp Học • Liên Hệ Phụ Huynh
          </h2>
        </div>
      </div>

      <div className="liquid-card rounded-3xl border border-white/80 dark:border-white/10 shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-blue-600/90 backdrop-blur-md text-white">
                <th className="p-3.5 font-black">STT</th>
                <th className="p-3.5 font-black">Tên Học Sinh</th>
                <th className="p-3.5 font-black">Tên Phụ Huynh & SĐT</th>
                <th className="p-3.5 font-black text-right">Hành Động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {danhSach.map((hs, index) => (
                <tr key={hs.id} className="hover:bg-white/40 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="p-3.5 font-bold text-slate-400">{index + 1}</td>
                  <td className="p-3.5 font-black text-slate-900 dark:text-white">{hs.tenHS}</td>
                  <td className="p-3.5 font-medium text-slate-600 dark:text-slate-300">
                    {hs.tenPH} <span className="text-slate-400 font-mono">({hs.sdtPH})</span>
                  </td>
                  <td className="p-3.5 text-right">
                    <a 
                      href={`https://zalo.me/${hs.sdtPH.replace(/\s+/g, '')}`} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-all active:scale-95"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Nhắn Zalo PH</span>
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default DanhSachLop;
