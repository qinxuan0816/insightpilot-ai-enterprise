import { desc } from "drizzle-orm";
import { getDb } from "../../../db";
import { analyses, auditEvents } from "../../../db/schema";
import { getChatGPTUser } from "../../chatgpt-auth";

type AnalysisResult={metric:string;answer:string;evidence:string;provider:string};
const answers:Record<string,Omit<AnalysisResult,"provider">> = {
  margin: {metric:"Gross margin v3", answer:"EMEA explains 72% of this week's margin decline. Higher implementation costs (-0.9 pts) and enterprise discounting (-0.5 pts) were the largest drivers. The change is concentrated in 14 deals.", evidence:"4,218 rows · Salesforce + NetSuite + Snowflake"},
  forecast: {metric:"Forecast accuracy v2", answer:"Q3 forecast is $1.2M below target. Pipeline coverage fell to 3.4×, with the largest risk in EMEA enterprise deals scheduled for late-stage close.", evidence:"2,806 opportunities · Salesforce + Finance Plan"},
  region: {metric:"Net revenue v4", answer:"North America leads at $5.64M and grew 9.7% week over week. The West enterprise segment contributed 61% of incremental revenue.", evidence:"6,130 rows · Salesforce + NetSuite"},
  default: {metric:"Net revenue v4", answer:"Revenue increased 8.4% this week. Enterprise expansion and new-logo wins offset softness in EMEA services. Review the cited drivers before updating the operating forecast.", evidence:"8,427 rows · 3 governed sources"},
};

function fallback(question:string):AnalysisResult{
  const q=question.toLowerCase();const key=q.includes("margin")?"margin":q.includes("forecast")||q.includes("pipeline")?"forecast":q.includes("region")||q.includes("区域")?"region":"default";
  return {...answers[key],provider:"Governed fallback"};
}

async function askGemini(question:string,signal:AbortSignal):Promise<AnalysisResult|null>{
  const apiKey=process.env.GEMINI_API_KEY?.trim();if(!apiKey)return null;
  const businessContext={period:"Week 28, 2026",metrics:{netRevenue:"$12.84M",revenueGrowth:"8.4%",grossMargin:"67.2%",emeaMargin:"62.4%",pipelineCoverage:"3.4x",forecastRisk:"$1.2M"},sources:["Salesforce","NetSuite","Snowflake"],governance:"Use only supplied facts. State uncertainty and never invent rows, causes, or financial values."};
  const response=await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",{method:"POST",signal,headers:{"content-type":"application/json","x-goog-api-key":apiKey},body:JSON.stringify({system_instruction:{parts:[{text:"You are an enterprise business intelligence analyst. Return concise decision-grade analysis grounded only in the provided business context."}]},contents:[{role:"user",parts:[{text:`Business context:\n${JSON.stringify(businessContext)}\n\nQuestion: ${question}`}]}],generationConfig:{temperature:0.2,maxOutputTokens:420,responseMimeType:"application/json",responseSchema:{type:"OBJECT",required:["answer","metric","evidence"],properties:{answer:{type:"STRING"},metric:{type:"STRING"},evidence:{type:"STRING"}}}}})});
  if(!response.ok)throw new Error(`Gemini returned ${response.status}`);const payload=await response.json() as {candidates?:Array<{content?:{parts?:Array<{text?:string}>}}>};const text=payload.candidates?.[0]?.content?.parts?.[0]?.text;if(!text)return null;const parsed=JSON.parse(text) as Partial<AnalysisResult>;if(!parsed.answer||!parsed.metric||!parsed.evidence)return null;return {answer:parsed.answer,metric:parsed.metric,evidence:parsed.evidence,provider:"Gemini 2.5 Flash"};
}

export async function GET(){const rows=await getDb().select().from(analyses).orderBy(desc(analyses.createdAt)).limit(12);return Response.json({analyses:rows});}

export async function POST(request:Request){
  const user=await getChatGPTUser();let question="";try{const body=await request.json() as {question?:string};question=body.question?.trim()??""}catch{return Response.json({error:"Valid JSON is required"},{status:400})}
  if(!question)return Response.json({error:"Question is required"},{status:400});if(question.length>500)return Response.json({error:"Question must be 500 characters or fewer"},{status:400});
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);let result:AnalysisResult;let fallbackReason="";
  try{result=await askGemini(question,controller.signal)??fallback(question);if(result.provider==="Governed fallback")fallbackReason="API key not configured"}catch(error){result=fallback(question);fallbackReason=error instanceof Error?error.name:"Provider error"}finally{clearTimeout(timer)}
  const actor=user?.email??"portfolio-demo";const db=getDb();const [analysis]=await db.insert(analyses).values({question,answer:result.answer,metric:result.metric,evidence:result.evidence,createdBy:actor}).returning();
  await db.insert(auditEvents).values({actor,action:"ai_analysis_generated",entityType:"AI Copilot",entityId:analysis.id,detail:`Provider: ${result.provider}${fallbackReason?` · Fallback: ${fallbackReason}`:""}`});
  return Response.json({analysis:{...analysis,provider:result.provider,fallback:fallbackReason||null}},{status:201});
}
