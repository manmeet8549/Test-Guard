"use client";

import React, { useCallback, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Save,
  Send,
  FileText,
  CheckCircle,
  AlertCircle,
  GripVertical,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import type { Question, TestOption } from "@/lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const STEPS = [
  { id: 1, label: "Test Info", icon: FileText },
  { id: 2, label: "Questions", icon: CheckCircle },
  { id: 3, label: "Settings", icon: AlertCircle },
  { id: 4, label: "Review", icon: Send },
] as const;

let uidCounter = 0;
function uid() {
  uidCounter += 1;
  return `local-${Date.now()}-${uidCounter}-${Math.random().toString(36).slice(2, 8)}`;
}

function createEmptyOption(order: number): TestOption {
  return { id: uid(), text: "", isCorrect: false, order };
}

function createEmptyQuestion(order: number): Question {
  return {
    id: uid(),
    type: "mcq",
    text: "",
    points: 1,
    order,
    options: [
      createEmptyOption(0),
      createEmptyOption(1),
      createEmptyOption(2),
      createEmptyOption(3),
    ],
  };
}

// ---------------------------------------------------------------------------
// Step transitions (framer-motion)
// ---------------------------------------------------------------------------

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 80 : -80,
    opacity: 0,
  }),
  center: { x: 0, opacity: 1 },
  exit: (direction: number) => ({
    x: direction > 0 ? -80 : 80,
    opacity: 0,
  }),
};

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function TestCreationPage() {
  const {
    testFormData,
    updateTestFormData,
    resetTestFormData,
    navigate,
    user,
  } = useAppStore();

  const [currentStep, setCurrentStep] = React.useState(1);
  const [direction, setDirection] = React.useState(1);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Reset form on mount
  useEffect(() => {
    resetTestFormData();
    uidCounter = 0;
    return () => {
      resetTestFormData();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // -----------------------------------------------------------------------
  // Step navigation
  // -----------------------------------------------------------------------

  const goNext = useCallback(() => {
    if (currentStep < 4) {
      setDirection(1);
      setCurrentStep((s) => s + 1);
    }
  }, [currentStep]);

  const goPrev = useCallback(() => {
    if (currentStep > 1) {
      setDirection(-1);
      setCurrentStep((s) => s - 1);
    }
  }, [currentStep]);

  const goToStep = useCallback((step: number) => {
    setDirection(step > currentStep ? 1 : -1);
    setCurrentStep(step);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCancel = useCallback(() => {
    resetTestFormData();
    navigate("teacher-dashboard");
  }, [resetTestFormData, navigate]);

  // -----------------------------------------------------------------------
  // Question helpers
  // -----------------------------------------------------------------------

  const addQuestion = useCallback(() => {
    const newQ = createEmptyQuestion(testFormData.questions.length);
    updateTestFormData({ questions: [...testFormData.questions, newQ] });
  }, [testFormData.questions, updateTestFormData]);

  const updateQuestion = useCallback(
    (qId: string, updates: Partial<Question>) => {
      updateTestFormData({
        questions: testFormData.questions.map((q) =>
          q.id === qId ? { ...q, ...updates } : q
        ),
      });
    },
    [testFormData.questions, updateTestFormData]
  );

  const deleteQuestion = useCallback(
    (qId: string) => {
      updateTestFormData({
        questions: testFormData.questions
          .filter((q) => q.id !== qId)
          .map((q, i) => ({ ...q, order: i })),
      });
    },
    [testFormData.questions, updateTestFormData]
  );

  const moveQuestion = useCallback(
    (qId: string, delta: -1 | 1) => {
      const idx = testFormData.questions.findIndex((q) => q.id === qId);
      if (idx < 0) return;
      const newIdx = idx + delta;
      if (newIdx < 0 || newIdx >= testFormData.questions.length) return;
      const copy = [...testFormData.questions];
      [copy[idx], copy[newIdx]] = [copy[newIdx], copy[idx]];
      updateTestFormData({
        questions: copy.map((q, i) => ({ ...q, order: i })),
      });
    },
    [testFormData.questions, updateTestFormData]
  );

  // Option helpers
  const addOption = useCallback(
    (qId: string) => {
      const q = testFormData.questions.find((q) => q.id === qId);
      if (!q || q.options.length >= 6) return;
      updateTestFormData({
        questions: testFormData.questions.map((qq) =>
          qq.id === qId
            ? {
                ...qq,
                options: [
                  ...qq.options,
                  createEmptyOption(qq.options.length),
                ],
              }
            : qq
        ),
      });
    },
    [testFormData.questions, updateTestFormData]
  );

  const removeOption = useCallback(
    (qId: string, optId: string) => {
      const q = testFormData.questions.find((q) => q.id === qId);
      if (!q || q.options.length <= 2) return;
      updateTestFormData({
        questions: testFormData.questions.map((qq) =>
          qq.id === qId
            ? {
                ...qq,
                options: qq.options
                  .filter((o) => o.id !== optId)
                  .map((o, i) => ({ ...o, order: i })),
              }
            : qq
        ),
      });
    },
    [testFormData.questions, updateTestFormData]
  );

  const updateOption = useCallback(
    (qId: string, optId: string, updates: Partial<TestOption>) => {
      updateTestFormData({
        questions: testFormData.questions.map((qq) =>
          qq.id === qId
            ? {
                ...qq,
                options: qq.options.map((o) =>
                  o.id === optId ? { ...o, ...updates } : o
                ),
              }
            : qq
        ),
      });
    },
    [testFormData.questions, updateTestFormData]
  );

  // Set correct answer for MCQ
  const setCorrectOption = useCallback(
    (qId: string, optId: string) => {
      updateTestFormData({
        questions: testFormData.questions.map((qq) =>
          qq.id === qId
            ? {
                ...qq,
                options: qq.options.map((o) => ({
                  ...o,
                  isCorrect: o.id === optId,
                })),
              }
            : qq
        ),
      });
    },
    [testFormData.questions, updateTestFormData]
  );

  // -----------------------------------------------------------------------
  // Validation
  // -----------------------------------------------------------------------

  const validateStep1 = useCallback((): boolean => {
    if (!testFormData.title.trim()) {
      toast.error("Test title is required");
      return false;
    }
    return true;
  }, [testFormData.title]);

  const validateStep2 = useCallback((): boolean => {
    if (testFormData.questions.length === 0) {
      toast.error("Add at least one question");
      return false;
    }
    for (const q of testFormData.questions) {
      if (!q.text.trim()) {
        toast.error(`Question ${q.order + 1} text is required`);
        return false;
      }
      if (q.type === "mcq") {
        const filled = q.options.filter((o) => o.text.trim());
        if (filled.length < 2) {
          toast.error(
            `Question ${q.order + 1} needs at least 2 filled options`
          );
          return false;
        }
        if (!q.options.some((o) => o.isCorrect)) {
          toast.error(
            `Question ${q.order + 1} must have a correct answer selected`
          );
          return false;
        }
      }
    }
    return true;
  }, [testFormData.questions]);

  // -----------------------------------------------------------------------
  // Submit
  // -----------------------------------------------------------------------

  const submitTest = useCallback(
    async (status: "draft" | "published") => {
      if (!user) {
        toast.error("You must be logged in");
        return;
      }

      setIsSubmitting(true);
      try {
        const payload = {
          ...testFormData,
          teacherId: user.id,
          status,
          password: testFormData.password || null,
          scheduledStart: testFormData.scheduledStart || null,
          scheduledEnd: testFormData.scheduledEnd || null,
          questions: testFormData.questions.map((q, i) => ({
            ...q,
            order: i,
            options: q.type === "mcq" ? q.options : [],
          })),
        };

        const res = await fetch("/api/tests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || "Failed to create test");
        }

        toast.success(
          status === "published"
            ? "Test published successfully!"
            : "Test saved as draft!"
        );
        resetTestFormData();
        navigate("teacher-dashboard");
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Something went wrong";
        toast.error(message);
      } finally {
        setIsSubmitting(false);
      }
    },
    [testFormData, user, resetTestFormData, navigate]
  );

  // -----------------------------------------------------------------------
  // Computed values
  // -----------------------------------------------------------------------

  const totalPoints = useMemo(
    () => testFormData.questions.reduce((sum, q) => sum + q.points, 0),
    [testFormData.questions]
  );

  const progressPercent = (currentStep / 4) * 100;

  // -----------------------------------------------------------------------
  // Render: Step Indicator
  // -----------------------------------------------------------------------

  const StepIndicator = (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-3">
        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          const isActive = currentStep === step.id;
          const isCompleted = currentStep > step.id;

          return (
            <React.Fragment key={step.id}>
              <button
                type="button"
                onClick={() => goToStep(step.id)}
                className="flex flex-col items-center gap-1.5 group"
              >
                <div
                  className={`flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all duration-300 ${
                    isActive
                      ? "border-[#1A5F7A] bg-[#1A5F7A] text-white shadow-lg shadow-[#1A5F7A]/25"
                      : isCompleted
                        ? "border-[#1A5F7A] bg-[#1A5F7A]/10 text-[#1A5F7A]"
                        : "border-gray-300 bg-white text-gray-400 group-hover:border-[#1A5F7A]/50"
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle className="w-5 h-5" />
                  ) : (
                    <Icon className="w-5 h-5" />
                  )}
                </div>
                <span
                  className={`text-xs font-medium transition-colors ${
                    isActive
                      ? "text-[#1A5F7A]"
                      : isCompleted
                        ? "text-[#1A5F7A]/80"
                        : "text-gray-400"
                  }`}
                >
                  {step.label}
                </span>
              </button>
              {idx < STEPS.length - 1 && (
                <div
                  className={`flex-1 h-0.5 mx-2 rounded-full transition-colors duration-300 ${
                    currentStep > step.id ? "bg-[#1A5F7A]" : "bg-gray-200"
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
      <Progress value={progressPercent} className="h-2" />
    </div>
  );

  // -----------------------------------------------------------------------
  // Render: Step 1 – Test Info
  // -----------------------------------------------------------------------

  const Step1Content = (
    <motion.div
      key="step1"
      custom={direction}
      variants={slideVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={{ duration: 0.3, ease: "easeInOut" as any }}
    >
      <Card className="border-0 shadow-lg">
        <CardHeader className="bg-[#1A5F7A] text-white rounded-t-lg">
          <CardTitle className="flex items-center gap-2 text-xl">
            <FileText className="w-6 h-6" />
            Test Information
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6 space-y-5">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title" className="text-sm font-semibold">
              Title <span className="text-red-500">*</span>
            </Label>
            <Input
              id="title"
              placeholder="e.g. Midterm Exam - Introduction to Computer Science"
              value={testFormData.title}
              onChange={(e) =>
                updateTestFormData({ title: e.target.value })
              }
              className="h-11"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description" className="text-sm font-semibold">
              Description
            </Label>
            <Textarea
              id="description"
              placeholder="Provide a brief description of the test..."
              value={testFormData.description}
              onChange={(e) =>
                updateTestFormData({ description: e.target.value })
              }
              rows={3}
            />
          </div>

          {/* Subject & Duration row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <Label htmlFor="subject" className="text-sm font-semibold">
                Subject
              </Label>
              <Input
                id="subject"
                placeholder="e.g. Computer Science"
                value={testFormData.subject}
                onChange={(e) =>
                  updateTestFormData({ subject: e.target.value })
                }
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="duration" className="text-sm font-semibold">
                Duration (minutes)
              </Label>
              <Input
                id="duration"
                type="number"
                min={1}
                value={testFormData.duration}
                onChange={(e) =>
                  updateTestFormData({
                    duration: Math.max(1, parseInt(e.target.value) || 1),
                  })
                }
                className="h-11"
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );

  // -----------------------------------------------------------------------
  // Render: Step 2 – Questions
  // -----------------------------------------------------------------------

  const Step2Content = (
    <motion.div
      key="step2"
      custom={direction}
      variants={slideVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={{ duration: 0.3, ease: "easeInOut" as any }}
      className="space-y-4"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-[#1A5F7A]" />
            Questions Builder
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            {testFormData.questions.length} question
            {testFormData.questions.length !== 1 ? "s" : ""} &middot;{" "}
            {totalPoints} total points
          </p>
        </div>
        <Button
          onClick={addQuestion}
          className="bg-[#1A5F7A] hover:bg-[#144d63] text-white"
        >
          <Plus className="w-4 h-4 mr-1" />
          Add Question
        </Button>
      </div>

      {/* No questions empty state */}
      {testFormData.questions.length === 0 && (
        <Card className="border-dashed border-2 border-gray-300 bg-gray-50/50">
          <CardContent className="py-12 text-center">
            <FileText className="w-12 h-12 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-400 text-sm">
              No questions yet. Click &ldquo;Add Question&rdquo; to get
              started.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Questions list */}
      {testFormData.questions.map((question, qIdx) => (
        <Card key={question.id} className="shadow-md border-0 overflow-hidden">
          {/* Question header */}
          <div className="flex items-center justify-between bg-gray-50 px-5 py-3 border-b">
            <div className="flex items-center gap-3">
              <GripVertical className="w-4 h-4 text-gray-400" />
              <Badge
                variant="outline"
                className="bg-[#1A5F7A]/10 text-[#1A5F7A] border-[#1A5F7A]/30 font-semibold"
              >
                Q{qIdx + 1}
              </Badge>
              <span className="text-sm text-gray-500">
                {question.type === "mcq" ? "Multiple Choice" : "Text Answer"}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                disabled={qIdx === 0}
                onClick={() => moveQuestion(question.id, -1)}
              >
                <ChevronUp className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                disabled={qIdx === testFormData.questions.length - 1}
                onClick={() => moveQuestion(question.id, 1)}
              >
                <ChevronDown className="w-4 h-4" />
              </Button>
              <Separator orientation="vertical" className="h-5 mx-1" />
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50"
                onClick={() => deleteQuestion(question.id)}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <CardContent className="pt-5 space-y-4">
            {/* Type toggle */}
            <div className="flex items-center gap-3">
              <Label className="text-sm font-semibold text-gray-700 shrink-0">
                Type:
              </Label>
              <div className="flex rounded-lg border p-0.5 bg-gray-100">
                {(["mcq", "text"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => updateQuestion(question.id, { type: t })}
                    className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${
                      question.type === t
                        ? "bg-white shadow text-[#1A5F7A]"
                        : "text-gray-500 hover:text-gray-700"
                    }`}
                  >
                    {t === "mcq" ? "MCQ" : "Text"}
                  </button>
                ))}
              </div>
            </div>

            {/* Question text */}
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-gray-700">
                Question Text <span className="text-red-500">*</span>
              </Label>
              <Textarea
                placeholder="Type your question here..."
                value={question.text}
                onChange={(e) =>
                  updateQuestion(question.id, { text: e.target.value })
                }
                rows={2}
              />
            </div>

            {/* MCQ Options */}
            {question.type === "mcq" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-semibold text-gray-700">
                    Answer Options
                  </Label>
                  {question.options.length < 6 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => addOption(question.id)}
                      className="text-xs"
                    >
                      <Plus className="w-3 h-3 mr-1" />
                      Add Option
                    </Button>
                  )}
                </div>

                <RadioGroup
                  value={
                    question.options.find((o) => o.isCorrect)?.id || ""
                  }
                  onValueChange={(val) => setCorrectOption(question.id, val)}
                  className="space-y-2"
                >
                  {question.options.map((option, oIdx) => (
                    <div
                      key={option.id}
                      className="flex items-center gap-3 p-2 rounded-lg border bg-gray-50 hover:bg-gray-100 transition-colors"
                    >
                      <RadioGroupItem value={option.id} id={`${question.id}-opt-${oIdx}`} />
                      <Label
                        htmlFor={`${question.id}-opt-${oIdx}`}
                        className="text-xs text-gray-500 font-medium w-6 shrink-0"
                      >
                        {String.fromCharCode(65 + oIdx)}.
                      </Label>
                      <Input
                        placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                        value={option.text}
                        onChange={(e) =>
                          updateOption(question.id, option.id, {
                            text: e.target.value,
                          })
                        }
                        className="h-9 text-sm"
                      />
                      {question.options.length > 2 && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-gray-400 hover:text-red-500 shrink-0"
                          onClick={() => removeOption(question.id, option.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  ))}
                </RadioGroup>
                <p className="text-xs text-gray-400">
                  Select the radio button next to the correct answer.{" "}
                  {question.options.length < 6
                    ? `${6 - question.options.length} more option(s) can be added.`
                    : "Maximum options reached."}
                </p>
              </div>
            )}

            {/* Points */}
            <div className="flex items-center gap-3">
              <Label
                htmlFor={`points-${question.id}`}
                className="text-sm font-semibold text-gray-700 shrink-0"
              >
                Points:
              </Label>
              <Input
                id={`points-${question.id}`}
                type="number"
                min={1}
                value={question.points}
                onChange={(e) =>
                  updateQuestion(question.id, {
                    points: Math.max(1, parseInt(e.target.value) || 1),
                  })
                }
                className="h-9 w-20"
              />
            </div>
          </CardContent>
        </Card>
      ))}
    </motion.div>
  );

  // -----------------------------------------------------------------------
  // Render: Step 3 – Settings
  // -----------------------------------------------------------------------

  const Step3Content = (
    <motion.div
      key="step3"
      custom={direction}
      variants={slideVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={{ duration: 0.3, ease: "easeInOut" as any }}
    >
      <Card className="border-0 shadow-lg">
        <CardHeader className="bg-[#1A5F7A] text-white rounded-t-lg">
          <CardTitle className="flex items-center gap-2 text-xl">
            <AlertCircle className="w-6 h-6" />
            Test Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6 space-y-6">
          {/* Switch settings */}
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-sm font-semibold text-gray-700">
                  Randomize Questions
                </Label>
                <p className="text-xs text-gray-400">
                  Shuffle question order for each student
                </p>
              </div>
              <Switch
                checked={testFormData.randomize}
                onCheckedChange={(val) =>
                  updateTestFormData({ randomize: val })
                }
              />
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-sm font-semibold text-gray-700">
                  Show Results to Students
                </Label>
                <p className="text-xs text-gray-400">
                  Allow students to see their scores after submission
                </p>
              </div>
              <Switch
                checked={testFormData.showResults}
                onCheckedChange={(val) =>
                  updateTestFormData({ showResults: val })
                }
              />
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-sm font-semibold text-gray-700">
                  Show Correct Answers
                </Label>
                <p className="text-xs text-gray-400">
                  Reveal correct answers after test completion
                </p>
              </div>
              <Switch
                checked={testFormData.showCorrect}
                onCheckedChange={(val) =>
                  updateTestFormData({ showCorrect: val })
                }
              />
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-sm font-semibold text-gray-700">
                  Require Screen Sharing
                </Label>
                <p className="text-xs text-gray-400">
                  Students must share their screen during the test
                </p>
              </div>
              <Switch
                checked={testFormData.requireScreen}
                onCheckedChange={(val) =>
                  updateTestFormData({ requireScreen: val })
                }
              />
            </div>
          </div>

          <Separator />

          {/* Numeric inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <Label htmlFor="maxAttempts" className="text-sm font-semibold">
                Max Attempts
              </Label>
              <Input
                id="maxAttempts"
                type="number"
                min={1}
                value={testFormData.maxAttempts}
                onChange={(e) =>
                  updateTestFormData({
                    maxAttempts: Math.max(1, parseInt(e.target.value) || 1),
                  })
                }
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tabLimit" className="text-sm font-semibold">
                Tab Switch Limit
              </Label>
              <Input
                id="tabLimit"
                type="number"
                min={0}
                value={testFormData.tabLimit}
                onChange={(e) =>
                  updateTestFormData({
                    tabLimit: Math.max(0, parseInt(e.target.value) || 0),
                  })
                }
                className="h-11"
              />
              <p className="text-xs text-gray-400">
                Set to 0 for unlimited
              </p>
            </div>
          </div>

          <Separator />

          {/* Password */}
          <div className="space-y-2">
            <Label htmlFor="password" className="text-sm font-semibold">
              Password Protection{" "}
              <span className="font-normal text-gray-400">(optional)</span>
            </Label>
            <Input
              id="password"
              type="text"
              placeholder="Leave empty for no password"
              value={testFormData.password}
              onChange={(e) =>
                updateTestFormData({ password: e.target.value })
              }
              className="h-11"
            />
          </div>

          <Separator />

          {/* Schedule */}
          <div className="space-y-4">
            <div className="space-y-1">
              <Label className="text-sm font-semibold text-gray-700">
                Schedule{" "}
                <span className="font-normal text-gray-400">(optional)</span>
              </Label>
              <p className="text-xs text-gray-400">
                Set start and end times for the test window
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label htmlFor="scheduledStart" className="text-sm">
                  Start Time
                </Label>
                <Input
                  id="scheduledStart"
                  type="datetime-local"
                  value={testFormData.scheduledStart}
                  onChange={(e) =>
                    updateTestFormData({ scheduledStart: e.target.value })
                  }
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="scheduledEnd" className="text-sm">
                  End Time
                </Label>
                <Input
                  id="scheduledEnd"
                  type="datetime-local"
                  value={testFormData.scheduledEnd}
                  onChange={(e) =>
                    updateTestFormData({ scheduledEnd: e.target.value })
                  }
                  className="h-11"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );

  // -----------------------------------------------------------------------
  // Render: Step 4 – Review
  // -----------------------------------------------------------------------

  const Step4Content = (
    <motion.div
      key="step4"
      custom={direction}
      variants={slideVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={{ duration: 0.3, ease: "easeInOut" as any }}
      className="space-y-6"
    >
      {/* Test info summary */}
      <Card className="border-0 shadow-lg">
        <CardHeader className="bg-[#1A5F7A] text-white rounded-t-lg">
          <CardTitle className="flex items-center gap-2 text-xl">
            <FileText className="w-6 h-6" />
            Test Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-5 space-y-3">
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
            <div>
              <span className="text-gray-400">Title</span>
              <p className="font-semibold text-gray-800">
                {testFormData.title || "—"}
              </p>
            </div>
            <div>
              <span className="text-gray-400">Subject</span>
              <p className="font-semibold text-gray-800">
                {testFormData.subject || "—"}
              </p>
            </div>
            <div>
              <span className="text-gray-400">Duration</span>
              <p className="font-semibold text-gray-800">
                {testFormData.duration} minutes
              </p>
            </div>
            <div>
              <span className="text-gray-400">Total Points</span>
              <p className="font-semibold text-gray-800">{totalPoints}</p>
            </div>
            <div className="col-span-2">
              <span className="text-gray-400">Description</span>
              <p className="font-semibold text-gray-800">
                {testFormData.description || "—"}
              </p>
            </div>
          </div>

          <Separator />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <div className="flex items-center gap-2">
              <Badge
                variant={testFormData.randomize ? "default" : "secondary"}
                className={testFormData.randomize ? "bg-[#1A5F7A]" : ""}
              >
                {testFormData.randomize ? "ON" : "OFF"}
              </Badge>
              <span className="text-gray-600">Randomize</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                variant={testFormData.showResults ? "default" : "secondary"}
                className={testFormData.showResults ? "bg-[#1A5F7A]" : ""}
              >
                {testFormData.showResults ? "ON" : "OFF"}
              </Badge>
              <span className="text-gray-600">Results</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                variant={testFormData.showCorrect ? "default" : "secondary"}
                className={testFormData.showCorrect ? "bg-[#1A5F7A]" : ""}
              >
                {testFormData.showCorrect ? "ON" : "OFF"}
              </Badge>
              <span className="text-gray-600">Answers</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                variant={testFormData.requireScreen ? "default" : "secondary"}
                className={testFormData.requireScreen ? "bg-[#1A5F7A]" : ""}
              >
                {testFormData.requireScreen ? "ON" : "OFF"}
              </Badge>
              <span className="text-gray-600">Screen</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
            <div>
              <span className="text-gray-400">Max Attempts</span>
              <p className="font-medium text-gray-800">
                {testFormData.maxAttempts}
              </p>
            </div>
            <div>
              <span className="text-gray-400">Tab Limit</span>
              <p className="font-medium text-gray-800">
                {testFormData.tabLimit === 0
                  ? "Unlimited"
                  : testFormData.tabLimit}
              </p>
            </div>
            <div>
              <span className="text-gray-400">Password</span>
              <p className="font-medium text-gray-800">
                {testFormData.password ? "••••••••" : "None"}
              </p>
            </div>
          </div>

          {(testFormData.scheduledStart || testFormData.scheduledEnd) && (
            <>
              <Separator />
              <div className="grid grid-cols-2 gap-3 text-sm">
                {testFormData.scheduledStart && (
                  <div>
                    <span className="text-gray-400">Start Time</span>
                    <p className="font-medium text-gray-800">
                      {new Date(testFormData.scheduledStart).toLocaleString()}
                    </p>
                  </div>
                )}
                {testFormData.scheduledEnd && (
                  <div>
                    <span className="text-gray-400">End Time</span>
                    <p className="font-medium text-gray-800">
                      {new Date(testFormData.scheduledEnd).toLocaleString()}
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Questions summary */}
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center justify-between text-lg">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-[#1A5F7A]" />
              Questions ({testFormData.questions.length})
            </div>
            <Badge
              variant="outline"
              className="text-[#1A5F7A] border-[#1A5F7A]/30"
            >
              {totalPoints} points
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {testFormData.questions.map((q, qIdx) => (
            <div
              key={q.id}
              className="p-4 rounded-lg border bg-gray-50 space-y-2"
            >
              <div className="flex items-start gap-2">
                <Badge
                  variant="outline"
                  className="bg-[#1A5F7A]/10 text-[#1A5F7A] border-[#1A5F7A]/30 shrink-0 mt-0.5"
                >
                  Q{qIdx + 1}
                </Badge>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-800">
                    {q.text}
                  </p>
                  <div className="flex items-center gap-3 mt-1">
                    <Badge variant="secondary" className="text-xs">
                      {q.type === "mcq" ? "MCQ" : "Text"}
                    </Badge>
                    <span className="text-xs text-gray-400">
                      {q.points} point{q.points !== 1 ? "s" : ""}
                    </span>
                  </div>
                </div>
              </div>

              {q.type === "mcq" && q.options.length > 0 && (
                <div className="ml-7 mt-2 space-y-1">
                  {q.options.map((opt, oIdx) => (
                    <div
                      key={opt.id}
                      className={`flex items-center gap-2 text-sm px-2 py-1 rounded ${
                        opt.isCorrect
                          ? "bg-green-50 text-green-700 font-medium"
                          : "text-gray-600"
                      }`}
                    >
                      <span className="font-mono text-xs w-5">
                        {String.fromCharCode(65 + oIdx)}.
                      </span>
                      <span>{opt.text || <em className="text-gray-400">Empty</em>}</span>
                      {opt.isCorrect && (
                        <CheckCircle className="w-3.5 h-3.5 text-green-500 ml-auto" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Action buttons */}
      <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4">
        <Button
          variant="outline"
          size="lg"
          className="w-full sm:w-auto"
          onClick={handleCancel}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button
          variant="outline"
          size="lg"
          className="w-full sm:w-auto border-[#1A5F7A] text-[#1A5F7A] hover:bg-[#1A5F7A] hover:text-white"
          onClick={() => submitTest("draft")}
          disabled={isSubmitting}
        >
          <Save className="w-4 h-4 mr-2" />
          Save as Draft
        </Button>
        <Button
          size="lg"
          className="w-full sm:w-auto bg-[#1A5F7A] hover:bg-[#144d63] text-white"
          onClick={() => submitTest("published")}
          disabled={isSubmitting}
        >
          <Send className="w-4 h-4 mr-2" />
          Publish Test
        </Button>
      </div>
    </motion.div>
  );

  // -----------------------------------------------------------------------
  // Render: Navigation footer (steps 1-3)
  // -----------------------------------------------------------------------

  const NavigationFooter =
    currentStep < 4 ? (
      <div className="flex items-center justify-between mt-6">
        <div className="flex items-center gap-3">
          {currentStep > 1 && (
            <Button
              variant="outline"
              onClick={goPrev}
              className="gap-1"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </Button>
          )}
          <Button variant="ghost" onClick={handleCancel}>
            Cancel
          </Button>
        </div>
        <Button
          className="bg-[#1A5F7A] hover:bg-[#144d63] text-white gap-1"
          onClick={() => {
            if (currentStep === 1 && !validateStep1()) return;
            if (currentStep === 2 && !validateStep2()) return;
            goNext();
          }}
        >
          Next
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    ) : null;

  // -----------------------------------------------------------------------
  // Final render
  // -----------------------------------------------------------------------

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Page title */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800">Create New Test</h1>
          <p className="text-gray-500 mt-1">
            Follow the steps below to set up your test
          </p>
        </div>

        {/* Step indicator */}
        {StepIndicator}

        {/* Step content */}
        <AnimatePresence mode="wait" custom={direction}>
          {currentStep === 1 && Step1Content}
          {currentStep === 2 && Step2Content}
          {currentStep === 3 && Step3Content}
          {currentStep === 4 && Step4Content}
        </AnimatePresence>

        {/* Navigation */}
        {NavigationFooter}
      </div>
    </div>
  );
}
