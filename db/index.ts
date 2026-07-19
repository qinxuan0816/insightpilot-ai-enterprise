import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

declare global {
  // The Worker entry injects the platform binding before routing each request.
  var __INSIGHTPILOT_DB__: D1Database | undefined;
}

export function getDb() {
  const binding = globalThis.__INSIGHTPILOT_DB__;
  if (!binding) throw new Error("The InsightPilot database binding is unavailable.");
  return drizzle(binding, { schema });
}
