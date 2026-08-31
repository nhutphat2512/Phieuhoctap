import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TutorProfile, ParentJobPost } from '../../types/tutorMatch';

interface MatchSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  tutor: TutorProfile | null;
  job?: ParentJobPost | null;
  currentRole: 'parent' | 'teacher' | 'admin';
}

export function MatchSuccessModal({
  isOpen,
  onClose,
  tutor,
  job,
  currentRole
}: MatchSuccessModalProps) {
  if (!isOpen || !tutor) return null;

  const contactPhone = currentRole === 'parent' ? tutor.phone : (job?.parentPhone || tutor.phone);
  const zaloPhone = currentRole === 'parent' ? (tutor.zaloPhone || tutor.phone) : (job?.parentPhone || tutor.phone);
  const contactName = currentRole === 'parent' ? tutor.fullName : (job?.parentName || 'Quý Phụ Huynh');

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden text-slate-800 dark:text-slate-100"
        >
          {/* Header */}
          <div className="p-4 sm:p-5 bg-slate-900 text-white text-center border-b border-slate-800">
            <h2 className="text-lg sm:text-xl font-bold">
              Kết Nối Thành Công
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Hai bên đã đồng ý kết nối để trao đổi lịch học và phương pháp giảng dạy
            </p>
          </div>

          <div className="p-5 space-y-4 text-xs">
            {/* Thông tin 2 bên */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <div className="text-left">
                <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold uppercase">Gia Sư</span>
                <p className="font-bold text-slate-900 dark:text-white text-sm">{tutor.fullName}</p>
                <p className="text-slate-600 dark:text-slate-400 text-[11px]">{tutor.educationDegree}</p>
              </div>

              <div className="text-right">
                <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold uppercase">Phụ Huynh</span>
                <p className="font-bold text-slate-900 dark:text-white text-sm">{contactName}</p>
                <p className="text-slate-600 dark:text-slate-400 text-[11px]">{job ? `${job.studentName} (${job.studentGrade})` : 'Học sinh'}</p>
              </div>
            </div>

            {/* Chi tiết lớp */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-500">Môn học:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{job ? job.subject : tutor.subjects.join(', ')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Khu vực:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{tutor.location.address || tutor.location.district}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Học phí:</span>
                <span className="font-bold text-indigo-600 dark:text-indigo-400">
                  {(job?.proposedFee || tutor.hourlyRate).toLocaleString('vi-VN')} đ/{tutor.rateUnit || 'buổi'}
                </span>
              </div>
            </div>

            {/* Nút liên hệ */}
            <div className="space-y-2 pt-1">
              <p className="text-center text-slate-600 dark:text-slate-400 text-[11px]">
                Kính mời quý Thầy/Cô và Phụ huynh chủ động liên hệ:
              </p>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={`https://zalo.me/${zaloPhone.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs text-center transition-colors shadow-xs"
                >
                  Nhắn Tin Zalo
                </a>

                <a
                  href={`tel:${contactPhone}`}
                  className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs text-center transition-colors shadow-xs"
                >
                  Gọi Điện: {contactPhone}
                </a>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
