/**
 * Server-side proxy helpers for the Render API.
 *
 * Four endpoints are called directly by the browser (`/api/notifications`,
 * `/api/auth/logout`, `/api/assistant/chat`, `/api/resumes/upload`). Rather than
 * exposing Render to the browser — which would need CORS and cross-origin
 * cookies — these Next.js route handlers forward the request server-to-server
 * and relay the response. The browser only ever talks to Vercel.
 */
import { getCookieHeader } from "@/lib/auth/session";

const BASE = () => process.env.API_BASE_URL ?? "";

function upstreamHeaders(extra?: Record<string, string>): Record<string, string> {
  return { ...(extra ?? {}) };
}

/** Forward a JSON request and relay the JSON response. */
export async function proxyJson(request: Request, path: string): Promise<Response> {
  const base = BASE();
  if (!base) {
    return Response.json({ ok: false, error: "API_BASE_URL is not configured." }, { status: 503 });
  }
  const cookie = await getCookieHeader();
  const body = await request.text();

  const upstream = await fetch(`${base}${path}`, {
    method: request.method,
    headers: upstreamHeaders({
      ...(body ? { "Content-Type": request.headers.get("content-type") ?? "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
    }),
    body: body || undefined,
    cache: "no-store",
  });

  const text = await upstream.text();
  return new Response(text, {
    status: upstream.status,
    headers: { "Content-Type": upstream.headers.get("content-type") ?? "application/json" },
  });
}

/**
 * Forward a streaming request (SSE) and relay the stream.
 * `duplex: "half"` is required by Node's fetch when sending a stream body.
 */
export async function proxyStream(request: Request, path: string): Promise<Response> {
  const base = BASE();
  if (!base) {
    return new Response(
      `event: error\ndata: ${JSON.stringify({ error: "API_BASE_URL is not configured." })}\n\n`,
      { status: 503, headers: { "Content-Type": "text/event-stream; charset=utf-8" } },
    );
  }
  const cookie = await getCookieHeader();

  const upstream = await fetch(`${base}${path}`, {
    method: request.method,
    headers: upstreamHeaders({
      "Content-Type": request.headers.get("content-type") ?? "application/json",
      ...(cookie ? { cookie } : {}),
    }),
    body: request.body,
    // @ts-expect-error -- duplex is required for streaming request bodies in Node
    duplex: "half",
    cache: "no-store",
  });

  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}

/**
 * Forward a multipart upload. The body is piped straight through so the file
 * never lands in Vercel's memory twice.
 */
export async function proxyUpload(request: Request, path: string): Promise<Response> {
  const base = BASE();
  if (!base) {
    return Response.json({ ok: false, error: "API_BASE_URL is not configured." }, { status: 503 });
  }
  const cookie = await getCookieHeader();

  const upstream = await fetch(`${base}${path}`, {
    method: "POST",
    headers: upstreamHeaders({
      // Deliberately NOT setting Content-Type — fetch derives it with the boundary.
      ...(cookie ? { cookie } : {}),
    }),
    body: request.body,
    // @ts-expect-error -- duplex is required for streaming request bodies in Node
    duplex: "half",
    cache: "no-store",
  });

  const text = await upstream.text();
  return new Response(text, {
    status: upstream.status,
    headers: { "Content-Type": upstream.headers.get("content-type") ?? "application/json" },
  });
}