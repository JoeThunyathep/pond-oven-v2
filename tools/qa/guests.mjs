// the guests who rarely come by: node guests.mjs ../out/guests momo,bobby,snowy,puddle,rosie
import { serve, open, idle } from './lib.mjs'; import fs from 'fs';
const out = process.argv[2], ids = (process.argv[3] || 'momo,bobby,snowy,puddle,rosie').split(','); fs.mkdirSync(out, { recursive: true }); const { s, url } = await serve(); const { b, p, errs } = await open(url, 1258, 1000, { webkit: !!process.env.WK });
await p.evaluate(() => { document.querySelectorAll('.modal').forEach(m => m.classList.add('hide')); window.__game.unlockDays(20); window.__game.startDay(3); }); await p.waitForFunction(() => window.__game.scene === 'order');
for (const id of ids) { await idle(p, 100); await p.evaluate(i => window.__game.seat(i), id); await p.waitForTimeout(700); await idle(p, 4600); const g = await p.evaluate(() => [window.__game.geom().customer.x, window.__game.layout()]); const clip = { x: g[0] - 190, y: g[1].headTop - 60, width: 380, height: g[1].feet - g[1].headTop + 90 };
  await p.screenshot({ path: `${out}/${id}-1.png`, clip }); for (const [k, a, t] of [[2, 'wave', .4], [3, 'cheer', .4]]) { await p.evaluate(([a, t]) => window.__game.act('cust', a, t), [a, t]); await p.waitForTimeout(260); await p.screenshot({ path: `${out}/${id}-${k}.png`, clip }); } }
console.log(errs); await b.close(); s.close();
