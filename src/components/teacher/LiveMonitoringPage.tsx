"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import type { StudentStatus, Violation, ChatMessage } from "@/lib/types";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import {
  ArrowLeft,
  Search,
  Video,
  Flag,
  MessageSquare,
  Send,
  AlertTriangle,
  Monitor,
  MonitorUp,
  Phone,
  Users,
  Filter,
  Eye,
  Radio,
  X,
  MoreVertical,
  Shield,
  Clock,
  Bell,
  Camera,
  CheckCircle2,
  AlertOctagon,
  ChevronRight,
  Maximize2,
  Minimize2,
  WifiOff,
} from "lucide-react";

// ─── Color constants ─────────────────────────────────────────────
const PRIMARY = "#1A5F7A";
const PRIMARY_DARK = "#0F3D50";
const PRIMARY_LIGHT = "#E8F4F8";
const BG_COLOR = "#F5F7FA";

// ─── Animation variants ──────────────────────────────────────────
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: "easeOut" },
  },
};

const slideInLeft = {
  hidden: { opacity: 0, x: -20 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.3, ease: "easeOut" },
  },
};

const slideInRight = {
  hidden: { opacity: 0, x: 20 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.3, ease: "easeOut" },
  },
};

const fadeInUp = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.25 },
  },
};

// ─── Status config ───────────────────────────────────────────────
type StatusType = StudentStatus["status"];

const statusConfig: Record<
  StatusType,
  { label: string; dotColor: string; bg: string; text: string; border: string }
> = {
  online: {
    label: "Online",
    dotColor: "#16A34A",
    bg: "bg-green-50",
    text: "text-green-700",
    border: "border-green-200",
  },
  away: {
    label: "Away",
    dotColor: "#D97706",
    bg: "bg-yellow-50",
    text: "text-yellow-700",
    border: "border-yellow-200",
  },
  flagged: {
    label: "Flagged",
    dotColor: "#DC2626",
    bg: "bg-red-50",
    text: "text-red-700",
    border: "border-red-200",
  },
  submitted: {
    label: "Submitted",
    dotColor: "#9CA3AF",
    bg: "bg-gray-50",
    text: "text-gray-500",
    border: "border-gray-200",
  },
};

// ─── Violation severity colors ───────────────────────────────────
const violationSeverityConfig: Record<string, { color: string; bg: string; label: string }> = {
  tab_switch: { color: "#DC2626", bg: "#FEE2E2", label: "Tab Switch" },
  face_detection: { color: "#EA580C", bg: "#FFEDD5", label: "Face Detection" },
  multiple_faces: { color: "#EA580C", bg: "#FFEDD5", label: "Multiple Faces" },
  screen_share_stopped: { color: "#D97706", bg: "#FEF3C7", label: "Screen Share Stopped" },
  idle_timeout: { color: "#D97706", bg: "#FEF3C7", label: "Idle Timeout" },
  copy_paste: { color: "#D97706", bg: "#FEF3C7", label: "Copy/Paste" },
  other: { color: "#6B7280", bg: "#F3F4F6", label: "Other" },
};

// ─── Avatar color palette ────────────────────────────────────────
const avatarColors = [
  "#1A5F7A", "#7C3AED", "#DC2626", "#D97706", "#16A34A",
  "#2563EB", "#DB2777", "#0891B2", "#4F46E5", "#EA580C",
];

const getAvatarColor = (name: string) => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return avatarColors[Math.abs(hash) % avatarColors.length];
};

const getInitials = (name: string) =>
  name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

// ─── Mock data ───────────────────────────────────────────────────
const mockStudents: StudentStatus[] = [
  {
    id: "s1",
    name: "Alice Johnson",
    email: "alice.j@university.edu",
    status: "online",
    currentQuestion: 5,
    totalQuestions: 10,
    violations: 0,
    joinedAt: new Date(Date.now() - 1800000).toISOString(),
    timeRemaining: 2400,
  },
  {
    id: "s2",
    name: "Bob Martinez",
    email: "bob.m@university.edu",
    status: "online",
    currentQuestion: 3,
    totalQuestions: 10,
    violations: 1,
    joinedAt: new Date(Date.now() - 2400000).toISOString(),
    timeRemaining: 2700,
  },
  {
    id: "s3",
    name: "Charlie Kim",
    email: "charlie.k@university.edu",
    status: "flagged",
    currentQuestion: 7,
    totalQuestions: 10,
    violations: 3,
    joinedAt: new Date(Date.now() - 1500000).toISOString(),
    timeRemaining: 1800,
  },
  {
    id: "s4",
    name: "Diana Patel",
    email: "diana.p@university.edu",
    status: "online",
    currentQuestion: 8,
    totalQuestions: 10,
    violations: 0,
    joinedAt: new Date(Date.now() - 2000000).toISOString(),
    timeRemaining: 1200,
  },
  {
    id: "s5",
    name: "Ethan Wright",
    email: "ethan.w@university.edu",
    status: "submitted",
    currentQuestion: 10,
    totalQuestions: 10,
    violations: 1,
    joinedAt: new Date(Date.now() - 3000000).toISOString(),
    timeRemaining: 0,
  },
  {
    id: "s6",
    name: "Fiona Chen",
    email: "fiona.c@university.edu",
    status: "online",
    currentQuestion: 2,
    totalQuestions: 10,
    violations: 0,
    joinedAt: new Date(Date.now() - 600000).toISOString(),
    timeRemaining: 3300,
  },
  {
    id: "s7",
    name: "George Lee",
    email: "george.l@university.edu",
    status: "flagged",
    currentQuestion: 4,
    totalQuestions: 10,
    violations: 5,
    joinedAt: new Date(Date.now() - 2700000).toISOString(),
    timeRemaining: 1500,
  },
  {
    id: "s8",
    name: "Hannah Brooks",
    email: "hannah.b@university.edu",
    status: "submitted",
    currentQuestion: 10,
    totalQuestions: 10,
    violations: 0,
    joinedAt: new Date(Date.now() - 3200000).toISOString(),
    timeRemaining: 0,
  },
];

const mockViolations: Violation[] = [
  {
    id: "v1",
    type: "tab_switch",
    description: "Student switched to another tab (3 times)",
    timestamp: new Date(Date.now() - 120000).toISOString(),
    testId: "mock-test-1",
    studentId: "s3",
    student: { id: "s3", name: "Charlie Kim", email: "charlie.k@university.edu", role: "student", createdAt: "" },
  },
  {
    id: "v2",
    type: "face_detection",
    description: "No face detected for more than 10 seconds",
    timestamp: new Date(Date.now() - 300000).toISOString(),
    testId: "mock-test-1",
    studentId: "s7",
    student: { id: "s7", name: "George Lee", email: "george.l@university.edu", role: "student", createdAt: "" },
  },
  {
    id: "v3",
    type: "tab_switch",
    description: "Student switched to another tab (1 time)",
    timestamp: new Date(Date.now() - 600000).toISOString(),
    testId: "mock-test-1",
    studentId: "s2",
    student: { id: "s2", name: "Bob Martinez", email: "bob.m@university.edu", role: "student", createdAt: "" },
  },
  {
    id: "v4",
    type: "multiple_faces",
    description: "Multiple faces detected in camera frame",
    timestamp: new Date(Date.now() - 480000).toISOString(),
    testId: "mock-test-1",
    studentId: "s7",
    student: { id: "s7", name: "George Lee", email: "george.l@university.edu", role: "student", createdAt: "" },
  },
  {
    id: "v5",
    type: "copy_paste",
    description: "Copy/paste detected from external source",
    timestamp: new Date(Date.now() - 900000).toISOString(),
    testId: "mock-test-1",
    studentId: "s3",
    student: { id: "s3", name: "Charlie Kim", email: "charlie.k@university.edu", role: "student", createdAt: "" },
  },
];

const mockChatMessages: ChatMessage[] = [
  {
    id: "cm1",
    content: "I have a question about question 4.",
    senderId: "s1",
    senderName: "Alice Johnson",
    testId: "mock-test-1",
    isBroadcast: false,
    isRead: true,
    createdAt: new Date(Date.now() - 300000).toISOString(),
  },
  {
    id: "cm2",
    content: "You have 10 more minutes remaining.",
    senderId: "teacher-1",
    senderName: "Teacher",
    testId: "mock-test-1",
    isBroadcast: true,
    isRead: false,
    createdAt: new Date(Date.now() - 180000).toISOString(),
  },
  {
    id: "cm3",
    content: "My screen share disconnected, can I rejoin?",
    senderId: "s7",
    senderName: "George Lee",
    testId: "mock-test-1",
    isBroadcast: false,
    isRead: false,
    createdAt: new Date(Date.now() - 60000).toISOString(),
  },
];

// ─── Live pulse keyframes ────────────────────────────────────────
const pulseKeyframes = `
@keyframes livePulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.5; transform: scale(1.8); }
}
`;

// ─── Main component ──────────────────────────────────────────────
export default function LiveMonitoringPage() {
  const {
    user,
    viewParams,
    navigate,
    goBack,
    studentStatuses,
    setStudentStatuses,
    addOrUpdateStudentStatus,
    updateStudentStatus,
    removeStudentStatus,
    violations,
    addViolation,
    chatMessages,
    addChatMessage,
    clearChatMessages,
  } = useAppStore();

  const testId = viewParams.testId ?? "mock-test-1";
  const teacherId = user?.id ?? "teacher-1";

  // ── Local state ────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState("");
  const [studentFilter, setStudentFilter] = useState<"all" | "online" | "flagged" | "submitted">("all");
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [chatMode, setChatMode] = useState<"individual" | "broadcast">("individual");
  const [chatInput, setChatInput] = useState("");
  const [chatTargetId, setChatTargetId] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(2);
  const [mobilePanel, setMobilePanel] = useState<"students" | "video" | "chat">("video");
  const [flaggedStudents, setFlaggedStudents] = useState<Set<string>>(new Set());
  const [isConnected, setIsConnected] = useState(false);
  const [screenRequests, setScreenRequests] = useState<Set<string>>(new Set());

  // ── Media frame state (live camera + screen) ───────────────────
  // Track which students have sent frames (one-time re-renders only)
  const [activeCameraStudents, setActiveCameraStudents] = useState<Set<string>>(new Set());
  const [activeScreenStudents, setActiveScreenStudents] = useState<Set<string>>(new Set());
  const [cameraStatus, setCameraStatus] = useState<Record<string, boolean>>({});
  const [screenStatus, setScreenStatus] = useState<Record<string, boolean>>({});
  const [showScreenView, setShowScreenView] = useState(false);
  const [screenViewStudent, setScreenViewStudent] = useState<string | null>(null);
  const frameCleanupRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Refs ───────────────────────────────────────────────────────
  const violationFeedRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<unknown>(null);
  // Direct DOM refs for frame images (avoids React re-renders on every frame)
  const cameraImgRefs = useRef<Record<string, HTMLImageElement | null>>({});
  const screenImgRefs = useRef<Record<string, HTMLImageElement | null>>({});
  // Frame data stored in refs (never triggers re-render)
  const cameraFramesRef = useRef<Record<string, string>>({});
  const screenFramesRef = useRef<Record<string, string>>({});

  // ── Determine data source (mock vs real) ───────────────────────
  // When connected to socket, use real data. When not connected, show demo mock data.
  const hasRealData = isConnected;
  const students = hasRealData ? studentStatuses : mockStudents;
  const violationList = hasRealData ? violations : mockViolations;
  const chatList = hasRealData ? chatMessages : mockChatMessages;

  // ── Computed values ────────────────────────────────────────────
  const onlineCount = students.filter(
    (s) => s.status === "online" || s.status === "flagged"
  ).length;

  const filteredStudents = useMemo(() => {
    let result = students;
    if (studentFilter !== "all") {
      result = result.filter((s) => s.status === studentFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q)
      );
    }
    return result;
  }, [students, studentFilter, searchQuery]);

  const selectedStudent = students.find((s) => s.id === selectedStudentId) ?? null;

  const chatTarget = students.find((s) => s.id === chatTargetId) ?? null;

  const filteredChatMessages = useMemo(() => {
    if (chatMode === "broadcast") {
      return chatList.filter((m) => m.isBroadcast);
    }
    if (chatTargetId) {
      return chatList.filter(
        (m) =>
          !m.isBroadcast &&
          ((m.senderId === chatTargetId && m.receiverId === teacherId) ||
            (m.senderId === teacherId && m.receiverId === chatTargetId))
      );
    }
    return [];
  }, [chatList, chatMode, chatTargetId, teacherId]);

  // ── Timer ──────────────────────────────────────────────────────
  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedTime((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  // ── Auto-scroll violation feed ─────────────────────────────────
  useEffect(() => {
    if (violationFeedRef.current) {
      violationFeedRef.current.scrollTop = violationFeedRef.current.scrollHeight;
    }
  }, [violationList.length]);

  // ── Auto-scroll chat ───────────────────────────────────────────
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [filteredChatMessages.length]);

  // ── Socket.io integration ──────────────────────────────────────
  useEffect(() => {
    let mounted = true;

    const initSocket = async () => {
      try {
        // Dynamic import to avoid SSR issues
        let io: (path: string, opts?: Record<string, unknown>) => unknown;
        try {
          const socketIoClient = await import("socket.io-client");
          io = socketIoClient.io;
        } catch {
          // socket.io-client not installed – use mock mode
          console.info("socket.io-client not available; using mock data");
          return;
        }

        const socket = io("/?XTransformPort=3004", {
          transports: ["websocket", "polling"],
        });
        socketRef.current = socket;

        socket.on("connect", () => {
          if (!mounted) return;
          setIsConnected(true);
          socket.emit("teacher-join", { testId, teacherId });
        });

        socket.on("disconnect", () => {
          if (!mounted) return;
          setIsConnected(false);
        });

        socket.on("student-list", (data: StudentStatus[]) => {
          if (!mounted) return;
          setStudentStatuses(data);
        });

        socket.on("student-joined", (data: StudentStatus) => {
          if (!mounted) return;
          addOrUpdateStudentStatus(data);
          toast.success(`${data.name} joined the test`, {
            icon: <CheckCircle2 className="h-4 w-4 text-green-500" />,
          });
        });

        socket.on("student-submitted", (data: { studentId: string; studentName: string }) => {
          if (!mounted) return;
          updateStudentStatus(data.studentId, { status: "submitted" });
          toast.info(`${data.studentName} submitted the test`, {
            icon: <CheckCircle2 className="h-4 w-4 text-blue-500" />,
          });
        });

        socket.on("violation-alert", (data: Violation) => {
          if (!mounted) return;
          addViolation(data);
          toast.warning(`Violation: ${data.description}`, {
            icon: <AlertOctagon className="h-4 w-4 text-red-500" />,
          });
        });

        socket.on("student-left", (data: { studentId: string; studentName: string }) => {
          if (!mounted) return;
          removeStudentStatus(data.studentId);
          toast.info(`${data.studentName} left the test`, {
            icon: <Phone className="h-4 w-4 text-gray-400" />,
          });
        });

        socket.on("chat-message", (data: ChatMessage) => {
          if (!mounted) return;
          addChatMessage(data);
          setUnreadCount((prev) => prev + 1);
        });

        // Media frame events — update DOM directly, no React re-render
        socket.on("media-frame", (data: { studentId: string; type: "camera" | "screen"; data: string; timestamp: number }) => {
          if (!mounted) return;
          if (data.type === "camera") {
            cameraFramesRef.current[data.studentId] = data.data;
            // Update grid img directly
            const img = cameraImgRefs.current[data.studentId];
            if (img) {
              img.src = data.data;
            }
            // Also update screen view overlay PiP img if open
            const pipImg = cameraImgRefs.current[`pip-${data.studentId}`];
            if (pipImg) {
              pipImg.src = data.data;
            }
            // If neither element exists yet, trigger one-time re-render to mount the img
            if (!img && !pipImg) {
              setActiveCameraStudents((prev) => {
                if (prev.has(data.studentId)) return prev;
                const next = new Set(prev);
                next.add(data.studentId);
                return next;
              });
            }
          } else if (data.type === "screen") {
            screenFramesRef.current[data.studentId] = data.data;
            const img = screenImgRefs.current[data.studentId];
            if (img) {
              img.src = data.data;
            } else {
              setActiveScreenStudents((prev) => {
                if (prev.has(data.studentId)) return prev;
                const next = new Set(prev);
                next.add(data.studentId);
                return next;
              });
            }
          }
        });

        socket.on("student-camera-status", (data: { studentId: string; isStreaming: boolean }) => {
          if (!mounted) return;
          setCameraStatus((prev) => ({ ...prev, [data.studentId]: data.isStreaming }));
          if (!data.isStreaming) {
            delete cameraFramesRef.current[data.studentId];
            const img = cameraImgRefs.current[data.studentId];
            if (img) img.src = "";
            setActiveCameraStudents((prev) => {
              const next = new Set(prev);
              next.delete(data.studentId);
              return next;
            });
          }
        });

        socket.on("student-screen-status", (data: { studentId: string; isScreenSharing: boolean }) => {
          if (!mounted) return;
          setScreenStatus((prev) => ({ ...prev, [data.studentId]: data.isScreenSharing }));
          if (!data.isScreenSharing) {
            delete screenFramesRef.current[data.studentId];
            const img = screenImgRefs.current[data.studentId];
            if (img) img.src = "";
            setActiveScreenStudents((prev) => {
              const next = new Set(prev);
              next.delete(data.studentId);
              return next;
            });
          }
        });

        socket.on("connect_error", (err: Error) => {
          console.error("Socket connection error:", err.message);
          setIsConnected(false);
        });
      } catch (err) {
        console.error("Failed to initialize socket:", err);
      }
    };

    initSocket();

    return () => {
      mounted = false;
      if (socketRef.current) {
        const sock = socketRef.current as { disconnect: () => void };
        sock.disconnect();
        socketRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testId, teacherId]);

  // ── Handlers ───────────────────────────────────────────────────
  const handleSelectStudent = (studentId: string) => {
    setSelectedStudentId(studentId === selectedStudentId ? null : studentId);
    setChatTargetId(studentId);
  };

  const handleViewScreen = (studentId: string) => {
    setScreenViewStudent(studentId);
    setShowScreenView(true);
    // Ensure screen img gets frame data if it already exists
    requestAnimationFrame(() => {
      const img = screenImgRefs.current[studentId];
      if (img) {
        const frameData = screenFramesRef.current[studentId];
        if (frameData) img.src = frameData;
      }
      // Also set camera PiP frame
      const pipImg = cameraImgRefs.current[`pip-${studentId}`];
      if (pipImg) {
        const camFrame = cameraFramesRef.current[studentId];
        if (camFrame) pipImg.src = camFrame;
      }
    });
  };

  // Cleanup stale frames every 10s
  useEffect(() => {
    frameCleanupRef.current = setInterval(() => {
      const now = Date.now();
      // Frames are automatically replaced by new ones, but we can expire old ones
    }, 10000);
    return () => {
      if (frameCleanupRef.current) clearInterval(frameCleanupRef.current);
    };
  }, []);

  const handleFlagStudent = (studentId: string, studentName: string) => {
    setFlaggedStudents((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) {
        next.delete(studentId);
        toast.info(`Removed flag from ${studentName}`);
      } else {
        next.add(studentId);
        toast.warning(`Flagged ${studentName} for review`, {
          icon: <Flag className="h-4 w-4 text-red-500" />,
        });
      }
      return next;
    });
  };

  const handleRequestScreen = (studentId: string, studentName: string) => {
    if (socketRef.current) {
      const sock = socketRef.current as { emit: (event: string, data: unknown) => void };
      sock.emit("screen-share-request", { studentId, testId });
    }
    setScreenRequests((prev) => {
      const next = new Set(prev);
      next.add(studentId);
      return next;
    });
    toast.info(`Screen share requested from ${studentName}`, {
      icon: <Monitor className="h-4 w-4" style={{ color: PRIMARY }} />,
    });
  };

  const handleSendMessage = () => {
    if (!chatInput.trim()) return;

    const message: ChatMessage = {
      id: `cm-${Date.now()}`,
      content: chatInput.trim(),
      senderId: teacherId,
      senderName: user?.name ?? "Teacher",
      receiverId: chatMode === "broadcast" ? null : chatTargetId,
      testId,
      isBroadcast: chatMode === "broadcast",
      isRead: true,
      createdAt: new Date().toISOString(),
    };

    if (socketRef.current) {
      const sock = socketRef.current as { emit: (event: string, data: unknown) => void };
      sock.emit("chat-message", message);
    }

    addChatMessage(message);
    setChatInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTimestamp = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  // ── Video grid layout ──────────────────────────────────────────
  const videoGridCols = (() => {
    const count = filteredStudents.length;
    if (count <= 1) return "grid-cols-1";
    if (count <= 4) return "grid-cols-2";
    return "grid-cols-2 lg:grid-cols-3";
  })();

  // ────────────────────────────────────────────────────────────────
  //  LEFT PANEL – Student List
  // ────────────────────────────────────────────────────────────────
  const StudentListPanel = () => (
    <div className="flex h-full flex-col bg-white border-r border-gray-200">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-gray-500" />
          <h2 className="text-sm font-semibold text-gray-900">
            Students
          </h2>
          <Badge
            variant="secondary"
            className="h-5 px-1.5 text-[11px] font-bold"
            style={{ backgroundColor: "#DCFCE7", color: "#16A34A" }}
          >
            {onlineCount}
          </Badge>
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{
              backgroundColor: "#16A34A",
              animation: "livePulse 2s ease-in-out infinite",
            }}
          />
        </div>
        <Filter className="h-4 w-4 text-gray-400" />
      </div>

      {/* Search */}
      <div className="px-3 py-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search students..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-8 pl-8 text-xs bg-gray-50 border-gray-200 focus:bg-white"
          />
        </div>
      </div>

      {/* Filter tabs */}
      <div className="px-3 pb-2">
        <Tabs value={studentFilter} onValueChange={(v) => setStudentFilter(v as typeof studentFilter)}>
          <TabsList className="h-7 w-full p-0.5 bg-gray-100">
            <TabsTrigger
              value="all"
              className="h-6 flex-1 text-[11px] px-1 data-[state=active]:bg-white data-[state=active]:shadow-sm"
            >
              All ({students.length})
            </TabsTrigger>
            <TabsTrigger
              value="online"
              className="h-6 flex-1 text-[11px] px-1 data-[state=active]:bg-white data-[state=active]:shadow-sm"
            >
              Online ({students.filter((s) => s.status === "online").length})
            </TabsTrigger>
            <TabsTrigger
              value="flagged"
              className="h-6 flex-1 text-[11px] px-1 data-[state=active]:bg-white data-[state=active]:shadow-sm"
            >
              Flagged ({students.filter((s) => s.status === "flagged").length})
            </TabsTrigger>
            <TabsTrigger
              value="submitted"
              className="h-6 flex-1 text-[11px] px-1 data-[state=active]:bg-white data-[state=active]:shadow-sm"
            >
              Done ({students.filter((s) => s.status === "submitted").length})
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Student list */}
      <ScrollArea className="flex-1 px-3">
        <div className="space-y-1 pb-3">
          {filteredStudents.map((student) => {
            const isSelected = selectedStudentId === student.id;
            const cfg = statusConfig[student.status];
            const avatarBg = getAvatarColor(student.name);
            const isFlagged = flaggedStudents.has(student.id);

            return (
              <div
                key={student.id}
                onClick={() => handleSelectStudent(student.id)}
                className={`group relative flex items-center gap-2.5 rounded-lg p-2.5 cursor-pointer transition-colors duration-150 ${
                  isSelected
                    ? "ring-2 shadow-sm"
                    : "hover:bg-gray-50"
                }`}
                style={{
                  backgroundColor: isSelected ? PRIMARY_LIGHT : "transparent",
                  ringColor: isSelected ? PRIMARY : undefined,
                }}
              >
                  {/* Avatar */}
                  <div className="relative flex-shrink-0">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback
                        className="text-xs font-bold text-white"
                        style={{ backgroundColor: avatarBg }}
                      >
                        {getInitials(student.name)}
                      </AvatarFallback>
                    </Avatar>
                    <span
                      className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white"
                      style={{ backgroundColor: cfg.dotColor }}
                    />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className={`text-xs font-semibold truncate ${
                        isFlagged ? "text-red-700" : "text-gray-900"
                      }`}>
                        {student.name}
                      </p>
                      {isFlagged && (
                        <Flag className="h-3 w-3 text-red-500 flex-shrink-0" />
                      )}
                    </div>
                    <p className="text-[10px] text-gray-400 truncate">
                      {student.email}
                    </p>
                    <div className="mt-0.5 flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className={`h-4 px-1.5 text-[9px] font-medium border ${cfg.bg} ${cfg.text} ${cfg.border}`}
                      >
                        {cfg.label}
                      </Badge>
                      <span className="text-[10px] text-gray-500">
                        Q {student.currentQuestion}/{student.totalQuestions}
                      </span>
                    </div>
                  </div>

                  {/* Violation badge + actions */}
                  <div className="flex flex-col items-end gap-1">
                    {student.violations > 0 && (
                      <Badge
                        className="h-5 min-w-5 px-1 flex items-center justify-center text-[10px] font-bold text-white bg-red-500"
                      >
                        <AlertTriangle className="h-2.5 w-2.5 mr-0.5" />
                        {student.violations}
                      </Badge>
                    )}

                    {/* Request screen button */}
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRequestScreen(student.id, student.name);
                          }}
                        >
                          <Monitor className="h-3 w-3 text-gray-500" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="right" className="text-xs">
                        Request Screen Share
                      </TooltipContent>
                    </Tooltip>
                  </div>

                  {/* Progress bar */}
                  <div className="absolute bottom-0 left-2.5 right-2.5 h-0.5 rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${(student.currentQuestion / student.totalQuestions) * 100}%`,
                        backgroundColor:
                          student.status === "flagged"
                            ? "#DC2626"
                            : student.status === "submitted"
                              ? "#9CA3AF"
                              : PRIMARY,
                      }}
                    />
                  </div>
                </div>
              );
            })}
        </div>
      </ScrollArea>
    </div>
  );

  // ────────────────────────────────────────────────────────────────
  //  CENTER PANEL – Video Grid + Violations
  // ────────────────────────────────────────────────────────────────
  const VideoGridPanel = () => (
    <div className="flex h-full flex-col">
      {/* Dark header */}
      <div
        className="flex items-center justify-between px-4 py-2.5"
        style={{ backgroundColor: "#1E293B" }}
      >
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-white hover:bg-white/10"
            onClick={goBack}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-white/70" />
            <h1 className="text-sm font-semibold text-white truncate max-w-[200px] sm:max-w-none">
              {user?.name ?? "Teacher"} — Live Monitoring
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Connection status */}
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{
                backgroundColor: isConnected ? "#16A34A" : "#DC2626",
                animation: "livePulse 2s ease-in-out infinite",
              }}
            />
            <span className="text-[10px] font-medium text-white/70">
              {isConnected ? "Connected" : "Demo Mode"}
            </span>
          </div>

          {/* LIVE badge */}
          <Badge className="h-6 px-2 bg-red-500 text-white text-[11px] font-bold gap-1 animate-pulse">
            <Radio className="h-3 w-3" />
            LIVE
          </Badge>

          {/* Time elapsed */}
          <div className="flex items-center gap-1 text-white/80">
            <Clock className="h-3.5 w-3.5" />
            <span className="text-xs font-mono font-semibold">
              {formatTime(elapsedTime)}
            </span>
          </div>

          {/* Violation bell */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-white hover:bg-white/10 relative"
              >
                <Bell className="h-4 w-4" />
                {violationList.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
                    {violationList.length}
                  </span>
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              {violationList.length} violation{violationList.length !== 1 ? "s" : ""}
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Video grid */}
      <div className="flex-1 overflow-auto p-3" style={{ backgroundColor: "#0F172A" }}>
        <div className={`grid ${videoGridCols} gap-3 h-full`}>
          {filteredStudents.map((student) => {
            const isSelected = selectedStudentId === student.id;
            const cfg = statusConfig[student.status];
            const avatarBg = getAvatarColor(student.name);
            const isFlagged = flaggedStudents.has(student.id);
            const hasCameraFrame = activeCameraStudents.has(student.id);

              return (
                <div
                  key={student.id}
                  className={`relative flex flex-col rounded-xl overflow-hidden ${
                    isSelected ? "ring-2 shadow-lg" : ""
                  }`}
                  style={{
                    backgroundColor: "#1E293B",
                    ringColor: isSelected ? PRIMARY : undefined,
                    boxShadow: isSelected ? `0 0 20px ${PRIMARY}40` : undefined,
                  }}
                >
                  {/* Video / Camera feed */}
                  <div className="relative flex-1 flex items-center justify-center min-h-[100px]">
                    {/* Live camera feed or placeholder */}
                    {hasCameraFrame ? (
                      <img
                        ref={(el) => {
                          cameraImgRefs.current[student.id] = el;
                          if (el) {
                            const frameData = cameraFramesRef.current[student.id];
                            if (frameData && el.src !== frameData) el.src = frameData;
                          }
                        }}
                        alt={`${student.name} camera`}
                        className="absolute inset-0 w-full h-full object-cover"
                        style={{ transform: "scaleX(-1)" }}
                      />
                    ) : (
                      <>
                        <div
                          className="absolute inset-0 opacity-20"
                          style={{
                            background: `radial-gradient(circle at 50% 50%, ${avatarBg}, transparent 70%)`,
                          }}
                        />
                        <div className="relative flex flex-col items-center gap-2">
                          <div
                            className="flex h-16 w-16 items-center justify-center rounded-full border-2"
                            style={{ borderColor: `${avatarBg}60`, backgroundColor: `${avatarBg}15` }}
                          >
                            {cameraStatus[student.id] === false ? (
                              <WifiOff className="h-6 w-6" style={{ color: "#DC2626" }} />
                            ) : (
                              <Camera className="h-6 w-6" style={{ color: avatarBg }} />
                            )}
                          </div>
                          <span className="text-lg font-bold" style={{ color: avatarBg }}>
                            {getInitials(student.name)}
                          </span>
                        </div>
                      </>
                    )}

                    {/* Top-right status badge */}
                    <div className="absolute top-2 right-2">
                      <Badge
                        className={`h-5 px-1.5 text-[9px] font-semibold border ${cfg.bg} ${cfg.text} ${cfg.border}`}
                      >
                        <span
                          className="inline-block h-1.5 w-1.5 rounded-full mr-1"
                          style={{ backgroundColor: cfg.dotColor }}
                        />
                        {cfg.label}
                      </Badge>
                    </div>

                    {/* Top-left flag button */}
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className={`absolute top-2 left-2 h-7 w-7 transition-colors ${
                            isFlagged
                              ? "bg-red-500/20 text-red-400 hover:bg-red-500/30"
                              : "bg-black/30 text-white/70 hover:bg-black/50 hover:text-white"
                          }`}
                          onClick={() => handleFlagStudent(student.id, student.name)}
                        >
                          <Flag className="h-3.5 w-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="right" className="text-xs">
                        {isFlagged ? "Remove flag" : "Flag for review"}
                      </TooltipContent>
                    </Tooltip>

                    {/* Screen share indicator */}
                    {screenStatus[student.id] && (
                      <button
                        type="button"
                        onClick={() => handleViewScreen(student.id)}
                        className="absolute bottom-2 left-2"
                      >
                        <Badge className="h-5 px-1.5 text-[9px] font-medium bg-green-500/20 text-green-300 border border-green-400/30 gap-1 cursor-pointer hover:bg-green-500/30 transition-colors">
                          <MonitorUp className="h-2.5 w-2.5" />
                          View Screen
                        </Badge>
                      </button>
                    )}

                    {/* Camera streaming indicator */}
                    {hasCameraFrame && (
                      <div className="absolute top-2 left-1/2 -translate-x-1/2">
                        <Badge className="h-4 px-1.5 text-[8px] font-bold bg-green-500/80 text-white gap-0.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                          LIVE
                        </Badge>
                      </div>
                    )}

                    {/* Violation count in corner */}
                    {student.violations > 0 && (
                      <div className="absolute bottom-2 right-2">
                        <Badge className="h-5 min-w-5 px-1 flex items-center justify-center text-[9px] font-bold text-white bg-red-500 gap-0.5">
                          <AlertTriangle className="h-2.5 w-2.5" />
                          {student.violations}
                        </Badge>
                      </div>
                    )}
                  </div>

                  {/* Bottom label bar */}
                  <div className="flex items-center justify-between px-3 py-2 bg-black/30">
                    <div className="flex items-center gap-2 min-w-0">
                      <Avatar className="h-5 w-5">
                        <AvatarFallback
                          className="text-[8px] font-bold text-white"
                          style={{ backgroundColor: avatarBg }}
                        >
                          {getInitials(student.name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-xs font-medium text-white truncate">
                        {student.name}
                      </span>
                    </div>
                    <span className="text-[10px] text-white/50 font-mono">
                      Q {student.currentQuestion}/{student.totalQuestions}
                    </span>
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      {/* Violation alerts feed */}
      <div className="border-t border-gray-700" style={{ backgroundColor: "#1E293B" }}>
        <div className="flex items-center justify-between px-4 py-1.5 border-b border-gray-700/50">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-3.5 w-3.5 text-orange-400" />
            <h3 className="text-xs font-semibold text-white/80">
              Violation Alerts
            </h3>
            <Badge className="h-4 px-1.5 text-[9px] font-bold bg-red-500/20 text-red-400">
              {violationList.length}
            </Badge>
          </div>
          <span className="text-[10px] text-white/40">Auto-scrolling</span>
        </div>
        <div
          ref={violationFeedRef}
          className="max-h-32 overflow-y-auto px-3 py-1.5 space-y-1"
        >
          <AnimatePresence>
            {violationList.map((violation) => {
              const sevConfig = violationSeverityConfig[violation.type] ?? violationSeverityConfig.other;
              return (
                <motion.div
                  key={violation.id}
                  initial={{ opacity: 0, y: -8, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: "auto" }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="flex items-start gap-2 rounded-md px-2.5 py-1.5"
                  style={{ backgroundColor: `${sevConfig.color}15` }}
                >
                  <div
                    className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded"
                    style={{ backgroundColor: `${sevConfig.color}25` }}
                  >
                    <AlertTriangle
                      className="h-3 w-3"
                      style={{ color: sevConfig.color }}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="text-[10px] font-semibold"
                        style={{ color: sevConfig.color }}
                      >
                        {sevConfig.label}
                      </span>
                      <span className="text-[10px] text-white/30">
                        {formatTimestamp(violation.timestamp)}
                      </span>
                    </div>
                    <p className="text-[11px] text-white/60 leading-snug">
                      <span className="text-white/80 font-medium">
                        {violation.student?.name ?? "Unknown Student"}
                      </span>
                      {" — "}
                      {violation.description}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );

  // ────────────────────────────────────────────────────────────────
  //  RIGHT PANEL – Chat
  // ────────────────────────────────────────────────────────────────
  const ChatPanel = () => (
    <div className="flex h-full flex-col bg-white border-l border-gray-200">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-gray-500" />
          <h2 className="text-sm font-semibold text-gray-900">Chat</h2>
          {unreadCount > 0 && (
            <Badge className="h-5 min-w-5 px-1 flex items-center justify-center text-[10px] font-bold text-white"
              style={{ backgroundColor: PRIMARY }}
            >
              {unreadCount}
            </Badge>
          )}
        </div>
      </div>

      {/* Mode toggle */}
      <div className="px-3 py-2 border-b border-gray-100">
        <Tabs value={chatMode} onValueChange={(v) => {
          setChatMode(v as "individual" | "broadcast");
          setUnreadCount(0);
        }}>
          <TabsList className="h-8 w-full p-0.5 bg-gray-100">
            <TabsTrigger
              value="individual"
              className="h-7 flex-1 text-xs gap-1 data-[state=active]:bg-white data-[state=active]:shadow-sm"
            >
              <MessageSquare className="h-3 w-3" />
              Individual
            </TabsTrigger>
            <TabsTrigger
              value="broadcast"
              className="h-7 flex-1 text-xs gap-1 data-[state=active]:bg-white data-[state=active]:shadow-sm"
            >
              <Radio className="h-3 w-3" />
              Broadcast
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Individual mode – student picker */}
      {chatMode === "individual" && (
        <div className="px-3 py-2 border-b border-gray-100">
          <ScrollArea className="max-h-20">
            <div className="flex gap-1.5 pb-1">
              {students
                .filter((s) => s.status !== "submitted")
                .map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setChatTargetId(s.id)}
                    className={`flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-medium transition-colors ${
                      chatTargetId === s.id
                        ? "text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                    style={
                      chatTargetId === s.id
                        ? { backgroundColor: PRIMARY }
                        : undefined
                    }
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{
                        backgroundColor:
                          chatTargetId === s.id ? "#fff" : statusConfig[s.status].dotColor,
                      }}
                    />
                    <span className="max-w-[70px] truncate">{s.name.split(" ")[0]}</span>
                  </button>
                ))}
            </div>
          </ScrollArea>
        </div>
      )}

      {/* Broadcast notice */}
      {chatMode === "broadcast" && (
        <div className="mx-3 mt-2 rounded-lg px-3 py-2 flex items-center gap-2" style={{ backgroundColor: "#FEF3C7" }}>
          <Radio className="h-3.5 w-3.5 text-amber-600 flex-shrink-0" />
          <p className="text-[10px] text-amber-700 leading-snug">
            This message will be sent to <strong>all students</strong> taking the test.
          </p>
        </div>
      )}

      {/* Chat messages */}
      <ScrollArea className="flex-1 px-3 py-2">
        {chatMode === "individual" && !chatTargetId && (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <div
              className="mb-3 flex h-12 w-12 items-center justify-center rounded-full"
              style={{ backgroundColor: PRIMARY_LIGHT }}
            >
              <MessageSquare className="h-6 w-6" style={{ color: PRIMARY }} />
            </div>
            <p className="text-xs font-semibold text-gray-700">Select a Student</p>
            <p className="text-[10px] text-gray-400 mt-0.5">
              Choose a student from above to start chatting
            </p>
          </div>
        )}

        {(chatMode === "broadcast" || chatTargetId) && filteredChatMessages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <div
              className="mb-3 flex h-12 w-12 items-center justify-center rounded-full"
              style={{ backgroundColor: PRIMARY_LIGHT }}
            >
              <Send className="h-6 w-6" style={{ color: PRIMARY }} />
            </div>
            <p className="text-xs font-semibold text-gray-700">No Messages Yet</p>
            <p className="text-[10px] text-gray-400 mt-0.5">
              Start a conversation
            </p>
          </div>
        )}

        <div className="space-y-2 pb-2">
          <AnimatePresence>
            {filteredChatMessages.map((msg) => {
              const isMine = msg.senderId === teacherId;
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                >
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="text-[10px] font-medium text-gray-500">
                      {isMine ? "You" : msg.senderName ?? "Student"}
                    </span>
                    {msg.isBroadcast && (
                      <Badge className="h-3.5 px-1 text-[8px] font-medium bg-amber-100 text-amber-700">
                        BROADCAST
                      </Badge>
                    )}
                    <span className="text-[9px] text-gray-300">
                      {formatTimestamp(msg.createdAt)}
                    </span>
                  </div>
                  <div
                    className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                      isMine
                        ? "text-white"
                        : "bg-gray-100 text-gray-800"
                    }`}
                    style={isMine ? { backgroundColor: PRIMARY } : undefined}
                  >
                    {msg.content}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
          <div ref={chatEndRef} />
        </div>
      </ScrollArea>

      {/* Input area */}
      <div className="border-t border-gray-100 p-3">
        <div className="flex items-end gap-2">
          <Textarea
            placeholder={
              chatMode === "broadcast"
                ? "Broadcast message to all..."
                : chatTargetId
                  ? `Message ${chatTarget?.name?.split(" ")[0] ?? "student"}...`
                  : "Type a message..."
            }
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={handleKeyDown}
            className="min-h-[36px] max-h-[80px] text-xs resize-none border-gray-200 focus:border-gray-400"
            rows={1}
            disabled={chatMode === "individual" && !chatTargetId}
          />
          <Button
            size="icon"
            className="h-9 w-9 flex-shrink-0 text-white disabled:opacity-40"
            style={{ backgroundColor: chatInput.trim() ? PRIMARY : "#CBD5E1" }}
            disabled={!chatInput.trim() || (chatMode === "individual" && !chatTargetId)}
            onClick={handleSendMessage}
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );

  // ────────────────────────────────────────────────────────────────
  //  MOBILE PANELS
  // ────────────────────────────────────────────────────────────────
  const MobileTabButton = ({
    panel,
    icon: Icon,
    label,
    badge,
  }: {
    panel: typeof mobilePanel;
    icon: React.ElementType;
    label: string;
    badge?: number;
  }) => (
    <button
      onClick={() => setMobilePanel(panel)}
      className={`flex flex-1 flex-col items-center gap-1 py-2 text-[10px] font-medium transition-colors ${
        mobilePanel === panel ? "text-white" : "text-white/60"
      }`}
    >
      <div className="relative">
        <Icon className="h-4 w-4" />
        {badge != null && badge > 0 && (
          <span className="absolute -top-1.5 -right-2 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-red-500 text-[8px] font-bold text-white">
            {badge}
          </span>
        )}
      </div>
      {label}
    </button>
  );

  // ────────────────────────────────────────────────────────────────
  //  RENDER
  // ────────────────────────────────────────────────────────────────
  return (
    <div className="flex h-screen w-full flex-col overflow-hidden" style={{ backgroundColor: BG_COLOR }}>
      <style dangerouslySetInnerHTML={{ __html: pulseKeyframes }} />

      {/* ── Desktop Layout ─────────────────────────────────────── */}
      <div className="hidden lg:flex h-full">
        {/* Left Panel – Student List (25%) */}
        <div className="w-[25%] min-w-[260px] max-w-[340px]">
          <StudentListPanel />
        </div>

        {/* Center Panel – Video Grid (50%) */}
        <div className="flex-1">
          <VideoGridPanel />
        </div>

        {/* Right Panel – Chat (25%) */}
        <div className="w-[25%] min-w-[260px] max-w-[340px]">
          <ChatPanel />
        </div>
      </div>

      {/* ── Mobile Layout ──────────────────────────────────────── */}
      <div className="flex flex-col h-full lg:hidden">
        {/* Mobile header */}
        <div
          className="flex items-center justify-between px-3 py-2"
          style={{ backgroundColor: "#1E293B" }}
        >
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-white hover:bg-white/10"
              onClick={goBack}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <Shield className="h-3.5 w-3.5 text-white/70" />
            <span className="text-xs font-semibold text-white">Live Monitoring</span>
          </div>
          <div className="flex items-center gap-2">
            <Badge className="h-5 px-1.5 bg-red-500 text-white text-[10px] font-bold gap-1">
              <Radio className="h-2.5 w-2.5" />
              LIVE
            </Badge>
            <span className="text-[10px] font-mono font-semibold text-white/70">
              {formatTime(elapsedTime)}
            </span>
          </div>
        </div>

        {/* Panel content */}
        <div className="flex-1 overflow-hidden">
          {mobilePanel === "students" && (
            <div className="h-full">
              <StudentListPanel />
            </div>
          )}
          {mobilePanel === "video" && (
            <div className="h-full">
              <VideoGridPanel />
            </div>
          )}
          {mobilePanel === "chat" && (
            <div className="h-full">
              <ChatPanel />
            </div>
          )}
        </div>

        {/* Bottom tab bar */}
        <div
          className="flex items-center border-t border-white/10"
          style={{ backgroundColor: "#1E293B" }}
        >
          <MobileTabButton
            panel="students"
            icon={Users}
            label="Students"
            badge={onlineCount}
          />
          <MobileTabButton
            panel="video"
            icon={Video}
            label="Videos"
          />
          <MobileTabButton
            panel="chat"
            icon={MessageSquare}
            label="Chat"
            badge={unreadCount}
          />
        </div>
      </div>

      {/* ── Desktop Sheet triggers (for quick access) ──────────── */}
      <div className="hidden lg:flex">
        {/* Sheet for expanded student list on smaller desktops */}
        <Sheet>
          <SheetTrigger asChild>
            <button className="fixed bottom-4 left-4 z-50 flex h-10 w-10 items-center justify-center rounded-full shadow-lg text-white"
              style={{ backgroundColor: PRIMARY }}
            >
              <Users className="h-5 w-5" />
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80 p-0">
            <SheetHeader className="sr-only">
              <SheetTitle>Student List</SheetTitle>
            </SheetHeader>
            <StudentListPanel />
          </SheetContent>
        </Sheet>
      </div>

      {/* ── Screen Share View Overlay ───────────────────────────── */}
      <AnimatePresence>
        {showScreenView && screenViewStudent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm"
            onClick={() => setShowScreenView(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="relative w-[90vw] h-[85vh] max-w-[1400px] rounded-2xl overflow-hidden shadow-2xl"
              style={{ backgroundColor: "#1E293B" }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header bar */}
              <div className="flex items-center justify-between px-5 py-3 border-b border-gray-700/50">
                <div className="flex items-center gap-3">
                  <MonitorUp className="h-5 w-5 text-green-400" />
                  <h2 className="text-sm font-semibold text-white">
                    Screen Share — {students.find((s) => s.id === screenViewStudent)?.name ?? "Student"}
                  </h2>
                  {activeScreenStudents.has(screenViewStudent) && (
                    <Badge className="h-5 px-2 text-[10px] font-bold bg-green-500/80 text-white gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      LIVE
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {activeCameraStudents.has(screenViewStudent) && (
                    <Badge className="h-5 px-2 text-[10px] font-medium bg-blue-500/20 text-blue-300 border border-blue-400/30 gap-1">
                      <Camera className="h-2.5 w-2.5" />
                      Camera Active
                    </Badge>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-white/70 hover:text-white hover:bg-white/10"
                    onClick={() => setShowScreenView(false)}
                  >
                    <X className="h-5 w-5" />
                  </Button>
                </div>
              </div>

              {/* Content: Screen + Camera PiP */}
              <div className="relative w-full h-[calc(100%-52px)]">
                {/* Main screen share view */}
                {activeScreenStudents.has(screenViewStudent) ? (
                  <img
                    ref={(el) => {
                      screenImgRefs.current[screenViewStudent!] = el;
                      if (el) {
                        const frameData = screenFramesRef.current[screenViewStudent!];
                        if (frameData && el.src !== frameData) el.src = frameData;
                      }
                    }}
                    alt={`${students.find((s) => s.id === screenViewStudent)?.name ?? "Student"} screen`}
                    className="w-full h-full object-contain"
                    style={{ backgroundColor: "#0F172A" }}
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center" style={{ backgroundColor: "#0F172A" }}>
                    <MonitorUp className="h-16 w-16 text-gray-600 mb-3" />
                    <p className="text-sm text-gray-400">Waiting for screen share...</p>
                    <p className="text-xs text-gray-500 mt-1">
                      The student may need to accept the screen share request
                    </p>
                  </div>
                )}

                {/* Camera Picture-in-Picture */}
                {activeCameraStudents.has(screenViewStudent) && (
                  <div className="absolute bottom-4 right-4 w-48 h-36 rounded-xl overflow-hidden border-2 border-white/20 shadow-xl">
                    <img
                      ref={(el) => {
                        cameraImgRefs.current[`pip-${screenViewStudent!}`] = el;
                        if (el) {
                          const frameData = cameraFramesRef.current[screenViewStudent!];
                          if (frameData && el.src !== frameData) el.src = frameData;
                        }
                      }}
                      alt="Camera feed"
                      className="w-full h-full object-cover"
                      style={{ transform: "scaleX(-1)" }}
                    />
                    <div className="absolute bottom-0 left-0 right-0 px-2 py-1 bg-black/60 flex items-center gap-1">
                      <Camera className="w-2.5 h-2.5 text-green-400" />
                      <span className="text-[9px] text-white font-medium">Camera</span>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
