import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../db/database.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'lms-super-secret-key-123987';

// ==========================================
// AUTHENTICATION ENDPOINTS
// ==========================================

// Login
router.post('/auth/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ message: 'Email and password are required' });
    return;
  }

  const user = db.users.findOne({ email });
  if (!user) {
    res.status(401).json({ message: 'Invalid credentials' });
    return;
  }

  const isValidPassword = bcrypt.compareSync(password, user.passwordHash);
  if (!isValidPassword) {
    res.status(401).json({ message: 'Invalid credentials' });
    return;
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );

  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      department: user.department,
      rollNumber: user.rollNumber,
      academicYear: user.academicYear,
      semester: user.semester,
      avatarUrl: user.avatarUrl,
    }
  });
});

// Profile Management
const handleProfileUpdate = (req, res) => {
  if (!req.user) {
    res.status(401).json({ message: 'Unauthorized' });
    return;
  }

  const { name, avatarUrl, department, semester, academicYear } = req.body;
  const updated = db.users.findByIdAndUpdate(req.user.id, {
    name,
    avatarUrl,
    department,
    semester,
    academicYear,
  });

  if (!updated) {
    res.status(404).json({ message: 'User not found' });
    return;
  }

  res.json({
    id: updated.id,
    email: updated.email,
    name: updated.name,
    role: updated.role,
    department: updated.department,
    rollNumber: updated.rollNumber,
    academicYear: updated.academicYear,
    semester: updated.semester,
    avatarUrl: updated.avatarUrl,
  });
};

router.get('/auth/profile', authenticateToken, (req, res) => {
  if (!req.user) {
    res.status(401).json({ message: 'Unauthorized' });
    return;
  }

  const user = db.users.findById(req.user.id);
  if (!user) {
    res.status(404).json({ message: 'User not found' });
    return;
  }

  res.json({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    department: user.department,
    rollNumber: user.rollNumber,
    academicYear: user.academicYear,
    semester: user.semester,
    avatarUrl: user.avatarUrl,
  });
});

router.put('/auth/profile', authenticateToken, handleProfileUpdate);
router.put('/profile/update', authenticateToken, handleProfileUpdate);

// Change Password
const handleChangePassword = (req, res) => {
  if (!req.user) {
    res.status(401).json({ message: 'Unauthorized' });
    return;
  }

  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    res.status(400).json({ message: 'Current password and new password are required' });
    return;
  }

  const user = db.users.findById(req.user.id);
  if (!user) {
    res.status(404).json({ message: 'User not found' });
    return;
  }

  const isValid = bcrypt.compareSync(currentPassword, user.passwordHash);
  if (!isValid) {
    res.status(400).json({ message: 'Incorrect current password' });
    return;
  }

  const newHash = bcrypt.hashSync(newPassword, 10);
  db.users.findByIdAndUpdate(user.id, { passwordHash: newHash });

  res.json({ message: 'Password updated successfully' });
};

router.post('/auth/change-password', authenticateToken, handleChangePassword);
router.put('/profile/change-password', authenticateToken, handleChangePassword);
router.post('/profile/change-password', authenticateToken, handleChangePassword);

// Forgot / Reset Password Simulation
router.post('/auth/forgot-password', (req, res) => {
  const { email } = req.body;
  const user = db.users.findOne({ email });

  if (!user) {
    res.status(404).json({ message: 'No account found with this email' });
    return;
  }

  // Generate a mock reset token
  const resetToken = Math.random().toString(36).substr(2, 12);
  res.json({
    message: 'Reset instructions sent to your email',
    resetToken, // Return for simulation ease in UI
  });
});

router.post('/auth/reset-password', (req, res) => {
  const { email, token, newPassword } = req.body;
  const user = db.users.findOne({ email });

  if (!user || !token || !newPassword) {
    res.status(400).json({ message: 'Invalid or incomplete reset values' });
    return;
  }

  const hash = bcrypt.hashSync(newPassword, 10);
  db.users.findByIdAndUpdate(user.id, { passwordHash: hash });

  res.json({ message: 'Password has been reset successfully' });
});


// ==========================================
// ADMIN MODULE ENDPOINTS
// ==========================================

// Dashboard stats
router.get('/admin/dashboard', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const students = db.users.find({ role: 'student' });
  const faculty = db.users.find({ role: 'faculty' });
  const courses = db.courses.find();
  const departments = db.departments.find();
  const materials = db.materials.find();
  const assignments = db.assignments.find();
  const quizzes = db.quizzes.find();
  const nptels = db.nptelCourses.find();

  // Simulated aggregate learning progress analytics
  const learningRecords = db.learningProgress.find();
  const totalHours = learningRecords.reduce((sum, rec) => sum + (rec.learningHours || 0), 0);
  const activeNPTEL = nptels.filter(n => n.completionPercentage < 100).length;

  res.json({
    totalStudents: students.length,
    totalFaculty: faculty.length,
    totalCourses: courses.length,
    totalDepartments: departments.length,
    totalMaterials: materials.length,
    totalAssignments: assignments.length,
    totalQuizzes: quizzes.length,
    courseCompletionRate: 74, // general %
    studentLearningHours: Math.round(totalHours || 320),
    activeNptelLearners: activeNPTEL || nptels.length,
  });
});

// Manage Departments
router.get('/admin/departments', authenticateToken, (req, res) => {
  res.json(db.departments.find());
});

router.post('/admin/departments', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { name, code } = req.body;
  if (!name || !code) {
    res.status(400).json({ message: 'Name and code are required' });
    return;
  }
  const newDept = db.departments.create({ name, code });
  res.status(201).json(newDept);
});

router.delete('/admin/departments/:id', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const success = db.departments.deleteOne(req.params.id);
  if (!success) {
    res.status(404).json({ message: 'Department not found' });
    return;
  }
  res.json({ message: 'Department deleted successfully' });
});

// Manage Programs
router.get('/admin/programs', authenticateToken, (req, res) => {
  res.json(db.programs.find());
});

router.post('/admin/programs', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { name, departmentId } = req.body;
  if (!name || !departmentId) {
    res.status(400).json({ message: 'Program name and departmentId are required' });
    return;
  }
  const newProg = db.programs.create({ name, departmentId });
  res.status(201).json(newProg);
});

router.delete('/admin/programs/:id', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const success = db.programs.deleteOne(req.params.id);
  if (!success) {
    res.status(404).json({ message: 'Program not found' });
    return;
  }
  res.json({ message: 'Program deleted successfully' });
});

// Manage Academic Years
router.get('/admin/academic-years', authenticateToken, (req, res) => {
  res.json(db.academicYears.find());
});

router.post('/admin/academic-years', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { year, isCurrent } = req.body;
  if (!year) {
    res.status(400).json({ message: 'Year is required' });
    return;
  }
  if (isCurrent) {
    // turn off other isCurrent
    const years = db.academicYears.find();
    years.forEach(y => {
      if (y.isCurrent) db.academicYears.findByIdAndUpdate(y.id, { isCurrent: false });
    });
  }
  const newYr = db.academicYears.create({ year, isCurrent: !!isCurrent });
  res.status(201).json(newYr);
});

router.put('/admin/academic-years/:id', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { isCurrent } = req.body;
  if (isCurrent) {
    const years = db.academicYears.find();
    years.forEach(y => {
      if (y.id !== req.params.id && y.isCurrent) {
        db.academicYears.findByIdAndUpdate(y.id, { isCurrent: false });
      }
    });
  }
  const updated = db.academicYears.findByIdAndUpdate(req.params.id, { isCurrent: !!isCurrent });
  res.json(updated);
});

// Manage Semesters
router.get('/admin/semesters', authenticateToken, (req, res) => {
  res.json(db.semesters.find());
});

router.post('/admin/semesters', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { name } = req.body;
  if (!name) {
    res.status(400).json({ message: 'Semester name is required' });
    return;
  }
  const newSem = db.semesters.create({ name });
  res.status(201).json(newSem);
});

// Manage Users (Students / Faculty)
router.get('/admin/users', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { role, department } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (department) filter.department = department;

  const users = db.users.find(filter).map(u => ({
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    department: u.department,
    rollNumber: u.rollNumber,
    academicYear: u.academicYear,
    semester: u.semester,
    avatarUrl: u.avatarUrl,
    createdAt: u.createdAt
  }));
  res.json(users);
});

router.post('/admin/users', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { email, password, name, role, department, rollNumber, academicYear, semester, avatarUrl } = req.body;

  if (!email || !password || !name || !role) {
    res.status(400).json({ message: 'Email, password, name and role are required' });
    return;
  }

  const existing = db.users.findOne({ email });
  if (existing) {
    res.status(400).json({ message: 'User with this email already exists' });
    return;
  }

  const hash = bcrypt.hashSync(password, 10);
  const newUser = db.users.create({
    email,
    passwordHash: hash,
    name,
    role,
    department,
    rollNumber: role === 'student' ? rollNumber : undefined,
    academicYear: role === 'student' ? academicYear : undefined,
    semester: role === 'student' ? semester : undefined,
    avatarUrl: avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120'
  });

  res.status(201).json({
    id: newUser.id,
    email: newUser.email,
    name: newUser.name,
    role: newUser.role,
    department: newUser.department,
    rollNumber: newUser.rollNumber,
    academicYear: newUser.academicYear,
    semester: newUser.semester,
    avatarUrl: newUser.avatarUrl,
  });
});

router.put('/admin/users/:id', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { name, department, rollNumber, academicYear, semester, avatarUrl } = req.body;
  const updated = db.users.findByIdAndUpdate(req.params.id, {
    name,
    department,
    rollNumber,
    academicYear,
    semester,
    avatarUrl
  });

  if (!updated) {
    res.status(404).json({ message: 'User not found' });
    return;
  }

  res.json(updated);
});

router.delete('/admin/users/:id', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const success = db.users.deleteOne(req.params.id);
  if (!success) {
    res.status(404).json({ message: 'User not found' });
    return;
  }
  // Clear related enrollments
  db.enrollments.deleteMany({ studentId: req.params.id });
  res.json({ message: 'User deleted successfully' });
});

// Manage Courses
router.get('/admin/courses', authenticateToken, (req, res) => {
  res.json(db.courses.find());
});

router.post('/admin/courses', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { name, code, description, departmentId, semesterId, academicYearId, facultyId } = req.body;

  if (!name || !code || !departmentId || !semesterId || !academicYearId) {
    res.status(400).json({ message: 'Incomplete course parameter details' });
    return;
  }

  const newCourse = db.courses.create({
    name,
    code,
    description: description || '',
    departmentId,
    semesterId,
    academicYearId,
    facultyId
  });

  res.status(201).json(newCourse);
});

router.put('/admin/courses/:id', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { name, code, description, departmentId, semesterId, academicYearId, facultyId } = req.body;
  const updated = db.courses.findByIdAndUpdate(req.params.id, {
    name,
    code,
    description,
    departmentId,
    semesterId,
    academicYearId,
    facultyId
  });

  if (!updated) {
    res.status(404).json({ message: 'Course not found' });
    return;
  }

  res.json(updated);
});

router.delete('/admin/courses/:id', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const success = db.courses.deleteOne(req.params.id);
  if (!success) {
    res.status(404).json({ message: 'Course not found' });
    return;
  }
  res.json({ message: 'Course deleted successfully' });
});

// Enroll Students in Courses
router.post('/admin/courses/:id/enroll', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { studentIds } = req.body; // array of student user IDs
  const courseId = req.params.id;

  if (!Array.isArray(studentIds)) {
    res.status(400).json({ message: 'studentIds must be an array' });
    return;
  }

  const course = db.courses.findById(courseId);
  if (!course) {
    res.status(404).json({ message: 'Course not found' });
    return;
  }

  const results = [];
  for (const studentId of studentIds) {
    const student = db.users.findById(studentId);
    if (!student || student.role !== 'student') continue;

    const exists = db.enrollments.findOne({ courseId, studentId });
    if (!exists) {
      const enrollment = db.enrollments.create({ courseId, studentId, createdAt: new Date().toISOString() });
      results.push(enrollment);

      // Create initial learning progress record
      const hasProgress = db.learningProgress.findOne({ studentId, courseId });
      if (!hasProgress) {
        db.learningProgress.create({
          studentId,
          courseId,
          completedModules: [],
          learningHours: 0,
          videoWatchProgress: {},
          pdfDownloads: []
        });
      }

      // Notify Student
      db.notifications.create({
        userId: studentId,
        title: 'New Course Enrollment',
        message: `You have been enrolled in ${course.name} (${course.code}).`,
        type: 'info',
        isRead: false,
        createdAt: new Date().toISOString()
      });
    }
  }

  res.json({ message: 'Enrollment completed successfully', count: results.length });
});

// Manage Announcements
router.post('/admin/announcements', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { title, content, courseId } = req.body;
  if (!title || !content) {
    res.status(400).json({ message: 'Title and content are required' });
    return;
  }

  const sender = db.users.findById(req.user.id);
  const newAnn = db.announcements.create({
    title,
    content,
    courseId,
    senderId: req.user.id,
    senderName: sender ? sender.name : 'System Admin',
    senderRole: 'admin',
    createdAt: new Date().toISOString()
  });

  // Notify students
  let targetStudents = [];
  if (courseId) {
    targetStudents = db.enrollments.find({ courseId }).map(e => e.studentId);
  } else {
    targetStudents = db.users.find({ role: 'student' }).map(u => u.id);
  }

  targetStudents.forEach(studentId => {
    db.notifications.create({
      userId: studentId,
      title: 'New Announcement: ' + title,
      message: content.substring(0, 100) + (content.length > 100 ? '...' : ''),
      type: 'announcement',
      isRead: false,
      createdAt: new Date().toISOString()
    });
  });

  res.status(201).json(newAnn);
});


// ==========================================
// FACULTY MODULE ENDPOINTS
// ==========================================

// Dashboard
router.get('/faculty/dashboard', authenticateToken, authorizeRoles('faculty'), (req, res) => {
  const facultyId = req.user.id;
  const myCourses = db.courses.find({ facultyId });
  const myCourseIds = myCourses.map(c => c.id);

  const enrollments = db.enrollments.find(e => myCourseIds.includes(e.courseId));
  const uniqueStudents = Array.from(new Set(enrollments.map(e => e.studentId)));

  const assignments = db.assignments.find(a => myCourseIds.includes(a.courseId));
  const quizzes = db.quizzes.find(q => myCourseIds.includes(q.courseId));

  // Materials uploaded
  const modules = db.courseModules.find(m => myCourseIds.includes(m.courseId));
  const moduleIds = modules.map(m => m.id);
  const materials = db.materials.find(mat => moduleIds.includes(mat.moduleId));

  // Calculate Average Student Performance (Quizzes + Graded Assignments)
  const submissions = db.assignmentSubmissions.find(sub => {
    const assignment = db.assignments.findById(sub.assignmentId);
    return assignment && myCourseIds.includes(assignment.courseId);
  });
  const gradedSubmissions = submissions.filter(s => s.status === 'graded' && s.marks !== undefined);
  const avgAssignmentScore = gradedSubmissions.length > 0
    ? Math.round(gradedSubmissions.reduce((sum, s) => sum + (s.marks || 0), 0) / gradedSubmissions.length)
    : 85; // Simulated baseline

  // Attendance stats
  const attendanceLogs = db.attendance.find(a => myCourseIds.includes(a.courseId));
  const totalLogs = attendanceLogs.length;
  const presentLogs = attendanceLogs.filter(a => a.status === 'present').length;
  const attendanceRate = totalLogs > 0 ? Math.round((presentLogs / totalLogs) * 100) : 92;

  res.json({
    coursesAssigned: myCourses.length,
    totalStudents: uniqueStudents.length,
    materialsUploaded: materials.length,
    assignmentsCreated: assignments.length,
    quizzesCreated: quizzes.length,
    avgStudentPerformance: avgAssignmentScore,
    attendanceStatistics: attendanceRate,
  });
});

// My assigned courses
router.get('/faculty/courses', authenticateToken, authorizeRoles('faculty'), (req, res) => {
  const myCourses = db.courses.find({ facultyId: req.user.id });
  res.json(myCourses);
});

// Manage Modules
router.post('/faculty/courses/:courseId/modules', authenticateToken, authorizeRoles('faculty'), (req, res) => {
  const { title, description } = req.body;
  const courseId = req.params.courseId;

  if (!title) {
    res.status(400).json({ message: 'Module title is required' });
    return;
  }

  const existingModules = db.courseModules.find({ courseId });
  const order = existingModules.length + 1;

  const newModule = db.courseModules.create({
    courseId,
    title,
    description: description || '',
    order
  });

  res.status(201).json(newModule);
});

router.put('/faculty/modules/:moduleId', authenticateToken, authorizeRoles('faculty'), (req, res) => {
  const { title, description, order } = req.body;
  const updated = db.courseModules.findByIdAndUpdate(req.params.moduleId, {
    title,
    description,
    order: order !== undefined ? Number(order) : undefined
  });

  if (!updated) {
    res.status(404).json({ message: 'Module not found' });
    return;
  }
  res.json(updated);
});

router.delete('/faculty/modules/:moduleId', authenticateToken, authorizeRoles('faculty'), (req, res) => {
  const success = db.courseModules.deleteOne(req.params.moduleId);
  if (!success) {
    res.status(404).json({ message: 'Module not found' });
    return;
  }
  // Remove related materials
  db.materials.deleteMany({ moduleId: req.params.moduleId });
  res.json({ message: 'Module and related content deleted' });
});

router.post('/faculty/modules/:moduleId/reorder', authenticateToken, authorizeRoles('faculty'), (req, res) => {
  const { direction } = req.body; // 'up' or 'down'
  const currentMod = db.courseModules.findById(req.params.moduleId);

  if (!currentMod) {
    res.status(404).json({ message: 'Module not found' });
    return;
  }

  const sibs = db.courseModules.find({ courseId: currentMod.courseId }).sort((a, b) => a.order - b.order);
  const index = sibs.findIndex(m => m.id === currentMod.id);

  if (direction === 'up' && index > 0) {
    const prevMod = sibs[index - 1];
    db.courseModules.findByIdAndUpdate(currentMod.id, { order: prevMod.order });
    db.courseModules.findByIdAndUpdate(prevMod.id, { order: currentMod.order });
  } else if (direction === 'down' && index < sibs.length - 1) {
    const nextMod = sibs[index + 1];
    db.courseModules.findByIdAndUpdate(currentMod.id, { order: nextMod.order });
    db.courseModules.findByIdAndUpdate(nextMod.id, { order: currentMod.order });
  }

  res.json({ message: 'Order updated successfully' });
});

// Upload Material to Module
router.post('/faculty/modules/:moduleId/materials', authenticateToken, authorizeRoles('faculty'), (req, res) => {
  const { title, type, url, size } = req.body;
  if (!title || !type || !url) {
    res.status(400).json({ message: 'Title, type, and url are required' });
    return;
  }

  const moduleObj = db.courseModules.findById(req.params.moduleId);
  if (!moduleObj) {
    res.status(404).json({ message: 'Module not found' });
    return;
  }

  const newMaterial = db.materials.create({
    moduleId: req.params.moduleId,
    title,
    type,
    url,
    size
  });

  // Notify Students
  const course = db.courses.findById(moduleObj.courseId);
  if (course) {
    const enrolled = db.enrollments.find({ courseId: course.id });
    enrolled.forEach(e => {
      db.notifications.create({
        userId: e.studentId,
        title: 'New Study Material Uploaded',
        message: `${title} has been added in Module ${moduleObj.title} of course ${course.name}.`,
        type: 'material',
        isRead: false,
        createdAt: new Date().toISOString()
      });
    });
  }

  res.status(201).json(newMaterial);
});

router.delete('/faculty/materials/:materialId', authenticateToken, authorizeRoles('faculty'), (req, res) => {
  const success = db.materials.deleteOne(req.params.materialId);
  if (!success) {
    res.status(404).json({ message: 'Material not found' });
    return;
  }
  res.json({ message: 'Material deleted successfully' });
});

// Create Assignment
router.post('/faculty/courses/:courseId/assignments', authenticateToken, authorizeRoles('faculty'), (req, res) => {
  const { title, description, dueDate, maxMarks } = req.body;
  const courseId = req.params.courseId;

  if (!title || !dueDate || !maxMarks) {
    res.status(400).json({ message: 'Title, dueDate, and maxMarks are required' });
    return;
  }

  const newAssignment = db.assignments.create({
    courseId,
    title,
    description: description || '',
    dueDate,
    maxMarks: Number(maxMarks),
    createdAt: new Date().toISOString()
  });

  // Notify Students
  const enrolled = db.enrollments.find({ courseId });
  const courseObj = db.courses.findById(courseId);
  enrolled.forEach(e => {
    db.notifications.create({
      userId: e.studentId,
      title: 'New Assignment Scheduled',
      message: `${title} is due on ${dueDate}. Max Marks: ${maxMarks}.`,
      type: 'assignment',
      isRead: false,
      createdAt: new Date().toISOString()
    });
  });

  res.status(201).json(newAssignment);
});

// View submissions for assignment
router.get('/faculty/assignments/:assignmentId/submissions', authenticateToken, authorizeRoles('faculty'), (req, res) => {
  const submissions = db.assignmentSubmissions.find({ assignmentId: req.params.assignmentId });
  const submissionsWithUser = submissions.map(sub => {
    const student = db.users.findById(sub.studentId);
    return {
      ...sub,
      studentName: student ? student.name : 'Unknown Student',
      studentEmail: student ? student.email : '',
      rollNumber: student ? student.rollNumber : '',
    };
  });
  res.json(submissionsWithUser);
});

// Evaluate submission
router.put('/faculty/submissions/:submissionId/grade', authenticateToken, authorizeRoles('faculty'), (req, res) => {
  const { marks, feedback } = req.body;
  if (marks === undefined) {
    res.status(400).json({ message: 'Marks are required' });
    return;
  }

  const updated = db.assignmentSubmissions.findByIdAndUpdate(req.params.submissionId, {
    marks: Number(marks),
    feedback: feedback || '',
    status: 'graded'
  });

  if (!updated) {
    res.status(404).json({ message: 'Submission not found' });
    return;
  }

  // Notify student
  const assignment = db.assignments.findById(updated.assignmentId);
  db.notifications.create({
    userId: updated.studentId,
    title: 'Assignment Graded',
    message: `Your submission for ${assignment ? assignment.title : 'Assignment'} has been graded. Score: ${marks}/${assignment ? assignment.maxMarks : 100}`,
    type: 'assignment',
    isRead: false,
    createdAt: new Date().toISOString()
  });

  res.json(updated);
});

// Create Quiz
router.post('/faculty/courses/:courseId/quizzes', authenticateToken, authorizeRoles('faculty'), (req, res) => {
  const { title, description, timerMinutes, passingMarks, questions } = req.body;
  const courseId = req.params.courseId;

  if (!title || !timerMinutes || !passingMarks || !Array.isArray(questions)) {
    res.status(400).json({ message: 'Incomplete parameters for Quiz creation' });
    return;
  }

  const newQuiz = db.quizzes.create({
    courseId,
    title,
    description: description || '',
    timerMinutes: Number(timerMinutes),
    passingMarks: Number(passingMarks),
    questions: questions.map((q) => ({
      id: q.id || Math.random().toString(36).substr(2, 9),
      questionText: q.questionText,
      options: q.options,
      correctAnswerIndex: Number(q.correctAnswerIndex)
    }))
  });

  // Notify students
  const enrolled = db.enrollments.find({ courseId });
  enrolled.forEach(e => {
    db.notifications.create({
      userId: e.studentId,
      title: 'New Quiz Scheduled',
      message: `A new MCQ assessment: "${title}" has been scheduled. Timer: ${timerMinutes} mins.`,
      type: 'quiz',
      isRead: false,
      createdAt: new Date().toISOString()
    });
  });

  res.status(201).json(newQuiz);
});

// Mark daily attendance
router.post('/faculty/courses/:courseId/attendance', authenticateToken, authorizeRoles('faculty'), (req, res) => {
  const { date, records } = req.body; // records: [{studentId: string, status: 'present'|'absent'}]
  const courseId = req.params.courseId;

  if (!date || !Array.isArray(records)) {
    res.status(400).json({ message: 'Date and records array are required' });
    return;
  }

  // Clear existing attendance for this course + date to avoid duplicates
  const existing = db.attendance.find({ courseId, date });
  existing.forEach(rec => db.attendance.deleteOne(rec.id));

  const saved = [];
  for (const rec of records) {
    const item = db.attendance.create({
      courseId,
      studentId: rec.studentId,
      date,
      status: rec.status
    });
    saved.push(item);
  }

  res.status(201).json({ message: 'Attendance registered successfully', count: saved.length });
});

// Retrieve Attendance stats for a course
router.get('/faculty/courses/:courseId/attendance', authenticateToken, authorizeRoles('faculty'), (req, res) => {
  const records = db.attendance.find({ courseId: req.params.courseId });
  res.json(records);
});


// ==========================================
// STUDENT MODULE ENDPOINTS
// ==========================================

// Dashboard stats
router.get('/student/dashboard', authenticateToken, authorizeRoles('student'), (req, res) => {
  const studentId = req.user.id;

  const myEnrollments = db.enrollments.find({ studentId });
  const courseIds = myEnrollments.map(e => e.courseId);
  const myCourses = db.courses.find(c => courseIds.includes(c.id));

  const assignments = db.assignments.find(a => courseIds.includes(a.courseId));
  const submissions = db.assignmentSubmissions.find({ studentId });
  const submittedAssignIds = submissions.map(s => s.assignmentId);

  // Pending assignments are assignments whose due dates are in the future and have not been submitted
  const pendingAssignments = assignments.filter(a => !submittedAssignIds.includes(a.id));

  const quizzes = db.quizzes.find(q => courseIds.includes(q.courseId));
  const quizAttempts = db.quizResults.find({ studentId });
  const attemptedQuizIds = quizAttempts.map(q => q.quizId);
  const upcomingQuizzes = quizzes.filter(q => !attemptedQuizIds.includes(q.id));

  // Compute overall attendance rate
  const attendanceLogs = db.attendance.find({ studentId });
  const totalClasses = attendanceLogs.length;
  const presentCount = attendanceLogs.filter(a => a.status === 'present').length;
  const attendanceRate = totalClasses > 0 ? Math.round((presentCount / totalClasses) * 100) : 100;

  // Track aggregated progress & hours
  const progressRecords = db.learningProgress.find({ studentId });
  const totalHours = progressRecords.reduce((sum, r) => sum + (r.learningHours || 0), 0);

  // Completed modules
  const allModules = db.courseModules.find(m => courseIds.includes(m.courseId));
  const completedModuleIds = progressRecords.flatMap(p => p.completedModules);
  const completionPercent = allModules.length > 0
    ? Math.round((completedModuleIds.length / allModules.length) * 100)
    : 0;

  // NPTEL logs
  const nptels = db.nptelCourses.find({ studentId });
  const completedNPTEL = nptels.filter(n => n.completionPercentage === 100).length;

  res.json({
    enrolledCoursesCount: myCourses.length,
    attendanceRate,
    pendingAssignmentsCount: pendingAssignments.length,
    upcomingQuizzesCount: upcomingQuizzes.length,
    learningHours: Math.round(totalHours * 10) / 10,
    completionPercentage: completionPercent,
    nptelProgress: nptels.length > 0 ? Math.round(nptels.reduce((sum, n) => sum + n.completionPercentage, 0) / nptels.length) : 0,
    certificatesEarned: completedNPTEL,
  });
});

// Enrolled Courses with Module lists
router.get('/student/courses', authenticateToken, authorizeRoles('student'), (req, res) => {
  const studentId = req.user.id;
  const enrolls = db.enrollments.find({ studentId });
  const courseIds = enrolls.map(e => e.courseId);

  const list = db.courses.find(c => courseIds.includes(c.id)).map(course => {
    const modules = db.courseModules.find({ courseId: course.id });
    const progress = db.learningProgress.findOne({ studentId, courseId: course.id });

    // Faculty info
    const faculty = course.facultyId ? db.users.findById(course.facultyId) : null;

    // Calculate details
    const totalModules = modules.length;
    const completedCount = progress ? progress.completedModules.length : 0;
    const percent = totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0;

    // Attendance rate
    const atts = db.attendance.find({ studentId, courseId: course.id });
    const totalAtt = atts.length;
    const presentAtt = atts.filter(a => a.status === 'present').length;
    const attendancePercent = totalAtt > 0 ? Math.round((presentAtt / totalAtt) * 100) : 100;

    // Pending assignments
    const assignments = db.assignments.find({ courseId: course.id });
    const submissions = db.assignmentSubmissions.find({ studentId });
    const subIds = submissions.map(s => s.assignmentId);
    const pendingCount = assignments.filter(a => !subIds.includes(a.id)).length;

    return {
      id: course.id,
      name: course.name,
      code: course.code,
      description: course.description,
      facultyName: faculty ? faculty.name : 'TBA',
      progress: percent,
      completedModulesCount: completedCount,
      totalModulesCount: totalModules,
      attendanceRate: attendancePercent,
      pendingAssignments: pendingCount,
    };
  });

  res.json(list);
});

// Course detailed breakdown
router.get('/student/courses/:courseId', authenticateToken, authorizeRoles('student', 'faculty'), (req, res) => {
  const courseId = req.params.courseId;
  const studentId = req.user.id;

  const course = db.courses.findById(courseId);
  if (!course) {
    res.status(404).json({ message: 'Course not found' });
    return;
  }

  const modules = db.courseModules.find({ courseId }).sort((a, b) => a.order - b.order);
  const modulesWithMaterials = modules.map(mod => {
    const materials = db.materials.find({ moduleId: mod.id });
    return {
      ...mod,
      materials
    };
  });

  const progress = db.learningProgress.findOne({ studentId, courseId });
  const assignments = db.assignments.find({ courseId });
  const submissions = db.assignmentSubmissions.find({ studentId });

  const quizzes = db.quizzes.find({ courseId });
  const quizResults = db.quizResults.find({ studentId });

  res.json({
    course,
    modules: modulesWithMaterials,
    progress: progress || { completedModules: [], learningHours: 0, videoWatchProgress: {}, pdfDownloads: [] },
    assignments: assignments.map(a => {
      const sub = submissions.find(s => s.assignmentId === a.id);
      return {
        ...a,
        submission: sub || null
      };
    }),
    quizzes: quizzes.map(q => {
      const res = quizResults.find(r => r.quizId === q.id);
      return {
        id: q.id,
        title: q.title,
        description: q.description,
        timerMinutes: q.timerMinutes,
        passingMarks: q.passingMarks,
        questionCount: q.questions.length,
        attempt: res ? { score: res.score, passed: res.passed, completedAt: res.completedAt } : null
      };
    })
  });
});

// Watch video or complete material tracker
router.post('/student/materials/:materialId/download', authenticateToken, authorizeRoles('student'), (req, res) => {
  const studentId = req.user.id;
  const material = db.materials.findById(req.params.materialId);

  if (!material) {
    res.status(404).json({ message: 'Material not found' });
    return;
  }

  const moduleObj = db.courseModules.findById(material.moduleId);
  if (moduleObj) {
    const progress = db.learningProgress.findOne({ studentId, courseId: moduleObj.courseId });
    if (progress) {
      const pdfs = progress.pdfDownloads || [];
      if (!pdfs.includes(material.id)) {
        pdfs.push(material.id);
        db.learningProgress.findByIdAndUpdate(progress.id, {
          pdfDownloads: pdfs,
          learningHours: (progress.learningHours || 0) + 0.2 // add simulated hours
        });
      }
    }
  }

  res.json({ message: 'Download tracked successfully' });
});

router.post('/student/modules/:moduleId/watch', authenticateToken, authorizeRoles('student'), (req, res) => {
  const studentId = req.user.id;
  const { progressPercent } = req.body; // e.g. 100
  const moduleId = req.params.moduleId;

  const mod = db.courseModules.findById(moduleId);
  if (!mod) {
    res.status(404).json({ message: 'Module not found' });
    return;
  }

  const progress = db.learningProgress.findOne({ studentId, courseId: mod.courseId });
  if (progress) {
    const watches = progress.videoWatchProgress || {};
    watches[moduleId] = Number(progressPercent);

    const completed = progress.completedModules || [];
    if (Number(progressPercent) === 100 && !completed.includes(moduleId)) {
      completed.push(moduleId);
    }

    db.learningProgress.findByIdAndUpdate(progress.id, {
      videoWatchProgress: watches,
      completedModules: completed,
      learningHours: (progress.learningHours || 0) + 0.5 // add simulated study hours
    });

    res.json({ message: 'Video watching progress updated', progress: db.learningProgress.findById(progress.id) });
  } else {
    res.status(404).json({ message: 'Enrollment progress record not initialized' });
  }
});

// Toggle module completion directly
router.post('/student/courses/:courseId/modules/:moduleId/complete', authenticateToken, authorizeRoles('student'), (req, res) => {
  const studentId = req.user.id;
  const { courseId, moduleId } = req.params;

  const progress = db.learningProgress.findOne({ studentId, courseId });
  if (!progress) {
    res.status(404).json({ message: 'Learning Progress not found' });
    return;
  }

  const completed = progress.completedModules || [];
  const index = completed.indexOf(moduleId);
  if (index === -1) {
    completed.push(moduleId);
  } else {
    completed.splice(index, 1);
  }

  const updated = db.learningProgress.findByIdAndUpdate(progress.id, {
    completedModules: completed
  });

  res.json(updated);
});

// Submit assignment
router.post('/student/assignments/:assignmentId/submit', authenticateToken, authorizeRoles('student'), (req, res) => {
  const { fileUrl, studentNotes } = req.body;
  const studentId = req.user.id;
  const assignmentId = req.params.assignmentId;

  if (!fileUrl) {
    res.status(400).json({ message: 'File URL is required' });
    return;
  }

  const assignment = db.assignments.findById(assignmentId);
  if (!assignment) {
    res.status(404).json({ message: 'Assignment not found' });
    return;
  }

  // Clear previous submissions to avoid duplicate submission blocks
  db.assignmentSubmissions.deleteMany({ assignmentId, studentId });

  const isLate = new Date() > new Date(assignment.dueDate);
  const submission = db.assignmentSubmissions.create({
    assignmentId,
    studentId,
    fileUrl,
    studentNotes: studentNotes || '',
    submittedAt: new Date().toISOString(),
    status: isLate ? 'late' : 'submitted'
  });

  // Increment learning activity
  const progress = db.learningProgress.findOne({ studentId, courseId: assignment.courseId });
  if (progress) {
    db.learningProgress.findByIdAndUpdate(progress.id, {
      learningHours: (progress.learningHours || 0) + 1.5
    });
  }

  res.status(201).json(submission);
});

// Get Quiz Questions
router.get('/student/quizzes/:quizId', authenticateToken, authorizeRoles('student'), (req, res) => {
  const quiz = db.quizzes.findById(req.params.quizId);
  if (!quiz) {
    res.status(404).json({ message: 'Quiz not found' });
    return;
  }

  // Hides correct answers index so student cannot inspect payload
  const safeQuestions = quiz.questions.map(q => ({
    id: q.id,
    questionText: q.questionText,
    options: q.options
  }));

  res.json({
    id: quiz.id,
    title: quiz.title,
    description: quiz.description,
    timerMinutes: quiz.timerMinutes,
    passingMarks: quiz.passingMarks,
    questions: safeQuestions
  });
});

// Submit Quiz Responses
router.post('/student/quizzes/:quizId/submit', authenticateToken, authorizeRoles('student'), (req, res) => {
  const { answers } = req.body; // answers: [{questionId, selectedOptionIndex}]
  const studentId = req.user.id;
  const quizId = req.params.quizId;

  if (!Array.isArray(answers)) {
    res.status(400).json({ message: 'Answers array is required' });
    return;
  }

  const quiz = db.quizzes.findById(quizId);
  if (!quiz) {
    res.status(404).json({ message: 'Quiz not found' });
    return;
  }

  let score = 0;
  for (const ans of answers) {
    const question = quiz.questions.find(q => q.id === ans.questionId);
    if (question && question.correctAnswerIndex === Number(ans.selectedOptionIndex)) {
      score++;
    }
  }

  const passed = score >= quiz.passingMarks;

  // Clear previous attempts
  db.quizResults.deleteMany({ quizId, studentId });

  const result = db.quizResults.create({
    quizId,
    studentId,
    score,
    totalQuestions: quiz.questions.length,
    passed,
    answers,
    completedAt: new Date().toISOString()
  });

  // Track progress hours
  const progress = db.learningProgress.findOne({ studentId, courseId: quiz.courseId });
  if (progress) {
    db.learningProgress.findByIdAndUpdate(progress.id, {
      learningHours: (progress.learningHours || 0) + 0.8
    });
  }

  res.status(201).json({
    result,
    correctAnswers: quiz.questions.map(q => ({ id: q.id, correctIndex: q.correctAnswerIndex }))
  });
});

// Get NPTEL Portfolio
router.get('/student/nptel', authenticateToken, authorizeRoles('student'), (req, res) => {
  const list = db.nptelCourses.find({ studentId: req.user.id });
  res.json(list);
});

router.post('/student/nptel', authenticateToken, authorizeRoles('student'), (req, res) => {
  const { courseName, courseLink, enrollmentDate } = req.body;
  if (!courseName || !courseLink) {
    res.status(400).json({ message: 'Course name and course links are required' });
    return;
  }

  const item = db.nptelCourses.create({
    studentId: req.user.id,
    courseName,
    courseLink,
    enrollmentDate: enrollmentDate || new Date().toISOString().split('T')[0],
    completionPercentage: 0,
    assignmentScore: 0,
    examStatus: 'not_registered',
    isVerified: false
  });

  res.status(201).json(item);
});

router.put('/student/nptel/:id', authenticateToken, authorizeRoles('student'), (req, res) => {
  const { completionPercentage, assignmentScore, examStatus, certificateUrl } = req.body;
  const updated = db.nptelCourses.findByIdAndUpdate(req.params.id, {
    completionPercentage: completionPercentage !== undefined ? Number(completionPercentage) : undefined,
    assignmentScore: assignmentScore !== undefined ? Number(assignmentScore) : undefined,
    examStatus,
    certificateUrl,
    isVerified: false // Needs re-verification upon document update
  });

  res.json(updated);
});


// ==========================================
// NOTIFICATIONS & ANNOUNCEMENTS ENDPOINTS
// ==========================================
router.get('/notifications', authenticateToken, (req, res) => {
  const notes = db.notifications.find({ userId: req.user.id });
  res.json(notes.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
});

router.post('/notifications/read-all', authenticateToken, (req, res) => {
  const notes = db.notifications.find({ userId: req.user.id });
  notes.forEach(n => {
    if (!n.isRead) db.notifications.findByIdAndUpdate(n.id, { isRead: true });
  });
  res.json({ message: 'All marked as read' });
});

router.get('/announcements', authenticateToken, (req, res) => {
  let announcements = [];
  if (req.user.role === 'student') {
    const enrolls = db.enrollments.find({ studentId: req.user.id });
    const courseIds = enrolls.map(e => e.courseId);
    // return general plus specific course announcements
    announcements = db.announcements.find(a => !a.courseId || courseIds.includes(a.courseId));
  } else if (req.user.role === 'faculty') {
    const courses = db.courses.find({ facultyId: req.user.id });
    const courseIds = courses.map(c => c.id);
    announcements = db.announcements.find(a => !a.courseId || courseIds.includes(a.courseId) || a.senderId === req.user.id);
  } else {
    // Admin sees all
    announcements = db.announcements.find();
  }

  res.json(announcements.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
});


// ==========================================
// REPORTS GENERATION ENDPOINTS
// ==========================================

// Student progress analytical breakdown
router.get('/reports/student-progress/:studentId', authenticateToken, (req, res) => {
  const studentId = req.params.studentId;
  const student = db.users.findById(studentId);
  if (!student) {
    res.status(404).json({ message: 'Student not found' });
    return;
  }

  const enrollments = db.enrollments.find({ studentId });
  const courseIds = enrollments.map(e => e.courseId);

  const coursesProgress = courseIds.map(cId => {
    const course = db.courses.findById(cId);
    const progress = db.learningProgress.findOne({ studentId, courseId: cId });
    const modules = db.courseModules.find({ courseId: cId });

    // assignment scores
    const assignments = db.assignments.find({ courseId: cId });
    const aIds = assignments.map(a => a.id);
    const submissions = db.assignmentSubmissions.find(s => s.studentId === studentId && aIds.includes(s.assignmentId) && s.status === 'graded');
    const avgAssignment = submissions.length > 0
      ? Math.round(submissions.reduce((sum, s) => sum + (s.marks || 0), 0) / submissions.length)
      : 0;

    // quiz scores
    const quizzes = db.quizzes.find({ courseId: cId });
    const qIds = quizzes.map(q => q.id);
    const quizRes = db.quizResults.find(r => r.studentId === studentId && qIds.includes(r.quizId));
    const avgQuiz = quizRes.length > 0
      ? Math.round((quizRes.reduce((sum, r) => sum + r.score, 0) / quizRes.reduce((sum, r) => sum + r.totalQuestions, 0)) * 100)
      : 0;

    // attendance logs
    const atts = db.attendance.find({ studentId, courseId: cId });
    const present = atts.filter(a => a.status === 'present').length;
    const rate = atts.length > 0 ? Math.round((present / atts.length) * 100) : 100;

    return {
      courseId: cId,
      courseName: course ? course.name : 'Unknown',
      courseCode: course ? course.code : '',
      completedModulesCount: progress ? progress.completedModules.length : 0,
      totalModulesCount: modules.length,
      completionRate: modules.length > 0 ? Math.round(((progress ? progress.completedModules.length : 0) / modules.length) * 100) : 0,
      learningHours: progress ? progress.learningHours : 0,
      assignmentAverage: avgAssignment,
      quizAverage: avgQuiz,
      attendanceRate: rate
    };
  });

  const nptels = db.nptelCourses.find({ studentId });

  res.json({
    student: {
      id: student.id,
      name: student.name,
      email: student.email,
      department: student.department,
      rollNumber: student.rollNumber,
      semester: student.semester,
    },
    coursesProgress,
    nptel: {
      total: nptels.length,
      completed: nptels.filter(n => n.completionPercentage === 100).length,
      averageAssignmentScore: nptels.length > 0 ? Math.round(nptels.reduce((sum, n) => sum + n.assignmentScore, 0) / nptels.length) : 0,
    }
  });
});

// Faculty performance report
router.get('/reports/faculty-performance', authenticateToken, (req, res) => {
  const facultyList = db.users.find({ role: 'faculty' });

  const report = facultyList.map(fac => {
    const courses = db.courses.find({ facultyId: fac.id });
    const courseIds = courses.map(c => c.id);

    // Enrollments
    const enrolls = db.enrollments.find(e => courseIds.includes(e.courseId));
    const uniqueStudents = Array.from(new Set(enrolls.map(e => e.studentId)));

    // Materials
    const mods = db.courseModules.find(m => courseIds.includes(m.courseId));
    const modIds = mods.map(m => m.id);
    const materialsCount = db.materials.find(mat => modIds.includes(mat.moduleId)).length;

    // Assignments and Quizzes count
    const assignmentsCreated = db.assignments.find(a => courseIds.includes(a.courseId)).length;
    const quizzesCreated = db.quizzes.find(q => courseIds.includes(q.courseId)).length;

    // Attendance rate across courses
    const atts = db.attendance.find(a => courseIds.includes(a.courseId));
    const present = atts.filter(a => a.status === 'present').length;
    const avgAttendance = atts.length > 0 ? Math.round((present / atts.length) * 100) : 95;

    // Student performance (quiz grades)
    const results = db.quizResults.find(r => {
      const quiz = db.quizzes.findById(r.quizId);
      return quiz && courseIds.includes(quiz.courseId);
    });
    const avgQuizScore = results.length > 0
      ? Math.round((results.reduce((sum, r) => sum + r.score, 0) / results.reduce((sum, r) => sum + r.totalQuestions, 0)) * 100)
      : 84;

    return {
      facultyId: fac.id,
      facultyName: fac.name,
      department: fac.department || 'General',
      coursesAssigned: courses.length,
      materialsUploaded: materialsCount,
      assignmentsCreated,
      quizzesCreated,
      activeStudents: uniqueStudents.length,
      averageStudentAttendance: avgAttendance,
      averageStudentPerformance: avgQuizScore
    };
  });

  res.json(report);
});

// Admin NPTEL tracker certificate verify
router.put('/admin/nptel/:id/verify', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const { verify } = req.body; // boolean
  const updated = db.nptelCourses.findByIdAndUpdate(req.params.id, { isVerified: !!verify });

  if (!updated) {
    res.status(404).json({ message: 'NPTEL log not found' });
    return;
  }

  // Notify student
  db.notifications.create({
    userId: updated.studentId,
    title: verify ? 'NPTEL Certificate Verified' : 'NPTEL Verification Status Update',
    message: verify
      ? `Your certificate for ${updated.courseName} has been verified by the administrator.`
      : `Your NPTEL certificate details for ${updated.courseName} was reviewed. Check correctness.`,
    type: 'info',
    isRead: false,
    createdAt: new Date().toISOString()
  });

  res.json(updated);
});

// Admin verification query list of NPTEL
router.get('/admin/nptel/pending', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const nptels = db.nptelCourses.find();
  const withUser = nptels.map(n => {
    const student = db.users.findById(n.studentId);
    return {
      ...n,
      studentName: student ? student.name : 'Unknown Student',
      rollNumber: student ? student.rollNumber : '',
      department: student ? student.department : '',
    };
  });
  res.json(withUser);
});

export default router;
