// Centralised, validated access to environment variables.

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function optional(name: string, fallback: string): string {
  return process.env[name] ?? fallback;
}

function int(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const env = {
  databaseUrl: () => required("DATABASE_URL"),
  sessionSecret: () => required("SESSION_SECRET"),
  sessionMaxAge: () => int("SESSION_MAX_AGE", 7 * 24 * 60 * 60),
  maxResumeSizeMb: () => int("MAX_RESUME_SIZE_MB", 5),
  resumeStorageDir: () => optional("RESUME_STORAGE_DIR", "storage/resumes"),
  ollamaBaseUrl: () => process.env.OLLAMA_BASE_URL?.trim() || null,
  ollamaModel: () => process.env.OLLAMA_MODEL?.trim() || null,
  geminiApiKey: () => process.env.GEMINI_API_KEY?.trim() || null,
  smtpConfigured: () => Boolean(process.env.SMTP_HOST),
};
