import { NextResponse } from "next/server";
import { listFeedback } from "@/lib/feedback-store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const feedback = await listFeedback(100);
    return NextResponse.json({ feedback });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Không thể tải danh sách phản hồi.",
      },
      { status: 500 },
    );
  }
}
