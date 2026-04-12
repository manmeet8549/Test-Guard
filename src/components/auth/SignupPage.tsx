"use client";

import { useState } from "react";
import { Shield, ArrowLeft, Loader2, GraduationCap, Users } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"teacher" | "student">("student");
  const [isLoading, setIsLoading] = useState(false);

  const { setUser, navigate } = useAppStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Signup failed. Please try again.");
        return;
      }

      setUser(data);
      toast.success("Account created successfully!");

      if (data.role === "teacher") {
        navigate("teacher-dashboard");
      } else {
        navigate("landing");
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-12"
      style={{ backgroundColor: "#F5F7FA" }}
    >
      <div className="w-full max-w-md space-y-6">
        {/* Branding */}
        <div className="flex flex-col items-center gap-2">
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
            Create your account
          </p>
        </div>

        {/* Signup Card */}
        <Card className="shadow-lg border-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-xl text-center">Sign Up</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Name */}
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  disabled={isLoading}
                  className="h-11"
                />
              </div>

              {/* Email */}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={isLoading}
                  className="h-11"
                />
              </div>

              {/* Password */}
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isLoading}
                  className="h-11"
                />
              </div>

              {/* Role Selector */}
              <div className="space-y-3">
                <Label>I am a...</Label>
                <RadioGroup
                  value={role}
                  onValueChange={(val) => setRole(val as "teacher" | "student")}
                  className="grid grid-cols-2 gap-3"
                  disabled={isLoading}
                >
                  {/* Teacher Option */}
                  <label
                    htmlFor="role-teacher"
                    className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 cursor-pointer transition-all ${
                      role === "teacher"
                        ? "border-[#1A5F7A] bg-[#1A5F7A]/5"
                        : "border-muted hover:border-muted-foreground/30"
                    }`}
                  >
                    <RadioGroupItem value="teacher" id="role-teacher" className="sr-only" />
                    <GraduationCap
                      className={`w-7 h-7 transition-colors ${
                        role === "teacher" ? "text-[#1A5F7A]" : "text-muted-foreground"
                      }`}
                    />
                    <span
                      className={`text-sm font-medium transition-colors ${
                        role === "teacher" ? "text-[#1A5F7A]" : "text-muted-foreground"
                      }`}
                    >
                      Teacher
                    </span>
                  </label>

                  {/* Student Option */}
                  <label
                    htmlFor="role-student"
                    className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 cursor-pointer transition-all ${
                      role === "student"
                        ? "border-[#1A5F7A] bg-[#1A5F7A]/5"
                        : "border-muted hover:border-muted-foreground/30"
                    }`}
                  >
                    <RadioGroupItem value="student" id="role-student" className="sr-only" />
                    <Users
                      className={`w-7 h-7 transition-colors ${
                        role === "student" ? "text-[#1A5F7A]" : "text-muted-foreground"
                      }`}
                    />
                    <span
                      className={`text-sm font-medium transition-colors ${
                        role === "student" ? "text-[#1A5F7A]" : "text-muted-foreground"
                      }`}
                    >
                      Student
                    </span>
                  </label>
                </RadioGroup>
              </div>

              {/* Submit */}
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 text-white font-semibold transition-colors"
                style={{ backgroundColor: "#1A5F7A" }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.backgroundColor = "#3A9DAF")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.backgroundColor = "#1A5F7A")
                }
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating account...
                  </>
                ) : (
                  "Create Account"
                )}
              </Button>
            </form>

            <div className="mt-6 text-center text-sm">
              <span className="text-muted-foreground">
                Already have an account?{" "}
              </span>
              <button
                type="button"
                onClick={() => navigate("login")}
                className="font-semibold transition-colors"
                style={{ color: "#1A5F7A" }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.color = "#3A9DAF")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.color = "#1A5F7A")
                }
              >
                Log in
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Back to Home */}
        <div className="text-center">
          <button
            type="button"
            onClick={() => navigate("landing")}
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
