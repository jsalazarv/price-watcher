export interface ChatCompletionClient {
  complete(prompt: string): Promise<string>;
}
