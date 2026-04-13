"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Shield,
  Clock,
  ChevronLeft,
  ChevronRight,
  Flag,
  Send,
  MessageSquare,
  AlertTriangle,
  X,
  Check,
  Loader2,
  Camera,
  MonitorUp,
  Wifi,
  WifiOff,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import type { Question, ChatMessage } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";

// ===== Format time =====
function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

// ===== Question Navigator Button =====
function QuestionNavButton({
  index,
  question,
  isAnswered,
  isMarked,
  isCurrent,
  onClick,
}: {
  index: number;
  question: Question;
  isAnswered: boolean;
  isMarked: boolean;
  isCurrent: boolean;
  onClick: () => void;
  key?: string;
}) {
  let bg = "bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300";
  let ring = "ring-0";

  if (isCurrent) {
    bg = "bg-blue-600 text-white";
    ring = "ring-2 ring-blue-400 ring-offset-2";
  } else if (isMarked) {
    bg = "bg-yellow-400 text-yellow-900 dark:bg-yellow-500 dark:text-yellow-950";
  } else if (isAnswered) {
    bg = "bg-green-500 text-white dark:bg-green-600";
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex items-center justify-center w-9 h-9 rounded-lg text-xs font-semibold transition-all hover:scale-105 ${bg} ${ring}`}
      title={
        isMarked
          ? `Q${index + 1} (Marked)`
          : isAnswered
            ? `Q${index + 1} (Answered)`
            : `Q${index + 1}`
      }
    >
      {index + 1}
      {isMarked && (
        <Flag className="absolute -top-1 -right-1 w-3 h-3 text-yellow-600 dark:text-yellow-300" />
      )}
    </button>
  );
}

// ===== Main Component =====
export default function StudentTestPage() {
  const {
    currentTest,
    user,
    viewParams,
    answers,
    markedQuestions,
    currentQuestionIndex,
    timeRemaining,
    tabSwitchCount,
    setAnswer,
    toggleMarked,
    setCurrentQuestionIndex,
    setTimeRemaining,
    incrementTabSwitch,
    isFullscreen,
    setIsFullscreen,
    resetTestState,
    addChatMessage,
    navigate,
  } = useAppStore();

  // Local state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSubmitDialog, setShowSubmitDialog] = useState(false);
  const [showTabWarning, setShowTabWarning] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [testStartTime] = useState(() => Date.now());
  const [isAutoSubmitted, setIsAutoSubmitted] = useState(false);
  const submittedRef = useRef(false);

  // Camera / Screen share state
  const [cameraActive, setCameraActive] = useState(false);
  const [screenActive, setScreenActive] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [showPiP, setShowPiP] = useState(true);

  // Refs
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  // Hidden video for canvas frame capture (always mounted, never visible)
  const videoRef = useRef<HTMLVideoElement>(null);
  const screenVideoRef = useRef<HTMLVideoElement>(null);
  // PiP video for student-facing camera preview display
  const pipVideoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const screenCanvasRef = useRef<HTMLCanvasElement>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const cameraIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const screenIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const socketRef = useRef<any>(null);

  // Derived
  const questions: Question[] = currentTest?.questions || [];
  const currentQuestion: Question | undefined = questions[currentQuestionIndex];
  const totalQuestions = questions.length;
  const answeredCount = Object.keys(answers).length;
  const progressPercent = totalQuestions > 0 ? (answeredCount / totalQuestions) * 100 : 0;
  const isLastQuestion = currentQuestionIndex === totalQuestions - 1;
  const isFirstQuestion = currentQuestionIndex === 0;
  const timeWarning = timeRemaining <= 300 && timeRemaining > 0;
  const tabLimit = currentTest?.tabLimit || 5;

  // ===== Redirect if no test =====
  useEffect(() => {
    if (!currentTest || !viewParams?.testId) {
      navigate("student-join");
    }
  }, [currentTest, viewParams?.testId, navigate]);

  // ===== Initialize Socket.io for chat + media =====
  useEffect(() => {
    if (!currentTest || !user) return;
    let mounted = true;

    const initSocket = async () => {
      try {
        const socketIoClient = await import("socket.io-client");
        const socket = socketIoClient.io("http://localhost:3004", {
          transports: ["websocket", "polling"],
        });
        socketRef.current = socket;

        socket.on("connect", () => {
          if (!mounted) return;
          setSocketConnected(true);
          socket.emit("student-join", {
            testId: currentTest.id,
            studentId: user.id,
            studentName: user.name,
            studentEmail: user.email,
            totalQuestions: questions.length,
          });

          // If camera was already started before socket connected, emit camera-start now
          if (cameraStreamRef.current) {
            socket.emit("camera-start", { studentId: user.id, testId: currentTest.id });
          }
          // If screen was already started before socket connected, emit screen-start now
          if (screenStreamRef.current) {
            socket.emit("screen-start", { studentId: user.id, testId: currentTest.id });
          }
        });

        socket.on("disconnect", () => {
          if (!mounted) return;
          setSocketConnected(false);
        });

        socket.on("chat-message", (data: ChatMessage) => {
          if (!mounted) return;
          setChatMessages((prev) => [...prev, data]);
        });

        socket.on("screen-share-request", () => {
          if (!mounted) return;
          toast.info("Teacher has requested your screen share", {
            description: "Please start sharing your screen if you haven't already.",
            duration: 5000,
          });
          // Auto-start screen sharing on request
          startScreenShare();
        });

        socket.on("connect_error", (err: Error) => {
          console.error("Socket error:", err.message);
          setSocketConnected(false);
        });
      } catch {
        console.info("Socket.io not available, chat in local mode");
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
  }, [currentTest?.id, user?.id]);

  // ===== Start Camera =====
  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: "user" },
        audio: false,
      });
      cameraStreamRef.current = stream;
      // Set srcObject on the hidden capture video for frame extraction
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play().catch(console.error);
        };
      }
      // Also set on the PiP display video so student can see themselves
      // We use a setTimeout to let React render the PiP element first
      setCameraActive(true);
      // Set PiP video srcObject after React has rendered the PiP element
      setTimeout(() => {
        if (pipVideoRef.current) {
          pipVideoRef.current.srcObject = stream;
          pipVideoRef.current.onloadedmetadata = () => {
            pipVideoRef.current?.play().catch(console.error);
          };
        }
      }, 100);

      // Notify server
      if (socketRef.current && user && currentTest) {
        const sock = socketRef.current as { emit: (e: string, d: unknown) => void };
        sock.emit("camera-start", { studentId: user.id, testId: currentTest.id });
      }

      // Start sending frames every 500ms (2 fps)
      const canvas = document.createElement("canvas");
      canvas.width = 320;
      canvas.height = 240;
      const ctx = canvas.getContext("2d")!;

      cameraIntervalRef.current = setInterval(() => {
        if (!videoRef.current || !cameraStreamRef.current || !socketRef.current) return;
        
        // Ensure video is playing and has data
        if (videoRef.current.readyState < 2) return; 

        ctx.drawImage(videoRef.current, 0, 0, 320, 240);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.4);
        
        // Basic check to see if we're getting any data (black frames are very small)
        // A black 320x240 JPEG is usually < 2000 chars.
        
        const sock = socketRef.current as { emit: (e: string, d: unknown) => void };
        sock.emit("media-frame", {
          studentId: user?.id,
          studentName: user?.name,
          testId: currentTest?.id,
          type: "camera",
          data: dataUrl,
          timestamp: Date.now(),
        });
      }, 500);

      toast.success("Camera activated for proctoring");
    } catch (err) {
      console.error("Camera access denied:", err);
      toast.error("Camera access denied. Proctoring requires camera access.");
    }
  }, [user, currentTest]);

  // ===== Start Screen Share =====
  const startScreenShare = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { width: 1280, height: 720, frameRate: 1 },
        audio: false,
      });
      screenStreamRef.current = stream;
      if (screenVideoRef.current) {
        screenVideoRef.current.srcObject = stream;
        screenVideoRef.current.onloadedmetadata = () => {
          screenVideoRef.current?.play().catch(console.error);
        };
      }
      setScreenActive(true);

      // Notify server
      if (socketRef.current && user && currentTest) {
        const sock = socketRef.current as { emit: (e: string, d: unknown) => void };
        sock.emit("screen-start", { studentId: user.id, testId: currentTest.id });
      }

      // Handle user stopping screen share from browser UI
      stream.getVideoTracks()[0].onended = () => {
        stopScreenShare();
      };

      // Start sending frames every 2s (0.5 fps)
      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext("2d")!;

      screenIntervalRef.current = setInterval(() => {
        if (!screenVideoRef.current || !screenStreamRef.current || !socketRef.current) return;
        
        // Ensure video is playing and has data
        if (screenVideoRef.current.readyState < 2) return;

        ctx.drawImage(screenVideoRef.current, 0, 0, 1280, 720);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.3);
        const sock = socketRef.current as { emit: (e: string, d: unknown) => void };
        sock.emit("media-frame", {
          studentId: user?.id,
          studentName: user?.name,
          testId: currentTest?.id,
          type: "screen",
          data: dataUrl,
          timestamp: Date.now(),
        });
      }, 2000);

      toast.success("Screen sharing activated");
    } catch (err) {
      console.error("Screen share denied:", err);
      toast.error("Screen share was cancelled or denied.");
    }
  }, [user, currentTest]);

  // ===== Stop Screen Share =====
  const stopScreenShare = useCallback(() => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    if (screenIntervalRef.current) {
      clearInterval(screenIntervalRef.current);
      screenIntervalRef.current = null;
    }
    setScreenActive(false);
    if (socketRef.current && user && currentTest) {
      const sock = socketRef.current as { emit: (e: string, d: unknown) => void };
      sock.emit("screen-stop", { studentId: user.id, testId: currentTest.id });
    }
  }, [user, currentTest]);

  // ===== Cleanup camera + screen on unmount / submit =====
  useEffect(() => {
    return () => {
      if (cameraStreamRef.current) {
        cameraStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (cameraIntervalRef.current) clearInterval(cameraIntervalRef.current);
      if (screenIntervalRef.current) clearInterval(screenIntervalRef.current);
    };
  }, []);

  // Auto-start camera when test begins
  useEffect(() => {
    if (currentTest && user && !submittedRef.current && !cameraActive && !screenActive) {
      startCamera();
      // Auto-start screen share
      startScreenShare();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTest?.id, user?.id]);

  // ===== Timer =====
  useEffect(() => {
    if (!currentTest || submittedRef.current) return;

    const savedTime = localStorage.getItem(
      `testguard_timer_${currentTest.id}`
    );
    if (savedTime) {
      const parsed = parseInt(savedTime, 10);
      if (parsed > 0) {
        setTimeRemaining(parsed);
      }
    }

    timerRef.current = setInterval(() => {
      if (submittedRef.current) {
        if (timerRef.current) clearInterval(timerRef.current);
        return;
      }
      const current = useAppStore.getState().timeRemaining;
      if (current <= 1) {
        if (timerRef.current) clearInterval(timerRef.current);
        setTimeRemaining(0);
      } else {
        setTimeRemaining(current - 1);
      }
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentTest, setTimeRemaining]);

  useEffect(() => {
    if (!currentTest) return;
    localStorage.setItem(
      `testguard_timer_${currentTest.id}`,
      String(timeRemaining)
    );
  }, [timeRemaining, currentTest]);

  useEffect(() => {
    if (timeRemaining === 0 && !isAutoSubmitted && currentTest && !submittedRef.current) {
      setIsAutoSubmitted(true);
      toast.error("Time is up! Your test is being auto-submitted...");
      // Call handleSubmitTest directly - it will set submittedRef
      handleSubmitTest(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeRemaining]);

  // ===== Anti-Cheating: Tab Switch Detection =====
  useEffect(() => {
    const handleViolation = (type: string, description: string) => {
      if (submittedRef.current) return;
      
      const newCount = tabSwitchCount + 1;
      incrementTabSwitch();
      setShowTabWarning(true);

      // Emit violation to server
      if (socketRef.current && user && currentTest) {
        const sock = socketRef.current as { emit: (e: string, d: unknown) => void };
        sock.emit("violation", {
          testId: currentTest.id,
          studentId: user.id,
          studentName: user.name,
          type: type,
          description: description,
        });
      }

      if (newCount >= tabLimit) {
        toast.error(
          `Tab switch limit reached (${tabLimit}/${tabLimit}). Auto-submitting your test...`
        );
        handleSubmitTest(true);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        handleViolation("Tab switch detected", "Student switched tabs or minimized the browser during the test.");
      }
    };

    const handleBlur = () => {
      // Small buffer to avoid firing on simple clicks that might blur temporarily
      setTimeout(() => {
        if (!document.hasFocus() && !submittedRef.current) {
          handleViolation("Window focus lost", "Student clicked outside the browser window or used Alt+Tab.");
        }
      }, 100);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);
    
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabSwitchCount, tabLimit, incrementTabSwitch]);

  // ===== Anti-Cheating: Fullscreen =====
  const requestFullscreen = useCallback(async () => {
    if (submittedRef.current) return;
    try {
      const el = document.documentElement as HTMLElement & {
        requestFullscreen?: () => Promise<void>;
        webkitRequestFullscreen?: () => Promise<void>;
      };
      if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
      }
      setIsFullscreen(true);
    } catch {
      // Fullscreen may fail silently
    }
  }, [setIsFullscreen]);

  useEffect(() => {
    requestFullscreen();

    const handleFullscreenChange = () => {
      if (submittedRef.current) return;
      const isFull = !!document.fullscreenElement;
      setIsFullscreen(isFull);
      
      if (!isFull && !submittedRef.current) {
        // Record violation for exiting fullscreen
        if (socketRef.current && user && currentTest) {
          const sock = socketRef.current as { emit: (e: string, d: unknown) => void };
          sock.emit("violation", {
            testId: currentTest.id,
            studentId: user.id,
            studentName: user.name,
            type: "Fullscreen Exit",
            description: "Student exited fullscreen mode during the test.",
          });
        }
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener(
        "fullscreenchange",
        handleFullscreenChange
      );
    };
  }, [requestFullscreen, setIsFullscreen]);

  // ===== Anti-Cheating: Disable right-click, copy, paste =====
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => e.preventDefault();
    const handleCopy = (e: ClipboardEvent) => e.preventDefault();
    const handlePaste = (e: ClipboardEvent) => e.preventDefault();
    const handleCut = (e: ClipboardEvent) => e.preventDefault();

    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("copy", handleCopy);
    document.addEventListener("paste", handlePaste);
    document.addEventListener("cut", handleCut);

    document.body.classList.add("no-select");

    return () => {
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("copy", handleCopy);
      document.removeEventListener("paste", handlePaste);
      document.removeEventListener("cut", handleCut);
      document.body.classList.remove("no-select");
    };
  }, []);

  // ===== Scroll chat to bottom =====
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // ===== Keyboard Navigation =====
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;

      switch (e.key) {
        case "ArrowRight":
        case "ArrowDown":
          e.preventDefault();
          if (!isLastQuestion)
            setCurrentQuestionIndex(currentQuestionIndex + 1);
          break;
        case "ArrowLeft":
        case "ArrowUp":
          e.preventDefault();
          if (!isFirstQuestion)
            setCurrentQuestionIndex(currentQuestionIndex - 1);
          break;
        case "m":
          if (currentQuestion) toggleMarked(currentQuestion.id);
          break;
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [
    currentQuestionIndex,
    isLastQuestion,
    isFirstQuestion,
    currentQuestion,
    toggleMarked,
    setCurrentQuestionIndex,
  ]);

  // ===== Submit Test =====
  const handleSubmitTest = useCallback(
    async (isAuto = false) => {
      if (!currentTest || !user || isSubmitting || submittedRef.current) return;
      if (!isAuto && !showSubmitDialog) {
        return;
      }

      submittedRef.current = true;
      setIsSubmitting(true);

      // Stop timer immediately
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }

      try {
        const timeSpent = Math.floor((Date.now() - testStartTime) / 1000);

        const submitAnswers = questions.map((q) => ({
          questionId: q.id,
          selectedOption:
            q.type === "mcq" ? answers[q.id] || null : null,
          text: q.type === "text" ? answers[q.id] || null : null,
        }));

        const res = await fetch("/api/tests/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            testId: currentTest.id,
            studentId: user.id,
            answers: submitAnswers,
            timeSpent,
          }),
        });

        const data = await res.json();

        if (!res.ok) {
          toast.error(data.error || "Failed to submit test. Please try again.");
          setIsSubmitting(false);
          setShowSubmitDialog(false);
          return;
        }

        toast.success(isAuto ? "Test auto-submitted!" : "Test submitted successfully!");

        // Stop media streams
        if (cameraStreamRef.current) {
          cameraStreamRef.current.getTracks().forEach((t) => t.stop());
          cameraStreamRef.current = null;
        }
        if (cameraIntervalRef.current) clearInterval(cameraIntervalRef.current);
        stopScreenShare();

        // Notify socket
        if (socketRef.current) {
          const sock = socketRef.current as { emit: (e: string, d: unknown) => void };
          sock.emit("student-submit", {
            testId: currentTest.id,
            studentId: user.id,
            studentName: user.name,
          });
        }

        localStorage.removeItem(`testguard_timer_${currentTest.id}`);
        if (document.fullscreenElement) {
          await document.exitFullscreen?.();
        }

        navigate("student-results", {
          submissionId: data.id || data.submissionId || "",
        });
      } catch {
        toast.error("Network error. Please check your connection and try again.");
        setIsSubmitting(false);
        setShowSubmitDialog(false);
      }
    },
    [
      currentTest,
      user,
      isSubmitting,
      showSubmitDialog,
      questions,
      answers,
      testStartTime,
      navigate,
      stopScreenShare,
    ]
  );

  const confirmSubmit = () => {
    setShowSubmitDialog(false);
    handleSubmitTest(true);
  };

  // ===== Chat =====
  const handleSendChat = () => {
    if (!chatInput.trim() || !currentTest || !user) return;

    const message: ChatMessage = {
      id: crypto.randomUUID(),
      content: chatInput.trim(),
      senderId: user.id,
      senderName: user.name,
      testId: currentTest.id,
      receiverId: currentTest.teacherId,
      isBroadcast: false,
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    setChatMessages((prev) => [...prev, message]);

    // Send via socket
    if (socketRef.current) {
      const sock = socketRef.current as { emit: (e: string, d: unknown) => void };
      sock.emit("chat-message", {
        testId: currentTest.id,
        senderId: user.id,
        senderName: user.name,
        receiverId: currentTest.teacherId,
        content: chatInput.trim(),
        isBroadcast: false,
      });
    }

    setChatInput("");
  };

  if (!currentTest || !currentQuestion) return null;

  return (
    <div className="h-screen flex flex-col bg-background no-select overflow-hidden">
      {/* ===== Top Bar ===== */}
      <div
        className="flex items-center justify-between px-4 py-3 border-b shrink-0"
        style={{ backgroundColor: "#1A5F7A" }}
      >
        {/* Left: Test Title + Status indicators */}
        <div className="flex items-center gap-3 min-w-0">
          <Shield className="w-6 h-6 text-white shrink-0" />
          <div className="min-w-0">
            <h1 className="text-white font-semibold text-sm truncate">
              {currentTest.title}
            </h1>
            <p className="text-blue-200 text-xs">
              {answeredCount}/{totalQuestions} answered
            </p>
          </div>
          {/* Status indicators */}
          <div className="hidden sm:flex items-center gap-2 ml-2">
            <Badge
              variant="outline"
              className={`text-[10px] px-1.5 py-0 border ${
                cameraActive
                  ? "bg-green-500/20 text-green-300 border-green-400/40"
                  : "bg-red-500/20 text-red-300 border-red-400/40"
              }`}
            >
              <Camera className="w-2.5 h-2.5 mr-1" />
              {cameraActive ? "Camera On" : "Camera Off"}
            </Badge>
            <Badge
              variant="outline"
              className={`text-[10px] px-1.5 py-0 border ${
                screenActive
                  ? "bg-green-500/20 text-green-300 border-green-400/40"
                  : "bg-red-500/20 text-red-300 border-red-400/40"
              }`}
            >
              <MonitorUp className="w-2.5 h-2.5 mr-1" />
              {screenActive ? "Screen On" : "Screen Off"}
            </Badge>
            <Badge
              variant="outline"
              className={`text-[10px] px-1.5 py-0 border ${
                socketConnected
                  ? "bg-green-500/20 text-green-300 border-green-400/40"
                  : "bg-yellow-500/20 text-yellow-300 border-yellow-400/40"
              }`}
            >
              {socketConnected ? (
                <Wifi className="w-2.5 h-2.5 mr-1" />
              ) : (
                <WifiOff className="w-2.5 h-2.5 mr-1" />
              )}
              {socketConnected ? "Connected" : "Reconnecting..."}
            </Badge>
          </div>
        </div>

        {/* Center: Timer */}
        <div
          className={`flex items-center gap-2 px-4 py-1.5 rounded-full font-mono text-lg font-bold ${
            timeWarning ? "bg-red-500 animate-pulse" : "bg-white/20"
          }`}
        >
          <Clock className={`w-5 h-5 ${timeWarning ? "text-white" : "text-white"}`} />
          <span className={timeWarning ? "text-white" : "text-white"}>
            {formatTime(timeRemaining)}
          </span>
          {timeWarning && (
            <AlertTriangle className="w-4 h-4 text-white" />
          )}
        </div>

        {/* Right: Tab warnings + Submit */}
        <div className="flex items-center gap-3">
          {tabLimit > 0 && (
            <div className="hidden sm:flex items-center gap-1 text-xs text-blue-200">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>
                {Math.max(0, tabLimit - tabSwitchCount)} switches left
              </span>
            </div>
          )}

          <Button
            onClick={() => setShowSubmitDialog(true)}
            variant="secondary"
            size="sm"
            className="bg-white/20 hover:bg-white/30 text-white border-0 font-semibold"
          >
            Submit Test
          </Button>
        </div>
      </div>

      {/* ===== Main Content Area ===== */}
      <div className="flex flex-1 overflow-hidden">
        {/* ===== Left Sidebar: Question Navigator ===== */}
        <div className="hidden lg:flex flex-col w-16 xl:w-20 border-r bg-muted/30 shrink-0">
          <div className="p-2 border-b">
            <p className="text-[10px] text-center text-muted-foreground font-medium">
              QUESTIONS
            </p>
          </div>
          <ScrollArea className="flex-1">
            <div className="p-2 grid grid-cols-2 xl:grid-cols-1 gap-1.5 auto-rows-min content-start">
              {questions.map((q, idx) => (
                <QuestionNavButton
                  key={q.id}
                  index={idx}
                  question={q}
                  isAnswered={!!answers[q.id]}
                  isMarked={markedQuestions.has(q.id)}
                  isCurrent={idx === currentQuestionIndex}
                  onClick={() => setCurrentQuestionIndex(idx)}
                />
              ))}
            </div>
          </ScrollArea>
          {/* Legend */}
          <div className="p-2 border-t space-y-1 hidden xl:block">
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <div className="w-2.5 h-2.5 rounded bg-gray-300 dark:bg-gray-600" />
              <span>Unanswered</span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <div className="w-2.5 h-2.5 rounded bg-green-500" />
              <span>Answered</span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <div className="w-2.5 h-2.5 rounded bg-yellow-400" />
              <span>Marked</span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <div className="w-2.5 h-2.5 rounded bg-blue-600" />
              <span>Current</span>
            </div>
          </div>
        </div>

        {/* ===== Main: Question Display ===== */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Progress bar */}
          <div className="px-6 pt-4 shrink-0">
            <div className="flex items-center gap-3">
              <Progress value={progressPercent} className="flex-1 h-2" />
              <span className="text-xs text-muted-foreground font-medium w-16 text-right">
                {Math.round(progressPercent)}%
              </span>
            </div>
          </div>

          {/* Question Content */}
          <div className="flex-1 overflow-y-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentQuestion.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="max-w-3xl mx-auto px-6 py-6"
              >
                {/* Question Header */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <Badge
                      variant="outline"
                      className="text-sm font-semibold px-3 py-1"
                      style={{ color: "#1A5F7A", borderColor: "#1A5F7A" }}
                    >
                      Q{currentQuestionIndex + 1}
                    </Badge>
                    <Badge variant="secondary" className="text-xs">
                      {currentQuestion.type === "mcq"
                        ? "Multiple Choice"
                        : "Text Answer"}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {currentQuestion.points} point
                      {currentQuestion.points !== 1 ? "s" : ""}
                    </Badge>
                    <Button
                      variant={markedQuestions.has(currentQuestion.id) ? "default" : "outline"}
                      size="sm"
                      onClick={() => toggleMarked(currentQuestion.id)}
                      className={
                        markedQuestions.has(currentQuestion.id)
                          ? "bg-yellow-500 hover:bg-yellow-600 text-yellow-950 border-yellow-600"
                          : "border-yellow-400 text-yellow-600 hover:bg-yellow-50 hover:text-yellow-700"
                      }
                    >
                      <Flag className="w-3.5 h-3.5 mr-1" />
                      {markedQuestions.has(currentQuestion.id) ? "Marked" : "Mark"}
                    </Button>
                  </div>
                </div>

                {/* Question Text */}
                <h2 className="text-lg font-semibold mb-6 leading-relaxed">
                  {currentQuestion.text}
                </h2>

                {/* MCQ Options */}
                {currentQuestion.type === "mcq" && (
                  <div className="space-y-3">
                    {currentQuestion.options
                      .sort((a, b) => a.order - b.order)
                      .map((option) => {
                        const isSelected = answers[currentQuestion.id] === option.id;
                        return (
                          <motion.button
                            key={option.id}
                            type="button"
                            onClick={() =>
                              setAnswer(currentQuestion.id, option.id)
                            }
                            whileHover={{ scale: 1.01 }}
                            whileTap={{ scale: 0.99 }}
                            className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                              isSelected
                                ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30 shadow-sm"
                                : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 hover:bg-muted/50"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div
                                className={`flex items-center justify-center w-7 h-7 rounded-full border-2 shrink-0 transition-all ${
                                  isSelected
                                    ? "border-blue-500 bg-blue-500"
                                    : "border-gray-300 dark:border-gray-600"
                                }`}
                              >
                                {isSelected && (
                                  <Check className="w-4 h-4 text-white" />
                                )}
                              </div>
                              <span
                                className={`text-sm ${
                                  isSelected
                                    ? "font-medium text-blue-700 dark:text-blue-300"
                                    : "text-foreground"
                                }`}
                              >
                                {option.text}
                              </span>
                            </div>
                          </motion.button>
                        );
                      })}
                  </div>
                )}

                {/* Text Answer */}
                {currentQuestion.type === "text" && (
                  <Textarea
                    value={answers[currentQuestion.id] || ""}
                    onChange={(e) =>
                      setAnswer(currentQuestion.id, e.target.value)
                    }
                    placeholder="Type your answer here..."
                    className="min-h-[160px] text-sm resize-y"
                    onPaste={(e) => e.preventDefault()}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Bottom Navigation */}
          <div className="flex items-center justify-between px-6 py-4 border-t bg-background shrink-0">
            <Button
              variant="outline"
              onClick={() =>
                setCurrentQuestionIndex(
                  Math.max(0, currentQuestionIndex - 1)
                )
              }
              disabled={isFirstQuestion}
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Previous
            </Button>

            {/* Mobile question navigator */}
            <div className="flex lg:hidden items-center gap-1 overflow-x-auto max-w-[200px] px-2 py-1">
              {questions.map((q, idx) => (
                <QuestionNavButton
                  key={q.id}
                  index={idx}
                  question={q}
                  isAnswered={!!answers[q.id]}
                  isMarked={markedQuestions.has(q.id)}
                  isCurrent={idx === currentQuestionIndex}
                  onClick={() => setCurrentQuestionIndex(idx)}
                />
              ))}
            </div>

            <Button
              onClick={() => {
                if (isLastQuestion) {
                  setShowSubmitDialog(true);
                } else {
                  setCurrentQuestionIndex(
                    Math.min(totalQuestions - 1, currentQuestionIndex + 1)
                  );
                }
              }}
              className="text-white transition-colors"
              style={{ backgroundColor: "#1A5F7A" }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.backgroundColor = "#3A9DAF")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.backgroundColor = "#1A5F7A")
              }
            >
              {isLastQuestion ? (
                <>
                  Finish
                  <Check className="w-4 h-4 ml-1" />
                </>
              ) : (
                <>
                  Next
                  <ChevronRight className="w-4 h-4 ml-1" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* ===== Hidden video elements for capturing streams ===== */}
      {/* CRITICAL: Do NOT use className="hidden" (display:none) — it prevents video frame decoding,
          causing canvas.drawImage() to produce black frames. Use off-screen positioning instead. */}
      {/* Hidden videos for canvas frame capture (must be somewhat "visible" to render in some browsers) */}
      <video 
        ref={videoRef} 
        autoPlay 
        playsInline 
        muted 
        style={{ position: 'fixed', top: 0, left: 0, width: '1px', height: '1px', opacity: 0.01, pointerEvents: 'none', zIndex: -100 }} 
      />
      <video 
        ref={screenVideoRef} 
        autoPlay 
        playsInline 
        muted 
        style={{ position: 'fixed', top: 0, left: 0, width: '1px', height: '1px', opacity: 0.01, pointerEvents: 'none', zIndex: -100 }} 
      />
      <canvas ref={canvasRef} style={{ position: 'fixed', top: '-10000px', left: '-10000px' }} />
      <canvas ref={screenCanvasRef} style={{ position: 'fixed', top: '-10000px', left: '-10000px' }} />

      {/* ===== Camera Picture-in-Picture ===== */}
      <AnimatePresence>
        {cameraActive && showPiP && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="fixed bottom-6 left-6 z-50"
          >
            <div className="relative rounded-xl overflow-hidden border-2 border-white shadow-2xl"
              style={{ width: 180, height: 135 }}>
              <video
                ref={pipVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
                style={{ transform: "scaleX(-1)" }}
              />
              {/* Camera label */}
              <div className="absolute bottom-0 left-0 right-0 px-2 py-1 bg-black/60 flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <Camera className="w-3 h-3 text-green-400" />
                  <span className="text-[10px] text-white font-medium">Camera Active</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPiP(false)}
                  className="text-white/60 hover:text-white"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
              {/* Recording dot */}
              <div className="absolute top-2 left-2 flex items-center gap-1">
                <span className="inline-block w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                <span className="text-[9px] text-white font-medium bg-black/50 px-1 rounded">REC</span>
              </div>
            </div>
            {/* Minimized restore button */}
          </motion.div>
        )}
      </AnimatePresence>

      {/* PiP restore button when minimized */}
      {!showPiP && cameraActive && (
        <button
          type="button"
          onClick={() => setShowPiP(true)}
          className="fixed bottom-6 left-6 z-50 flex items-center gap-1.5 px-3 py-2 rounded-full bg-gray-900 text-white shadow-lg hover:bg-gray-800 transition-colors"
        >
          <Camera className="w-4 h-4" />
          <span className="text-xs font-medium">Show Camera</span>
        </button>
      )}

      {/* ===== Floating Chat Button & Panel ===== */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2">
        {/* Chat Panel */}
        <AnimatePresence>
          {isChatOpen && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="w-80 h-96 rounded-xl border shadow-2xl flex flex-col overflow-hidden bg-background"
            >
              {/* Chat Header */}
              <div
                className="flex items-center justify-between px-4 py-3 shrink-0"
                style={{ backgroundColor: "#1A5F7A" }}
              >
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-white" />
                  <span className="text-white text-sm font-semibold">
                    Chat with Teacher
                  </span>
                  {socketConnected && (
                    <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setIsChatOpen(false)}
                  className="text-white/70 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Chat Messages */}
              <ScrollArea className="flex-1 p-3">
                <div className="space-y-3">
                  {chatMessages.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-8">
                      No messages yet. Ask your teacher a question.
                    </p>
                  )}
                  {chatMessages.map((msg) => {
                    const isMine = msg.senderId === user?.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          isMine ? "items-end" : "items-start"
                        }`}
                      >
                        {!isMine && (
                          <span className="text-[10px] text-muted-foreground mb-0.5">
                            {msg.senderName || "Teacher"}
                          </span>
                        )}
                        <div
                          className={`max-w-[80%] px-3 py-2 rounded-lg text-sm ${
                            isMine
                              ? "bg-blue-600 text-white rounded-br-sm"
                              : "bg-muted rounded-bl-sm"
                          }`}
                        >
                          {msg.content}
                        </div>
                        <span className="text-[10px] text-muted-foreground mt-0.5">
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    );
                  })}
                  <div ref={chatEndRef} />
                </div>
              </ScrollArea>

              {/* Chat Input */}
              <div className="flex items-center gap-2 p-3 border-t shrink-0">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSendChat();
                  }}
                  placeholder="Type a message..."
                  className="flex-1 text-sm bg-muted rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
                />
                <Button
                  onClick={handleSendChat}
                  disabled={!chatInput.trim()}
                  size="sm"
                  className="shrink-0"
                  style={{ backgroundColor: "#1A5F7A" }}
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Chat Toggle Button */}
        <Button
          onClick={() => setIsChatOpen(!isChatOpen)}
          size="icon"
          className="rounded-full w-12 h-12 shadow-lg text-white transition-colors"
          style={{ backgroundColor: "#1A5F7A" }}
          onMouseEnter={(e) =>
            (e.currentTarget.style.backgroundColor = "#3A9DAF")
          }
          onMouseLeave={(e) =>
            (e.currentTarget.style.backgroundColor = "#1A5F7A")
          }
        >
          {isChatOpen ? (
            <X className="w-5 h-5" />
          ) : (
            <MessageSquare className="w-5 h-5" />
          )}
          {chatMessages.length > 0 && !isChatOpen && (
            <span className="absolute -top-1 -right-1 flex items-center justify-center w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold">
              {chatMessages.length}
            </span>
          )}
        </Button>
      </div>

      {/* ===== Tab Warning Dialog ===== */}
      <Dialog open={showTabWarning} onOpenChange={setShowTabWarning}>
        <DialogContent className="sm:max-w-md" showCloseButton={false}>
          <DialogHeader>
            <div className="flex flex-col items-center text-center">
              <div
                className="flex items-center justify-center w-14 h-14 rounded-full mb-3"
                style={{ backgroundColor: "#FEF3C7" }}
              >
                <AlertTriangle className="w-7 h-7 text-amber-500" />
              </div>
              <DialogTitle className="text-lg">
                Tab Switch Detected
              </DialogTitle>
            </div>
          </DialogHeader>
          <DialogDescription className="text-center">
            You have switched tabs during the test. This violation has been
            recorded. You have{" "}
            <span className="font-bold text-foreground">
              {Math.max(0, tabLimit - tabSwitchCount)} of {tabLimit}
            </span>{" "}
            warnings remaining. If you exceed this limit, your test will be
            automatically submitted.
          </DialogDescription>
          <DialogFooter className="sm:justify-center mt-2">
            <Button
              onClick={() => setShowTabWarning(false)}
              className="text-white"
              style={{ backgroundColor: "#1A5F7A" }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.backgroundColor = "#3A9DAF")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.backgroundColor = "#1A5F7A")
              }
            >
              I Understand
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Submit Confirmation Dialog ===== */}
      <Dialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex flex-col items-center text-center">
              <div
                className="flex items-center justify-center w-14 h-14 rounded-full mb-3"
                style={{ backgroundColor: "#E8F4F8" }}
              >
                <Shield className="w-7 h-7" style={{ color: "#1A5F7A" }} />
              </div>
              <DialogTitle className="text-lg">
                Submit Test?
              </DialogTitle>
            </div>
          </DialogHeader>
          <div className="space-y-3">
            <DialogDescription className="text-center">
              Are you sure you want to submit your test? This action cannot be
              undone.
            </DialogDescription>

            <Card className="border">
              <CardContent className="pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Answered</span>
                  <span className="font-medium">
                    {answeredCount} / {totalQuestions}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Unanswered</span>
                  <span className="font-medium">
                    {totalQuestions - answeredCount}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Marked for Review</span>
                  <span className="font-medium">
                    {markedQuestions.size}
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Time Spent</span>
                  <span className="font-medium">
                    {formatTime(
                      Math.floor((Date.now() - testStartTime) / 1000)
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Tab Violations</span>
                  <span className="font-medium">{tabSwitchCount}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Proctoring</span>
                  <span className="font-medium">
                    Camera {cameraActive ? "✓" : "✗"} | Screen {screenActive ? "✓" : "✗"}
                  </span>
                </div>
              </CardContent>
            </Card>

            {(totalQuestions - answeredCount > 0 || markedQuestions.size > 0) && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 dark:bg-amber-950/20 dark:border-amber-800">
                <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                <p className="text-sm text-amber-800 dark:text-amber-200">
                  {totalQuestions - answeredCount > 0 &&
                    `You have ${totalQuestions - answeredCount} unanswered question${
                      totalQuestions - answeredCount !== 1 ? "s" : ""
                    }.`}{" "}
                  {markedQuestions.size > 0 &&
                    `${markedQuestions.size} question${
                      markedQuestions.size !== 1 ? "s are" : " is"
                    } marked for review.`}
                </p>
              </div>
            )}
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setShowSubmitDialog(false)}
              disabled={isSubmitting}
            >
              Continue Test
            </Button>
            <Button
              onClick={confirmSubmit}
              disabled={isSubmitting}
              className="text-white"
              style={{ backgroundColor: "#1A5F7A" }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.backgroundColor = "#3A9DAF")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.backgroundColor = "#1A5F7A")
              }
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit Test"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Mandatory Fullscreen Overlay ===== */}
      <AnimatePresence>
        {!isFullscreen && !submittedRef.current && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex items-center justify-center p-6 text-center"
          >
            <div className="max-w-md w-full animate-in fade-in zoom-in duration-300">
              <div className="bg-red-500/10 border border-red-500/20 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-6">
                <Shield className="w-10 h-10 text-red-500" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-4">
                Fullscreen Mode Required
              </h2>
              <p className="text-gray-400 mb-8 leading-relaxed">
                To maintain test integrity, this exam must be taken in fullscreen mode. 
                Exiting fullscreen is recorded as a violation.
              </p>
              <Button
                size="lg"
                onClick={requestFullscreen}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold h-14 rounded-xl shadow-xl shadow-blue-600/20 group"
              >
                Enter Fullscreen to Continue
                <ChevronRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Button>
              <p className="mt-6 text-xs text-gray-500">
                Test ID: {currentTest.id} | Student: {user.name}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
