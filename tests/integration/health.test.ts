// Integration test for the public health/diagnostic endpoint.
import { describe, it, expect, beforeEach } from "vitest";
import { GET } from "@/app/api/health/route";
import { resetDb, createCandidate, createHr, createJob } from "../helpers";

beforeEach(async () => {
  await resetDb();
});

describe("GET /api/health", () => {
  it("reports env presence and a reachable database with counts", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.env.DATABASE_URL).toBe(true);
    expect(body.env.SESSION_SECRET).toBe(true);
    expect(body.db.ok).toBe(true);
    expect(body.db.users).toBe(0);

    await createCandidate("a@example.com");
    const hr = await createHr("hr@example.com", "Acme");
    await createJob(hr.hrProfile!.companyId, hr.id);

    const body2 = await (await GET()).json();
    expect(body2.db.ok).toBe(true);
    expect(body2.db.users).toBe(2);
    expect(body2.db.companies).toBe(1);
    expect(body2.db.jobs).toBe(1);
  });

  it("reports AI provider status without leaking any key", async () => {
    const body = await (await GET()).json();
    expect(typeof body.env.GEMINI_API_KEY).toBe("boolean");
    expect(body.ai).toBeTruthy();
    expect(typeof body.ai.configured).toBe("boolean");
    expect(typeof body.ai.available).toBe("boolean");
    // Whatever the local env has, the payload must never contain key material.
    const raw = JSON.stringify(body);
    expect(raw).not.toMatch(/AIza[0-9A-Za-z_-]{10,}/);
    expect(raw.toLowerCase()).not.toContain("apikey=");
  });
});
