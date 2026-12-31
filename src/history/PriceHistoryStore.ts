import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { GroupHistoryEntry, PriceHistory } from "../types.js";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateLastPrices(raw: unknown, groupId: string, filePath: string): Record<string, number> {
  if (!isRecord(raw)) {
    throw new Error(`Historial '${filePath}', grupo '${groupId}': el campo 'lastPrices' debe ser un objeto`);
  }

  const lastPrices: Record<string, number> = {};

  for (const [url, price] of Object.entries(raw)) {
    if (typeof price !== "number" || !Number.isFinite(price)) {
      throw new Error(
        `Historial '${filePath}', grupo '${groupId}': el precio de '${url}' debe ser un número finito`
      );
    }
    lastPrices[url] = price;
  }

  return lastPrices;
}

function validateEntry(raw: unknown, groupId: string, filePath: string): GroupHistoryEntry {
  if (!isRecord(raw)) {
    throw new Error(`Historial '${filePath}', grupo '${groupId}': la entrada debe ser un objeto`);
  }

  if (typeof raw.alerted !== "boolean") {
    throw new Error(`Historial '${filePath}', grupo '${groupId}': el campo 'alerted' debe ser booleano`);
  }

  return { alerted: raw.alerted, lastPrices: validateLastPrices(raw.lastPrices, groupId, filePath) };
}

function validateHistory(parsed: unknown, filePath: string): PriceHistory {
  if (!isRecord(parsed) || !isRecord(parsed.groups)) {
    throw new Error(
      `El historial '${filePath}' tiene una forma inválida: se esperaba un objeto con un campo 'groups' que sea un objeto`
    );
  }

  const groups: Record<string, GroupHistoryEntry> = {};

  for (const [groupId, entry] of Object.entries(parsed.groups)) {
    groups[groupId] = validateEntry(entry, groupId, filePath);
  }

  return { groups };
}

export function loadHistory(filePath: string): PriceHistory {
  if (!existsSync(filePath)) {
    return { groups: {} };
  }

  const raw = readFileSync(filePath, "utf-8");
  const parsed: unknown = JSON.parse(raw);

  return validateHistory(parsed, filePath);
}

export function saveHistory(filePath: string, history: PriceHistory): void {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, JSON.stringify(history, null, 2));
}
