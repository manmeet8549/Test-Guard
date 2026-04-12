import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { testId, studentId, answers, timeSpent } = body;

    const test = await db.test.findUnique({
      where: { id: testId },
      include: {
        questions: { include: { options: true } },
      },
    });

    if (!test) {
      return NextResponse.json({ error: "Test not found" }, { status: 404 });
    }

    let totalPoints = 0;
    let earnedPoints = 0;

    const submissionAnswers = await Promise.all(
      test.questions.map(async (question) => {
        totalPoints += question.points;
        const studentAnswer = answers?.[question.id];
        let isCorrect = false;

        if (question.type === "mcq" && studentAnswer) {
          const correctOption = question.options.find((o) => o.isCorrect);
          isCorrect = correctOption?.id === studentAnswer;
          if (isCorrect) earnedPoints += question.points;
        } else if (question.type === "text" && studentAnswer) {
          isCorrect = true; // Text answers are always "correct" for now
          earnedPoints += question.points;
        }

        return {
          questionId: question.id,
          text: question.type === "text" ? studentAnswer : null,
          selectedOption: question.type === "mcq" ? studentAnswer : null,
          isCorrect,
        };
      })
    );

    const submission = await db.submission.create({
      data: {
        testId,
        studentId,
        score: totalPoints > 0 ? (earnedPoints / totalPoints) * 100 : 0,
        totalPoints: earnedPoints,
        maxPoints: totalPoints,
        timeSpent: timeSpent || 0,
        status: "submitted",
        submittedAt: new Date(),
        answers: {
          create: submissionAnswers,
        },
      },
      include: {
        answers: true,
        student: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json(submission);
  } catch (error: any) {
    console.error("Submit test error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
