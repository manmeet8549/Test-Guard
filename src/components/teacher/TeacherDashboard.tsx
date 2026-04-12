"use client";

import { useState, useEffect, useCallback } from "react";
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
import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import {
  Shield,
  ClipboardList,
  PlayCircle,
  FileCheck,
  TrendingUp,
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  LogOut,
  Settings,
  BarChart3,
  Clock,
  Users,
  Menu,
  X,
  ChevronUp,
  ChevronDown,
  FileText,
  Activity,
  MonitorUp,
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

// ─── Mock activities ─────────────────────────────────────────────
interface Activity {
  id: string;
  message: string;
  time: string;
  icon: React.ElementType;
  color: string;
}

const mockActivities: Activity[] = [
  {
    id: "1",
    message: "New submission from John D. on Physics Quiz",
    time: "2 min ago",
    icon: FileCheck,
    color: "#1A5F7A",
  },
  {
    id: "2",
    message: "Test 'Chemistry Midterm' was started",
    time: "15 min ago",
    icon: PlayCircle,
    color: "#16A34A",
  },
  {
    id: "3",
    message: "Sarah M. scored 92% on Biology Final",
    time: "1 hour ago",
    icon: TrendingUp,
    color: "#D97706",
  },
  {
    id: "4",
    message: "Tab-switch violation flagged for Alex K.",
    time: "2 hours ago",
    icon: Activity,
    color: "#DC2626",
  },
  {
    id: "5",
    message: "New test 'English Literature' was published",
    time: "3 hours ago",
    icon: FileText,
    color: "#7C3AED",
  },
  {
    id: "6",
    message: "12 students joined Mathematics Quiz",
    time: "5 hours ago",
    icon: Users,
    color: "#1A5F7A",
  },
];

// ─── Sidebar nav items ───────────────────────────────────────────
const navItems = [
  { label: "Dashboard", view: "teacher-dashboard" as const, icon: BarChart3 },
  { label: "Create Test", view: "teacher-create-test" as const, icon: Plus },
  { label: "Live Monitor", view: "teacher-monitoring" as const, icon: MonitorUp },
  { label: "Results", view: "teacher-results" as const, icon: FileCheck },
  { label: "Settings", view: "settings" as const, icon: Settings },
];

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
    transition: { duration: 0.4, ease: "easeOut" },
  },
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.3, ease: "easeOut" },
  },
};

// ─── Stat card data ──────────────────────────────────────────────
interface StatCard {
  label: string;
  value: string | number;
  change: number;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
}

// ─── Main component ──────────────────────────────────────────────
export default function TeacherDashboard() {
  const { user, navigate, setUser, currentView } = useAppStore();
  const [tests, setTests] = useState<Test[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activityIndex, setActivityIndex] = useState(0);

  // ── Fetch tests ───────────────────────────────────────────────
  const fetchTests = useCallback(async () => {
    if (!user) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/tests?teacherId=${user.id}`);
      if (!res.ok) throw new Error("Failed to fetch tests");
      const data = await res.json();
      setTests(Array.isArray(data) ? data : data.tests ?? []);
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

  // ── Auto-rotate activity highlight ────────────────────────────
  useEffect(() => {
    const interval = setInterval(() => {
      setActivityIndex((prev) => (prev + 1) % mockActivities.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // ── Start test ────────────────────────────────────────────────
  const handleStartTest = async (testId: string) => {
    try {
      const res = await fetch("/api/tests/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: testId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to start test");
      }
      toast.success("Test started successfully!");
      fetchTests();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to start test";
      console.error(err);
      toast.error(message);
    }
  };

  // ── Delete test ───────────────────────────────────────────────
  const handleDeleteTest = async (testId: string) => {
    try {
      const res = await fetch(`/api/tests/${testId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete test");
      toast.success("Test deleted");
      fetchTests();
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete test");
    }
  };

  // ── Logout ────────────────────────────────────────────────────
  const handleLogout = () => {
    setUser(null);
    navigate("landing");
    toast.success("Logged out successfully");
  };

  // ── Derived stats ─────────────────────────────────────────────
  const stats: StatCard[] = [
    {
      label: "Total Tests",
      value: tests.length,
      change: tests.length > 0 ? 12 : 0,
      icon: ClipboardList,
      iconBg: "#E8F4F8",
      iconColor: PRIMARY,
    },
    {
      label: "Active Tests",
      value: tests.filter((t) => t.status === "active").length,
      change: tests.filter((t) => t.status === "active").length > 0 ? 8 : -5,
      icon: PlayCircle,
      iconBg: "#DCFCE7",
      iconColor: "#16A34A",
    },
    {
      label: "Total Submissions",
      value: tests.reduce((acc, t) => acc + (t._count?.submissions ?? 0), 0),
      change: 24,
      icon: FileCheck,
      iconBg: "#FEF3C7",
      iconColor: "#D97706",
    },
    {
      label: "Average Score",
      value: "78.5%",
      change: 3.2,
      icon: TrendingUp,
      iconBg: "#EDE9FE",
      iconColor: "#7C3AED",
    },
  ];

  // ── Filter tests ──────────────────────────────────────────────
  const filteredTests = tests.filter((t) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.title.toLowerCase().includes(q) ||
      t.subject?.toLowerCase().includes(q) ||
      t.roomCode.toLowerCase().includes(q)
    );
  });

  // ── Format date ───────────────────────────────────────────────
  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  // ── Get user initials ─────────────────────────────────────────
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  // ── Sidebar content (shared between desktop and mobile) ───────
  const SidebarContent = ({ onNavigate }: { onNavigate?: () => void }) => (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5">
        <div
          className="flex h-9 w-9 items-center justify-center rounded-lg"
          style={{ backgroundColor: PRIMARY }}
        >
          <Shield className="h-5 w-5 text-white" />
        </div>
        <span className="text-lg font-bold tracking-tight" style={{ color: PRIMARY }}>
          TestGuard
        </span>
      </div>

      <Separator />

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map((item) => {
          const isActive = item.view === "teacher-dashboard" || (item.view === "teacher-monitoring" && currentView === "teacher-monitoring");
          return (
            <button
              key={item.view}
              onClick={() => {
                navigate(item.view);
                onNavigate?.();
              }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200"
              style={{
                backgroundColor: isActive ? PRIMARY_LIGHT : "transparent",
                color: isActive ? PRIMARY : "#64748B",
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  (e.currentTarget as HTMLElement).style.backgroundColor = "#F1F5F9";
                  (e.currentTarget as HTMLElement).style.color = PRIMARY;
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  (e.currentTarget as HTMLElement).style.backgroundColor = "transparent";
                  (e.currentTarget as HTMLElement).style.color = "#64748B";
                }
              }}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </button>
          );
        })}
      </nav>

      <Separator />

      {/* User info */}
      <div className="px-4 py-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-9 w-9">
            <AvatarFallback
              className="text-xs font-semibold text-white"
              style={{ backgroundColor: PRIMARY }}
            >
              {user ? getInitials(user.name) : "TG"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="truncate text-sm font-medium text-gray-900">
              {user?.name ?? "Teacher"}
            </p>
            <p className="truncate text-xs text-gray-500">
              {user?.email ?? "teacher@testguard.com"}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500"
            title="Logout"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden" style={{ backgroundColor: BG_COLOR }}>
      {/* ── Desktop Sidebar ────────────────────────────────── */}
      <aside
        className="hidden lg:flex w-64 flex-shrink-0 flex-col border-r border-gray-200 bg-white"
      >
        <SidebarContent />
      </aside>

      {/* ── Mobile Sidebar Sheet ───────────────────────────── */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Navigation</SheetTitle>
          </SheetHeader>
          <SidebarContent onNavigate={() => setSidebarOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* ── Main Content ───────────────────────────────────── */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3 lg:px-8">
          <div className="flex items-center gap-4">
            {/* Mobile menu button */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>

            <div>
              <h1 className="text-xl font-bold text-gray-900">Dashboard</h1>
              <p className="text-xs text-gray-500 hidden sm:block">
                Welcome back, {user?.name?.split(" ")[0] ?? "Teacher"}!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Search tests..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-64 pl-9 h-9 bg-gray-50 border-gray-200 focus:bg-white"
              />
            </div>

            {/* User dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="relative h-9 w-9 rounded-full p-0"
                >
                  <Avatar className="h-9 w-9">
                    <AvatarFallback
                      className="text-xs font-semibold text-white"
                      style={{ backgroundColor: PRIMARY }}
                    >
                      {user ? getInitials(user.name) : "TG"}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-2 py-1.5">
                  <p className="text-sm font-medium">{user?.name ?? "Teacher"}</p>
                  <p className="text-xs text-gray-500">
                    {user?.email ?? "teacher@testguard.com"}
                  </p>
                </div>
                <Separator className="my-1" />
                <DropdownMenuItem onClick={() => navigate("settings")}>
                  <Settings className="mr-2 h-4 w-4" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleLogout} className="text-red-600 focus:text-red-600">
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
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
            {/* ── Quick Stats Cards ────────────────────────── */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat, idx) => (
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
                      <div
                        className={`flex items-center gap-0.5 rounded-full px-2 py-1 text-xs font-medium ${
                          stat.change >= 0
                            ? "bg-green-50 text-green-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {stat.change >= 0 ? (
                          <ChevronUp className="h-3 w-3" />
                        ) : (
                          <ChevronDown className="h-3 w-3" />
                        )}
                        {Math.abs(stat.change)}
                        {stat.label === "Average Score" ? "%" : "%"}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            {/* ── Content Grid: Tests Table + Activity Feed ── */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
              {/* Recent Tests Table */}
              <motion.div className="xl:col-span-2" variants={itemVariants}>
                <Card className="border-gray-200 bg-white overflow-hidden">
                  <CardHeader className="flex flex-row items-center justify-between pb-4">
                    <div>
                      <CardTitle className="text-lg font-bold text-gray-900">
                        Recent Tests
                      </CardTitle>
                      <p className="text-sm text-gray-500 mt-0.5">
                        Manage and monitor your tests
                      </p>
                    </div>
                    <Button
                      onClick={() => navigate("teacher-create-test")}
                      className="gap-2 text-white shadow-sm"
                      style={{ backgroundColor: PRIMARY }}
                      onMouseEnter={(e) => {
                        (e.currentTarget as HTMLElement).style.backgroundColor = "#154D63";
                      }}
                      onMouseLeave={(e) => {
                        (e.currentTarget as HTMLElement).style.backgroundColor = PRIMARY;
                      }}
                    >
                      <Plus className="h-4 w-4" />
                      Create New Test
                    </Button>
                  </CardHeader>
                  <CardContent className="pt-0">
                    {/* Mobile search */}
                    <div className="mb-4 md:hidden">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <Input
                          placeholder="Search tests..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="pl-9 h-9 bg-gray-50 border-gray-200"
                        />
                      </div>
                    </div>

                    {/* Loading skeleton */}
                    {loading && (
                      <div className="space-y-3 py-4">
                        {[1, 2, 3].map((i) => (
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
                          <ClipboardList
                            className="h-10 w-10"
                            style={{ color: PRIMARY }}
                          />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          No tests yet
                        </h3>
                        <p className="mt-1 max-w-sm text-sm text-gray-500">
                          {searchQuery
                            ? "No tests match your search. Try a different query."
                            : "Create your first test to get started with TestGuard."}
                        </p>
                        {!searchQuery && (
                          <Button
                            onClick={() => navigate("teacher-create-test")}
                            className="mt-4 gap-2 text-white"
                            style={{ backgroundColor: PRIMARY }}
                            onMouseEnter={(e) => {
                              (e.currentTarget as HTMLElement).style.backgroundColor = "#154D63";
                            }}
                            onMouseLeave={(e) => {
                              (e.currentTarget as HTMLElement).style.backgroundColor = PRIMARY;
                            }}
                          >
                            <Plus className="h-4 w-4" />
                            Create Your First Test
                          </Button>
                        )}
                      </motion.div>
                    )}

                    {/* Tests list */}
                    {!loading && filteredTests.length > 0 && (
                      <div className="space-y-2">
                        {/* Table header (desktop) */}
                        <div className="hidden lg:grid lg:grid-cols-[1fr_120px_100px_80px_130px_40px] gap-3 px-4 pb-2 text-xs font-medium uppercase tracking-wider text-gray-500">
                          <span>Test</span>
                          <span>Subject</span>
                          <span>Room Code</span>
                          <span>Status</span>
                          <span>Submissions</span>
                          <span></span>
                        </div>

                        <AnimatePresence mode="popLayout">
                          {filteredTests.map((test, idx) => (
                            <motion.div
                              key={test.id}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, x: -20 }}
                              transition={{ duration: 0.25, delay: idx * 0.04 }}
                              className="group relative rounded-lg border border-gray-100 bg-white p-4 transition-all duration-200 hover:border-gray-200 hover:shadow-sm"
                            >
                              {/* Desktop layout */}
                              <div className="hidden lg:grid lg:grid-cols-[1fr_120px_100px_80px_130px_40px] lg:items-center gap-3">
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-gray-900">
                                    {test.title}
                                  </p>
                                  <p className="truncate text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                                    <Clock className="h-3 w-3" />
                                    {test.duration} min
                                    <span className="mx-1">·</span>
                                    {test.questions?.length ?? 0} questions
                                  </p>
                                </div>
                                <p className="text-sm text-gray-600 truncate">
                                  {test.subject ?? "—"}
                                </p>
                                <p className="text-sm font-mono font-medium" style={{ color: PRIMARY }}>
                                  {test.roomCode}
                                </p>
                                <Badge
                                  variant="outline"
                                  className={statusConfig[test.status].className}
                                >
                                  {statusConfig[test.status].label}
                                </Badge>
                                <div className="flex items-center gap-1.5 text-sm text-gray-600">
                                  <Users className="h-3.5 w-3.5" />
                                  {test._count?.submissions ?? 0}
                                </div>
                                <div className="flex items-center gap-1">
                                  {test.status === "active" && (
                                    <Button
                                      size="sm"
                                      className="h-7 gap-1 text-[11px] text-white"
                                      style={{ backgroundColor: "#16A34A" }}
                                      onClick={() =>
                                        navigate("teacher-monitoring", {
                                          testId: test.id,
                                        })
                                      }
                                    >
                                      <MonitorUp className="h-3 w-3" />
                                      Monitor
                                    </Button>
                                  )}
                                  <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem
                                      onClick={() =>
                                        navigate("teacher-results-detail", {
                                          testId: test.id,
                                        })
                                      }
                                    >
                                      <Eye className="mr-2 h-4 w-4" />
                                      View Results
                                    </DropdownMenuItem>
                                    {(test.status === "draft" || test.status === "published") && (
                                      <DropdownMenuItem
                                        onClick={() => handleStartTest(test.id)}
                                      >
                                        <PlayCircle className="mr-2 h-4 w-4" />
                                        Start Test
                                      </DropdownMenuItem>
                                    )}
                                    {test.status === "active" && (
                                      <DropdownMenuItem
                                        onClick={() =>
                                          navigate("teacher-monitoring", {
                                            testId: test.id,
                                          })
                                        }
                                        style={{ color: PRIMARY }}
                                      >
                                        <MonitorUp className="mr-2 h-4 w-4" />
                                        Monitor Live
                                      </DropdownMenuItem>
                                    )}
                                    <DropdownMenuItem
                                      onClick={() =>
                                        navigate("teacher-edit-test", {
                                          testId: test.id,
                                        })
                                      }
                                    >
                                      <Edit className="mr-2 h-4 w-4" />
                                      Edit
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => handleDeleteTest(test.id)}
                                      className="text-red-600 focus:text-red-600"
                                    >
                                      <Trash2 className="mr-2 h-4 w-4" />
                                      Delete
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                                </div>
                              </div>

                              {/* Mobile layout */}
                              <div className="flex flex-col gap-3 lg:hidden">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold text-gray-900 truncate">
                                      {test.title}
                                    </p>
                                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                                      <span className="flex items-center gap-1">
                                        <Clock className="h-3 w-3" />
                                        {test.duration}m
                                      </span>
                                      <span>{test.subject ?? "—"}</span>
                                      <span
                                        className="font-mono font-medium"
                                        style={{ color: PRIMARY }}
                                      >
                                        {test.roomCode}
                                      </span>
                                    </div>
                                  </div>
                                  <Badge
                                    variant="outline"
                                    className={statusConfig[test.status].className}
                                  >
                                    {statusConfig[test.status].label}
                                  </Badge>
                                </div>

                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-1.5 text-xs text-gray-500">
                                    <Users className="h-3.5 w-3.5" />
                                    {test._count?.submissions ?? 0} submissions
                                    <span className="mx-1">·</span>
                                    {formatDate(test.createdAt)}
                                  </div>
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button variant="ghost" size="icon" className="h-7 w-7">
                                        <MoreVertical className="h-4 w-4" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      <DropdownMenuItem
                                        onClick={() =>
                                          navigate("teacher-results-detail", {
                                            testId: test.id,
                                          })
                                        }
                                      >
                                        <Eye className="mr-2 h-4 w-4" />
                                        View Results
                                      </DropdownMenuItem>
                                      {(test.status === "draft" || test.status === "published") && (
                                        <DropdownMenuItem
                                          onClick={() => handleStartTest(test.id)}
                                        >
                                          <PlayCircle className="mr-2 h-4 w-4" />
                                          Start Test
                                        </DropdownMenuItem>
                                      )}
                                      <DropdownMenuItem
                                        onClick={() =>
                                          navigate("teacher-edit-test", {
                                            testId: test.id,
                                          })
                                        }
                                      >
                                        <Edit className="mr-2 h-4 w-4" />
                                        Edit
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        onClick={() => handleDeleteTest(test.id)}
                                        className="text-red-600 focus:text-red-600"
                                      >
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        Delete
                                      </DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </div>
                              </div>
                            </motion.div>
                          ))}
                        </AnimatePresence>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>

              {/* ── Recent Activity Feed ───────────────────── */}
              <motion.div variants={itemVariants}>
                <Card className="border-gray-200 bg-white overflow-hidden h-fit">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-bold text-gray-900">
                      Recent Activity
                    </CardTitle>
                    <p className="text-sm text-gray-500 mt-0.5">
                      Latest updates from your tests
                    </p>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-1">
                      {mockActivities.map((activity, idx) => {
                        const Icon = activity.icon;
                        return (
                          <motion.div
                            key={activity.id}
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.3, delay: 0.5 + idx * 0.06 }}
                            className={`flex items-start gap-3 rounded-lg p-3 transition-colors duration-200 ${
                              idx === activityIndex
                                ? "ring-1"
                                : ""
                            }`}
                            style={{
                              backgroundColor:
                                idx === activityIndex ? "#F8FAFC" : "transparent",
                              ringColor:
                                idx === activityIndex ? activity.color : undefined,
                            }}
                          >
                            <div
                              className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg"
                              style={{
                                backgroundColor: `${activity.color}15`,
                              }}
                            >
                              <Icon
                                className="h-4 w-4"
                                style={{ color: activity.color }}
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm text-gray-700 leading-snug">
                                {activity.message}
                              </p>
                              <p className="mt-0.5 text-xs text-gray-400">
                                {activity.time}
                              </p>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </motion.div>
        </ScrollArea>
      </div>
    </div>
  );
}
