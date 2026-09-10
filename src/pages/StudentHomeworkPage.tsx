import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  Award,
  Send,
  ArrowLeft,
  BookOpen,
  User,
  Hash,
  Sparkles,
  HelpCircle,
  RotateCcw,
  Check,
  X,
  ChevronRight,
  GraduationCap,
  Headphones,
  Image,
  Camera,
  Trash2,
  UploadCloud,
  CheckSquare,
  Volume2
} from 'lucide-react';
import { Assignment, AssignmentQuestion, AssignmentSubmission } from '../types/assignment';
import { AssignmentService } from '../services/assignmentService';
import { db } from '../store';
import { doc, getDoc } from 'firebase/firestore';
import { apiFetch } from '../utils/apiClient';
import ThemeSeasonSwitcher from '../components/ThemeSeasonSwitcher';

export default function StudentHomeworkPage() {
  const { code: paramCode } = useParams<{ code?: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  // Extract code from param, search params, or hash
  const extractCode = () => {
    if (paramCode) return paramCode.trim().toUpperCase();
    const search = new URLSearchParams(location.search);
    const fromSearch = search.get('code') || search.get('bt') || '';
    if (fromSearch) return fromSearch.trim().toUpperCase();
    return '';
  };

  const [inputCode, setInputCode] = useState(extractCode());
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [redirectingToExamCode, setRedirectingToExamCode] = useState<string | null>(null);

  // Student info
  const [studentName, setStudentName] = useState(() => {
    return localStorage.getItem('phieuhoctap_student_name') || '';
  });
  const [studentClass, setStudentClass] = useState(() => {
    return localStorage.getItem('phieuhoctap_student_class') || '';
  });
  const [hasStarted, setHasStarted] = useState(false);

  // Answering state
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [subAnswers, setSubAnswers] = useState<Record<string, Record<string, boolean>>>({});
  const [essayAnswers, setEssayAnswers] = useState<Record<string, string>>({});
  const [attachedImages, setAttachedImages] = useState<string[]>([]);
  const [audioSpeed, setAudioSpeed] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<{
    submission: AssignmentSubmission;
    gradeDetails?: Record<string, boolean>;
  } | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const base64 = evt.target?.result as string;
        if (base64) {
          setAttachedImages((prev) => [...prev, base64]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleRemoveImage = (imgIdx: number) => {
    setAttachedImages((prev) => prev.filter((_, i) => i !== imgIdx));
  };

  // Load assignment by code (with smart fallback to Online Exam rooms)
  const fetchAssignment = async (codeToFetch: string) => {
    if (!codeToFetch.trim()) return;
    setLoading(true);
    setLoadError(null);
    setRedirectingToExamCode(null);
    const cleanUpper = codeToFetch.trim().toUpperCase();

    try {
      // 🔒 BẢO MẬT ĐÁP ÁN: Lấy bài tập với stripAnswers = true để loại bỏ hoàn toàn correctAnswer & explanation khỏi dữ liệu tải về máy học sinh
      const found = await AssignmentService.getAssignmentByCode(cleanUpper, true);
      if (found) {
        setAssignment(found);
        return;
      }

      // 🔍 PHÁT HIỆN THÔNG MINH: Nếu không phải bài tập, kiểm tra xem có phải Phòng Thi Trực Tuyến không
      // 1. Kiểm tra Firestore Cloud Database (bộ nhớ mây an toàn dùng chung)
      try {
        let snap = await getDoc(doc(db, "user_data", `exam_${cleanUpper}`)).catch(() => null);
        if (!snap || !snap.exists()) {
          snap = await getDoc(doc(db, "user_data", `online_exam_${cleanUpper}`)).catch(() => null);
        }
        if (!snap || !snap.exists()) {
          snap = await getDoc(doc(db, "online_exams", cleanUpper)).catch(() => null);
        }
        if (!snap || !snap.exists()) {
          snap = await getDoc(doc(db, "online_classes", cleanUpper)).catch(() => null);
        }
        if (snap && snap.exists()) {
          setRedirectingToExamCode(cleanUpper);
          setTimeout(() => {
            navigate(`/quiz/${encodeURIComponent(cleanUpper)}`);
          }, 600);
          return;
        }
      } catch (fsErr) {}

      // 2. Kiểm tra qua Máy chủ API Backend
      try {
        const examRes = await apiFetch(`/api/online-exam/get-student-payload/${encodeURIComponent(cleanUpper)}`);
        if (examRes.ok) {
          const examData = await examRes.json();
          if (examData && (examData.status === "ok" || examData.questions)) {
            setRedirectingToExamCode(cleanUpper);
            setTimeout(() => {
              navigate(`/quiz/${encodeURIComponent(cleanUpper)}`);
            }, 600);
            return;
          }
        }
      } catch (err) {}

      // 3. Kiểm tra thêm bản sao lưu offline trong localStorage
      try {
        const localExam = localStorage.getItem(`online_exam_${cleanUpper}`);
        if (localExam) {
          setRedirectingToExamCode(cleanUpper);
          setTimeout(() => {
            navigate(`/quiz/${encodeURIComponent(cleanUpper)}`);
          }, 600);
          return;
        }
      } catch (err) {}

      setLoadError(`Không tìm thấy bài tập hoặc phòng thi nào với mã "${codeToFetch}". Vui lòng kiểm tra lại.`);
    } catch (e) {
      setLoadError('Không thể tải dữ liệu bài tập. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const code = extractCode();
    if (code) {
      setInputCode(code);
      fetchAssignment(code);
    }
  }, [paramCode, location.search]);

  // Start Assignment
  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !studentClass.trim()) {
      alert('Vui lòng nhập đầy đủ Họ và tên cùng Lớp học!');
      return;
    }
    localStorage.setItem('phieuhoctap_student_name', studentName.trim());
    localStorage.setItem('phieuhoctap_student_class', studentClass.trim());
    setHasStarted(true);
  };

  // Submit Assignment
  const handleSubmitAssignment = async () => {
    if (!assignment) return;

    // Check unanswered questions
    const totalQ = assignment.questions?.length || 0;
    const answeredCount = Object.keys(answers).length + Object.keys(essayAnswers).length;
    
    if (answeredCount < totalQ) {
      const confirmSubmit = window.confirm(`Bạn mới hoàn thành ${answeredCount}/${totalQ} câu hỏi. Bạn có chắc chắn muốn nộp bài ngay bây giờ?`);
      if (!confirmSubmit) return;
    } else {
      const confirmSubmit = window.confirm('Bạn có chắc chắn muốn nộp bài tập này không?');
      if (!confirmSubmit) return;
    }

    setIsSubmitting(true);
    try {
      // 🔒 BẢO MẬT ĐÁP ÁN: Nộp bài và chấm điểm an toàn, chỉ trả về đáp án và lời giải sau khi đã nộp nếu giáo viên bật tùy chọn "Hiển thị đáp án sau khi nộp"
      const result = await AssignmentService.submitAndGradeAssignment(assignment.code, {
        studentName: studentName.trim(),
        studentClass: studentClass.trim(),
        answers,
        subAnswers,
        essayAnswers,
        attachedImages
      });

      if (result.fullAssignmentWithSolutions) {
        setAssignment(result.fullAssignmentWithSolutions);
      }

      setSubmittedResult({
        submission: result.submission,
        gradeDetails: result.gradeDetails
      });
    } catch (err) {
      console.error('Error submitting homework:', err);
      alert('Đã xảy ra lỗi khi nộp bài. Vui lòng thử lại!');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white pb-20 selection:bg-indigo-500 selection:text-white">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-sm shadow-sm">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-sm font-black text-slate-900 dark:text-white tracking-tight">
                Phiếu Học Tập • Cổng Làm Bài Trực Tuyến
              </h1>
              <p className="text-[10px] text-slate-400 font-medium">
                Hệ thống nộp & chấm bài tập thông minh
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeSeasonSwitcher />
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-3xl mx-auto px-4 py-6 sm:py-8">
        {/* STEP 1: Enter Code & Student Information */}
        {!assignment ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xl p-6 sm:p-8 space-y-6">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-2">
                <FileText className="w-7 h-7" />
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                Nhập Mã Bài Tập
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                Nhập mã do thầy cô cung cấp (VD: <span className="font-mono font-bold text-indigo-600">BT-9A1-8492</span>) để bắt đầu làm bài.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                fetchAssignment(inputCode);
              }}
              className="space-y-4 max-w-md mx-auto"
            >
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Mã bài tập:
                </label>
                <div className="relative">
                  <Hash className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    placeholder="VD: BT-9A1-4921"
                    value={inputCode}
                    onChange={(e) => setInputCode(e.target.value.toUpperCase())}
                    className="w-full pl-10 pr-4 py-3 text-sm font-mono font-bold rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {redirectingToExamCode && (
                <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 space-y-3 text-center animate-in fade-in duration-300">
                  <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center mx-auto animate-bounce">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-indigo-900 dark:text-indigo-200">
                      🎉 Đã tìm thấy Phòng Thi Trực Tuyến: <span className="font-mono text-amber-500">{redirectingToExamCode}</span>
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Đây là mã phòng thi trực tuyến của Giáo viên. Đang tự động chuyển hướng bạn...
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/thi/${encodeURIComponent(redirectingToExamCode)}`)}
                    className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-md shadow-indigo-600/20 cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>Vào Phòng Thi Trực Tuyến Ngay</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {loadError && !redirectingToExamCode && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{loadError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !inputCode.trim()}
                className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md shadow-indigo-600/20 active:scale-98 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Tìm Bài Tập</span>
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        ) : !hasStarted ? (
          /* STEP 2: Confirm Student Info before starting */
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xl p-6 sm:p-8 space-y-6">
            <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 space-y-2">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-lg bg-indigo-600 text-white text-[11px] font-black font-mono">
                  {assignment.code}
                </span>
                <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  Môn: {assignment.subject}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                {assignment.title}
              </h2>
              <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
                <span>Giáo viên: <strong>{assignment.teacherName}</strong></span>
                <span>•</span>
                <span>{assignment.questions?.length || 0} câu hỏi</span>
                <span>•</span>
                <span>Thang {assignment.maxScore}đ</span>
              </div>
            </div>

            {assignment.description && (
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 text-xs text-slate-600 dark:text-slate-300">
                <strong className="text-slate-800 dark:text-slate-200">Dặn dò của thầy cô:</strong> {assignment.description}
              </div>
            )}

            <form onSubmit={handleStart} className="space-y-4 max-w-md mx-auto pt-2">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Họ và tên học sinh <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    placeholder="VD: Nguyễn Văn An"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Lớp học <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <GraduationCap className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    placeholder="VD: 9A1"
                    value={studentClass}
                    onChange={(e) => setStudentClass(e.target.value.toUpperCase())}
                    className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md shadow-indigo-600/20 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                <span>Bắt Đầu Làm Bài</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        ) : !submittedResult ? (
          /* STEP 3: Active Homework Answering Form */
          <div className="space-y-6">
            {/* Header info bar */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 sticky top-16 z-30">
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  {assignment.title}
                </h2>
                <div className="text-xs text-slate-500 font-medium mt-0.5">
                  Học sinh: <strong className="text-indigo-600">{studentName}</strong> • Lớp: <strong className="text-indigo-600">{studentClass}</strong>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500">
                  Đã làm: {Object.keys(answers).length + Object.keys(essayAnswers).length}/{assignment.questions.length}
                </span>
                <button
                  type="button"
                  onClick={handleSubmitAssignment}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Nộp Bài</span>
                </button>
              </div>
            </div>

            {/* Audio Listening Player if assignment has audio */}
            {assignment.audioUrl && (
              <div className="bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 dark:from-indigo-950/40 dark:via-purple-950/40 dark:to-pink-950/40 rounded-3xl p-4 sm:p-5 border border-indigo-200/80 dark:border-indigo-800/80 shadow-sm space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
                      <Headphones className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                        {assignment.audioTitle || 'Tệp Nghe Của Bài Tập (Audio)'}
                      </h4>
                      <p className="text-[11px] text-slate-500 font-medium">
                        Lắng nghe kỹ đoạn âm thanh dưới đây để trả lời các câu hỏi
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 self-end sm:self-auto">
                    <span className="text-[10px] font-bold text-slate-400">Tốc độ:</span>
                    {[0.8, 1, 1.25, 1.5].map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => {
                          setAudioSpeed(spd);
                          if (audioRef.current) audioRef.current.playbackRate = spd;
                        }}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                          audioSpeed === spd
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'bg-white/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-white'
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                </div>

                <audio
                  ref={audioRef}
                  controls
                  src={assignment.audioUrl}
                  className="w-full h-10 rounded-xl"
                  controlsList="nodownload"
                />
              </div>
            )}

            {/* Questions List */}
            <div className="space-y-4">
              {assignment.questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-2.5 flex-1">
                      <span className="w-7 h-7 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-black text-xs shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                            {q.type === 'multiple_choice'
                              ? 'Trắc nghiệm (4 lựa chọn)'
                              : q.type === 'true_false'
                              ? 'Trắc nghiệm Đúng / Sai'
                              : q.type === 'short_answer'
                              ? 'Trả lời ngắn'
                              : 'Tự luận'}
                          </span>
                          {q.points && (
                            <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                              ({q.points}đ)
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-relaxed whitespace-pre-wrap">
                          {q.question}
                        </h3>
                      </div>
                    </div>
                  </div>

                  {/* 1. Multiple Choice Options */}
                  {q.type === 'multiple_choice' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 pl-9">
                      {q.options?.map((opt, optIdx) => {
                        const isSelected = answers[q.id] === optIdx.toString();
                        return (
                          <button
                            type="button"
                            key={optIdx}
                            onClick={() => setAnswers({ ...answers, [q.id]: optIdx.toString() })}
                            className={`p-3 rounded-xl border text-left text-xs font-medium transition-all flex items-center gap-2.5 cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-50/80 dark:bg-indigo-950/60 border-indigo-600 text-indigo-900 dark:text-indigo-100 font-bold shadow-xs'
                                : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                              isSelected
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                            }`}>
                              {String.fromCharCode(65 + optIdx)}
                            </span>
                            <span className="flex-1">{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* 2. True / False Sub-Questions (GDPT 2025 standard) */}
                  {q.type === 'true_false' && (
                    <div className="space-y-2 pt-1 pl-9">
                      <div className="text-[11px] font-bold text-slate-500">
                        Chọn Đúng (Đ) hoặc Sai (S) cho từng ý dưới đây:
                      </div>
                      <div className="space-y-2">
                        {(q.subQuestions || [
                          { id: 'sub_a', label: 'a', text: 'Mệnh đề a', correctAnswer: true },
                          { id: 'sub_b', label: 'b', text: 'Mệnh đề b', correctAnswer: false },
                          { id: 'sub_c', label: 'c', text: 'Mệnh đề c', correctAnswer: true },
                          { id: 'sub_d', label: 'd', text: 'Mệnh đề d', correctAnswer: false }
                        ]).map((sub) => {
                          const currentSubAns = subAnswers[q.id]?.[sub.id];
                          return (
                            <div
                              key={sub.id}
                              className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                            >
                              <div className="flex items-start gap-2 flex-1">
                                <span className="font-bold text-indigo-600 text-xs shrink-0 mt-0.5">
                                  {sub.label || '•'})
                                </span>
                                <span className="text-xs text-slate-800 dark:text-slate-200 font-medium">
                                  {sub.text}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSubAnswers((prev) => ({
                                      ...prev,
                                      [q.id]: {
                                        ...(prev[q.id] || {}),
                                        [sub.id]: true
                                      }
                                    }));
                                  }}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                                    currentSubAns === true
                                      ? 'bg-emerald-600 text-white shadow-xs'
                                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 hover:text-emerald-700'
                                  }`}
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Đúng</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setSubAnswers((prev) => ({
                                      ...prev,
                                      [q.id]: {
                                        ...(prev[q.id] || {}),
                                        [sub.id]: false
                                      }
                                    }));
                                  }}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                                    currentSubAns === false
                                      ? 'bg-rose-600 text-white shadow-xs'
                                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-rose-50 hover:text-rose-700'
                                  }`}
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Sai</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 3. Short Answer */}
                  {q.type === 'short_answer' && (
                    <div className="pl-9 pt-1 space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-500">
                        Nhập câu trả lời ngắn (VD: con số, kết quả, hoặc từ khóa):
                      </label>
                      <input
                        type="text"
                        placeholder="Điền kết quả của em vào đây..."
                        value={answers[q.id] || ''}
                        onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                        className="w-full sm:max-w-md px-3 py-2 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-bold focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  )}

                  {/* 4. Essay Input */}
                  {q.type === 'essay' && (
                    <div className="pl-9 pt-1">
                      <textarea
                        rows={3}
                        placeholder="Nhập câu trả lời hoặc lời giải tự luận của em vào đây..."
                        value={essayAnswers[q.id] || ''}
                        onChange={(e) => setEssayAnswers({ ...essayAnswers, [q.id]: e.target.value })}
                        className="w-full p-3 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Attached Homework Images (for handwritten papers / Azota style) */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                    <Camera className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                      Đính Kèm Ảnh Bài Làm / Giấy Thi Viết Tay (Tùy Chọn)
                    </h4>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Chụp ảnh hoặc chọn ảnh bài giải từ máy để thầy cô và hệ thống AI chấm trực tiếp
                    </p>
                  </div>
                </div>

                <div>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
                  >
                    <UploadCloud className="w-4 h-4" />
                    <span>Thêm Ảnh Bài Làm</span>
                  </button>
                </div>
              </div>

              {attachedImages.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  {attachedImages.map((img, imgIdx) => (
                    <div key={imgIdx} className="relative group rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 aspect-3/2">
                      <img
                        src={img}
                        alt={`Ảnh bài làm ${imgIdx + 1}`}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(imgIdx)}
                        className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-rose-600 text-white opacity-90 hover:opacity-100 shadow-md cursor-pointer transition-opacity"
                        title="Xóa ảnh này"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/60 text-white text-[9px] font-bold">
                        Ảnh {imgIdx + 1}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  onClick={() => imageInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center cursor-pointer hover:border-teal-500/50 transition-colors"
                >
                  <p className="text-xs text-slate-400 font-medium">
                    Chưa có ảnh nào được đính kèm. Bấm vào đây để chụp ảnh giấy làm bài của em.
                  </p>
                </div>
              )}
            </div>

            {/* Bottom Submit Action */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 text-center space-y-3">
              <p className="text-xs text-slate-500">
                Hãy kiểm tra kỹ các câu trả lời và ảnh bài nộp trước khi bấm nộp bài.
              </p>
              <button
                type="button"
                onClick={handleSubmitAssignment}
                disabled={isSubmitting}
                className="px-8 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm shadow-lg shadow-indigo-600/30 active:scale-98 transition-all inline-flex items-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Nộp Bài Tập Ngay</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          /* STEP 4: Results & Score View */
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xl p-6 sm:p-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                  Nộp Bài Tập Thành Công!
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Bài làm của em <strong>{studentName}</strong> (Lớp {studentClass}) đã được gửi đến thầy cô.
                </p>
              </div>

              {/* Score Display if Auto-Graded */}
              {typeof submittedResult.submission.score === 'number' && (
                <div className="p-5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 max-w-xs mx-auto space-y-1">
                  <div className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                    Điểm số bài tập:
                  </div>
                  <div className="text-4xl font-black text-emerald-600">
                    {submittedResult.submission.score} / {assignment.maxScore}
                  </div>
                </div>
              )}

              {/* Teacher Feedback if already graded */}
              {submittedResult.submission.teacherFeedback && (
                <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 max-w-md mx-auto text-left space-y-1">
                  <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    Nhận xét của thầy cô:
                  </span>
                  <p className="text-xs text-slate-700 dark:text-slate-200">
                    {submittedResult.submission.teacherFeedback}
                  </p>
                </div>
              )}

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedResult(null);
                    setHasStarted(false);
                    setAnswers({});
                    setSubAnswers({});
                    setEssayAnswers({});
                    setAttachedImages([]);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-200 transition-colors"
                >
                  Làm bài tập khác
                </button>
              </div>
            </div>

            {/* Detailed Answer Review if allowed by teacher */}
            {assignment.showSolutionAfterSubmit && (
              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4">
                <h3 className="text-sm font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Xem Lại Lời Giải Chi Tiết:
                </h3>

                <div className="space-y-3">
                  {assignment.questions.map((q, idx) => {
                    const studentAns = answers[q.id];
                    const isMC = q.type === 'multiple_choice';
                    const isTF = q.type === 'true_false';
                    const isSA = q.type === 'short_answer';
                    const isCorrectMC = isMC && studentAns === q.correctAnswer;

                    return (
                      <div
                        key={q.id}
                        className="p-4 rounded-2xl border bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 space-y-2.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-900 dark:text-white">
                            Câu {idx + 1}: {q.question}
                          </span>
                          {isMC && (
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              isCorrectMC ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                            }`}>
                              {isCorrectMC ? 'Đúng' : 'Sai'}
                            </span>
                          )}
                        </div>

                        {/* Multiple Choice Solution */}
                        {isMC && (
                          <div className="text-xs space-y-1">
                            <div>
                              <span className="text-slate-500">Em đã chọn:</span>{' '}
                              <strong className={isCorrectMC ? 'text-emerald-600' : 'text-rose-600'}>
                                {studentAns !== undefined && q.options?.[Number(studentAns)]
                                  ? `${String.fromCharCode(65 + Number(studentAns))}. ${q.options[Number(studentAns)]}`
                                  : 'Chưa chọn'}
                              </strong>
                            </div>
                            {!isCorrectMC && q.correctAnswer !== undefined && (
                              <div className="text-slate-500">
                                Đáp án đúng:{' '}
                                <strong className="text-emerald-600">
                                  {String.fromCharCode(65 + Number(q.correctAnswer))}. {q.options?.[Number(q.correctAnswer)]}
                                </strong>
                              </div>
                            )}
                          </div>
                        )}

                        {/* True / False Solution */}
                        {isTF && (
                          <div className="space-y-1.5 text-xs">
                            <span className="text-slate-500 font-bold">Kết quả từng ý mệnh đề:</span>
                            <div className="space-y-1">
                              {q.subQuestions?.map((sub) => {
                                const stAns = subAnswers[q.id]?.[sub.id];
                                const isItemCorrect = stAns !== undefined && stAns === sub.correctAnswer;
                                return (
                                  <div key={sub.id} className="flex items-center justify-between p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                                    <span className="text-slate-700 dark:text-slate-300">
                                      <strong>{sub.label || '•'})</strong> {sub.text}
                                    </span>
                                    <div className="flex items-center gap-2 shrink-0 text-[11px]">
                                      <span>Em chọn: <strong className={isItemCorrect ? 'text-emerald-600' : 'text-rose-600'}>{stAns === true ? 'Đ' : stAns === false ? 'S' : '-'}</strong></span>
                                      <span>Đáp án: <strong className="text-emerald-600">{sub.correctAnswer ? 'Đ' : 'S'}</strong></span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Short Answer Solution */}
                        {isSA && (
                          <div className="text-xs space-y-1">
                            <div>
                              <span className="text-slate-500">Câu trả lời của em:</span>{' '}
                              <strong className="text-slate-900 dark:text-white">
                                {answers[q.id] || '(Chưa nhập)'}
                              </strong>
                            </div>
                            {q.correctAnswer && (
                              <div>
                                <span className="text-slate-500">Đáp án chuẩn:</span>{' '}
                                <strong className="text-emerald-600">
                                  {q.correctAnswer}
                                </strong>
                              </div>
                            )}
                          </div>
                        )}

                        {q.explanation && (
                          <div className="p-2.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 text-xs border border-amber-200/60">
                            <strong>Lời giải:</strong> {q.explanation}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
