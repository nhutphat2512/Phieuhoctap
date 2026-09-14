import React, { useState, useEffect, useRef } from "react";
import mammoth from "mammoth";
import {
  Monitor,
  Plus,
  Trash2,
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
  Upload,
  Shuffle,
  FileUp,
  HelpCircle,
  CheckCircle2,
  AlertCircle,
  Edit3,
  X,
  Wand2,
  ArrowRight,
  Sliders,
  Layers,
  FileCheck,
  Copy,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon
} from "lucide-react";
import {
  ComputerExam,
  ComputerExamQuestion,
  ComputerExamSubject,
  ComputerExamSubmission,
  QuestionPartType
} from "../../types/computerExam";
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
  const [newExamDuration, setNewExamDuration] = useState<number>(50);
  const [newExamHasListening, setNewExamHasListening] = useState<boolean>(false);
  const [newExamListeningScript, setNewExamListeningScript] = useState<string>("");
  const [newExamRawQuestionsText, setNewExamRawQuestionsText] = useState<string>("");
  const [parsedQuestions, setParsedQuestions] = useState<ComputerExamQuestion[]>([]);
  const [editorMode, setEditorMode] = useState<"visual" | "raw">("visual");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string>("");
  const [editingExamId, setEditingExamId] = useState<string | null>(null);

  const handleStartEditExam = (exam: ComputerExam) => {
    setEditingExamId(exam.id);
    setNewExamTitle(exam.title);
    setNewExamSubject(exam.subject);
    setNewExamCode(exam.examCode);
    setNewExamDuration(exam.durationMinutes);
    setNewExamHasListening(!!exam.hasListening);
    setNewExamListeningScript(exam.questions[0]?.listeningTranscript || "");
    setParsedQuestions(JSON.parse(JSON.stringify(exam.questions || [])));
    setEditorMode("visual");
    setActiveSubTab("create");
    showAppleNotification({
      title: "Chế Độ Chỉnh Sửa Đề Thi",
      message: `Đang mở đề "${exam.title}" (Mã: ${exam.examCode}) để giáo viên sửa/thêm/xóa câu hỏi và đáp án.`,
      type: "info",
      duration: 3500
    });
  };

  const handleCancelEdit = () => {
    setEditingExamId(null);
    setNewExamTitle("");
    setNewExamCode("101");
    setNewExamRawQuestionsText("");
    setParsedQuestions([]);
    setUploadedFileName("");
    setActiveSubTab("exams");
  };

  // Shuffle modal state
  const [shuffleModalOpen, setShuffleModalOpen] = useState(false);
  const [shuffleTargetExam, setShuffleTargetExam] = useState<ComputerExam | null>(null);
  const [shuffleNewCodesInput, setShuffleNewCodesInput] = useState("102, 103, 104");
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleChoices, setShuffleChoices] = useState(true);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  // Smart Parser from raw text to structured questions
  const parseRawTextToQuestions = (text: string): ComputerExamQuestion[] => {
    if (!text.trim()) return [];

    const cleaned = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

    // 1. Cut off and isolate the Answer Table / Footer section so it doesn't leak into questions
    const endMarkers = [
      /(?:^|\n)\s*(?:---\s*(?:HẾT|THE END)\s*---)\s*(?:\n|$)/i,
      /(?:^|\n)\s*(?:HẾT|THE END)\b[^\n]*\n/i,
      /(?:^|\n)\s*(?:BẢNG ĐÁP ÁN|ĐÁP ÁN THAM KHẢO|ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM|ĐÁP ÁN CÁC MÃ ĐỀ|HƯỚNG DẪN CHẤM|BẢNG ĐÁP ÁN CHI TIẾT)\b/i
    ];

    let bodyText = cleaned;
    let answerSectionText = "";

    let earliestEndIdx = -1;
    for (const marker of endMarkers) {
      const match = marker.exec(cleaned);
      if (match && match.index !== undefined) {
        if (earliestEndIdx === -1 || match.index < earliestEndIdx) {
          if (match.index > 150) {
            earliestEndIdx = match.index;
          }
        }
      }
    }

    if (earliestEndIdx !== -1) {
      bodyText = cleaned.substring(0, earliestEndIdx).trim();
      answerSectionText = cleaned.substring(earliestEndIdx).trim();
    }

    // 2. Parse answer key map from answerSectionText (or fallback to full text)
    const answerKeyMap = new Map<number, number>();
    const textForKeys = answerSectionText || cleaned;

    const tableKeyRegex = /(?:^|[\s\t,;|])(?:câu\s*)?(\d{1,3})[\s.:\)\/\-–—\t]+([A-D])\b/gi;
    let matchKey;
    while ((matchKey = tableKeyRegex.exec(textForKeys)) !== null) {
      const qNum = parseInt(matchKey[1], 10);
      const letter = matchKey[2].toUpperCase();
      const idx = letter.charCodeAt(0) - 65;
      if (idx >= 0 && idx <= 3 && qNum >= 1 && qNum <= 150) {
        answerKeyMap.set(qNum, idx);
      }
    }

    // 3. Parse Questions and Reading Passages
    const questions: ComputerExamQuestion[] = [];
    const qHeaderRegex = /(?:^|\n)\s*(?:(?:Câu|Bài|Question)\s*(\d+)[\s.:\)\/\-–—]+)/gi;

    const qMatches: { index: number; qNum: number; headerLength: number }[] = [];
    let qM;
    while ((qM = qHeaderRegex.exec(bodyText)) !== null) {
      qMatches.push({
        index: qM.index,
        qNum: parseInt(qM[1], 10),
        headerLength: qM[0].length
      });
    }

    let activePassage = "";

    // Check for passage before first question
    if (qMatches.length > 0 && qMatches[0].index > 0) {
      const introText = bodyText.substring(0, qMatches[0].index).trim();
      if (
        introText.length > 50 &&
        (introText.toLowerCase().includes("passage") ||
          introText.toLowerCase().includes("đoạn") ||
          introText.toLowerCase().includes("đọc") ||
          introText.toLowerCase().includes("read"))
      ) {
        const lines = introText.split("\n");
        const passageLines = lines.filter(l => {
          const lower = l.toLowerCase();
          return (
            !lower.includes("sở giáo dục") &&
            !lower.includes("trường thpt") &&
            !lower.includes("đề thi thử") &&
            !lower.includes("thời gian làm bài") &&
            !lower.includes("mã đề thi")
          );
        });
        activePassage = passageLines.join("\n").trim();
      }
    }

    for (let i = 0; i < qMatches.length; i++) {
      const cur = qMatches[i];
      const next = qMatches[i + 1];
      const qNum = cur.qNum;

      const qBlock = next
        ? bodyText.substring(cur.index + cur.headerLength, next.index).trim()
        : bodyText.substring(cur.index + cur.headerLength).trim();

      // Check if block introduces a new reading passage
      const passageMarkerMatch = qBlock.match(
        /(?:Read the following passage|Đọc đoạn trích sau|Mark the letter A, B, C, or D on your answer sheet to indicate)[^\n]*\n([\s\S]*?)(?=(?:(?:Câu|Question)\s*\d+)|$)/i
      );
      if (passageMarkerMatch && passageMarkerMatch[1].trim().length > 60) {
        activePassage = passageMarkerMatch[0].trim();
      }

      const parsedQ = parseSingleQuestionBlock(qNum, qBlock, answerKeyMap, activePassage);
      questions.push(parsedQ);
    }

    // Fallback if regex found 0 questions
    if (questions.length === 0) {
      return fallbackLineParser(bodyText, answerKeyMap);
    }

    return questions;
  };

  const parseSingleQuestionBlock = (
    qNum: number,
    block: string,
    answerKeyMap: Map<number, number>,
    currentPassage: string
  ): ComputerExamQuestion => {
    let cleanedBlock = block;
    let explanation = "Đáp án chuẩn trích xuất từ đề thi.";
    let explicitCorrectIdx: number | null = null;

    // Check for explanation
    const expMatch = cleanedBlock.match(/(?:Lời\s*giải|Hướng\s*dẫn\s*giải|Giải\s*thích|Explanation)[\s.:\)\/\-–—]+([\s\S]*)$/i);
    if (expMatch) {
      explanation = expMatch[1].trim();
      cleanedBlock = cleanedBlock.substring(0, expMatch.index).trim();
    }

    // Check for answer line: "Đáp án: A", "Đáp án đúng: B", "Chọn C", "Answer: D"
    const ansMatch = cleanedBlock.match(/(?:Đáp\s*án(?:\s*đúng)?|Chọn|Answer|Key)[\s.:\)\/\-–—]+([A-D])\b/i);
    if (ansMatch) {
      explicitCorrectIdx = ansMatch[1].toUpperCase().charCodeAt(0) - 65;
      cleanedBlock = cleanedBlock.substring(0, ansMatch.index).trim();
    }

    // Check for True / False question (Part II: Statements a, b, c, d)
    const tfMatch = cleanedBlock.match(/(?:^|\n)\s*[a-d]\s*[\)\.:]/i);
    const hasTfStructure = tfMatch && (cleanedBlock.includes("a)") || cleanedBlock.includes("a."));
    if (hasTfStructure && !cleanedBlock.match(/[A-D]\./)) {
      const lines = cleanedBlock.split("\n").map(l => l.trim()).filter(Boolean);
      const questionPromptLines: string[] = [];
      const tfStatements: { id: string; label: "a" | "b" | "c" | "d"; text: string; isCorrect: boolean }[] = [];

      lines.forEach(l => {
        const stmtM = l.match(/^([a-d])[\s.:\)\/\-–—]+(.*)/i);
        if (stmtM) {
          const lbl = stmtM[1].toLowerCase() as "a" | "b" | "c" | "d";
          const stmtText = stmtM[2].trim();
          const isCorrect = l.toLowerCase().includes("(đúng)") || l.toLowerCase().includes("*") || l.toLowerCase().includes("true");
          tfStatements.push({
            id: `stmt-${lbl}`,
            label: lbl,
            text: stmtText,
            isCorrect: isCorrect
          });
        } else {
          questionPromptLines.push(l);
        }
      });

      return {
        id: `q-${Date.now()}-${qNum}`,
        number: qNum,
        part: "II",
        type: "true_false",
        question: questionPromptLines.join(" ").trim() || `Khẳng định sau đây đúng hay sai (Câu ${qNum}):`,
        tfStatements:
          tfStatements.length > 0
            ? tfStatements
            : [
                { id: "stmt-a", label: "a", text: "Khẳng định a", isCorrect: true },
                { id: "stmt-b", label: "b", text: "Khẳng định b", isCorrect: false },
                { id: "stmt-c", label: "c", text: "Khẳng định c", isCorrect: true },
                { id: "stmt-d", label: "d", text: "Khẳng định d", isCorrect: false }
              ],
        passageText: currentPassage || undefined,
        explanation: explanation,
        points: 1.0
      };
    }

    // Extract options A, B, C, D (supports inline or multiline)
    const optRegex = /(?:^|[\s\t\n])(?:(\*?)[\[\(]?([A-D])[\]\)]?(\*?)[.:\)\/\-–—])\s*/g;
    const optMatches: { index: number; letter: string; isStarred: boolean; matchLen: number }[] = [];
    let oM;
    while ((oM = optRegex.exec(cleanedBlock)) !== null) {
      const letter = oM[2].toUpperCase();
      const isStarred = !!(oM[1] || oM[3] || oM[0].includes("*"));
      optMatches.push({
        index: oM.index,
        letter: letter,
        isStarred: isStarred,
        matchLen: oM[0].length
      });
    }

    const aMatch = optMatches.find(m => m.letter === "A");
    const bMatch = optMatches.find(m => m.letter === "B" && (!aMatch || m.index > aMatch.index));
    const cMatch = optMatches.find(m => m.letter === "C" && (!bMatch || m.index > bMatch.index));
    const dMatch = optMatches.find(m => m.letter === "D" && (!cMatch || m.index > cMatch.index));

    let questionPrompt = "";
    const options: string[] = [];
    let starredIdx: number | null = null;

    if (aMatch && bMatch) {
      questionPrompt = cleanedBlock.substring(0, aMatch.index).trim();

      const aText = cleanedBlock.substring(aMatch.index + aMatch.matchLen, bMatch.index).trim();
      options.push(aText);
      if (aMatch.isStarred || aText.includes("(đúng)")) starredIdx = 0;

      if (cMatch) {
        const bText = cleanedBlock.substring(bMatch.index + bMatch.matchLen, cMatch.index).trim();
        options.push(bText);
        if (bMatch.isStarred || bText.includes("(đúng)")) starredIdx = 1;

        if (dMatch) {
          const cText = cleanedBlock.substring(cMatch.index + cMatch.matchLen, dMatch.index).trim();
          options.push(cText);
          if (cMatch.isStarred || cText.includes("(đúng)")) starredIdx = 2;

          const dText = cleanedBlock.substring(dMatch.index + dMatch.matchLen).trim();
          options.push(dText);
          if (dMatch.isStarred || dText.includes("(đúng)")) starredIdx = 3;
        } else {
          const cText = cleanedBlock.substring(cMatch.index + cMatch.matchLen).trim();
          options.push(cText);
          if (cMatch.isStarred) starredIdx = 2;
        }
      } else {
        const bText = cleanedBlock.substring(bMatch.index + bMatch.matchLen).trim();
        options.push(bText);
        if (bMatch.isStarred) starredIdx = 1;
      }
    } else {
      questionPrompt = cleanedBlock.trim();
    }

    let correctAnswer = 0;
    if (answerKeyMap.has(qNum)) {
      correctAnswer = answerKeyMap.get(qNum)!;
    } else if (explicitCorrectIdx !== null) {
      correctAnswer = explicitCorrectIdx;
    } else if (starredIdx !== null) {
      correctAnswer = starredIdx;
    }

    while (options.length < 4 && options.length > 0) {
      const letters = ["A", "B", "C", "D"];
      options.push(`Phương án ${letters[options.length]}`);
    }

    if (!questionPrompt.trim()) {
      questionPrompt = "Chọn phương án đúng nhất:";
    }

    const cleanedOptions = options.map(opt =>
      opt.replace(/\s*\*+$/, "").replace(/\(đúng\)/gi, "").trim()
    );

    return {
      id: `q-${Date.now()}-${qNum}`,
      number: qNum,
      part: "I",
      type: options.length > 0 ? "mcq" : "short_answer",
      question: questionPrompt,
      options: cleanedOptions.length > 0 ? cleanedOptions.slice(0, 4) : undefined,
      correctAnswer: Math.min(Math.max(0, correctAnswer), 3),
      passageText: currentPassage || undefined,
      explanation: explanation,
      points: 0.25
    };
  };

  const fallbackLineParser = (
    text: string,
    answerKeyMap: Map<number, number>
  ): ComputerExamQuestion[] => {
    const lines = text.split("\n").map(l => l.trim()).filter(Boolean);
    const questions: ComputerExamQuestion[] = [];
    let currentQ: Partial<ComputerExamQuestion> | null = null;
    let qNumber = 1;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const qMatch = line.match(/^(?:Câu|Bài|Question)\s*(\d+)[\s.:\)\/\-]+(.*)/i);
      if (qMatch) {
        if (currentQ && currentQ.question) {
          questions.push(finalizeFallbackQ(currentQ, questions.length + 1, answerKeyMap));
        }
        currentQ = {
          id: `q-${Date.now()}-${qNumber}`,
          number: qNumber++,
          part: "I",
          type: "mcq",
          question: qMatch[2].trim() || `Nội dung câu hỏi ${qNumber}`,
          options: [],
          correctAnswer: 0,
          explanation: "Đáp án chuẩn trích xuất từ đề thi.",
          points: 0.25
        };
        continue;
      }

      if (currentQ) {
        const optMatch = line.match(/^(?:[\[\(]?([A-D])[\]\)]?[.:\)\/\-])\s*(.*)/i);
        if (optMatch) {
          const optText = optMatch[2].trim();
          currentQ.options = currentQ.options || [];
          currentQ.options.push(optText);
          continue;
        }

        if (currentQ.options && currentQ.options.length > 0) {
          currentQ.options[currentQ.options.length - 1] += " " + line;
        } else {
          currentQ.question = (currentQ.question || "") + " " + line;
        }
      }
    }

    if (currentQ && currentQ.question) {
      questions.push(finalizeFallbackQ(currentQ, questions.length + 1, answerKeyMap));
    }

    return questions;
  };

  const finalizeFallbackQ = (
    q: Partial<ComputerExamQuestion>,
    fallbackNum: number,
    answerKeyMap: Map<number, number>
  ): ComputerExamQuestion => {
    const num = q.number || fallbackNum;
    let correct = q.correctAnswer ?? 0;
    if (answerKeyMap.has(num)) {
      correct = answerKeyMap.get(num)!;
    }
    const opts = q.options || ["Phương án A", "Phương án B", "Phương án C", "Phương án D"];
    while (opts.length < 4) {
      const letters = ["A", "B", "C", "D"];
      opts.push(`Phương án ${letters[opts.length]}`);
    }
    return {
      id: q.id || `q-${Date.now()}-${num}`,
      number: num,
      part: "I",
      type: "mcq",
      question: q.question || `Câu hỏi số ${num}`,
      options: opts.slice(0, 4),
      correctAnswer: Math.min(Math.max(0, correct), 3),
      explanation: q.explanation || "Đáp án chuẩn theo ngân hàng câu hỏi.",
      points: q.points || 0.25
    };
  };

  // Handle File Upload (.docx, .doc, .txt, .json)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadedFileName(file.name);

    showAppleNotification({
      title: "Đang Đọc Tệp Đề Thi",
      message: `Đang trích xuất câu hỏi từ tệp "${file.name}"...`,
      type: "loading",
      duration: 2000
    });

    try {
      let rawText = "";

      if (file.name.endsWith(".docx") || file.name.endsWith(".doc")) {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer });
        rawText = result.value;
      } else if (file.name.endsWith(".json")) {
        const jsonText = await file.text();
        const parsedJson = JSON.parse(jsonText);
        if (Array.isArray(parsedJson)) {
          setParsedQuestions(parsedJson);
          setNewExamRawQuestionsText(
            parsedJson.map((q, i) => `Câu ${i + 1}: ${q.question}\nA. ${q.options?.[0] || ''}\nB. ${q.options?.[1] || ''}\nC. ${q.options?.[2] || ''}\nD. ${q.options?.[3] || ''}`).join("\n\n")
          );
          finalizeUploadSuccess(file.name, parsedJson.length);
          setIsUploading(false);
          return;
        } else if (parsedJson.questions && Array.isArray(parsedJson.questions)) {
          setParsedQuestions(parsedJson.questions);
          if (parsedJson.title) setNewExamTitle(parsedJson.title);
          if (parsedJson.subject) setNewExamSubject(parsedJson.subject);
          if (parsedJson.examCode) setNewExamCode(parsedJson.examCode);
          finalizeUploadSuccess(file.name, parsedJson.questions.length);
          setIsUploading(false);
          return;
        }
      } else {
        // Plain text (.txt, etc.)
        rawText = await file.text();
      }

      setNewExamRawQuestionsText(rawText);

      // Auto deduce title from filename
      if (!newExamTitle.trim()) {
        const cleanName = file.name
          .replace(/\.[^/.]+$/, "")
          .replace(/[-_]/g, " ")
          .trim();
        setNewExamTitle(cleanName);
      }

      // Auto deduce subject
      const lower = (file.name + " " + rawText.slice(0, 500)).toLowerCase();
      if (lower.includes("toán")) setNewExamSubject("Toán Học");
      else if (lower.includes("anh") || lower.includes("english")) {
        setNewExamSubject("Tiếng Anh");
        setNewExamHasListening(true);
      } else if (lower.includes("vật lí") || lower.includes("vật lý") || lower.includes("dao động")) setNewExamSubject("Vật Lí");
      else if (lower.includes("hóa")) setNewExamSubject("Hóa Học");
      else if (lower.includes("sử") || lower.includes("lịch sử")) setNewExamSubject("Lịch Sử");
      else if (lower.includes("địa")) setNewExamSubject("Địa Lí");
      else if (lower.includes("sinh")) setNewExamSubject("Sinh Học");
      else if (lower.includes("văn")) setNewExamSubject("Ngữ Văn");

      // Parse questions
      const parsed = parseRawTextToQuestions(rawText);
      if (parsed.length > 0) {
        setParsedQuestions(parsed);
      } else {
        // Fallback demo questions if parsing yields empty
        const fallback = [
          {
            id: `q-${Date.now()}-1`,
            number: 1,
            part: "I" as QuestionPartType,
            type: "mcq" as const,
            question: "Nội dung câu hỏi số 1 trích xuất từ tài liệu:",
            options: ["Phương án A", "Phương án B", "Phương án C", "Phương án D"],
            correctAnswer: 0,
            explanation: "Đáp án đúng theo đề thi gốc.",
            points: 0.25
          }
        ];
        setParsedQuestions(fallback);
      }

      finalizeUploadSuccess(file.name, parsed.length || 1);
    } catch (err: any) {
      console.error(err);
      showAppleNotification({
        title: "Lỗi Đọc Tệp",
        message: err?.message || "Không thể phân tích tệp. Hãy thử dán văn bản trực tiếp.",
        type: "error"
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const finalizeUploadSuccess = (fileName: string, questionCount: number) => {
    showAppleNotification({
      title: "Đã Nạp Đề Thi Thành Công",
      message: `Đã trích xuất ${questionCount} câu hỏi từ tệp "${fileName}". Bạn có thể xem và chỉnh sửa trước khi xuất bản.`,
      type: "success",
      duration: 4000
    });
  };

  // Sync raw text to visual questions when user switches tab
  const handleSwitchToVisual = () => {
    const questions = parseRawTextToQuestions(newExamRawQuestionsText);
    if (questions.length > 0) {
      setParsedQuestions(questions);
    }
    setEditorMode("visual");
  };

  // Add a blank question in Visual mode
  const handleAddQuestion = () => {
    const nextNum = parsedQuestions.length + 1;
    const newQ: ComputerExamQuestion = {
      id: `q-manual-${Date.now()}-${nextNum}`,
      number: nextNum,
      part: "I",
      type: "mcq",
      question: `Nội dung câu hỏi số ${nextNum}:`,
      options: ["Phương án A", "Phương án B", "Phương án C", "Phương án D"],
      correctAnswer: 0,
      explanation: "Lời giải chi tiết cho câu hỏi.",
      points: 0.25
    };
    setParsedQuestions(prev => [...prev, newQ]);
  };

  // Update question property
  const handleUpdateQuestion = (index: number, updates: Partial<ComputerExamQuestion>) => {
    setParsedQuestions(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], ...updates };
      return copy;
    });
  };

  // Remove question
  const handleDeleteQuestion = (index: number) => {
    setParsedQuestions(prev => {
      const copy = prev.filter((_, i) => i !== index);
      return copy.map((q, idx) => ({ ...q, number: idx + 1 }));
    });
  };

  // Duplicate question
  const handleDuplicateQuestion = (index: number) => {
    setParsedQuestions(prev => {
      const source = prev[index];
      const dup: ComputerExamQuestion = {
        ...JSON.parse(JSON.stringify(source)),
        id: `q-dup-${Date.now()}-${index + 2}`
      };
      const copy = [...prev];
      copy.splice(index + 1, 0, dup);
      return copy.map((q, idx) => ({ ...q, number: idx + 1 }));
    });
  };

  // Move question up or down
  const handleMoveQuestion = (index: number, direction: "up" | "down") => {
    setParsedQuestions(prev => {
      const copy = [...prev];
      const targetIndex = direction === "up" ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= copy.length) return prev;
      const temp = copy[index];
      copy[index] = copy[targetIndex];
      copy[targetIndex] = temp;
      return copy.map((q, idx) => ({ ...q, number: idx + 1 }));
    });
  };

  // Save & Publish Exam (Create or Update)
  const handlePublishExam = async () => {
    if (!newExamTitle.trim()) {
      showAppleNotification({
        title: "Chưa Có Tên Đề Thi",
        message: "Vui lòng nhập tên đề thi trước khi lưu!",
        type: "warning"
      });
      return;
    }

    let finalQuestions = parsedQuestions;
    if (editorMode === "raw" || finalQuestions.length === 0) {
      finalQuestions = parseRawTextToQuestions(newExamRawQuestionsText);
    }

    if (finalQuestions.length === 0) {
      showAppleNotification({
        title: "Đề Thi Trống",
        message: "Hãy tải lên tệp đề thi hoặc thêm câu hỏi trước khi lưu.",
        type: "warning"
      });
      return;
    }

    setIsLoading(true);
    showAppleNotification({
      title: editingExamId ? "Đang Cập Nhật Đề Thi" : "Đang Xuất Bản Đề Thi",
      message: "Đang lưu trữ vào ngân hàng thi thử và kích hoạt cổng máy tính...",
      type: "loading",
      duration: 1800
    });

    try {
      const existing = editingExamId ? exams.find(e => e.id === editingExamId) : null;
      const examToSave: ComputerExam = {
        id: editingExamId || `exam-${Date.now()}`,
        title: newExamTitle.trim(),
        subject: newExamSubject,
        grade: existing?.grade || "Lớp 12 / THPT",
        durationMinutes: Number(newExamDuration) || 50,
        examCode: newExamCode.trim() || "101",
        totalQuestions: finalQuestions.length,
        published: true,
        createdAt: existing?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        hasListening: newExamHasListening,
        maxListeningPlays: 2,
        questions: finalQuestions
      };

      if (newExamHasListening && newExamListeningScript && examToSave.questions.length > 0) {
        examToSave.questions[0].listeningTranscript = newExamListeningScript;
      }

      await ComputerExamBankService.saveExam(examToSave);

      if (editingExamId) {
        setExams(prev => prev.map(e => (e.id === editingExamId ? examToSave : e)));
      } else {
        setExams(prev => [examToSave, ...prev]);
      }

      setEditingExamId(null);
      setActiveSubTab("exams");

      // Reset form
      setNewExamTitle("");
      setNewExamRawQuestionsText("");
      setParsedQuestions([]);
      setUploadedFileName("");

      showAppleNotification({
        title: editingExamId ? "Cập Nhật Thành Công" : "Xuất Bản Hoàn Tất",
        message: `Đề thi "${examToSave.title}" (Mã: ${examToSave.examCode}) đã được cập nhật thành công!`,
        type: "success",
        duration: 4000
      });
    } catch (e: any) {
      showAppleNotification({
        title: "Lỗi Lưu Đề Thi",
        message: e?.message || "Đã xảy ra sự cố khi lưu đề thi.",
        type: "error"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Open Shuffle Modal
  const handleOpenShuffleModal = (exam: ComputerExam) => {
    setShuffleTargetExam(exam);
    setShuffleNewCodesInput("102, 103, 104");
    setShuffleModalOpen(true);
  };

  // Perform Shuffle and generate multi-code variants
  const handleExecuteShuffle = async () => {
    if (!shuffleTargetExam) return;

    const newCodes = shuffleNewCodesInput
      .split(",")
      .map(c => c.trim())
      .filter(Boolean);

    if (newCodes.length === 0) {
      showAppleNotification({
        title: "Thiếu Mã Đề",
        message: "Vui lòng nhập ít nhất một mã đề mới (ví dụ: 102, 103)!",
        type: "warning"
      });
      return;
    }

    setIsLoading(true);
    showAppleNotification({
      title: "Đang Trộn Đề Thi",
      message: `Đang hoán vị câu hỏi và phương án để tạo ${newCodes.length} mã đề mới...`,
      type: "loading",
      duration: 1500
    });

    try {
      const generatedExams: ComputerExam[] = [];

      for (const code of newCodes) {
        let shuffledQuestions = [...shuffleTargetExam.questions];

        // Shuffle questions order
        if (shuffleQuestions) {
          shuffledQuestions = shuffledQuestions
            .map(q => ({ q, sort: Math.random() }))
            .sort((a, b) => a.sort - b.sort)
            .map((item, idx) => ({ ...item.q, number: idx + 1 }));
        }

        // Shuffle choices A, B, C, D
        if (shuffleChoices) {
          shuffledQuestions = shuffledQuestions.map(q => {
            if (!q.options || q.options.length < 2) return q;
            const originalCorrectText = q.options[q.correctAnswer ?? 0];
            const shuffledOptions = [...q.options]
              .map(opt => ({ opt, sort: Math.random() }))
              .sort((a, b) => a.sort - b.sort)
              .map(item => item.opt);

            const newCorrectIdx = shuffledOptions.indexOf(originalCorrectText);
            return {
              ...q,
              options: shuffledOptions,
              correctAnswer: newCorrectIdx >= 0 ? newCorrectIdx : 0
            };
          });
        }

        const newVariant: ComputerExam = {
          ...shuffleTargetExam,
          id: `exam-${Date.now()}-${code}`,
          examCode: code,
          title: `${shuffleTargetExam.title} (Mã Đề ${code})`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          questions: shuffledQuestions
        };

        await ComputerExamBankService.saveExam(newVariant);
        generatedExams.push(newVariant);
      }

      setExams(prev => [...generatedExams, ...prev]);
      setShuffleModalOpen(false);

      showAppleNotification({
        title: "Trộn Đề Thành Công",
        message: `Đã tạo thành công ${generatedExams.length} mã đề hoán vị (${newCodes.join(", ")})!`,
        type: "success",
        duration: 4000
      });
    } catch (e: any) {
      showAppleNotification({
        title: "Lỗi Trộn Đề",
        message: e?.message || "Đã xảy ra lỗi khi trộn đề.",
        type: "error"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const subjects = [
    "Tất cả",
    "Toán Học",
    "Tiếng Anh",
    "Hóa Học",
    "Vật Lí",
    "Ngữ Văn",
    "Sinh Học",
    "Lịch Sử",
    "Địa Lí",
    "Tin Học"
  ];

  const filteredExams = exams.filter(e => {
    const matchSub = selectedSubjectFilter === "Tất cả" || e.subject === selectedSubjectFilter;
    const matchSearch =
      !searchQuery ||
      e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.examCode.toLowerCase().includes(searchQuery.toLowerCase());
    return matchSub && matchSearch;
  });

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
    <div className="space-y-6">
      {/* Hidden file upload input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".docx,.doc,.txt,.json"
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* =========================================================================
          TOP HERO BANNER (Clean, High Contrast, Apple Design)
         ========================================================================= */}
      <div className="relative rounded-[28px] liquid-card apple-card p-6 sm:p-8 overflow-hidden">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-72 h-72 bg-blue-500/10 dark:bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-[#0071e3] dark:text-blue-400 text-[11px] font-bold tracking-wide">
              <span className="w-2 h-2 rounded-full bg-[#0071e3] animate-pulse" />
              <span>CHUẨN HÓA BỘ GIÁO DỤC VÀ ĐÀO TẠO 2025</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-tr from-[#0071e3] to-[#4338ca] text-white flex items-center justify-center shadow-md shrink-0">
                <Monitor className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <span>Bộ Đề Thi Thử Trên Máy Tính</span>
            </h1>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
              Quản lý toàn bộ ngân hàng đề thi trắc nghiệm (Toán, Tiếng Anh có bài nghe AI Speech, Lí, Hóa, Sử...). 
              Hỗ trợ tải lên file Word (.docx), file văn bản, trộn đề tự động và mở trực tiếp cổng thi cho học sinh.
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => window.open("/thi-thu", "_blank")}
              className="px-4 sm:px-5 py-3 rounded-[20px] bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-800 dark:text-slate-200 font-bold text-xs sm:text-[13px] border border-slate-200 dark:border-slate-700 transition-all flex items-center gap-2 cursor-pointer shadow-xs active:scale-98"
            >
              <ExternalLink className="w-4 h-4 text-blue-500" />
              <span>Mở Cổng Thi Thử</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveSubTab("create");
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
        <div className="inline-flex p-1.5 rounded-[22px] liquid-taskbar liquid-panel shadow-sm">
          <button
            type="button"
            onClick={() => setActiveSubTab("exams")}
            className={`px-4 sm:px-5 py-2.5 rounded-[16px] text-xs sm:text-[13px] font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeSubTab === "exams"
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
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
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm"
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
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Upload className="w-4 h-4 text-emerald-500" />
            <span>Tải Lên / Soạn Đề Mới</span>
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
          className="self-end sm:self-auto p-2.5 rounded-full bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#0071e3] border border-slate-200 dark:border-slate-700 shadow-xs transition cursor-pointer"
          title="Tải lại toàn bộ dữ liệu"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-[#0071e3]" : ""}`} />
        </button>
      </div>

      {/* =========================================================================
          VIEW 1: EXAMS LIST
         ========================================================================= */}
      {activeSubTab === "exams" && (
        <div className="space-y-5">
          {/* Filters & Search Toolbar */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5 liquid-panel apple-panel p-3.5 rounded-[24px]">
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
                        ? "bg-[#0071e3] text-white shadow-sm scale-102"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>

            {/* Search Bar */}
            <div className="relative w-full lg:w-72 shrink-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Tìm tên đề, môn học, mã đề..."
                className="w-full bg-slate-50/80 dark:bg-slate-850/80 border border-slate-200/80 dark:border-slate-700/80 rounded-full pl-9 pr-4 py-2 text-xs font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-[#0071e3]/40 transition"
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
            <div className="liquid-card apple-card rounded-[28px] p-12 text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-500 mx-auto flex items-center justify-center">
                <BookOpen className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
                Không tìm thấy đề thi phù hợp
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Không có đề nào trùng khớp với bộ lọc môn hoặc từ khóa tìm kiếm. Bạn có thể nhấn nút "Thêm Đề Mới" để tải lên hoặc tạo đề thi mới.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredExams.map(exam => (
                <div
                  key={exam.id}
                  className="group liquid-card apple-card apple-card-hover rounded-[26px] p-5 sm:p-6 flex flex-col justify-between"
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
                      <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        Mã: {exam.examCode}
                      </span>
                    </div>

                    {/* Title (Clickable to open) */}
                    <h3
                      onClick={() => window.open(`/thi-thu/${exam.examCode}`, "_blank")}
                      className="text-sm font-black text-slate-900 dark:text-white leading-snug line-clamp-2 hover:text-[#0071e3] transition-colors cursor-pointer"
                      title="Bấm để mở làm bài thi"
                    >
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
                        <div className="flex items-center gap-1.5 text-purple-700 dark:text-purple-300 font-semibold text-[11px] bg-purple-50 dark:bg-purple-950/50 px-2.5 py-1 rounded-lg border border-purple-200 dark:border-purple-800 w-fit">
                          <Volume2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Có phần thi nghe (Listening)</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Bottom Controls */}
                  <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(exam)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                        exam.published
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 shadow-2xs"
                          : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200"
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${exam.published ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
                      <span>{exam.published ? "Đang mở thi" : "Tạm ẩn"}</span>
                    </button>

                    {/* Action buttons with crystal-clear text "Mở Đề Thi" & "Sửa Đề" */}
                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      <button
                        type="button"
                        onClick={() => window.open(`/thi-thu/${exam.examCode}`, "_blank")}
                        className="px-3 py-1.5 rounded-xl bg-[#0071e3] hover:bg-[#0077ed] active:bg-[#0062c4] text-white font-bold text-xs flex items-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer"
                        title="Mở đề thi trực tiếp trên máy tính"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Mở Đề Thi</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStartEditExam(exam)}
                        className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60 font-bold text-xs flex items-center gap-1.5 border border-amber-200 dark:border-amber-800 transition cursor-pointer"
                        title="Chỉnh sửa nội dung đề thi, câu hỏi và đáp án"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Sửa Đề</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenShuffleModal(exam)}
                        className="p-2 rounded-xl text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/50 transition cursor-pointer border border-transparent hover:border-purple-200"
                        title="Trộn đề và sinh các mã đề mới"
                      >
                        <Shuffle className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteExam(exam.id)}
                        className="p-2 rounded-xl text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition cursor-pointer"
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
        <div className="liquid-card apple-card rounded-[28px] overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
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
              <thead className="bg-slate-50 dark:bg-slate-850 text-slate-600 dark:text-slate-300 uppercase font-bold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="p-4 pl-6">SBD</th>
                  <th className="p-4">Thí Sinh</th>
                  <th className="p-4">Môn Thi</th>
                  <th className="p-4">Đề Thi</th>
                  <th className="p-4">Thời Gian</th>
                  <th className="p-4 pr-6 text-right">Điểm Số</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                {submissions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-10 text-center text-slate-400">
                      Chưa có lượt thi thử nào được ghi nhận. Học sinh có thể truy cập <strong>/thi-thu</strong> để bắt đầu làm bài!
                    </td>
                  </tr>
                ) : (
                  submissions.map(sub => (
                    <tr key={sub.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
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
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200"
                              : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200"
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
          VIEW 3: CREATE / UPLOAD EXAM VIEW (Crystal clear, non-murky, File Upload)
         ========================================================================= */}
      {activeSubTab === "create" && (
        <div className="space-y-6 max-w-5xl">
          {/* Editing Banner if modifying an existing exam */}
          {editingExamId && (
            <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-100">
                      Chế độ chỉnh sửa đề
                    </span>
                    <span className="font-bold text-xs text-amber-900 dark:text-amber-200">
                      Mã đề: {newExamCode}
                    </span>
                  </div>
                  <h4 className="text-sm font-black text-amber-950 dark:text-amber-100 mt-0.5">
                    Đang sửa đề: {newExamTitle || "Đề thi chưa đặt tên"}
                  </h4>
                  <p className="text-xs text-amber-700 dark:text-amber-300">
                    Thầy cô có thể sửa trực tiếp câu hỏi, thêm câu mới, đổi đáp án A/B/C/D và bấm "Lưu Cập Nhật Đề Thi" bên dưới.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCancelEdit}
                className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0 transition"
              >
                Hủy Chỉnh Sửa
              </button>
            </div>
          )}

          {/* Section 1: File Upload & Quick Presets */}
          <div className="liquid-card apple-card rounded-[28px] p-6 sm:p-8 space-y-6">
            <div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <FileUp className="w-5 h-5 text-[#0071e3]" />
                <span>Tải Lên Tệp Đề Thi (.docx, .doc, .txt, .json)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Không cần nhập tay! Thầy cô chỉ cần chọn hoặc kéo thả tệp đề thi (.docx, .doc, .txt, .json), hệ thống sẽ tự động bóc tách câu hỏi, phương án và đáp án chuẩn xác.
              </p>
            </div>

            {/* Drag and Drop Zone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={e => e.preventDefault()}
              onDrop={e => {
                e.preventDefault();
                const droppedFile = e.dataTransfer.files?.[0];
                if (droppedFile && fileInputRef.current) {
                  const dataTransfer = new DataTransfer();
                  dataTransfer.items.add(droppedFile);
                  fileInputRef.current.files = dataTransfer.files;
                  handleFileUpload({ target: { files: dataTransfer.files } } as any);
                }
              }}
              className="border-2 border-dashed border-blue-300 dark:border-blue-800/80 hover:border-[#0071e3] bg-blue-50/50 dark:bg-blue-950/20 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-[24px] p-8 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center gap-3"
            >
              <div className="w-16 h-16 rounded-full bg-white dark:bg-slate-800 shadow-sm flex items-center justify-center text-[#0071e3]">
                {isUploading ? (
                  <RefreshCw className="w-8 h-8 animate-spin" />
                ) : (
                  <Upload className="w-8 h-8" />
                )}
              </div>
              <div className="space-y-1">
                <p className="text-sm font-black text-slate-900 dark:text-white">
                  {uploadedFileName
                    ? `Tệp đã tải: ${uploadedFileName}`
                    : "Bấm vào đây để chọn tệp Word (.docx) hoặc kéo thả vào ô này"}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Hỗ trợ định dạng Microsoft Word (.docx, .doc), Text (.txt), và JSON đề thi
                </p>
              </div>
              <button
                type="button"
                className="mt-1 px-4 py-2 bg-[#0071e3] hover:bg-[#0077ed] text-white rounded-xl text-xs font-bold shadow-sm cursor-pointer transition-all active:scale-95"
              >
                Chọn tệp từ máy tính
              </button>
            </div>
          </div>

          {/* Section 2: Exam Meta Configurations */}
          <div className="liquid-card apple-card rounded-[28px] p-6 sm:p-8 space-y-5">
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              Cấu Hình Thông Tin Đề Thi
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Tên Đề Thi</label>
                <input
                  type="text"
                  value={newExamTitle}
                  onChange={e => setNewExamTitle(e.target.value)}
                  placeholder="Ví dụ: Đề Thi Thử Tốt Nghiệp THPT - Môn Toán (Đề Số 01)"
                  className="w-full bg-white dark:bg-slate-850 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0071e3]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Mã Đề Thi</label>
                <input
                  type="text"
                  value={newExamCode}
                  onChange={e => setNewExamCode(e.target.value)}
                  placeholder="101"
                  className="w-full bg-white dark:bg-slate-850 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-xs font-mono font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0071e3]"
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
                  className="w-full bg-white dark:bg-slate-850 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0071e3] cursor-pointer"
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
                  className="w-full bg-white dark:bg-slate-850 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0071e3]"
                />
              </div>

              <div className="space-y-1.5 flex items-end">
                <label className="flex items-center gap-2.5 px-3 py-2.5 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer w-full hover:bg-slate-100 transition">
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
              <div className="space-y-2 p-4 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 rounded-2xl">
                <label className="text-xs font-black text-purple-900 dark:text-purple-200 flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-purple-600" />
                  <span>Lời thoại phát âm chuẩn AI Speech (Transcript nghe cho thí sinh):</span>
                </label>
                <textarea
                  rows={3}
                  value={newExamListeningScript}
                  onChange={e => setNewExamListeningScript(e.target.value)}
                  placeholder="Dán đoạn hội thoại hoặc đoạn văn tiếng Anh để hệ thống tự động phát âm chuẩn bản ngữ cho học sinh nghe..."
                  className="w-full bg-white dark:bg-slate-900 border border-purple-200 dark:border-purple-700 rounded-xl p-3 text-xs font-medium text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
            )}
          </div>

          {/* Section 3: Questions Reviewer & Editor */}
          <div className="liquid-card apple-card rounded-[28px] p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-blue-500" />
                  <span>Danh Sách Câu Hỏi ({parsedQuestions.length} câu)</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Xem lại, sửa nội dung hoặc chọn phương án đúng trực tiếp
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSwitchToVisual}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    editorMode === "visual"
                      ? "bg-[#0071e3] text-white shadow-xs"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  Trực quan ({parsedQuestions.length})
                </button>
                <button
                  type="button"
                  onClick={() => setEditorMode("raw")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    editorMode === "raw"
                      ? "bg-[#0071e3] text-white shadow-xs"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  Mã thô (Raw)
                </button>
              </div>
            </div>

            {editorMode === "visual" ? (
              <div className="space-y-4">
                {parsedQuestions.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 dark:bg-slate-850 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
                    <p className="text-xs font-bold text-slate-500">Chưa có câu hỏi nào được nạp.</p>
                    <p className="text-xs text-slate-400 mt-1">Hãy tải tệp lên hoặc nhấn "Thêm câu hỏi mới" bên dưới.</p>
                  </div>
                ) : (
                  parsedQuestions.map((q, qIndex) => {
                    const qType = q.type || "mcq";
                    return (
                      <div
                        key={q.id || qIndex}
                        className="liquid-panel apple-panel rounded-2xl p-4 sm:p-5 space-y-4 transition-all"
                      >
                        {/* Top bar: Question number, Type selector, Action toolbar */}
                        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-3 py-1 bg-blue-50 dark:bg-blue-950/60 text-[#0071e3] font-black text-xs rounded-lg border border-blue-200 dark:border-blue-900 shadow-2xs">
                              Câu {q.number || qIndex + 1}
                            </span>

                            {/* Type selector */}
                            <select
                              value={qType}
                              onChange={e => {
                                const newType = e.target.value as any;
                                handleUpdateQuestion(qIndex, {
                                  type: newType,
                                  part:
                                    newType === "mcq"
                                      ? "I"
                                      : newType === "true_false"
                                      ? "II"
                                      : newType === "short_answer"
                                      ? "III"
                                      : "I",
                                  options:
                                    newType === "mcq"
                                      ? q.options?.length
                                        ? q.options
                                        : ["Phương án A", "Phương án B", "Phương án C", "Phương án D"]
                                      : undefined,
                                  tfStatements:
                                    newType === "true_false"
                                      ? q.tfStatements?.length
                                        ? q.tfStatements
                                        : [
                                            { id: "stmt-a", label: "a", text: "Ý khẳng định a", isCorrect: true },
                                            { id: "stmt-b", label: "b", text: "Ý khẳng định b", isCorrect: false },
                                            { id: "stmt-c", label: "c", text: "Ý khẳng định c", isCorrect: true },
                                            { id: "stmt-d", label: "d", text: "Ý khẳng định d", isCorrect: false }
                                          ]
                                      : undefined
                                });
                              }}
                              className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-800 dark:text-slate-200 outline-none cursor-pointer"
                            >
                              <option value="mcq">Trắc nghiệm 4 lựa chọn (Phần I)</option>
                              <option value="true_false">Đúng / Sai 4 ý a,b,c,d (Phần II)</option>
                              <option value="short_answer">Trả lời ngắn / Điền số (Phần III)</option>
                              <option value="essay">Tự luận / Viết đoạn văn</option>
                            </select>
                          </div>

                          {/* Quick Actions: Move Up, Move Down, Duplicate, Delete */}
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={qIndex === 0}
                              onClick={() => handleMoveQuestion(qIndex, "up")}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                              title="Di chuyển câu lên trên"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={qIndex === parsedQuestions.length - 1}
                              onClick={() => handleMoveQuestion(qIndex, "down")}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                              title="Di chuyển câu xuống dưới"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDuplicateQuestion(qIndex)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 cursor-pointer"
                              title="Nhân bản câu hỏi này"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteQuestion(qIndex)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition cursor-pointer"
                              title="Xóa câu hỏi này"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Passage (Đoạn văn đọc hiểu) - Collapsible/Editable */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                              <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                              <span>Đoạn văn đọc hiểu dùng chung (nếu là bài đọc hiểu):</span>
                            </label>
                            {q.passageText && (
                              <button
                                type="button"
                                onClick={() => {
                                  setParsedQuestions(prev =>
                                    prev.map((item, idx) => {
                                      if (idx >= qIndex && idx <= qIndex + 4) {
                                        return { ...item, passageText: q.passageText };
                                      }
                                      return item;
                                    })
                                  );
                                  showAppleNotification({
                                    title: "Đã Áp Dụng Bài Đọc",
                                    message: `Đoạn văn đọc hiểu đã được gắn tự động cho các câu từ ${qIndex + 1} đến ${Math.min(
                                      qIndex + 5,
                                      parsedQuestions.length
                                    )}.`,
                                    type: "success",
                                    duration: 2500
                                  });
                                }}
                                className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                              >
                                Áp dụng bài đọc cho 5 câu tiếp theo
                              </button>
                            )}
                          </div>
                          <textarea
                            rows={q.passageText ? 3 : 1}
                            value={q.passageText || ""}
                            onChange={e => handleUpdateQuestion(qIndex, { passageText: e.target.value })}
                            placeholder="Để trống nếu không có bài đọc hiểu. Dán đoạn trích hoặc bài đọc tiếng Anh/văn học tại đây..."
                            className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-1 focus:ring-indigo-500 font-sans"
                          />
                        </div>

                        {/* Question Text Prompt */}
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Đề bài / Nội dung câu hỏi:
                          </label>
                          <textarea
                            rows={2}
                            value={q.question}
                            onChange={e => handleUpdateQuestion(qIndex, { question: e.target.value })}
                            placeholder="Nội dung câu hỏi..."
                            className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0071e3] font-medium"
                          />
                        </div>

                        {/* Image Attachment (Đồ thị / Bảng biến thiên / Hình vẽ) */}
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <ImageIcon className="w-3.5 h-3.5 text-blue-500" />
                            <span>Link ảnh minh họa / Đồ thị hàm số / Bảng biến thiên (nếu có):</span>
                          </label>
                          <input
                            type="text"
                            value={q.imageUrl || ""}
                            onChange={e => handleUpdateQuestion(qIndex, { imageUrl: e.target.value })}
                            placeholder="https://... hoặc data:image/... (Để trống nếu không có)"
                            className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-1 focus:ring-blue-500 font-mono text-[11px]"
                          />
                          {q.imageUrl && (
                            <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center gap-3">
                              <img
                                src={q.imageUrl}
                                alt="Minh họa"
                                className="h-16 max-w-xs object-contain rounded-lg border border-slate-200 dark:border-slate-700 bg-white"
                                referrerPolicy="no-referrer"
                              />
                              <span className="text-[11px] text-slate-500 font-medium">Xem trước ảnh đính kèm</span>
                            </div>
                          )}
                        </div>

                        {/* Options / Answer Editors based on question type */}
                        {qType === "mcq" && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                4 Phương án lựa chọn (Bấm vào chữ cái A/B/C/D để chọn làm đáp án đúng):
                              </label>
                              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Đáp án đúng: {["A", "B", "C", "D"][q.correctAnswer ?? 0]}</span>
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {(q.options || ["", "", "", ""]).map((opt, optIndex) => {
                                const letters = ["A", "B", "C", "D"];
                                const isCorrect = q.correctAnswer === optIndex;
                                return (
                                  <div
                                    key={optIndex}
                                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border transition-all ${
                                      isCorrect
                                        ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 dark:border-emerald-600 ring-2 ring-emerald-500/20 shadow-xs"
                                        : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateQuestion(qIndex, { correctAnswer: optIndex })}
                                      className={`w-7 h-7 rounded-lg font-black text-xs flex items-center justify-center shrink-0 cursor-pointer shadow-xs transition-transform active:scale-90 ${
                                        isCorrect
                                          ? "bg-emerald-600 text-white"
                                          : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700"
                                      }`}
                                      title="Bấm để đặt làm đáp án đúng"
                                    >
                                      {letters[optIndex]}
                                    </button>
                                    <input
                                      type="text"
                                      value={opt}
                                      onChange={e => {
                                        const newOpts = [...(q.options || [])];
                                        newOpts[optIndex] = e.target.value;
                                        handleUpdateQuestion(qIndex, { options: newOpts });
                                      }}
                                      className="w-full bg-transparent text-xs text-slate-900 dark:text-white outline-none font-medium placeholder:text-slate-400"
                                      placeholder={`Nội dung phương án ${letters[optIndex]}`}
                                    />
                                    {isCorrect && (
                                      <span className="hidden sm:inline text-[10px] font-black uppercase text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/60 shrink-0">
                                        ĐÚNG
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {qType === "true_false" && (
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                              4 Mệnh đề Đúng / Sai (Phần II - Thí sinh chọn Đúng hoặc Sai cho mỗi ý):
                            </label>
                            <div className="space-y-2">
                              {(
                                q.tfStatements || [
                                  { id: "stmt-a", label: "a", text: "", isCorrect: true },
                                  { id: "stmt-b", label: "b", text: "", isCorrect: false },
                                  { id: "stmt-c", label: "c", text: "", isCorrect: true },
                                  { id: "stmt-d", label: "d", text: "", isCorrect: false }
                                ]
                              ).map((stmt, sIdx) => (
                                <div
                                  key={stmt.id || sIdx}
                                  className="flex items-center gap-2 p-2 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700"
                                >
                                  <span className="w-6 h-6 rounded-md bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-bold text-xs flex items-center justify-center shrink-0">
                                    {stmt.label})
                                  </span>
                                  <input
                                    type="text"
                                    value={stmt.text}
                                    onChange={e => {
                                      const stmts = [...(q.tfStatements || [])];
                                      stmts[sIdx] = { ...stmts[sIdx], text: e.target.value };
                                      handleUpdateQuestion(qIndex, { tfStatements: stmts });
                                    }}
                                    placeholder={`Nội dung mệnh đề ${stmt.label}...`}
                                    className="w-full bg-transparent text-xs text-slate-900 dark:text-white outline-none font-medium"
                                  />
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const stmts = [...(q.tfStatements || [])];
                                        stmts[sIdx] = { ...stmts[sIdx], isCorrect: true };
                                        handleUpdateQuestion(qIndex, { tfStatements: stmts });
                                      }}
                                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                                        stmt.isCorrect
                                          ? "bg-emerald-600 text-white"
                                          : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                                      }`}
                                    >
                                      ĐÚNG
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const stmts = [...(q.tfStatements || [])];
                                        stmts[sIdx] = { ...stmts[sIdx], isCorrect: false };
                                        handleUpdateQuestion(qIndex, { tfStatements: stmts });
                                      }}
                                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                                        !stmt.isCorrect
                                          ? "bg-rose-600 text-white"
                                          : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                                      }`}
                                    >
                                      SAI
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {qType === "short_answer" && (
                          <div className="space-y-1.5 p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800">
                            <label className="text-xs font-bold text-amber-900 dark:text-amber-200">
                              Đáp án chuẩn (Số nguyên, phân số hoặc số thập phân, ví dụ: 50 hoặc 3.14):
                            </label>
                            <input
                              type="text"
                              value={q.shortAnswerKey || ""}
                              onChange={e => handleUpdateQuestion(qIndex, { shortAnswerKey: e.target.value })}
                              placeholder="Nhập giá trị đáp án đúng chính xác..."
                              className="w-full max-w-sm bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-500"
                            />
                          </div>
                        )}

                        {qType === "essay" && (
                          <div className="space-y-3 p-3 bg-purple-50 dark:bg-purple-950/40 rounded-xl border border-purple-200 dark:border-purple-800">
                            <div className="flex items-center gap-3">
                              <label className="text-xs font-bold text-purple-900 dark:text-purple-200">
                                Số từ tối thiểu yêu cầu:
                              </label>
                              <input
                                type="number"
                                value={q.essayMinWords || 200}
                                onChange={e => handleUpdateQuestion(qIndex, { essayMinWords: Number(e.target.value) })}
                                className="w-24 bg-white dark:bg-slate-900 border border-purple-300 dark:border-purple-700 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-900 dark:text-white outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-purple-900 dark:text-purple-200">
                                Hướng dẫn chấm / Dàn ý đáp án biểu điểm:
                              </label>
                              <textarea
                                rows={2}
                                value={q.essayRubric || ""}
                                onChange={e => handleUpdateQuestion(qIndex, { essayRubric: e.target.value })}
                                placeholder="Dàn ý chấm điểm cho giáo viên hoặc chấm bài..."
                                className="w-full bg-white dark:bg-slate-900 border border-purple-300 dark:border-purple-700 rounded-xl p-2 text-xs text-slate-900 dark:text-white outline-none"
                              />
                            </div>
                          </div>
                        )}

                        {/* Explanation & Points */}
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                          <div className="sm:col-span-3 space-y-1">
                            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                              Lời giải chi tiết / Hướng dẫn giải:
                            </label>
                            <input
                              type="text"
                              value={q.explanation || ""}
                              onChange={e => handleUpdateQuestion(qIndex, { explanation: e.target.value })}
                              placeholder="Lời giải chi tiết hiển thị khi học sinh xem lại bài thi..."
                              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-700 dark:text-slate-300 outline-none focus:ring-1 focus:ring-blue-500 font-medium"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                              Điểm câu:
                            </label>
                            <input
                              type="number"
                              step="0.05"
                              value={q.points || 0.25}
                              onChange={e => handleUpdateQuestion(qIndex, { points: Number(e.target.value) })}
                              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}

                <button
                  type="button"
                  onClick={handleAddQuestion}
                  className="w-full py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 rounded-2xl text-xs font-bold border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-2 cursor-pointer transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm Câu Hỏi Mới</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <textarea
                  rows={12}
                  value={newExamRawQuestionsText}
                  onChange={e => setNewExamRawQuestionsText(e.target.value)}
                  placeholder="Câu 1: Cho hàm số y = f(x)...&#10;A. 5&#10;B. 10&#10;C. 15&#10;D. 20&#10;Đáp án: A&#10;&#10;Câu 2: Một vật dao động điều hòa...&#10;A. T = 0.4s&#10;B. T = 0.2s&#10;C. T = 0.5s&#10;D. T = 1s&#10;Đáp án: B"
                  className="w-full bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 rounded-2xl p-4 text-xs font-mono text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0071e3] leading-relaxed"
                />
              </div>
            )}

            {/* Bottom Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={editingExamId ? handleCancelEdit : () => setActiveSubTab("exams")}
                className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs cursor-pointer hover:bg-slate-200 transition"
              >
                {editingExamId ? "Hủy Chỉnh Sửa" : "Hủy bỏ"}
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={handlePublishExam}
                className="px-6 py-2.5 rounded-xl bg-[#0071e3] hover:bg-[#0077ed] text-white font-bold text-xs shadow-md cursor-pointer flex items-center gap-2 active:scale-98 transition disabled:opacity-50"
              >
                {isLoading ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4 text-amber-300" />
                )}
                <span>
                  {editingExamId ? "Lưu Cập Nhật Đề Thi" : "Đồng Bộ & Xuất Bản Đề Thi Thử"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          SHUFFLE EXAM MODAL (Trộn Đề & Đổi Mã)
         ========================================================================= */}
      {shuffleModalOpen && shuffleTargetExam && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="liquid-modal max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-950/80 text-purple-600 flex items-center justify-center">
                  <Shuffle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Trộn Đề Thi & Tạo Mã Đề Mới
                  </h3>
                  <p className="text-xs text-slate-500">
                    Đề gốc: {shuffleTargetExam.title} (Mã: {shuffleTargetExam.examCode})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShuffleModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 dark:text-slate-300">
                  Các mã đề muốn sinh (cách nhau bằng dấu phẩy):
                </label>
                <input
                  type="text"
                  value={shuffleNewCodesInput}
                  onChange={e => setShuffleNewCodesInput(e.target.value)}
                  placeholder="102, 103, 104"
                  className="w-full bg-white dark:bg-slate-850 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500"
                />
                <p className="text-[11px] text-slate-400">
                  Ví dụ: nhập "102, 103, 104" để tạo ngay 3 đề thi hoán vị mới.
                </p>
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shuffleQuestions}
                    onChange={e => setShuffleQuestions(e.target.checked)}
                    className="rounded text-purple-600 focus:ring-purple-500"
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Đảo ngẫu nhiên thứ tự các câu hỏi (1..N)
                  </span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shuffleChoices}
                    onChange={e => setShuffleChoices(e.target.checked)}
                    className="rounded text-purple-600 focus:ring-purple-500"
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Đảo ngẫu nhiên các phương án A, B, C, D (tự động cập nhật đáp án đúng)
                  </span>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShuffleModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-bold text-xs cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={handleExecuteShuffle}
                className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold text-xs flex items-center gap-2 cursor-pointer shadow-sm"
              >
                {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Shuffle className="w-4 h-4" />}
                <span>Tiến Hành Trộn & Xuất Bản</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
