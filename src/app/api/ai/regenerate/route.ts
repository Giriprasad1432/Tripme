import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { aiRegenerateRequestSchema } from "@/lib/validators/ai";
import { isAIConfigured } from "@/lib/ai/providers";
import { runTravelOrchestrator } from "@/lib/ai/orchestrator";
import { checkRateLimit, createRateLimitResponse } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const limit = checkRateLimit(`ai:regenerate:${user.id}`, 10, 60_000);
  if (!limit.allowed) {
    return createRateLimitResponse(limit);
  }

  if (!isAIConfigured()) {
    return NextResponse.json(
      {
        error: "AI_API_KEY is not configured.",
        code: "AI_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = aiRegenerateRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid regenerate request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const conversation = await prisma.aIConversation.findFirst({
      where: { id: parsed.data.conversationId, userId: user.id },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found." },
        { status: 404 }
      );
    }

    const history = conversation.messages
      .filter((m) => m.role === "user" || m.role === "assistant")
      .map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }));

    const regeneratePrompt = parsed.data.feedback
      ? `Regenerate the itinerary incorporating this feedback: ${parsed.data.feedback}`
      : "Regenerate a fresh alternative itinerary with different highlight stops and pacing while keeping the same requirements.";

    await prisma.aIMessage.create({
      data: {
        conversationId: conversation.id,
        role: "user",
        content: regeneratePrompt,
      },
    });

    const { result, toolTrace } = await runTravelOrchestrator({
      history,
      userPrompt: regeneratePrompt,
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
    console.error("POST /api/ai/regenerate error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to regenerate itinerary.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
