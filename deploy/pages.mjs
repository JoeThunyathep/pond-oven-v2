// The pages search engines and AI assistants read, because the game itself is one canvas with almost no words:
// the guide in Thai (/guide) and English (/en/guide), /sitemap.xml and /llms.txt. deploy/build.sh runs this into dist/:
//   node deploy/pages.mjs deploy/dist
// Guests, recipes, toppings, steps and level names come from the game's own files, so they follow the game. The words
// around them are in COPY below: keep them true when the game changes (price, books, what it runs on).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { CUSTOMERS, GUESTS, RECIPES, TOPPINGS } from '../js/content.js'
import { STEPS, TAGLINE_EN, TAGLINE_TH, VERSION } from '../js/config.js'
import { BOOKS, PAGES, pagesOf } from '../js/books.js'

const DIST = process.argv[2]
if (!DIST) throw new Error('usage: node deploy/pages.mjs <dist folder>')
const SITE = 'https://pondoven.aspire-haus.com'
const V = VERSION.split(' ').pop()
const PATH = { th: '/guide', en: '/en/guide' }
const LANGS = ['th', 'en']

const COPY = {
  th: {
    title: 'Pond Oven เล่นยังไง: วิธีทำพิซซ่า ลูกค้าเป็ด และสูตรทั้งหมด',
    description: 'คู่มือ Pond Oven เกมทำพิซซ่าให้เพื่อนเป็ดริมบึง เล่นฟรีในเบราว์เซอร์ ดูวิธีทำพิซซ่า 6 ขั้น รู้จักลูกค้าเป็ด สูตรพิซซ่าพร้อมท็อปปิ้ง และ 30 ด่านในตำราสองเล่ม',
    h1: 'คู่มือร้านพิซซ่าริมบึง',
    lead: 'Pond Oven คือเกมทำพิซซ่าน่ารัก ๆ ที่เล่นฟรีในเบราว์เซอร์ คุณเป็นเชฟของร้านริมบึง คอยแผ่แป้ง ทาซอส อบ แล้วเสิร์ฟพิซซ่าร้อน ๆ ให้ชาวหมู่บ้านเป็ด',
    play: 'เล่นเลย', home: 'กลับหน้าเกม', other: 'English',
    how: 'ทำพิซซ่า 6 ขั้น',
    steps: [
      'ลากแผ่แป้งให้ใหญ่ถึงเส้นวงกลม ถ้าลูกค้าขอแป้งบาง ให้แผ่ถึงวงนอก',
      'วนนิ้วเป็นวงกลม ทาซอสให้ทั่วแป้ง',
      'แตะค้างแล้วลาก โรยชีสให้ทั่ว ถ้าขอชีสเยอะพิเศษ ให้โรยซ้ำ',
      'ลากท็อปปิ้งจากชามมาวางตามการ์ดสูตร ใส่ผิดก็ลากออกได้ ถ้าขอครึ่ง-ครึ่ง ให้วางแต่ละสูตรคนละฝั่งของเส้นกลางถาด',
      'ดันถาดเข้าเตา แล้วกด “เอาออก!” ตอนเข็มอยู่ช่องเขียว ถ้าขอกรอบพิเศษ ให้รอช่วงท้ายของช่องเขียว',
      'ปาดผ่านกลางถาดให้ได้จำนวนชิ้นที่ลูกค้าขอ ปกติ 8 ชิ้น',
    ],
    ducks: 'ลูกค้าประจำ', ducksIntro: 'แต่ละตัวมีพิซซ่าถาดโปรดของตัวเอง', likes: 'ชอบ',
    guests: 'เพื่อนเป็ดที่แวะมา',
    recipes: 'สูตรพิซซ่า', recipesIntro: 'ตัวเลขคือจำนวนชิ้นท็อปปิ้งที่ต้องวางบนถาด',
    levels: 'ตำราสองเล่ม 30 ด่าน', levelsIntro: 'แต่ละด่านได้ 0 ถึง 3 ดาว ได้ 1 ดาวก็เปิดด่านถัดไป และได้สูตรเต็มทุก 5 ด่าน ผ่านด่าน 20 แล้วตำราเล่ม 2 จะเปิด',
    book: b => `เล่ม ${b.id}: ${b.th}`,
    page: 'หน้า',
    faq: 'ถามบ่อย',
    questions: [
      ['Pond Oven เล่นฟรีไหม?', 'ฟรี ตำราเล่ม 1 ครบทั้ง 20 ด่าน และ 10 ด่านแรกของเล่ม 2 เล่นได้เลย ไม่มีโฆษณาและไม่มีกล่องสุ่ม เหรียญได้จากการเล่นเท่านั้น ตำราเล่ม 3 ถึง 5 จะขายแยก ตอนนี้ยังไม่เปิดขาย'],
      ['เล่นบนอะไรได้บ้าง?', 'เล่นในเบราว์เซอร์บนมือถือ แท็บเล็ต หรือคอมพิวเตอร์ ไม่ต้องติดตั้งแอป'],
      ['ทำยังไงให้ได้ 3 ดาว?', 'ดูการ์ดของลูกค้าให้ครบ คะแนนมาจากแป้ง ซอส ชีส ท็อปปิ้ง การอบ และการหั่น ท็อปปิ้งกับการอบได้คะแนนมากที่สุด ด่านที่ผ่านแล้วกลับมาเล่นใหม่เพื่อเก็บดาวเพิ่มได้'],
      ['ออเดอร์พิเศษประจำวันคืออะไร?', 'โจทย์ใหม่ทุกวัน ดูสูตรให้จำก่อน แล้วทำพิซซ่าโดยไม่มีการ์ดให้ดู ทำถูกและทำเร็วได้คะแนนเพิ่ม'],
      ['ต้องสมัครไหม เล่นต่อเครื่องอื่นได้ไหม?', 'ไม่ต้องสมัครก็เล่นได้ทุกด่าน ถ้าอยากเล่นต่อเครื่องอื่นหรือขึ้นกระดานอันดับออนไลน์ ให้เข้าสู่ระบบด้วยอีเมลในหน้าตั้งค่า เกมจะเซฟด่าน เหรียญ และชุดไว้ในบัญชีให้'],
      ['ใครทำเกมนี้?', 'Nat กับ Joe จาก AspireHaus สตูดิโอเกมอินดี้ในประเทศไทย'],
    ],
    studio: 'เกมอื่นจาก AspireHaus', privacy: 'ความเป็นส่วนตัว',
  },
  en: {
    title: 'How to play Pond Oven: pizza steps, duck guests and every recipe',
    description: 'A guide to Pond Oven, the free browser game about baking pizzas for the ducks by the pond: the six steps, the duck guests, every recipe with its toppings, and the 30 levels of the first two books.',
    h1: 'The Pond Oven guide',
    lead: 'Pond Oven is a cozy pizza game you can play for free in your browser. You’re the chef of a little shop by the pond. Stretch the dough, swirl on the sauce, bake, and serve hot pizza to the ducks of the village.',
    play: 'Play now', home: 'Back to the game', other: 'ภาษาไทย',
    how: 'Six steps to a pizza',
    steps: [
      'Drag outward until the dough reaches the circle. For a thin crust, stretch it to the outer circle.',
      'Swirl your finger to spread the sauce all over.',
      'Hold and drag to sprinkle the cheese. For extra cheese, go over it twice.',
      'Drag toppings from the bowls to match the recipe card. Drag a wrong one off again. For half and half, keep each recipe on its own side of the middle line.',
      'Push the peel into the oven and tap “Take out!” while the needle is in the green. For extra crispy, wait for the end of the green.',
      'Swipe straight through the middle until you have the number of slices your guest asked for, usually 8.',
    ],
    ducks: 'The regulars', ducksIntro: 'Every duck has a favourite pizza.', likes: 'Likes',
    guests: 'Ducks who drop by',
    recipes: 'Pizza recipes', recipesIntro: 'The number is how many pieces of each topping go on the pizza.',
    levels: 'Two books, 30 levels', levelsIntro: 'A level gives 0 to 3 stars, one star opens the next level, and every fifth level teaches a full recipe. Clearing level 20 opens book 2.',
    book: b => `Book ${b.id}: ${b.en}`,
    page: 'Page',
    faq: 'Questions',
    questions: [
      ['Is Pond Oven free?', 'Yes. All 20 levels of Book 1 and the first 10 of Book 2 are free, with no ads and no loot boxes, and coins only come from playing. Books 3 to 5 will be sold separately and are not on sale yet.'],
      ['What can I play it on?', 'Any phone, tablet or computer with a web browser. There is no app to install.'],
      ['How do I get 3 stars?', 'Follow everything on the guest’s card. Dough, sauce, cheese, toppings, baking and slicing all count, and toppings and baking count the most. You can replay a level for more stars.'],
      ['What is the daily special order?', 'A new challenge every day. You see the recipe first, then make the pizza from memory. Getting it right and being quick both add points.'],
      ['Do I need an account, and can I go on from another device?', 'No account is needed to play every level. To go on from another device, or to join the online rankings, log in with your email in Settings: your levels, coins and outfits are then saved with the account.'],
      ['Who makes Pond Oven?', 'Nat and Joe of AspireHaus, an indie game studio in Thailand. The game is in Thai, with English beside most of the text.'],
    ],
    studio: 'More games from AspireHaus', privacy: 'Privacy',
  },
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const stepArt = ['ui/ing-0', 'toppings-2', 'cheese-bowl', 'toppings-3', 'peel', 'ui/ico-slice']
const toppingArt = key => `${TOPPINGS[key].sprite}.webp`
const img = (file, w, h, alt = '', extra = ' loading="lazy"') => `<img src="/assets/img/${file}" width="${w}" height="${h}" alt="${esc(alt)}"${extra}>`
const recipes = Object.values(RECIPES)

function schema(lang) {
  const c = COPY[lang], here = SITE + PATH[lang]
  return { '@context': 'https://schema.org', '@graph': [
    { '@type': 'FAQPage', '@id': `${here}#page`, url: here, name: c.title, description: c.description, inLanguage: lang, about: { '@id': `${SITE}/#game` },
      primaryImageOfPage: `${SITE}/assets/meta/og-1200x630.jpg`, isPartOf: { '@type': 'WebSite', '@id': `${SITE}/#website`, name: 'Pond Oven', url: `${SITE}/` },
      mainEntity: c.questions.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    { '@type': 'VideoGame', '@id': `${SITE}/#game`, name: 'Pond Oven', url: `${SITE}/`, description: c.lead, image: `${SITE}/assets/meta/og-1200x630.jpg`,
      genre: ['Cooking', 'Casual'], gamePlatform: 'Web browser', playMode: 'SinglePlayer', inLanguage: LANGS, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      creator: { '@type': 'Organization', '@id': 'https://aspire-haus.com/#organization', name: 'AspireHaus', url: 'https://aspire-haus.com/' } },
    { '@type': 'BreadcrumbList', itemListElement: [['Pond Oven', `${SITE}/`], [c.h1, here]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) },
  ] }
}

function page(lang) {
  const c = COPY[lang], other = lang === 'th' ? 'en' : 'th', here = SITE + PATH[lang]
  const needs = r => Object.entries(r.need).map(([k, n]) => `<li>${img(toppingArt(k), 30, 30)}${esc(TOPPINGS[k][lang])} ${n}</li>`).join('')
  const levels = p => BOOKS.flatMap(b => b.levels).filter(l => l.page === p)
  return `<!doctype html>
<!-- Made by deploy/pages.mjs from the game's own data. -->
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(c.title)}</title>
<meta name="description" content="${esc(c.description)}">
<meta name="theme-color" content="#D18B72">
<link rel="canonical" href="${here}">
${LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${SITE + PATH[l]}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${SITE + PATH.th}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Pond Oven">
<meta property="og:title" content="${esc(c.title)}">
<meta property="og:description" content="${esc(c.description)}">
<meta property="og:url" content="${here}">
<meta property="og:locale" content="${lang === 'th' ? 'th_TH' : 'en_US'}">
<meta property="og:image" content="${SITE}/assets/meta/og-1200x630.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico?v=${V}" sizes="any">
<link rel="apple-touch-icon" href="/assets/meta/icon-180.png">
<link rel="preload" href="/assets/img/guide/logo.webp" as="image" fetchpriority="high">
<link rel="preload" href="/assets/fonts/KabKabRounded-Regular.woff2?v=${V}" as="font" type="font/woff2" crossorigin>
<script type="application/ld+json">${JSON.stringify(schema(lang)).replace(/</g, '\\u003c')}</script>
<style>
@font-face{font-family:Pond;src:url(/assets/fonts/KabKabRounded-Regular.woff2?v=${V}) format("woff2");font-weight:400;font-display:swap}
@font-face{font-family:Pond;src:url(/assets/fonts/KabKabRounded-Bold.woff2?v=${V}) format("woff2");font-weight:700;font-display:swap}
*{box-sizing:border-box;margin:0}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{background:#7d4a2c url(/assets/img/guide/wood.webp) center top/min(1100px,220vw) auto;color:#4a2212;font:400 1.125rem/1.7 Pond,sans-serif}
img{display:block;max-width:100%;height:auto}
ul,ol{list-style:none;padding:0}
a{color:#1f5c4d}
:focus-visible{outline:3px solid #2a8c7a;outline-offset:3px;border-radius:8px}
.shop{position:relative;background:#d18b72 url(/assets/img/guide/shop.webp) center 62%/cover;padding:16px 16px 92px;text-align:center}
.bar{display:flex;justify-content:space-between;align-items:center;max-width:1040px;margin:auto}
.home{display:block;width:58px}
.tag{display:inline-grid;place-items:center;min-width:128px;min-height:46px;padding:0 20px 3px 34px;background:url(/assets/img/ui/tag-dark.webp) center/100% 100%;color:#4a2212;text-decoration:none;font-weight:700;font-size:1rem}
.logo{width:min(330px,62vw);margin:-18px auto 8px}
.btn{display:inline-grid;place-items:center;min-width:210px;min-height:76px;padding:4px 34px 8px;background:url(/assets/img/ui/sign-wood.webp) center/100% 100%;color:#fffaf0;font-weight:700;font-size:1.55rem;text-decoration:none;text-shadow:0 2px 0 #4a2212,0 0 3px #4a2212;filter:drop-shadow(0 3px 0 rgba(74,34,18,.4));transition:transform .15s}
.btn:hover{transform:translateY(-2px) rotate(-.6deg)}
main{position:relative;max-width:1040px;margin:-64px auto 0;padding:34px clamp(18px,5vw,64px) 56px;background:#fff3dc;border:3px solid #9b6d49;border-radius:26px;box-shadow:0 10px 0 rgba(74,34,18,.25)}
h1{font-size:clamp(1.8rem,5.4vw,2.7rem);line-height:1.35;text-align:center;text-wrap:balance}
.lead{max-width:36em;margin:10px auto 22px;text-align:center;font-size:1.2rem;text-wrap:pretty}
.go{text-align:center}
h2{width:fit-content;max-width:100%;min-height:74px;margin:58px auto 14px;padding:9px 74px 22px;background:url(/assets/img/ui/ribbon.webp) center/100% 100%;color:#fffaf0;font-size:clamp(1.15rem,4vw,1.5rem);line-height:1.4;text-align:center;text-shadow:0 1px 2px #6d1a12}
h3{font-size:1.25rem;line-height:1.4}
.note{text-align:center;margin-bottom:20px;text-wrap:balance}
.steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:22px 30px}
.steps li{display:grid;grid-template-columns:72px 1fr;gap:14px;align-items:start}
.steps img{width:72px;height:72px;object-fit:contain}
.ducks{display:grid;grid-template-columns:repeat(3,1fr);gap:30px 18px;text-align:center}
.ducks img{height:190px;width:auto;margin:0 auto 8px}
.ducks p{font-size:1rem;line-height:1.5}
.guests{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:16px;text-align:center;line-height:1.4}
.guests img{border-radius:18px;margin-bottom:6px}
.guests small{font-size:.9rem}
h3.sub{text-align:center;margin:36px 0 14px}
.recipes{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:0 34px}
.recipes>li{padding:14px 0;border-bottom:2px dashed #dcb98f}
.recipes ul{display:flex;flex-wrap:wrap;gap:2px 14px;font-size:1rem}
.recipes ul li{display:flex;align-items:center;gap:5px}
.recipes ul img{width:26px;height:26px;object-fit:contain}
.levels{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:24px}
.levels ol{margin-top:6px}
.levels ol li{display:flex;gap:10px;line-height:1.5;padding:3px 0}
.levels b{flex:none;min-width:1.5em;color:#a5452f;text-align:right}
.faq{max-width:44em;margin:auto}
.faq h3{margin-top:22px}
.end{margin-top:48px;text-align:center}
footer{padding:26px 18px 34px;text-align:center}
footer a{display:inline-block;padding:8px 14px;color:#fff3dc}
@media (max-width:640px){.ducks{grid-template-columns:1fr 1fr}.ducks img{height:150px}h2{padding-inline:52px}main{border-radius:20px;margin-inline:8px}}
@media (max-width:360px){h2{padding-inline:44px;font-size:1rem}}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}.btn{transition:none}}
</style>
</head>
<body>
<header class="shop">
  <nav class="bar">
    <a class="home" href="/" aria-label="${esc(c.home)}">${img('ui/ui-home.webp', 176, 176, '', '')}</a>
    <a class="tag" href="${PATH[other]}" hreflang="${other}" lang="${other}">${c.other}</a>
  </nav>
  <a href="/">${img('guide/logo.webp', 660, 404, 'Pond Oven', ' class="logo" fetchpriority="high"')}</a>
</header>
<main>
  <h1>${esc(c.h1)}</h1>
  <p class="lead">${esc(c.lead)}</p>
  <p class="go"><a class="btn" href="/">${c.play}</a></p>

  <section id="how">
    <h2>${c.how}</h2>
    <ol class="steps">
${STEPS.map((s, i) => `      <li>${img(`${stepArt[i]}.webp`, 72, 72)}<div><h3>${i + 1}. ${esc(s[lang])}</h3><p>${esc(c.steps[i])}</p></div></li>`).join('\n')}
    </ol>
  </section>

  <section id="ducks">
    <h2>${c.ducks}</h2>
    <p class="note">${c.ducksIntro}</p>
    <ul class="ducks">
${Object.values(CUSTOMERS).map(d => `      <li>${img(`cust-${d.sprite}-happy.webp`, 520, 720, `${d[lang]}, ${d[lang === 'th' ? 'roleTh' : 'roleEn']}`)}<h3>${esc(d[lang])}</h3><p>${esc(d[lang === 'th' ? 'roleTh' : 'roleEn'])}</p><p>${c.likes} ${d.fav.map(r => esc(RECIPES[r][lang])).join(', ')}</p></li>`).join('\n')}
    </ul>
    <h3 class="sub">${c.guests}</h3>
    <ul class="guests">
${Object.entries(GUESTS).map(([id, d]) => `      <li>${img(`album/${id}.webp`, 384, 384)}${esc(d[lang])}<br><small>${esc(d[lang === 'th' ? 'roleTh' : 'roleEn'])}</small></li>`).join('\n')}
    </ul>
  </section>

  <section id="recipes">
    <h2>${c.recipes}</h2>
    <p class="note">${c.recipesIntro}</p>
    <ul class="recipes">
${recipes.map(r => `      <li><h3>${esc(r[lang])}</h3><ul>${needs(r)}</ul></li>`).join('\n')}
    </ul>
  </section>

  <section id="levels">
    <h2>${c.levels}</h2>
    <p class="note">${esc(c.levelsIntro)}</p>
${BOOKS.map(b => `    <h3 class="sub">${esc(c.book(b))}</h3>
    <div class="levels">
${PAGES.slice(pagesOf(b).from - 1, pagesOf(b).to).map(p => `      <div><h3>${c.page} ${p.page - pagesOf(b).from + 1}: ${esc(RECIPES[p.recipe][lang])}</h3><ol>${levels(p.page).map(l => `<li><b>${l.index}</b>${esc(l[lang])}</li>`).join('')}</ol></div>`).join('\n')}
    </div>`).join('\n')}
  </section>

  <section id="questions">
    <h2>${c.faq}</h2>
    <div class="faq">
${c.questions.map(([q, a]) => `      <h3>${esc(q)}</h3>\n      <p>${esc(a)}</p>`).join('\n')}
    </div>
  </section>
  <p class="end"><a class="btn" href="/">${c.play}</a></p>
</main>
<footer><a href="https://aspire-haus.com/${lang === 'th' ? 'th/' : ''}">${c.studio}</a><a href="/privacy">${c.privacy}</a></footer>
</body>
</html>
`
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url><loc>${SITE}/</loc></url>
${LANGS.map(l => `  <url><loc>${SITE + PATH[l]}</loc>${[...LANGS.map(o => [o, PATH[o]]), ['x-default', PATH.th]].map(([o, p]) => `<xhtml:link rel="alternate" hreflang="${o}" href="${SITE + p}"/>`).join('')}</url>`).join('\n')}
  <url><loc>${SITE}/privacy</loc></url>
</urlset>
`

const e = COPY.en, t = COPY.th
const llms = `# Pond Oven

> ${e.lead}

- [Play Pond Oven](${SITE}/): free, in the browser
- [Guide in English](${SITE}${PATH.en}): how to play, the duck guests and every recipe
- [คู่มือภาษาไทย](${SITE}${PATH.th}): วิธีเล่น ลูกค้าเป็ด และสูตรพิซซ่าทั้งหมด
- Tagline: ${TAGLINE_EN} / ${TAGLINE_TH}
- Made by [AspireHaus](https://aspire-haus.com/)

## Questions

${e.questions.map(([q, a]) => `### ${q}\n\n${a}`).join('\n\n')}

## ${e.how}

${STEPS.map((s, i) => `${i + 1}. ${s.en}: ${e.steps[i]}`).join('\n')}

## ${e.ducks}

${Object.values(CUSTOMERS).map(d => `- ${d.en} (${d.th}), ${d.roleEn}. Likes ${d.fav.map(r => RECIPES[r].en).join(' and ')}.`).join('\n')}

## ${e.recipes}

${recipes.map(r => `- ${r.en} (${r.th}): ${Object.entries(r.need).map(([k, n]) => `${TOPPINGS[k].en} ${n}`).join(', ')}`).join('\n')}

## ภาษาไทย

${t.lead}

${t.questions.map(([q, a]) => `- ${q} ${a}`).join('\n')}
`

mkdirSync(`${DIST}/en`, { recursive: true })
for (const [file, text] of [['guide.html', page('th')], ['en/guide.html', page('en')], ['sitemap.xml', sitemap], ['llms.txt', llms]]) {
  if (/undefined|NaN|\[object/.test(text)) throw new Error(`${file}: something from the game's data is missing`)
  writeFileSync(`${DIST}/${file}`, text)
}
// Every picture the guide names must be in the build.
for (const [, file] of page('th').matchAll(/(?:src="|url\()\/([^"?)]+)/g)) readFileSync(`${DIST}/${file}`)
console.log('guide (th, en), sitemap.xml, llms.txt')
