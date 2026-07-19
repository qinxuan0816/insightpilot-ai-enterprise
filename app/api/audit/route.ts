import { desc } from "drizzle-orm";
import { getDb } from "../../../db";
import { auditEvents } from "../../../db/schema";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const actor = (url.searchParams.get("actor") ?? "").toLowerCase();
  const action = (url.searchParams.get("action") ?? "").toLowerCase();
  const entityType = (url.searchParams.get("entityType") ?? "").toLowerCase();
  const from = url.searchParams.get("from") ?? "";
  const to = url.searchParams.get("to") ?? "";
  const rows = await getDb().select().from(auditEvents).orderBy(desc(auditEvents.createdAt)).limit(250);
  const events = rows.filter(row => {
    const created = row.createdAt.slice(0, 10);
    return (!actor || row.actor.toLowerCase().includes(actor)) &&
      (!action || row.action.toLowerCase() === action) &&
      (!entityType || row.entityType.toLowerCase() === entityType) &&
      (!from || created >= from) && (!to || created <= to);
  });
  return Response.json({ events, total: events.length });
}
