import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

/** The database: Postgres on Neon, through Prisma.
 *
 *  The connection is made on first use, not when this file loads, so
 *  building the site never needs a database. Use it like any Prisma
 *  client: `db.adminUser.findUnique(...)`. */

const store = globalThis as unknown as { adevaDb?: PrismaClient };

export const dbConfigured = () => Boolean(process.env.DATABASE_URL);

function client(): PrismaClient {
  if (!store.adevaDb) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    store.adevaDb = new PrismaClient({
      adapter: new PrismaPg({ connectionString: url }),
    });
  }
  return store.adevaDb;
}

export const db = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const c = client();
    const value = Reflect.get(c, prop, c);
    return typeof value === "function" ? value.bind(c) : value;
  },
});
