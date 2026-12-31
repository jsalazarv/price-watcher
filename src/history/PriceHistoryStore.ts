import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { PriceHistory } from "../types.js";

export function loadHistory(filePath: string): PriceHistory {
  if (!existsSync(filePath)) {
    return { groups: {} };
  }

  const raw = readFileSync(filePath, "utf-8");
  return JSON.parse(raw) as PriceHistory;
}

export function saveHistory(filePath: string, history: PriceHistory): void {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, JSON.stringify(history, null, 2));
}
