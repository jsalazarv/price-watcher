import { readFileSync } from "node:fs";
import type { ProductGroup, ProductRef, StoreId } from "../types.js";

const VALID_STORE_IDS: readonly string[] = [
  "bodega-aurrera",
  "walmart",
  "chedraui",
  "mega",
  "sams-club",
];

function isStoreId(value: string): value is StoreId {
  return VALID_STORE_IDS.includes(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateProduct(rawProduct: unknown, groupId: string, index: number): ProductRef {
  if (!isRecord(rawProduct)) {
    throw new Error(`Grupo '${groupId}', producto en índice ${index}: debe ser un objeto`);
  }

  const { name, store, url } = rawProduct;

  if (typeof name !== "string" || name.trim().length === 0) {
    throw new Error(`Grupo '${groupId}', producto en índice ${index}: el campo 'name' debe ser un string no vacío`);
  }

  if (typeof url !== "string" || url.trim().length === 0) {
    throw new Error(`Grupo '${groupId}', producto en índice ${index}: el campo 'url' debe ser un string no vacío`);
  }

  if (typeof store !== "string" || !isStoreId(store)) {
    throw new Error(
      `Grupo '${groupId}', producto en índice ${index}: el campo 'store' debe ser una de: ${VALID_STORE_IDS.join(", ")}`
    );
  }

  return { name, store, url };
}

function validateGroup(rawGroup: unknown, index: number): ProductGroup {
  if (!isRecord(rawGroup)) {
    throw new Error(`Grupo en índice ${index}: debe ser un objeto`);
  }

  const { id, label, thresholdMxn, products } = rawGroup;

  if (typeof id !== "string" || id.trim().length === 0) {
    throw new Error(`Grupo en índice ${index}: el campo 'id' debe ser un string no vacío`);
  }

  if (typeof label !== "string" || label.trim().length === 0) {
    throw new Error(`Grupo '${id}': el campo 'label' debe ser un string no vacío`);
  }

  if (typeof thresholdMxn !== "number" || !Number.isFinite(thresholdMxn) || thresholdMxn <= 0) {
    throw new Error(`Grupo '${id}': el campo 'thresholdMxn' debe ser un número positivo`);
  }

  if (!Array.isArray(products) || products.length === 0) {
    throw new Error(`Grupo '${id}': el campo 'products' debe ser un array no vacío`);
  }

  const validatedProducts = products.map((product, productIndex) =>
    validateProduct(product, id, productIndex)
  );

  return { id, label, thresholdMxn, products: validatedProducts };
}

export function loadGroups(filePath: string): ProductGroup[] {
  const raw = readFileSync(filePath, "utf-8");
  const parsed: unknown = JSON.parse(raw);

  if (!isRecord(parsed) || !Array.isArray(parsed.groups)) {
    throw new Error("El archivo de configuración debe tener un campo 'groups' que sea un array");
  }

  return parsed.groups.map((group, index) => validateGroup(group, index));
}
