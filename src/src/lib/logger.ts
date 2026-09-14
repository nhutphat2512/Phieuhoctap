export interface LogEntry {
  id: string;
  timestamp: string;
  type: "info" | "success" | "warn" | "error";
  title: string;
  details?: string;
}

type LogListener = (logs: LogEntry[]) => void;

let logs: LogEntry[] = [];
const listeners: Set<LogListener> = new Set();

export function addLog(type: "info" | "success" | "warn" | "error", title: string, details?: string) {
  const entry: LogEntry = {
    id: Math.random().toString(36).substring(2, 9),
    timestamp: new Date().toLocaleTimeString("vi-VN", { hour12: false }),
    type,
    title,
    details
  };
  logs = [entry, ...logs].slice(0, 100);
  listeners.forEach(fn => fn(logs));

  if (type === "error") {
    console.error(`[APP LOG - ERROR] ${title}`, details || "");
  } else if (type === "warn") {
    console.warn(`[APP LOG - WARN] ${title}`, details || "");
  } else {
    console.log(`[APP LOG - ${type.toUpperCase()}] ${title}`, details || "");
  }
}

export function subscribeLogs(fn: LogListener) {
  listeners.add(fn);
  fn(logs);
  return () => {
    listeners.delete(fn);
  };
}

export function clearLogs() {
  logs = [];
  listeners.forEach(fn => fn(logs));
}

export function getLogs() {
  return logs;
}
