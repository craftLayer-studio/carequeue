/**
 * Stand-in for ./pglite in the Cloudflare Workers build (aliased in next.config.ts). Workers
 * always use Hyperdrive, so this is never called; it keeps PGlite out of the Worker bundle.
 */
import type { Db } from "./types";

function unavailable(): never {
  throw new Error("PGlite is not available on Cloudflare Workers. Configure the HYPERDRIVE binding.");
}

export async function createMemoryDb(): Promise<Db> {
  return unavailable();
}

export async function createFileDb(): Promise<Db> {
  return unavailable();
}
