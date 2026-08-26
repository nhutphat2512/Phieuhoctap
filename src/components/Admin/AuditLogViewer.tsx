import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  Search,
  Filter,
  Download,
  FileJson,
  RefreshCw,
  Clock,
  User,
  Laptop,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Database,
  ExternalLink,
  ChevronRight,
  Eye,
  SlidersHorizontal,
  Plus,
  Terminal,
  Activity,
  Layers,
  Sparkles,
  Copy,
  Info,
  Calendar,
  Key,
  Trash2
} from 'lucide-react';
import { AuditLogEntry, AuditLogCategory, AuditLogSeverity, AuditLogStatus } from '../../types/auditLog';
import { auditLogService } from '../../services/auditLogService';
import { useStore } from '../../store';

interface AuditLogViewerProps {
  currentAdmin?: {
    id?: string;
    name?: string;
    email?: string;
    role?: string;
  };
  onLogActionCreated?: (entry: AuditLogEntry) => void;
}

export const AuditLogViewer: React.FC<AuditLogViewerProps> = ({ currentAdmin, onLogActionCreated }) => {
  const { currentUser } = useStore();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLiveActive, setIsLiveActive] = useState<boolean>(true);
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);
  const [isTestModalOpen, setIsTestModalOpen] = useState<boolean>(false);

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | AuditLogCategory>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | AuditLogSeverity>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AuditLogStatus>('all');
  const [dateRangeFilter, setDateRangeFilter] = useState<'all' | 'today' | '7days' | '30days'>('all');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);

  // Test Event Form State
  const [testActionName, setTestActionName] = useState('EMERGENCY_LOCKDOWN_TRIGGERED');
  const [testCategory, setTestCategory] = useState<AuditLogCategory>('security');
  const [testSeverity, setTestSeverity] = useState<AuditLogSeverity>('critical');
  const [testDetails, setTestDetails] = useState('Super Admin đã kích hoạt chế độ phong tỏa an ninh khẩn cấp cho phòng thi');
  const [testTargetResource, setTestTargetResource] = useState('exam_shield/room_101');
  const [isInjecting, setIsInjecting] = useState(false);

  // Real-time Firestore Subscription
  useEffect(() => {
    setIsLoading(true);
    const unsubscribe = auditLogService.subscribeToRealtimeLogs((realtimeLogs) => {
      setLogs(realtimeLogs);
      setIsLoading(false);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Filtered & Sorted Logs
  const filteredLogs = useMemo(() => {
    const now = Date.now();
    return logs.filter((log) => {
      // Category filter
      if (categoryFilter !== 'all' && log.category !== categoryFilter) {
        return false;
      }
      // Severity filter
      if (severityFilter !== 'all' && log.severity !== severityFilter) {
        return false;
      }
      // Status filter
      if (statusFilter !== 'all' && log.status !== statusFilter) {
        return false;
      }
      // Date Range filter
      if (dateRangeFilter === 'today') {
        const oneDayAgo = now - 24 * 60 * 60 * 1000;
        if (log.timestamp < oneDayAgo) return false;
      } else if (dateRangeFilter === '7days') {
        const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
        if (log.timestamp < sevenDaysAgo) return false;
      } else if (dateRangeFilter === '30days') {
        const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
        if (log.timestamp < thirtyDaysAgo) return false;
      }
      // Search Query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesAction = log.action.toLowerCase().includes(q);
        const matchesDetails = log.details.toLowerCase().includes(q);
        const matchesAdmin = log.adminName.toLowerCase().includes(q) || (log.adminEmail && log.adminEmail.toLowerCase().includes(q));
        const matchesIp = log.ip.toLowerCase().includes(q);
        const matchesTarget = log.targetResource ? log.targetResource.toLowerCase().includes(q) : false;
        if (!matchesAction && !matchesDetails && !matchesAdmin && !matchesIp && !matchesTarget) {
          return false;
        }
      }
      return true;
    });
  }, [logs, categoryFilter, severityFilter, statusFilter, dateRangeFilter, searchQuery]);

  // Paginated Logs
  const paginatedLogs = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredLogs.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredLogs, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage) || 1;

  // Key Metric Calculations
  const metrics = useMemo(() => {
    const total = logs.length;
    const criticalCount = logs.filter((l) => l.severity === 'critical' || l.severity === 'high').length;
    const securityCount = logs.filter((l) => l.category === 'security').length;
    const uniqueAdmins = new Set(logs.map((l) => l.adminName)).size;
    const successRate = total > 0 ? Math.round((logs.filter((l) => l.status === 'success').length / total) * 100) : 100;
    return { total, criticalCount, securityCount, uniqueAdmins, successRate };
  }, [logs]);

  // Handle Injecting Test Event
  const [isClearing, setIsClearing] = useState(false);
  const [clearMessage, setClearMessage] = useState<string | null>(null);

  const handleClearSampleLogs = async () => {
    setIsClearing(true);
    try {
      const count = await auditLogService.clearSampleLogs();
      setClearMessage(`Đã xóa sạch ${count} bản ghi nhật ký mẫu minh họa!`);
      setTimeout(() => setClearMessage(null), 4000);
    } catch (e) {
      console.error(e);
    } finally {
      setIsClearing(false);
    }
  };

  const handleClearAllLogs = async () => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa toàn bộ danh sách nhật ký thao tác không?')) return;
    setIsClearing(true);
    try {
      await auditLogService.clearAllLogs();
      setClearMessage('Đã làm trống toàn bộ nhật ký thao tác!');
      setTimeout(() => setClearMessage(null), 4000);
    } catch (e) {
      console.error(e);
    } finally {
      setIsClearing(false);
    }
  };

  // Handle Injecting Test Event
  const handleInjectTestLog = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsInjecting(true);
    try {
      const entry = await auditLogService.logAction({
        adminId: currentAdmin?.id || currentUser?.id || 'adm_test_01',
        adminName: currentAdmin?.name || currentUser?.name || 'Super Admin',
        adminEmail: currentAdmin?.email || currentUser?.email || 'admin@system.local',
        adminRole: currentAdmin?.role || currentUser?.role || 'Super Admin',
        action: testActionName.toUpperCase(),
        category: testCategory,
        severity: testSeverity,
        details: testDetails,
        targetResource: testTargetResource,
        ip: 'Trình duyệt hiện tại',
        location: 'Việt Nam',
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Web Browser',
        status: 'success',
        metadata: {
          injectedAt: new Date().toISOString(),
          testSource: 'Admin UI Simulator'
        }
      });
      if (onLogActionCreated) {
        onLogActionCreated(entry);
      }
      setIsTestModalOpen(false);
      alert('✅ Đã ghi nhận và đồng bộ sự kiện Audit Log lên Firestore collection "audit_logs" thành công!');
    } catch (err) {
      console.error(err);
      alert('Có lỗi khi lưu Audit Log');
    } finally {
      setIsInjecting(false);
    }
  };

  const getCategoryBadge = (cat: AuditLogCategory) => {
    switch (cat) {
      case 'security':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-955 dark:text-rose-300 dark:border-rose-800">
            <ShieldAlert className="w-3 h-3" /> An Ninh
          </span>
        );
      case 'auth':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-purple-100 text-purple-700 border border-purple-200 dark:bg-purple-955 dark:text-purple-300 dark:border-purple-800">
            <Key className="w-3 h-3" /> Xác Thực
          </span>
        );
      case 'admin':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-indigo-100 text-indigo-700 border border-indigo-200 dark:bg-indigo-955 dark:text-indigo-300 dark:border-indigo-800">
            <User className="w-3 h-3" /> Quản Trị
          </span>
        );
      case 'classroom':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-teal-100 text-teal-700 border border-teal-200 dark:bg-teal-955 dark:text-teal-300 dark:border-teal-800">
            <Layers className="w-3 h-3" /> Lớp & Thi
          </span>
        );
      case 'config':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-amber-100 text-amber-700 border border-amber-200 dark:bg-amber-955 dark:text-amber-300 dark:border-amber-800">
            <SlidersHorizontal className="w-3 h-3" /> Cấu Hình
          </span>
        );
      case 'system':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
            <Terminal className="w-3 h-3" /> Hệ Thống
          </span>
        );
    }
  };

  const getSeverityBadge = (sev: AuditLogSeverity) => {
    switch (sev) {
      case 'critical':
        return (
          <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-rose-600 text-white shadow-xs animate-pulse">
            Khẩn Cấp
          </span>
        );
      case 'high':
        return (
          <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300 border border-orange-300 dark:border-orange-800">
            Mức Cao
          </span>
        );
      case 'medium':
        return (
          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
            Trung Bình
          </span>
        );
      case 'low':
      default:
        return (
          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400">
            Thông Thường
          </span>
        );
    }
  };

  const getStatusBadge = (status: AuditLogStatus) => {
    switch (status) {
      case 'success':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" /> Thành Công
          </span>
        );
      case 'warning':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-600 dark:text-amber-400">
            <AlertTriangle className="w-3.5 h-3.5" /> Cảnh Báo
          </span>
        );
      case 'failed':
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-rose-600 dark:text-rose-400">
            <XCircle className="w-3.5 h-3.5" /> Thất Bại
          </span>
        );
    }
  };

  return (
    <div id="audit-log-viewer" className="space-y-6">
      {/* Header & Cloud Real-time Status */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <Shield className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
              Nhật Ký Thao Tác Quản Trị (Audit Logs)
            </h3>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
              Firestore Collection: <code className="font-mono">audit_logs</code>
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">
            Giám sát thời gian thực mọi thao tác nhạy cảm, thay đổi chính sách bảo mật, cấp quyền và sự cố an ninh trên toàn hệ thống.
          </p>
        </div>

        {/* Real-time sync badge & Action buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              Firestore Realtime Sync
            </span>
          </div>

          <button
            onClick={() => setIsTestModalOpen(true)}
            className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-955 text-indigo-600 dark:text-indigo-300 rounded-xl text-xs font-bold border border-indigo-200 dark:border-indigo-800 flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
          >
            <Plus className="w-3.5 h-3.5" /> Ghi Log Thử Nghiệm
          </button>

          <button
            onClick={() => auditLogService.exportToCSV(filteredLogs)}
            className="px-3.5 py-2 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
            title="Xuất file CSV"
          >
            <Download className="w-3.5 h-3.5 text-indigo-500" /> Xuất CSV
          </button>

          <button
            onClick={() => auditLogService.exportToJSON(filteredLogs)}
            className="px-3.5 py-2 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
            title="Xuất file JSON"
          >
            <FileJson className="w-3.5 h-3.5 text-emerald-500" /> Xuất JSON
          </button>

          <button
            onClick={handleClearSampleLogs}
            disabled={isClearing}
            className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 dark:bg-amber-955 text-amber-700 dark:text-amber-300 rounded-xl text-xs font-bold border border-amber-200 dark:border-amber-800 flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
            title="Xóa sạch các bản ghi nhật ký mô phỏng/mẫu ban đầu"
          >
            <Trash2 className="w-3.5 h-3.5 text-amber-600" /> Xóa Dữ Liệu Mẫu
          </button>

          <button
            onClick={handleClearAllLogs}
            disabled={isClearing}
            className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-955 text-rose-700 dark:text-rose-300 rounded-xl text-xs font-bold border border-rose-200 dark:border-rose-800 flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
            title="Xóa toàn bộ nhật ký"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-600" /> Xóa Tất Cả
          </button>
        </div>
      </div>

      {/* Reassurance Security Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-sky-50 dark:from-emerald-950/40 dark:via-teal-950/40 dark:to-sky-950/40 border border-emerald-200 dark:border-emerald-800/60 shadow-sm flex items-start gap-3.5">
        <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div className="flex-1 text-xs">
          <h4 className="font-black text-emerald-900 dark:text-emerald-200 text-sm flex items-center gap-2">
            Hệ Thống An Toàn & Bảo Mật Tuyệt Đối
          </h4>
          <p className="text-emerald-800 dark:text-emerald-300/90 mt-0.5 leading-relaxed">
            Hệ thống chỉ ghi nhận các hoạt động thực tế phát sinh từ tài khoản và trình duyệt của bạn. Toàn bộ dữ liệu mẫu mô phỏng đã được gỡ bỏ. Bạn có thể sử dụng các nút thao tác phía trên để xóa sạch hoặc quản lý nhật ký bất cứ lúc nào.
          </p>
        </div>
      </div>

      {clearMessage && (
        <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 text-xs font-bold border border-emerald-300 dark:border-emerald-700 flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          {clearMessage}
        </div>
      )}

      {/* KPI Cards Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-850 shadow-md flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Tổng Sự Kiện Đã Ghi
            </span>
            <div className="text-2xl font-black text-slate-900 dark:text-white">{metrics.total}</div>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">100% Lưu Cloud Firestore</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-955 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-850 shadow-md flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Sự Kiện An Ninh & Cảnh Báo
            </span>
            <div className="text-2xl font-black text-rose-600 dark:text-rose-400">{metrics.criticalCount}</div>
            <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold">Cần giám sát đặc biệt</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-955 text-rose-600 dark:text-rose-400 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-850 shadow-md flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Quản Trị Viên Tham Gia
            </span>
            <div className="text-2xl font-black text-teal-600 dark:text-teal-400">{metrics.uniqueAdmins}</div>
            <span className="text-[10px] text-slate-500 font-medium">Tài khoản quản trị viên</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-955 text-teal-600 dark:text-teal-400 flex items-center justify-center">
            <User className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-850 shadow-md flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Tỷ Lệ Thành Công
            </span>
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{metrics.successRate}%</div>
            <span className="text-[10px] text-emerald-600 font-bold">Hệ thống ổn định cao</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-955 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850 shadow-md space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          {/* Search bar */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm theo tên quản trị viên, mã thao tác (LOGIN, LOCKDOWN), IP, nội dung..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold outline-none text-slate-900 dark:text-white"
            />
          </div>

          {/* Quick Category Filter Dropdown / Selects */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <select
              value={categoryFilter}
              onChange={(e: any) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold outline-none text-slate-900 dark:text-white"
            >
              <option value="all">Tất cả danh mục</option>
              <option value="security">🛡️ An Ninh & Bảo Mật</option>
              <option value="auth">🔑 Xác Thực & 2FA</option>
              <option value="admin">👤 Quản Trị & Quyền</option>
              <option value="classroom">🏫 Lớp Học & Đề Thi</option>
              <option value="config">⚙️ Cấu Hình Hệ Thống</option>
              <option value="system">⚡ Hệ Thống & Sao Lưu</option>
            </select>

            <select
              value={severityFilter}
              onChange={(e: any) => {
                setSeverityFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold outline-none text-slate-900 dark:text-white"
            >
              <option value="all">Mọi mức độ nghiêm trọng</option>
              <option value="critical">🚨 Khẩn cấp (Critical)</option>
              <option value="high">⚠️ Mức cao (High)</option>
              <option value="medium">ℹ️ Trung bình (Medium)</option>
              <option value="low">Thông thường (Low)</option>
            </select>

            <select
              value={dateRangeFilter}
              onChange={(e: any) => {
                setDateRangeFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold outline-none text-slate-900 dark:text-white"
            >
              <option value="all">Mọi thời gian</option>
              <option value="today">Hôm nay</option>
              <option value="7days">7 ngày qua</option>
              <option value="30days">30 ngày qua</option>
            </select>
          </div>
        </div>

        {/* Results Counter & Active Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div className="text-slate-500 dark:text-slate-400 font-medium">
            Hiển thị <span className="font-extrabold text-slate-900 dark:text-white">{filteredLogs.length}</span> / {logs.length} sự kiện
          </div>

          {(categoryFilter !== 'all' || severityFilter !== 'all' || dateRangeFilter !== 'all' || searchQuery.trim()) && (
            <button
              onClick={() => {
                setCategoryFilter('all');
                setSeverityFilter('all');
                setDateRangeFilter('all');
                setStatusFilter('all');
                setSearchQuery('');
                setCurrentPage(1);
              }}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 cursor-pointer"
            >
              Xóa tất cả bộ lọc
            </button>
          )}
        </div>
      </div>

      {/* Main Audit Log Table */}
      <div className="bg-white dark:bg-slate-900 rounded-[32px] border border-slate-200 dark:border-slate-850 shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-955 text-slate-500 dark:text-slate-400 text-[11px] font-black uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <th className="py-4 px-6">Thời Gian</th>
                <th className="py-4 px-6">Quản Trị Viên</th>
                <th className="py-4 px-6">Danh Mục</th>
                <th className="py-4 px-6">Mã Thao Tác</th>
                <th className="py-4 px-6">Mức Độ</th>
                <th className="py-4 px-6">Nội Dung Chi Tiết</th>
                <th className="py-4 px-6">Địa Chỉ IP</th>
                <th className="py-4 px-6 text-center">Trạng Thái</th>
                <th className="py-4 px-6 text-right">Chi Tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500 dark:text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto text-indigo-500 mb-2" />
                    Đang đồng bộ dữ liệu Audit Logs từ Cloud Firestore...
                  </td>
                </tr>
              ) : paginatedLogs.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500 dark:text-slate-400">
                    Không tìm thấy nhật ký thao tác nào phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((log) => (
                  <tr
                    key={log.id}
                    onClick={() => setSelectedLog(log)}
                    className="hover:bg-slate-50/90 dark:hover:bg-slate-955/60 transition-colors cursor-pointer group"
                  >
                    <td className="py-4 px-6 font-mono text-slate-500 dark:text-slate-400 font-semibold whitespace-nowrap">
                      {log.timeFormatted}
                    </td>

                    <td className="py-4 px-6">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300 font-black text-xs flex items-center justify-center shrink-0">
                          {log.adminName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-extrabold text-slate-900 dark:text-white leading-tight flex items-center gap-1.5 flex-wrap">
                            <span>{log.adminName}</span>
                            {(log.isSample || log.id.startsWith('aud_init_')) && (
                              <span className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 text-[9px] font-black uppercase">
                                Minh Họa
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 font-medium">
                            {log.adminRole}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-6 whitespace-nowrap">
                      {getCategoryBadge(log.category)}
                    </td>

                    <td className="py-4 px-6 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono font-black text-slate-800 dark:text-slate-200 text-[10px]">
                        {log.action}
                      </span>
                    </td>

                    <td className="py-4 px-6 whitespace-nowrap">
                      {getSeverityBadge(log.severity)}
                    </td>

                    <td className="py-4 px-6 text-slate-700 dark:text-slate-300 font-medium max-w-xs truncate">
                      <span>{log.details}</span>
                      {log.targetResource && (
                        <span className="block text-[10px] font-mono text-indigo-600 dark:text-indigo-400 mt-0.5">
                          Tài nguyên: {log.targetResource}
                        </span>
                      )}
                    </td>

                    <td className="py-4 px-6 font-mono text-slate-500 whitespace-nowrap">
                      <div>{log.ip}</div>
                      {log.location && <div className="text-[10px] text-slate-400 font-sans">{log.location}</div>}
                    </td>

                    <td className="py-4 px-6 text-center whitespace-nowrap">
                      {getStatusBadge(log.status)}
                    </td>

                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLog(log);
                        }}
                        className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-indigo-600 hover:text-white dark:hover:bg-indigo-600 dark:hover:text-white text-[11px] font-bold transition-all"
                      >
                        <Eye className="w-3.5 h-3.5 inline mr-1" /> Chi Tiết
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination bar */}
        {totalPages > 1 && (
          <div className="p-4 bg-slate-50 dark:bg-slate-955 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="text-slate-500">
              Trang <span className="font-bold text-slate-900 dark:text-white">{currentPage}</span> trên tổng {totalPages}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 disabled:opacity-40 font-bold cursor-pointer"
              >
                Trước
              </button>

              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const p = i + 1;
                return (
                  <button
                    key={p}
                    onClick={() => setCurrentPage(p)}
                    className={`w-8 h-8 rounded-xl font-bold cursor-pointer transition-all ${
                      currentPage === p
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}

              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 disabled:opacity-40 font-bold cursor-pointer"
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Deep Log Details Modal */}
      <AnimatePresence>
        {selectedLog && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-[32px] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              {/* Modal Header */}
              <div className="p-6 pb-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-955 text-indigo-600 dark:text-indigo-400">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-base font-black text-slate-900 dark:text-white">
                      Chi Tiết Thao Tác #{selectedLog.id}
                    </h4>
                    <span className="text-xs text-slate-500 font-mono">
                      Firestore Document: audit_logs/{selectedLog.id}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedLog(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-4 overflow-y-auto text-xs">
                <div className="grid grid-cols-2 gap-3 p-4 bg-slate-50 dark:bg-slate-955 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Thời Gian</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">{selectedLog.timeFormatted}</span>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Trạng Thái Thực Thi</span>
                    <div className="mt-0.5">{getStatusBadge(selectedLog.status)}</div>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Mã Thao Tác</span>
                    <span className="font-mono font-black text-indigo-600 dark:text-indigo-400">{selectedLog.action}</span>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Mức Độ Rủi Ro</span>
                    <div className="mt-0.5">{getSeverityBadge(selectedLog.severity)}</div>
                  </div>
                </div>

                {/* Actor info */}
                <div className="p-4 bg-slate-50 dark:bg-slate-955 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <h5 className="font-extrabold text-slate-900 dark:text-white uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-indigo-500" /> Thông Tin Quản Trị Viên Thực Hiện
                  </h5>
                  <div className="grid grid-cols-2 gap-2 text-slate-700 dark:text-slate-300">
                    <div><strong>Họ tên:</strong> {selectedLog.adminName}</div>
                    <div><strong>Vai trò:</strong> {selectedLog.adminRole}</div>
                    <div><strong>Email:</strong> {selectedLog.adminEmail || 'admin@system.local'}</div>
                    <div><strong>ID Quản trị:</strong> {selectedLog.adminId}</div>
                  </div>
                </div>

                {/* Details & Target */}
                <div className="p-4 bg-slate-50 dark:bg-slate-955 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <h5 className="font-extrabold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                    Nội Dung Thao Tác
                  </h5>
                  <p className="text-slate-800 dark:text-slate-200 font-medium leading-relaxed">
                    {selectedLog.details}
                  </p>
                  {selectedLog.targetResource && (
                    <div className="pt-2 text-slate-600 dark:text-slate-400">
                      <strong>Tài nguyên tác động:</strong> <code className="font-mono bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-800 text-indigo-600 dark:text-indigo-400">{selectedLog.targetResource}</code>
                    </div>
                  )}
                </div>

                {/* Network & Device context */}
                <div className="p-4 bg-slate-50 dark:bg-slate-955 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <h5 className="font-extrabold text-slate-900 dark:text-white uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <Laptop className="w-3.5 h-3.5 text-teal-500" /> Bối Cảnh Mạng & Thiết Bị (Device Context)
                  </h5>
                  <div className="space-y-1 text-slate-600 dark:text-slate-400">
                    <div><strong>Địa chỉ IP:</strong> <span className="font-mono text-slate-900 dark:text-white font-bold">{selectedLog.ip}</span> ({selectedLog.location || 'Việt Nam'})</div>
                    <div><strong>Trình duyệt & Thiết bị:</strong> {selectedLog.userAgent || 'Chrome 128 / macOS'}</div>
                  </div>
                </div>

                {/* Metadata JSON */}
                {selectedLog.metadata && Object.keys(selectedLog.metadata).length > 0 && (
                  <div className="p-4 bg-slate-900 text-slate-200 rounded-2xl font-mono text-[11px] space-y-2">
                    <div className="flex items-center justify-between text-slate-400 text-[10px]">
                      <span>METADATA PAYLOAD (JSON)</span>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(JSON.stringify(selectedLog.metadata, null, 2));
                          alert('Đã sao chép Metadata Payload vào clipboard!');
                        }}
                        className="text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" /> Sao Chép
                      </button>
                    </div>
                    <pre className="overflow-x-auto whitespace-pre-wrap">
                      {JSON.stringify(selectedLog.metadata, null, 2)}
                    </pre>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 bg-slate-50 dark:bg-slate-955 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <button
                  onClick={() => setSelectedLog(null)}
                  className="px-5 py-2 bg-slate-900 dark:bg-slate-800 text-white rounded-xl font-bold text-xs cursor-pointer hover:bg-slate-800"
                >
                  Đóng
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Simulator Modal for testing real-time logging to Firestore */}
      <AnimatePresence>
        {isTestModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-[32px] border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <h4 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-600" /> Tạo & Đồng Bộ Audit Log Lên Firestore
                </h4>
                <button
                  onClick={() => setIsTestModalOpen(false)}
                  className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleInjectTestLog} className="space-y-3.5 text-xs">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Mã Thao Tác (Action Code)</label>
                  <input
                    type="text"
                    required
                    value={testActionName}
                    onChange={(e) => setTestActionName(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl font-mono font-bold outline-none text-slate-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Danh Mục (Category)</label>
                    <select
                      value={testCategory}
                      onChange={(e: any) => setTestCategory(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl font-bold outline-none text-slate-900 dark:text-white"
                    >
                      <option value="security">An Ninh & Bảo Mật</option>
                      <option value="auth">Xác Thực & 2FA</option>
                      <option value="admin">Quản Trị</option>
                      <option value="classroom">Lớp Học & Đề Thi</option>
                      <option value="config">Cấu Hình Hệ Thống</option>
                      <option value="system">Hệ Thống</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Mức Độ Nghiêm Trọng</label>
                    <select
                      value={testSeverity}
                      onChange={(e: any) => setTestSeverity(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl font-bold outline-none text-slate-900 dark:text-white"
                    >
                      <option value="critical">Khẩn Cấp (Critical)</option>
                      <option value="high">Mức Cao (High)</option>
                      <option value="medium">Trung Bình (Medium)</option>
                      <option value="low">Thông Thường (Low)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Tài Nguyên Đích (Target Resource)</label>
                  <input
                    type="text"
                    value={testTargetResource}
                    onChange={(e) => setTestTargetResource(e.target.value)}
                    placeholder="VD: security_policy/global, exam/room_101..."
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl font-mono outline-none text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Nội Dung Chi Tiết Thao Tác</label>
                  <textarea
                    rows={2}
                    required
                    value={testDetails}
                    onChange={(e) => setTestDetails(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl outline-none text-slate-900 dark:text-white"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsTestModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={isInjecting}
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center gap-1.5 shadow-md cursor-pointer transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {isInjecting ? 'Đang ghi Firestore...' : 'Lưu & Bắn Lên Firestore'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
