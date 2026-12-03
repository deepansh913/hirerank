/** Focused check: candidate + HR endpoints (the last two migrated modules). */
import { PrismaClient } from "@prisma/client";

const BASE = "http://127.0.0.1:4000";
const prisma = new PrismaClient();

function ok(label: string, cond: boolean, extra = "") {
  console.log(`${cond ? "PASS" : "FAIL"}  ${label}${extra ? "  — " + extra : ""}`);
  if (!cond) process.exitCode = 1;
}

async function login(email: string, password: string): Promise<string> {
  const res = await fetch(`${BASE}/api/auth/candidate/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const jar = (res.headers.getSetCookie?.() ?? []).map((c) => c.split(";")[0]).join("; ");
  if (!jar) throw new Error(`login failed: ${res.status}`);
  return jar;
}

async function loginHr(email: string, password: string): Promise<string> {
  const res = await fetch(`${BASE}/api/auth/hr/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const jar = (res.headers.getSetCookie?.() ?? []).map((c) => c.split(";")[0]).join("; ");
  if (!jar) throw new Error(`hr login failed: ${res.status}`);
  return jar;
}

async function main() {
  const jar = await login("alice@example.com", "Password123");
  const hrJar = await loginHr("hr@technova.io", "Password123");
  console.log("logged in as candidate + HR\n");

  // ── candidate: profile completion ───────────────────────────────────
  const comp = await fetch(`${BASE}/api/candidate/profile/completion`, { headers: { cookie: jar } }).then((r) => r.json());
  ok("profile completion", typeof comp.percent === "number", `percent=${comp.percent}`);

  // ── candidate: save job toggle ───────────────────────────────────────
  const job = await prisma.job.findFirst({ where: { status: "PUBLISHED" } });
  if (job) {
    const save = await fetch(`${BASE}/api/candidate/jobs/${job.id}/save`, { method: "POST", headers: { cookie: jar } });
    const saveBody = await save.json();
    ok("save job", save.status === 200 && saveBody.ok, saveBody.message ?? saveBody.error ?? "");
    const row = await prisma.savedJob.findFirst({ where: { candidateId: (await prisma.candidateProfile.findFirstOrThrow({ where: { user: { email: "alice@example.com" } } })).id, jobId: job.id } });
    ok("saved job persisted", Boolean(row));
    const unsave = await fetch(`${BASE}/api/candidate/jobs/${job.id}/save`, { method: "POST", headers: { cookie: jar } });
    ok("unsave job (toggle)", unsave.status === 200, (await unsave.json()).message ?? "");
  }

  // ── HR: create job, then update / status / duplicate / delete ─────────
  const company = await prisma.company.findFirstOrThrow();
  const newJob = {
    title: "Smoke Test Engineer",
    description: "Created by the API smoke test.",
    requiredSkills: "TypeScript, Node.js",
    preferredSkills: "",
    employmentType: "FULL_TIME",
    workplaceType: "REMOTE",
    experienceLevel: "MID",
    minExperienceYears: 2,
    currency: "INR",
    salaryVisible: false,
    openings: 1,
    status: "DRAFT",
  };
  const created = await fetch(`${BASE}/api/hr/jobs`, {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie: hrJar },
    body: JSON.stringify(newJob),
  });
  const createdBody = await created.json();
  ok("HR create job", created.status === 200 && createdBody.ok,
    createdBody.message ?? createdBody.error ?? JSON.stringify(createdBody.fieldErrors ?? {}));

  const jobRow = await prisma.job.findFirst({ where: { title: "Smoke Test Engineer" }, orderBy: { createdAt: "desc" } });
  if (jobRow) {
    const patched = await fetch(`${BASE}/api/hr/jobs/${jobRow.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", cookie: hrJar },
      body: JSON.stringify({ ...newJob, title: "Smoke Test Engineer v2" }),
    });
    ok("HR update job", patched.status === 200, (await patched.json()).message ?? "");
    const afterPatch = await prisma.job.findUniqueOrThrow({ where: { id: jobRow.id } });
    ok("job title persisted", afterPatch.title === "Smoke Test Engineer v2", afterPatch.title);

    const status = await fetch(`${BASE}/api/hr/jobs/${jobRow.id}/status`, {
      method: "POST", headers: { "Content-Type": "application/json", cookie: hrJar }, body: JSON.stringify({ status: "PUBLISHED" }),
    });
    ok("HR set job status", status.status === 200, (await status.json()).message ?? "");
    const afterStatus = await prisma.job.findUniqueOrThrow({ where: { id: jobRow.id } });
    ok("job status persisted", afterStatus.status === "PUBLISHED", afterStatus.status);

    const dup = await fetch(`${BASE}/api/hr/jobs/${jobRow.id}/duplicate`, { method: "POST", headers: { cookie: hrJar } });
    ok("HR duplicate job", dup.status === 200, (await dup.json()).message ?? "");
    const copy = await prisma.job.findFirst({ where: { title: "Smoke Test Engineer v2 (copy)" } });
    ok("duplicate persisted as DRAFT", copy?.status === "DRAFT", copy?.status ?? "not found");

    const del = await fetch(`${BASE}/api/hr/jobs/${jobRow.id}`, { method: "DELETE", headers: { cookie: hrJar } });
    ok("HR delete job", del.status === 200, (await del.json()).message ?? "");
    const gone = await prisma.job.findUnique({ where: { id: jobRow.id } });
    ok("job deleted from DB", gone === null);
    if (copy) await prisma.job.delete({ where: { id: copy.id } });
  }

  // ── HR: cross-company isolation ──────────────────────────────────────
  const otherCompanyJob = await prisma.job.findFirst({ where: { companyId: { not: company.id } } });
  if (otherCompanyJob) {
    const res = await fetch(`${BASE}/api/hr/jobs/${otherCompanyJob.id}/status`, {
      method: "POST", headers: { "Content-Type": "application/json", cookie: hrJar }, body: JSON.stringify({ status: "CLOSED" }),
    });
    ok("cross-company job → 404", res.status === 404, `http ${res.status}`);
  } else {
    ok("cross-company job → 404", false, "no second company job seeded");
  }

  // ── candidate cannot hit HR endpoints ────────────────────────────────
  const forbidden = await fetch(`${BASE}/api/hr/jobs`, {
    method: "POST", headers: { "Content-Type": "application/json", cookie: jar }, body: JSON.stringify(newJob),
  });
  ok("candidate blocked from HR API", forbidden.status === 403 || forbidden.status === 401, `http ${forbidden.status}`);

  await prisma.$disconnect();
  console.log(process.exitCode ? "\nFAILED" : "\nPASSED");
}

main();