import { NextResponse } from "next/server";
import { loginSchema } from "@/lib/validation/schemas";
import { login, AuthServiceError } from "@/services/auth/service";
import { setSessionCookie } from "@/lib/auth/session";
import { checkRateLimit, clientKey } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  if (!checkRateLimit(clientKey(request, "login"), { limit: 10, windowMs: 60_000 })) {
    return NextResponse.json({ ok: false, error: "Too many attempts. Please wait a minute and try again." }, { status: 429 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 });
  }
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Enter a valid email and password." }, { status: 400 });
  }
  try {
    const session = await login(parsed.data.email, parsed.data.password, "CANDIDATE");
    await setSessionCookie(session.token);
    return NextResponse.json({ ok: true, redirectTo: "/candidate/dashboard" });
  } catch (err) {
    if (err instanceof AuthServiceError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: 401 });
    }
    console.error("[api] candidate login:", err);
    return NextResponse.json({ ok: false, error: "Sign-in failed. Please try again." }, { status: 500 });
  }
}
