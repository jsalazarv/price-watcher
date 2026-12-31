import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadHistory, saveHistory } from "../../src/history/PriceHistoryStore.js";

function writeTempHistory(content: string): string {
  const path = "/tmp/price-history-test-" + Date.now() + "-" + Math.random().toString(36).slice(2) + ".json";
  writeFileSync(path, content);
  return path;
}

describe("PriceHistoryStore", () => {
  it("devuelve un historial vacío si el archivo no existe", () => {
    expect(loadHistory("/tmp/no-existe-" + Date.now() + ".json")).toEqual({ groups: {} });
  });

  it("guarda y vuelve a cargar el mismo historial", () => {
    const path = "/tmp/price-history-test-" + Date.now() + ".json";
    const history = { groups: { "leche-evaporada": { alerted: true, lastPrices: { "url-1": 18.5 } } } };
    saveHistory(path, history);
    expect(loadHistory(path)).toEqual(history);
  });

  it("lanza un error descriptivo si el archivo no tiene el campo 'groups'", () => {
    const path = writeTempHistory(JSON.stringify({ otraCosa: true }));
    expect(() => loadHistory(path)).toThrow(/forma inválida/);
  });

  it("lanza un error descriptivo si una entrada de grupo está corrupta", () => {
    const path = writeTempHistory(JSON.stringify({ groups: { leche: { alerted: "sí", lastPrices: {} } } }));
    expect(() => loadHistory(path)).toThrow(/'alerted'/);
  });
});
