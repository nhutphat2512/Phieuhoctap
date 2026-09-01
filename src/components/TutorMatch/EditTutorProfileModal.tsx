import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TutorProfile, TeachingMode } from '../../types/tutorMatch';
import { DEFAULT_USER_LOCATION } from '../../utils/geoUtils';
import { VIETNAM_34_PROVINCES } from '../../data/vietnam34Provinces';

interface EditTutorProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (profile: TutorProfile) => void;
  initialProfile?: TutorProfile | null;
  teacherId: string;
  teacherName: string;
  teacherPhone?: string;
  teacherEmail?: string;
  teacherAvatar?: string;
}

export function EditTutorProfileModal({
  isOpen,
  onClose,
  onSave,
  initialProfile,
  teacherId,
  teacherName,
  teacherPhone,
  teacherEmail,
  teacherAvatar
}: EditTutorProfileModalProps) {
  const [fullName, setFullName] = useState(initialProfile?.fullName || teacherName || 'Giáo Viên');
  const [birthYear, setBirthYear] = useState<number>(initialProfile?.birthYear || 1995);
  const [phone, setPhone] = useState(initialProfile?.phone || teacherPhone || '');
  const [zaloPhone, setZaloPhone] = useState(initialProfile?.zaloPhone || teacherPhone || '');
  const [email, setEmail] = useState(initialProfile?.email || teacherEmail || '');
  const [avatarUrl, setAvatarUrl] = useState(initialProfile?.avatarUrl || teacherAvatar || '');
  const [headline, setHeadline] = useState(initialProfile?.headline || 'Cử nhân Sư Phạm - Giàu kinh nghiệm kèm cặp học sinh');
  const [bio, setBio] = useState(initialProfile?.bio || 'Phương pháp giảng dạy trực quan, tận tâm đồng hành cùng học sinh từ cơ bản đến nâng cao.');
  const [educationDegree, setEducationDegree] = useState(initialProfile?.educationDegree || 'Cử nhân Sư Phạm');
  const [university, setUniversity] = useState(initialProfile?.university || 'Đại Học Sư Phạm');
  const [subjectsText, setSubjectsText] = useState(initialProfile?.subjects?.join(', ') || 'Toán Học');
  const [gradesText, setGradesText] = useState(initialProfile?.grades?.join(', ') || 'Lớp 6, Lớp 7, Lớp 8, Lớp 9');
  const [teachingModes, setTeachingModes] = useState<TeachingMode>(initialProfile?.teachingModes || 'both');
  const [hourlyRate, setHourlyRate] = useState<number>(initialProfile?.hourlyRate || 250000);
  const [rateUnit, setRateUnit] = useState<'buổi' | 'giờ' | 'tháng'>(initialProfile?.rateUnit || 'buổi');
  const [maxTravelDistanceKm, setMaxTravelDistanceKm] = useState<number>(initialProfile?.maxTravelDistanceKm || 8);
  const [experienceYears, setExperienceYears] = useState<number>(initialProfile?.experienceYears || 3);
  const [availableDaysText, setAvailableDaysText] = useState(initialProfile?.availableDays?.join(', ') || 'Tối Thứ 2, Tối Thứ 4, Tối Thứ 6');
  
  const [selectedProvince, setSelectedProvince] = useState<string>('TP. Hồ Chí Minh');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('Quận 1');
  const [address, setAddress] = useState(initialProfile?.location?.address || 'Quận 1, TP. Hồ Chí Minh');
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: initialProfile?.location?.lat || DEFAULT_USER_LOCATION.lat,
    lng: initialProfile?.location?.lng || DEFAULT_USER_LOCATION.lng
  });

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
    if (!fullName.trim() || !phone.trim()) {
      alert('Kính mời Thầy/Cô điền đầy đủ họ tên và số điện thoại liên hệ.');
      return;
    }

    const subjects = subjectsText.split(/[,;\n]/).map(s => s.trim()).filter(Boolean);
    const grades = gradesText.split(/[,;\n]/).map(g => g.trim()).filter(Boolean);
    const availableDays = availableDaysText.split(/[,;\n]/).map(d => d.trim()).filter(Boolean);

    const updatedProfile: TutorProfile = {
      id: initialProfile?.id || `tutor_${teacherId || Date.now()}`,
      teacherId: teacherId || 'teacher_user',
      fullName: fullName.trim(),
      gender: 'other',
      birthYear: Number(birthYear) || 1995,
      phone: phone.trim(),
      zaloPhone: zaloPhone.trim() || phone.trim(),
      email: email.trim(),
      avatarUrl: avatarUrl.trim(),
      headline: headline.trim(),
      bio: bio.trim(),
      subjects: subjects.length ? subjects : ['Toán Học'],
      grades: grades.length ? grades : ['Lớp 9'],
      teachingModes,
      hourlyRate: Number(hourlyRate) || 200000,
      rateUnit,
      location: {
        address: address.trim() || 'TP. Hồ Chí Minh',
        lat: coords.lat,
        lng: coords.lng
      },
      maxTravelDistanceKm: Number(maxTravelDistanceKm) || 10,
      experienceYears: Number(experienceYears) || 1,
      educationDegree: educationDegree.trim(),
      university: university.trim(),
      achievements: initialProfile?.achievements || [],
      availableDays: availableDays.length ? availableDays : ['Tối các ngày trong tuần'],
      verified: initialProfile?.verified ?? true,
      rating: initialProfile?.rating || 5.0,
      reviewCount: initialProfile?.reviewCount || 0,
      totalStudentsTaught: initialProfile?.totalStudentsTaught || 0,
      isActive: true,
      createdAt: initialProfile?.createdAt || new Date().toISOString()
    };

    onSave(updatedProfile);
    onClose();
  };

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
          <div className="p-4 sm:p-5 bg-slate-900 text-white flex items-center justify-between shrink-0 border-b border-slate-800">
            <div>
              <h3 className="text-base sm:text-lg font-bold">Hồ Sơ Gia Sư & Giảng Dạy</h3>
              <p className="text-xs text-slate-300">Thông tin hiển thị khi phụ huynh tìm kiếm gia sư</p>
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
            {/* Họ tên & Năm sinh */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Họ và Tên *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white outline-hidden focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Năm Sinh
                </label>
                <input
                  type="number"
                  min="1950"
                  max="2010"
                  value={birthYear}
                  onChange={(e) => setBirthYear(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white outline-hidden"
                />
              </div>
            </div>

            {/* Điện thoại & Zalo */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Số Điện Thoại Liên Hệ *
                </label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white outline-hidden focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Số Zalo Liên Hệ
                </label>
                <input
                  type="text"
                  value={zaloPhone}
                  onChange={(e) => setZaloPhone(e.target.value)}
                  placeholder="Để trống nếu trùng SĐT"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white outline-hidden"
                />
              </div>
            </div>

            {/* Bằng cấp & Trường */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Bằng Cấp / Học Vị
                </label>
                <input
                  type="text"
                  value={educationDegree}
                  onChange={(e) => setEducationDegree(e.target.value)}
                  placeholder="Ví dụ: Cử nhân Sư Phạm Toán"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Trường Đại Học / Cơ Quan
                </label>
                <input
                  type="text"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder="Ví dụ: ĐH Sư Phạm TP.HCM"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white outline-hidden"
                />
              </div>
            </div>

            {/* Môn dạy & Khối lớp */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Môn Nhận Dạy (cách nhau bởi dấu phẩy)
                </label>
                <input
                  type="text"
                  value={subjectsText}
                  onChange={(e) => setSubjectsText(e.target.value)}
                  placeholder="Toán Học, Vật Lý..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Khối Lớp Nhận Dạy
                </label>
                <input
                  type="text"
                  value={gradesText}
                  onChange={(e) => setGradesText(e.target.value)}
                  placeholder="Lớp 6, Lớp 7, Lớp 8, Lớp 9..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white outline-hidden"
                />
              </div>
            </div>

            {/* Hình thức & Học phí */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Hình Thức
                </label>
                <select
                  value={teachingModes}
                  onChange={(e) => setTeachingModes(e.target.value as TeachingMode)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white outline-hidden"
                >
                  <option value="both">Cả Tại Nhà & Online</option>
                  <option value="offline">Chỉ Tại Nhà</option>
                  <option value="online">Chỉ Online</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Học Phí (VNĐ/Buổi)
                </label>
                <input
                  type="number"
                  step="10000"
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white outline-hidden font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Kinh Nghiệm (Năm)
                </label>
                <input
                  type="number"
                  min="0"
                  max="50"
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white outline-hidden"
                />
              </div>
            </div>

            {/* Khu vực & Địa chỉ hoạt động */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="block font-semibold text-slate-800 dark:text-slate-200 text-xs sm:text-sm">
                  Khu Vực & Địa Chỉ Hoạt Động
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
                  placeholder="Nhập địa chỉ, đường, phường/xã..."
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-hidden"
                />
              </div>
            </div>

            {/* Giới thiệu & Phương pháp */}
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Phương Pháp Giảng Dạy & Giới Thiệu Bản Thân
              </label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Giới thiệu kinh nghiệm và phương pháp giảng dạy..."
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
                Lưu Hồ Sơ
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
