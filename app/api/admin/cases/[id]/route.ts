import { NextResponse } from "next/server";
import {
  adminCaseSchema,
  getAdminCaseErrors,
} from "@/lib/admin-case-schema";
import {
  getServerCases,
  saveServerCases,
  softDeleteServerCase,
} from "@/lib/server-case-store";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const body: unknown = await request.json();
    const cases = await getServerCases();
    const existing = cases.find((item) => item.id === decodeURIComponent(id));
    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy vụ án." },
        { status: 404 },
      );
    }
    const merged = {
      ...existing,
      ...(typeof body === "object" && body !== null ? body : {}),
    };
    const parsed = adminCaseSchema.safeParse(merged);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Vụ án chưa hợp lệ.",
          details: getAdminCaseErrors(merged),
        },
        { status: 400 },
      );
    }
    const next = cases.map((item) =>
      item.id === decodeURIComponent(id) ? parsed.data : item,
    );
    await saveServerCases(next);
    return NextResponse.json({ case: parsed.data });
  } catch {
    return NextResponse.json(
      { error: "Không thể cập nhật vụ án." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const deleted = await softDeleteServerCase(decodeURIComponent(id));
    if (!deleted) {
      return NextResponse.json(
        { error: "Không tìm thấy vụ án." },
        { status: 404 },
      );
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Không thể xóa vụ án." },
      { status: 500 },
    );
  }
}
