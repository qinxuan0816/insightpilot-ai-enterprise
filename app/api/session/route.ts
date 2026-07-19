import { getChatGPTUser } from "../../chatgpt-auth";

export async function GET() {
  const user = await getChatGPTUser();
  return Response.json({
    authenticated: Boolean(user),
    user: user ? { name: user.displayName, email: user.email, role: "Executive" } : null,
  });
}
