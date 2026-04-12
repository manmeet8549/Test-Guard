import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(
  req: NextRequest
) {
  try {
    const { id } = await req.json();
    const test = await db.test.update({
      where: { id },
      data: { status: "published" },
    });
    return NextResponse.json(test);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
