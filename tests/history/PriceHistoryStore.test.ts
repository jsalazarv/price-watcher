import { describe, expect, it } from "vitest";
import { loadHistory, saveHistory } from "../../src/history/PriceHistoryStore.js";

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
});
