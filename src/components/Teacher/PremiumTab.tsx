import React, { useMemo, useState } from "react";
import { 
  Crown, Sparkles, Check, Clock, CreditCard, ShieldCheck, 
  HelpCircle, AlertTriangle, ChevronRight, Zap, QrCode, Lock
} from "lucide-react";
import { useStore, isUserPremium } from "../../store";

export function PremiumTab() {
  const { currentUser, config, startFreeTrial, createPremiumPaymentLink, premiumRequests, addPremiumRequest } = useStore();

  const [selectedPlan, setSelectedPlan] = useState<'month' | 'year' | 'lifetime'>('year');
  const [loadingPlan, setLoadingPlan] = useState<'month' | 'year' | 'lifetime' | null>(null);
  const [isManualFormOpen, setIsManualFormOpen] = useState(false);
  const [manualNotes, setManualNotes] = useState("");
  const [manualImage, setManualImage] = useState("");
  const [fileName, setFileName] = useState("");
  const [isSubmittingManual, setIsSubmittingManual] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const premiumPrice = useMemo(() => {
    const raw = Number(config?.premiumPrice);
    return (!isNaN(raw) && raw > 0) ? (raw <= 1000 ? raw * 1000 : raw) : 49000;
  }, [config]);

  const premiumYearPrice = useMemo(() => {
    const raw = Number(config?.premiumYearPrice);
    return (!isNaN(raw) && raw > 0) ? (raw <= 1000 ? raw * 1000 : raw) : 99000;
  }, [config]);

  const premiumLifetimePrice = useMemo(() => {
    const raw = Number(config?.premiumLifetimePrice);
    return (!isNaN(raw) && raw > 0) ? (raw <= 1000 ? raw * 1000 : raw) : 200000;
  }, [config]);

  const selectedAmount = useMemo(() => {
    if (selectedPlan === 'lifetime') return premiumLifetimePrice;
    if (selectedPlan === 'year') return premiumYearPrice;
    return premiumPrice;
  }, [selectedPlan, premiumPrice, premiumYearPrice, premiumLifetimePrice]);

  const handleCheckout = async (plan: 'month' | 'year' | 'lifetime') => {
    setLoadingPlan(plan);
    try {
      await createPremiumPaymentLink(plan);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingPlan(null);
    }
  };

  // Lọc danh sách giao dịch của user hiện tại
  const myTransactions = useMemo(() => {
    if (!currentUser) return [];
    const requests = premiumRequests || [];
    return requests
      .filter(r => r && r.userId === currentUser.id)
      .sort((a, b) => new Date(b.dateCreated).getTime() - new Date(a.dateCreated).getTime());
  }, [premiumRequests, currentUser]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setStatusMessage({ type: 'error', text: "Kích thước ảnh tối đa là 5MB!" });
      return;
    }
    setFileName(file.name);
    const reader = new FileReader();
    reader.onloadend = () => {
      setManualImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setIsSubmittingManual(true);
    setStatusMessage(null);
    try {
      const planName = selectedPlan === 'lifetime' ? 'Trọn Đời (200k)' : (selectedPlan === 'year' ? '1 Năm (99k)' : '1 Tháng (49k)');
      const newRequest = {
        id: `manual-${Date.now()}`,
        userId: currentUser.id,
        userName: currentUser.name,
        userUsername: currentUser.username,
        receiptImage: manualImage || 'manual_transfer',
        status: 'pending' as const,
        dateCreated: new Date().toISOString(),
        amount: selectedAmount,
        paymentMethod: 'transfer' as const,
        description: manualNotes ? `[Gói ${planName}] ${manualNotes}` : `Yêu cầu kích hoạt Gói ${planName} thủ công`
      };
      await addPremiumRequest(newRequest);
      setManualNotes("");
      setManualImage("");
      setFileName("");
      setIsManualFormOpen(false);
      setStatusMessage({ 
        type: 'success', 
        text: `Gửi yêu cầu kích hoạt Gói ${planName} thành công! Quản trị viên sẽ kiểm tra và kích hoạt cho thầy cô trong giây lát.` 
      });
      // Tự động tắt thông báo sau 8 giây
      setTimeout(() => setStatusMessage(null), 8000);
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: "Có lỗi xảy ra khi gửi yêu cầu. Vui lòng tải lại trang và thử lại." });
    } finally {
      setIsSubmittingManual(false);
    }
  };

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
        type: "trial" as const,
        isLifetime: false,
        label: "Dùng Thử Gói Đăng Ký VIP (3 ngày)",
        expiresAt: expires,
        remainingText: diffDays > 0 ? `${diffDays} ngày ${diffHours} giờ` : `${diffHours} giờ ${diffMins} phút`,
        percentLeft,
        badgeBg: "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400",
        cardBg: "from-amber-500/10 via-yellow-500/5 to-slate-50 dark:from-amber-950/15 dark:via-yellow-950/5 dark:to-slate-900",
        cardBorder: "border-amber-500/20",
      };
    }

    if (isPremiumPaidActive) {
      const expires = new Date(currentUser.premiumExpiresAt!);
      const diffMs = expires.getTime() - now.getTime();
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      const isLifetime = (expires.getFullYear() - now.getFullYear()) > 10;
      const isYearly = diffDays > 35;
      
      const percentLeft = isLifetime ? 100 : Math.max(0, Math.min(100, (diffDays / (isYearly ? 365 : 30)) * 100));

      return {
        type: "premium" as const,
        isLifetime,
        label: isLifetime 
          ? "Hội Viên Gói VIP Trọn Đời (Vĩnh Viễn)" 
          : isYearly 
          ? "Hội Viên Gói VIP 1 Năm" 
          : "Hội Viên Gói VIP 1 Tháng",
        expiresAt: isLifetime ? null : expires,
        remainingText: isLifetime 
          ? "Vĩnh viễn (Trọn đời)" 
          : diffDays > 365 
          ? `${Math.floor(diffDays / 365)} năm ${diffDays % 365} ngày` 
          : `${diffDays} ngày`,
        percentLeft,
        badgeBg: isLifetime 
          ? "bg-purple-500/10 border-purple-500/20 text-purple-600 dark:text-purple-400"
          : "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400",
        cardBg: isLifetime
          ? "from-purple-500/10 via-amber-500/5 to-slate-50 dark:from-purple-950/20 dark:via-amber-950/10 dark:to-slate-900"
          : "from-emerald-500/10 via-indigo-500/5 to-slate-50 dark:from-emerald-950/15 dark:via-indigo-950/5 dark:to-slate-900",
        cardBorder: isLifetime ? "border-purple-500/30" : "border-emerald-500/20",
      };
    }

    return {
      type: "standard" as const,
      isLifetime: false,
      label: "Standard (Miễn Phí)",
      expiresAt: null,
      remainingText: "Chưa kích hoạt gói tính năng",
      percentLeft: 0,
      badgeBg: "bg-slate-150 border-slate-200 text-slate-500 dark:bg-slate-800 dark:border-slate-750 dark:text-slate-400",
      cardBg: "from-slate-50 to-slate-100/50 dark:from-slate-900 dark:to-slate-900/50",
      cardBorder: "border-slate-200 dark:border-slate-800",
    };
  }, [currentUser]);

  if (!currentUser) return null;

  return (
    <div className="space-y-6" id="premium-tab-wrapper">
      {/* HEADER BANNER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-slate-800 dark:text-white uppercase tracking-tight">
              Quản Lý Gói Đăng Ký Hội Viên
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Trải nghiệm toàn bộ tính năng cao cấp không giới hạn giúp vận hành lớp học mượt mà.
          </p>
        </div>
      </div>

      {/* DETAILED STATUS CARD */}
      {subInfo && (
        <div className={`bg-gradient-to-tr ${subInfo.cardBg} border ${subInfo.cardBorder} p-6 sm:p-8 rounded-3xl shadow-md relative overflow-hidden transition-all duration-300`}>
          <div className="absolute right-0 top-0 w-64 h-64 bg-amber-500/5 dark:bg-amber-500/2 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left: Status and Progress */}
            <div className="lg:col-span-7 space-y-5">
              <div className="space-y-2">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 border rounded-full text-[10px] font-black uppercase tracking-wider ${subInfo.badgeBg}`}>
                  Trạng thái: {subInfo.type === "premium" ? "Gói Đăng Ký VIP" : subInfo.type === "trial" ? "Dùng thử miễn phí" : "Tài khoản miễn phí"}
                </span>
                
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 dark:text-white leading-tight">
                  {subInfo.label}
                </h2>
                
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-350 leading-relaxed max-w-lg">
                  {subInfo.type === "trial" 
                    ? "Bạn đang dùng thử miễn phí 3 ngày Gói Đăng Ký VIP với đầy đủ các quyền lợi cao cấp nhất. Vui lòng đăng ký chính thức khi hết hạn để tiếp tục sử dụng đồng bộ đám mây."
                    : subInfo.type === "premium"
                    ? "Gói Đăng Ký VIP của thầy cô hiện đang hoạt động bình thường trên hệ thống đám mây. Mọi dữ liệu lớp học đều được sao lưu tự động và an toàn."
                    : "Hệ thống hỗ trợ 3 ngày dùng thử hoàn toàn miễn phí cho tất cả giáo viên để thẩm định chất lượng, sau đó thầy cô có thể kích hoạt gói VIP tự động an toàn qua chuyển khoản."
                  }
                </p>
              </div>

              {subInfo.type !== "standard" && (
                <div className="space-y-2 pt-1 max-w-md">
                  <div className="flex justify-between items-end text-xs font-bold text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1.5 text-[11px]">
                      Thời gian còn lại: <span className="font-extrabold text-slate-800 dark:text-slate-200">{subInfo.remainingText}</span>
                    </span>
                    {subInfo.expiresAt && (
                      <span className="text-[10px] text-slate-400">
                        Hạn: {subInfo.expiresAt.toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}
                      </span>
                    )}
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-1000 ${
                        subInfo.type === "premium" ? "bg-gradient-to-r from-emerald-500 to-teal-500" : "bg-gradient-to-r from-amber-500 to-yellow-500"
                      }`}
                      style={{ width: `${subInfo.percentLeft}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Right: Payment Card or Option Selector */}
            <div className="lg:col-span-5 bg-white/90 dark:bg-slate-900/80 backdrop-blur-md p-4 sm:p-6 rounded-2xl border border-slate-200/70 dark:border-slate-800/80 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                    Chọn Gói Hội Viên
                  </span>
                  {selectedPlan === 'year' && (
                    <span className="text-[10px] font-black uppercase tracking-wider bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded-full whitespace-nowrap">
                      Tiết kiệm 83%
                    </span>
                  )}
                  {selectedPlan === 'lifetime' && (
                    <span className="text-[10px] font-black uppercase tracking-wider bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded-full whitespace-nowrap">
                      Vĩnh Viễn
                    </span>
                  )}
                </div>

                {/* Plan switch buttons */}
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200/70 dark:border-slate-800/70">
                  <button
                    type="button"
                    onClick={() => setSelectedPlan('month')}
                    className={`py-2 px-1 rounded-lg text-xs font-black transition-all cursor-pointer text-center whitespace-nowrap ${
                      selectedPlan === 'month'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    1 Tháng
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPlan('year')}
                    className={`py-2 px-1 rounded-lg text-xs font-black transition-all cursor-pointer text-center whitespace-nowrap ${
                      selectedPlan === 'year'
                        ? 'bg-amber-500 text-slate-950 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    1 Năm
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPlan('lifetime')}
                    className={`py-2 px-1 rounded-lg text-xs font-black transition-all cursor-pointer text-center whitespace-nowrap ${
                      selectedPlan === 'lifetime'
                        ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    Trọn Đời
                  </button>
                </div>

                {/* Price Display */}
                <div className="p-3 bg-slate-50 dark:bg-slate-950/50 rounded-xl border border-slate-150 dark:border-slate-850 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight whitespace-nowrap">
                        {selectedAmount.toLocaleString("vi-VN")} đ
                      </span>
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {selectedPlan === 'lifetime' ? '/ trọn đời' : (selectedPlan === 'year' ? '/ 1 năm' : '/ tháng')}
                      </span>
                    </div>
                    {selectedPlan === 'year' && (
                      <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 whitespace-nowrap bg-amber-500/10 px-2 py-0.5 rounded-md">
                        ~8.250 đ/tháng
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                    {selectedPlan === 'lifetime' 
                      ? 'Thanh toán 1 lần duy nhất, mở khóa trọn đời mọi tính năng cao cấp không giới hạn.'
                      : selectedPlan === 'year'
                      ? 'Tiết kiệm 83% so với theo tháng, bảo đảm hoạt động thông suốt trọn vẹn cả năm học.'
                      : 'Kích hoạt ngay lập tức qua quét mã QR PayOS tự động 24/7.'}
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                {subInfo.type === "standard" && !currentUser?.hasUsedTrial && (
                  <button
                    type="button"
                    onClick={async () => {
                      await startFreeTrial();
                    }}
                    className="w-full py-2.5 px-4 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-black text-xs uppercase tracking-wider transition-all active:scale-95 cursor-pointer rounded-xl flex items-center justify-center gap-2 shadow-md shadow-amber-500/10 whitespace-nowrap"
                  >
                    Kích hoạt 3 ngày dùng thử (0 VNĐ)
                  </button>
                )}

                <button
                  type="button"
                  disabled={loadingPlan !== null}
                  onClick={() => handleCheckout(selectedPlan)}
                  className={`w-full py-3 px-4 rounded-xl font-black text-xs uppercase tracking-wider transition-all active:scale-95 cursor-pointer shadow-lg flex items-center justify-center ${
                    loadingPlan === selectedPlan
                      ? 'bg-slate-400 cursor-wait text-white'
                      : selectedPlan === 'lifetime'
                      ? 'bg-gradient-to-r from-purple-600 via-indigo-600 to-amber-500 hover:from-purple-700 hover:to-amber-600 text-white'
                      : selectedPlan === 'year'
                      ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 hover:from-amber-600 hover:to-red-600 text-slate-950'
                      : 'bg-gradient-to-r from-indigo-500 via-purple-600 to-pink-500 hover:from-indigo-600 hover:to-pink-600 text-white'
                  }`}
                >
                  {loadingPlan === selectedPlan ? (
                    <span className="flex items-center gap-2">
                      <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      <span>Đang kết nối PayOS...</span>
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-1.5 whitespace-nowrap">
                      <span>{subInfo.type === "premium" ? "Gia hạn" : "Đăng ký"} {selectedPlan === 'lifetime' ? 'Gói Trọn Đời' : selectedPlan === 'year' ? 'Gói Năm' : 'Gói Tháng'}</span>
                      <span className="opacity-90 font-bold">· {selectedAmount.toLocaleString("vi-VN")} đ</span>
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3-TIER PRICING CARDS SECTION */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-black text-amber-500 uppercase tracking-widest block">
              Bảng Giá Ưu Đãi
            </span>
            <h3 className="text-lg sm:text-xl font-black text-slate-850 dark:text-white uppercase tracking-wider">
              Các Gói Đăng Ký VIP Premium
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Kích hoạt tự động tức thì qua quét mã QR PayOS 24/7
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          {/* PLAN 1: THÁNG (49K) */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 flex flex-col justify-between shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-all">
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full whitespace-nowrap">
                  Linh hoạt
                </span>
                <span className="text-xs font-bold text-slate-400 whitespace-nowrap">30 ngày</span>
              </div>

              <div>
                <h4 className="text-base font-black text-slate-850 dark:text-white">Gói VIP 1 Tháng</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Trải nghiệm theo tháng, phù hợp kiểm thử</p>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-2xl border border-slate-150 dark:border-slate-850 space-y-1">
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight whitespace-nowrap">
                    {premiumPrice.toLocaleString('vi-VN')} đ
                  </span>
                  <span className="text-xs font-bold text-slate-400 whitespace-nowrap">/ tháng</span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Chu kỳ gia hạn linh động 30 ngày
                </div>
              </div>

              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-350 border-t border-slate-100 dark:border-slate-800 pt-3.5">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                  <span>Không giới hạn số lượng học sinh</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                  <span>Đồng bộ Cloud đa thiết bị 24/7</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                  <span>Điểm danh QR tốc độ cao</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                  <span>Chế độ chấm điểm ẩn danh công bằng</span>
                </li>
              </ul>
            </div>

            <div className="pt-5">
              <button
                type="button"
                disabled={loadingPlan !== null}
                onClick={() => handleCheckout('month')}
                className="w-full py-3 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-850 dark:text-white font-black text-xs uppercase tracking-wider transition-all active:scale-95 cursor-pointer flex items-center justify-center"
              >
                {loadingPlan === 'month' ? (
                  <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                ) : (
                  <span className="whitespace-nowrap">Đăng ký Gói Tháng · {premiumPrice.toLocaleString('vi-VN')} đ</span>
                )}
              </button>
            </div>
          </div>

          {/* PLAN 2: NĂM (99.000 VNĐ) - POPULAR BEST VALUE */}
          <div className="relative bg-gradient-to-b from-amber-500/10 via-amber-500/5 to-white dark:from-amber-950/25 dark:via-amber-950/10 dark:to-slate-900 rounded-3xl p-5 sm:p-6 border-2 border-amber-500 dark:border-amber-500/80 flex flex-col justify-between shadow-xl shadow-amber-500/10 hover:shadow-2xl hover:shadow-amber-500/15 transition-all">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 text-[10px] font-black uppercase tracking-widest px-3 py-0.5 rounded-full shadow-md whitespace-nowrap">
              Khuyên Dùng • Tiết Kiệm 83%
            </div>

            <div className="space-y-3.5 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-amber-700 dark:text-amber-300 uppercase tracking-widest bg-amber-500/20 px-2.5 py-1 rounded-full border border-amber-500/30 whitespace-nowrap">
                  Trọn Vẹn 1 Năm
                </span>
                <span className="text-xs font-bold text-amber-600 dark:text-amber-400 whitespace-nowrap">365 ngày</span>
              </div>

              <div>
                <h4 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap">
                  <span>Gói VIP 1 Năm</span>
                  <span className="text-[10px] bg-rose-500 text-white font-black px-1.5 py-0.2 rounded whitespace-nowrap">TIẾT KIỆM</span>
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Bảo đảm hoạt động trọn vẹn cả 2 học kỳ</p>
              </div>

              <div className="p-3 bg-amber-500/10 dark:bg-amber-950/40 rounded-2xl border border-amber-500/25 space-y-1">
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400 tracking-tight whitespace-nowrap">
                    {premiumYearPrice.toLocaleString('vi-VN')} đ
                  </span>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">/ 365 ngày</span>
                </div>
                <div className="flex items-center gap-2 flex-wrap text-[11px]">
                  <span className="line-through text-slate-400 font-bold whitespace-nowrap">588.000 đ</span>
                  <span className="font-extrabold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded whitespace-nowrap">
                    Chỉ ~8.250 đ/tháng
                  </span>
                </div>
              </div>

              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300 border-t border-amber-500/20 pt-3.5">
                <li className="flex items-center gap-2 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                  <span>Đầy đủ 100% quyền lợi VIP trong 365 ngày</span>
                </li>
                <li className="flex items-center gap-2 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                  <span>Tiết kiệm 489.000 đ so với gói tháng</span>
                </li>
                <li className="flex items-center gap-2 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                  <span>Sao lưu tự động liên tục 24/7</span>
                </li>
                <li className="flex items-center gap-2 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                  <span>Ưu tiên cập nhật tính năng mới nhất</span>
                </li>
              </ul>
            </div>

            <div className="pt-5">
              <button
                type="button"
                disabled={loadingPlan !== null}
                onClick={() => handleCheckout('year')}
                className="w-full py-3 px-3 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-black text-xs uppercase tracking-wider transition-all active:scale-95 cursor-pointer shadow-md shadow-amber-500/20 flex items-center justify-center"
              >
                {loadingPlan === 'year' ? (
                  <span className="w-3.5 h-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <span className="whitespace-nowrap">Đăng ký Gói Năm · {premiumYearPrice.toLocaleString('vi-VN')} đ</span>
                )}
              </button>
            </div>
          </div>

          {/* PLAN 3: TRỌN ĐỜI (200.000 VNĐ) - LIFETIME LUXURY */}
          <div className="relative bg-gradient-to-b from-purple-500/10 via-indigo-500/5 to-white dark:from-purple-950/25 dark:via-indigo-950/10 dark:to-slate-900 rounded-3xl p-5 sm:p-6 border-2 border-purple-500/70 dark:border-purple-500/50 flex flex-col justify-between shadow-xl shadow-purple-500/10 hover:shadow-2xl hover:shadow-purple-500/15 transition-all">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-[10px] font-black uppercase tracking-widest px-3 py-0.5 rounded-full shadow-md whitespace-nowrap">
              Vĩnh Viễn • 1 Lần Duy Nhất
            </div>

            <div className="space-y-3.5 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-purple-700 dark:text-purple-300 uppercase tracking-widest bg-purple-500/20 px-2.5 py-1 rounded-full border border-purple-500/30 whitespace-nowrap">
                  Mua 1 Lần Dùng Mãi Mãi
                </span>
                <span className="text-xs font-bold text-purple-600 dark:text-purple-400 whitespace-nowrap">Vĩnh viễn</span>
              </div>

              <div>
                <h4 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap">
                  <span>Gói VIP Trọn Đời</span>
                  <span className="text-[10px] bg-purple-600 text-white font-black px-1.5 py-0.2 rounded whitespace-nowrap">LIFETIME</span>
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Không bao giờ hết hạn, mở khóa mọi tính năng</p>
              </div>

              <div className="p-3 bg-purple-500/10 dark:bg-purple-950/40 rounded-2xl border border-purple-500/25 space-y-1">
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-2xl sm:text-3xl font-black text-purple-600 dark:text-purple-400 tracking-tight whitespace-nowrap">
                    {premiumLifetimePrice.toLocaleString('vi-VN')} đ
                  </span>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">/ trọn đời</span>
                </div>
                <div className="text-[11px] font-bold text-purple-600 dark:text-purple-400">
                  <span className="bg-purple-500/10 px-1.5 py-0.5 rounded whitespace-nowrap">
                    Thanh toán 1 lần • Không cần gia hạn
                  </span>
                </div>
              </div>

              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300 border-t border-purple-500/20 pt-3.5">
                <li className="flex items-center gap-2 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500 shrink-0" />
                  <span>Kích hoạt vĩnh viễn không cần gia hạn</span>
                </li>
                <li className="flex items-center gap-2 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500 shrink-0" />
                  <span>Không giới hạn số lượng học sinh</span>
                </li>
                <li className="flex items-center gap-2 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500 shrink-0" />
                  <span>Miễn phí 100% mọi tính năng mới</span>
                </li>
                <li className="flex items-center gap-2 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500 shrink-0" />
                  <span>Huy hiệu Hội viên VIP Vĩnh Viễn</span>
                </li>
              </ul>
            </div>

            <div className="pt-5">
              <button
                type="button"
                disabled={loadingPlan !== null}
                onClick={() => handleCheckout('lifetime')}
                className="w-full py-3 px-3 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:from-purple-700 hover:to-indigo-700 text-white font-black text-xs uppercase tracking-wider transition-all active:scale-95 cursor-pointer shadow-md shadow-purple-500/20 flex items-center justify-center"
              >
                {loadingPlan === 'lifetime' ? (
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <span className="whitespace-nowrap">Kích hoạt Trọn Đời · {premiumLifetimePrice.toLocaleString('vi-VN')} đ</span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* TABLE COMPARISON SECTION - 5 CLEAR COLUMNS, NO ICONS/SVGS */}
      <div className="pt-2 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-black text-slate-800 dark:text-white uppercase tracking-wider">
              Bảng So Sánh Chi Tiết Từng Gói
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Phân chia rành mạch từng gói dịch vụ để thầy cô dễ dàng đối chiếu
            </p>
          </div>
          <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/60 dark:border-indigo-800/60 px-2.5 py-1 rounded-full md:hidden self-start flex items-center gap-1.5 whitespace-nowrap">
            <span>👉</span> Vuốt ngang xem toàn bộ bảng
          </span>
        </div>

        <div className="overflow-hidden border border-slate-200 dark:border-slate-800 rounded-3xl bg-white dark:bg-slate-900 shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/70">
                  <th className="sticky left-0 z-20 bg-slate-50 dark:bg-slate-950 p-4 sm:p-5 text-xs font-black text-slate-600 dark:text-slate-400 uppercase tracking-wider min-w-[200px] sm:min-w-[240px] shadow-[2px_0_5px_rgba(0,0,0,0.04)]">
                    Tính năng & Quyền lợi
                  </th>
                  <th className="p-4 sm:p-5 text-xs font-black text-slate-600 dark:text-slate-400 uppercase tracking-wider text-center min-w-[120px]">
                    Gói Thường
                    <span className="block text-[11px] font-semibold text-slate-400 dark:text-slate-500 mt-0.5 whitespace-nowrap">Miễn Phí</span>
                  </th>
                  <th className="p-4 sm:p-5 text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider text-center min-w-[130px] bg-slate-100/60 dark:bg-slate-800/40">
                    Gói 1 Tháng
                    <span className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mt-0.5 whitespace-nowrap">{premiumPrice.toLocaleString('vi-VN')} đ</span>
                  </th>
                  <th className="p-4 sm:p-5 text-xs font-black text-amber-600 dark:text-amber-400 uppercase tracking-wider text-center min-w-[140px] bg-amber-500/10 dark:bg-amber-500/5">
                    Gói VIP 1 Năm
                    <span className="block text-[11px] font-black text-amber-700 dark:text-amber-300 mt-0.5 whitespace-nowrap">{premiumYearPrice.toLocaleString('vi-VN')} đ</span>
                    <span className="inline-block text-[9px] font-bold text-rose-500 uppercase tracking-wider bg-rose-500/10 px-1.5 py-0.2 rounded mt-0.5 whitespace-nowrap">Tiết kiệm 83%</span>
                  </th>
                  <th className="p-4 sm:p-5 text-xs font-black text-purple-600 dark:text-purple-400 uppercase tracking-wider text-center min-w-[140px] bg-purple-500/10 dark:bg-purple-500/5">
                    Gói VIP Trọn Đời
                    <span className="block text-[11px] font-black text-purple-700 dark:text-purple-300 mt-0.5 whitespace-nowrap">{premiumLifetimePrice.toLocaleString('vi-VN')} đ</span>
                    <span className="inline-block text-[9px] font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider bg-purple-500/10 px-1.5 py-0.2 rounded mt-0.5 whitespace-nowrap">Vĩnh viễn</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150 dark:divide-slate-850 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300">
                {/* 1: Giá đăng ký */}
                <tr className="bg-slate-50/40 dark:bg-slate-950/20 hover:bg-slate-50 dark:hover:bg-slate-950/40 transition-colors">
                  <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-[2px_0_5px_rgba(0,0,0,0.04)]">
                    <div className="font-black text-slate-900 dark:text-white">Mức phí thanh toán</div>
                    <div className="text-[11px] font-normal text-slate-400 mt-0.5">Chi phí niêm yết theo chu kỳ</div>
                  </td>
                  <td className="p-4 sm:p-5 text-center text-slate-500 font-extrabold">
                    0 đ
                    <span className="block text-[10px] font-normal text-slate-400 whitespace-nowrap">Miễn phí trọn đời</span>
                  </td>
                  <td className="p-4 sm:p-5 text-center font-extrabold text-slate-800 dark:text-slate-200 bg-slate-100/30 dark:bg-slate-800/20">
                    {premiumPrice.toLocaleString('vi-VN')} đ
                    <span className="block text-[10px] font-normal text-slate-400 whitespace-nowrap">/ 1 Tháng</span>
                  </td>
                  <td className="p-4 sm:p-5 text-center font-black text-amber-600 dark:text-amber-400 bg-amber-500/5 dark:bg-amber-500/2">
                    {premiumYearPrice.toLocaleString('vi-VN')} đ
                    <span className="block text-[10px] font-normal text-slate-400 whitespace-nowrap">~8.250 đ/tháng</span>
                  </td>
                  <td className="p-4 sm:p-5 text-center font-black text-purple-600 dark:text-purple-400 bg-purple-500/5 dark:bg-purple-500/2">
                    {premiumLifetimePrice.toLocaleString('vi-VN')} đ
                    <span className="block text-[10px] font-normal text-slate-400 whitespace-nowrap">1 Lần duy nhất</span>
                  </td>
                </tr>

                {/* 2: Thời hạn */}
                <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-colors">
                  <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-[2px_0_5px_rgba(0,0,0,0.04)]">
                    <div className="font-black text-slate-800 dark:text-white">Thời hạn hiệu lực</div>
                    <div className="text-[11px] font-normal text-slate-400 mt-0.5">Thời gian duy trì tài khoản VIP</div>
                  </td>
                  <td className="p-4 sm:p-5 text-center text-slate-500 whitespace-nowrap">Vĩnh viễn</td>
                  <td className="p-4 sm:p-5 text-center text-slate-700 dark:text-slate-300 bg-slate-100/30 dark:bg-slate-800/20 whitespace-nowrap">30 ngày</td>
                  <td className="p-4 sm:p-5 text-center font-bold text-amber-600 dark:text-amber-400 bg-amber-500/5 dark:bg-amber-500/2 whitespace-nowrap">365 ngày</td>
                  <td className="p-4 sm:p-5 text-center font-bold text-purple-600 dark:text-purple-400 bg-purple-500/5 dark:bg-purple-500/2 whitespace-nowrap">Vĩnh viễn</td>
                </tr>

                {/* 3: Giới hạn học sinh */}
                <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-colors">
                  <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-[2px_0_5px_rgba(0,0,0,0.04)]">
                    <div className="font-black text-slate-800 dark:text-white">Số lượng học sinh quản lý</div>
                    <div className="text-[11px] font-normal text-slate-400 mt-0.5">Dung lượng hồ sơ học sinh</div>
                  </td>
                  <td className="p-4 sm:p-5 text-center text-slate-500 whitespace-nowrap">Tối đa 15 em</td>
                  <td className="p-4 sm:p-5 text-center text-emerald-600 dark:text-emerald-400 font-black bg-slate-100/30 dark:bg-slate-800/20 whitespace-nowrap">Không giới hạn</td>
                  <td className="p-4 sm:p-5 text-center text-emerald-600 dark:text-emerald-400 font-black bg-amber-500/5 dark:bg-amber-500/2 whitespace-nowrap">Không giới hạn</td>
                  <td className="p-4 sm:p-5 text-center text-emerald-600 dark:text-emerald-400 font-black bg-purple-500/5 dark:bg-purple-500/2 whitespace-nowrap">Không giới hạn</td>
                </tr>

                {/* 4: Sao lưu Cloud */}
                <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-colors">
                  <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-[2px_0_5px_rgba(0,0,0,0.04)]">
                    <div className="font-black text-slate-800 dark:text-white">Sao lưu & Đồng bộ đám mây</div>
                    <div className="text-[11px] font-normal text-slate-400 mt-0.5">Sao lưu máy chủ, đăng nhập đa máy</div>
                  </td>
                  <td className="p-4 sm:p-5 text-center text-rose-500 whitespace-nowrap">Chỉ lưu cục bộ</td>
                  <td className="p-4 sm:p-5 text-center text-emerald-600 dark:text-emerald-400 font-black bg-slate-100/30 dark:bg-slate-800/20 whitespace-nowrap">Tự động Cloud 24/7</td>
                  <td className="p-4 sm:p-5 text-center text-emerald-600 dark:text-emerald-400 font-black bg-amber-500/5 dark:bg-amber-500/2 whitespace-nowrap">Tự động Cloud 24/7</td>
                  <td className="p-4 sm:p-5 text-center text-emerald-600 dark:text-emerald-400 font-black bg-purple-500/5 dark:bg-purple-500/2 whitespace-nowrap">Tự động Cloud 24/7</td>
                </tr>

                {/* 5: Điểm danh QR */}
                <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-colors">
                  <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-[2px_0_5px_rgba(0,0,0,0.04)]">
                    <div className="font-black text-slate-800 dark:text-white">Điểm danh quét camera QR</div>
                    <div className="text-[11px] font-normal text-slate-400 mt-0.5">Tốc độ quét nhanh chống gian lận</div>
                  </td>
                  <td className="p-4 sm:p-5 text-center text-slate-400 whitespace-nowrap">Không hỗ trợ</td>
                  <td className="p-4 sm:p-5 text-center text-emerald-600 dark:text-emerald-400 font-black bg-slate-100/30 dark:bg-slate-800/20 whitespace-nowrap">Có hỗ trợ</td>
                  <td className="p-4 sm:p-5 text-center text-emerald-600 dark:text-emerald-400 font-black bg-amber-500/5 dark:bg-amber-500/2 whitespace-nowrap">Có hỗ trợ</td>
                  <td className="p-4 sm:p-5 text-center text-emerald-600 dark:text-emerald-400 font-black bg-purple-500/5 dark:bg-purple-500/2 whitespace-nowrap">Có hỗ trợ</td>
                </tr>

                {/* 6: Nhận xét & Trừ buổi */}
                <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-colors">
                  <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-[2px_0_5px_rgba(0,0,0,0.04)]">
                    <div className="font-black text-slate-800 dark:text-white">Nhận xét & Trừ buổi học phí</div>
                    <div className="text-[11px] font-normal text-slate-400 mt-0.5">Tự động trừ số buổi và nhận xét mẫu</div>
                  </td>
                  <td className="p-4 sm:p-5 text-center text-slate-400 whitespace-nowrap">Thủ công từng em</td>
                  <td className="p-4 sm:p-5 text-center text-emerald-600 dark:text-emerald-400 font-black bg-slate-100/30 dark:bg-slate-800/20 whitespace-nowrap">Tự động hóa</td>
                  <td className="p-4 sm:p-5 text-center text-emerald-600 dark:text-emerald-400 font-black bg-amber-500/5 dark:bg-amber-500/2 whitespace-nowrap">Tự động hóa</td>
                  <td className="p-4 sm:p-5 text-center text-emerald-600 dark:text-emerald-400 font-black bg-purple-500/5 dark:bg-purple-500/2 whitespace-nowrap">Tự động hóa</td>
                </tr>

                {/* 7: Mẫu in & QR */}
                <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-colors">
                  <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-[2px_0_5px_rgba(0,0,0,0.04)]">
                    <div className="font-black text-slate-800 dark:text-white">Tùy biến phiếu & QR Ngân hàng</div>
                    <div className="text-[11px] font-normal text-slate-400 mt-0.5">Logo riêng, tên trung tâm & hotline</div>
                  </td>
                  <td className="p-4 sm:p-5 text-center text-slate-400 whitespace-nowrap">Mặc định</td>
                  <td className="p-4 sm:p-5 text-center text-emerald-600 dark:text-emerald-400 font-black bg-slate-100/30 dark:bg-slate-800/20 whitespace-nowrap">Tùy biến riêng</td>
                  <td className="p-4 sm:p-5 text-center text-emerald-600 dark:text-emerald-400 font-black bg-amber-500/5 dark:bg-amber-500/2 whitespace-nowrap">Tùy biến riêng</td>
                  <td className="p-4 sm:p-5 text-center text-emerald-600 dark:text-emerald-400 font-black bg-purple-500/5 dark:bg-purple-500/2 whitespace-nowrap">Tùy biến riêng</td>
                </tr>

                {/* 8: Cập nhật & AI */}
                <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-colors">
                  <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-[2px_0_5px_rgba(0,0,0,0.04)]">
                    <div className="font-black text-slate-800 dark:text-white">Cập nhật tính năng & AI</div>
                    <div className="text-[11px] font-normal text-slate-400 mt-0.5">Quyền truy cập tính năng AI tương lai</div>
                  </td>
                  <td className="p-4 sm:p-5 text-center text-slate-400 whitespace-nowrap">Cơ bản</td>
                  <td className="p-4 sm:p-5 text-center text-slate-700 dark:text-slate-300 bg-slate-100/30 dark:bg-slate-800/20 whitespace-nowrap">Trong hạn gói</td>
                  <td className="p-4 sm:p-5 text-center text-amber-600 dark:text-amber-400 font-black bg-amber-500/5 dark:bg-amber-500/2 whitespace-nowrap">Ưu tiên cập nhật</td>
                  <td className="p-4 sm:p-5 text-center text-purple-600 dark:text-purple-400 font-black bg-purple-500/5 dark:bg-purple-500/2 whitespace-nowrap">Trọn đời mọi tính năng</td>
                </tr>

                {/* 9: Hỗ trợ kỹ thuật */}
                <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-colors">
                  <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-[2px_0_5px_rgba(0,0,0,0.04)]">
                    <div className="font-black text-slate-800 dark:text-white">Kênh hỗ trợ kỹ thuật</div>
                    <div className="text-[11px] font-normal text-slate-400 mt-0.5">Tốc độ và quyền ưu tiên hỗ trợ</div>
                  </td>
                  <td className="p-4 sm:p-5 text-center text-slate-400 whitespace-nowrap">Cộng đồng</td>
                  <td className="p-4 sm:p-5 text-center text-slate-700 dark:text-slate-300 bg-slate-100/30 dark:bg-slate-800/20 whitespace-nowrap">Tiêu chuẩn</td>
                  <td className="p-4 sm:p-5 text-center text-amber-600 dark:text-amber-400 font-bold bg-amber-500/5 dark:bg-amber-500/2 whitespace-nowrap">Ưu tiên nhanh</td>
                  <td className="p-4 sm:p-5 text-center text-purple-600 dark:text-purple-400 font-bold bg-purple-500/5 dark:bg-purple-500/2 whitespace-nowrap">Ưu tiên cao nhất 24/7</td>
                </tr>

                {/* 10: Action row */}
                <tr className="bg-slate-50/80 dark:bg-slate-950/50">
                  <td className="sticky left-0 z-10 bg-slate-50 dark:bg-slate-950 p-4 sm:p-5 font-black text-slate-700 dark:text-slate-300 shadow-[2px_0_5px_rgba(0,0,0,0.04)]">
                    Lựa chọn đăng ký
                  </td>
                  <td className="p-4 sm:p-5 text-center">
                    <span className="text-xs text-slate-400 font-bold whitespace-nowrap">Mặc định</span>
                  </td>
                  <td className="p-4 sm:p-5 text-center bg-slate-100/40 dark:bg-slate-800/30">
                    <button
                      type="button"
                      disabled={loadingPlan !== null}
                      onClick={() => handleCheckout('month')}
                      className="w-full py-2.5 px-3 rounded-xl bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer transition-all active:scale-95 whitespace-nowrap"
                    >
                      Chọn Gói Tháng
                    </button>
                  </td>
                  <td className="p-4 sm:p-5 text-center bg-amber-500/10 dark:bg-amber-500/5">
                    <button
                      type="button"
                      disabled={loadingPlan !== null}
                      onClick={() => handleCheckout('year')}
                      className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black cursor-pointer transition-all active:scale-95 whitespace-nowrap"
                    >
                      Chọn Gói Năm
                    </button>
                  </td>
                  <td className="p-4 sm:p-5 text-center bg-purple-500/10 dark:bg-purple-500/5">
                    <button
                      type="button"
                      disabled={loadingPlan !== null}
                      onClick={() => handleCheckout('lifetime')}
                      className="w-full py-2.5 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black cursor-pointer transition-all active:scale-95 whitespace-nowrap"
                    >
                      Chọn Trọn Đời
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* LỊCH SỬ GIAO DỊCH VÀ THANH TOÁN */}
      <div className="pt-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800 pt-6">
          <div>
            <h3 className="text-base font-black text-slate-800 dark:text-white uppercase tracking-wider">
              Lịch Sử Giao Dịch & Thanh Toán
            </h3>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
              Xem lại danh sách tất cả hóa đơn tự động PayOS của thầy cô.
            </p>
          </div>
        </div>

        {/* Inline Status Message */}
        {statusMessage && (
          <div className={`p-4 rounded-xl text-xs font-bold leading-relaxed border ${
            statusMessage.type === 'success' 
              ? 'bg-emerald-500/10 border-emerald-500/15 text-emerald-600 dark:text-emerald-400' 
              : 'bg-rose-500/10 border-rose-500/15 text-rose-600 dark:text-rose-400'
          }`}>
            {statusMessage.text}
          </div>
        )}

        {/* Bảng danh sách lịch sử */}
        <div className="overflow-hidden border border-slate-150 dark:border-slate-850 rounded-2xl bg-white dark:bg-slate-900 shadow-xs">
          {myTransactions.length === 0 ? (
            <div className="p-10 text-center space-y-1.5">
              <p className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400">
                Thầy cô chưa có giao dịch nào trên tài khoản này.
              </p>
              <p className="text-[11px] text-slate-450">
                Mọi đơn hàng tự động PayOS sẽ hiển thị chi tiết tại đây.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-150 dark:border-slate-850 bg-slate-50/50 dark:bg-slate-950/20 text-slate-400 dark:text-slate-550">
                    <th className="p-3 sm:p-4 text-[10px] font-black uppercase tracking-wider">Mã đơn / Giao dịch</th>
                    <th className="p-3 sm:p-4 text-[10px] font-black uppercase tracking-wider">Phương thức</th>
                    <th className="p-3 sm:p-4 text-[10px] font-black uppercase tracking-wider">Số tiền</th>
                    <th className="p-3 sm:p-4 text-[10px] font-black uppercase tracking-wider">Ngày gửi</th>
                    <th className="p-3 sm:p-4 text-[10px] font-black uppercase tracking-wider text-center">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-850 text-xs font-bold text-slate-700 dark:text-slate-300">
                  {myTransactions.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/10 transition-colors">
                      <td className="p-3 sm:p-4">
                        <div className="font-mono text-[11px] text-slate-800 dark:text-white">
                          #{item.id.replace("manual-", "").replace("payos-", "").slice(0, 16)}
                        </div>
                        {item.description && (
                          <div className="text-[10px] font-normal text-slate-400 dark:text-slate-500 mt-0.5 truncate max-w-[220px]">
                            {item.description}
                          </div>
                        )}
                      </td>
                      <td className="p-3 sm:p-4 font-normal text-slate-500 dark:text-slate-400">
                        {item.paymentMethod === 'payos' ? (
                          <span className="inline-flex items-center gap-1">
                            Cổng chuyển khoản tự động
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            Chuyển khoản thủ công
                          </span>
                        )}
                        {item.receiptImage && item.receiptImage !== 'payos' && item.receiptImage !== 'manual_admin' && (
                          <button
                            type="button"
                            onClick={() => {
                              const newTab = window.open();
                              if (newTab) {
                                newTab.document.write(`<img src="${item.receiptImage}" style="max-width:100%; max-height:100vh; display:block; margin:auto; background:#111; padding:20px; box-sizing:border-box;" />`);
                              }
                            }}
                            className="ml-1 text-[9px] font-black text-indigo-500 hover:underline uppercase block text-left mt-1 cursor-pointer"
                          >
                            [Xem ảnh biên lai]
                          </button>
                        )}
                      </td>
                      <td className="p-3 sm:p-4 text-slate-900 dark:text-white font-extrabold">
                        {(item.amount || 49000).toLocaleString("vi-VN")} đ
                      </td>
                      <td className="p-3 sm:p-4 text-slate-400 dark:text-slate-500 font-normal">
                        {new Date(item.dateCreated).toLocaleString("vi-VN", {
                          dateStyle: "short",
                          timeStyle: "short"
                        })}
                      </td>
                      <td className="p-3 sm:p-4 text-center">
                        {item.status === 'approved' && (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400">
                            Thành công
                          </span>
                        )}
                        {item.status === 'pending' && (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-[10px] font-black uppercase text-amber-600 dark:text-amber-400">
                            Chờ duyệt
                          </span>
                        )}
                        {item.status === 'rejected' && (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/25 text-[10px] font-black uppercase text-rose-500">
                            Từ chối
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
