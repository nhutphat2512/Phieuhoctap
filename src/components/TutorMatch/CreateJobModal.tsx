import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ParentJobPost, TeachingMode, GeoLocation } from '../../types/tutorMatch';
import { DEFAULT_USER_LOCATION } from '../../utils/geoUtils';
import { VIETNAM_34_PROVINCES } from '../../data/vietnam34Provinces';

interface CreateJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (job: ParentJobPost) => void;
  parentId: string;
  parentName: string;
  parentPhone: string;
  parentEmail?: string;
  parentAvatar?: string;
  currentLocation?: GeoLocation;
}

export function CreateJobModal({
  isOpen,
  onClose,
  onSubmit,
  parentId,
  parentName,
  parentPhone,
  parentEmail,
  parentAvatar,
  currentLocation
}: CreateJobModalProps) {
  const [studentName, setStudentName] = useState('');
  const [studentGrade, setStudentGrade] = useState('Lớp 9');
  const [subject, setSubject] = useState('Toán Học');
  const [learningGoals, setLearningGoals] = useState('');
  const [proposedFee, setProposedFee] = useState<number>(250000);
  const [sessionsPerWeek, setSessionsPerWeek] = useState<number>(2);
  const [sessionDurationHours, setSessionDurationHours] = useState<number>(1.5);
  const [preferredSchedule, setPreferredSchedule] = useState('Tối các ngày trong tuần (19h00 - 20h30)');
  const [teachingMode, setTeachingMode] = useState<TeachingMode>('offline');
  const [selectedProvince, setSelectedProvince] = useState<string>('TP. Hồ Chí Minh');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('Quận 1');
  const [address, setAddress] = useState(currentLocation?.address || 'Quận 1, TP. Hồ Chí Minh');
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: currentLocation?.lat || DEFAULT_USER_LOCATION.lat,
    lng: currentLocation?.lng || DEFAULT_USER_LOCATION.lng
  });
  const [requirements, setRequirements] = useState(
    'Kính nhờ Thầy/Cô hoặc Gia sư có phương pháp truyền đạt dễ hiểu, kiên nhẫn và đồng hành cùng học sinh.'
  );

  if (!isOpen) return null;

  const currentProvinceData = VIETNAM_34_PROVINCES.find(p => p.name === selectedProvince) || VIETNAM_34_PROVINCES[0];

  const handleProvinceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const provName = e.target.value;
    setSelectedProvince(provName);
    const prov = VIETNAM_34_PROVINCES.find(p => p.name === provName);
    if (prov) {
      const firstDist = prov.districts[0] || '';
      setSelectedDistrict(firstDist);
      setCoords({ lat: prov.lat, lng: prov.lng });
      setAddress(`${firstDist ? firstDist + ', ' : ''}${prov.name}`);
    }
  };

  const handleDistrictChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const dist = e.target.value;
    setSelectedDistrict(dist);
    const prov = VIETNAM_34_PROVINCES.find(p => p.name === selectedProvince);
    if (prov) {
      setAddress(`${dist}, ${prov.name}`);
    }
  };


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !subject.trim() || !learningGoals.trim()) {
      alert('Kính mời quý phụ huynh điền đầy đủ tên học sinh, môn học và mục tiêu học tập.');
      return;
    }

    const newJob: ParentJobPost = {
      id: 'job_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      parentId: parentId || 'parent_user',
      parentName: parentName || 'Quý Phụ Huynh',
      parentPhone: parentPhone || '0901234567',
      parentEmail,
      parentAvatar: parentAvatar || '',
      studentName: studentName.trim(),
      studentGender: 'other',
      studentGrade,
      subject: subject.trim(),
      learningGoals: learningGoals.trim(),
      currentLevel: 'Cần bồi dưỡng và củng cố kiến thức',
      proposedFee,
      sessionsPerWeek,
      sessionDurationHours,
      preferredSchedule: preferredSchedule.trim(),
      teachingMode,
      location: {
        address: address.trim() || 'TP. Hồ Chí Minh',
        lat: coords.lat,
        lng: coords.lng
      },
      requirements: requirements.trim(),
      status: 'open',
      applicantsCount: 0,
      createdAt: new Date().toISOString()
    };

    onSubmit(newJob);
    onClose();
  };

  const GRADE_OPTIONS = [
    'Tiền tiểu học', 'Lớp 1', 'Lớp 2', 'Lớp 3', 'Lớp 4', 'Lớp 5',
    'Lớp 6', 'Lớp 7', 'Lớp 8', 'Lớp 9', 'Luyện thi vào lớp 10',
    'Lớp 10', 'Lớp 11', 'Lớp 12', 'Luyện thi Đại học'
  ];

  const COMMON_SUBJECTS = [
    'Toán Học', 'Ngữ Văn', 'Tiếng Anh', 'Vật Lý', 'Hóa Học', 
    'Sinh Học', 'Khoa Học Tự Nhiên', 'IELTS / Giao Tiếp'
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh] text-slate-800 dark:text-slate-100"
        >
          {/* Header */}
          <div className="p-4 sm:p-5 bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-between shrink-0 border-b border-slate-700">
            <div>
              <h3 className="text-base sm:text-lg font-bold">Đăng Tin Tìm Gia Sư</h3>
              <p className="text-xs text-slate-300">Kết nối trực tiếp với Thầy/Cô và Gia sư phù hợp</p>
            </div>
            <button
              onClick={onClose}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold transition-colors"
            >
              Đóng
            </button>
          </div>

          {/* Form Body */}
          <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3.5 overflow-y-auto flex-1 text-xs">
            {/* Tên học sinh & Lớp */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Tên Học Sinh *
                </label>
                <input
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Ví dụ: Em Nguyễn Minh Khang"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white outline-hidden focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Khối Lớp *
                </label>
                <select
                  value={studentGrade}
                  onChange={(e) => setStudentGrade(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white outline-hidden focus:border-indigo-500"
                >
                  {GRADE_OPTIONS.map((g, idx) => (
                    <option key={idx} value={g}>{g}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Môn học & Hình thức */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Môn Học *
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Môn học cần học"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white outline-hidden focus:border-indigo-500"
                />
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {COMMON_SUBJECTS.slice(0, 4).map((s, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setSubject(s)}
                      className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-200"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Hình Thức Dạy
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'offline', label: 'Tại Nhà' },
                    { id: 'online', label: 'Trực Tuyến' },
                    { id: 'both', label: 'Linh Hoạt' }
                  ].map((m) => (
                    <button
                      type="button"
                      key={m.id}
                      onClick={() => setTeachingMode(m.id as TeachingMode)}
                      className={`py-2 px-1 rounded-xl text-center font-medium text-[11px] transition-all border ${
                        teachingMode === m.id
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Học phí & Số buổi */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Học Phí Đề Xuất (VNĐ/Buổi)
                </label>
                <input
                  type="number"
                  step="10000"
                  min="50000"
                  max="2000000"
                  value={proposedFee}
                  onChange={(e) => setProposedFee(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white font-bold outline-hidden"
                />
                <p className="text-[10px] text-indigo-600 dark:text-indigo-400 mt-0.5">
                  {proposedFee.toLocaleString('vi-VN')} đ / buổi
                </p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Số buổi / Tuần
                </label>
                <select
                  value={sessionsPerWeek}
                  onChange={(e) => setSessionsPerWeek(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white outline-hidden"
                >
                  <option value={1}>1 buổi / tuần</option>
                  <option value={2}>2 buổi / tuần</option>
                  <option value={3}>3 buổi / tuần</option>
                  <option value={4}>4 buổi / tuần</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Thời lượng mỗi buổi
                </label>
                <select
                  value={sessionDurationHours}
                  onChange={(e) => setSessionDurationHours(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white outline-hidden"
                >
                  <option value={1.0}>60 phút</option>
                  <option value={1.5}>90 phút (tiêu chuẩn)</option>
                  <option value={2.0}>120 phút</option>
                </select>
              </div>
            </div>

            {/* Lịch học */}
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Lịch Học Dự Kiến
              </label>
              <input
                type="text"
                value={preferredSchedule}
                onChange={(e) => setPreferredSchedule(e.target.value)}
                placeholder="Ví dụ: Tối Thứ 2, Thứ 4 từ 19h00 - 20h30"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white outline-hidden"
              />
            </div>

            {/* Địa chỉ nơi học */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="block font-semibold text-slate-800 dark:text-slate-200 text-xs sm:text-sm">
                  Địa Chỉ / Nơi Học Của Học Sinh
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Tỉnh / Thành phố
                  </label>
                  <select
                    value={selectedProvince}
                    onChange={handleProvinceChange}
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-hidden font-medium"
                  >
                    {VIETNAM_34_PROVINCES.map((prov) => (
                      <option key={prov.code} value={prov.name}>
                        {prov.name} ({prov.region})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Quận / Huyện / Thị xã
                  </label>
                  <select
                    value={selectedDistrict}
                    onChange={handleDistrictChange}
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-hidden font-medium"
                  >
                    {currentProvinceData.districts.map((dist, idx) => (
                      <option key={idx} value={dist}>
                        {dist}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Địa chỉ chi tiết (Số nhà, tên đường, khu dân cư...)
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Nhập số nhà, tên đường, phường/xã..."
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-hidden"
                />
              </div>
            </div>

            {/* Mục tiêu học tập */}
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Mục Tiêu Học Tập & Yêu Cầu Cụ Thể *
              </label>
              <textarea
                rows={2}
                required
                value={learningGoals}
                onChange={(e) => setLearningGoals(e.target.value)}
                placeholder="Mô tả tóm tắt học lực hiện tại và mục tiêu mong muốn đạt được..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white outline-hidden"
              />
            </div>

            {/* Nút hành động */}
            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition-all shadow-sm"
              >
                Đăng Tin Tìm Gia Sư
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
