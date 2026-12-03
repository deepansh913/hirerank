import { proxyJson } from "@/lib/api-proxy";

export const dynamic = "force-dynamic";

// POST /api/auth/logout — proxied to the Render API, which clears the session
// cookie on its own domain. The Next.js-side cookie is cleared by the client
// calling this same origin, so both jars are emptied.
export async function POST(request: Request) {
  return proxyJson(request, "/api/auth/logout");
}