import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let _sql: NeonQueryFunction<false, false> | undefined;

export function getSql(): NeonQueryFunction<false, false> {
  if (_sql) return _sql;

  const databaseUrl = process.env["DATABASE_URL"];
  if (!databaseUrl) {
    throw new Error(
      "Missing DATABASE_URL environment variable. Set your Neon Postgres URL in .env.",
    );
  }

  _sql = neon(databaseUrl);
  return _sql;
}
