import Anthropic from "@anthropic-ai/sdk";
import { ChatCompletionClient } from "./ChatCompletionClient.js";

// Respuesta esperada: un número corto o "NONE". El techo es holgado a propósito
// para que un prefijo inesperado del modelo no trunque la respuesta antes del precio.
const MAX_RESPONSE_TOKENS = 256;

export class ClaudeChatClient implements ChatCompletionClient {
  private client: Anthropic;
  private model: string;

  constructor(apiKey: string, model?: string) {
    this.client = new Anthropic({ apiKey });
    this.model = model ?? "claude-sonnet-5";
  }

  async complete(prompt: string): Promise<string> {
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: MAX_RESPONSE_TOKENS,
      // Explícito: con thinking adaptativo (el default del modelo) los tokens de
      // razonamiento compiten contra `max_tokens` y truncan la respuesta.
      thinking: { type: "disabled" },
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    const concatenatedText = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("");

    return concatenatedText;
  }
}
