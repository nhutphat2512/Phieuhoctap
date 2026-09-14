import React, { useState, useMemo } from 'react';
import { useStore, isUserPremium } from '../../store';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  ResponsiveContainer 
} from 'recharts';
import { 
  Coins, TrendingUp, CheckCircle, AlertCircle, FileText, 
  Calendar, Sparkles, Filter, Percent, Crown, Clock, CreditCard, 
  Zap, Check, AlertTriangle, HelpCircle, ShieldCheck, Users
} from 'lucide-react';
import { motion } from 'motion/react';
import { CombinedReceiptModal } from './CombinedReceiptModal';

interface DashboardTabProps {
  onSwitchToPremiumTab?: () => void;
}

export function DashboardTab({ onSwitchToPremiumTab }: DashboardTabProps) {
  const { certificates, drafts, students, users, currentUser, startFreeTrial, createPremiumPaymentLink, config } = useStore();
  const [isCombinedModalOpen, setIsCombinedModalOpen] = useState(false);

  const isPremiumActive = !!(currentUser && isUserPremium(currentUser));

  // Determine subscription status details
  const subInfo = useMemo(() => {
    if (!currentUser) return null;
    const now = new Date();
    
    const isTrialActive = currentUser.trialExpiresAt && new Date(currentUser.trialExpiresAt) > now;
    const isPremiumPaidActive = currentUser.isPremiumActive && currentUser.premiumExpiresAt && new Date(currentUser.premiumExpiresAt) > now;
    
    if (isTrialActive) {
      const expires = new Date(currentUser.trialExpiresAt!);
      const diffMs = expires.getTime() - now.getTime();
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      
      const startedAt = currentUser.trialStartedAt ? new Date(currentUser.trialStartedAt) : new Date();
      const totalMs = expires.getTime() - startedAt.getTime();
      const elapsedMs = now.getTime() - startedAt.getTime();
      const percentLeft = totalMs > 0 ? Math.max(0, Math.min(100, 100 - (elapsedMs / totalMs) * 100)) : 0;

      return {
        type: 'trial' as const,
        label: 'Dùng Thử Premium 3 Ngày Miễn Phí (0đ)',
        expiresAt: expires,
        remainingText: diffDays > 0 ? `${diffDays} ngày ${diffHours} giờ` : `${diffHours} giờ ${diffMins} phút`,
        percentLeft,
        badgeBg: 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400',
        cardBg: 'from-amber-500/10 via-yellow-500/5 to-slate-50 dark:from-amber-950/15 dark:via-yellow-950/5 dark:to-slate-900',
        cardBorder: 'border-amber-500/20',
      };
    }

    if (isPremiumPaidActive) {
      const expires = new Date(currentUser.premiumExpiresAt!);
      const diffMs = expires.getTime() - now.getTime();
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      
      const percentLeft = Math.max(0, Math.min(100, (diffDays / 30) * 100));

      return {
        type: 'premium' as const,
        label: 'Hội Viên Premium VIP',
        expiresAt: expires,
        remainingText: `${diffDays} ngày`,
        percentLeft,
        badgeBg: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400',
        cardBg: 'from-emerald-500/10 via-indigo-500/5 to-slate-50 dark:from-emerald-950/15 dark:via-indigo-950/5 dark:to-slate-900',
        cardBorder: 'border-emerald-500/20',
      };
    }

    return {
      type: 'standard' as const,
      label: 'Standard (Miễn Phí)',
      expiresAt: null,
      remainingText: 'Chưa kích hoạt gói tính năng',
      percentLeft: 0,
      badgeBg: 'bg-slate-150 border-slate-200 text-slate-500 dark:bg-slate-800 dark:border-slate-750 dark:text-slate-400',
      cardBg: 'from-slate-50 to-slate-100/50 dark:from-slate-900 dark:to-slate-900/50',
      cardBorder: 'border-slate-200 dark:border-slate-800',
    };
  }, [currentUser]);

  // Determine current year for default view
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);

  // Filter certificates based on role & synthesize from active student drafts
  const myCerts = useMemo(() => {
    if (!currentUser) return [];

    // 1. Get explicit certificates
    const explicitCerts = (certificates || []).filter(c => {
      if (currentUser.role === 'admin') return true;
      return c.teacherId === currentUser.id;
    });

    const certMap = new Map<string, any>();
    explicitCerts.forEach(c => {
      const key = `${c.studentId}-${c.year}-${c.month}`;
      certMap.set(key, c);
    });

    // 2. Synthesize drafts from active students so chart updates in real-time
    const myStudents = currentUser.role === 'admin'
      ? (students || [])
      : (students || []).filter(s => s.teacherId === currentUser.id);

    myStudents.forEach(st => {
      const draft = drafts[st.id];
      if (draft && draft.month && draft.year) {
        const key = `${st.id}-${draft.year}-${draft.month}`;
        if (!certMap.has(key)) {
          const attendedDays = draft.attendedDays || [];
          const attendedCount = attendedDays.filter((d: any) => !d.isAbsent).length;
          if (attendedCount > 0 || (draft.additionalFees || 0) > 0) {
            const sessionFee = attendedDays
              .filter((d: any) => !d.isAbsent)
              .reduce((sum: number, d: any) => sum + (d.price !== undefined && d.price !== null ? d.price : (draft.pricePerSession || st.pricePerSession || 0)), 0);
            const totalFee = Math.max(0, sessionFee + (draft.additionalFees || 0) - (draft.deductions || 0));

            certMap.set(key, {
              id: key,
              studentId: st.id,
              studentName: st.name,
              className: st.className,
              month: draft.month,
              year: draft.year,
              paymentMethod: st.paymentMethod || 'monthly',
              attendedDays: attendedDays,
              pricePerSession: draft.pricePerSession || st.pricePerSession || 0,
              additionalFees: draft.additionalFees || 0,
              feeReason: draft.feeReason || '',
              deductions: draft.deductions || 0,
              deductionReason: draft.deductionReason || '',
              totalFee: totalFee,
              teacherId: currentUser.id,
              teacherName: currentUser.name,
              comments: draft.comments || '',
              dateCreated: new Date().toISOString(),
              paymentStatus: draft.paymentStatus || 'unpaid',
            });
          }
        }
      }
    });

    return Array.from(certMap.values());
  }, [certificates, drafts, students, currentUser]);

  // Extract all unique years present in certificates to populate selection
  const yearOptions = useMemo(() => {
    const years = new Set<number>();
    years.add(currentYear);
    myCerts.forEach(c => {
      if (c.year) years.add(c.year);
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [myCerts, currentYear]);

  // Aggregate stats for the selected year
  const yearStats = useMemo(() => {
    const certsInYear = myCerts.filter(c => c.year === selectedYear);
    
    const totalExpected = certsInYear.reduce((sum, c) => sum + (c.totalFee || 0), 0);
    const totalCollected = certsInYear
      .filter(c => c.paymentStatus === 'paid')
      .reduce((sum, c) => sum + (c.totalFee || 0), 0);
    const totalUnpaid = certsInYear
      .filter(c => c.paymentStatus === 'unpaid')
      .reduce((sum, c) => sum + (c.totalFee || 0), 0);
      
    const completionRate = totalExpected > 0 
      ? Math.round((totalCollected / totalExpected) * 100) 
      : 0;

    return {
      totalExpected,
      totalCollected,
      totalUnpaid,
      completionRate,
      count: certsInYear.length
    };
  }, [myCerts, selectedYear]);

  // Construct chart dataset for months 1 to 12
  const chartData = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => i + 1).map(month => {
      const monthCerts = myCerts.filter(c => c.year === selectedYear && c.month === month);
      
      const collected = monthCerts
        .filter(c => c.paymentStatus === 'paid')
        .reduce((sum, c) => sum + (c.totalFee || 0), 0);
        
      const unpaid = monthCerts
        .filter(c => c.paymentStatus === 'unpaid')
        .reduce((sum, c) => sum + (c.totalFee || 0), 0);

      const total = collected + unpaid;

      return {
        month: month,
        name: `T${month}`,
        'Đã thu': collected,
        'Còn thiếu': unpaid,
        'Tổng cộng': total
      };
    });
  }, [myCerts, selectedYear]);

  // Active months with data to display in detailed table
  const activeMonthsDetails = useMemo(() => {
    return chartData.filter(item => item['Tổng cộng'] > 0);
  }, [chartData]);

  // Formatter for Currency
  const formatCurrency = (val: number) => {
    return val.toLocaleString('vi-VN') + ' đ';
  };

  return (
    <div className="w-full flex flex-col gap-6" id="dashboard-statistics-tab">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 shadow-xs">
        <div className="space-y-1">
          <h1 className="text-base sm:text-lg font-black uppercase text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Coins className="w-5 h-5 text-indigo-500" />
            Bảng Thống Kê Học Phí & Doanh Thu
          </h1>
          <p className="text-xs text-slate-550 dark:text-slate-400">
            Xem báo cáo tổng hợp trực quan về tình hình đóng học phí của học viên theo từng tháng.
          </p>
        </div>

        {/* YEAR FILTER */}
        <div className="flex items-center gap-2 shrink-0">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-bold text-slate-500 mr-1">Năm học:</span>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 cursor-pointer transition-all"
          >
            {yearOptions.map(y => (
              <option key={y} value={y}>Năm {y}</option>
            ))}
          </select>
        </div>
      </div>

      {/* GUIDANCE CALLOUT BANNER */}
      <div className="bg-gradient-to-r from-emerald-500/10 via-indigo-500/10 to-blue-500/10 border border-indigo-200/80 dark:border-indigo-800/60 rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-start gap-3">
          <div className="p-2.5 bg-indigo-600 text-white rounded-2xl shadow-sm shrink-0 mt-0.5">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              💡 Hướng Dẫn Đánh Dấu Trạng Thái Học Phí & Tính Gộp Gia Đình
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
              Biểu đồ doanh thu tự động phân loại theo trạng thái đóng tiền của học sinh:
              <br />
              • <strong>Cách 1 (Nhanh nhất):</strong> Tại màn <strong>Quản Lý Lớp Học</strong> 👉 Bấm trực tiếp nút <strong>[🟢 Đã thu]</strong> hoặc <strong>[🔴 Còn thiếu]</strong> trên từng học sinh.
              <br />
              • <strong>Phụ huynh có 2+ con theo học?</strong> Bấm nút <strong>Tính Phiếu Học Phí Gộp</strong> bên phải để gộp tiền học các bé vào 1 phiếu thu VietQR duy nhất.
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsCombinedModalOpen(true)}
          className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs rounded-2xl flex items-center gap-2 shadow-md hover:shadow-indigo-500/20 active:scale-95 transition-all shrink-0 cursor-pointer btn-pulse-indigo animate-subtle-pulse"
        >
          <Users className="w-4 h-4" />
          <span>Tính Phiếu Gộp Gia Đình</span>
        </button>
      </div>

      <CombinedReceiptModal
        isOpen={isCombinedModalOpen}
        onClose={() => setIsCombinedModalOpen(false)}
      />


      {/* STATS OVERVIEW CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Expected Revenue */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div className="space-y-0.5 truncate">
            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Tổng mục tiêu thu</p>
            <p className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100 truncate">
              {formatCurrency(yearStats.totalExpected)}
            </p>
            <p className="text-[10px] text-slate-500">Tổng cộng {yearStats.count} phiếu</p>
          </div>
        </div>

        {/* Card 2: Collected Revenue */}
        <div className="bg-emerald-50/45 dark:bg-emerald-950/20 p-5 rounded-3xl border border-emerald-100/60 dark:border-emerald-900/30 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100/75 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div className="space-y-0.5 truncate">
            <p className="text-[10px] font-bold text-emerald-600/80 dark:text-emerald-400 uppercase tracking-wider">Học phí ĐÃ THU</p>
            <p className="text-base sm:text-lg font-black text-emerald-600 dark:text-emerald-400 truncate">
              {formatCurrency(yearStats.totalCollected)}
            </p>
            <p className="text-[10px] text-slate-550 dark:text-slate-400">Đã cập nhật hoàn tất</p>
          </div>
        </div>

        {/* Card 3: Unpaid / Outstanding */}
        <div className="bg-rose-50/45 dark:bg-rose-950/15 p-5 rounded-3xl border border-rose-100/60 dark:border-rose-900/20 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-100/80 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="space-y-0.5 truncate">
            <p className="text-[10px] font-bold text-rose-650/85 dark:text-rose-400 uppercase tracking-wider">Học phí CÒN THIẾU</p>
            <p className="text-base sm:text-lg font-black text-rose-600 dark:text-rose-400 truncate">
              {formatCurrency(yearStats.totalUnpaid)}
            </p>
            <p className="text-[10px] text-slate-550 dark:text-slate-400">Cần liên hệ nhắc đóng</p>
          </div>
        </div>

        {/* Card 4: Completion Rate */}
        <div className="bg-amber-50/35 dark:bg-amber-950/15 p-5 rounded-3xl border border-amber-100/50 dark:border-amber-900/20 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-100/80 dark:bg-amber-955/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Percent className="w-6 h-6" />
          </div>
          <div className="space-y-0.5 truncate">
            <p className="text-[10px] font-bold text-amber-650 dark:text-amber-400 uppercase tracking-wider">Tỉ lệ hoàn thành</p>
            <p className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100 truncate">
              {yearStats.completionRate}%
            </p>
            <div className="w-full bg-slate-200 dark:bg-slate-800 h-1 rounded-full mt-1 overflow-hidden">
              <div 
                className="bg-emerald-500 h-full rounded-full transition-all duration-500" 
                style={{ width: `${Math.min(100, yearStats.completionRate)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* RECHARTS CHART SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* CHART COLUMN */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-xs flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <h2 className="text-sm sm:text-base font-black text-slate-800 dark:text-slate-100 uppercase">
                Biểu đồ so sánh học phí thu được & các khoản còn thiếu
              </h2>
              <p className="text-xs text-slate-450 dark:text-slate-500 mt-0.5">
                Xem trực quan doanh số Đã thu so với Còn nợ từng tháng trong năm {selectedYear}.
              </p>
            </div>
            {/* Legend Indicators */}
            <div className="flex items-center gap-4 text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider self-start sm:self-center">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-emerald-500 inline-block" /> Đã thu
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-rose-500 inline-block" /> Còn thiếu
              </span>
            </div>
          </div>

          {/* Recharts Container */}
          <div className="h-64 sm:h-80 w-full mt-2 font-sans relative">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 5, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.1} />
                <XAxis 
                  dataKey="name" 
                  tick={{ fontSize: 11, fontWeight: 'bold' }} 
                  stroke="#94a3b8" 
                  axisLine={{ opacity: 0.2 }}
                  tickLine={{ opacity: 0.2 }}
                />
                <YAxis 
                  tick={{ fontSize: 11, fontWeight: 'bold' }} 
                  stroke="#94a3b8" 
                  axisLine={{ opacity: 0.2 }}
                  tickLine={{ opacity: 0.2 }}
                  tickFormatter={(val) => val >= 1000000 ? `${(val / 1000000).toFixed(1)}M` : val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}
                />
                <Tooltip 
                  cursor={{ fill: 'rgba(99, 102, 241, 0.04)' }}
                  contentStyle={{ 
                    backgroundColor: 'rgba(15, 23, 42, 0.95)', 
                    borderRadius: '16px', 
                    border: '1px solid rgba(255,255,255,0.08)',
                    boxShadow: '0 10px 25px -5px rgba(0,0,0,0.3)',
                    color: '#fff',
                    fontFamily: 'inherit',
                    fontSize: '11px',
                    padding: '12px'
                  }}
                  formatter={(value: any, name: string) => [formatCurrency(Number(value)), name]}
                  labelStyle={{ fontWeight: 'black', marginBottom: '4px', textTransform: 'uppercase', color: '#818cf8' }}
                />
                <Bar dataKey="Đã thu" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={32} />
                <Bar dataKey="Còn thiếu" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* DETAILED DATA TABLE COLUMN */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-xs flex flex-col gap-4">
          <div>
            <h2 className="text-sm font-black text-slate-800 dark:text-slate-100 uppercase flex items-center gap-2">
              <FileText className="w-4 h-4 text-slate-500" />
              Chi Tiết Từng Tháng
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Số liệu tổng hợp cụ thể của các tháng phát sinh học phí.
            </p>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[300px] sm:max-h-[380px] pr-1.5 scrollbar-thin">
            {activeMonthsDetails.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-slate-50 dark:bg-slate-950/35 rounded-2xl border border-dashed border-slate-200 dark:border-slate-850">
                <Calendar className="w-8 h-8 text-slate-300 dark:text-slate-700 mb-2.5" />
                <p className="text-xs font-bold text-slate-550 dark:text-slate-400">Không có dữ liệu trong năm này</p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                  Hãy phát hành phiếu học phí và ghi nhận các khoản thu để biểu đồ hiển thị.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {activeMonthsDetails.map((data) => {
                  const percentPaid = data['Tổng cộng'] > 0 
                    ? Math.round((data['Đã thu'] / data['Tổng cộng']) * 100) 
                    : 0;
                  
                  return (
                    <div 
                      key={data.month} 
                      className="p-3 bg-slate-50/50 dark:bg-slate-955/20 border border-slate-100 dark:border-slate-850 rounded-2xl space-y-2 hover:border-slate-200 dark:hover:border-slate-800 transition-all"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-850 pb-1.5">
                        <span className="text-xs font-black text-indigo-600 dark:text-indigo-400">
                          Tháng {data.month} / {selectedYear}
                        </span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold uppercase ${
                          percentPaid === 100 
                            ? 'bg-emerald-500/10 text-emerald-600' 
                            : percentPaid > 0 
                              ? 'bg-amber-500/10 text-amber-600' 
                              : 'bg-rose-500/10 text-rose-600'
                        }`}>
                          Đã thu {percentPaid}%
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div>
                          <p className="text-slate-400 uppercase font-black tracking-wider text-[9px]">Đã Thu</p>
                          <p className="font-bold text-emerald-600 dark:text-emerald-450 mt-0.5">
                            {formatCurrency(data['Đã thu'])}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400 uppercase font-black tracking-wider text-[9px]">Chưa Thu</p>
                          <p className="font-bold text-rose-500 dark:text-rose-455 mt-0.5">
                            {formatCurrency(data['Còn thiếu'])}
                          </p>
                        </div>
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
