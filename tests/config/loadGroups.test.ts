import { afterEach, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadGroups } from "../../src/config/loadGroups.js";

const tempDirs: string[] = [];

function writeFixture(content: unknown): string {
  const dir = mkdtempSync(join(tmpdir(), "load-groups-"));
  tempDirs.push(dir);

  const filePath = join(dir, "groups.json");
  writeFileSync(filePath, JSON.stringify(content));

  return filePath;
}

describe("loadGroups", () => {
  afterEach(() => {
    while (tempDirs.length > 0) {
      const dir = tempDirs.pop();
      if (dir) rmSync(dir, { recursive: true, force: true });
    }
  });

  it("parsea un archivo válido en ProductGroup[]", () => {
    const path = writeFixture({
      groups: [
        {
          id: "leche-evaporada",
          label: "Leche evaporada",
          thresholdMxn: 20,
          products: [
            { name: "Aurrera", store: "bodega-aurrera", url: "https://example.com/producto" },
          ],
        },
      ],
    });

    const groups = loadGroups(path);

    expect(groups).toEqual([
      {
        id: "leche-evaporada",
        label: "Leche evaporada",
        thresholdMxn: 20,
        products: [
          { name: "Aurrera", store: "bodega-aurrera", url: "https://example.com/producto" },
        ],
      },
    ]);
  });

  it("lanza un error si falta thresholdMxn", () => {
    const path = writeFixture({
      groups: [
        {
          id: "leche-evaporada",
          label: "Leche evaporada",
          products: [
            { name: "Aurrera", store: "bodega-aurrera", url: "https://example.com/producto" },
          ],
        },
      ],
    });

    expect(() => loadGroups(path)).toThrow(/thresholdMxn/);
  });

  it("lanza un error si products está vacío", () => {
    const path = writeFixture({
      groups: [
        {
          id: "leche-evaporada",
          label: "Leche evaporada",
          thresholdMxn: 20,
          products: [],
        },
      ],
    });

    expect(() => loadGroups(path)).toThrow(/products/);
  });

  it("lanza un error si store no es una de las 5 tiendas válidas", () => {
    const path = writeFixture({
      groups: [
        {
          id: "leche-evaporada",
          label: "Leche evaporada",
          thresholdMxn: 20,
          products: [
            { name: "Aurrera", store: "costco", url: "https://example.com/producto" },
          ],
        },
      ],
    });

    expect(() => loadGroups(path)).toThrow(/store/);
  });
});
