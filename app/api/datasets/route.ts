import { desc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { datasets, transactions } from "../../../db/schema";
import { getChatGPTUser } from "../../chatgpt-auth";

type Row = {date?:string;region?:string;category?:string;product?:string;revenue?:number;cost?:number;orders?:number};

export async function GET() {
  const rows = await getDb().select().from(datasets).orderBy(desc(datasets.createdAt)).limit(20);
  return Response.json({ datasets: rows });
}

export async function POST(request: Request) {
  const user = await getChatGPTUser();
  const payload = await request.json() as {name?:string; rows?:Row[]};
  const name = payload.name?.trim(); const rows = payload.rows ?? [];
  if (!name || !rows.length) return Response.json({error:"A dataset name and at least one row are required."},{status:400});
  if (rows.length > 1000) return Response.json({error:"The portfolio workspace accepts up to 1,000 rows per import."},{status:400});
  const valid = rows.every(r => r.date && r.region && r.category && r.product && Number.isFinite(Number(r.revenue)) && Number.isFinite(Number(r.cost)) && Number.isFinite(Number(r.orders)));
  if (!valid) return Response.json({error:"Required columns: date, region, category, product, revenue, cost, orders."},{status:400});
  const db=getDb();
  const [dataset]=await db.insert(datasets).values({name,rowCount:rows.length,uploadedBy:user?.email ?? "portfolio-demo"}).returning();
  await db.insert(transactions).values(rows.map(r=>({datasetId:dataset.id,date:String(r.date),region:String(r.region),category:String(r.category),product:String(r.product),revenue:Number(r.revenue),cost:Number(r.cost),orders:Number(r.orders)})));
  return Response.json({dataset},{status:201});
}

export async function DELETE(request: Request) {
  const id=Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id)) return Response.json({error:"Valid id required"},{status:400});
  const db=getDb(); await db.delete(transactions).where(eq(transactions.datasetId,id)); await db.delete(datasets).where(eq(datasets.id,id));
  return Response.json({ok:true});
}

