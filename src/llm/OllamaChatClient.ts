import { ChatCompletionClient } from "./ChatCompletionClient.js";

export class OllamaChatClient implements ChatCompletionClient {
  private baseUrl: string;
  private model: string;

  constructor(baseUrl: string, model: string) {
    this.baseUrl = baseUrl;
    this.model = model;
  }

  async complete(prompt: string): Promise<string> {
    const url = `${this.baseUrl}/api/generate`;
    const response = await fetch(url, {
      method: "POST",
      body: JSON.stringify({
        model: this.model,
        prompt,
        stream: false,
      }),
    });

    if (!response.ok) {
      throw new Error(`Error en Ollama API: ${response.status} ${response.statusText}`);
    }

    const data = (await response.json()) as { response: string };
    return data.response;
  }
}
