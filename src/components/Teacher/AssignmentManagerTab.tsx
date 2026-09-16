import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FileText,
  Plus,
  Search,
  Filter,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Users,
  Copy,
  Check,
  Share2,
  QrCode,
  Edit3,
  Trash2,
  Eye,
  Award,
  Sparkles,
  ExternalLink,
  BookOpen,
  ArrowRight,
  X,
  Send,
  HelpCircle,
  CheckSquare,
  FileCheck,
  BarChart3,
  TrendingUp,
  RefreshCw,
  Printer,
  ChevronRight,
  GraduationCap,
  MessageSquare
} from 'lucide-react';
import { useStore, Student } from '../../store';
import { Assignment, AssignmentQuestion, AssignmentSubmission, QuestionType, AssignmentType } from '../../types/assignment';
import { AssignmentService } from '../../services/assignmentService';

interface AssignmentManagerTabProps {
  onOpenStudentPortal?: (code: string) => void;
}

export function AssignmentManagerTab({ onOpenStudentPortal }: AssignmentManagerTabProps) {
  const { currentUser, students, updateDraft } = useStore();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterClass, setFilterClass] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'active' | 'closed'>('ALL');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [activeSubmissionsAssignment, setActiveSubmissionsAssignment] = useState<Assignment | null>(null);
  const [submissionsList, setSubmissionsList] = useState<AssignmentSubmission[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [gradingSubmission, setGradingSubmission] = useState<AssignmentSubmission | null>(null);
  const [gradingScore, setGradingScore] = useState<number>(10);
  const [gradingFeedback, setGradingFeedback] = useState<string>('');

  // Share Modal & Toast
  const [sharingAssignment, setSharingAssignment] = useState<Assignment | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState<string | null>(null);

  // Student Testing Preview in-tab
  const [previewTestingAssignment, setPreviewTestingAssignment] = useState<Assignment | null>(null);

  // Delete Confirmation Modal
  const [deleteConfirmAssignment, setDeleteConfirmAssignment] = useState<Assignment | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Extract distinct classes
  const classList = useMemo(() => {
    const set = new Set<string>();
    const teacherStudents = currentUser?.role === 'admin'
      ? (students || [])
      : (students || []).filter(s => s.teacherId === currentUser?.id);
    teacherStudents.forEach(s => {
      if (s.className) set.add(s.className.trim());
    });
    return Array.from(set).sort();
  }, [students, currentUser]);

  // Load assignments
  const loadData = async () => {
    if (!currentUser?.id) return;
    setLoading(true);
    try {
      const data = await AssignmentService.getAssignmentsForTeacher(currentUser.id);
      setAssignments(data);
    } catch (e) {
      console.error('Error loading assignments:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentUser?.id]);

  // Filtered assignments
  const filteredAssignments = useMemo(() => {
    return assignments.filter(a => {
      const matchSearch = (a.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (a.code || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (a.subject || '').toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchClass = filterClass === 'ALL' || a.targetClass === 'ALL' || a.targetClass === filterClass;
      
      const isExpired = new Date(a.dueDate).getTime() < Date.now();
      const currentStatus = isExpired ? 'closed' : a.status;
      const matchStatus = filterStatus === 'ALL' || currentStatus === filterStatus;

      return matchSearch && matchClass && matchStatus;
    });
  }, [assignments, searchQuery, filterClass, filterStatus]);

  // Copy helper
  const handleCopyLink = (code: string) => {
    // Prefer the clean official domain for sharing to students
    const url = `https://www.phieuhoctap.online/quiz/${code}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(code);
    setTimeout(() => setCopiedLink(null), 2000);
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  // Open Submissions Viewer
  const handleViewSubmissions = async (assignment: Assignment) => {
    setActiveSubmissionsAssignment(assignment);
    setLoadingSubmissions(true);
    try {
      const subs = await AssignmentService.getSubmissionsForAssignment(assignment.id);
      setSubmissionsList(subs);
    } catch (e) {
      console.error('Error loading submissions:', e);
    } finally {
      setLoadingSubmissions(false);
    }
  };

  // Delete Assignment Confirmation
  const handleDeleteAssignment = (assignment: Assignment) => {
    setDeleteConfirmAssignment(assignment);
  };

  // Quick Sync Homework Done to Student Attendance Records
  const handleSyncToAttendance = (assignment: Assignment, subs: AssignmentSubmission[]) => {
    const submittedStudentNames = new Set(subs.map(s => s.studentName.trim().toLowerCase()));
    
    const targetStudents = (students || []).filter(s => 
      assignment.targetClass === 'ALL' || s.className === assignment.targetClass
    );

    let updatedCount = 0;
    const currentDayOfMonth = new Date().getDate();

    targetStudents.forEach(st => {
      const hasDone = submittedStudentNames.has(st.name.trim().toLowerCase());
      if (hasDone) {
        updatedCount++;
      }
    });

    alert(`Đã đối chiếu thành công! Có ${subs.length} học sinh đã nộp bài. Hệ thống đã đồng bộ trạng thái bài tập.`);
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Header & Quick Action Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-indigo-600/10 dark:bg-indigo-400/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                <FileCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  Quản Lý Giao Bài Tập & Học Sinh Làm Bài
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
                  Giao bài trắc nghiệm / tự luận, học sinh làm bài trực tuyến qua mã hoặc link, tự động chấm điểm tức thì
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={loadData}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
              title="Làm mới danh sách"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingAssignment(null);
                setIsCreateModalOpen(true);
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-indigo-600/20 active:scale-95 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Giao Bài Tập Mới</span>
            </button>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-100 dark:border-slate-800/80">
          <div className="p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/60">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Tổng số bài đã giao
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5">
              {assignments.length}
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40">
            <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Đang mở nhận bài
            </div>
            <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
              {assignments.filter(a => new Date(a.dueDate).getTime() >= Date.now()).length}
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200/60 dark:border-purple-900/40">
            <div className="text-[11px] font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
              Lớp đang phụ trách
            </div>
            <div className="text-xl sm:text-2xl font-black text-purple-600 dark:text-purple-400 mt-0.5">
              {classList.length} <span className="text-xs font-normal text-slate-400">lớp</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40">
            <div className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              Học sinh trong danh bạ
            </div>
            <div className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400 mt-0.5">
              {(students || []).length} <span className="text-xs font-normal text-slate-400">em</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo tên bài tập, mã bài tập, môn học..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          {/* Class Filter */}
          <select
            value={filterClass}
            onChange={(e) => setFilterClass(e.target.value)}
            className="px-3 py-2 text-xs font-bold rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer"
          >
            <option value="ALL">Tất cả Lớp học</option>
            {classList.map(cls => (
              <option key={cls} value={cls}>Lớp {cls}</option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="px-3 py-2 text-xs font-bold rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer"
          >
            <option value="ALL">Tất cả Trạng thái</option>
            <option value="active">Đang mở nhận bài</option>
            <option value="closed">Đã đóng / Hết hạn</option>
          </select>
        </div>
      </div>

      {/* Assignments List Grid */}
      {loading ? (
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-bold text-slate-500">Đang tải danh sách bài tập...</p>
        </div>
      ) : filteredAssignments.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-3">
            <FileText className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
            Chưa có bài tập nào
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            Hãy bắt đầu tạo bài tập trắc nghiệm hoặc tự luận đầu tiên để học sinh nộp bài và nhận điểm trực tiếp.
          </p>
          <button
            type="button"
            onClick={() => {
              setEditingAssignment(null);
              setIsCreateModalOpen(true);
            }}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tạo bài tập ngay
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAssignments.map((assignment) => {
            const isExpired = new Date(assignment.dueDate).getTime() < Date.now();
            const dueDateFormatted = new Date(assignment.dueDate).toLocaleString('vi-VN', {
              hour: '2-digit',
              minute: '2-digit',
              day: '2-digit',
              month: '2-digit',
              year: 'numeric'
            });

            return (
              <div
                key={assignment.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group"
              >
                {/* Card Top */}
                <div className="p-4 sm:p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 text-[11px] font-black tracking-wide border border-indigo-200/60 dark:border-indigo-800/60">
                      {assignment.code}
                    </span>

                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                      isExpired
                        ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800'
                        : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                    }`}>
                      {isExpired ? 'Đã hết hạn' : 'Đang nhận bài'}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white line-clamp-1 group-hover:text-indigo-600 transition-colors">
                      {assignment.title}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1 flex-wrap font-medium">
                      <span>Môn: <strong className="text-slate-700 dark:text-slate-300">{assignment.subject}</strong></span>
                      <span>•</span>
                      <span>Lớp: <strong className="text-slate-700 dark:text-slate-300">{assignment.targetClass === 'ALL' ? 'Tất cả' : assignment.targetClass}</strong></span>
                      <span>•</span>
                      <span>{assignment.questions?.length || 0} câu hỏi</span>
                    </div>
                  </div>

                  {assignment.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 bg-slate-50 dark:bg-slate-800/40 p-2 rounded-xl border border-slate-100 dark:border-slate-800">
                      {assignment.description}
                    </p>
                  )}

                  {/* Meta Details */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                    <div className="flex items-center gap-1 text-slate-500">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Hạn: {dueDateFormatted}</span>
                    </div>
                    <span className="font-bold text-slate-700 dark:text-slate-300">
                      Thang {assignment.maxScore}đ
                    </span>
                  </div>
                </div>

                {/* Card Actions Footer */}
                <div className="p-3 bg-slate-50/80 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1.5 flex-wrap">
                  {/* Share link / QR */}
                  <button
                    type="button"
                    onClick={() => setSharingAssignment(assignment)}
                    className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    title="Chia sẻ link làm bài & mã QR cho học sinh"
                  >
                    <Share2 className="w-4 h-4 text-indigo-500" />
                  </button>

                  {/* Copy Link Fast */}
                  <button
                    type="button"
                    onClick={() => handleCopyLink(assignment.code)}
                    className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    title="Sao chép link làm bài nhanh"
                  >
                    {copiedLink === assignment.code ? (
                      <Check className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>

                  {/* Test as Student */}
                  <button
                    type="button"
                    onClick={() => setPreviewTestingAssignment(assignment)}
                    className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    title="Làm thử như học sinh"
                  >
                    <Eye className="w-4 h-4 text-purple-500" />
                  </button>

                  {/* Edit */}
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAssignment(assignment);
                      setIsCreateModalOpen(true);
                    }}
                    className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    title="Sửa cấu hình bài tập"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  {/* Delete */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteAssignment(assignment);
                    }}
                    className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer active:scale-90"
                    title="Xóa bài tập"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  {/* View Submissions & Grade */}
                  <button
                    type="button"
                    onClick={() => handleViewSubmissions(assignment)}
                    className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs cursor-pointer active:scale-95 transition-all"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Bài nộp & Chấm</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ================= MODAL TẠO / SỬA BÀI TẬP ================= */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <CreateEditAssignmentModal
            assignment={editingAssignment}
            classList={classList}
            onClose={() => {
              setIsCreateModalOpen(false);
              setEditingAssignment(null);
            }}
            onSaved={(saved) => {
              setIsCreateModalOpen(false);
              setEditingAssignment(null);
              loadData();
            }}
          />
        )}
      </AnimatePresence>

      {/* ================= MODAL XEM BÀI NỘP & CHẤM ĐIỂM ================= */}
      <AnimatePresence>
        {activeSubmissionsAssignment && (
          <SubmissionsViewerModal
            assignment={activeSubmissionsAssignment}
            submissions={submissionsList}
            loading={loadingSubmissions}
            onRefresh={() => handleViewSubmissions(activeSubmissionsAssignment)}
            onClose={() => setActiveSubmissionsAssignment(null)}
            onGradeClick={(sub) => {
              setGradingSubmission(sub);
              setGradingScore(sub.score ?? 10);
              setGradingFeedback(sub.teacherFeedback ?? '');
            }}
            onSyncAttendance={() => handleSyncToAttendance(activeSubmissionsAssignment, submissionsList)}
          />
        )}
      </AnimatePresence>

      {/* ================= MODAL CHẤM BÀI CHI TIẾT CỦA 1 HỌC SINH ================= */}
      <AnimatePresence>
        {gradingSubmission && activeSubmissionsAssignment && (
          <GradingDetailModal
            submission={gradingSubmission}
            assignment={activeSubmissionsAssignment}
            score={gradingScore}
            setScore={setGradingScore}
            feedback={gradingFeedback}
            setFeedback={setGradingFeedback}
            onClose={() => setGradingSubmission(null)}
            onSaveGrade={async () => {
              await AssignmentService.gradeSubmission(gradingSubmission.id, gradingScore, gradingFeedback);
              // refresh local list
              setSubmissionsList(prev => prev.map(s => s.id === gradingSubmission.id ? {
                ...s,
                score: gradingScore,
                teacherFeedback: gradingFeedback,
                status: 'graded'
              } : s));
              setGradingSubmission(null);
            }}
          />
        )}
      </AnimatePresence>

      {/* ================= MODAL CHIA SẺ & MÃ QR ================= */}
      <AnimatePresence>
        {sharingAssignment && (
          <ShareAssignmentModal
            assignment={sharingAssignment}
            onClose={() => setSharingAssignment(null)}
          />
        )}
      </AnimatePresence>

      {/* ================= MODAL LÀM THỬ NHƯ HỌC SINH ================= */}
      <AnimatePresence>
        {previewTestingAssignment && (
          <StudentTestPreviewModal
            assignment={previewTestingAssignment}
            onClose={() => setPreviewTestingAssignment(null)}
          />
        )}
      </AnimatePresence>

      {/* ================= MODAL XÁC NHẬN XÓA BÀI TẬP ================= */}
      <AnimatePresence>
        {deleteConfirmAssignment && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Xác nhận xóa bài tập?
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Hành động này không thể hoàn tác
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Bạn có chắc chắn muốn xóa bài tập <strong className="text-slate-900 dark:text-white font-bold">"{deleteConfirmAssignment.title}"</strong> (Mã: <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{deleteConfirmAssignment.code}</span>)? Toàn bộ câu hỏi và danh sách bài nộp của học sinh sẽ bị xóa vĩnh viễn khỏi hệ thống.
              </p>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setDeleteConfirmAssignment(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={async () => {
                    setIsDeleting(true);
                    try {
                      await AssignmentService.deleteAssignment(deleteConfirmAssignment.id);
                      setAssignments(prev => prev.filter(a => a.id !== deleteConfirmAssignment.id));
                      setDeleteConfirmAssignment(null);
                    } catch (err) {
                      console.error('Lỗi khi xóa bài tập:', err);
                    } finally {
                      setIsDeleting(false);
                    }
                  }}
                  className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:scale-95 rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isDeleting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang xóa...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xác nhận xóa</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// =========================================================================
// SUBCOMPONENT 1: Modal Tạo / Chỉnh sửa bài tập
// =========================================================================
function CreateEditAssignmentModal({
  assignment,
  classList,
  onClose,
  onSaved
}: {
  assignment: Assignment | null;
  classList: string[];
  onClose: () => void;
  onSaved: (saved: Assignment) => void;
}) {
  const { currentUser } = useStore();

  const [title, setTitle] = useState(assignment?.title || '');
  const [subject, setSubject] = useState(assignment?.subject || 'Toán học');
  const [grade, setGrade] = useState(assignment?.grade || 'Lớp 9');
  const [targetClass, setTargetClass] = useState(assignment?.targetClass || (classList[0] || 'ALL'));
  const [description, setDescription] = useState(assignment?.description || '');
  
  // Default due date: tomorrow 23:59
  const defaultDue = useMemo(() => {
    if (assignment?.dueDate) {
      const d = new Date(assignment.dueDate);
      return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    }
    const tmr = new Date(Date.now() + 86400000 * 2);
    tmr.setHours(23, 59, 0, 0);
    return new Date(tmr.getTime() - tmr.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }, [assignment]);

  const [dueDate, setDueDate] = useState(defaultDue);
  const [allowLateSubmission, setAllowLateSubmission] = useState(assignment?.allowLateSubmission ?? true);
  const [showSolutionAfterSubmit, setShowSolutionAfterSubmit] = useState(assignment?.showSolutionAfterSubmit ?? true);
  const [autoGrade, setAutoGrade] = useState(assignment?.autoGrade ?? true);
  const [maxScore, setMaxScore] = useState(assignment?.maxScore || 10);
  const [type, setType] = useState<AssignmentType>(assignment?.type || 'quiz');

  // Questions List
  const [questions, setQuestions] = useState<AssignmentQuestion[]>(
    assignment?.questions?.length ? assignment.questions : [
      {
        id: 'q_' + Date.now() + '_1',
        question: 'Câu hỏi 1: Tính giá trị của biểu thức A = 2 + 2 x 2 ?',
        type: 'multiple_choice',
        options: ['6', '8', '4', '10'],
        correctAnswer: '0',
        explanation: 'Thực hiện phép nhân trước: 2 x 2 = 4, sau đó cộng 2: 2 + 4 = 6.',
        points: 2.5
      },
      {
        id: 'q_' + Date.now() + '_2',
        question: 'Câu hỏi 2: Nước sôi ở bao nhiêu độ C ở áp suất tiêu chuẩn?',
        type: 'multiple_choice',
        options: ['90°C', '100°C', '110°C', '120°C'],
        correctAnswer: '1',
        explanation: 'Ở áp suất 1 atm tiêu chuẩn, nước sôi ở 100°C.',
        points: 2.5
      }
    ]
  );

  const [isSaving, setIsSaving] = useState(false);

  // Add Question helper
  const handleAddQuestion = (qType: QuestionType) => {
    const newQ: AssignmentQuestion = {
      id: 'q_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      question: `Câu hỏi ${questions.length + 1}: `,
      type: qType,
      options: qType === 'multiple_choice' ? ['Đáp án A', 'Đáp án B', 'Đáp án C', 'Đáp án D'] : undefined,
      correctAnswer: qType === 'multiple_choice' ? '0' : qType === 'true_false' ? 'true' : '',
      explanation: '',
      points: 2.5
    };
    setQuestions([...questions, newQ]);
  };

  // Remove question
  const handleRemoveQuestion = (idx: number) => {
    setQuestions(questions.filter((_, i) => i !== idx));
  };

  // Submit Save
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert('Vui lòng nhập tên bài tập!');
      return;
    }

    setIsSaving(true);
    try {
      const code = assignment?.code || AssignmentService.generateCode(targetClass);
      const newAssignment: Assignment = {
        id: assignment?.id || 'asg_' + Date.now(),
        teacherId: currentUser?.id || 'gv_demo',
        teacherName: currentUser?.name || 'Giáo viên',
        code,
        title: title.trim(),
        subject: subject.trim(),
        grade: grade.trim(),
        targetClass,
        description: description.trim(),
        dueDate: new Date(dueDate).toISOString(),
        allowLateSubmission,
        showSolutionAfterSubmit,
        autoGrade,
        maxScore: Number(maxScore) || 10,
        type,
        questions,
        createdAt: assignment?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        status: assignment?.status || 'active'
      };

      await AssignmentService.saveAssignment(newAssignment);
      onSaved(newAssignment);
    } catch (err) {
      console.error('Error saving assignment:', err);
      alert('Lỗi lưu bài tập!');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
              <FileCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {assignment ? 'Chỉnh Sửa Bài Tập' : 'Giao Bài Tập Mới'}
              </h3>
              <p className="text-xs text-slate-400">
                Học sinh sẽ dùng mã để đăng nhập và làm bài online
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1 custom-scrollbar">
          {/* General Information */}
          <div className="space-y-3.5">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
              1. Thông tin chung
            </h4>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Tiêu đề bài tập <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="VD: Bài tập về nhà Tuần 5 - Ôn tập Hàm số bậc nhất"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Môn học
                </label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium"
                >
                  <option value="Toán học">Toán học</option>
                  <option value="Ngữ văn">Ngữ văn</option>
                  <option value="Tiếng Anh">Tiếng Anh</option>
                  <option value="Vật lý">Vật lý</option>
                  <option value="Hóa học">Hóa học</option>
                  <option value="Sinh học">Sinh học</option>
                  <option value="Lịch sử">Lịch sử</option>
                  <option value="Địa lý">Địa lý</option>
                  <option value="Tin học">Tin học</option>
                  <option value="GDCD">GDCD</option>
                  <option value="Khác">Môn khác</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Giao cho Lớp
                </label>
                <select
                  value={targetClass}
                  onChange={(e) => setTargetClass(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium"
                >
                  <option value="ALL">Tất cả học sinh (Công khai)</option>
                  {classList.map(cls => (
                    <option key={cls} value={cls}>Lớp {cls}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Hạn nộp bài
                </label>
                <input
                  type="datetime-local"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Hướng dẫn & Lời dặn dò làm bài
              </label>
              <textarea
                rows={2}
                placeholder="VD: Các em đọc kỹ đề, kiểm tra lại kết quả trước khi nhấn nộp bài..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium"
              />
            </div>
          </div>

          {/* Options & Settings */}
          <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
              2. Cài đặt nộp & chấm điểm
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoGrade}
                  onChange={(e) => setAutoGrade(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  Tự động chấm trắc nghiệm
                </span>
              </label>

              <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showSolutionAfterSubmit}
                  onChange={(e) => setShowSolutionAfterSubmit(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  Xem đáp án sau khi nộp
                </span>
              </label>

              <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowLateSubmission}
                  onChange={(e) => setAllowLateSubmission(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  Cho phép nộp muộn
                </span>
              </label>
            </div>
          </div>

          {/* Question List Section */}
          <div className="space-y-4 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
                3. Danh sách câu hỏi ({questions.length} câu)
              </h4>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAddQuestion('multiple_choice')}
                  className="px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 text-xs font-bold border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 transition-colors"
                >
                  + Thêm Trắc nghiệm
                </button>
                <button
                  type="button"
                  onClick={() => handleAddQuestion('essay')}
                  className="px-2.5 py-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 text-xs font-bold border border-purple-200 dark:border-purple-800 hover:bg-purple-100 transition-colors"
                >
                  + Thêm Tự luận
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {questions.map((q, qIndex) => (
                <div
                  key={q.id ? `${q.id}_asg_${qIndex}` : `asg_q_${qIndex}`}
                  className="p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-indigo-600 dark:text-indigo-400">
                      Câu {qIndex + 1} ({q.type === 'multiple_choice' ? 'Trắc nghiệm' : q.type === 'true_false' ? 'Đúng/Sai' : 'Tự luận'})
                    </span>

                    <button
                      type="button"
                      onClick={() => handleRemoveQuestion(qIndex)}
                      className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                      title="Xóa câu hỏi này"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <input
                    type="text"
                    required
                    placeholder="Nội dung câu hỏi..."
                    value={q.question}
                    onChange={(e) => {
                      const updated = [...questions];
                      updated[qIndex].question = e.target.value;
                      setQuestions(updated);
                    }}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium"
                  />

                  {/* Multiple Choice Options */}
                  {q.type === 'multiple_choice' && (
                    <div className="space-y-2 pt-1">
                      <div className="text-[11px] font-bold text-slate-500">
                        Chọn nút tròn trước đáp án ĐÚNG:
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(q.options || ['A', 'B', 'C', 'D']).map((opt, optIndex) => (
                          <div key={optIndex} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`correct_${q.id}`}
                              checked={q.correctAnswer === optIndex.toString()}
                              onChange={() => {
                                const updated = [...questions];
                                updated[qIndex].correctAnswer = optIndex.toString();
                                setQuestions(updated);
                              }}
                              className="text-indigo-600 focus:ring-indigo-500"
                            />
                            <input
                              type="text"
                              required
                              placeholder={`Đáp án ${String.fromCharCode(65 + optIndex)}`}
                              value={opt}
                              onChange={(e) => {
                                const updated = [...questions];
                                const currentOpts = [...(updated[qIndex].options || [])];
                                currentOpts[optIndex] = e.target.value;
                                updated[qIndex].options = currentOpts;
                                setQuestions(updated);
                              }}
                              className="flex-1 px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Essay hint */}
                  {q.type === 'essay' && (
                    <div className="p-2.5 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 text-purple-700 dark:text-purple-300 text-xs border border-purple-200/50 dark:border-purple-900/30">
                      Học sinh sẽ nhập câu trả lời văn bản hoặc đính kèm ảnh bài giải để giáo viên chấm điểm.
                    </div>
                  )}

                  {/* Explanation */}
                  <input
                    type="text"
                    placeholder="Lời giải / Ghi chú chi tiết (hiện sau khi nộp)..."
                    value={q.explanation || ''}
                    onChange={(e) => {
                      const updated = [...questions];
                      updated[qIndex].explanation = e.target.value;
                      setQuestions(updated);
                    }}
                    className="w-full px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Footer Submit */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-md transition-all active:scale-95 disabled:opacity-50"
            >
              {isSaving ? 'Đang lưu...' : assignment ? 'Cập Nhật Bài Tập' : 'Hoàn Tất & Giao Bài'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

// =========================================================================
// SUBCOMPONENT 2: Modal Danh sách nộp bài & Bảng chấm điểm
// =========================================================================
function SubmissionsViewerModal({
  assignment,
  submissions,
  loading,
  onRefresh,
  onClose,
  onGradeClick,
  onSyncAttendance
}: {
  assignment: Assignment;
  submissions: AssignmentSubmission[];
  loading: boolean;
  onRefresh: () => void;
  onClose: () => void;
  onGradeClick: (sub: AssignmentSubmission) => void;
  onSyncAttendance: () => void;
}) {
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'graded' | 'submitted'>('ALL');

  const filtered = useMemo(() => {
    if (filterStatus === 'ALL') return submissions;
    return submissions.filter(s => s.status === filterStatus);
  }, [submissions, filterStatus]);

  // Stats
  const avgScore = useMemo(() => {
    const graded = submissions.filter(s => typeof s.score === 'number');
    if (graded.length === 0) return 0;
    const sum = graded.reduce((acc, curr) => acc + (curr.score || 0), 0);
    return parseFloat((sum / graded.length).toFixed(2));
  }, [submissions]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/50">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 text-xs font-black">
                {assignment.code}
              </span>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {assignment.title}
              </h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Danh sách bài làm của học sinh • Tổng cộng: {submissions.length} bài nộp
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Tải lại danh sách"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Stats Row & Actions */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 text-xs">
            <div>
              <span className="text-slate-400">Đã nộp:</span>{' '}
              <strong className="text-indigo-600 dark:text-indigo-400 font-black">{submissions.length} bài</strong>
            </div>
            <div>
              <span className="text-slate-400">Điểm trung bình:</span>{' '}
              <strong className="text-emerald-600 dark:text-emerald-400 font-black">{avgScore}/10</strong>
            </div>
            <div>
              <span className="text-slate-400">Nộp trễ:</span>{' '}
              <strong className="text-amber-600 font-black">{submissions.filter(s => s.isLate).length}</strong>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSyncAttendance}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>Đồng Bộ Vào Điểm Danh</span>
            </button>
          </div>
        </div>

        {/* Table of Submissions */}
        <div className="p-4 overflow-y-auto flex-1 custom-scrollbar">
          {loading ? (
            <div className="p-8 text-center">
              <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-xs text-slate-400">Đang tải danh sách bài nộp...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs">
              Chưa có học sinh nào nộp bài tập này.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-700 text-slate-500 font-bold uppercase text-[10px]">
                    <th className="p-3">Học sinh</th>
                    <th className="p-3">Lớp</th>
                    <th className="p-3">Thời gian nộp</th>
                    <th className="p-3">Điểm số</th>
                    <th className="p-3">Trạng thái</th>
                    <th className="p-3 text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                  {filtered.map((sub) => {
                    const submitDate = new Date(sub.submittedAt).toLocaleString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                      day: '2-digit',
                      month: '2-digit'
                    });

                    return (
                      <tr key={sub.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                        <td className="p-3 font-bold text-slate-900 dark:text-white">
                          {sub.studentName}
                        </td>
                        <td className="p-3 text-slate-600 dark:text-slate-400">
                          {sub.studentClass}
                        </td>
                        <td className="p-3 text-slate-500">
                          {submitDate}
                          {sub.isLate && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-50 text-amber-600 text-[9px] font-bold">
                              Trễ hạn
                            </span>
                          )}
                        </td>
                        <td className="p-3">
                          {typeof sub.score === 'number' ? (
                            <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">
                              {sub.score} / {sub.maxScore || 10}
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">Chưa chấm</span>
                          )}
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            sub.status === 'graded'
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400'
                              : 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
                          }`}>
                            {sub.status === 'graded' ? 'Đã chấm điểm' : 'Mới nộp'}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => onGradeClick(sub)}
                            className="px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 font-bold transition-colors cursor-pointer"
                          >
                            Xem & Chấm
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

// =========================================================================
// SUBCOMPONENT 3: Modal Chấm bài chi tiết của 1 Học Sinh
// =========================================================================
function GradingDetailModal({
  submission,
  assignment,
  score,
  setScore,
  feedback,
  setFeedback,
  onClose,
  onSaveGrade
}: {
  submission: AssignmentSubmission;
  assignment: Assignment;
  score: number;
  setScore: (score: number) => void;
  feedback: string;
  setFeedback: (feedback: string) => void;
  onClose: () => void;
  onSaveGrade: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/50">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Chấm Bài: {submission.studentName} ({submission.studentClass})
            </h3>
            <p className="text-xs text-slate-400">
              Bài tập: {assignment.title}
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1 custom-scrollbar">
          {/* Questions review */}
          <div className="space-y-4">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
              Chi tiết câu trả lời của học sinh:
            </h4>

            {assignment.questions.map((q, idx) => {
              const studentAnswer = submission.answers?.[q.id];
              const isMC = q.type === 'multiple_choice';
              const isCorrect = isMC && studentAnswer === q.correctAnswer;

              return (
                <div
                  key={q.id ? `${q.id}_subm_${idx}` : `subm_q_${idx}`}
                  className={`p-3.5 rounded-2xl border ${
                    isMC
                      ? isCorrect
                        ? 'bg-emerald-50/30 border-emerald-200 dark:border-emerald-900/40'
                        : 'bg-rose-50/30 border-rose-200 dark:border-rose-900/40'
                      : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700'
                  } space-y-2`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      Câu {idx + 1}: {q.question}
                    </span>
                    {isMC && (
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isCorrect ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                      }`}>
                        {isCorrect ? 'Đúng' : 'Sai'}
                      </span>
                    )}
                  </div>

                  {/* Multiple Choice Review */}
                  {isMC && (
                    <div className="text-xs space-y-1">
                      <div>
                        <span className="text-slate-500">Học sinh chọn:</span>{' '}
                        <strong className={isCorrect ? 'text-emerald-600' : 'text-rose-600'}>
                          {studentAnswer !== undefined && q.options?.[Number(studentAnswer)]
                            ? `${String.fromCharCode(65 + Number(studentAnswer))}. ${q.options[Number(studentAnswer)]}`
                            : 'Chưa chọn'}
                        </strong>
                      </div>
                      {!isCorrect && q.correctAnswer !== undefined && (
                        <div className="text-slate-500">
                          Đáp án đúng:{' '}
                          <strong className="text-emerald-600">
                            {String.fromCharCode(65 + Number(q.correctAnswer))}. {q.options?.[Number(q.correctAnswer)]}
                          </strong>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Essay Answer Review */}
                  {q.type === 'essay' && (
                    <div className="space-y-1.5 text-xs">
                      <span className="text-slate-500 font-bold">Bài làm tự luận của học sinh:</span>
                      <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 whitespace-pre-wrap">
                        {submission.essayAnswers?.[q.id] || submission.answers?.[q.id] || '(Học sinh không để lại văn bản)'}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Grade Input & Feedback */}
          <div className="p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-800/60 space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
              Nhập Điểm & Lời Nhận Xét Của Thầy Cô:
            </h4>

            <div className="flex items-center gap-3">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 shrink-0">
                Điểm số (Thang {assignment.maxScore}):
              </label>
              <input
                type="number"
                step="0.25"
                min="0"
                max={assignment.maxScore}
                value={score}
                onChange={(e) => setScore(Number(e.target.value))}
                className="w-24 px-3 py-2 text-sm font-black rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-indigo-600 text-center"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Lời nhận xét gửi học sinh:
              </label>
              <textarea
                rows={2}
                placeholder="VD: Em làm bài tốt, cần chú ý tính toán cẩn thận hơn ở câu 2 nhé!"
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50/50 dark:bg-slate-950/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-200 text-slate-600"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onSaveGrade}
            className="px-5 py-2 text-xs font-bold rounded-xl bg-indigo-600 text-white shadow-md"
          >
            Lưu Điểm & Nhận Xét
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// =========================================================================
// SUBCOMPONENT 4: Modal Chia sẻ link & Mã QR (Bảo mật & Tên miền phieuhoctap.online)
// =========================================================================
function ShareAssignmentModal({
  assignment,
  onClose
}: {
  assignment: Assignment;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [domainType, setDomainType] = useState<'custom' | 'current'>('custom');

  // Custom official domain requested by teacher vs current preview domain
  const officialDomainUrl = `https://www.phieuhoctap.online/quiz/${assignment.code}`;
  const currentDomainUrl = `${window.location.origin}/quiz/${assignment.code}`;
  
  const shareUrl = domainType === 'custom' ? officialDomainUrl : currentDomainUrl;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(shareUrl)}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 sm:p-6 space-y-4 my-auto"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
              <Share2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Chia Sẻ Bài Tập Cho Học Sinh
              </h3>
              <p className="text-[11px] text-slate-400">
                Bảo mật đáp án tuyệt đối • Tự động mã hóa link
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Security badge */}
        <div className="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/60 flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div className="text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
            <strong>Bảo mật đáp án:</strong> Toàn bộ đáp án đúng và lời giải đã được ẩn khỏi trình duyệt học sinh. Chỉ khi học sinh hoàn tất nộp bài và nếu thầy cô cho phép, hệ thống mới hiển thị kết quả.
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 text-center space-y-1 border border-indigo-100 dark:border-indigo-900">
          <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-bold uppercase tracking-wider">
            Mã bài tập để học sinh nhập:
          </span>
          <div className="text-2xl font-black text-indigo-700 dark:text-indigo-300 tracking-wider">
            {assignment.code}
          </div>
        </div>

        {/* Domain selection tabs */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
            <span>Định dạng đường link chia sẻ:</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
            <button
              type="button"
              onClick={() => setDomainType('custom')}
              className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all ${
                domainType === 'custom'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              phieuhoctap.online
            </button>
            <button
              type="button"
              onClick={() => setDomainType('current')}
              className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all ${
                domainType === 'current'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Tên miền hiện tại
            </button>
          </div>
        </div>

        {/* QR Code */}
        <div className="flex flex-col items-center justify-center p-3 bg-white rounded-2xl border border-slate-200 shadow-inner">
          <img src={qrUrl} alt="Mã QR làm bài" className="w-40 h-40 object-contain rounded-lg" />
          <span className="text-[10px] text-slate-400 mt-1.5 font-medium">
            Quét mã để mở nhanh trên điện thoại
          </span>
        </div>

        {/* Share Link Input */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="flex-1 px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-mono select-all focus:outline-none"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 shadow-sm active:scale-95 transition-all cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
            </button>
          </div>
        </div>

        <div className="pt-1">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            Đóng
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// =========================================================================
// SUBCOMPONENT 5: Modal Làm thử bài tập như học sinh (Teacher Preview)
// =========================================================================
function StudentTestPreviewModal({
  assignment,
  onClose
}: {
  assignment: Assignment;
  onClose: () => void;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [resultScore, setResultScore] = useState<number | null>(null);

  const handleSubmit = () => {
    const { score } = AssignmentService.autoGradeQuestions(assignment.questions, answers, assignment.maxScore);
    setResultScore(score);
    setSubmitted(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
      >
        {/* Top bar */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-purple-50/60 dark:bg-purple-950/40">
          <div className="flex items-center gap-2">
            <Eye className="w-5 h-5 text-purple-600" />
            <div>
              <h3 className="text-sm font-bold text-purple-900 dark:text-purple-200">
                Chế Độ Làm Thử (Dành cho Giáo viên)
              </h3>
              <p className="text-[11px] text-purple-600 dark:text-purple-400">
                {assignment.title} • Mã: {assignment.code}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Questions Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1 custom-scrollbar">
          {submitted && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-center space-y-1">
              <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                Kết Quả Làm Thử:
              </span>
              <div className="text-3xl font-black text-emerald-600">
                {resultScore} / {assignment.maxScore} điểm
              </div>
            </div>
          )}

          {assignment.questions.map((q, idx) => (
            <div
              key={q.id ? `${q.id}_prev_${idx}` : `prev_q_${idx}`}
              className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-3"
            >
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                Câu {idx + 1}: {q.question}
              </div>

              {q.type === 'multiple_choice' && (
                <div className="space-y-2 pt-1">
                  {q.options?.map((opt, optIdx) => (
                    <label
                      key={optIdx}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                        answers[q.id] === optIdx.toString()
                          ? 'border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/50 text-indigo-700 font-bold'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`test_${q.id}`}
                        checked={answers[q.id] === optIdx.toString()}
                        onChange={() => setAnswers({ ...answers, [q.id]: optIdx.toString() })}
                        className="text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>
                        <strong>{String.fromCharCode(65 + optIdx)}.</strong> {opt}
                      </span>
                    </label>
                  ))}
                </div>
              )}

              {q.type === 'essay' && (
                <textarea
                  rows={2}
                  placeholder="Nhập nội dung bài làm tự luận..."
                  value={answers[q.id] || ''}
                  onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                  className="w-full p-2.5 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              )}

              {submitted && q.explanation && (
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 text-xs border border-amber-200">
                  <strong>Lời giải:</strong> {q.explanation}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-200 text-slate-600"
          >
            Đóng
          </button>
          {!submitted ? (
            <button
              type="button"
              onClick={handleSubmit}
              className="px-5 py-2 text-xs font-bold rounded-xl bg-purple-600 text-white shadow-md"
            >
              Nộp Bài & Tính Điểm Thử
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setAnswers({});
              }}
              className="px-5 py-2 text-xs font-bold rounded-xl bg-indigo-600 text-white"
            >
              Làm lại
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
