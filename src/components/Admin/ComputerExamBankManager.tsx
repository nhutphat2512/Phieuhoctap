import React, { useState, useEffect } from "react";
import {
  Monitor,
  Plus,
  Trash2,
  Eye,
  Clock,
  FileText,
  Volume2,
  Sparkles,
  RefreshCw,
  Search,
  ExternalLink,
  Users,
  Check,
  ChevronRight,
  BookOpen,
  Send,
  Layers,
  ShieldCheck,
  Smartphone
} from "lucide-react";
import { ComputerExam, ComputerExamQuestion, ComputerExamSubject, ComputerExamSubmission } from "../../types/computerExam";
import { ComputerExamBankService } from "../../services/computerExamBank";
import { showAppleNotification } from "../Common/AppleNotification";

export default function ComputerExamBankManager() {
  const [exams, setExams] = useState<ComputerExam[]>([]);
  const [submissions, setSubmissions] = useState<ComputerExamSubmission[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<"exams" | "submissions" | "create">("exams");
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>("Tất cả");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Create/Edit form state
  const [newExamTitle, setNewExamTitle] = useState("");
  const [newExamSubject, setNewExamSubject] = useState<ComputerExamSubject>("Toán Học");
  const [newExamCode, setNewExamCode] = useState("101");
  const [newExamDuration, setNewExamDuration] = useState<number>(90);
  const [newExamHasListening, setNewExamHasListening] = useState<boolean>(false);
  const [newExamListeningScript, setNewExamListeningScript] = useState<string>("");
  const [newExamRawQuestionsText, setNewExamRawQuestionsText] = useState<string>("");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const examList = await ComputerExamBankService.getExams();
      setExams(examList);
      const subList = await ComputerExamBankService.getSubmissions();
      setSubmissions(subList);
    } catch (e) {
      console.error(e);
      showAppleNotification({
        title: "Lỗi Tải Dữ Liệu",
        message: "Không thể tải danh sách đề thi từ máy chủ.",
        type: "error"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleTogglePublish = async (exam: ComputerExam) => {
    const updated = { ...exam, published: !exam.published };
    await ComputerExamBankService.saveExam(updated);
    setExams(prev => prev.map(e => (e.id === exam.id ? updated : e)));
    showAppleNotification({
      title: "Trạng Thái Đề Thi",
      message: updated.published
        ? `Đã xuất bản mã đề ${exam.examCode} cho học sinh làm bài!`
        : `Đã tạm ẩn mã đề ${exam.examCode} khỏi danh sách thi.`,
      type: updated.published ? "success" : "info"
    });
  };

  const handleDeleteExam = async (examId: string) => {
    const target = exams.find(e => e.id === examId);
    if (confirm(`Bạn có chắc chắn muốn xóa đề thi "${target?.title || examId}" khỏi ngân hàng thi thử?`)) {
      await ComputerExamBankService.deleteExam(examId);
      setExams(prev => prev.filter(e => e.id !== examId));
      showAppleNotification({
        title: "Xóa Đề Thi",
        message: `Đã gỡ bỏ đề thi "${target?.title || examId}" thành công.`,
        type: "warning"
      });
    }
  };

  // Quick parser for raw questions text into ComputerExamQuestion array
  const handleCreateExamFromRaw = async () => {
    if (!newExamTitle.trim()) {
      showAppleNotification({
        title: "Thông Tin Chưa Đủ",
        message: "Vui lòng nhập tên đề thi trước khi lưu!",
        type: "warning"
      });
      return;
    }

    setIsLoading(true);
    showAppleNotification({
      title: "Đang Đồng Bộ Đề Thi",
      message: "Đang xử lý phân tích và xuất bản sang phòng thi...",
      type: "loading",
      duration: 1800
    });

    try {
      const lines = newExamRawQuestionsText.split("\n").filter(l => l.trim().length > 0);
      const parsedQuestions: ComputerExamQuestion[] = [];

      let currentQ: Partial<ComputerExamQuestion> | null = null;
      let qNumber = 1;

      for (const line of lines) {
        const trimmed = line.trim();
        const qMatch = trimmed.match(/^(?:Câu|Bài|Question)\s*(\d+)[\s.:\)\/\-]+(.*)/i);

        if (qMatch) {
          if (currentQ && currentQ.question) {
            parsedQuestions.push(currentQ as ComputerExamQuestion);
          }
          currentQ = {
            id: `q-${Date.now()}-${qNumber}`,
            number: qNumber++,
            part: "I",
            type: "mcq",
            question: qMatch[2] || trimmed,
            options: [],
            correctAnswer: 0,
            explanation: "Đáp án chuẩn theo ngân hàng câu hỏi.",
            points: 0.25
          };
        } else if (currentQ && currentQ.type === "mcq") {
          const optMatch = trimmed.match(/^(?:[\[\(]?([A-D])[\]\)]?[.:\)\/\-])\s*(.*)/i);
          if (optMatch) {
            currentQ.options = currentQ.options || [];
            currentQ.options.push(optMatch[2] || trimmed);
          } else {
            currentQ.question += " " + trimmed;
          }
        }
      }

      if (currentQ && currentQ.question) {
        parsedQuestions.push(currentQ as ComputerExamQuestion);
      }

      if (parsedQuestions.length === 0) {
        parsedQuestions.push({
          id: `q-${Date.now()}-1`,
          number: 1,
          part: "I",
          type: "mcq",
          question: "Nội dung câu hỏi số 1: Cho hàm số y = f(x)...",
          options: ["Phương án A", "Phương án B", "Phương án C", "Phương án D"],
          correctAnswer: 0,
          explanation: "Lời giải chi tiết cho câu hỏi.",
          points: 0.25
        });
      }

      const newExam: ComputerExam = {
        id: `exam-${Date.now()}`,
        title: newExamTitle,
        subject: newExamSubject,
        grade: "Lớp 12 / THPT",
        durationMinutes: Number(newExamDuration) || 50,
        examCode: newExamCode || "101",
        totalQuestions: parsedQuestions.length,
        published: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        hasListening: newExamHasListening,
        maxListeningPlays: 2,
        questions: parsedQuestions
      };

      if (newExamHasListening && newExamListeningScript) {
        newExam.questions[0].listeningTranscript = newExamListeningScript;
        newExam.questions[0].audioUrl = undefined;
      }

      await ComputerExamBankService.saveExam(newExam);
      setExams(prev => [newExam, ...prev]);
      setActiveSubTab("exams");
      setNewExamTitle("");
      setNewExamRawQuestionsText("");

      showAppleNotification({
        title: "Xuất Bản Hoàn Tất",
        message: `Đề thi "${newExam.title}" (Mã: ${newExam.examCode}) đã sẵn sàng cho thí sinh!`,
        type: "success",
        duration: 4000
      });
    } catch (e: any) {
      showAppleNotification({
        title: "Lỗi Tạo Đề Thi",
        message: e?.message || "Đã xảy ra sự cố khi lưu đề thi.",
        type: "error"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const subjects = ["Tất cả", "Toán Học", "Tiếng Anh", "Hóa Học", "Vật Lí", "Ngữ Văn", "Sinh Học", "Lịch Sử", "Địa Lí", "Tin Học"];

  const filteredExams = exams.filter(e => {
    const matchSub = selectedSubjectFilter === "Tất cả" || e.subject === selectedSubjectFilter;
    const matchSearch =
      !searchQuery ||
      e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.examCode.toLowerCase().includes(searchQuery.toLowerCase());
    return matchSub && matchSearch;
  });

  // Subject theme styling helper
  const getSubjectBadgeStyle = (subj: string) => {
    switch (subj) {
      case "Toán Học":
        return "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200/70 dark:border-blue-800/60";
      case "Tiếng Anh":
        return "bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200/70 dark:border-purple-800/60";
      case "Hóa Học":
        return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-800/60";
      case "Vật Lí":
        return "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200/70 dark:border-amber-800/60";
      case "Ngữ Văn":
        return "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200/70 dark:border-rose-800/60";
      case "Sinh Học":
        return "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 border-teal-200/70 dark:border-teal-800/60";
      default:
        return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700";
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* =========================================================================
          APPLE-STYLE HEADER BANNER (SELECTOR 2 TARGET)
         ========================================================================= */}
      <div className="relative overflow-hidden rounded-[28px] sm:rounded-[32px] bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl border border-slate-200/80 dark:border-white/10 p-6 sm:p-8 shadow-[0_8px_32px_rgba(0,0,0,0.04)] transition-all">
        {/* Subtle ambient lighting orbs */}
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-72 h-72 bg-blue-500/10 dark:bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-10 w-60 h-60 bg-indigo-500/10 dark:bg-indigo-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            {/* Eyebrow badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 dark:bg-blue-400/15 border border-blue-500/20 text-[#0071e3] dark:text-blue-400 text-[11px] font-bold tracking-wide">
              <span className="w-2 h-2 rounded-full bg-[#0071e3] animate-pulse" />
              <span>CHUẨN HÓA BỘ GIÁO DỤC VÀ ĐÀO TẠO 2025</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-tr from-[#0071e3] to-[#4338ca] text-white flex items-center justify-center shadow-[0_4px_16px_rgba(0,113,227,0.35)] shrink-0">
                <Monitor className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <span>Bộ Đề Thi Thử Trên Máy Tính</span>
            </h1>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
              Quản lý toàn bộ ngân hàng đề thi trắc nghiệm các môn (Toán, Tiếng Anh có bài nghe bản ngữ, Hóa, Lí, Ngữ Văn). 
              Hệ thống tự động đồng bộ tức thời sang cổng thi thử của học sinh với đầy đủ tính năng chống gian lận và toàn màn hình.
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => window.open("/thi-thu", "_blank")}
              className="px-4 sm:px-5 py-3 rounded-[20px] bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700/80 text-slate-800 dark:text-slate-200 font-bold text-xs sm:text-[13px] border border-slate-200/70 dark:border-white/10 transition-all flex items-center gap-2 cursor-pointer shadow-xs active:scale-98"
            >
              <ExternalLink className="w-4 h-4 text-blue-500" />
              <span>Mở Cổng Thi Học Sinh</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveSubTab("create");
                showAppleNotification({
                  title: "Biên Soạn Đề Thi",
                  message: "Hãy dán nội dung hoặc cấu hình đề thi mới vào khung bên dưới.",
                  type: "info"
                });
              }}
              className="px-5 sm:px-6 py-3 rounded-[20px] bg-[#0071e3] hover:bg-[#0077ed] active:bg-[#0062c4] text-white font-bold text-xs sm:text-[13px] shadow-[0_4px_18px_rgba(0,113,227,0.35)] transition-all flex items-center gap-2 cursor-pointer active:scale-98"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm Đề Mới</span>
            </button>
          </div>
        </div>
      </div>

      {/* =========================================================================
          APPLE SEGMENTED NAVIGATION CONTROL
         ========================================================================= */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="inline-flex p-1.5 rounded-[20px] bg-slate-200/70 dark:bg-slate-800/70 backdrop-blur-xl border border-slate-300/40 dark:border-white/10 shadow-inner">
          <button
            type="button"
            onClick={() => setActiveSubTab("exams")}
            className={`px-4 sm:px-5 py-2.5 rounded-[16px] text-xs sm:text-[13px] font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeSubTab === "exams"
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-[0_2px_8px_rgba(0,0,0,0.08)]"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <FileText className="w-4 h-4 text-blue-500" />
            <span>Ngân Hàng Đề ({exams.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("submissions")}
            className={`px-4 sm:px-5 py-2.5 rounded-[16px] text-xs sm:text-[13px] font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeSubTab === "submissions"
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-[0_2px_8px_rgba(0,0,0,0.08)]"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Users className="w-4 h-4 text-indigo-500" />
            <span>Kết Quả Thi Thử ({submissions.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("create")}
            className={`px-4 sm:px-5 py-2.5 rounded-[16px] text-xs sm:text-[13px] font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeSubTab === "create"
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-[0_2px_8px_rgba(0,0,0,0.08)]"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Plus className="w-4 h-4 text-emerald-500" />
            <span>Tạo Đề Mới</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            loadData();
            showAppleNotification({
              title: "Làm Mới Dữ Liệu",
              message: "Đang nạp lại danh sách đề thi và kết quả mới nhất...",
              type: "loading",
              duration: 1500
            });
          }}
          className="self-end sm:self-auto p-2.5 rounded-full bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#0071e3] border border-slate-200/80 dark:border-white/10 shadow-xs transition cursor-pointer"
          title="Tải lại toàn bộ dữ liệu"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-[#0071e3]" : ""}`} />
        </button>
      </div>

      {/* =========================================================================
          CONTENT SECTION: EXAMS LIST / SUBMISSIONS / CREATE (SELECTOR 3 TARGET)
         ========================================================================= */}
      {activeSubTab === "exams" && (
        <div className="space-y-5">
          {/* Filters & Search Toolbar */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5 bg-white/70 dark:bg-slate-900/70 p-3 rounded-[24px] border border-slate-200/70 dark:border-white/10 shadow-xs backdrop-blur-xl">
            {/* Subject filter chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 lg:pb-0 scrollbar-none px-1">
              {subjects.map(s => {
                const isActive = selectedSubjectFilter === s;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSubjectFilter(s)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                      isActive
                        ? "bg-[#0071e3] text-white shadow-[0_2px_8px_rgba(0,113,227,0.3)] scale-102"
                        : "bg-slate-100/90 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 border border-slate-200/50 dark:border-white/5"
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>

            {/* Apple Search Bar */}
            <div className="relative w-full lg:w-72 shrink-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Tìm tên đề, môn học, mã đề..."
                className="w-full bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/60 dark:border-white/10 rounded-full pl-9 pr-4 py-2 text-xs font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-[#0071e3]/40 transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Exam Cards Grid */}
          {filteredExams.length === 0 ? (
            <div className="bg-white/60 dark:bg-slate-900/60 border border-dashed border-slate-300 dark:border-slate-800 rounded-[28px] p-12 text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-500 mx-auto flex items-center justify-center">
                <BookOpen className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
                Không tìm thấy đề thi phù hợp
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Không có đề nào trùng khớp với bộ lọc môn hoặc từ khóa tìm kiếm. Bạn có thể nhấn nút "Thêm Đề Mới" để xuất bản đề thi mới.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredExams.map(exam => (
                <div
                  key={exam.id}
                  className="group bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 rounded-[26px] p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_32px_rgba(0,0,0,0.08)] hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between"
                >
                  <div className="space-y-3.5">
                    {/* Top Row: Subject pill & Exam code */}
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-3 py-1 font-bold text-[11px] rounded-full border shadow-2xs ${getSubjectBadgeStyle(
                          exam.subject
                        )}`}
                      >
                        {exam.subject}
                      </span>
                      <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-white/10">
                        Mã: {exam.examCode}
                      </span>
                    </div>

                    {/* Title */}
                    <h3 className="text-sm font-black text-slate-900 dark:text-white leading-snug line-clamp-2 group-hover:text-[#0071e3] transition-colors">
                      {exam.title}
                    </h3>

                    {/* Metadata items */}
                    <div className="space-y-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-amber-500" />
                        <span>{exam.durationMinutes} phút</span>
                        <span>•</span>
                        <span>{exam.questions.length} câu hỏi</span>
                        <span>•</span>
                        <span>{exam.grade || "THPT"}</span>
                      </div>

                      {exam.hasListening && (
                        <div className="flex items-center gap-1.5 text-purple-600 dark:text-purple-400 font-semibold text-[11px] bg-purple-50 dark:bg-purple-950/50 px-2.5 py-1 rounded-lg border border-purple-200/60 dark:border-purple-900/60 w-fit">
                          <Volume2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Có phần thi nghe (Listening)</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Bottom Controls */}
                  <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(exam)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                        exam.published
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80 shadow-xs"
                          : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200"
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${exam.published ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
                      <span>{exam.published ? "Đang xuất bản" : "Đã tạm ẩn"}</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => window.open(`/thi-thu/${exam.examCode}`, "_blank")}
                        className="p-2 rounded-xl text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 transition cursor-pointer"
                        title="Vào thi thử nghiệm"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteExam(exam.id)}
                        className="p-2 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition cursor-pointer"
                        title="Xóa đề thi này"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          VIEW 2: SUBMISSIONS LIST
         ========================================================================= */}
      {activeSubTab === "submissions" && (
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 rounded-[28px] overflow-hidden shadow-[0_4px_24px_rgba(0,0,0,0.03)]">
          <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Nhật Ký Thi Thử & Phổ Điểm Học Sinh
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tổng cộng {submissions.length} lượt nộp bài trực tuyến được lưu tự động trên hệ thống.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 dark:bg-slate-950/60 text-slate-500 uppercase font-bold border-b border-slate-200/60 dark:border-slate-800/80">
                <tr>
                  <th className="p-4 pl-6">SBD</th>
                  <th className="p-4">Thí Sinh</th>
                  <th className="p-4">Môn Thi</th>
                  <th className="p-4">Đề Thi</th>
                  <th className="p-4">Thời Gian</th>
                  <th className="p-4 pr-6 text-right">Điểm Số</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                {submissions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-10 text-center text-slate-400">
                      Chưa có lượt thi thử nào được ghi nhận. Học sinh có thể truy cập <strong>/thi-thu</strong> để bắt đầu làm bài!
                    </td>
                  </tr>
                ) : (
                  submissions.map(sub => (
                    <tr key={sub.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                      <td className="p-4 pl-6 font-mono font-bold text-[#0071e3]">{sub.candidate.sbd}</td>
                      <td className="p-4 font-bold text-slate-900 dark:text-slate-100">{sub.candidate.name}</td>
                      <td className="p-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getSubjectBadgeStyle(sub.subject)}`}>
                          {sub.subject}
                        </span>
                      </td>
                      <td className="p-4 max-w-xs truncate text-slate-700 dark:text-slate-300">{sub.examTitle}</td>
                      <td className="p-4 text-slate-500">
                        {Math.floor(sub.durationSeconds / 60)}p {sub.durationSeconds % 60}s
                      </td>
                      <td className="p-4 pr-6 text-right font-black text-sm">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-black ${
                            sub.score >= 5
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/80"
                              : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200/80"
                          }`}
                        >
                          {sub.score} / 10
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          VIEW 3: CREATE NEW EXAM FORM
         ========================================================================= */}
      {activeSubTab === "create" && (
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 rounded-[28px] p-6 sm:p-8 shadow-[0_4px_24px_rgba(0,0,0,0.03)] space-y-6 max-w-4xl">
          <div className="border-b border-slate-100 dark:border-slate-800/80 pb-4">
            <h3 className="text-lg font-black text-slate-900 dark:text-white">
              Thêm & Xuất Bản Đề Thi Thử Mới
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Đề thi sau khi bấm xuất bản sẽ lập tức xuất hiện trên cổng thi thử trên máy tính của học sinh.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Tên Đề Thi</label>
              <input
                type="text"
                value={newExamTitle}
                onChange={e => setNewExamTitle(e.target.value)}
                placeholder="Ví dụ: Đề Thi Thử Tốt Nghiệp THPT - Môn Vật Lí (Đề Chuẩn Số 02)"
                className="w-full bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-white/10 rounded-2xl px-4 py-3 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0071e3]/40"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Mã Đề Thi</label>
              <input
                type="text"
                value={newExamCode}
                onChange={e => setNewExamCode(e.target.value)}
                placeholder="102"
                className="w-full bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-white/10 rounded-2xl px-4 py-3 text-xs font-bold font-mono text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0071e3]/40"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Môn Học</label>
              <select
                value={newExamSubject}
                onChange={e => {
                  const sub = e.target.value as ComputerExamSubject;
                  setNewExamSubject(sub);
                  if (sub === "Tiếng Anh") setNewExamHasListening(true);
                }}
                className="w-full bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-white/10 rounded-2xl px-4 py-3 text-xs font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0071e3]/40 cursor-pointer"
              >
                {subjects
                  .filter(s => s !== "Tất cả")
                  .map(s => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Thời Gian Làm Bài (Phút)</label>
              <input
                type="number"
                value={newExamDuration}
                onChange={e => setNewExamDuration(Number(e.target.value))}
                className="w-full bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-white/10 rounded-2xl px-4 py-3 text-xs font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0071e3]/40"
              />
            </div>

            <div className="space-y-1.5 flex items-end">
              <label className="flex items-center gap-2.5 p-3 bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-white/10 rounded-2xl cursor-pointer w-full hover:bg-slate-100 transition">
                <input
                  type="checkbox"
                  checked={newExamHasListening}
                  onChange={e => setNewExamHasListening(e.target.checked)}
                  className="rounded text-[#0071e3] focus:ring-[#0071e3]"
                />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Có bài Nghe (Tiếng Anh)</span>
              </label>
            </div>
          </div>

          {newExamHasListening && (
            <div className="space-y-2 p-4 bg-purple-50/60 dark:bg-purple-950/30 border border-purple-200/80 dark:border-purple-900/60 rounded-2xl">
              <label className="text-xs font-black text-purple-900 dark:text-purple-200 flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-purple-600" />
                <span>Nội dung bài nghe (Transcript / Lời thoại phát âm chuẩn AI Speech):</span>
              </label>
              <textarea
                rows={3}
                value={newExamListeningScript}
                onChange={e => setNewExamListeningScript(e.target.value)}
                placeholder="Dán đoạn hội thoại hoặc đoạn văn tiếng Anh để hệ thống tự động phát âm chuẩn bản ngữ cho học sinh nghe tối đa 2 lần..."
                className="w-full bg-white dark:bg-slate-950 border border-purple-200 dark:border-purple-800 rounded-xl p-3 text-xs font-medium text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Nội dung câu hỏi đề thi (Dán định dạng Câu 1:... A. ... B. ...):
              </label>
              <span className="text-[11px] text-slate-400">Tự động nhận diện cấu trúc đề</span>
            </div>
            <textarea
              rows={8}
              value={newExamRawQuestionsText}
              onChange={e => setNewExamRawQuestionsText(e.target.value)}
              placeholder="Câu 1: Cho hàm số y = f(x)...&#10;A. 5&#10;B. 10&#10;C. 15&#10;D. 20&#10;&#10;Câu 2: Một vật dao động điều hòa...&#10;A. T = 0.4s&#10;B. T = 0.2s&#10;C. T = 0.5s&#10;D. T = 1s"
              className="w-full bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 text-xs font-mono text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0071e3]/40 leading-relaxed"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
            <button
              type="button"
              onClick={() => setActiveSubTab("exams")}
              className="px-5 py-3 rounded-[20px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs cursor-pointer hover:bg-slate-200 transition"
            >
              Hủy bỏ
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={handleCreateExamFromRaw}
              className="px-6 py-3 rounded-[20px] bg-[#0071e3] hover:bg-[#0077ed] text-white font-bold text-xs shadow-[0_4px_16px_rgba(0,113,227,0.35)] cursor-pointer flex items-center gap-2 active:scale-98 transition disabled:opacity-50"
            >
              {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-amber-300" />}
              <span>Đồng Bộ & Xuất Bản Đề Thi Thử</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
