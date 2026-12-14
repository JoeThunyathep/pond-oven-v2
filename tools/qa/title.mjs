// The home page at every phone, tablet and window shape: the chef and Uncle Na are whole, nothing lies over their faces.
//   node title.mjs ../out/title [390x664,500x818]      WK=1 for the Safari engine, START_AS=boy or duck-snow for another chef
import { serve, open, audit } from './lib.mjs'; import fs from 'fs';
const out = process.argv[2] || '../out/title', sizes = (process.argv[3] || '320x568,360x560,360x640,375x553,375x667,390x664,393x660,412x732,430x740,390x844,360x800,500x818,540x900,600x960,768x954,820x1106,1024x1290,700x700,900x860,1024x700,1440x900,872x1000').split(',').map(s => s.split('x').map(Number));
fs.mkdirSync(out, { recursive: true }); const { s, url } = await serve(); let bad = 0;
async function one([w, h]) { const { b, p, errs } = await open(url, w, h, { dpr: 1, webkit: !!process.env.WK }); const log = [...errs];
  await p.waitForTimeout(400); await p.evaluate(() => window.__game.seedCoins(130)); await p.evaluate(() => document.querySelectorAll('.modal:not(.hide)').forEach(e => e.classList.add('hide')));
  for (const line of [0, 1, 2]) { await p.evaluate(i => window.__game.chefSay(i), line); await p.waitForTimeout(500);
    log.push(...await p.evaluate((line) => { const o = [], c = window.__game.chefBox(), R = q => { const e = document.querySelector(q); if (!e || e.closest('.hide')) return null; const r = e.getBoundingClientRect(); return r.width > 2 ? r : null; };
      const body = (x, y, w, h, f, g) => ({ left: x + w * f, right: x + w * (1 - f), top: y + h * g, bottom: y + h }), chef = body(c.x, c.y, c.w, c.h, c.human ? .27 : .04, c.human ? .015 : .06) /* a duck chef fills its picture from side to side */, d = R('#title-duck'), duck = d && body(d.left, d.top, d.width, d.height, .12, .04);
      const hit = (a, r) => [Math.min(a.right, r.right) - Math.max(a.left, r.left), Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top)].map(Math.round), tol = 4;
      for (const [n, a] of [['chef', chef], ['duck', duck]]) { if (a.left < 0 || a.right > innerWidth || a.top < 0 || a.bottom > innerHeight) o.push(`${n} off the window`);
        for (const q of ['.logo-panel', '#chef-say', '.hud-r', '.t-daily', '.t-tiles', '#btn-start']) { const r = R(q); if (!r) continue; const [x, y] = hit(a, r), foot = (a.bottom - a.top) * .22; if (x > tol && y > (q === '#btn-start' || q === '.t-daily' ? (n === 'duck' ? foot : tol) : tol)) o.push(`${n} under ${q} ${x}x${y} (line ${line})`); } }
      for (const e of document.querySelectorAll('.t-tiles .tile small, .t-tiles .tile b, #t-daily .td-mid > *, #btn-start small, #t-shopname, #chef-say > *')) { const p = e.closest('.tile, #t-daily, #btn-start, .logo-panel, #chef-say').getBoundingClientRect(), r = e.getBoundingClientRect(); if (r.width && (r.bottom > p.bottom - 1 || r.top < p.top - 1 || r.right > p.right + 1)) o.push(`text leaves its frame: ${e.textContent.trim().slice(0, 14)} ${Math.round(r.bottom - p.bottom)}`); }
      const lg = R('.logo'); if (Math.abs(lg.left + lg.width / 2 - innerWidth / 2) > 3) o.push(`logo off centre by ${Math.round(lg.left + lg.width / 2 - innerWidth / 2)}`);
      if ((c.h / innerHeight) < .24) o.push(`chef only ${Math.round(100 * c.h / innerHeight)}% tall`); return o; }, line)); }
  log.push(...await audit(p)); await p.screenshot({ path: `${out}/${w}x${h}.png` }); await b.close(); const u = [...new Set(log)]; bad += u.length; console.log(`${w}x${h} ${u.length ? u.join(' | ') : 'ok'}`); }
for (let i = 0; i < sizes.length; i += 4) await Promise.all(sizes.slice(i, i + 4).map(one)); console.log('title issues', bad); s.close();
