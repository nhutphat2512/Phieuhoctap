import React, { useState, useEffect } from "react";
import { LogEntry, subscribeLogs, clearLogs, addLog } from "../lib/logger";
import { Terminal, X, Trash2, Copy, Check, ChevronUp, ChevronDown, AlertCircle, CheckCircle2, AlertTriangle, Info, RefreshCw } from "lucide-react";

export function LogsConsole() {
  const [isOpen, setIsOpen] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [copied, setCopied] = useState(false);
  const [filter, setFilter] = useState<"all" | "error" | "warn" | "info" | "success">("all");

  useEffect(() => {
    return subscribeLogs((newLogs) => {
      setLogs([...newLogs]);
    });
  }, []);

  const handleCopy = () => {
    const text = logs
      .map(l => `[${l.timestamp}] [${l.type.toUpperCase()}] ${l.title} ${l.details ? "- " + l.details : ""}`)
      .join("\n");
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const filteredLogs = logs.filter(l => filter === "all" || l.type === filter);
  const errorCount = logs.filter(l => l.type === "error").length;
  const warnCount = logs.filter(l => l.type === "warn").length;

  return (
    <div className="fixed bottom-4 right-4 z-50 font-mono text-xs">
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl shadow-xl transition-all border ${
            errorCount > 0
              ? "bg-red-950/90 text-red-200 border-red-800 hover:bg-red-900 animate-pulse"
              : warnCount > 0
              ? "bg-amber-950/90 text-amber-200 border-amber-800 hover:bg-amber-900"
              : "bg-slate-900/90 text-slate-200 border-slate-700 hover:bg-slate-800"
          } backdrop-blur-md`}
        >
          <Terminal className="w-4 h-4" />
          <span className="font-semibold text-xs">Nhật ký Hệ thống (Logs)</span>
          {logs.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
              {logs.length}
            </span>
          )}
          {errorCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-red-800 text-red-100">
              {errorCount} lỗi
            </span>
          )}
          <ChevronUp className="w-3.5 h-3.5 ml-1" />
        </button>
      ) : (
        <div className="w-[92vw] max-w-2xl bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[400px] backdrop-blur-xl">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900/90 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-emerald-400" />
              <span className="font-semibold text-slate-200 text-xs">Console Giám sát Hệ thống</span>
              <span className="text-[10px] text-slate-400">({logs.length} sự kiện)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={handleCopy}
                className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded-lg transition"
                title="Sao chép toàn bộ Logs"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={clearLogs}
                className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-red-400 rounded-lg transition"
                title="Xóa lịch sử log"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded-lg transition"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900/50 border-b border-slate-800/60 overflow-x-auto text-[11px]">
            <button
              onClick={() => setFilter("all")}
              className={`px-2.5 py-1 rounded-md transition ${filter === "all" ? "bg-slate-800 text-slate-100 font-semibold" : "text-slate-400 hover:text-slate-200"}`}
            >
              Tất cả ({logs.length})
            </button>
            <button
              onClick={() => setFilter("error")}
              className={`px-2.5 py-1 rounded-md transition flex items-center gap-1 ${filter === "error" ? "bg-red-950/80 text-red-300 font-semibold border border-red-800/50" : "text-slate-400 hover:text-red-300"}`}
            >
              <AlertCircle className="w-3 h-3 text-red-400" /> Lỗi ({errorCount})
            </button>
            <button
              onClick={() => setFilter("warn")}
              className={`px-2.5 py-1 rounded-md transition flex items-center gap-1 ${filter === "warn" ? "bg-amber-950/80 text-amber-300 font-semibold border border-amber-800/50" : "text-slate-400 hover:text-amber-300"}`}
            >
              <AlertTriangle className="w-3 h-3 text-amber-400" /> Cảnh báo ({warnCount})
            </button>
            <button
              onClick={() => setFilter("success")}
              className={`px-2.5 py-1 rounded-md transition flex items-center gap-1 ${filter === "success" ? "bg-emerald-950/80 text-emerald-300 font-semibold border border-emerald-800/50" : "text-slate-400 hover:text-emerald-300"}`}
            >
              <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Thành công
            </button>
          </div>

          {/* Log list */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2 text-[11px]">
            {filteredLogs.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-500 py-8">
                <Info className="w-6 h-6 mb-1 opacity-50" />
                <p>Chưa có ghi nhận hệ thống nào.</p>
              </div>
            ) : (
              filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className={`p-2 rounded-lg border leading-relaxed break-words ${
                    log.type === "error"
                      ? "bg-red-950/40 border-red-900/60 text-red-200"
                      : log.type === "warn"
                      ? "bg-amber-950/40 border-amber-900/60 text-amber-200"
                      : log.type === "success"
                      ? "bg-emerald-950/30 border-emerald-900/50 text-emerald-200"
                      : "bg-slate-900/60 border-slate-800 text-slate-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <span className="text-[10px] text-slate-500">{log.timestamp}</span>
                      {log.type === "error" && <AlertCircle className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />}
                      {log.type === "warn" && <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />}
                      {log.type === "success" && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />}
                      {log.type === "info" && <Info className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />}
                      <span>{log.title}</span>
                    </div>
                  </div>
                  {log.details && (
                    <div className="mt-1 pl-4 border-l-2 border-slate-700/50 text-slate-400 text-[10px] whitespace-pre-wrap font-sans">
                      {log.details}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
