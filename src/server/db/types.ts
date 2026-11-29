import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
/** A database handle or an open transaction: store functions accept either. */
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0] | Db;
