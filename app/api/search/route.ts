import { desc } from "drizzle-orm";
import { getDb } from "../../../db";
import { auditEvents, datasets, workspaceItems } from "../../../db/schema";

export async function GET(request: Request) {
  const query = (new URL(request.url).searchParams.get("q") ?? "").trim().toLowerCase();
  if (query.length < 2) return Response.json({ results: [] });
  const db = getDb();
  const [items, sources, events] = await Promise.all([
    db.select().from(workspaceItems).orderBy(desc(workspaceItems.updatedAt)).limit(100),
    db.select().from(datasets).orderBy(desc(datasets.createdAt)).limit(50),
    db.select().from(auditEvents).orderBy(desc(auditEvents.createdAt)).limit(100),
  ]);
  const results = [
    ...items.filter(x => `${x.name} ${x.type} ${x.status} ${x.owner}`.toLowerCase().includes(query)).map(x => ({ id:`workspace-${x.id}`, title:x.name, subtitle:`${x.type} · ${x.status}`, module:x.type })),
    ...sources.filter(x => x.name.toLowerCase().includes(query)).map(x => ({ id:`dataset-${x.id}`, title:x.name, subtitle:`Dataset · ${x.rowCount} rows`, module:"Data Sources" })),
    ...events.filter(x => `${x.actor} ${x.action} ${x.entityType} ${x.detail}`.toLowerCase().includes(query)).map(x => ({ id:`audit-${x.id}`, title:x.detail, subtitle:`${x.actor} · ${x.action.replaceAll("_"," ")}`, module:"Audit Log" })),
  ].slice(0, 12);
  return Response.json({ results });
}
