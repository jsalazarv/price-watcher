export interface PriceExtractor {
  extractPrice(pageContent: string, productName: string): Promise<number | null>;
}
