import { createOpenAI } from "@ai-sdk/openai";
import { isStepCount, streamText, type ModelMessage, type ToolSet, type UIMessage } from "ai";

import {
  createLovableAiGatewayRunIdFetch,
  getLovableAiGatewayRunId,
  withLovableAiGatewayRunIdHeader,
} from "./run-id.ts";

export function createResponsesCall(
  request: Request,
  config: { baseURL: string; apiKey: string; model: string; system: string; tools?: ToolSet },
  messages: ModelMessage[],
) {
  const runIdFetch = createLovableAiGatewayRunIdFetch(getLovableAiGatewayRunId(request));
  const provider = createOpenAI({
    baseURL: `${config.baseURL.replace(/\/+$/, "").replace(/\/v1$/, "")}/v1`,
    apiKey: config.apiKey,
    headers: { "Lovable-API-Key": config.apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: runIdFetch.fetch,
  });
  const reasoning = config.model !== "openai/chat-latest";
  const result = streamText({
    model: provider.responses(config.model),
    system: config.system,
    messages,
    ...(config.tools ? { tools: config.tools, stopWhen: isStepCount(4) } : {}),
    abortSignal: request.signal,
    providerOptions: {
      openai: {
        store: false,
        ...(reasoning
          ? {
              forceReasoning: true,
              reasoningEffort: "low" as const,
              reasoningSummary: "auto" as const,
              include: ["reasoning.encrypted_content"],
            }
          : {}),
      },
    },
  });
  return {
    result,
    runIdFetch,
    response: (
      onFinish?: (args: { responseMessage: UIMessage }) => void | Promise<void>,
      originalMessages?: UIMessage[],
    ) =>
      withLovableAiGatewayRunIdHeader(
        result.toUIMessageStreamResponse({
          sendReasoning: false,
          ...(originalMessages ? { originalMessages } : {}),
          ...(onFinish ? { onFinish } : {}),
        }),
        runIdFetch,
      ),
  };
}
