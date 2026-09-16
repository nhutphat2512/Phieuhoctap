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
  status?: string;
  joinedAt?: string;
  lastActiveAt?: string;
  overallScore?: number | null;
  maxScore: number;
  timeTakenSeconds: number;
  violationCount: number;
  submittedAt: string;
  detailedGrading: any[];
}

export interface OnlineExamSession {
  examCode: string;
  teacherId?: string;
  teacherEmail?: string;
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
    try {
      fs.mkdirSync(dataDir, { recursive: true });
    } catch (e) {}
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

const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || "phieu-hoc-tap";
const FIREBASE_API_KEY = process.env.FIREBASE_API_KEY || "AIzaSyCPjXhg6_2oIKMzOwy6G8nNjc-c22pkjyU";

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
        teacherId: { stringValue: session.teacherId || "" },
        teacherEmail: { stringValue: session.teacherEmail || "" },
        title: { stringValue: session.title || "Bài Thi Trực Tuyến" },
        subject: { stringValue: session.subject || "Chung" },
        grade: { stringValue: session.grade || "12" },
        durationMinutes: { integerValue: String(session.durationMinutes || 45) },
        dataJson: { stringValue: JSON.stringify(session) },
        updatedAt: { stringValue: new Date().toISOString() }
      }
    });

    // 1. Lưu trực tiếp vào collection chuẩn online_exams/{code}
    const primaryRes = await fetch(
      `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/online_exams/${encodeURIComponent(code)}?key=${FIREBASE_API_KEY}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: payload
      }
    );

    if (!primaryRes.ok) {
      console.warn(`Firestore save online_exams status: ${primaryRes.status}`);
    }

    // 2. Backup đồng thời vào user_data/online_exam_{code}
    await fetch(
      `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/user_data/online_exam_${encodeURIComponent(code)}?key=${FIREBASE_API_KEY}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: payload
      }
    ).catch(() => {});
  } catch (e) {
    console.error("Firestore saveExamSession critical error:", e);
    throw e;
  }
}

/**
 * Lưu riêng từng bài nộp của thí sinh vào Sub-collection để tránh Race Condition (Ghi đè khi nhiều học sinh nộp cùng lúc)
 */
export async function saveExamSubmission(examCode: string, submission: Submission): Promise<void> {
  const code = (examCode || "").toUpperCase().trim();
  if (!code || !submission?.id) return;

  // Cập nhật RAM & Disk tạm thời
  if (memoryStore[code]) {
    if (!memoryStore[code].submissions) memoryStore[code].submissions = [];
    const idx = memoryStore[code].submissions.findIndex(s => s.id === submission.id || (s.studentSbd && s.studentSbd === submission.studentSbd));
    if (idx >= 0) {
      memoryStore[code].submissions[idx] = submission;
    } else {
      memoryStore[code].submissions.unshift(submission);
    }
  }

  try {
    const subPayload = JSON.stringify({
      fields: {
        id: { stringValue: submission.id },
        studentName: { stringValue: submission.studentName || "Thí sinh" },
        studentSbd: { stringValue: submission.studentSbd || "" },
        studentClass: { stringValue: submission.studentClass || "" },
        status: { stringValue: submission.status || "submitted" },
        overallScore: { doubleValue: typeof submission.overallScore === "number" ? submission.overallScore : 0 },
        maxScore: { doubleValue: submission.maxScore || 10 },
        timeTakenSeconds: { integerValue: String(submission.timeTakenSeconds || 0) },
        violationCount: { integerValue: String(submission.violationCount || 0) },
        submittedAt: { stringValue: submission.submittedAt || new Date().toISOString() },
        dataJson: { stringValue: JSON.stringify(submission) },
        updatedAt: { stringValue: new Date().toISOString() }
      }
    });

    const safeSubDocId = (submission.studentSbd ? `${submission.studentSbd}_${submission.id}` : submission.id).replace(/[^a-zA-Z0-9_-]/g, "_");

    const subRes = await fetch(
      `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/online_exams/${encodeURIComponent(code)}/submissions/${encodeURIComponent(safeSubDocId)}?key=${FIREBASE_API_KEY}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: subPayload
      }
    );

    if (!subRes.ok) {
      console.warn(`Firestore save submission status: ${subRes.status}`);
    }
  } catch (e) {
    console.error("Firestore saveExamSubmission error:", e);
    throw e;
  }
}

/**
 * Tải danh sách bài nộp từ Sub-collection để hợp nhất dữ liệu mới nhất
 */
export async function getExamSubmissions(examCode: string): Promise<Submission[]> {
  const code = (examCode || "").toUpperCase().trim();
  if (!code) return [];

  const submissions: Submission[] = [];
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/online_exams/${encodeURIComponent(code)}/submissions?key=${FIREBASE_API_KEY}&pageSize=300`;
    const res = await fetch(url).catch(() => null);
    if (res && res.ok) {
      const data = await res.json().catch(() => null);
      if (data?.documents && Array.isArray(data.documents)) {
        for (const doc of data.documents) {
          const jsonStr = doc.fields?.dataJson?.stringValue;
          if (jsonStr) {
            try {
              submissions.push(JSON.parse(jsonStr));
            } catch (e) {}
          }
        }
      }
    }
  } catch (e) {}

  return submissions;
}

export async function getExamSession(examCode: string): Promise<OnlineExamSession | null> {
  const code = (examCode || "").toUpperCase().trim();
  if (!code) return null;

  // 1. Query thẳng vào Firestore theo đúng document ID là examCode
  try {
    let res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/online_exams/${encodeURIComponent(code)}?key=${FIREBASE_API_KEY}`
    ).catch(() => null);

    if (!res || !res.ok) {
      res = await fetch(
        `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/user_data/online_exam_${encodeURIComponent(code)}?key=${FIREBASE_API_KEY}`
      ).catch(() => null);
    }

    if (!res || !res.ok) {
      res = await fetch(
        `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/user_data/exam_${encodeURIComponent(code)}?key=${FIREBASE_API_KEY}`
      ).catch(() => null);
    }

    if (res && res.ok) {
      const doc = await res.json().catch(() => null);
      const jsonStr = doc?.fields?.dataJson?.stringValue;
      if (jsonStr) {
        const session = JSON.parse(jsonStr) as OnlineExamSession;

        // Đồng bộ các bài nộp độc lập từ sub-collection để không bao giờ bị mất bài do race condition
        const subList = await getExamSubmissions(code);
        if (subList.length > 0) {
          const mergedMap = new Map<string, Submission>();
          (session.submissions || []).forEach(s => mergedMap.set(s.id, s));
          subList.forEach(s => mergedMap.set(s.id, s));
          session.submissions = Array.from(mergedMap.values());
        }

        memoryStore[code] = session;
        saveSessionToTmp(code, session);
        return session;
      }
    }
  } catch (e) {
    console.error("Firestore fetch error:", e);
  }

  // 2. Dự phòng bộ nhớ RAM & Disk nếu đang trong cùng instance
  if (memoryStore[code]) {
    return memoryStore[code];
  }

  const diskSession = loadSessionFromDisk(code);
  if (diskSession) {
    memoryStore[code] = diskSession;
    return diskSession;
  }

  return null;
}

// Module này là helper lưu trữ dùng nội bộ cho /api/exam.ts
