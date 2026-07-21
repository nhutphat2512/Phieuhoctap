import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useStore } from "./store";
import LoginPage from "./pages/LoginPage";
import TeacherPage from "./pages/TeacherPage";
import AdminPage from "./pages/AdminPage";
import HomePage from "./pages/HomePage";

// Protected Route for Admin users
function AdminRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useStore();
  if (!currentUser) return <Navigate to="/login" replace />;
  if (currentUser.role !== "admin") return <Navigate to="/" replace />;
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

export default function App() {
  const { theme, currentUser, updateUser } = useStore();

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

  return (
    <BrowserRouter>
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
    </BrowserRouter>
  );
}
