// Runs before every test file. Points Prisma at a dedicated test database and
// provides a deterministic session secret. Must run before any app import.
process.env.DATABASE_URL = "file:./test.db"; // resolved relative to prisma/
process.env.SESSION_SECRET = "vitest-test-secret-0123456789abcdef0123456789";
process.env.NODE_ENV = "test";
process.env.MAX_RESUME_SIZE_MB = "5";
