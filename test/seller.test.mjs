import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { generateKeyPairSync, verify } from 'node:crypto';
import { packingList } from '../src/seller.mjs';
import { replyTo } from '../src/chat.mjs';
import { livePrices } from '../src/noon.mjs';

const catalog = JSON.parse(await readFile(new URL('../examples/catalog.json', import.meta.url)));
test('packing combines repeated SKUs and checks total available', () => {
  assert.deepEqual(packingList(catalog, ['DEMO-MUG=2', 'DEMO-MUG=3']), [{ sku: 'DEMO-MUG', units: 5, label: 'DEMO-MUG-LABEL' }]);
  for (const line of ['DEMO-MUG=7', 'DEMO-PAD=0', 'OTHER=1', 'DEMO-MUG=-1']) {
    assert.throws(() => packingList(catalog, ['DEMO-MUG=2', line]));
  }
});
test('chat answers from the fictional shop', () => {
  assert.equal(replyTo('/price DEMO-MUG', catalog), 'AED 32');
  assert.equal(replyTo('/label DEMO-PAD', catalog), 'DEMO-PAD-LABEL');
  assert.match(replyTo('/pack DEMO-PAD=1', catalog), /1 × DEMO-PAD/);
});
test('live reader signs a login and matches prices by SKU and country', async t => {
  const dir = await mkdtemp(path.join(tmpdir(), 'noonautomation-test-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const keyFile = path.join(dir, 'key.json');
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  await writeFile(keyFile, JSON.stringify({ key_id: 'fixture', project_code: 'sample-project',
    private_key: privateKey.export({ format: 'pem', type: 'pkcs8' }) }), { mode: 0o600 });
  const send = async (url, opts) => {
    const body = JSON.parse(opts.body);
    if (url.endsWith('/api/login')) {
      const [h, c, s] = body.token.split('.');
      assert.ok(verify('RSA-SHA256', Buffer.from(h + '.' + c), publicKey, Buffer.from(s, 'base64url')));
      return new Response('{}', { headers: { 'Set-Cookie': 'fixture=ok; HttpOnly' } });
    }
    assert.ok(url.endsWith('/pricing/get'));
    assert.equal(opts.headers.Cookie, 'fixture=ok');
    return Response.json({ items: body.items.toReversed().map(item => ({ ...item, price: 24, status: { status_id: 0 } })) });
  };
  const rows = await livePrices(['DEMO-MUG', 'DEMO-PAD'], { keyFile, send });
  assert.deepEqual(rows.map(row => row.sku), ['DEMO-MUG', 'DEMO-PAD']);
});
