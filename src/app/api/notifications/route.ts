import { proxyJson } from "@/lib/api-proxy";

export const dynamic = "force-dynamic";

// GET /api/notifications — proxied to the Render API. Loaded client-side by the
// header bell so page renders never block on these two queries.
export async function GET(request: Request) {
  return proxyJson(request, "/api/notifications");
}