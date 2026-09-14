import React, { useState, useEffect } from "react";
import { useParams, useLocation } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../store";
import { AssignmentService } from "../services/assignmentService";
import { apiFetch } from "../utils/apiClient";
import StudentExamPage from "./StudentExamPage";
import StudentHomeworkPage from "./StudentHomeworkPage";
import { Loader2 } from "lucide-react";

/**
 * QuizResolverPage: Unified Gateway for https://www.phieuhoctap.online/quiz/:code
 * 
 * Automatically resolves whether a given code is:
 * 1. An Online Exam Room (Phòng thi trực tuyến có giám sát & chống gian lận) -> StudentExamPage
 * 2. A Homework Assignment (Phiếu học tập / Bài tập về nhà) -> StudentHomeworkPage
 */
export default function QuizResolverPage() {
  const { code: routeCode } = useParams<{ code?: string }>();
  const location = useLocation();

  // Extract code from URL path or query params (?code=... or ?id=... or ?bt=...)
  const extractTargetCode = () => {
    if (routeCode) return routeCode.trim().toUpperCase();
    const searchParams = new URLSearchParams(location.search);
    const q = searchParams.get("code") || searchParams.get("id") || searchParams.get("bt") || searchParams.get("room") || "";
    return q.trim().toUpperCase();
  };

  const targetCode = extractTargetCode();
  const [resolvedType, setResolvedType] = useState<"exam" | "homework" | "loading" | "unknown">(() => {
    if (!targetCode) return "homework"; // Without code, default to Homework / Portal search UI
    // Quick synchronous check in localStorage
    try {
      if (localStorage.getItem(`online_exam_${targetCode}`)) {
        return "exam";
      }
    } catch (e) {}
    return "loading";
  });

  useEffect(() => {
    if (!targetCode) {
      setResolvedType("homework");
      return;
    }

    let isMounted = true;

    async function detectType() {
      // 1. Fast check: localStorage online exam
      try {
        if (localStorage.getItem(`online_exam_${targetCode}`)) {
          if (isMounted) setResolvedType("exam");
          return;
        }
      } catch (e) {}

      // 2. Fast check: Server Online Exam payload
      try {
        const res = await apiFetch(`/api/online-exam/get-student-payload/${encodeURIComponent(targetCode)}`);
        if (res.ok) {
          const data = await res.json();
          if (data && (data.status === "ok" || data.questions)) {
            if (isMounted) setResolvedType("exam");
            return;
          }
        }
      } catch (err) {}

      // 3. Firestore check: user_data, online_classes or online_exams
      try {
        let snap = await getDoc(doc(db, "user_data", `exam_${targetCode}`)).catch(() => null);
        if (!snap || !snap.exists()) {
          snap = await getDoc(doc(db, "user_data", `online_exam_${targetCode}`)).catch(() => null);
        }
        if (!snap || !snap.exists()) {
          snap = await getDoc(doc(db, "online_exams", targetCode)).catch(() => null);
        }
        if (!snap || !snap.exists()) {
          snap = await getDoc(doc(db, "online_classes", targetCode)).catch(() => null);
        }
        if (snap && snap.exists()) {
          if (isMounted) setResolvedType("exam");
          return;
        }
      } catch (err) {}

      // 4. Assignment Service check
      try {
        const ass = await AssignmentService.getAssignmentByCode(targetCode, true);
        if (ass) {
          if (isMounted) setResolvedType("homework");
          return;
        }
      } catch (err) {}

      // 5. Default fallback to Homework (which provides user-friendly lookup & error handling)
      if (isMounted) setResolvedType("homework");
    }

    detectType();

    return () => {
      isMounted = false;
    };
  }, [targetCode]);

  if (resolvedType === "loading") {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-white font-sans">
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl flex flex-col items-center space-y-4 max-w-sm text-center animate-in fade-in duration-300">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-100 uppercase tracking-wider">
              Đang kết nối phòng làm bài...
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Mã: <span className="font-mono text-amber-400 font-bold">{targetCode}</span>
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (resolvedType === "exam") {
    return <StudentExamPage />;
  }

  return <StudentHomeworkPage />;
}
