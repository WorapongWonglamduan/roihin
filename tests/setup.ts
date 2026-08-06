import { config as loadEnv } from "dotenv";

// Must run before any other import — src/lib/prisma.ts builds its pg.Pool from
// process.env.DB_* at module-eval time (ES module imports are hoisted ahead of this file's
// own top-level code otherwise), so the env vars have to already be set when that module loads.
loadEnv({ path: ".env.test", override: true });
