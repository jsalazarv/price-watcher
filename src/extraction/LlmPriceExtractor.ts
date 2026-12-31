import type { ChatCompletionClient } from "../llm/ChatCompletionClient.js";
import type { PriceExtractor } from "./PriceExtractor.js";

export class LlmPriceExtractor implements PriceExtractor {
  constructor(private client: ChatCompletionClient) {}

  async extractPrice(pageContent: string, productName: string): Promise<number | null> {
    const prompt = `Extract the price of "${productName}" from the page content below.
Respond ONLY with the numeric price value (without currency symbol) or exactly "NONE" if you cannot identify the price with confidence.

Page content:
${pageContent}`;

    const response = await this.client.complete(prompt);

    // Step 1: trim
    const trimmed = response.trim();

    // Step 2: check if "NONE" (case-insensitive)
    if (trimmed.toUpperCase() === "NONE") {
      return null;
    }

    // Step 3: strip all non-digit and non-dot characters
    const stripped = trimmed.replace(/[^0-9.]/g, "");

    // Step 4: convert with Number()
    const price = Number(stripped);

    // Step 5: return null if not a finite positive number
    if (!Number.isFinite(price) || price <= 0) {
      return null;
    }

    return price;
  }
}
