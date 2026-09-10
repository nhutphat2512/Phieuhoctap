import fs from "fs";
import path from "path";

export interface AntiCheatConfig {
  lockTab: boolean;
  maxViolations: number;
  requireFullscreen: boolean;
  blockCopyPaste: boolean;
}

export interface Question {
  id: string;
  question: string;
  type?: string;
  options: string[];
  correctAnswer?: number;
  shortAnswerKey?: string;
  tfAnswers?: boolean[];
  explanation?: string;
  imageUrl?: string;
  imageCaption?: string;
  diagramSvg?: string;
  tableMarkdown?: string;
  points?: number;
}

export interface Submission {
  id: string;
  studentName: string;
  studentSbd: string;
  studentClass?: string;
  status?: string;
  joinedAt?: string;
  lastActiveAt?: string;
  overallScore?: number;
  maxScore: number;
  timeTakenSeconds: number;
  violationCount: number;
  submittedAt: string;
  detailedGrading: any[];
}

export interface OnlineExamSession {
  examCode: string;
  title: string;
  subject: string;
  grade: string;
  durationMinutes: number;
  antiCheat: AntiCheatConfig;
  createdAt: string;
  secretQuestions: Question[];
  submissions: Submission[];
}

const memoryStore: Record<string, OnlineExamSession> = {};

function getTmpFilePath(code: string): string {
  const safeCode = code.replace(/[^A-Z0-9_-]/g, "");
  return path.join("/tmp", `online_exam_${safeCode}.json`);
}

function loadSessionFromTmp(code: string): OnlineExamSession | null {
  try {
    const filePath = getTmpFilePath(code);
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, "utf-8");
      return JSON.parse(data) || null;
    }
  } catch (e) {
    console.error(`Error reading tmp exam file for ${code}:`, e);
  }
  return null;
}

function saveSessionToTmp(code: string, session: OnlineExamSession) {
  try {
    const filePath = getTmpFilePath(code);
    fs.writeFileSync(filePath, JSON.stringify(session), "utf-8");
  } catch (e) {
    console.error(`Error writing tmp exam file for ${code}:`, e);
  }
}

function getPersistentFilePath(code: string): string {
  const safeCode = code.replace(/[^A-Z0-9_-]/g, "");
  const dataDir = path.join(process.cwd(), "data", "exams");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  return path.join(dataDir, `${safeCode}.json`);
}

function loadSessionFromDisk(code: string): OnlineExamSession | null {
  try {
    const safeCode = code.replace(/[^A-Z0-9_-]/g, "");
    const persistentPath = getPersistentFilePath(safeCode);
    if (fs.existsSync(persistentPath)) {
      const data = fs.readFileSync(persistentPath, "utf-8");
      if (data) return JSON.parse(data);
    }
    const tmpPath = getTmpFilePath(safeCode);
    if (fs.existsSync(tmpPath)) {
      const data = fs.readFileSync(tmpPath, "utf-8");
      if (data) return JSON.parse(data);
    }
  } catch (e) {
    console.error(`Error reading disk exam file for ${code}:`, e);
  }
  return null;
}

function saveSessionToDisk(code: string, session: OnlineExamSession) {
  try {
    const safeCode = code.replace(/[^A-Z0-9_-]/g, "");
    saveSessionToTmp(safeCode, session);
    const persistentPath = getPersistentFilePath(safeCode);
    fs.writeFileSync(persistentPath, JSON.stringify(session, null, 2), "utf-8");
  } catch (e) {
    console.error(`Error writing disk exam file for ${code}:`, e);
  }
}

const FIREBASE_PROJECT_ID = "phieu-hoc-tap";
const FIREBASE_API_KEY = "AIzaSyCPjXhg6_2oIKMzOwy6G8nNjc-c22pkjyU";

export async function saveStudentDraft(examCode: string, studentIdentifier: string, draft: any): Promise<void> {
  const code = (examCode || "").toUpperCase().trim();
  const safeStudent = (studentIdentifier || "anonymous").replace(/[^a-zA-Z0-9_-]/g, "_").toLowerCase();
  if (!code || !safeStudent) return;

  const key = `${code}_${safeStudent}`;
  const tmpPath = path.join("/tmp", `draft_${key}.json`);

  try {
    fs.writeFileSync(tmpPath, JSON.stringify(draft), "utf-8");
  } catch (e) {
    console.error("Error saving draft to tmp:", e);
  }

  try {
    const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/online_exam_drafts/${key}?key=${FIREBASE_API_KEY}`;
    await fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fields: {
          dataJson: { stringValue: JSON.stringify(draft) }
        }
      })
    }).catch(err => console.error("Firestore draft patch catch:", err));
  } catch (e) {
    console.error("Firestore draft sync error:", e);
  }
}

export async function getStudentDraft(examCode: string, studentIdentifier: string): Promise<any | null> {
  const code = (examCode || "").toUpperCase().trim();
  const safeStudent = (studentIdentifier || "anonymous").replace(/[^a-zA-Z0-9_-]/g, "_").toLowerCase();
  if (!code || !safeStudent) return null;

  const key = `${code}_${safeStudent}`;
  const tmpPath = path.join("/tmp", `draft_${key}.json`);

  try {
    if (fs.existsSync(tmpPath)) {
      const data = fs.readFileSync(tmpPath, "utf-8");
      if (data) return JSON.parse(data);
    }
  } catch (e) {}

  try {
    const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/online_exam_drafts/${key}?key=${FIREBASE_API_KEY}`;
    const res = await fetch(url).catch(() => null);
    if (res && res.ok) {
      const doc = await res.json().catch(() => null);
      const jsonStr = doc?.fields?.dataJson?.stringValue;
      if (jsonStr) {
        return JSON.parse(jsonStr);
      }
    }
  } catch (e) {}

  return null;
}

export async function saveExamSession(session: OnlineExamSession): Promise<void> {
  const code = (session.examCode || "").toUpperCase().trim();
  if (!code) return;
  memoryStore[code] = session;

  saveSessionToDisk(code, session);

  try {
    const payload = JSON.stringify({
      fields: {
        type: { stringValue: "online_exam" },
        examCode: { stringValue: code },
        title: { stringValue: session.title || "Bài Thi Trực Tuyến" },
        dataJson: { stringValue: JSON.stringify(session) },
        updatedAt: { stringValue: new Date().toISOString() }
      }
    });

    // 1. Sync to user_data/exam_${code}
    await fetch(
      `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/user_data/exam_${code}?key=${FIREBASE_API_KEY}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: payload
      }
    ).catch(() => {});

    // 2. Sync to user_data/online_exam_${code}
    await fetch(
      `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/user_data/online_exam_${code}?key=${FIREBASE_API_KEY}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: payload
      }
    ).catch(() => {});
  } catch (e) {
    console.error("Firestore sync error:", e);
  }
}

export async function getExamSession(examCode: string): Promise<OnlineExamSession | null> {
  const code = (examCode || "").toUpperCase().trim();
  if (!code) return null;

  if (memoryStore[code]) {
    return memoryStore[code];
  }

  const diskSession = loadSessionFromDisk(code);
  if (diskSession) {
    memoryStore[code] = diskSession;
    return diskSession;
  }

  try {
    // Try user_data/exam_${code}
    let res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/user_data/exam_${code}?key=${FIREBASE_API_KEY}`
    ).catch(() => null);

    if (!res || !res.ok) {
      res = await fetch(
        `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/user_data/online_exam_${code}?key=${FIREBASE_API_KEY}`
      ).catch(() => null);
    }

    if (res && res.ok) {
      const doc = await res.json().catch(() => null);
      const jsonStr = doc?.fields?.dataJson?.stringValue;
      if (jsonStr) {
        const session = JSON.parse(jsonStr) as OnlineExamSession;
        memoryStore[code] = session;
        saveSessionToTmp(code, session);
        return session;
      }
    }
  } catch (e) {
    console.error("Firestore fetch error:", e);
  }
  return null;
}
