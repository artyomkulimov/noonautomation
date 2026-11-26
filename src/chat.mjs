import { packingList, product } from './seller.mjs';

export function replyTo(text, catalog) {
  const [command, ...args] = text.trim().split(/\s+/);
  switch (command.toLowerCase()) {
    case '/catalog': return catalog.map(p => p.sku + ' — ' + p.name).join('\n');
    case '/price': return 'AED ' + product(catalog, args[0]).price;
    case '/label': return product(catalog, args[0]).label;
    case '/pack': return 'Draft packing list\n' + packingList(catalog, args)
      .map(p => p.units + ' × ' + p.sku + ' | label ' + p.label).join('\n');
    default: return 'Sample shop commands\n/catalog\n/price DEMO-MUG\n/label DEMO-PAD\n/pack DEMO-MUG=2 DEMO-PAD=3';
  }
}
