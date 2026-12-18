import { compare } from "bcryptjs";
import { readFileSync } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import {
  adminSessionCookieOptions,
  createAdminSessionToken,
} from "@/lib/admin-session";

type Attempt = { count: number; resetAt: number };
const attempts = new Map<string, Attempt>();

function getClientKey(request: Request) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown"
  );
}

function isRateLimited(key: string) {
  const now = Date.now();
  const attempt = attempts.get(key);
  if (!attempt || attempt.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return false;
  }
  if (attempt.count >= 5) return true;
  attempt.count += 1;
  return false;
}

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "production") {
    const envText = readFileSync(path.join(process.cwd(), ".env"), "utf8");
    for (const key of [
      "ADMIN_USERNAME",
      "ADMIN_PASSWORD_HASH",
      "ADMIN_SESSION_SECRET",
    ]) {
      const value = new RegExp(`^${key}=(.*)$`, "m").exec(envText)?.[1];
      if (value) process.env[key] = value;
    }
  }

  const key = getClientKey(request);
  if (isRateLimited(key)) {
    return NextResponse.json(
      { error: "Quá nhiều lần thử. Vui lòng thử lại sau." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Thông tin đăng nhập không hợp lệ." },
      { status: 400 },
    );
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("username" in body) ||
    !("password" in body) ||
    typeof body.username !== "string" ||
    typeof body.password !== "string"
  ) {
    return NextResponse.json(
      { error: "Thông tin đăng nhập không hợp lệ." },
      { status: 400 },
    );
  }

  const username = process.env.ADMIN_USERNAME;
  const passwordHash = process.env.ADMIN_PASSWORD_HASH;
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!username || !passwordHash || !secret || secret.length < 32) {
    return NextResponse.json(
      { error: "Dịch vụ xác thực chưa được cấu hình." },
      { status: 503 },
    );
  }

  const validPassword = await compare(body.password, passwordHash);
  if (body.username !== username || !validPassword) {
    return NextResponse.json(
      { error: "Tên đăng nhập hoặc mật khẩu không đúng." },
      { status: 401 },
    );
  }

  attempts.delete(key);
  const token = await createAdminSessionToken();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(
    "casedesk_admin_session",
    token,
    adminSessionCookieOptions(),
  );
  return response;
}
