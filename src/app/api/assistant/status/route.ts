import { NextResponse } from "next/server";
import { requireCandidateProfile, AuthError } from "@/lib/auth/guards";
import { checkAssistantStatus } from "@/services/assistant/provider";
import { checkRateLimit, clientKey } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

// GET /api/assistant/status — is the active AI provider (Gemini or Ollama)
// reachable? Authenticated + rate-limited, so it may spend a 1-token model
// probe. Never leaks the full base URL or the API key — host only.
export async function GET(request: Request) {
  if (!checkRateLimit(clientKey(request, "assistant-status"), { limit: 30, windowMs: 60_000 })) {
    return NextResponse.json({ ok: false, error: "Too many requests." }, { status: 429 });
  }
  try {
    await requireCandidateProfile();
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
    }
    throw err;
  }
  const ai = await checkAssistantStatus();
  return NextResponse.json({ ok: true, ai });
}
