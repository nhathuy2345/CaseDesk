import { NextResponse } from "next/server";
import { adaptAdminCaseToLegacyCase } from "@/lib/admin-case-adapter";
import { getServerCases } from "@/lib/server-case-store";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const cases = await getServerCases();
    const found = cases.find(
      (item) =>
        item.id === decodeURIComponent(slug) &&
        item.status === "PUBLISHED" &&
        !item.deletedAt,
    );
    if (!found) {
      return NextResponse.json(
        { error: "Không tìm thấy vụ án." },
        { status: 404 },
      );
    }
    return NextResponse.json({ case: adaptAdminCaseToLegacyCase(found) });
  } catch {
    return NextResponse.json(
      { error: "Không thể đọc vụ án." },
      { status: 500 },
    );
  }
}
