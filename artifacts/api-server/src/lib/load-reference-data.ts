import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { count } from "drizzle-orm";
import { services, zipCodes } from "@workspace/db";
import { db } from "../db";
import { logger } from "./logger";

interface ReferenceData {
  services: { name: string; value: string }[];
  // [zipCode, city, state, latitude, longitude]
  zips: [string, string, string, string, string][];
}

// Resolves from dist/index.mjs, where esbuild bundles this module.
const dataFile = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../data/reference-data.json.gz",
);

/**
 * Publishing copies the database structure but not its rows, so add any
 * missing services and ZIP codes at startup. Existing rows are never changed.
 */
export async function loadReferenceData(): Promise<void> {
  const data: ReferenceData = JSON.parse(
    gunzipSync(await readFile(dataFile)).toString("utf-8"),
  );

  const [serviceTotal] = await db.select({ n: count() }).from(services);
  if (serviceTotal.n < data.services.length) {
    await db.insert(services).values(data.services).onConflictDoNothing();
    logger.info("Added missing services");
  }

  const [zipTotal] = await db.select({ n: count() }).from(zipCodes);
  if (zipTotal.n < data.zips.length) {
    const rows = data.zips.map(([zipCode, city, state, latitude, longitude]) => ({
      zipCode,
      city,
      state,
      latitude,
      longitude,
    }));
    for (let i = 0; i < rows.length; i += 1000) {
      await db
        .insert(zipCodes)
        .values(rows.slice(i, i + 1000))
        .onConflictDoNothing();
    }
    logger.info("Added missing ZIP codes");
  }
}
