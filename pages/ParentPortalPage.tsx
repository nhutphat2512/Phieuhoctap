import React, { useState, useMemo } from 'react';
import { useStore } from '../store';
import { TutorProfile, ParentJobPost } from '../types/tutorMatch';
import { CreateJobModal } from '../components/TutorMatch/CreateJobModal';
import { MatchSuccessModal } from '../components/TutorMatch/MatchSuccessModal';
import { ParentStudentReportView } from '../components/Parent/ParentStudentReportView';
import { calculateDistanceKm, formatDistance, VIETNAM_LOCATION_PRESETS } from '../utils/geoUtils';
import { GraduationCap, Search, Phone, MessageCircle, BookOpen, MapPin, UserCheck, CheckCircle2, FileText, Sparkles } from 'lucide-react';

interface ParentPortalPageProps {
  onLogout?: () => void;
}

export function ParentPortalPage({ onLogout }: ParentPortalPageProps) {
  const {
    currentUser,
    logout,
    students,
    certificates,
    tutorProfiles,
    parentJobs,
    tutorInteractions,
    createParentJob,
    deleteParentJob,
    recordSwipeInteraction,
    userLocation,
    setUserLocation
  } = useStore();

  const [activeTab, setActiveTab] = useState<'reports' | 'grid' | 'my_posts' | 'matches'>('reports');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [maxDistanceKm, setMaxDistanceKm] = useState<number>(20);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isCreateJobOpen, setIsCreateJobOpen] = useState(false);
  const [matchedModalData, setMatchedModalData] = useState<{
    isOpen: boolean;
    tutor: TutorProfile | null;
    job: ParentJobPost | null;
  }>({
    isOpen: false,
    tutor: null,
    job: null
  });

  const parentId = currentUser?.id || 'parent_guest';

  // Count linked students
  const linkedStudentCount = useMemo(() => {
    if (!currentUser) return 0;
    const ids = (currentUser as any).linkedStudentIds || [];
    if (Array.isArray(ids) && ids.length > 0) return ids.length;
    return students.filter(s => {
      const matchPhone = currentUser.phone && s.phone && s.phone.replace(/\D/g, '') === currentUser.phone.replace(/\D/g, '');
      const matchName = currentUser.name && s.parentName && s.parentName.toLowerCase().trim() === currentUser.name.toLowerCase().trim();
      return matchPhone || matchName;
    }).length || (students.length > 0 ? 1 : 0);
  }, [currentUser, students]);

  // Parent's active job posts
  const myJobPosts = useMemo(() => {
    return parentJobs.filter(j => j.parentId === parentId || (currentUser?.phone && j.parentPhone === currentUser.phone));
  }, [parentJobs, parentId, currentUser]);

  // Tutor interactions by this parent
  const swipedTutorIds = useMemo(() => {
    const set = new Set<string>();
    tutorInteractions
      .filter(i => i.senderType === 'parent' && i.senderId === parentId)
      .forEach(i => set.add(i.targetId));
    return set;
  }, [tutorInteractions, parentId]);

  // Mutual matches for this parent
  const mutualMatches = useMemo(() => {
    return tutorInteractions.filter(
      i => i.isMutualMatch && (i.senderId === parentId || myJobPosts.some(j => j.id === i.targetId))
    );
  }, [tutorInteractions, parentId, myJobPosts]);

  // Filtered tutors for Grid view
  const allFilteredTutors = useMemo(() => {
    return tutorProfiles.filter(tutor => {
      if (!tutor.isActive) return false;

      if (subjectFilter !== 'all') {
        const matchSub = tutor.subjects.some(s => s.toLowerCase().includes(subjectFilter.toLowerCase()));
        if (!matchSub) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchSearch = tutor.fullName.toLowerCase().includes(q) ||
                            tutor.headline.toLowerCase().includes(q) ||
                            tutor.subjects.some(s => s.toLowerCase().includes(q)) ||
                            tutor.location.address.toLowerCase().includes(q);
        if (!matchSearch) return false;
      }

      const dist = calculateDistanceKm(userLocation.lat, userLocation.lng, tutor.location.lat, tutor.location.lng);
      if (tutor.teachingModes !== 'online' && dist > maxDistanceKm) {
        return false;
      }

      return true;
    });
  }, [tutorProfiles, subjectFilter, searchQuery, maxDistanceKm, userLocation]);

  const handleConnectTutor = (tutor: TutorProfile) => {
    const result = recordSwipeInteraction({
      senderType: 'parent',
      senderId: parentId,
      senderName: currentUser?.name || 'Quý Phụ Huynh',
      senderAvatar: currentUser?.avatarUrl,
      targetType: 'tutor',
      targetId: tutor.id,
      action: 'like',
      isMutualMatch: false,
      status: 'pending'
    });

    if (result.isMutualMatch) {
      setMatchedModalData({
        isOpen: true,
        tutor,
        job: myJobPosts[0] || null
      });
    }
  };

  const handleLogoutClick = () => {
    logout();
    if (onLogout) onLogout();
  };

  return (
    <div className="min-h-screen bg-transparent text-slate-800 dark:text-slate-100 flex flex-col font-sans">
      {/* Top Header (Apple Glassmorphism) */}
      <header className="sticky top-0 z-40 apple-glass-nav px-4 sm:px-6 py-3.5 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-black text-base sm:text-lg bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 bg-clip-text text-transparent tracking-tight">
              Cổng Kết Nối Phụ Huynh & Gia Sư
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50/90 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold text-[11px] border border-indigo-200/80 dark:border-indigo-800/60 shadow-2xs">
              Dành Cho Phụ Huynh
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block mt-0.5">
            Tìm kiếm Thầy/Cô giáo và gia sư uy tín theo khoảng cách thực tế
          </p>
        </div>

        {/* Location & Post Job Button */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Location selector */}
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/70 dark:bg-slate-800/70 border border-white/80 dark:border-white/10 backdrop-blur-xl text-xs shadow-2xs">
            <span className="text-slate-500 font-medium">Khu vực:</span>
            <select
              value={userLocation.address}
              onChange={(e) => {
                const p = VIETNAM_LOCATION_PRESETS.find(x => x.name === e.target.value);
                if (p) setUserLocation({ address: p.name, lat: p.lat, lng: p.lng });
              }}
              className="bg-transparent text-slate-800 dark:text-slate-200 font-semibold outline-hidden cursor-pointer"
            >
              {VIETNAM_LOCATION_PRESETS.map((p, idx) => (
                <option key={idx} value={p.name}>{p.name}</option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setIsCreateJobOpen(true)}
            className="apple-btn-primary px-4 py-2 text-xs cursor-pointer"
          >
            Đăng Tìm Gia Sư
          </button>

          <button
            type="button"
            onClick={handleLogoutClick}
            className="apple-btn-glass px-3 py-2 text-xs cursor-pointer"
          >
            Đăng Xuất
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-3 sm:p-5 space-y-4">
        {/* Navigation Tabs (Apple Segmented Control) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/60 dark:border-slate-800/60 pb-3">
          <div className="apple-segmented-track flex flex-wrap gap-1">
            {[
              { id: 'reports', label: 'Báo Cáo Điểm Danh & Học Phí', count: linkedStudentCount > 0 ? `${linkedStudentCount} con` : undefined },
              { id: 'grid', label: 'Danh Sách Gia Sư', count: allFilteredTutors.length },
              { id: 'my_posts', label: 'Tin Tìm Gia Sư Của Tôi', count: myJobPosts.length },
              { id: 'matches', label: 'Gia Sư Đã Kết Nối', count: mutualMatches.length }
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-3.5 py-2 rounded-[14px] text-xs font-bold transition-all cursor-pointer active:scale-95 ${
                    isActive
                      ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-[0_2px_8px_rgba(0,0,0,0.08)] border border-white/80 dark:border-white/10'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/40'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span className={`ml-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive ? 'bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-300' : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {activeTab === 'grid' && (
            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
              <span className="font-medium">Bán kính:</span>
              <select
                value={maxDistanceKm}
                onChange={(e) => setMaxDistanceKm(Number(e.target.value))}
                className="px-3 py-1.5 rounded-xl border border-white/80 dark:border-white/10 bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl text-slate-800 dark:text-slate-200 text-xs font-semibold shadow-2xs outline-hidden"
              >
                <option value={5}>Dưới 5 km</option>
                <option value={10}>Dưới 10 km</option>
                <option value={20}>Dưới 20 km</option>
                <option value={50}>Toàn khu vực</option>
                <option value={999}>Toàn quốc (Online)</option>
              </select>
            </div>
          )}
        </div>

        {/* TAB 0: STUDENT REPORTS & TUITION */}
        {activeTab === 'reports' && (
          <ParentStudentReportView onSelectTutorTab={() => setActiveTab('grid')} />
        )}

        {/* TAB 1: GRID LIST */}
        {activeTab === 'grid' && (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm theo tên giáo viên, môn dạy, bằng cấp, khu vực..."
                className="flex-1 apple-input px-3.5 py-2.5 text-xs text-slate-800 dark:text-slate-200"
              />

              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="apple-select px-3.5 py-2.5 text-xs text-slate-800 dark:text-slate-200"
              >
                <option value="all">Tất Cả Môn Học</option>
                <option value="Toán">Toán Học</option>
                <option value="Ngữ Văn">Ngữ Văn</option>
                <option value="Tiếng Anh">Tiếng Anh & IELTS</option>
                <option value="Vật Lý">Vật Lý</option>
                <option value="Hóa Học">Hóa Học</option>
              </select>
            </div>

            {allFilteredTutors.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {allFilteredTutors.map((tutor) => {
                  const dist = calculateDistanceKm(userLocation.lat, userLocation.lng, tutor.location.lat, tutor.location.lng);
                  const isLiked = swipedTutorIds.has(tutor.id);

                  return (
                    <div
                      key={tutor.id}
                      className="apple-card apple-card-hover overflow-hidden flex flex-col justify-between p-0 shadow-xs group"
                    >
                      <div className="relative h-44 bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <img
                          src={tutor.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80"}
                          alt={tutor.fullName}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />

                        <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between text-xs text-white">
                          <span className="px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-md border border-white/20 text-[10px] font-bold">
                            Cách {formatDistance(dist)}
                          </span>
                          <span className="px-2.5 py-1 rounded-full bg-amber-500/90 backdrop-blur-md text-[10px] font-black shadow-xs">
                            ★ {tutor.rating.toFixed(1)}/5.0
                          </span>
                        </div>

                        <div className="absolute bottom-2.5 inset-x-2.5 text-white">
                          <h4 className="text-sm font-black truncate drop-shadow-xs">{tutor.fullName}</h4>
                          <p className="text-xs text-amber-300 font-bold drop-shadow-xs">
                            {tutor.hourlyRate.toLocaleString('vi-VN')} đ/{tutor.rateUnit}
                          </p>
                        </div>
                      </div>

                      <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between text-xs">
                        <p className="text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                          {tutor.headline}
                        </p>

                        <div className="flex flex-wrap gap-1">
                          {tutor.subjects.slice(0, 3).map((s, idx) => (
                            <span key={idx} className="px-2.5 py-0.5 rounded-full bg-white/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-white/10 text-slate-700 dark:text-slate-300 text-[10px] font-semibold">
                              {s}
                            </span>
                          ))}
                        </div>

                        <div className="pt-2.5 border-t border-slate-100 dark:border-white/10">
                          <button
                            type="button"
                            onClick={() => handleConnectTutor(tutor)}
                            disabled={isLiked}
                            className={`w-full py-2 px-3 rounded-2xl font-bold text-xs text-center transition-all cursor-pointer ${
                              isLiked
                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 cursor-default border border-emerald-300/50'
                                : 'apple-btn-primary'
                            }`}
                          >
                            {isLiked ? '✓ Đã Gửi Yêu Cầu' : 'Gửi Yêu Cầu Kết Nối'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-10 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                Chưa có dữ liệu gia sư phù hợp trong khu vực tìm kiếm.
              </div>
            )}
          </div>
        )}

        {/* TAB 3: MY POSTS */}
        {activeTab === 'my_posts' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Danh Sách Tin Tìm Gia Sư Của Quý Phụ Huynh
                </h3>
                <p className="text-xs text-slate-500">
                  Quản lý thông tin các lớp học đang cần tìm Thầy/Cô kèm cặp
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateJobOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-colors"
              >
                Đăng Tin Mới
              </button>
            </div>

            {myJobPosts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {myJobPosts.map((job) => (
                  <div
                    key={job.id}
                    className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-2 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-[11px]">
                          {job.studentGrade}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                          {job.subject} - {job.studentName}
                        </h4>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                        Đang tìm gia sư
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-850 space-y-1 text-[11px]">
                      <p>
                        <span className="text-slate-500">Học phí:</span> <strong>{job.proposedFee.toLocaleString('vi-VN')} đ/buổi</strong> ({job.sessionsPerWeek} buổi/tuần)
                      </p>
                      <p>
                        <span className="text-slate-500">Lịch học:</span> {job.preferredSchedule}
                      </p>
                      <p>
                        <span className="text-slate-500">Địa chỉ:</span> {job.location.address}
                      </p>
                    </div>

                    <p className="text-slate-600 dark:text-slate-300 italic text-[11px]">
                      "{job.learningGoals}"
                    </p>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">
                        Ngày đăng: {new Date(job.createdAt).toLocaleDateString('vi-VN')}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteParentJob(job.id)}
                        className="text-rose-600 hover:text-rose-700 font-medium"
                      >
                        Xóa tin
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                <p className="text-slate-500">
                  Quý phụ huynh chưa có bài đăng tìm gia sư nào.
                </p>
                <button
                  type="button"
                  onClick={() => setIsCreateJobOpen(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs"
                >
                  Đăng Tin Tìm Gia Sư
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: MUTUAL MATCHES */}
        {activeTab === 'matches' && (
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/40 text-xs text-indigo-900 dark:text-indigo-200">
              Danh sách Thầy/Cô gia sư đã xác nhận quan tâm và kết nối. Quý phụ huynh có thể chủ động gọi điện hoặc nhắn tin Zalo để trao đổi chi tiết.
            </div>

            {mutualMatches.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {mutualMatches.map((match) => {
                  const tutor = tutorProfiles.find(t => t.id === match.targetId || t.teacherId === match.senderId);
                  if (!tutor) return null;

                  return (
                    <div
                      key={match.id}
                      className="p-4 rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-white dark:bg-slate-900 shadow-xs space-y-3 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={tutor.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80"}
                          alt={tutor.fullName}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {tutor.fullName}
                          </h4>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {tutor.headline}
                          </p>
                          <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold mt-0.5">
                            Học phí: {tutor.hourlyRate.toLocaleString('vi-VN')} đ/{tutor.rateUnit}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <a
                          href={`https://zalo.me/${(tutor.zaloPhone || tutor.phone).replace(/[^0-9]/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-2 px-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs text-center transition-colors"
                        >
                          Nhắn Tin Zalo
                        </a>

                        <a
                          href={`tel:${tutor.phone}`}
                          className="py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs text-center transition-colors"
                        >
                          Gọi: {tutor.phone}
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-10 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-500 text-xs">
                Chưa có kết nối nào. Quý phụ huynh hãy xem thêm hồ sơ gia sư ở mục "Xem Thẻ Gia Sư"!
              </div>
            )}
          </div>
        )}
      </main>

      {/* Create Job Post Modal */}
      <CreateJobModal
        isOpen={isCreateJobOpen}
        onClose={() => setIsCreateJobOpen(false)}
        onSubmit={createParentJob}
        parentId={parentId}
        parentName={currentUser?.name || 'Quý Phụ Huynh'}
        parentPhone={currentUser?.phone || '0901234567'}
        parentEmail={currentUser?.email}
        parentAvatar={currentUser?.avatarUrl}
        currentLocation={userLocation}
      />

      {/* Match Modal */}
      <MatchSuccessModal
        isOpen={matchedModalData.isOpen}
        onClose={() => setMatchedModalData({ isOpen: false, tutor: null, job: null })}
        tutor={matchedModalData.tutor}
        job={matchedModalData.job}
        currentRole="parent"
      />
    </div>
  );
}
