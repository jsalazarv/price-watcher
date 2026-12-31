import { type Page } from "playwright";

const MAX_CONTENT_LENGTH = 8000;

export async function fetchPageContent(page: Page, url: string): Promise<string> {
  // `networkidle` es un anti-patrón documentado de Playwright: en sitios con
  // analítica o long-polling la red nunca queda inactiva y cada carga agota el timeout.
  await page.goto(url, { waitUntil: "domcontentloaded" });
  const bodyText = await page.locator("body").innerText();
  return bodyText.slice(0, MAX_CONTENT_LENGTH);
}
