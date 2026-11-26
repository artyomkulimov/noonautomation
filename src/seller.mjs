export function product(catalog, sku) {
  const item = catalog.find(row => row.sku === sku);
  if (!item) throw new Error('Unknown SKU: ' + sku);
  return item;
}

export function packingList(catalog, lines) {
  if (!lines.length) throw new Error('Add at least one SKU and quantity, for example DEMO-MUG=2');
  const totals = new Map();
  for (const line of lines) {
    const match = /^([^=]+)=([1-9]\d*)$/.exec(line);
    if (!match) throw new Error('Expected SKU=positive-whole-number: ' + line);
    const [, sku, units] = match;
    const item = product(catalog, sku);
    const total = (totals.get(sku) ?? 0) + Number(units);
    if (!Number.isSafeInteger(total) || total > item.availableToPack) {
      throw new Error('Only ' + item.availableToPack + ' units available to pack for ' + sku);
    }
    totals.set(sku, total);
  }
  return [...totals].map(([sku, units]) => ({ sku, units, label: product(catalog, sku).label }));
}
