import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { replyTo } from './chat.mjs';

const token = process.env.TELEGRAM_BOT_TOKEN;
const user = process.env.TELEGRAM_USER_ID;
if (!token || !/^\d+$/.test(user ?? '')) throw new Error('Set TELEGRAM_BOT_TOKEN and TELEGRAM_USER_ID.');
const catalog = JSON.parse(await readFile(new URL('../examples/catalog.json', import.meta.url), 'utf8'));

async function api(method, body) {
  const res = await fetch('https://api.telegram.org/bot' + token + '/' + method, {
    method: 'POST', redirect: 'error', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body), signal: AbortSignal.timeout(45000)
  });
  if (!res.ok) throw new Error('Telegram HTTP ' + res.status);
  const data = await res.json();
  if (!data.ok) throw new Error('Telegram rejected ' + method);
  return data.result;
}

let offset = 0;
for (;;) {
  try {
    const updates = await api('getUpdates', { offset, timeout: 30, allowed_updates: ['message'] });
    for (const update of updates) {
      const m = update.message;
      if (m?.chat.type === 'private' && String(m.from?.id) === user && String(m.chat.id) === user && m.text) {
        let text;
        try { text = replyTo(m.text, catalog); } catch (error) { text = error.message; }
        await api('sendMessage', { chat_id: m.chat.id, text });
      }
      offset = update.update_id + 1;
    }
  } catch {
    console.error('Telegram polling failed. Retrying in five seconds.');
    await delay(5000);
  }
}
