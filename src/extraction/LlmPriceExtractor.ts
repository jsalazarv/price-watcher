import type { ChatCompletionClient } from "../llm/ChatCompletionClient.js";
import type { PriceExtractor } from "./PriceExtractor.js";

// Primer token con forma de precio. La primera alternativa cubre el separador de
// miles (`1,299.00`); la segunda, un decimal con punto o coma (`189.50`, `18,50`).
const PRICE_TOKEN_PATTERN = /\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+(?:[.,]\d{1,2})?/;
const THOUSANDS_GROUPED_PATTERN = /^\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?$/;

function parsePriceToken(token: string): number {
  if (THOUSANDS_GROUPED_PATTERN.test(token)) {
    return Number(token.replace(/,/g, ""));
  }

  return Number(token.replace(",", "."));
}

function parsePrice(trimmedResponse: string): number | null {
  const match = trimmedResponse.match(PRICE_TOKEN_PATTERN);

  if (match === null) {
    return null;
  }

  const price = parsePriceToken(match[0]);

  if (!Number.isFinite(price) || price <= 0) {
    return null;
  }

  return price;
}

export class LlmPriceExtractor implements PriceExtractor {
  constructor(private client: ChatCompletionClient) {}

  async extractPrice(pageContent: string, productName: string): Promise<number | null> {
    const prompt = `Extract the price of "${productName}" from the page content below.
Respond ONLY with the numeric price value (without currency symbol) or exactly "NONE" if you cannot identify the price with confidence.

Page content:
${pageContent}`;

    const response = await this.client.complete(prompt);
    const trimmed = response.trim();

    if (trimmed.toUpperCase() === "NONE") {
      return null;
    }

    const price = parsePrice(trimmed);

    if (price === null) {
      console.warn(
        `No se pudo interpretar un precio para '${productName}'. Respuesta cruda del modelo: ${JSON.stringify(response)}`
      );
    }

    return price;
  }
}
