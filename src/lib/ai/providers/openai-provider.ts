import type {
  AIProvider,
  LLMCompletionResult,
  LLMMessage,
  LLMToolCall,
  LLMToolDefinition,
} from "@/lib/ai/providers/types";

interface OpenAIChoiceMessage {
  content: string | null;
  tool_calls?: Array<{
    id: string;
    type: "function";
    function: {
      name: string;
      arguments: string;
    };
  }>;
}

interface OpenAIResponse {
  choices?: Array<{
    finish_reason?: string;
    message?: OpenAIChoiceMessage;
  }>;
  error?: { message?: string };
}

export class OpenAICompatibleProvider implements AIProvider {
  readonly name: string;
  private readonly apiKey: string;
  private readonly model: string;
  private readonly baseUrl: string;

  constructor(config: {
    apiKey: string;
    model: string;
    baseUrl?: string;
    name?: string;
  }) {
    this.apiKey = config.apiKey;
    this.model = config.model;
    this.baseUrl = (config.baseUrl || "https://api.openai.com/v1").replace(
      /\/$/,
      ""
    );
    this.name = config.name || "openai";
  }

  async generateWithTools(params: {
    messages: LLMMessage[];
    tools: LLMToolDefinition[];
    jsonMode?: boolean;
    temperature?: number;
  }): Promise<LLMCompletionResult> {
    const formattedMessages = params.messages.map((m) => {
      if (m.role === "tool") {
        return {
          role: "tool",
          tool_call_id: m.toolCallId,
          content: m.content,
        };
      }
      if (m.role === "assistant" && m.toolCalls && m.toolCalls.length > 0) {
        return {
          role: "assistant",
          content: m.content,
          tool_calls: m.toolCalls.map((tc) => ({
            id: tc.id,
            type: "function",
            function: {
              name: tc.name,
              arguments: JSON.stringify(tc.arguments),
            },
          })),
        };
      }
      return {
        role: m.role,
        content: m.content ?? "",
      };
    });

    const body: Record<string, unknown> = {
      model: this.model,
      messages: formattedMessages,
      temperature: params.temperature ?? 0.4,
    };

    if (params.tools.length > 0) {
      body.tools = params.tools.map((t) => ({
        type: "function",
        function: {
          name: t.name,
          description: t.description,
          parameters: t.parameters,
        },
      }));
      body.tool_choice = "auto";
    }

    if (params.jsonMode) {
      body.response_format = { type: "json_object" };
    }

    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(45_000),
      });
    } catch (error) {
      if (error instanceof Error && error.name === "TimeoutError") {
        throw new Error("AI request timed out after 45 seconds. Please try again.");
      }
      throw error;
    }

    const data = (await res.json()) as OpenAIResponse;
    if (!res.ok) {
      throw new Error(
        data.error?.message || `AI provider error (HTTP ${res.status})`
      );
    }

    const choice = data.choices?.[0];
    const msg = choice?.message;
    const toolCalls: LLMToolCall[] = (msg?.tool_calls ?? []).map((tc) => {
      let parsedArgs: Record<string, unknown> = {};
      try {
        parsedArgs = JSON.parse(tc.function.arguments || "{}");
      } catch {
        parsedArgs = {};
      }
      return {
        id: tc.id,
        name: tc.function.name,
        arguments: parsedArgs,
      };
    });

    return {
      content: msg?.content ?? null,
      toolCalls,
      finishReason: choice?.finish_reason ?? "stop",
    };
  }
}
