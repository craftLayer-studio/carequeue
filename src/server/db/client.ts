import { getCloudflareContext } from "@opennextjs/cloudflare";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import type { Db } from "./types";

export type { Db, Tx } from "./types";

/** True inside the Cloudflare Workers runtime (workerd), false in Node (dev, tests, CLIs). */
function onWorkers(): boolean {
  return typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";
}

function pgDb(connectionString: string, max: number): Db {
  // idleTimeoutMillis 0: no idle timers. On Workers the pool lives only as long as the request.
  return drizzlePg({ client: new Pool({ connectionString, max, idleTimeoutMillis: 0 }), schema }) as unknown as Db;
}

/**
 * Workers: one pg pool per request through the HYPERDRIVE binding (Hyperdrive pools the real
 * connections, and a client must never be shared across requests). Keyed by the request's
 * ExecutionContext so repeated getDb() calls in one request reuse it. Migrations and seeding are
 * run by `pnpm db:migrate` and `pnpm db:seed`, not at request time.
 */
const perRequest = new WeakMap<object, Db>();

function workersDb(): Db {
  const { env, ctx } = getCloudflareContext();
  const hyperdrive = (env as unknown as { HYPERDRIVE?: { connectionString: string } }).HYPERDRIVE;
  if (!hyperdrive) throw new Error("HYPERDRIVE binding is missing. Configure it in wrangler.jsonc.");
  const key = ctx as unknown as object;
  let db = perRequest.get(key);
  if (!db) {
    db = pgDb(hyperdrive.connectionString, 5);
    perRequest.set(key, db);
  }
  return db;
}

async function createNodeDb(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  let db: Db;
  if (url) {
    db = pgDb(url, 5);
    const path = await import("node:path");
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    await migrate(db as never, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  } else {
    // Dev only. The Worker build swaps ./pglite for a stub (next.config.ts).
    const { createFileDb } = await import("./pglite");
    db = await createFileDb();
  }
  if (process.env.CAREQUEUE_AUTOSEED !== "0") {
    const { seedIfEmpty } = await import("./seed");
    await seedIfEmpty(db);
  }
  return db;
}

const globalForDb = globalThis as unknown as { __carequeueDb?: Promise<Db> };

/**
 * The app database. On Cloudflare Workers: Postgres through Hyperdrive, per request. In Node:
 * created once per process (survives dev hot reloads); Postgres when DATABASE_URL is set,
 * otherwise a PGlite file DB in ./.data/pglite. An empty Node DB is seeded with the demo clinic
 * on first use unless CAREQUEUE_AUTOSEED=0.
 */
export function getDb(): Promise<Db> {
  if (onWorkers()) return Promise.resolve(workersDb());
  if (!globalForDb.__carequeueDb) {
    globalForDb.__carequeueDb = createNodeDb().catch((err) => {
      globalForDb.__carequeueDb = undefined;
      throw err;
    });
  }
  return globalForDb.__carequeueDb;
}
