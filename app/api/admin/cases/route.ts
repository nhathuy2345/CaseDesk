import { NextResponse } from "next/server";
import {
  adminCaseSchema,
  getAdminCaseErrors,
  type AdminCase,
} from "@/lib/admin-case-schema";
import {
  getServerCases,
  saveServerCases,
  upsertServerCase,
} from "@/lib/server-case-store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const includeDeleted =
      new URL(request.url).searchParams.get("includeDeleted") === "true";
    const cases = await getServerCases();
    return NextResponse.json({
      cases: includeDeleted
        ? cases
        : cases.filter((item) => !item.deletedAt),
    });
  } catch {
    return NextResponse.json(
      { error: "Không thể đọc danh sách vụ án." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = adminCaseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Vụ án chưa hợp lệ.",
          details: getAdminCaseErrors(body),
        },
        { status: 400 },
      );
    }
    const cases = await getServerCases();
    if (cases.some((item) => item.id === parsed.data.id)) {
      return NextResponse.json(
        { error: "ID vụ án đã tồn tại." },
        { status: 409 },
      );
    }
    await upsertServerCase(parsed.data);
    return NextResponse.json({ case: parsed.data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Không thể tạo vụ án." },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = adminCaseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Vụ án chưa hợp lệ.",
          details: getAdminCaseErrors(body),
        },
        { status: 400 },
      );
    }
    await upsertServerCase(parsed.data);
    return NextResponse.json({ case: parsed.data });
  } catch {
    return NextResponse.json(
      { error: "Không thể lưu vụ án." },
      { status: 500 },
    );
  }
}
