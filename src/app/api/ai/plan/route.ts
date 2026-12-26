import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { aiPlanRequestSchema } from "@/lib/validators/ai";
import { isAIConfigured } from "@/lib/ai/providers";
import { runTravelOrchestrator } from "@/lib/ai/orchestrator";
import { checkRateLimit, createRateLimitResponse } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const limit = checkRateLimit(`ai:plan:${user.id}`, 10, 60_000);
  if (!limit.allowed) {
    return createRateLimitResponse(limit);
  }

  if (!isAIConfigured()) {
    return NextResponse.json(
      {
        error:
          "AI_API_KEY is not configured. Add AI_API_KEY and AI_MODEL in your .env file to enable AI itinerary generation.",
        code: "AI_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = aiPlanRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid planning request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const contextLines: string[] = [data.prompt];
    if (data.startingLocation) contextLines.push(`Starting location: ${data.startingLocation}`);
    if (data.destination) contextLines.push(`Destination: ${data.destination}`);
    if (data.startDate) contextLines.push(`Start date: ${data.startDate}`);
    if (data.endDate) contextLines.push(`End date: ${data.endDate}`);
    if (data.durationDays) contextLines.push(`Duration: ${data.durationDays} days`);
    if (data.travelers) contextLines.push(`Travelers: ${data.travelers}`);
    if (data.budget) contextLines.push(`Total budget: ${data.budget} ${data.currency}`);
    if (data.transportMode) contextLines.push(`Transport mode: ${data.transportMode}`);
    if (data.interests?.length) contextLines.push(`Interests: ${data.interests.join(", ")}`);
    if (data.accommodationStyle) {
      contextLines.push(`Accommodation preference: ${data.accommodationStyle}`);
    }

    const fullPrompt = contextLines.join("\n");

    let conversation = data.conversationId
      ? await prisma.aIConversation.findFirst({
          where: { id: data.conversationId, userId: user.id },
          include: { messages: { orderBy: { createdAt: "asc" } } },
        })
      : null;

    if (!conversation) {
      conversation = await prisma.aIConversation.create({
        data: {
          userId: user.id,
          title: data.prompt.slice(0, 80),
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
        content: fullPrompt,
      },
    });

    const { result, toolTrace } = await runTravelOrchestrator({
      history,
      userPrompt: fullPrompt,
    });

    const assistantText = result.needsClarification
      ? result.question
      : result.assistantSummary;

    const savedAssistantMsg = await prisma.aIMessage.create({
      data: {
        conversationId: conversation.id,
        role: "assistant",
        content: assistantText,
        metadata: {
          needsClarification: result.needsClarification,
          plan: result.needsClarification ? null : result.plan,
          missingFields: result.needsClarification ? result.missingFields : [],
          toolsUsed: toolTrace,
        },
      },
    });

    if (!result.needsClarification) {
      await prisma.aIConversation.update({
        where: { id: conversation.id },
        data: { title: result.plan.title.slice(0, 80) },
      });
    }

    return NextResponse.json({
      conversationId: conversation.id,
      messageId: savedAssistantMsg.id,
      result,
      toolsUsed: toolTrace,
    });
  } catch (error) {
    console.error("POST /api/ai/plan error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to generate travel plan.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
