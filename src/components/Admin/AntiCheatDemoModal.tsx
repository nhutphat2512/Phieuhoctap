import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  X, 
  Eye, 
  Copy, 
  Maximize2, 
  AlertTriangle, 
  CheckCircle2, 
  Play, 
  RotateCcw, 
  Send, 
  Monitor, 
  UserX,
  BellRing,
  Lock
} from 'lucide-react';

interface AntiCheatDemoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ViolationEvent {
  id: string;
  type: 'tab_switch' | 'copy_attempt' | 'fullscreen_exit' | 'devtools_attempt';
  title: string;
  detail: string;
  time: string;
  severity: 'warning' | 'danger';
}

export const AntiCheatDemoModal: React.FC<AntiCheatDemoModalProps> = ({ isOpen, onClose }) => {
  const [violationCount, setViolationCount] = useState<number>(0);
  const [maxViolations] = useState<number>(3);
  const [events, setEvents] = useState<ViolationEvent[]>([]);
  const [activeAlert, setActiveAlert] = useState<string | null>(null);
  const [isExamTerminated, setIsExamTerminated] = useState<boolean>(false);
  const [simulatedStudentName] = useState<string>('Nguyễn Văn An (SBD: 2026-088)');

  useEffect(() => {
    if (!isOpen) {
      setViolationCount(0);
      setEvents([]);
      setActiveAlert(null);
      setIsExamTerminated(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const triggerViolation = (type: ViolationEvent['type'], title: string, detail: string, severity: 'warning' | 'danger') => {
    if (isExamTerminated) return;

    const newCount = violationCount + 1;
    setViolationCount(newCount);

    const nowStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const newEvent: ViolationEvent = {
      id: 'evt_' + Date.now(),
      type,
      title,
      detail,
      time: nowStr,
      severity
    };

    setEvents(prev => [newEvent, ...prev]);
    setActiveAlert(`⚠️ CẢNH BÁO: ${title} (${newCount}/${maxViolations} lần vi phạm)`);

    if (newCount >= maxViolations) {
      setIsExamTerminated(true);
      setActiveAlert(`🚨 BÀI THI ĐÃ BỊ TỰ ĐỘNG THU HỒI VÀ KHÓA DO VƯỢT QUÁ ${maxViolations} LẦN VI PHẠM QUY CHẾ!`);
    }
  };

  const handleReset = () => {
    setViolationCount(0);
    setEvents([]);
    setActiveAlert(null);
    setIsExamTerminated(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 w-full max-w-4xl rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base flex items-center gap-2">
                Mô Phỏng Thực Tế Hệ Thống Chống Gian Lận (AI Anti-Cheat Shield)
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">
                  Live Engine
                </span>
              </h3>
              <p className="text-xs text-slate-400 font-medium">
                Kiểm thử các tình huống học sinh vi phạm quy chế thi và phản ứng tự động của hệ thống
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Active Alert Banner */}
          {activeAlert && (
            <div className={`p-4 rounded-2xl border flex items-start gap-3 animate-bounce-short ${
              isExamTerminated 
                ? 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400' 
                : 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
            }`}>
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="flex-1 text-xs">
                <span className="font-extrabold block text-sm">{activeAlert}</span>
                <span className="text-[11px] opacity-90">
                  {isExamTerminated 
                    ? 'Bài làm đã bị đóng băng ngay lập tức, điểm số được tính tại thời điểm vi phạm và gửi về Giám thị coi thi.' 
                    : 'Học sinh đã nhận được hộp cảnh báo trực tiếp trên màn hình. Mỗi lần vi phạm đều được chụp ảnh màn hình và lưu Firestore.'}
                </span>
              </div>
              <button 
                onClick={() => setActiveAlert(null)}
                className="text-xs font-bold underline opacity-75 hover:opacity-100 cursor-pointer"
              >
                Ẩn
              </button>
            </div>
          )}

          {/* Top Status Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Thí sinh kiểm thử:</span>
              <div className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <Monitor className="w-4 h-4 text-indigo-500" />
                {simulatedStudentName}
              </div>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Số lần vi phạm ghi nhận:</span>
              <div className="font-black text-lg text-slate-900 dark:text-white flex items-center gap-2">
                <span className={violationCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}>
                  {violationCount} / {maxViolations}
                </span>
                <span className="text-xs font-bold text-slate-400">
                  {violationCount >= maxViolations ? '(Đã vượt ngưỡng)' : '(Ngưỡng tối đa: 3)'}
                </span>
              </div>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Trạng thái phòng thi:</span>
              <div className="font-extrabold text-sm flex items-center gap-1.5">
                {isExamTerminated ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-955 text-rose-700 dark:text-rose-400 text-xs font-black flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Đã Tự Động Khóa Bài Thi
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-955 text-emerald-700 dark:text-emerald-400 text-xs font-black flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Đang Giám Sát Real-Time
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Simulation Action Buttons */}
          <div className="space-y-3">
            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <Play className="w-3.5 h-3.5 text-indigo-500" /> Kích Hoạt Tình Huống Vi Phạm Thử Nghiệm:
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <button
                disabled={isExamTerminated}
                onClick={() => triggerViolation(
                  'tab_switch',
                  'Chuyển Tab / Rời Trình Duyệt',
                  'Học sinh chuyển qua Tab Google Search hoặc ứng dụng Chat bên ngoài.',
                  'warning'
                )}
                className="p-3.5 rounded-2xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-955/30 dark:hover:bg-amber-955/50 border border-amber-200 dark:border-amber-900/40 text-amber-900 dark:text-amber-200 text-left transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group shadow-sm"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <Eye className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span className="text-[10px] font-mono font-bold text-amber-700 dark:text-amber-400">#01</span>
                </div>
                <div className="font-extrabold text-xs">Thử Chuyển Tab</div>
                <p className="text-[10px] text-amber-700/80 dark:text-amber-400/70 mt-1 line-clamp-2">
                  Mô phỏng học sinh ấn Alt+Tab hoặc mở cửa sổ phụ tra bài.
                </p>
              </button>

              <button
                disabled={isExamTerminated}
                onClick={() => triggerViolation(
                  'copy_attempt',
                  'Cố Ý Copy Câu Hỏi',
                  'Học sinh bôi đen văn bản hoặc ấn Ctrl+C nhằm gửi đề thi ra ngoài.',
                  'warning'
                )}
                className="p-3.5 rounded-2xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-955/30 dark:hover:bg-indigo-955/50 border border-indigo-200 dark:border-indigo-900/40 text-indigo-900 dark:text-indigo-200 text-left transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group shadow-sm"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <Copy className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span className="text-[10px] font-mono font-bold text-indigo-700 dark:text-indigo-400">#02</span>
                </div>
                <div className="font-extrabold text-xs">Thử Copy / Paste</div>
                <p className="text-[10px] text-indigo-700/80 dark:text-indigo-400/70 mt-1 line-clamp-2">
                  Mô phỏng thao tác sao chép nội dung câu hỏi hoặc dán câu trả lời.
                </p>
              </button>

              <button
                disabled={isExamTerminated}
                onClick={() => triggerViolation(
                  'fullscreen_exit',
                  'Thoát Chế Độ Toàn Màn Hình',
                  'Học sinh nhấn ESC để thu nhỏ màn hình thi và mở phần mềm thứ ba.',
                  'warning'
                )}
                className="p-3.5 rounded-2xl bg-purple-50 hover:bg-purple-100 dark:bg-purple-955/30 dark:hover:bg-purple-955/50 border border-purple-200 dark:border-purple-900/40 text-purple-900 dark:text-purple-200 text-left transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group shadow-sm"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <Maximize2 className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  <span className="text-[10px] font-mono font-bold text-purple-700 dark:text-purple-400">#03</span>
                </div>
                <div className="font-extrabold text-xs">Thoát Toàn Màn Hình</div>
                <p className="text-[10px] text-purple-700/80 dark:text-purple-400/70 mt-1 line-clamp-2">
                  Phát hiện mất trạng thái Fullscreen Mode của trình duyệt.
                </p>
              </button>

              <button
                disabled={isExamTerminated}
                onClick={() => triggerViolation(
                  'devtools_attempt',
                  'Mở F12 / Developer Tools',
                  'Học sinh cố tình mở công cụ kiểm tra phần tử để can thiệp JavaScript bài thi.',
                  'danger'
                )}
                className="p-3.5 rounded-2xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-955/30 dark:hover:bg-rose-955/50 border border-rose-200 dark:border-rose-900/40 text-rose-900 dark:text-rose-200 text-left transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group shadow-sm"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <UserX className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                  <span className="text-[10px] font-mono font-bold text-rose-700 dark:text-rose-400">#04</span>
                </div>
                <div className="font-extrabold text-xs">Mở DevTools F12</div>
                <p className="text-[10px] text-rose-700/80 dark:text-rose-400/70 mt-1 line-clamp-2">
                  Chặn click chuột phải, phím tắt F12, Ctrl+Shift+I.
                </p>
              </button>
            </div>
          </div>

          {/* Real-time Proctor Event Log Feed */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                <BellRing className="w-3.5 h-3.5 text-indigo-500" /> Nhật Ký Vi Phạm Thời Gian Thực (Proctor Log Stream):
              </h4>
              <button
                onClick={handleReset}
                className="px-3 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1 cursor-pointer transition-all"
              >
                <RotateCcw className="w-3 h-3" /> Đặt Lại Mô Phỏng
              </button>
            </div>

            <div className="bg-slate-950 text-slate-200 rounded-2xl p-4 font-mono text-xs max-h-56 overflow-y-auto space-y-2 border border-slate-800">
              {events.length === 0 ? (
                <div className="text-slate-500 py-6 text-center italic text-[11px]">
                  Chưa có sự kiện vi phạm nào. Hãy bấm vào các nút thử nghiệm ở trên để xem phản ứng hệ thống.
                </div>
              ) : (
                events.map((evt) => (
                  <div 
                    key={evt.id} 
                    className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-start justify-between gap-3 animate-fadeIn"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                          evt.severity === 'danger' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        }`}>
                          {evt.type.toUpperCase()}
                        </span>
                        <span className="font-bold text-slate-200">{evt.title}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 font-sans">{evt.detail}</p>
                    </div>
                    <span className="text-[10px] text-slate-500 shrink-0">{evt.time}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="text-xs text-slate-500 font-medium">
            Tất cả quy tắc này đều được áp dụng tự động 100% trong trang làm bài thi của học sinh (<code className="font-mono text-indigo-600 dark:text-indigo-400">StudentExamPage</code>).
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer"
          >
            Đóng Mô Phỏng
          </button>
        </div>
      </div>
    </div>
  );
};
