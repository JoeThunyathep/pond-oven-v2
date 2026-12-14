// r29: friendship with the guests: hearts on the cards, the guest card, letters, gifts that pay once. node friends.mjs ../out/friends   (WK=1 for the Safari engine)
import { serve, open, idle, audit } from './lib.mjs'; import fs from 'fs';
import { heartsFor, nextAt, giftFor, letter, giftKey, favOf } from '../../js/friends.js';
const out = process.argv[2] || '../out/friends'; fs.mkdirSync(out, { recursive: true }); const { s, url } = await serve(); let fail = 0; const ok = (n, c, x = '') => { if (!c) fail++; console.log((c ? 'ok   ' : 'FAIL ') + n, x); };
const WK = !!process.env.WK, eng = WK ? 'wk' : 'cr';

// ── the pure part
const T = [[0, 0, 1], [1, 1, 4], [3, 1, 4], [4, 2, 10], [9, 2, 10], [10, 3, 20], [19, 3, 20], [20, 4, 35], [34, 4, 35], [35, 5, 0], [200, 5, 0]];
ok('hearts at 1, 4, 10, 20, 35', T.every(([n, h, nx]) => heartsFor(n) === h && nextAt(n) === nx), T.map(([n]) => heartsFor(n)).join(''));
ok('gifts 10, 15, 25, 40 from the 2nd heart', [1, 2, 3, 4, 5].map(giftFor).join() === '0,10,15,25,40');
const guests = ['sunny', 'berry', 'moss', 'momo', 'bobby', 'snowy', 'biscuit', 'ash', 'avocado', 'plum', 'rosie', 'puddle'], regulars = ['na', 'sali', 'klah', 'mali', 'foo', 'hoi'];
ok('every friend has five letters, Thai and English', [...regulars, ...guests].every((id) => [1, 2, 3, 4, 5].every((h) => { const l = letter(id, h); return l && l.th.length > 20 && l.en.length > 20 && !/[{}]|undefined/.test(l.th + l.en) && !/✦✧✨/.test(l.th + l.en); })));
ok('neighbouring guests never share a letter', [1, 2, 3, 4, 5].every((h) => guests.every((id, i) => i === 0 || letter(id, h).th !== letter(guests[i - 1], h).th)));
ok('no letter past the fifth heart', letter('na', 6) === null && letter('nobody', 1) === null);
ok('favourites come from the data', favOf('na').map((f) => f.th).join() === 'ผักรวม,ข้าวโพดหวาน,บึงบัว', favOf('na').map((f) => f.th).join());

const sizes = [[390, 844], [360, 640], [1000, 864], [1258, 1000], [1920, 1080]];
const SAVE = 'dkp.save.v1';
const MET = { na: 1, sali: 4, klah: 10, mali: 20, foo: 35, sunny: 3, berry: 4, moss: 12 }, WANT = { na: 1, sali: 2, klah: 3, mali: 4, foo: 5, sunny: 1, berry: 2, moss: 3, hoi: 0 };
for (const [vw, vh] of sizes) { const { b, p, errs } = await open(url, vw, vh, { webkit: WK }), Z = `${vw}x${vh}`, touch = vw < 900; try {
  const hide = () => p.evaluate(() => document.querySelectorAll('.modal').forEach((m) => m.classList.add('hide'))), sv = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), SAVE);
  const hit = (sel) => touch ? p.tap(sel) : p.click(sel), shown = () => p.evaluate(() => !document.querySelector('#friend').classList.contains('hide'));
  const album = async () => { await p.evaluate(() => window.__game.goto('album')); await p.waitForFunction(() => window.__game.scene === 'album'); await p.waitForTimeout(900); };
  const hearts = () => p.evaluate(() => { const o = {}; document.querySelectorAll('#al-list .al-card[data-id]').forEach((c) => { o[c.dataset.id] = [...c.querySelectorAll('.fr-hs svg')].filter((v) => v.innerHTML.includes('#E4606D')).length; }); return o; });
  const card = async (id) => { const sel = `#al-list .al-card[data-id="${id}"]`; await p.locator(sel).scrollIntoViewIfNeeded(); await hit(sel); await p.waitForFunction(() => !document.querySelector('#friend').classList.contains('hide')); await p.waitForTimeout(1500); };
  const drawn = () => p.evaluate(() => { const c = document.querySelector('#fr-duck canvas'); if (!c || !c.width) return 0; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 20) n++; return n; });
  const clean = async (n) => { const a = await audit(p); ok(`${Z} ${n} audit`, !a.length, a.join(' | ')); };
  await p.waitForTimeout(500); await hide(); await p.evaluate((m) => { const g = window.__game; g.unlockDays(20); for (const k in m) g.setMet(k, m[k]); }, MET); await album();
  const H = await hearts(); ok(`${Z} hearts on the cards`, Object.entries(WANT).every(([k, v]) => (H[k] || 0) === v), JSON.stringify(H));
  ok(`${Z} gift mark where a gift waits`, await p.evaluate(() => !!document.querySelector('.al-card[data-id="klah"] .fr-gift') && !document.querySelector('.al-card[data-id="na"] .fr-gift') && !!document.querySelector('.al-card[data-id="sunny"] .fr-gift') === false));
  ok(`${Z} unlocked cards are focusable buttons`, await p.evaluate(() => document.querySelector('.al-card[data-id="klah"]').tagName === 'BUTTON' && document.querySelector('.al-card[data-id="hoi"]').tagName !== 'BUTTON' && document.querySelector('.al-card[data-id="explorer"]').tagName !== 'BUTTON'));
  await p.evaluate(() => { document.querySelector('#al-list').scrollTop = 0; }); await p.screenshot({ path: `${out}/${Z}-${eng}-album.png` }); await clean('book');
  // ── the card
  await card('klah'); ok(`${Z} the card opens`, await shown()); ok(`${Z} the guest is drawn alive`, await drawn() > 200, await drawn());
  const info = await p.evaluate(() => ({ letters: document.querySelectorAll('#fr-letters .fr-let').length, seal: document.querySelectorAll('#fr-letters .fr-seal').length, claims: document.querySelectorAll('.fr-claim').length, name: document.querySelector('#fr-name').textContent, fav: document.querySelector('#fr-fav').textContent, focus: document.activeElement.id, hs: document.querySelectorAll('#fr-hearts svg').length, full: [...document.querySelectorAll('#fr-hearts svg')].filter((v) => v.innerHTML.includes('#E4606D')).length }));
  ok(`${Z} three letters open, the fourth sealed`, info.letters === 3 && info.seal === 1, JSON.stringify(info)); ok(`${Z} name, hearts and favourite shown`, info.name.includes('เซอร์กล้า') && info.hs === 5 && info.full === 3 && info.fav.includes('งานเลี้ยงอัศวิน'), info.name + ' ' + info.full + ' ' + info.fav);
  ok(`${Z} focus moves into the card`, info.focus === 'fr-x', info.focus); ok(`${Z} two gifts to claim`, info.claims === 2, info.claims);
  await p.screenshot({ path: `${out}/${Z}-${eng}-card.png` }); await clean('card open');
  await hit('#fr-duck'); await p.waitForTimeout(250); ok(`${Z} a tap on the guest reacts`, await p.evaluate(() => document.querySelectorAll('.fr-pop').length) >= 1); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/${Z}-${eng}-tap.png` });
  // ── a gift pays once and stays paid
  const c0 = (await sv()).coins; await hit('.fr-claim'); await p.waitForTimeout(300); let q = await sv(); ok(`${Z} the 2nd heart pays 10`, q.coins === c0 + 10 && q.rewardSeen[giftKey('klah', 2)] === true, `${c0} -> ${q.coins}`);
  ok(`${Z} the claimed gift shows as taken`, await p.evaluate(() => document.querySelectorAll('.fr-claim').length === 1 && document.querySelectorAll('.fr-got').length === 1));
  await p.keyboard.press('Escape'); await p.waitForTimeout(250); ok(`${Z} Escape closes the card`, !(await shown())); ok(`${Z} focus returns to the card`, await p.evaluate(() => document.activeElement && document.activeElement.dataset && document.activeElement.dataset.id) === 'klah');
  ok(`${Z} still on the customers page`, await p.evaluate(() => window.__game.scene) === 'album'); ok(`${Z} the gift mark stays for the second gift`, await p.evaluate(() => !!document.querySelector('.al-card[data-id="klah"] .fr-gift')));
  await p.reload(); await p.waitForFunction(() => window.__game && window.__game.scene === 'title' && !document.querySelector('#loading'), null, { timeout: 30000 }); await hide(); await album();
  q = await sv(); ok(`${Z} the claim survives a reload`, q.coins === c0 + 10 && q.rewardSeen[giftKey('klah', 2)] === true && !q.rewardSeen[giftKey('klah', 3)]);
  await card('klah'); ok(`${Z} after the reload only one gift is left`, await p.evaluate(() => document.querySelectorAll('.fr-claim').length) === 1 && await p.evaluate(() => document.querySelectorAll('#fr-letters .fr-let').length) === 3, 'letters stay readable');
  await hit('.fr-claim'); await p.waitForTimeout(250); await p.evaluate(() => document.querySelector('#fr-x').click()); await p.waitForTimeout(250); q = await sv(); ok(`${Z} the 3rd heart pays 15, nothing twice`, q.coins === c0 + 25, `${q.coins - c0}`);
  ok(`${Z} no gift mark when all are taken`, await p.evaluate(() => !document.querySelector('.al-card[data-id="klah"] .fr-gift')));
  await card('klah'); ok(`${Z} no claim button left`, await p.evaluate(() => document.querySelectorAll('.fr-claim').length) === 0); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  // ── a full card, a guest with no heart yet, the keyboard
  await card('foo'); const f = await p.evaluate(() => ({ l: document.querySelectorAll('#fr-letters .fr-let').length, s: document.querySelectorAll('.fr-seal').length, c: document.querySelectorAll('.fr-claim').length, sc: document.querySelector('#fr-letters').scrollHeight > document.querySelector('#fr-letters').clientHeight }));
  ok(`${Z} five hearts: five letters, no envelope, four gifts`, f.l === 5 && f.s === 0 && f.c === 4, JSON.stringify(f)); await p.screenshot({ path: `${out}/${Z}-${eng}-full.png` }); await clean('five hearts');
  await p.evaluate(() => { document.querySelector('#fr-letters').scrollTop = 99999; }); await p.waitForTimeout(200); await p.screenshot({ path: `${out}/${Z}-${eng}-full-end.png` }); await clean('five hearts scrolled'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await card('ash'); ok(`${Z} a guest with no serving yet: only the sealed letter`, await p.evaluate(() => document.querySelectorAll('.fr-let').length === 0 && document.querySelectorAll('.fr-seal').length === 1)); await clean('no heart yet'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.evaluate(() => document.querySelector('.al-card[data-id="sali"]').scrollIntoView({ block: 'center' })); await p.focus('#al-list .al-card[data-id="sali"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  ok(`${Z} Enter opens the focused card`, await shown() && await p.evaluate(() => document.activeElement.id) === 'fr-x');
  let stay = true; for (let i = 0; i < 7; i++) { await p.keyboard.press('Tab'); stay = stay && await p.evaluate(() => !!document.activeElement.closest('#friend')); } ok(`${Z} Tab stays inside the card`, stay);
  await p.keyboard.press('Shift+Tab'); ok(`${Z} Shift+Tab stays inside the card`, await p.evaluate(() => !!document.activeElement.closest('#friend'))); await p.keyboard.press('Escape'); await p.waitForTimeout(250); ok(`${Z} Escape closes it again`, !(await shown()));
  await card('sali'); await p.mouse.click(vw - 6, vh - 6); await p.waitForTimeout(250); ok(`${Z} a tap outside the card closes it`, !(await shown()));
  await card('sunny'); await clean('a special guest'); await p.screenshot({ path: `${out}/${Z}-${eng}-guest.png` }); await p.evaluate(() => window.dispatchEvent(new Event('resize'))); await p.waitForTimeout(300); ok(`${Z} the card survives a resize`, await shown() && await drawn() > 200); await clean('resized'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  // Back and home stay on the page
  await card('na'); ok(`${Z} back is under the card, the card goes first`, await shown()); await p.keyboard.press('Escape'); await p.waitForTimeout(200); ok(`${Z} back and home reachable`, await p.evaluate(() => { return [...document.querySelectorAll('#nav-l .cb-rb')].length >= 2 && [...document.querySelectorAll('#nav-l .cb-rb')].every((b) => { const r = b.getBoundingClientRect(), e = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return r.width > 20 && !!e && !!e.closest('.cb-rb'); }); }));
  ok(`${Z} no errors`, !errs.length, errs.slice(0, 3).join(' | '));
} catch (e) { ok(Z + ' ran', false, e.message.split('\n')[0]); await p.screenshot({ path: `${out}/${Z}-${eng}-fail.png` }).catch(() => {}); } await b.close(); }

// ── reduced motion, and no WebGL2: the card still opens, still shows the guest and still answers a tap
for (const mode of ['reduced', 'nogl']) { const { b, p, errs } = await open(url, 390, 844, { webkit: WK }); try {
  if (mode === 'nogl') { await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return t === 'webgl2' ? null : g.call(this, t, ...a); }; }); await p.reload(); await p.waitForFunction(() => window.__game && window.__game.scene === 'title' && !document.querySelector('#loading'), null, { timeout: 30000 }); } else await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.waitForTimeout(500); await p.evaluate((m) => { document.querySelectorAll('.modal').forEach((x) => x.classList.add('hide')); const g = window.__game; g.unlockDays(20); for (const k in m) g.setMet(k, m[k]); g.goto('album'); }, MET); await p.waitForFunction(() => window.__game.scene === 'album'); await p.waitForTimeout(900);
  for (const id of ['mali', 'berry']) { await p.locator(`#al-list .al-card[data-id="${id}"]`).scrollIntoViewIfNeeded(); await p.tap(`#al-list .al-card[data-id="${id}"]`); await p.waitForTimeout(1600);
    const n = await p.evaluate(() => { const c = document.querySelector('#fr-duck canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 20) k++; return k; });
    ok(`${mode} ${id} drawn`, n > 200, n); await p.tap('#fr-duck'); await p.waitForTimeout(300); ok(`${mode} ${id} answers a tap`, await p.evaluate(() => document.querySelectorAll('.fr-pop').length) >= 1);
    if (mode === 'reduced') ok('reduced: the heart does not fly', await p.evaluate(() => { const e = document.querySelector('.fr-pop'); return !e || /none|frPopRm/.test(getComputedStyle(e).animationName); }));
    await p.screenshot({ path: `${out}/${mode}-${eng}-${id}.png` }); const a = await audit(p); ok(`${mode} ${id} audit`, !a.length, a.join(' | ')); await p.keyboard.press('Escape'); await p.waitForTimeout(200); }
  ok(`${mode} no errors`, !errs.length, errs.slice(0, 3).join(' | '));
} catch (e) { ok(mode + ' ran', false, e.message.split('\n')[0]); } await b.close(); }

// ── a serving that earns a heart says so in the result chips, and one that does not stays quiet
const cook = async (p, id) => { await idle(p, 100); await p.evaluate(async (id) => { await window.__game.seat(id); }, id); await idle(p, 400); const t0 = Date.now();
  while (Date.now() - t0 < 60000 && await p.evaluate(() => window.__game.scene) !== 'serve') { await p.evaluate(() => { const g = window.__game, q = (x) => document.querySelector(x); if (g.busy) return; const t = q('#tut:not(.hide) button'); t && t.click();
      if (g.scene === 'order') { const b = q('#btn-take'); if (b && !b.classList.contains('hide')) b.click(); } else if (g.scene === 'toppings' || g.scene === 'slice') { if (window._filled === g.scene) return; window._filled = g.scene; if (g.state().ai.craving) g.autoStep(); else g.fill(); } else window._filled = '';
      if (['dough', 'sauce', 'cheese', 'oven'].includes(g.scene)) g.autoStep(true); }); await p.waitForTimeout(60); } };
{ const { b, p, errs } = await open(url, 390, 844, { webkit: WK }); try {
  await p.evaluate(() => { document.querySelectorAll('.modal').forEach((m) => m.classList.add('hide')); const g = window.__game; g.unlockDays(20); g.setMet('na', 3); g.setMet('sali', 5); g.startDay(3); }); await p.waitForFunction(() => window.__game.scene === 'order');
  for (const [id, chip] of [['na', true], ['sali', false]]) { await cook(p, id); await p.waitForFunction(() => window.__game.scene === 'result', null, { timeout: 40000 }); await p.waitForTimeout(2500);
    const c = await p.evaluate(() => { const e = document.querySelector('#result .r-extra .fr-chip'); return e ? e.textContent.trim() : null; }); ok(`result: ${id} ${chip ? 'says the new heart' : 'says nothing'}`, chip ? !!c && /หัวใจดวงที่\s*2/.test(c.replace(/[\u00a0\u200b\u2060]/g, ' ')) : !c, c || '');
    if (chip) { await p.screenshot({ path: `${out}/result-${eng}-chip.png` }); const a = await audit(p); ok('result with the heart chip audit', !a.length, a.join(' | ')); }
    await p.evaluate(() => window.__game.startDay(3)); await p.waitForFunction(() => window.__game.scene === 'order'); }
  ok('result no errors', !errs.length, errs.slice(0, 3).join(' | '));
} catch (e) { ok('result ran', false, e.message.split('\n')[0]); await p.screenshot({ path: `${out}/result-${eng}-fail.png` }).catch(() => {}); } await b.close(); }
console.log('failures', fail); s.close();
