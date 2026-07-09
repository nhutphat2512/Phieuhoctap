import React, { useMemo, useState } from "react";
import { 
  Crown, Sparkles, Check, Clock, CreditCard, ShieldCheck, 
  HelpCircle, AlertTriangle, ChevronRight, Zap, QrCode, Lock
} from "lucide-react";
import { useStore, isUserPremium } from "../../store";

export function PremiumTab() {
  const { currentUser, config, startFreeTrial, createPremiumPaymentLink, premiumRequests, addPremiumRequest } = useStore();

  const [isManualFormOpen, setIsManualFormOpen] = useState(false);
  const [manualNotes, setManualNotes] = useState("");
  const [manualImage, setManualImage] = useState("");
  const [fileName, setFileName] = useState("");
  const [isSubmittingManual, setIsSubmittingManual] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const premiumPrice = useMemo(() => {
    const rawPrice = config?.premiumPrice ?? 49000;
    return rawPrice <= 1000 ? rawPrice * 1000 : rawPrice;
  }, [config]);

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
      const newRequest = {
        id: `manual-${Date.now()}`,
        userId: currentUser.id,
        userName: currentUser.name,
        userUsername: currentUser.username,
        receiptImage: manualImage || 'manual_transfer',
        status: 'pending' as const,
        dateCreated: new Date().toISOString(),
        amount: premiumPrice,
        paymentMethod: 'transfer' as const,
        description: manualNotes || "Yêu cầu kích hoạt thủ công"
      };
      await addPremiumRequest(newRequest);
      setManualNotes("");
      setManualImage("");
      setFileName("");
      setIsManualFormOpen(false);
      setStatusMessage({ 
        type: 'success', 
        text: "Gửi yêu cầu kích hoạt thành công! Quản trị viên sẽ phê duyệt và kích hoạt tài khoản VIP của thầy cô trong giây lát." 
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
      
      const percentLeft = Math.max(0, Math.min(100, (diffDays / 30) * 100));

      return {
        type: "premium" as const,
        label: "Hội Viên Gói Đăng Ký VIP",
        expiresAt: expires,
        remainingText: `${diffDays} ngày`,
        percentLeft,
        badgeBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400",
        cardBg: "from-emerald-500/10 via-indigo-500/5 to-slate-50 dark:from-emerald-950/15 dark:via-indigo-950/5 dark:to-slate-900",
        cardBorder: "border-emerald-500/20",
      };
    }

    return {
      type: "standard" as const,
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
                    : "Hệ thống hỗ trợ 3 ngày dùng thử hoàn toàn miễn phí cho tất cả giáo viên để thẩm định chất lượng, sau đó thầy cô có thể kích hoạt gói VIP tự động an toàn qua VietQR PayOS."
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
            <div className="lg:col-span-5 bg-white/70 dark:bg-slate-900/60 backdrop-blur-md p-5 sm:p-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/60 flex flex-col justify-between space-y-4">
              <div className="space-y-1.5 text-center lg:text-left">
                <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                  Đăng ký hội viên VIP
                </span>
                <div className="flex items-baseline justify-center lg:justify-start gap-1">
                  <span className="text-2xl sm:text-3xl font-black text-emerald-500 dark:text-emerald-400">
                    {premiumPrice.toLocaleString("vi-VN")} đ
                  </span>
                  <span className="text-xs font-bold text-slate-400">/ Tháng</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  Tự động kích hoạt ngay lập tức qua cổng VietQR PayOS cực kỳ nhanh gọn 24/7. Hỗ trợ thanh toán mọi ngân hàng Việt Nam.
                </p>
              </div>

              <div className="space-y-2 pt-2">
                {subInfo.type === "standard" && !currentUser?.hasUsedTrial && (
                  <button
                    type="button"
                    onClick={async () => {
                      await startFreeTrial();
                    }}
                    className="w-full py-3 px-4 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-black text-xs uppercase tracking-wider transition-all active:scale-95 cursor-pointer rounded-xl flex items-center justify-center gap-2 shadow-md shadow-amber-500/10"
                  >
                    Kích hoạt 3 ngày dùng thử (0đ)
                  </button>
                )}

                <button
                  type="button"
                  onClick={async () => {
                    await createPremiumPaymentLink();
                  }}
                  className="w-full py-3 px-4 bg-gradient-to-r from-indigo-500 via-purple-600 to-pink-500 hover:from-indigo-600 hover:to-pink-600 text-white rounded-xl font-black text-xs uppercase tracking-wider transition-all active:scale-95 cursor-pointer shadow-lg flex items-center justify-center gap-2"
                >
                  {subInfo.type === "premium" ? "Gia hạn thêm tháng mới" : "Đăng ký Gói VIP ngay"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TABLE COMPARISON SECTION */}
      <div className="pt-2 space-y-4">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-black text-slate-800 dark:text-white uppercase tracking-wider">
            Bảng So Sánh Quyền Lợi Hai Gói
          </h3>
        </div>

        <div className="overflow-hidden border border-slate-200 dark:border-slate-800 rounded-3xl bg-white dark:bg-slate-900 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40">
                  <th className="p-4 sm:p-5 text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider w-[40%]">
                    Tính năng & Quyền lợi
                  </th>
                  <th className="p-4 sm:p-5 text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider text-center w-[30%]">
                    Gói Thường (Miễn Phí)
                  </th>
                  <th className="p-4 sm:p-5 text-xs font-black text-amber-600 dark:text-amber-400 uppercase tracking-wider text-center bg-amber-500/5 dark:bg-amber-500/2 w-[30%]">
                    Gói VIP (Đăng ký)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150 dark:divide-slate-850 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300">
                {/* 1 */}
                <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-colors">
                  <td className="p-4 sm:p-5">
                    <div className="font-extrabold text-slate-800 dark:text-white">Giới hạn học sinh quản lý</div>
                    <div className="text-[11px] font-normal text-slate-400 mt-0.5">Số lượng tối đa học sinh có thể lưu trữ trong danh sách</div>
                  </td>
                  <td className="p-4 sm:p-5 text-center text-slate-500">Tối đa 15 học sinh</td>
                  <td className="p-4 sm:p-5 text-center text-emerald-600 dark:text-emerald-400 font-extrabold bg-amber-500/5 dark:bg-amber-500/2">
                    Không giới hạn
                  </td>
                </tr>

                {/* 2 */}
                <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-colors">
                  <td className="p-4 sm:p-5">
                    <div className="font-extrabold text-slate-800 dark:text-white">Sao lưu & Đồng bộ đám mây</div>
                    <div className="text-[11px] font-normal text-slate-400 mt-0.5">Sao lưu tự động lên đám mây bảo mật, đăng nhập đa thiết bị</div>
                  </td>
                  <td className="p-4 sm:p-5 text-center text-rose-500/80">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/15 text-[10px] font-black uppercase">
                      Chỉ Offline
                    </span>
                  </td>
                  <td className="p-4 sm:p-5 text-center bg-amber-500/5 dark:bg-amber-500/2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[10px] font-black uppercase">
                      Tự động 24/7
                    </span>
                  </td>
                </tr>

                {/* 3 */}
                <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-colors">
                  <td className="p-4 sm:p-5">
                    <div className="font-extrabold text-slate-800 dark:text-white">Điểm danh thông minh (Camera QR)</div>
                    <div className="text-[11px] font-normal text-slate-400 mt-0.5">Quét thẻ QR của học sinh bằng camera trước/sau cực nhanh</div>
                  </td>
                  <td className="p-4 sm:p-5 text-center text-slate-400">Không hỗ trợ</td>
                  <td className="p-4 sm:p-5 text-center text-emerald-600 dark:text-emerald-400 font-extrabold bg-amber-500/5 dark:bg-amber-500/2">
                    Đầy đủ 100%
                  </td>
                </tr>

                {/* 4 */}
                <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-colors">
                  <td className="p-4 sm:p-5">
                    <div className="font-extrabold text-slate-800 dark:text-white">Nhận xét & trừ buổi học phí</div>
                    <div className="text-[11px] font-normal text-slate-400 mt-0.5">Tự động trừ số buổi học và tạo nhận xét mẫu nhanh</div>
                  </td>
                  <td className="p-4 sm:p-5 text-center text-slate-400">Thủ công từng em</td>
                  <td className="p-4 sm:p-5 text-center text-emerald-600 dark:text-emerald-400 font-extrabold bg-amber-500/5 dark:bg-amber-500/2">
                    Tự động hóa
                  </td>
                </tr>

                {/* 5 */}
                <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-colors">
                  <td className="p-4 sm:p-5">
                    <div className="font-extrabold text-slate-800 dark:text-white">In phiếu học tập & QR Ngân hàng</div>
                    <div className="text-[11px] font-normal text-slate-400 mt-0.5">Tùy biến tên trung tâm, slogan, địa chỉ, số điện thoại & logo riêng</div>
                  </td>
                  <td className="p-4 sm:p-5 text-center text-slate-400">Dùng mẫu hệ thống</td>
                  <td className="p-4 sm:p-5 text-center text-emerald-600 dark:text-emerald-400 font-extrabold bg-amber-500/5 dark:bg-amber-500/2">
                    Thiết kế riêng
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 💳 LỊCH SỬ GIAO DỊCH VÀ THANH TOÁN */}
      <div className="pt-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800 pt-6">
          <div>
            <h3 className="text-base font-black text-slate-800 dark:text-white uppercase tracking-wider">
              Lịch Sử Giao Dịch & Thanh Toán
            </h3>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
              Xem lại danh sách tất cả hóa đơn tự động PayOS và yêu cầu kích hoạt thủ công của thầy cô.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsManualFormOpen(!isManualFormOpen);
              setStatusMessage(null);
            }}
            className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 font-extrabold text-xs tracking-wide rounded-xl flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
          >
            {isManualFormOpen ? "Đóng form gửi" : "Kích hoạt thủ công qua chuyển khoản"}
          </button>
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

        {/* Form kích hoạt thủ công */}
        {isManualFormOpen && (
          <form onSubmit={handleManualSubmit} className="bg-slate-50/50 dark:bg-slate-950/20 border border-slate-200/60 dark:border-slate-800/60 rounded-3xl p-5 sm:p-6 space-y-4 animate-in fade-in duration-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Cột 1: Thông tin chuyển khoản */}
              <div className="space-y-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 p-4 rounded-2xl">
                <span className="text-[10px] font-black text-amber-600 dark:text-amber-400 uppercase tracking-widest block">
                  Thông tin Chuyển Khoản Ngân Hàng
                </span>
                <div className="text-xs space-y-2 text-slate-600 dark:text-slate-300">
                  <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/50 pb-1.5">
                    <span className="text-slate-450">Ngân hàng:</span>
                    <span className="font-extrabold text-slate-850 dark:text-white">{config?.premiumBankName || 'MB Bank'}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/50 pb-1.5">
                    <span className="text-slate-450">Số tài khoản:</span>
                    <span className="font-mono font-extrabold text-slate-900 dark:text-white select-all">{config?.premiumAccountNo || '0012512049999'}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/50 pb-1.5">
                    <span className="text-slate-450">Chủ tài khoản:</span>
                    <span className="font-extrabold uppercase text-slate-850 dark:text-white">{config?.premiumAccountName || 'DOAN NHUT PHAT'}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 dark:border-slate-800/50 pb-1.5">
                    <span className="text-slate-450">Số tiền:</span>
                    <span className="font-extrabold text-emerald-500">{premiumPrice.toLocaleString("vi-VN")} đ</span>
                  </div>
                  <div className="flex flex-col gap-1 pt-1">
                    <span className="text-slate-450 text-[11px]">Nội dung chuyển khoản chuẩn:</span>
                    <span className="font-mono font-extrabold text-amber-600 dark:text-amber-400 select-all bg-amber-550/5 dark:bg-amber-500/2 px-2.5 py-1.5 rounded-lg border border-amber-500/10 text-center text-xs">
                      {config?.premiumActivationCode || 'PREMIUM49K'} {currentUser.username}
                    </span>
                  </div>
                </div>
              </div>

              {/* Cột 2: Form Upload & Gửi */}
              <div className="space-y-3.5">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black uppercase text-slate-500 dark:text-slate-400 tracking-wider block">
                    Mã giao dịch hoặc Ghi chú chuyển khoản
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: MB-123456 hoặc Số tài khoản của thầy cô..."
                    value={manualNotes}
                    onChange={(e) => setManualNotes(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:text-white font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-black uppercase text-slate-500 dark:text-slate-400 tracking-wider block">
                    Ảnh chụp biên lai chuyển khoản (Tùy chọn)
                  </label>
                  <div className="relative border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-4 transition-all hover:bg-slate-50/50 dark:hover:bg-slate-950/20 text-center">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                    {manualImage ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 truncate max-w-[200px]">
                          {fileName || "Đã chọn ảnh biên lai"}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            setManualImage("");
                            setFileName("");
                          }}
                          className="text-[10px] font-black text-rose-500 uppercase hover:underline cursor-pointer relative z-10"
                        >
                          Xóa ảnh
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                          Kéo thả hoặc click chọn file ảnh
                        </p>
                        <p className="text-[10px] text-slate-450">
                          Hỗ trợ PNG, JPG, WEBP tối đa 5MB
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingManual}
                  className="w-full py-2.5 px-4 bg-indigo-500 hover:bg-indigo-600 disabled:bg-slate-300 text-white rounded-xl font-black text-xs uppercase tracking-wider transition-all active:scale-95 cursor-pointer shadow-md shadow-indigo-500/10 flex items-center justify-center gap-1"
                >
                  {isSubmittingManual ? "Đang gửi yêu cầu..." : "Gửi yêu cầu kích hoạt VIP"}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Bảng danh sách lịch sử */}
        <div className="overflow-hidden border border-slate-150 dark:border-slate-850 rounded-2xl bg-white dark:bg-slate-900 shadow-xs">
          {myTransactions.length === 0 ? (
            <div className="p-10 text-center space-y-1.5">
              <p className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400">
                Thầy cô chưa có giao dịch nào trên tài khoản này.
              </p>
              <p className="text-[11px] text-slate-450">
                Mọi đơn hàng tự động PayOS hoặc yêu cầu thủ công sẽ hiển thị chi tiết tại đây.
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
                            Cổng VietQR PayOS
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
