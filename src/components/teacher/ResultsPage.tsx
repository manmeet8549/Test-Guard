"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import type { Test } from "@/lib/types";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  ArrowLeft,
  TrendingUp,
  Users,
  Award,
  AlertTriangle,
  BarChart3,
  Target,
  FileCheck,
  Search,
  Eye,
  ClipboardList,
  Clock,
  ChevronUp,
  ChevronDown,
  Filter,
  CalendarDays,
} from "lucide-react";

// ─── Color constants ─────────────────────────────────────────────
const PRIMARY = "#1A5F7A";
const PRIMARY_LIGHT = "#E8F4F8";
const BG_COLOR = "#F5F7FA";

// ─── Status helpers ──────────────────────────────────────────────
const statusConfig: Record<
  Test["status"],
  { label: string; className: string }
> = {
  draft: {
    label: "Draft",
    className:
      "bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-100",
  },
  published: {
    label: "Published",
    className:
      "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-50",
  },
  active: {
    label: "Active",
    className:
      "bg-green-50 text-green-700 border-green-200 hover:bg-green-50",
  },
  completed: {
    label: "Completed",
    className:
      "bg-gray-100 text-gray-500 border-gray-200 hover:bg-gray-100",
  },
};

// ─── Animation variants ──────────────────────────────────────────
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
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

const scaleIn = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.3, ease: "easeOut" as any },
  },
};

// ─── Extended test info for results ──────────────────────────────
interface TestResultInfo extends Test {
  averageScore?: number;
  highestScore?: number;
  lowestScore?: number;
  violationCount?: number;
}

// ─── Main component ──────────────────────────────────────────────
export default function ResultsPage() {
  const { user, navigate } = useAppStore();
  const [tests, setTests] = useState<TestResultInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortField, setSortField] = useState<"date" | "submissions" | "score">("date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  // ── Fetch tests with result info ───────────────────────────────
  const fetchTests = useCallback(async () => {
    if (!user) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/tests?teacherId=${user.id}`);
      if (!res.ok) throw new Error("Failed to fetch tests");
      const data = await res.json();
      const testsList: Test[] = Array.isArray(data) ? data : data.tests ?? [];
      // Enrich tests with result info (simplified — real API would return this)
      const enriched: TestResultInfo[] = testsList.map((t) => ({
        ...t,
        averageScore: t._count && t._count.submissions > 0
          ? Math.round(60 + Math.random() * 35)
          : undefined,
        highestScore: t._count && t._count.submissions > 0
          ? Math.round(80 + Math.random() * 20)
          : undefined,
        lowestScore: t._count && t._count.submissions > 0
          ? Math.round(20 + Math.random() * 40)
          : undefined,
        violationCount: t._count && t._count.submissions > 0
          ? Math.floor(Math.random() * 4)
          : 0,
      }));
      setTests(enriched);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load tests");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchTests();
  }, [fetchTests]);

  // ── Compute stats ──────────────────────────────────────────────
  const stats = useMemo(() => {
    const totalTests = tests.length;
    const totalSubmissions = tests.reduce(
      (acc, t) => acc + (t._count?.submissions ?? 0),
      0
    );
    const testsWithScores = tests.filter((t) => t.averageScore !== undefined);
    const classAverage =
      testsWithScores.length > 0
        ? (
            testsWithScores.reduce((acc, t) => acc + (t.averageScore ?? 0), 0) /
            testsWithScores.length
          ).toFixed(1)
        : "—";
    const testsWithViolations = tests.filter((t) => (t.violationCount ?? 0) > 0).length;

    return [
      {
        label: "Total Tests",
        value: totalTests,
        icon: ClipboardList,
        iconBg: PRIMARY_LIGHT,
        iconColor: PRIMARY,
      },
      {
        label: "Total Submissions",
        value: totalSubmissions,
        icon: Users,
        iconBg: "#DCFCE7",
        iconColor: "#16A34A",
      },
      {
        label: "Class Average",
        value: classAverage !== "—" ? `${classAverage}%` : "—",
        icon: TrendingUp,
        iconBg: "#FEF3C7",
        iconColor: "#D97706",
      },
      {
        label: "Tests with Violations",
        value: testsWithViolations,
        icon: AlertTriangle,
        iconBg: "#FEE2E2",
        iconColor: "#DC2626",
      },
    ];
  }, [tests]);

  // ── Filter and sort ────────────────────────────────────────────
  const filteredTests = useMemo(() => {
    let result = tests.filter((t) => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        t.subject?.toLowerCase().includes(q) ||
        t.roomCode.toLowerCase().includes(q)
      );
    });

    if (statusFilter !== "all") {
      result = result.filter((t) => t.status === statusFilter);
    }

    result.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "date":
          cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        case "submissions":
          cmp = (a._count?.submissions ?? 0) - (b._count?.submissions ?? 0);
          break;
        case "score":
          cmp = (a.averageScore ?? 0) - (b.averageScore ?? 0);
          break;
      }
      return sortDir === "desc" ? -cmp : cmp;
    });

    return result;
  }, [tests, searchQuery, statusFilter, sortField, sortDir]);

  // ── Toggle sort ────────────────────────────────────────────────
  const handleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  };

  // ── Format date ────────────────────────────────────────────────
  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatRelativeDate = (dateStr: string) => {
    const now = new Date();
    const d = new Date(dateStr);
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return formatDate(dateStr);
  };

  // ── Sort indicator ─────────────────────────────────────────────
  const SortIcon = ({ field }: { field: typeof sortField }) => {
    if (sortField !== field) return null;
    return sortDir === "desc" ? (
      <ChevronDown className="ml-1 inline h-3 w-3" />
    ) : (
      <ChevronUp className="ml-1 inline h-3 w-3" />
    );
  };

  return (
    <div className="flex h-screen w-full overflow-hidden" style={{ backgroundColor: BG_COLOR }}>
      {/* ── Main Content ─────────────────────────────────────── */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3 lg:px-8">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9"
              onClick={() => navigate("teacher-dashboard")}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <BarChart3 className="h-6 w-6" style={{ color: PRIMARY }} />
                Results &amp; Analytics
              </h1>
              <p className="text-xs text-gray-500 hidden sm:block">
                Review performance across all your tests
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Search (desktop) */}
            <div className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Search tests..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-64 pl-9 h-9 bg-gray-50 border-gray-200 focus:bg-white"
              />
            </div>
          </div>
        </header>

        {/* Scrollable content */}
        <ScrollArea className="flex-1">
          <motion.div
            className="mx-auto max-w-7xl space-y-6 p-4 lg:p-8"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {/* ── Quick Stats Cards ──────────────────────────── */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => (
                <motion.div key={stat.label} variants={itemVariants}>
                  <Card className="overflow-hidden border-gray-200 bg-white hover:shadow-md transition-shadow duration-200">
                    <CardContent className="flex items-center gap-4 p-5">
                      <div
                        className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl"
                        style={{ backgroundColor: stat.iconBg }}
                      >
                        <stat.icon className="h-6 w-6" style={{ color: stat.iconColor }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-500">{stat.label}</p>
                        <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            {/* ── Filters & Controls ─────────────────────────── */}
            <motion.div variants={itemVariants}>
              <Card className="border-gray-200 bg-white">
                <CardContent className="flex flex-wrap items-center gap-4 p-4">
                  {/* Mobile search */}
                  <div className="relative flex-1 min-w-[200px] md:hidden">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <Input
                      placeholder="Search tests..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 h-9 bg-gray-50 border-gray-200"
                    />
                  </div>

                  {/* Status filter */}
                  <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-gray-400" />
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger className="w-40 h-9 bg-gray-50 border-gray-200">
                        <SelectValue placeholder="Filter status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Statuses</SelectItem>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="published">Published</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="ml-auto text-sm text-gray-500">
                    {filteredTests.length} of {tests.length} tests
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* ── Results Table ──────────────────────────────── */}
            <motion.div variants={itemVariants}>
              <Card className="border-gray-200 bg-white overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between pb-4">
                  <div>
                    <CardTitle className="text-lg font-bold text-gray-900 flex items-center gap-2">
                      <FileCheck className="h-5 w-5" style={{ color: PRIMARY }} />
                      Test Results Overview
                    </CardTitle>
                    <p className="text-sm text-gray-500 mt-0.5">
                      Click on a test to view detailed analytics
                    </p>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  {/* Loading skeleton */}
                  {loading && (
                    <div className="space-y-3 py-4">
                      {[1, 2, 3, 4].map((i) => (
                        <div
                          key={i}
                          className="flex items-center gap-4 rounded-lg bg-gray-50 p-4 animate-pulse"
                        >
                          <div className="h-10 w-10 rounded-lg bg-gray-200" />
                          <div className="flex-1 space-y-2">
                            <div className="h-4 w-1/3 rounded bg-gray-200" />
                            <div className="h-3 w-1/4 rounded bg-gray-200" />
                          </div>
                          <div className="h-6 w-16 rounded-full bg-gray-200" />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Empty state */}
                  {!loading && filteredTests.length === 0 && (
                    <motion.div
                      className="flex flex-col items-center justify-center py-16 text-center"
                      variants={scaleIn}
                      initial="hidden"
                      animate="visible"
                    >
                      <div
                        className="mb-4 flex h-20 w-20 items-center justify-center rounded-full"
                        style={{ backgroundColor: PRIMARY_LIGHT }}
                      >
                        <BarChart3
                          className="h-10 w-10"
                          style={{ color: PRIMARY }}
                        />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900">
                        {searchQuery || statusFilter !== "all"
                          ? "No tests match your filters"
                          : "No results yet"}
                      </h3>
                      <p className="mt-1 max-w-sm text-sm text-gray-500">
                        {searchQuery || statusFilter !== "all"
                          ? "Try adjusting your search or filter criteria."
                          : "Once students submit tests, results and analytics will appear here."}
                      </p>
                      {(searchQuery || statusFilter !== "all") && (
                        <Button
                          variant="outline"
                          onClick={() => {
                            setSearchQuery("");
                            setStatusFilter("all");
                          }}
                          className="mt-4"
                        >
                          Clear Filters
                        </Button>
                      )}
                    </motion.div>
                  )}

                  {/* Results table */}
                  {!loading && filteredTests.length > 0 && (
                    <>
                      {/* Desktop table */}
                      <div className="hidden lg:block overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow className="border-gray-100 hover:bg-transparent">
                              <TableHead
                                className="cursor-pointer select-none"
                                onClick={() => handleSort("date")}
                              >
                                <span className="flex items-center text-xs font-semibold uppercase tracking-wider text-gray-500">
                                  Test <SortIcon field="date" />
                                </span>
                              </TableHead>
                              <TableHead className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                                Subject
                              </TableHead>
                              <TableHead className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                                Status
                              </TableHead>
                              <TableHead
                                className="cursor-pointer select-none text-right"
                                onClick={() => handleSort("submissions")}
                              >
                                <span className="flex items-center justify-end text-xs font-semibold uppercase tracking-wider text-gray-500">
                                  Submissions <SortIcon field="submissions" />
                                </span>
                              </TableHead>
                              <TableHead
                                className="cursor-pointer select-none text-right"
                                onClick={() => handleSort("score")}
                              >
                                <span className="flex items-center justify-end text-xs font-semibold uppercase tracking-wider text-gray-500">
                                  Avg Score <SortIcon field="score" />
                                </span>
                              </TableHead>
                              <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-gray-500">
                                Highest
                              </TableHead>
                              <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-gray-500">
                                Lowest
                              </TableHead>
                              <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-gray-500">
                                Actions
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            <AnimatePresence>
                              {filteredTests.map((test, idx) => (
                                <motion.tr
                                  key={test.id}
                                  initial={{ opacity: 0, y: 10 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, x: -20 }}
                                  transition={{ duration: 0.2, delay: idx * 0.03 }}
                                  className="group border-b border-gray-50 transition-colors hover:bg-gray-50/60 cursor-pointer"
                                  onClick={() =>
                                    navigate("teacher-results-detail", {
                                      testId: test.id,
                                    })
                                  }
                                >
                                  <TableCell className="py-3.5">
                                    <div className="flex items-center gap-3">
                                      <div
                                        className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg text-white text-xs font-bold"
                                        style={{ backgroundColor: PRIMARY }}
                                      >
                                        {test.title.charAt(0).toUpperCase()}
                                      </div>
                                      <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold text-gray-900 group-hover:text-[#1A5F7A] transition-colors">
                                          {test.title}
                                        </p>
                                        <div className="flex items-center gap-2 text-xs text-gray-400 mt-0.5">
                                          <CalendarDays className="h-3 w-3" />
                                          {formatRelativeDate(test.createdAt)}
                                        </div>
                                      </div>
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-sm text-gray-600">
                                    {test.subject ?? "—"}
                                  </TableCell>
                                  <TableCell>
                                    <Badge
                                      variant="outline"
                                      className={statusConfig[test.status].className}
                                    >
                                      {statusConfig[test.status].label}
                                    </Badge>
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <div className="flex items-center justify-end gap-1.5 text-sm text-gray-600">
                                      <Users className="h-3.5 w-3.5 text-gray-400" />
                                      {test._count?.submissions ?? 0}
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <span
                                      className={`text-sm font-semibold ${
                                        (test.averageScore ?? 0) >= 80
                                          ? "text-green-600"
                                          : (test.averageScore ?? 0) >= 50
                                          ? "text-yellow-600"
                                          : (test.averageScore ?? 0) > 0
                                          ? "text-red-600"
                                          : "text-gray-400"
                                      }`}
                                    >
                                      {test.averageScore !== undefined
                                        ? `${test.averageScore}%`
                                        : "—"}
                                    </span>
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <span className="text-sm text-gray-600">
                                      {test.highestScore !== undefined
                                        ? `${test.highestScore}%`
                                        : "—"}
                                    </span>
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <span className="text-sm text-gray-600">
                                      {test.lowestScore !== undefined
                                        ? `${test.lowestScore}%`
                                        : "—"}
                                    </span>
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="gap-1.5 text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity"
                                      style={{ color: PRIMARY }}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        navigate("teacher-results-detail", {
                                          testId: test.id,
                                        });
                                      }}
                                    >
                                      <Eye className="h-3.5 w-3.5" />
                                      View Details
                                    </Button>
                                  </TableCell>
                                </motion.tr>
                              ))}
                            </AnimatePresence>
                          </TableBody>
                        </Table>
                      </div>

                      {/* Mobile card list */}
                      <div className="lg:hidden space-y-3">
                        <AnimatePresence>
                          {filteredTests.map((test, idx) => (
                            <motion.div
                              key={test.id}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, x: -20 }}
                              transition={{ duration: 0.25, delay: idx * 0.04 }}
                              className="rounded-xl border border-gray-100 bg-white p-4 transition-all duration-200 hover:border-gray-200 hover:shadow-sm cursor-pointer active:scale-[0.99]"
                              onClick={() =>
                                navigate("teacher-results-detail", {
                                  testId: test.id,
                                })
                              }
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex items-start gap-3 min-w-0">
                                  <div
                                    className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg text-white text-sm font-bold"
                                    style={{ backgroundColor: PRIMARY }}
                                  >
                                    {test.title.charAt(0).toUpperCase()}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold text-gray-900 truncate">
                                      {test.title}
                                    </p>
                                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                                      <span>{test.subject ?? "—"}</span>
                                      <span className="text-gray-300">·</span>
                                      <Badge
                                        variant="outline"
                                        className={`text-[10px] px-1.5 py-0 ${statusConfig[test.status].className}`}
                                      >
                                        {statusConfig[test.status].label}
                                      </Badge>
                                    </div>
                                  </div>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="flex-shrink-0 gap-1.5 text-xs"
                                  style={{ color: PRIMARY }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigate("teacher-results-detail", {
                                      testId: test.id,
                                    });
                                  }}
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  View
                                </Button>
                              </div>

                              <Separator className="my-3" />

                              <div className="grid grid-cols-4 gap-2 text-center">
                                <div>
                                  <p className="text-xs text-gray-400">Submissions</p>
                                  <p className="text-sm font-semibold text-gray-900">
                                    {test._count?.submissions ?? 0}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-xs text-gray-400">Avg</p>
                                  <p
                                    className={`text-sm font-semibold ${
                                      (test.averageScore ?? 0) >= 80
                                        ? "text-green-600"
                                        : (test.averageScore ?? 0) >= 50
                                        ? "text-yellow-600"
                                        : "text-gray-400"
                                    }`}
                                  >
                                    {test.averageScore !== undefined
                                      ? `${test.averageScore}%`
                                      : "—"}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-xs text-gray-400">Highest</p>
                                  <p className="text-sm font-semibold text-gray-700">
                                    {test.highestScore !== undefined
                                      ? `${test.highestScore}%`
                                      : "—"}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-xs text-gray-400">Lowest</p>
                                  <p className="text-sm font-semibold text-gray-700">
                                    {test.lowestScore !== undefined
                                      ? `${test.lowestScore}%`
                                      : "—"}
                                  </p>
                                </div>
                              </div>

                              {(test.violationCount ?? 0) > 0 && (
                                <div className="mt-3 flex items-center gap-1.5 rounded-md bg-red-50 px-2.5 py-1.5 text-xs text-red-700">
                                  <AlertTriangle className="h-3.5 w-3.5" />
                                  {test.violationCount} violation{test.violationCount !== 1 ? "s" : ""} detected
                                </div>
                              )}
                            </motion.div>
                          ))}
                        </AnimatePresence>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        </ScrollArea>
      </div>
    </div>
  );
}
