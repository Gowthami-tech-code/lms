import { useState, useEffect } from 'react';
import { Bell, Megaphone, Sun, Moon, User, Check, RefreshCw } from 'lucide-react';

export default function Navbar({ activeTab, darkMode, setDarkMode, token, user }) {
  const [notifications, setNotifications] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showAnnouncements, setShowAnnouncements] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchAlerts = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const [notifRes, annRes] = await Promise.all([
        fetch('/api/notifications', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/announcements', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      if (notifRes.ok) {
        const notifData = await notifRes.json();
        setNotifications(notifData);
      }
      if (annRes.ok) {
        const annData = await annRes.json();
        setAnnouncements(annData);
      }
    } catch (e) {
      console.error('Error fetching notifications:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
    // Poll notifications every 30 seconds
    const interval = setInterval(fetchAlerts, 30000);
    return () => clearInterval(interval);
  }, [token]);

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      }
    } catch (e) {
      console.error('Error marking all as read:', e);
    }
  };

  const getUnreadCount = () => notifications.filter(n => !n.isRead).length;

  const getTitle = () => {
    const raw = activeTab.charAt(0).toUpperCase() + activeTab.slice(1);
    if (raw === 'Courses') return 'Academic Courses';
    if (raw === 'Nptel') return 'NPTEL Tracker & Portfolios';
    if (raw === 'Reports') return 'Institutional Analytics & Reports';
    if (raw === 'Departments') return 'Academic Units & Programs';
    return raw;
  };

  return (
    <header className="h-16 border-b border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center justify-between px-8 sticky top-0 z-10 transition-all" id="lms-navbar">
      
      {/* Tab Context Section Title */}
      <div className="flex items-center gap-3">
        <h2 className="text-lg font-bold font-display text-gray-900 dark:text-white tracking-tight">
          {getTitle()}
        </h2>
      </div>

      {/* Control Tools */}
      <div className="flex items-center gap-4">
        
        {/* Toggle Dark Mode Button */}
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="p-2 text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-zinc-800/80 rounded-xl transition-all cursor-pointer"
          title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {darkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Global Announcements Drawer Button */}
        <div className="relative">
          <button
            onClick={() => {
              setShowAnnouncements(!showAnnouncements);
              setShowNotifications(false);
            }}
            className="p-2 text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-zinc-800/80 rounded-xl transition-all relative cursor-pointer"
            title="General Campus Announcements"
          >
            <Megaphone size={18} />
            {announcements.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-indigo-600 dark:bg-indigo-500 rounded-full animate-ping" />
            )}
          </button>

          {/* Announcements Popover */}
          {showAnnouncements && (
            <div className="absolute right-0 mt-2.5 w-80 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl shadow-xl z-30 p-4 max-h-[420px] overflow-y-auto animate-fade-in">
              <div className="flex justify-between items-center mb-3">
                <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider font-display">Campus Announcements</h4>
                <button onClick={fetchAlerts} className="text-gray-400 hover:text-gray-600 dark:hover:text-white">
                  <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
                </button>
              </div>
              
              <div className="space-y-3">
                {announcements.length === 0 ? (
                  <p className="text-xs text-gray-400 dark:text-gray-500 text-center py-4">No recent system announcements</p>
                ) : (
                  announcements.map(ann => (
                    <div key={ann.id} className="p-3 bg-gray-50 dark:bg-zinc-800/50 border border-gray-100 dark:border-zinc-800/20 rounded-xl">
                      <span className="block text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wide mb-1">
                        {ann.senderName} ({ann.senderRole})
                      </span>
                      <h5 className="text-xs font-semibold text-gray-900 dark:text-white leading-tight">{ann.title}</h5>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">{ann.content}</p>
                      <span className="block text-[9px] text-gray-400 mt-2 font-mono">
                        {new Date(ann.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* System Alerts Trigger Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowAnnouncements(false);
            }}
            className="p-2 text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-zinc-800/80 rounded-xl transition-all relative cursor-pointer"
            title="System Notifications"
          >
            <Bell size={18} />
            {getUnreadCount() > 0 && (
              <span className="absolute top-1.5 right-1.5 px-1 py-0.5 min-w-[14px] text-[8px] font-bold text-white bg-indigo-600 rounded-full flex items-center justify-center leading-none">
                {getUnreadCount()}
              </span>
            )}
          </button>

          {/* Notifications Dropdown list */}
          {showNotifications && (
            <div className="absolute right-0 mt-2.5 w-80 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl shadow-xl z-30 p-4 max-h-[420px] overflow-y-auto animate-fade-in">
              <div className="flex justify-between items-center mb-3">
                <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider font-display">Inbox Alert Notifications</h4>
                {getUnreadCount() > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <Check size={10} />
                    <span>Mark all read</span>
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {notifications.length === 0 ? (
                  <p className="text-xs text-gray-400 dark:text-gray-500 text-center py-4">No recent notification alerts</p>
                ) : (
                  notifications.map(notif => (
                    <div
                      key={notif.id}
                      className={`p-3 border rounded-xl transition-all ${
                        notif.isRead
                          ? 'bg-white dark:bg-zinc-900 border-gray-100 dark:border-zinc-800 text-gray-500'
                          : 'bg-indigo-50/40 dark:bg-indigo-950/20 border-indigo-100/50 dark:border-indigo-900/10 text-gray-900 dark:text-white'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <h5 className="text-xs font-semibold leading-tight">{notif.title}</h5>
                        {!notif.isRead && (
                          <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full shrink-0 ml-1.5 mt-1" />
                        )}
                      </div>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-snug">{notif.message}</p>
                      <span className="block text-[9px] text-gray-400 mt-2 font-mono">
                        {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Compact User Meta Info */}
        <div className="flex items-center gap-2.5 pl-4 border-l border-gray-100 dark:border-zinc-800">
          <div className="w-9 h-9 rounded-full overflow-hidden bg-indigo-50 dark:bg-zinc-800 flex items-center justify-center border border-gray-100 dark:border-zinc-700">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <User size={16} className="text-indigo-600 dark:text-indigo-400" />
            )}
          </div>
          <div className="hidden md:flex flex-col">
            <span className="text-xs font-semibold text-gray-900 dark:text-white">{user.name}</span>
            <span className="text-[9px] text-gray-400 font-medium tracking-wide uppercase">{user.role}</span>
          </div>
        </div>

      </div>

    </header>
  );
}
