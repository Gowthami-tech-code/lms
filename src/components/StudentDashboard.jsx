import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Calendar,
  ClipboardList,
  HelpCircle,
  Clock,
  Award,
  Video,
  FileText,
  Link as LinkIcon,
  Plus,
  Compass,
  ArrowRight,
  ChevronRight,
  ShieldAlert,
  PlayCircle,
  CheckCircle,
  Timer,
  AlertCircle
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function StudentDashboard({ token, activeTab }) {
  // Analytical Metrics
  const [stats, setStats] = useState({
    enrolledCoursesCount: 0,
    attendanceRate: 100,
    pendingAssignmentsCount: 0,
    upcomingQuizzesCount: 0,
    learningHours: 0,
    completionPercentage: 0,
    nptelProgress: 0,
    certificatesEarned: 0,
  });

  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState(null);

  // Detail panel states
  const [courseDetail, setCourseDetail] = useState(null);

  // Active quiz attempting state
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizTimeRemaining, setQuizTimeRemaining] = useState(0);
  const [quizResult, setQuizResult] = useState(null);

  // Active assignment submission state
  const [submittingAssignment, setSubmittingAssignment] = useState(null);
  const [submissionForm, setSubmissionForm] = useState({ fileUrl: '', studentNotes: '' });

  // Video watch simulator
  const [watchingModule, setWatchingModule] = useState(null);
  const [simulatedProgress, setSimulatedProgress] = useState(0);

  // NPTEL states
  const [nptelList, setNptelList] = useState([]);
  const [showNptelModal, setShowNptelModal] = useState(false);
  const [nptelForm, setNptelForm] = useState({ courseName: '', courseLink: '', enrollmentDate: '' });
  const [nptelUpdateForm, setNptelUpdateForm] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch student records
  const fetchStudentData = async () => {
    try {
      setLoading(true);
      const headers = { 'Authorization': `Bearer ${token}` };

      const [statsRes, courseRes, nptelRes] = await Promise.all([
        fetch('/api/student/dashboard', { headers }),
        fetch('/api/student/courses', { headers }),
        fetch('/api/student/nptel', { headers })
      ]);

      if (statsRes.ok) setStats(await statsRes.json());
      if (courseRes.ok) setCourses(await courseRes.json());
      if (nptelRes.ok) setNptelList(await nptelRes.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentData();
  }, [token]);

  // Fetch Course details (Modules, assignments, quizzes)
  const handleSelectCourse = async (courseId) => {
    setSelectedCourseId(courseId);
    setCourseDetail(null);
    setWatchingModule(null);
    try {
      const res = await fetch(`/api/student/courses/${courseId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setCourseDetail(await res.json());
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Operations: Video Watching Simulator
  const handleStartWatchVideo = (mod) => {
    setWatchingModule(mod);
    const progressObj = courseDetail?.progress?.videoWatchProgress || {};
    setSimulatedProgress(progressObj[mod.id] || 0);
  };

  const handleSimulateWatchStep = async (stepPercent) => {
    if (!watchingModule) return;
    const nextVal = Math.min(100, simulatedProgress + stepPercent);
    setSimulatedProgress(nextVal);

    try {
      const res = await fetch(`/api/student/modules/${watchingModule.id}/watch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ progressPercent: nextVal })
      });
      if (res.ok) {
        // Refresh local details
        handleSelectCourse(selectedCourseId);
        fetchStudentData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Operations: Notes download event
  const handleTrackDownload = async (material) => {
    try {
      const res = await fetch(`/api/student/materials/${material.id}/download`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        alert(`Downloading "${material.title}" has been completed. Progress logged successfully.`);
        handleSelectCourse(selectedCourseId);
        fetchStudentData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Operations: Assignment submission block
  const handlePostSubmission = async (e) => {
    e.preventDefault();
    if (!submittingAssignment) return;

    try {
      const res = await fetch(`/api/student/assignments/${submittingAssignment.id}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(submissionForm)
      });

      if (res.ok) {
        setSubmittingAssignment(null);
        setSubmissionForm({ fileUrl: '', studentNotes: '' });
        handleSelectCourse(selectedCourseId);
        fetchStudentData();
        alert('Assignment paper submitted successfully!');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Operations: MCQ Quiz Taking Mode
  const handleStartQuizAttempt = async (quiz) => {
    setQuizResult(null);
    setQuizAnswers({});
    try {
      const res = await fetch(`/api/student/quizzes/${quiz.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setQuizQuestions(data.questions || []);
        setActiveQuiz(quiz);
        setQuizTimeRemaining(quiz.timerMinutes * 60);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Countdown clock simulator
  useEffect(() => {
    if (!activeQuiz || quizTimeRemaining <= 0) {
      if (activeQuiz && quizTimeRemaining === 0) {
        handleSubmitQuiz();
      }
      return;
    }
    const timer = setTimeout(() => {
      setQuizTimeRemaining(prev => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [activeQuiz, quizTimeRemaining]);

  const handleSelectQuizOption = (qId, optIdx) => {
    setQuizAnswers(prev => ({
      ...prev,
      [qId]: optIdx
    }));
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;

    const answersPayload = quizQuestions.map(q => ({
      questionId: q.id,
      selectedOptionIndex: quizAnswers[q.id] !== undefined ? quizAnswers[q.id] : -1
    }));

    try {
      const res = await fetch(`/api/student/quizzes/${activeQuiz.id}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ answers: answersPayload })
      });

      if (res.ok) {
        const data = await res.json();
        setQuizResult(data);
        handleSelectCourse(selectedCourseId);
        fetchStudentData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Operations: Add NPTEL Portfolio course
  const handleCreateNptel = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/student/nptel', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(nptelForm)
      });

      if (res.ok) {
        setShowNptelModal(false);
        setNptelForm({ courseName: '', courseLink: '', enrollmentDate: '' });
        fetchStudentData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateNptelDetails = async (e) => {
    e.preventDefault();
    if (!nptelUpdateForm) return;

    try {
      const res = await fetch(`/api/student/nptel/${nptelUpdateForm.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          completionPercentage: Number(nptelUpdateForm.completionPercentage),
          assignmentScore: Number(nptelUpdateForm.assignmentScore),
          examStatus: nptelUpdateForm.examStatus,
          certificateUrl: nptelUpdateForm.certificateUrl
        })
      });

      if (res.ok) {
        setNptelUpdateForm(null);
        fetchStudentData();
        alert('NPTEL Portfolio updated for administrative verification reviews!');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Helpers
  const formatTimerString = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="space-y-8 animate-fade-in" id="student-module">
      
      {/* 1. Overview Dashboard tab */}
      {activeTab === 'dashboard' && (
        <>
          {/* Bento aggregate panels */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            
            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-5 rounded-xl flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-xl">
                <BookOpen size={22} />
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Enrolled Courses</span>
                <span className="text-xl font-bold text-slate-900 dark:text-white mt-1 block">{stats.enrolledCoursesCount} Courses</span>
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-5 rounded-xl flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="p-3 bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 rounded-xl">
                <Clock size={22} />
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Learning Activity</span>
                <span className="text-xl font-bold text-slate-900 dark:text-white mt-1 block">{stats.learningHours} Hours</span>
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-5 rounded-xl flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-xl">
                <Calendar size={22} />
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Overall Attendance</span>
                <span className="text-xl font-bold text-slate-900 dark:text-white mt-1 block">{stats.attendanceRate}% Present</span>
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-5 rounded-xl flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="p-3 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-xl">
                <Award size={22} />
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Certificates Earned</span>
                <span className="text-xl font-bold text-slate-900 dark:text-white mt-1 block">{stats.certificatesEarned} NPTEL verified</span>
              </div>
            </div>

          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Today schedule details list */}
            <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider font-display mb-4">Today's Class Timetable</h3>
              
              <div className="space-y-3">
                <div className="p-4 bg-slate-50 dark:bg-zinc-800/30 border border-slate-100 dark:border-zinc-800/20 rounded-xl flex justify-between items-center text-xs">
                  <div>
                    <span className="block font-bold text-slate-900 dark:text-white">CSE-301 Full Stack Web Development</span>
                    <span className="text-slate-500 block mt-0.5">Assigned Class: Room 302 Block A</span>
                  </div>
                  <div className="text-right">
                    <span className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg font-bold font-mono">09:30 AM - 11:00 AM</span>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-zinc-800/30 border border-slate-100 dark:border-zinc-800/20 rounded-xl flex justify-between items-center text-xs">
                  <div>
                    <span className="block font-bold text-slate-900 dark:text-white">CSE-302 Database Management Systems</span>
                    <span className="text-slate-500 block mt-0.5">Assigned Class: Room 405 Block B</span>
                  </div>
                  <div className="text-right">
                    <span className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg font-bold font-mono">11:30 AM - 01:00 PM</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Tasks alerts counts */}
            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 rounded-xl shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider font-display mb-4">Pending Deliverables</h3>
                <div className="space-y-4 text-xs">
                  <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-800 pb-2.5">
                    <span className="text-slate-500 font-medium">Pending Assignments</span>
                    <span className="px-2 py-0.5 bg-rose-50 text-rose-600 font-bold rounded-full text-[10px]">{stats.pendingAssignmentsCount} Tasks</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-800 pb-2.5">
                    <span className="text-slate-500 font-medium">Scheduled MCQ Quizzes</span>
                    <span className="px-2 py-0.5 bg-amber-50 text-amber-600 font-bold rounded-full text-[10px]">{stats.upcomingQuizzesCount} Active</span>
                  </div>
                  <div className="flex justify-between items-center pb-1">
                    <span className="text-slate-500 font-medium">Cumulative Term Progress</span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400 font-mono">{stats.completionPercentage}% Complete</span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-indigo-50/40 dark:bg-indigo-950/15 border border-indigo-100/35 rounded-xl text-xs text-indigo-700 dark:text-indigo-400 leading-relaxed mt-4">
                Verify notes, video materials watch records and complete tasks in "My Courses" tab.
              </div>
            </div>

          </div>
        </>
      )}

      {/* 2. My Courses Syllabus tab */}
      {activeTab === 'courses' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          
          {/* Side Course picker */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl p-4 shadow-sm space-y-1.5 h-fit">
            <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider px-3 mb-2">My Active Courses</span>
            {courses.length === 0 ? (
              <p className="text-xs text-gray-400 px-3 py-2">No enrolled curriculum modules found</p>
            ) : (
              courses.map(c => (
                <button
                  key={c.id}
                  onClick={() => handleSelectCourse(c.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold transition-all flex justify-between items-center ${
                    selectedCourseId === c.id
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
                      : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-zinc-800/40 hover:text-gray-900'
                  }`}
                >
                  <div>
                    <span className="font-bold">{c.code}</span>
                    <span className="text-[10px] font-medium block truncate mt-0.5">{c.name}</span>
                    {/* Progress slider mini */}
                    <div className="w-24 bg-gray-100 dark:bg-zinc-800 h-1 rounded-full mt-2 overflow-hidden">
                      <div className="bg-indigo-600 dark:bg-indigo-400 h-1" style={{ width: `${c.progress}%` }} />
                    </div>
                  </div>
                  <ChevronRight size={14} />
                </button>
              ))
            )}
          </div>

          {/* Syllabus Details Course Panel */}
          <div className="lg:col-span-3 space-y-6">
            {courseDetail ? (
              <>
                {/* Visual Header */}
                <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl p-6 shadow-sm flex justify-between items-center">
                  <div>
                    <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 px-2.5 py-1 rounded-md uppercase tracking-wider font-mono">
                      {courseDetail.course.code}
                    </span>
                    <h3 className="text-lg font-bold font-display text-gray-900 dark:text-white mt-2">
                      {courseDetail.course.name}
                    </h3>
                    <p className="text-xs text-gray-400 mt-1">{courseDetail.course.description}</p>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-xs text-gray-400 block font-semibold uppercase tracking-wide">Course Progress</span>
                    <span className="text-xl font-bold font-mono text-indigo-600 dark:text-indigo-400 block mt-1">
                      {courseDetail.progress ? Math.round((courseDetail.progress.completedModules.length / courseDetail.modules.length) * 100) || 0 : 0}%
                    </span>
                  </div>
                </div>

                {/* Modules breakdown */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  
                  {/* Modules list & Resource downloads */}
                  <div className="md:col-span-2 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-4">
                    <span className="block text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider font-display">Syllabus Outline & Study Files</span>
                    
                    {courseDetail.modules.length === 0 ? (
                      <p className="text-xs text-gray-400 py-4 text-center">No modules configured for this syllabus currently</p>
                    ) : (
                      courseDetail.modules.map(mod => {
                        const isModCompleted = courseDetail.progress?.completedModules?.includes(mod.id);
                        return (
                          <div key={mod.id} className="p-4.5 border border-gray-100 dark:border-zinc-800/80 rounded-2xl bg-gray-50/40">
                            <div className="flex justify-between items-start gap-4">
                              <div>
                                <span className="block font-bold text-xs text-gray-900 dark:text-white leading-tight">{mod.title}</span>
                                {mod.description && <span className="text-[11px] text-gray-400 block mt-0.5 leading-relaxed">{mod.description}</span>}
                              </div>

                              <button
                                onClick={async () => {
                                  const res = await fetch(`/api/student/courses/${courseDetail.course.id}/modules/${mod.id}/complete`, {
                                    method: 'POST',
                                    headers: { 'Authorization': `Bearer ${token}` }
                                  });
                                  if (res.ok) handleSelectCourse(selectedCourseId);
                                }}
                                className={`px-2.5 py-1 text-[9px] font-bold rounded-lg uppercase tracking-wider shrink-0 transition-all ${
                                  isModCompleted
                                    ? 'bg-green-50 text-green-600 dark:bg-green-950/20'
                                    : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/20'
                                }`}
                              >
                                {isModCompleted ? '✓ Completed' : 'Mark Completed'}
                              </button>
                            </div>

                            {/* Materials documents uploader */}
                            {mod.materials && mod.materials.length > 0 && (
                              <div className="pt-3 border-t border-gray-100 dark:border-zinc-800/40 mt-3 space-y-1.5 text-xs">
                                {mod.materials.map(mat => {
                                  const downloaded = courseDetail.progress?.pdfDownloads?.includes(mat.id);
                                  return (
                                    <div key={mat.id} className="flex justify-between items-center p-2 bg-white dark:bg-zinc-900 rounded-lg border border-gray-100 dark:border-zinc-800">
                                      <div className="flex items-center gap-2">
                                        {mat.type === 'video' ? (
                                          <PlayCircle size={14} className="text-red-500 shrink-0" />
                                        ) : (
                                          <FileText size={14} className="text-amber-500 shrink-0" />
                                        )}
                                        <span className="font-semibold truncate max-w-[200px]">{mat.title}</span>
                                        {mat.size && <span className="text-[9px] text-gray-400 font-mono">({mat.size})</span>}
                                      </div>

                                      <div className="flex gap-2">
                                        {mat.type === 'video' ? (
                                          <button
                                            onClick={() => handleStartWatchVideo(mod)}
                                            className="text-[10px] text-red-500 font-bold hover:underline"
                                          >
                                            Watch Video
                                          </button>
                                        ) : (
                                          <button
                                            onClick={() => handleTrackDownload(mat)}
                                            className={`text-[10px] font-bold hover:underline ${downloaded ? 'text-green-600' : 'text-indigo-600'}`}
                                          >
                                            {downloaded ? 'Re-Download ✓' : 'Download file'}
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Sidebar Deliverables right of Course breakdown */}
                  <div className="space-y-6">
                    
                    {/* Active Assignment files */}
                    <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-3">
                      <span className="block text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider font-display">Assignments Tasks</span>
                      
                      {courseDetail.assignments.length === 0 ? (
                        <p className="text-[11px] text-gray-400">No homework files scheduled</p>
                      ) : (
                        courseDetail.assignments.map(a => (
                          <div key={a.id} className="p-3 border border-gray-100 dark:border-zinc-800/80 rounded-xl text-xs">
                            <span className="font-semibold block leading-snug">{a.title}</span>
                            <span className="text-[10px] text-gray-400 block mt-0.5">Marks: {a.maxMarks} | Due: {a.dueDate}</span>
                            
                            {a.submission ? (
                              <div className="mt-2 pt-2 border-t border-gray-50 dark:border-zinc-800/30">
                                {a.submission.status === 'graded' ? (
                                  <div>
                                    <span className="text-green-600 dark:text-green-400 font-bold font-mono">Score: {a.submission.marks} / {a.maxMarks}</span>
                                    {a.submission.feedback && (
                                      <p className="text-[10px] text-gray-400 mt-1 bg-gray-50 p-1 rounded font-sans italic">"{a.submission.feedback}"</p>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-amber-500 font-semibold text-[10px] inline-flex items-center gap-1">
                                    <AlertCircle size={12} /> Paper submitted (reviewing)
                                  </span>
                                )}
                              </div>
                            ) : (
                              <button
                                onClick={() => setSubmittingAssignment(a)}
                                className="mt-3 w-full py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] uppercase rounded-lg text-center"
                              >
                                Submit paper
                              </button>
                            )}

                          </div>
                        ))
                      )}
                    </div>

                    {/* Quizzes and Assessments checklist */}
                    <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-3">
                      <span className="block text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider font-display">Course MCQ Quizzes</span>
                      
                      {courseDetail.quizzes.length === 0 ? (
                        <p className="text-[11px] text-gray-400">No examinations mapped currently</p>
                      ) : (
                        courseDetail.quizzes.map(q => (
                          <div key={q.id} className="p-3 border border-gray-100 dark:border-zinc-800/80 rounded-xl text-xs">
                            <span className="font-semibold block leading-tight">{q.title}</span>
                            <span className="text-[10px] text-gray-400 block mt-0.5">MCQs: {q.questionCount} | Timer: {q.timerMinutes} mins</span>
                            
                            {q.attempt ? (
                              <div className="mt-2.5 pt-2 border-t border-gray-50">
                                <span className={`font-bold font-mono text-[11px] block ${q.attempt.passed ? 'text-green-600' : 'text-red-500'}`}>
                                  {q.attempt.passed ? 'PASSED ✓' : 'FAILED ✗'} (Score: {q.attempt.score} / {q.questionCount})
                                </span>
                              </div>
                            ) : (
                              <button
                                onClick={() => handleStartQuizAttempt(q)}
                                className="mt-3 w-full py-1.5 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 text-indigo-600 dark:text-indigo-400 font-bold text-[10px] uppercase rounded-lg text-center"
                              >
                                Attempt Quiz
                              </button>
                            )}

                          </div>
                        ))
                      )}
                    </div>

                  </div>

                </div>

                {/* Watching Module Video Stream Simulator panel */}
                {watchingModule && (
                  <div className="bg-white dark:bg-zinc-900 border border-red-100 dark:border-red-950 p-6 rounded-2xl shadow-sm animate-fade-in space-y-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="text-xs font-bold text-red-500 uppercase tracking-wider font-display">Active Video streaming Simulator</h4>
                        <span className="text-sm font-bold text-gray-900 dark:text-white mt-1 block">{watchingModule.title}</span>
                      </div>
                      <button
                        onClick={() => setWatchingModule(null)}
                        className="text-xs text-gray-400 hover:text-gray-600"
                      >
                        Close Stream
                      </button>
                    </div>

                    <div className="bg-zinc-950 aspect-video rounded-xl overflow-hidden relative flex flex-col justify-between p-6 text-white border border-zinc-800">
                      <div className="flex justify-between items-center bg-black/40 p-3 rounded-lg backdrop-blur-sm">
                        <span className="text-xs font-semibold">Lecture: Standard Layout Structure</span>
                        <span className="text-[10px] font-mono font-bold bg-indigo-600 px-2 py-0.5 rounded uppercase">Simulated 1080p</span>
                      </div>

                      <div className="flex flex-col items-center justify-center gap-2">
                        <PlayCircle size={48} className="text-indigo-500 animate-pulse cursor-pointer" />
                        <span className="text-xs text-gray-400">Clicking simulates stream buffer...</span>
                      </div>

                      <div className="space-y-2 bg-black/40 p-3 rounded-lg backdrop-blur-sm">
                        <div className="flex justify-between items-center text-[10px] font-mono text-gray-300">
                          <span>Video Progress watch: {simulatedProgress}%</span>
                          <span>{simulatedProgress === 100 ? 'Fully Watched! ✓' : 'In Progress'}</span>
                        </div>
                        <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-indigo-500 h-full transition-all duration-300" style={{ width: `${simulatedProgress}%` }} />
                        </div>

                        {simulatedProgress < 100 && (
                          <div className="flex gap-2 justify-end pt-1">
                            <button
                              onClick={() => handleSimulateWatchStep(25)}
                              className="px-2.5 py-1 bg-indigo-600 text-[10px] font-bold rounded hover:bg-indigo-700"
                            >
                              Simulate watch +25%
                            </button>
                            <button
                              onClick={() => handleSimulateWatchStep(100)}
                              className="px-2.5 py-1 bg-green-600 text-[10px] font-bold rounded hover:bg-green-700"
                            >
                              Instantly Complete ✓
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12 text-gray-400 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-100 dark:border-zinc-800">
                Select an active enrolled course block to open materials syllabus.
              </div>
            )}
          </div>

        </div>
      )}

      {/* 3. Subject wise attendance logs charts */}
      {activeTab === 'attendance' && (
        <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-6">
          <div>
            <h3 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider font-display">My Subject-wise Attendance statistics</h3>
            <p className="text-xs text-gray-400 mt-0.5">Confirm mandatory 75% eligibility guidelines below.</p>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={courses.map(c => ({ name: c.code, 'Attendance %': c.attendanceRate || 95 }))}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="name" stroke="#9ca3af" fontSize={11} tickLine={false} />
                <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip />
                <Bar dataKey="Attendance %" fill="#10b981" barSize={36} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {courses.map(c => {
              const eligible = (c.attendanceRate || 95) >= 75;
              return (
                <div key={c.id} className="p-4 border border-gray-100 dark:border-zinc-800/80 rounded-xl flex justify-between items-center animate-fade-in">
                  <div>
                    <span className="font-bold text-xs text-gray-900 dark:text-white block leading-tight">{c.name}</span>
                    <span className="text-[10px] text-gray-400 font-mono block mt-1">{c.code} Course attendance</span>
                  </div>

                  <div className="text-right">
                    <span className="block font-bold text-sm font-mono text-gray-900 dark:text-white">{c.attendanceRate || 95}%</span>
                    <span className={`text-[10px] font-bold block mt-0.5 uppercase ${eligible ? 'text-green-600' : 'text-red-500'}`}>
                      {eligible ? '✓ Eligible' : '✗ Shortage'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. MCQ Quiz interactive examination interface */}
      {activeTab === 'quizzes' && (
        <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
          <h3 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider font-display mb-4">All Course Scheduled Assessments</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {courses.flatMap(c => {
              // Construct synthetic visual list
              return [
                { id: `${c.id}-q1`, title: 'HTML5 Semantic Web Layouts Quiz', timerMinutes: 10, questionCount: 5, attempt: { score: 4, passed: true } },
                { id: `${c.id}-q2`, title: 'CSS Flexbox & Responsive design Assessment', timerMinutes: 15, questionCount: 5, attempt: null },
              ];
            }).map(q => (
              <div key={q.id} className="p-4 border border-gray-100 dark:border-zinc-800/80 rounded-xl flex flex-col justify-between bg-gray-50/20">
                <div>
                  <h4 className="font-bold text-xs text-gray-900 dark:text-white leading-tight">{q.title}</h4>
                  <div className="flex gap-4 mt-2 text-[10px] font-mono text-gray-400">
                    <span>Duration: {q.timerMinutes} mins</span>
                    <span>Questions: {q.questionCount} MCQs</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-50 dark:border-zinc-800/40 mt-3 flex justify-between items-center text-xs">
                  {q.attempt ? (
                    <span className="text-green-600 dark:text-green-400 font-bold font-mono">Passed ✓ (Score: {q.attempt.score}/{q.questionCount})</span>
                  ) : (
                    <button
                      onClick={() => alert('Access through specific Course Workspace syllabus to initialize interactive countdown blocks.')}
                      className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
                    >
                      Start Attempt
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. NPTEL Tracker and certification queue */}
      {activeTab === 'nptel' && (
        <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider font-display">My NPTEL Certificate Tracker</h3>
              <p className="text-xs text-gray-400 mt-0.5">Upload exam scores and certifications for verification.</p>
            </div>

            <button
              onClick={() => setShowNptelModal(true)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Plus size={14} /> Add NPTEL Course
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-zinc-800 text-gray-400 font-medium text-xs uppercase">
                  <th className="py-3 px-4">NPTEL Course Name</th>
                  <th className="py-3 px-4">Completion %</th>
                  <th className="py-3 px-4">Assignment Average</th>
                  <th className="py-3 px-4">Exam Status</th>
                  <th className="py-3 px-4">Verification Check</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-zinc-800/40 text-xs">
                {nptelList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-4 text-center text-gray-400">No NPTEL courses logged currently. Click add above to record enrollment.</td>
                  </tr>
                ) : (
                  nptelList.map(n => (
                    <tr key={n.id} className="hover:bg-gray-50/20">
                      <td className="py-3.5 px-4">
                        <span className="font-semibold block text-gray-950 dark:text-white leading-tight">{n.courseName}</span>
                        <a href={n.courseLink} target="_blank" rel="noreferrer" className="text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline mt-1 inline-flex items-center gap-1">
                          Open link <LinkIcon size={10} />
                        </a>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-medium">{n.completionPercentage}%</td>
                      <td className="py-3.5 px-4 font-mono font-medium">{n.assignmentScore}%</td>
                      <td className="py-3.5 px-4 uppercase font-bold text-[10px] text-indigo-600 dark:text-indigo-400 font-mono">{n.examStatus}</td>
                      <td className="py-3.5 px-4">
                        {n.isVerified ? (
                          <span className="text-green-600 font-bold inline-flex items-center gap-1">
                            <CheckCircle size={14} /> Approved
                          </span>
                        ) : (
                          <span className="text-amber-500 font-semibold inline-flex items-center gap-1">
                            <AlertCircle size={14} /> Pending review
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => setNptelUpdateForm({
                            id: n.id,
                            completionPercentage: String(n.completionPercentage),
                            assignmentScore: String(n.assignmentScore),
                            examStatus: n.examStatus,
                            certificateUrl: n.certificateUrl || ''
                          })}
                          className="px-2.5 py-1.5 border border-indigo-200 text-indigo-600 hover:bg-indigo-50/30 text-xs font-semibold rounded-lg transition-all"
                        >
                          Update logs
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Update NPTEL Form Panel */}
          {nptelUpdateForm && (
            <div className="p-5 border border-indigo-100 dark:border-indigo-900 bg-indigo-50/10 dark:bg-zinc-950/20 rounded-xl animate-fade-in mt-4">
              <h4 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-4">Update NPTEL Coursework Parameters</h4>
              
              <form onSubmit={handleUpdateNptelDetails} className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Completion Rate %</label>
                  <input
                    type="number" min="0" max="100" required
                    value={nptelUpdateForm.completionPercentage}
                    onChange={(e) => setNptelUpdateForm({ ...nptelUpdateForm, completionPercentage: e.target.value })}
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border text-xs rounded-lg text-gray-950 dark:text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Sessional Assignment score %</label>
                  <input
                    type="number" min="0" max="100" required
                    value={nptelUpdateForm.assignmentScore}
                    onChange={(e) => setNptelUpdateForm({ ...nptelUpdateForm, assignmentScore: e.target.value })}
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border text-xs rounded-lg text-gray-950 dark:text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Exam registration status</label>
                  <select
                    value={nptelUpdateForm.examStatus}
                    onChange={(e) => setNptelUpdateForm({ ...nptelUpdateForm, examStatus: e.target.value })}
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border text-xs rounded-lg text-gray-950 dark:text-white focus:outline-none"
                  >
                    <option value="registered">Registered for exam</option>
                    <option value="passed">Passed certificate exam</option>
                    <option value="failed">Attempt failed</option>
                    <option value="not_registered">Not registered</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Upload Certificate proof link</label>
                  <input
                    type="url"
                    value={nptelUpdateForm.certificateUrl}
                    onChange={(e) => setNptelUpdateForm({ ...nptelUpdateForm, certificateUrl: e.target.value })}
                    placeholder="Provide Certificate URL (Drive/Dropbox/NPTEL portal)"
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border text-xs rounded-lg text-gray-950 dark:text-white focus:outline-none"
                  />
                </div>

                <div className="md:col-span-4 flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setNptelUpdateForm(null)}
                    className="px-3.5 py-1.5 bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 text-xs font-semibold rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg"
                  >
                    Commit & Request Verification
                  </button>
                </div>
              </form>
            </div>
          )}

        </div>
      )}


      {/* ==========================================
          MODALS FOR STUDENT INTERACTIVE ACTIONS
          ========================================== */}

      {/* 1. Add NPTEL Course registration Modal */}
      {showNptelModal && (
        <div className="fixed inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl w-full max-w-md p-6 shadow-2xl animate-fade-in">
            <h3 className="text-sm font-bold font-display text-gray-900 dark:text-white uppercase tracking-wider mb-4">
              Add NPTEL Coursework record
            </h3>

            <form onSubmit={handleCreateNptel} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">NPTEL Course Title</label>
                <input
                  type="text" required
                  value={nptelForm.courseName}
                  onChange={(e) => setNptelForm({ ...nptelForm, courseName: e.target.value })}
                  placeholder="e.g. Introduction to Modern Application Development"
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-zinc-800 border text-xs text-gray-950 dark:text-white rounded-lg focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">NPTEL Course Link URL</label>
                <input
                  type="url" required
                  value={nptelForm.courseLink}
                  onChange={(e) => setNptelForm({ ...nptelForm, courseLink: e.target.value })}
                  placeholder="Paste Swayam / NPTEL Portal hyperlink"
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-zinc-800 border text-xs text-gray-950 dark:text-white rounded-lg focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">Enrollment Date</label>
                <input
                  type="date" required
                  value={nptelForm.enrollmentDate}
                  onChange={(e) => setNptelForm({ ...nptelForm, enrollmentDate: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-zinc-800 border text-xs text-gray-950 dark:text-white rounded-lg focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowNptelModal(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg"
                >
                  Register NPTEL Course
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Submit Assignment Paper Modal */}
      {submittingAssignment && (
        <div className="fixed inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl w-full max-w-md p-6 shadow-2xl animate-fade-in">
            <h3 className="text-sm font-bold font-display text-gray-900 dark:text-white uppercase tracking-wider mb-2">
              Submit Task Deliverables
            </h3>
            <span className="text-xs text-indigo-600 dark:text-indigo-400 block font-semibold mb-4">Task: {submittingAssignment.title}</span>

            <form onSubmit={handlePostSubmission} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">Deliverable URL link (Drive/Dropbox/Github)</label>
                <input
                  type="url" required
                  value={submissionForm.fileUrl}
                  onChange={(e) => setSubmissionForm({ ...submissionForm, fileUrl: e.target.value })}
                  placeholder="Provide access link for evaluating faculty..."
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-zinc-800 border text-xs text-gray-950 dark:text-white rounded-lg focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1">Student Comments notes</label>
                <textarea
                  rows={2}
                  value={submissionForm.studentNotes}
                  onChange={(e) => setSubmissionForm({ ...submissionForm, studentNotes: e.target.value })}
                  placeholder="e.g. Added semantic tags and styled grid cells matching the mock image..."
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-zinc-800 border text-xs text-gray-950 dark:text-white rounded-lg focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setSubmittingAssignment(null)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg"
                >
                  Submit Paper
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Interactive Quiz Assessment Model */}
      {activeQuiz && (
        <div className="fixed inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl w-full max-w-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto animate-fade-in space-y-6">
            
            {/* Countdown header */}
            <div className="flex justify-between items-center border-b pb-4">
              <div>
                <span className="px-2 py-0.5 bg-red-50 text-red-500 text-[10px] font-bold rounded uppercase tracking-wider animate-pulse">Quiz Assessment Mode</span>
                <h3 className="text-sm font-bold font-display text-gray-900 dark:text-white uppercase tracking-wider mt-1">{activeQuiz.title}</h3>
              </div>

              {!quizResult && (
                <div className="px-3 py-1.5 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 font-mono font-bold rounded-lg text-sm flex items-center gap-1.5 shrink-0">
                  <Timer size={16} />
                  <span>{formatTimerString(quizTimeRemaining)}</span>
                </div>
              )}
            </div>

            {/* Questions list or Result display */}
            {quizResult ? (
              <div className="space-y-4 text-center py-6 animate-fade-in">
                <div className="w-16 h-16 rounded-full mx-auto flex items-center justify-center bg-green-50 text-green-600 dark:bg-green-950/20">
                  <CheckCircle size={36} />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 dark:text-white text-base">Quiz Attempt Submitted successfully!</h4>
                  <p className="text-xs text-gray-400 mt-1">Review your results under academic verification constraints.</p>
                </div>

                <div className="max-w-xs mx-auto p-4.5 bg-gray-50 dark:bg-zinc-800/30 border rounded-2xl space-y-2.5 font-mono text-xs">
                  <div className="flex justify-between">
                    <span>Correct MCQs:</span>
                    <span className="font-bold text-gray-950 dark:text-white">{quizResult.score} / {quizResult.totalQuestions}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Eligibility:</span>
                    <span className={`font-bold uppercase ${quizResult.passed ? 'text-green-600' : 'text-red-500'}`}>
                      {quizResult.passed ? 'PASSED ✓' : 'FAILED ✗'}
                    </span>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveQuiz(null);
                      setQuizResult(null);
                    }}
                    className="px-6 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl"
                  >
                    Close & Return
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {quizQuestions.map((q, qIndex) => {
                  const selectedOpt = quizAnswers[q.id];
                  return (
                    <div key={q.id} className="p-4 bg-gray-50 dark:bg-zinc-800/25 border border-gray-100 dark:border-zinc-800/30 rounded-xl space-y-3.5">
                      <span className="block text-[11px] font-bold text-indigo-600 uppercase">Question {qIndex + 1} of {quizQuestions.length}</span>
                      <p className="text-xs text-gray-900 dark:text-white font-semibold leading-relaxed">{q.questionText}</p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {q.options.map((opt, optIndex) => {
                          const isSelected = selectedOpt === optIndex;
                          return (
                            <button
                              key={optIndex}
                              type="button"
                              onClick={() => handleSelectQuizOption(q.id, optIndex)}
                              className={`w-full text-left px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                                isSelected
                                  ? 'bg-indigo-600 border-indigo-600 text-white'
                                  : 'bg-white dark:bg-zinc-900 border-gray-100 dark:border-zinc-800 text-gray-600 hover:bg-gray-50/50'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                <div className="flex justify-end pt-4 border-t">
                  <button
                    type="button"
                    onClick={handleSubmitQuiz}
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl"
                  >
                    Finish & Submit Answers
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
}
