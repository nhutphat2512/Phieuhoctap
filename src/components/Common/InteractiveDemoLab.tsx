import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  QrCode,
  ShieldCheck,
  Cpu,
  Send,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCcw,
  Smartphone,
  Eye,
  FileCheck,
  CreditCard,
  Layers,
  Fingerprint,
  FileText,
  Activity,
  Bot,
  Zap,
  Volume2,
  Copy,
  Check,
  Flame,
  ShieldAlert,
  ArrowRight
} from "lucide-react";
import { sha256Sync } from "../../utils/hash";
import { DataChunkingService } from "../../services/dataChunkingService";

interface DemoLabProps {
  initialTab?: "sharding" | "qr_attendance" | "anticheat" | "ai_grading" | "vietqr";
  onClose?: () => void;
}

export function InteractiveDemoLab({ initialTab = "sharding", onClose }: DemoLabProps) {
  const [activeTab, setActiveTab] = useState<"sharding" | "qr_attendance" | "anticheat" | "ai_grading" | "vietqr">(initialTab);

  // 🧪 1. State for Data Sharding Lab
  const [shardingInput, setShardingInput] = useState<string>(
    JSON.stringify({
      teacher: "ThS. Đoàn Nhựt Phát",
      class: "Toán 12 Chuyên - Lớp Nâng Cao",
      bankAccount: "Vietcombank • 9876543210",
      confidentialToken: "sec_tok_9918274a81bcfe48",
      studentsCount: 35
    }, null, 2)
  );
  const [shardedResult, setShardedResult] = useState<any>(null);
  const [isShardingProcessing, setIsShardingProcessing] = useState(false);
  const [selectedChunkIndex, setSelectedChunkIndex] = useState<number>(0);

  // 🧪 2. State for QR Attendance Simulator
  const [selectedStudent, setSelectedStudent] = useState({
    id: "HS-0912",
    name: "Nguyễn Minh Quân",
    class: "Toán 12A1",
    remainingSessions: 8,
    parentPhone: "0912.345.678"
  });
  const [qrScanState, setQrScanState] = useState<"idle" | "scanning" | "success">("idle");
  const [attendanceLog, setAttendanceLog] = useState<Array<{ id: string; name: string; time: string; status: string }>>([
    { id: "HS-0901", name: "Trần Bảo Ngọc", time: "17:45", status: "Đúng giờ" },
    { id: "HS-0905", name: "Lê Đức Huy", time: "17:48", status: "Đúng giờ" }
  ]);
  const [sentZaloAlert, setSentZaloAlert] = useState<any>(null);

  // 🧪 3. State for Anti-Cheat EOS Chamber
  const [violationCount, setViolationCount] = useState<number>(0);
  const [violationLogs, setViolationLogs] = useState<string[]>([]);
  const [isExamLocked, setIsExamLocked] = useState<boolean>(false);
  const [examStatusMsg, setExamStatusMsg] = useState<string>("Phòng thi đang được giám sát chặt chẽ (Fullscreen & Anti-Tab Lock).");

  // 🧪 4. State for AI Grading Lab
  const [selectedSubject, setSelectedSubject] = useState<"math" | "literature" | "english">("math");
  const [studentAnswer, setStudentAnswer] = useState<string>(
    "Câu 1: Tính tích phân I = ∫(0->1) x*e^x dx.\nBài làm của học sinh:\nĐặt u = x => du = dx\ndv = e^x dx => v = e^x\n=> I = [x*e^x](0->1) - ∫(0->1) e^x dx\n=> I = (1*e^1 - 0) - (e^1 - e^0)\n=> I = e - e + 1 = 1."
  );
  const [aiAnalysisResult, setAiAnalysisResult] = useState<any>(null);
  const [isAiGrading, setIsAiGrading] = useState(false);

  // 🧪 5. State for VietQR Generator
  const [vietQrStudentName, setVietQrStudentName] = useState("Võ Hoàng Yến");
  const [vietQrAmount, setVietQrAmount] = useState(1200000);
  const [vietQrNote, setVietQrNote] = useState("HP THANG 9 VO HOANG YEN");
  const [isPaymentSimulated, setIsPaymentSimulated] = useState(false);

  // Run initial sharding demo
  useEffect(() => {
    runShardingExperiment();
  }, []);

  const runShardingExperiment = () => {
    setIsShardingProcessing(true);
    setTimeout(() => {
      try {
        const sharded = DataChunkingService.shardData(shardingInput, 128); // 128B chunks for visual clarity
        setShardedResult(sharded);
        setSelectedChunkIndex(0);
      } catch (e) {
        console.error("Sharding error:", e);
      }
      setIsShardingProcessing(false);
    }, 400);
  };

  const handleSimulateQrScan = () => {
    setQrScanState("scanning");
    setSentZaloAlert(null);

    setTimeout(() => {
      setQrScanState("success");
      const timeStr = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
      
      const newLog = {
        id: selectedStudent.id,
        name: selectedStudent.name,
        time: timeStr,
        status: "Đã điểm danh (-1 buổi)"
      };

      setAttendanceLog(prev => [newLog, ...prev.slice(0, 4)]);
      
      setSentZaloAlert({
        phone: selectedStudent.parentPhone,
        student: selectedStudent.name,
        time: timeStr,
        remaining: selectedStudent.remainingSessions - 1,
        message: `[EduApp Thông Báo] Kính gửi Phụ huynh, học sinh ${selectedStudent.name} đã vào lớp lúc ${timeStr}. Số buổi học còn lại: ${selectedStudent.remainingSessions - 1} buổi. Xem sổ liên lạc trực tuyến: https://eduapp.vn/sl/${selectedStudent.id}`
      });
    }, 900);
  };

  const handleTriggerViolation = (type: "tab_switch" | "shortcut" | "devtools" | "screenshot") => {
    if (isExamLocked) return;

    let desc = "";
    if (type === "tab_switch") desc = "Cố tình chuyển sang tab khác / Rời khỏi cửa sổ thi";
    if (type === "shortcut") desc = "Bấm tổ hợp phím cấm (Alt+Tab / Win+D / Ctrl+C)";
    if (type === "devtools") desc = "Cố mở DevTools / F12 để can thiệp mã nguồn";
    if (type === "screenshot") desc = "Nhấn phím PrintScreen / Chụp màn hình đề thi";

    const nextCount = violationCount + 1;
    setViolationCount(nextCount);
    const timeStr = new Date().toLocaleTimeString("vi-VN");
    setViolationLogs(prev => [`[${timeStr}] Vi phạm: ${desc}`, ...prev]);

    if (nextCount >= 3) {
      setIsExamLocked(true);
      setExamStatusMsg("BÀI THI ĐÃ BỊ KHÓA DO VI PHẠM QUY CHẾ 3 LẦN! Tự động nộp bài và lưu bằng chứng lên máy chủ.");
    } else {
      setExamStatusMsg(`CẢNH BÁO VI PHẠM (${nextCount}/3): ${desc}. Nếu vi phạm 3 lần, bài thi sẽ tự động khóa.`);
    }
  };

  const handleResetExamChamber = () => {
    setViolationCount(0);
    setViolationLogs([]);
    setIsExamLocked(false);
    setExamStatusMsg("Phòng thi đang được giám sát chặt chẽ (Fullscreen & Anti-Tab Lock).");
  };

  const handleRunAiGrading = () => {
    setIsAiGrading(true);
    setTimeout(() => {
      if (selectedSubject === "math") {
        setAiAnalysisResult({
          score: 10,
          maxScore: 10,
          criteria: [
            { name: "Phương pháp nguyên hàm từng phần", score: "4.0/4.0", status: "pass", note: "Đặt u và dv chính xác" },
            { name: "Biến đổi & tính toán phân thức", score: "4.0/4.0", status: "pass", note: "Thế cận đúng thứ tự, không nhầm dấu" },
            { name: "Trình bày logic sư phạm", score: "2.0/2.0", status: "pass", note: "Rõ ràng, mạch lạc, kết quả I = 1 chuẩn xác" }
          ],
          aiFeedback: "Học sinh nắm rất vững phương pháp tích phân từng phần. Tốc độ suy luận và kỹ năng triệt tiêu cận e - e = 0 rất tốt. Đạt điểm tối đa."
        });
      } else if (selectedSubject === "english") {
        setAiAnalysisResult({
          score: 9.0,
          maxScore: 10,
          criteria: [
            { name: "Grammar & Sentence Structure", score: "3.5/4.0", status: "pass", note: "Sử dụng đúng thì hoàn thành và câu bị động" },
            { name: "Lexical Resource (Vocabulary)", score: "3.5/4.0", status: "pass", note: "Dùng từ vựng phong phú, học thuật (B2-C1)" },
            { name: "Cohesion & Coherence", score: "2.0/2.0", status: "pass", note: "Liên kết câu mạch lạc, có từ nối tự nhiên" }
          ],
          aiFeedback: "Bài làm xuất sắc, ngữ pháp chặt chẽ. Cần lưu ý thêm dấu phẩy sau các trạng từ đầu câu để bài viết hoàn hảo hơn."
        });
      } else {
        setAiAnalysisResult({
          score: 8.5,
          maxScore: 10,
          criteria: [
            { name: "Luận điểm & Dẫn chứng", score: "4.0/4.0", status: "pass", note: "Dẫn chứng xác thực, bám sát tác phẩm" },
            { name: "Cảm thụ & Phân tích nghệ thuật", score: "3.0/4.0", status: "pass", note: "Cảm xúc chân thực, liên hệ thực tế tốt" },
            { name: "Chính tả & Diễn đạt", score: "1.5/2.0", status: "pass", note: "Văn phong mượt mà, lưu ý tránh lặp từ" }
          ],
          aiFeedback: "Bài viết giàu cảm xúc, có chiều sâu suy nghĩ. Giáo viên nên khuyến khích học sinh phát huy góc nhìn sáng tạo ở phần kết bài."
        });
      }
      setIsAiGrading(false);
    }, 800);
  };

  return (
    <div className="w-full min-w-0 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden flex flex-col">
      {/* Header Banner */}
      <div className="p-4 sm:p-6 bg-gradient-to-r from-indigo-900 via-indigo-800 to-purple-900 text-white relative overflow-hidden shrink-0">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="p-1.5 sm:p-2 rounded-xl bg-white/10 backdrop-blur-md text-amber-300">
                <Sparkles className="w-5 h-5 sm:w-6 sm:h-6" />
              </span>
              <h2 className="text-lg sm:text-xl md:text-2xl font-black tracking-tight">
                Phòng Thí Nghiệm & Trải Nghiệm Thực Nghiệm (Demo Lab)
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-indigo-200 max-w-2xl leading-relaxed">
              Trải nghiệm thực tế các công nghệ cốt lõi của hệ thống: Bảo mật băm phân đoạn (Sharding), Điểm danh QR tự động, Phòng thi chống gian lận EOS, Trợ lý AI chấm bài và VietQR tự động khớp học phí.
            </p>
          </div>

          {onClose && (
            <button
              onClick={onClose}
              className="self-start md:self-center px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/15 cursor-pointer whitespace-nowrap"
            >
              Đóng Thực Nghiệm
            </button>
          )}
        </div>

        {/* Experiment Navigation Tabs */}
        <div className="mt-4 pt-3 border-t border-white/15 flex gap-2 overflow-x-auto no-scrollbar scroll-smooth">
          <button
            onClick={() => setActiveTab("sharding")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
              activeTab === "sharding"
                ? "bg-amber-400 text-slate-950 shadow-md font-extrabold"
                : "bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            1. Băm Nhỏ Dữ Liệu (Sharding)
          </button>

          <button
            onClick={() => setActiveTab("qr_attendance")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
              activeTab === "qr_attendance"
                ? "bg-emerald-400 text-slate-950 shadow-md font-extrabold"
                : "bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            2. Điểm Danh QR & Zalo Tức Thì
          </button>

          <button
            onClick={() => setActiveTab("anticheat")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
              activeTab === "anticheat"
                ? "bg-rose-400 text-slate-950 shadow-md font-extrabold"
                : "bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            3. Phòng Thi Chống Gian Lận EOS
          </button>

          <button
            onClick={() => setActiveTab("ai_grading")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
              activeTab === "ai_grading"
                ? "bg-cyan-400 text-slate-950 shadow-md font-extrabold"
                : "bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            4. Trợ Lý AI Chấm Bài
          </button>

          <button
            onClick={() => setActiveTab("vietqr")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
              activeTab === "vietqr"
                ? "bg-teal-400 text-slate-950 shadow-md font-extrabold"
                : "bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            5. VietQR Tự Động Khớp Học Phí
          </button>
        </div>
      </div>

      {/* Main Experiment Body */}
      <div className="p-4 sm:p-6 space-y-6 overflow-y-auto max-h-[75vh]">
        {/* ========================================================================= */}
        {/* 🧪 THỰC NGHIỆM 1: DATA SHARDING & ANTI-RAM EXTRACTION                    */}
        {/* ========================================================================= */}
        {activeTab === "sharding" && (
          <div className="space-y-5 animate-in fade-in duration-300">
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-slate-800 dark:text-amber-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="p-2 rounded-xl bg-amber-500 text-white shrink-0 mt-0.5">
                  <Fingerprint className="w-5 h-5" />
                </span>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Nguyên Lý Băm Nhỏ Phân Đoạn & Chữ Ký SHA-256 (Cryptographic Sharding)
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">
                    Thay vì lưu trữ dữ liệu nhạy cảm dưới dạng chuỗi liền mạch trong bộ nhớ (dễ bị tấn công Memory Dump/RAM Extraction), hệ thống tự động băm nhỏ payload thành các Block độc lập 128B - 512B được gắn chữ ký số SHA-256 riêng biệt.
                  </p>
                </div>
              </div>

              <button
                onClick={runShardingExperiment}
                disabled={isShardingProcessing}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer shrink-0"
              >
                <Play className={`w-3.5 h-3.5 ${isShardingProcessing ? "animate-spin" : ""}`} />
                Chạy Băm Lại Payload
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Input Payload Panel */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-indigo-500" />
                    Dữ Liệu Thô Trước Khi Băm (Raw Payload):
                  </label>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {shardingInput.length} bytes
                  </span>
                </div>

                <textarea
                  value={shardingInput}
                  onChange={(e) => setShardingInput(e.target.value)}
                  rows={8}
                  className="w-full p-3 text-xs font-mono rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 outline-hidden focus:border-indigo-500"
                  placeholder="Nhập chuỗi văn bản bất kỳ để băm nhỏ..."
                />

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      setShardingInput(JSON.stringify({ user: "Nguyễn Văn A", role: "teacher", bank: "MBBank", token: "mb_secure_88192" }, null, 2));
                    }}
                    className="px-2.5 py-1 text-[11px] rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                  >
                    Mẫu 1: Dữ liệu giáo viên
                  </button>
                  <button
                    onClick={() => {
                      setShardingInput(JSON.stringify({ exam: "TOAN-HK2", questions: 50, secretKey: "exam_pass_2026", maxViolations: 3 }, null, 2));
                    }}
                    className="px-2.5 py-1 text-[11px] rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                  >
                    Mẫu 2: Đề thi bảo mật
                  </button>
                </div>
              </div>

              {/* Sharded Chunks Output Panel */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-emerald-500" />
                    Các Phân Mảnh Block Sau Khi Băm (Sharded Blocks):
                  </label>
                  {shardedResult && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300">
                      {shardedResult.totalChunks} Chunks • SHA-256
                    </span>
                  )}
                </div>

                {shardedResult ? (
                  <div className="space-y-3">
                    {/* Chunk Selectors */}
                    <div className="flex gap-1.5 overflow-x-auto pb-1">
                      {shardedResult.chunks?.map((c: any, idx: number) => (
                        <button
                          key={c.id}
                          onClick={() => setSelectedChunkIndex(idx)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                            selectedChunkIndex === idx
                              ? "bg-emerald-600 text-white shadow-xs"
                              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800"
                          }`}
                        >
                          Chunk #{idx + 1}
                        </button>
                      ))}
                    </div>

                    {/* Selected Chunk Details */}
                    {shardedResult.chunks?.[selectedChunkIndex] && (
                      <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                        <div className="flex justify-between items-center text-[11px] pb-1 border-b border-slate-100 dark:border-slate-800">
                          <span className="text-slate-400 font-bold">MÃ BLOCK ID:</span>
                          <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold">
                            {shardedResult.chunks[selectedChunkIndex].id}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">CHỮ KÝ SHA-256:</span>
                          <span className="font-mono text-emerald-600 dark:text-emerald-400 text-[11px] break-all block">
                            {shardedResult.chunks[selectedChunkIndex].checksum}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">PAYLOAD PHÂN ĐOẠN ĐƯỢC BẢO VỆ:</span>
                          <pre className="p-2 rounded-lg bg-slate-100 dark:bg-slate-950 font-mono text-[11px] text-slate-800 dark:text-slate-200 overflow-x-auto max-h-24">
                            {shardedResult.chunks[selectedChunkIndex].payload}
                          </pre>
                        </div>
                      </div>
                    )}

                    {/* Reassembly Checksum */}
                    <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between text-xs">
                      <span className="text-emerald-800 dark:text-emerald-200 font-semibold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Toàn vẹn Checksum tổng:
                      </span>
                      <span className="font-mono text-emerald-700 dark:text-emerald-300 font-bold">
                        {shardedResult.overallChecksum?.substring(0, 16)}... (100% Khớp)
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="p-8 text-center text-xs text-slate-400">Đang chuẩn bị phân mảnh...</div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 🧪 THỰC NGHIỆM 2: LIVE QR ATTENDANCE & ZALO ALERT SIMULATOR              */}
        {/* ========================================================================= */}
        {activeTab === "qr_attendance" && (
          <div className="space-y-5 animate-in fade-in duration-300">
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-slate-800 dark:text-emerald-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="p-2 rounded-xl bg-emerald-500 text-white shrink-0 mt-0.5">
                  <QrCode className="w-5 h-5" />
                </span>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Mô Phỏng Điểm Danh Bằng QR & Bắn Tin Zalo Phụ Huynh Tức Thì
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">
                    Học sinh đưa thẻ học sinh / mã QR trước camera lớp học. Hệ thống nhận diện dưới 0.3s, tự trừ 1 buổi học trong gói và gửi tin nhắn cập nhật trạng thái đến điện thoại phụ huynh.
                  </p>
                </div>
              </div>

              <button
                onClick={handleSimulateQrScan}
                disabled={qrScanState === "scanning"}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer shrink-0"
              >
                <Zap className={`w-3.5 h-3.5 ${qrScanState === "scanning" ? "animate-spin" : ""}`} />
                {qrScanState === "scanning" ? "Đang Quét Camera..." : "Thử Quét Mã QR Học Sinh"}
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Virtual Scanner Card */}
              <div className="p-4 rounded-2xl bg-slate-900 text-white flex flex-col items-center justify-center text-center relative overflow-hidden border border-slate-800 min-h-[260px]">
                <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/10 to-transparent pointer-events-none" />
                
                {qrScanState === "scanning" ? (
                  <div className="space-y-3">
                    <div className="relative w-28 h-28 mx-auto border-2 border-dashed border-emerald-400 rounded-2xl flex items-center justify-center animate-pulse">
                      <QrCode className="w-16 h-16 text-emerald-400 animate-bounce" />
                      <div className="absolute left-0 right-0 h-0.5 bg-emerald-400 shadow-lg shadow-emerald-400 animate-ping" />
                    </div>
                    <p className="text-xs font-bold text-emerald-300">Đang đọc mã định danh học sinh...</p>
                  </div>
                ) : qrScanState === "success" ? (
                  <div className="space-y-2 animate-in zoom-in-95 duration-200">
                    <div className="w-12 h-12 mx-auto rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30">
                      <Check className="w-6 h-6 stroke-[3]" />
                    </div>
                    <h4 className="text-sm font-bold text-white">Điểm Danh Thành Công!</h4>
                    <p className="text-xs text-emerald-300 font-semibold">{selectedStudent.name} ({selectedStudent.id})</p>
                    <p className="text-[11px] text-slate-400">Đã cập nhật số buổi: {selectedStudent.remainingSessions - 1} buổi còn lại</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="w-24 h-24 mx-auto border border-white/20 rounded-2xl flex items-center justify-center bg-white/5">
                      <QrCode className="w-12 h-12 text-slate-400" />
                    </div>
                    <p className="text-xs text-slate-300">Sẵn sàng nhận diện mã QR</p>
                  </div>
                )}
              </div>

              {/* Instant Zalo Message Dispatch */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Send className="w-4 h-4 text-blue-500" />
                      Tin Nhắn Gửi Phụ Huynh (Zalo / SMS):
                    </label>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-300">
                      Real-time Dispatch
                    </span>
                  </div>

                  {sentZaloAlert ? (
                    <div className="p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 space-y-2 text-xs">
                      <div className="flex justify-between items-center text-[11px] font-bold text-blue-900 dark:text-blue-200 pb-1 border-b border-blue-200/60 dark:border-blue-800">
                        <span>Gửi tới: {sentZaloAlert.phone}</span>
                        <span className="text-emerald-600 dark:text-emerald-400">Đã chuyển giao ✓</span>
                      </div>
                      <p className="text-slate-700 dark:text-slate-200 leading-relaxed text-[11px]">
                        {sentZaloAlert.message}
                      </p>
                    </div>
                  ) : (
                    <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                      Bấm nút "Thử Quét Mã QR" để xem nội dung tin nhắn tự động sinh ra và gửi tới phụ huynh.
                    </div>
                  )}
                </div>

                <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Tự động khấu trừ buổi: <strong>Có</strong></span>
                  <span>Đồng bộ mây: <strong>Tức thì</strong></span>
                </div>
              </div>

              {/* Attendance Live Log */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 mb-3">
                  <Activity className="w-4 h-4 text-emerald-500" />
                  Nhật Ký Chuyên Cần Lớp Học:
                </label>

                <div className="space-y-2 overflow-y-auto max-h-48">
                  {attendanceLog.map((log, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white truncate">{log.name}</div>
                        <div className="text-[10px] text-slate-400">{log.id} • {log.time}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold shrink-0">
                        {log.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 🧪 THỰC NGHIỆM 3: ANTI-CHEAT EOS LOCKDOWN CHAMBER                       */}
        {/* ========================================================================= */}
        {activeTab === "anticheat" && (
          <div className="space-y-5 animate-in fade-in duration-300">
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-slate-800 dark:text-rose-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="p-2 rounded-xl bg-rose-500 text-white shrink-0 mt-0.5">
                  <ShieldAlert className="w-5 h-5" />
                </span>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Mô Phỏng Phòng Thi Khóa Chống Gian Lận (EOS Anti-Cheat Lockdown)
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">
                    Hệ thống giám sát toàn diện: Bắt sự kiện chuyển tab, phím tắt Alt+Tab, mở DevTools F12 và chụp màn hình. Quá 3 lần vi phạm sẽ tự động thu bài và khóa quyền làm bài.
                  </p>
                </div>
              </div>

              <button
                onClick={handleResetExamChamber}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Đặt Lại Phòng Thi
              </button>
            </div>

            {/* Exam Chamber Monitor */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 text-white border-2 border-rose-500/40 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${isExamLocked ? "bg-rose-500 animate-ping" : "bg-emerald-500"}`} />
                  <span className="text-sm font-extrabold">
                    {isExamLocked ? "TRẠNG THÁI: PHÒNG THI ĐÃ BỊ KHÓA DO VI PHẠM" : "TRẠNG THÁI: ĐANG GIÁM SÁT THỜI GIAN THỰC"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">Số lần vi phạm:</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-black ${violationCount >= 3 ? "bg-rose-500 text-white" : "bg-amber-500/30 text-amber-300"}`}>
                    {violationCount} / 3 LẦN
                  </span>
                </div>
              </div>

              {/* Status Message */}
              <div className={`p-3 rounded-xl text-xs font-semibold ${isExamLocked ? "bg-rose-950/80 border border-rose-500 text-rose-200" : "bg-white/5 text-slate-300"}`}>
                {examStatusMsg}
              </div>

              {/* Trigger Violation Buttons for Testing */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-indigo-300 block">
                  Bấm thử các hành vi gian lận để kiểm tra phản ứng của hệ thống:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    disabled={isExamLocked}
                    onClick={() => handleTriggerViolation("tab_switch")}
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-rose-600/60 text-xs font-bold text-white transition-all text-left border border-white/10 disabled:opacity-40 cursor-pointer"
                  >
                    1. Chuyển Tab (Tab Switch)
                  </button>
                  <button
                    disabled={isExamLocked}
                    onClick={() => handleTriggerViolation("shortcut")}
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-rose-600/60 text-xs font-bold text-white transition-all text-left border border-white/10 disabled:opacity-40 cursor-pointer"
                  >
                    2. Bấm Alt+Tab / Win+D
                  </button>
                  <button
                    disabled={isExamLocked}
                    onClick={() => handleTriggerViolation("devtools")}
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-rose-600/60 text-xs font-bold text-white transition-all text-left border border-white/10 disabled:opacity-40 cursor-pointer"
                  >
                    3. Mở F12 / DevTools
                  </button>
                  <button
                    disabled={isExamLocked}
                    onClick={() => handleTriggerViolation("screenshot")}
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-rose-600/60 text-xs font-bold text-white transition-all text-left border border-white/10 disabled:opacity-40 cursor-pointer"
                  >
                    4. Chụp Màn Hình (PrintScreen)
                  </button>
                </div>
              </div>

              {/* Violation Log History */}
              {violationLogs.length > 0 && (
                <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-1.5 max-h-36 overflow-y-auto font-mono text-[11px] text-rose-300">
                  {violationLogs.map((log, i) => (
                    <div key={i}>{log}</div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 🧪 THỰC NGHIỆM 4: AI AUTO-GRADING & DIAGNOSTICS LAB                     */}
        {/* ========================================================================= */}
        {activeTab === "ai_grading" && (
          <div className="space-y-5 animate-in fade-in duration-300">
            <div className="p-4 rounded-2xl bg-cyan-50 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800 text-slate-800 dark:text-cyan-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="p-2 rounded-xl bg-cyan-500 text-white shrink-0 mt-0.5">
                  <Bot className="w-5 h-5" />
                </span>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Trợ Lý AI Chấm Bài & Phân Tích Năng Lực Sư Phạm
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">
                    Tự động chấm bài thi tự luận / trắc nghiệm, nhận diện phương pháp làm bài, phân tích từng bước sai sót và đề xuất lời phê chuẩn mực theo khung năng lực bộ GD&ĐT.
                  </p>
                </div>
              </div>

              <button
                onClick={handleRunAiGrading}
                disabled={isAiGrading}
                className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer shrink-0"
              >
                <Sparkles className={`w-3.5 h-3.5 ${isAiGrading ? "animate-spin" : ""}`} />
                {isAiGrading ? "AI Đang Chấm & Phân Tích..." : "Chạy AI Chấm Bài"}
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Student Submission Card */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Chọn môn học & bài làm mẫu:
                  </label>
                  <div className="flex gap-1">
                    <button
                      onClick={() => {
                        setSelectedSubject("math");
                        setStudentAnswer("Câu 1: Tính tích phân I = ∫(0->1) x*e^x dx.\nBài làm của học sinh:\nĐặt u = x => du = dx\ndv = e^x dx => v = e^x\n=> I = [x*e^x](0->1) - ∫(0->1) e^x dx\n=> I = (1*e^1 - 0) - (e^1 - e^0)\n=> I = e - e + 1 = 1.");
                        setAiAnalysisResult(null);
                      }}
                      className={`px-2 py-1 text-xs font-bold rounded-lg ${selectedSubject === "math" ? "bg-indigo-600 text-white" : "bg-white dark:bg-slate-800 text-slate-600"}`}
                    >
                      Toán 12
                    </button>
                    <button
                      onClick={() => {
                        setSelectedSubject("english");
                        setStudentAnswer("Writing Task: Write a short paragraph about climate change.\nStudent Answer:\nClimate change has become one of the most pressing global challenges in recent decades. The rapid increase of greenhouse gas emissions is primarily driven by industrial activities and deforestation, leading to severe weather anomalies.");
                        setAiAnalysisResult(null);
                      }}
                      className={`px-2 py-1 text-xs font-bold rounded-lg ${selectedSubject === "english" ? "bg-indigo-600 text-white" : "bg-white dark:bg-slate-800 text-slate-600"}`}
                    >
                      Tiếng Anh
                    </button>
                    <button
                      onClick={() => {
                        setSelectedSubject("literature");
                        setStudentAnswer("Đề bài: Phân tích hình tượng người lính Tây Tiến trong thơ Quang Dũng.\nBài làm của học sinh:\nNgười lính Tây Tiến hiện lên với vẻ đẹp vừa hào hùng, bi tráng nhưng cũng vô cùng lãng mạn, hào hoa trên nền thiên nhiên miền Tây hùng vĩ.");
                        setAiAnalysisResult(null);
                      }}
                      className={`px-2 py-1 text-xs font-bold rounded-lg ${selectedSubject === "literature" ? "bg-indigo-600 text-white" : "bg-white dark:bg-slate-800 text-slate-600"}`}
                    >
                      Ngữ Văn
                    </button>
                  </div>
                </div>

                <textarea
                  value={studentAnswer}
                  onChange={(e) => setStudentAnswer(e.target.value)}
                  rows={8}
                  className="w-full p-3 text-xs font-mono rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 outline-hidden"
                />
              </div>

              {/* AI Diagnostic Result Card */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <FileCheck className="w-4 h-4 text-cyan-500" />
                      Kết Quả Chấm & Đánh Giá Của AI:
                    </label>
                    {aiAnalysisResult && (
                      <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-cyan-100 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300">
                        {aiAnalysisResult.score} / {aiAnalysisResult.maxScore} ĐIỂM
                      </span>
                    )}
                  </div>

                  {aiAnalysisResult ? (
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        {aiAnalysisResult.criteria.map((crit: any, i: number) => (
                          <div key={i} className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs flex justify-between items-center">
                            <div>
                              <div className="font-bold text-slate-800 dark:text-slate-200">{crit.name}</div>
                              <div className="text-[10px] text-slate-500">{crit.note}</div>
                            </div>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400 shrink-0">{crit.score}</span>
                          </div>
                        ))}
                      </div>

                      <div className="p-3 rounded-xl bg-cyan-50 dark:bg-cyan-950/50 border border-cyan-200 dark:border-cyan-800 text-xs">
                        <span className="text-[10px] font-bold text-cyan-800 dark:text-cyan-200 uppercase block mb-1">
                          LỜI PHÊ & NHẬN XÉT SƯ PHẠM:
                        </span>
                        <p className="text-slate-700 dark:text-slate-300 italic">{aiAnalysisResult.aiFeedback}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                      Bấm nút "Chạy AI Chấm Bài" để xem kết quả phân tích theo thang đo sư phạm.
                    </div>
                  )}
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 flex justify-between">
                  <span>Khung năng lực: <strong>Chuẩn 2026</strong></span>
                  <span>Tự động xuất sổ điểm: <strong>Có</strong></span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 🧪 THỰC NGHIỆM 5: DYNAMIC VIETQR & TUITION AUTO-RECONCILIATION          */}
        {/* ========================================================================= */}
        {activeTab === "vietqr" && (
          <div className="space-y-5 animate-in fade-in duration-300">
            <div className="p-4 rounded-2xl bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 text-slate-800 dark:text-teal-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="p-2 rounded-xl bg-teal-500 text-white shrink-0 mt-0.5">
                  <CreditCard className="w-5 h-5" />
                </span>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Tạo Mã VietQR Động & Tự Động Khớp Học Phí (Auto-Reconciliation)
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">
                    Mã VietQR chuẩn Napas247 nhúng sẵn số tài khoản, số tiền và cú pháp giao dịch. Khi phụ huynh quét mã chuyển khoản, hệ thống tự động nhận diện và gạch nợ học phí tức thì.
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setIsPaymentSimulated(true);
                  setTimeout(() => setIsPaymentSimulated(false), 3000);
                }}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer shrink-0"
              >
                <Check className="w-3.5 h-3.5" />
                Mô Phỏng Nhận Tiền & Tự Động Gạch Nợ
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Tuition Config Inputs */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  Thông tin hóa đơn học phí:
                </label>

                <div>
                  <span className="text-[11px] text-slate-500 block mb-1">Tên học sinh:</span>
                  <input
                    type="text"
                    value={vietQrStudentName}
                    onChange={(e) => setVietQrStudentName(e.target.value)}
                    className="w-full p-2.5 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white outline-hidden"
                  />
                </div>

                <div>
                  <span className="text-[11px] text-slate-500 block mb-1">Số tiền học phí (VNĐ):</span>
                  <input
                    type="number"
                    value={vietQrAmount}
                    onChange={(e) => setVietQrAmount(Number(e.target.value))}
                    className="w-full p-2.5 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white outline-hidden"
                  />
                </div>

                <div>
                  <span className="text-[11px] text-slate-500 block mb-1">Nội dung chuyển khoản chuẩn hóa:</span>
                  <input
                    type="text"
                    value={vietQrNote}
                    onChange={(e) => setVietQrNote(e.target.value)}
                    className="w-full p-2.5 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-mono outline-hidden"
                  />
                </div>
              </div>

              {/* Generated VietQR Card */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col items-center text-center justify-between">
                <div className="space-y-2">
                  <span className="text-[10px] font-bold px-3 py-1 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300 uppercase">
                    Mã VietQR Động Chuẩn Napas247
                  </span>

                  {isPaymentSimulated ? (
                    <div className="p-6 my-2 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-center animate-in zoom-in-95 duration-200">
                      <div className="w-12 h-12 mx-auto rounded-full bg-emerald-500 text-white flex items-center justify-center mb-2">
                        <Check className="w-6 h-6 stroke-[3]" />
                      </div>
                      <h4 className="text-sm font-bold text-emerald-800 dark:text-emerald-200">
                        Đã Khớp Giao Dịch Thành Công!
                      </h4>
                      <p className="text-xs text-emerald-600 dark:text-emerald-300 mt-1">
                        + {vietQrAmount.toLocaleString("vi-VN")} đ từ Phụ huynh {vietQrStudentName}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-1">Trạng thái học sinh: Đã hoàn tất học phí</p>
                    </div>
                  ) : (
                    <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm max-w-[200px] mx-auto my-2">
                      <img
                        src={`https://api.vietqr.io/image/970436-9876543210-compact2.jpg?amount=${vietQrAmount}&addInfo=${encodeURIComponent(vietQrNote)}&accountName=DOAN%20NHUT%20PHAT`}
                        alt="VietQR Invoice"
                        className="w-full h-auto rounded-lg"
                        onError={(e) => {
                          // Fallback visual QR
                          (e.target as any).src = "https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=VIETQR_DEMO";
                        }}
                      />
                    </div>
                  )}

                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Số tiền: <strong className="text-teal-600 dark:text-teal-400">{vietQrAmount.toLocaleString("vi-VN")} đ</strong>
                  </div>
                </div>

                <div className="w-full mt-3 pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between text-[11px] text-slate-500">
                  <span>Khớp cú pháp tự động: <strong>100%</strong></span>
                  <span>Xuất biên lai PDF: <strong>Tức thì</strong></span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
