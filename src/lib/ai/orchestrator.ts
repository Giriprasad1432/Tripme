import { z } from "zod";
import { getAIProvider } from "@/lib/ai/providers";
import type { LLMMessage } from "@/lib/ai/providers/types";
import { TRIPME_SYSTEM_PROMPT } from "@/lib/ai/prompts";
import { AI_TOOLS, executeAITool } from "@/lib/ai/tools";
import { aiGeneratedPlanSchema } from "@/lib/validators/ai";
import { searchPlacesExternal } from "@/lib/maps/geocoding";
import { calculateRouteExternal } from "@/lib/maps/routing";

type ValidatedPlan = z.infer<typeof aiGeneratedPlanSchema>;

const orchestratorOutputSchema = z.discriminatedUnion("needsClarification", [
  z.object({
    needsClarification: z.literal(true),
    question: z.string(),
    missingFields: z.array(z.string()).default([]),
  }),
  z.object({
    needsClarification: z.literal(false),
    assistantSummary: z.string(),
    plan: aiGeneratedPlanSchema,
  }),
]);

export type OrchestratorResult = z.infer<typeof orchestratorOutputSchema>;

function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 600 * attempt));
      }
    }
  }
  throw lastError;
}

async function verifyPlanGeography(plan: ValidatedPlan): Promise<ValidatedPlan> {
  const verifiedDestinations = [];

  for (const dest of plan.destinations.slice(0, 10)) {
    const hasCoords =
      typeof dest.latitude === "number" &&
      typeof dest.longitude === "number" &&
      !Number.isNaN(dest.latitude) &&
      !Number.isNaN(dest.longitude) &&
      (dest.latitude !== 0 || dest.longitude !== 0);

    if (hasCoords) {
      verifiedDestinations.push(dest);
      continue;
    }

    try {
      const results = await searchPlacesExternal(
        `${dest.name} ${plan.destination}`,
        1
      );
      if (results[0]) {
        verifiedDestinations.push({
          ...dest,
          latitude: results[0].latitude,
          longitude: results[0].longitude,
          address: dest.address || results[0].displayName,
        });
      }
    } catch {
      // Keep original if geocoding fails temporarily
      verifiedDestinations.push(dest);
    }
  }

  let routeSummary = plan.routeSummary;
  if (verifiedDestinations.length >= 2) {
    try {
      const route = await calculateRouteExternal(
        verifiedDestinations.map((d) => ({
          name: d.name,
          latitude: d.latitude,
          longitude: d.longitude,
        }))
      );
      routeSummary = {
        totalDistanceKm: route.totalDistanceKm,
        totalDurationMinutes: route.totalDurationMinutes,
        provider: route.provider,
      };
    } catch {
      // Leave existing routeSummary if external routing fails
    }
  }

  return {
    ...plan,
    destinations:
      verifiedDestinations.length > 0 ? verifiedDestinations : plan.destinations,
    routeSummary,
  };
}

export async function runTravelOrchestrator(params: {
  history: Array<{ role: "user" | "assistant"; content: string }>;
  userPrompt: string;
}): Promise<{
  result: OrchestratorResult;
  toolTrace: string[];
}> {
  const provider = getAIProvider();
  const todayStr = new Date().toISOString().slice(0, 10);

  const messages: LLMMessage[] = [
    {
      role: "system",
      content: `${TRIPME_SYSTEM_PROMPT}\nToday's date is ${todayStr}. If dates are not specified, start the trip 14 days from today.`,
    },
    ...params.history.slice(-8).map((m) => ({
      role: m.role,
      content: m.content,
    })),
    { role: "user", content: params.userPrompt },
  ];

  const toolTrace: string[] = [];

  for (let turn = 0; turn < 6; turn++) {
    const completion = await withRetry(() =>
      provider.generateWithTools({
        messages,
        tools: AI_TOOLS,
        jsonMode: turn >= 4,
        temperature: 0.35,
      })
    );

    if (completion.toolCalls.length > 0) {
      messages.push({
        role: "assistant",
        content: completion.content,
        toolCalls: completion.toolCalls,
      });

      for (const tc of completion.toolCalls) {
        toolTrace.push(tc.name);
        const output = await executeAITool(tc.name, tc.arguments);
        messages.push({
          role: "tool",
          toolCallId: tc.id,
          name: tc.name,
          content: output,
        });
      }
      continue;
    }

    if (!completion.content) {
      throw new Error("AI returned an empty response.");
    }

    const jsonStr = extractJsonString(completion.content);
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(jsonStr);
    } catch {
      // Ask model once to convert response to strict JSON schema
      messages.push({ role: "assistant", content: completion.content });
      messages.push({
        role: "user",
        content:
          "Please format your previous response strictly as valid JSON matching the required schema, with no extra prose.",
      });
      continue;
    }

    const validated = orchestratorOutputSchema.safeParse(parsedJson);
    if (!validated.success) {
      if (turn < 4) {
        messages.push({ role: "assistant", content: completion.content });
        messages.push({
          role: "user",
          content: `Your JSON failed schema validation: ${validated.error.message}. Fix the JSON fields and return valid JSON only.`,
        });
        continue;
      }
      throw new Error(
        `AI output failed structured validation: ${validated.error.errors[0]?.message || "invalid format"}`
      );
    }

    if (!validated.data.needsClarification) {
      validated.data.plan = await verifyPlanGeography(validated.data.plan);
    }

    return { result: validated.data, toolTrace };
  }

  throw new Error("AI orchestrator exceeded maximum planning turns. Please try a clearer prompt.");
}
