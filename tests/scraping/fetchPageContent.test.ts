import { describe, it, expect, afterAll } from "vitest";
import { chromium } from "playwright";
import path from "node:path";
import { fetchPageContent } from "../../src/scraping/fetchPageContent.js";

describe("fetchPageContent", () => {
  it("devuelve el texto visible de la página, incluyendo el precio", async () => {
    const browser = await chromium.launch();
    const page = await browser.newPage();
    const fixtureUrl = "file://" + path.resolve(__dirname, "../fixtures/sample-product.html");
    const content = await fetchPageContent(page, fixtureUrl);
    expect(content).toContain("189.50");
    expect(content.length).toBeLessThanOrEqual(8000);
    await browser.close();
  });
});
