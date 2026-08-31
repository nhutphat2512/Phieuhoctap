import React, { useState, useEffect } from "react";
import { useStore, User } from "../../store";
import { X, ShieldCheck, UserPlus, Save, AlertCircle } from "lucide-react";
import { sha256Sync, validatePassword } from "../../utils/hash";

interface AdminUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId?: string;
}

export function AdminUserModal({ isOpen, onClose, userId }: AdminUserModalProps) {
  const { users, addUser, updateUser, currentUser } = useStore();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"teacher" | "admin" | "parent">("teacher");
  const [isPremiumActive, setIsPremiumActive] = useState(false);
  const [centerName, setCenterName] = useState("");
  const [centerSlogan, setCenterSlogan] = useState("");
  const [error, setError] = useState("");
  const [hasInitialized, setHasInitialized] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setHasInitialized(false);
      return;
    }

    if (isOpen && !hasInitialized) {
      const userToEdit = userId ? users.find((u) => u.id === userId) : undefined;
      if (userToEdit) {
        setName(userToEdit.name || "");
        setUsername(userToEdit.username || "");
        setPassword(userToEdit.password || "");
        setRole(userToEdit.role || "teacher");
        setIsPremiumActive(Boolean(userToEdit.isPremiumActive));
        setCenterName(userToEdit.centerName || "");
        setCenterSlogan(userToEdit.centerSlogan || "");
        setError("");
      } else {
        setName("");
        setUsername("");
        setPassword("");
        setRole("teacher");
        setIsPremiumActive(false);
        setCenterName("");
        setCenterSlogan("");
        setError("");
      }
      setHasInitialized(true);
    }
  }, [isOpen, userId, hasInitialized, users]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Vui lòng nhập tên người dùng.");
      return;
    }
    if (!username.trim()) {
      setError("Vui lòng nhập tên tài khoản (username).");
      return;
    }

    const targetUser = userId ? users.find((u) => u.id === userId) : undefined;

    // Check username conflict
    const isConflict = users.some(
      (u) => u.username.trim().toLowerCase() === username.trim().toLowerCase() && u.id !== userId
    );

    if (isConflict) {
      setError("Tên tài khoản này đã được sử dụng!");
      return;
    }

    let finalPassword = password;
    if (!targetUser || password !== targetUser.password) {
      if (!targetUser && !password.trim()) {
        setError("Vui lòng nhập mật khẩu.");
        return;
      }
      if (password.trim()) {
        if (!/^[a-f0-9]{64}$/i.test(password.trim())) {
          const pwdValidation = validatePassword(password);
          if (!pwdValidation.isValid) {
            setError(pwdValidation.error || "Mật khẩu không hợp lệ.");
            return;
          }
          finalPassword = sha256Sync(password.trim());
        }
      }
    }

    let expiresAtVal = targetUser?.premiumExpiresAt;
    if (isPremiumActive) {
      if (!expiresAtVal) {
        const date = new Date();
        date.setMonth(date.getMonth() + 1);
        expiresAtVal = date.toISOString();
      }
    } else {
      expiresAtVal = undefined;
    }

    const isSuperAdmin = currentUser?.username === 'nhutphat2512@gmail.com' || currentUser?.email === 'nhutphat2512@gmail.com';
    if (targetUser?.role === 'admin' && !isSuperAdmin) {
      setError("Bạn không có quyền chỉnh sửa tài khoản Admin này!");
      return;
    }

    if (role === 'admin' && !isSuperAdmin) {
      setError("Chỉ Super Admin mới có quyền gán vai trò Admin!");
      return;
    }

    const finalRole = isSuperAdmin ? role : (targetUser?.role || "teacher");

    const nowIso = new Date().toISOString();
    const nowTs = Date.now();

    const userData: User = {
      id: userId || Math.random().toString(36).substr(2, 9),
      name: name.trim(),
      username: username.trim(),
      password: finalPassword,
      role: finalRole,
      isPremiumActive: isPremiumActive,
      premiumExpiresAt: expiresAtVal,
      centerName: centerName.trim() || undefined,
      centerSlogan: centerSlogan.trim() || undefined,
      createdAt: userId ? (targetUser?.createdAt || nowIso) : nowIso,
      createdTimestamp: userId ? (targetUser?.createdTimestamp || (targetUser?.createdAt ? new Date(targetUser.createdAt).getTime() : nowTs)) : nowTs,
    };

    if (userId) {
      updateUser(userData);
    } else {
      await addUser(userData);
    }

    try {
      await useStore.getState().syncWithServer(true);
    } catch (e) {
      console.error("Error syncing after user modification:", e);
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-slate-905 w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-250 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-500 rounded-lg">
              <UserPlus className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-base text-slate-850 dark:text-slate-100 uppercase tracking-wide">
              {userId ? "Cập Nhật Tài Khoản" : "Tạo Tài Khoản Mới"}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-250 dark:border-rose-900 rounded-xl text-rose-600 dark:text-rose-400 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider block">
              Tên Giáo Viên / Quản Trị Viên <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Thầy Minh, Cô Linh..."
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-550/30 text-slate-900 dark:text-slate-100 font-medium"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider block">
              Tên Tài Khoản Đăng Nhập <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username đăng nhập..."
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-550/30 text-slate-900 dark:text-slate-100 font-medium font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider block">
              Mật Khẩu Đăng Nhập (bảo mật SHA-256)
            </label>
            <input
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={userId ? "Bỏ trống nếu không muốn đổi..." : "Mật khẩu cho tài khoản mới..."}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-550/30 text-slate-900 dark:text-slate-100 font-medium font-mono"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider block">
                Vai Trò Hệ Thống
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as "teacher" | "admin")}
                disabled={currentUser?.username !== 'nhutphat2512@gmail.com' && currentUser?.email !== 'nhutphat2512@gmail.com'}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-550/30 text-slate-900 dark:text-slate-100 font-semibold disabled:opacity-75 disabled:cursor-not-allowed"
              >
                <option value="teacher">Giáo viên (Teacher)</option>
                {(currentUser?.username === 'nhutphat2512@gmail.com' || currentUser?.email === 'nhutphat2512@gmail.com') && (
                  <option value="admin">Quản trị viên (Admin)</option>
                )}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider block">
                Quyền Premium VIP
              </label>
              <div 
                onClick={() => setIsPremiumActive(!isPremiumActive)}
                className={`flex items-center justify-between h-[42px] px-3.5 border rounded-xl cursor-pointer transition-all duration-200 select-none ${
                  isPremiumActive 
                    ? 'bg-amber-500/10 dark:bg-amber-950/40 border-amber-400 dark:border-amber-700/70 text-amber-900 dark:text-amber-200' 
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-black">
                  <ShieldCheck className={`w-4 h-4 ${isPremiumActive ? 'text-amber-500' : 'text-slate-400'}`} />
                  <span>VIP Pro</span>
                </div>
                
                {/* Switch button */}
                <div className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                  isPremiumActive ? 'bg-amber-500' : 'bg-slate-300 dark:bg-slate-700'
                }`}>
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out ${
                    isPremiumActive ? 'translate-x-4' : 'translate-x-0'
                  }`} />
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-dashed border-slate-200 dark:border-slate-800 my-4" />

          <div className="space-y-1.5">
            <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider block">
              Tên Trung Tâm / Thương Hiệu (Hiển thị đầu phiếu)
            </label>
            <input
              type="text"
              value={centerName}
              onChange={(e) => setCenterName(e.target.value)}
              placeholder="Ví dụ: Trung tâm Anh Ngữ Toàn Cầu..."
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-550/30 text-slate-900 dark:text-slate-100 font-medium"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider block">
              Slogan Trung Tâm
            </label>
            <input
              type="text"
              value={centerSlogan}
              onChange={(e) => setCenterSlogan(e.target.value)}
              placeholder="Ví dụ: Chắp cánh ước mơ tri thức..."
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-550/30 text-slate-900 dark:text-slate-100 font-medium text-slate-500"
            />
          </div>
        </form>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-850 flex justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 text-xs font-extrabold uppercase tracking-wider rounded-xl transition-all cursor-pointer"
          >
            Hủy Bỏ
          </button>
          <button
            onClick={handleSubmit}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-550 dark:hover:bg-indigo-650 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-md shadow-indigo-500/10 flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Lưu Lại
          </button>
        </div>

      </div>
    </div>
  );
}
