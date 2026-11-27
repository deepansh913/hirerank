import { NextResponse } from "next/server";
import { hrRegisterSchema } from "@/lib/validation/schemas";
import { registerHR, AuthServiceError } from "@/services/auth/service";
import { createSession, setSessionCookie } from "@/lib/auth/session";
import { checkRateLimit, clientKey } from "@/lib/security/rate-limit";
import { prisma } from "@/lib/db/prisma";

export async function POST(request: Request) {
  if (!checkRateLimit(clientKey(request, "register"), { limit: 10, windowMs: 60_000 })) {
    return NextResponse.json({ ok: false, error: "Too many attempts. Please wait a minute and try again." }, { status: 429 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 });
  }
  const parsed = hrRegisterSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".") || "form";
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return NextResponse.json({ ok: false, error: "Please fix the highlighted fields.", fieldErrors }, { status: 400 });
  }
  try {
    const { userId } = await registerHR({
      name: parsed.data.name,
      email: parsed.data.email,
      password: parsed.data.password,
      companyName: parsed.data.companyName,
      jobTitle: parsed.data.jobTitle,
    });
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const token = await createSession({ userId: user.id, email: user.email, role: "HR", name: user.name });
    await setSessionCookie(token);
    return NextResponse.json({ ok: true, redirectTo: "/hr/dashboard" });
  } catch (err) {
    if (err instanceof AuthServiceError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: 409 });
    }
    console.error("[api] hr register:", err);
    return NextResponse.json({ ok: false, error: "Registration failed. Please try again." }, { status: 500 });
  }
}
