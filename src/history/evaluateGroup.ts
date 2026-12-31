import type { GroupEvaluation, GroupHistoryEntry, PricedProduct, ProductGroup } from "../types.js";

type PricedProductWithPrice = PricedProduct & { price: number };

function hasKnownPrice(product: PricedProduct): product is PricedProductWithPrice {
  return product.price !== null;
}

function findCheapest(candidates: PricedProductWithPrice[]): PricedProductWithPrice | null {
  if (candidates.length === 0) {
    return null;
  }

  return candidates.reduce((cheapest, candidate) => (candidate.price < cheapest.price ? candidate : cheapest));
}

function buildLastPrices(
  pricedProducts: PricedProduct[],
  previousLastPrices: Record<string, number>
): Record<string, number> {
  const lastPrices = { ...previousLastPrices };

  for (const product of pricedProducts) {
    if (hasKnownPrice(product)) {
      lastPrices[product.url] = product.price;
    }
  }

  return lastPrices;
}

export function evaluateGroup(
  group: ProductGroup,
  pricedProducts: PricedProduct[],
  previous: GroupHistoryEntry | undefined
): GroupEvaluation {
  const candidates = pricedProducts.filter(hasKnownPrice);
  const cheapest = findCheapest(candidates);
  const previouslyAlerted = previous?.alerted ?? false;

  const currentlyBelow = cheapest === null ? previouslyAlerted : cheapest.price < group.thresholdMxn;
  const shouldAlert = cheapest === null ? false : currentlyBelow && !previouslyAlerted;

  const lastPrices = buildLastPrices(pricedProducts, previous?.lastPrices ?? {});

  return {
    group,
    pricedProducts,
    cheapest,
    shouldAlert,
    updatedHistoryEntry: { alerted: currentlyBelow, lastPrices },
  };
}
