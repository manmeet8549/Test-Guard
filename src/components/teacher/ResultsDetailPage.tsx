"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import type {
  Test,
  Submission,
  TestAnalytics,
  QuestionAnalytics as QuestionAnalyticsType,
  Violation,
} from "@/lib/types";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

import {
  ArrowLeft,
  Download,
  TrendingUp,
  Users,
  Award,
  AlertTriangle,
  BarChart3,
  Target,
  Clock,
  CheckCircle,
  XCircle,
  FileCheck,
  ChevronDown,
  ChevronUp,
  Shield,
} from "lucide-react";

// ─── Color constants ─────────────────────────────────────────────
const PRIMARY = "#1A5F7A";
const PRIMARY_LIGHT = "#E8F4F8";
const BG_COLOR = "#F5F7FA";

const CHART_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

// Fallback hex colors for charts (since CSS vars may not resolve in recharts)
const CHART_HEX = ["#2563eb", "#9333ea", "#ea580c", "#ca8a04", "#16a34a"];
const PIE_COLORS: Record<string, string> = {
  Easy: "#16a34a",
  Medium: "#ca8a04",
  Hard: "#dc2626",
};

// ─── Animation variants ──────────────────────────────────────────
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: "easeOut" as any },
  },
};

// ─── Helpers ─────────────────────────────────────────────────────
const formatTime = (seconds: number) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
};

const formatDate = (dateStr: string) => {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getScoreColor = (score: number) => {
  if (score >= 80) return "text-green-600";
  if (score >= 50) return "text-yellow-600";
  return "text-red-600";
};

const getScoreBg = (score: number) => {
  if (score >= 80) return "bg-green-50";
  if (score >= 50) return "bg-yellow-50";
  return "bg-red-50";
};

const getScoreBarColor = (score: number) => {
  if (score >= 80) return "#16a34a";
  if (score >= 50) return "#ca8a04";
  return "#dc2626";
};

const difficultyBadge = (difficulty: string) => {
  const config: Record<string, { className: string; label: string }> = {
    easy: {
      label: "Easy",
      className:
        "bg-green-100 text-green-700 border-green-200",
    },
    medium: {
      label: "Medium",
      className:
        "bg-yellow-100 text-yellow-700 border-yellow-200",
    },
    hard: {
      label: "Hard",
      className:
        "bg-red-100 text-red-700 border-red-200",
    },
  };
  const c = config[difficulty] ?? config.medium;
  return <Badge variant="outline" className={c.className}>{c.label}</Badge>;
};

// ─── Custom Tooltip ──────────────────────────────────────────────
const CustomTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number; name: string; color: string }>;
  label?: string;
}) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white px-3 py-2 shadow-lg">
        <p className="text-xs font-medium text-gray-500">{label}</p>
        <p className="text-sm font-bold text-gray-900">
          {payload[0].value}{" "}
          <span className="font-normal text-gray-500">{payload[0].name}</span>
        </p>
      </div>
    );
  }
  return null;
};

// ─── Main component ──────────────────────────────────────────────
export default function ResultsDetailPage() {
  const { user, viewParams, navigate } = useAppStore();
  const testId = viewParams.testId;

  const [test, setTest] = useState<Test | null>(null);
  const [analytics, setAnalytics] = useState<TestAnalytics | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [violations, setViolations] = useState<Violation[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedSubmission, setExpandedSubmission] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("overview");

  // ── Fetch all data ─────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    if (!testId) return;
    try {
      setLoading(true);

      const [testRes, analyticsRes, submissionsRes, violationsRes] =
        await Promise.allSettled([
          fetch(`/api/tests/${testId}`),
          fetch(`/api/analytics/${testId}`),
          fetch(`/api/submissions?testId=${testId}`),
          fetch(`/api/violations?testId=${testId}`),
        ]);

      if (testRes.status === "fulfilled" && testRes.value.ok) {
        setTest(await testRes.value.json());
      }
      if (analyticsRes.status === "fulfilled" && analyticsRes.value.ok) {
        setAnalytics(await analyticsRes.value.json());
      }
      if (submissionsRes.status === "fulfilled" && submissionsRes.value.ok) {
        const subData = await submissionsRes.value.json();
        setSubmissions(Array.isArray(subData) ? subData : subData.submissions ?? []);
      }
      if (violationsRes.status === "fulfilled" && violationsRes.value.ok) {
        const violData = await violationsRes.value.json();
        setViolations(Array.isArray(violData) ? violData : violData.violations ?? []);
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to load analytics data");
    } finally {
      setLoading(false);
    }
  }, [testId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ── Computed data for charts ───────────────────────────────────
  const scoreDistributionData = useMemo(() => {
    if (!analytics?.scoreDistribution) return [];
    return analytics.scoreDistribution;
  }, [analytics]);

  const difficultyData = useMemo(() => {
    if (!analytics?.questionAnalytics) return [];
    const counts: Record<string, number> = { Easy: 0, Medium: 0, Hard: 0 };
    analytics.questionAnalytics.forEach((q) => {
      const key = q.difficulty.charAt(0).toUpperCase() + q.difficulty.slice(1);
      counts[key] = (counts[key] ?? 0) + 1;
    });
    return Object.entries(counts)
      .filter(([, count]) => count > 0)
      .map(([name, value]) => ({ name, value }));
  }, [analytics]);

  const questionPerformanceData = useMemo(() => {
    if (!analytics?.questionAnalytics) return [];
    return analytics.questionAnalytics
      .map((q, idx) => ({
        name: `Q${idx + 1}`,
        questionId: q.questionId,
        questionText: q.questionText,
        correctRate: q.totalAttempts > 0
          ? Math.round((q.correctAttempts / q.totalAttempts) * 100)
          : 0,
        type: q.type,
        totalAttempts: q.totalAttempts,
        difficulty: q.difficulty,
      }));
  }, [analytics]);

  // ── Export CSV ─────────────────────────────────────────────────
  const handleExportCSV = useCallback(() => {
    try {
      const headers = [
        "Student Name",
        "Email",
        "Score",
        "Total Points",
        "Max Points",
        "Time Spent (seconds)",
        "Status",
        "Submitted At",
      ];

      const rows = submissions.map((sub) => [
        sub.student?.name ?? "Unknown",
        sub.student?.email ?? "",
        sub.score ?? "",
        sub.totalPoints,
        sub.maxPoints,
        sub.timeSpent,
        sub.status,
        sub.submittedAt ?? "",
      ]);

      const csvContent = [
        headers.join(","),
        ...rows.map((row) =>
          row.map((cell) => {
            const str = String(cell);
            // Escape commas and quotes
            if (str.includes(",") || str.includes('"') || str.includes("\n")) {
              return `"${str.replace(/"/g, '""')}"`;
            }
            return str;
          }).join(",")
        ),
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${test?.title ?? "test-results"}-submissions.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success("CSV exported successfully");
    } catch {
      toast.error("Failed to export CSV");
    }
  }, [submissions, test]);

  // ── Violation summary grouped by type ──────────────────────────
  const violationByType = useMemo(() => {
    const map: Record<string, { count: number; description: string }> = {};
    violations.forEach((v) => {
      if (!map[v.type]) {
        map[v.type] = { count: 0, description: v.description };
      }
      map[v.type].count += 1;
    });
    return Object.entries(map).map(([type, info]) => ({
      type,
      ...info,
    }));
  }, [violations]);

  // ── Unique students with violations ────────────────────────────
  const studentsWithViolations = useMemo(() => {
    const set = new Set(violations.map((v) => v.studentId));
    return set.size;
  }, [violations]);

  // ── Loading state ──────────────────────────────────────────────
  if (loading) {
    return (
      <div
        className="flex h-screen w-full items-center justify-center"
        style={{ backgroundColor: BG_COLOR }}
      >
        <div className="flex flex-col items-center gap-4">
          <div
            className="h-12 w-12 animate-spin rounded-full border-4 border-gray-200 border-t-transparent"
            style={{ borderTopColor: PRIMARY }}
          />
          <p className="text-sm text-gray-500">Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (!test) {
    return (
      <div
        className="flex h-screen w-full items-center justify-center"
        style={{ backgroundColor: BG_COLOR }}
      >
        <div className="flex flex-col items-center gap-4">
          <div
            className="flex h-16 w-16 items-center justify-center rounded-full"
            style={{ backgroundColor: PRIMARY_LIGHT }}
          >
            <BarChart3 className="h-8 w-8" style={{ color: PRIMARY }} />
          </div>
          <p className="text-sm text-gray-500">Test not found</p>
          <Button
            variant="outline"
            onClick={() => navigate("teacher-results")}
          >
            Back to Results
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full overflow-hidden" style={{ backgroundColor: BG_COLOR }}>
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* ── Header ──────────────────────────────────────────── */}
        <header className="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3 lg:px-8">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9"
              onClick={() => navigate("teacher-results")}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-gray-900 truncate">
                {test.title}
              </h1>
              <p className="text-xs text-gray-500 hidden sm:block">
                {test.subject ?? "No subject"} &middot; {test.questions?.length ?? 0} questions
                &middot; {test.duration} min
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={handleExportCSV}
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Export CSV</span>
            </Button>
          </div>
        </header>

        {/* ── Scrollable Content ──────────────────────────────── */}
        <ScrollArea className="flex-1">
          <motion.div
            className="mx-auto max-w-7xl space-y-6 p-4 lg:p-8"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {/* ── Stats Row ────────────────────────────────────── */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  label: "Total Submissions",
                  value: analytics?.totalSubmissions ?? submissions.length,
                  icon: Users,
                  iconBg: PRIMARY_LIGHT,
                  iconColor: PRIMARY,
                },
                {
                  label: "Average Score",
                  value: analytics?.averageScore != null
                    ? `${analytics.averageScore.toFixed(1)}%`
                    : "—",
                  icon: TrendingUp,
                  iconBg: "#DCFCE7",
                  iconColor: "#16A34A",
                },
                {
                  label: "Median Score",
                  value: analytics?.medianScore != null
                    ? `${analytics.medianScore.toFixed(1)}%`
                    : "—",
                  icon: Target,
                  iconBg: "#FEF3C7",
                  iconColor: "#D97706",
                },
                {
                  label: "Highest / Lowest",
                  value:
                    analytics?.highestScore != null
                      ? `${analytics.highestScore}% / ${analytics.lowestScore}%`
                      : "—",
                  icon: Award,
                  iconBg: "#EDE9FE",
                  iconColor: "#7C3AED",
                },
              ].map((stat) => (
                <motion.div key={stat.label} variants={itemVariants}>
                  <Card className="overflow-hidden border-gray-200 bg-white hover:shadow-md transition-shadow duration-200">
                    <CardContent className="flex items-center gap-4 p-5">
                      <div
                        className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl"
                        style={{ backgroundColor: stat.iconBg }}
                      >
                        <stat.icon className="h-6 w-6" style={{ color: stat.iconColor }} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm text-gray-500">{stat.label}</p>
                        <p className="text-xl font-bold text-gray-900 truncate">
                          {stat.value}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            {/* ── Tabbed Content ───────────────────────────────── */}
            <motion.div variants={itemVariants}>
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="bg-white border border-gray-200">
                  <TabsTrigger value="overview" className="gap-1.5 text-xs sm:text-sm">
                    <BarChart3 className="h-4 w-4" />
                    <span className="hidden sm:inline">Charts</span>
                  </TabsTrigger>
                  <TabsTrigger value="submissions" className="gap-1.5 text-xs sm:text-sm">
                    <Users className="h-4 w-4" />
                    <span className="hidden sm:inline">Submissions</span>
                  </TabsTrigger>
                  <TabsTrigger value="questions" className="gap-1.5 text-xs sm:text-sm">
                    <FileCheck className="h-4 w-4" />
                    <span className="hidden sm:inline">Questions</span>
                  </TabsTrigger>
                  <TabsTrigger value="violations" className="gap-1.5 text-xs sm:text-sm">
                    <AlertTriangle className="h-4 w-4" />
                    <span className="hidden sm:inline">Violations</span>
                  </TabsTrigger>
                </TabsList>

                {/* ═══════════════════════════════════════════════ */}
                {/* TAB: Charts Overview                            */}
                {/* ═══════════════════════════════════════════════ */}
                <TabsContent value="overview" className="mt-6 space-y-6">
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {/* Score Distribution Bar Chart */}
                    <motion.div variants={itemVariants}>
                      <Card className="border-gray-200 bg-white">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
                            <BarChart3 className="h-4 w-4" style={{ color: PRIMARY }} />
                            Score Distribution
                          </CardTitle>
                          <p className="text-xs text-gray-500">
                            Distribution of student scores across ranges
                          </p>
                        </CardHeader>
                        <CardContent>
                          {scoreDistributionData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={280}>
                              <BarChart
                                data={scoreDistributionData}
                                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                              >
                                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                <XAxis
                                  dataKey="range"
                                  tick={{ fontSize: 12, fill: "#64748b" }}
                                  axisLine={{ stroke: "#e2e8f0" }}
                                  tickLine={false}
                                />
                                <YAxis
                                  tick={{ fontSize: 12, fill: "#64748b" }}
                                  axisLine={{ stroke: "#e2e8f0" }}
                                  tickLine={false}
                                  allowDecimals={false}
                                />
                                <Tooltip content={<CustomTooltip />} />
                                <Bar
                                  dataKey="count"
                                  name="Students"
                                  radius={[6, 6, 0, 0]}
                                  maxBarSize={56}
                                >
                                  {scoreDistributionData.map((_, index) => (
                                    <Cell
                                      key={`cell-${index}`}
                                      fill={CHART_HEX[index % CHART_HEX.length]}
                                    />
                                  ))}
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          ) : (
                            <div className="flex h-[280px] items-center justify-center text-sm text-gray-400">
                              No score data available
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </motion.div>

                    {/* Question Difficulty Pie Chart */}
                    <motion.div variants={itemVariants}>
                      <Card className="border-gray-200 bg-white">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
                            <Target className="h-4 w-4" style={{ color: PRIMARY }} />
                            Question Difficulty
                          </CardTitle>
                          <p className="text-xs text-gray-500">
                            Breakdown by difficulty level
                          </p>
                        </CardHeader>
                        <CardContent>
                          {difficultyData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={280}>
                              <PieChart>
                                <Pie
                                  data={difficultyData}
                                  cx="50%"
                                  cy="50%"
                                  innerRadius={60}
                                  outerRadius={100}
                                  paddingAngle={4}
                                  dataKey="value"
                                  label={({ name, value }) => `${name}: ${value}`}
                                  labelLine={{ stroke: "#94a3b8" }}
                                >
                                  {difficultyData.map((entry) => (
                                    <Cell
                                      key={entry.name}
                                      fill={
                                        PIE_COLORS[entry.name] ?? "#94a3b8"
                                      }
                                      stroke="none"
                                    />
                                  ))}
                                </Pie>
                                <Tooltip />
                                <Legend
                                  verticalAlign="bottom"
                                  iconType="circle"
                                  iconSize={10}
                                  formatter={(value) => (
                                    <span className="text-xs text-gray-600">{value}</span>
                                  )}
                                />
                              </PieChart>
                            </ResponsiveContainer>
                          ) : (
                            <div className="flex h-[280px] items-center justify-center text-sm text-gray-400">
                              No difficulty data available
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </motion.div>

                    {/* Question Performance Horizontal Bar Chart */}
                    <motion.div variants={itemVariants} className="lg:col-span-2">
                      <Card className="border-gray-200 bg-white">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
                            <TrendingUp className="h-4 w-4" style={{ color: PRIMARY }} />
                            Question Performance
                          </CardTitle>
                          <p className="text-xs text-gray-500">
                            Correct answer rate for each question
                          </p>
                        </CardHeader>
                        <CardContent>
                          {questionPerformanceData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={Math.max(200, questionPerformanceData.length * 48)}>
                              <BarChart
                                data={questionPerformanceData}
                                layout="vertical"
                                margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
                              >
                                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                                <XAxis
                                  type="number"
                                  domain={[0, 100]}
                                  tick={{ fontSize: 12, fill: "#64748b" }}
                                  axisLine={{ stroke: "#e2e8f0" }}
                                  tickLine={false}
                                  tickFormatter={(v) => `${v}%`}
                                />
                                <YAxis
                                  type="category"
                                  dataKey="name"
                                  tick={{ fontSize: 12, fill: "#64748b" }}
                                  axisLine={{ stroke: "#e2e8f0" }}
                                  tickLine={false}
                                  width={40}
                                />
                                <Tooltip
                                  formatter={(value: number) => [`${value}%`, "Correct Rate"]}
                                />
                                <Bar
                                  dataKey="correctRate"
                                  name="Correct Rate"
                                  radius={[0, 6, 6, 0]}
                                  maxBarSize={28}
                                >
                                  {questionPerformanceData.map((entry, index) => (
                                    <Cell
                                      key={`cell-${index}`}
                                      fill={
                                        entry.correctRate >= 80
                                          ? "#16a34a"
                                          : entry.correctRate >= 50
                                          ? "#ca8a04"
                                          : "#dc2626"
                                      }
                                    />
                                  ))}
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          ) : (
                            <div className="flex h-[200px] items-center justify-center text-sm text-gray-400">
                              No question performance data available
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </motion.div>
                  </div>
                </TabsContent>

                {/* ═══════════════════════════════════════════════ */}
                {/* TAB: Submissions                                */}
                {/* ═══════════════════════════════════════════════ */}
                <TabsContent value="submissions" className="mt-6">
                  <motion.div variants={itemVariants}>
                    <Card className="border-gray-200 bg-white overflow-hidden">
                      <CardHeader className="pb-4">
                        <CardTitle className="text-lg font-bold text-gray-900 flex items-center gap-2">
                          <Users className="h-5 w-5" style={{ color: PRIMARY }} />
                          Student Submissions
                        </CardTitle>
                        <p className="text-sm text-gray-500">
                          {submissions.length} submission{submissions.length !== 1 ? "s" : ""} recorded
                        </p>
                      </CardHeader>
                      <CardContent className="pt-0">
                        {submissions.length === 0 ? (
                          <div className="flex flex-col items-center justify-center py-12 text-center">
                            <div
                              className="mb-3 flex h-16 w-16 items-center justify-center rounded-full"
                              style={{ backgroundColor: PRIMARY_LIGHT }}
                            >
                              <Users className="h-8 w-8" style={{ color: PRIMARY }} />
                            </div>
                            <p className="text-sm font-medium text-gray-700">No submissions yet</p>
                            <p className="text-xs text-gray-400 mt-1">
                              Results will appear once students submit the test
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {/* Desktop table header */}
                            <div className="hidden md:grid md:grid-cols-[1fr_80px_80px_140px_80px_40px] gap-3 px-4 pb-2 text-xs font-medium uppercase tracking-wider text-gray-500">
                              <span>Student</span>
                              <span className="text-right">Score</span>
                              <span className="text-right">Time</span>
                              <span>Submitted</span>
                              <span className="text-center">Status</span>
                              <span></span>
                            </div>

                            {submissions.map((sub) => {
                              const scorePercent =
                                sub.maxPoints > 0
                                  ? Math.round(((sub.score ?? 0) / sub.maxPoints) * 100)
                                  : 0;
                              const isExpanded = expandedSubmission === sub.id;

                              return (
                                <div
                                  key={sub.id}
                                  className="rounded-lg border border-gray-100 bg-white transition-all hover:border-gray-200"
                                >
                                  {/* Row content */}
                                  <button
                                    className="w-full text-left"
                                    onClick={() =>
                                      setExpandedSubmission(isExpanded ? null : sub.id)
                                    }
                                  >
                                    {/* Desktop layout */}
                                    <div className="hidden md:grid md:grid-cols-[1fr_80px_80px_140px_80px_40px] md:items-center gap-3 px-4 py-3">
                                      <div className="flex items-center gap-3 min-w-0">
                                        <div
                                          className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                                          style={{ backgroundColor: PRIMARY }}
                                        >
                                          {(sub.student?.name ?? "U")
                                            .split(" ")
                                            .map((n) => n[0])
                                            .join("")
                                            .slice(0, 2)
                                            .toUpperCase()}
                                        </div>
                                        <div className="min-w-0">
                                          <p className="truncate text-sm font-medium text-gray-900">
                                            {sub.student?.name ?? "Unknown Student"}
                                          </p>
                                          <p className="truncate text-xs text-gray-400">
                                            {sub.student?.email ?? ""}
                                          </p>
                                        </div>
                                      </div>

                                      <div className="text-right">
                                        <span
                                          className={`text-sm font-bold ${getScoreColor(scorePercent)}`}
                                        >
                                          {scorePercent}%
                                        </span>
                                        <p className="text-[10px] text-gray-400">
                                          {sub.score ?? 0}/{sub.maxPoints}
                                        </p>
                                      </div>

                                      <div className="text-right text-sm text-gray-600 flex items-center justify-end gap-1">
                                        <Clock className="h-3 w-3 text-gray-400" />
                                        {formatTime(sub.timeSpent)}
                                      </div>

                                      <p className="text-xs text-gray-500">
                                        {sub.submittedAt
                                          ? formatDate(sub.submittedAt)
                                          : "—"}
                                      </p>

                                      <div className="flex justify-center">
                                        <Badge
                                          variant="outline"
                                          className={
                                            sub.status === "submitted"
                                              ? "bg-green-50 text-green-700 border-green-200"
                                              : sub.status === "flagged"
                                              ? "bg-red-50 text-red-700 border-red-200"
                                              : "bg-yellow-50 text-yellow-700 border-yellow-200"
                                          }
                                        >
                                          {sub.status === "submitted"
                                            ? "Submitted"
                                            : sub.status === "flagged"
                                            ? "Flagged"
                                            : "In Progress"}
                                        </Badge>
                                      </div>

                                      <div className="flex justify-center">
                                        {isExpanded ? (
                                          <ChevronUp className="h-4 w-4 text-gray-400" />
                                        ) : (
                                          <ChevronDown className="h-4 w-4 text-gray-400" />
                                        )}
                                      </div>
                                    </div>

                                    {/* Mobile layout */}
                                    <div className="flex flex-col gap-2 p-4 md:hidden">
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2 min-w-0">
                                          <div
                                            className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                                            style={{ backgroundColor: PRIMARY }}
                                          >
                                            {(sub.student?.name ?? "U")
                                              .split(" ")
                                              .map((n) => n[0])
                                              .join("")
                                              .slice(0, 2)
                                              .toUpperCase()}
                                          </div>
                                          <div className="min-w-0">
                                            <p className="truncate text-sm font-medium text-gray-900">
                                              {sub.student?.name ?? "Unknown Student"}
                                            </p>
                                          </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          <span
                                            className={`text-sm font-bold ${getScoreColor(scorePercent)}`}
                                          >
                                            {scorePercent}%
                                          </span>
                                          {isExpanded ? (
                                            <ChevronUp className="h-4 w-4 text-gray-400" />
                                          ) : (
                                            <ChevronDown className="h-4 w-4 text-gray-400" />
                                          )}
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-3 text-xs text-gray-500">
                                        <span className="flex items-center gap-1">
                                          <Clock className="h-3 w-3" />
                                          {formatTime(sub.timeSpent)}
                                        </span>
                                        <Badge
                                          variant="outline"
                                          className={`text-[10px] px-1.5 py-0 ${
                                            sub.status === "submitted"
                                              ? "bg-green-50 text-green-700 border-green-200"
                                              : sub.status === "flagged"
                                              ? "bg-red-50 text-red-700 border-red-200"
                                              : "bg-yellow-50 text-yellow-700 border-yellow-200"
                                          }`}
                                        >
                                          {sub.status === "submitted"
                                            ? "Submitted"
                                            : sub.status === "flagged"
                                            ? "Flagged"
                                            : "In Progress"}
                                        </Badge>
                                      </div>
                                    </div>
                                  </button>

                                  {/* Expanded: Question breakdown */}
                                  {isExpanded && (
                                    <motion.div
                                      initial={{ opacity: 0, height: 0 }}
                                      animate={{ opacity: 1, height: "auto" }}
                                      exit={{ opacity: 0, height: 0 }}
                                      transition={{ duration: 0.2 }}
                                    >
                                      <Separator />
                                      <div className="p-4 bg-gray-50/50">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
                                          Question Breakdown
                                        </p>
                                        <div className="space-y-2">
                                          {sub.answers.map((answer, idx) => {
                                            const question = test.questions?.find(
                                              (q) => q.id === answer.questionId
                                            );
                                            return (
                                              <div
                                                key={answer.id}
                                                className={`flex items-start gap-3 rounded-lg p-3 text-sm ${
                                                  answer.isCorrect
                                                    ? "bg-green-50 border border-green-100"
                                                    : answer.isCorrect === false
                                                    ? "bg-red-50 border border-red-100"
                                                    : "bg-gray-50 border border-gray-100"
                                                }`}
                                              >
                                                <div className="mt-0.5">
                                                  {answer.isCorrect ? (
                                                    <CheckCircle className="h-4 w-4 text-green-500" />
                                                  ) : answer.isCorrect === false ? (
                                                    <XCircle className="h-4 w-4 text-red-500" />
                                                  ) : (
                                                    <div className="h-4 w-4 rounded-full border-2 border-gray-300" />
                                                  )}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                  <p className="text-xs text-gray-500 mb-0.5">
                                                    Q{idx + 1}
                                                    {question && ` · ${question.type.toUpperCase()}`}
                                                  </p>
                                                  <p className="text-sm text-gray-700 line-clamp-2">
                                                    {question?.text ?? "Question not found"}
                                                  </p>
                                                  {answer.selectedOption && (
                                                    <p className="mt-1 text-xs text-gray-500">
                                                      Answer:{" "}
                                                      <span className="font-medium text-gray-700">
                                                        {answer.selectedOption}
                                                      </span>
                                                    </p>
                                                  )}
                                                  {answer.text && (
                                                    <p className="mt-1 text-xs text-gray-500">
                                                      Answer:{" "}
                                                      <span className="font-medium text-gray-700">
                                                        {answer.text}
                                                      </span>
                                                    </p>
                                                  )}
                                                </div>
                                                {question && (
                                                  <span className="text-xs text-gray-400 flex-shrink-0">
                                                    {question.points} pts
                                                  </span>
                                                )}
                                              </div>
                                            );
                                          })}
                                          {sub.answers.length === 0 && (
                                            <p className="text-sm text-gray-400 text-center py-4">
                                              No answers recorded
                                            </p>
                                          )}
                                        </div>

                                        {/* Score bar */}
                                        <div className="mt-4">
                                          <div className="flex items-center justify-between mb-1">
                                            <span className="text-xs font-medium text-gray-600">
                                              Total Score
                                            </span>
                                            <span
                                              className={`text-xs font-bold ${getScoreColor(scorePercent)}`}
                                            >
                                              {sub.score ?? 0} / {sub.maxPoints} ({scorePercent}%)
                                            </span>
                                          </div>
                                          <div
                                            className="h-2 w-full rounded-full overflow-hidden"
                                            style={{ backgroundColor: getScoreBg(scorePercent) }}
                                          >
                                            <motion.div
                                              className="h-full rounded-full"
                                              style={{ backgroundColor: getScoreBarColor(scorePercent) }}
                                              initial={{ width: 0 }}
                                              animate={{ width: `${scorePercent}%` }}
                                              transition={{ duration: 0.6, ease: "easeOut" as any }}
                                            />
                                          </div>
                                        </div>
                                      </div>
                                    </motion.div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                </TabsContent>

                {/* ═══════════════════════════════════════════════ */}
                {/* TAB: Question Analytics                          */}
                {/* ═══════════════════════════════════════════════ */}
                <TabsContent value="questions" className="mt-6">
                  <motion.div variants={itemVariants}>
                    <Card className="border-gray-200 bg-white overflow-hidden">
                      <CardHeader className="pb-4">
                        <CardTitle className="text-lg font-bold text-gray-900 flex items-center gap-2">
                          <FileCheck className="h-5 w-5" style={{ color: PRIMARY }} />
                          Question Analytics
                        </CardTitle>
                        <p className="text-sm text-gray-500">
                          Detailed performance breakdown per question
                        </p>
                      </CardHeader>
                      <CardContent className="pt-0">
                        {analytics?.questionAnalytics &&
                        analytics.questionAnalytics.length > 0 ? (
                          <>
                            {/* Desktop table */}
                            <div className="hidden md:block overflow-x-auto">
                              <Table>
                                <TableHeader>
                                  <TableRow className="border-gray-100 hover:bg-transparent">
                                    <TableHead className="text-xs font-semibold uppercase tracking-wider text-gray-500 w-[40px]">
                                      #
                                    </TableHead>
                                    <TableHead className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                                      Question
                                    </TableHead>
                                    <TableHead className="text-xs font-semibold uppercase tracking-wider text-gray-500 w-[80px]">
                                      Type
                                    </TableHead>
                                    <TableHead className="text-xs font-semibold uppercase tracking-wider text-gray-500 text-right w-[100px]">
                                      Attempts
                                    </TableHead>
                                    <TableHead className="text-xs font-semibold uppercase tracking-wider text-gray-500 w-[180px]">
                                      Correct %
                                    </TableHead>
                                    <TableHead className="text-xs font-semibold uppercase tracking-wider text-gray-500 w-[100px]">
                                      Difficulty
                                    </TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {analytics.questionAnalytics.map((q, idx) => {
                                    const correctPercent =
                                      q.totalAttempts > 0
                                        ? Math.round(
                                            (q.correctAttempts / q.totalAttempts) * 100
                                          )
                                        : 0;
                                    return (
                                      <TableRow
                                        key={q.questionId}
                                        className="border-b border-gray-50 hover:bg-gray-50/60"
                                      >
                                        <TableCell className="text-sm font-medium text-gray-400">
                                          Q{idx + 1}
                                        </TableCell>
                                        <TableCell>
                                          <p
                                            className="text-sm text-gray-700 line-clamp-1"
                                            title={q.questionText}
                                          >
                                            {q.questionText}
                                          </p>
                                        </TableCell>
                                        <TableCell>
                                          <Badge
                                            variant="outline"
                                            className="bg-gray-50 text-gray-600 border-gray-200 text-xs"
                                          >
                                            {q.type.toUpperCase()}
                                          </Badge>
                                        </TableCell>
                                        <TableCell className="text-right text-sm text-gray-600">
                                          {q.totalAttempts}
                                        </TableCell>
                                        <TableCell>
                                          <div className="flex items-center gap-3">
                                            <div className="flex-1">
                                              <div
                                                className="h-2 w-full rounded-full overflow-hidden"
                                                style={{ backgroundColor: getScoreBg(correctPercent) }}
                                              >
                                                <motion.div
                                                  className="h-full rounded-full"
                                                  style={{
                                                    backgroundColor: getScoreBarColor(correctPercent),
                                                  }}
                                                  initial={{ width: 0 }}
                                                  animate={{ width: `${correctPercent}%` }}
                                                  transition={{
                                                    duration: 0.5,
                                                    delay: idx * 0.05,
                                                    ease: "easeOut" as any,
                                                  }}
                                                />
                                              </div>
                                            </div>
                                            <span
                                              className={`text-xs font-bold w-10 text-right ${getScoreColor(
                                                correctPercent
                                              )}`}
                                            >
                                              {correctPercent}%
                                            </span>
                                          </div>
                                        </TableCell>
                                        <TableCell>{difficultyBadge(q.difficulty)}</TableCell>
                                      </TableRow>
                                    );
                                  })}
                                </TableBody>
                              </Table>
                            </div>

                            {/* Mobile cards */}
                            <div className="md:hidden space-y-3">
                              {analytics.questionAnalytics.map((q, idx) => {
                                const correctPercent =
                                  q.totalAttempts > 0
                                    ? Math.round(
                                        (q.correctAttempts / q.totalAttempts) * 100
                                      )
                                    : 0;
                                return (
                                  <div
                                    key={q.questionId}
                                    className="rounded-lg border border-gray-100 p-3"
                                  >
                                    <div className="flex items-start justify-between gap-2 mb-2">
                                      <div className="min-w-0">
                                        <p className="text-xs text-gray-400">
                                          Q{idx + 1} &middot;{" "}
                                          <Badge
                                            variant="outline"
                                            className="bg-gray-50 text-gray-600 border-gray-200 text-[10px] px-1 py-0"
                                          >
                                            {q.type.toUpperCase()}
                                          </Badge>
                                        </p>
                                        <p className="text-sm text-gray-700 mt-0.5 line-clamp-2">
                                          {q.questionText}
                                        </p>
                                      </div>
                                      {difficultyBadge(q.difficulty)}
                                    </div>
                                    <div className="flex items-center justify-between text-xs text-gray-500 mb-1.5">
                                      <span>
                                        {q.correctAttempts}/{q.totalAttempts} correct
                                      </span>
                                      <span
                                        className={`font-bold ${getScoreColor(correctPercent)}`}
                                      >
                                        {correctPercent}%
                                      </span>
                                    </div>
                                    <div
                                      className="h-1.5 w-full rounded-full overflow-hidden"
                                      style={{ backgroundColor: getScoreBg(correctPercent) }}
                                    >
                                      <motion.div
                                        className="h-full rounded-full"
                                        style={{ backgroundColor: getScoreBarColor(correctPercent) }}
                                        initial={{ width: 0 }}
                                        animate={{ width: `${correctPercent}%` }}
                                        transition={{
                                          duration: 0.5,
                                          delay: idx * 0.05,
                                          ease: "easeOut" as any,
                                        }}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </>
                        ) : (
                          <div className="flex flex-col items-center justify-center py-12 text-center">
                            <div
                              className="mb-3 flex h-16 w-16 items-center justify-center rounded-full"
                              style={{ backgroundColor: PRIMARY_LIGHT }}
                            >
                              <FileCheck className="h-8 w-8" style={{ color: PRIMARY }} />
                            </div>
                            <p className="text-sm font-medium text-gray-700">
                              No question analytics available
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                              Analytics will populate once students submit the test
                            </p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                </TabsContent>

                {/* ═══════════════════════════════════════════════ */}
                {/* TAB: Violations                                 */}
                {/* ═══════════════════════════════════════════════ */}
                <TabsContent value="violations" className="mt-6">
                  <motion.div variants={itemVariants}>
                    <Card className="border-gray-200 bg-white overflow-hidden">
                      <CardHeader className="pb-4">
                        <CardTitle className="text-lg font-bold text-gray-900 flex items-center gap-2">
                          <Shield className="h-5 w-5" style={{ color: PRIMARY }} />
                          Violation Summary
                        </CardTitle>
                        <p className="text-sm text-gray-500">
                          Integrity monitoring results
                        </p>
                      </CardHeader>
                      <CardContent className="pt-0">
                        {violations.length === 0 ? (
                          <div className="flex flex-col items-center justify-center py-12 text-center">
                            <div
                              className="mb-3 flex h-16 w-16 items-center justify-center rounded-full"
                              style={{ backgroundColor: "#DCFCE7" }}
                            >
                              <CheckCircle className="h-8 w-8 text-green-600" />
                            </div>
                            <p className="text-sm font-medium text-gray-700">
                              No violations detected
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                              All students maintained test integrity
                            </p>
                          </div>
                        ) : (
                          <>
                            {/* Violation stats */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                              <div className="rounded-lg bg-red-50 border border-red-100 p-4">
                                <p className="text-xs text-red-500 font-medium">
                                  Total Violations
                                </p>
                                <p className="text-2xl font-bold text-red-700">
                                  {violations.length}
                                </p>
                              </div>
                              <div className="rounded-lg bg-orange-50 border border-orange-100 p-4">
                                <p className="text-xs text-orange-500 font-medium">
                                  Students Flagged
                                </p>
                                <p className="text-2xl font-bold text-orange-700">
                                  {studentsWithViolations}
                                </p>
                              </div>
                              <div className="rounded-lg bg-yellow-50 border border-yellow-100 p-4">
                                <p className="text-xs text-yellow-600 font-medium">
                                  Violation Types
                                </p>
                                <p className="text-2xl font-bold text-yellow-700">
                                  {violationByType.length}
                                </p>
                              </div>
                            </div>

                            {/* Violations by type */}
                            <div className="space-y-3 mb-6">
                              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                                Violations by Type
                              </p>
                              {violationByType.map((v) => (
                                <div
                                  key={v.type}
                                  className="flex items-center justify-between rounded-lg border border-gray-100 p-3"
                                >
                                  <div className="flex items-center gap-3">
                                    <AlertTriangle className="h-4 w-4 text-red-500" />
                                    <div>
                                      <p className="text-sm font-medium text-gray-700">
                                        {v.type}
                                      </p>
                                      <p className="text-xs text-gray-400">
                                        {v.description}
                                      </p>
                                    </div>
                                  </div>
                                  <Badge
                                    variant="outline"
                                    className="bg-red-50 text-red-700 border-red-200"
                                  >
                                    {v.count}
                                  </Badge>
                                </div>
                              ))}
                            </div>

                            <Separator className="my-4" />

                            {/* Violations list */}
                            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
                              Recent Violations
                            </p>
                            <div className="space-y-2 max-h-96 overflow-y-auto">
                              {violations.map((v) => (
                                <div
                                  key={v.id}
                                  className="flex items-start gap-3 rounded-lg border border-gray-100 p-3 text-sm"
                                >
                                  <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-500" />
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-2">
                                      <p className="font-medium text-gray-700 truncate">
                                        {v.student?.name ?? "Unknown Student"}
                                      </p>
                                      <p className="text-xs text-gray-400 flex-shrink-0">
                                        {new Date(v.timestamp).toLocaleString("en-US", {
                                          month: "short",
                                          day: "numeric",
                                          hour: "2-digit",
                                          minute: "2-digit",
                                        })}
                                      </p>
                                    </div>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                      {v.description}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                </TabsContent>
              </Tabs>
            </motion.div>
          </motion.div>
        </ScrollArea>
      </div>
    </div>
  );
}
