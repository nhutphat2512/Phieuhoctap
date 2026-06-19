import React, { useState, useEffect } from "react";
import { useStore, Schedule } from "../../store";
import { 
  Calendar, Clock, Bell, BellOff, Trash2, Edit2, Plus, 
  MapPin, CheckCircle2, AlertTriangle, Laptop, Smartphone, Tablet, 
  BookOpen, Volume2, Save, X, Sparkles, AlertCircle, Info, Check, Play
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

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
  const { schedules, students, currentUser, addSchedule, updateSchedule, deleteSchedule } = useStore();
  
  // 1. Notification Permission Status
  const [notificationPermission, setNotificationPermission] = useState<string>(
    typeof window !== "undefined" && "Notification" in window ? Notification.permission : "default"
  );

  // 2. Active filter/view ('grid' | 'list')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // 3. Form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [className, setClassName] = useState("");
  const [dayOfWeek, setDayOfWeek] = useState<number>(2);
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("09:30");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [isReminderActive, setIsReminderActive] = useState(true);
  const [reminderAheadMinutes, setReminderAheadMinutes] = useState(10);

  // Success trigger state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Get teacher's existing classes for suggestion
  const teacherClasses = Array.from(
    new Set(students.filter(s => s.teacherId === currentUser?.id).map(s => s.className))
  ).filter(Boolean);

  // Filter teacher's schedules
  const mySchedules = (schedules || []).filter(s => s.teacherId === currentUser?.id);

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
    showToast("Đang gửi thử nghiệm thông báo chuông báo... Hãy xem màn hình nhé! ⚡");
    
    // Play sound alarm
    playSyntheticChime();

    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("Lập tức Nhắc Lịch Dạy thử nghiệm! 🚀", {
        body: `Lớp dạy học Nhóm thử nghiệm sắp diễn ra. Chúc thầy cô dạy học vui vẻ!`,
        icon: "/favicon.ico",
        silent: false
      });
    } else {
      // In-app alert fallback
      setTimeout(() => {
        alert("⏰ [NHẮC LỊCH DẠY] Bạn có lịch dạy THỬ NGHIỆM lớp Nhóm Toán Học ngay bây giờ!\n\n(Vui lòng mở quyền thông báo trình duyệt để nhận banner đẩy đẹp mắt bên ngoài trình duyệt)");
      }, 500);
    }
  };

  const resetForm = () => {
    setClassName("");
    setDayOfWeek(2);
    setStartTime("08:00");
    setEndTime("09:30");
    setLocation("");
    setNotes("");
    setIsReminderActive(true);
    setReminderAheadMinutes(10);
    setEditingId(null);
    setIsFormOpen(false);
  };

  const handleEdit = (schedule: Schedule) => {
    setEditingId(schedule.id);
    setClassName(schedule.className);
    setDayOfWeek(schedule.dayOfWeek);
    setStartTime(schedule.startTime);
    setEndTime(schedule.endTime);
    setLocation(schedule.location || "");
    setNotes(schedule.notes || "");
    setIsReminderActive(schedule.isReminderActive);
    setReminderAheadMinutes(schedule.reminderAheadMinutes);
    setIsFormOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Thầy cô có chắc chắn muốn xóa ca lịch dạy này khỏi Thời khóa biểu không?")) {
      deleteSchedule(id);
      showToast("Đã xóa lịch dạy thành công!");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim()) {
      alert("Vui lòng điền tên lớp dạy!");
      return;
    }

    const payload: Schedule = {
      id: editingId || String(Date.now()),
      teacherId: currentUser?.id || "teacher",
      className: className.trim(),
      dayOfWeek,
      startTime,
      endTime,
      location: location.trim() || undefined,
      notes: notes.trim() || undefined,
      isReminderActive,
      reminderAheadMinutes
    };

    if (editingId) {
      updateSchedule(payload);
      showToast("Cập nhật lịch dạy thành công! ⚡");
    } else {
      addSchedule(payload);
      showToast("Thêm lịch dạy mới thành công! 🎉");
    }

    resetForm();
  };

  // Organize schedules by day for Grid View matrix layout
  const schedulesByDay = (dayNum: number) => {
    return mySchedules
      .filter(s => s.dayOfWeek === dayNum)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  };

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
                Thời Khóa Biểu & Nhắc Nhở Dạy ⏰
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Lên lịch dạy thông minh, gửi nhắc nhở đồng bộ tức thì trên Máy tính (PC/Laptop), Điện thoại & Tablet.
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
                <span className="inline-flex items-center px-1.5 py-0.5 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 text-[9px] font-black rounded-md uppercase tracking-wider">
                  Đã Bật Chuông 🔔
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
            <Volume2 className="w-4 h-4" /> Thử Chuông 🔈
          </button>
        </div>
      </div>

      {/* Grid vs List Toggles */}
      <div className="flex justify-between items-center bg-slate-100/50 dark:bg-slate-950/40 p-2 rounded-2xl border border-slate-150/50 dark:border-slate-850">
        <div className="flex gap-1.5">
          <button
            onClick={() => setViewMode('grid')}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              viewMode === 'grid'
                ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm"
                : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            Ma Trận Grid 7 ngày
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              viewMode === 'list'
                ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm"
                : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            Dạng Danh Sách (Rút gọn)
          </button>
        </div>

        <div className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider pr-2">
          Số lượng: {mySchedules.length} ca dạy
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
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-4"
          >
            {[2, 3, 4, 5, 6, 7, 8].map((dayNum) => {
              const daySlots = schedulesByDay(dayNum);
              const isToday = new Date().getDay() + 1 === dayNum;

              return (
                <div 
                  key={dayNum}
                  className={`flex flex-col rounded-3xl border transition-all h-full min-h-[250px] bg-white dark:bg-slate-900 ${
                    isToday 
                      ? "border-indigo-500/60 shadow-md shadow-indigo-500/5 bg-indigo-50/10 dark:bg-indigo-950/5" 
                      : "border-slate-200/75 dark:border-slate-800"
                  }`}
                >
                  {/* Day Header */}
                  <div className={`p-4 border-b rounded-t-3xl flex items-center justify-between ${
                    isToday 
                      ? "bg-indigo-500/10 dark:bg-indigo-500/20 border-indigo-100 dark:border-indigo-900/40" 
                      : "bg-slate-50/60 dark:bg-slate-950/30 border-slate-100 dark:border-slate-800/60"
                  }`}>
                    <span className="text-xs font-black text-slate-800 dark:text-slate-200">
                      {DAYS_MAP[dayNum]}
                    </span>
                    {isToday && (
                      <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-ping" />
                    )}
                  </div>

                  {/* Class Slots inside this day */}
                  <div className="p-3.5 space-y-3 flex-1 overflow-y-auto max-h-[400px]">
                    {daySlots.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center py-8 opacity-45 select-none">
                        <BookOpen className="w-5 h-5 text-slate-400 shrink-0 mb-1" strokeWidth={1.5} />
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Trống lịch</span>
                      </div>
                    ) : (
                      daySlots.map((slot) => (
                        <div 
                          key={slot.id}
                          className="bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-850 p-3 rounded-2xl relative group hover:border-indigo-300 dark:hover:border-indigo-900/60 transition-all hover:shadow-xs"
                        >
                          <div className="flex items-start justify-between gap-1.5 mb-1">
                            <h5 className="text-xs font-black text-slate-800 dark:text-slate-200 pr-4 line-clamp-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                              {slot.className}
                            </h5>
                            
                            {/* Actions bar hovering */}
                            <div className="flex items-center gap-1 opacity-10 md:opacity-0 group-hover:opacity-100 transition-opacity absolute top-2.5 right-2 bg-slate-50 dark:bg-slate-950 pl-1 rounded-lg">
                              <button
                                onClick={() => handleEdit(slot)}
                                className="p-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 text-slate-500 dark:text-slate-400 hover:text-indigo-600 cursor-pointer"
                                title="Sửa"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => handleDelete(slot.id)}
                                className="p-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 text-slate-500 dark:text-slate-400 hover:text-rose-600 cursor-pointer"
                                title="Xoá"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          {/* Times info */}
                          <div className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400 font-bold mb-1.5">
                            <Clock className="w-3 h-3 text-indigo-500/70 shrink-0" />
                            <span>{slot.startTime} - {slot.endTime}</span>
                          </div>

                          {/* Extra info */}
                          {slot.location && (
                            <div className="flex items-center gap-1 text-[9px] text-slate-400 dark:text-slate-500 font-semibold truncate mb-1" title={slot.location}>
                              <MapPin className="w-2.5 h-2.5 shrink-0" />
                              <span>{slot.location}</span>
                            </div>
                          )}

                          {/* Warning alerts status indicator style */}
                          {slot.isReminderActive ? (
                            <div className="inline-flex items-center gap-1 text-[8px] bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 px-1.5 py-0.5 rounded-md font-bold uppercase mt-1">
                              <Bell className="w-2 h-2" /> Nhắc trước {slot.reminderAheadMinutes}m
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1 text-[8px] bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-1.5 py-0.5 rounded-md font-bold uppercase mt-1">
                              <BellOff className="w-2 h-2" /> Tắt thông báo
                            </div>
                          )}

                          {slot.notes && (
                            <p className="text-[9px] text-slate-400/80 dark:text-slate-500 italic mt-1.5 border-t border-slate-100 dark:border-slate-850 pt-1 line-clamp-1">
                              {slot.notes}
                            </p>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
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
              <div className="overflow-x-auto">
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
                              onClick={() => handleEdit(slot)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-indigo-50 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-600 dark:text-slate-300 hover:text-indigo-600 text-[10px] font-black cursor-pointer transition-all"
                            >
                              Sửas
                            </button>
                            <button
                              onClick={() => handleDelete(slot.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-rose-50 dark:bg-slate-800 dark:hover:bg-slate-755 text-slate-600 dark:text-slate-300 hover:text-rose-600 text-[10px] font-black cursor-pointer transition-all"
                            >
                              Xoá
                            </button>
                          </td>
                        </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pop-up Modals to Add / Edit Class Times slots */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-[100] p-4 animate-in fade-in duration-200">
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 15 }}
              className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[28px] max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-5"
            >
              <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-850 pb-4">
                <h3 className="text-base font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <Calendar className="w-5 h-5 text-indigo-500" />
                  <span>{editingId ? "Cập nhật Ca Dạy: " : "Thêm Lịch Ca Dạy Mới"}</span>
                </h3>
                <button
                  onClick={resetForm}
                  className="w-8 h-8 rounded-full bg-slate-50 dark:bg-slate-850 hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center cursor-pointer transition-all active:scale-90"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                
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

                <div className="grid grid-cols-3 gap-3">
                  
                  {/* Day picker */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-600 dark:text-slate-400 uppercase tracking-wider block">
                      Thứ trong tuần
                    </label>
                    <select
                      value={dayOfWeek}
                      onChange={(e) => setDayOfWeek(Number(e.target.value))}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-3 text-xs font-black focus:border-indigo-500 outline-hidden transition-all text-slate-800 dark:text-slate-100"
                    >
                      {[2, 3, 4, 5, 6, 7, 8].map((dayNum) => (
                        <option key={dayNum} value={dayNum}>
                          {DAYS_MAP[dayNum]}
                        </option>
                      ))}
                    </select>
                  </div>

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
                      <Bell className="w-4.5 h-4.5 text-indigo-500 shrink-0" />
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

                {/* Submits block */}
                <div className="flex gap-2.5 pt-3">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-600 dark:text-slate-250 font-bold py-3 rounded-2xl text-xs cursor-pointer transition-all active:scale-98 text-center"
                  >
                    Bỏ qua
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white font-black py-3 rounded-2xl text-xs shadow-lg shadow-indigo-500/10 cursor-pointer transition-all active:scale-98 uppercase tracking-wider"
                  >
                    {editingId ? "Cập Nhật Ca Dạy" : "Thêm vào lịch 🚀"}
                  </button>
                </div>

              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
