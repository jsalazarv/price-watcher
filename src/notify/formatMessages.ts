import type { GroupEvaluation, PricedProduct } from "../types.js";

export function formatDailyReport(evaluations: GroupEvaluation[]): string {
  const lines: string[] = ["📊 Reporte diario de precios"];

  for (const evaluation of evaluations) {
    lines.push(`\n📦 ${evaluation.group.label}`);

    for (const product of evaluation.pricedProducts) {
      const priceText = product.price !== null ? `$${product.price}` : "sin datos";
      lines.push(`  • ${product.name} (${product.store}): ${priceText}`);
    }

    if (evaluation.cheapest === null) {
      lines.push("  Sin datos disponibles hoy");
    } else {
      lines.push(`  ✓ Más barato: ${evaluation.cheapest.name} - $${evaluation.cheapest.price}`);
    }
  }

  return lines.join("\n");
}

export function formatUrgentAlert(evaluation: GroupEvaluation): string {
  const { group, cheapest } = evaluation;

  if (cheapest === null) {
    return `🚨 ¡Baja de precio! ${group.label}\nNo hay datos disponibles`;
  }

  const lines: string[] = [
    `🚨 ¡Baja de precio! ${group.label}`,
    ``,
    `Producto: ${cheapest.name}`,
    `Tienda: ${cheapest.store}`,
    `Precio: $${cheapest.price}`,
    `Umbral: $${group.thresholdMxn}`,
  ];

  return lines.join("\n");
}
