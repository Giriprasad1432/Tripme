import type {
  AIProvider,
  LLMCompletionResult,
  LLMMessage,
  LLMToolCall,
  LLMToolDefinition,
} from "@/lib/ai/providers/types";

interface GeminiPart {
  text?: string;
  functionCall?: {
    name: string;
    args?: Record<string, unknown>;
  };
  functionResponse?: {
    name: string;
    response: Record<string, unknown>;
  };
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: GeminiPart[];
    };
    finishReason?: string;
  }>;
  error?: { message?: string };
}

export class GeminiProvider implements AIProvider {
  readonly name = "gemini";
  private readonly apiKey: string;
  private readonly model: string;

  constructor(config: { apiKey: string; model: string }) {
    this.apiKey = config.apiKey;
    this.model = config.model;
  }

  async generateWithTools(params: {
    messages: LLMMessage[];
    tools: LLMToolDefinition[];
    jsonMode?: boolean;
    temperature?: number;
  }): Promise<LLMCompletionResult> {
    const systemMsg = params.messages.find((m) => m.role === "system");
    const contents = params.messages
      .filter((m) => m.role !== "system")
      .map((m) => {
        if (m.role === "user") {
          return { role: "user", parts: [{ text: m.content }] };
        }
        if (m.role === "tool") {
          let parsed: Record<string, unknown> = { result: m.content };
          try {
            parsed = JSON.parse(m.content) as Record<string, unknown>;
          } catch {
            parsed = { result: m.content };
          }
          return {
            role: "user",
            parts: [
              {
                functionResponse: {
                  name: m.name,
                  response: parsed,
                },
              },
            ],
          };
        }
        const parts: GeminiPart[] = [];
        if (m.content) parts.push({ text: m.content });
        if (m.role === "assistant" && m.toolCalls) {
          for (const tc of m.toolCalls) {
            parts.push({
              functionCall: {
                name: tc.name,
                args: tc.arguments,
              },
            });
          }
        }
        return { role: "model", parts };
      });

    const body: Record<string, unknown> = {
      contents,
      generationConfig: {
        temperature: params.temperature ?? 0.4,
        ...(params.jsonMode ? { responseMimeType: "application/json" } : {}),
      },
    };

    if (systemMsg && systemMsg.role === "system") {
      body.systemInstruction = { parts: [{ text: systemMsg.content }] };
    }

    if (params.tools.length > 0) {
      body.tools = [
        {
          functionDeclarations: params.tools.map((t) => ({
            name: t.name,
            description: t.description,
            parameters: t.parameters,
          })),
        },
      ];
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`;

    let res: Response;
    try {
      res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(45_000),
      });
    } catch (error) {
      if (error instanceof Error && error.name === "TimeoutError") {
        throw new Error("Gemini AI request timed out after 45 seconds. Please try again.");
      }
      throw error;
    }

    const data = (await res.json()) as GeminiResponse;
    if (!res.ok) {
      throw new Error(
        data.error?.message || `Gemini API error (HTTP ${res.status})`
      );
    }

    const candidate = data.candidates?.[0];
    const parts = candidate?.content?.parts ?? [];
    const textParts = parts.filter((p) => p.text).map((p) => p.text!);
    const toolCalls: LLMToolCall[] = parts
      .filter((p) => p.functionCall)
      .map((p, idx) => ({
        id: `gemini-call-${Date.now()}-${idx}`,
        name: p.functionCall!.name,
        arguments: p.functionCall!.args ?? {},
      }));

    return {
      content: textParts.length > 0 ? textParts.join("\n") : null,
      toolCalls,
      finishReason: candidate?.finishReason ?? "STOP",
    };
  }
}
