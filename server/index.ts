import { createApp } from "./app";

/**
 * Entry point for the Render deployment.
 *
 * Render provides PORT; locally `npm run dev:server` defaults to 4000.
 */
const port = Number(process.env.PORT ?? 4000);

const server = createApp().listen(port, () => {
  console.log(`[hirerank-api] listening on :${port} (${process.env.NODE_ENV ?? "development"})`);
});

for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => {
    console.log(`[hirerank-api] ${signal} received — closing server`);
    server.close(() => process.exit(0));
  });
}