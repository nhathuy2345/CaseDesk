import { NextResponse } from "next/server";
import { z } from "zod";
import { createFeedback } from "@/lib/feedback-store";

export const dynamic = "force-dynamic";

const feedbackSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  topic: z.enum(["Góp ý gameplay", "Báo lỗi", "Hợp tác", "Khác"]),
  message: z.string().trim().min(10).max(3000),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu phản hồi không hợp lệ." },
      { status: 400 },
    );
  }

  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Hãy kiểm tra lại họ tên, email và nội dung." },
      { status: 400 },
    );
  }

  try {
    await createFeedback(parsed.data);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Không thể gửi phản hồi lúc này." },
      { status: 500 },
    );
  }
}
