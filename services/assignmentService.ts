import { doc, getDoc, setDoc, deleteDoc, collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';
import { db, safeJsonStringify } from '../store';
import { Assignment, AssignmentSubmission, AssignmentQuestion } from '../types/assignment';

const LOCAL_ASSIGNMENTS_KEY = 'phieuhoctap_assignments_v1';
const LOCAL_SUBMISSIONS_KEY = 'phieuhoctap_submissions_v1';

// In-memory fallback
const getLocalAssignments = (): Assignment[] => {
  try {
    const raw = localStorage.getItem(LOCAL_ASSIGNMENTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
};

const setLocalAssignments = (items: Assignment[]) => {
  try {
    localStorage.setItem(LOCAL_ASSIGNMENTS_KEY, safeJsonStringify(items));
  } catch (e) {
    console.warn('LocalStorage save error for assignments:', e);
  }
};

const getLocalSubmissions = (): AssignmentSubmission[] => {
  try {
    const raw = localStorage.getItem(LOCAL_SUBMISSIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
};

const setLocalSubmissions = (items: AssignmentSubmission[]) => {
  try {
    localStorage.setItem(LOCAL_SUBMISSIONS_KEY, safeJsonStringify(items));
  } catch (e) {
    console.warn('LocalStorage save error for submissions:', e);
  }
};

export const AssignmentService = {
  // Generate unique clean code like BT-9A1-8392
  generateCode: (targetClass?: string): string => {
    const cleanClass = (targetClass && targetClass !== 'ALL' ? targetClass.replace(/[^a-zA-Z0-9]/g, '') : 'BT').toUpperCase();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    return `${cleanClass.slice(0, 5)}-${randomSuffix}`;
  },

  // Save or Update an assignment
  saveAssignment: async (assignment: Assignment): Promise<void> => {
    // 1. Local storage update
    const list = getLocalAssignments();
    const idx = list.findIndex(a => a.id === assignment.id);
    if (idx >= 0) {
      list[idx] = assignment;
    } else {
      list.unshift(assignment);
    }
    setLocalAssignments(list);

    // 2. Firestore update
    try {
      await setDoc(doc(db, 'assignments', assignment.id), assignment, { merge: true });
    } catch (e) {
      console.warn('Firestore assignment sync warning (saved locally):', e);
    }
  },

  // Fetch all assignments for a teacher
  getAssignmentsForTeacher: async (teacherId: string): Promise<Assignment[]> => {
    const local = getLocalAssignments().filter(a => a.teacherId === teacherId);
    
    try {
      const q = query(collection(db, 'assignments'), where('teacherId', '==', teacherId));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const firestoreList: Assignment[] = [];
        snap.forEach(d => {
          firestoreList.push(d.data() as Assignment);
        });
        
        // Merge with local
        const map = new Map<string, Assignment>();
        local.forEach(a => map.set(a.id, a));
        firestoreList.forEach(a => map.set(a.id, a));
        const merged = Array.from(map.values()).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setLocalAssignments(merged);
        return merged;
      }
    } catch (e) {
      console.warn('Firestore fetch assignments failed, using local:', e);
    }

    return local;
  },

  // Fetch assignment by unique code (used by student portal)
  // For security, if stripAnswers is true, correctAnswer and explanation are excluded so students cannot cheat via DevTools/Inspect element
  getAssignmentByCode: async (code: string, stripAnswers: boolean = false): Promise<Assignment | null> => {
    const normalizedCode = code.trim().toUpperCase();
    
    // Check local first
    let assignment: Assignment | null = getLocalAssignments().find(a => a.code.toUpperCase() === normalizedCode) || null;

    if (!assignment) {
      try {
        const q = query(collection(db, 'assignments'), where('code', '==', normalizedCode));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const item = snap.docs[0].data() as Assignment;
          // Save to local cache
          const all = getLocalAssignments();
          if (!all.some(a => a.id === item.id)) {
            all.unshift(item);
            setLocalAssignments(all);
          }
          assignment = item;
        }
      } catch (e) {
        console.warn('Error fetching assignment by code from Firestore:', e);
      }
    }

    if (!assignment) return null;

    if (stripAnswers) {
      // Strip correct answers and explanations before sending to student's browser UI
      return {
        ...assignment,
        questions: assignment.questions.map(q => ({
          ...q,
          correctAnswer: undefined,
          explanation: undefined
        }))
      };
    }

    return assignment;
  },

  // Delete assignment
  deleteAssignment: async (id: string): Promise<void> => {
    const list = getLocalAssignments().filter(a => a.id !== id);
    setLocalAssignments(list);

    try {
      await deleteDoc(doc(db, 'assignments', id));
    } catch (e) {
      console.warn('Firestore delete assignment failed:', e);
    }
  },

  // Save student submission
  saveSubmission: async (submission: AssignmentSubmission): Promise<void> => {
    // 1. Local
    const list = getLocalSubmissions();
    const idx = list.findIndex(s => s.id === submission.id);
    if (idx >= 0) {
      list[idx] = submission;
    } else {
      list.unshift(submission);
    }
    setLocalSubmissions(list);

    // 2. Firestore
    try {
      await setDoc(doc(db, 'assignment_submissions', submission.id), submission, { merge: true });
    } catch (e) {
      console.warn('Firestore submission save warning:', e);
    }
  },

  // Securely submit homework and compute grade without exposing answers to the student beforehand
  submitAndGradeAssignment: async (
    assignmentCode: string,
    submissionData: {
      studentName: string;
      studentClass: string;
      answers: Record<string, string>;
      subAnswers?: Record<string, Record<string, boolean>>;
      essayAnswers?: Record<string, string>;
      attachedImages?: string[];
    }
  ): Promise<{
    submission: AssignmentSubmission;
    gradeDetails?: Record<string, boolean>;
    fullAssignmentWithSolutions?: Assignment | null;
  }> => {
    // 1. Fetch full unstripped assignment
    const fullAssignment = await AssignmentService.getAssignmentByCode(assignmentCode, false);
    if (!fullAssignment) {
      throw new Error('Assignment not found');
    }

    const isLate = new Date(fullAssignment.dueDate).getTime() < Date.now();
    let finalScore: number | undefined = undefined;
    let autoGraded = false;
    let gradeDetails: Record<string, boolean> | undefined = undefined;

    if (fullAssignment.autoGrade) {
      const gradeResult = AssignmentService.autoGradeQuestions(
        fullAssignment.questions,
        submissionData.answers,
        submissionData.subAnswers,
        fullAssignment.maxScore
      );
      finalScore = gradeResult.score;
      autoGraded = gradeResult.autoGraded;
      gradeDetails = gradeResult.details;
    }

    const submission: AssignmentSubmission = {
      id: 'sub_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      assignmentId: fullAssignment.id,
      assignmentCode: fullAssignment.code,
      teacherId: fullAssignment.teacherId,
      studentName: submissionData.studentName.trim(),
      studentClass: submissionData.studentClass.trim(),
      submittedAt: new Date().toISOString(),
      isLate,
      answers: submissionData.answers,
      subAnswers: submissionData.subAnswers,
      essayAnswers: submissionData.essayAnswers,
      attachedImages: submissionData.attachedImages,
      score: finalScore,
      maxScore: fullAssignment.maxScore || 10,
      status: autoGraded ? 'graded' : 'submitted',
      autoGraded
    };

    await AssignmentService.saveSubmission(submission);

    return {
      submission,
      gradeDetails,
      fullAssignmentWithSolutions: fullAssignment.showSolutionAfterSubmit ? fullAssignment : null
    };
  },

  // Fetch submissions for a specific assignment
  getSubmissionsForAssignment: async (assignmentId: string): Promise<AssignmentSubmission[]> => {
    const local = getLocalSubmissions().filter(s => s.assignmentId === assignmentId);

    try {
      const q = query(collection(db, 'assignment_submissions'), where('assignmentId', '==', assignmentId));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const firestoreList: AssignmentSubmission[] = [];
        snap.forEach(d => {
          firestoreList.push(d.data() as AssignmentSubmission);
        });

        const map = new Map<string, AssignmentSubmission>();
        local.forEach(s => map.set(s.id, s));
        firestoreList.forEach(s => map.set(s.id, s));
        const merged = Array.from(map.values()).sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
        setLocalSubmissions(merged);
        return merged;
      }
    } catch (e) {
      console.warn('Firestore fetch submissions error, using local:', e);
    }

    return local;
  },

  // Grade student submission
  gradeSubmission: async (submissionId: string, score: number, teacherFeedback?: string, annotatedImage?: string): Promise<void> => {
    const list = getLocalSubmissions();
    const idx = list.findIndex(s => s.id === submissionId);
    if (idx >= 0) {
      list[idx].score = score;
      list[idx].teacherFeedback = teacherFeedback;
      if (annotatedImage) list[idx].annotatedImage = annotatedImage;
      list[idx].status = 'graded';
      setLocalSubmissions(list);
    }

    try {
      await setDoc(doc(db, 'assignment_submissions', submissionId), {
        score,
        teacherFeedback: teacherFeedback || '',
        ...(annotatedImage ? { annotatedImage } : {}),
        status: 'graded'
      }, { merge: true });
    } catch (e) {
      console.warn('Firestore grade update error:', e);
    }
  },

  // Calculate automated score for Quiz / Multiple Choice / True-False 4 items / Short Answer
  autoGradeQuestions: (
    questions: AssignmentQuestion[],
    answers: Record<string, string>,
    subAnswersOrMaxScore?: Record<string, Record<string, boolean>> | number,
    possibleMaxScore?: number
  ): { score: number; autoGraded: boolean; details: Record<string, boolean> } => {
    let subAnswers: Record<string, Record<string, boolean>> | undefined = undefined;
    let maxScore = 10;

    if (typeof subAnswersOrMaxScore === 'number') {
      maxScore = subAnswersOrMaxScore;
    } else {
      subAnswers = subAnswersOrMaxScore;
      if (typeof possibleMaxScore === 'number') {
        maxScore = possibleMaxScore;
      }
    }
    let totalPoints = 0;
    let earnedPoints = 0;
    let hasEssay = false;
    const details: Record<string, boolean> = {};

    questions.forEach(q => {
      const qPoints = q.points || 1;
      totalPoints += qPoints;

      if (q.type === 'multiple_choice') {
        const studentAns = (answers[q.id] ?? '').toString().trim().toLowerCase();
        const correctAns = (q.correctAnswer ?? '').toString().trim().toLowerCase();
        const isCorrect = studentAns === correctAns;
        details[q.id] = isCorrect;
        if (isCorrect) {
          earnedPoints += qPoints;
        }
      } else if (q.type === 'true_false') {
        // Kiểm tra xem có 4 ý a, b, c, d không
        if (q.subQuestions && q.subQuestions.length > 0) {
          const studentSub = subAnswers?.[q.id] || {};
          let correctCount = 0;
          let customEarned = 0;
          let hasCustomPoints = false;

          q.subQuestions.forEach(sub => {
            const studentVal = studentSub[sub.label] ?? studentSub[sub.id];
            const isSubCorrect = studentVal === sub.correctAnswer;
            details[`${q.id}_${sub.label}`] = isSubCorrect;
            if (isSubCorrect) {
              correctCount++;
              if (typeof sub.points === 'number' && sub.points > 0) {
                customEarned += sub.points;
                hasCustomPoints = true;
              }
            } else if (typeof sub.points === 'number') {
              hasCustomPoints = true;
            }
          });

          if (hasCustomPoints) {
            earnedPoints += customEarned;
            details[q.id] = correctCount === q.subQuestions.length;
          } else {
            // Theo chuẩn thang điểm Bộ Giáo Dục GDPT 2025:
            // Đúng 1 ý: 0.1 * qPoints
            // Đúng 2 ý: 0.25 * qPoints
            // Đúng 3 ý: 0.5 * qPoints
            // Đúng 4 ý: 1.0 * qPoints
            let ratio = 0;
            if (correctCount === 1) ratio = 0.1;
            else if (correctCount === 2) ratio = 0.25;
            else if (correctCount === 3) ratio = 0.5;
            else if (correctCount === 4) ratio = 1.0;

            earnedPoints += ratio * qPoints;
            details[q.id] = correctCount === q.subQuestions.length;
          }
        } else {
          // Single True / False
          const studentAns = (answers[q.id] ?? '').toString().trim().toLowerCase();
          const correctAns = (q.correctAnswer ?? '').toString().trim().toLowerCase();
          const isCorrect = studentAns === correctAns;
          details[q.id] = isCorrect;
          if (isCorrect) {
            earnedPoints += qPoints;
          }
        }
      } else if (q.type === 'short_answer') {
        const studentAns = (answers[q.id] ?? '').toString().trim().toLowerCase();
        const correctAns = (q.correctAnswer ?? '').toString().trim().toLowerCase();
        const acceptableKeys = correctAns.split(/[/;|,]/).map(k => k.trim().toLowerCase());
        const isCorrect = studentAns.length > 0 && acceptableKeys.includes(studentAns);
        details[q.id] = isCorrect;
        if (isCorrect) {
          earnedPoints += qPoints;
        }
      } else {
        hasEssay = true;
      }
    });

    const scaledScore = totalPoints > 0 ? parseFloat(((earnedPoints / totalPoints) * maxScore).toFixed(2)) : 0;
    return {
      score: scaledScore,
      autoGraded: !hasEssay,
      details
    };
  }
};
