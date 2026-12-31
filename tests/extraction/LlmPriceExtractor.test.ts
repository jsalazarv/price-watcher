import { describe, it, expect, vi } from "vitest";
import { LlmPriceExtractor } from "../../src/extraction/LlmPriceExtractor.js";
import type { ChatCompletionClient } from "../../src/llm/ChatCompletionClient.js";

function fakeClient(response: string): ChatCompletionClient {
  return { complete: vi.fn().mockResolvedValue(response) };
}

describe("LlmPriceExtractor", () => {
  it("parsea un precio numérico simple", async () => {
    const extractor = new LlmPriceExtractor(fakeClient("189.50"));
    expect(await extractor.extractPrice("...", "Leche")).toBe(189.5);
  });

  it("parsea un precio con símbolo de moneda", async () => {
    const extractor = new LlmPriceExtractor(fakeClient("$189.50"));
    expect(await extractor.extractPrice("...", "Leche")).toBe(189.5);
  });

  it("devuelve null cuando el modelo responde NONE", async () => {
    const extractor = new LlmPriceExtractor(fakeClient("NONE"));
    expect(await extractor.extractPrice("...", "Leche")).toBeNull();
  });

  it("devuelve null cuando el modelo responde texto no numérico", async () => {
    const extractor = new LlmPriceExtractor(fakeClient("No encontré el precio en esta página."));
    expect(await extractor.extractPrice("...", "Leche")).toBeNull();
  });

  it("devuelve null cuando el precio parseado no es positivo", async () => {
    const extractor = new LlmPriceExtractor(fakeClient("0"));
    expect(await extractor.extractPrice("...", "Leche")).toBeNull();
  });

  it("toma solo el primer token de precio cuando la respuesta trae ruido numérico", async () => {
    const extractor = new LlmPriceExtractor(fakeClient("18.50 MXN 378 g"));
    expect(await extractor.extractPrice("...", "Leche")).toBe(18.5);
  });

  it("interpreta el separador de miles sin partir el precio", async () => {
    const extractor = new LlmPriceExtractor(fakeClient("$1,299.00"));
    expect(await extractor.extractPrice("...", "Leche")).toBe(1299);
  });

  it("avisa en el log con la respuesta cruda cuando no logra interpretar un precio", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const extractor = new LlmPriceExtractor(fakeClient("No encontré el precio en esta página."));

    await extractor.extractPrice("...", "Leche");

    expect(warn).toHaveBeenCalledWith(expect.stringContaining("No encontré el precio en esta página."));
    warn.mockRestore();
  });
});
