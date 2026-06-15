import React, { useState, useEffect } from 'react';
import { useStore, Student, User } from '../store';
import { 
  Users, LogOut, Database, UserPlus, CreditCard, ShieldCheck, 
  Activity, Sun, Moon, Menu, X, Search, Filter, GraduationCap, 
  FileText, CheckCircle, AlertCircle, Edit, Trash2, Coins, TrendingUp,
  Plus, MessageSquare, Download, Upload, Sparkles, ChevronLeft, ChevronRight
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, 
  PieChart, Pie, Cell, CartesianGrid 
} from 'recharts';

import { AdminUserModal } from '../components/Admin/AdminUserModal';
import { StudentModal } from '../components/StudentModal';

export default function AdminPage() {
  const { 
    currentUser, 
    logout, 
    users, 
    students,
    certificates,
    deleteUser,
    addUser,
    updateUser,
    resetData, // 🚀 LÔI HÀM RESET DATA CHÍNH CHỦ TỪ STORE RA
    theme,
    toggleTheme,
    updateStudent,
    deleteStudent,
    updateCertificateStatus,
    deleteCertificate,
    config,
    updateConfig,
    deletedIds,
    premiumRequests,
    approvePremiumRequest,
    rejectPremiumRequest,
    cancelPremiumRequest
  } = useStore();
  
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'stats' | 'users' | 'students' | 'receipts' | 'comments' | 'admins' | 'premium' | 'premium_approvals'>('stats');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  
  const [selectedUserId, setSelectedUserId] = useState<string | undefined>(undefined);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Helper phan quyen admin
  const hasPermission = (permission: string) => {
    if (!currentUser) return false;
    // Admin toi cao co tat ca moi quyen
    if (currentUser.username === 'admin@phieuhoctap.com') return true;
    
    // Cac admin khac phu thuoc vao mang adminPermissions cua ho
    if (!currentUser.adminPermissions) {
      // Neu chua co mang nay, cho ho nhung quyen mac dinh de tranh trang trang
      return ['view_stats', 'manage_teachers'].includes(permission);
    }
    return currentUser.adminPermissions.includes(permission);
  };

  // State quan ly danh sach Admin phu
  const [isAddingAdmin, setIsAddingAdmin] = useState(false);
  const [adminName, setAdminName] = useState('');
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminSelectedPermissions, setAdminSelectedPermissions] = useState<string[]>([
    'view_stats', 'manage_teachers', 'manage_students'
  ]);
  const [editingAdminId, setEditingAdminId] = useState<string | null>(null);
  const [editAdminName, setEditAdminName] = useState('');
  const [editAdminPassword, setEditAdminPassword] = useState('');
  
  // State quản lý ID xóa biệt lập
  const [deletingTeacherId, setDeletingTeacherId] = useState<string | undefined>(undefined);

  // Student directory states
  const [studentSearch, setStudentSearch] = useState('');
  const [studentTeacherFilter, setStudentTeacherFilter] = useState('all');
  const [studentPlanFilter, setStudentPlanFilter] = useState<'all' | 'monthly' | 'package'>('all');
  const [selectedStudentId, setSelectedStudentId] = useState<string | undefined>(undefined);
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [deletingStudentId, setDeletingStudentId] = useState<string | undefined>(undefined);

  // Receipt directory states
  const [receiptSearch, setReceiptSearch] = useState('');
  const [receiptTeacherFilter, setReceiptTeacherFilter] = useState('all');
  const [receiptStatusFilter, setReceiptStatusFilter] = useState<'all' | 'paid' | 'unpaid'>('all');
  const [selectedMonthFilter, setSelectedMonthFilter] = useState<string>('all');
  const [deletingReceiptId, setDeletingReceiptId] = useState<string | undefined>(undefined);

  // Premium management states
  const [premiumPriceInput, setPremiumPriceInput] = useState<number>(config?.premiumPrice ?? 49000);
  const [premiumBankNameInput, setPremiumBankNameInput] = useState<string>(config?.premiumBankName ?? 'MB Bank');
  const [premiumAccountNoInput, setPremiumAccountNoInput] = useState<string>(config?.premiumAccountNo ?? '0012512049999');
  const [premiumAccountNameInput, setPremiumAccountNameInput] = useState<string>(config?.premiumAccountName ?? 'DOAN NHUT PHAT');
  const [premiumActivationCodeInput, setPremiumActivationCodeInput] = useState<string>(config?.premiumActivationCode ?? 'PREMIUM49K');
  const [premiumTeacherSearch, setPremiumTeacherSearch] = useState<string>('');
  
  // Premium request approval page states
  const [approvalFilter, setApprovalFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [zoomedReceipt, setZoomedReceipt] = useState<string | null>(null);

  useEffect(() => {
    if (config) {
      setPremiumPriceInput(config.premiumPrice ?? 49000);
      setPremiumBankNameInput(config.premiumBankName ?? 'MB Bank');
      setPremiumAccountNoInput(config.premiumAccountNo ?? '0012512049999');
      setPremiumAccountNameInput(config.premiumAccountName ?? 'DOAN NHUT PHAT');
      setPremiumActivationCodeInput(config.premiumActivationCode ?? 'PREMIUM49K');
    }
  }, [config]);

  const handleSavePremiumConfig = () => {
    updateConfig({
      ...config,
      premiumPrice: premiumPriceInput,
      premiumBankName: premiumBankNameInput,
      premiumAccountNo: premiumAccountNoInput,
      premiumAccountName: premiumAccountNameInput,
      premiumActivationCode: premiumActivationCodeInput
    });
    alert("🎉 Đã cập nhật thành công cấu hình Premium của hệ thống! Thông tin sẽ tự động đồng bộ real-time sang tất cả tài khoản Giáo viên.");
  };

  const handleTogglePremium = (teacher: User) => {
    const isCurrentlyActive = !!teacher.isPremiumActive;
    const updated = {
      ...teacher,
      isPremiumActive: !isCurrentlyActive
    };
    updateUser(updated);
    alert(`🎉 Đã ${isCurrentlyActive ? "hủy" : "cấp"} thành công quyền Premium cho giáo viên "${teacher.name}"!`);
  };

  // Comment bank state and logic
  const [newCommentText, setNewCommentText] = useState('');
  const handleAddComment = () => {
    if (!newCommentText.trim()) return;
    const currentBank = config.commentBank || [];
    if (currentBank.includes(newCommentText.trim())) {
      alert("Nhận xét này đã tồn tại trong ngân hàng mẫu!");
      return;
    }
    updateConfig({
      commentBank: [...currentBank, newCommentText.trim()]
    });
    setNewCommentText('');
  };

  // 🛡️ Logic Quản lý & Phân quyền Admin Phụ
  const handleCreateAdmin = async () => {
    if (!adminName.trim() || !adminUsername.trim() || !adminPassword.trim()) {
      alert("Vui lòng điền đầy đủ thông tin Tên, Tài khoản và Mật khẩu!");
      return;
    }

    const existingUser = users.find(u => u.username.toLowerCase() === adminUsername.toLowerCase());
    if (existingUser) {
      alert("Tài khoản này đã tồn tại trong hệ thống!");
      return;
    }

    const hashPasswordHelper = async (raw: string) => {
      const msgBuffer = new TextEncoder().encode(raw);
      const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    };

    const hashedPassword = await hashPasswordHelper(adminPassword);

    const newAdmin: User = {
      id: "adm_" + Math.random().toString(36).substring(2, 9),
      name: adminName,
      username: adminUsername,
      password: hashedPassword,
      role: 'admin',
      adminPermissions: adminSelectedPermissions
    };

    addUser(newAdmin);
    setIsAddingAdmin(false);
    setAdminName('');
    setAdminUsername('');
    setAdminPassword('');
    setAdminSelectedPermissions(['view_stats', 'manage_teachers', 'manage_students']);
    alert("Đã tạo tài khoản Admin mới thành công!");
  };

  const startEditAdmin = (admin: User) => {
    setEditingAdminId(admin.id);
    setEditAdminName(admin.name);
    setEditAdminPassword('');
  };

  const saveEditedAdmin = async (admin: User) => {
    if (!editAdminName.trim()) {
      alert("Tên hiển thị không được để trống!");
      return;
    }

    let updatedPassword = admin.password;
    if (editAdminPassword.trim()) {
      const hashPasswordHelper = async (raw: string) => {
        const msgBuffer = new TextEncoder().encode(raw);
        const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      };
      updatedPassword = await hashPasswordHelper(editAdminPassword);
    }

    const updatedAdmin: User = {
      ...admin,
      name: editAdminName,
      password: updatedPassword
    };

    updateUser(updatedAdmin);
    setEditingAdminId(null);
    setEditAdminName('');
    setEditAdminPassword('');
    alert("Cập nhật thông tin Admin thành công!");
  };

  const togglePermissionForAdmin = (admin: User, permissionId: string) => {
    if (admin.username === 'admin@phieuhoctap.com') return;

    const currentPerms = admin.adminPermissions || [];
    let updatedPerms: string[];
    if (currentPerms.includes(permissionId)) {
      updatedPerms = currentPerms.filter(p => p !== permissionId);
    } else {
      updatedPerms = [...currentPerms, permissionId];
    }

    const updatedAdmin: User = {
      ...admin,
      adminPermissions: updatedPerms
    };

    updateUser(updatedAdmin);
  };

  // Backup & Restore handlers
  const handleExportData = () => {
    try {
      const backupObj = {
        users,
        students,
        certificates,
        config,
        deletedIds,
        exportVersion: "v2",
        exportedAt: new Date().toISOString()
      };
      const dataStr = JSON.stringify(backupObj, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const fileName = `PhieuHocTap_Data_Backup_${new Date().toISOString().split('T')[0]}.json`;
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert("Lỗi xuất file sao lưu!");
    }
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = async (event) => {
        try {
          const parsedData = JSON.parse(event.target?.result as string);
          if (parsedData && (Array.isArray(parsedData.users) || Array.isArray(parsedData.students))) {
            const confirmImport = window.confirm(
              "CẢNH BÁO: Dữ liệu hiện tại của hệ thống này sẽ bị thay thế bằng dữ liệu trong file sao lưu. Bạn vẫn muốn tiếp tục?"
            );
            if (!confirmImport) return;

            // Đưa dữ liệu sạch lên và ghi đè thẳng lên Firestore mây
            const cleanPayload = {
              users: Array.isArray(parsedData.users) ? parsedData.users : users,
              students: Array.isArray(parsedData.students) ? parsedData.students : students,
              certificates: Array.isArray(parsedData.certificates) ? parsedData.certificates : certificates,
              deletedIds: Array.isArray(parsedData.deletedIds) ? parsedData.deletedIds : []
            };

            await resetData(); // dọn sạch
            await useStore.getState().syncWithServer(true, cleanPayload);
            
            alert("Chúc mừng! Đã hoàn thành nhập dữ liệu khôi phục thành công!");
            window.location.reload();
          } else {
            alert("File cấu trúc không hợp lệ!");
          }
        } catch (error) {
          alert("Lỗi phân giải cấu trúc file JSON backup!");
        }
      };
    }
  };

  if (!currentUser) return null;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // 🚀 TỐI ƯU LẠI HÀM RESET TUYỆT ĐỐI: Chạy async/await để xóa mây Firebase trước, chặn đứng 100% lỗi nhảy ngược số
  const handleAbsoluteReset = async () => {
    try {
      // 1. Gọi hàm resetData xịn đã cập nhật async ở store để xóa sạch Firebase đám mây trước
      await resetData();
      
      // 2. Dọn sạch đệm máy tính để giải phóng bộ nhớ hoàn toàn
      localStorage.clear();
      
      alert("Đã dọn sạch hoàn toàn database trên mây Firebase và hệ thống máy chủ!");
      window.location.reload(); 
    } catch (e) {
      console.error("Lỗi khi dọn dẹp hệ thống:", e);
      alert("Có lỗi xảy ra khi dọn dẹp server!");
    }
  };

  // 🚀 TỐI ƯU LẠI HÀM XÓA GIÁO VIÊN CHÍNH CHỦ: Sử dụng hàm deleteUser đã cấu hình bắn đè Firebase ở bước trước
  const handleForceDeleteTeacher = (id: string) => {
    deleteUser(id); // Hàm này tự động dọn RAM và đẩy dữ liệu sạch đè lên Firebase Cloud luôn rồi
    setDeletingTeacherId(undefined);
  };

  const navItems = [
    { id: 'stats', label: 'Dashboard', icon: Activity },
    { id: 'users', label: 'Tài khoản', icon: Users },
    { id: 'students', label: 'Học sinh hệ thống', icon: GraduationCap },
    { id: 'receipts', label: 'Sổ học phí & Phiếu thu', icon: FileText },
    { id: 'comments', label: 'Nhận xét mẫu', icon: MessageSquare },
    { id: 'admins', label: 'Tài khoản Admin', icon: ShieldCheck },
    { id: 'premium', label: 'Cấu hình Premium', icon: Sparkles },
    { id: 'premium_approvals', label: 'Duyệt Premium', icon: CheckCircle }
  ] as const;

  const allowedNavItems = navItems.filter((item) => {
    if (item.id === 'stats') return hasPermission('view_stats');
    if (item.id === 'users') return hasPermission('manage_teachers');
    if (item.id === 'students') return hasPermission('manage_students');
    if (item.id === 'receipts') return hasPermission('manage_receipts');
    if (item.id === 'comments') return hasPermission('manage_comments');
    if (item.id === 'admins') return currentUser?.username === 'admin@phieuhoctap.com';
    if (item.id === 'premium') return currentUser?.username === 'admin@phieuhoctap.com' || hasPermission('manage_teachers');
    if (item.id === 'premium_approvals') return currentUser?.username === 'admin@phieuhoctap.com' || hasPermission('manage_teachers');
    return true;
  });

  useEffect(() => {
    if (currentUser) {
      const allowed = navItems.filter((item) => {
        if (item.id === 'stats') return hasPermission('view_stats');
        if (item.id === 'users') return hasPermission('manage_teachers');
        if (item.id === 'students') return hasPermission('manage_students');
        if (item.id === 'receipts') return hasPermission('manage_receipts');
        if (item.id === 'comments') return hasPermission('manage_comments');
        if (item.id === 'admins') return currentUser.username === 'admin@phieuhoctap.com';
        if (item.id === 'premium') return currentUser.username === 'admin@phieuhoctap.com' || hasPermission('manage_teachers');
        if (item.id === 'premium_approvals') return currentUser.username === 'admin@phieuhoctap.com' || hasPermission('manage_teachers');
        return true;
      });
      if (allowed.length > 0 && !allowed.some(item => item.id === activeTab)) {
        setActiveTab(allowed[0].id as any);
      }
    }
  }, [currentUser]);

  return (
    <div className="min-h-screen bg-transparent text-slate-900 dark:text-slate-100 flex flex-col md:flex-row font-sans overflow-hidden relative transition-colors duration-300">
      
      {/* Background Effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/4 -right-1/4 w-[600px] h-[600px] bg-indigo-500/10 dark:bg-indigo-500/5 rounded-full blur-[120px]" />
        <div className="absolute -bottom-1/4 -left-1/4 w-[500px] h-[500px] bg-teal-500/10 dark:bg-teal-500/5 rounded-full blur-[100px]" />
      </div>

      {/* Backdrop for Mobile Sidebar */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 md:hidden pb-1"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <div 
        className={`fixed md:sticky top-0 bottom-0 left-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-3xl border-r border-slate-200 dark:border-slate-800 flex flex-col z-50 md:z-10 shadow-2xl md:shadow-none transition-all duration-300 h-screen flex-shrink-0 ${
          isSidebarCollapsed ? 'md:w-20' : 'md:w-72'
        } ${
          isSidebarOpen ? 'translate-x-0 w-72' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between relative min-h-[96px]">
          <div className={`flex items-center transition-all duration-300 ${
            isSidebarCollapsed ? "justify-center gap-0 w-full" : "gap-4"
          }`}>
             <div className="relative group shrink-0">
               <div className="absolute inset-1.5 bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-300 rounded-full blur-2xl opacity-100 animate-pulse"></div>
               <div className="absolute -inset-2 bg-gradient-to-r from-emerald-300/40 via-sky-200/55 to-indigo-200/25 rounded-full blur-xl opacity-80"></div>
               <div className={`relative flex items-center justify-center z-10 hover:scale-105 transition-all duration-300 ${
                 isSidebarCollapsed ? "w-10 h-10" : "w-14 h-14"
               }`}>
                 <img 
                   src={`/logo.png?v=${Date.now()}`} 
                   alt="Logo" 
                   className="w-full h-full object-contain" 
                   style={{ filter: "url(#remove-white)" }} 
                 />
               </div>
             </div>
             <div className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${
               isSidebarCollapsed ? "opacity-0 max-w-0" : "opacity-100 max-w-[200px]"
             }`}>
               <h1 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">Phiếu Học Tập</h1>
               <p className="text-[10px] text-indigo-500 dark:text-indigo-400 font-bold uppercase tracking-wider truncate max-w-[120px]">{currentUser?.name}</p>
             </div>
          </div>

          {/* Toggle Expand/Collapse Button for Desktop */}
          <button
            type="button"
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="hidden md:flex absolute top-1/2 -right-3.5 -translate-y-1/2 w-7 h-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full items-center justify-center text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 shadow-md hover:scale-110 active:scale-95 transition-all cursor-pointer z-50 pointer-events-auto"
            title={isSidebarCollapsed ? "Mở rộng menu" : "Thu gọn menu"}
          >
            {isSidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>

          <button 
            type="button"
            onClick={() => setIsSidebarOpen(false)}
            className="p-2 -mr-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-950 md:hidden cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {allowedNavItems.map((item) => {
            const isApprovalTab = item.id === 'premium_approvals';
            const pendingCount = isApprovalTab ? (premiumRequests || []).filter(r => r.status === 'pending').length : 0;

            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between rounded-2xl text-sm font-bold transition-all relative cursor-pointer ${
                  isSidebarCollapsed ? "p-3 justify-center" : "px-4 py-3.5"
                } ${
                  activeTab === item.id 
                    ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 translate-x-1' 
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-955 hover:text-slate-900 dark:hover:text-white'
                }`}
                title={isSidebarCollapsed ? item.label : undefined}
              >
                <div className="flex items-center gap-3.5">
                  <item.icon className="w-5 h-5 shrink-0 animate-none" />
                  <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${
                    isSidebarCollapsed ? "opacity-0 w-0 pointer-events-none" : "opacity-100 w-auto"
                  }`}>
                    {item.label}
                  </span>
                </div>
                {pendingCount > 0 && (
                  <span className={`px-2 py-0.5 bg-rose-500 text-white text-[10px] font-black rounded-full animate-bounce shrink-0 ${
                    isSidebarCollapsed ? 'absolute -top-1 -right-1 z-20 shadow-md' : ''
                  }`}>
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}

          <div className="h-px bg-slate-200/60 dark:bg-slate-800/80 my-3" />

          <button
            onClick={() => {
              toggleTheme();
              setIsSidebarOpen(false);
            }}
            type="button"
            className={`w-full flex items-center gap-3.5 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-slate-955 rounded-2xl text-sm font-bold transition-all group cursor-pointer ${
              isSidebarCollapsed ? "p-3 justify-center" : "px-4 py-3.5"
            }`}
            title={isSidebarCollapsed ? "Đổi giao diện" : undefined}
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-5 h-5 shrink-0 text-amber-500 group-hover:rotate-45 transition-transform" />
                <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${
                  isSidebarCollapsed ? "opacity-0 w-0 pointer-events-none" : "opacity-100 w-auto"
                }`}>
                  Giao diện sáng
                </span>
              </>
            ) : (
              <>
                <Moon className="w-5 h-5 shrink-0 text-indigo-500 group-hover:-rotate-12 transition-transform" />
                <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${
                  isSidebarCollapsed ? "opacity-0 w-0 pointer-events-none" : "opacity-100 w-auto"
                }`}>
                  Giao diện tối
                </span>
              </>
            )}
          </button>

          <button
            onClick={handleLogout}
            className={`w-full flex items-center gap-3.5 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-450 hover:bg-rose-50 dark:hover:bg-rose-955/20 group rounded-2xl text-sm font-bold transition-all border border-transparent hover:border-rose-200 dark:hover:border-rose-900/40 cursor-pointer ${
              isSidebarCollapsed ? "p-3 justify-center" : "px-4 py-3.5"
            }`}
            title={isSidebarCollapsed ? "Đăng xuất" : undefined}
          >
            <LogOut className="w-5 h-5 shrink-0 group-hover:-translate-x-1 transition-transform" />
            <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${
              isSidebarCollapsed ? "opacity-0 w-0 pointer-events-none" : "opacity-100 w-auto"
                }`}>
              Đăng xuất
            </span>
          </button>
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-4 sm:p-6 md:p-10 lg:p-14 overflow-y-auto z-10 w-full relative">
        {/* Mobile top bar navigation */}
        <div className="flex md:hidden items-center justify-between pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setIsSidebarOpen(true)}
            className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-xl shadow-sm cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          
          <div className="flex flex-col items-end gap-0.5">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-500 dark:text-indigo-400">
               Quản trị viên
            </span>
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{currentUser.name}</span>
          </div>
        </div>
        <AnimatePresence mode="wait">
          
          {activeTab === 'stats' && (
            <motion.div
              key="stats"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-6xl mx-auto space-y-12 animate-none"
            >
               <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <h2 className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-2">
                      System <span className="text-indigo-600 dark:text-indigo-400">Dashboard</span>
                    </h2>
                    <p className="text-slate-500 dark:text-slate-400 font-medium">Theo dõi tổng quan dữ liệu từ các hệ thống server.</p>
                  </div>
               </div>

               {/* Utility bar for Backup / Restore & Reset */}
               {hasPermission('backup_restore') && (
                 <div className="bg-slate-50 dark:bg-slate-955/40 p-6 rounded-[28px] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                   <div className="space-y-1 text-center sm:text-left">
                     <h4 className="text-sm font-extrabold">Công Cụ Hệ Thống</h4>
                     <p className="text-xs text-slate-500">Xuất/Nhập dữ liệu dự phòng JSON hoặc khôi phục cài đặt gốc.</p>
                   </div>
                   
                   <div className="flex flex-wrap items-center gap-3">
                     <label className="px-5 py-2.5 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-xl font-bold text-xs hover:bg-slate-50 dark:hover:bg-slate-950 shadow-sm flex items-center gap-3 cursor-pointer transition-all shrink-0">
                       <Upload className="w-3.5 h-3.5 text-indigo-500" /> Nhập sao lưu
                       <input type="file" accept=".json" onChange={handleImportData} className="hidden" />
                     </label>
                     
                     <button
                       onClick={handleExportData}
                       className="px-5 py-2.5 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-xl font-bold text-xs hover:bg-slate-50 dark:hover:bg-slate-950 shadow-sm flex items-center gap-2 cursor-pointer transition-all"
                     >
                       <Download className="w-3.5 h-3.5 text-indigo-500" /> Xuất sao lưu
                     </button>

                     <button
                       onClick={async () => {
                         if (isConfirmingReset) {
                           await handleAbsoluteReset();
                           setIsConfirmingReset(false);
                         } else {
                           setIsConfirmingReset(true);
                           setTimeout(() => setIsConfirmingReset(false), 3000);
                         }
                       }}
                       className={`px-5 py-2.5 rounded-xl font-bold text-xs transition-all shadow-sm border cursor-pointer ${
                          isConfirmingReset 
                            ? 'bg-rose-600 text-white border-rose-600 animate-pulse' 
                            : 'bg-rose-50 dark:bg-rose-955/10 text-rose-600 dark:text-rose-400 border-rose-100 dark:border-rose-900/20 hover:bg-rose-100 dark:hover:bg-rose-955/25'
                       }`}
                     >
                       {isConfirmingReset ? 'Ấn lần nữa để Reset' : '⚠️ Reset Hệ Thống'}
                     </button>
                   </div>
                 </div>
               )}
               
               {/* Core stats rows */}
               <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <motion.div 
                    whileHover={{ y: -5 }}
                    className="bg-white dark:bg-slate-900 p-8 rounded-[32px] border border-slate-200 dark:border-slate-850 shadow-xl flex flex-col gap-4 relative overflow-hidden group transition-all duration-300"
                  >
                     <div className="absolute top-0 right-0 w-32 h-32 bg-blue-100/50 dark:bg-blue-950/20 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-blue-100 dark:group-hover:bg-blue-950/30 transition-colors" />
                     <div className="w-12 h-12 bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center mb-2 z-10 border border-blue-100 dark:border-blue-900/30">
                       <Users className="w-6 h-6" />
                     </div>
                     <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest z-10">Tài khoản Giáo Viên</p>
                     <span className="text-6xl font-light text-slate-900 dark:text-white tracking-tighter z-10">
                       {users.filter(u => u.role === 'teacher' && u.username !== 'admin' && u.username !== 'admin@phieuhoctap.com').length}
                     </span>
                  </motion.div>
                  
                  <motion.div 
                    whileHover={{ y: -5 }}
                    className="bg-white dark:bg-slate-900 p-8 rounded-[32px] border border-slate-200 dark:border-slate-850 shadow-xl flex flex-col gap-4 relative overflow-hidden group transition-all duration-300"
                  >
                     <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-100/50 dark:bg-indigo-950/20 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-indigo-100 dark:group-hover:bg-indigo-950/30 transition-colors" />
                     <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center mb-2 z-10 border border-indigo-100 dark:border-indigo-900/30">
                       <GraduationCap className="w-6 h-6" />
                     </div>
                     <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest z-10">Tổng Học Sinh</p>
                     {/* 🌟 ĐÃ FIX: Biến con số 87 giả lập thành hàm đếm tự động theo Database thật */}
                     <span className="text-6xl font-light text-slate-900 dark:text-white tracking-tighter z-10">
                       {students.length}
                     </span>
                  </motion.div>
                  
                  <motion.div 
                    whileHover={{ y: -5 }}
                    className="bg-white dark:bg-slate-900 p-8 rounded-[32px] border border-slate-200 dark:border-slate-850 shadow-xl flex flex-col gap-4 relative overflow-hidden group transition-all duration-300"
                  >
                     <div className="absolute top-0 right-0 w-32 h-32 bg-teal-100/50 dark:bg-teal-950/20 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-teal-100 dark:group-hover:bg-teal-950/30 transition-colors" />
                     <div className="w-12 h-12 bg-teal-50 dark:bg-teal-950/30 text-teal-600 dark:text-teal-400 rounded-2xl flex items-center justify-center mb-2 z-10 border border-teal-100 dark:border-teal-900/30">
                       <FileText className="w-6 h-6" />
                     </div>
                     <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest z-10">Số Phiếu Học Phí</p>
                     <span className="text-6xl font-light text-slate-900 dark:text-white tracking-tighter z-10">{certificates.length}</span>
                  </motion.div>
               </div>

               {/* Financial Reports */}
               <div className="space-y-6">
                  <div>
                    <h3 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                      <Coins className="w-5 h-5 text-indigo-500" /> Báo Cáo Tài Chính & Thu Học Phí Toàn Trường
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Thống kê học phí tổng hợp trực tiếp từ biên lai các lớp.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-slate-50 dark:bg-slate-955/40 p-6 border border-slate-200 dark:border-slate-800 rounded-3xl flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-100/70 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <TrendingUp className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-450 dark:text-slate-400 uppercase tracking-wider">Tổng dự kiến thu</p>
                        <p className="text-xl font-black text-slate-900 dark:text-white mt-0.5">
                          {certificates.reduce((sum, c) => sum + (c.totalFee || 0), 0).toLocaleString('vi-VN')} đ
                        </p>
                      </div>
                    </div>

                    <div className="bg-emerald-50/50 dark:bg-emerald-955/10 p-6 border border-emerald-100/60 dark:border-emerald-900/20 rounded-3xl flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <CheckCircle className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-emerald-650/80 dark:text-emerald-400 uppercase tracking-wider">Đã hoàn thành thu</p>
                        <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
                          {certificates.filter(c => c.paymentStatus === 'paid').reduce((sum, c) => sum + (c.totalFee || 0), 0).toLocaleString('vi-VN')} đ
                        </p>
                      </div>
                    </div>

                    <div className="bg-rose-50/40 dark:bg-rose-955/10 p-6 border border-rose-100/50 dark:border-rose-900/20 rounded-3xl flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-rose-100/80 dark:bg-rose-950 text-rose-600 dark:text-rose-455 flex items-center justify-center shrink-0">
                        <AlertCircle className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-rose-650/80 dark:text-rose-400 uppercase tracking-wider">Chưa hoàn thành thu (Còn nợ)</p>
                        <p className="text-xl font-black text-rose-650 dark:text-rose-455 mt-0.5">
                          {certificates.filter(c => c.paymentStatus === 'unpaid').reduce((sum, c) => sum + (c.totalFee || 0), 0).toLocaleString('vi-VN')} đ
                        </p>
                      </div>
                    </div>
                  </div>
               </div>

               {/* Recharts Data Visualizations */}
               <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Revenue Chart */}
                  <div className="bg-white dark:bg-slate-900 rounded-[32px] border border-slate-200 dark:border-slate-850 p-6 sm:p-8 shadow-xl space-y-6">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">Doanh Thu Theo Giáo Viên & Lớp</h3>
                      <p className="text-xs text-slate-500 mt-1">Biểu so sánh số tiền thu học phí dự kiến so với thực tế thu.</p>
                    </div>
                    <div className="h-64 sm:h-80 w-full font-sans">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={users
                            .filter(u => u.role === 'teacher' && u.username !== 'admin' && u.username !== 'admin@phieuhoctap.com')
                            .map(teacher => {
                              const tCerts = certificates.filter(c => c.teacherId === teacher.id);
                              const exp = tCerts.reduce((sum, cert) => sum + (cert.totalFee || 0), 0);
                              const paid = tCerts.filter(c => c.paymentStatus === 'paid').reduce((sum, cert) => sum + (cert.totalFee || 0), 0);
                              return {
                                name: teacher.name,
                                'Dự thu': exp,
                                'Thực thu': paid
                              };
                            })
                          }
                          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" style={{ opacity: 0.15 }} />
                          <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                          <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" />
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: 'rgba(15, 23, 42, 0.95)', 
                              borderRadius: '12px', 
                              border: 'none',
                              color: '#fff',
                              fontSize: '12px'
                            }} 
                          />
                          <Legend wrapperStyle={{ fontSize: '11px' }} />
                          <Bar dataKey="Dự thu" fill="#6366f1" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="Thực thu" fill="#10b981" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Payment status distribution */}
                  <div className="bg-white dark:bg-slate-900 rounded-[32px] border border-slate-200 dark:border-slate-850 p-6 sm:p-8 shadow-xl space-y-6 flex flex-col justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">Tỷ Lệ Hoàn Thành Học Phí</h3>
                      <p className="text-xs text-slate-500 mt-1">Biểu lỷ lệ phần trăm phiếu thu đã thanh toán trên tổng số phiếu phát hành.</p>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4 flex-1">
                      <div className="h-48 w-full relative">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={[
                                { name: 'Đã đóng', value: certificates.filter(c => c.paymentStatus === 'paid').length },
                                { name: 'Chưa đóng', value: certificates.filter(c => c.paymentStatus === 'unpaid').length }
                              ].filter(d => d.value > 0)}
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={5}
                              dataKey="value"
                            >
                              <Cell fill="#10b981" />
                              <Cell fill="#f43f5e" />
                            </Pie>
                            <Tooltip
                              contentStyle={{ 
                                backgroundColor: 'rgba(15, 23, 42, 0.95)', 
                                borderRadius: '12px', 
                                border: 'none',
                                color: '#fff',
                                fontSize: '12px'
                              }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                          <span className="text-2xl font-black text-slate-900 dark:text-white">
                            {certificates.length > 0
                              ? Math.round((certificates.filter(c => c.paymentStatus === 'paid').length / certificates.length) * 100)
                              : 0}%
                          </span>
                          <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">Đã đóng</span>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="flex items-center gap-3">
                          <div className="w-3 h-3 rounded-full bg-emerald-500 shrink-0" />
                          <div>
                            <p className="text-xs font-bold text-slate-600 dark:text-slate-300">Đã hoàn thành đóng</p>
                            <p className="text-[11px] text-slate-400 font-bold">{certificates.filter(c => c.paymentStatus === 'paid').length} phiếu thu</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="w-3 h-3 rounded-full bg-rose-500 shrink-0" />
                          <div>
                            <p className="text-xs font-bold text-slate-600 dark:text-slate-300">Chưa hoàn thành đóng</p>
                            <p className="text-[11px] text-slate-400 font-bold">{certificates.filter(c => c.paymentStatus === 'unpaid').length} phiếu thu</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
               </div>

               {/* Teacher Listings and statistics rankings */}
               <div className="bg-white dark:bg-slate-900 rounded-[32px] border border-slate-200 dark:border-slate-850 p-6 sm:p-8 shadow-xl">
                  <div className="mb-6">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">Thống Kê Hoạt Động Theo Từng Lớp</h3>
                    <p className="text-xs text-slate-500 mt-1">Thông tin chi tiết sĩ số và doanh thu các giáo viên phụ trách.</p>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                          <th className="pb-3 pr-4">Giáo viên</th>
                          <th className="pb-3 pr-4">Lớp chính khoa</th>
                          <th className="pb-3 pr-4 text-center">Sĩ số</th>
                          <th className="pb-3 pr-4 text-center">Biên lai</th>
                          <th className="pb-3 pr-4 text-right">Tổng thu dự kiến</th>
                          <th className="pb-3 pr-4 text-right">Đã đóng</th>
                          <th className="pb-3 text-right">Còn nợ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-150/60 dark:divide-slate-800/80 text-sm">
                        {users.filter(u => u.role === 'teacher' && u.username !== 'admin' && u.username !== 'admin@phieuhoctap.com').map(teacher => {
                          const tStudents = students.filter(s => s.teacherId === teacher.id);
                          const tCerts = certificates.filter(c => c.teacherId === teacher.id);
                          const exp = tCerts.reduce((sum, cert) => sum + (cert.totalFee || 0), 0);
                          const paid = tCerts.filter(c => c.paymentStatus === 'paid').reduce((sum, cert) => sum + (cert.totalFee || 0), 0);
                          const unpaid = tCerts.filter(c => c.paymentStatus === 'unpaid').reduce((sum, cert) => sum + (cert.totalFee || 0), 0);

                          return (
                            <tr key={teacher.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-955/20 transition-colors">
                              <td className="py-3.5 pr-4 font-bold text-slate-800 dark:text-slate-200">{teacher.name}</td>
                              <td className="py-3.5 pr-4 text-xs text-indigo-600 dark:text-indigo-400 font-semibold">{teacher.className || 'Chưa thiết lập'}</td>
                              <td className="py-3.5 pr-4 text-center font-mono font-bold text-slate-700 dark:text-slate-350">{tStudents.length}</td>
                              <td className="py-3.5 pr-4 text-center font-mono">{tCerts.length}</td>
                              <td className="py-3.5 pr-4 text-right font-mono font-bold text-slate-900 dark:text-white">{exp.toLocaleString('vi-VN')} đ</td>
                              <td className="py-3.5 pr-4 text-right font-mono text-emerald-600 dark:text-emerald-400 font-bold">{paid.toLocaleString('vi-VN')} đ</td>
                              <td className="py-3.5 text-right font-mono text-rose-500 dark:text-rose-400 font-semibold">{unpaid.toLocaleString('vi-VN')} đ</td>
                            </tr>
                          );
                        })}

                        {users.filter(u => u.role === 'teacher' && u.username !== 'admin' && u.username !== 'admin@phieuhoctap.com').length === 0 && (
                          <tr>
                            <td colSpan={7} className="py-8 text-center text-slate-400">
                              Chưa có dữ liệu thống kê giáo viên nào
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
               </div>
            </motion.div>
          )}

          {activeTab === 'users' && (
            <motion.div
              key="users"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-6xl mx-auto space-y-8 animate-none"
            >
               <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
                 <div>
                   <h2 className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-2">Quản Lý <span className="text-teal-600 dark:text-teal-400">Giáo Viên</span></h2>
                   <p className="text-slate-500 dark:text-slate-400 font-medium">Danh sách các tài khoản giáo viên đang hoạt động.</p>
                 </div>
                 <button 
                   onClick={() => { setSelectedUserId(undefined); setIsUserModalOpen(true); }}
                   className="bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 text-white font-bold py-3 px-6 rounded-2xl flex items-center justify-center gap-3 text-sm shadow-md transition-all active:scale-95 cursor-pointer animate-none"
                 >
                   <UserPlus className="w-5 h-5" /> Thêm tài khoản mới
                 </button>
               </div>
               
               <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                 {/* 🛡️ GIA CỐ BẢO MẬT: Ẩn hoàn toàn admin@phieuhoctap.com mới ra khỏi danh sách hiển thị */}
                 {users.filter(u => u.role === 'teacher' && u.username !== 'admin@phieuhoctap.com' && u.username !== 'admin').map((u, i) => (
                   <motion.div 
                     initial={{ opacity: 0, scale: 0.95 }}
                     animate={{ opacity: 1, scale: 1 }}
                     transition={{ delay: i * 0.05 }}
                     key={u.id} 
                     className="bg-white dark:bg-slate-900 p-6 rounded-[28px] border border-slate-200 dark:border-slate-850 shadow-xl flex flex-col gap-6 group hover:border-slate-300 dark:hover:border-slate-705 transition-all hover:-translate-y-1"
                   >
                     <div className="flex items-start justify-between">
                       <div className="flex items-center gap-4">
                         <div className="w-14 h-14 bg-slate-50 dark:bg-slate-955 rounded-2xl flex items-center justify-center text-xl shadow-inner border border-slate-100 dark:border-slate-850 flex-shrink-0">
                           👨‍🏫
                         </div>
                         <div className="overflow-hidden">
                           <h3 className="font-bold text-slate-900 dark:text-white text-lg truncate">{u.name}</h3>
                           <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{u.className}</p>
                         </div>
                       </div>
                     </div>
                     
                     <div className="bg-slate-50 dark:bg-slate-955 p-3 rounded-xl border border-slate-100 dark:border-slate-850 flex flex-col gap-1.5">
                        <div className="flex justify-between items-center text-sm">
                           <span className="text-slate-500 dark:text-slate-400 font-bold text-xs uppercase tracking-widest">Username</span>
                           <span className="text-indigo-600 dark:text-indigo-400 font-sans font-extrabold uppercase tracking-wide">GIÁO VIÊN</span>
                        </div>
                     </div>

                     <div className="flex justify-end gap-3 mt-auto">
                        <button 
                           onClick={() => { setSelectedUserId(u.id); setIsUserModalOpen(true); }}
                           className="flex-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-bold text-sm bg-slate-50 dark:bg-slate-955 hover:bg-slate-100 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800 py-3 rounded-xl transition-colors text-center cursor-pointer"
                        >
                           Chỉnh sửa
                        </button>
                        
                        <button 
                           onClick={() => {
                             if (deletingTeacherId === u.id) {
                               handleForceDeleteTeacher(u.id);
                             } else {
                               setDeletingTeacherId(u.id);
                             }
                           }}
                           className={`flex-1 font-bold text-sm border py-3 rounded-xl transition-all text-center cursor-pointer ${
                             deletingTeacherId === u.id 
                               ? 'bg-rose-600 text-white border-rose-600 animate-pulse' 
                               : 'text-rose-600 dark:text-rose-450 bg-rose-50 dark:bg-rose-955/20 hover:bg-rose-100 dark:hover:bg-rose-955/40 border-rose-200 dark:border-rose-900/40'
                           }`}
                        >
                            {deletingTeacherId === u.id ? 'Xác nhận xóa' : 'Xóa'}
                        </button>
                     </div>
                   </motion.div>
                 ))}
                 
                 {users.filter(u => u.role === 'teacher' && u.username !== 'admin@phieuhoctap.com' && u.username !== 'admin').length === 0 && (
                   <div className="col-span-full py-20 text-center">
                     <div className="w-20 h-20 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl">📭</div>
                     <h3 className="text-lg font-bold text-slate-900 dark:text-white">Chưa có giáo viên nào</h3>
                     <p className="text-slate-500 dark:text-slate-400 mt-2">Hãy nhấn "Thêm tài khoản mới" để bắt đầu.</p>
                   </div>
                 )}
               </div>
            </motion.div>
          )}

          {activeTab === 'students' && (
            <motion.div
              key="students"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-6xl mx-auto space-y-8 animate-none"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-2">Học Sinh <span className="text-indigo-600 dark:text-indigo-400">Hệ Thống</span></h2>
                  <p className="text-slate-500 dark:text-slate-400 font-medium">Danh bạ tra cứu, quản lý học sinh và đóng phí của toàn trường.</p>
                </div>
                <button
                  onClick={() => {
                    setSelectedStudentId(undefined);
                    setIsStudentModalOpen(true);
                  }}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-5 py-3 rounded-2xl text-sm transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-indigo-500/20 active:scale-95 cursor-pointer max-w-xs"
                >
                  <Plus className="w-4 h-4" /> Thêm HS mới
                </button>
              </div>

              {/* Filtering Controls */}
              <div className="bg-slate-50 dark:bg-slate-955/40 p-5 rounded-[24px] border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row gap-4 items-center justify-between">
                <div className="relative w-full md:max-w-xs shrink-0">
                  <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Tìm tên, lớp, giáo viên..."
                    className="w-full pl-10 pr-4 py-3 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-3 w-full justify-end">
                  <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 rounded-2xl w-full sm:w-auto">
                    <Filter className="w-4 h-4 text-indigo-500 shrink-0" />
                    <select
                      value={studentTeacherFilter}
                      onChange={(e) => setStudentTeacherFilter(e.target.value)}
                      className="bg-transparent text-xs font-bold text-slate-600 dark:text-slate-300 focus:outline-none cursor-pointer w-full"
                    >
                      <option value="all">Tất cả giáo viên</option>
                      {users.filter(u => u.role === 'teacher' && u.username !== 'admin@phieuhoctap.com').map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 rounded-2xl w-full sm:w-auto">
                    <CreditCard className="w-4 h-4 text-teal-500 shrink-0" />
                    <select
                      value={studentPlanFilter}
                      onChange={(e) => setStudentPlanFilter(e.target.value as any)}
                      className="bg-transparent text-xs font-bold text-slate-600 dark:text-slate-300 focus:outline-none cursor-pointer w-full"
                    >
                      <option value="all">Hình thức đóng phí</option>
                      <option value="monthly">Theo tháng</option>
                      <option value="package">Trọn gói (khoá)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Student table list */}
              <div className="bg-white dark:bg-slate-900 rounded-[32px] border border-slate-200 dark:border-slate-850 p-6 shadow-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                        <th className="pb-3 pr-4">Học sinh</th>
                        <th className="pb-3 pr-4">Lớp</th>
                        <th className="pb-3 pr-4">Giáo viên phụ trách</th>
                        <th className="pb-3 pr-4">Điện thoại</th>
                        <th className="pb-3 pr-4">Hình thức đóng phí</th>
                        <th className="pb-3 pr-4 text-right">Học phí định mức</th>
                        <th className="pb-3 text-center">Thao tác chính</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm">
                      {students.filter(student => {
                        const tc = users.find(u => u.id === student.teacherId);
                        const tcName = tc ? tc.name.toLowerCase() : '';
                        const matchSearch = 
                          student.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
                          student.className.toLowerCase().includes(studentSearch.toLowerCase()) ||
                          tcName.includes(studentSearch.toLowerCase());
                        const matchTeacher = studentTeacherFilter === 'all' || student.teacherId === studentTeacherFilter;
                        const matchPlan = studentPlanFilter === 'all' || student.paymentMethod === studentPlanFilter;
                        return matchSearch && matchTeacher && matchPlan;
                      }).map((student) => {
                        const teacher = users.find(u => u.id === student.teacherId);
                        return (
                          <tr key={student.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-955/20 transition-colors">
                            <td className="py-4 pr-4 font-extrabold text-slate-800 dark:text-slate-200">{student.name}</td>
                            <td className="py-4 pr-4">
                              <span className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 font-bold rounded-lg uppercase text-[10px] tracking-wide border border-indigo-100/50 dark:border-indigo-900/30">
                                {student.className}
                              </span>
                            </td>
                            <td className="py-4 pr-4 font-medium text-slate-650 dark:text-slate-400">{teacher ? teacher.name : 'Chưa định dạng'}</td>
                            <td className="py-4 pr-4 font-mono text-slate-500">{student.phone || 'Chưa cập nhật'}</td>
                            <td className="py-4 pr-4">
                              {student.paymentMethod === 'monthly' ? (
                                <span className="font-bold text-slate-500">Theo Tháng</span>
                              ) : (
                                <div className="flex flex-col gap-0.5">
                                  <span className="font-extrabold text-teal-600 dark:text-teal-400">Trọn gói (khoá)</span>
                                  <span className="text-[10px] text-slate-400 italic">Còn {student.packageRemainingSessions ?? 0} / {student.packageTotalSessions ?? 0} buổi</span>
                                </div>
                              )}
                            </td>
                            <td className="py-4 pr-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                              {student.paymentMethod === 'monthly' 
                                ? `${student.pricePerSession.toLocaleString('vi-VN')} đ/buổi`
                                : 'Đóng trọn khóa'
                              }
                            </td>
                            <td className="py-4">
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  onClick={() => {
                                    setSelectedStudentId(student.id);
                                    setIsStudentModalOpen(true);
                                  }}
                                  className="p-2 border border-slate-250 dark:border-slate-800 bg-slate-50 dark:bg-slate-955 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-450 rounded-xl transition-all cursor-pointer"
                                  title="Chỉnh sửa thông tin nhanh"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                {deletingStudentId === student.id ? (
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      onClick={() => {
                                        deleteStudent(student.id);
                                        setDeletingStudentId(undefined);
                                      }}
                                      className="px-2.5 py-1 text-[11px] font-black bg-rose-600 hover:bg-rose-700 text-white rounded-lg animate-pulse cursor-pointer shadow-md"
                                    >
                                      Xóa thật?
                                    </button>
                                    <button
                                      onClick={() => setDeletingStudentId(undefined)}
                                      className="px-2 py-1 text-[11px] font-extrabold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg cursor-pointer border border-slate-200/50 dark:border-slate-800"
                                    >
                                      Hủy
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => setDeletingStudentId(student.id)}
                                    className="p-2 border border-rose-200/60 bg-rose-50/50 hover:bg-rose-100/60 text-rose-500 dark:text-rose-400 rounded-xl transition-all cursor-pointer"
                                    title="Xóa học student"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}

                      {students.filter(student => {
                        const tc = users.find(u => u.id === student.teacherId);
                        const tcName = tc ? tc.name.toLowerCase() : '';
                        const matchSearch = 
                          student.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
                          student.className.toLowerCase().includes(studentSearch.toLowerCase()) ||
                          tcName.includes(studentSearch.toLowerCase());
                        const matchTeacher = studentTeacherFilter === 'all' || student.teacherId === studentTeacherFilter;
                        const matchPlan = studentPlanFilter === 'all' || student.paymentMethod === studentPlanFilter;
                        return matchSearch && matchTeacher && matchPlan;
                      }).length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-12 text-center text-slate-400">
                             Không tìm thấy học sinh nào phù hợp bộ lọc lựa chọn.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'receipts' && (
            <motion.div
              key="receipts"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-6xl mx-auto space-y-8 animate-none"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-2">Học Phí <span className="text-teal-600 dark:text-teal-400">& Phiêu Thu</span></h2>
                  <p className="text-slate-500 dark:text-slate-400 font-medium">Sổ quản lý học phí tập trung. Thu, duyệt nợ, tra soát nhanh toàn lớp học.</p>
                </div>
              </div>

              {/* Filtering Controls */}
              <div className="bg-slate-50 dark:bg-slate-955/40 p-5 rounded-[24px] border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row gap-4 items-center justify-between">
                <div className="relative w-full md:max-w-xs shrink-0">
                  <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={receiptSearch}
                    onChange={(e) => setReceiptSearch(e.target.value)}
                    placeholder="Tìm tên học sinh, lớp..."
                    className="w-full pl-10 pr-4 py-3 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex flex-wrap gap-2.5 w-full justify-end">
                  <select
                    value={receiptTeacherFilter}
                    onChange={(e) => setReceiptTeacherFilter(e.target.value)}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 focus:outline-none cursor-pointer"
                  >
                    <option value="all">Tất cả giáo viên</option>
                    {users.filter(u => u.role === 'teacher' && u.username !== 'admin@phieuhoctap.com').map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>

                  <select
                    value={receiptStatusFilter}
                    onChange={(e) => setReceiptStatusFilter(e.target.value as any)}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 focus:outline-none cursor-pointer"
                  >
                    <option value="all">Tất cả trạng thái</option>
                    <option value="paid">Đã đóng tiền</option>
                    <option value="unpaid">Chưa thanh toán</option>
                  </select>

                  <select
                    value={selectedMonthFilter}
                    onChange={(e) => setSelectedMonthFilter(e.target.value)}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 focus:outline-none cursor-pointer"
                  >
                    <option value="all">Tất cả tháng đóng</option>
                    {Array.from({ length: 12 }, (_, idx) => (
                      <option key={idx + 1} value={idx + 1}>Tháng {idx + 1}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Invoices grid table */}
              <div className="bg-white dark:bg-slate-900 rounded-[32px] border border-slate-200 dark:border-slate-855 p-6 shadow-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                        <th className="pb-3 pr-4">Học kỳ / Tháng</th>
                        <th className="pb-3 pr-4">Học sinh</th>
                        <th className="pb-3 pr-4">Lớp thực tế</th>
                        <th className="pb-3 pr-4">Giáo viên phát hành</th>
                        <th className="pb-3 pr-4 text-right">Tổng học phí</th>
                        <th className="pb-3 pr-4 text-center">Trạng thái thu</th>
                        <th className="pb-3 text-center">Hành động</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm">
                      {certificates.filter(cert => {
                        const matchSearch =
                          cert.studentName.toLowerCase().includes(receiptSearch.toLowerCase()) ||
                          cert.teacherName.toLowerCase().includes(receiptSearch.toLowerCase()) ||
                          cert.className.toLowerCase().includes(receiptSearch.toLowerCase());
                        const matchTeacher = receiptTeacherFilter === 'all' || cert.teacherId === receiptTeacherFilter;
                        const matchStatus = receiptStatusFilter === 'all' || cert.paymentStatus === receiptStatusFilter;
                        const matchMonth = selectedMonthFilter === 'all' || cert.month.toString() === selectedMonthFilter;
                        return matchSearch && matchTeacher && matchStatus && matchMonth;
                      }).map((cert) => (
                        <tr key={cert.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-955/20 transition-colors">
                          <td className="py-4 pr-4 font-bold text-indigo-750 dark:text-indigo-400">
                             Tháng {cert.month} / {cert.year}
                          </td>
                          <td className="py-4 pr-4 font-extrabold text-slate-800 dark:text-slate-100">{cert.studentName}</td>
                          <td className="py-4 pr-4">
                            <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[10px] font-bold uppercase rounded-md">
                              {cert.className}
                            </span>
                          </td>
                          <td className="py-4 pr-4 text-slate-600 dark:text-slate-455">{cert.teacherName}</td>
                          <td className="py-4 pr-4 text-right font-mono font-black text-slate-900 dark:text-white">
                            {(cert.totalFee || 0).toLocaleString('vi-VN')} đ
                          </td>
                          <td className="py-4 pr-4">
                            <div className="flex justify-center">
                              <button
                                onClick={() => {
                                  const nextStatus = cert.paymentStatus === 'paid' ? 'unpaid' : 'paid';
                                  updateCertificateStatus(cert.id, nextStatus);
                                }}
                                className={`px-3 py-1.5 rounded-full font-bold text-[10px] uppercase tracking-wide cursor-pointer text-center flex items-center gap-1.5 transition-all shadow-inner border ${
                                  cert.paymentStatus === 'paid'
                                    ? 'bg-emerald-50 dark:bg-emerald-955/35 border-emerald-200 dark:border-transparent text-emerald-600 dark:text-emerald-400'
                                    : 'bg-rose-50 dark:bg-rose-955/20 border-rose-100 dark:border-transparent text-rose-500 dark:text-rose-400'
                                }`}
                                title="Nhấp nhận để đổi trạng thái biên lai nhanh"
                              >
                                {cert.paymentStatus === 'paid' ? (
                                  <>
                                    <CheckCircle className="w-3.5 h-3.5" /> Đã đóng
                                  </>
                                ) : (
                                  <>
                                    <AlertCircle className="w-3.5 h-3.5" /> Chưa đóng
                                  </>
                                )}
                              </button>
                            </div>
                          </td>
                          <td className="py-4 text-center">
                            {deletingReceiptId === cert.id ? (
                              <button
                                onClick={() => {
                                  deleteCertificate(cert.id);
                                  setDeletingReceiptId(undefined);
                                }}
                                className="px-3 py-1.5 text-[10px] font-black bg-rose-600 text-white rounded-lg animate-pulse hover:bg-rose-700 cursor-pointer"
                              >
                                Thật sự xóa?
                              </button>
                            ) : (
                              <div className="flex justify-center">
                                <button
                                  onClick={() => setDeletingReceiptId(cert.id)}
                                  className="p-2 border border-slate-200 dark:border-slate-800 hover:bg-rose-50 dark:hover:bg-rose-955/20 text-slate-400 hover:text-rose-500 rounded-xl transition-all cursor-pointer"
                                  title="Xóa biên lai phiếu thu này bằn cách thủ công"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}

                      {certificates.filter(cert => {
                        const matchSearch =
                          cert.studentName.toLowerCase().includes(receiptSearch.toLowerCase()) ||
                          cert.teacherName.toLowerCase().includes(receiptSearch.toLowerCase()) ||
                          cert.className.toLowerCase().includes(receiptSearch.toLowerCase());
                        const matchTeacher = receiptTeacherFilter === 'all' || cert.teacherId === receiptTeacherFilter;
                        const matchStatus = receiptStatusFilter === 'all' || cert.paymentStatus === receiptStatusFilter;
                        const matchMonth = selectedMonthFilter === 'all' || cert.month.toString() === selectedMonthFilter;
                        return matchSearch && matchTeacher && matchStatus && matchMonth;
                      }).length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-12 text-center text-slate-400">
                             Hệ thống chưa tìm thấy biên lai nào trùng khớp điều kiện lọc.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'comments' && (
            <motion.div
              key="comments"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-4xl mx-auto space-y-8 animate-none"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-2">
                    Ngân Hàng <span className="text-pink-600 dark:text-pink-400">Nhận Xét</span>
                  </h2>
                  <p className="text-slate-500 dark:text-slate-400 font-medium">Thiết lập các mẫu nhận xét định sẵn để giáo viên sử dụng nhanh khi sinh phiếu học tập.</p>
                </div>
              </div>

              {/* Add New Comment */}
              <div className="bg-white dark:bg-slate-900 rounded-[28px] border border-slate-200 dark:border-slate-850 p-6 shadow-xl space-y-4">
                <h3 className="text-lg font-bold">Thêm mẫu nhận xét mới</h3>
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={newCommentText}
                    onChange={(e) => setNewCommentText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddComment();
                    }}
                    placeholder="Ví dụ: Con làm bài tốt, tập trung nghe giảng và phát biểu xây dựng bài."
                    className="flex-1 px-4 py-3 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    onClick={handleAddComment}
                    className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-sm transition-all flex items-center gap-1 cursor-pointer shrink-0 shadow-md shadow-indigo-600/15"
                  >
                    <Plus className="w-4 h-4" /> Thêm
                  </button>
                </div>
              </div>

              {/* Lists of comments */}
              <div className="bg-white dark:bg-slate-900 rounded-[28px] border border-slate-200 dark:border-slate-850 p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold">Danh sách mẫu nhận xét ({config.commentBank?.length || 0})</h3>
                  <button
                    onClick={() => {
                      if (window.confirm("Bạn có muốn đặt lại về kho nhận xét mặc định?")) {
                        updateConfig({
                          commentBank: [
                            "Con làm bài tốt, nắm chắc nội dung và hoàn thành đầy đủ bài tập.",
                            "Con có tiến bộ vượt bậc, tiếp thu kiến thức nhanh hơn và chăm chỉ hơn.",
                            "Con hiểu bài tốt, cần rèn luyện thêm tính cẩn thận và soát lại bài.",
                            "Con làm bài chưa tốt, còn xao nhãng trong giờ học, cần phụ huynh đôn đốc."
                          ]
                        });
                      }
                    }}
                    className="text-xs text-indigo-500 dark:text-indigo-400 font-bold hover:underline cursor-pointer"
                  >
                    Khôi phục mặc định
                  </button>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(config.commentBank || []).length === 0 ? (
                    <div className="py-12 text-center text-slate-400 text-sm">
                      Hiện tại chưa có nhận xét mẫu nào. Hãy thêm vào ở trên để hiển thị!
                    </div>
                  ) : (
                    (config.commentBank || []).map((comment, idx) => (
                      <div key={idx} className="py-4 flex items-center justify-between gap-4 group">
                        <p className="text-sm text-slate-750 dark:text-slate-300 font-medium">{comment}</p>
                        <button
                          onClick={() => {
                            const filtered = (config.commentBank || []).filter((_, cIdx) => cIdx !== idx);
                            updateConfig({ commentBank: filtered });
                          }}
                          className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-955/20 rounded-lg group-hover:opacity-100 opacity-0 focus:opacity-100 transition-all cursor-pointer"
                          title="Xóa nhận xét mẫu này"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'admins' && (
            <motion.div
              key="admins"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-6xl mx-auto space-y-8 animate-none"
            >
              {/* Header block */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-2">
                    Tài Khoản <span className="text-indigo-600 dark:text-indigo-400">Quản Trị</span>
                  </h2>
                  <p className="text-slate-500 dark:text-slate-400 font-medium">
                    Có <span className="text-indigo-600 dark:text-indigo-400 font-bold">{users.filter(u => u.role === 'admin' || u.username === 'admin@phieuhoctap.com').length}</span> tài khoản quản trị hệ thống đang hoạt động và được phân quyền.
                  </p>
                </div>
                
                {/* Add admin trigger button */}
                {currentUser?.username === 'admin@phieuhoctap.com' && (
                  <button
                    onClick={() => setIsAddingAdmin(!isAddingAdmin)}
                    className="bg-indigo-650 hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white font-bold py-3.5 px-6 rounded-2xl flex items-center justify-center gap-3 text-sm shadow-md transition-all active:scale-95 cursor-pointer shrink-0 animate-none"
                  >
                    <UserPlus className="w-5 h-5" /> {isAddingAdmin ? 'Đóng form thêm' : 'Thêm Admin mới'}
                  </button>
                )}
              </div>

              {/* Form to add new admin account */}
              {isAddingAdmin && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="bg-white dark:bg-slate-900 rounded-[28px] border border-slate-200 dark:border-slate-850 p-6 shadow-xl space-y-6"
                >
                  <h3 className="text-lg font-bold text-slate-850 dark:text-white">Tạo tài khoản Admin phụ mới</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Tên hiển thị</label>
                      <input
                        type="text"
                        value={adminName}
                        onChange={(e) => setAdminName(e.target.value)}
                        placeholder="VD: Trợ lý Admin"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Tài khoản (Username / Email)</label>
                      <input
                        type="text"
                        value={adminUsername}
                        onChange={(e) => setAdminUsername(e.target.value)}
                        placeholder="VD: admin_phu@phieuhoctap.com"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Mật khẩu</label>
                      <input
                        type="text"
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        placeholder="Nhập mật khẩu"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-3 ml-1">Phân quyền ban đầu cho Admin mới này:</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {[
                        { id: 'view_stats', label: 'Dashboard & Thống Kê' },
                        { id: 'manage_teachers', label: 'Quản Lý Giáo Viên' },
                        { id: 'manage_students', label: 'Quản Lý Học Sinh' },
                        { id: 'manage_receipts', label: 'Quản Lý Sổ Học Phí' },
                        { id: 'manage_comments', label: 'Quản Lý Nhận Xét Mẫu' },
                        { id: 'backup_restore', label: 'Sao Lưu & Hệ Thống' }
                      ].map((item) => (
                        <label
                          key={item.id}
                          className="flex items-center gap-3 p-3.5 bg-slate-50 dark:bg-slate-955 border border-slate-150 dark:border-slate-800/60 rounded-xl cursor-pointer hover:bg-indigo-50 dark:hover:bg-indigo-950/20 transition-all select-none"
                        >
                          <input
                            type="checkbox"
                            checked={adminSelectedPermissions.includes(item.id)}
                            onChange={() => {
                              if (adminSelectedPermissions.includes(item.id)) {
                                setAdminSelectedPermissions(adminSelectedPermissions.filter(p => p !== item.id));
                              } else {
                                setAdminSelectedPermissions([...adminSelectedPermissions, item.id]);
                              }
                            }}
                            className="rounded text-indigo-500 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                          />
                          <span className="text-xs font-bold text-slate-705 dark:text-slate-350">{item.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-3">
                    <button
                      onClick={() => setIsAddingAdmin(false)}
                      className="px-5 py-2.5 text-slate-500 hover:bg-slate-150 rounded-xl text-xs font-bold transition-all"
                    >
                      Hủy bỏ
                    </button>
                    <button
                      onClick={handleCreateAdmin}
                      className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold shadow-md transition-all active:scale-95 flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle className="w-4 h-4" /> Xác nhận tạo Admin
                    </button>
                  </div>
                </motion.div>
              )}

              {/* List of Admins */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 animate-none">
                {users
                  .filter(u => u.role === 'admin' || u.username === 'admin@phieuhoctap.com' || u.username === 'admin')
                  .map((admin) => {
                    const isSuper = admin.username === 'admin@phieuhoctap.com';
                    const isEditing = editingAdminId === admin.id;

                    return (
                      <div
                        key={admin.id}
                        className="bg-white dark:bg-slate-900 rounded-[28px] border border-slate-200 dark:border-slate-850 p-6 shadow-xl flex flex-col justify-between space-y-6"
                      >
                        {/* Header card info */}
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-950 flex items-center justify-center font-extrabold text-indigo-650 dark:text-indigo-400 text-xl shadow-inner uppercase">
                              {admin.name ? admin.name.substring(0, 2) : 'AD'}
                            </div>
                            
                            <div>
                              {isEditing ? (
                                <div className="space-y-1">
                                  <input
                                    type="text"
                                    value={editAdminName}
                                    onChange={(e) => setEditAdminName(e.target.value)}
                                    placeholder="Tên Admin"
                                    className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-lg text-xs font-bold focus:outline-none text-slate-900 dark:text-white"
                                  />
                                  <input
                                    type="text"
                                    value={editAdminPassword}
                                    onChange={(e) => setEditAdminPassword(e.target.value)}
                                    placeholder="Mật khẩu mới (để trống nếu giữ nguyên)"
                                    className="block px-3 py-1.5 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-lg text-xs focus:outline-none w-full text-slate-900 dark:text-white"
                                  />
                                </div>
                              ) : (
                                <>
                                  <h4 className="font-bold text-slate-850 dark:text-white flex items-center gap-2 flex-wrap">
                                    {admin.name}
                                    {isSuper && (
                                      <span className="text-[10px] bg-gradient-to-r from-amber-500 to-yellow-600 text-white font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider block shadow-sm shadow-amber-500/10 shrink-0">
                                        Super Admin
                                      </span>
                                    )}
                                  </h4>
                                  <span className="text-xs text-slate-400 dark:text-slate-505 font-medium">@{admin.username}</span>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Quick controls (only available to super admin, and cannot delete self/other super admin) */}
                          {currentUser?.username === 'admin@phieuhoctap.com' && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              {isEditing ? (
                                <>
                                  <button
                                    onClick={() => saveEditedAdmin(admin)}
                                    className="px-3 py-1.5 text-emerald-600 bg-emerald-50 dark:bg-emerald-955/20 hover:bg-emerald-100 rounded-lg text-xs font-bold transition-all cursor-pointer"
                                    title="Lưu thay đổi"
                                  >
                                    Lưu
                                  </button>
                                  <button
                                    onClick={() => setEditingAdminId(null)}
                                    className="px-3 py-1.5 text-slate-500 bg-slate-50 dark:bg-slate-955/20 hover:bg-slate-100 rounded-lg text-xs transition-all cursor-pointer"
                                    title="Hủy"
                                  >
                                    Hủy
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    onClick={() => startEditAdmin(admin)}
                                    className="p-2 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-955 rounded-lg transition-all cursor-pointer"
                                    title="Sửa tên / password"
                                  >
                                    <Edit className="w-4 h-4" />
                                  </button>
                                  
                                  {!isSuper && (
                                    <button
                                      onClick={() => {
                                        if (window.confirm(`Bạn có chắc chắn muốn xóa tài khoản Admin "${admin.name}" khỏi hệ thống không?`)) {
                                          deleteUser(admin.id);
                                          alert("Đã xóa tài khoản Admin thành công!");
                                        }
                                      }}
                                      className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-955/20 rounded-lg transition-all cursor-pointer"
                                      title="Xóa tài khoản Admin này"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Permissions interactive block */}
                        <div className="border-t border-slate-150 dark:border-slate-800/80 pt-5 space-y-3.5 flex-1 flex flex-col justify-between">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="text-[11px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                              Phân Quyền Hệ Thống (Permissions)
                            </span>
                            {isSuper && (
                              <span className="text-[10px] text-amber-500 dark:text-amber-400 font-bold italic">
                                Toàn quyền tối cao
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {[
                              { id: 'view_stats', label: 'Dashboard & Thống Kê', desc: 'Xem doanh thu và biểu đồ tổng quát' },
                              { id: 'manage_teachers', label: 'Quản Lý Giáo Viên', desc: 'Thêm, sửa, xóa tài khoản giáo viên' },
                              { id: 'manage_students', label: 'Quản Lý Học Sinh', desc: 'Sửa, xóa và quản lý học sinh' },
                              { id: 'manage_receipts', label: 'Sổ Sách Học Phí', desc: 'Xem dòng tiền, duyệt, xóa phiếu thu' },
                              { id: 'manage_comments', label: 'Mẫu Nhận Xét', desc: 'Sửa đổi ngân hàng nhận xét mẫu' },
                              { id: 'backup_restore', label: 'Hệ Thống & Khôi Phục', desc: 'Backup dữ liệu JSON và reset' }
                            ].map((perm) => {
                              const hasPerm = isSuper || (admin.adminPermissions || []).includes(perm.id);
                              
                              return (
                                <button
                                  key={perm.id}
                                  onClick={() => togglePermissionForAdmin(admin, perm.id)}
                                  disabled={isSuper || currentUser?.username !== 'admin@phieuhoctap.com'}
                                  className={`flex flex-col text-left p-3.5 rounded-2xl border transition-all text-xs h-full justify-between ${
                                    hasPerm
                                      ? 'bg-emerald-50/50 dark:bg-emerald-955/5 border-emerald-200 dark:border-emerald-850 text-emerald-850 dark:text-emerald-400 ring-2 ring-emerald-500/10'
                                      : 'bg-slate-50 dark:bg-slate-955/20 border-slate-200 dark:border-slate-850 text-slate-400 dark:text-slate-500 opacity-60'
                                  } ${isSuper ? 'cursor-default' : 'hover:scale-[1.01] active:scale-[0.99] disabled:cursor-not-allowed disabled:transform-none cursor-pointer'}`}
                                >
                                  <span className="font-bold flex items-center gap-1.5">
                                    <div className={`w-2 h-2 rounded-full ${hasPerm ? 'bg-emerald-500 animate-pulse' : 'bg-slate-350'}`} />
                                    {perm.label}
                                  </span>
                                  <span className="text-[10px] mt-1 lg:mt-1.5 opacity-80 leading-relaxed font-medium">
                                    {perm.desc}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </motion.div>
          )}

          {activeTab === 'premium' && (
            <motion.div
              key="premium"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-6xl mx-auto space-y-8 animate-none"
            >
              {/* Header block */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-2">
                    Cấu Hình <span className="text-amber-500">Premium Hệ Thống</span>
                  </h2>
                  <p className="text-slate-500 dark:text-slate-400 font-medium">
                    Thiết lập mức giá, tài khoản thanh toán và cấp/hủy quyền Premium trực tiếp cho tài khoản Giáo viên.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Left panel: General Configuration Forms */}
                <div className="lg:col-span-5 space-y-6">
                  <div className="bg-white dark:bg-slate-900 rounded-[28px] border border-slate-200 dark:border-slate-850 p-6 shadow-xl space-y-5">
                    <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                      <Sparkles className="w-5 h-5 text-amber-500 fill-amber-500/20" />
                      <h3 className="font-extrabold text-sm text-slate-850 dark:text-white uppercase tracking-wider">
                        Thông số & Giá gói Premium
                      </h3>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">
                          Giá gói Premium (VND/Tháng)
                        </label>
                        <input
                          type="number"
                          value={premiumPriceInput}
                          onChange={(e) => setPremiumPriceInput(Number(e.target.value))}
                          placeholder="VD: 49000"
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3 text-sm font-semibold focus:outline-none focus:border-amber-500 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">
                          Tên ngân hàng nhận tiền
                        </label>
                        <input
                          type="text"
                          value={premiumBankNameInput}
                          onChange={(e) => setPremiumBankNameInput(e.target.value)}
                          placeholder="VD: MB Bank"
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3 text-sm font-semibold focus:outline-none focus:border-amber-500 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">
                          Số tài khoản thụ hưởng
                        </label>
                        <input
                          type="text"
                          value={premiumAccountNoInput}
                          onChange={(e) => setPremiumAccountNoInput(e.target.value)}
                          placeholder="VD: 0012512049999"
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3 text-sm font-semibold focus:outline-none focus:border-amber-500 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">
                          Tên chủ tài khoản (Không dấu)
                        </label>
                        <input
                          type="text"
                          value={premiumAccountNameInput}
                          onChange={(e) => setPremiumAccountNameInput(e.target.value.toUpperCase())}
                          placeholder="VD: DOAN NHUT PHAT"
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3 text-sm font-semibold focus:outline-none focus:border-amber-500 dark:text-white"
                        />
                      </div>



                      <button
                        onClick={handleSavePremiumConfig}
                        className="w-full bg-slate-900 dark:bg-amber-500 hover:bg-slate-850 dark:hover:bg-amber-600 text-white dark:text-slate-950 font-black py-3.5 px-6 rounded-2xl transition-all cursor-pointer text-sm shadow-md active:scale-95"
                      >
                        LƯU CẤU HÌNH HỆ THỐNG
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right panel: Teacher Account List & Premium Assignee Controls */}
                <div className="lg:col-span-7 space-y-6">
                  <div className="bg-white dark:bg-slate-900 rounded-[28px] border border-slate-200 dark:border-slate-850 p-6 shadow-xl space-y-5">
                    <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                      <div className="flex items-center gap-2">
                        <Users className="w-5 h-5 text-indigo-500" />
                        <h3 className="font-extrabold text-sm text-slate-850 dark:text-white uppercase tracking-wider">
                          Phân quyền Premium Giáo viên
                        </h3>
                      </div>
                      
                      <div className="relative w-full xs:w-48 shrink-0">
                        <Search className="w-3.5 h-3.5 text-slate-450 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="Tìm nhanh giáo viên..."
                          value={premiumTeacherSearch}
                          onChange={(e) => setPremiumTeacherSearch(e.target.value)}
                          className="w-full bg-slate-100 dark:bg-slate-955 border border-slate-150 dark:border-slate-850 rounded-xl pl-8.5 pr-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-350 outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>

                    <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[480px] overflow-y-auto pr-2 space-y-1">
                      {users
                        .filter(u => u.role === 'teacher' && u.username !== 'admin' && u.username !== 'admin@phieuhoctap.com')
                        .filter(u => {
                          if (!premiumTeacherSearch) return true;
                          const query = premiumTeacherSearch.toLowerCase();
                          return u.name.toLowerCase().includes(query) || (u.username && u.username.toLowerCase().includes(query));
                        })
                        .map((teacher) => {
                          const isPremium = !!teacher.isPremiumActive;
                          return (
                            <div key={teacher.id} className="flex items-center justify-between py-3.5 gap-4">
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="font-bold text-slate-850 dark:text-slate-150 text-sm truncate">{teacher.name}</span>
                                  {isPremium ? (
                                    <span className="shrink-0 px-2 py-0.5 bg-amber-500/10 dark:bg-amber-500/10 border border-amber-500/30 rounded-full text-[9px] font-black uppercase text-amber-500 animate-pulse">
                                      PREMIUM
                                    </span>
                                  ) : (
                                    <span className="shrink-0 px-2 py-0.5 bg-slate-100 dark:bg-slate-800/80 rounded-full text-[9px] font-semibold text-slate-400 dark:text-slate-500">
                                      CƠ BẢN
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 flex items-center gap-1.5 font-medium">
                                  <span className="bg-slate-100 dark:bg-slate-955 px-1.5 py-0.5 rounded tracking-wide font-semibold text-[9px] dark:text-slate-350">{teacher.username}</span>
                                  <span>• Lớp: {teacher.className || 'Chưa gán'}</span>
                                </div>
                              </div>

                              <button
                                onClick={() => handleTogglePremium(teacher)}
                                className={`px-4 py-2 rounded-xl text-xs font-black transition-all active:scale-[0.97] cursor-pointer border ${
                                  isPremium
                                    ? 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-600 dark:bg-rose-955/20 dark:hover:bg-rose-955/40 dark:border-rose-900/40 dark:text-rose-400'
                                    : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-600 dark:bg-emerald-955/20 dark:hover:bg-emerald-955/40 dark:border-emerald-900/40 dark:text-emerald-400'
                                }`}
                              >
                                {isPremium ? 'Hủy Quyền' : 'Cấp Premium'}
                              </button>
                            </div>
                          );
                        })}
                      {users.filter(u => u.role === 'teacher' && u.username !== 'admin' && u.username !== 'admin@phieuhoctap.com').length === 0 && (
                        <p className="text-center text-xs text-slate-400 py-6">Chưa có tài khoản giáo viên nào trong danh sách.</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'premium_approvals' && (
            <motion.div
              key="premium_approvals"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-6xl mx-auto space-y-8 animate-none"
            >
              {/* Header block */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-2">
                    Duyệt Yêu Cầu <span className="text-indigo-650 dark:text-indigo-400">Premium Upgrade</span>
                  </h2>
                  <p className="text-slate-500 dark:text-slate-400 font-medium">
                    Hãy rà soát kỹ hóa đơn chuyển khoản nâng cấp Premium của giáo viên và phê duyệt / từ chối thủ công.
                  </p>
                </div>
                
                {/* Stats recap badges */}
                <div className="flex gap-3 flex-wrap">
                  <div className="px-4 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs font-bold text-slate-650 dark:text-slate-350">
                    Chờ duyệt: <span className="text-yellow-500 font-black">{(premiumRequests || []).filter(r => r.status === 'pending').length}</span>
                  </div>
                  <div className="px-4 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs font-bold text-slate-650 dark:text-slate-350">
                    Đã duyệt: <span className="text-emerald-500 font-black">{(premiumRequests || []).filter(r => r.status === 'approved').length}</span>
                  </div>
                </div>
              </div>

              {/* Filtering Controls */}
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/40 pb-4 flex-wrap">
                {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => {
                  let label = "Tất cả";
                  if (status === 'pending') { label = "Chờ duyệt"; }
                  if (status === 'approved') { label = "Đã duyệt"; }
                  if (status === 'rejected') { label = "Bị từ chối"; }

                  const isActive = approvalFilter === status;

                  return (
                    <button
                      key={status}
                      onClick={() => setApprovalFilter(status)}
                      className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                        isActive
                          ? 'bg-indigo-505 text-white shadow-md'
                          : 'bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-855 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {label} ({(premiumRequests || []).filter(r => status === 'all' ? true : r.status === status).length})
                    </button>
                  );
                })}
              </div>

              {/* Grid of upgrade requests */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {(premiumRequests || [])
                  .filter(r => approvalFilter === 'all' ? true : r.status === approvalFilter)
                  .map((req) => {
                    const reqDate = new Date(req.dateCreated);
                    const isPending = req.status === 'pending';
                    const isApproved = req.status === 'approved';

                    return (
                      <div
                        key={req.id}
                        className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-850 p-5 shadow-xl flex flex-col justify-between space-y-4 hover:shadow-2xl transition-all"
                      >
                        {/* Request Header */}
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-extrabold text-sm text-slate-850 dark:text-white leading-tight">
                              {req.userName}
                            </h4>
                            <span className="text-[11px] text-indigo-500 dark:text-indigo-400 font-mono font-bold">
                              @{req.userUsername}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${
                              isPending 
                                ? 'bg-amber-100 dark:bg-amber-955/40 text-amber-600 dark:text-amber-400 animate-pulse' 
                                : isApproved 
                                  ? 'bg-emerald-100 dark:bg-emerald-955/40 text-emerald-600 dark:text-emerald-400' 
                                  : 'bg-rose-100 dark:bg-rose-955/40 text-rose-600 dark:text-rose-450'
                            }`}>
                              {isPending ? 'Chờ duyệt' : isApproved ? 'Đã duyệt' : 'Từ chối'}
                            </span>

                            {confirmDeleteId === req.id ? (
                              <div className="flex items-center gap-1 animate-in fade-in zoom-in-95 duration-150">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    cancelPremiumRequest(req.id);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="px-2 py-1 text-[10px] font-black text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-all cursor-pointer shadow-sm active:scale-95"
                                >
                                  Xoá!
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setConfirmDeleteId(null);
                                  }}
                                  className="px-2 py-1 text-[10px] font-black text-slate-500 hover:text-slate-700 bg-slate-100 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-750 dark:hover:text-slate-200 rounded-lg transition-all cursor-pointer active:scale-95"
                                >
                                  Hủy
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmDeleteId(req.id);
                                }}
                                className="p-1 px-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-955/30 rounded-lg transition-all cursor-pointer flex items-center justify-center active:scale-95"
                                title="Xóa đơn đăng ký"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Bill Image Box */}
                        <div 
                          onClick={() => setZoomedReceipt(req.receiptImage)}
                          className="relative aspect-[3/4] bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden cursor-zoom-in group shadow-inner"
                        >
                          <img
                            src={req.receiptImage}
                            alt="Bill chuyển khoản"
                            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <span className="bg-slate-900/90 text-white text-[10px] font-black px-3 py-1.5 rounded-xl uppercase tracking-widest border border-slate-800">
                              Xem biên lai chuyển tiền
                            </span>
                          </div>
                        </div>

                        {/* Details */}
                        <div className="text-[11px] space-y-1.5 p-3 bg-slate-50 dark:bg-slate-955 rounded-2xl border border-slate-100 dark:border-slate-800/40">
                          <div className="flex justify-between text-slate-500 font-bold">
                            <span>Mã yêu cầu:</span>
                            <span className="font-mono text-slate-700 dark:text-slate-350">{req.id}</span>
                          </div>
                          <div className="flex justify-between text-slate-500 font-bold">
                            <span>Gửi lúc:</span>
                            <span className="text-slate-700 dark:text-slate-300">
                              {reqDate.toLocaleTimeString('vi-VN')} - {reqDate.toLocaleDateString('vi-VN')}
                            </span>
                          </div>
                          {req.dateUpdated && (
                            <div className="flex justify-between text-slate-500 font-bold">
                              <span>Xử lý lúc:</span>
                              <span className="text-slate-700 dark:text-slate-350">
                                {new Date(req.dateUpdated).toLocaleTimeString('vi-VN')} - {new Date(req.dateUpdated).toLocaleDateString('vi-VN')}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Actions block */}
                        {isPending && (
                          <div className="grid grid-cols-2 gap-3 pt-1">
                            <button
                              onClick={() => {
                                rejectPremiumRequest(req.id);
                              }}
                              className="py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-955/20 dark:hover:bg-rose-955/40 dark:text-rose-400 text-xs font-black uppercase rounded-2xl border border-rose-200 dark:border-rose-900/30 cursor-pointer text-center select-none"
                            >
                              Từ chối
                            </button>
                            
                            <button
                              onClick={() => {
                                approvePremiumRequest(req.id);
                              }}
                              className="py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase rounded-2xl shadow-md cursor-pointer text-center select-none"
                            >
                              Phê Duyệt
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}

                {/* Empty State */}
                {(premiumRequests || []).filter(r => approvalFilter === 'all' ? true : r.status === approvalFilter).length === 0 && (
                  <div className="col-span-full py-12 text-center text-slate-400 dark:text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl bg-slate-50/40 dark:bg-slate-900/10">
                    <CheckCircle className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-2.5" />
                    <p className="text-xs font-bold uppercase tracking-wider">Không có yêu cầu nâng cấp nào trong bộ lọc này</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

        </AnimatePresence>

        {/* Footer */}
        <footer className="mt-12 py-6 text-center text-xs text-slate-400 dark:text-slate-500 font-medium tracking-wide">
          © 2026 Phiếu Học Tập. All rights reserved.
        </footer>
      </div>
      
      {/* Zoomed Receipt Overlay Modal */}
      <AnimatePresence>
        {zoomedReceipt && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4 animate-none"
          >
            <button
              onClick={() => setZoomedReceipt(null)}
              className="absolute top-6 right-6 p-3 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white rounded-full border border-slate-800 transition-all cursor-pointer z-50"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="max-w-4xl max-h-[85vh] w-full flex items-center justify-center p-2">
              <img
                src={zoomedReceipt}
                alt="Zoomed Receipt"
                className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl border border-slate-850"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      <AdminUserModal 
        isOpen={isUserModalOpen} 
        onClose={() => setIsUserModalOpen(false)} 
        userId={selectedUserId} 
      />

      <StudentModal
        isOpen={isStudentModalOpen}
        onClose={() => {
          setIsStudentModalOpen(false);
          setSelectedStudentId(undefined);
        }}
        studentId={selectedStudentId}
      />
    </div>
  );
}
