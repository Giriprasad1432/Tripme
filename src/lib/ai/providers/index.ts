import { GeminiProvider } from "@/lib/ai/providers/gemini-provider";
import { OpenAICompatibleProvider } from "@/lib/ai/providers/openai-provider";
import type { AIProvider } from "@/lib/ai/providers/types";

export function isAIConfigured(): boolean {
  return Boolean(process.env.AI_API_KEY && process.env.AI_API_KEY.trim().length > 0);
}

export function getAIProvider(): AIProvider {
  const apiKey = process.env.AI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "AI_API_KEY is not configured. Set AI_API_KEY and AI_MODEL in your server environment variables."
    );
  }

  const model = process.env.AI_MODEL?.trim() || "gpt-4o-mini";
  const providerName = (process.env.AI_PROVIDER?.trim() || "").toLowerCase();
  const baseUrl = process.env.AI_BASE_URL?.trim();

  if (
    providerName === "gemini" ||
    (!providerName && model.toLowerCase().startsWith("gemini"))
  ) {
    return new GeminiProvider({ apiKey, model });
  }

  return new OpenAICompatibleProvider({
    apiKey,
    model,
    baseUrl,
    name: providerName || "openai",
  });
}
