// Runs before every test file. Points Prisma at a dedicated test database and
// provides a deterministic session secret. Must run before any app import.
process.env.DATABASE_URL = "file:./test.db"; // resolved relative to prisma/
process.env.SESSION_SECRET = "vitest-test-secret-0123456789abcdef0123456789";
process.env.NODE_ENV = "test";
process.env.MAX_RESUME_SIZE_MB = "5";

// Server actions now call the Express API (started by global-setup.ts on this
// port). Set here too because vitest workers do not inherit the main process env.
process.env.API_BASE_URL = "http://127.0.0.1:4199";