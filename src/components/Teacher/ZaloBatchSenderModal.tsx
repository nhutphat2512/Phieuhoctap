import React, { useState, useMemo } from 'react';
import { 
  Send, X, CheckCircle2, Copy, Search, Filter, 
  MessageSquare, Sparkles, Phone, User, ExternalLink,
  ChevronRight, RefreshCw, AlertCircle, ArrowRight
} from 'lucide-react';
import { Certificate, Student, User as UserType } from '../../store';

interface ZaloBatchSenderModalProps {
  isOpen: boolean;
  onClose: () => void;
  certificates: Certificate[];
  students: Student[];
  currentUser: UserType | null;
  selectedMonth: number;
  selectedYear: number;
  classesList: string[];
  selectedClassFilter?: string;
  drafts?: Record<string, Partial<Certificate>>;
}

export default function ZaloBatchSenderModal({
  isOpen,
  onClose,
  certificates,
  students,
  currentUser,
  selectedMonth,
  selectedYear,
  classesList,
  selectedClassFilter = 'all',
  drafts = {}
}: ZaloBatchSenderModalProps) {
  const [classFilter, setClassFilter] = useState<string>(selectedClassFilter);
  const [statusTab, setStatusTab] = useState<'all' | 'unpaid' | 'paid' | 'noPhone'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sentMap, setSentMap] = useState<Record<string, boolean>>({});
  const [activeStudentIndex, setActiveStudentIndex] = useState<number>(0);

  // Template tin nhắn tùy chỉnh
  const defaultTemplate = `Kính gửi Phụ huynh bé {tenHocSinh} (Lớp {lop}),\n\n{trungTam} gửi Phụ huynh thông báo học phí Tháng {thang}/{nam}:\n• Số buổi đi học: {soBuoi} buổi\n• Tổng học phí cần thanh toán: {tongHocPhi}đ\n• Trạng thái: {trangThaiThanhToan}\n\nThông tin chuyển khoản:\n- Ngân hàng: {nganHang}\n- STK: {stk}\n- Chủ TK: {tenTaiKhoan}\n- Nội dung: Hoc phi T{thang} {tenHocSinh}\n\n{loiCamOn}`;

  const [messageTemplate, setMessageTemplate] = useState<string>(defaultTemplate);

  // Sync / Reset filter state when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setClassFilter(selectedClassFilter || 'all');
      setStatusTab('all');
      setSearchQuery('');
    }
  }, [isOpen, selectedClassFilter]);

  if (!isOpen) return null;

  const centerName = currentUser?.centerName || 'Nhà trường / Trung tâm';
  const teacherBank = currentUser?.bankConfig?.bankId ? currentUser.bankConfig : { bankId: 'MB Bank', accountNo: '0374527815', accountName: 'NGUYEN VAN A' };

  // Danh sách các học sinh đã map thông tin phiếu trong tháng/năm chọn (có fallback sang Draft nếu chưa lưu)
  const listData = useMemo(() => {
    return (students || [])
      .filter(s => {
        if (classFilter !== 'all' && s.className !== classFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return s.name.toLowerCase().includes(q) || (s.phone && s.phone.includes(q));
        }
        return true;
      })
      .map(s => {
        // Tìm certificate của học sinh trong tháng/năm này
        const cert = (certificates || []).find(c => 
          c.studentId === s.id && 
          c.month === selectedMonth && 
          c.year === selectedYear
        );

        const draft = drafts ? drafts[s.id] : undefined;

        const attendedDays = cert?.attendedDays || draft?.attendedDays || [];
        const attendedCount = attendedDays.filter((d: any) => !d.isAbsent).length;
        
        const pricePerSession = cert?.pricePerSession !== undefined ? cert.pricePerSession : (draft?.pricePerSession !== undefined ? draft.pricePerSession : s.pricePerSession);
        const additionalFees = cert?.additionalFees ?? draft?.additionalFees ?? 0;
        const deductions = cert?.deductions ?? draft?.deductions ?? 0;

        const calculatedTotalFee = (attendedCount * pricePerSession) + additionalFees - deductions;
        const totalFee = cert?.totalFee ?? (draft?.totalFee ?? calculatedTotalFee);
        const paymentStatus = cert?.paymentStatus || draft?.paymentStatus || 'unpaid';
        const phone = s.phone ? s.phone.replace(/\D/g, '') : '';

        return {
          student: s,
          cert,
          totalFee,
          paymentStatus,
          attendedCount,
          phone,
          hasPhone: Boolean(phone && phone.length >= 9)
        };
      })
      .filter(item => {
        if (statusTab === 'unpaid') return item.paymentStatus === 'unpaid';
        if (statusTab === 'paid') return item.paymentStatus === 'paid';
        if (statusTab === 'noPhone') return !item.hasPhone;
        return true;
      });
  }, [students, certificates, drafts, classFilter, searchQuery, statusTab, selectedMonth, selectedYear]);

  // Format message cho từng bé
  const formatMessageForStudent = (item: typeof listData[0]) => {
    const s = item.student;
    const isPaid = item.paymentStatus === 'paid';
    
    return messageTemplate
      .replace(/{tenHocSinh}/g, s.name)
      .replace(/{lop}/g, s.className || 'Chung')
      .replace(/{thang}/g, String(selectedMonth))
      .replace(/{nam}/g, String(selectedYear))
      .replace(/{trungTam}/g, centerName)
      .replace(/{soBuoi}/g, String(item.attendedCount))
      .replace(/{tongHocPhi}/g, item.totalFee.toLocaleString('vi-VN'))
      .replace(/{trangThaiThanhToan}/g, isPaid ? '✓ Đã thanh toán' : '⚠ CHƯA THANH TOÁN')
      .replace(/{nganHang}/g, teacherBank.bankId || 'MB Bank')
      .replace(/{stk}/g, teacherBank.accountNo || 'Chưa cài STK')
      .replace(/{tenTaiKhoan}/g, teacherBank.accountName || currentUser?.name || 'Giáo viên')
      .replace(/{loiCamOn}/g, `❤️ Trân trọng cảm ơn Quý Phụ huynh đã luôn đồng hành cùng ${centerName}!`);
  };

  // Action: Mở Zalo và Copy tin nhắn
  const handleOpenZaloAndCopy = (item: typeof listData[0], index: number) => {
    const msg = formatMessageForStudent(item);
    navigator.clipboard.writeText(msg);

    setCopiedId(item.student.id);
    setSentMap(prev => ({ ...prev, [item.student.id]: true }));
    setActiveStudentIndex(index + 1 < listData.length ? index + 1 : index);

    if (item.hasPhone) {
      // Zalo link direct
      const cleanPhone = item.phone.startsWith('84') ? item.phone : item.phone.replace(/^0/, '84');
      window.open(`https://zalo.me/${cleanPhone}`, '_blank');
    } else {
      alert(`Đã sao chép tin nhắn bé ${item.student.name}! Bé này chưa có SĐT phụ huynh, vui lòng cập nhật SĐT.`);
    }

    setTimeout(() => setCopiedId(null), 2000);
  };

  // Action: Copy 1 tin nhắn
  const handleCopySingle = (item: typeof listData[0]) => {
    const msg = formatMessageForStudent(item);
    navigator.clipboard.writeText(msg);
    setCopiedId(item.student.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Action: Copy tất cả tin nhắn gộp
  const handleCopyAllMessages = () => {
    if (listData.length === 0) return;
    const allTxt = listData.map((item, idx) => {
      return `-------------------- [${idx + 1}/${listData.length}] BE: ${item.student.name.toUpperCase()} (SDT: ${item.phone || 'Chua co'}) --------------------\n${formatMessageForStudent(item)}`;
    }).join('\n\n\n');

    navigator.clipboard.writeText(allTxt);
    alert(`Đã sao chép toàn bộ ${listData.length} tin nhắn gửi Zalo vào Clipboard! Bạn có thể dán trực tiếp vào file hoặc ứng dụng Zalo.`);
  };

  const totalCount = students.length;
  const unpaidCount = listData.filter(i => i.paymentStatus === 'unpaid').length;
  const paidCount = listData.filter(i => i.paymentStatus === 'paid').length;
  const noPhoneCount = listData.filter(i => !i.hasPhone).length;
  const sentCount = Object.keys(sentMap).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200/80 dark:border-slate-800 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden text-slate-800 dark:text-slate-100">
        
        {/* macOS Style Title Bar Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-100/90 dark:bg-slate-800/90 border-b border-slate-200/80 dark:border-slate-700/80 select-none shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#ff5f56] inline-block shadow-xs"></span>
              <span className="w-3 h-3 rounded-full bg-[#ffbd2e] inline-block shadow-xs"></span>
              <span className="w-3 h-3 rounded-full bg-[#27c93f] inline-block shadow-xs"></span>
            </div>
            <div className="flex items-center gap-2 pl-2 border-l border-slate-300 dark:border-slate-700">
              <div className="p-1.5 bg-blue-600 text-white rounded-xl shadow-sm">
                <Send className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <span>Gửi Học Phiếu Zalo Hàng Loạt</span>
                  <span className="bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-300 text-[10px] font-mono px-2 py-0.5 rounded-full font-bold">
                    Tháng {selectedMonth}/{selectedYear}
                  </span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Tự động sao chép tin nhắn & mở nhanh khung chat Zalo từng Phụ huynh</p>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 rounded-full transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Notice Banner: No Zalo OA Needed */}
        <div className="px-5 py-2.5 bg-blue-50/90 dark:bg-blue-950/40 border-b border-blue-100 dark:border-blue-900/50 text-xs text-blue-900 dark:text-blue-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 animate-pulse" />
            <span>
              <strong>Không cần Zalo OA!</strong> Hệ thống tự động chuyển nội dung chuẩn & kích hoạt đường dẫn Zalo cá nhân (<code className="bg-blue-100 dark:bg-blue-900/80 px-1 py-0.5 rounded font-mono font-bold">zalo.me/sđt</code>). Bạn chỉ việc bấm <strong>"Mở Zalo & Copy"</strong> rồi dán gửi cho Phụ huynh!
            </span>
          </div>
        </div>

        {/* Filter Toolbar & Stats Row */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 space-y-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            
            {/* Class Filter & Search */}
            <div className="flex items-center gap-2 flex-1 min-w-[260px]">
              <div className="relative">
                <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="pl-8 pr-8 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 cursor-pointer shadow-xs"
                >
                  <option value="all">Tất cả các Lớp ({students.length} HS)</option>
                  {classesList.map(c => (
                    <option key={c} value={c}>Lớp: {c}</option>
                  ))}
                </select>
              </div>

              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm tên học sinh, SĐT phụ huynh..."
                  className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 font-medium rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 shadow-xs"
                />
              </div>
            </div>

            {/* Status Tabs */}
            <div className="p-1 bg-slate-200/80 dark:bg-slate-800 rounded-2xl flex items-center gap-1 select-none text-[11px] font-bold">
              <button
                onClick={() => setStatusTab('all')}
                className={`px-3 py-1 rounded-xl transition-all cursor-pointer ${
                  statusTab === 'all' ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-sm font-black' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                Tất cả ({listData.length})
              </button>
              <button
                onClick={() => setStatusTab('unpaid')}
                className={`px-3 py-1 rounded-xl transition-all cursor-pointer ${
                  statusTab === 'unpaid' ? 'bg-rose-500 text-white shadow-sm font-black' : 'text-slate-600 dark:text-slate-400 hover:text-rose-700'
                }`}
              >
                🔴 Chưa thu ({unpaidCount})
              </button>
              <button
                onClick={() => setStatusTab('paid')}
                className={`px-3 py-1 rounded-xl transition-all cursor-pointer ${
                  statusTab === 'paid' ? 'bg-emerald-600 text-white shadow-sm font-black' : 'text-slate-600 dark:text-slate-400 hover:text-emerald-700'
                }`}
              >
                🟢 Đã thu ({paidCount})
              </button>
              <button
                onClick={() => setStatusTab('noPhone')}
                className={`px-3 py-1 rounded-xl transition-all cursor-pointer ${
                  statusTab === 'noPhone' ? 'bg-amber-500 text-white shadow-sm font-black' : 'text-slate-600 hover:text-amber-700'
                }`}
              >
                ⚠️ Thiếu SĐT ({noPhoneCount})
              </button>
            </div>

          </div>

          {/* Progress Tracker Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 text-xs bg-white dark:bg-slate-800 p-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-700 shadow-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-700 dark:text-slate-300">Tiến độ gửi Zalo phiên này:</span>
              <span className="font-extrabold text-blue-700 dark:text-blue-400 font-mono text-sm">{sentCount}/{listData.length} học sinh</span>
            </div>
            
            <button
              onClick={handleCopyAllMessages}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-[11px] font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-98 shadow-xs"
            >
              <Copy className="w-3.5 h-3.5 text-blue-400" />
              <span>Sao chép tất cả tin nhắn gộp ({listData.length})</span>
            </button>
          </div>
        </div>

        {/* Modal Main Content: Split 2 columns (Left: Message Template Customizer, Right: Student Zalo Table) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 overflow-hidden flex-1 min-h-0">
          
          {/* Left Panel: Template Editor & Preset Prompts (4 cols) */}
          <div className="lg:col-span-4 p-4 bg-slate-50/60 dark:bg-slate-900/60 overflow-y-auto space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>Mẫu Tin Nhắn Zalo Báo Học Phí</span>
                </label>
                <button
                  onClick={() => setMessageTemplate(defaultTemplate)}
                  className="text-[10px] text-blue-600 dark:text-blue-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Khôi phục mặc định</span>
                </button>
              </div>

              <textarea
                value={messageTemplate}
                onChange={(e) => setMessageTemplate(e.target.value)}
                rows={11}
                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs p-3 rounded-2xl font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500/30 shadow-xs resize-none"
              />

              {/* Tag variables help */}
              <div className="bg-blue-50/70 dark:bg-blue-950/50 border border-blue-200/80 dark:border-blue-900/50 p-2.5 rounded-2xl text-[10.5px] text-blue-900 dark:text-blue-200 space-y-1">
                <span className="font-extrabold block">📌 Biến tự động thay thế:</span>
                <p className="leading-snug text-slate-600 dark:text-slate-400 font-mono">
                  {`{tenHocSinh}`}, {`{lop}`}, {`{thang}`}, {`{nam}`}, {`{soBuoi}`}, {`{tongHocPhi}`}, {`{nganHang}`}, {`{stk}`}, {`{tenTaiKhoan}`}, {`{loiCamOn}`}
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400 italic">
                💡 **Mẹo gửi cực nhanh**: Nhấn nút <strong className="text-blue-600 dark:text-blue-400 font-bold">Mở Zalo &amp; Copy</strong>, hệ thống tự động copy tin nhắn và chuyển tab Zalo Web/PC. Bạn chỉ cần bấm <kbd className="bg-slate-200 dark:bg-slate-800 px-1 py-0.5 rounded text-[9px] font-mono font-bold">Ctrl + V</kbd> và <kbd className="bg-slate-200 dark:bg-slate-800 px-1 py-0.5 rounded text-[9px] font-mono font-bold">Enter</kbd>!
              </p>
            </div>
          </div>

          {/* Right Panel: Student List Table & One-Click Zalo Triggers (8 cols) */}
          <div className="lg:col-span-8 overflow-y-auto p-4 space-y-3 bg-white dark:bg-slate-900">
            {listData.length === 0 ? (
              <div className="py-16 text-center space-y-3 text-slate-400 dark:text-slate-500">
                <AlertCircle className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600" />
                <p className="text-sm font-bold text-slate-600 dark:text-slate-300">Không tìm thấy học sinh nào phù hợp bộ lọc.</p>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  {students.length === 0 
                    ? "Chưa có dữ liệu học sinh trong lớp. Bạn có thể thêm học sinh ở tab Cấu Hình Lớp & In Phiếu." 
                    : `Đang có ${students.length} học sinh trong danh sách.`}
                </p>
                {students.length > 0 && (
                  <button
                    onClick={() => {
                      setClassFilter('all');
                      setStatusTab('all');
                      setSearchQuery('');
                    }}
                    className="mt-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold rounded-xl shadow-md transition-all cursor-pointer active:scale-95 inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Hiển thị tất cả {students.length} học sinh</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {listData.map((item, idx) => {
                  const isSent = Boolean(sentMap[item.student.id]);
                  const isCopied = copiedId === item.student.id;
                  const isActive = activeStudentIndex === idx;

                  return (
                    <div
                      key={item.student.id}
                      className={`p-3.5 rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                        isActive 
                          ? 'bg-blue-50/80 dark:bg-blue-950/60 border-blue-400 dark:border-blue-500 shadow-md ring-2 ring-blue-400/30' 
                          : isSent
                          ? 'bg-emerald-50/40 dark:bg-emerald-950/30 border-emerald-200/80 dark:border-emerald-900/50'
                          : 'bg-slate-50/60 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      {/* Left: Student & Parent Info */}
                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-mono font-bold text-slate-400 dark:text-slate-500 w-6">#{idx + 1}</span>
                          <span className="font-extrabold text-sm text-slate-900 dark:text-slate-100 truncate">{item.student.name}</span>
                          <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 bg-slate-200/70 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                            Lớp: {item.student.className}
                          </span>
                          {item.paymentStatus === 'paid' ? (
                            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/80 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800">
                              ✓ Đã đóng
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/80 px-2 py-0.5 rounded-md border border-rose-200 dark:border-rose-800">
                              🔴 Chưa đóng
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400 pl-8">
                          <span className="flex items-center gap-1 font-mono font-bold text-slate-800 dark:text-slate-200">
                            <Phone className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
                            {item.hasPhone ? item.phone : <span className="text-rose-500 dark:text-rose-400 italic">Chưa có SĐT</span>}
                          </span>
                          <span>•</span>
                          <span>Đi học: <strong className="text-slate-900 dark:text-slate-100">{item.attendedCount} buổi</strong></span>
                          <span>•</span>
                          <span>Học phí: <strong className="text-rose-600 dark:text-rose-400 font-mono">{item.totalFee.toLocaleString('vi-VN')}đ</strong></span>
                        </div>
                      </div>

                      {/* Right: Quick Action Buttons */}
                      <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
                        
                        <button
                          onClick={() => handleCopySingle(item)}
                          className="px-2.5 py-1.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl flex items-center gap-1 transition-all cursor-pointer"
                          title="Sao chép nội dung tin nhắn bé này"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>{isCopied ? 'Đã chép!' : 'Chép'}</span>
                        </button>

                        <button
                          onClick={() => handleOpenZaloAndCopy(item, idx)}
                          className={`px-3.5 py-2 text-xs font-black rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-95 ${
                            isSent
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20'
                          }`}
                        >
                          {isSent ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 text-white" />
                              <span>ĐÃ GỬI ZALO</span>
                            </>
                          ) : (
                            <>
                              <Send className="w-4 h-4" />
                              <span>MỞ ZALO & COPY</span>
                            </>
                          )}
                        </button>

                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
