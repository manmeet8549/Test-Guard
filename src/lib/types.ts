// ===== View / Navigation =====
export type AppView =
  | "landing"
  | "login"
  | "signup"
  | "teacher-dashboard"
  | "teacher-create-test"
  | "teacher-edit-test"
  | "teacher-monitoring"
  | "teacher-results"
  | "teacher-results-detail"
  | "student-join"
  | "student-setup"
  | "student-test"
  | "student-results"
  | "settings";

// ===== User =====
export interface User {
  id: string;
  email: string;
  name: string;
  role: "teacher" | "student";
  avatar?: string | null;
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
}

// ===== Test =====
export interface TestOption {
  id: string;
  text: string;
  isCorrect: boolean;
  order: number;
}

export interface Question {
  id: string;
  type: "mcq" | "text";
  text: string;
  imageUrl?: string | null;
  points: number;
  order: number;
  options: TestOption[];
}

export interface Test {
  id: string;
  title: string;
  description?: string | null;
  subject?: string | null;
  duration: number; // minutes
  roomCode: string;
  password?: string | null;
  status: "draft" | "published" | "active" | "completed";
  randomize: boolean;
  maxAttempts: number;
  showResults: boolean;
  showCorrect: boolean;
  tabLimit: number;
  requireScreen: boolean;
  scheduledStart?: string | null;
  scheduledEnd?: string | null;
  createdAt: string;
  updatedAt: string;
  teacherId: string;
  questions: Question[];
  _count?: {
    submissions: number;
  };
}

// ===== Submission =====
export interface Answer {
  id: string;
  text?: string | null;
  selectedOption?: string | null;
  isCorrect?: boolean | null;
  questionId: string;
}

export interface Submission {
  id: string;
  score?: number | null;
  totalPoints: number;
  maxPoints: number;
  timeSpent: number; // seconds
  status: "in_progress" | "submitted" | "flagged";
  submittedAt?: string | null;
  createdAt: string;
  testId: string;
  studentId: string;
  answers: Answer[];
  student?: User;
}

// ===== Violation =====
export interface Violation {
  id: string;
  type: string;
  description: string;
  timestamp: string;
  testId: string;
  studentId: string;
  student?: User;
}

// ===== Chat =====
export interface ChatMessage {
  id: string;
  content: string;
  senderId: string;
  senderName?: string;
  receiverId?: string | null;
  testId: string;
  isBroadcast: boolean;
  isRead: boolean;
  createdAt: string;
}

// ===== Monitoring =====
export interface StudentStatus {
  id: string;
  name: string;
  email: string;
  status: "online" | "away" | "flagged" | "submitted";
  currentQuestion: number;
  totalQuestions: number;
  violations: number;
  joinedAt: string;
  timeRemaining: number;
}

// ===== Dashboard Stats =====
export interface DashboardStats {
  totalTests: number;
  activeTests: number;
  totalStudents: number;
  averageScore: number;
  recentSubmissions: Submission[];
  activeTestsList: Test[];
}

// ===== Analytics =====
export interface QuestionAnalytics {
  questionId: string;
  questionText: string;
  type: string;
  totalAttempts: number;
  correctAttempts: number;
  averageTime: number;
  difficulty: "easy" | "medium" | "hard";
}

export interface TestAnalytics {
  testId: string;
  testTitle: string;
  totalSubmissions: number;
  averageScore: number;
  medianScore: number;
  highestScore: number;
  lowestScore: number;
  questionAnalytics: QuestionAnalytics[];
  scoreDistribution: { range: string; count: number }[];
}

// ===== Create Test Wizard =====
export interface TestFormData {
  title: string;
  description: string;
  subject: string;
  duration: number;
  password: string;
  randomize: boolean;
  maxAttempts: number;
  showResults: boolean;
  showCorrect: boolean;
  tabLimit: number;
  requireScreen: boolean;
  scheduledStart: string;
  scheduledEnd: string;
  questions: Question[];
}
