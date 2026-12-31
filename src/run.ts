import { chromium } from "playwright";
import type { GroupEvaluation, PriceHistory, PricedProduct, ProductGroup } from "./types.js";
import type { PriceExtractor } from "./extraction/PriceExtractor.js";
import { evaluateGroup } from "./history/evaluateGroup.js";
import { formatDailyReport, formatUrgentAlert } from "./notify/formatMessages.js";
import { loadGroups } from "./config/loadGroups.js";
import { loadHistory, saveHistory } from "./history/PriceHistoryStore.js";
import { fetchPageContent } from "./scraping/fetchPageContent.js";
import { createChatClient } from "./llm/createChatClient.js";
import { LlmPriceExtractor } from "./extraction/LlmPriceExtractor.js";
import { TelegramNotifier } from "./notify/TelegramNotifier.js";

export interface RunDependencies {
  groups: ProductGroup[];
  history: PriceHistory;
  fetchContent: (url: string) => Promise<string>;
  extractor: PriceExtractor;
  notifier: {
    sendSilent(text: string): Promise<void>;
    sendUrgent(text: string): Promise<void>;
  };
  saveHistory: (history: PriceHistory) => Promise<void> | void;
}

async function priceProduct(
  deps: Pick<RunDependencies, "fetchContent" | "extractor">,
  group: ProductGroup,
  product: ProductGroup["products"][number]
): Promise<PricedProduct> {
  try {
    const content = await deps.fetchContent(product.url);
    const price = await deps.extractor.extractPrice(content, product.name);
    return { ...product, price };
  } catch (err) {
    console.warn(`No se pudo obtener el precio de '${product.name}' (${product.url}) en el grupo '${group.id}':`, err);
    return { ...product, price: null };
  }
}

async function notify(
  deps: Pick<RunDependencies, "notifier">,
  evaluations: GroupEvaluation[]
): Promise<Error[]> {
  const notificationErrors: Error[] = [];

  try {
    await deps.notifier.sendSilent(formatDailyReport(evaluations));
  } catch (err) {
    notificationErrors.push(err instanceof Error ? err : new Error(String(err)));
  }

  for (const evaluation of evaluations) {
    if (!evaluation.shouldAlert) {
      continue;
    }

    try {
      await deps.notifier.sendUrgent(formatUrgentAlert(evaluation));
    } catch (err) {
      notificationErrors.push(err instanceof Error ? err : new Error(String(err)));
    }
  }

  return notificationErrors;
}

export async function run(deps: RunDependencies): Promise<void> {
  const evaluations: GroupEvaluation[] = [];

  for (const group of deps.groups) {
    const pricedProducts = await Promise.all(
      group.products.map((product) => priceProduct(deps, group, product))
    );
    const evaluation = evaluateGroup(group, pricedProducts, deps.history.groups[group.id]);
    deps.history.groups[group.id] = evaluation.updatedHistoryEntry;
    evaluations.push(evaluation);
  }

  await deps.saveHistory(deps.history);

  const notificationErrors = await notify(deps, evaluations);

  if (notificationErrors.length > 0) {
    const messages = notificationErrors.map((error) => error.message).join("; ");
    throw new Error(`Fallaron ${notificationErrors.length} notificación(es): ${messages}`);
  }
}

const GROUPS_FILE_PATH = "config/groups.json";
const HISTORY_FILE_PATH = "data/price-history.json";

if (import.meta.url === `file://${process.argv[1]}`) {
  const browser = await chromium.launch();

  try {
    const page = await browser.newPage();
    const chatClient = createChatClient();

    const deps: RunDependencies = {
      groups: loadGroups(GROUPS_FILE_PATH),
      history: loadHistory(HISTORY_FILE_PATH),
      fetchContent: (url: string) => fetchPageContent(page, url),
      extractor: new LlmPriceExtractor(chatClient),
      notifier: new TelegramNotifier(process.env.TELEGRAM_BOT_TOKEN!, process.env.TELEGRAM_CHAT_ID!),
      saveHistory: (history: PriceHistory) => saveHistory(HISTORY_FILE_PATH, history),
    };

    await run(deps).catch((err) => {
      console.error(err);
      process.exitCode = 1;
    });
  } finally {
    await browser.close();
  }
}
