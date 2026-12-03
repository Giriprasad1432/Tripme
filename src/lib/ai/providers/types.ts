export interface LLMToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface LLMToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export type LLMMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; toolCalls?: LLMToolCall[] }
  | { role: "tool"; toolCallId: string; name: string; content: string };

export interface LLMCompletionResult {
  content: string | null;
  toolCalls: LLMToolCall[];
  finishReason: string;
}

export interface AIProvider {
  readonly name: string;
  generateWithTools(params: {
    messages: LLMMessage[];
    tools: LLMToolDefinition[];
    jsonMode?: boolean;
    temperature?: number;
  }): Promise<LLMCompletionResult>;
}
