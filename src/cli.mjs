import { readFile } from 'node:fs/promises';
import { packingList, product } from './seller.mjs';
import { livePrices } from './noon.mjs';

const [command = 'demo', ...args] = process.argv.slice(2);
const catalog = JSON.parse(await readFile(new URL('../examples/catalog.json', import.meta.url), 'utf8'));
try {
  switch (command) {
    case 'catalog': console.table(catalog); break;
    case 'price': console.log('AED', product(catalog, args[0]).price); break;
    case 'label': console.log(product(catalog, args[0]).label); break;
    case 'pack': console.table(packingList(catalog, args)); break;
    case 'demo':
      console.log('ShelfPilot for Noon | fictional UAE shop');
      console.table(catalog);
      console.log('Draft packing list');
      console.table(packingList(catalog, ['DEMO-MUG=2', 'DEMO-PAD=3']));
      break;
    case 'live-prices': console.table(await livePrices(args)); break;
    default: throw new Error('Commands: demo, catalog, price SKU, label SKU, pack SKU=QTY..., live-prices SKU...');
  }
} catch (error) {
  console.error(error instanceof SyntaxError ? 'Invalid JSON input.' : error.message);
  process.exitCode = 1;
}
