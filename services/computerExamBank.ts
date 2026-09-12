import { doc, getDoc, setDoc, getDocs, collection, deleteDoc } from "firebase/firestore";
import { db } from "../store";
import { ComputerExam, ComputerExamSubmission } from "../types/computerExam";
import { EXAM_TOAN_101 } from "./examData/toan101";
import { EXAM_TIENG_ANH_102 } from "./examData/tiengAnh102";
import { EXAM_HOA_HOC_103 } from "./examData/hoaHoc103";
import { EXAM_VAT_LI_104 } from "./examData/vatLi104";
import { EXAM_LICH_SU_105 } from "./examData/lichSu105";

const LOCAL_STORAGE_KEY = "phong_thi_may_tinh_exam_bank_v2";
const LEGACY_STORAGE_KEY = "phong_thi_may_tinh_exam_bank";
const SUBMISSIONS_STORAGE_KEY = "phong_thi_may_tinh_submissions";

// Pre-seeded standard mock exams matching computer graduation exam structure with FULL realistic questions
export const INITIAL_COMPUTER_EXAMS: ComputerExam[] = [
  EXAM_TOAN_101,
  EXAM_TIENG_ANH_102,
  EXAM_HOA_HOC_103,
  EXAM_VAT_LI_104,
  EXAM_LICH_SU_105
];

export class ComputerExamBankService {
  // Load all exams (Firestore with local fallback & auto-upgrade to full exams)
  static async getExams(): Promise<ComputerExam[]> {
    try {
      if (db) {
        const colRef = collection(db, "computer_exam_bank");
        const snapshot = await getDocs(colRef);
        if (!snapshot.empty) {
          const list: ComputerExam[] = [];
          snapshot.forEach(docSnap => {
            list.push(docSnap.data() as ComputerExam);
          });
          if (list.length > 0) {
            // Check if any default exam has been upgraded with full questions
            const merged = this.ensureFullDefaultExams(list);
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
            return merged;
          }
        }
      }
    } catch (err) {
      console.warn("Firestore computer exam bank query notice, using local cache:", err);
    }

    // Check v2 storage first
    const savedV2 = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (savedV2) {
      try {
        const parsed = JSON.parse(savedV2);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return this.ensureFullDefaultExams(parsed);
        }
      } catch (e) {}
    }

    // Check legacy storage
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) {
      try {
        const parsed = JSON.parse(legacy);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const upgraded = this.ensureFullDefaultExams(parsed);
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(upgraded));
          return upgraded;
        }
      } catch (e) {}
    }

    // Default pre-seeded full official exams
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(INITIAL_COMPUTER_EXAMS));
    return INITIAL_COMPUTER_EXAMS;
  }

  // Ensures default mock exams contain the full set of questions rather than old 5-6 question stubs
  private static ensureFullDefaultExams(existingList: ComputerExam[]): ComputerExam[] {
    const list = [...existingList];
    let hasChanges = false;

    INITIAL_COMPUTER_EXAMS.forEach(defaultExam => {
      const idx = list.findIndex(e => e.id === defaultExam.id);
      if (idx === -1) {
        list.push(defaultExam);
        hasChanges = true;
      } else {
        // If current exam has fewer questions than the full standard set, upgrade it
        if (list[idx].questions.length < defaultExam.questions.length) {
          list[idx] = {
            ...defaultExam,
            title: list[idx].title || defaultExam.title
          };
          hasChanges = true;
        }
      }
    });

    if (hasChanges) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list));
    }
    return list;
  }

  // Reset exam bank back to the official default question sets
  static async resetToDefaultExams(): Promise<ComputerExam[]> {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(INITIAL_COMPUTER_EXAMS));
    try {
      if (db) {
        for (const exam of INITIAL_COMPUTER_EXAMS) {
          await setDoc(doc(db, "computer_exam_bank", exam.id), exam, { merge: true });
        }
      }
    } catch (e) {
      console.warn("Error syncing reset to Firestore:", e);
    }
    return INITIAL_COMPUTER_EXAMS;
  }

  // Save or update an exam (Admin)
  static async saveExam(exam: ComputerExam): Promise<void> {
    const list = await this.getExams();
    const existingIdx = list.findIndex(e => e.id === exam.id);
    let updated: ComputerExam[];

    if (existingIdx >= 0) {
      updated = [...list];
      updated[existingIdx] = { ...exam, updatedAt: new Date().toISOString() };
    } else {
      updated = [exam, ...list];
    }

    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));

    // Sync to Firestore
    try {
      if (db) {
        await setDoc(doc(db, "computer_exam_bank", exam.id), exam, { merge: true });
      }
    } catch (err) {
      console.warn("Firestore sync warning:", err);
    }
  }

  // Delete an exam
  static async deleteExam(id: string): Promise<void> {
    const list = await this.getExams();
    const filtered = list.filter(e => e.id !== id);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(filtered));

    try {
      if (db) {
        await deleteDoc(doc(db, "computer_exam_bank", id));
      }
    } catch (err) {
      console.warn("Firestore delete warning:", err);
    }
  }

  // Submit student exam results
  static async submitResult(submission: ComputerExamSubmission): Promise<void> {
    const saved = localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
    let list: ComputerExamSubmission[] = [];
    if (saved) {
      try {
        list = JSON.parse(saved);
      } catch (e) {}
    }
    list.unshift(submission);
    localStorage.setItem(SUBMISSIONS_STORAGE_KEY, JSON.stringify(list));

    try {
      if (db) {
        await setDoc(doc(db, "computer_exam_submissions", submission.id), submission);
      }
    } catch (e) {
      console.warn("Failed to sync submission to Firestore:", e);
    }
  }

  // Get submissions
  static async getSubmissions(examId?: string): Promise<ComputerExamSubmission[]> {
    try {
      if (db) {
        const colRef = collection(db, "computer_exam_submissions");
        const snapshot = await getDocs(colRef);
        if (!snapshot.empty) {
          const list: ComputerExamSubmission[] = [];
          snapshot.forEach(docSnap => {
            const data = docSnap.data() as ComputerExamSubmission;
            if (!examId || data.examId === examId) {
              list.push(data);
            }
          });
          if (list.length > 0) return list;
        }
      }
    } catch (e) {}

    const saved = localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
    if (saved) {
      try {
        const list = JSON.parse(saved) as ComputerExamSubmission[];
        if (examId) return list.filter(s => s.examId === examId);
        return list;
      } catch (e) {}
    }
    return [];
  }
}
