import React, { useState, useEffect } from "react";
import { useStore, Schedule, safeJsonStringify } from "../../store";
import { 
  Calendar, Clock, Bell, BellOff, Trash2, Edit2, Plus, 
  MapPin, CheckCircle2, AlertTriangle, Laptop, Smartphone, Tablet, 
  BookOpen, Volume2, Save, X, Sparkles, AlertCircle, Info, Check, Play, Star,
  Video, ExternalLink, RefreshCw, Link2, Globe
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { createGoogleCalendarEvent, deleteGoogleCalendarEvent } from "../../utils/googleCalendar";

// Web Audio API helper to synthesize a professional high-quality warm chime sound
export function playSyntheticChime() {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const now = ctx.currentTime;
    
    const playTone = (freq: number, start: number, duration: number, volume = 0.2) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      
      // Smooth attack and exponential decay envelope
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(start);
      osc.stop(start + duration);
    };

    // Arpeggio: F5 -> A5 -> C6 -> F6 (Sounds bright and cheerful)
    playTone(698.46, now, 0.6); // F5
    playTone(880.00, now + 0.1, 0.6); // A5
    playTone(1046.50, now + 0.2, 0.6); // C6
    playTone(1396.91, now + 0.3, 0.9, 0.15); // F6
  } catch (err) {
    console.error("Audio synth error:", err);
  }
}

// Map dayOfWeek number to Vietnamese text
const DAYS_MAP: Record<number, string> = {
  2: "Thứ Hai",
  3: "Thứ Ba",
  4: "Thứ Tư",
  5: "Thứ Năm",
  6: "Thứ Sáu",
  7: "Thứ Bảy",
  8: "Chủ Nhật"
};

const REMINDER_AHEAD_OPTIONS = [
  { value: 5, label: "5 phút trước" },
  { value: 10, label: "10 phút trước" },
  { value: 15, label: "15 phút trước" },
  { value: 30, label: "30 phút trước" },
  { value: 60, label: "1 tiếng trước" }
];

export function ScheduleTab() {
  const { 
    schedules, students, currentUser, addSchedule, updateSchedule, deleteSchedule,
    googleAccessToken, loginWithGoogle, updateUser
  } = useStore();
  
  // 1. Notification Permission Status
  const [notificationPermission, setNotificationPermission] = useState<string>(
    typeof window !== "undefined" && "Notification" in window ? Notification.permission : "default"
  );

  // Google Calendar state
  const [isSyncingCalendar, setIsSyncingCalendar] = useState(false);

  // 2. Active filter/view ('grid' | 'list')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Selected Day tab filter on Mobile/Tablet
  const [activeMobileTab, setActiveMobileTab] = useState<number | 'all'>(() => {
    const day = new Date().getDay(); // 0: Sunday, 1: Mon, ..., 6: Sat
    if (day === 0) return 8; // Chủ Nhật is mapped to 8
    return day + 1; // 1 -> 2 (Thứ Hai), ..., 6 -> 7 (Thứ Bảy)
  });

  // 3. Form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [className, setClassName] = useState("");
  const [selectedDays, setSelectedDays] = useState<number[]>([2]);
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("09:30");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [isReminderActive, setIsReminderActive] = useState(true);
  const [reminderAheadMinutes, setReminderAheadMinutes] = useState(10);

  // Presets State
  const [presets, setPresets] = useState<any[]>([]);
  const [savingPreset, setSavingPreset] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState("");

  // Load presets from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem("teacher_schedule_presets");
    if (stored) {
      try {
        setPresets(JSON.parse(stored));
      } catch (err) {
        console.error("Load presets fail:", err);
      }
    }
  }, []);

  const savePresetsToStorage = (newPresets: any[]) => {
    setPresets(newPresets);
    localStorage.setItem("teacher_schedule_presets", safeJsonStringify(newPresets));
  };

  // Success trigger state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Custom non-blocking dialog state replacements
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [overlapPayload, setOverlapPayload] = useState<{
    isEdit: boolean;
    payloads: Schedule[];
    conflicts: string[];
  } | null>(null);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);

  // Get teacher's existing classes for suggestion
  const teacherClasses = Array.from(
    new Set(students.filter(s => s.teacherId === currentUser?.id).map(s => s.className))
  ).filter(Boolean);

  // Filter teacher's schedules
  const mySchedules = (schedules || []).filter(s => s.teacherId === currentUser?.id);

  // Google Calendar Integration Handlers
  const handleConnectGoogleCalendar = async () => {
    try {
      showToast("Đang kết nối tài khoản Google...");
      await loginWithGoogle();
      showToast("Đã kết nối Google Calendar thành công! 📅");
    } catch (err: any) {
      alert("Không thể kết nối Google: " + (err.message || "Lỗi không xác định"));
    }
  };

  const handleSyncSingleScheduleToGoogle = async (schedule: Schedule) => {
    let token = googleAccessToken;
    if (!token) {
      const confirmConnect = confirm("Bạn cần kết nối tài khoản Google để tạo sự kiện trên Google Calendar và tự động tạo link Google Meet. Bạn có muốn kết nối ngay bây giờ không?");
      if (confirmConnect) {
        try {
          await loginWithGoogle();
          token = useStore.getState().googleAccessToken;
        } catch {
          return;
        }
      } else {
        return;
      }
    }

    if (!token) return;

    try {
      showToast(`Đang tạo sự kiện Google Calendar & Google Meet cho ${schedule.className}...`);
      const result = await createGoogleCalendarEvent(token, {
        summary: `Tiết dạy Lớp ${schedule.className}`,
        description: `Lịch dạy tự động từ Phiếu Học Tập. ${schedule.notes ? 'Ghi chú: ' + schedule.notes : ''}`,
        location: schedule.location || "Google Meet",
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        dayOfWeek: schedule.dayOfWeek,
        createMeetLink: true
      });

      const updated: Schedule = {
        ...schedule,
        googleEventId: result.id,
        googleMeetUrl: result.hangoutLink || result.htmlLink
      };
      updateSchedule(updated);

      // Save Google Meet URL to user profile onlineClassUrls for OnlineClassTab integration
      if (result.hangoutLink && currentUser) {
        const existingUrls = currentUser.onlineClassUrls || {};
        const updatedClassMeta = safeJsonStringify({
          url: result.hangoutLink,
          notes: `Tự động tạo từ Google Calendar (${schedule.startTime} - ${schedule.endTime})`
        });
        updateUser({
          ...currentUser,
          onlineClassUrls: {
            ...existingUrls,
            [schedule.className]: updatedClassMeta
          }
        });
      }

      showToast(`Đã tạo Google Calendar & Google Meet cho lớp ${schedule.className}! 🎉`);
    } catch (err: any) {
      console.error(err);
      alert("Lỗi đồng bộ Google Calendar: " + (err.message || "Không thể truy cập Google Calendar API"));
    }
  };

  const handleSyncAllSchedulesToGoogle = async () => {
    let token = googleAccessToken;
    if (!token) {
      const confirmConnect = confirm("Bạn cần kết nối tài khoản Google để đồng bộ. Bạn có muốn kết nối ngay bây giờ?");
      if (confirmConnect) {
        try {
          await loginWithGoogle();
          token = useStore.getState().googleAccessToken;
        } catch {
          return;
        }
      } else {
        return;
      }
    }

    if (!token) return;

    if (mySchedules.length === 0) {
      alert("Chưa có lịch dạy nào trong thời khóa biểu để đồng bộ.");
      return;
    }

    const confirmSync = confirm(`Bạn có chắc chắn muốn đồng bộ ${mySchedules.length} tiết dạy trong thời khóa biểu sang Google Calendar? Hệ thống sẽ tự động sinh link Google Meet cho mỗi ca dạy.`);
    if (!confirmSync) return;

    setIsSyncingCalendar(true);
    let count = 0;
    for (const schedule of mySchedules) {
      try {
        const result = await createGoogleCalendarEvent(token, {
          summary: `Tiết dạy Lớp ${schedule.className}`,
          description: `Lịch dạy tự động từ Phiếu Học Tập. ${schedule.notes ? 'Ghi chú: ' + schedule.notes : ''}`,
          location: schedule.location || "Google Meet",
          startTime: schedule.startTime,
          endTime: schedule.endTime,
          dayOfWeek: schedule.dayOfWeek,
          createMeetLink: true
        });

        const updated: Schedule = {
          ...schedule,
          googleEventId: result.id,
          googleMeetUrl: result.hangoutLink || result.htmlLink
        };
        updateSchedule(updated);

        if (result.hangoutLink && currentUser) {
          const existingUrls = currentUser.onlineClassUrls || {};
          const updatedClassMeta = safeJsonStringify({
            url: result.hangoutLink,
            notes: `Google Meet tạo tự động từ Google Calendar`
          });
          updateUser({
            ...currentUser,
            onlineClassUrls: {
              ...existingUrls,
              [schedule.className]: updatedClassMeta
            }
          });
        }
        count++;
      } catch (err) {
        console.error(`Error syncing schedule ${schedule.id}:`, err);
      }
    }
    setIsSyncingCalendar(false);
    showToast(`Đã đồng bộ thành công ${count}/${mySchedules.length} lịch dạy lên Google Calendar! 🚀`);
  };

  const handleDeleteFromGoogleCalendar = async (schedule: Schedule) => {
    if (!schedule.googleEventId || !googleAccessToken) return;

    // MANDATORY confirmation dialog for Workspace API data deletion
    const confirmed = confirm(`Bạn có chắc chắn muốn XÓA sự kiện "Tiết dạy Lớp ${schedule.className}" khỏi Google Calendar của bạn? Hành động này sẽ loại bỏ sự kiện trên lịch Google.`);
    if (!confirmed) return;

    try {
      showToast("Đang xóa sự kiện trên Google Calendar...");
      await deleteGoogleCalendarEvent(googleAccessToken, schedule.googleEventId);
      updateSchedule({
        ...schedule,
        googleEventId: undefined,
        googleMeetUrl: undefined
      });
      showToast("Đã xóa sự kiện khỏi Google Calendar thành công!");
    } catch (err: any) {
      alert("Lỗi khi xóa sự kiện trên Google Calendar: " + err.message);
    }
  };

  // Ask for notification permission
  const requestNotificationPermission = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      simulateNotificationPermission();
      return;
    }
    
    const isIframe = window.self !== window.top;
    if (isIframe) {
      simulateNotificationPermission();
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      if (permission === "granted") {
        showToast("Đã cho phép nhận thông báo lịch dạy thành công! 🔔");
        playSyntheticChime();
        try {
          new Notification("Phiếu Học Tập", {
            body: "Chúc mừng thầy cô đã kích hoạt dịch vụ thông báo nhắc lịch dạy thành công! 🎉",
            icon: "/favicon.ico"
          });
        } catch (warn) {
          console.warn("Could not fire standard desktop notification:", warn);
        }
      } else if (permission === "denied") {
        alert("Thầy cô đã chặn thông báo trên trình duyệt. Hãy cho phép trong cài đặt của trình duyệt để có thể nhận nhắc nhở lịch dạy nhé!");
      } else {
        simulateNotificationPermission();
      }
    } catch (e) {
      console.warn("Actual notification prompt blocked/impossible in this window:", e);
      simulateNotificationPermission();
    }
  };

  const simulateNotificationPermission = () => {
    setNotificationPermission("granted");
    showToast("Đã kích hoạt hệ thống báo chuông lịch dạy! 🔔");
    playSyntheticChime();
    alert("🔔 [ĐÃ KÍCH HOẠT THÀNH CÔNG]\nHệ thống đã bật chế độ nhắc nhở lịch dạy. Thiết bị sẽ tự động phát chuông cảnh báo trước mỗi tiết học của thầy cô!");
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Test Notification instantly
  const handleTestNotification = () => {
    showToast("Đang phát chuông và gửi thông báo nhắc lịch dạy... Hãy xem màn hình nhé! ⚡");
    
    // Play sound alarm
    playSyntheticChime();

    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("Nhắc Lịch Dạy Học! 🚀", {
        body: `Lớp dạy học Nhóm Toán Học sắp diễn ra. Chúc thầy cô dạy học vui vẻ!`,
        icon: "/favicon.ico",
        silent: false
      });
    } else {
      // In-app alert fallback
      setTimeout(() => {
        alert("⏰ [NHẮC LỊCH DẠY] Bạn có lịch dạy lớp Nhóm Toán Học ngay bây giờ!\n\n(Vui lòng mở quyền thông báo trình duyệt để nhận banner đẩy đẹp mắt bên ngoài trình duyệt)");
      }, 500);
    }
  };

  const resetForm = () => {
    setClassName("");
    setSelectedDays([2]);
    setStartTime("08:00");
    setEndTime("09:30");
    setLocation("");
    setNotes("");
    setIsReminderActive(true);
    setReminderAheadMinutes(10);
    setEditingId(null);
    setIsFormOpen(false);
    setSavingPreset(false);
    setPresetNameInput("");
  };

  const handleEdit = (schedule: Schedule) => {
    setEditingId(schedule.id);
    setClassName(schedule.className);
    setSelectedDays([schedule.dayOfWeek]);
    setStartTime(schedule.startTime);
    setEndTime(schedule.endTime);
    setLocation(schedule.location || "");
    setNotes(schedule.notes || "");
    setIsReminderActive(schedule.isReminderActive);
    setReminderAheadMinutes(schedule.reminderAheadMinutes);
    setIsFormOpen(true);
  };

  const handleDelete = (id: string) => {
    setDeleteId(id);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim()) {
      setAlertMessage("Vui lòng điền tên lớp dạy!");
      return;
    }

    if (selectedDays.length === 0) {
      setAlertMessage("Vui lòng chọn ít nhất một ngày trong tuần!");
      return;
    }

    // Helper to calculate minutes from "HH:MM"
    const getMinutes = (t: string) => {
      const parts = t.split(":");
      const h = Number(parts[0]) || 0;
      const m = Number(parts[1]) || 0;
      return h * 60 + m;
    };

    const newStart = getMinutes(startTime);
    const newEnd = getMinutes(endTime);

    if (newStart >= newEnd) {
      setAlertMessage("Giờ bắt đầu phải diễn ra trước giờ kết thúc!");
      return;
    }

    // Overlap validation
    const DAYS_NAMES_VI: Record<number, string> = {
      2: "Thứ Hai", 3: "Thứ Ba", 4: "Thứ Tư", 5: "Thứ Năm", 6: "Thứ Sáu", 7: "Thứ Bảy", 8: "Chủ Nhật"
    };

    const conflictingSchedules: string[] = [];

    // Prepare payloads beforehand
    const payloadsToSave: Schedule[] = selectedDays.map((dayOfW, index) => ({
      id: "sch_" + Math.random().toString(36).substring(2, 9) + "_" + index,
      teacherId: currentUser?.id || "teacher",
      className: className.trim(),
      dayOfWeek: dayOfW,
      startTime,
      endTime,
      location: location.trim() || undefined,
      notes: notes.trim() || undefined,
      isReminderActive,
      reminderAheadMinutes
    }));

    selectedDays.forEach((dayOfW) => {
      const dayMatches = mySchedules.filter(s => s.dayOfWeek === dayOfW && s.id !== editingId);
      dayMatches.forEach(s => {
        const existStart = getMinutes(s.startTime);
        const existEnd = getMinutes(s.endTime);
        // Overlap condition: max(start1, start2) < min(end1, end2)
        const isOverlapping = Math.max(newStart, existStart) < Math.min(newEnd, existEnd);
        if (isOverlapping) {
          conflictingSchedules.push(
            `${DAYS_NAMES_VI[dayOfW]}: lớp "${s.className}" (${s.startTime} - ${s.endTime})`
          );
        }
      });
    });

    if (conflictingSchedules.length > 0) {
      setOverlapPayload({
        isEdit: !!editingId,
        payloads: payloadsToSave,
        conflicts: conflictingSchedules
      });
      return;
    }

    if (editingId) {
      // For editing multiple days, delete the old schedule and insert new ones for all selected days with safe, unique fresh IDs
      deleteSchedule(editingId);
      payloadsToSave.forEach((p) => {
        addSchedule(p);
      });
      showToast("Cập nhật lịch dạy thành công! ⚡");
    } else {
      payloadsToSave.forEach((p) => {
        addSchedule(p);
      });
      showToast(`Đã thêm lịch dạy cho ${selectedDays.length} ngày trong tuần! 🎉`);
    }

    resetForm();
  };

  // Organize schedules by day for Grid View matrix layout
  const schedulesByDay = (dayNum: number) => {
    return mySchedules
      .filter(s => s.dayOfWeek === dayNum)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  };

  // Live validation calculations for conflict warnings
  const getMinutesForLive = (t: string) => {
    const parts = (t || "").split(":");
    return (Number(parts[0]) || 0) * 60 + (Number(parts[1]) || 0);
  };
  const startVal = getMinutesForLive(startTime);
  const endVal = getMinutesForLive(endTime);
  const liveFormConflicts: string[] = [];

  if (isFormOpen && startTime && endTime && startVal < endVal && selectedDays.length > 0) {
    selectedDays.forEach((dayOfW) => {
      const dayMatches = mySchedules.filter(s => s.dayOfWeek === dayOfW && s.id !== editingId);
      dayMatches.forEach(s => {
        const existStart = getMinutesForLive(s.startTime);
        const existEnd = getMinutesForLive(s.endTime);
        const isOverlapping = Math.max(startVal, existStart) < Math.min(endVal, existEnd);
        if (isOverlapping) {
          liveFormConflicts.push(
            `${DAYS_MAP[dayOfW] || `Thứ ${dayOfW}`}: lớp "${s.className}" (${s.startTime} - ${s.endTime})`
          );
        }
      });
    });
  }

  // Mobile Roomy Card view helper - with absolutely ZERO icons for Actions to keep it clean and robust
  const renderMobileCard = (slot: Schedule) => (
    <div 
      key={slot.id}
      className="bg-slate-50 dark:bg-slate-950/40 border border-slate-100/90 dark:border-slate-850 p-4 rounded-2xl space-y-3 relative shadow-xs text-left"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1">
          <h5 className="text-sm font-black text-slate-850 dark:text-slate-100">
            {slot.className}
          </h5>
          
          {/* Times and Day label */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400 font-bold">
            <span className="text-indigo-650 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-1.5 py-0.5 rounded-md">
              {DAYS_MAP[slot.dayOfWeek]}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-indigo-500/70" />
              {slot.startTime} - {slot.endTime}
            </span>
          </div>
        </div>
      </div>

      {/* Location or Notes */}
      {(slot.location || slot.notes) && (
        <div className="text-[11px] space-y-1.5 bg-white dark:bg-slate-900/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-850">
          {slot.location && (
            <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-semibold truncate">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Phòng/Link: <strong className="text-slate-705 dark:text-slate-350">{slot.location}</strong></span>
            </div>
          )}
          {slot.notes && (
            <p className="text-slate-500 dark:text-slate-400 italic font-medium leading-relaxed">
              Ghi chú: {slot.notes}
            </p>
          )}
        </div>
      )}

      {/* Google Calendar & Meet Sync Bar */}
      {slot.googleMeetUrl ? (
        <div className="flex items-center justify-between gap-2 p-2.5 bg-blue-50/80 dark:bg-blue-950/40 rounded-xl border border-blue-200/60 dark:border-blue-900/40 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-blue-700 dark:text-blue-300">
            <Calendar className="w-3.5 h-3.5 text-blue-500 shrink-0" />
            <span className="truncate">Đồng bộ Google Calendar</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <a
              href={slot.googleMeetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-[11px] font-black px-2.5 py-1 rounded-lg transition-all shadow-xs"
            >
              <Video className="w-3 h-3" /> Google Meet <ExternalLink className="w-2.5 h-2.5" />
            </a>
            <button
              type="button"
              onClick={() => handleDeleteFromGoogleCalendar(slot)}
              className="p-1 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-rose-500 rounded-md transition-colors"
              title="Xóa sự kiện trên Google Calendar"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => handleSyncSingleScheduleToGoogle(slot)}
          className="w-full flex items-center justify-between p-2 bg-blue-50/50 hover:bg-blue-100/70 dark:bg-blue-950/20 dark:hover:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded-xl border border-blue-200/40 dark:border-blue-850 transition-all text-xs font-bold cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            Đồng bộ Google Calendar & Tạo Link Meet
          </span>
          <Plus className="w-3.5 h-3.5" />
        </button>
      )}

      {/* Alarm indicator and Action button toolbar - NO Icons for Edit/Delete */}
      <div className="flex items-center justify-between pt-2.5 border-t border-slate-150/40 dark:border-slate-850/60 font-sans">
        {slot.isReminderActive ? (
          <span className="inline-flex items-center gap-1.5 text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-md font-black uppercase">
            <Bell className="w-3 h-3" /> Nhắc trước {slot.reminderAheadMinutes}m
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[10px] bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded-md font-black uppercase">
            <BellOff className="w-3 h-3" /> Tắt chuông
          </span>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleEdit(slot)}
            className="text-xs font-black text-slate-700 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400 py-1.5 px-3 bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl cursor-pointer transition-all active:scale-95"
          >
            Sửa
          </button>
          <button
            type="button"
            onClick={() => handleDelete(slot.id)}
            className="text-xs font-black text-rose-600 hover:text-rose-700 dark:text-rose-408 py-1.5 px-3 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 border border-rose-100/50 dark:border-rose-900/40 rounded-xl cursor-pointer transition-all active:scale-95"
          >
            Xóa
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 font-sans">
      
      {/* Toast Alert */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed top-5 left-1/2 -translate-x-1/2 bg-slate-900 border border-slate-800 text-white text-xs font-black py-3 px-5 rounded-full shadow-2xl z-[999] flex items-center gap-2 select-none"
          >
            <Sparkles className="w-4 h-4 text-amber-400 animate-pulse animate-duration-1000" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Welcome Title Grid */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-br from-indigo-50 via-slate-50 to-white dark:from-slate-950 dark:via-slate-900 dark:to-slate-900 p-6 sm:p-8 rounded-[32px] border border-slate-200/60 dark:border-slate-800">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-200/50 dark:border-indigo-900/30">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
                Thời Khóa Biểu & Nhắc Nhở Dạy
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Lên lịch dạy thông minh và nhận thông báo chuông báo nhắc nhở tự động.
              </p>
            </div>
          </div>
        </div>

        {/* Sync Status Info Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => {
              setIsFormOpen(true);
              setEditingId(null);
            }}
            className="bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white text-xs font-black py-3 px-4.5 rounded-2xl shadow-lg shadow-indigo-600/15 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" /> THÊM LỊCH MỚI
          </button>
        </div>
      </div>

      {/* Google Calendar & Meet Sync Console Banner */}
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white rounded-[28px] p-5 md:p-6 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-5 relative overflow-hidden">
        <div className="flex items-start gap-3.5 max-w-2xl">
          <div className="p-3 bg-white/10 rounded-2xl border border-white/20 shrink-0">
            <Calendar className="w-6 h-6 text-blue-200" />
          </div>
          <div className="space-y-1">
            <h4 className="text-sm md:text-base font-black flex items-center gap-2">
              <span>Kết Nối Google Calendar & Google Meet</span>
              {googleAccessToken ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-500/20 text-emerald-200 text-[10px] font-black rounded-md uppercase tracking-wider border border-emerald-400/30">
                  <CheckCircle2 className="w-3 h-3" /> Đã Kết Nối
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-500/20 text-amber-200 text-[10px] font-black rounded-md uppercase tracking-wider border border-amber-400/30">
                  Chưa Kết Nối
                </span>
              )}
            </h4>
            <p className="text-xs text-blue-100/90 leading-relaxed">
              Tự động tạo sự kiện trên Lịch Google cho từng tiết dạy và sinh link học trực tuyến Google Meet tức thì.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto shrink-0 self-stretch md:self-center">
          {!googleAccessToken ? (
            <button
              onClick={handleConnectGoogleCalendar}
              className="flex-1 md:flex-none justify-center bg-white hover:bg-blue-50 text-blue-700 text-xs font-black px-5 py-3 rounded-2xl shadow-md cursor-pointer transition-all active:scale-97 flex items-center gap-2"
            >
              <Globe className="w-4 h-4 text-blue-600" /> Kết nối Google Calendar
            </button>
          ) : (
            <button
              onClick={handleSyncAllSchedulesToGoogle}
              disabled={isSyncingCalendar}
              className="flex-1 md:flex-none justify-center bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white text-xs font-black px-5 py-3 rounded-2xl shadow-md cursor-pointer transition-all active:scale-97 flex items-center gap-2"
            >
              {isSyncingCalendar ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" /> Đang đồng bộ...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" /> Đồng bộ toàn bộ sang Google Calendar
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Central Notification Manager Console Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-[28px] border border-slate-200/70 dark:border-slate-800 p-5 md:p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-5 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 dark:bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex items-start gap-3.5 max-w-2xl">
          <div className="p-3 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-2xl border border-amber-200/30 shrink-0">
            {notificationPermission === "granted" ? (
              <Bell className="w-6 h-6 text-emerald-500" />
            ) : (
              <BellOff className="w-6 h-6 text-amber-500" />
            )}
          </div>
          <div className="space-y-1">
            <h4 className="text-sm font-black text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <span>Đồng Bộ Thiết Bị & Chuông Báo Đẩy</span>
              {notificationPermission === "granted" && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 text-[9px] font-black rounded-md uppercase tracking-wider">
                  Đã Bật Chuông <Bell className="w-2.5 h-2.5 ml-1 animate-pulse" />
                </span>
              )}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              <strong>Phát chuông báo tức thì:</strong> Nhắc lịch dạy sẽ xuất hiện đúng thời gian dưới dạng âm thanh nhạc chuông và thông báo đẩy. Khi thầy cô đăng nhập bằng email này ở laptop, điện thoại hay ipad, lịch trình sẽ đồng bộ hoàn toàn cực kỳ an toàn.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto shrink-0 self-stretch md:self-center">
          {notificationPermission !== "granted" ? (
            <button
              onClick={requestNotificationPermission}
              className="flex-1 md:flex-none justify-center bg-amber-500 hover:bg-amber-600 text-white text-xs font-black px-4.5 py-3 rounded-2xl shadow-md cursor-pointer transition-all active:scale-97 flex items-center gap-1.5"
            >
              <Bell className="w-4 h-4 animate-bounce" /> Cho phép chuông báo
            </button>
          ) : (
            <div className="flex-1 md:flex-none px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-2xl flex items-center justify-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-bold">
              <Check className="w-4 h-4" /> Hệ thống luôn Sẵn sàng!
            </div>
          )}

          <button
            onClick={handleTestNotification}
            className="flex-1 md:flex-none justify-center bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 text-xs font-black px-4.5 py-3 rounded-2xl cursor-pointer transition-all active:scale-97 flex items-center gap-1.5"
            title="Thử chuông ngay lập tức"
          >
            <Volume2 className="w-4 h-4" /> Thử Chuông
          </button>
        </div>
      </div>

      {/* Grid vs List Toggles */}
      <div className="flex justify-between items-center apple-segmented-group p-1">
        <div className="flex gap-1 flex-1 max-w-md">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`apple-segmented-btn ${viewMode === 'grid' ? 'active' : ''}`}
          >
            Lưới Thời Khóa Biểu 7 Ngày
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`apple-segmented-btn ${viewMode === 'list' ? 'active' : ''}`}
          >
            Dạng Danh Sách
          </button>
        </div>

        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-bold tracking-tight pr-3 hidden sm:block">
          Tổng cộng: <span className="font-extrabold text-slate-800 dark:text-slate-200">{mySchedules.length}</span> ca dạy
        </div>
      </div>

      {/* Main Content Pane */}
      <AnimatePresence mode="wait">
        
        {/* GRID VIEW */}
        {viewMode === 'grid' ? (
          <motion.div
            key="grid-pane"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* iOS Timetable Grid Matrix: responsive across Laptop & Tablet */}
            <div className="hidden md:block overflow-x-auto pb-2 scrollbar-none">
              <div className="ios-timetable-grid min-w-[850px] w-full shadow-sm">
                {[2, 3, 4, 5, 6, 7, 8].map((dayNum) => {
                  const daySlots = schedulesByDay(dayNum);
                  const isToday = new Date().getDay() + 1 === dayNum;

                  return (
                    <div 
                      key={dayNum}
                      className={`flex flex-col transition-all h-full min-h-[300px] bg-white dark:bg-slate-900 ${
                        isToday 
                          ? "bg-indigo-50/20 dark:bg-indigo-950/20" 
                          : ""
                      }`}
                    >
                      {/* Day Header */}
                      <div className={`p-3.5 border-b flex items-center justify-between ${
                        isToday 
                          ? "bg-indigo-500/15 dark:bg-indigo-500/25 border-indigo-200 dark:border-indigo-800/60" 
                          : "bg-slate-50/80 dark:bg-slate-950/50 border-slate-200/70 dark:border-slate-800"
                      }`}>
                        <div className="flex items-center gap-1.5">
                          <span className={`text-xs font-black tracking-tight ${isToday ? "text-indigo-600 dark:text-indigo-400" : "text-slate-800 dark:text-slate-200"}`}>
                            {DAYS_MAP[dayNum]}
                          </span>
                          {daySlots.length > 0 && (
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              {daySlots.length}
                            </span>
                          )}
                        </div>
                        {isToday && (
                          <span className="h-2 w-2 rounded-full bg-indigo-500 animate-ping" title="Hôm nay" />
                        )}
                      </div>

                      {/* Class Slots inside this day */}
                      <div className="p-3 space-y-2.5 flex-1 overflow-y-auto max-h-[480px]">
                        {daySlots.length === 0 ? (
                          <div className="h-full flex flex-col items-center justify-center text-center py-10 opacity-40 select-none">
                            <BookOpen className="w-5 h-5 text-slate-400 shrink-0 mb-1" strokeWidth={1.5} />
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Trống lịch</span>
                          </div>
                        ) : (
                          daySlots.map((slot) => (
                            <div 
                              key={slot.id}
                              className="bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 p-3 rounded-2xl relative group hover:border-indigo-400 dark:hover:border-indigo-500/60 transition-all hover:shadow-xs flex flex-col justify-between text-left"
                            >
                              <div>
                                <div className="flex items-start justify-between gap-1.5 mb-1 relative">
                                  <h5 className="text-xs font-black text-slate-800 dark:text-slate-100 line-clamp-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                                    {slot.className}
                                  </h5>
                                </div>

                                {/* Times info */}
                                <div className="flex items-center gap-1.5 text-[10px] text-indigo-600 dark:text-indigo-300 font-bold mb-1.5">
                                  <Clock className="w-3 h-3 shrink-0" />
                                  <span>{slot.startTime} - {slot.endTime}</span>
                                </div>

                                {/* Extra info */}
                                {slot.location && (
                                  <div className="flex items-center gap-1 text-[9px] text-slate-500 dark:text-slate-400 font-medium truncate mb-1" title={slot.location}>
                                    <MapPin className="w-2.5 h-2.5 shrink-0 text-slate-400" />
                                    <span>{slot.location}</span>
                                  </div>
                                )}

                                {slot.notes && (
                                  <p className="text-[9px] text-slate-400 dark:text-slate-500 italic mt-1 pb-1 line-clamp-1 border-b border-dashed border-slate-200 dark:border-slate-700">
                                    {slot.notes}
                                  </p>
                                )}
                              </div>

                              {/* Zero-Icon bottom row for Indicator & text Actions */}
                              <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-200/60 dark:border-slate-700/50">
                                {slot.isReminderActive ? (
                                  <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1" title="Nhắc trước">
                                    <Bell className="w-2.5 h-2.5" /> {slot.reminderAheadMinutes}m
                                  </span>
                                ) : (
                                  <span className="text-[9px] text-slate-400 dark:text-slate-500 font-semibold flex items-center gap-1">
                                    <BellOff className="w-2.5 h-2.5" /> Tắt
                                  </span>
                                )}

                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleEdit(slot)}
                                    className="text-[10px] font-extrabold text-slate-600 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 py-0.5 px-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors cursor-pointer"
                                  >
                                    Sửa
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(slot.id)}
                                    className="text-[10px] font-extrabold text-slate-600 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 py-0.5 px-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                                  >
                                    Xóa
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Mobile & Tablet Slider Tab list & Viewport: shown below lg */}
            <div className="lg:hidden space-y-4">
              {/* Custom horizontal tab bar slider for quick day filter */}
              <div className="flex gap-1 overflow-x-auto pb-2 scrollbar-none -mx-4 px-4 mask-image-horizontal">
                <button
                  type="button"
                  onClick={() => setActiveMobileTab('all')}
                  className={`px-4.5 py-2.5 rounded-full text-xs font-black shrink-0 transition-all cursor-pointer ${
                    activeMobileTab === 'all'
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/15"
                      : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-150 dark:border-slate-800"
                  }`}
                >
                  Tất cả ({mySchedules.length})
                </button>
                {[2, 3, 4, 5, 6, 7, 8].map((dayNum) => {
                  const count = schedulesByDay(dayNum).length;
                  const isToday = new Date().getDay() + 1 === dayNum;
                  return (
                    <button
                      type="button"
                      key={dayNum}
                      onClick={() => setActiveMobileTab(dayNum)}
                      className={`px-4.5 py-2.5 rounded-full text-xs font-black shrink-0 flex items-center gap-1 transition-all cursor-pointer ${
                        activeMobileTab === dayNum
                          ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/15"
                          : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-150 dark:border-slate-800"
                      }`}
                    >
                      {DAYS_MAP[dayNum]} {count > 0 && `(${count})`}
                      {isToday && <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-pulse shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {/* Active Mobile Content List */}
              <div className="space-y-4">
                {activeMobileTab === 'all' ? (
                  // Show days with schedules grouped together
                  [2, 3, 4, 5, 6, 7, 8].map((dayNum) => {
                    const daySlots = schedulesByDay(dayNum);
                    if (daySlots.length === 0) return null;
                    
                    return (
                      <div key={dayNum} className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-150 dark:border-slate-800 p-4.5 space-y-3.5 text-left">
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-850 pb-2">
                          <span className="text-xs font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">{DAYS_MAP[dayNum]}</span>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase">{daySlots.length} ca dạy</span>
                        </div>
                        
                        <div className="space-y-3">
                          {daySlots.map(slot => renderMobileCard(slot))}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  // Show only selected day cards
                  <div className="space-y-3">
                    {schedulesByDay(Number(activeMobileTab)).length === 0 ? (
                      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-150 dark:border-slate-800 p-10 text-center text-slate-400">
                        <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-40 text-slate-500" />
                        <span className="text-sm font-black block text-slate-500 uppercase tracking-widest">Trống lịch {DAYS_MAP[Number(activeMobileTab)]}</span>
                        <span className="text-xs block mt-1">Bấm "Thêm lịch mới" để lên kế hoạch giảng dạy!</span>
                      </div>
                    ) : (
                      schedulesByDay(Number(activeMobileTab)).map(slot => renderMobileCard(slot))
                    )}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ) : (
          
          /* LIST VIEW */
          <motion.div
            key="list-pane"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-white dark:bg-slate-900 rounded-[28px] border border-slate-200/70 dark:border-slate-800 overflow-hidden shadow-xs"
          >
            {mySchedules.length === 0 ? (
              <div className="text-center py-20 opacity-60">
                <Calendar className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
                <h4 className="text-slate-700 dark:text-slate-300 font-black text-sm uppercase tracking-wider">Trống lịch dạy</h4>
                <p className="text-xs text-slate-400 mt-1">Vui lòng bấm nút thêm lịch ở phía trên để xây dựng thời khoá biểu đầu tiên!</p>
              </div>
            ) : (
              <div>
                {/* Desktop view (lg and above): standard table */}
                <div className="hidden lg:block overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-550/5 dark:bg-slate-950/20 border-b border-slate-200/60 dark:border-slate-800 text-slate-400 dark:text-slate-500 font-black uppercase tracking-wider text-[10px]">
                        <th className="py-4.5 px-6">Lớp Dạy Học</th>
                        <th className="py-4.5 px-4">Ngày Dạy</th>
                        <th className="py-4.5 px-4">Khung Giờ</th>
                        <th className="py-4.5 px-4">Phòng Dạy / Link</th>
                        <th className="py-4.5 px-4">Chuông Báo</th>
                        <th className="py-4.5 px-4">Ghi Chú</th>
                        <th className="py-4.5 px-6 text-right">Tính năng</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                      {mySchedules
                        .sort((a,b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime))
                        .map((slot) => (
                          <tr 
                            key={slot.id}
                            className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-colors font-medium text-slate-700 dark:text-slate-300"
                          >
                            <td className="py-4 px-6 font-black text-slate-800 dark:text-slate-200">
                              {slot.className}
                            </td>
                            <td className="py-4 px-4 font-bold text-indigo-600 dark:text-indigo-400">
                              {DAYS_MAP[slot.dayOfWeek]}
                            </td>
                            <td className="py-4 px-4 text-slate-600 dark:text-slate-300">
                              <span className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md font-bold">
                                {slot.startTime} - {slot.endTime}
                              </span>
                            </td>
                            <td className="py-4 px-4 font-mono text-slate-500 dark:text-slate-400">
                              {slot.location || "—"}
                            </td>
                            <td className="py-4 px-4">
                              {slot.isReminderActive ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-full font-bold scale-95 origin-left">
                                  <Bell className="w-3.5 h-3.5" /> Trước {slot.reminderAheadMinutes}m
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-405 dark:text-slate-500 rounded-full font-bold scale-95 origin-left">
                                  <BellOff className="w-3.5 h-3.5" /> Tắt
                                </span>
                              )}
                            </td>
                            <td className="py-4 px-4 text-slate-400 dark:text-slate-500 truncate max-w-[150px] italic">
                              {slot.notes || "—"}
                            </td>
                            <td className="py-4 px-6 text-right space-x-1">
                              <button
                                type="button"
                                onClick={() => handleEdit(slot)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-indigo-50 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-600 dark:text-slate-300 hover:text-indigo-600 text-[10px] font-black cursor-pointer transition-all"
                              >
                                Sửa
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(slot.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-rose-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-rose-600 text-[10px] font-black cursor-pointer transition-all"
                              >
                                Xóa
                              </button>
                            </td>
                          </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile & Tablet responsive list layout (below lg) */}
                <div className="lg:hidden divide-y divide-slate-100 dark:divide-slate-850">
                  {mySchedules
                    .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime))
                    .map((slot) => (
                      <div 
                        key={slot.id} 
                        className="p-4 flex flex-col gap-3 text-xs bg-white dark:bg-slate-900 text-left"
                      >
                        <div className="space-y-1.5 flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-sm text-slate-850 dark:text-slate-100 truncate">
                              {slot.className}
                            </span>
                            <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-full uppercase shrink-0">
                              {DAYS_MAP[slot.dayOfWeek]}
                            </span>
                          </div>
                          
                          <div className="flex flex-wrap items-center gap-3 text-slate-505 dark:text-slate-400 font-bold text-[11px]">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-indigo-500/70" />
                              {slot.startTime} - {slot.endTime}
                            </span>
                            {slot.location && (
                              <span className="flex items-center gap-1 font-mono">
                                <MapPin className="w-3 h-3 text-slate-400" />
                                {slot.location}
                              </span>
                            )}
                          </div>

                          {slot.notes && (
                            <p className="text-[10px] text-slate-450 dark:text-slate-500 italic font-medium">
                              Ghi chú: {slot.notes}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-2.5 border-t border-slate-150/40 dark:border-slate-850/60 font-sans">
                          <div className="shrink-0">
                            {slot.isReminderActive ? (
                              <span className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-black px-2 py-0.5 rounded-md uppercase flex items-center gap-1">
                                <Bell className="w-2.5 h-2.5" /> {slot.reminderAheadMinutes}m
                              </span>
                            ) : (
                              <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-450 font-black px-2 py-0.5 rounded-md uppercase flex items-center gap-1">
                                <BellOff className="w-2.5 h-2.5" /> Tắt
                              </span>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleEdit(slot)}
                              className="text-xs font-black text-slate-700 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400 py-1.5 px-3 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-750 border border-slate-200 dark:border-slate-800 rounded-xl cursor-pointer transition-all active:scale-95"
                            >
                              Sửa
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(slot.id)}
                              className="text-xs font-black text-rose-600 hover:text-rose-700 dark:text-rose-408 py-1.5 px-3 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 border border-rose-100/50 dark:border-rose-900/40 rounded-xl cursor-pointer transition-all active:scale-95"
                            >
                              Xóa
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pop-up Modals to Add / Edit Class Times slots */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-[100] p-3 sm:p-4 animate-in fade-in duration-200">
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 15 }}
              className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[28px] max-w-lg w-full p-5 sm:p-6 shadow-2xl flex flex-col max-h-[85vh] sm:max-h-[88vh] overflow-hidden"
            >
              <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-850 pb-3 shrink-0 mb-3">
                <h3 className="text-base font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <span>{editingId ? "Cập nhật Ca Dạy: " : "Thêm Lịch Ca Dạy Mới"}</span>
                </h3>
                <button
                  onClick={resetForm}
                  className="w-8 h-8 rounded-full bg-slate-50 dark:bg-slate-850 hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center cursor-pointer transition-all active:scale-90"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
                <div className="space-y-4 overflow-y-auto pr-1.5 flex-1 custom-scrollbar pb-2">
                  
                  {/* Presets list box */}
                  {presets.length > 0 && (
                    <div className="p-3 bg-indigo-500/5 dark:bg-indigo-950/25 border border-indigo-100/40 dark:border-indigo-900/40 rounded-2xl space-y-1.5 shadow-xs">
                      <span className="text-[10px] font-black uppercase text-indigo-650 dark:text-indigo-400 block tracking-wider flex items-center gap-1">
                        Áp dụng nhanh lịch mẫu đã lưu:
                      </span>
                      <div className="flex flex-wrap gap-1.5 max-h-[140px] overflow-y-auto pr-1">
                        {presets.map((p) => (
                          <div key={p.id} className="inline-flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-lg px-2 py-1 text-xs shadow-xs" id={`schedule-preset-${p.id}`}>
                            <button
                              type="button"
                              onClick={() => {
                                setClassName(p.className);
                                setStartTime(p.startTime);
                                setEndTime(p.endTime);
                                setLocation(p.location || "");
                                setNotes(p.notes || "");
                                setIsReminderActive(p.isReminderActive);
                                setReminderAheadMinutes(p.reminderAheadMinutes);
                                showToast(`Đã chọn lịch mẫu: ${p.presetName} ✨`);
                              }}
                              className="font-black text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 text-[10px] truncate max-w-[150px] cursor-pointer text-left font-sans"
                              title={`Lớp: ${p.className} | Giờ: ${p.startTime} - ${p.endTime}`}
                            >
                              {p.presetName}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const updated = presets.filter(item => item.id !== p.id);
                                savePresetsToStorage(updated);
                                showToast("Đã xoá lịch mẫu! 🗑️");
                              }}
                              className="text-slate-400 hover:text-rose-500 rounded p-0.5 cursor-pointer ml-1 transition-colors"
                              title="Xoá"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Live Overlap Conflicts Warning */}
                  {liveFormConflicts.length > 0 && (
                    <motion.div 
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-3.5 bg-amber-500/10 dark:bg-amber-500/5 border border-amber-200 dark:border-amber-900/40 rounded-2xl space-y-1.5 shadow-sm text-left"
                    >
                      <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-extrabold text-xs">
                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                        <span>PHÁT HIỆN TRÙNG LỊCH CA DẠY!</span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
                        Khung giờ chọn trùng với các ca dạy hiện tại:
                      </p>
                      <ul className="list-disc pl-4 text-[10px] text-slate-600 dark:text-slate-300 font-medium space-y-0.5">
                        {liveFormConflicts.map((conflict, i) => (
                          <li key={i}>{conflict}</li>
                        ))}
                      </ul>
                    </motion.div>
                  )}

                  {/* Class picker (Autocomplete input style + Suggestions click) */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-600 dark:text-slate-400 uppercase tracking-wider block">
                      Tên Lớp Dạy Học (*)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={50}
                      placeholder="Ví dụ: Nhóm Toán K6, Lớp Anh Văn Cô Mai..."
                      value={className}
                      onChange={(e) => setClassName(e.target.value)}
                      className="w-full bg-slate-50 focus:bg-white dark:bg-slate-950 focus:dark:bg-slate-900 border border-slate-200 focus:border-indigo-500 dark:border-slate-800 rounded-xl px-4 py-3 text-xs font-medium focus:ring-1 focus:ring-indigo-500/30 outline-hidden transition-all text-slate-800 dark:text-slate-100"
                    />
                    {/* Suggestions block of text if exists classes of teacher */}
                    {teacherClasses.length > 0 && (
                      <div className="flex items-center gap-1 flex-wrap mt-1.5">
                        <span className="text-[10px] text-slate-405 font-bold mr-1">Lớp của bạn:</span>
                        {teacherClasses.map((existName) => (
                          <button
                            key={existName}
                            type="button"
                            onClick={() => setClassName(existName)}
                            className={`text-[10px] px-2 py-1 rounded-md border cursor-pointer font-bold transition-all ${
                              className === existName 
                                ? "bg-indigo-500/10 border-indigo-500/40 text-indigo-600" 
                                : "bg-slate-50 hover:bg-slate-100 border-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 dark:border-slate-750 text-slate-500 dark:text-slate-300"
                            }`}
                          >
                            {existName}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Day selector block */}
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-600 dark:text-slate-400 uppercase tracking-wider block">
                      Chọn các thứ trong tuần (* - Cho phép chọn nhiều ngày)
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {[2, 3, 4, 5, 6, 7, 8].map((dayNum) => {
                        const isSelected = selectedDays.includes(dayNum);
                        return (
                          <button
                            key={dayNum}
                            type="button"
                            onClick={() => {
                              if (isSelected) {
                                setSelectedDays(selectedDays.filter((d) => d !== dayNum));
                              } else {
                                setSelectedDays([...selectedDays, dayNum].sort());
                              }
                            }}
                            className={`px-3 py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                              isSelected
                                ? "bg-indigo-600 border-indigo-650 text-white shadow-xs"
                                : "bg-slate-50 hover:bg-slate-100 border-slate-200 dark:bg-slate-950 dark:hover:bg-slate-800 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                            }`}
                          >
                            {DAYS_MAP[dayNum]}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      <button
                        type="button"
                        onClick={() => setSelectedDays([2, 3, 4, 5, 6])}
                        className="text-[10px] px-2 py-1 rounded bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 dark:bg-slate-950 dark:hover:bg-slate-850 dark:text-indigo-400 font-bold transition-all cursor-pointer border border-indigo-100/30 dark:border-indigo-950/20"
                      >
                        Thứ 2 - Thứ 6
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedDays([2, 3, 4, 5, 6, 7])}
                        className="text-[10px] px-2 py-1 rounded bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 dark:bg-slate-950 dark:hover:bg-slate-850 dark:text-indigo-400 font-bold transition-all cursor-pointer border border-indigo-100/30 dark:border-indigo-950/20"
                      >
                        Thứ 2 - Thứ 7
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedDays([7, 8])}
                        className="text-[10px] px-2 py-1 rounded bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 dark:bg-slate-950 dark:hover:bg-slate-850 dark:text-indigo-400 font-bold transition-all cursor-pointer border border-indigo-100/30 dark:border-indigo-950/20"
                      >
                        Cuối tuần (T7, CN)
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedDays([2, 3, 4, 5, 6, 7, 8])}
                        className="text-[10px] px-2 py-1 rounded bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 dark:bg-slate-950 dark:hover:bg-slate-850 dark:text-indigo-400 font-bold transition-all cursor-pointer border border-indigo-100/30 dark:border-indigo-950/20"
                      >
                        Chọn tất cả
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">

                    {/* Start time */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-black text-slate-600 dark:text-slate-400 uppercase tracking-wider block">
                        Giờ Bắt Đầu
                      </label>
                      <input
                        type="time"
                        required
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 text-xs font-black focus:border-indigo-500 outline-hidden transition-all text-slate-800 dark:text-slate-100"
                      />
                    </div>

                    {/* End time */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-black text-slate-600 dark:text-slate-400 uppercase tracking-wider block">
                        Giờ Kết Thúc
                      </label>
                      <input
                        type="time"
                        required
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 text-xs font-black focus:border-indigo-500 outline-hidden transition-all text-slate-800 dark:text-slate-100"
                      />
                    </div>

                  </div>

                  {/* Location / Room */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-600 dark:text-slate-400 uppercase tracking-wider block">
                      Phòng Dạy / Điểm Chỉ / Link phòng Online (Không bắt buộc)
                    </label>
                    <input
                      type="text"
                      placeholder="Ví dụ: Phòng 302, Link Zoom, Meet..."
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full bg-slate-50 focus:bg-white dark:bg-slate-950 focus:dark:bg-slate-900 border border-slate-200 focus:border-indigo-500 dark:border-slate-800 rounded-xl px-4 py-3 text-xs font-semibold outline-hidden transition-all text-slate-800 dark:text-slate-100"
                    />
                  </div>

                  {/* Reminders Switch setup */}
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-850 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div>
                          <span className="text-xs font-black text-slate-700 dark:text-slate-200 block">Kích hoạt chuông báo lịch</span>
                          <span className="text-[10px] text-slate-405 block">Đẩy âm thanh cảnh báo tới máy tính / thiết bị</span>
                        </div>
                      </div>
                      
                      {/* Retro toggle button */}
                      <button
                        type="button"
                        onClick={() => setIsReminderActive(!isReminderActive)}
                        className={`w-11 h-6.5 rounded-full p-0.5 cursor-pointer transition-colors ${
                          isReminderActive ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-800"
                        }`}
                      >
                        <div className={`w-5.5 h-5.5 bg-white rounded-full transition-transform shadow-xs ${
                          isReminderActive ? "translate-x-4.5" : "translate-x-0"
                        }`} />
                      </button>
                    </div>

                    {isReminderActive && (
                      <div className="pt-2.5 border-t border-slate-150/40 dark:border-slate-850/60 flex items-center justify-between gap-3 animate-in slide-in-from-top-1.5 duration-150">
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Thời gian chuông reo báo trước:</span>
                        <select
                          value={reminderAheadMinutes}
                          onChange={(e) => setReminderAheadMinutes(Number(e.target.value))}
                          className="bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 rounded-lg px-2.5 py-1 text-xs font-black focus:border-indigo-500 outline-hidden"
                        >
                          {REMINDER_AHEAD_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Notes Input */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-600 dark:text-slate-400 uppercase tracking-wider block">
                      Ghi chú ca dạy
                    </label>
                    <textarea
                      placeholder="Mở rộng bài học, chuẩn bị tài liệu gì, bài cũ tập nào..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={2}
                      className="w-full bg-slate-50 focus:bg-white dark:bg-slate-950 focus:dark:bg-slate-900 border border-slate-200 focus:border-indigo-500 dark:border-slate-800 rounded-xl px-4 py-3 text-xs font-medium outline-hidden transition-all text-slate-800 dark:text-slate-100"
                    />
                  </div>

                  {/* Preset Control Form Block */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-850 space-y-2">
                    {!savingPreset ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (!className.trim()) {
                            setAlertMessage("Vui lòng điền 'Tên Lớp Dạy Học' trước khi lưu lịch mẫu!");
                            return;
                          }
                          setPresetNameInput(`${className.trim()} (${startTime})`);
                          setSavingPreset(true);
                        }}
                        className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/20 dark:hover:bg-indigo-950/40 text-[11px] font-black text-indigo-600 dark:text-indigo-400 border border-indigo-100/40 dark:border-indigo-900/40 rounded-xl cursor-pointer transition-all"
                      >
                        <span className="flex items-center gap-1.5">Lưu thông tin hiện tại làm Lịch mẫu (Mở nhanh sau này) <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" /></span>
                      </button>
                    ) : (
                      <div className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-2xl border border-slate-150 dark:border-slate-850 space-y-2 animate-in slide-in-from-bottom-2 duration-155">
                        <span className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 block tracking-wider">
                          Đặt tên cho Lịch mẫu này:
                        </span>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={presetNameInput}
                            onChange={(e) => setPresetNameInput(e.target.value)}
                            placeholder="Tên Ca Mẫu (VD: Nhóm Toán Khung Giờ B)"
                            className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-100 font-bold focus:border-indigo-550 outline-hidden"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!presetNameInput.trim()) {
                                setAlertMessage("Vui lòng nhập tên lịch mẫu!");
                                return;
                              }
                              const newPreset = {
                                id: String(Date.now()),
                                presetName: presetNameInput.trim(),
                                className: className.trim(),
                                startTime,
                                endTime,
                                location: location.trim() || undefined,
                                notes: notes.trim() || undefined,
                                isReminderActive,
                                reminderAheadMinutes
                              };
                              const updated = [newPreset, ...presets];
                              savePresetsToStorage(updated);
                              setSavingPreset(false);
                              showToast("Đã lưu lịch mẫu mới thành công! ⭐");
                            }}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-black px-3 py-1.5 rounded-lg text-xs cursor-pointer transition-all active:scale-95"
                          >
                            Lưu mẫu
                          </button>
                          <button
                            type="button"
                            onClick={() => setSavingPreset(false)}
                            className="bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-all active:scale-95"
                          >
                            Huỷ
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Sticky Footer Submits block */}
                <div className="flex gap-2.5 pt-3 mt-2 border-t border-slate-100 dark:border-slate-800 shrink-0">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-600 dark:text-slate-250 font-bold py-2.5 rounded-xl text-xs cursor-pointer transition-all active:scale-98 text-center"
                  >
                    Bỏ qua
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white font-black py-2.5 rounded-xl text-xs shadow-lg shadow-indigo-500/10 cursor-pointer transition-all active:scale-98 uppercase tracking-wider"
                  >
                    {editingId ? "Cập Nhật Ca Dạy" : "Thêm vào lịch"}
                  </button>
                </div>

              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteId && (
          <div className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 z-[9999] animate-in fade-in duration-200">
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="bg-white dark:bg-slate-900 rounded-[28px] border border-slate-205 dark:border-slate-800 p-6 max-w-sm w-full shadow-2xl space-y-4 text-center"
            >
              <div className="p-3 bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-2xl w-fit mx-auto">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <div className="space-y-1.5">
                <h4 className="text-sm font-black text-slate-800 dark:text-slate-100 uppercase tracking-wide">
                  Xác nhận xóa lịch dạy?
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-450 leading-relaxed">
                  Thầy cô có chắc chắn muốn xóa ca lịch dạy này khỏi Thời khóa biểu không? Ca học sẽ bị xóa vĩnh viễn và không thể khôi phục.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteId(null)}
                  className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-755 text-slate-700 dark:text-slate-350 rounded-xl text-xs font-black transition-all cursor-pointer"
                >
                  Bỏ qua
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (deleteId) {
                      deleteSchedule(deleteId);
                      showToast("Đã xóa lịch dạy thành công! 🗑️");
                      setDeleteId(null);
                    }
                  }}
                  className="py-2.5 px-4 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-black transition-all cursor-pointer shadow-md shadow-rose-500/20"
                >
                  Đồng ý Xóa
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom Overlap/Conflict Confirmation Modal */}
      <AnimatePresence>
        {overlapPayload && (
          <div className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 z-[9999] animate-in fade-in duration-200">
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="bg-white dark:bg-slate-900 rounded-[28px] border border-slate-205 dark:border-slate-800 p-6 max-w-md w-full shadow-2xl space-y-4"
            >
              <div className="p-3 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-2xl w-fit mx-auto">
                <AlertCircle className="w-8 h-8" />
              </div>
              <div className="text-center space-y-2">
                <h4 className="text-sm font-black text-amber-600 dark:text-amber-400 uppercase tracking-wide">
                  <AlertTriangle className="w-4 h-4 text-amber-500 inline mr-1" /> CẢNH BÁO TRÙNG LỊCH DẠY!
                </h4>
                <div className="text-xs text-slate-650 dark:text-slate-350 text-left bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-150 dark:border-slate-850 space-y-1.5 max-h-[160px] overflow-y-auto">
                  <span className="font-extrabold block text-slate-850 dark:text-slate-100 mb-1">
                    Khung giờ được chọn bị trùng với các ca dạy hiện tại của thầy cô:
                  </span>
                  {overlapPayload.conflicts.map((line, idx) => (
                    <span key={idx} className="block text-[11px] text-slate-600 dark:text-slate-400 font-bold">
                      • {line}
                    </span>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1 leading-relaxed">
                  Thầy cô có chắc chắn vẫn muốn tiếp tục lưu song song lịch mới này không?
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setOverlapPayload(null)}
                  className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-750 dark:text-slate-300 rounded-xl text-xs font-black transition-all cursor-pointer"
                >
                  Sửa lại giờ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (overlapPayload.isEdit) {
                      deleteSchedule(editingId!);
                    }
                    overlapPayload.payloads.forEach((p) => {
                      addSchedule(p);
                    });
                    showToast(
                      overlapPayload.isEdit 
                        ? "Cập nhật lịch trùng thành công! ⚡" 
                        : "Lưu lịch dạy trùng thành công! ⭐"
                    );
                    setOverlapPayload(null);
                    resetForm();
                  }}
                  className="py-2.5 px-4 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-black transition-all cursor-pointer shadow-md shadow-amber-500/20"
                >
                  Tiếp tục Lưu
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom Generic Alert Modal */}
      <AnimatePresence>
        {alertMessage && (
          <div className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 z-[9999] animate-in fade-in duration-200">
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="bg-white dark:bg-slate-900 rounded-[28px] border border-slate-205 dark:border-slate-800 p-6 max-w-sm w-full shadow-2xl text-center space-y-4"
            >
              <div className="p-3 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-2xl w-fit mx-auto">
                <Info className="w-8 h-8" />
              </div>
              <div className="space-y-1.5">
                <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">
                  Thông báo hệ thống
                </h4>
                <p className="text-xs text-slate-605 dark:text-slate-355 leading-relaxed font-bold">
                  {alertMessage}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAlertMessage(null)}
                className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-all cursor-pointer shadow-md shadow-indigo-600/20"
              >
                Đồng ý
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
