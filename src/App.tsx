import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useStore } from "./store";
import LoginPage from "./pages/LoginPage";
import TeacherPage from "./pages/TeacherPage";
import AdminPage from "./pages/AdminPage";
import HomePage from "./pages/HomePage";
import MaintenancePage from "./pages/MaintenancePage";

// Protected Route for Admin users
function AdminRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useStore();
  if (!currentUser) return <Navigate to="/login" replace />;
  const isSuper = currentUser.username === "admin@phieuhoctap.com" || currentUser.username === "nhutphat2512@gmail.com" || currentUser.role === "admin";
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

// Root Route - decides where to land based on current login state
function RootRoute() {
  const { currentUser } = useStore();
  const search = window.location.search;
  if (!currentUser) return <Navigate to={`/login${search}`} replace />;
  if (currentUser.role === "admin") return <Navigate to={`/admin${search}`} replace />;
  return <Navigate to={`/teacher${search}`} replace />;
}

function AppContent() {
  const { theme, currentUser, updateUser, config, fetchSystemConfig } = useStore();
  const location = useLocation();

  // Load global system config on mount to fetch maintenance mode state
  useEffect(() => {
    if (typeof fetchSystemConfig === 'function') {
      fetchSystemConfig().catch((e) => console.error("Error fetching global config:", e));
    }
  }, [fetchSystemConfig]);

  // Automatically migrate logged-in demo user name to 'Thầy Ronaldo'
  useEffect(() => {
    if (currentUser && currentUser.username === 'giao_vien_demo' && currentUser.name !== 'Thầy Ronaldo') {
      const updatedUser = { ...currentUser, name: 'Thầy Ronaldo' };
      updateUser(updatedUser);
      useStore.setState({ currentUser: updatedUser });
    }
  }, [currentUser, updateUser]);

  // Load and apply system theme on initial mount
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  // Intercept and show maintenance screen if enabled (excluding Admin paths and Admin login flow)
  const isMaintenanceActive = !!config?.maintenanceMode;
  const currentPath = location.pathname;
  
  // Checking if there is a query parameter redirect to /admin
  const searchParams = new URLSearchParams(location.search);
  const isRedirectToAdmin = searchParams.get('redirect')?.startsWith('/admin');
  
  // We only exclude the /admin page itself, or the /login page if we are specifically logging in as an Admin (via URL redirect)
  const isExcludedPath = currentPath.startsWith('/admin') || (currentPath === '/login' && isRedirectToAdmin);

  if (isMaintenanceActive && !isExcludedPath) {
    return <MaintenancePage />;
  }

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      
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

      <Route path="/" element={<HomePage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
