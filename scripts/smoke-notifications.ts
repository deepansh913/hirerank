/** Focused check: notification mark-read endpoints. */
import { PrismaClient } from "@prisma/client";

const BASE = "http://127.0.0.1:4000";
const prisma = new PrismaClient();

function ok(label: string, cond: boolean, extra = "") {
  console.log(`${cond ? "PASS" : "FAIL"}  ${label}${extra ? "  — " + extra : ""}`);
  if (!cond) process.exitCode = 1;
}

async function main() {
  const login = await fetch(`${BASE}/api/auth/candidate/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "alice@example.com", password: "Password123" }),
  });
  const jar = (login.headers.getSetCookie?.() ?? []).map((c) => c.split(";")[0]).join("; ");

  const alice = await prisma.user.findUniqueOrThrow({ where: { email: "alice@example.com" } });
  const bob = await prisma.user.findUnique({ where: { email: "bob@example.com" } });

  // Alice's own notification → must succeed.
  const mine = await prisma.notification.create({
    data: { userId: alice.id, title: "Smoke: mine", message: "x", type: "SYSTEM" },
  });
  const r1 = await fetch(`${BASE}/api/notifications/${mine.id}/read`, {
    method: "POST", headers: { cookie: jar },
  });
  const after = await prisma.notification.findUniqueOrThrow({ where: { id: mine.id } });
  ok("mark own notification read", r1.status === 200 && after.read === true, `http ${r1.status}, read=${after.read}`);

  // Someone else's notification → must be 404, not 200.
  if (bob) {
    const theirs = await prisma.notification.create({
      data: { userId: bob.id, title: "Smoke: theirs", message: "x", type: "SYSTEM" },
    });
    const r2 = await fetch(`${BASE}/api/notifications/${theirs.id}/read`, {
      method: "POST", headers: { cookie: jar },
    });
    const untouched = await prisma.notification.findUniqueOrThrow({ where: { id: theirs.id } });
    ok("another user's notification → 404", r2.status === 404 && untouched.read === false,
      `http ${r2.status}, read=${untouched.read}`);
    await prisma.notification.delete({ where: { id: theirs.id } });
  } else {
    ok("another user's notification → 404", false, "no second user seeded");
  }

  // read-all
  await prisma.notification.create({
    data: { userId: alice.id, title: "Smoke: unread A", message: "x", type: "SYSTEM" },
  });
  await prisma.notification.create({
    data: { userId: alice.id, title: "Smoke: unread B", message: "x", type: "SYSTEM" },
  });
  const r3 = await fetch(`${BASE}/api/notifications/read-all`, { method: "POST", headers: { cookie: jar } });
  const remaining = await prisma.notification.count({ where: { userId: alice.id, read: false } });
  ok("mark all read", r3.status === 200 && remaining === 0, `http ${r3.status}, unread left=${remaining}`);

  // anonymous
  const r4 = await fetch(`${BASE}/api/notifications/read-all`, { method: "POST" });
  ok("anonymous rejected", r4.status === 401, `http ${r4.status}`);

  await prisma.notification.deleteMany({ where: { title: { startsWith: "Smoke:" } } });
  await prisma.$disconnect();
  console.log(process.exitCode ? "\nFAILED" : "\nPASSED");
}

main();