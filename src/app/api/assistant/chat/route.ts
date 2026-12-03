import { proxyStream } from "@/lib/api-proxy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// POST /api/assistant/chat — streaming SSE chat turn, proxied to the Render API.
// The stream is relayed chunk-for-chunk so the browser sees tokens arrive live.
export async function POST(request: Request) {
  return proxyStream(request, "/api/assistant/chat");
}