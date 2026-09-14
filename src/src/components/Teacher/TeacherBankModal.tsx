import React, { useState } from 'react';
import { useStore, User } from '../../store';
import { X, Check, CreditCard, Upload } from 'lucide-react';
import jsQR from 'jsqr';
import QRCode from 'qrcode';

export function TeacherBankModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { currentUser, updateUser } = useStore();
  
  const [bankId, setBankId] = useState(currentUser?.bankConfig?.bankId || '');
  const [accountNo, setAccountNo] = useState(currentUser?.bankConfig?.accountNo || '');
  const [accountName, setAccountName] = useState(currentUser?.bankConfig?.accountName || '');
  const [customQrUrl, setCustomQrUrl] = useState(currentUser?.bankConfig?.customQrUrl || '');
  const [isScanning, setIsScanning] = useState(false);

  if (!isOpen || !currentUser) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsScanning(true);
      const imageUrl = URL.createObjectURL(file);
      const img = new Image();
      img.src = imageUrl;
      
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('No canvas context');
      
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      
      const code = jsQR(imageData.data, imageData.width, imageData.height);
      
      if (code && code.data) {
        // Generate new pure QR code from the decoded data
        const cleanQrUrl = await QRCode.toDataURL(code.data, {
            width: 300,
            margin: 1,
            color: {
                dark: '#000000',
                light: '#ffffff'
            }
        });
        setCustomQrUrl(cleanQrUrl);
      } else {
        alert('Không tìm thấy mã QR hợp lệ trong ảnh này. Vui lòng cắt sát mã QR hoặc tải ảnh rõ nét hơn.');
      }
      
      URL.revokeObjectURL(imageUrl);
    } catch(err) {
      console.error(err);
      alert('Lỗi khi đọc file ảnh. Vui lòng thử lại.');
    } finally {
      setIsScanning(false);
      e.target.value = ''; // Reset input
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateUser({
      ...currentUser,
      bankConfig: { bankId, accountNo, accountName, customQrUrl }
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl animate-in fade-in zoom-in duration-200">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-800 font-sans tracking-tight flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-indigo-500" /> Cấu hình Ngân Hàng
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full text-gray-500 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[12px] font-bold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Mã Ngân Hàng (Tên viết tắt, vd: MB, VCB)</label>
            <input
              type="text"
              value={bankId}
              onChange={(e) => setBankId(e.target.value.toUpperCase())}
              className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 focus:outline-none focus:border-teal-400 focus:bg-white transition-all text-sm font-medium text-gray-700"
              placeholder="VD: MB"
              required
            />
          </div>

          <div>
            <label className="block text-[12px] font-bold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Số Tài Khoản</label>
            <input
              type="text"
              value={accountNo}
              onChange={(e) => setAccountNo(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 focus:outline-none focus:border-teal-400 focus:bg-white transition-all text-sm font-medium text-gray-700"
              placeholder="VD: 0123456789"
              required
            />
          </div>

          <div>
             <label className="block text-[12px] font-bold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Tên Chủ Tài Khoản</label>
             <input
               type="text"
               value={accountName}
               onChange={(e) => setAccountName(e.target.value.toUpperCase())}
               className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 focus:outline-none focus:border-teal-400 focus:bg-white transition-all text-sm font-bold text-gray-700 uppercase"
               placeholder="VD: NGUYEN VAN A"
               required
             />
          </div>

          <div>
             <label className="block text-[12px] font-bold text-gray-500 uppercase tracking-widest mb-1.5 ml-1 flex items-center gap-1"><Upload className="w-3 h-3"/> Mã QR Tùy Chỉnh (Ghi đè mã QR hệ thống)</label>
             <input type="file" accept="image/*" onChange={handleFileUpload} disabled={isScanning} className="w-full text-sm font-medium text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100 cursor-pointer border border-gray-200 p-2 rounded-2xl disabled:opacity-50" />
             {isScanning && <p className="text-xs text-teal-600 mt-2 font-bold animate-pulse">Trí tuệ nhân tạo đang phân tích ảnh...</p>}
          </div>

          {customQrUrl && (
             <div className="mt-4 p-4 bg-gray-50 rounded-2xl border border-gray-200 flex flex-col items-center justify-center">
                 <p className="text-[11px] font-bold text-gray-500 uppercase mb-2">QR Cá Nhân Đã Nhập</p>
                 <img 
                    src={customQrUrl}
                    alt="QR Cá Nhân"
                    className="w-32 h-32 rounded-xl object-contain bg-white border border-gray-100 shadow-sm"
                 />
                 <button type="button" onClick={() => setCustomQrUrl('')} className="mt-2 text-xs text-red-500 font-bold hover:underline">Xóa ảnh này</button>
             </div>
          )}

          <button
            type="submit"
            className="mt-6 w-full bg-[#52c8b6] hover:bg-[#43a99a] text-white rounded-2xl py-3.5 font-bold shadow-sm transition-transform active:scale-95 flex items-center justify-center gap-2"
          >
            <Check className="w-5 h-5" />
            Lưu cấu hình
          </button>
        </form>
      </div>
    </div>
  );
}
