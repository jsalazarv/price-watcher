import { describe, expect, it } from "vitest";
import { evaluateGroup } from "../../src/history/evaluateGroup.js";

const group = {
  id: "g1",
  label: "Grupo",
  thresholdMxn: 20,
  products: [{ name: "A", store: "bodega-aurrera" as const, url: "u1" }],
};

describe("evaluateGroup", () => {
  it("dispara alerta la primera vez que el precio baja del umbral", () => {
    const result = evaluateGroup(group, [{ ...group.products[0], price: 18 }], undefined);
    expect(result.shouldAlert).toBe(true);
    expect(result.updatedHistoryEntry.alerted).toBe(true);
  });

  it("no repite la alerta si ya estaba marcada como alertada", () => {
    const result = evaluateGroup(group, [{ ...group.products[0], price: 17 }], { alerted: true, lastPrices: {} });
    expect(result.shouldAlert).toBe(false);
    expect(result.updatedHistoryEntry.alerted).toBe(true);
  });

  it("reinicia el estado cuando el precio vuelve a estar por encima del umbral", () => {
    const result = evaluateGroup(group, [{ ...group.products[0], price: 25 }], { alerted: true, lastPrices: {} });
    expect(result.shouldAlert).toBe(false);
    expect(result.updatedHistoryEntry.alerted).toBe(false);
  });

  it("vuelve a disparar alerta tras un reinicio y una nueva caída", () => {
    const result = evaluateGroup(group, [{ ...group.products[0], price: 19 }], { alerted: false, lastPrices: {} });
    expect(result.shouldAlert).toBe(true);
  });

  it("no dispara alerta ni cambia el estado si todos los productos fallan la extracción", () => {
    const result = evaluateGroup(group, [{ ...group.products[0], price: null }], { alerted: true, lastPrices: {} });
    expect(result.shouldAlert).toBe(false);
    expect(result.cheapest).toBeNull();
    expect(result.updatedHistoryEntry.alerted).toBe(true);
  });

  it("conserva el último precio conocido de un producto que falló esta corrida", () => {
    const result = evaluateGroup(group, [{ ...group.products[0], price: null }], { alerted: false, lastPrices: { u1: 22 } });
    expect(result.updatedHistoryEntry.lastPrices.u1).toBe(22);
  });
});
