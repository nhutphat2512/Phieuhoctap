import React, { useState, useMemo } from 'react';
import { 
  Users, UserPlus, Search, Filter, Phone, Mail, MapPin, 
  Trash2, Edit3, CheckCircle, XCircle, Shield, Key, Eye, EyeOff,
  UserCheck, AlertCircle, RefreshCw, Send, Check, Sparkles, BookOpen, Layers, FileText
} from 'lucide-react';
import { useStore, User } from '../../store';
import { sha256Sync, validatePassword } from '../../utils/hash';
import { RealDeviceService } from '../../services/realDeviceService';
import { ParentStudentReportView } from '../Parent/ParentStudentReportView';

export function ParentAccountManager() {
  const { users, addUser, updateUser, deleteUser, currentUser, students } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  
  // Modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingParent, setEditingParent] = useState<User | null>(null);
  const [deletingParent, setDeletingParent] = useState<User | null>(null);
  const [inspectingParent, setInspectingParent] = useState<User | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [studentSearchTerm, setStudentSearchTerm] = useState('');

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    phone: '',
    email: '',
    password: '',
    address: '',
    selectedStudentIds: [] as string[],
    notes: ''
  });

  const [formError, setFormError] = useState<string | null>(null);

  // Danh sách tài khoản phụ huynh
  const parentUsers = useMemo(() => {
    return users.filter(u => u.role === 'parent' || u.username.startsWith('ph_') || (u as any).isParentAccount);
  }, [users]);

  const filteredParents = useMemo(() => {
    return parentUsers.filter(p => {
      const q = searchTerm.toLowerCase().trim();
      const matchSearch = !q || 
        p.name.toLowerCase().includes(q) ||
        p.username.toLowerCase().includes(q) ||
        (p.phone && p.phone.toLowerCase().includes(q)) ||
        (p.email && p.email.toLowerCase().includes(q)) ||
        (p.address && p.address.toLowerCase().includes(q));
      
      return matchSearch;
    });
  }, [parentUsers, searchTerm]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleOpenCreateModal = () => {
    setEditingParent(null);
    setFormData({
      name: '',
      username: `ph_${Math.floor(1000 + Math.random() * 9000)}`,
      phone: '',
      email: '',
      password: 'Parent@2026',
      address: '',
      selectedStudentIds: [],
      notes: ''
    });
    setFormError(null);
    setIsCreateModalOpen(true);
  };

  const handleOpenEditModal = (parent: User) => {
    setEditingParent(parent);
    setFormData({
      name: parent.name,
      username: parent.username,
      phone: parent.phone || '',
      email: parent.email || '',
      password: '',
      address: parent.address || '',
      selectedStudentIds: (parent as any).linkedStudentIds || [],
      notes: ''
    });
    setFormError(null);
    setIsCreateModalOpen(true);
  };

  const handleSaveParent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.name.trim()) {
      setFormError('Vui lòng nhập họ và tên phụ huynh');
      return;
    }
    if (!formData.username.trim()) {
      setFormError('Vui lòng nhập tên đăng nhập');
      return;
    }

    if (!editingParent) {
      if (!formData.password) {
        setFormError('Vui lòng nhập mật khẩu khởi tạo');
        return;
      }
      const passVal = validatePassword(formData.password);
      if (!passVal.isValid) {
        setFormError(passVal.error || 'Mật khẩu chưa đủ độ mạnh');
        return;
      }
      // Check trùng username
      if (users.some(u => u.username.toLowerCase() === formData.username.toLowerCase())) {
        setFormError('Tên đăng nhập này đã được sử dụng');
        return;
      }
    }

    try {
      if (editingParent) {
        // Cập nhật
        const updatedParent: User = {
          ...editingParent,
          name: formData.name.trim(),
          phone: formData.phone.trim(),
          email: formData.email.trim(),
          address: formData.address.trim(),
          role: 'parent',
          ...(formData.password ? { password: RealDeviceService.shardSensitiveCredential(formData.password).shardedHash } : {})
        };
        (updatedParent as any).linkedStudentIds = formData.selectedStudentIds;
        (updatedParent as any).isParentAccount = true;

        await updateUser(updatedParent);
        showToast('Cập nhật tài khoản phụ huynh thành công!');
      } else {
        // Tạo mới với mã băm phân đoạn (Sharded Password Hash)
        const shardedPass = RealDeviceService.shardSensitiveCredential(formData.password);
        const newParentUser: User = {
          id: `parent_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          name: formData.name.trim(),
          username: formData.username.trim(),
          password: shardedPass.shardedHash,
          role: 'parent',
          phone: formData.phone.trim(),
          email: formData.email.trim(),
          address: formData.address.trim(),
          createdAt: new Date().toISOString(),
          createdTimestamp: Date.now()
        };
        (newParentUser as any).linkedStudentIds = formData.selectedStudentIds;
        (newParentUser as any).isParentAccount = true;

        await addUser(newParentUser);
        showToast('Tạo mới tài khoản phụ huynh thành công!');
      }

      setIsCreateModalOpen(false);
    } catch (err: any) {
      setFormError(err?.message || 'Có lỗi xảy ra khi lưu dữ liệu');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingParent) return;
    try {
      await deleteUser(deletingParent.id);
      showToast(`Đã xóa tài khoản phụ huynh "${deletingParent.name}" thành công!`);
      setDeletingParent(null);
    } catch (err: any) {
      showToast(err?.message || 'Không thể xóa tài khoản này');
    }
  };

  return (
    <div id="parent-account-manager" className="space-y-6">
      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-emerald-600 text-white font-bold text-sm px-5 py-3 rounded-2xl shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-4">
          <CheckCircle className="w-5 h-5" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header Top Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-xs uppercase tracking-wider mb-1">
            <Users className="w-4 h-4" />
            <span>Cổng Quản Trị Hệ Thống</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Quản Lý Tài Khoản Phụ Huynh Riêng Biệt
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Tách biệt hoàn toàn danh bạ phụ huynh, phân quyền theo dõi báo điểm, tra cứu học phí, kết quả thi và nhận thông báo học tập của con em.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            id="create-parent-account-btn"
            onClick={handleOpenCreateModal}
            className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs shadow-md transition-all active:scale-95 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Thêm Phụ Huynh Mới</span>
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-black text-slate-900 dark:text-white">{parentUsers.length}</div>
            <div className="text-xs font-semibold text-slate-500">Tổng tài khoản Phụ huynh</div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-black text-slate-900 dark:text-white">{parentUsers.filter(p => p.phone).length}</div>
            <div className="text-xs font-semibold text-slate-500">Đã kích hoạt SĐT liên lạc</div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-black text-slate-900 dark:text-white">100% SHA-256</div>
            <div className="text-xs font-semibold text-slate-500">Mã hóa băm phân đoạn</div>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="parent-search-input"
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo tên phụ huynh, SĐT, username, email..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Parents Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-4">Phụ huynh</th>
                <th className="py-3.5 px-4">Tài khoản (Username)</th>
                <th className="py-3.5 px-4">Số điện thoại & Email</th>
                <th className="py-3.5 px-4">Học sinh liên kết</th>
                <th className="py-3.5 px-4">Địa chỉ</th>
                <th className="py-3.5 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300">
              {filteredParents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p className="font-bold">Chưa có tài khoản phụ huynh nào phù hợp.</p>
                    <p className="text-[11px] mt-1">Bấm "Thêm Phụ Huynh Mới" để tạo tài khoản đăng nhập đầu tiên.</p>
                  </td>
                </tr>
              ) : (
                filteredParents.map((parent) => {
                  const linkedIds = (parent as any).linkedStudentIds || [];
                  const linkedStudentNames = students.filter(s => linkedIds.includes(s.id)).map(s => s.name);

                  return (
                    <tr key={parent.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 font-black text-xs flex items-center justify-center shrink-0">
                            {parent.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white">{parent.name}</div>
                            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              Phụ huynh học sinh
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 px-2 py-1 rounded-md text-[11px]">
                          @{parent.username}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div>
                          {parent.phone ? (
                            <div className="flex items-center gap-1 text-slate-900 dark:text-slate-100 font-bold">
                              <Phone className="w-3 h-3 text-slate-400" /> {parent.phone}
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">Chưa có SĐT</span>
                          )}
                          {parent.email && (
                            <div className="flex items-center gap-1 text-[11px] text-slate-500">
                              <Mail className="w-3 h-3 text-slate-400" /> {parent.email}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {linkedStudentNames.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {linkedStudentNames.map((stName, idx) => (
                              <span key={idx} className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-[10px] font-bold px-2 py-0.5 rounded-md">
                                {stName}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px] italic">Tất cả con em</span>
                        )}
                      </td>
                      <td className="py-3 px-4 max-w-[200px] truncate text-[11px] text-slate-500">
                        {parent.address || '—'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            id={`view-report-parent-${parent.id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setInspectingParent(parent);
                            }}
                            className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg transition-colors cursor-pointer"
                            title="Xem Báo Cáo Điểm Danh & Học Phí Của Con"
                          >
                            <FileText className="w-4 h-4" />
                          </button>
                          <button
                            id={`edit-parent-${parent.id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenEditModal(parent);
                            }}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                            title="Sửa thông tin"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            id={`delete-parent-${parent.id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeletingParent(parent);
                            }}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                            title="Xóa tài khoản"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Thêm / Sửa Phụ huynh */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                {editingParent ? 'Chỉnh Sửa Tài Khoản Phụ Huynh' : 'Tạo Mới Tài Khoản Phụ Huynh'}
              </h3>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white font-bold p-1"
              >
                ✕
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-xl text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveParent} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Họ và tên Phụ huynh *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="VD: Nguyễn Văn Nam"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Tên đăng nhập *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!!editingParent}
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    placeholder="VD: ph_namnguyen"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 font-mono disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Số điện thoại liên hệ
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="0912345678"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {editingParent ? 'Mật khẩu mới (Để trống nếu không đổi)' : 'Mật khẩu khởi tạo *'}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder={editingParent ? '••••••••' : 'Nhập mật khẩu (tối thiểu 8 ký tự, hoa, số, ký tự đặc biệt)'}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-3 pr-10 py-2 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Địa chỉ thường trú
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="VD: 123 Nguyễn Thị Minh Khai, Quận 1, TP. HCM"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Chọn học sinh liên kết */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Liên kết học sinh con em ({formData.selectedStudentIds.length} đã chọn)
                  </label>
                  {formData.selectedStudentIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, selectedStudentIds: [] })}
                      className="text-[10px] text-rose-600 font-bold hover:underline cursor-pointer"
                    >
                      Bỏ chọn tất cả
                    </button>
                  )}
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={studentSearchTerm}
                    onChange={(e) => setStudentSearchTerm(e.target.value)}
                    placeholder="Tìm học sinh theo tên hoặc lớp..."
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="max-h-40 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl p-2 space-y-1 bg-slate-50 dark:bg-slate-950">
                  {students
                    .filter(st => {
                      if (!studentSearchTerm.trim()) return true;
                      const q = studentSearchTerm.toLowerCase().trim();
                      return st.name.toLowerCase().includes(q) || (st.className && st.className.toLowerCase().includes(q));
                    })
                    .map((st) => {
                      const isChecked = formData.selectedStudentIds.includes(st.id);
                      return (
                        <label key={st.id} className="flex items-center gap-2 p-1.5 hover:bg-white dark:hover:bg-slate-900 rounded-lg cursor-pointer text-xs">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setFormData({ ...formData, selectedStudentIds: [...formData.selectedStudentIds, st.id] });
                              } else {
                                setFormData({ ...formData, selectedStudentIds: formData.selectedStudentIds.filter(id => id !== st.id) });
                              }
                            }}
                            className="rounded text-indigo-600"
                          />
                          <span className="font-bold text-slate-800 dark:text-slate-200">{st.name}</span>
                          <span className="text-[10px] text-slate-400">({st.className || 'Lớp chưa xếp'})</span>
                        </label>
                      );
                    })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs shadow-md transition-all active:scale-95 cursor-pointer"
                >
                  {editingParent ? 'Lưu Thay Đổi' : 'Tạo Tài Khoản'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Xem Trực Tiếp Báo Cáo Của Phụ Huynh */}
      {inspectingParent && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 z-50 animate-in fade-in duration-200">
          <div className="bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-6 max-w-5xl w-full shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-sm">
                  {inspectingParent.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                    <span>Báo Cáo Học Tập Của Phụ Huynh: {inspectingParent.name}</span>
                    <span className="font-mono text-xs text-indigo-600 dark:text-indigo-400 font-semibold bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-md">
                      @{inspectingParent.username}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Chế độ xem trước báo cáo điểm danh, chuyên cần và học phí của con em phụ huynh này.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setInspectingParent(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white font-bold p-2 text-base cursor-pointer"
              >
                ✕
              </button>
            </div>

            <ParentStudentReportView parentUser={inspectingParent} />

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setInspectingParent(null)}
                className="px-5 py-2 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer shadow-sm"
              >
                Đóng Báo Cáo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Xác Nhận Xóa Phụ Huynh */}
      {deletingParent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 dark:bg-rose-950/50 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Xác nhận xóa tài khoản</h3>
                <p className="text-xs text-slate-500">Hành động này không thể hoàn tác</p>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Họ tên:</span>
                <span className="font-bold text-slate-900 dark:text-white">{deletingParent.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Tên đăng nhập:</span>
                <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">@{deletingParent.username}</span>
              </div>
              {deletingParent.phone && (
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">SĐT liên hệ:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">{deletingParent.phone}</span>
                </div>
              )}
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400">
              Bạn có chắc chắn muốn xóa tài khoản phụ huynh này khỏi hệ thống? Phụ huynh sẽ không thể đăng nhập để theo dõi con em nữa.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeletingParent(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                id="confirm-delete-parent-btn"
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs shadow-md transition-all active:scale-95 cursor-pointer"
              >
                Xác Nhận Xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
