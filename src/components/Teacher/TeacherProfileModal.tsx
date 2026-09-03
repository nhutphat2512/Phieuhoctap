import React, { useState, useRef, useEffect } from "react";
import { useStore, isUserPremium } from "../../store";
import { sha256Sync, validatePassword } from "../../utils/hash";
import {
  X,
  CreditCard,
  Upload,
  User,
  Palette,
  Crown,
  Check,
  ChevronDown,
  Clock,
  Sparkles,
  Lock,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  AlertCircle,
  Bell,
  Megaphone,
  CheckCircle2,
  GraduationCap,
  CalendarClock,
  ShieldAlert,
  Laptop,
} from "lucide-react";
import jsQR from "jsqr";
import QRCode from "qrcode";
import { SessionDeviceManager } from "../Admin/SessionDeviceManager";

export const VIET_BANKS = [
  {
    bin: "",
    shortName: "NONE",
    name: "Không cấu hình ngân hàng",
    logo: "",
  },
  {
    bin: "970415",
    shortName: "VietinBank",
    name: "Ngân hàng TMCP Công thương Việt Nam",
    logo: "https://cdn.vietqr.io/img/ICB.png",
  },
  {
    bin: "970436",
    shortName: "Vietcombank",
    name: "Ngân hàng TMCP Ngoại Thương Việt Nam",
    logo: "https://cdn.vietqr.io/img/VCB.png",
  },
  {
    bin: "970418",
    shortName: "BIDV",
    name: "Ngân hàng TMCP Đầu tư và Phát triển Việt Nam",
    logo: "https://cdn.vietqr.io/img/BIDV.png",
  },
  {
    bin: "970405",
    shortName: "Agribank",
    name: "Ngân hàng Nông nghiệp và Phát triển Nông thôn Việt Nam",
    logo: "https://cdn.vietqr.io/img/VBA.png",
  },
  {
    bin: "970448",
    shortName: "OCB",
    name: "Ngân hàng TMCP Phương Đông",
    logo: "https://cdn.vietqr.io/img/OCB.png",
  },
  {
    bin: "970422",
    shortName: "MBBank",
    name: "Ngân hàng TMCP Quân đội",
    logo: "https://cdn.vietqr.io/img/MB.png",
  },
  {
    bin: "970407",
    shortName: "Techcombank",
    name: "Ngân hàng TMCP Kỹ thương Việt Nam",
    logo: "https://cdn.vietqr.io/img/TCB.png",
  },
  {
    bin: "970416",
    shortName: "ACB",
    name: "Ngân hàng TMCP Á Châu",
    logo: "https://cdn.vietqr.io/img/ACB.png",
  },
  {
    bin: "970432",
    shortName: "VPBank",
    name: "Ngân hàng TMCP Việt Nam Thịnh Vượng",
    logo: "https://cdn.vietqr.io/img/VPB.png",
  },
  {
    bin: "970423",
    shortName: "TPBank",
    name: "Ngân hàng TMCP Tiên Phong",
    logo: "https://cdn.vietqr.io/img/TPB.png",
  },
  {
    bin: "970403",
    shortName: "Sacombank",
    name: "Ngân hàng TMCP Sài Gòn Thương Tín",
    logo: "https://cdn.vietqr.io/img/STB.png",
  },
  {
    bin: "970437",
    shortName: "HDBank",
    name: "Ngân hàng TMCP Phát triển Thành phố Hồ Chí Minh",
    logo: "https://cdn.vietqr.io/img/HDB.png",
  },
  {
    bin: "970454",
    shortName: "VietCapitalBank",
    name: "Ngân hàng TMCP Bản Việt",
    logo: "https://cdn.vietqr.io/img/VCCB.png",
  },
  {
    bin: "970429",
    shortName: "SCB",
    name: "Ngân hàng TMCP Sài Gòn",
    logo: "https://cdn.vietqr.io/img/SCB.png",
  },
  {
    bin: "970441",
    shortName: "VIB",
    name: "Ngân hàng TMCP Quốc tế Việt Nam",
    logo: "https://cdn.vietqr.io/img/VIB.png",
  },
  {
    bin: "970443",
    shortName: "SHB",
    name: "Ngân hàng TMCP Sài Gòn - Hà Nội",
    logo: "https://cdn.vietqr.io/img/SHB.png",
  },
  {
    bin: "970431",
    shortName: "Eximbank",
    name: "Ngân hàng TMCP Xuất Nhập khẩu Việt Nam",
    logo: "https://cdn.vietqr.io/img/EIB.png",
  },
  {
    bin: "970426",
    shortName: "MSB",
    name: "Ngân hàng TMCP Hàng Hải Việt Nam",
    logo: "https://cdn.vietqr.io/img/MSB.png",
  },
  {
    bin: "546034",
    shortName: "CAKE",
    name: "Ngân hàng số CAKE by VPBank",
    logo: "https://cdn.vietqr.io/img/CAKE.png",
  },
  {
    bin: "546035",
    shortName: "Ubank",
    name: "Ngân hàng số Ubank by VPBank",
    logo: "https://cdn.vietqr.io/img/UBANK.png",
  },
  {
    bin: "971005",
    shortName: "ViettelMoney",
    name: "ViettelMoney",
    logo: "https://cdn.vietqr.io/img/VIETTELMONEY.png",
  },
  {
    bin: "963388",
    shortName: "Timo",
    name: "Ngân hàng số Timo",
    logo: "https://vietqr.net/portal-service/resources/icons/TIMO.png",
  },
  {
    bin: "971011",
    shortName: "VNPTMoney",
    name: "VNPT Money",
    logo: "https://cdn.vietqr.io/img/VNPTMONEY.png",
  },
  {
    bin: "970400",
    shortName: "SaigonBank",
    name: "Ngân hàng TMCP Sài Gòn Công Thương",
    logo: "https://cdn.vietqr.io/img/SGICB.png",
  },
  {
    bin: "970409",
    shortName: "BacABank",
    name: "Ngân hàng TMCP Bắc Á",
    logo: "https://cdn.vietqr.io/img/BAB.png",
  },
  {
    bin: "971025",
    shortName: "MoMo",
    name: "MoMo",
    logo: "https://cdn.vietqr.io/img/momo.png",
  },
  {
    bin: "971133",
    shortName: "PVcomBank Pay",
    name: "PVcomBank Pay",
    logo: "https://cdn.vietqr.io/img/PVCB.png",
  },
  {
    bin: "970412",
    shortName: "PVcomBank",
    name: "Ngân hàng TMCP Đại Chúng Việt Nam",
    logo: "https://cdn.vietqr.io/img/PVCB.png",
  },
  {
    bin: "970414",
    shortName: "MBV",
    name: "Ngân hàng TNHH MTV Việt Nam Hiện Đại",
    logo: "https://cdn.vietqr.io/img/MBV.png",
  },
  {
    bin: "970419",
    shortName: "NCB",
    name: "Ngân hàng TMCP Quốc Dân",
    logo: "https://cdn.vietqr.io/img/NCB.png",
  },
  {
    bin: "970424",
    shortName: "ShinhanBank",
    name: "Ngân hàng TNHH MTV Shinhan Việt Nam",
    logo: "https://cdn.vietqr.io/img/SHBVN.png",
  },
  {
    bin: "970425",
    shortName: "ABBANK",
    name: "Ngân hàng TMCP An Bình",
    logo: "https://cdn.vietqr.io/img/ABB.png",
  },
  {
    bin: "970427",
    shortName: "VietABank",
    name: "Ngân hàng TMCP Việt Á",
    logo: "https://cdn.vietqr.io/img/VAB.png",
  },
  {
    bin: "970428",
    shortName: "NamABank",
    name: "Ngân hàng TMCP Nam Á",
    logo: "https://cdn.vietqr.io/img/NAB.png",
  },
  {
    bin: "970430",
    shortName: "PGBank",
    name: "Ngân hàng TMCP Thịnh vượng và Phát triển",
    logo: "https://cdn.vietqr.io/img/PGB.png",
  },
  {
    bin: "970433",
    shortName: "VietBank",
    name: "Ngân hàng TMCP Việt Nam Thương Tín",
    logo: "https://cdn.vietqr.io/img/VIETBANK.png",
  },
  {
    bin: "970438",
    shortName: "BaoVietBank",
    name: "Ngân hàng TMCP Bảo Việt",
    logo: "https://cdn.vietqr.io/img/BVB.png",
  },
  {
    bin: "970440",
    shortName: "SeABank",
    name: "Ngân hàng TMCP Đông Nam Á",
    logo: "https://cdn.vietqr.io/img/SEAB.png",
  },
  {
    bin: "970446",
    shortName: "COOPBANK",
    name: "Ngân hàng Hợp tác xã Việt Nam",
    logo: "https://cdn.vietqr.io/img/COOPBANK.png",
  },
  {
    bin: "970449",
    shortName: "LPBank",
    name: "Ngân hàng TMCP Lộc Phát Việt Nam",
    logo: "https://cdn.vietqr.io/img/LPB.png",
  },
  {
    bin: "970452",
    shortName: "KienLongBank",
    name: "Ngân hàng TMCP Kiên Long",
    logo: "https://cdn.vietqr.io/img/KLB.png",
  },
  {
    bin: "668888",
    shortName: "KBank",
    name: "Ngân hàng Đại chúng TNHH Kasikornbank",
    logo: "https://cdn.vietqr.io/img/KBANK.png",
  },
  {
    bin: "977777",
    shortName: "MAFC",
    name: "Công ty Tài chính TNHH MTV Mirae Asset",
    logo: "https://cdn.vietqr.io/img/MAFC.png",
  },
  {
    bin: "970442",
    shortName: "HongLeong",
    name: "Ngân hàng TNHH MTV Hong Leong Việt Nam",
    logo: "https://cdn.vietqr.io/img/HLBVN.png",
  },
  {
    bin: "970467",
    shortName: "KEBHANAHN",
    name: "Ngân hàng KEB Hana HN",
    logo: "https://cdn.vietqr.io/img/KEBHANAHN.png",
  },
  {
    bin: "970466",
    shortName: "KEBHanaHCM",
    name: "Ngân hàng KEB Hana HCM",
    logo: "https://cdn.vietqr.io/img/KEBHANAHCM.png",
  },
  {
    bin: "533948",
    shortName: "Citibank",
    name: "Ngân hàng Citibank.N.A",
    logo: "https://cdn.vietqr.io/img/CITIBANK.png",
  },
  {
    bin: "970444",
    shortName: "CBBank",
    name: "Ngân hàng Thương mại TNHH MTV Xây dựng VN",
    logo: "https://cdn.vietqr.io/img/CBB.png",
  },
  {
    bin: "422589",
    shortName: "CIMB",
    name: "Ngân hàng TNHH MTV CIMB Việt Nam",
    logo: "https://cdn.vietqr.io/img/CIMB.png",
  },
  {
    bin: "796500",
    shortName: "DBSBank",
    name: "DBS Bank Ltd",
    logo: "https://cdn.vietqr.io/img/DBS.png",
  },
  {
    bin: "970406",
    shortName: "Vikki",
    name: "Ngân hàng TNHH MTV Số Vikki",
    logo: "https://cdn.vietqr.io/img/Vikki.png",
  },
  {
    bin: "999888",
    shortName: "VBSP",
    name: "Ngân hàng Chính sách Xã hội",
    logo: "https://cdn.vietqr.io/img/VBSP.png",
  },
  {
    bin: "970408",
    shortName: "GPBank",
    name: "Quỹ tín dụng nhân dân cơ sở",
    logo: "https://cdn.vietqr.io/img/GPB.png",
  },
  {
    bin: "970463",
    shortName: "KookminHCM",
    name: "Ngân hàng Kookmin HCM",
    logo: "https://cdn.vietqr.io/img/KBHCM.png",
  },
  {
    bin: "970462",
    shortName: "KookminHN",
    name: "Ngân hàng Kookmin HN",
    logo: "https://cdn.vietqr.io/img/KBHN.png",
  },
  {
    bin: "970457",
    shortName: "Woori",
    name: "Ngân hàng TNHH MTV Woori Việt Nam",
    logo: "https://cdn.vietqr.io/img/WVN.png",
  },
  {
    bin: "970421",
    shortName: "VRB",
    name: "Ngân hàng Liên doanh Việt - Nga",
    logo: "https://cdn.vietqr.io/img/VRB.png",
  },
  {
    bin: "458761",
    shortName: "HSBC",
    name: "Ngân hàng TNHH MTV HSBC (Việt Nam)",
    logo: "https://cdn.vietqr.io/img/HSBC.png",
  },
  {
    bin: "970455",
    shortName: "IBKHEN",
    name: "Ngân hàng Công nghiệp Hàn Quốc HN",
    logo: "https://cdn.vietqr.io/img/IBK.png",
  },
  {
    bin: "970456",
    shortName: "IBKHCM",
    name: "Ngân hàng Công nghiệp Hàn Quốc HCM",
    logo: "https://cdn.vietqr.io/img/IBK.png",
  },
  {
    bin: "970434",
    shortName: "IndovinaBank",
    name: "Ngân hàng TNHH Indovina",
    logo: "https://cdn.vietqr.io/img/IVB.png",
  },
  {
    bin: "970458",
    shortName: "UnitedOverseas",
    name: "Ngân hàng United Overseas HCM",
    logo: "https://cdn.vietqr.io/img/UOB.png",
  },
  {
    bin: "801011",
    shortName: "Nonghyup",
    name: "Ngân hàng Nonghyup HN",
    logo: "https://cdn.vietqr.io/img/NHB.png",
  },
  {
    bin: "970410",
    shortName: "StandardChartered",
    name: "Standard Chartered Bank Việt Nam",
    logo: "https://cdn.vietqr.io/img/SCVN.png",
  },
  {
    bin: "970439",
    shortName: "PublicBank",
    name: "Ngân hàng TNHH MTV Public Việt Nam",
    logo: "https://cdn.vietqr.io/img/PBVN.png",
  },
];

function CustomBankSelect({
  value,
  onChange,
  banks,
}: {
  value: string;
  onChange: (val: string) => void;
  banks: typeof VIET_BANKS;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [wrapperRef]);

  const selectedBank = banks.find((b) => b.shortName === value);
  const filteredBanks = banks.filter(
    (b) =>
      b.shortName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div className="relative" ref={wrapperRef}>
      <div
        className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 cursor-pointer shadow-sm flex items-center justify-between hover:border-teal-300 dark:hover:border-teal-500 transition-colors"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex flex-1 items-center gap-3 overflow-hidden">
          {selectedBank ? (
            <>
              {selectedBank.shortName !== "NONE" ? (
                <img
                  src={
                    selectedBank.logo ||
                    `https://cdn.vietqr.io/img/${selectedBank.shortName}.png`
                  }
                  alt={selectedBank.shortName}
                  className="w-10 h-auto object-contain rounded-sm"
                />
              ) : (
                <div className="w-10 h-6 bg-slate-100 dark:bg-slate-900 rounded-sm flex items-center justify-center">
                  <CreditCard className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                </div>
              )}
              <span className="text-[14.5px] font-medium text-slate-900 dark:text-slate-150 truncate">
                {selectedBank.shortName === "NONE" ? selectedBank.name : `${selectedBank.shortName} - ${selectedBank.name}`}
              </span>
            </>
          ) : (
            <span className="text-[14.5px] text-slate-400 dark:text-slate-500">
              Chọn ngân hàng...
            </span>
          )}
        </div>
        <ChevronDown className="w-5 h-5 text-slate-400 dark:text-slate-500 flex-shrink-0 ml-2" />
      </div>

      {isOpen && (
        <div className="absolute z-50 top-[calc(100%+8px)] left-0 w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-705 rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          <div className="p-2 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
            <input
              type="text"
              placeholder="Tìm tên ngân hàng..."
              className="w-full bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onClick={(e) => e.stopPropagation()}
              autoFocus
            />
          </div>
          <div className="max-h-60 overflow-y-auto custom-scrollbar">
            {filteredBanks.map((b) => (
              <div
                key={b.shortName}
                className="flex items-center gap-3 px-4 py-3 hover:bg-teal-50 dark:hover:bg-teal-950/40 cursor-pointer border-b border-slate-50 dark:border-slate-700 last:border-0 transition-colors"
                onClick={() => {
                  onChange(b.shortName);
                  setIsOpen(false);
                  setSearchTerm("");
                }}
              >
                <div className="w-12 h-8 bg-white dark:bg-slate-905 border border-slate-100 dark:border-slate-700 rounded-md flex items-center justify-center p-1 shadow-sm shrink-0">
                  {b.shortName !== "NONE" ? (
                    <img
                      src={
                        b.logo || `https://cdn.vietqr.io/img/${b.shortName}.png`
                      }
                      alt={b.shortName}
                      className="max-w-full max-h-full object-contain"
                    />
                  ) : (
                    <CreditCard className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                  )}
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    {b.shortName}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate max-w-[220px]">
                    {b.name}
                  </span>
                </div>
              </div>
            ))}
            {filteredBanks.length === 0 && (
              <div className="p-4 text-center text-sm text-slate-500 dark:text-slate-400">
                Không tìm thấy ngân hàng
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function TeacherProfileModal({
  isOpen,
  onClose,
  initialTab = "profile",
}: {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: "profile" | "bank" | "password" | "notifications" | "sessions";
}) {
  const { currentUser, updateUser, adminNotifications, markAdminNotificationAsRead, markAllAdminNotificationsAsRead, schedules } = useStore();
  const [activeTab, setActiveTab] = useState<"profile" | "bank" | "password" | "notifications" | "sessions">(initialTab);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  const [name, setName] = useState(currentUser?.name || "");
  const [email, setEmail] = useState(currentUser?.email || "");
  const [gender, setGender] = useState<"male" | "female" | "other">(
    currentUser?.gender || "other",
  );
  
  const [centerName, setCenterName] = useState(currentUser?.centerName || "");
  const [centerSlogan, setCenterSlogan] = useState(currentUser?.centerSlogan || "");
  const [address, setAddress] = useState(currentUser?.address || "");
  const [phone, setPhone] = useState(currentUser?.phone || "");

  const [bankId, setBankId] = useState(currentUser?.bankConfig?.bankId || "MB");
  const [accountNo, setAccountNo] = useState(
    currentUser?.bankConfig?.accountNo || "",
  );
  const [accountName, setAccountName] = useState(
    currentUser?.bankConfig?.accountName || "",
  );
  const [customQrUrl, setCustomQrUrl] = useState(
    currentUser?.bankConfig?.customQrUrl || "",
  );
  const [avatarUrl, setAvatarUrl] = useState(currentUser?.avatarUrl || "");
  const [isScanning, setIsScanning] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  // Password reset tab states
  const [currentPasswordInput, setCurrentPasswordInput] = useState("");
  const [newPasswordInput, setNewPasswordInput] = useState("");
  const [confirmPasswordInput, setConfirmPasswordInput] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  const handleChangePassword = () => {
    setPasswordError("");
    setPasswordSuccess("");

    if (currentUser?.password) {
      if (!currentPasswordInput) {
        setPasswordError("Vui lòng nhập mật khẩu hiện tại!");
        return;
      }
      const hashedCurrent = sha256Sync(currentPasswordInput.trim());
      if (currentUser.password !== hashedCurrent && currentUser.password !== currentPasswordInput.trim()) {
        setPasswordError("Mật khẩu hiện tại không chính xác!");
        return;
      }
    }

    if (!newPasswordInput) {
      setPasswordError("Vui lòng nhập mật khẩu mới!");
      return;
    }

    const pwdValidation = validatePassword(newPasswordInput);
    if (!pwdValidation.isValid) {
      setPasswordError(pwdValidation.error || "Mật khẩu không hợp lệ!");
      return;
    }

    if (newPasswordInput !== confirmPasswordInput) {
      setPasswordError("Mật khẩu xác nhận không khớp với mật khẩu mới!");
      return;
    }

    const hashedNew = sha256Sync(newPasswordInput.trim());
    const updatedUserData = {
      ...currentUser,
      password: hashedNew,
    };

    updateUser(updatedUserData);

    try {
      const store = useStore.getState() as any;
      if (typeof store.setCurrentUser === "function") {
        store.setCurrentUser(updatedUserData);
      } else {
        useStore.setState({ currentUser: updatedUserData });
      }
    } catch (err) {
      console.warn("Lỗi đồng bộ State:", err);
    }

    setPasswordSuccess("Đã cập nhật mật khẩu mới mã hóa an toàn thành công! 🔐");
    setCurrentPasswordInput("");
    setNewPasswordInput("");
    setConfirmPasswordInput("");
  };

  const handleSaveRef = useRef<() => void>(() => {});

  useEffect(() => {
    handleSaveRef.current = handleSave;
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveRef.current();
      } else if (e.key === "Escape") {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !currentUser) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsScanning(true);
      const imageUrl = URL.createObjectURL(file);
      const img = new Image();
      img.src = imageUrl;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("No canvas context");
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height);
      if (code && code.data) {
        const cleanQrUrl = await QRCode.toDataURL(code.data, {
          width: 300,
          margin: 1,
          color: { dark: "#000000", light: "#ffffff" },
        });
        setCustomQrUrl(cleanQrUrl);
      } else {
        alert("Không tìm thấy mã QR hợp lệ trong ảnh.");
      }
      URL.revokeObjectURL(imageUrl);
    } catch (err) {
      console.error(err);
      alert("Lỗi tải ảnh QR.");
    } finally {
      setIsScanning(false);
      e.target.value = "";
    }
  };

  // 🚀 SIÊU HÀM ĐẬP CHẾT CON BỌ ĐÓNG BĂNG TÊN: Ép Store cập nhật trực tiếp biến currentUser
  function handleSave() {
    const updatedUserData = {
      ...currentUser,
      name: name, // Lấy chuẩn tên mới "Nhựt Phát" b vừa gõ từ input
      email,
      gender,
      bankConfig: { bankId, accountNo, accountName, customQrUrl },
      avatarUrl,
      centerName,
      centerSlogan,
      address,
      phone,
    };

    // 1. Gọi hàm gốc để lưu xuống DB/LocalStorage của b
    updateUser(updatedUserData);

    // 2. 🔥 THIẾT QUÂN LUẬT ĐỒNG BỘ: Ép biến currentUser toàn cục ngầm trong Store cập nhật ngay tức khắc
    try {
      const store = useStore.getState() as any;
      // Nếu file store.ts của b có hàm gán trực tiếp user
      if (typeof store.setCurrentUser === "function") {
        store.setCurrentUser(updatedUserData);
      } else {
        // Nếu không có hàm gán riêng, cưỡng chế cập nhật trực tiếp biến currentUser
        useStore.setState({ currentUser: updatedUserData });
      }
    } catch (err) {
      console.warn("Lỗi đồng bộ State:", err);
    }

    setSuccessMsg("Lưu thông tin thành công!");
    setTimeout(() => {
      setSuccessMsg("");
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[24px] sm:rounded-[32px] w-full max-w-[96vw] md:max-w-4xl lg:max-w-5xl overflow-hidden shadow-2xl flex flex-col md:flex-row animate-in fade-in zoom-in duration-200 h-[92dvh] md:h-[700px] max-h-[92dvh] md:max-h-[700px]">
        {/* Sidebar */}
        <div className="w-full md:w-56 lg:w-64 bg-slate-50 dark:bg-slate-950 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-850 p-3 sm:p-4 md:p-6 flex flex-col backdrop-blur-xl shrink-0">
          <div className="mb-2 md:mb-8 flex items-center justify-between md:block">
            <h2 className="text-lg md:text-xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
              Cài Đặt<span className="text-indigo-600">.</span>
            </h2>
          </div>
          <div className="flex md:flex-col gap-1.5 md:gap-2 overflow-x-auto no-scrollbar scroll-smooth pb-1 md:pb-0 shrink-0">
            <button
              onClick={() => setActiveTab("profile")}
              className={`shrink-0 md:w-full flex items-center justify-center md:justify-start gap-2 md:gap-3 px-3.5 md:px-4 py-2 md:py-3 rounded-xl md:rounded-2xl text-xs md:text-sm font-bold transition-all whitespace-nowrap ${activeTab === "profile" ? "bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900/60 shadow-sm" : "text-slate-500 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-705"}`}
            >
              <User className="w-4 h-4 md:w-5 md:h-5 shrink-0" /> 
              <span>Thông tin</span>
            </button>
            <button
              onClick={() => setActiveTab("bank")}
              className={`shrink-0 md:w-full flex items-center justify-center md:justify-start gap-2 md:gap-3 px-3.5 md:px-4 py-2 md:py-3 rounded-xl md:rounded-2xl text-xs md:text-sm font-bold transition-all whitespace-nowrap ${activeTab === "bank" ? "bg-teal-50 dark:bg-teal-950/30 text-teal-600 dark:text-teal-400 border border-teal-200 dark:border-teal-900/60 shadow-sm" : "text-slate-500 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-705"}`}
            >
              <CreditCard className="w-4 h-4 md:w-5 md:h-5 shrink-0" /> 
              <span>Ngân hàng</span>
            </button>
            <button
              onClick={() => {
                setActiveTab("password");
                setPasswordError("");
                setPasswordSuccess("");
              }}
              className={`shrink-0 md:w-full flex items-center justify-center md:justify-start gap-2 md:gap-3 px-3.5 md:px-4 py-2 md:py-3 rounded-xl md:rounded-2xl text-xs md:text-sm font-bold transition-all whitespace-nowrap ${activeTab === "password" ? "bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60 shadow-sm" : "text-slate-500 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-705"}`}
            >
              <Lock className="w-4 h-4 md:w-5 md:h-5 shrink-0" /> 
              <span>Đổi mật khẩu</span>
            </button>
            <button
              onClick={() => setActiveTab("notifications")}
              className={`shrink-0 md:w-full flex items-center justify-center md:justify-start gap-2 md:gap-3 px-3.5 md:px-4 py-2 md:py-3 rounded-xl md:rounded-2xl text-xs md:text-sm font-bold transition-all relative whitespace-nowrap ${activeTab === "notifications" ? "bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900/60 shadow-sm" : "text-slate-500 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-705"}`}
            >
              <Bell className="w-4 h-4 md:w-5 md:h-5 shrink-0" /> 
              <span>Thông báo</span>
              {adminNotifications && adminNotifications.filter(n => !n.isRead).length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 bg-rose-500 text-white text-[10px] font-black rounded-full">
                  {adminNotifications.filter(n => !n.isRead).length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("sessions")}
              className={`shrink-0 md:w-full flex items-center justify-center md:justify-start gap-2 md:gap-3 px-3.5 md:px-4 py-2 md:py-3 rounded-xl md:rounded-2xl text-xs md:text-sm font-bold transition-all whitespace-nowrap ${activeTab === "sessions" ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/60 shadow-sm" : "text-slate-500 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-705"}`}
            >
              <Laptop className="w-4 h-4 md:w-5 md:h-5 shrink-0" /> 
              <span>Phiên & Thiết bị</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 p-4 sm:p-6 md:p-7 bg-white/80 dark:bg-slate-900/90 backdrop-blur-xl flex flex-col min-h-0">
          <div className="flex justify-between items-center mb-3 sm:mb-4 shrink-0 min-w-0">
            <h3 className="text-lg sm:text-xl md:text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 truncate">
              {activeTab === "profile" && "Thông tin cá nhân"}
              {activeTab === "bank" && "Thanh toán & QR"}
              {activeTab === "password" && "Đặt lại mật khẩu"}
              {activeTab === "sessions" && "Quản lý Phiên & Thiết bị"}
              {activeTab === "notifications" && (
                <>
                  <Bell className="w-5 h-5 md:w-6 md:h-6 text-indigo-500 shrink-0" />
                  <span className="truncate">Thông báo & Tin tức</span>
                </>
              )}
            </h3>
            
            <div className="flex items-center gap-2 shrink-0">
              {/* Notification Bell Button in User Profile Header */}
              <button
                type="button"
                onClick={() => setActiveTab("notifications")}
                className={`p-2 sm:p-2.5 rounded-2xl border transition-all cursor-pointer relative ${
                  activeTab === "notifications"
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-500/20"
                    : "bg-slate-50 dark:bg-slate-850 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-750 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
                title="Chuông thông báo người dùng"
              >
                <Bell className="w-4 h-4" />
                {adminNotifications && adminNotifications.filter(n => !n.isRead).length > 0 && (
                  <span className="absolute -top-1 -right-1 w-3 h-3 bg-rose-500 border-2 border-white dark:border-slate-900 rounded-full animate-bounce" />
                )}
              </button>

              <button
                onClick={onClose}
                className="p-1.5 sm:p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 min-w-0 overflow-y-auto custom-scrollbar pr-1 sm:pr-2 pb-6 min-h-0">
            {successMsg && (
              <div className="mb-4 bg-emerald-50 text-emerald-600 p-3 rounded-xl border border-emerald-200 text-sm font-semibold flex flex-col items-center justify-center animate-in zoom-in-95 duration-200 text-center">
                 <div className="bg-emerald-500 text-white rounded-full w-8 h-8 flex items-center justify-center mb-1">✓</div>
                 {successMsg}
              </div>
            )}
            
            {activeTab === "profile" && (
              <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                
                {/* Account Status / Package Banner */}
                <div className="p-4 rounded-2xl border flex items-center justify-between gap-4 shadow-sm bg-slate-50/50 dark:bg-slate-900/50 border-slate-150 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-850 border border-slate-150 dark:border-slate-755 shadow-xs flex items-center justify-center">
                      <Crown className={`w-5 h-5 ${isUserPremium(currentUser) ? 'text-amber-500 fill-amber-500' : 'text-slate-400'}`} />
                    </div>
                    <div>
                      <span className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-none mb-1">Cấp độ tài khoản</span>
                      <span className="text-[13px] font-black text-slate-900 dark:text-slate-100 block leading-tight">
                        {isUserPremium(currentUser) ? (currentUser?.trialExpiresAt && new Date(currentUser.trialExpiresAt) > new Date() ? 'Premium (Dùng thử)' : 'Premium VIP') : 'Standard'}
                      </span>
                      {isUserPremium(currentUser) && currentUser?.trialExpiresAt && new Date(currentUser.trialExpiresAt) > new Date() && (
                        <span className="block text-[10px] text-amber-600 dark:text-amber-400 mt-1 font-bold">
                          Hạn dùng thử: {new Date(currentUser.trialExpiresAt).toLocaleDateString('vi-VN')}
                        </span>
                      )}
                      {isUserPremium(currentUser) && (!currentUser?.trialExpiresAt || new Date(currentUser.trialExpiresAt) <= new Date()) && currentUser?.premiumExpiresAt && (
                        <span className="block text-[10px] text-slate-400 dark:text-slate-500 mt-1 font-semibold">
                          Hạn dùng: {new Date(currentUser.premiumExpiresAt).toLocaleDateString('vi-VN')}
                        </span>
                      )}
                    </div>
                  </div>
                  <div>
                    {isUserPremium(currentUser) ? (
                      currentUser?.trialExpiresAt && new Date(currentUser.trialExpiresAt) > new Date() ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-500 text-[10px] font-extrabold uppercase tracking-wide border border-amber-500/20">
                          <Clock className="w-3 h-3 text-amber-550 dark:text-amber-500" /> TRIAL ACTIVE
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-500 text-[10px] font-extrabold uppercase tracking-wide border border-emerald-500/20">
                          <Sparkles className="w-3 h-3 text-emerald-550 dark:text-emerald-500" /> PRO ACTIVE
                        </span>
                      )
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[10px] font-extrabold uppercase tracking-wide border border-slate-200 dark:border-slate-700">
                        STANDARD
                      </span>
                    )}
                  </div>
                </div>
                
                {/* Avatar Section */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2 ml-1">
                    Ảnh Đại Diện
                  </label>
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-4">
                       <label className="cursor-pointer w-16 h-16 rounded-full border-2 border-indigo-100 dark:border-indigo-950 bg-slate-50 dark:bg-slate-950 overflow-hidden shrink-0 flex items-center justify-center text-slate-300 dark:text-slate-700 relative group">
                         {avatarUrl ? <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" /> : <User className="w-8 h-8" />}
                         <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Upload className="w-5 h-5 text-white" />
                         </div>
                         <input
                           type="file"
                           accept="image/*"
                           className="hidden"
                           onChange={(e) => {
                             const file = e.target.files?.[0];
                             if (file) {
                               const reader = new FileReader();
                               reader.onload = (event) => {
                                 setAvatarUrl(event.target?.result as string);
                               };
                               reader.readAsDataURL(file);
                             }
                           }}
                         />
                       </label>
                       <div className="flex-1">
                          <label className="cursor-pointer bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-705 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-300 px-4 py-2 rounded-xl text-sm font-medium transition-all shadow-sm inline-flex items-center gap-2">
                             <Upload className="w-4 h-4" /> Tải ảnh lên
                             <input
                               type="file"
                               accept="image/*"
                               className="hidden"
                               onChange={(e) => {
                                 const file = e.target.files?.[0];
                                 if (file) {
                                   const reader = new FileReader();
                                   reader.onload = (event) => {
                                     setAvatarUrl(event.target?.result as string);
                                   };
                                   reader.readAsDataURL(file);
                                 }
                               }}
                             />
                          </label>
                          {avatarUrl && (
                            <button
                              type="button"
                              onClick={() => setAvatarUrl("")}
                              className="ml-3 text-sm text-slate-500 dark:text-slate-400 hover:text-rose-500 transition-colors font-medium"
                            >
                              Xoá ảnh
                            </button>
                          )}
                       </div>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                    Tên hiển thị
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-[14.5px] font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                    Email nhận thông báo
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Ví dụ: hotro@gmail.com"
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-[14.5px] font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                    Danh xưng
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => setGender("male")}
                      className={`py-3 rounded-2xl border text-sm font-bold transition-all shadow-sm ${gender === "male" ? "border-indigo-200 dark:border-indigo-900/60 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400" : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-200"}`}
                    >
                      Thầy
                    </button>
                    <button
                      type="button"
                      onClick={() => setGender("female")}
                      className={`py-3 rounded-2xl border text-sm font-bold transition-all shadow-sm ${gender === "female" ? "border-indigo-200 dark:border-indigo-900/60 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400" : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-200"}`}
                    >
                      Cô
                    </button>
                    <button
                      type="button"
                      onClick={() => setGender("other")}
                      className={`py-3 rounded-2xl border text-sm font-bold transition-all shadow-sm ${gender === "other" ? "border-indigo-200 dark:border-indigo-900/60 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400" : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-200"}`}
                    >
                      Khác
                    </button>
                  </div>
                </div>

                {/* Khối thương hiệu trung tâm - Không bắt buộc */}
                <div className="border-t border-slate-100 dark:border-slate-800 pt-4 mt-2 space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-4 bg-indigo-500 rounded-full"></span>
                    <h4 className="text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-none">
                      Thương hiệu & Thông tin hiển thị phiếu (Tuỳ chọn)
                    </h4>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                        Tên Trung tâm / Lớp học
                      </label>
                      <input
                        type="text"
                        value={centerName}
                        onChange={(e) => setCenterName(e.target.value)}
                        placeholder="Ví dụ: Trung Tâm Sunshine, Lớp Toán Thầy..."
                        className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                        Slogan hoặc Châm ngôn học tập
                      </label>
                      <input
                        type="text"
                        value={centerSlogan}
                        onChange={(e) => setCenterSlogan(e.target.value)}
                        placeholder="Ví dụ: Động lực vững bước tương lai"
                        className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                        Địa chỉ lớp học
                      </label>
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Ví dụ: Đại lộ Hòa Bình, Quận Ninh Kiều"
                        className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                        Hotline liên hệ
                      </label>
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Ví dụ: 0907.xxx.xxx"
                        className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-2">
                  <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/60 p-4 rounded-2xl flex gap-3 text-indigo-600 dark:text-indigo-400 items-start shadow-sm">
                    <p className="text-[13px] font-medium leading-relaxed">
                      Giờ đây bạn đã có toàn quyền sử dụng{" "}
                      <strong>Kho Nhận Xét Mẫu</strong> và tính năng{" "}
                      <strong>Thiết Kế Giao Diện</strong> miễn phí!
                    </p>
                  </div>
                </div>
              </div>
            )}
            
            {activeTab === "bank" && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                    Ngân Hàng
                  </label>
                  <CustomBankSelect
                    value={bankId}
                    onChange={setBankId}
                    banks={VIET_BANKS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                    Số Tài Khoản
                  </label>
                  <input
                    type="text"
                    value={accountNo}
                    onChange={(e) => setAccountNo(e.target.value)}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-705 rounded-2xl px-4 py-3 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 transition-all text-[14.5px] font-medium text-slate-900 dark:text-slate-100 font-mono placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                    Tên Người Thụ Hưởng
                  </label>
                  <input
                    type="text"
                    value={accountName}
                    onChange={(e) =>
                      setAccountName(e.target.value.toUpperCase())
                    }
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-705 rounded-2xl px-4 py-3 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 transition-all text-[14.5px] font-bold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm"
                  />
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2 ml-1">
                    Mã QR Thanh toán tùy chỉnh (Tuỳ chọn)
                  </label>
                  {customQrUrl ? (
                    <div className="relative border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-slate-50 dark:bg-slate-950/40 flex gap-4 items-center">
                      <img
                        src={customQrUrl}
                        alt="Custom QR"
                        className="w-20 h-20 rounded-xl bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-700 shadow-sm"
                      />
                      <div className="flex-1">
                        <p className="text-sm font-bold text-emerald-600 dark:text-emerald-500 mb-1 flex items-center gap-1">
                          <Check className="w-4 h-4" /> Đã thiết lập QR riêng
                        </p>
                        <button
                          type="button"
                          onClick={() => setCustomQrUrl("")}
                          className="text-xs text-rose-600 dark:text-rose-500 font-medium hover:text-rose-500 hover:underline p-1 -ml-1 transition-colors"
                        >
                          Xóa mã QR này
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 text-center bg-slate-50 dark:bg-slate-950/40 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer relative overflow-hidden group">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="absolute inset-0 opacity-0 cursor-pointer z-10"
                      />
                      <Upload className="w-8 h-8 text-slate-400 dark:text-slate-500 group-hover:text-teal-500 mx-auto mb-2 transition-colors" />
                      <p className="text-sm font-bold text-slate-500 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-300">
                        Tải ảnh mã QR lên
                      </p>
                      <p className="text-xs font-medium text-slate-400 dark:text-slate-500 mt-1">
                        Hệ thống sẽ trích xuất tạo QR siêu nét
                      </p>
                      {isScanning && (
                        <div className="absolute inset-0 bg-white/80 dark:bg-slate-900/90 backdrop-blur-sm flex items-center justify-center z-20">
                          <p className="text-sm text-teal-600 dark:text-teal-400 font-bold animate-pulse">
                            Đang quét mã...
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "password" && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/60 dark:border-rose-900/40 p-4 rounded-2xl flex items-start gap-3 text-rose-800 dark:text-rose-300">
                  <ShieldCheck className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                  <div className="text-xs space-y-1">
                    <p className="font-bold text-sm">Bảo mật tài khoản</p>
                    <p className="text-rose-600 dark:text-rose-400 font-medium">
                      Nên đặt mật khẩu dài ít nhất 8 ký tự, kết hợp chữ cái và chữ số để bảo vệ dữ liệu cá nhân & quản lý lớp học.
                    </p>
                  </div>
                </div>

                {passwordError && (
                  <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{passwordError}</span>
                  </div>
                )}

                {passwordSuccess && (
                  <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-2">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>{passwordSuccess}</span>
                  </div>
                )}

                {currentUser?.password && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                      Mật khẩu hiện tại
                    </label>
                    <div className="relative">
                      <input
                        type={showCurrentPassword ? "text" : "password"}
                        value={currentPasswordInput}
                        onChange={(e) => setCurrentPasswordInput(e.target.value)}
                        placeholder="Nhập mật khẩu hiện tại"
                        className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 pr-10 focus:outline-none focus:ring-1 focus:ring-rose-500 focus:border-rose-500 transition-all text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 shadow-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                      >
                        {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                    Mật khẩu mới
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      value={newPasswordInput}
                      onChange={(e) => setNewPasswordInput(e.target.value)}
                      placeholder="Nhập mật khẩu mới (ít nhất 8 ký tự)"
                      className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 pr-10 focus:outline-none focus:ring-1 focus:ring-rose-500 focus:border-rose-500 transition-all text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 shadow-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                    Xác nhận mật khẩu mới
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPasswordInput}
                      onChange={(e) => setConfirmPasswordInput(e.target.value)}
                      placeholder="Nhập lại mật khẩu mới"
                      className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 pr-10 focus:outline-none focus:ring-1 focus:ring-rose-500 focus:border-rose-500 transition-all text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 shadow-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleChangePassword}
                    className="w-full bg-rose-600 hover:bg-rose-700 active:scale-95 text-white font-black py-3.5 rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer text-sm"
                  >
                    <KeyRound className="w-4 h-4" /> Cập Nhật Mật Khẩu
                  </button>
                </div>
              </div>
            )}

            {activeTab === "notifications" && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Megaphone className="w-4 h-4 text-indigo-500" />
                    <span className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Tin Nhắn & Thông Báo Hệ Thống
                    </span>
                  </div>
                  {adminNotifications && adminNotifications.filter(n => !n.isRead).length > 0 && (
                    <button
                      type="button"
                      onClick={() => markAllAdminNotificationsAsRead()}
                      className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Đánh dấu đã đọc tất cả
                    </button>
                  )}
                </div>

                <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                  {/* Real Notifications from Store */}
                  {adminNotifications && adminNotifications.length > 0 ? (
                    adminNotifications.map((notif) => (
                      <div
                        key={notif.id}
                        onClick={() => markAdminNotificationAsRead(notif.id)}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1.5 ${
                          !notif.isRead
                            ? "bg-amber-50/50 dark:bg-amber-955/20 border-amber-200 dark:border-amber-900/50 shadow-sm"
                            : "bg-white dark:bg-slate-850 border-slate-200 dark:border-slate-800"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                            {!notif.isRead && <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />}
                            {notif.title}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">{notif.createdAt}</span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {notif.message}
                        </p>
                        {notif.details && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900 p-2 rounded-xl mt-1 font-mono">
                            {notif.details}
                          </p>
                        )}
                        {notif.teacherName && (
                          <span className="text-[10px] font-bold text-indigo-500 block">
                            👤 Người gửi: {notif.teacherName}
                          </span>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="p-8 text-center bg-slate-50 dark:bg-slate-850 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 space-y-2">
                      <Bell className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                      <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        Hiện tại chưa có thông báo mới nào
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Mọi thông báo từ ban quản trị và hệ thống sẽ tự động xuất hiện tại đây khi có phát sinh.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "sessions" && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                <SessionDeviceManager standaloneUserOnly={true} />
              </div>
            )}
          </div>
          
          <div className="pt-4 mt-auto border-t border-slate-200 dark:border-slate-800 shrink-0">
             <button
               onClick={handleSave}
               className="w-full bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 text-white font-bold py-3.5 rounded-2xl shadow-md transition-transform active:scale-95 flex items-center justify-center gap-2"
             >
               Lưu thông tin & Đóng
             </button>
          </div>
        </div>
      </div>
    </div>
  );
}
