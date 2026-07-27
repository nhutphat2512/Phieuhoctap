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
}

export interface Submission {
  id: string;
  studentName: string;
  studentSbd: string;
  studentClass?: string;
  overallScore: number;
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
const TMP_FILE = path.join("/tmp", "online_exam_sessions.json");

function loadFromTmp(): Record<string, OnlineExamSession> {
  try {
    if (fs.existsSync(TMP_FILE)) {
      const data = fs.readFileSync(TMP_FILE, "utf-8");
      return JSON.parse(data) || {};
    }
  } catch (e) {
    console.error("Error reading tmp exam file:", e);
  }
  return {};
}

function saveToTmp(data: Record<string, OnlineExamSession>) {
  try {
    fs.writeFileSync(TMP_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (e) {
    console.error("Error writing tmp exam file:", e);
  }
}

const FIREBASE_PROJECT_ID = "ceremonial-sanctuary-bsjh2";
const FIREBASE_API_KEY = "AIzaSyAR4q7hMz_T2l0UclmfKcZ6pUnSrvjxasc";

export async function saveExamSession(session: OnlineExamSession): Promise<void> {
  const code = session.examCode.toUpperCase();
  memoryStore[code] = session;

  const tmpData = loadFromTmp();
  tmpData[code] = session;
  saveToTmp(tmpData);

  try {
    const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/online_exams/${code}?key=${FIREBASE_API_KEY}`;
    await fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fields: {
          dataJson: { stringValue: JSON.stringify(session) }
        }
      })
    });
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

  const tmpData = loadFromTmp();
  if (tmpData[code]) {
    memoryStore[code] = tmpData[code];
    return tmpData[code];
  }

  try {
    const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/online_exams/${code}?key=${FIREBASE_API_KEY}`;
    const res = await fetch(url);
    if (res.ok) {
      const doc = await res.json();
      const jsonStr = doc?.fields?.dataJson?.stringValue;
      if (jsonStr) {
        const session = JSON.parse(jsonStr) as OnlineExamSession;
        memoryStore[code] = session;
        return session;
      }
    }
  } catch (e) {
    console.error("Firestore fetch error:", e);
  }

  return null;
}
