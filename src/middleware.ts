import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE = "hirerank_session";

function getKey(): Uint8Array {
  return new TextEncoder().encode(process.env.SESSION_SECRET ?? "");
}

async function readSession(request: NextRequest): Promise<{ role: string } | null> {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token || !process.env.SESSION_SECRET) return null;
  try {
    const { payload } = await jwtVerify(token, getKey(), { algorithms: ["HS256"] });
    if (payload.role === "CANDIDATE" || payload.role === "HR") {
      return { role: payload.role };
    }
    return null;
  } catch {
    return null;
  }
}

const CANDIDATE_PREFIX = "/candidate";
const HR_PREFIX = "/hr";
const AUTH_PREFIX = "/auth";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await readSession(request);

  // Protect candidate area.
  if (pathname.startsWith(CANDIDATE_PREFIX)) {
    if (!session) {
      const url = request.nextUrl.clone();
      url.pathname = "/auth/candidate/login";
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    if (session.role !== "CANDIDATE") {
      const url = request.nextUrl.clone();
      url.pathname = "/";
      return NextResponse.redirect(url);
    }
  }

  // Protect HR area.
  if (pathname.startsWith(HR_PREFIX)) {
    if (!session) {
      const url = request.nextUrl.clone();
      url.pathname = "/auth/hr/login";
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    if (session.role !== "HR") {
      const url = request.nextUrl.clone();
      url.pathname = "/";
      return NextResponse.redirect(url);
    }
  }

  // Keep signed-in users away from auth pages.
  if (pathname.startsWith(AUTH_PREFIX) && session) {
    const url = request.nextUrl.clone();
    url.pathname = session.role === "CANDIDATE" ? "/candidate/dashboard" : "/hr/dashboard";
    return NextResponse.redirect(url);
  }

  const response = NextResponse.next();
  // Basic security headers for all responses.
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return response;
}

export const config = {
  matcher: ["/candidate/:path*", "/hr/:path*", "/auth/:path*"],
};
