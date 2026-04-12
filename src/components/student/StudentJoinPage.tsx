"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Shield,
  ArrowLeft,
  Loader2,
  Search,
  Link,
  Lock,
  Clock,
  BookOpen,
  User,
  AlertCircle,
  CheckCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import type { Test } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export default function StudentJoinPage() {
  const {
    user,
    isAuthenticated,
    setUser,
    navigate,
    setCurrentTest,
    currentTest,
    viewParams,
  } = useAppStore();

  // Join mode
  const [joinMode, setJoinMode] = useState<"code" | "url">("code");
  const [roomCode, setRoomCode] = useState("");
  const [testUrl, setTestUrl] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordVerified, setPasswordVerified] = useState(false);
  const [step, setStep] = useState<"input" | "loading" | "found" | "not-found" | "error" | "status-error">(
    "input"
  );
  const [statusMessage, setStatusMessage] = useState("");

  // Quick login form
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [isLoginLoading, setIsLoginLoading] = useState(false);

  // Join loading
  const [isJoining, setIsJoining] = useState(false);

  // Pre-fill room code from URL params
  useEffect(() => {
    if (viewParams?.code) {
      setRoomCode(viewParams.code.toUpperCase());
    }
  }, [viewParams]);

  const fetchTest = useCallback(async (isPolling = false) => {
    if (!isPolling) setStep("loading");

    try {
      let code = "";
      if (joinMode === "code") {
        code = roomCode.trim().toUpperCase();
        if (!code) return;
      } else {
        try {
          const urlObj = new URL(testUrl);
          code = (urlObj.searchParams.get("code") || "").toUpperCase();
          if (!code) return;
        } catch {
          code = testUrl.trim().toUpperCase();
          if (!code) return;
        }
      }

      const res = await fetch(`/api/tests?roomCode=${code}`);

      if (!res.ok) {
        if (!isPolling) setStep("not-found");
        return;
      }

      const data = await res.json();

      if (!data || (Array.isArray(data) && data.length === 0)) {
        if (!isPolling) setStep("not-found");
        return;
      }

      const test: Test = Array.isArray(data) ? data[0] : data;
      setCurrentTest(test);

      // Check test status
      if (test.status === "draft") {
        setStatusMessage("This test is still being prepared by the teacher. Please wait for it to be published.");
        setStep("status-error");
        return;
      }

      if (test.status === "completed") {
        setStatusMessage("This test has already ended. Submissions are no longer accepted.");
        setStep("status-error");
        return;
      }

      // Check scheduled times — but if teacher manually started the test (active), allow entry
      if (test.status !== "active" && test.scheduledStart && new Date(test.scheduledStart) > new Date()) {
        const startTime = new Date(test.scheduledStart).toLocaleString();
        setStatusMessage(`This test has not started yet. It is scheduled to begin at ${startTime}.`);
        setStep("status-error");
        return;
      }

      // If test is active, allow even if scheduledEnd has passed (teacher override)
      if (test.status !== "active" && test.scheduledEnd && new Date(test.scheduledEnd) < new Date()) {
        setStatusMessage("The time limit for this test has passed. Submissions are no longer accepted.");
        setStep("status-error");
        return;
      }

      // Test is available — navigate to setup/join
      setStep("found");
      if (test.password) {
        setPasswordVerified(false);
      } else {
        setPasswordVerified(true);
      }
    } catch {
      if (!isPolling) {
        toast.error("Failed to connect. Please check your internet connection.");
        setStep("error");
      }
    }
  }, [joinMode, roomCode, testUrl, setCurrentTest]);

  // Poll for test status when waiting (every 5 seconds)
  useEffect(() => {
    if (step === "status-error") {
      const interval = setInterval(() => {
        fetchTest(true);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [step, fetchTest]);

  const handleJoinClick = () => {
    fetchTest();
  };

  const handleVerifyPassword = () => {
    if (!currentTest) return;
    if (passwordInput !== currentTest.password) {
      toast.error("Incorrect password. Please try again.");
      return;
    }
    setPasswordVerified(true);
    toast.success("Password verified!");
  };

  const handleQuickLogin = async () => {
    if (!loginEmail || !loginPassword) {
      toast.error("Please enter your email and password");
      return;
    }

    setIsLoginLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Login failed. Please try again.");
        return;
      }

      setUser(data);
      toast.success("Logged in successfully!");
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsLoginLoading(false);
    }
  };

  const handleJoinTest = () => {
    if (!currentTest) return;

    setIsJoining(true);

    // Small delay for UX
    setTimeout(() => {
      navigate("student-setup", { testId: currentTest.id });
    }, 300);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      if (step === "input") {
        handleJoinClick();
      } else if (step === "found" && currentTest?.password && !passwordVerified) {
        handleVerifyPassword();
      }
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-12"
      style={{ backgroundColor: "#F5F7FA" }}
    >
      <div className="w-full max-w-lg space-y-6">
        {/* Branding */}
        <motion.div
          className="flex flex-col items-center gap-2"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div
            className="flex items-center justify-center w-14 h-14 rounded-2xl"
            style={{ backgroundColor: "#1A5F7A" }}
          >
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1
            className="text-2xl font-bold tracking-tight"
            style={{ color: "#1A5F7A" }}
          >
            TestGuard
          </h1>
          <p className="text-sm text-muted-foreground">
            Join a test session to get started
          </p>
        </motion.div>

        {/* Main Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            {/* Step: Input Room Code or URL */}
            {step === "input" && (
              <Card className="shadow-lg border-0">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xl text-center">Join a Test</CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  {/* Toggle Join Mode */}
                  <div className="flex rounded-lg border p-1">
                    <button
                      type="button"
                      onClick={() => setJoinMode("code")}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-md text-sm font-medium transition-all ${
                        joinMode === "code"
                          ? "text-white shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                      style={
                        joinMode === "code"
                          ? { backgroundColor: "#1A5F7A" }
                          : undefined
                      }
                    >
                      <Search className="w-4 h-4" />
                      Room Code
                    </button>
                    <button
                      type="button"
                      onClick={() => setJoinMode("url")}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-md text-sm font-medium transition-all ${
                        joinMode === "url"
                          ? "text-white shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                      style={
                        joinMode === "url"
                          ? { backgroundColor: "#1A5F7A" }
                          : undefined
                      }
                    >
                      <Link className="w-4 h-4" />
                      Test URL
                    </button>
                  </div>

                  {joinMode === "code" ? (
                    <div className="space-y-2">
                      <Label htmlFor="roomCode">Room Code</Label>
                      <Input
                        id="roomCode"
                        placeholder="e.g. ABC123"
                        value={roomCode}
                        onChange={(e) =>
                          setRoomCode(e.target.value.toUpperCase().slice(0, 6))
                        }
                        onKeyDown={handleKeyDown}
                        maxLength={6}
                        className="h-12 text-center text-xl font-mono tracking-widest uppercase"
                        autoFocus
                      />
                      <p className="text-xs text-muted-foreground text-center">
                        Enter the 6-character code provided by your teacher
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Label htmlFor="testUrl">Test URL</Label>
                      <Input
                        id="testUrl"
                        type="url"
                        placeholder="https://testguard.app/join?code=ABC123"
                        value={testUrl}
                        onChange={(e) => setTestUrl(e.target.value)}
                        onKeyDown={handleKeyDown}
                        className="h-11"
                        autoFocus
                      />
                      <p className="text-xs text-muted-foreground">
                        Paste the full test URL or room code
                      </p>
                    </div>
                  )}

                  <Button
                    onClick={handleJoinClick}
                    disabled={
                      joinMode === "code"
                        ? roomCode.length !== 6
                        : !testUrl.trim()
                    }
                    className="w-full h-11 text-white font-semibold transition-colors"
                    style={{ backgroundColor: "#1A5F7A" }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.backgroundColor = "#3A9DAF")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.backgroundColor = "#1A5F7A")
                    }
                  >
                    <Search className="mr-2 h-4 w-4" />
                    Find Test
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Step: Loading */}
            {step === "loading" && (
              <Card className="shadow-lg border-0">
                <CardContent className="flex flex-col items-center justify-center py-12 gap-4">
                  <Loader2
                    className="w-10 h-10 animate-spin"
                    style={{ color: "#1A5F7A" }}
                  />
                  <p className="text-muted-foreground text-sm">
                    Looking for test...
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Step: Test Found */}
            {step === "found" && currentTest && (
              <Card className="shadow-lg border-0">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">Test Found</CardTitle>
                    <Badge
                      variant="outline"
                      className="text-xs"
                      style={{ color: "#1A5F7A", borderColor: "#1A5F7A" }}
                    >
                      {currentTest.status === "active" ? "Live Now" : "Published"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Test Info */}
                  <div className="rounded-lg border p-4 space-y-3" style={{ backgroundColor: "#F5F7FA" }}>
                    <h3 className="font-semibold text-base">{currentTest.title}</h3>
                    {currentTest.description && (
                      <p className="text-sm text-muted-foreground">
                        {currentTest.description}
                      </p>
                    )}
                    <Separator />
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <BookOpen className="w-4 h-4" />
                        <span>{currentTest.subject || "General"}</span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Clock className="w-4 h-4" />
                        <span>{currentTest.duration} minutes</span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <User className="w-4 h-4" />
                        <span>{currentTest.questions?.length || 0} questions</span>
                      </div>
                      {currentTest.password && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Lock className="w-4 h-4" />
                          <span>Password protected</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Password Input (if required and not verified) */}
                  {currentTest.password && !passwordVerified && (
                    <motion.div
                      className="space-y-3"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                    >
                      <Label htmlFor="testPassword">Test Password</Label>
                      <div className="relative">
                        <Input
                          id="testPassword"
                          type={showPassword ? "text" : "password"}
                          placeholder="Enter test password"
                          value={passwordInput}
                          onChange={(e) => setPasswordInput(e.target.value)}
                          onKeyDown={handleKeyDown}
                          className="h-11 pr-10"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      <Button
                        onClick={handleVerifyPassword}
                        disabled={!passwordInput}
                        className="w-full h-10"
                        variant="outline"
                        style={{ borderColor: "#1A5F7A", color: "#1A5F7A" }}
                      >
                        <Lock className="mr-2 h-4 w-4" />
                        Verify Password
                      </Button>
                    </motion.div>
                  )}

                  {/* Auth Gate: Quick login or Join */}
                  {passwordVerified && (
                    <AnimatePresence mode="wait">
                      {!isAuthenticated ? (
                        <motion.div
                          key="login-form"
                          className="space-y-4"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                        >
                          <Separator />
                          <div className="space-y-2">
                            <p className="text-sm font-medium text-center">
                              Sign in to join this test
                            </p>
                            <div className="space-y-3">
                              <div className="space-y-2">
                                <Label htmlFor="loginEmail">Email</Label>
                                <Input
                                  id="loginEmail"
                                  type="email"
                                  placeholder="you@example.com"
                                  value={loginEmail}
                                  onChange={(e) => setLoginEmail(e.target.value)}
                                  className="h-11"
                                  autoFocus
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="loginPassword">Password</Label>
                                <Input
                                  id="loginPassword"
                                  type="password"
                                  placeholder="Enter your password"
                                  value={loginPassword}
                                  onChange={(e) =>
                                    setLoginPassword(e.target.value)
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") handleQuickLogin();
                                  }}
                                  className="h-11"
                                />
                              </div>
                              <Button
                                onClick={handleQuickLogin}
                                disabled={
                                  isLoginLoading ||
                                  !loginEmail ||
                                  !loginPassword
                                }
                                className="w-full h-11 text-white font-semibold transition-colors"
                                style={{ backgroundColor: "#1A5F7A" }}
                                onMouseEnter={(e) =>
                                  (e.currentTarget.style.backgroundColor =
                                    "#3A9DAF")
                                }
                                onMouseLeave={(e) =>
                                  (e.currentTarget.style.backgroundColor =
                                    "#1A5F7A")
                                }
                              >
                                {isLoginLoading ? (
                                  <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Logging in...
                                  </>
                                ) : (
                                  "Join & Start"
                                )}
                              </Button>
                            </div>
                          </div>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="join-button"
                          className="space-y-3"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                        >
                          <Separator />
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <CheckCircle className="w-4 h-4 text-green-500" />
                            <span>
                              Signed in as{" "}
                              <span className="font-medium text-foreground">
                                {user?.name || user?.email}
                              </span>
                            </span>
                          </div>
                          <Button
                            onClick={handleJoinTest}
                            disabled={isJoining}
                            className="w-full h-11 text-white font-semibold transition-colors"
                            style={{ backgroundColor: "#1A5F7A" }}
                            onMouseEnter={(e) =>
                              (e.currentTarget.style.backgroundColor =
                                "#3A9DAF")
                            }
                            onMouseLeave={(e) =>
                              (e.currentTarget.style.backgroundColor =
                                "#1A5F7A")
                            }
                          >
                            {isJoining ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Joining...
                              </>
                            ) : (
                              <>
                                <CheckCircle className="mr-2 h-4 w-4" />
                                Join Test
                              </>
                            )}
                          </Button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Step: Not Found */}
            {step === "not-found" && (
              <Card className="shadow-lg border-0">
                <CardContent className="flex flex-col items-center justify-center py-10 gap-4">
                  <div
                    className="flex items-center justify-center w-14 h-14 rounded-full"
                    style={{ backgroundColor: "#FEF2F2" }}
                  >
                    <AlertCircle className="w-7 h-7 text-red-500" />
                  </div>
                  <div className="text-center space-y-1">
                    <h3 className="font-semibold text-lg">Test Not Found</h3>
                    <p className="text-sm text-muted-foreground">
                      No test matches the code you entered. Please double-check
                      and try again.
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setStep("input");
                        setPasswordInput("");
                        setPasswordVerified(false);
                      }}
                    >
                      Try Again
                    </Button>
                    <Button
                      onClick={() => navigate("login")}
                      className="text-white"
                      style={{ backgroundColor: "#1A5F7A" }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.backgroundColor = "#3A9DAF")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.backgroundColor = "#1A5F7A")
                      }
                    >
                      Sign In
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Step: Status Error — with auto-polling indicator */}
            {step === "status-error" && (
              <Card className="shadow-lg border-0">
                <CardContent className="flex flex-col items-center justify-center py-10 gap-4">
                  <div
                    className="flex items-center justify-center w-14 h-14 rounded-full"
                    style={{ backgroundColor: "#FFF7ED" }}
                  >
                    <AlertCircle className="w-7 h-7 text-amber-500" />
                  </div>
                  <div className="text-center space-y-1">
                    <h3 className="font-semibold text-lg">Test Unavailable</h3>
                    <p className="text-sm text-muted-foreground max-w-sm">
                      {statusMessage}
                    </p>
                  </div>
                  {/* Auto-refresh indicator */}
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span>Auto-checking for test availability...</span>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setStep("input");
                      setPasswordInput("");
                      setPasswordVerified(false);
                      setCurrentTest(null);
                    }}
                  >
                    Go Back
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Step: Network Error */}
            {step === "error" && (
              <Card className="shadow-lg border-0">
                <CardContent className="flex flex-col items-center justify-center py-10 gap-4">
                  <div
                    className="flex items-center justify-center w-14 h-14 rounded-full"
                    style={{ backgroundColor: "#FEF2F2" }}
                  >
                    <AlertCircle className="w-7 h-7 text-red-500" />
                  </div>
                  <div className="text-center space-y-1">
                    <h3 className="font-semibold text-lg">Connection Error</h3>
                    <p className="text-sm text-muted-foreground">
                      Something went wrong. Please check your connection and try
                      again.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setStep("input");
                      setPasswordInput("");
                      setPasswordVerified(false);
                    }}
                  >
                    Try Again
                  </Button>
                </CardContent>
              </Card>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Back to Home */}
        <div className="text-center">
          <button
            type="button"
            onClick={() => {
              setCurrentTest(null);
              navigate("landing");
            }}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}
