import { describe, it, expect } from "vitest";
import { formatDailyReport, formatUrgentAlert } from "../../src/notify/formatMessages.js";
import type { GroupEvaluation } from "../../src/types.js";

describe("formatDailyReport", () => {
  const evalWithData: GroupEvaluation = {
    group: { id: "g1", label: "Leche evaporada", thresholdMxn: 20, products: [] },
    pricedProducts: [{ name: "Aurrera", store: "bodega-aurrera", url: "u1", price: 18.5 }],
    cheapest: { name: "Aurrera", store: "bodega-aurrera", url: "u1", price: 18.5 },
    shouldAlert: true,
    updatedHistoryEntry: { alerted: true, lastPrices: { u1: 18.5 } },
  };

  it("incluye el nombre del grupo, cada producto y el más barato", () => {
    const text = formatDailyReport([evalWithData]);
    expect(text).toContain("Leche evaporada");
    expect(text).toContain("Aurrera");
    expect(text).toContain("18.5");
  });

  it("muestra 'sin datos' cuando cheapest es null", () => {
    const text = formatDailyReport([{ ...evalWithData, cheapest: null, pricedProducts: [{ ...evalWithData.pricedProducts[0], price: null }] }]);
    expect(text.toLowerCase()).toContain("sin datos");
  });
});

describe("formatUrgentAlert", () => {
  const evalWithData: GroupEvaluation = {
    group: { id: "g1", label: "Leche evaporada", thresholdMxn: 20, products: [] },
    pricedProducts: [{ name: "Aurrera", store: "bodega-aurrera", url: "u1", price: 18.5 }],
    cheapest: { name: "Aurrera", store: "bodega-aurrera", url: "u1", price: 18.5 },
    shouldAlert: true,
    updatedHistoryEntry: { alerted: true, lastPrices: { u1: 18.5 } },
  };

  it("incluye el producto más barato, su precio y el umbral", () => {
    const text = formatUrgentAlert(evalWithData);
    expect(text).toContain("Aurrera");
    expect(text).toContain("18.5");
    expect(text).toContain("20");
  });
});
