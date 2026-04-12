import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ testId: string }> }
) {
  try {
    const { testId } = await params;

    const submissions = await db.submission.findMany({
      where: { testId, status: "submitted" },
      include: {
        answers: {
          include: { question: { include: { options: true } } },
        },
        student: { select: { id: true, name: true, email: true } },
      },
      orderBy: { submittedAt: "desc" },
    });

    const test = await db.test.findUnique({
      where: { id: testId },
      include: {
        questions: { include: { options: true } },
        violations: {
          include: { student: { select: { id: true, name: true } } },
        },
      },
    });

    if (!test) {
      return NextResponse.json({ error: "Test not found" }, { status: 404 });
    }

    const scores = submissions.map((s) => s.score || 0);
    const sortedScores = [...scores].sort((a, b) => a - b);

    const analytics = {
      testId,
      testTitle: test.title,
      totalSubmissions: submissions.length,
      averageScore: scores.length > 0 ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100 : 0,
      medianScore: sortedScores.length > 0
        ? sortedScores.length % 2 === 0
          ? (sortedScores[sortedScores.length / 2 - 1] + sortedScores[sortedScores.length / 2]) / 2
          : sortedScores[Math.floor(sortedScores.length / 2)]
        : 0,
      highestScore: scores.length > 0 ? Math.max(...scores) : 0,
      lowestScore: scores.length > 0 ? Math.min(...scores) : 0,
      totalViolations: test.violations.length,
      questionAnalytics: test.questions.map((q) => {
        const questionAnswers = submissions.flatMap((s) =>
          s.answers.filter((a) => a.questionId === q.id)
        );
        const correctCount = questionAnswers.filter((a) => a.isCorrect).length;
        const totalAttempts = questionAnswers.length;
        const ratio = totalAttempts > 0 ? correctCount / totalAttempts : 1;
        return {
          questionId: q.id,
          questionText: q.text,
          type: q.type,
          totalAttempts,
          correctAttempts: correctCount,
          difficulty: ratio > 0.7 ? "easy" : ratio > 0.4 ? "medium" : "hard",
        };
      }),
      scoreDistribution: [
        { range: "0-20", count: scores.filter((s) => s >= 0 && s < 20).length },
        { range: "20-40", count: scores.filter((s) => s >= 20 && s < 40).length },
        { range: "40-60", count: scores.filter((s) => s >= 40 && s < 60).length },
        { range: "60-80", count: scores.filter((s) => s >= 60 && s < 80).length },
        { range: "80-100", count: scores.filter((s) => s >= 80 && s <= 100).length },
      ],
      violations: test.violations,
      submissions,
    };

    return NextResponse.json(analytics);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
