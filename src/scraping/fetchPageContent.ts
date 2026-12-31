import { type Page } from "playwright";

const MAX_CONTENT_LENGTH = 8000;

export async function fetchPageContent(page: Page, url: string): Promise<string> {
  await page.goto(url, { waitUntil: "networkidle" });
  const bodyText = await page.locator("body").innerText();
  return bodyText.slice(0, MAX_CONTENT_LENGTH);
}
