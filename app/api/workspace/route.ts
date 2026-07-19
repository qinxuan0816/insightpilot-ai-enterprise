import { and, desc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { auditEvents, workspaceItems } from "../../../db/schema";
import { getChatGPTUser } from "../../chatgpt-auth";

const allowed = new Set(["Forecast", "Reports", "Alerts", "Metric Catalog"]);

export async function GET(request: Request) {
  const type = new URL(request.url).searchParams.get("type") ?? "";
  if (!allowed.has(type)) return Response.json({ error: "Unsupported workspace item type." }, { status: 400 });
  const rows = await getDb().select().from(workspaceItems).where(eq(workspaceItems.type, type)).orderBy(desc(workspaceItems.createdAt)).limit(50);
  return Response.json({ items: rows.map(row => ({ ...row, configuration: JSON.parse(row.configuration) })) });
}

export async function POST(request: Request) {
  const user = await getChatGPTUser();
  const body = await request.json() as { type?: string; name?: string; configuration?: Record<string, unknown> };
  const type = body.type ?? ""; const name = body.name?.trim() ?? "";
  if (!allowed.has(type) || !name) return Response.json({ error: "Valid type and name are required." }, { status: 400 });
  if (name.length > 120) return Response.json({ error: "Name must be 120 characters or fewer." }, { status: 400 });
  if (body.configuration && (typeof body.configuration !== "object" || Array.isArray(body.configuration))) return Response.json({ error: "Configuration must be an object." }, { status: 400 });
  const owner = user?.email ?? "demo.user@insightpilot.example"; const db = getDb();
  const [item] = await db.insert(workspaceItems).values({ type, name, configuration: JSON.stringify(body.configuration ?? {}), owner }).returning();
  await db.insert(auditEvents).values({ actor: owner, action: "created", entityType: type, entityId: item.id, detail: `${name} created` });
  return Response.json({ item: { ...item, configuration: JSON.parse(item.configuration) } }, { status: 201 });
}

export async function PATCH(request: Request) {
  const user = await getChatGPTUser();
  const body = await request.json() as { id?: number; name?: string; type?: string; status?: string; configuration?: Record<string, unknown> };
  if ((!body.id && !body.name) || !body.type || !allowed.has(body.type)) return Response.json({ error: "Valid id or name and type required." }, { status: 400 });
  const allowedStatuses = new Set(["active", "open", "acknowledged", "resolved", "closed"]);
  if (body.status && !allowedStatuses.has(body.status)) return Response.json({ error: "Unsupported status transition." }, { status: 400 });
  if (body.configuration && (typeof body.configuration !== "object" || Array.isArray(body.configuration))) return Response.json({ error: "Configuration must be an object." }, { status: 400 });
  const identity = body.id ? eq(workspaceItems.id, body.id) : eq(workspaceItems.name, body.name ?? "");
  const db = getDb();
  const [existing] = await db.select().from(workspaceItems).where(and(identity, eq(workspaceItems.type, body.type))).limit(1);
  if (!existing) return Response.json({ error: "Workspace item not found." }, { status: 404 });
  let currentConfiguration: Record<string, unknown> = {};
  try { currentConfiguration = JSON.parse(existing.configuration); } catch { currentConfiguration = {}; }
  const configuration = body.configuration ? JSON.stringify({ ...currentConfiguration, ...body.configuration }) : existing.configuration;
  const [item] = await db.update(workspaceItems).set({ status: body.status ?? existing.status, configuration, updatedAt: new Date().toISOString() }).where(eq(workspaceItems.id, existing.id)).returning();
  if (!item) return Response.json({ error: "Workspace item not found." }, { status: 404 });
  const actor = user?.email ?? "demo.user@insightpilot.example";
  const action = body.status ? `status_changed_to_${item.status}` : "alert_details_updated";
  await db.insert(auditEvents).values({ actor, action, entityType: item.type, entityId: item.id, detail: `${item.name}: ${action}` });
  return Response.json({ item: { ...item, configuration: JSON.parse(item.configuration) } });
}
