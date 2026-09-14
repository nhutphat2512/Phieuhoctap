import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { onSnapshot, doc } from "firebase/firestore";
import { useStore, db } from "./store";
import LoginPage from "./pages/LoginPage";
import TeacherPage from "./pages/TeacherPage";
import AdminPage from "./pages/AdminPage";
import StudentExamPage from "./pages/StudentExamPage";
import StudentHomeworkPage from "./pages/StudentHomeworkPage";
import QuizResolverPage from "./pages/QuizResolverPage";
import HomePage from "./pages/HomePage";
import MaintenancePage from "./pages/MaintenancePage";
import { ParentPortalPage } from "./pages/ParentPortalPage";
import DemoLabPage from "./pages/DemoLabPage";
import ComputerExamPage from "./pages/ComputerExamPage";
import InteractiveGridBackground from "./components/InteractiveGridBackground";
import { VietnamNationalDayTheme } from "./components/VietnamNationalDayTheme";
import { applySeasonCssVariables } from "./utils/themeSeasons";
import { SessionSyncService } from "./services/sessionSyncService";
import { AppleNotificationHost } from "./components/Common/AppleNotification";

// Protected Route for Admin users
function AdminRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useStore();
  if (!currentUser) return <Navigate to="/login?admin=true" replace />;
  const isSuper = currentUser.username === "nhutphat2512@gmail.com" || currentUser.role === "admin";
  if (!isSuper) return <Navigate to="/" replace />;
  return <>{children}</>;
}

// Protected Route for Teacher users
function TeacherRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useStore();
  if (!currentUser) return <Navigate to="/login" replace />;
  if (currentUser.role !== "teacher" && currentUser.role !== "admin") {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

// Protected Route for Parent users
function ParentRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useStore();
  if (!currentUser) return <Navigate to="/login?role=parent" replace />;
  return <>{children}</>;
}

// Root Route - decides where to land based on current login state
function RootRoute() {
  const { currentUser } = useStore();
  const search = window.location.search;
  if (!currentUser) return <Navigate to={`/login${search}`} replace />;
  if (currentUser.role === "admin") return <Navigate to={`/admin${search}`} replace />;
  if (currentUser.role === "parent") return <Navigate to={`/parent${search}`} replace />;
  return <Navigate to={`/teacher${search}`} replace />;
}

function AppContent() {
  const theme = useStore((s) => s.theme);
  const seasonTheme = useStore((s) => s.seasonTheme);
  const currentUser = useStore((s) => s.currentUser);
  const updateUser = useStore((s) => s.updateUser);
  const config = useStore((s) => s.config);
  const location = useLocation();

  // Load & listen to global system config and security policy realtime from Firestore
  useEffect(() => {
    let unsubConfig: (() => void) | null = null;
    let unsubSecPolicy: (() => void) | null = null;

    try {
      unsubConfig = onSnapshot(doc(db, "system_config", "global"), (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          useStore.setState((prev) => ({
            config: { ...prev.config, ...data }
          }));
        }
      }, (err) => {
        console.warn("Realtime system config error:", err);
      });
    } catch (e) {
      console.error("Failed to setup realtime listener for config:", e);
    }

    try {
      unsubSecPolicy = onSnapshot(doc(db, "security_policy", "global"), (snap) => {
        if (snap.exists()) {
          const data = snap.data() as any;
          useStore.setState((prev) => ({
            securityPolicy: { 
              ...prev.securityPolicy, 
              ...data,
              encryption: { ...prev.securityPolicy?.encryption, ...(data.encryption || {}) },
              accessControl: { 
                admin: { ...prev.securityPolicy?.accessControl?.admin, ...(data.accessControl?.admin || {}) },
                teacher: { ...prev.securityPolicy?.accessControl?.teacher, ...(data.accessControl?.teacher || {}) },
                student: { ...prev.securityPolicy?.accessControl?.student, ...(data.accessControl?.student || {}) }
              },
              firewall: { ...prev.securityPolicy?.firewall, ...(data.firewall || {}) },
              authPolicy: { ...prev.securityPolicy?.authPolicy, ...(data.authPolicy || {}) }
            }
          }));
        }
      }, (err) => {
        console.warn("Realtime security policy error:", err);
      });
    } catch (e) {
      console.error("Failed to setup realtime listener for security policy:", e);
    }

    return () => {
      if (unsubConfig) unsubConfig();
      if (unsubSecPolicy) unsubSecPolicy();
    };
  }, []);

  // Đồng bộ thiết bị & phiên đăng nhập đa nền tảng theo thời gian thực (Multi-Device Session Sync)
  useEffect(() => {
    if (!currentUser) return;

    // 1. Đăng ký/cập nhật phiên thiết bị hiện tại lên Firestore
    SessionSyncService.registerOrUpdateSession(currentUser);

    // 2. Lắng nghe cập nhật phiên thời gian thực từ Firestore
    const unsubscribe = SessionSyncService.subscribeToUserSessions(currentUser, (sessions) => {
      const currentDeviceId = SessionSyncService.getOrCreateDeviceId();
      const thisSession = sessions.find((s) => s.deviceId === currentDeviceId);
      
      // Nếu phiên của thiết bị này đã bị hủy từ xa từ thiết bị khác
      if (thisSession && thisSession.status === 'revoked') {
        alert("Phiên đăng nhập trên thiết bị này đã được đăng xuất từ xa bởi tài khoản của bạn.");
        useStore.getState().logout();
      }
    });

    // 3. Heartbeat cập nhật trạng thái hoạt động mỗi 90 giây
    const heartbeatTimer = setInterval(() => {
      SessionSyncService.registerOrUpdateSession(currentUser);
    }, 90000);

    return () => {
      clearInterval(heartbeatTimer);
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [currentUser?.id, currentUser?.username, currentUser?.email]);

  // Kiểm tra tài khoản có bị cấm không - nếu bị cấm thì tự động văng ra (đăng xuất) ngay lập tức mà không hiện thông báo cấm
  useEffect(() => {
    if (!currentUser) return;
    const isSuperOrAdmin = currentUser.username === 'nhutphat2512@gmail.com' || currentUser.role === 'admin';
    if (!isSuperOrAdmin) {
      const banCheck = useStore.getState().checkIsBanned({ 
        email: currentUser.email, 
        username: currentUser.username 
      });
      if (banCheck.isBanned || currentUser.isBanned) {
        useStore.getState().logout();
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
      }
    }
  }, [currentUser]);

  // Load and apply system theme & season on initial mount and when changed
  useEffect(() => {
    if (currentUser) {
      const uName = (currentUser.username || currentUser.email || '').toLowerCase().trim();
      if (uName === 'nhutphat2512@gmail.com' && (currentUser.name !== 'Đoàn Nhựt Phát' || currentUser.role !== 'admin' || !currentUser.isPremiumActive)) {
        updateUser({
          ...currentUser,
          name: 'Đoàn Nhựt Phát',
          role: 'admin',
          isPremiumActive: true
        });
      }
    }
  }, [currentUser?.username, currentUser?.email, currentUser?.name, currentUser?.role, currentUser?.isPremiumActive, updateUser]);

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    const currentSeason = seasonTheme || 'festive_vn';
    root.setAttribute("data-season", currentSeason);
    const customColors = config?.customSeasonColors;
    applySeasonCssVariables(currentSeason, customColors);
  }, [theme, seasonTheme, config?.customSeasonColors]);

  // Intercept and show maintenance screen if enabled across ALL devices
  const isMaintenanceActive = !!config?.maintenanceMode;
  const isAdminUser = currentUser && (currentUser.username === 'nhutphat2512@gmail.com' || currentUser.role === 'admin');
  const currentPath = location.pathname;
  
  // Require secret admin path /admin2512 or ?admin=true parameter for unauthenticated access during maintenance mode
  const isSecretAdminPath = currentPath === '/admin2512' || currentPath.startsWith('/admin2512');
  const isAdminAccessAttempt = isSecretAdminPath || location.search.includes('admin=true');

  if (isMaintenanceActive && !isAdminUser && !isAdminAccessAttempt) {
    return <MaintenancePage />;
  }

  return (
    <div className="relative min-h-screen">
      <AppleNotificationHost />
      <VietnamNationalDayTheme />
      <InteractiveGridBackground />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin2512" element={<LoginPage />} />
        
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminPage />
            </AdminRoute>
          }
        />

        <Route
          path="/teacher"
          element={
            <TeacherRoute>
              <TeacherPage />
            </TeacherRoute>
          }
        />

        {/* Parent Portal & Tinder-style Tutor Match */}
        <Route
          path="/parent"
          element={
            <ParentRoute>
              <ParentPortalPage />
            </ParentRoute>
          }
        />
        <Route path="/tutor-match" element={<ParentPortalPage />} />
        <Route path="/giasu" element={<ParentPortalPage />} />
        <Route path="/tim-giasu" element={<ParentPortalPage />} />

        {/* Online Exam Portal (EOS - Exam Online System / Phòng thi) */}
        <Route path="/thi-thu" element={<ComputerExamPage />} />
        <Route path="/thi-thu/:code" element={<ComputerExamPage />} />
        <Route path="/thi-may-tinh" element={<ComputerExamPage />} />
        <Route path="/thi-may-tinh/:code" element={<ComputerExamPage />} />
        <Route path="/computer-exam" element={<ComputerExamPage />} />
        <Route path="/computer-exam/:code" element={<ComputerExamPage />} />

        <Route path="/eos" element={<StudentExamPage />} />
        <Route path="/eos/:code" element={<StudentExamPage />} />
        <Route path="/phong-thi" element={<StudentExamPage />} />
        <Route path="/phong-thi/:code" element={<StudentExamPage />} />
        <Route path="/phongthi" element={<StudentExamPage />} />
        <Route path="/phongthi/:code" element={<StudentExamPage />} />
        <Route path="/exam" element={<StudentExamPage />} />
        <Route path="/exam/:code" element={<StudentExamPage />} />
        <Route path="/online-exam" element={<StudentExamPage />} />
        <Route path="/online-exam/:code" element={<StudentExamPage />} />
        <Route path="/online" element={<StudentExamPage />} />
        <Route path="/online/:code" element={<StudentExamPage />} />
        <Route path="/thi" element={<StudentExamPage />} />
        <Route path="/thi/:code" element={<StudentExamPage />} />
        <Route path="/student-exam" element={<StudentExamPage />} />
        <Route path="/student-exam/:code" element={<StudentExamPage />} />
        <Route path="/de-thi" element={<QuizResolverPage />} />
        <Route path="/de-thi/:code" element={<QuizResolverPage />} />
        <Route path="/dethi" element={<QuizResolverPage />} />
        <Route path="/dethi/:code" element={<QuizResolverPage />} />

        {/* Universal Student Quiz & Homework Portal (/quiz, /homework, /bai-tap) */}
        <Route path="/quiz" element={<QuizResolverPage />} />
        <Route path="/quiz/:code" element={<QuizResolverPage />} />
        <Route path="/homework" element={<StudentHomeworkPage />} />
        <Route path="/homework/:code" element={<StudentHomeworkPage />} />
        <Route path="/bai-tap" element={<StudentHomeworkPage />} />
        <Route path="/bai-tap/:code" element={<StudentHomeworkPage />} />
        <Route path="/baitap" element={<StudentHomeworkPage />} />
        <Route path="/baitap/:code" element={<StudentHomeworkPage />} />
        <Route path="/assignment" element={<StudentHomeworkPage />} />
        <Route path="/assignment/:code" element={<StudentHomeworkPage />} />

        {/* 🧪 Dedicated Interactive Demo Lab & Technology Showcase Landing Page */}
        <Route path="/demo-lab" element={<DemoLabPage />} />
        <Route path="/demo" element={<DemoLabPage />} />
        <Route path="/trai-nghiem" element={<DemoLabPage />} />
        <Route path="/thuc-nghiem" element={<DemoLabPage />} />
        <Route path="/lab" element={<DemoLabPage />} />

        <Route path="/" element={<HomePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
