import { create } from "zustand";
import type {
  AppView,
  User,
  Test,
  Submission,
  ChatMessage,
  StudentStatus,
  Violation,
  TestFormData,
} from "@/lib/types";

interface AppState {
  // Navigation
  currentView: AppView;
  viewParams: Record<string, string>;
  previousView: AppView | null;
  navigate: (view: AppView, params?: Record<string, string>) => void;
  goBack: () => void;

  // Auth
  user: User | null;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;

  // Test Management
  currentTest: Test | null;
  setCurrentTest: (test: Test | null) => void;

  // Submission
  currentSubmission: Submission | null;
  setCurrentSubmission: (submission: Submission | null) => void;

  // Test Taking State
  answers: Record<string, string>; // questionId -> answer
  markedQuestions: Set<string>;
  currentQuestionIndex: number;
  timeRemaining: number;
  tabSwitchCount: number;
  isFullscreen: boolean;
  setAnswer: (questionId: string, answer: string) => void;
  toggleMarked: (questionId: string) => void;
  setCurrentQuestionIndex: (index: number) => void;
  setTimeRemaining: (time: number) => void;
  incrementTabSwitch: () => void;
  resetTabSwitch: () => void;
  setIsFullscreen: (is: boolean) => void;
  resetTestState: () => void;

  // Chat
  chatMessages: ChatMessage[];
  addChatMessage: (message: ChatMessage) => void;
  clearChatMessages: () => void;

  // Monitoring
  studentStatuses: StudentStatus[];
  setStudentStatuses: (statuses: StudentStatus[]) => void;
  addOrUpdateStudentStatus: (student: StudentStatus) => void;
  updateStudentStatus: (studentId: string, updates: Partial<StudentStatus>) => void;
  removeStudentStatus: (studentId: string) => void;

  // Violations
  violations: Violation[];
  addViolation: (violation: Violation) => void;
  clearViolations: () => void;

  // Create Test Wizard
  testFormData: TestFormData;
  updateTestFormData: (data: Partial<TestFormData>) => void;
  resetTestFormData: () => void;
}

const defaultTestFormData: TestFormData = {
  title: "",
  description: "",
  subject: "",
  duration: 60,
  password: "",
  randomize: false,
  maxAttempts: 1,
  showResults: true,
  showCorrect: true,
  tabLimit: 5,
  requireScreen: false,
  scheduledStart: "",
  scheduledEnd: "",
  questions: [],
};

export const useAppStore = create<AppState>((set, get) => ({
  // Navigation
  currentView: "landing",
  viewParams: {},
  previousView: null,
  navigate: (view, params = {}) => {
    const { currentView } = get();
    set({
      previousView: currentView,
      currentView: view,
      viewParams: params,
    });
    window.scrollTo(0, 0);
  },
  goBack: () => {
    const { previousView } = get();
    if (previousView) {
      set({ currentView: previousView, previousView: null, viewParams: {} });
    } else {
      const { user } = get();
      if (user?.role === "teacher") {
        set({ currentView: "teacher-dashboard", viewParams: {} });
      } else {
        set({ currentView: "landing", viewParams: {} });
      }
    }
  },

  // Auth
  user: null,
  isAuthenticated: false,
  setUser: (user) =>
    set({
      user,
      isAuthenticated: !!user,
    }),

  // Test Management
  currentTest: null,
  setCurrentTest: (test) => set({ currentTest: test }),

  // Submission
  currentSubmission: null,
  setCurrentSubmission: (submission) => set({ currentSubmission: submission }),

  // Test Taking State
  answers: {},
  markedQuestions: new Set<string>(),
  currentQuestionIndex: 0,
  timeRemaining: 0,
  tabSwitchCount: 0,
  isFullscreen: false,
  setAnswer: (questionId, answer) =>
    set((state) => ({
      answers: { ...state.answers, [questionId]: answer },
    })),
  toggleMarked: (questionId) =>
    set((state) => {
      const newMarked = new Set(state.markedQuestions);
      if (newMarked.has(questionId)) {
        newMarked.delete(questionId);
      } else {
        newMarked.add(questionId);
      }
      return { markedQuestions: newMarked };
    }),
  setCurrentQuestionIndex: (index) => set({ currentQuestionIndex: index }),
  setTimeRemaining: (time) => set({ timeRemaining: time }),
  incrementTabSwitch: () =>
    set((state) => ({ tabSwitchCount: state.tabSwitchCount + 1 })),
  resetTabSwitch: () => set({ tabSwitchCount: 0 }),
  setIsFullscreen: (is) => set({ isFullscreen: is }),
  resetTestState: () =>
    set({
      answers: {},
      markedQuestions: new Set<string>(),
      currentQuestionIndex: 0,
      timeRemaining: 0,
      tabSwitchCount: 0,
      isFullscreen: false,
      currentSubmission: null,
    }),

  // Chat
  chatMessages: [],
  addChatMessage: (message) =>
    set((state) => ({
      chatMessages: [...state.chatMessages, message],
    })),
  clearChatMessages: () => set({ chatMessages: [] }),

  // Monitoring
  studentStatuses: [],
  setStudentStatuses: (statuses) => set({ studentStatuses: statuses }),
  addOrUpdateStudentStatus: (student) =>
    set((state) => {
      const exists = state.studentStatuses.find((s) => s.id === student.id);
      if (exists) {
        return {
          studentStatuses: state.studentStatuses.map((s) =>
            s.id === student.id ? { ...s, ...student } : s
          ),
        };
      }
      return { studentStatuses: [...state.studentStatuses, student] };
    }),
  updateStudentStatus: (studentId, updates) =>
    set((state) => {
      const exists = state.studentStatuses.find((s) => s.id === studentId);
      if (!exists) {
        // Add new student with defaults
        return {
          studentStatuses: [
            ...state.studentStatuses,
            { id: studentId, name: "Unknown", email: "", status: "online", currentQuestion: 0, totalQuestions: 1, violations: 0, joinedAt: new Date().toISOString(), timeRemaining: 0, ...updates } as StudentStatus,
          ],
        };
      }
      return {
        studentStatuses: state.studentStatuses.map((s) =>
          s.id === studentId ? { ...s, ...updates } : s
        ),
      };
    }),
  removeStudentStatus: (studentId) =>
    set((state) => ({
      studentStatuses: state.studentStatuses.filter((s) => s.id !== studentId),
    })),

  // Violations
  violations: [],
  addViolation: (violation) =>
    set((state) => ({ violations: [...state.violations, violation] })),
  clearViolations: () => set({ violations: [] }),

  // Create Test Wizard
  testFormData: { ...defaultTestFormData },
  updateTestFormData: (data) =>
    set((state) => ({
      testFormData: { ...state.testFormData, ...data },
    })),
  resetTestFormData: () => set({ testFormData: { ...defaultTestFormData } }),
}));
