import { ChatCompletionClient } from "./ChatCompletionClient.js";
import { ClaudeChatClient } from "./ClaudeChatClient.js";

export function createChatClient(env: NodeJS.ProcessEnv = process.env): ChatCompletionClient {
  const provider = env.AI_PROVIDER ?? "claude";

  switch (provider) {
    case "claude": {
      const apiKey = env.ANTHROPIC_API_KEY;
      if (!apiKey) {
        throw new Error("ANTHROPIC_API_KEY es requerido cuando AI_PROVIDER=claude");
      }
      const model = env.ANTHROPIC_MODEL;
      return new ClaudeChatClient(apiKey, model);
    }

    case "ollama": {
      throw new Error("proveedor no soportado todavía");
    }

    default: {
      throw new Error(`Proveedor de IA no reconocido: ${provider}`);
    }
  }
}
