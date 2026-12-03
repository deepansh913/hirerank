import { proxyUpload } from "@/lib/api-proxy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// POST multipart/form-data with field "file". Proxied to the Render API, which
// owns storage and parsing. The body is piped through, never buffered twice.
export async function POST(request: Request) {
  return proxyUpload(request, "/api/resumes/upload");
}