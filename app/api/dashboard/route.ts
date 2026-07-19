import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "../../../db";
import { datasets, transactions } from "../../../db/schema";

export async function GET() {
  const db = getDb();
  const [latest] = await db.select().from(datasets).orderBy(desc(datasets.createdAt)).limit(1);
  if (!latest) return Response.json({ source: "demo", metrics: null, regions: [] });
  const [totals] = await db.select({ revenue: sql<number>`sum(${transactions.revenue})`, cost: sql<number>`sum(${transactions.cost})`, orders: sql<number>`sum(${transactions.orders})` }).from(transactions).where(eq(transactions.datasetId, latest.id));
  const regions = await db.select({ region: transactions.region, revenue: sql<number>`sum(${transactions.revenue})`, cost: sql<number>`sum(${transactions.cost})` }).from(transactions).where(eq(transactions.datasetId, latest.id)).groupBy(transactions.region).orderBy(desc(sql`sum(${transactions.revenue})`));
  const revenue = Number(totals?.revenue ?? 0), cost = Number(totals?.cost ?? 0);
  return Response.json({ source: "uploaded", dataset: latest, metrics: { revenue, cost, profit: revenue - cost, margin: revenue ? (revenue - cost) / revenue : 0, orders: Number(totals?.orders ?? 0) }, regions: regions.map(r => ({ ...r, revenue: Number(r.revenue), cost: Number(r.cost) })) });
}
