import Anthropic from "@anthropic-ai/sdk";
import { ChatCompletionClient } from "./ChatCompletionClient.js";

export class ClaudeChatClient implements ChatCompletionClient {
  private client: Anthropic;
  private model: string;

  constructor(apiKey: string, model: string = "claude-sonnet-5") {
    this.client = new Anthropic({ apiKey });
    this.model = model;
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

    const textBlocks = response.content.filter((block) => block.type === "text");
    const concatenatedText = textBlocks
      .map((block) => {
        if (block.type === "text") {
          return block.text;
        }
        return "";
      })
      .join("");

    return concatenatedText;
  }
}
