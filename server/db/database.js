import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

const DATA_DIR = path.join(process.cwd(), 'server', 'data');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// MongoDB Connection Configuration
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/academy_lms';
const MONGODB_ENABLED = process.env.MONGODB_ENABLED !== 'false';
let isMongoConnected = false;

// Mongoose schemas
const UserSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  email: { type: String, required: true },
  passwordHash: { type: String, required: true },
  name: { type: String, required: true },
  role: { type: String, enum: ['admin', 'faculty', 'student'], required: true },
  department: String,
  rollNumber: String,
  academicYear: String,
  semester: String,
  avatarUrl: String,
}, { timestamps: true });

const DepartmentSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  code: { type: String, required: true },
});

const ProgramSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  departmentId: { type: String, required: true },
});

const AcademicYearSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  year: { type: String, required: true },
  isCurrent: { type: Boolean, required: true },
});

const SemesterSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
});

const CourseSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  code: { type: String, required: true },
  description: { type: String, required: true },
  departmentId: { type: String, required: true },
  semesterId: { type: String, required: true },
  academicYearId: { type: String, required: true },
  facultyId: String,
  createdAt: { type: String, required: true },
});

const CourseModuleSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  courseId: { type: String, required: true },
  title: { type: String, required: true },
  order: { type: Number, required: true },
  description: String,
});

const MaterialSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  moduleId: { type: String, required: true },
  title: { type: String, required: true },
  type: { type: String, enum: ['pdf', 'ppt', 'video', 'image', 'link', 'reference'], required: true },
  url: { type: String, required: true },
  size: String,
});

const EnrollmentSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  courseId: { type: String, required: true },
  studentId: { type: String, required: true },
  createdAt: { type: String, required: true },
});

const AssignmentSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  courseId: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  dueDate: { type: String, required: true },
  maxMarks: { type: Number, required: true },
  filePath: String,
  createdAt: { type: String, required: true },
});

const AssignmentSubmissionSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  assignmentId: { type: String, required: true },
  studentId: { type: String, required: true },
  submittedAt: { type: String, required: true },
  fileUrl: { type: String, required: true },
  studentNotes: String,
  marks: Number,
  feedback: String,
  status: { type: String, enum: ['submitted', 'graded', 'late'], required: true },
});

const QuizSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  courseId: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  timerMinutes: { type: Number, required: true },
  passingMarks: { type: Number, required: true },
  questions: [{
    id: { type: String, required: true },
    questionText: { type: String, required: true },
    options: [{ type: String }],
    correctAnswerIndex: { type: Number, required: true },
  }],
});

const QuizResultSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  quizId: { type: String, required: true },
  studentId: { type: String, required: true },
  score: { type: Number, required: true },
  totalQuestions: { type: Number, required: true },
  passed: { type: Boolean, required: true },
  answers: [{
    questionId: { type: String, required: true },
    selectedOptionIndex: { type: Number, required: true },
  }],
  completedAt: { type: String, required: true },
});

const AttendanceRecordSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  courseId: { type: String, required: true },
  studentId: { type: String, required: true },
  date: { type: String, required: true },
  status: { type: String, enum: ['present', 'absent'], required: true },
});

const LearningProgressSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  studentId: { type: String, required: true },
  courseId: { type: String, required: true },
  completedModules: [{ type: String }],
  learningHours: { type: Number, default: 0 },
  videoWatchProgress: { type: Map, of: Number, default: {} },
  pdfDownloads: [{ type: String }],
});

const NPTELCourseSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  studentId: { type: String, required: true },
  courseName: { type: String, required: true },
  courseLink: { type: String, required: true },
  enrollmentDate: { type: String, required: true },
  completionPercentage: { type: Number, required: true },
  assignmentScore: { type: Number, required: true },
  examStatus: { type: String, enum: ['registered', 'passed', 'failed', 'not_registered'], required: true },
  certificateUrl: String,
  isVerified: { type: Boolean, required: true },
});

const AnnouncementSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  content: { type: String, required: true },
  courseId: String,
  senderId: { type: String, required: true },
  senderName: { type: String, required: true },
  senderRole: { type: String, required: true },
  createdAt: { type: String, required: true },
});

const NotificationSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, enum: ['info', 'material', 'assignment', 'quiz', 'announcement'], required: true },
  isRead: { type: Boolean, required: true },
  createdAt: { type: String, required: true },
});

export const MongoModels = {
  users: mongoose.models.User || mongoose.model('User', UserSchema),
  departments: mongoose.models.Department || mongoose.model('Department', DepartmentSchema),
  programs: mongoose.models.Program || mongoose.model('Program', ProgramSchema),
  academicYears: mongoose.models.AcademicYear || mongoose.model('AcademicYear', AcademicYearSchema),
  semesters: mongoose.models.Semester || mongoose.model('Semester', SemesterSchema),
  courses: mongoose.models.Course || mongoose.model('Course', CourseSchema),
  courseModules: mongoose.models.CourseModule || mongoose.model('CourseModule', CourseModuleSchema),
  materials: mongoose.models.Material || mongoose.model('Material', MaterialSchema),
  enrollments: mongoose.models.Enrollment || mongoose.model('Enrollment', EnrollmentSchema),
  assignments: mongoose.models.Assignment || mongoose.model('Assignment', AssignmentSchema),
  assignmentSubmissions: mongoose.models.AssignmentSubmission || mongoose.model('AssignmentSubmission', AssignmentSubmissionSchema),
  quizzes: mongoose.models.Quiz || mongoose.model('Quiz', QuizSchema),
  quizResults: mongoose.models.QuizResult || mongoose.model('QuizResult', QuizResultSchema),
  attendance: mongoose.models.AttendanceRecord || mongoose.model('AttendanceRecord', AttendanceRecordSchema),
  learningProgress: mongoose.models.LearningProgress || mongoose.model('LearningProgress', LearningProgressSchema),
  nptelCourses: mongoose.models.NPTELCourse || mongoose.model('NPTELCourse', NPTELCourseSchema),
  announcements: mongoose.models.Announcement || mongoose.model('Announcement', AnnouncementSchema),
  notifications: mongoose.models.Notification || mongoose.model('Notification', NotificationSchema),
};

// Helper to read and write database collections synchronously, while syncing to Mongoose asynchronously
export class Collection {
  constructor(name) {
    this.name = name;
    this.filePath = path.join(DATA_DIR, `${name}.json`);
    if (!fs.existsSync(this.filePath)) {
      this.write([]);
    }
  }

  read() {
    try {
      const content = fs.readFileSync(this.filePath, 'utf-8');
      return JSON.parse(content);
    } catch (e) {
      console.error(`Error reading collection ${this.name}:`, e);
      return [];
    }
  }

  write(data) {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2), 'utf-8');
    } catch (e) {
      console.error(`Error writing collection ${this.name}:`, e);
    }
  }

  find(query) {
    const list = this.read();
    if (!query) return list;
    if (typeof query === 'function') return list.filter(query);

    return list.filter(item => {
      for (const key in query) {
        if (item[key] !== query[key]) return false;
      }
      return true;
    });
  }

  findOne(query) {
    const items = this.find(query);
    return items.length > 0 ? items[0] : null;
  }

  findById(id) {
    return this.findOne({ id });
  }

  create(data) {
    const list = this.read();
    const newItem = {
      ...data,
      id: data.id || Math.random().toString(36).substr(2, 9),
      createdAt: data.createdAt || new Date().toISOString(),
      updatedAt: data.updatedAt || new Date().toISOString(),
    };

    list.push(newItem);
    this.write(list);

    // Sync to MongoDB asynchronously
    if (isMongoConnected) {
      const Model = MongoModels[this.name];
      if (Model) {
        Model.create(newItem).catch(err => {
          console.error(`[MONGOOSE] Failed to async create in ${this.name}:`, err);
        });
      }
    }

    return newItem;
  }

  findByIdAndUpdate(id, updates) {
    const list = this.read();
    const index = list.findIndex(item => item.id === id);
    if (index === -1) return null;

    const updatedItem = {
      ...list[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    list[index] = updatedItem;
    this.write(list);

    // Sync to MongoDB asynchronously
    if (isMongoConnected) {
      const Model = MongoModels[this.name];
      if (Model) {
        Model.findOneAndUpdate({ id }, { $set: updates }, { new: true }).catch(err => {
          console.error(`[MONGOOSE] Failed to async findByIdAndUpdate in ${this.name}:`, err);
        });
      }
    }

    return updatedItem;
  }

  findOneAndUpdate(query, updates) {
    const item = this.findOne(query);
    if (!item) return null;
    return this.findByIdAndUpdate(item.id, updates);
  }

  deleteOne(id) {
    const list = this.read();
    const index = list.findIndex(item => item.id === id);
    if (index === -1) return false;

    list.splice(index, 1);
    this.write(list);

    // Sync to MongoDB asynchronously
    if (isMongoConnected) {
      const Model = MongoModels[this.name];
      if (Model) {
        Model.deleteOne({ id }).catch(err => {
          console.error(`[MONGOOSE] Failed to async deleteOne in ${this.name}:`, err);
        });
      }
    }

    return true;
  }

  deleteMany(query) {
    const list = this.read();
    const beforeCount = list.length;
    const filtered = list.filter(item => {
      for (const key in query) {
        if (item[key] !== query[key]) return true; // Keep those that do not match query
      }
      return false; // Remove matching
    });
    this.write(filtered);

    // Sync to MongoDB asynchronously
    if (isMongoConnected) {
      const Model = MongoModels[this.name];
      if (Model) {
        Model.deleteMany(query).catch(err => {
          console.error(`[MONGOOSE] Failed to async deleteMany in ${this.name}:`, err);
        });
      }
    }

    return beforeCount - filtered.length;
  }
}

// Instantiate Collections
export const db = {
  users: new Collection('users'),
  departments: new Collection('departments'),
  programs: new Collection('programs'),
  academicYears: new Collection('academicYears'),
  semesters: new Collection('semesters'),
  courses: new Collection('courses'),
  courseModules: new Collection('courseModules'),
  materials: new Collection('materials'),
  enrollments: new Collection('enrollments'),
  assignments: new Collection('assignments'),
  assignmentSubmissions: new Collection('assignmentSubmissions'),
  quizzes: new Collection('quizzes'),
  quizResults: new Collection('quizResults'),
  attendance: new Collection('attendance'),
  learningProgress: new Collection('learningProgress'),
  nptelCourses: new Collection('nptelCourses'),
  announcements: new Collection('announcements'),
  notifications: new Collection('notifications'),
};

// Seed initial database state if users collection is empty
export function seedDatabase() {
  if (db.users.find().length > 0) {
    return; // Already seeded
  }

  console.log('Seeding Database with sample data...');

  const passwordHash = bcrypt.hashSync('admin123', 10);
  const facultyHash = bcrypt.hashSync('faculty123', 10);
  const studentHash = bcrypt.hashSync('student123', 10);

  // 1. Users
  const admin = db.users.create({
    email: 'admin@lms.com',
    passwordHash: passwordHash,
    name: 'Administrator',
    role: 'admin',
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120'
  });

  const faculty1 = db.users.create({
    email: 'faculty@lms.com',
    passwordHash: facultyHash,
    name: 'Dr. Sarah Jenkins',
    role: 'faculty',
    department: 'Computer Science',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=120'
  });

  const faculty2 = db.users.create({
    email: 'faculty2@lms.com',
    passwordHash: facultyHash,
    name: 'Prof. Alan Turing',
    role: 'faculty',
    department: 'Information Technology',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=120'
  });

  const student1 = db.users.create({
    email: 'student@lms.com',
    passwordHash: studentHash,
    name: 'John Doe',
    role: 'student',
    department: 'Computer Science',
    rollNumber: 'CS-2026-001',
    academicYear: '2025-2026',
    semester: 'Semester 1',
    avatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=120'
  });

  const student2 = db.users.create({
    email: 'student2@lms.com',
    passwordHash: studentHash,
    name: 'Jane Smith',
    role: 'student',
    department: 'Computer Science',
    rollNumber: 'CS-2026-002',
    academicYear: '2025-2026',
    semester: 'Semester 1',
    avatarUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=120'
  });

  const student3 = db.users.create({
    email: 'student3@lms.com',
    passwordHash: studentHash,
    name: 'Robert Chen',
    role: 'student',
    department: 'Information Technology',
    rollNumber: 'IT-2026-005',
    academicYear: '2025-2026',
    semester: 'Semester 1',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=120'
  });

  // 2. Departments
  const deptCS = db.departments.create({ name: 'Computer Science & Engineering', code: 'CSE' });
  const deptIT = db.departments.create({ name: 'Information Technology', code: 'IT' });
  const deptECE = db.departments.create({ name: 'Electronics & Communication', code: 'ECE' });

  // 3. Programs
  db.programs.create({ name: 'B.Tech in Computer Science', departmentId: deptCS.id });
  db.programs.create({ name: 'B.Tech in Information Technology', departmentId: deptIT.id });
  db.programs.create({ name: 'M.Tech in CSE', departmentId: deptCS.id });

  // 4. Academic Years
  const year26 = db.academicYears.create({ year: '2025-2026', isCurrent: true });
  db.academicYears.create({ year: '2026-2027', isCurrent: false });

  // 5. Semesters
  const sem1 = db.semesters.create({ name: 'Semester 1' });
  const sem2 = db.semesters.create({ name: 'Semester 2' });

  // 6. Courses
  const courseWebDev = db.courses.create({
    name: 'Full Stack Web Development',
    code: 'CSE-301',
    description: 'Learn HTML5, CSS3, ES6 JavaScript, React, Node.js, and API design.',
    departmentId: deptCS.id,
    semesterId: sem1.id,
    academicYearId: year26.id,
    facultyId: faculty1.id,
    createdAt: new Date().toISOString()
  });

  const courseDBMS = db.courses.create({
    name: 'Database Management Systems',
    code: 'CSE-302',
    description: 'Relational database model, SQL programming, database indexing, and query optimization.',
    departmentId: deptCS.id,
    semesterId: sem1.id,
    academicYearId: year26.id,
    facultyId: faculty2.id,
    createdAt: new Date().toISOString()
  });

  // 7. Enrollments
  db.enrollments.create({ courseId: courseWebDev.id, studentId: student1.id, createdAt: new Date().toISOString() });
  db.enrollments.create({ courseId: courseWebDev.id, studentId: student2.id, createdAt: new Date().toISOString() });
  db.enrollments.create({ courseId: courseDBMS.id, studentId: student1.id, createdAt: new Date().toISOString() });
  db.enrollments.create({ courseId: courseDBMS.id, studentId: student2.id, createdAt: new Date().toISOString() });
  db.enrollments.create({ courseId: courseDBMS.id, studentId: student3.id, createdAt: new Date().toISOString() });

  // 8. Modules & Materials for Web Dev
  const modHTML = db.courseModules.create({
    courseId: courseWebDev.id,
    title: 'Module 1: Introduction to HTML5',
    order: 1,
    description: 'Understanding semantic structure, head metadata, inputs and document layouts.'
  });

  const modCSS = db.courseModules.create({
    courseId: courseWebDev.id,
    title: 'Module 2: Advanced CSS Layouts',
    order: 2,
    description: 'Mastering CSS Grid, Flexbox, responsive layouts, media queries, and Tailwind utility concepts.'
  });

  const modJS = db.courseModules.create({
    courseId: courseWebDev.id,
    title: 'Module 3: JavaScript Programming Core',
    order: 3,
    description: 'Exploring ES6 syntax, Async/Await promises, array helper functions, and event listening.'
  });

  const modReact = db.courseModules.create({
    courseId: courseWebDev.id,
    title: 'Module 4: React Application Architecture',
    order: 4,
    description: 'Components life cycle, single state hooks, custom side effect handlers, and dynamic routes.'
  });

  // Materials
  db.materials.create({
    moduleId: modHTML.id,
    title: 'Semantic HTML Reference Note',
    type: 'pdf',
    url: 'https://www.w3.org/standards/webdesign/htmlhtml5',
    size: '1.2 MB'
  });
  db.materials.create({
    moduleId: modHTML.id,
    title: 'Video Lecture - HTML Elements structure',
    type: 'video',
    url: 'https://www.w3schools.com/html/html_media.asp'
  });

  db.materials.create({
    moduleId: modCSS.id,
    title: 'Vibrant Flexbox Visual Guide',
    type: 'ppt',
    url: 'https://css-tricks.com/snippets/css/a-guide-to-flexbox/',
    size: '3.1 MB'
  });
  db.materials.create({
    moduleId: modCSS.id,
    title: 'Tailwind CSS Quick Cheat Sheet',
    type: 'link',
    url: 'https://tailwindcss.com'
  });

  db.materials.create({
    moduleId: modJS.id,
    title: 'ES6 Modern JS Syntax Notes',
    type: 'pdf',
    url: 'https://javascript.info/',
    size: '1.8 MB'
  });

  // 9. Assignments
  const assignWeb1 = db.assignments.create({
    courseId: courseWebDev.id,
    title: 'Build a Fully Responsive Portfolio Page',
    description: 'Apply Module 1 and 2 techniques to construct a clean portfolio. Use semantic HTML tags and responsive flex/grid wrappers. Submit link or zip.',
    dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 5 days from now
    maxMarks: 100,
    createdAt: new Date().toISOString()
  });

  const assignDBMS1 = db.assignments.create({
    courseId: courseDBMS.id,
    title: 'Design an E-Commerce Database Schema',
    description: 'Draw an Entity-Relationship (ER) diagram modeling users, items, and billing checkouts. Write the DDL scripts to implement relationships.',
    dueDate: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 8 days from now
    maxMarks: 100,
    createdAt: new Date().toISOString()
  });

  // Submissions
  db.assignmentSubmissions.create({
    assignmentId: assignWeb1.id,
    studentId: student1.id,
    submittedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    fileUrl: 'https://github.com/johndoe/portfolio-project',
    studentNotes: 'I implemented semantic header, main, footer elements, and configured dark toggle accents.',
    marks: 95,
    feedback: 'Excellent clean layout! Responsive break points are perfectly balanced. Great job.',
    status: 'graded'
  });

  db.assignmentSubmissions.create({
    assignmentId: assignWeb1.id,
    studentId: student2.id,
    submittedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    fileUrl: 'https://github.com/janesmith/personal-profile',
    studentNotes: 'Here is my complete task. Ready for grade review.',
    status: 'submitted'
  });

  // 10. Quizzes
  const quizHTML = db.quizzes.create({
    courseId: courseWebDev.id,
    title: 'HTML & CSS Essentials Assessment',
    description: 'Verify your proficiency in flex layout values, semantic labels, margins, and selectors.',
    timerMinutes: 10,
    passingMarks: 3,
    questions: [
      {
        id: 'q1',
        questionText: 'Which HTML element represents the main container content of a document?',
        options: ['<section>', '<main>', '<body>', '<div>'],
        correctAnswerIndex: 1
      },
      {
        id: 'q2',
        questionText: 'Which CSS display property activates Grid layout context?',
        options: ['display: flex', 'display: block', 'display: grid', 'display: table'],
        correctAnswerIndex: 2
      },
      {
        id: 'q3',
        questionText: 'What is the default value of the flex-direction property?',
        options: ['row', 'column', 'row-reverse', 'wrap'],
        correctAnswerIndex: 0
      },
      {
        id: 'q4',
        questionText: 'Which meta viewport configuration is ideal for mobile-responsive screens?',
        options: [
          'width=device-width, initial-scale=1.0',
          'height=device-height, initial-scale=1.0',
          'user-scalable=no',
          'width=320px'
        ],
        correctAnswerIndex: 0
      },
      {
        id: 'q5',
        questionText: 'Which selector styles an HTML element with id="main-header"?',
        options: ['.main-header', '#main-header', 'header', '*main-header'],
        correctAnswerIndex: 1
      }
    ]
  });

  // Quiz Results
  db.quizResults.create({
    quizId: quizHTML.id,
    studentId: student1.id,
    score: 4,
    totalQuestions: 5,
    passed: true,
    answers: [
      { questionId: 'q1', selectedOptionIndex: 1 },
      { questionId: 'q2', selectedOptionIndex: 2 },
      { questionId: 'q3', selectedOptionIndex: 0 },
      { questionId: 'q4', selectedOptionIndex: 1 }, // Wrong
      { questionId: 'q5', selectedOptionIndex: 1 }
    ],
    completedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
  });

  // 11. Attendance Records
  const today = new Date();
  for (let i = 0; i < 5; i++) {
    const d = new Date();
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];

    // CSE 301 Web Dev
    db.attendance.create({ courseId: courseWebDev.id, studentId: student1.id, date: dateStr, status: 'present' });
    db.attendance.create({ courseId: courseWebDev.id, studentId: student2.id, date: dateStr, status: i === 3 ? 'absent' : 'present' });

    // CSE 302 DBMS
    db.attendance.create({ courseId: courseDBMS.id, studentId: student1.id, date: dateStr, status: 'present' });
    db.attendance.create({ courseId: courseDBMS.id, studentId: student2.id, date: dateStr, status: 'present' });
    db.attendance.create({ courseId: courseDBMS.id, studentId: student3.id, date: dateStr, status: i === 1 ? 'absent' : 'present' });
  }

  // 12. Learning Progress
  db.learningProgress.create({
    studentId: student1.id,
    courseId: courseWebDev.id,
    completedModules: [modHTML.id, modCSS.id],
    learningHours: 14.5,
    videoWatchProgress: {
      [modHTML.id]: 100,
      [modCSS.id]: 50
    },
    pdfDownloads: ['semantic_html_note']
  });

  db.learningProgress.create({
    studentId: student2.id,
    courseId: courseWebDev.id,
    completedModules: [modHTML.id],
    learningHours: 8.0,
    videoWatchProgress: {
      [modHTML.id]: 100
    },
    pdfDownloads: []
  });

  // 13. NPTEL Tracker Courses
  db.nptelCourses.create({
    studentId: student1.id,
    courseName: 'Deep Learning with PyTorch',
    courseLink: 'https://nptel.ac.in/courses/dl_pytorch',
    enrollmentDate: '2026-01-10',
    completionPercentage: 80,
    assignmentScore: 88,
    examStatus: 'registered',
    isVerified: false
  });

  db.nptelCourses.create({
    studentId: student2.id,
    courseName: 'Database Design Fundamentals (NPTEL Certificate Course)',
    courseLink: 'https://nptel.ac.in/courses/db_design',
    enrollmentDate: '2025-11-05',
    completionPercentage: 100,
    assignmentScore: 92,
    examStatus: 'passed',
    certificateUrl: 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&q=80&w=600',
    isVerified: true
  });

  // 14. Announcements
  db.announcements.create({
    title: 'Welcome to the 2025-2026 Academic Term',
    content: 'All class timetables have been updated. Make sure to double check assigned room schedules. NPTEL mandatory registers must submit by end of month.',
    senderId: admin.id,
    senderName: admin.name,
    senderRole: 'admin',
    createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString()
  });

  db.announcements.create({
    title: 'First Midterm Project Assignment Scheduled',
    content: 'Ensure your Node Express services are fully configured. Review standard error code states prior to submission.',
    courseId: courseWebDev.id,
    senderId: faculty1.id,
    senderName: faculty1.name,
    senderRole: 'faculty',
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
  });

  // 15. Notifications
  db.notifications.create({
    userId: student1.id,
    title: 'New Grade Released',
    message: 'Dr. Sarah Jenkins has graded your Portfolio Page. Score: 95/100.',
    type: 'assignment',
    isRead: false,
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
  });

  db.notifications.create({
    userId: student1.id,
    title: 'Assignment Deadline Scheduled',
    message: 'HTML5 Semantic Web Site is due in 5 days.',
    type: 'assignment',
    isRead: false,
    createdAt: new Date().toISOString()
  });

  console.log('Database Seeding Completed Successfully!');
}

// ==========================================
// MONGOOSE SYNCHRONIZATION RUNTIME
// ==========================================

async function syncDataFromMongo() {
  console.log('[MONGOOSE] Synchronizing database data from MongoDB...');
  try {
    const userCount = await MongoModels.users.countDocuments();
    if (userCount === 0) {
      console.log('[MONGOOSE] MongoDB is empty. Seeding MongoDB from local files / seed script...');
      
      const localUsers = db.users.find();
      if (localUsers.length === 0) {
        // Run standard local seed
        seedDatabase();
      }

      // Sync local database records to MongoDB
      for (const colName of Object.keys(db)) {
        const col = db[colName];
        if (col && typeof col.find === 'function') {
          const items = col.find();
          if (items.length > 0) {
            const Model = MongoModels[colName];
            if (Model) {
              console.log(`[MONGOOSE] Seeding MongoDB table "${colName}" with ${items.length} items...`);
              await Model.deleteMany({});
              await Model.insertMany(items);
            }
          }
        }
      }
    } else {
      console.log('[MONGOOSE] MongoDB has existing documents. Loading MongoDB data to local cache...');
      
      // Load Mongoose database documents into the local synchronous cache
      for (const colName of Object.keys(db)) {
        const col = db[colName];
        const Model = MongoModels[colName];
        if (col && Model) {
          const docs = await Model.find({}).lean();
          const cleanDocs = docs.map((d) => {
            const { _id, __v, ...rest } = d;
            return rest;
          });
          col.write(cleanDocs);
          console.log(`[MONGOOSE] Loaded ${cleanDocs.length} items for "${colName}" from MongoDB.`);
        }
      }
    }
    console.log('[MONGOOSE] Database synchronization completed successfully!');
  } catch (err) {
    console.error('[MONGOOSE] Data synchronization error:', err);
  }
}

// Establish Connection
export async function connectToMongo() {
  if (!MONGODB_ENABLED) {
    console.warn('[MONGOOSE] MongoDB integration disabled by MONGODB_ENABLED=false. Using local file storage only.');
    return false;
  }

  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });

    console.log('[MONGOOSE] Successfully connected to MongoDB at:', MONGODB_URI);
    isMongoConnected = true;
    await syncDataFromMongo();
    return true;
  } catch (err) {
    isMongoConnected = false;
    console.warn('[MONGOOSE] Connection failed, falling back to local file storage. Error:', err.message);
    return false;
  }
}

void connectToMongo();
