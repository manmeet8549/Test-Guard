import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const testId = searchParams.get("testId");
    const studentId = searchParams.get("studentId");

    const where: any = {};
    if (testId) where.testId = testId;
    if (studentId) where.studentId = studentId;

    const submissions = await db.submission.findMany({
      where,
      include: {
        answers: {
          include: {
            question: { include: { options: true } },
          },
        },
        student: { select: { id: true, name: true, email: true } },
        test: { select: { id: true, title: true } },
      },
      orderBy: { submittedAt: "desc" },
    });

    return NextResponse.json(submissions);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
