"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Shield,
  Camera,
  Monitor,
  CheckCircle,
  AlertTriangle,
  Clock,
  ArrowLeft,
  Eye,
  Lock,
  X,
  Check,
  Loader2,
  Wifi,
  WifiOff,
  RefreshCw,
  AlertCircle,
  BookOpen,
  ChevronRight,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";

type SetupStep = 1 | 2 | 3 | 4;

interface SystemCheck {
  internet: boolean;
  camera: boolean;
  screenShare: boolean;
}

export default function StudentSetupPage() {
  const { currentTest, setCurrentTest, navigate, setTimeRemaining, resetTestState } =
    useAppStore();
  const [currentStep, setCurrentStep] = useState<SetupStep>(1);
  const [systemChecks, setSystemChecks] = useState<SystemCheck>({
    internet: false,
    camera: false,
    screenShare: false,
  });
  const [isCheckingSystem, setIsCheckingSystem] = useState(false);

  // Step 2: Camera
  const [cameraGranted, setCameraGranted] = useState(false);
  const [isRequestingCamera, setIsRequestingCamera] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Step 3: Agreements
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreeInstructions, setAgreeInstructions] = useState(false);

  // Redirect if no test
  useEffect(() => {
    if (!currentTest) {
      navigate("student-join");
    }
  }, [currentTest, navigate]);

  // Reset test state on mount
  useEffect(() => {
    resetTestState();
  }, [resetTestState]);

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // ===== Step 1: System Requirements Check =====
  const runSystemChecks = useCallback(async () => {
    setIsCheckingSystem(true);
    const checks: SystemCheck = {
      internet: false,
      camera: false,
      screenShare: false,
    };

    // Internet check
    checks.internet = navigator.onLine;

    // Camera check
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
        const devices = await navigator.mediaDevices.enumerateDevices();
        checks.camera = devices.some(
          (d) => d.kind === "videoinput" || d.kind === "audioinput"
        );
      }
    } catch {
      checks.camera = false;
    }

    // Screen share check
    checks.screenShare = !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia);

    setSystemChecks(checks);
    setIsCheckingSystem(false);
  }, []);

  useEffect(() => {
    runSystemChecks();
  }, [runSystemChecks]);

  const allChecksPassed =
    systemChecks.internet && systemChecks.camera && systemChecks.screenShare;

  // ===== Step 2: Camera Permission =====
  const requestCameraAccess = async () => {
    setIsRequestingCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      setCameraGranted(true);
      toast.success("Camera and microphone access granted!");
    } catch (err) {
      const error = err as DOMException;
      if (error.name === "NotAllowedError") {
        toast.error(
          "Camera permission was denied. Please allow camera access in your browser settings."
        );
      } else if (error.name === "NotFoundError") {
        toast.error("No camera or microphone found on this device.");
      } else {
        toast.error("Failed to access camera. Please try again.");
      }
    } finally {
      setIsRequestingCamera(false);
    }
  };

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraGranted(false);
  };

  // ===== Step 4: Begin Test =====
  const handleBeginTest = () => {
    if (!currentTest) return;
    if (!agreeTerms || !agreeInstructions) return;

    // Set time remaining in seconds
    setTimeRemaining(currentTest.duration * 60);

    // Keep camera stream active by not stopping it
    navigate("student-test", { testId: currentTest.id });
  };

  const canProceedToNextStep = () => {
    switch (currentStep) {
      case 1:
        return allChecksPassed;
      case 2:
        return cameraGranted;
      case 3:
        return agreeTerms && agreeInstructions;
      case 4:
        return true;
      default:
        return false;
    }
  };

  const handleNextStep = () => {
    if (currentStep < 4) {
      setCurrentStep((prev) => (prev + 1) as SetupStep);
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as SetupStep);
    }
  };

  const stepLabels = ["System Check", "Camera Setup", "Instructions", "Ready"];

  if (!currentTest) return null;

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-12"
      style={{ backgroundColor: "#F5F7FA" }}
    >
      <div className="w-full max-w-2xl space-y-6">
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
            Pre-test setup &mdash; {currentTest.title}
          </p>
        </motion.div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center gap-2">
          {stepLabels.map((label, idx) => {
            const stepNum = (idx + 1) as SetupStep;
            const isActive = stepNum === currentStep;
            const isCompleted = stepNum < currentStep;
            return (
              <div key={stepNum} className="flex items-center gap-2">
                <div className="flex flex-col items-center gap-1">
                  <div
                    className={`flex items-center justify-center w-8 h-8 rounded-full text-xs font-semibold transition-all ${
                      isActive
                        ? "text-white"
                        : isCompleted
                          ? "text-white"
                          : "bg-muted text-muted-foreground"
                    }`}
                    style={
                      isActive || isCompleted
                        ? { backgroundColor: "#1A5F7A" }
                        : undefined
                    }
                  >
                    {isCompleted ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      stepNum
                    )}
                  </div>
                  <span
                    className={`text-xs hidden sm:block ${
                      isActive ? "font-medium" : "text-muted-foreground"
                    }`}
                    style={isActive ? { color: "#1A5F7A" } : undefined}
                  >
                    {label}
                  </span>
                </div>
                {idx < stepLabels.length - 1 && (
                  <div
                    className={`w-8 sm:w-16 h-0.5 transition-all ${
                      stepNum < currentStep
                        ? "bg-[#1A5F7A]"
                        : "bg-muted"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Step Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            {/* ===== Step 1: System Requirements ===== */}
            {currentStep === 1 && (
              <Card className="shadow-lg border-0">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Monitor className="w-5 h-5" style={{ color: "#1A5F7A" }} />
                    System Requirements Check
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    We need to verify your system meets the requirements before
                    starting the test.
                  </p>

                  <div className="space-y-3">
                    {/* Internet */}
                    <div
                      className={`flex items-center justify-between p-3 rounded-lg border ${
                        systemChecks.internet
                          ? "bg-green-50 border-green-200 dark:bg-green-950/20 dark:border-green-800"
                          : "bg-red-50 border-red-200 dark:bg-red-950/20 dark:border-red-800"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {systemChecks.internet ? (
                          <Wifi className="w-5 h-5 text-green-600" />
                        ) : (
                          <WifiOff className="w-5 h-5 text-red-600" />
                        )}
                        <div>
                          <p className="text-sm font-medium">
                            Internet Connection
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Required for submitting answers
                          </p>
                        </div>
                      </div>
                      {systemChecks.internet ? (
                        <CheckCircle className="w-5 h-5 text-green-600" />
                      ) : (
                        <X className="w-5 h-5 text-red-600" />
                      )}
                    </div>

                    {/* Camera */}
                    <div
                      className={`flex items-center justify-between p-3 rounded-lg border ${
                        systemChecks.camera
                          ? "bg-green-50 border-green-200 dark:bg-green-950/20 dark:border-green-800"
                          : "bg-red-50 border-red-200 dark:bg-red-950/20 dark:border-red-800"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Camera
                          className={`w-5 h-5 ${
                            systemChecks.camera
                              ? "text-green-600"
                              : "text-red-600"
                          }`}
                        />
                        <div>
                          <p className="text-sm font-medium">
                            Camera & Microphone
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Required for proctoring
                          </p>
                        </div>
                      </div>
                      {systemChecks.camera ? (
                        <CheckCircle className="w-5 h-5 text-green-600" />
                      ) : (
                        <X className="w-5 h-5 text-red-600" />
                      )}
                    </div>

                    {/* Screen Share */}
                    <div
                      className={`flex items-center justify-between p-3 rounded-lg border ${
                        systemChecks.screenShare
                          ? "bg-green-50 border-green-200 dark:bg-green-950/20 dark:border-green-800"
                          : "bg-red-50 border-red-200 dark:bg-red-950/20 dark:border-red-800"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Monitor
                          className={`w-5 h-5 ${
                            systemChecks.screenShare
                              ? "text-green-600"
                              : "text-red-600"
                          }`}
                        />
                        <div>
                          <p className="text-sm font-medium">Screen Sharing</p>
                          <p className="text-xs text-muted-foreground">
                            {currentTest.requireScreen
                              ? "Required by teacher for monitoring"
                              : "Available (optional)"}
                          </p>
                        </div>
                      </div>
                      {systemChecks.screenShare ? (
                        <CheckCircle className="w-5 h-5 text-green-600" />
                      ) : (
                        <X className="w-5 h-5 text-red-600" />
                      )}
                    </div>
                  </div>

                  {!allChecksPassed && (
                    <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 dark:bg-amber-950/20 dark:border-amber-800">
                      <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                      <p className="text-sm text-amber-800 dark:text-amber-200">
                        Some requirements were not met. Please ensure your device
                        meets all requirements before proceeding.
                      </p>
                    </div>
                  )}

                  {allChecksPassed && (
                    <div className="flex items-start gap-2 p-3 rounded-lg bg-green-50 border border-green-200 dark:bg-green-950/20 dark:border-green-800">
                      <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 shrink-0" />
                      <p className="text-sm text-green-800 dark:text-green-200">
                        All system requirements are met! You&apos;re good to go.
                      </p>
                    </div>
                  )}

                  <Button
                    variant="outline"
                    onClick={runSystemChecks}
                    disabled={isCheckingSystem}
                    className="w-full"
                  >
                    {isCheckingSystem ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <RefreshCw className="mr-2 h-4 w-4" />
                    )}
                    Re-check System
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* ===== Step 2: Camera & Microphone ===== */}
            {currentStep === 2 && (
              <Card className="shadow-lg border-0">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Camera className="w-5 h-5" style={{ color: "#1A5F7A" }} />
                    Camera & Microphone Setup
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Please grant camera and microphone permissions so we can
                    monitor the test session.
                  </p>

                  {!cameraGranted ? (
                    <div className="space-y-4">
                      {/* Request Camera Button */}
                      <div className="flex flex-col items-center justify-center py-8 rounded-lg border-2 border-dashed bg-muted/30">
                        <div
                          className="flex items-center justify-center w-16 h-16 rounded-full mb-3"
                          style={{ backgroundColor: "#E8F4F8" }}
                        >
                          <Camera
                            className="w-8 h-8"
                            style={{ color: "#1A5F7A" }}
                          />
                        </div>
                        <p className="text-sm text-muted-foreground mb-3">
                          Click below to enable your camera and microphone
                        </p>
                        <Button
                          onClick={requestCameraAccess}
                          disabled={isRequestingCamera}
                          className="text-white font-semibold transition-colors"
                          style={{ backgroundColor: "#1A5F7A" }}
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.backgroundColor = "#3A9DAF")
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.backgroundColor = "#1A5F7A")
                          }
                        >
                          {isRequestingCamera ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Requesting Access...
                            </>
                          ) : (
                            <>
                              <Camera className="mr-2 h-4 w-4" />
                              Enable Camera & Microphone
                            </>
                          )}
                        </Button>
                      </div>

                      {/* Can't provide camera */}
                      <div className="text-center">
                        <button
                          type="button"
                          disabled
                          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground/50 cursor-not-allowed"
                        >
                          <AlertCircle className="w-3 h-3" />
                          I can&apos;t provide camera access (contact teacher)
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {/* Video Preview */}
                      <div className="relative rounded-lg overflow-hidden border bg-black">
                        <video
                          ref={videoRef}
                          autoPlay
                          playsInline
                          muted
                          className="w-full h-48 object-cover"
                        />
                        <div className="absolute top-2 left-2">
                          <Badge
                            variant="secondary"
                            className="bg-green-500 text-white text-xs"
                          >
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Camera Active
                          </Badge>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 p-3 rounded-lg bg-green-50 border border-green-200 dark:bg-green-950/20 dark:border-green-800">
                        <CheckCircle className="w-4 h-4 text-green-600 shrink-0" />
                        <p className="text-sm text-green-800 dark:text-green-200">
                          Camera and microphone are working properly.
                        </p>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={stopCameraStream}
                        className="w-full"
                      >
                        <RefreshCw className="mr-2 h-4 w-4" />
                        Re-select Camera
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* ===== Step 3: Test Instructions ===== */}
            {currentStep === 3 && (
              <Card className="shadow-lg border-0">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <BookOpen
                      className="w-5 h-5"
                      style={{ color: "#1A5F7A" }}
                    />
                    Test Instructions
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  {/* Test Summary */}
                  <div
                    className="rounded-lg border p-4 space-y-3"
                    style={{ backgroundColor: "#F5F7FA" }}
                  >
                    <h3 className="font-semibold text-base">
                      {currentTest.title}
                    </h3>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Clock className="w-4 h-4" />
                        <span>{currentTest.duration} minutes</span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <BookOpen className="w-4 h-4" />
                        <span>
                          {currentTest.questions?.length || 0} questions
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Rules */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold">Test Rules</h4>
                    <div className="space-y-2">
                      <div className="flex items-start gap-2 p-3 rounded-lg border">
                        <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                        <div className="text-sm">
                          <p className="font-medium">Tab Switching</p>
                          <p className="text-muted-foreground">
                            You are allowed a maximum of{" "}
                            <span className="font-semibold text-foreground">
                              {currentTest.tabLimit} tab switch
                              {currentTest.tabLimit !== 1 ? "es" : ""}
                            </span>
                            . Exceeding this limit will result in automatic test
                            submission.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2 p-3 rounded-lg border">
                        <Eye className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "#1A5F7A" }} />
                        <div className="text-sm">
                          <p className="font-medium">Fullscreen Mode</p>
                          <p className="text-muted-foreground">
                            The test must be taken in fullscreen mode. If you exit
                            fullscreen, you will be prompted to re-enter it.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2 p-3 rounded-lg border">
                        <Lock className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "#1A5F7A" }} />
                        <div className="text-sm">
                          <p className="font-medium">Copy & Paste Disabled</p>
                          <p className="text-muted-foreground">
                            Copy, cut, and paste operations are disabled during
                            the test to maintain academic integrity.
                          </p>
                        </div>
                      </div>

                      {currentTest.requireScreen && (
                        <div className="flex items-start gap-2 p-3 rounded-lg border">
                          <Monitor
                            className="w-4 h-4 mt-0.5 shrink-0"
                            style={{ color: "#1A5F7A" }}
                          />
                          <div className="text-sm">
                            <p className="font-medium">Screen Recording</p>
                            <p className="text-muted-foreground">
                              Your screen may be monitored throughout the test.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Agreements */}
                  <Separator />
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <Checkbox
                        id="terms"
                        checked={agreeTerms}
                        onCheckedChange={(checked) =>
                          setAgreeTerms(checked === true)
                        }
                        className="mt-0.5"
                      />
                      <Label
                        htmlFor="terms"
                        className="text-sm leading-relaxed cursor-pointer"
                      >
                        I agree to the{" "}
                        <span
                          className="font-medium underline"
                          style={{ color: "#1A5F7A" }}
                        >
                          monitoring terms and conditions
                        </span>
                        , including video and screen recording during the test
                        session.
                      </Label>
                    </div>

                    <div className="flex items-start gap-3">
                      <Checkbox
                        id="instructions"
                        checked={agreeInstructions}
                        onCheckedChange={(checked) =>
                          setAgreeInstructions(checked === true)
                        }
                        className="mt-0.5"
                      />
                      <Label
                        htmlFor="instructions"
                        className="text-sm leading-relaxed cursor-pointer"
                      >
                        I have read and understand the test instructions, rules,
                        and consequences of violating them.
                      </Label>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* ===== Step 4: Ready ===== */}
            {currentStep === 4 && (
              <Card className="shadow-lg border-0">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <CheckCircle
                      className="w-5 h-5"
                      style={{ color: "#1A5F7A" }}
                    />
                    Ready to Begin
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground">
                    All checks have passed. Review the summary below and click
                    begin when you&apos;re ready.
                  </p>

                  {/* Readiness Checklist */}
                  <div className="space-y-2">
                    {[
                      {
                        label: "System requirements verified",
                        done: allChecksPassed,
                      },
                      {
                        label: "Camera & microphone enabled",
                        done: cameraGranted,
                      },
                      {
                        label: "Test instructions reviewed",
                        done: agreeInstructions,
                      },
                      {
                        label: "Terms and conditions accepted",
                        done: agreeTerms,
                      },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="flex items-center gap-2 p-2 rounded-lg"
                      >
                        {item.done ? (
                          <CheckCircle className="w-4 h-4 text-green-600" />
                        ) : (
                          <X className="w-4 h-4 text-red-500" />
                        )}
                        <span className="text-sm">{item.label}</span>
                      </div>
                    ))}
                  </div>

                  <Separator />

                  {/* Test Quick Info */}
                  <div
                    className="rounded-lg border p-4 grid grid-cols-3 gap-4 text-center"
                    style={{ backgroundColor: "#F5F7FA" }}
                  >
                    <div>
                      <p className="text-2xl font-bold" style={{ color: "#1A5F7A" }}>
                        {currentTest.questions?.length || 0}
                      </p>
                      <p className="text-xs text-muted-foreground">Questions</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold" style={{ color: "#1A5F7A" }}>
                        {currentTest.duration}
                      </p>
                      <p className="text-xs text-muted-foreground">Minutes</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold" style={{ color: "#1A5F7A" }}>
                        {currentTest.tabLimit}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Max Switches
                      </p>
                    </div>
                  </div>

                  {/* Begin Button */}
                  <Button
                    onClick={handleBeginTest}
                    disabled={
                      !allChecksPassed ||
                      !cameraGranted ||
                      !agreeTerms ||
                      !agreeInstructions
                    }
                    className="w-full h-12 text-white text-lg font-semibold transition-colors"
                    style={{ backgroundColor: "#1A5F7A" }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.backgroundColor = "#3A9DAF")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.backgroundColor = "#1A5F7A")
                    }
                  >
                    <Shield className="mr-2 h-5 w-5" />
                    Begin Test
                  </Button>
                </CardContent>
              </Card>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={() => {
              if (currentStep === 1) {
                setCurrentTest(null);
                navigate("student-join");
              } else {
                handlePrevStep();
              }
            }}
            className="text-muted-foreground"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            {currentStep === 1 ? "Back to Join" : "Previous"}
          </Button>

          {currentStep < 4 && (
            <Button
              onClick={handleNextStep}
              disabled={!canProceedToNextStep()}
              className="text-white transition-colors"
              style={{ backgroundColor: "#1A5F7A" }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.backgroundColor = "#3A9DAF")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.backgroundColor = "#1A5F7A")
              }
            >
              Next
              <ChevronRight className="ml-2 h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
