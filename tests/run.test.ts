import { describe, it, expect, vi } from "vitest";
import { run, type RunDependencies } from "../src/run.js";
import type { PriceExtractor } from "../src/extraction/PriceExtractor.js";
import type { PriceHistory, ProductGroup } from "../src/types.js";

type GroupWithPrice = ProductGroup & { __price: number | null };
type GroupWithPrices = ProductGroup & { __prices: Record<string, number | null> };
type DepsGroup = GroupWithPrice | GroupWithPrices;

function group(id: string, threshold: number, price: number | null, url = id + "-url") {
  return { id, label: id, thresholdMxn: threshold, products: [{ name: id, store: "bodega-aurrera" as const, url }], __price: price };
}

function groupWithProducts(
  id: string,
  threshold: number,
  products: Array<{ name: string; url: string; price: number | null }>
): GroupWithPrices {
  return {
    id,
    label: id,
    thresholdMxn: threshold,
    products: products.map(({ name, url }) => ({ name, store: "bodega-aurrera" as const, url })),
    __prices: Object.fromEntries(products.map(({ url, price }) => [url, price])),
  };
}

function contentFor(url: string): string {
  return "contenido de " + url;
}

function priceForUrl(depsGroup: DepsGroup, url: string): number | null {
  if ("__prices" in depsGroup) {
    const price = depsGroup.__prices[url];
    return price === undefined ? null : price;
  }
  return depsGroup.__price;
}

function buildPriceByContent(groups: DepsGroup[]): Map<string, number | null> {
  const priceByContent = new Map<string, number | null>();

  for (const g of groups) {
    for (const product of g.products) {
      priceByContent.set(contentFor(product.url), priceForUrl(g, product.url));
    }
  }

  return priceByContent;
}

function buildFailingUrls(groups: DepsGroup[], failUrlsOf: string[]): Set<string> {
  const failingGroupIds = new Set(failUrlsOf);

  return new Set(
    groups
      .filter((g) => failingGroupIds.has(g.id))
      .flatMap((g) => g.products.map((product) => product.url))
  );
}

function makeDeps(
  groups: DepsGroup[],
  history: PriceHistory,
  options: { failUrlsOf?: string[] } = {}
): RunDependencies {
  const priceByContent = buildPriceByContent(groups);
  const failingUrls = buildFailingUrls(groups, options.failUrlsOf ?? []);

  // Simula la restricción real: todos los fetches comparten una sola `Page` de
  // Playwright (ver wiring en src/run.ts), así que dos navegaciones concurrentes
  // sobre ella son inseguras. Si `run` alguna vez dispara fetches en paralelo para
  // un mismo grupo, este contador lo expone en vez de dejarlo pasar en silencio.
  let inFlightFetches = 0;

  const fetchContent = vi.fn(async (url: string): Promise<string> => {
    inFlightFetches += 1;
    const concurrentCallDetected = inFlightFetches > 1;
    await Promise.resolve();
    inFlightFetches -= 1;

    if (concurrentCallDetected) {
      throw new Error(`fetchContent: navegación concurrente detectada para ${url}; la Page compartida no la soporta`);
    }

    if (failingUrls.has(url)) {
      throw new Error(`fetchContent: no se pudo cargar ${url}`);
    }
    return contentFor(url);
  });

  const extractor: PriceExtractor = {
    extractPrice: vi.fn(async (content: string): Promise<number | null> => {
      const price = priceByContent.get(content);
      return price === undefined ? null : price;
    }),
  };

  const notifier = {
    sendSilent: vi.fn(async (_text: string): Promise<void> => {}),
    sendUrgent: vi.fn(async (_text: string): Promise<void> => {}),
  };

  const saveHistory = vi.fn(async (_history: PriceHistory): Promise<void> => {});

  return { groups, history, fetchContent, extractor, notifier, saveHistory };
}

describe("run", () => {
  it("manda el reporte diario y guarda el historial cuando nada cruza el umbral", async () => {
    const g = group("g1", 20, 25);
    const deps = makeDeps([g], { groups: {} });
    await run(deps);
    expect(deps.notifier.sendSilent).toHaveBeenCalledTimes(1);
    expect(deps.notifier.sendUrgent).not.toHaveBeenCalled();
    expect(deps.saveHistory).toHaveBeenCalledWith(
      expect.objectContaining({ groups: { g1: { alerted: false, lastPrices: { "g1-url": 25 } } } })
    );
  });

  it("sigue con los demás grupos si fetchContent falla para uno", async () => {
    const ok = group("g1", 20, 25);
    const broken = group("g2", 20, 15);
    const deps = makeDeps([ok, broken], { groups: {} }, { failUrlsOf: ["g2"] });
    await run(deps);
    expect(deps.notifier.sendSilent).toHaveBeenCalledTimes(1);
    const report = (deps.notifier.sendSilent as any).mock.calls[0][0];
    expect(report.toLowerCase()).toContain("sin datos");
  });

  it("manda alerta urgente cuando un grupo cruza el umbral por primera vez", async () => {
    const g = group("g1", 20, 15);
    const deps = makeDeps([g], { groups: {} });
    await run(deps);
    expect(deps.notifier.sendUrgent).toHaveBeenCalledTimes(1);
  });

  it("guarda el historial aunque falle el envío de Telegram, y lanza al final", async () => {
    const g = group("g1", 20, 15);
    const deps = makeDeps([g], { groups: {} });
    (deps.notifier.sendUrgent as any).mockRejectedValue(new Error("telegram caído"));
    await expect(run(deps)).rejects.toThrow();
    expect(deps.saveHistory).toHaveBeenCalled();
  });

  it("señala un fallo sistémico cuando el 100% de los productos queda sin precio", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const g = group("g1", 20, 15);
    const deps = makeDeps([g], { groups: {} }, { failUrlsOf: ["g1"] });

    await expect(run(deps)).rejects.toThrow(/sistémico/);

    expect(error).toHaveBeenCalledWith(expect.stringContaining("sistémico"));
    expect(deps.saveHistory).toHaveBeenCalled();
    expect(deps.notifier.sendSilent).toHaveBeenCalledTimes(1);

    warn.mockRestore();
    error.mockRestore();
  });

  it("procesa todos los productos de un grupo con varias tiendas sin solaparlos sobre la Page compartida", async () => {
    const g = groupWithProducts("multi", 20, [
      { name: "producto-a", url: "a-url", price: 30 },
      { name: "producto-b", url: "b-url", price: 18 },
    ]);
    const deps = makeDeps([g], { groups: {} });

    await run(deps);

    expect(deps.fetchContent).toHaveBeenCalledWith("a-url");
    expect(deps.fetchContent).toHaveBeenCalledWith("b-url");
    expect(deps.saveHistory).toHaveBeenCalledWith(
      expect.objectContaining({
        groups: { multi: { alerted: true, lastPrices: { "a-url": 30, "b-url": 18 } } },
      })
    );
  });
});
