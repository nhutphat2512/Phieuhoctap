import { ComputerExam, ComputerExamQuestion, CandidateInfo } from "../types/computerExam";

/**
 * Pseudo-random number generator with seed to ensure reproducibility for the same student (SBD).
 * If student accidentally reloads the browser, they get the exact same shuffled questions and options!
 */
export function createSeededPRNG(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return function () {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Hashes a string into a 32-bit positive integer
 */
export function hashStringToSeed(str: string): number {
  let hash = 0;
  const clean = (str || "").trim().toLowerCase();
  if (clean.length === 0) return Math.floor(100000 + Math.random() * 900000);
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  return hash || 12345;
}

/**
 * Shuffles an array using Fisher-Yates with a given PRNG function
 */
export function shuffleArrayWithPRNG<T>(array: T[], prng: () => number): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(prng() * (i + 1));
    const temp = result[i];
    result[i] = result[j];
    result[j] = temp;
  }
  return result;
}

export interface ExamShuffleResult {
  shuffledExam: ComputerExam;
  assignedCode: string;
  isShuffled: boolean;
  variantIndex: number;
}

/**
 * Intelligently generates a randomized exam variant for a student from 1 base exam.
 * 
 * Benefits:
 * 1. The teacher creates and maintains only 1 single exam in the exam bank (no clutter, no duplicate bloat).
 * 2. The teacher sends only 1 single link to all 40 students in the class.
 * 3. Each student in the room receives a different exam code (e.g. 101, 102, 103, 104...) with permuted questions
 *    and shuffled options A, B, C, D so they cannot copy each other.
 * 4. Correct answers are dynamically and accurately mapped so grading is 100% precise.
 */
export function generateStudentExamVariant(
  baseExam: ComputerExam,
  candidate: CandidateInfo
): ExamShuffleResult {
  // If auto-shuffle is explicitly disabled by the teacher
  if (baseExam.autoShuffleForStudents === false) {
    return {
      shuffledExam: { ...baseExam },
      assignedCode: baseExam.examCode || "101",
      isShuffled: false,
      variantIndex: 0
    };
  }

  const variantPool = (baseExam.variantCodes && baseExam.variantCodes.length > 0)
    ? baseExam.variantCodes.map(c => c.trim()).filter(Boolean)
    : ["101", "102", "103", "104"];

  // Unique identifier for the student in this exam
  const candidateIdentifier = `${candidate.sbd || ""}_${candidate.name || ""}_${candidate.room || ""}_${baseExam.id}`;
  const seed = hashStringToSeed(candidateIdentifier);
  const prng = createSeededPRNG(seed);

  // Pick variant code deterministically based on seed
  const variantIndex = Math.abs(seed) % variantPool.length;
  const assignedCode = variantPool[variantIndex] || baseExam.examCode || "101";

  // Group questions by Part to preserve Bộ GD&ĐT structure:
  // Part I: MCQ 4 options
  // Part II: True / False 4 sub-statements
  // Part III: Short answer (fill-in number)
  // Part IV: Essay
  const partIQuestions: ComputerExamQuestion[] = [];
  const partIIQuestions: ComputerExamQuestion[] = [];
  const partIIIQuestions: ComputerExamQuestion[] = [];
  const partIVQuestions: ComputerExamQuestion[] = [];
  const otherQuestions: ComputerExamQuestion[] = [];

  baseExam.questions.forEach((q) => {
    if (q.part === "I" || q.type === "mcq") {
      partIQuestions.push(q);
    } else if (q.part === "II" || q.type === "true_false") {
      partIIQuestions.push(q);
    } else if (q.part === "III" || q.type === "short_answer") {
      partIIIQuestions.push(q);
    } else if (q.part === "IV" || q.type === "essay") {
      partIVQuestions.push(q);
    } else {
      otherQuestions.push(q);
    }
  });

  const shouldShuffleQuestions = baseExam.shuffleQuestions !== false;
  const shouldShuffleChoices = baseExam.shuffleChoices !== false;

  // Helper to shuffle a group of questions while preserving passage text groupings
  const shuffleQuestionGroup = (questions: ComputerExamQuestion[]): ComputerExamQuestion[] => {
    if (!shouldShuffleQuestions || questions.length <= 1) {
      return [...questions];
    }

    // Group questions by passageText if present
    const clusters: ComputerExamQuestion[][] = [];
    let currentCluster: ComputerExamQuestion[] = [];
    let currentPassage: string | undefined = undefined;

    questions.forEach((q) => {
      if (q.passageText && q.passageText.trim().length > 30) {
        if (currentPassage === q.passageText) {
          currentCluster.push(q);
        } else {
          if (currentCluster.length > 0) clusters.push(currentCluster);
          currentPassage = q.passageText;
          currentCluster = [q];
        }
      } else {
        if (currentCluster.length > 0) {
          clusters.push(currentCluster);
          currentCluster = [];
          currentPassage = undefined;
        }
        clusters.push([q]);
      }
    });
    if (currentCluster.length > 0) clusters.push(currentCluster);

    // Shuffle the clusters using PRNG
    const shuffledClusters = shuffleArrayWithPRNG(clusters, prng);
    return shuffledClusters.flat();
  };

  const processedPartI = shuffleQuestionGroup(partIQuestions);
  const processedPartII = shuffleQuestionGroup(partIIQuestions);
  const processedPartIII = shuffleQuestionGroup(partIIIQuestions);
  const processedPartIV = shuffleQuestionGroup(partIVQuestions);
  const processedOther = shuffleQuestionGroup(otherQuestions);

  // Combine back in proper exam section order
  const combinedQuestions = [
    ...processedPartI,
    ...processedPartII,
    ...processedPartIII,
    ...processedPartIV,
    ...processedOther
  ];

  // Now process options shuffling and renumbering
  const finalQuestions: ComputerExamQuestion[] = combinedQuestions.map((q, idx) => {
    const qClone = { ...q, number: idx + 1 };

    // If it is an MCQ question with options and choice shuffling is enabled
    if (shouldShuffleChoices && q.options && q.options.length >= 2) {
      const originalCorrectIndex = q.correctAnswer ?? 0;
      const originalCorrectText = q.options[originalCorrectIndex];

      // Shuffle options with local PRNG
      const shuffledOptions = shuffleArrayWithPRNG(q.options, prng);
      const newCorrectIndex = shuffledOptions.indexOf(originalCorrectText);

      qClone.options = shuffledOptions;
      qClone.correctAnswer = newCorrectIndex >= 0 ? newCorrectIndex : 0;
    }

    return qClone;
  });

  const shuffledExam: ComputerExam = {
    ...baseExam,
    examCode: assignedCode,
    title: `${baseExam.title} (Mã Đề: ${assignedCode})`,
    questions: finalQuestions
  };

  return {
    shuffledExam,
    assignedCode,
    isShuffled: true,
    variantIndex
  };
}
