import React, { useState, useMemo } from 'react';
import { useStore, Student, Certificate, User } from '../../store';
import { 
  GraduationCap, 
  Calendar, 
  CreditCard, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  BookOpen, 
  User as UserIcon, 
  Phone, 
  QrCode, 
  Check, 
  X, 
  FileText, 
  Sparkles, 
  DollarSign, 
  Award, 
  TrendingUp, 
  ChevronRight, 
  Download, 
  Printer, 
  Search,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';

interface ParentStudentReportViewProps {
  parentUser?: User | null;
  onSelectTutorTab?: () => void;
}

export function ParentStudentReportView({ parentUser, onSelectTutorTab }: ParentStudentReportViewProps) {
  const { currentUser, students, certificates, drafts, users, theme } = useStore();
  const activeUser = parentUser || currentUser;

  // Lấy danh sách ID học sinh liên kết
  const linkedStudentIds: string[] = useMemo(() => {
    if (!activeUser) return [];
    const ids = (activeUser as any).linkedStudentIds || [];
    if (Array.isArray(ids) && ids.length > 0) return ids;

    // Fallback nếu chưa gán ID cụ thể: tìm theo số điện thoại hoặc tên phụ huynh
    const matched = students.filter(s => {
      const matchPhone = activeUser.phone && s.phone && s.phone.replace(/\D/g, '') === activeUser.phone.replace(/\D/g, '');
      const matchParentName = activeUser.name && s.parentName && s.parentName.toLowerCase().trim() === activeUser.name.toLowerCase().trim();
      return matchPhone || matchParentName;
    });
    return matched.map(s => s.id);
  }, [activeUser, students]);

  // Danh sách các học sinh con em
  const myChildren = useMemo(() => {
    if (linkedStudentIds.length > 0) {
      return students.filter(s => linkedStudentIds.includes(s.id));
    }
    // Nếu vẫn trống (ví dụ tài khoản demo phụ huynh mới tạo), hiển thị tối đa 2 học sinh đầu tiên để phụ huynh trải nghiệm demo
    return students.slice(0, 2);
  }, [students, linkedStudentIds]);

  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    myChildren[0]?.id || ''
  );

  // Cập nhật selected student nếu danh sách thay đổi
  React.useEffect(() => {
    if (myChildren.length > 0 && (!selectedStudentId || !myChildren.some(c => c.id === selectedStudentId))) {
      setSelectedStudentId(myChildren[0].id);
    }
  }, [myChildren, selectedStudentId]);

  const currentChild = useMemo(() => {
    return myChildren.find(c => c.id === selectedStudentId) || myChildren[0] || null;
  }, [myChildren, selectedStudentId]);

  // Danh sách phiếu thu / chứng chỉ học phí của học sinh đang chọn
  const childCertificates = useMemo(() => {
    if (!currentChild) return [];
    const explicitCerts = (certificates || []).filter(
      c => c.studentId === currentChild.id || c.studentName?.toLowerCase().trim() === currentChild.name?.toLowerCase().trim()
    );

    const certList = [...explicitCerts];
    const draft = drafts?.[currentChild.id];

    // Nếu có bản nháp điểm danh / học phí tháng hiện tại mà chưa được xuất thành certificate riêng, tổng hợp hiển thị ngay
    if (draft && (draft.month || (draft.attendedDays && draft.attendedDays.length > 0) || draft.comments)) {
      const draftMonth = draft.month || (new Date().getMonth() + 1);
      const draftYear = draft.year || new Date().getFullYear();
      const alreadyExists = certList.some(c => c.month === draftMonth && c.year === draftYear);

      if (!alreadyExists) {
        const attendedDays = draft.attendedDays || [];
        const sessionFee = attendedDays
          .filter((d: any) => !d.isAbsent)
          .reduce((sum: number, d: any) => sum + (d.price !== undefined && d.price !== null ? d.price : (draft.pricePerSession || currentChild.pricePerSession || 0)), 0);
        const totalFee = Math.max(0, sessionFee + (draft.additionalFees || 0) - (draft.deductions || 0));

        certList.unshift({
          id: draft.id || `${currentChild.id}-${draftYear}-${draftMonth}`,
          studentId: currentChild.id,
          studentName: currentChild.name,
          className: currentChild.className,
          month: draftMonth,
          year: draftYear,
          paymentMethod: currentChild.paymentMethod || 'monthly',
          attendedDays: attendedDays,
          pricePerSession: draft.pricePerSession ?? currentChild.pricePerSession ?? 0,
          additionalFees: draft.additionalFees || 0,
          feeReason: draft.feeReason || '',
          deductions: draft.deductions || 0,
          deductionReason: draft.deductionReason || '',
          totalFee: totalFee,
          teacherId: currentChild.teacherId || '',
          teacherName: '',
          comments: draft.comments || '',
          dateCreated: draft.dateCreated || new Date().toISOString(),
          paymentStatus: draft.paymentStatus || 'unpaid',
          customPaymentInfo: draft.customPaymentInfo || ''
        });
      }
    }

    return certList.sort((a, b) => {
      const timeA = a.dateCreated ? new Date(a.dateCreated).getTime() : 0;
      const timeB = b.dateCreated ? new Date(b.dateCreated).getTime() : 0;
      return timeB - timeA;
    });
  }, [certificates, currentChild, drafts]);

  // Bộ lọc tháng & năm
  const [selectedCertId, setSelectedCertId] = useState<string>('');

  React.useEffect(() => {
    if (childCertificates.length > 0) {
      setSelectedCertId(childCertificates[0].id);
    } else {
      setSelectedCertId('');
    }
  }, [childCertificates]);

  const activeCertificate = useMemo(() => {
    return childCertificates.find(c => c.id === selectedCertId) || childCertificates[0] || null;
  }, [childCertificates, selectedCertId]);

  // Giáo viên phụ trách
  const teacherUser = useMemo(() => {
    if (!activeCertificate?.teacherId && !currentChild?.teacherId) return null;
    const tid = activeCertificate?.teacherId || currentChild?.teacherId;
    return users.find(u => u.id === tid) || null;
  }, [users, activeCertificate, currentChild]);

  // Modal QR Code thanh toán
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);

  // Thống kê tổng quan cho con em
  const stats = useMemo(() => {
    const totalCerts = childCertificates.length;
    const totalFees = childCertificates.reduce((sum, c) => sum + (c.totalFee || 0), 0);
    const paidFees = childCertificates.filter(c => c.paymentStatus === 'paid').reduce((sum, c) => sum + (c.totalFee || 0), 0);
    const unpaidFees = childCertificates.filter(c => c.paymentStatus === 'unpaid').reduce((sum, c) => sum + (c.totalFee || 0), 0);
    
    // Tính tổng số buổi học và số buổi vắng
    let totalSessions = 0;
    let absentSessions = 0;
    let homeworkDone = 0;

    childCertificates.forEach(cert => {
      (cert.attendedDays || []).forEach(day => {
        totalSessions++;
        if (day.isAbsent) absentSessions++;
        if (day.homework === 'done') homeworkDone++;
      });
    });

    const attendanceRate = totalSessions > 0 ? Math.round(((totalSessions - absentSessions) / totalSessions) * 100) : 100;
    const homeworkRate = totalSessions > 0 ? Math.round((homeworkDone / totalSessions) * 100) : 100;

    return {
      totalCerts,
      totalFees,
      paidFees,
      unpaidFees,
      totalSessions,
      absentSessions,
      attendanceRate,
      homeworkRate
    };
  }, [childCertificates]);

  // Generate VietQR URL
  const qrPaymentUrl = useMemo(() => {
    if (!activeCertificate || !teacherUser?.bankConfig?.accountNo) {
      return '';
    }
    const bank = teacherUser.bankConfig.bankId || 'MB';
    const acc = teacherUser.bankConfig.accountNo;
    const name = encodeURIComponent(teacherUser.bankConfig.accountName || '');
    const amount = activeCertificate.totalFee || 0;
    const desc = encodeURIComponent(`HP ${currentChild?.name || 'HS'} T${activeCertificate.month}`);
    return `https://img.vietqr.io/image/${bank}-${acc}-compact2.png?amount=${amount}&addInfo=${desc}&accountName=${name}`;
  }, [activeCertificate, teacherUser, currentChild]);

  if (!currentChild) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-850 p-8 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mx-auto">
          <GraduationCap className="w-8 h-8" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-black text-slate-900 dark:text-white">
            Chưa Tìm Thấy Hồ Sơ Học Sinh Liên Kết
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Tài khoản phụ huynh của Quý khách chưa được liên kết với hồ sơ học sinh nào trong hệ thống. Vui lòng liên hệ Thầy/Cô chủ nhiệm hoặc Quản trị viên để được cấp quyền liên kết.
          </p>
        </div>
        {onSelectTutorTab && (
          <button
            onClick={onSelectTutorTab}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer transition-all active:scale-95 inline-flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>Tìm Gia Sư Dạy Kèm Thêm</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div id="parent-student-report-view" className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Header & Switcher giữa các con em nếu có nhiều con */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-xs uppercase tracking-wider mb-1">
              <BookOpen className="w-4 h-4" />
              <span>Sổ Liên Lạc Điện Tử & Báo Cáo Học Tập</span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Theo Dõi Điểm Danh & Học Phí Của Con Em
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Tra cứu minh bạch toàn bộ các buổi học, bài tập về nhà, nhận xét sư phạm và phiếu thu học phí hàng tháng.
            </p>
          </div>

          {/* Child selector chips if parent has multiple children */}
          {myChildren.length > 1 && (
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-955 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] font-bold text-slate-400 px-2">Chọn con:</span>
              {myChildren.map(child => {
                const isSelected = child.id === selectedStudentId;
                return (
                  <button
                    key={child.id}
                    onClick={() => setSelectedStudentId(child.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-md'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    {child.name} ({child.className || 'Lớp'})
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Child Info Badge */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2">
          <div className="p-3 bg-slate-50 dark:bg-slate-955 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-black text-sm shrink-0">
              {currentChild.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{currentChild.name}</div>
              <div className="text-[11px] text-slate-500">Lớp: <span className="font-semibold text-indigo-600 dark:text-indigo-400">{currentChild.className || 'Chưa gán'}</span></div>
            </div>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-955 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Tỷ lệ Chuyên cần</div>
              <div className="text-sm font-black text-emerald-600 dark:text-emerald-400">{stats.attendanceRate}% ({stats.totalSessions - stats.absentSessions}/{stats.totalSessions} buổi)</div>
            </div>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-955 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Hoàn thành BTVN</div>
              <div className="text-sm font-black text-amber-600 dark:text-amber-400">{stats.homeworkRate}%</div>
            </div>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-955 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              stats.unpaidFees > 0 ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400' : 'bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400'
            }`}>
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Học phí cần đóng</div>
              <div className={`text-sm font-black ${stats.unpaidFees > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                {stats.unpaidFees > 0 ? `${stats.unpaidFees.toLocaleString('vi-VN')} đ` : 'Đã hoàn thành'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main Content Grid: Left side = Certificate & Monthly Selector, Right side = Detailed Attendance & Payment Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: List of Months / Certificates (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-600" />
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                  Kỳ Báo Cáo Học Tập
                </h3>
              </div>
              <span className="text-[10px] font-bold bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full text-slate-500">
                {childCertificates.length} kỳ
              </span>
            </div>

            {childCertificates.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs space-y-2">
                <FileText className="w-8 h-8 mx-auto opacity-40" />
                <p>Chưa có phiếu thu / báo cáo điểm danh nào được phát hành cho học sinh này.</p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
                {childCertificates.map((cert) => {
                  const isSelected = cert.id === selectedCertId;
                  const isPaid = cert.paymentStatus === 'paid';
                  const sessionCount = (cert.attendedDays || []).length;
                  const absentCount = (cert.attendedDays || []).filter(d => d.isAbsent).length;

                  return (
                    <div
                      key={cert.id}
                      onClick={() => setSelectedCertId(cert.id)}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                        isSelected
                          ? 'bg-indigo-50/70 dark:bg-indigo-955/40 border-indigo-300 dark:border-indigo-700 shadow-sm ring-2 ring-indigo-500/20'
                          : 'bg-slate-50/60 dark:bg-slate-955/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-xs font-black text-slate-900 dark:text-white block">
                            {cert.periodTitle || `Tháng ${cert.month}/${cert.year}`}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            GV: {cert.teacherName || 'Thầy/Cô phụ trách'}
                          </span>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          isPaid
                            ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            : 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 animate-pulse'
                        }`}>
                          {isPaid ? '✓ Đã Đóng' : '⏳ Chưa Đóng'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-slate-200/60 dark:border-slate-800/60">
                        <span className="text-slate-500">
                          {sessionCount} buổi ({sessionCount - absentCount} có mặt)
                        </span>
                        <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {(cert.totalFee || 0).toLocaleString('vi-VN')} đ
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Teacher Contact Info Card */}
          {teacherUser && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-5 shadow-sm space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-black text-base shrink-0">
                  {teacherUser.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Giáo Viên Phụ Trách</div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white truncate">{teacherUser.name}</div>
                  <div className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold">{teacherUser.centerName || 'Lớp học trực tiếp'}</div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex gap-2">
                {teacherUser.phone && (
                  <a
                    href={`tel:${teacherUser.phone}`}
                    className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold text-center flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Gọi {teacherUser.phone}</span>
                  </a>
                )}
                {teacherUser.phone && (
                  <a
                    href={`https://zalo.me/${teacherUser.phone.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold text-center flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                  >
                    <span>Zalo</span>
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Detailed Attendance & Fee Certificate (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {activeCertificate ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
              {/* Header Certificate */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                      Phiếu Báo Cáo Học Tập & Học Phí
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                      activeCertificate.paymentStatus === 'paid'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                    }`}>
                      {activeCertificate.paymentStatus === 'paid' ? 'Đã Thanh Toán' : 'Chưa Thanh Toán'}
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white mt-1">
                    {activeCertificate.periodTitle || `Kỳ Học Tháng ${activeCertificate.month}/${activeCertificate.year}`}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Học sinh: <strong>{activeCertificate.studentName}</strong> • Lớp: <strong>{activeCertificate.className}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {activeCertificate.paymentStatus === 'unpaid' && (
                    <button
                      onClick={() => setIsQrModalOpen(true)}
                      className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-extrabold text-xs rounded-xl shadow-md flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>Quét QR Thanh Toán</span>
                    </button>
                  )}
                  <button
                    onClick={() => window.print()}
                    className="p-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
                    title="In phiếu báo cáo"
                  >
                    <Printer className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Section 1: Detailed Session Attendance Table */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase text-slate-500 tracking-wider flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-indigo-600" />
                    Nhật Ký Điểm Danh & Bài Tập Từng Buổi Học
                  </h4>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    {(activeCertificate.attendedDays || []).filter(d => !d.isAbsent).length} / {(activeCertificate.attendedDays || []).length} buổi có mặt
                  </span>
                </div>

                <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-955/80 text-[11px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
                          <th className="py-2.5 px-3">Buổi / Ngày</th>
                          <th className="py-2.5 px-3">Trạng Thái</th>
                          <th className="py-2.5 px-3">Bài Tập Về Nhà</th>
                          <th className="py-2.5 px-3">Nhận Xét Của Giáo Viên</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {(!activeCertificate.attendedDays || activeCertificate.attendedDays.length === 0) ? (
                          <tr>
                            <td colSpan={4} className="py-6 text-center text-slate-400">
                              Chưa có bản ghi điểm danh nào trong kỳ này.
                            </td>
                          </tr>
                        ) : (
                          activeCertificate.attendedDays.map((record, index) => {
                            const isAbsent = !!record.isAbsent;
                            return (
                              <tr key={index} className={`hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors ${isAbsent ? 'bg-rose-50/30 dark:bg-rose-955/10' : ''}`}>
                                <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">
                                  Ngày {record.day} (Buổi {index + 1})
                                </td>
                                <td className="py-2.5 px-3">
                                  {isAbsent ? (
                                    <span className="px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 font-extrabold text-[10px]">
                                      ✕ Vắng mặt
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-extrabold text-[10px]">
                                      ✓ Có mặt
                                    </span>
                                  )}
                                </td>
                                <td className="py-2.5 px-3">
                                  {record.homework === 'done' && (
                                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                                      <Check className="w-3.5 h-3.5" /> Hoàn thành tốt
                                    </span>
                                  )}
                                  {record.homework === 'not_done' && (
                                    <span className="text-rose-600 dark:text-rose-400 font-semibold flex items-center gap-1">
                                      <X className="w-3.5 h-3.5" /> Chưa làm bài
                                    </span>
                                  )}
                                  {record.homework === 'late' && (
                                    <span className="text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                                      <Clock className="w-3.5 h-3.5" /> Nộp muộn
                                    </span>
                                  )}
                                  {(!record.homework || record.homework === 'none') && (
                                    <span className="text-slate-400 italic">Không có BTVN</span>
                                  )}
                                </td>
                                <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                                  {record.note || <span className="text-slate-400 italic">Tiếp thu tốt, không có ghi chú đặc biệt</span>}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Section 2: Teacher's General Evaluation */}
              {activeCertificate.comments && (
                <div className="p-4 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40 rounded-2xl space-y-1.5">
                  <div className="text-xs font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    <span>Đánh Giá Tổng Quan Từ Thầy/Cô:</span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 italic leading-relaxed">
                    "{activeCertificate.comments}"
                  </p>
                </div>
              )}

              {/* Section 3: Fee Breakdown & Calculation Card */}
              <div className="bg-slate-50 dark:bg-slate-955 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <h4 className="text-xs font-black uppercase text-slate-500 tracking-wider flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-indigo-600" />
                  Chi Tiết Học Phí & Khoản Thu
                </h4>

                <div className="space-y-2 text-xs divide-y divide-slate-200/60 dark:divide-slate-800/60">
                  <div className="flex justify-between items-center pt-1.5">
                    <span className="text-slate-600 dark:text-slate-300">
                      Học phí cơ bản ({(activeCertificate.attendedDays || []).filter(d => !d.isAbsent).length} buổi × {(activeCertificate.pricePerSession || 0).toLocaleString('vi-VN')} đ):
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {(((activeCertificate.attendedDays || []).filter(d => !d.isAbsent).length) * (activeCertificate.pricePerSession || 0)).toLocaleString('vi-VN')} đ
                    </span>
                  </div>

                  {activeCertificate.additionalFees > 0 && (
                    <div className="flex justify-between items-center pt-1.5">
                      <span className="text-slate-600 dark:text-slate-300">
                        Phụ phí ({activeCertificate.feeReason || 'Tài liệu, giáo trình'}):
                      </span>
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        +{(activeCertificate.additionalFees || 0).toLocaleString('vi-VN')} đ
                      </span>
                    </div>
                  )}

                  {activeCertificate.deductions > 0 && (
                    <div className="flex justify-between items-center pt-1.5">
                      <span className="text-slate-600 dark:text-slate-300">
                        Giảm trừ ({activeCertificate.deductionReason || 'Miễn giảm, học bổng'}):
                      </span>
                      <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                        -{(activeCertificate.deductions || 0).toLocaleString('vi-VN')} đ
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between items-center pt-2 text-sm font-black">
                    <span className="text-slate-900 dark:text-white">Tổng cộng học phí kỳ này:</span>
                    <span className="font-mono text-lg text-indigo-600 dark:text-indigo-400">
                      {(activeCertificate.totalFee || 0).toLocaleString('vi-VN')} đ
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Button for Payment if unpaid */}
              {activeCertificate.paymentStatus === 'unpaid' && (
                <div className="p-4 bg-amber-50 dark:bg-amber-955/30 border border-amber-200 dark:border-amber-900/40 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-amber-900 dark:text-amber-200">
                      Phiếu thu chưa thanh toán ({activeCertificate.totalFee.toLocaleString('vi-VN')} đ)
                    </div>
                    <div className="text-[11px] text-amber-700 dark:text-amber-400">
                      Quý phụ huynh vui lòng quét mã VietQR hoặc chuyển khoản theo thông tin của Giáo viên phụ trách.
                    </div>
                  </div>
                  <button
                    onClick={() => setIsQrModalOpen(true)}
                    className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs rounded-xl shadow-md shrink-0 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>Mở Mã QR Thanh Toán</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-12 text-center text-slate-400 text-xs">
              Vui lòng chọn một kỳ báo cáo bên danh sách để xem chi tiết.
            </div>
          )}
        </div>
      </div>

      {/* QR Code Modal for Quick Tuition Payment */}
      {isQrModalOpen && activeCertificate && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 text-center">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <QrCode className="w-4 h-4 text-indigo-600" />
                Mã VietQR Đóng Học Phí Trực Tuyến
              </h3>
              <button
                onClick={() => setIsQrModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white font-bold p-1"
              >
                ✕
              </button>
            </div>

            {qrPaymentUrl ? (
              <div className="space-y-3">
                <div className="bg-white p-3 rounded-2xl border border-slate-200 inline-block shadow-sm">
                  <img
                    src={qrPaymentUrl}
                    alt="VietQR Payment"
                    className="w-56 h-56 mx-auto object-contain"
                  />
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-955 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-left space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Chủ tài khoản:</span>
                    <span className="font-bold text-slate-900 dark:text-white">{teacherUser?.bankConfig?.accountName || 'Giáo viên'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Số tài khoản:</span>
                    <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{teacherUser?.bankConfig?.accountNo} ({teacherUser?.bankConfig?.bankId})</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Số tiền:</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{activeCertificate.totalFee.toLocaleString('vi-VN')} đ</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Nội dung:</span>
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">HP {currentChild.name} T{activeCertificate.month}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 bg-slate-50 dark:bg-slate-955 rounded-2xl text-xs text-slate-500 space-y-2">
                <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
                <p>Giáo viên phụ trách chưa cấu hình tài khoản ngân hàng trên hệ thống.</p>
                <p>Quý phụ huynh vui lòng liên hệ trực tiếp Thầy/Cô để đóng tiền mặt hoặc nhận STK.</p>
              </div>
            )}

            <button
              onClick={() => setIsQrModalOpen(false)}
              className="w-full py-2.5 bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition-all cursor-pointer"
            >
              Đóng Cửa Sổ
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
