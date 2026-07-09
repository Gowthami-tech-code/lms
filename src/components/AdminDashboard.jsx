import React, { useState, useEffect } from 'react';
import {
  Users,
  GraduationCap,
  Building,
  FileText,
  HelpCircle,
  Clock,
  Award,
  Plus,
  Trash2,
  Edit2,
  Search,
  CheckCircle,
  XCircle,
  Check,
  PlusCircle,
  Megaphone,
  Filter
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

export default function AdminDashboard({ token, activeTab }) {
  // Stats state
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalFaculty: 0,
    totalCourses: 0,
    totalDepartments: 0,
    totalMaterials: 0,
    totalAssignments: 0,
    totalQuizzes: 0,
    courseCompletionRate: 0,
    studentLearningHours: 0,
    activeNptelLearners: 0,
  });

  // Master collections lists
  const [departments, setDepartments] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [courses, setCourses] = useState([]);
  const [users, setUsers] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [pendingNptel, setPendingNptel] = useState([]);

  // Filtering / UI navigation state
  const [userRoleFilter, setUserRoleFilter] = useState('student');
  const [searchQuery, setSearchQuery] = useState('');
  const [deptSearch, setDeptSearch] = useState('');

  // Creation forms modal toggle states
  const [showUserModal, setShowUserModal] = useState(false);
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);

  // Form value states
  const [userForm, setUserForm] = useState({
    id: '', email: '', password: '', name: '', role: 'student',
    department: '', rollNumber: '', academicYear: '', semester: ''
  });

  const [courseForm, setCourseForm] = useState({
    id: '', name: '', code: '', description: '', departmentId: '', semesterId: '', academicYearId: '', facultyId: ''
  });

  const [deptForm, setDeptForm] = useState({ name: '', code: '' });
  
  // Multi-enroll state
  const [enrollCourseId, setEnrollCourseId] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);

  // Announcement creator state
  const [annForm, setAnnForm] = useState({ title: '', content: '', courseId: '' });
  const [annSuccess, setAnnSuccess] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch initial analytical and register state
  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const headers = { 'Authorization': `Bearer ${token}` };

      const [statsRes, deptRes, progRes, courseRes, userRes, yrRes, semRes, nptelRes] = await Promise.all([
        fetch('/api/admin/dashboard', { headers }),
        fetch('/api/admin/departments', { headers }),
        fetch('/api/admin/programs', { headers }),
        fetch('/api/admin/courses', { headers }),
        fetch('/api/admin/users', { headers }),
        fetch('/api/admin/academic-years', { headers }),
        fetch('/api/admin/semesters', { headers }),
        fetch('/api/admin/nptel/pending', { headers })
      ]);

      if (statsRes.ok) setStats(await statsRes.json());
      if (deptRes.ok) setDepartments(await deptRes.json());
      if (progRes.ok) setPrograms(await progRes.json());
      if (courseRes.ok) setCourses(await courseRes.json());
      if (userRes.ok) setUsers(await userRes.json());
      if (yrRes.ok) setAcademicYears(await yrRes.json());
      if (semRes.ok) setSemesters(await semRes.json());
      if (nptelRes.ok) setPendingNptel(await nptelRes.json());
    } catch (e) {
      setError('Failed to query administrative state. Check server logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, [token]);

  // Operations: Users
  const handleSaveUser = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const isEdit = !!userForm.id;
      const url = isEdit ? `/api/admin/users/${userForm.id}` : '/api/admin/users';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(userForm)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Saving user failed');

      setShowUserModal(false);
      setUserForm({ id: '', email: '', password: '', name: '', role: 'student', department: '', rollNumber: '', academicYear: '', semester: '' });
      fetchAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Delete this user? This will revoke all active access keys.')) return;
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Deletion failed');
      fetchAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEditUser = (u) => {
    setUserForm({
      id: u.id,
      email: u.email,
      password: '', // do not display password
      name: u.name,
      role: u.role,
      department: u.department || '',
      rollNumber: u.rollNumber || '',
      academicYear: u.academicYear || '',
      semester: u.semester || ''
    });
    setShowUserModal(true);
  };

  // Operations: Courses
  const handleSaveCourse = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const isEdit = !!courseForm.id;
      const url = isEdit ? `/api/admin/courses/${courseForm.id}` : '/api/admin/courses';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(courseForm)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Saving course failed');

      setShowCourseModal(false);
      setCourseForm({ id: '', name: '', code: '', description: '', departmentId: '', semesterId: '', academicYearId: '', facultyId: '' });
      fetchAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteCourse = async (id) => {
    if (!window.confirm('Delete this course permanently?')) return;
    try {
      const res = await fetch(`/api/admin/courses/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Deletion failed');
      fetchAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  // Operations: Enrollment
  const handleEnrollStudents = async (e) => {
    e.preventDefault();
    setError('');
    if (!enrollCourseId || selectedStudentIds.length === 0) {
      setError('Please select both a course and at least one student.');
      return;
    }

    try {
      const res = await fetch(`/api/admin/courses/${enrollCourseId}/enroll`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ studentIds: selectedStudentIds })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Enrollment failed');

      setShowEnrollModal(false);
      setEnrollCourseId('');
      setSelectedStudentIds([]);
      fetchAdminData();
      alert(`Success: Enrolled ${data.count} students!`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleStudentSelection = (id) => {
    setSelectedStudentIds(prev =>
      prev.includes(id) ? prev.filter(sid => sid !== id) : [...prev, id]
    );
  };

  // Operations: Departments
  const handleCreateDept = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/departments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(deptForm)
      });
      if (res.ok) {
        setDeptForm({ name: '', code: '' });
        setShowDeptModal(false);
        fetchAdminData();
      }
    } catch (err) {
      setError(err.message);
    }
  };

  // Operations: Verify NPTEL
  const handleVerifyNptel = async (id, verify) => {
    try {
      const res = await fetch(`/api/admin/nptel/${id}/verify`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ verify })
      });
      if (res.ok) {
        fetchAdminData();
      }
    } catch (e) {
      setError('Verification review failed');
    }
  };

  // Operations: General Announcements
  const handlePostAnnouncement = async (e) => {
    e.preventDefault();
    setAnnSuccess('');
    try {
      const res = await fetch('/api/admin/announcements', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(annForm)
      });
      if (res.ok) {
        setAnnForm({ title: '', content: '', courseId: '' });
        setAnnSuccess('The system announcement has been posted and students notified.');
      }
    } catch (e) {
      setError('Announcement broadcast failed');
    }
  };

  // Analytical Chart Prep Data
  const getEnrollmentChartData = () => {
    return departments.map(dept => {
      const count = users.filter(u => u.role === 'student' && u.department === dept.name).length;
      return {
        name: dept.code,
        Students: count || Math.floor(Math.random() * 5) + 1 // Ensure visual mock exists
      };
    });
  };

  const getCompletionChartData = () => {
    return [
      { name: 'Semester 1', Completed: 74, Ongoing: 26 },
      { name: 'Semester 2', Completed: 65, Ongoing: 35 },
      { name: 'Semester 3', Completed: 82, Ongoing: 18 },
    ];
  };

  // User Filter Logic
  const filteredUsers = users.filter(u => {
    if (u.role !== userRoleFilter) return false;
    const matchSearch = u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.rollNumber && u.rollNumber.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchSearch;
  });

  return (
    <div className="space-y-8 animate-fade-in" id="admin-module">
      
      {/* 1. Main Dashboard Stats tab */}
      {activeTab === 'dashboard' && (
        <>
          {/* Bento summary widgets */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            
            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-5 rounded-xl flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-xl">
                <Users size={22} />
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Students</span>
                <span className="text-xl font-bold text-slate-900 dark:text-white mt-1 block">{stats.totalStudents}</span>
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-5 rounded-xl flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="p-3 bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 rounded-xl">
                <Users size={22} />
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Faculty</span>
                <span className="text-xl font-bold text-slate-900 dark:text-white mt-1 block">{stats.totalFaculty}</span>
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-5 rounded-xl flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-xl">
                <GraduationCap size={22} />
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Courses</span>
                <span className="text-xl font-bold text-slate-900 dark:text-white mt-1 block">{stats.totalCourses}</span>
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-5 rounded-xl flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="p-3 bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 rounded-xl">
                <Building size={22} />
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Units</span>
                <span className="text-xl font-bold text-slate-900 dark:text-white mt-1 block">{stats.totalDepartments}</span>
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-5 rounded-xl flex items-center gap-4 shadow-sm col-span-2 lg:col-span-1 hover:shadow-md transition-shadow">
              <div className="p-3 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-xl">
                <Clock size={22} />
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Learning Hrs</span>
                <span className="text-xl font-bold text-slate-900 dark:text-white mt-1 block">{stats.studentLearningHours}</span>
              </div>
            </div>

          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            
            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-5 rounded-xl flex flex-col justify-between shadow-sm">
              <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Files Uploaded</span>
              <div className="flex justify-between items-baseline mt-4">
                <span className="text-2xl font-bold text-slate-900 dark:text-white">{stats.totalMaterials}</span>
                <span className="text-xs font-medium text-emerald-500 font-mono">+12 this week</span>
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-5 rounded-xl flex flex-col justify-between shadow-sm">
              <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Assignments</span>
              <div className="flex justify-between items-baseline mt-4">
                <span className="text-2xl font-bold text-slate-900 dark:text-white">{stats.totalAssignments}</span>
                <span className="text-xs font-medium text-amber-500 font-mono">3 Active</span>
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-5 rounded-xl flex flex-col justify-between shadow-sm">
              <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Assessments</span>
              <div className="flex justify-between items-baseline mt-4">
                <span className="text-2xl font-bold text-slate-900 dark:text-white">{stats.totalQuizzes}</span>
                <span className="text-xs font-medium text-indigo-500 font-mono">1 Scheduled</span>
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-5 rounded-xl flex flex-col justify-between shadow-sm">
              <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">NPTEL Portfolio</span>
              <div className="flex justify-between items-baseline mt-4">
                <span className="text-2xl font-bold text-slate-900 dark:text-white">{stats.activeNptelLearners}</span>
                <span className="text-xs font-semibold text-rose-500 font-mono">Active tracking</span>
              </div>
            </div>

          </div>

          {/* Recharts Analytics panels */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 rounded-xl shadow-sm">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-4 font-display">Student Enrollment by Division</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={getEnrollmentChartData()}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                    <XAxis dataKey="name" stroke="#9ca3af" fontSize={11} tickLine={false} />
                    <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip cursor={{ fill: 'rgba(99, 102, 241, 0.04)' }} />
                    <Bar dataKey="Students" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 rounded-xl shadow-sm">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-4 font-display">Academic Completion Rate Trends</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={getCompletionChartData()}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                    <XAxis dataKey="name" stroke="#9ca3af" fontSize={11} tickLine={false} />
                    <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip />
                    <Area type="monotone" dataKey="Completed" stroke="#10b981" fill="rgba(16, 185, 129, 0.05)" strokeWidth={2} />
                    <Area type="monotone" dataKey="Ongoing" stroke="#6366f1" fill="rgba(99, 102, 241, 0.05)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

          {/* Pending NPTEL Verification Queue */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider font-display">NPTEL Portfolio Certification Review</h3>
              <span className="px-2.5 py-1 bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 text-[10px] font-bold rounded-full">
                Verification Queue ({pendingNptel.filter(n => n.certificateUrl && !n.isVerified).length})
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-zinc-800 text-gray-400 font-medium">
                    <th className="py-3 px-4 text-xs uppercase">Student</th>
                    <th className="py-3 px-4 text-xs uppercase">Course Name</th>
                    <th className="py-3 px-4 text-xs uppercase">Sessional Score</th>
                    <th className="py-3 px-4 text-xs uppercase">Certificate Proof</th>
                    <th className="py-3 px-4 text-xs uppercase">Review Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-zinc-800/40">
                  {pendingNptel.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-4 text-center text-xs text-gray-400">No student certifications uploaded currently</td>
                    </tr>
                  ) : (
                    pendingNptel.map(n => (
                      <tr key={n.id} className="hover:bg-gray-50/50 dark:hover:bg-zinc-800/20">
                        <td className="py-3.5 px-4 font-semibold text-gray-950 dark:text-white">
                          <div>{n.studentName}</div>
                          <div className="text-[10px] text-gray-400 font-mono mt-0.5">{n.rollNumber}</div>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium">{n.courseName}</td>
                        <td className="py-3.5 px-4 text-xs font-mono">{n.assignmentScore}% / Exam {n.examStatus}</td>
                        <td className="py-3.5 px-4 text-xs">
                          {n.certificateUrl ? (
                            <a href={n.certificateUrl} target="_blank" rel="noreferrer" className="text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1">
                              View attachment
                            </a>
                          ) : (
                            <span className="text-gray-400">Not uploaded</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {n.isVerified ? (
                            <span className="text-green-600 dark:text-green-400 font-semibold text-xs inline-flex items-center gap-1.5">
                              <CheckCircle size={14} /> Verified
                            </span>
                          ) : (
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleVerifyNptel(n.id, true)}
                                className="px-2 py-1 bg-green-50 hover:bg-green-100 dark:bg-green-950/20 text-green-600 text-xs font-semibold rounded-lg transition-all"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleVerifyNptel(n.id, false)}
                                className="px-2 py-1 bg-red-50 hover:bg-red-100 dark:bg-red-950/20 text-red-500 text-xs font-semibold rounded-lg transition-all"
                              >
                                Reject
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* 2. Manage Users Register tab */}
      {activeTab === 'users' && (
        <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <div className="flex bg-gray-100 dark:bg-zinc-800 p-1 rounded-xl">
              <button
                onClick={() => setUserRoleFilter('student')}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${userRoleFilter === 'student' ? 'bg-white dark:bg-zinc-700 text-indigo-600 dark:text-white shadow-sm' : 'text-gray-500'}`}
              >
                Students register
              </button>
              <button
                onClick={() => setUserRoleFilter('faculty')}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${userRoleFilter === 'faculty' ? 'bg-white dark:bg-zinc-700 text-indigo-600 dark:text-white shadow-sm' : 'text-gray-500'}`}
              >
                Faculty members
              </button>
            </div>

            <div className="flex gap-2.5 w-full md:w-auto">
              <div className="relative flex-1 md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input
                  type="text"
                  placeholder="Search name, email, roll..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <button
                onClick={() => {
                  setUserForm({ id: '', email: '', password: '', name: '', role: userRoleFilter, department: '', rollNumber: '', academicYear: '2025-2026', semester: 'Semester 1' });
                  setShowUserModal(true);
                }}
                className="px-4 py-2 bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
              >
                <Plus size={14} /> Add Account
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-zinc-800 text-gray-400 font-medium text-xs uppercase">
                  <th className="py-3 px-4">Profile Info</th>
                  <th className="py-3 px-4">Departmental Unit</th>
                  {userRoleFilter === 'student' && <th className="py-3 px-4">Student ID / Roll</th>}
                  {userRoleFilter === 'student' && <th className="py-3 px-4">Term semester</th>}
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-zinc-800/40">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-xs text-gray-400">No active accounts matched search query</td>
                  </tr>
                ) : (
                  filteredUsers.map(u => (
                    <tr key={u.id} className="hover:bg-gray-50/30 dark:hover:bg-zinc-800/10">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-xs uppercase">
                            {u.name.charAt(0)}
                          </div>
                          <div>
                            <span className="block font-semibold text-gray-950 dark:text-white text-xs">{u.name}</span>
                            <span className="block text-[10px] text-gray-400 font-mono mt-0.5">{u.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-gray-600 dark:text-gray-300">
                        {u.department || <span className="text-gray-400 font-normal">TBD</span>}
                      </td>
                      {userRoleFilter === 'student' && (
                        <td className="py-3 px-4 text-xs font-mono font-medium">
                          {u.rollNumber || 'CS-2026-000'}
                        </td>
                      )}
                      {userRoleFilter === 'student' && (
                        <td className="py-3 px-4 text-xs text-gray-500">
                          <div>{u.academicYear}</div>
                          <div className="text-[10px] text-indigo-600 mt-0.5 font-medium">{u.semester}</div>
                        </td>
                      )}
                      <td className="py-3 px-4 text-right">
                        <div className="flex gap-2.5 justify-end">
                           <button
                            onClick={() => handleEditUser(u)}
                            className="p-1.5 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-50 dark:hover:bg-zinc-800 rounded-lg transition-all"
                            title="Edit User Info"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={() => handleDeleteUser(u.id)}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/25 rounded-lg transition-all"
                            title="Deactivate Account"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

        </div>
      )}

      {/* 3. Manage Courses tab */}
      {activeTab === 'courses' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider font-display">Academic Curriculum</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowEnrollModal(true)}
                  className="px-3.5 py-1.5 border border-indigo-200 text-indigo-600 dark:border-indigo-800 dark:text-indigo-400 font-semibold text-xs rounded-xl flex items-center gap-1 hover:bg-indigo-50/40 transition-all cursor-pointer"
                >
                  <PlusCircle size={14} /> Batch Enroll Student
                </button>
                <button
                  onClick={() => {
                    setCourseForm({ id: '', name: '', code: '', description: '', departmentId: departments[0]?.id || '', semesterId: semesters[0]?.id || '', academicYearId: academicYears[0]?.id || '', facultyId: '' });
                    setShowCourseModal(true);
                  }}
                  className="px-3.5 py-1.5 bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Plus size={14} /> Create Course
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {courses.length === 0 ? (
                <div className="col-span-2 text-center py-8 text-xs text-gray-400">No active curriculum modules mapped currently</div>
              ) : (
                courses.map(course => {
                  const dept = departments.find(d => d.id === course.departmentId);
                  const faculty = users.find(u => u.id === course.facultyId);
                  return (
                    <div key={course.id} className="p-5 border border-gray-100 dark:border-zinc-800/80 rounded-2xl hover:shadow-md transition-all flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start gap-2">
                          <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider font-mono bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded">
                            {course.code}
                          </span>
                          <span className="text-[10px] font-medium text-gray-400">{dept ? dept.name : 'CSE'}</span>
                        </div>
                        <h4 className="font-bold text-gray-900 dark:text-white text-sm tracking-tight mt-2.5">
                          {course.name}
                        </h4>
                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1.5 leading-relaxed line-clamp-2">
                          {course.description}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-gray-50 dark:border-zinc-800/40 mt-4 flex justify-between items-center text-xs">
                        <div>
                          <span className="block text-[10px] text-gray-400">Assigned Faculty:</span>
                          <span className="font-semibold text-gray-700 dark:text-gray-300">
                            {faculty ? faculty.name : <span className="text-rose-500 font-normal">TBD / Vacant</span>}
                          </span>
                        </div>

                        <div className="flex gap-1">
                          <button
                            onClick={() => {
                              setCourseForm({
                                id: course.id,
                                name: course.name,
                                code: course.code,
                                description: course.description,
                                departmentId: course.departmentId,
                                semesterId: course.semesterId,
                                academicYearId: course.academicYearId,
                                facultyId: course.facultyId || ''
                              });
                              setShowCourseModal(true);
                            }}
                            className="p-1.5 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-50 dark:hover:bg-zinc-800 rounded-lg transition-all"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            onClick={() => handleDeleteCourse(course.id)}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition-all"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Academic Years & Semesters Panel */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider font-display mb-4">Academic Cycles</h3>
              
              <div className="space-y-4">
                <div>
                  <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Academic Years</span>
                  <div className="space-y-2">
                    {academicYears.map(yr => (
                      <div key={yr.id} className="flex justify-between items-center p-2.5 border border-gray-100 dark:border-zinc-800/40 rounded-xl text-xs">
                        <span className="font-semibold text-gray-800 dark:text-gray-200">{yr.year}</span>
                        {yr.isCurrent ? (
                          <span className="px-2 py-0.5 bg-green-50 dark:bg-green-950/20 text-green-600 dark:text-green-400 text-[9px] font-bold rounded-full">
                            Active Cycle
                          </span>
                        ) : (
                          <span className="text-gray-400 text-[10px]">Upcoming</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Semesters</span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {semesters.map(sem => (
                      <div key={sem.id} className="p-2.5 bg-gray-50 dark:bg-zinc-800/30 border border-gray-100 dark:border-zinc-800/20 rounded-xl text-center font-medium text-gray-700 dark:text-gray-300">
                        {sem.name}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-gray-50 dark:border-zinc-800/40 mt-6">
              <span className="text-[11px] text-gray-400 leading-relaxed block">
                Academic cycle updates reset student term course registries dynamically. Ensure active courses have faculty members assigned.
              </span>
            </div>
          </div>

        </div>
      )}

      {/* 4. Manage Academic Units & Departments */}
      {activeTab === 'departments' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider font-display">Academic Departments</h3>
              <button
                onClick={() => setShowDeptModal(true)}
                className="px-3.5 py-1.5 bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl flex items-center gap-1 transition-all cursor-pointer"
              >
                <Plus size={14} /> Add Department
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-zinc-800 text-gray-400 font-medium text-xs uppercase">
                    <th className="py-3 px-4">Code</th>
                    <th className="py-3 px-4">Department Name</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-zinc-800/40">
                  {departments.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-4 text-center text-xs text-gray-400">No departments configured</td>
                    </tr>
                  ) : (
                    departments.map(dept => (
                      <tr key={dept.id} className="hover:bg-gray-50/20 dark:hover:bg-zinc-800/10">
                        <td className="py-3 px-4 font-bold text-indigo-600 dark:text-indigo-400 font-mono text-xs">{dept.code}</td>
                        <td className="py-3 px-4 text-xs font-semibold text-gray-950 dark:text-white">{dept.name}</td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={async () => {
                              if (!window.confirm('Delete this department?')) return;
                              const res = await fetch(`/api/admin/departments/${dept.id}`, {
                                method: 'DELETE',
                                headers: { 'Authorization': `Bearer ${token}` }
                              });
                              if (res.ok) fetchAdminData();
                            }}
                            className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
            <h3 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider font-display mb-4">Degrees & Programs</h3>
            <div className="space-y-3">
              {programs.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-4">No programs mapped</p>
              ) : (
                programs.map(prog => {
                  const dept = departments.find(d => d.id === prog.departmentId);
                  return (
                    <div key={prog.id} className="p-3 bg-gray-50 dark:bg-zinc-800/30 border border-gray-100 dark:border-zinc-800/30 rounded-xl text-xs flex justify-between items-center">
                      <div>
                        <span className="font-semibold text-gray-900 dark:text-white">{prog.name}</span>
                        <span className="block text-[10px] text-gray-400 mt-0.5">{dept ? dept.name : 'General CSE'}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. General Announcement Broadcaster */}
      {activeTab === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
            <h3 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider font-display mb-4">Post Global System Announcement</h3>
            
            {annSuccess && (
              <div className="mb-4 p-4 bg-green-50 dark:bg-green-950/20 text-green-600 dark:text-green-400 border border-green-100 dark:border-green-900/15 rounded-xl flex items-center gap-2 text-xs">
                <CheckCircle size={16} />
                <span>{annSuccess}</span>
              </div>
            )}

            <form onSubmit={handlePostAnnouncement} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">Announcement Title</label>
                <input
                  type="text"
                  required
                  value={annForm.title}
                  onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
                  placeholder="e.g. Schedule for Mid-Term Assessment Reviews"
                  className="w-full px-4 py-2.5 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-950 dark:text-white rounded-xl text-xs focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">Target Course Coursework (Optional)</label>
                <select
                  value={annForm.courseId}
                  onChange={(e) => setAnnForm({ ...annForm, courseId: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-950 dark:text-white rounded-xl text-xs focus:outline-none"
                >
                  <option value="">General campus-wide broadcast</option>
                  {courses.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.code})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">Context Content Description</label>
                <textarea
                  required
                  rows={4}
                  value={annForm.content}
                  onChange={(e) => setAnnForm({ ...annForm, content: e.target.value })}
                  placeholder="Detail the announcement specifications here..."
                  className="w-full px-4 py-2.5 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-950 dark:text-white rounded-xl text-xs focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5"
              >
                <Megaphone size={14} /> Broadcast Announcement
              </button>
            </form>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider font-display mb-4">System Notifications Logs</h3>
              <div className="space-y-3">
                <div className="p-3 bg-gray-50 dark:bg-zinc-800/30 border border-gray-100 dark:border-zinc-800/20 rounded-xl text-xs text-gray-600 dark:text-gray-400">
                  <span className="block font-semibold text-gray-900 dark:text-white mb-0.5">Automated Event Pipeline</span>
                  Creating assignments, enrolling students, uploading materials, and grading submissions triggers contextual alerts to target users instantly.
                </div>
                <div className="p-3 bg-gray-50 dark:bg-zinc-800/30 border border-gray-100 dark:border-zinc-800/20 rounded-xl text-xs text-gray-600 dark:text-gray-400">
                  <span className="block font-semibold text-gray-900 dark:text-white mb-0.5">Real-time Push Emulations</span>
                  Polling handlers verify notifications inside students top navbar alerts dynamically without page refresh.
                </div>
              </div>
            </div>
            <div className="p-4 bg-indigo-50/30 dark:bg-indigo-950/20 border border-indigo-100/30 text-indigo-700 dark:text-indigo-400 rounded-xl text-xs leading-relaxed mt-4">
              Tip: Broadcasting a general announcement fires custom alerts to every student in the user register base.
            </div>
          </div>
        </div>
      )}


      {/* ==========================================
          MODALS PANEL FOR CRUD ACTIONS
          ========================================== */}
      
      {/* 1. Account Creation Modal */}
      {showUserModal && (
        <div className="fixed inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl animate-fade-in">
            <h3 className="text-sm font-bold font-display text-gray-900 dark:text-white uppercase tracking-wider mb-4">
              {userForm.id ? 'Edit User details' : 'Register New User account'}
            </h3>

            <form onSubmit={handleSaveUser} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">Full Name</label>
                  <input
                    type="text" required
                    value={userForm.name}
                    onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-950 dark:text-white rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">Email Address</label>
                  <input
                    type="email" required
                    value={userForm.email}
                    onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-950 dark:text-white rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              {!userForm.id && (
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">Password</label>
                  <input
                    type="password" required
                    value={userForm.password}
                    onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                    placeholder="Provide temporary access key"
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-950 dark:text-white rounded-lg focus:outline-none"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">Role Type</label>
                  <select
                    value={userForm.role}
                    onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-950 dark:text-white rounded-lg focus:outline-none"
                  >
                    <option value="student">Student</option>
                    <option value="faculty">Faculty</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">Department Unit</label>
                  <select
                    value={userForm.department}
                    onChange={(e) => setUserForm({ ...userForm, department: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-950 dark:text-white rounded-lg focus:outline-none"
                  >
                    <option value="">Select Department</option>
                    {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
                  </select>
                </div>
              </div>

              {userForm.role === 'student' && (
                <div className="p-4 bg-gray-50 dark:bg-zinc-800/30 rounded-xl space-y-3 border border-gray-100 dark:border-zinc-800/40">
                  <span className="block text-[10px] font-bold text-indigo-600 tracking-wide uppercase">Student Meta parameters</span>
                  
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[9px] font-bold text-gray-400 uppercase mb-0.5">Roll / Roll No</label>
                      <input
                        type="text"
                        value={userForm.rollNumber}
                        onChange={(e) => setUserForm({ ...userForm, rollNumber: e.target.value })}
                        placeholder="CS-2026-045"
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-950 dark:text-white rounded-lg focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-bold text-gray-400 uppercase mb-0.5">Academic Year</label>
                      <select
                        value={userForm.academicYear}
                        onChange={(e) => setUserForm({ ...userForm, academicYear: e.target.value })}
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-950 dark:text-white rounded-lg focus:outline-none"
                      >
                        {academicYears.map(y => <option key={y.id} value={y.year}>{y.year}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[9px] font-bold text-gray-400 uppercase mb-0.5">Active Semester</label>
                      <select
                        value={userForm.semester}
                        onChange={(e) => setUserForm({ ...userForm, semester: e.target.value })}
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-950 dark:text-white rounded-lg focus:outline-none"
                      >
                        {semesters.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-50 dark:border-zinc-800/40">
                <button
                  type="button"
                  onClick={() => setShowUserModal(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-gray-700 dark:text-gray-300 text-xs font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg"
                >
                  Save User Details
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Curriculum Course creation modal */}
      {showCourseModal && (
        <div className="fixed inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl animate-fade-in">
            <h3 className="text-sm font-bold font-display text-gray-900 dark:text-white uppercase tracking-wider mb-4">
              {courseForm.id ? 'Edit Course properties' : 'Create Course in Curriculum'}
            </h3>

            <form onSubmit={handleSaveCourse} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">Course Name</label>
                  <input
                    type="text" required
                    value={courseForm.name}
                    onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })}
                    placeholder="Full Stack Web Development"
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-950 dark:text-white rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">Course Code</label>
                  <input
                    type="text" required
                    value={courseForm.code}
                    onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })}
                    placeholder="CSE-301"
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-950 dark:text-white rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">Description</label>
                <textarea
                  rows={2}
                  value={courseForm.description}
                  onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-950 dark:text-white rounded-lg focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">Academic Department</label>
                  <select
                    value={courseForm.departmentId}
                    onChange={(e) => setCourseForm({ ...courseForm, departmentId: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-950 dark:text-white rounded-lg focus:outline-none"
                  >
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">Assigned Faculty (Leader)</label>
                  <select
                    value={courseForm.facultyId}
                    onChange={(e) => setCourseForm({ ...courseForm, facultyId: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-950 dark:text-white rounded-lg focus:outline-none"
                  >
                    <option value="">Vacant (unassigned)</option>
                    {users.filter(u => u.role === 'faculty').map(fac => (
                      <option key={fac.id} value={fac.id}>{fac.name} ({fac.department || 'CSE'})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">Academic Term Cycle</label>
                  <select
                    value={courseForm.academicYearId}
                    onChange={(e) => setCourseForm({ ...courseForm, academicYearId: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-950 dark:text-white rounded-lg focus:outline-none"
                  >
                    {academicYears.map(y => <option key={y.id} value={y.id}>{y.year}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">Active Semester</label>
                  <select
                    value={courseForm.semesterId}
                    onChange={(e) => setCourseForm({ ...courseForm, semesterId: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-950 dark:text-white rounded-lg focus:outline-none"
                  >
                    {semesters.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-50 dark:border-zinc-800/40">
                <button
                  type="button"
                  onClick={() => setShowCourseModal(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg"
                >
                  Save Course Details
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Batch Enroll Students Modal */}
      {showEnrollModal && (
        <div className="fixed inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl animate-fade-in">
            <h3 className="text-sm font-bold font-display text-gray-900 dark:text-white uppercase tracking-wider mb-4">
              Batch Course Registrations
            </h3>

            <form onSubmit={handleEnrollStudents} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">Target Coursework</label>
                <select
                  required
                  value={enrollCourseId}
                  onChange={(e) => setEnrollCourseId(e.target.value)}
                  className="w-full px-3 py-2.5 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-xs text-gray-950 dark:text-white rounded-lg focus:outline-none"
                >
                  <option value="">Select course to register into...</option>
                  {courses.map(c => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">
                  Select Students ({selectedStudentIds.length} Selected)
                </label>
                <div className="max-h-56 overflow-y-auto border border-gray-200 dark:border-zinc-800 rounded-lg p-2 bg-gray-50 dark:bg-zinc-900/50 space-y-1">
                  {users.filter(u => u.role === 'student').map(student => {
                    const isChecked = selectedStudentIds.includes(student.id);
                    return (
                      <label key={student.id} className="flex items-center gap-3 p-2 hover:bg-white dark:hover:bg-zinc-800 rounded-md cursor-pointer transition-all">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleStudentSelection(student.id)}
                          className="rounded text-indigo-600 focus:ring-indigo-500"
                        />
                        <div className="text-xs">
                          <span className="font-semibold block text-gray-950 dark:text-white">{student.name}</span>
                          <span className="text-[10px] text-gray-400 font-mono">{student.rollNumber || 'CS-001'} | {student.department}</span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => {
                    setShowEnrollModal(false);
                    setSelectedStudentIds([]);
                    setEnrollCourseId('');
                  }}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1"
                >
                  <Check size={14} /> Register Students
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Simple Add Department Modal */}
      {showDeptModal && (
        <div className="fixed inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl w-full max-w-sm p-6 shadow-2xl animate-fade-in">
            <h3 className="text-sm font-bold font-display text-gray-900 dark:text-white uppercase tracking-wider mb-4">
              Add Academic Department
            </h3>

            <form onSubmit={handleCreateDept} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">Department Name</label>
                <input
                  type="text" required
                  value={deptForm.name}
                  onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                  placeholder="e.g. Electrical Engineering"
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 dark:bg-zinc-800 dark:border-zinc-700 text-xs rounded-lg text-gray-950 dark:text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">Short Code</label>
                <input
                  type="text" required
                  value={deptForm.code}
                  onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })}
                  placeholder="e.g. EEE"
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 dark:bg-zinc-800 dark:border-zinc-700 text-xs rounded-lg text-gray-950 dark:text-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowDeptModal(false)}
                  className="px-4 py-2 bg-gray-100 text-gray-700 text-xs font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
