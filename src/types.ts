export type StoreId =
  | "bodega-aurrera"
  | "walmart"
  | "chedraui"
  | "mega"
  | "sams-club";

export interface ProductRef {
  name: string;
  store: StoreId;
  url: string;
}

export interface ProductGroup {
  id: string;
  label: string;
  thresholdMxn: number;
  products: ProductRef[];
}

export interface PricedProduct extends ProductRef {
  price: number | null;
}

export interface GroupHistoryEntry {
  alerted: boolean;
  lastPrices: Record<string, number>;
}

export interface PriceHistory {
  groups: Record<string, GroupHistoryEntry>;
}

export interface GroupEvaluation {
  group: ProductGroup;
  pricedProducts: PricedProduct[];
  cheapest: PricedProduct | null;
  shouldAlert: boolean;
  updatedHistoryEntry: GroupHistoryEntry;
}
