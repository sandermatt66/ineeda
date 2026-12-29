// Keep the existing DATABASE_URL and schema; use the workspace's PostgreSQL
// driver, which supports both the local database and external PostgreSQL.
export { db, pool } from "@workspace/db";
