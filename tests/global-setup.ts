// Pushes the Prisma schema to the dedicated test database (prisma/test.db),
// then boots the Express API server in-process so migrated server actions have
// a real HTTP target during tests.
import { execSync } from "node:child_process";
import path from "node:path";
import type { Server } from "node:http";

// Must be set before any app module is imported — the Prisma client and the
// session signer both read these at module load.
process.env.DATABASE_URL = "file:./test.db"; // resolved relative to prisma/
process.env.SESSION_SECRET = "vitest-test-secret-0123456789abcdef0123456789";
process.env.NODE_ENV = "test";
process.env.MAX_RESUME_SIZE_MB = "5";

export const API_PORT = 4199;
export const API_BASE = `http://127.0.0.1:${API_PORT}`;

export default async function globalSetup() {
  const root = path.resolve(__dirname, "..");

  execSync("npx prisma db push --skip-generate", {
    cwd: root,
    env: { ...process.env, DATABASE_URL: "file:./test.db" },
    stdio: "inherit",
  });

  // The Express app is imported lazily so the env above is already in place.
  const { createApp } = await import("../server/app");
  const server: Server = await new Promise((resolve) => {
    const s = createApp().listen(API_PORT, "127.0.0.1", () => resolve(s));
  });
  process.env.API_BASE_URL = API_BASE;

  return async function teardown() {
    await new Promise<void>((done) => server.close(() => done()));
  };
}