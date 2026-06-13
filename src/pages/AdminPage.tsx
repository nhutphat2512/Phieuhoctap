import React, { useState } from 'react';
import { useStore, Student, User } from '../store';
import { 
  Users, LogOut, Database, UserPlus, CreditCard, ShieldCheck, 
  Activity, Sun, Moon, Menu, X, Search, Filter, GraduationCap, 
  FileText, CheckCircle, AlertCircle, Edit, Trash2, Coins, TrendingUp,
  Plus
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';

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
    resetData, // 🚀 LÔI HÀM RESET DATA CHÍNH CHỦ TỪ STORE RA
    theme,
    toggleTheme,
    updateStudent,
    deleteStudent,
    updateCertificateStatus,
    deleteCertificate
  } = useStore();
  
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'stats' | 'users' | 'students' | 'receipts'>('stats');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  const [selectedUserId, setSelectedUserId] = useState<string | undefined>(undefined);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);
  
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
  ] as const;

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
        className={`fixed md:sticky top-0 bottom-0 left-0 w-72 bg-white/90 dark:bg-slate-900/90 backdrop-blur-3xl border-r border-slate-200 dark:border-slate-800 flex flex-col z-50 md:z-10 shadow-2xl md:shadow-none transition-transform duration-300 h-screen flex-shrink-0 ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="p-6 sm:p-8 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-4 sm:gap-6">
             <div className="relative group shrink-0">
               <div className="absolute inset-1.5 bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-300 rounded-full blur-2xl opacity-100 animate-pulse"></div>
               <div className="absolute -inset-2 bg-gradient-to-r from-emerald-300/40 via-sky-200/55 to-indigo-200/25 rounded-full blur-xl opacity-80"></div>
               <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center z-10 hover:scale-105 transition-transform duration-300">
                 <img 
                   src={`/logo.png?v=${Date.now()}`} 
                   alt="Logo" 
                   className="w-full h-full object-contain" 
                   style={{ filter: "url(#remove-white)" }} 
                 />
               </div>
             </div>
             <div>
               <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Phiếu Học Tập</h1>
               <p className="text-[11px] text-indigo-500 dark:text-indigo-400 font-bold uppercase tracking-wider">{currentUser.name}</p>
             </div>
          </div>
          <button 
            type="button"
            onClick={() => setIsSidebarOpen(false)}
            className="p-2 -mr-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-950 md:hidden cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-6 space-y-3">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setIsSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl text-sm font-bold transition-all cursor-pointer ${
                activeTab === item.id 
                  ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 translate-x-2' 
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-955 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </button>
          ))}

          <div className="h-px bg-slate-200/60 dark:bg-slate-800/80 my-4" />

          <button
            onClick={() => {
              toggleTheme();
              setIsSidebarOpen(false);
            }}
            type="button"
            className="w-full flex items-center gap-4 px-5 py-4 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-slate-955 rounded-2xl text-sm font-bold transition-all group cursor-pointer"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-5 h-5 text-amber-500 group-hover:rotate-45 transition-transform" />
                <span>Giao diện sáng</span>
              </>
            ) : (
              <>
                <Moon className="w-5 h-5 text-indigo-500 group-hover:-rotate-12 transition-transform" />
                <span>Giao diện tối</span>
              </>
            )}
          </button>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-4 px-5 py-4 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-450 hover:bg-rose-50 dark:hover:bg-rose-955/20 group rounded-2xl text-sm font-bold transition-all border border-transparent hover:border-rose-200 dark:hover:border-rose-900/40 cursor-pointer"
          >
            <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
            Đăng xuất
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
                    className={`px-6 py-3 rounded-2xl font-bold text-sm transition-all shadow-sm border cursor-pointer ${
                       isConfirmingReset ? 'bg-rose-600 text-white border-rose-600 animate-pulse' : 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/40 hover:bg-rose-50 dark:hover:bg-rose-955/20'
                    }`}
                  >
                    {isConfirmingReset ? 'Click lần nữa để xóa tất cả' : '⚠️ Xóa tất cả dữ liệu'}
                  </button>
               </div>
               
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
                        <p className="text-[10px] font-bold text-emerald-600/80 dark:text-emerald-400 uppercase tracking-wider">Đã hoàn thành thu</p>
                        <p className="text-xl font-black text-emerald-600 dark:text-emerald-450 mt-0.5">
                          {certificates.filter(c => c.paymentStatus === 'paid').reduce((sum, c) => sum + (c.totalFee || 0), 0).toLocaleString('vi-VN')} đ
                        </p>
                      </div>
                    </div>

                    <div className="bg-rose-50/40 dark:bg-rose-955/10 p-6 border border-rose-100/50 dark:border-rose-900/20 rounded-3xl flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-rose-100/80 dark:bg-rose-950 text-rose-600 dark:text-rose-450 flex items-center justify-center shrink-0">
                        <AlertCircle className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-rose-650/80 dark:text-rose-400 uppercase tracking-wider">Chưa hoàn thành thu (Còn nợ)</p>
                        <p className="text-xl font-black text-rose-650 dark:text-rose-450 mt-0.5">
                          {certificates.filter(c => c.paymentStatus === 'unpaid').reduce((sum, c) => sum + (c.totalFee || 0), 0).toLocaleString('vi-VN')} đ
                        </p>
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

        </AnimatePresence>

        {/* Footer */}
        <footer className="mt-12 py-6 text-center text-xs text-slate-400 dark:text-slate-500 font-medium tracking-wide">
          © 2026 Phiếu Học Tập. All rights reserved.
        </footer>
      </div>
      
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
