"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  ArrowLeft,
  CheckCircle,
  XCircle,
  Clock,
  Trophy,
  Award,
  BarChart3,
  Download,
  RotateCcw,
  Home,
  Target,
  Star,
  Loader2,
  FileQuestion,
  AlertTriangle,
  ChevronDown,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import type { Submission, Test, Question } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";

// ===== Constants =====
const PRIMARY_COLOR = "#1A5F7A";
const PRIMARY_LIGHT = "#3A9DAF";

// ===== Helpers =====
function formatTimeSpent(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

function getGrade(percentage: number): { letter: string; color: string; bgColor: string } {
  if (percentage >= 90) return { letter: "A", color: "#16A34A", bgColor: "#F0FDF4" };
  if (percentage >= 80) return { letter: "B", color: "#2563EB", bgColor: "#EFF6FF" };
  if (percentage >= 70) return { letter: "C", color: "#CA8A04", bgColor: "#FEFCE8" };
  if (percentage >= 60) return { letter: "D", color: "#EA580C", bgColor: "#FFF7ED" };
  return { letter: "F", color: "#DC2626", bgColor: "#FEF2F2" };
}

function getScoreColor(percentage: number): string {
  if (percentage >= 90) return "#16A34A";
  if (percentage >= 70) return "#2563EB";
  if (percentage >= 50) return "#CA8A04";
  return "#DC2626";
}

// ===== Circular Score Gauge =====
function ScoreGauge({
  percentage,
  score,
  maxScore,
  grade,
}: {
  percentage: number;
  score: number;
  maxScore: number;
  grade: { letter: string; color: string; bgColor: string };
}) {
  const [animatedPercent, setAnimatedPercent] = useState(0);
  const scoreColor = getScoreColor(percentage);
  const circumference = 2 * Math.PI * 54; // radius = 54
  const strokeDashoffset = circumference - (animatedPercent / 100) * circumference;

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedPercent(percentage);
    }, 300);
    return () => clearTimeout(timer);
  }, [percentage]);

  return (
    <div className="relative flex flex-col items-center">
      <svg width="140" height="140" viewBox="0 0 120 120" className="transform -rotate-90">
        {/* Background circle */}
        <circle
          cx="60"
          cy="60"
          r="54"
          fill="none"
          stroke="#E5E7EB"
          strokeWidth="10"
          className="dark:stroke-gray-700"
        />
        {/* Score arc */}
        <circle
          cx="60"
          cy="60"
          r="54"
          fill="none"
          stroke={scoreColor}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{
            transition: "stroke-dashoffset 1.2s ease-out",
            filter: `drop-shadow(0 0 6px ${scoreColor}40)`,
          }}
        />
      </svg>
      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold" style={{ color: scoreColor }}>
          {Math.round(animatedPercent)}%
        </span>
      </div>
      {/* Score / Max below gauge */}
      <div className="mt-3 text-center">
        <p className="text-2xl font-bold text-foreground">
          {score}<span className="text-muted-foreground text-base font-normal">/{maxScore}</span>
        </p>
        <div
          className="inline-flex items-center justify-center w-12 h-12 rounded-full text-2xl font-bold mt-2"
          style={{ color: grade.color, backgroundColor: grade.bgColor }}
        >
          {grade.letter}
        </div>
      </div>
    </div>
  );
}

// ===== Question Result Card =====
function QuestionResultCard({
  question,
  answer,
  index,
  showCorrect,
}: {
  question: Question;
  answer: { selectedOption?: string | null; text?: string | null; isCorrect?: boolean | null };
  index: number;
  showCorrect: boolean;
}) {
  const isCorrect = answer.isCorrect === true;
  const correctOption = question.options.find((o) => o.isCorrect);

  return (
    <div className="rounded-xl border p-4 sm:p-5 transition-all hover:shadow-md">
      {/* Question Header */}
      <div className="flex items-start gap-3 mb-4">
        <div className="flex items-center justify-center w-8 h-8 rounded-full shrink-0 text-sm font-bold"
          style={{ backgroundColor: isCorrect ? "#F0FDF4" : "#FEF2F2", color: isCorrect ? "#16A34A" : "#DC2626" }}
        >
          {index + 1}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="text-sm font-semibold text-foreground leading-relaxed">
              {question.text}
            </h4>
            <Badge variant="secondary" className="text-[10px] shrink-0">
              {question.type === "mcq" ? "MCQ" : "Text"}
            </Badge>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs text-muted-foreground">
              {question.points} point{question.points !== 1 ? "s" : ""}
            </span>
          </div>
        </div>
        <div className="shrink-0 mt-0.5">
          {isCorrect ? (
            <CheckCircle className="w-6 h-6 text-green-500" />
          ) : (
            <XCircle className="w-6 h-6 text-red-500" />
          )}
        </div>
      </div>

      {/* MCQ Options */}
      {question.type === "mcq" && (
        <div className="space-y-2 ml-11">
          {question.options
            .sort((a, b) => a.order - b.order)
            .map((option) => {
              const isSelected = answer.selectedOption === option.id;
              const isTheCorrectOption = option.isCorrect;

              let optionStyle = "border-gray-200 dark:border-gray-700 bg-background";
              if (isSelected && isCorrect) {
                optionStyle = "border-green-400 bg-green-50 dark:bg-green-950/20";
              } else if (isSelected && !isCorrect) {
                optionStyle = "border-red-400 bg-red-50 dark:bg-red-950/20";
              } else if (showCorrect && isTheCorrectOption && !isSelected) {
                optionStyle = "border-green-400 bg-green-50/50 dark:bg-green-950/10";
              }

              return (
                <div
                  key={option.id}
                  className={`flex items-center gap-3 p-3 rounded-lg border text-sm ${optionStyle}`}
                >
                  <div
                    className={`flex items-center justify-center w-5 h-5 rounded-full border-2 shrink-0 ${
                      isSelected
                        ? isCorrect
                          ? "border-green-500 bg-green-500"
                          : "border-red-500 bg-red-500"
                        : showCorrect && isTheCorrectOption
                          ? "border-green-500 bg-green-500"
                          : "border-gray-300 dark:border-gray-600"
                    }`}
                  >
                    {(isSelected || (showCorrect && isTheCorrectOption)) && (
                      <CheckCircle className="w-3 h-3 text-white" />
                    )}
                  </div>
                  <span className={`flex-1 ${isSelected ? "font-medium" : ""}`}>
                    {option.text}
                  </span>
                  {isSelected && (
                    <Badge variant="outline" className="text-[10px] shrink-0" style={{ borderColor: isCorrect ? "#16A34A" : "#DC2626", color: isCorrect ? "#16A34A" : "#DC2626" }}>
                      Your answer
                    </Badge>
                  )}
                  {showCorrect && isTheCorrectOption && !isSelected && (
                    <Badge variant="outline" className="text-[10px] shrink-0" style={{ borderColor: "#16A34A", color: "#16A34A" }}>
                      Correct
                    </Badge>
                  )}
                </div>
              );
            })}
        </div>
      )}

      {/* Text Answer */}
      {question.type === "text" && (
        <div className="ml-11 space-y-2">
          <div className="p-3 rounded-lg border bg-muted/30">
            <p className="text-xs text-muted-foreground mb-1 font-medium">Your Answer:</p>
            <p className="text-sm text-foreground whitespace-pre-wrap">
              {answer.text || <span className="text-muted-foreground italic">No answer provided</span>}
            </p>
          </div>
          {showCorrect && isCorrect && (
            <div className="flex items-center gap-1.5 text-xs text-green-600 dark:text-green-400">
              <CheckCircle className="w-3.5 h-3.5" />
              <span>Full marks awarded</span>
            </div>
          )}
          {showCorrect && !isCorrect && answer.isCorrect !== undefined && (
            <div className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400">
              <XCircle className="w-3.5 h-3.5" />
              <span>Not fully correct</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ===== Performance Analytics =====
function PerformanceAnalytics({
  submission,
  questions,
}: {
  submission: Submission;
  questions: Question[];
}) {
  const mcqQuestions = questions.filter((q) => q.type === "mcq");
  const textQuestions = questions.filter((q) => q.type === "text");

  const mcqAnswers = submission.answers.filter((a) => {
    const q = questions.find((q) => q.id === a.questionId);
    return q?.type === "mcq";
  });
  const textAnswers = submission.answers.filter((a) => {
    const q = questions.find((q) => q.id === a.questionId);
    return q?.type === "text";
  });

  const mcqCorrect = mcqAnswers.filter((a) => a.isCorrect).length;
  const mcqTotal = mcqQuestions.length;
  const mcqPercent = mcqTotal > 0 ? (mcqCorrect / mcqTotal) * 100 : 0;

  const textCorrect = textAnswers.filter((a) => a.isCorrect).length;
  const textTotal = textQuestions.length;
  const textPercent = textTotal > 0 ? (textCorrect / textTotal) * 100 : 0;

  const mcqMaxPoints = mcqQuestions.reduce((sum, q) => sum + q.points, 0);
  const textMaxPoints = textQuestions.reduce((sum, q) => sum + q.points, 0);

  // Calculate points earned per type
  const mcqEarned = submission.answers.reduce((sum, a) => {
    const q = questions.find((q) => q.id === a.questionId);
    if (q?.type === "mcq" && a.isCorrect) return sum + q.points;
    return sum;
  }, 0);

  const textEarned = submission.answers.reduce((sum, a) => {
    const q = questions.find((q) => q.id === a.questionId);
    if (q?.type === "text" && a.isCorrect) return sum + q.points;
    return sum;
  }, 0);

  const avgTimePerQuestion = questions.length > 0 ? Math.round(submission.timeSpent / questions.length) : 0;

  return (
    <div className="space-y-4">
      {/* Score Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* MCQ Performance */}
        {mcqTotal > 0 && (
          <div className="rounded-xl border p-4">
            <div className="flex items-center gap-2 mb-3">
              <Target className="w-4 h-4" style={{ color: PRIMARY_COLOR }} />
              <span className="text-sm font-semibold">Multiple Choice</span>
            </div>
            <div className="flex items-baseline gap-1 mb-2">
              <span className="text-2xl font-bold">{mcqCorrect}</span>
              <span className="text-sm text-muted-foreground">/ {mcqTotal} correct</span>
            </div>
            <Progress value={mcqPercent} className="h-2 mb-2" />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{Math.round(mcqPercent)}% accuracy</span>
              <span>{mcqEarned}/{mcqMaxPoints} pts</span>
            </div>
          </div>
        )}

        {/* Text Performance */}
        {textTotal > 0 && (
          <div className="rounded-xl border p-4">
            <div className="flex items-center gap-2 mb-3">
              <FileQuestion className="w-4 h-4" style={{ color: PRIMARY_COLOR }} />
              <span className="text-sm font-semibold">Text Answers</span>
            </div>
            <div className="flex items-baseline gap-1 mb-2">
              <span className="text-2xl font-bold">{textCorrect}</span>
              <span className="text-sm text-muted-foreground">/ {textTotal} correct</span>
            </div>
            <Progress value={textPercent} className="h-2 mb-2" />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{Math.round(textPercent)}% accuracy</span>
              <span>{textEarned}/{textMaxPoints} pts</span>
            </div>
          </div>
        )}
      </div>

      {/* Time Analysis */}
      <div className="rounded-xl border p-4">
        <div className="flex items-center gap-2 mb-3">
          <Clock className="w-4 h-4" style={{ color: PRIMARY_COLOR }} />
          <span className="text-sm font-semibold">Time Analysis</span>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-2xl font-bold">{formatTimeSpent(submission.timeSpent)}</p>
            <p className="text-xs text-muted-foreground">Total time spent</p>
          </div>
          <div>
            <p className="text-2xl font-bold">{formatTimeSpent(avgTimePerQuestion)}</p>
            <p className="text-xs text-muted-foreground">Avg. per question</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ===== Certificate Printable Area =====
function CertificateContent({
  test,
  submission,
  userName,
}: {
  test: Test;
  submission: Submission;
  userName: string;
}) {
  const percentage = submission.maxPoints > 0
    ? Math.round((submission.totalPoints / submission.maxPoints) * 100)
    : 0;
  const grade = getGrade(percentage);

  return (
    <div
      id="certificate"
      className="bg-white text-gray-900 p-8 sm:p-12 rounded-2xl border-2 max-w-2xl mx-auto"
      style={{ borderColor: PRIMARY_COLOR }}
    >
      {/* Decorative top border */}
      <div className="h-2 rounded-full mb-8" style={{ background: `linear-gradient(90deg, ${PRIMARY_COLOR}, ${PRIMARY_LIGHT}, ${PRIMARY_COLOR})` }} />

      <div className="text-center space-y-6">
        {/* Icon */}
        <div className="flex justify-center">
          <div className="flex items-center justify-center w-16 h-16 rounded-full" style={{ backgroundColor: `${PRIMARY_COLOR}15` }}>
            <Award className="w-10 h-10" style={{ color: PRIMARY_COLOR }} />
          </div>
        </div>

        {/* Title */}
        <div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight" style={{ color: PRIMARY_COLOR }}>
            Certificate of Completion
          </h2>
          <div className="h-0.5 w-32 mx-auto mt-3 rounded-full" style={{ backgroundColor: PRIMARY_COLOR }} />
        </div>

        {/* Body */}
        <p className="text-gray-600 text-sm">
          This is to certify that
        </p>
        <h3 className="text-2xl font-bold text-gray-900">
          {userName}
        </h3>
        <p className="text-gray-600 text-sm">
          has successfully completed the test
        </p>
        <h4 className="text-xl font-semibold" style={{ color: PRIMARY_COLOR }}>
          {test.title}
        </h4>

        {/* Score */}
        <div className="flex items-center justify-center gap-6 py-4">
          <div className="text-center">
            <p className="text-4xl font-bold" style={{ color: grade.color }}>
              {grade.letter}
            </p>
            <p className="text-xs text-gray-500 mt-1">Grade</p>
          </div>
          <div className="h-12 w-px bg-gray-200" />
          <div className="text-center">
            <p className="text-4xl font-bold" style={{ color: grade.color }}>
              {percentage}%
            </p>
            <p className="text-xs text-gray-500 mt-1">Score</p>
          </div>
          <div className="h-12 w-px bg-gray-200" />
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-900">
              {submission.totalPoints}/{submission.maxPoints}
            </p>
            <p className="text-xs text-gray-500 mt-1">Points</p>
          </div>
        </div>

        {/* Date */}
        <div className="pt-4 border-t border-gray-100">
          <p className="text-xs text-gray-400">
            {submission.submittedAt
              ? new Date(submission.submittedAt).toLocaleDateString("en-US", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })
              : "Date not recorded"}
          </p>
          <p className="text-xs text-gray-400 mt-1">
            Time: {formatTimeSpent(submission.timeSpent)}
          </p>
        </div>
      </div>

      {/* Decorative bottom border */}
      <div className="h-2 rounded-full mt-8" style={{ background: `linear-gradient(90deg, ${PRIMARY_COLOR}, ${PRIMARY_LIGHT}, ${PRIMARY_COLOR})` }} />
    </div>
  );
}

// ===== Main Component =====
export default function StudentResultsPage() {
  const {
    user,
    viewParams,
    navigate,
    currentTest,
    setCurrentTest,
    currentSubmission,
    setCurrentSubmission,
  } = useAppStore();

  // Local state
  const [isLoading, setIsLoading] = useState(true);
  const [test, setTest] = useState<Test | null>(currentTest);
  const [submission, setSubmission] = useState<Submission | null>(currentSubmission);
  const [error, setError] = useState<string | null>(null);
  const [showCertificate, setShowCertificate] = useState(false);

  // Derived
  const questions: Question[] = test?.questions || [];
  const score = submission?.totalPoints ?? 0;
  const maxScore = submission?.maxPoints ?? 0;
  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  const grade = getGrade(percentage);
  const showCorrect = test?.showCorrect ?? false;
  const canRetake = test ? (test.maxAttempts > 1) : false;

  const correctCount = submission?.answers.filter((a) => a.isCorrect).length ?? 0;
  const totalQuestions = questions.length;

  // ===== Fetch Data =====
  useEffect(() => {
    async function fetchData() {
      if (!user) {
        navigate("login");
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const submissionId = viewParams?.submissionId;

        // Fetch submissions for this student
        const subRes = await fetch(`/api/submissions?studentId=${user.id}`);
        if (!subRes.ok) throw new Error("Failed to load submissions");
        const subData = await subRes.json();

        let targetSubmission: Submission | null = null;

        if (submissionId) {
          targetSubmission = Array.isArray(subData)
            ? subData.find((s: Submission) => s.id === submissionId) ?? null
            : subData;
        } else {
          // Get the most recent submission
          const subs = Array.isArray(subData) ? subData : [subData];
          subs.sort((a: Submission, b: Submission) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          targetSubmission = subs[0] ?? null;
        }

        if (!targetSubmission) {
          setError("No submission found.");
          setIsLoading(false);
          return;
        }

        setSubmission(targetSubmission);
        setCurrentSubmission(targetSubmission);

        // Fetch the test details
        if (targetSubmission.testId && !currentTest) {
          const testRes = await fetch(`/api/tests/${targetSubmission.testId}`);
          if (testRes.ok) {
            const testData = await testRes.json();
            setTest(testData);
            setCurrentTest(testData);
          }
        } else if (currentTest) {
          setTest(currentTest);
        }
      } catch (err) {
        console.error("Failed to fetch results:", err);
        setError("Failed to load your test results. Please try again later.");
      } finally {
        setIsLoading(false);
      }
    }

    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, viewParams]);

  // ===== Handlers =====
  const handleDownloadCertificate = useCallback(() => {
    setShowCertificate(true);
    setTimeout(() => {
      const certEl = document.getElementById("certificate");
      if (certEl) {
        window.print();
      }
    }, 100);
  }, []);

  const handleRetake = useCallback(() => {
    if (test) {
      navigate("student-join", { testId: test.id });
    }
  }, [test, navigate]);

  const handleBackHome = useCallback(() => {
    navigate("landing");
  }, [navigate]);

  const handleGoBack = useCallback(() => {
    useAppStore.getState().goBack();
  }, []);

  // ===== Loading State =====
  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-950 dark:to-gray-900">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <div
            className="flex items-center justify-center w-16 h-16 rounded-2xl"
            style={{ backgroundColor: `${PRIMARY_COLOR}15` }}
          >
            <Loader2 className="w-8 h-8 animate-spin" style={{ color: PRIMARY_COLOR }} />
          </div>
          <p className="text-sm text-muted-foreground font-medium">Loading your results...</p>
        </motion.div>
      </div>
    );
  }

  // ===== Error State =====
  if (error || !submission) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-950 dark:to-gray-900 p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center gap-4 text-center max-w-md"
        >
          <div
            className="flex items-center justify-center w-16 h-16 rounded-2xl"
            style={{ backgroundColor: "#FEF2F2" }}
          >
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold">Results Unavailable</h2>
          <p className="text-sm text-muted-foreground">{error || "No submission data found."}</p>
          <div className="flex gap-3 mt-2">
            <Button variant="outline" onClick={handleBackHome}>
              <Home className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
            <Button onClick={handleGoBack}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Go Back
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  // ===== Main Render =====
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-950 dark:to-gray-900">
      {/* ===== Certificate (printable) ===== */}
      {showCertificate && (
        <div className="print:block hidden">
          <CertificateContent
            test={test ?? { id: "", title: "Unknown Test", duration: 0, roomCode: "", status: "completed", randomize: false, maxAttempts: 1, showResults: true, showCorrect: false, tabLimit: 5, requireScreen: false, createdAt: "", updatedAt: "", teacherId: "", questions: [] }}
            submission={submission}
            userName={user?.name ?? "Student"}
          />
        </div>
      )}

      <div className="print:hidden max-w-4xl mx-auto px-4 py-6 sm:py-10">
        {/* ===== Header ===== */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="flex items-center gap-4 mb-8"
        >
          <Button
            variant="outline"
            size="icon"
            className="shrink-0 rounded-full"
            onClick={handleGoBack}
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-foreground">Test Results</h1>
            <p className="text-sm text-muted-foreground truncate">
              {test?.title ?? "Test"} &middot;{" "}
              {submission.submittedAt
                ? new Date(submission.submittedAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })
                : ""}
            </p>
          </div>
        </motion.div>

        {/* ===== Overall Score Card ===== */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <Card className="border-0 shadow-lg overflow-hidden mb-8">
            <div
              className="h-2"
              style={{ background: `linear-gradient(90deg, ${PRIMARY_COLOR}, ${PRIMARY_LIGHT})` }}
            />
            <CardContent className="py-8 sm:py-10">
              <div className="flex flex-col items-center">
                {/* Trophy icon for high scores */}
                {percentage >= 90 && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.5, type: "spring", stiffness: 200 }}
                    className="mb-4"
                  >
                    <div className="flex items-center justify-center gap-2">
                      <Star className="w-6 h-6 text-yellow-400 fill-yellow-400" />
                      <Trophy className="w-10 h-10 text-yellow-500" />
                      <Star className="w-6 h-6 text-yellow-400 fill-yellow-400" />
                    </div>
                  </motion.div>
                )}

                <ScoreGauge
                  percentage={percentage}
                  score={score}
                  maxScore={maxScore}
                  grade={grade}
                />

                {/* Stats row */}
                <div className="grid grid-cols-3 gap-6 sm:gap-10 mt-8 w-full max-w-md">
                  <div className="text-center">
                    <div className="flex items-center justify-center mb-1.5">
                      <Clock className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <p className="text-lg font-bold text-foreground">
                      {formatTimeSpent(submission.timeSpent)}
                    </p>
                    <p className="text-xs text-muted-foreground">Time Spent</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center mb-1.5">
                      <Target className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <p className="text-lg font-bold text-foreground">
                      {correctCount}<span className="text-muted-foreground text-sm">/{totalQuestions}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">Correct Answers</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center mb-1.5">
                      <BarChart3 className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <p className="text-lg font-bold text-foreground">{totalQuestions}</p>
                    <p className="text-xs text-muted-foreground">Total Questions</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ===== Performance Analytics ===== */}
        {test && questions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="mb-8"
          >
            <Card className="border-0 shadow-md">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <BarChart3 className="w-5 h-5" style={{ color: PRIMARY_COLOR }} />
                  Performance Analytics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <PerformanceAnalytics submission={submission} questions={questions} />
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* ===== Question-by-Question Breakdown ===== */}
        {test && questions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
            className="mb-8"
          >
            <Card className="border-0 shadow-md">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <FileQuestion className="w-5 h-5" style={{ color: PRIMARY_COLOR }} />
                  Question Breakdown
                </CardTitle>
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                    {correctCount} Correct
                  </span>
                  <span className="flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5 text-red-500" />
                    {totalQuestions - correctCount} Incorrect
                  </span>
                  {showCorrect && (
                    <Badge variant="outline" className="text-[10px]" style={{ borderColor: PRIMARY_COLOR, color: PRIMARY_COLOR }}>
                      Correct answers shown
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <Accordion type="multiple" className="w-full">
                  {questions
                    .sort((a, b) => a.order - b.order)
                    .map((question, index) => {
                      const answer = submission.answers.find(
                        (a) => a.questionId === question.id
                      ) ?? { selectedOption: null, text: null, isCorrect: false };
                      const isCorrect = answer.isCorrect === true;

                      return (
                        <AccordionItem
                          key={question.id}
                          value={question.id}
                          className="border-b last:border-b-0"
                        >
                          <AccordionTrigger className="hover:no-underline py-3 px-1">
                            <div className="flex items-center gap-3 flex-1 text-left">
                              <div
                                className="flex items-center justify-center w-7 h-7 rounded-full shrink-0 text-xs font-bold"
                                style={{
                                  backgroundColor: isCorrect ? "#F0FDF4" : "#FEF2F2",
                                  color: isCorrect ? "#16A34A" : "#DC2626",
                                }}
                              >
                                {index + 1}
                              </div>
                              <span className="text-sm font-medium text-foreground truncate flex-1">
                                {question.text}
                              </span>
                              <Badge
                                variant="secondary"
                                className="text-[10px] shrink-0"
                              >
                                {question.points} pt{question.points !== 1 ? "s" : ""}
                              </Badge>
                              {isCorrect ? (
                                <CheckCircle className="w-5 h-5 text-green-500 shrink-0" />
                              ) : (
                                <XCircle className="w-5 h-5 text-red-500 shrink-0" />
                              )}
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="pb-4 pt-0 px-1">
                            <QuestionResultCard
                              question={question}
                              answer={answer}
                              index={index}
                              showCorrect={showCorrect}
                            />
                          </AccordionContent>
                        </AccordionItem>
                      );
                    })}
                </Accordion>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* ===== Actions ===== */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-3 pb-10"
        >
          <Button
            variant="outline"
            className="w-full sm:w-auto"
            onClick={handleBackHome}
          >
            <Home className="w-4 h-4 mr-2" />
            Back to Home
          </Button>

          <Button
            className="w-full sm:w-auto text-white transition-colors"
            style={{ backgroundColor: PRIMARY_COLOR }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = PRIMARY_LIGHT)}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = PRIMARY_COLOR)}
            onClick={handleDownloadCertificate}
          >
            <Download className="w-4 h-4 mr-2" />
            Download Certificate
          </Button>

          {canRetake && (
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              onClick={handleRetake}
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Retake Test
            </Button>
          )}
        </motion.div>
      </div>
    </div>
  );
}
