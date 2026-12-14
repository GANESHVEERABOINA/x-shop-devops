// Allocate the authoritative discounted merchandise total in minor units.
export const buildStripeMerchandise = (items, subtotal, discountedMinor, currency) => {
  if (!subtotal || !discountedMinor) return [];
  let cumulative = 0;
  let allocated = 0;
  const lines = [];
  for (const [index, item] of items.entries()) {
    cumulative += item.price * item.quantity;
    const next = index === items.length - 1 ? discountedMinor : Math.round(cumulative / subtotal * discountedMinor);
    const lineTotal = next - allocated;
    allocated = next;
    if (lineTotal <= 0) continue;
    const quantity = lineTotal % item.quantity === 0 ? item.quantity : 1;
    lines.push({
      price_data: { currency,
        product_data: { name: quantity === item.quantity ? item.name : `${item.name} ×${item.quantity} (line total)` },
        unit_amount: lineTotal / quantity,
      },
      quantity,
    });
  }
  return lines;
};
