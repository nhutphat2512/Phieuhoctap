import React, { useState, useEffect } from 'react';
import { useStore, User } from '../../store';
import { X, Check } from 'lucide-react';

// 🎨 HÀM BĂM MẬT KHẨU BẢO MẬT (SHA-256): Chuyển mật khẩu thô thành chuỗi băm không thể đảo ngược
const hashPassword = async (password: string): Promise<string> => {
  if (!password) return '';
  const msgBuffer = new TextEncoder().encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

export function AdminUserModal({ isOpen, onClose, userId }: { isOpen: boolean; onClose: () => void; userId?: string }) {
  const { users, addUser, updateUser, currentUser } = useStore(); 
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'teacher' | 'admin'>('teacher');
  
  // State ngầm để theo dõi xem Admin có thực sự gõ đổi mật khẩu mới hay không
  const [originalPasswordHash, setOriginalPasswordHash] = useState('');

  useEffect(() => {
    if (isOpen && userId) {
      const u = users.find(u => u.id === userId);
      if (u) {
        setName(u.name);
        setUsername(u.username);
        setPassword(u.password || '');
        setOriginalPasswordHash(u.password || ''); // Ghi nhớ chuỗi băm cũ
        setRole(u.role);
      }
    } else if (isOpen && !userId) {
      setName('');
      setUsername('');
      setPassword('');
      setOriginalPasswordHash('');
      setRole('teacher');
    }
  }, [isOpen, userId, users]);

  if (!isOpen) return null;

  // 🚀 CẬP NHẬT: Chuyển sang hàm async để đợi tiến trình băm mật khẩu bảo mật
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // 🛡️ TƯỜNG LỬA CHẶN BOT SPAM: Chỉ đích danh Admin tối cao mới được phép bấm nút Tạo/Sửa tài khoản
    if (!currentUser || currentUser.username !== 'admin@phieuhoctap.com') {
      alert('Cảnh báo bảo mật: Bạn không có quyền thực hiện hành động này!');
      onClose();
      return;
    }

    if (!name.trim() || !username.trim() || !password.trim()) return;

    // Xử lý logic băm bảo mật trước khi lưu dữ liệu
    let securePassword = password;
    
    if (userId) {
      // Nếu ở chế độ SỬA: Chỉ băm nếu Admin thực sự gõ mật khẩu mới khác hoàn toàn với chuỗi hash cũ
      if (password !== originalPasswordHash) {
        securePassword = await hashPassword(password);
      }
      
      const existing = users.find(st => st.id === userId);
      if (existing) {
        // 🚀 NÂNG CẤP: Đẩy thông tin lên đồng bộ với mật khẩu đã mã hóa an toàn
        updateUser({
          ...existing,
          name,
          username,
          password: securePassword,
          role
        });
      }
    } else {
      // Nếu ở chế độ TẠO MỚI: Băm nát mật khẩu thô ngay lập tức trước khi đổ vào Database
      const securePasswordHash = await hashPassword(password);
      
      const newUser: User = {
        id: Math.random().toString(36).substring(2, 9),
        name,
        username,
        password: securePasswordHash,
        role
      };
      addUser(newUser);
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl animate-in fade-in zoom-in duration-200">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-800 font-sans tracking-tight">{userId ? 'Sửa Tài Khoản' : 'Thêm Tài Khoản Mới'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full text-gray-500 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[12px] font-bold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Tên Hiển Thị</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 focus:outline-none focus:border-teal-400 focus:bg-white transition-all text-sm font-medium text-gray-700"
              placeholder="VD: Nguyễn Văn A"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
             <div>
               <label className="block text-[12px] font-bold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Tài Khoản</label>
               <input
                 type="text"
                 value={username}
                 onChange={(e) => setUsername(e.target.value)}
                 disabled={!!userId}
                 className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 focus:outline-none focus:border-teal-400 focus:bg-white transition-all text-sm font-medium text-gray-700 disabled:opacity-50"
                 placeholder="VD: coquynh"
                 required
               />
             </div>
             <div>
               <label className="block text-[12px] font-bold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Mật khẩu</label>
               <input
                 type="text"
                 value={password}
                 onChange={(e) => setPassword(e.target.value)}
                 className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 focus:outline-none focus:border-teal-400 focus:bg-white transition-all text-sm font-medium text-gray-700"
                 placeholder="Mật khẩu"
                 required
               />
             </div>
          </div>

          <div>
             <label className="block text-[12px] font-bold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Loại tài khoản</label>
             <select
                 value={role}
                 onChange={(e) => setRole(e.target.value as any)}
                 disabled={!!userId} 
                 className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 focus:outline-none focus:border-teal-400 focus:bg-white transition-all text-sm font-medium text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
             >
                <option value="teacher">Giáo viên</option>
                <option value="admin">Quản trị viên (Admin)</option>
             </select>
          </div>

          <button
            type="submit"
            className="mt-6 w-full bg-[#52c8b6] hover:bg-[#43a99a] text-white rounded-2xl py-3.5 font-bold shadow-sm transition-transform active:scale-95 flex items-center justify-center gap-2"
          >
            <Check className="w-5 h-5" />
            Xác nhận
          </button>
        </form>
      </div>
    </div>
  );
}
