import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { aiChatRequestSchema } from "@/lib/validators/ai";
import { isAIConfigured } from "@/lib/ai/providers";
import { runTravelOrchestrator } from "@/lib/ai/orchestrator";
import { checkRateLimit, createRateLimitResponse } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const limit = checkRateLimit(`ai:chat:${user.id}`, 20, 60_000);
  if (!limit.allowed) {
    return createRateLimitResponse(limit);
  }

  if (!isAIConfigured()) {
    return NextResponse.json(
      {
        error:
          "AI_API_KEY is not configured. Add AI_API_KEY and AI_MODEL in your .env file to chat with TripMe AI.",
        code: "AI_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = aiChatRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid chat request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    let conversation = parsed.data.conversationId
      ? await prisma.aIConversation.findFirst({
          where: { id: parsed.data.conversationId, userId: user.id },
          include: { messages: { orderBy: { createdAt: "asc" } } },
        })
      : null;

    if (!conversation) {
      conversation = await prisma.aIConversation.create({
        data: {
          userId: user.id,
          tripId: parsed.data.tripId ?? null,
          title: parsed.data.message.slice(0, 80),
        },
        include: { messages: true },
      });
    }

    const history = conversation.messages
      .filter((m) => m.role === "user" || m.role === "assistant")
      .map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }));

    await prisma.aIMessage.create({
      data: {
        conversationId: conversation.id,
        role: "user",
        content: parsed.data.message,
      },
    });

    const { result, toolTrace } = await runTravelOrchestrator({
      history,
      userPrompt: parsed.data.message,
    });

    const assistantText = result.needsClarification
      ? result.question
      : result.assistantSummary;

    const savedMsg = await prisma.aIMessage.create({
      data: {
        conversationId: conversation.id,
        role: "assistant",
        content: assistantText,
        metadata: {
          needsClarification: result.needsClarification,
          plan: result.needsClarification ? null : result.plan,
          toolsUsed: toolTrace,
        },
      },
    });

    return NextResponse.json({
      conversationId: conversation.id,
      messageId: savedMsg.id,
      result,
      toolsUsed: toolTrace,
    });
  } catch (error) {
    console.error("POST /api/ai/chat error:", error);
    const message =
      error instanceof Error ? error.message : "AI chat failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
