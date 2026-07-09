import React, { useState, useEffect } from 'react';
import LoginScreen from './components/LoginScreen.jsx';
import Sidebar from './components/Sidebar.jsx';
import Navbar from './components/Navbar.jsx';
import AdminDashboard from './components/AdminDashboard.jsx';
import FacultyDashboard from './components/FacultyDashboard.jsx';
import StudentDashboard from './components/StudentDashboard.jsx';
import ProfileManagement from './components/ProfileManagement.jsx';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('lms_token'));
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [darkMode, setDarkMode] = useState(
    localStorage.getItem('lms_theme') === 'dark' ||
    (!('lms_theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)
  );

  // Authenticate & fetch details on initial mount
  useEffect(() => {
    const fetchProfile = async () => {
      if (!token) return;
      try {
        const res = await fetch('/api/auth/profile', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setUser(data);
        } else {
          // Token expired or invalid
          handleLogout();
        }
      } catch (e) {
        console.error('Error authenticating user session:', e);
      }
    };
    fetchProfile();
  }, [token]);

  // Sync theme selection to document root element
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('lms_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('lms_theme', 'light');
    }
  }, [darkMode]);

  const handleLoginSuccess = (newToken, loggedUser) => {
    localStorage.setItem('lms_token', newToken);
    setToken(newToken);
    setUser(loggedUser);
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('lms_token');
    setToken(null);
    setUser(null);
  };

  const handleProfileUpdate = (updatedUser) => {
    setUser(updatedUser);
  };

  // Safe fallback if token is loading/not authenticated
  if (!token || !user) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className={`min-h-screen bg-[#f8fafc] dark:bg-zinc-950 text-gray-900 dark:text-zinc-100 font-sans transition-colors duration-200`}>
      
      {/* 1. Left Nav Sidebar layout */}
      <Sidebar
        role={user.role}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogout={handleLogout}
        userName={user.name}
      />

      {/* 2. Main Page Layout (Offset by Sidebar width) */}
      <div className="pl-64 flex flex-col min-h-screen">
        
        {/* Top Navbar */}
        <Navbar
          activeTab={activeTab}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          token={token}
          user={user}
        />

        {/* Content Workspace router */}
        <main className="flex-1 p-8 overflow-y-auto">
          
          {activeTab === 'profile' ? (
            <ProfileManagement
              token={token}
              user={user}
              onProfileUpdate={handleProfileUpdate}
            />
          ) : user.role === 'admin' ? (
            <AdminDashboard
              token={token}
              activeTab={activeTab}
            />
          ) : user.role === 'faculty' ? (
            <FacultyDashboard
              token={token}
              activeTab={activeTab}
            />
          ) : (
            <StudentDashboard
              token={token}
              activeTab={activeTab}
            />
          )}

        </main>

      </div>

    </div>
  );
}
