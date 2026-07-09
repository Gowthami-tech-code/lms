import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Building,
  Megaphone,
  BarChart3,
  UserCircle,
  BookOpen,
  ClipboardList,
  HelpCircle,
  CalendarCheck,
  Compass,
  LogOut
} from 'lucide-react';

export default function Sidebar({ role, activeTab, setActiveTab, onLogout, userName }) {
  // Navigation menus configured by role
  const getMenuItems = () => {
    switch (role) {
      case 'admin':
        return [
          { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
          { id: 'users', name: 'Manage Users', icon: Users },
          { id: 'courses', name: 'Manage Courses', icon: GraduationCap },
          { id: 'departments', name: 'Academic Units', icon: Building },
          { id: 'announcements', name: 'Announcements', icon: Megaphone },
          { id: 'reports', name: 'Generate Reports', icon: BarChart3 },
          { id: 'profile', name: 'My Profile', icon: UserCircle },
        ];
      case 'faculty':
        return [
          { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
          { id: 'courses', name: 'Assigned Courses', icon: BookOpen },
          { id: 'assignments', name: 'Assignments', icon: ClipboardList },
          { id: 'quizzes', name: 'Manage Quizzes', icon: HelpCircle },
          { id: 'attendance', name: 'Attendance Sheet', icon: CalendarCheck },
          { id: 'reports', name: 'Performance Reports', icon: BarChart3 },
          { id: 'profile', name: 'My Profile', icon: UserCircle },
        ];
      case 'student':
        default:
        return [
          { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
          { id: 'courses', name: 'My Courses', icon: BookOpen },
          { id: 'attendance', name: 'Attendance Record', icon: CalendarCheck },
          { id: 'quizzes', name: 'MCQ Quizzes', icon: HelpCircle },
          { id: 'assignments', name: 'Assignments', icon: ClipboardList },
          { id: 'nptel', name: 'NPTEL Tracker', icon: Compass },
          { id: 'profile', name: 'My Profile', icon: UserCircle },
        ];
    }
  };

  const menuItems = getMenuItems();

  return (
    <aside className="w-64 bg-[#0f172a] text-white flex flex-col h-screen fixed left-0 top-0 z-20 transition-all duration-200 border-r border-slate-800" id="lms-sidebar">
      {/* Brand branding banner */}
      <div className="h-16 flex items-center gap-3 px-6 border-b border-slate-800">
        <div className="w-8 h-8 rounded bg-indigo-500 flex items-center justify-center text-white font-bold text-lg">
          L
        </div>
        <div className="flex flex-col">
          <span className="font-bold text-base font-display text-white tracking-tight leading-none">
            LMS Pro
          </span>
          <span className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase mt-1 leading-none">
            {role} Portal
          </span>
        </div>
      </div>

      {/* Nav List */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-150 cursor-pointer ${
                isActive
                  ? 'bg-[#334155] text-white'
                  : 'text-[#94a3b8] hover:text-white hover:bg-slate-800/40'
              }`}
            >
              <Icon size={18} className={isActive ? 'text-white' : 'text-slate-400'} />
              <span>{item.name}</span>
            </button>
          );
        })}
      </nav>

      {/* User Footer Profile & Sign Out button */}
      <div className="p-4 border-t border-slate-800 bg-[#090d16]">
        <div className="flex items-center gap-3 mb-3 px-2">
          <div className="w-9 h-9 rounded-full bg-slate-700 text-white flex items-center justify-center font-bold text-sm">
            {userName.charAt(0)}
          </div>
          <div className="flex flex-col overflow-hidden">
            <span className="text-xs font-semibold text-slate-200 truncate">
              {userName}
            </span>
            <span className="text-[10px] text-slate-400 uppercase font-medium">
              {role}
            </span>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-950/30 hover:text-red-300 rounded-lg transition-all cursor-pointer"
        >
          <LogOut size={14} />
          <span>Sign Out Session</span>
        </button>
      </div>
    </aside>
  );
}
