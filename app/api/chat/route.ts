import { createAgentUIStreamResponse, type UIMessage } from "ai";
import { auth } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import { createShoppingAgent } from "@/lib/ai/shopping-agent";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  // Get the user's session - userId will be null if not authenticated
  const { userId } = await auth();

  // Rate limit: 20 requests per minute per user (or per IP for unauthenticated)
  const headersList = await headers();
  const ip = headersList.get("x-forwarded-for") ?? "unknown";
  const rateLimitKey = userId ?? `ip:${ip}`;
  const { allowed, resetAt } = rateLimit(rateLimitKey, {
    limit: 20,
    windowMs: 60_000,
  });

  if (!allowed) {
    return Response.json(
      { error: "Too many requests. Please wait before sending more messages." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil((resetAt - Date.now()) / 1000)),
        },
      }
    );
  }

  const { messages }: { messages: UIMessage[] } = await request.json();

  // Create agent with user context (orders tool only available if authenticated)
  const agent = createShoppingAgent({ userId });

  return createAgentUIStreamResponse({
    agent,
    uiMessages: messages,
  });
}
