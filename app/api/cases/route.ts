import { NextResponse } from "next/server";
import { adaptAdminCaseToLegacyCase } from "@/lib/admin-case-adapter";
import { getServerCases } from "@/lib/server-case-store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const cases = await getServerCases();
    const published = cases
      .filter((item) => item.status === "PUBLISHED" && !item.deletedAt)
      .map(adaptAdminCaseToLegacyCase);
    return NextResponse.json({ cases: published });
  } catch {
    return NextResponse.json(
      { error: "Không thể đọc danh sách vụ án." },
      { status: 500 },
    );
  }
}
