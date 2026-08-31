import React, { useState, useMemo } from 'react';
import { useStore } from '../../store';
import { ParentJobPost, TutorProfile } from '../../types/tutorMatch';
import { MatchSuccessModal } from '../TutorMatch/MatchSuccessModal';
import { EditTutorProfileModal } from '../TutorMatch/EditTutorProfileModal';
import { calculateDistanceKm, formatDistance } from '../../utils/geoUtils';
import { 
  GraduationCap, 
  Search, 
  MapPin, 
  BookOpen, 
  Clock, 
  UserCheck, 
  CheckCircle2, 
  Phone, 
  MessageCircle, 
  SlidersHorizontal,
  Send,
  Calendar,
  AlertCircle
} from 'lucide-react';

export function TutorMatchingTab() {
  const {
    currentUser,
    parentJobs,
    tutorProfiles,
    tutorInteractions,
    recordSwipeInteraction,
    saveTutorProfile,
    userLocation
  } = useStore();

  const [subTab, setSubTab] = useState<'grid' | 'matches' | 'my_profile'>('grid');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [maxDistanceFilter, setMaxDistanceFilter] = useState<number>(25);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [matchedModalData, setMatchedModalData] = useState<{
    isOpen: boolean;
    tutor: TutorProfile | null;
    job: ParentJobPost | null;
  }>({
    isOpen: false,
    tutor: null,
    job: null
  });

  const teacherId = currentUser?.id || 'teacher_me';

  // Find or create current teacher's profile
  const myTutorProfile = useMemo(() => {
    const found = tutorProfiles.find(p => p.teacherId === teacherId || (currentUser?.email && p.email === currentUser.email));
    if (found) return found;

    return {
      id: 'tutor_' + teacherId,
      teacherId,
      fullName: currentUser?.name || 'Thầy/Cô Giáo Viên',
      gender: currentUser?.gender || 'other',
      birthYear: 1995,
      phone: currentUser?.phone || '0901234567',
      zaloPhone: currentUser?.phone || '0901234567',
      email: currentUser?.email || '',
      avatarUrl: currentUser?.avatarUrl || '',
      headline: 'Giáo viên giàu kinh nghiệm - Phương pháp giảng dạy sư phạm tận tâm',
      bio: 'Cam kết phương pháp học tập khoa học, rèn luyện tư duy tự lập và đồng hành cùng học sinh tiến bộ qua từng buổi học.',
      subjects: ['Toán Học'],
      grades: ['Lớp 6', 'Lớp 7', 'Lớp 8', 'Lớp 9'],
      teachingModes: 'both' as const,
      hourlyRate: 250000,
      rateUnit: 'buổi' as const,
      location: userLocation,
      maxTravelDistanceKm: 15,
      experienceYears: 5,
      educationDegree: 'Cử nhân Sư Phạm',
      university: 'Đại Học Sư Phạm',
      achievements: ['Giáo viên dạy tốt'],
      availableDays: ['Tối Thứ 2, Tối Thứ 4, Tối Thứ 6'],
      verified: true,
      rating: 5.0,
      reviewCount: 0,
      totalStudentsTaught: 0,
      isActive: true,
      createdAt: new Date().toISOString()
    };
  }, [tutorProfiles, teacherId, currentUser, userLocation]);

  // Applied jobs by this tutor
  const appliedJobIds = useMemo(() => {
    const set = new Set<string>();
    tutorInteractions
      .filter(i => i.senderType === 'tutor' && i.senderId === teacherId && (i.action === 'like' || i.action === 'super_like'))
      .forEach(i => set.add(i.targetId));
    return set;
  }, [tutorInteractions, teacherId]);

  // Mutual matches for this tutor
  const mutualMatches = useMemo(() => {
    return tutorInteractions.filter(
      i => i.isMutualMatch && 
           ((i.senderType === 'tutor' && i.senderId === teacherId) || 
            (i.targetType === 'tutor' && i.targetId === myTutorProfile.id))
    );
  }, [tutorInteractions, teacherId, myTutorProfile.id]);

  // Filtered jobs for Grid view
  const allFilteredJobs = useMemo(() => {
    return parentJobs.filter(job => {
      if (job.status !== 'open') return false;

      if (subjectFilter !== 'all' && !job.subject.toLowerCase().includes(subjectFilter.toLowerCase())) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = job.subject.toLowerCase().includes(q) || 
                           job.studentName.toLowerCase().includes(q) || 
                           job.location.address.toLowerCase().includes(q) ||
                           job.learningGoals.toLowerCase().includes(q);
        if (!matchTitle) return false;
      }
      const dist = calculateDistanceKm(userLocation.lat, userLocation.lng, job.location.lat, job.location.lng);
      if (job.teachingMode !== 'online' && dist > maxDistanceFilter) {
        return false;
      }
      return true;
    });
  }, [parentJobs, subjectFilter, searchQuery, maxDistanceFilter, userLocation]);

  const handleApplyJob = (job: ParentJobPost) => {
    const result = recordSwipeInteraction({
      senderType: 'tutor',
      senderId: teacherId,
      senderName: myTutorProfile.fullName,
      senderAvatar: myTutorProfile.avatarUrl,
      targetType: 'job',
      targetId: job.id,
      action: 'like',
      isMutualMatch: false,
      status: 'pending'
    });

    if (result.isMutualMatch) {
      setMatchedModalData({
        isOpen: true,
        tutor: myTutorProfile,
        job
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="rounded-2xl bg-slate-900 p-5 sm:p-6 text-white shadow-sm border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-indigo-400" />
              <h2 className="text-lg sm:text-xl font-bold">
                Tìm Lớp & Kết Nối Nhu Cầu Gia Sư
              </h2>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                Thử Nghiệm
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Kênh thông tin kết nối trực tiếp giữa Thầy/Cô và Phụ huynh học sinh. Khi Phụ huynh gửi nhu cầu tìm gia sư, các lớp phù hợp theo khu vực và chuyên môn sẽ được hiển thị minh bạch tại đây.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsEditProfileOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition-colors"
            >
              <UserCheck className="w-4 h-4" />
              <span>Hồ Sơ Giảng Dạy</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'grid', label: 'Danh Sách Lớp Cần Gia Sư', count: allFilteredJobs.length },
            { id: 'matches', label: 'Lớp Đã Kết Nối', count: mutualMatches.length },
            { id: 'my_profile', label: 'Hồ Sơ Của Tôi' }
          ].map((tab) => {
            const isActive = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id as any)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className={`ml-1.5 px-2 py-0.5 rounded-full text-[10px] ${
                    isActive ? 'bg-white/25 text-white font-bold' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {subTab === 'grid' && (
          <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Bán kính:</span>
            <select
              value={maxDistanceFilter}
              onChange={(e) => setMaxDistanceFilter(Number(e.target.value))}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs font-medium"
            >
              <option value={5}>Dưới 5 km</option>
              <option value={10}>Dưới 10 km</option>
              <option value={25}>Dưới 25 km</option>
              <option value={50}>Dưới 50 km</option>
              <option value={999}>Toàn quốc (Online)</option>
            </select>
          </div>
        )}
      </div>

      {/* SUBTAB 1: GRID OF JOBS */}
      {subTab === 'grid' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm lớp theo môn học, tên học sinh, địa chỉ, mục tiêu..."
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 outline-hidden focus:border-indigo-500"
              />
            </div>

            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 outline-hidden font-medium"
            >
              <option value="all">Tất Cả Môn Học</option>
              <option value="Toán">Toán Học</option>
              <option value="Ngữ Văn">Ngữ Văn</option>
              <option value="Tiếng Anh">Tiếng Anh & IELTS</option>
              <option value="Vật Lý">Vật Lý</option>
              <option value="Hóa Học">Hóa Học</option>
              <option value="Sinh Học">Sinh Học</option>
              <option value="Tin Học">Tin Học / Lập Trình</option>
            </select>
          </div>

          {allFilteredJobs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {allFilteredJobs.map((job) => {
                const dist = calculateDistanceKm(userLocation.lat, userLocation.lng, job.location.lat, job.location.lng);
                const isApplied = appliedJobIds.has(job.id);

                return (
                  <div
                    key={job.id}
                    className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-3 flex flex-col justify-between text-xs transition-all hover:border-indigo-300 dark:hover:border-indigo-800"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold text-[11px]">
                          {job.studentGrade}
                        </span>
                        <span className="flex items-center gap-1 text-[11px] text-slate-500 font-medium">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          <span>Cách {formatDistance(dist)}</span>
                        </span>
                      </div>

                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                          <span>{job.subject}</span>
                        </h4>
                        <p className="text-[12px] text-indigo-600 dark:text-indigo-400 font-bold mt-1">
                          Học phí: {job.proposedFee.toLocaleString('vi-VN')} đ/buổi ({job.sessionsPerWeek} buổi/tuần)
                        </p>
                      </div>

                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-850 space-y-1 text-[11px] border border-slate-100 dark:border-slate-800">
                        <p className="text-slate-600 dark:text-slate-400">
                          <strong>Phụ huynh:</strong> {job.parentName} (Học sinh: {job.studentName})
                        </p>
                        <p className="text-slate-600 dark:text-slate-400 flex items-start gap-1">
                          <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400 mt-0.5" />
                          <span>{job.location.address}</span>
                        </p>
                        <p className="text-slate-600 dark:text-slate-400 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                          <span>{job.preferredSchedule}</span>
                        </p>
                      </div>

                      <p className="text-slate-600 dark:text-slate-300 italic text-[11px] line-clamp-2 bg-indigo-50/50 dark:bg-indigo-950/20 p-2 rounded-lg">
                        "{job.learningGoals}"
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => handleApplyJob(job)}
                        disabled={isApplied}
                        className={`w-full py-2 px-3 rounded-xl font-bold text-xs text-center flex items-center justify-center gap-1.5 transition-colors ${
                          isApplied
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 cursor-default'
                            : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                        }`}
                      >
                        {isApplied ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Đã Đăng Ký Nhận Lớp</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5" />
                            <span>Đăng Ký Nhận Lớp Này</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-14 px-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                Hiện Chưa Có Bài Đăng Nhu Cầu Tìm Gia Sư Nào Từ Phụ Huynh
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                Khi có Phụ huynh đăng bài tìm lớp hoặc gửi yêu cầu gia sư qua Cổng Phụ Huynh, danh sách lớp mới sẽ tự động hiển thị tại đây.
              </p>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 2: MUTUAL MATCHES */}
      {subTab === 'matches' && (
        <div className="space-y-3">
          <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/40 text-xs text-indigo-900 dark:text-indigo-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-indigo-600 mt-0.5" />
            <span>
              Danh sách phụ huynh đã xác nhận quan tâm và đồng ý kết nối. Thầy/Cô có thể chủ động liên hệ qua Zalo hoặc điện thoại để trao đổi chi tiết về lịch dạy và phương pháp giảng dạy.
            </span>
          </div>

          {mutualMatches.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {mutualMatches.map((match) => {
                const job = parentJobs.find(j => j.id === match.targetId);
                return (
                  <div
                    key={match.id}
                    className="p-4 rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-white dark:bg-slate-900 shadow-xs space-y-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-slate-900 dark:text-white">
                          {job ? `${job.subject} - ${job.studentName}` : 'Yêu Cầu Gia Sư'}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold border border-emerald-200 dark:border-emerald-800">
                          Đã Kết Nối
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Phụ huynh: {job?.parentName || match.senderName}
                      </p>
                      {job && (
                        <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-bold mt-0.5">
                          Học phí: {job.proposedFee.toLocaleString('vi-VN')} đ/buổi ({job.sessionsPerWeek} buổi/tuần)
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <a
                        href={`https://zalo.me/${(job?.parentPhone || '0901234567').replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2 px-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs text-center transition-colors flex items-center justify-center gap-1"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Nhắn Tin Zalo</span>
                      </a>

                      <a
                        href={`tel:${job?.parentPhone || '0901234567'}`}
                        className="py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs text-center transition-colors flex items-center justify-center gap-1"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>Gọi: {job?.parentPhone || 'Liên hệ'}</span>
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-500 text-xs space-y-2">
              <CheckCircle2 className="w-8 h-8 mx-auto text-slate-300" />
              <p>Chưa có lớp nào trong danh sách kết nối.</p>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 3: MY PROFILE PREVIEW */}
      {subTab === 'my_profile' && (
        <div className="max-w-2xl mx-auto p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Hồ Sơ Giảng Dạy Của Thầy/Cô
              </h3>
              <p className="text-xs text-slate-500">
                Thông tin này được dùng khi gửi hồ sơ đăng ký nhận lớp đến phụ huynh
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsEditProfileOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs"
            >
              Chỉnh Sửa
            </button>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <p><strong>Họ và tên:</strong> {myTutorProfile.fullName}</p>
              <p><strong>Số điện thoại:</strong> {myTutorProfile.phone}</p>
              <p><strong>Bằng cấp:</strong> {myTutorProfile.educationDegree}</p>
              <p><strong>Trường:</strong> {myTutorProfile.university}</p>
              <p><strong>Học phí:</strong> {myTutorProfile.hourlyRate.toLocaleString('vi-VN')} đ/{myTutorProfile.rateUnit}</p>
              <p><strong>Kinh nghiệm:</strong> {myTutorProfile.experienceYears} năm</p>
            </div>

            <div>
              <strong>Môn giảng dạy:</strong> {myTutorProfile.subjects.join(', ')}
            </div>

            <div>
              <strong>Khối lớp:</strong> {myTutorProfile.grades.join(', ')}
            </div>

            <div>
              <strong>Khu vực hoạt động:</strong> {myTutorProfile.location.address} (Bán kính {myTutorProfile.maxTravelDistanceKm} km)
            </div>

            <div>
              <strong>Giới thiệu & Phương pháp:</strong>
              <p className="mt-1.5 text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                {myTutorProfile.bio}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Edit Tutor Profile Modal */}
      <EditTutorProfileModal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        onSave={saveTutorProfile}
        initialProfile={myTutorProfile}
        teacherId={teacherId}
        teacherName={currentUser?.name || 'Giáo Viên'}
        teacherPhone={currentUser?.phone}
        teacherEmail={currentUser?.email}
        teacherAvatar={currentUser?.avatarUrl}
      />

      {/* Match Celebration Modal */}
      <MatchSuccessModal
        isOpen={matchedModalData.isOpen}
        onClose={() => setMatchedModalData({ isOpen: false, tutor: null, job: null })}
        tutor={matchedModalData.tutor}
        job={matchedModalData.job}
        currentRole="teacher"
      />
    </div>
  );
}
