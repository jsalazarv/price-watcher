import { chromium, type Page } from 'playwright';

const URLS = [
  'https://www.walmart.com/search?q=leche',
  'https://www.samsclub.com/search?query=leche',
  'https://www.bodegaaurrera.com.mx/ip/mezcla-de-leche-aurrera-evaporada-378-g/00750649501395?classType=REGULAR&from=/search',
];

const PRICE_REGEX = /\$\s?\d/;

interface CheckResult {
  url: string;
  status: number | null;
  title: string;
  hasPrice: boolean;
}

async function checkUrl(page: Page, url: string): Promise<CheckResult> {
  try {
    const response = await page.goto(url, { waitUntil: 'networkidle' });
    const status = response?.status() ?? null;
    const title = await page.title();
    const bodyText = await page.locator('body').innerText();
    const hasPrice = PRICE_REGEX.test(bodyText);

    return {
      url,
      status,
      title,
      hasPrice,
    };
  } catch (error) {
    console.error(`Failed to check ${url}:`, error);
    return {
      url,
      status: null,
      title: 'ERROR',
      hasPrice: false,
    };
  }
}

async function main(): Promise<void> {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  try {
    console.log('Starting spike check for access risk validation...\n');

    for (const url of URLS) {
      console.log(`Checking: ${url}`);
      const result = await checkUrl(page, url);
      console.log(`  Status: ${result.status}`);
      console.log(`  Title: ${result.title}`);
      console.log(
        `  Price visible (regex /\\$\\s?\\d/): ${result.hasPrice}`
      );
      console.log();
    }

    console.log('Spike check complete.');
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error('Error running spike check:', error);
  process.exit(1);
});
