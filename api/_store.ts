import fs from "fs";
import path from "path";
import type { VercelRequest, VercelResponse } from "@vercel/node";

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

function getTmpFilePath(code: string): string {
  const safeCode = (code || "").replace(/[^A-Z0-9_-]/g, "");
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

const FIREBASE_PROJECT_ID = "ceremonial-sanctuary-bsjh2";
const FIREBASE_API_KEY = "AIzaSyAR4q7hMz_T2l0UclmfKcZ6pUnSrvjxasc";

export async function saveExamSession(session: OnlineExamSession): Promise<void> {
  try {
    const code = (session.examCode || "").toUpperCase().trim();
    if (!code) return;
    memoryStore[code] = session;

    saveSessionToTmp(code, session);

    const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/online_exams/${code}?key=${FIREBASE_API_KEY}`;
    await fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fields: {
          dataJson: { stringValue: JSON.stringify(session) }
        }
      })
    }).catch(err => console.error("Firestore patch catch:", err));
  } catch (e) {
    console.error("saveExamSession error:", e);
  }
}

export async function getExamSession(examCode: string): Promise<OnlineExamSession | null> {
  try {
    const code = (examCode || "").toUpperCase().trim();
    if (!code) return null;

    if (memoryStore[code]) {
      return memoryStore[code];
    }

    const tmpSession = loadSessionFromTmp(code);
    if (tmpSession) {
      memoryStore[code] = tmpSession;
      return tmpSession;
    }

    const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/online_exams/${code}?key=${FIREBASE_API_KEY}`;
    const res = await fetch(url).catch(() => null);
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
    console.error("getExamSession error:", e);
  }
  return null;
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  return res.status(200).json({ status: "ok", service: "exam-store" });
}
