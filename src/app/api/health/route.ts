export async function GET() {
  return Response.json({
    ok: true,
    service: "phongvu-ai-sales-agent",
    mode: "chat-first-backend",
  });
}
