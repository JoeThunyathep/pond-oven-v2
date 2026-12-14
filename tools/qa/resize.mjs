// Every page must look the same whether the window was resized to a size or opened at it.
// Opens two windows (size A and size B), walks both to the same page, resizes each to the other's size and compares
// where the characters and panels ended up with the window that was there from the start.
//   node resize.mjs ../out/resize [1440x900,390x844] [title,shop]      WK=1 for the Safari engine
import { serve, open, idle, audit } from './lib.mjs'; import fs from 'fs';
const out = process.argv[2] || '../out/resize', [A, B] = (process.argv[3] || '1440x900,390x844').split(',').map(s => s.split('x').map(Number)), only = process.argv[4]?.split(',');
fs.mkdirSync(out, { recursive: true }); const { s, url } = await serve(), TOL = 4; let bad = 0;
const IDS = ['#tut', '#btn-start', '#title-duck', '#chef-say', '.logo', '.t-daily', '.t-tiles', '.hud-r', '#nav-l', '#order', '#instr', '#bubble', '#btn-done', '#btn-take', '#btn-recipes', '#gs-cards', '#rb-sign', '#rb-book', '#btn-pull', '#prog', '.shop-panel', '.dc-tray', '#dc-fold', '#shop-preview-caption', '.cr-panel', '.cr-names', '.cr-skin', '.cr-title', '#btn-cr-hero', '#cr-duck', '.r-bubble', '.r-bottom', '#result-duck', '#btn-next', '#btn-share', '.td-mid', '#al-list', '#cb-tasks', '#cb-secret', '#cb-map'];
const snap = (p) => p.evaluate((ids) => { const g = window.__game, o = {}, L = g.geom(); for (const [n, d] of Object.entries(g.people())) if ((n !== 'tduck') && (n !== 'cust' || /order|serve/.test(g.scene)) && (n !== 'peel' || g.scene === 'oven')) for (const k in d) if (Number.isFinite(d[k])) o[n + '.' + k] = d[k];
  o['pizza.x'] = L.pizza.x; o['pizza.y'] = L.pizza.y; o['pizza.R'] = L.pizza.R; L.trays.forEach((t, i) => { o[`tray${i}.x`] = t.x; o[`tray${i}.y`] = t.y; });
  for (const q of ids) { const e = document.querySelector(q); if (!e || e.closest('.hide')) continue; const r = e.getBoundingClientRect(); if (r.width > 2) Object.assign(o, { [q + '.l']: r.left, [q + '.t']: r.top, [q + '.w']: r.width, [q + '.h']: r.height }); } return o; }, IDS);
// moving parts settle: wait until two readings agree
const still = async (p) => { let a = await snap(p); for (let i = 0; i < 12; i++) { await p.waitForTimeout(250); const b = await snap(p); if (Object.keys(b).every(k => Math.abs(b[k] - a[k]) < 1)) return b; a = b; } return a; };
const W = await Promise.all([A, B].map(([w, h]) => open(url, w, h, { webkit: !!process.env.WK, seed: 1 })));
const both = (f) => Promise.all(W.map((w, i) => f(w.p, i)));
async function check(n) { if (only && !only.includes(n)) return;
  const sc0 = await both(p => p.evaluate(() => window.__game.scene)), own = await both(still); await both((p, i) => p.setViewportSize({ width: [B, A][i][0], height: [B, A][i][1] })); await both(p => p.waitForTimeout(500));
  const got = await both(still); await both((p, i) => p.screenshot({ path: `${out}/${n}-to-${[B, A][i].join('x')}.png` })); const extra = await both(audit);
  await both((p, i) => p.setViewportSize({ width: [A, B][i][0], height: [A, B][i][1] })); await both(p => p.waitForTimeout(500)); const back = await both(still), moved = await both((p, i) => p.evaluate(x => window.__game.scene !== x, sc0[i]));
  const diff = (want, have, tag) => { const d = Object.keys({ ...want, ...have }).filter(k => !(Math.abs(want[k] - have[k]) <= TOL)).map(k => `${k} ${have[k] === undefined ? 'gone' : Math.round(have[k])} should be ${want[k] === undefined ? 'absent' : Math.round(want[k])}`); if (d.length) { bad += d.length; console.log(`${n} ${tag}: ${d.join(' | ')}`); } };
  diff(own[1], got[0], `${A.join('x')} → ${B.join('x')}`); diff(own[0], got[1], `${B.join('x')} → ${A.join('x')}`); if (!moved[0]) diff(own[0], back[0], `${A.join('x')} and back`); if (!moved[1]) diff(own[1], back[1], `${B.join('x')} and back`);
  extra.forEach((x, i) => { if (x.length) { bad += x.length; console.log(`${n} layout at ${[B, A][i].join('x')} after resize: ${x.join(' | ')}`); } }); }
const ev = (f, a) => both(p => p.evaluate(f, a));
const at = (sc) => both(async p => { await p.waitForFunction(x => window.__game.scene === x, sc, { timeout: 20000 }); await idle(p, 900); });
try {
  await both(p => p.waitForTimeout(700)); await ev(() => { const g = window.__game; g.unlockDays(8); g.seedCoins(130); document.querySelectorAll('.modal:not(.hide), #intro:not(.hide)').forEach(e => e.classList.add('hide')); });
  await both(p => p.waitForTimeout(3500)); await ev(() => document.querySelectorAll('.modal:not(.hide)').forEach(e => e.classList.add('hide'))); await check('title');
  for (const sc of ['shop', 'decor', 'creator', 'album', 'cookbook']) { await ev(x => window.__game.goto(x), sc); await at(sc); await check(sc); }
  await ev(() => window.__game.openRecipes()); await both(p => p.waitForTimeout(700)); await check('recipes'); await ev(() => document.querySelector('#rb-x').click());
  await ev(() => window.__game.startDay(6)); await at('order'); await ev(() => { window.__game.toOrder(2); }); await at('order'); await both(p => p.waitForTimeout(2500)); await check('guess');
  await ev(() => window.__game.startDay(1)); await both(p => p.waitForTimeout(1200)); await at('order'); await both(p => p.waitForTimeout(2500)); await check('order');
  await both(p => p.click('#btn-take', { force: true }));
  for (const st of ['dough', 'sauce', 'cheese', 'toppings', 'oven', 'slice']) { await at(st); await check(st + '-tut'); await ev(() => document.querySelector('#tut:not(.hide) button')?.click()); await both(p => p.waitForTimeout(300)); await check(st);
    await both(async p => { for (let i = 0; i < 60 && (await p.evaluate(() => window.__game.scene)) === st; i++) { await idle(p, 0); await p.evaluate(x => { if (window.__game.scene !== x) return; const d = document.querySelector('#btn-done'), q = document.querySelector('#btn-pull'); if (d && d.offsetParent && !d.disabled) d.click(); else if (q && q.offsetParent && window.__game.state().bake > .7) q.click(); else window.__game.autoStep(); }, st); await p.waitForTimeout(350); } }); }
  await at('serve'); await check('serve'); await at('result'); await both(p => p.waitForTimeout(3500)); await check('result');
} catch (e) { bad++; console.log('FAIL', e.message.split('\n')[0], await ev(() => window.__game.scene)); }
W.forEach(w => { if (w.errs.length) { bad += w.errs.length; console.log('ERR', [...new Set(w.errs)].join(' | ')); } }); await Promise.all(W.map(w => w.b.close())); console.log('resize issues', bad); s.close();
