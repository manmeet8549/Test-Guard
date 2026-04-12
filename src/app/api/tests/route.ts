import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { v4 as uuidv4 } from "uuid";

function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

async function getUniqueRoomCode(): Promise<string> {
  let code = generateRoomCode();
  while (await db.test.findUnique({ where: { roomCode: code } })) {
    code = generateRoomCode();
  }
  return code;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title, description, subject, duration, password, randomize, maxAttempts, showResults, showCorrect, tabLimit, requireScreen, scheduledStart, scheduledEnd, questions, teacherId, status } = body;

    const roomCode = await getUniqueRoomCode();

    const test = await db.test.create({
      data: {
        title,
        description,
        subject,
        duration: duration || 60,
        roomCode,
        password: password || null,
        randomize: randomize || false,
        maxAttempts: maxAttempts || 1,
        showResults: showResults !== false,
        showCorrect: showCorrect !== false,
        tabLimit: tabLimit || 5,
        requireScreen: requireScreen || false,
        scheduledStart: scheduledStart ? new Date(scheduledStart) : null,
        scheduledEnd: scheduledEnd ? new Date(scheduledEnd) : null,
        teacherId,
        status: status || "draft",
        questions: {
          create: (questions || []).map((q: any, idx: number) => ({
            type: q.type || "mcq",
            text: q.text,
            imageUrl: q.imageUrl || null,
            points: q.points || 1,
            order: idx,
            options: {
              create: (q.options || []).map((opt: any, optIdx: number) => ({
                text: opt.text,
                isCorrect: opt.isCorrect || false,
                order: optIdx,
              })),
            },
          })),
        },
      },
      include: {
        questions: {
          include: { options: true },
          orderBy: { order: "asc" },
        },
      },
    });

    return NextResponse.json(test);
  } catch (error: any) {
    console.error("Create test error:", error);
    return NextResponse.json({ error: error.message || "Failed to create test" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const teacherId = searchParams.get("teacherId");
    const roomCode = searchParams.get("roomCode");
    const status = searchParams.get("status");

    if (roomCode) {
      const test = await db.test.findUnique({
        where: { roomCode },
        include: {
          questions: {
            include: { options: true },
            orderBy: { order: "asc" },
          },
          teacher: { select: { id: true, name: true, email: true } },
          _count: { select: { submissions: true } },
        },
      });
      if (!test) {
        return NextResponse.json({ error: "Test not found" }, { status: 404 });
      }
      return NextResponse.json(test);
    }

    const where: any = {};
    if (teacherId) where.teacherId = teacherId;
    if (status) where.status = status;

    const tests = await db.test.findMany({
      where,
      include: {
        questions: {
          include: { options: true },
          orderBy: { order: "asc" },
        },
        teacher: { select: { id: true, name: true, email: true } },
        _count: { select: { submissions: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(tests);
  } catch (error: any) {
    console.error("Get tests error:", error);
    return NextResponse.json({ error: error.message || "Failed to get tests" }, { status: 500 });
  }
}
