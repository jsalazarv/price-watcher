import Anthropic from "@anthropic-ai/sdk";
import { ChatCompletionClient } from "./ChatCompletionClient.js";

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
      max_tokens: 20,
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
