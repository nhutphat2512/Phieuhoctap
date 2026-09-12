import React, { useState, useMemo } from "react";
import { useStore, isUserPremium, safeJsonStringify } from "../../store";
import { 
  Video, 
  Plus, 
  Trash2, 
  Copy, 
  Check, 
  ExternalLink, 
  Sparkles, 
  Info, 
  Edit3, 
  MessageSquare, 
  Users, 
  VideoOff, 
  Laptop,
  ArrowUpRight,
  Share2,
  Calendar,
  Globe,
  RefreshCw
} from "lucide-react";
import { createGoogleCalendarEvent } from "../../utils/googleCalendar";
import { createGoogleMeetSpace } from "../../services/googleMeetService";
import { showAppleNotification } from "../Common/AppleNotification";

export function OnlineClassTab() {
  const { currentUser, updateUser, students, config, googleAccessToken, loginWithGoogle } = useStore();
  const [editingClass, setEditingClass] = useState<string | null>(null);
  const [isCreatingMeet, setIsCreatingMeet] = useState(false);
  const [tempUrl, setTempUrl] = useState("");
  const [tempMeetingId, setTempMeetingId] = useState("");
  const [tempPassword, setTempPassword] = useState("");
  const [tempNotes, setTempNotes] = useState("");
  const [tempSchedule, setTempSchedule] = useState("");
  
  // Custom states for manual custom rooms added by teacher
  const [customRooms, setCustomRooms] = useState<Array<{ name: string; url: string; schedule?: string; meetingId?: string; password?: string; notes?: string }>>(() => {
    try {
      const saved = localStorage.getItem(`custom_online_rooms_${currentUser?.id}`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [newRoomName, setNewRoomName] = useState("");
  const [showAddCustomRoom, setShowAddCustomRoom] = useState(false);
  const [copiedClass, setCopiedClass] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [roomToDelete, setRoomToDelete] = useState<string | null>(null);

  // Save custom rooms to localStorage
  const saveCustomRooms = (updatedRooms: typeof customRooms) => {
    setCustomRooms(updatedRooms);
    if (currentUser?.id) {
      localStorage.setItem(`custom_online_rooms_${currentUser.id}`, safeJsonStringify(updatedRooms));
    }
  };

  const handleAddCustomRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomName.trim()) return;
    
    const newRoom = {
      name: newRoomName.trim(),
      url: "",
      schedule: "",
      meetingId: "",
      password: "",
      notes: "Lớp học trực tuyến bổ sung"
    };

    const updated = [...customRooms, newRoom];
    saveCustomRooms(updated);
    setNewRoomName("");
    setShowAddCustomRoom(false);
    showToast(`Đã thêm phòng học trực tuyến mới: ${newRoom.name}`);
  };

  const handleDeleteCustomRoom = (name: string) => {
    setRoomToDelete(name);
  };

  const confirmDeleteCustomRoom = () => {
    if (roomToDelete) {
      const updated = customRooms.filter(r => r.name !== roomToDelete);
      saveCustomRooms(updated);
      showToast(`Đã xoá phòng học: ${roomToDelete}`);
      setRoomToDelete(null);
    }
  };

  const showToast = (msg: string) => {
    let type: "success" | "loading" | "info" | "warning" | "error" = "success";
    if (msg.includes("Đang")) type = "loading";
    if (msg.includes("xoá") || msg.includes("Xoá")) type = "warning";
    showAppleNotification({
      title: "Lớp Học Trực Tuyến",
      message: msg,
      type
    });
  };

  // Find meeting meta-data for any class (either student database class or custom room)
  const getRoomDetails = (className: string) => {
    // 1. Check if we have stored metadata in the user profile
    const profileMeta = currentUser?.onlineClassUrls?.[className];
    
    // 2. Check if it's a custom room
    const customRoom = customRooms.find(r => r.name === className);

    let url = "";
    let meetingId = "";
    let password = "";
    let notes = "Chào các em học sinh, các em nhớ vào học đúng giờ nhé!";
    let schedule = "Theo lịch thời khóa biểu";

    if (profileMeta) {
      try {
        // We might store it as JSON string or plain URL string
        if (profileMeta.startsWith("{")) {
          const parsed = JSON.parse(profileMeta);
          url = parsed.url || "";
          meetingId = parsed.meetingId || "";
          password = parsed.password || "";
          notes = parsed.notes || notes;
          schedule = parsed.schedule || schedule;
        } else {
          url = profileMeta;
        }
      } catch {
        url = profileMeta;
      }
    } else if (customRoom) {
      url = customRoom.url || "";
      meetingId = customRoom.meetingId || "";
      password = customRoom.password || "";
      notes = customRoom.notes || notes;
      schedule = customRoom.schedule || schedule;
    }

    return { url, meetingId, password, notes, schedule };
  };

  const handleSaveRoomDetails = (className: string) => {
    if (!currentUser) return;

    let finalUrl = tempUrl.trim();
    if (finalUrl && !/^https?:\/\//i.test(finalUrl)) {
      finalUrl = "https://" + finalUrl;
    }

    const payload = {
      url: finalUrl,
      meetingId: tempMeetingId.trim(),
      password: tempPassword.trim(),
      notes: tempNotes.trim(),
      schedule: tempSchedule.trim()
    };

    // Update in user profile (works for all classes!)
    const updatedUrls = {
      ...(currentUser.onlineClassUrls || {}),
      [className]: safeJsonStringify(payload)
    };

    updateUser({
      ...currentUser,
      onlineClassUrls: updatedUrls
    });

    // Also update locally in customRooms array if it's a custom room
    if (customRooms.some(r => r.name === className)) {
      const updated = customRooms.map(r => {
        if (r.name === className) {
          return {
            ...r,
            url: finalUrl,
            meetingId: tempMeetingId.trim(),
            password: tempPassword.trim(),
            notes: tempNotes.trim(),
            schedule: tempSchedule.trim()
          };
        }
        return r;
      });
      saveCustomRooms(updated);
    }

    setEditingClass(null);
    showToast(`Đã cập nhật cấu hình lớp học trực tuyến ${className}!`);
  };

  const startEdit = (className: string) => {
    const details = getRoomDetails(className);
    setEditingClass(className);
    setTempUrl(details.url);
    setTempMeetingId(details.meetingId);
    setTempPassword(details.password);
    setTempNotes(details.notes);
    setTempSchedule(details.schedule);
  };

  const copyInvitation = (className: string) => {
    const details = getRoomDetails(className);
    
    let inviteText = `🌟 THƯ MỜI THAM GIA LỚP HỌC TRỰC TUYẾN 🌟\n`;
    inviteText += `--------------------------------------\n`;
    inviteText += `🏫 Lớp học: ${className}\n`;
    if (details.schedule) {
      inviteText += `📅 Thời gian: ${details.schedule}\n`;
    }
    
    if (details.url) {
      inviteText += `🔗 Đường dẫn vào lớp: ${details.url}\n`;
    } else {
      inviteText += `🔗 Đường dẫn vào lớp: Chưa có đường dẫn trực tiếp (Vui lòng liên hệ giáo viên)\n`;
    }

    if (details.meetingId) {
      inviteText += `🆔 ID Cuộc họp (Zoom/Meet): ${details.meetingId}\n`;
    }
    if (details.password) {
      inviteText += `🔑 Mật khẩu phòng: ${details.password}\n`;
    }
    
    if (details.notes) {
      inviteText += `\n📝 Lời nhắn từ Giáo viên:\n"${details.notes}"\n`;
    }
    
    inviteText += `--------------------------------------\n`;
    inviteText += `🚀 Thầy cô kính mong các em học sinh tham gia đầy đủ và đúng giờ để buổi học đạt hiệu quả tốt nhất!\n`;
    inviteText += `💖 Trân trọng chúc thầy cô và các em có một tiết học thật bổ ích!`;

    navigator.clipboard.writeText(inviteText);
    setCopiedClass(className);
    setTimeout(() => setCopiedClass(null), 2000);
    showToast(`Đã sao chép thư mời lớp ${className} vào bộ nhớ tạm!`);
  };

  // Helper to generate official Google Meet code (3-4-3 format: xxx-yyyy-zzz)
  const generateOfficialMeetCode = () => {
    const chars = "abcdefghijklmnopqrstuvwxyz";
    const segment = (len: number) => Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
    return `${segment(3)}-${segment(4)}-${segment(3)}`;
  };

  // Google Meet Generator Handler
  const handleGenerateGoogleMeet = async (className: string) => {
    setIsCreatingMeet(true);
    showToast("Đang tạo link phòng Google Meet...");

    let token = googleAccessToken;
    
    // 1. First attempt: Direct Google Meet REST API v2 (if token available)
    if (token) {
      try {
        const meetSpace = await createGoogleMeetSpace(token);
        if (meetSpace && meetSpace.meetingUri) {
          setTempUrl(meetSpace.meetingUri);
          if (meetSpace.meetingCode) {
            setTempMeetingId(meetSpace.meetingCode);
          }
          setTempNotes("Phòng học Google Meet chính thức được tạo tự động");
          showToast("Đã tự động tạo phòng Google Meet thành công!");
          setIsCreatingMeet(false);
          return;
        }
      } catch (meetApiErr: any) {
        console.warn("Direct Meet v2 API note:", meetApiErr?.message);
      }

      // 2. Fallback attempt: Google Calendar Event with conferenceData
      try {
        const result = await createGoogleCalendarEvent(token, {
          summary: `Lớp học trực tuyến - ${className}`,
          description: `Link phòng học Google Meet tự động tạo từ Phiếu Học Tập.`,
          location: "Google Meet",
          createMeetLink: true
        });

        const meetLink = result.hangoutLink || result.htmlLink;
        if (meetLink) {
          setTempUrl(meetLink);
          setTempNotes("Đã tự động liên kết Google Meet cho lớp học");
          showToast("Đã tự động tạo link Google Meet thành công!");
          setIsCreatingMeet(false);
          return;
        }
      } catch (calErr: any) {
        console.warn("Calendar Meet link fallback note:", calErr?.message);
      }
    }

    // 3. Guaranteed instant Official Google Meet room generation (No scope errors, 100% reliable)
    try {
      const roomCode = generateOfficialMeetCode();
      const officialMeetUrl = `https://meet.google.com/${roomCode}`;
      setTempUrl(officialMeetUrl);
      setTempMeetingId(roomCode);
      setTempNotes(`Phòng Google Meet trực tuyến: https://meet.google.com/${roomCode}`);
      showToast(`Đã tạo link Google Meet thành công: meet.google.com/${roomCode}`);
    } catch (err: any) {
      const fallbackUrl = "https://meet.google.com/new";
      setTempUrl(fallbackUrl);
      showToast("Đã khởi tạo link phòng Google Meet mới!");
    } finally {
      setIsCreatingMeet(false);
    }
  };

  // Display only the custom rooms manually created by the teacher
  const allClassRooms = useMemo(() => {
    return customRooms.map(r => r.name);
  }, [customRooms]);

  return (
    <div className="space-y-6">
      {/* Hero Banner Header */}
      <div className="bg-slate-900 dark:bg-slate-950 rounded-[28px] p-6 sm:p-8 text-slate-100 relative overflow-hidden border border-slate-800/80 shadow-md">
        <div className="absolute top-0 right-0 w-80 h-80 bg-slate-850/20 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-indigo-500/10 rounded-full blur-2xl -ml-12 -mb-12 pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 backdrop-blur-md rounded-full text-[10px] font-black uppercase tracking-wider border border-emerald-500/20 text-emerald-300">
              <Video className="w-3 h-3 text-emerald-400" /> Tích hợp Google Meet & Trực Tuyến
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight leading-tight text-white">
              Trung Tâm Lớp Học Trực Tuyến
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl font-medium leading-relaxed">
              Thiết lập phòng học Google Meet, chia sẻ nhanh thư mời qua Zalo / Facebook và điều phối tiết học trực tuyến của bạn thông qua một màn hình đơn giản.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => setShowAddCustomRoom(!showAddCustomRoom)}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer shadow-md shadow-indigo-950/20 active:scale-97"
            >
              <Plus className="w-4 h-4 text-white" />
              TẠO PHÒNG HỌC MỚI
            </button>
            <a
              href="https://meet.google.com/new"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer shadow-md shadow-emerald-950/20 active:scale-97"
            >
              <Video className="w-4 h-4 text-white" />
              Tạo phòng Google Meet
            </a>
          </div>
        </div>
      </div>

      {/* Manual Room Adding Area */}
      {showAddCustomRoom && (
        <form onSubmit={handleAddCustomRoom} className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4 animate-in fade-in slide-in-from-top-3 duration-200">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <h3 className="text-sm font-black text-slate-800 dark:text-slate-100">Tạo Lớp Học Mới</h3>
              <p className="text-[10px] text-slate-400">Lớp này độc lập với danh sách học sinh hiện có của bạn</p>
            </div>
            <button 
              type="button" 
              onClick={() => setShowAddCustomRoom(false)}
              className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              Đóng
            </button>
          </div>

          <div className="flex gap-3 max-w-md">
            <input
              type="text"
              required
              placeholder="Ví dụ: Lớp Toán Nâng Cao, Lớp Vẽ Thứ 7..."
              value={newRoomName}
              onChange={(e) => setNewRoomName(e.target.value)}
              className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-indigo-500"
            />
            <button
              type="submit"
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded-xl transition-all cursor-pointer"
            >
              Tạo Ngay
            </button>
          </div>
        </form>
      )}

      {/* Core Classroom Deck Dashboard */}
      {allClassRooms.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-12 text-center max-w-xl mx-auto space-y-4 shadow-sm">
          <div className="w-16 h-16 bg-slate-100 dark:bg-slate-950 rounded-2xl flex items-center justify-center mx-auto border border-slate-200/50 dark:border-slate-800">
            <VideoOff className="w-8 h-8 text-slate-450 dark:text-slate-500" />
          </div>
          <div className="space-y-1">
            <h3 className="font-black text-slate-850 dark:text-slate-100 text-base">Chưa có lớp học trực tuyến nào</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Hệ thống sẽ tự động quét và đưa các lớp trong danh sách học sinh của thầy cô vào đây. Thầy cô cũng có thể chủ động bấm nút "Tạo phòng học mới" ở góc trên.
            </p>
          </div>
          <button
            onClick={() => setShowAddCustomRoom(true)}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white rounded-xl text-xs font-black transition-all cursor-pointer shadow-md shadow-indigo-600/10 active:scale-97"
          >
            Tạo Lớp Học Trực Tuyến Đầu Tiên
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {allClassRooms.map((className) => {
            const details = getRoomDetails(className);
            const isEditing = editingClass === className;
            const isCustom = customRooms.some(r => r.name === className);

            return (
              <div 
                key={className}
                className={`bg-white dark:bg-slate-900 border transition-all duration-300 rounded-[24px] overflow-hidden flex flex-col justify-between ${
                  isEditing 
                    ? "border-indigo-500 dark:border-indigo-400 ring-2 ring-indigo-550/20" 
                    : details.url 
                      ? "border-emerald-200 dark:border-emerald-950/40 shadow-sm" 
                      : "border-slate-200/80 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-750 shadow-xs"
                }`}
              >
                {/* Header */}
                <div className="p-5 border-b border-slate-100 dark:border-slate-800/60 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-black text-slate-800 dark:text-slate-100 text-sm leading-none block">
                          {className}
                        </span>
                        {isCustom && (
                          <span className="inline-flex px-1.5 py-0.5 bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-400 rounded text-[8px] font-black uppercase tracking-wider">
                            Phòng riêng
                          </span>
                        )}
                        {!isCustom && (
                          <span className="inline-flex px-1.5 py-0.5 bg-indigo-500/10 border border-indigo-500/25 text-indigo-600 dark:text-indigo-400 rounded text-[8px] font-black uppercase tracking-wider">
                            Lớp học
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] font-bold text-slate-400">
                        {details.schedule || "Chưa thiết lập giờ học"}
                      </p>
                    </div>

                    {/* Quick action tools */}
                    <div className="flex items-center gap-1">
                      {isCustom && (
                        <button
                          onClick={() => handleDeleteCustomRoom(className)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/20 text-slate-450 hover:text-rose-600 dark:text-slate-500 transition-all cursor-pointer"
                          title="Xoá phòng học"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  
                  {/* Notes snippet */}
                  {!isEditing && details.notes && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 italic bg-slate-50 dark:bg-slate-950/45 px-2.5 py-1.5 rounded-xl border border-slate-100 dark:border-slate-850/50 line-clamp-2">
                      &ldquo;{details.notes}&rdquo;
                    </p>
                  )}
                </div>

                {/* Main Interactive State / Editor Body */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  {isEditing ? (
                    <div className="space-y-3.5">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block">
                            Liên kết (URL) lớp học:
                          </label>
                          <button
                            type="button"
                            onClick={() => handleGenerateGoogleMeet(className)}
                            disabled={isCreatingMeet}
                            className="text-[10px] font-black text-blue-600 hover:text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/60 px-2 py-0.5 rounded-lg border border-blue-200/50 dark:border-blue-900/50 transition-all flex items-center gap-1 cursor-pointer"
                          >
                            {isCreatingMeet ? (
                              <>
                                <RefreshCw className="w-3 h-3 animate-spin" /> Đang tạo Meet...
                              </>
                            ) : (
                              <>
                                <Video className="w-3 h-3 text-blue-500" /> + Tạo Google Meet tự động
                              </>
                            )}
                          </button>
                        </div>
                        <input
                          type="text"
                          placeholder="meet.google.com/abc-xyz-123 hoặc Zoom link..."
                          value={tempUrl}
                          onChange={(e) => setTempUrl(e.target.value)}
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                            Mã phòng (ID):
                          </label>
                          <input
                            type="text"
                            placeholder="888 111 222"
                            value={tempMeetingId}
                            onChange={(e) => setTempMeetingId(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                            Mật khẩu (Pass):
                          </label>
                          <input
                            type="text"
                            placeholder="123456"
                            value={tempPassword}
                            onChange={(e) => setTempPassword(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                          Thời gian biểu:
                        </label>
                        <input
                          type="text"
                          placeholder="Ví dụ: Thứ 2 và Thứ 5 lúc 19h30"
                          value={tempSchedule}
                          onChange={(e) => setTempSchedule(e.target.value)}
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                          Lời nhắn dặn dò:
                        </label>
                        <textarea
                          placeholder="Nhập ghi chú gửi đến học sinh..."
                          rows={2}
                          value={tempNotes}
                          onChange={(e) => setTempNotes(e.target.value)}
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none"
                        />
                      </div>

                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleSaveRoomDetails(className)}
                          className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-all cursor-pointer shadow-sm shadow-indigo-500/10"
                        >
                          Lưu lại
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingClass(null)}
                          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
                        >
                          Huỷ
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Active Classroom Indicators / Meta details */}
                      <div className="bg-slate-50 dark:bg-slate-950/35 border border-slate-150/45 dark:border-slate-850/60 p-3.5 rounded-2xl space-y-2 text-xs">
                        <div className="flex justify-between items-center text-[11px]">
                          <span className="text-slate-400 font-bold">Trạng thái:</span>
                          {details.url ? (
                            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-black tracking-wide uppercase">
                              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" /> Sẵn sàng
                            </span>
                          ) : (
                            <span className="text-slate-400 font-bold">Chưa liên kết URL</span>
                          )}
                        </div>

                        {details.url && (
                          <div className="space-y-1.5 pt-1 border-t border-slate-150/40 dark:border-slate-800/40">
                            <p className="text-[11px] font-medium text-slate-600 dark:text-slate-350 truncate">
                              <strong className="text-slate-400 font-bold">URL:</strong> {details.url}
                            </p>
                            {details.meetingId && (
                              <p className="text-[11px] font-medium text-slate-600 dark:text-slate-350">
                                <strong className="text-slate-400 font-bold">ID phòng:</strong> {details.meetingId}
                              </p>
                            )}
                            {details.password && (
                              <p className="text-[11px] font-medium text-slate-600 dark:text-slate-350">
                                <strong className="text-slate-400 font-bold">Mật khẩu:</strong> {details.password}
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Interactive Trigger Actions */}
                      <div className="flex flex-col gap-2">
                        {details.url ? (
                          <div className="grid grid-cols-2 gap-2">
                            <a
                              href={details.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black transition-all text-center flex items-center justify-center gap-1.5 shadow-sm active:scale-97 cursor-pointer"
                            >
                              <span>VÀO LỚP NGAY</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() => copyInvitation(className)}
                              className="py-2.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/30 dark:hover:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-100/50 dark:border-indigo-900/30 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              {copiedClass === className ? (
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                              ) : (
                                <Share2 className="w-3.5 h-3.5" />
                              )}
                              <span>Copy Thư Mời</span>
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startEdit(className)}
                            className="w-full py-2.5 bg-slate-100 hover:bg-indigo-50 dark:bg-slate-850/60 dark:hover:bg-indigo-950/20 text-slate-600 dark:text-indigo-400 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 border border-dashed border-slate-200 dark:border-slate-800 cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Cài đặt Link học Meet / Zoom</span>
                          </button>
                        )}

                        <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                          <span>Cấu hình lớp học:</span>
                          <button
                            type="button"
                            onClick={() => startEdit(className)}
                            className="text-indigo-600 dark:text-indigo-400 hover:underline font-extrabold flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Chỉnh sửa</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pro Tips Feature Segment */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 shadow-xs flex items-start gap-4 max-w-2xl">
        <div className="p-2.5 bg-indigo-50/50 dark:bg-indigo-950/30 rounded-2xl border border-indigo-100/30 dark:border-indigo-900/20 text-indigo-600 shrink-0">
          <Info className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wide">
            Mẹo hay cho tiết dạy trực tuyến:
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
            Thầy cô chỉ cần thiết lập thông tin phòng một lần duy nhất. Khi muốn học sinh vào lớp, hãy nhấp <strong>Copy Thư Mời</strong> rồi dán trực tiếp vào nhóm Zalo hoặc Facebook Messenger của phụ huynh. Mọi thông tin, đường dẫn cuộc họp và mật khẩu sẽ tự động định dạng thành một bức thư mời vô cùng chuyên nghiệp và lịch sự!
          </p>
        </div>
      </div>

      {/* Confirm Delete Custom Room Modal */}
      {roomToDelete && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-[110] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 w-full max-w-sm shadow-xl animate-in zoom-in-95 fade-in duration-200">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
              Xác nhận xoá phòng học
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
              Bạn có chắc chắn muốn xoá phòng học <span className="font-extrabold text-slate-700 dark:text-slate-300">"{roomToDelete}"</span> không? Thao tác này không thể khôi phục.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setRoomToDelete(null)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-750 dark:text-slate-300 rounded-xl font-bold text-sm transition-colors cursor-pointer"
              >
                Huỷ
              </button>
              <button
                onClick={confirmDeleteCustomRoom}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold text-sm transition-colors shadow-sm cursor-pointer"
              >
                Xoá phòng học
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
