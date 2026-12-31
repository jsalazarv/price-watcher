import { ChatCompletionClient } from "./ChatCompletionClient.js";
import { ClaudeChatClient } from "./ClaudeChatClient.js";
import { OllamaChatClient } from "./OllamaChatClient.js";

export function createChatClient(env: NodeJS.ProcessEnv = process.env): ChatCompletionClient {
  // `||` y no `??`: en GitHub Actions un secret ausente llega como string vacío,
  // que debe tratarse igual que una variable no definida.
  const provider = env.AI_PROVIDER?.trim() || "claude";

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
      const baseUrl = env.OLLAMA_BASE_URL;
      if (!baseUrl) {
        throw new Error("OLLAMA_BASE_URL es requerido cuando AI_PROVIDER=ollama");
      }
      const model = env.OLLAMA_MODEL ?? "llama3";
      return new OllamaChatClient(baseUrl, model);
    }

    default: {
      throw new Error(`Proveedor de IA no reconocido: ${provider}`);
    }
  }
}
