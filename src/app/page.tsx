"use client";

import { useEffect, lazy, Suspense } from "react";
import { useAppStore } from "@/lib/store";
import { AnimatePresence, motion } from "framer-motion";
import { Shield } from "lucide-react";

// Lazy load all views for performance
const LandingPage = lazy(() => import("@/components/landing/LandingPage"));
const LoginPage = lazy(() => import("@/components/auth/LoginPage"));
const SignupPage = lazy(() => import("@/components/auth/SignupPage"));
const TeacherDashboard = lazy(() => import("@/components/teacher/TeacherDashboard"));
const TestCreationPage = lazy(() => import("@/components/teacher/TestCreationPage"));
const LiveMonitoringPage = lazy(() => import("@/components/teacher/LiveMonitoringPage"));
const ResultsPage = lazy(() => import("@/components/teacher/ResultsPage"));
const ResultsDetailPage = lazy(() => import("@/components/teacher/ResultsDetailPage"));
const StudentJoinPage = lazy(() => import("@/components/student/StudentJoinPage"));
const StudentSetupPage = lazy(() => import("@/components/student/StudentSetupPage"));
const StudentTestPage = lazy(() => import("@/components/student/StudentTestPage"));
const StudentResultsPage = lazy(() => import("@/components/student/StudentResultsPage"));

function LoadingScreen() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center gap-4"
      >
        <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center shadow-lg">
          <Shield className="w-9 h-9 text-primary-foreground" />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xl font-bold text-foreground">
            Test<span className="text-primary">Guard</span>
          </span>
        </div>
        <div className="flex gap-1.5 mt-2">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="w-2 h-2 rounded-full bg-primary"
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
            />
          ))}
        </div>
      </motion.div>
    </div>
  );
}

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" as any } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.2 } },
};

function ViewRouter() {
  const currentView = useAppStore((s) => s.currentView);

  const renderView = () => {
    switch (currentView) {
      case "landing":
        return <LandingPage />;
      case "login":
        return <LoginPage />;
      case "signup":
        return <SignupPage />;
      case "teacher-dashboard":
        return <TeacherDashboard />;
      case "teacher-create-test":
      case "teacher-edit-test":
        return <TestCreationPage />;
      case "teacher-monitoring":
        return <LiveMonitoringPage />;
      case "teacher-results":
        return <ResultsPage />;
      case "teacher-results-detail":
        return <ResultsDetailPage />;
      case "student-join":
        return <StudentJoinPage />;
      case "student-setup":
        return <StudentSetupPage />;
      case "student-test":
        return <StudentTestPage />;
      case "student-results":
        return <StudentResultsPage />;
      default:
        return <LandingPage />;
    }
  };

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={currentView}
        variants={pageVariants}
        initial="initial"
        animate="animate"
        exit="exit"
      >
        <Suspense fallback={<LoadingScreen />}>
          {renderView()}
        </Suspense>
      </motion.div>
    </AnimatePresence>
  );
}

export default function Home() {
  const { setUser } = useAppStore();

  // Restore user session from localStorage on mount
  useEffect(() => {
    try {
      const savedUser = localStorage.getItem("testguard_user");
      if (savedUser) {
        const user = JSON.parse(savedUser);
        setUser(user);
      }
    } catch {
      // ignore parse errors
    }
  }, [setUser]);

  return <ViewRouter />;
}
