/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import TeacherPage from './pages/TeacherPage';
import AdminPage from './pages/AdminPage';
import { useStore } from './store';
import DonateButton from './components/DonateButton';

function ProtectedRoute({ children, role }: { children: React.ReactNode, role?: 'teacher' | 'admin' }) {
  const currentUser = useStore((state) => state.currentUser);
  
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }
  
  if (role && currentUser.role !== role) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 flex-col gap-4">
        <h1 className="text-2xl font-bold text-red-500">Từ chối truy cập</h1>
        <p className="text-gray-600">Bạn không có quyền truy cập trang này.</p>
        <a href={currentUser.role === 'admin' ? '/admin' : '/teacher'} className="text-indigo-600 font-bold hover:underline">
          Trở về trang của bạn
        </a>
      </div>
    );
  }

  return children;
}

export default function App() {
  const theme = useStore((state) => state.theme);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/teacher" element={<ProtectedRoute role="teacher"><TeacherPage /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute role="admin"><AdminPage /></ProtectedRoute>} />
        
        {/* Redirect root based on login status */}
        <Route path="/" element={<Navigate to="/teacher" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
      <DonateButton />
    </Router>
  );
}
