/**
 * PGlite (embedded Postgres in WebAssembly) for local dev and tests only. Imported dynamically
 * from client.ts, and replaced by an empty stub in the Cloudflare Workers build (see
 * next.config.ts), so PGlite and its WASM never ship in the Worker bundle.
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "./schema";
import type { Db } from "./types";

const MIGRATIONS = path.join(process.cwd(), "drizzle");

async function open(client: PGlite): Promise<Db> {
  const db = drizzle({ client, schema });
  await migrate(db, { migrationsFolder: MIGRATIONS });
  return db as unknown as Db;
}

/** In-memory PGlite with migrations applied. Used by tests. */
export function createMemoryDb(): Promise<Db> {
  return open(new PGlite());
}

/** File-backed PGlite in PGLITE_DIR (default ./.data/pglite) with migrations applied. Dev only. */
export function createFileDb(): Promise<Db> {
  const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite");
  mkdirSync(path.dirname(dir), { recursive: true });
  return open(new PGlite(dir));
}
