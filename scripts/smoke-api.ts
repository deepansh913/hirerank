/** Ad-hoc smoke test for the Express API. Not part of the vitest suite. */
import { PrismaClient } from "@prisma/client";

const BASE = "http://127.0.0.1:4000";
const prisma = new PrismaClient();

async function login(email: string, password: string): Promise<string> {
  const res = await fetch(`${BASE}/api/auth/candidate/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const jar = (res.headers.getSetCookie?.() ?? []).map((c) => c.split(";")[0]).join("; ");
  if (!jar) throw new Error(`login failed for ${email}: ${res.status}`);
  return jar;
}

function ok(label: string, cond: boolean, extra = "") {
  console.log(`${cond ? "PASS" : "FAIL"}  ${label}${extra ? "  — " + extra : ""}`);
  if (!cond) process.exitCode = 1;
}

async function call<T>(jar: string, method: string, path: string, body?: unknown): Promise<{ status: number; body: T }> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { "Content-Type": "application/json", cookie: jar },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, body: (text ? JSON.parse(text) : {}) as T };
}

type Res = { ok: boolean; error?: string; roadmapId?: string; resumeId?: string; percent?: number };

async function main() {
  const jar = await login("alice@example.com", "Password123");
  console.log("logged in\n");

  // ── roadmaps ────────────────────────────────────────────────────────
  const created = await call<Res>(jar, "POST", "/api/roadmaps", { targetRole: "Site Reliability Engineer" });
  ok("create roadmap", created.body.ok, created.body.roadmapId ?? "");
  const roadmapId = created.body.roadmapId!;

  const roadmap = await prisma.careerRoadmap.findUnique({
    where: { id: roadmapId },
    include: { phases: { include: { tasks: true } } },
  });
  const task = roadmap?.phases[0]?.tasks[0];
  if (task) {
    const upd = await call<Res>(jar, "POST", `/api/roadmaps/${roadmapId}/tasks`, { taskKey: task.key, status: "DONE" });
    ok("mark task DONE", upd.body.ok, `percent=${upd.body.percent}`);
    const after = await prisma.roadmapTask.findUnique({ where: { id: task.id } });
    ok("progress persisted", after?.status === "DONE", `${task.status} → ${after?.status}`);
    const bad = await call<Res>(jar, "POST", `/api/roadmaps/${roadmapId}/tasks`, { taskKey: task.key, status: "NOPE" });
    ok("invalid status → 400", bad.status === 400, `http ${bad.status}`);
  }

  // ── portfolio ────────────────────────────────────────────────────────
  const proj = await call<Res>(jar, "POST", "/api/portfolio/projects", {
    title: "Smoke Test Project",
    description: "Created by the API smoke test",
    repoUrl: "https://github.com/deepansh913/Hirerank",
    techStack: ["TypeScript", "Next.js"],
  });
  ok("add portfolio project", proj.body.ok, proj.body.error ?? "");

  const project = await prisma.candidateProject.findFirst({
    where: { title: "Smoke Test Project" },
    orderBy: { createdAt: "desc" },
  });
  if (project) {
    const ver = await call<Res>(jar, "POST", `/api/portfolio/projects/${project.id}/verify`);
    ok("verify portfolio project", ver.body.ok, ver.body.error ?? "");
    const del = await call<Res>(jar, "DELETE", `/api/portfolio/projects/${project.id}`);
    ok("delete portfolio project", del.body.ok, del.body.error ?? "");
  } else {
    ok("verify portfolio project", false, "project row not found");
    ok("delete portfolio project", false, "project row not found");
  }

  // ── resume builder ───────────────────────────────────────────────────
  const resume = await call<Res>(jar, "POST", "/api/resume-builder", { title: "Smoke Resume", prefill: true });
  ok("create resume document", resume.body.ok, resume.body.resumeId ?? resume.body.error ?? "");
  const resumeId = resume.body.resumeId;
  if (resumeId) {
    const upd = await call<Res>(jar, "PATCH", `/api/resume-builder/${resumeId}`, { title: "Smoke Resume v2" });
    ok("update resume document", upd.body.ok, upd.body.error ?? "");
    const row = await prisma.resumeDocument.findUnique({ where: { id: resumeId } });
    ok("resume title persisted", row?.title === "Smoke Resume v2", row?.title ?? "");
    const del = await call<Res>(jar, "DELETE", `/api/resume-builder/${resumeId}`);
    ok("delete resume document", del.body.ok, del.body.error ?? "");
  }

  // ── notifications ────────────────────────────────────────────────────
  const note = await prisma.notification.findFirst({ where: { user: { email: "alice@example.com" }, read: false } });
  if (note) {
    const read = await call<Res>(jar, "POST", `/api/notifications/${note.id}/read`);
    ok("mark notification read", read.body.ok, read.body.error ?? "");
    const row = await prisma.notification.findUnique({ where: { id: note.id } });
    ok("notification read persisted", row?.read === true, String(row?.read));
  } else {
    ok("mark notification read", false, "no unread notification to test with");
  }
  const all = await call<Res>(jar, "POST", "/api/notifications/read-all");
  ok("mark all notifications read", all.body.ok, all.body.error ?? "");

  // ── ATS audit ────────────────────────────────────────────────────────
  const atsResume = await prisma.resume.findFirst({
    where: { candidate: { user: { email: "alice@example.com" } } },
    orderBy: { createdAt: "desc" },
  });
  if (atsResume) {
    const audit = await call<{ ok: boolean; audit?: { total: number } }>(jar, "POST", "/api/ats/audit", { resumeId: atsResume.id });
    ok("ATS audit", audit.body.ok && typeof audit.body.audit?.total === "number", `score=${audit.body.audit?.total}/100`);
  }

  // ── roadmap lifecycle end ────────────────────────────────────────────
  ok("regenerate roadmap", (await call<Res>(jar, "POST", `/api/roadmaps/${roadmapId}/regenerate`)).body.ok);
  ok("archive roadmap", (await call<Res>(jar, "POST", `/api/roadmaps/${roadmapId}/archive`)).body.ok);
  ok("delete roadmap", (await call<Res>(jar, "DELETE", `/api/roadmaps/${roadmapId}`)).body.ok);

  // ── auth guards ──────────────────────────────────────────────────────
  const anon = await call<Res>("", "POST", "/api/roadmaps", { targetRole: "x" });
  ok("anonymous rejected", anon.status === 401, `http ${anon.status}`);

  await prisma.$disconnect();
  console.log(process.exitCode ? "\nSMOKE TEST FAILED" : "\nSMOKE TEST PASSED");
}

main();