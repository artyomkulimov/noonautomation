import { randomUUID, sign } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const gateway = 'https://noon-api-gateway.noon.partners';

export async function livePrices(skus, { keyFile = process.env.NOON_API_KEY_FILE, send = fetch } = {}) {
  if (!keyFile || !skus.length) throw new Error('Set NOON_API_KEY_FILE and supply at least one partner SKU.');
  const { key_id, private_key, project_code } = JSON.parse(await readFile(keyFile, 'utf8'));
  if (!key_id || !private_key || !project_code) throw new Error('Invalid Noon service-account file.');
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const header = encode({ alg: 'RS256', typ: 'JWT' });
  const claims = encode({ sub: key_id, iat: Math.floor(Date.now() / 1000), jti: randomUUID() });
  const payload = header + '.' + claims;
  const token = payload + '.' + sign('RSA-SHA256', Buffer.from(payload), private_key).toString('base64url');

  async function post(path, body, cookie) {
    const headers = { 'Content-Type': 'application/json', 'User-Agent': 'noonautomation/0.1', 'X-Project': project_code };
    if (cookie) headers.Cookie = cookie;
    const response = await send(gateway + path, {
      method: 'POST', headers, body: JSON.stringify(body), redirect: 'error', signal: AbortSignal.timeout(30000)
    });
    if (!response.ok) throw new Error('Noon returned HTTP ' + response.status + ' for ' + path);
    return response;
  }

  const login = await post('/identity/public/v1/api/login', { token, default_project_code: project_code });
  const cookie = login.headers.getSetCookie().map(line => line.split(';')[0]).join('; ');
  if (!cookie) throw new Error('Noon returned no session cookie.');
  const items = [...new Set(skus)].map(partner_sku => ({ partner_sku, country_code: 'ae' }));
  const response = await post('/pricing/v1/pricing/get', { items }, cookie);
  const data = await response.json();
  return items.map(({ partner_sku }) => {
    const matches = data.items?.filter(row => row.partner_sku === partner_sku && row.country_code === 'ae');
    const row = matches?.[0];
    if (matches?.length !== 1 || !row.status || (row.status.status_code ?? 'OK') !== 'OK' ||
        (row.status.status_id ?? 0) !== 0 || (row.status.status_code == null && row.status.status_id == null)) {
      throw new Error('No confirmed price response for ' + partner_sku);
    }
    return { sku: partner_sku, price: row.price ?? null, active: row.is_active ?? null };
  });
}
