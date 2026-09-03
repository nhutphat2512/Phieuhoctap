import React, { useState, useEffect, useMemo } from 'react';
import { useStore, BannedEntry, User } from '../../store';
import { 
  Ban, ShieldAlert, AlertTriangle, Search, Filter, Plus, RefreshCw, 
  Trash2, Clock, CheckCircle2, XCircle, Copy, Check, Users, Mail, 
  Globe, Shield, Eye, Calendar, UserX, AlertCircle, Info, ChevronRight, X
} from 'lucide-react';

const PRESET_REASONS = [
  'Spam / Đăng nội dung rác hoặc quảng cáo hàng loạt',
  'Vi phạm bản quyền đề thi, ngân hàng câu hỏi & tài liệu',
  'Gian lận thanh toán / Khiếu nại nạp tiền giả mạo',
  'Đăng nhập trái phép / Tấn công dò mật khẩu (Brute-force)',
  'Lạm dụng chia sẻ tài khoản giáo viên trái phép cho nhiều người',
  'Có hành vi quấy rối hoặc ngôn từ thù địch trong hệ thống',
  'Nghi vấn tài khoản bị xâm nhập hoặc lộ lọt thông tin'
];

interface BanAccountManagerProps {
  onNavigateToUser?: (username: string) => void;
}

export const BanAccountManager: React.FC<BanAccountManagerProps> = ({ onNavigateToUser }) => {
  const { bannedList, banAccount, unbanAccount, fetchBannedList, users, currentUser } = useStore();

  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'username' | 'email' | 'ip'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'expired' | 'revoked'>('all');
  
  // Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [targetType, setTargetType] = useState<'username' | 'email' | 'ip'>('username');
  const [targetValue, setTargetValue] = useState('');
  const [duration, setDuration] = useState<'permanent' | '1d' | '3d' | '7d' | '30d' | '90d'>('permanent');
  const [reason, setReason] = useState(PRESET_REASONS[0]);
  const [customReason, setCustomReason] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Auto-fetch banned list on mount
  useEffect(() => {
    fetchBannedList().catch(() => {});
  }, [fetchBannedList]);

  // Current time ticker for live countdowns
  const [nowTime, setNowTime] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNowTime(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  // Sync selected user to target value
  const handleSelectUser = (userId: string) => {
    setSelectedUserId(userId);
    const u = users.find(user => user.id === userId);
    if (u) {
      if (targetType === 'username') {
        setTargetValue(u.username || '');
      } else if (targetType === 'email') {
        setTargetValue(u.email || u.username || '');
      }
    }
  };

  // Helper to determine real entry status
  const getEntryStatus = (item: BannedEntry): 'active' | 'expired' | 'revoked' => {
    if (item.status === 'revoked') return 'revoked';
    if (item.expiresAt) {
      const expTime = new Date(item.expiresAt).getTime();
      if (!isNaN(expTime) && expTime <= nowTime) {
        return 'expired';
      }
    }
    return 'active';
  };

  // Stats calculation
  const stats = useMemo(() => {
    const list = bannedList || [];
    let active = 0;
    let expired = 0;
    let revoked = 0;
    let permanent = 0;
    let temporary = 0;
    let usernames = 0;
    let emails = 0;
    let ips = 0;

    for (const b of list) {
      const status = getEntryStatus(b);
      if (status === 'active') active++;
      else if (status === 'expired') expired++;
      else if (status === 'revoked') revoked++;

      if (!b.expiresAt || b.duration === 'permanent') permanent++;
      else temporary++;

      if (b.type === 'username') usernames++;
      else if (b.type === 'email') emails++;
      else if (b.type === 'ip') ips++;
    }

    return {
      total: list.length,
      active,
      expired,
      revoked,
      permanent,
      temporary,
      usernames,
      emails,
      ips
    };
  }, [bannedList, nowTime]);

  // Filtered entries
  const filteredList = useMemo(() => {
    return (bannedList || []).filter(item => {
      // Type filter
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;

      // Status filter
      const status = getEntryStatus(item);
      if (statusFilter !== 'all' && status !== statusFilter) return false;

      // Search term
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase().trim();
        const valMatch = (item.value || '').toLowerCase().includes(q);
        const reasonMatch = (item.reason || '').toLowerCase().includes(q);
        const bannerMatch = (item.bannedBy || '').toLowerCase().includes(q);
        if (!valMatch && !reasonMatch && !bannerMatch) return false;
      }

      return true;
    });
  }, [bannedList, typeFilter, statusFilter, searchTerm, nowTime]);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await fetchBannedList();
    } finally {
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  const handleSubmitBan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetValue.trim()) {
      alert('Vui lòng nhập mục tiêu cần cấm (Tên tài khoản, Email, hoặc IP)!');
      return;
    }

    const finalReason = customReason.trim() ? customReason.trim() : reason;
    setIsSubmitting(true);

    try {
      await banAccount({
        type: targetType,
        value: targetValue.trim().toLowerCase(),
        reason: finalReason,
        duration: duration,
        bannedBy: currentUser?.name || currentUser?.username || 'Super Admin'
      });

      alert(`Đã ban hành lệnh cấm thành công đối với [${targetType.toUpperCase()}]: ${targetValue.trim()}!`);
      setIsCreateModalOpen(false);
      setTargetValue('');
      setCustomReason('');
      setSelectedUserId('');
    } catch (err: any) {
      alert(`Lỗi khi tạo lệnh cấm: ${err.message || 'Không xác định'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUnban = async (item: BannedEntry) => {
    const isConfirm = window.confirm(`Bạn có chắc chắn muốn HỦY LỆNH CẤM và MỞ KHÓA cho ${item.type.toUpperCase()}: "${item.value}" không?`);
    if (!isConfirm) return;

    try {
      await unbanAccount(item.id);
      alert(`Đã gỡ bỏ lệnh cấm và mở lại quyền truy cập cho ${item.value}!`);
    } catch (err: any) {
      alert(`Lỗi khi gỡ cấm: ${err.message}`);
    }
  };

  // Helper formatting countdown string
  const formatCountdown = (expiresAt?: string | null) => {
    if (!expiresAt) return 'Vĩnh viễn';
    const exp = new Date(expiresAt).getTime();
    if (isNaN(exp)) return 'Không xác định';

    const diff = exp - nowTime;
    if (diff <= 0) return 'Đã hết hạn';

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (days > 0) {
      return `Còn ${days} ngày ${hours} giờ`;
    }
    if (hours > 0) {
      return `Còn ${hours} giờ ${mins} phút`;
    }
    return `Còn ${mins} phút`;
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Banner & Title */}
      <div className="bg-gradient-to-r from-rose-900/90 via-red-900/80 to-slate-900 rounded-3xl p-6 sm:p-8 text-white border border-rose-700/50 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-full text-xs font-black uppercase tracking-widest flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-rose-400" /> Hệ Thống Kiểm Soát & Xử Phạt
              </span>
              <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full text-[10px] font-extrabold uppercase">
                Đồng bộ Firestore 24/7
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2.5">
              <Ban className="w-7 h-7 text-rose-400" /> Quản Lý Lệnh Cấm & Chặn Truy Cập
            </h2>
            <p className="text-xs sm:text-sm text-rose-100/80 max-w-2xl leading-relaxed">
              Khóa tức thì tên đăng nhập, địa chỉ Email/Gmail hoặc dải IP vi phạm chính sách hệ thống. Hỗ trợ cấm vĩnh viễn hoặc theo thời hạn với đồng hồ đếm ngược tự động mở khóa.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs flex items-center gap-2 transition-all cursor-pointer backdrop-blur-sm"
              title="Đồng bộ lại từ Cloud"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-rose-300' : ''}`} />
              <span className="hidden sm:inline">Làm mới</span>
            </button>

            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-rose-600/30 transition-all active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Thêm Lệnh Cấm Mới
            </button>
          </div>
        </div>
      </div>

      {/* Stats Counter Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-extrabold uppercase">Tổng Lệnh Cấm</span>
            <Ban className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-2">{stats.total}</div>
          <span className="text-[10px] text-slate-400">Toàn bộ hồ sơ xử phạt</span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-rose-200 dark:border-rose-900/40 shadow-xs">
          <div className="flex items-center justify-between text-rose-500">
            <span className="text-[11px] font-extrabold uppercase">Đang Hiệu Lực</span>
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
          </div>
          <div className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-2">{stats.active}</div>
          <span className="text-[10px] text-rose-500/80 font-bold">Đang bị chặn đăng nhập</span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-extrabold uppercase">Cấm Vĩnh Viễn</span>
            <ShieldAlert className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-2">{stats.permanent}</div>
          <span className="text-[10px] text-slate-400">Không có hạn chót</span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-extrabold uppercase">Có Thời Hạn</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-2">{stats.temporary}</div>
          <span className="text-[10px] text-slate-400">Đang đếm ngược</span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-extrabold uppercase">Phân Loại Cấm</span>
            <Filter className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mt-2 space-y-0.5">
            <div>👤 User: <span className="font-black text-indigo-500">{stats.usernames}</span></div>
            <div>📧 Mail: <span className="font-black text-emerald-500">{stats.emails}</span></div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-extrabold uppercase">Tường Lửa IP</span>
            <Globe className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="text-2xl font-black text-cyan-600 dark:text-cyan-400 mt-2">{stats.ips}</div>
          <span className="text-[10px] text-slate-400">Địa chỉ IP bị chặn</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4 shadow-xs">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm kiếm theo username, email, địa chỉ IP, lý do xử phạt..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs"
              >
                ✕
              </button>
            )}
          </div>

          {/* Type Filter Buttons */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-950 rounded-2xl border border-slate-200/60 dark:border-slate-800/60">
            <span className="text-[10px] font-black uppercase text-slate-400 px-2">Loại:</span>
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'username', label: '👤 Tài khoản' },
              { id: 'email', label: '📧 Gmail/Email' },
              { id: 'ip', label: '🌐 IP' },
            ].map(f => (
              <button
                key={f.id}
                onClick={() => setTypeFilter(f.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  typeFilter === f.id
                    ? 'bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Status Filter Buttons */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-950 rounded-2xl border border-slate-200/60 dark:border-slate-800/60">
            <span className="text-[10px] font-black uppercase text-slate-400 px-2">Trạng thái:</span>
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'active', label: '🔴 Đang hiệu lực' },
              { id: 'expired', label: '⚪ Hết hạn' },
              { id: 'revoked', label: '🟢 Đã gỡ' },
            ].map(f => (
              <button
                key={f.id}
                onClick={() => setStatusFilter(f.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === f.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Table List */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
              Danh Sách Lệnh Cấm ({filteredList.length})
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              Đồng bộ hệ thống
            </span>
          </div>
          <span className="text-xs text-slate-400">
            Tự động chặn tức thì ở cấp độ ứng dụng & cơ sở dữ liệu
          </span>
        </div>

        {filteredList.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-950/40 rounded-full flex items-center justify-center mx-auto text-emerald-500">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h4 className="text-base font-extrabold text-slate-700 dark:text-slate-300">
              Không có lệnh cấm nào phù hợp
            </h4>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {searchTerm || typeFilter !== 'all' || statusFilter !== 'all'
                ? 'Thử thay đổi bộ lọc tìm kiếm hoặc từ khóa tra cứu bên trên.'
                : 'Hệ thống hiện tại hoàn toàn sạch, chưa có tài khoản hoặc IP nào bị cấm.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-black uppercase tracking-wider text-slate-400 bg-slate-50/50 dark:bg-slate-955">
                  <th className="py-3.5 px-4">Loại cấm</th>
                  <th className="py-3.5 px-4">Mục tiêu cấm</th>
                  <th className="py-3.5 px-4">Lý do xử phạt</th>
                  <th className="py-3.5 px-4">Thời hạn & Đếm ngược</th>
                  <th className="py-3.5 px-4">Người ban & Ngày tạo</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
                {filteredList.map((item) => {
                  const status = getEntryStatus(item);
                  const isCopied = copiedId === item.id;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-850/40 transition-colors">
                      {/* Loại cấm */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        {item.type === 'username' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-200/50 dark:border-indigo-800/50">
                            <Users className="w-3 h-3" /> Tài khoản
                          </span>
                        )}
                        {item.type === 'email' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800/50">
                            <Mail className="w-3 h-3" /> Email/Gmail
                          </span>
                        )}
                        {item.type === 'ip' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase bg-cyan-50 dark:bg-cyan-950/50 text-cyan-600 dark:text-cyan-400 border border-cyan-200/50 dark:border-cyan-800/50">
                            <Globe className="w-3 h-3" /> Địa chỉ IP
                          </span>
                        )}
                      </td>

                      {/* Mục tiêu cấm */}
                      <td className="py-4 px-4 font-mono font-black text-slate-900 dark:text-white">
                        <div className="flex items-center gap-2">
                          <span className="select-all text-sm">{item.value}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(item.value, item.id)}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-1"
                            title="Sao chép"
                          >
                            {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>

                      {/* Lý do */}
                      <td className="py-4 px-4 max-w-xs sm:max-w-sm">
                        <div className="font-semibold text-slate-700 dark:text-slate-300 leading-snug">
                          {item.reason}
                        </div>
                      </td>

                      {/* Thời hạn & Đếm ngược */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        {!item.expiresAt || item.duration === 'permanent' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black uppercase bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800/50">
                            ♾️ Vĩnh viễn
                          </span>
                        ) : (
                          <div className="space-y-0.5">
                            <div className={`font-black text-[11px] flex items-center gap-1 ${
                              status === 'expired' ? 'text-slate-400' : 'text-amber-600 dark:text-amber-400'
                            }`}>
                              <Clock className="w-3 h-3" /> {formatCountdown(item.expiresAt)}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              Hết hạn: {new Date(item.expiresAt).toLocaleDateString('vi-VN')}
                            </div>
                          </div>
                        )}
                      </td>

                      {/* Người ban & Ngày ban */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="font-bold text-slate-800 dark:text-slate-200">
                          {item.bannedBy || 'Quản trị viên'}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {new Date(item.bannedAt).toLocaleString('vi-VN')}
                        </div>
                      </td>

                      {/* Trạng thái */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        {status === 'active' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" /> Đang bị cấm
                          </span>
                        )}
                        {status === 'expired' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">
                            Đã hết hạn
                          </span>
                        )}
                        {status === 'revoked' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
                            Đã gỡ bỏ
                          </span>
                        )}
                      </td>

                      {/* Thao tác */}
                      <td className="py-4 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          {status === 'active' ? (
                            <button
                              type="button"
                              onClick={() => handleUnban(item)}
                              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-emerald-50 dark:bg-slate-800 dark:hover:bg-emerald-955/30 text-slate-700 hover:text-emerald-600 dark:text-slate-300 dark:hover:text-emerald-400 border border-slate-200 dark:border-slate-700 hover:border-emerald-300 font-bold text-[11px] transition-all cursor-pointer flex items-center gap-1"
                              title="Hủy lệnh cấm và mở lại quyền truy cập"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                              <span>Gỡ lệnh cấm</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleUnban(item)}
                              className="px-2.5 py-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-955/20 text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1"
                              title="Xóa hồ sơ cấm này"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Xóa lưu trữ</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE BAN MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-gradient-to-r from-rose-600 to-red-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center backdrop-blur-md">
                  <Ban className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-black tracking-wide">Ban Hành Lệnh Cấm Mới</h3>
                  <p className="text-xs text-rose-100">Chặn quyền đăng nhập và kết nối vào toàn bộ hệ thống</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all cursor-pointer text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmitBan} className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
              {/* Target Type Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  1. Loại đối tượng cần cấm:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'username', label: 'Tài khoản', desc: 'Username', icon: Users },
                    { id: 'email', label: 'Email / Gmail', desc: 'Địa chỉ thư', icon: Mail },
                    { id: 'ip', label: 'Địa chỉ IP', desc: 'IPv4 / IPv6', icon: Globe },
                  ].map(t => {
                    const Icon = t.icon;
                    const isSelected = targetType === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setTargetType(t.id as any);
                          setTargetValue('');
                          setSelectedUserId('');
                        }}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'bg-rose-50 dark:bg-rose-955/30 border-rose-500 text-rose-700 dark:text-rose-400 ring-2 ring-rose-500/20'
                            : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                        }`}
                      >
                        <Icon className="w-5 h-5 mb-1 text-rose-500" />
                        <span className="font-extrabold text-xs">{t.label}</span>
                        <span className="text-[10px] text-slate-400">{t.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Pick User from System (if username or email) */}
              {targetType !== 'ip' && (
                <div className="space-y-1 bg-slate-50 dark:bg-slate-950/60 p-3 rounded-2xl border border-slate-200/70 dark:border-slate-800/70">
                  <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center justify-between">
                    <span>Chọn nhanh từ danh sách người dùng hệ thống:</span>
                    <span className="text-[10px] text-indigo-500 font-extrabold">{users.length} tài khoản</span>
                  </label>
                  <select
                    value={selectedUserId}
                    onChange={(e) => handleSelectUser(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-white"
                  >
                    <option value="">-- Hoặc nhập thủ công bên dưới --</option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.username}) {u.email ? `• ${u.email}` : ''} [{u.role.toUpperCase()}]
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Target Value Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  2. Nhập thông tin đối tượng:
                </label>
                <input
                  type="text"
                  required
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  placeholder={
                    targetType === 'username'
                      ? 'Nhập tên đăng nhập (ví dụ: nguyenvana, gv_toan12)'
                      : targetType === 'email'
                      ? 'Nhập địa chỉ email (ví dụ: baduser@gmail.com)'
                      : 'Nhập địa chỉ IP (ví dụ: 113.161.45.12)'
                  }
                  className="w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono font-bold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
                />
              </div>

              {/* Ban Duration Options */}
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  3. Thời hạn cấm truy cập:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'permanent', label: '♾️ Vĩnh Viễn', desc: 'Không hết hạn' },
                    { id: '1d', label: '1 Ngày', desc: '24 giờ' },
                    { id: '3d', label: '3 Ngày', desc: '72 giờ' },
                    { id: '7d', label: '7 Ngày', desc: '1 tuần' },
                    { id: '30d', label: '30 Ngày', desc: '1 tháng' },
                    { id: '90d', label: '90 Ngày', desc: '3 tháng' },
                  ].map(d => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDuration(d.id as any)}
                      className={`py-2 px-3 rounded-xl border text-center transition-all cursor-pointer ${
                        duration === d.id
                          ? 'bg-rose-50 dark:bg-rose-955/30 border-rose-500 text-rose-700 dark:text-rose-400 font-black ring-1 ring-rose-500'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-bold'
                      }`}
                    >
                      <div className="text-xs">{d.label}</div>
                      <div className="text-[9px] text-slate-400">{d.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Reason Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  4. Lý do xử phạt & căn cứ kỷ luật:
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-white"
                >
                  {PRESET_REASONS.map((r, idx) => (
                    <option key={idx} value={r}>{r}</option>
                  ))}
                </select>

                <textarea
                  rows={2}
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  placeholder="Hoặc gõ chi tiết lý do khác cụ thể hơn (tùy chọn)..."
                  className="w-full mt-1.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                />
              </div>

              {/* Submit & Cancel Buttons */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 font-bold text-xs transition-all cursor-pointer"
                >
                  Hủy Bỏ
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-rose-600/30 transition-all active:scale-95 cursor-pointer flex items-center gap-2"
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Đang xử lý...
                    </span>
                  ) : (
                    <span>Xác Nhận Ban Hành Lệnh Cấm</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BanAccountManager;
