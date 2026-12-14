// r29: friendship with the guests. save.met[id] already counts servings; hearts, letters and small coin gifts grow from it.
// The pure part (heartsFor, nextAt, giftFor, letter ...) has no state. createFriends(ctx) is the guest card on the customers page.
import { CUSTOMERS, GUESTS, RECIPES } from "./content.js?v=20261214r33";

export const HEART_AT = [1, 4, 10, 20, 35];      // servings for heart 1 … 5
const GIFTS = [0, 0, 10, 15, 25, 40];             // coins for heart 0 … 5 (hearts 2 to 5 carry a gift)
export const heartsFor = (n) => HEART_AT.filter((t) => (n | 0) >= t).length;
/** servings needed for the next heart, 0 when all five are earned */
export const nextAt = (n) => HEART_AT.find((t) => (n | 0) < t) || 0;
export const giftFor = (h) => GIFTS[h] || 0;
export const giftKey = (id, h) => `friend-${id}-${h}`;
/** a friend is anyone who is served at the counter: the six regulars and the twelve special guests */
export const isFriend = (id) => !!(CUSTOMERS[id] || GUESTS[id]);

// Regulars write in their own voice (see the voice lines in content.js): Uncle Na is warm and says จ้า, Granny Sali says หลานจ๋า, Sir Klah says ข้า and เจ้า,
// Princess Mali says ค่ะ, Wizard Foo says ฮึ ฮึ, Captain Hoi says ฮอย. One letter for each heart.
const LETTERS = {
  na: [
    ["เชฟจ๋า วันนี้ลุงได้กินพิซซ่าฝีมือเชฟเป็นครั้งแรกจ้า หอมจนลุงอยากเล่าให้ทั้งทุ่งนาฟังเลย", "Chef, today I had your pizza for the first time. It smelled so good I want to tell the whole field."],
    ["ลุงแวะมาหลายหนแล้วนะจ้า ข้าวโพดที่ลุงปลูกหวานขึ้นทุกฤดู เข้ากับพิซซ่าของเชฟดีจริง ๆ", "I have come by a few times now. My corn gets sweeter each season, and it suits your pizza."],
    ["สิบครั้งแล้วนะจ้า! ฝีมือเชฟเหมือนดินดีในนาของลุง ค่อย ๆ งอกงามขึ้นทุกวัน ลุงภูมิใจด้วยจริง ๆ", "Ten visits! Your skill grows like good soil in my field. I am proud of you."],
    ["ยี่สิบครั้งแล้วจ้า ใคร ๆ ในทุ่งก็รู้จักร้านของเชฟหมดแล้ว ลุงเล่าให้ฟังทุกเช้าตอนไปดูนา", "Twenty visits. Everyone in the field knows your shop now. I tell them every morning."],
    ["ลุงนั่งโต๊ะนี้มาสามสิบห้าครั้งแล้วจ้า ได้เป็นเพื่อนกับเชฟคือผลผลิตที่ดีที่สุดของลุงเลย ขอบใจมากนะ", "Thirty-five visits. Your friendship is the best harvest I have had. Thank you."],
  ],
  sali: [
    ["หลานจ๋า ยายได้ชิมพิซซ่าของหลานแล้วนะจ๊ะ กลิ่นแป้งอบหอมเหมือนครัวสมัยยายยังเด็กเลย", "Dear, I tried your pizza. The baking smells like the kitchen of my childhood."],
    ["ยายแวะมาอีกแล้วจ้ะ ขอบกรอบกำลังดี หลานตั้งใจดีจริง ๆ ยายเห็นนะจ๊ะ", "Back again. The crust is just right. I can see how much care you put in."],
    ["ยายมีเรื่องขนมเก่า ๆ เล่าได้ไม่รู้จบ แต่ที่ชอบที่สุดคือนั่งรอพิซซ่าร้อน ๆ ของหลานจ้ะ", "I have endless old baking stories, but my favourite is waiting for your hot pizza."],
    ["ยี่สิบครั้งแล้วนะจ๊ะ ยายจำกลิ่นพิซซ่าของหลานได้ตั้งแต่หน้าประตู ไม่ต้องมองก็รู้ว่าของหลาน", "Twenty visits. I know your pizza by its smell from the door."],
    ["ยายอายุมากแล้ว แต่เรื่องดี ๆ ยายจำได้เสมอ ร้านของหลานคือหนึ่งในนั้นจ้ะ ขอบใจที่เป็นเพื่อนกับยายนะ", "I am old, but I remember the good things, and your shop is one of them. Thank you for being my friend."],
  ],
  klah: [
    ["เจ้าเชฟ! ข้าได้กินพิซซ่าของเจ้าแล้ว นับแต่นี้ข้าขอเป็นผู้พิทักษ์ครัวของเจ้า", "Chef! I have tasted your pizza. From today I guard your kitchen."],
    ["ข้ากลับมาตามสัญญาอัศวิน! พิซซ่าของเจ้ามีพลังกว่าอาหารในค่ายเสียอีก", "I return, as a knight promised! Your pizza beats camp rations."],
    ["ข้าลาดตระเวนมาทั้งวัน แต่ใจข้านึกถึงร้านของเจ้าตลอด ขอบใจที่เตาอุ่นรอข้าเสมอ", "I patrolled all day, yet my mind was on your shop. Thank you for keeping the oven warm for me."],
    ["ข้าสาบานต่อดาบของข้า ว่าตราบที่ข้ายังยืนอยู่ ไม่มีใครมาทำให้ร้านนี้เสียชื่อได้", "I swear on my sword that while I stand, no one will bring your shop to shame."],
    ["เจ้าเป็นสหายของข้าแล้ว ข้อนี้ไม่มีวันเปลี่ยน ทุกครั้งที่ข้าถือโล่ ข้าจะนึกถึงเตาอุ่น ๆ ของเจ้า", "You are my companion now, and that will not change. Whenever I hold my shield, I will think of your warm oven."],
  ],
  mali: [
    ["สวัสดีค่ะเชฟ หนูชอบพิซซ่าของเชฟมากเลยค่ะ หนูจะแบ่งให้เพื่อน ๆ ที่วังด้วยนะคะ", "Hello, Chef! I love your pizza. I will share it with my friends at the palace."],
    ["หนูแวะมาอีกแล้วค่ะ ที่วังมีงานน้ำชา หนูอยากให้เพื่อน ๆ ได้ชิมพิซซ่าของเชฟด้วยจังเลย", "I am back! There is a tea party at the palace, and I wish my friends could taste your pizza."],
    ["หนูชอบนั่งดูเชฟตั้งใจทำพิซซ่าที่สุดเลยค่ะ ทุกถาดสวยเหมือนดอกไม้เลย", "I love watching you make each pizza. Every one is as pretty as a flower."],
    ["ยี่สิบครั้งแล้วนะคะ! หนูแอบเล่าให้ใคร ๆ ฟังว่าร้านนี้คือที่โปรดของหนูค่ะ", "Twenty visits! I secretly tell everyone this is my favourite place."],
    ["ขอบคุณที่เป็นเพื่อนกับหนูนะคะ ถึงหนูจะเป็นเจ้าหญิง แต่ที่ร้านนี้หนูรู้สึกเหมือนอยู่บ้านค่ะ", "Thank you for being my friend. I am a princess, but at your shop I feel at home."],
  ],
  foo: [
    ["ฮึ ฮึ… ข้าชิมพิซซ่าของเจ้าแล้ว ลูกแก้วบอกว่าข้าต้องกลับมาหาเชฟคนนี้อีกแน่", "Heh heh… I tasted your pizza. My crystal ball says I will be back."],
    ["ข้าทำนายไว้แล้วว่าจะได้มาอีก ฮึ ฮึ ดวงดาวบอกว่าเตาของเจ้ามีเวทที่ข้าไม่เคยเห็น", "I foresaw this visit, heh heh. The stars say your oven holds magic I have not seen."],
    ["ข้าอ่านลูกแก้วทุกคืน คืนนี้มันขึ้นรูปพิซซ่าถาดใหญ่ของเจ้า ข้าดีใจจนร่ายคาถาพลาดเลย ฮึ ฮึ", "Each night I read my crystal ball. Tonight it showed your big pizza, and I fumbled my spell for joy."],
    ["ยี่สิบครั้งแล้ว ฮึ ฮึ ข้าจะบอกความลับให้ คาถาที่ข้าเก่งที่สุดคือคาถาหิวพิซซ่าของเจ้านี่แหละ", "Twenty visits, heh heh. A secret: my best spell is being hungry for your pizza."],
    ["เจ้าเป็นเพื่อนคนสำคัญของข้าแล้ว เรื่องนี้ข้ายังไม่เคยทำนายไว้ด้วยซ้ำ ฮึ ฮึ ขอบใจนะเชฟ", "You are a dear friend. I did not even foresee that. Thank you, Chef."],
  ],
  hoi: [
    ["ฮอย! ลูกเรือคนใหม่ของข้า พิซซ่าถาดนี้อร่อยกว่าเสบียงบนเรือเป็นไหน ๆ!", "Ahoy, new crewmate! Much better than the food on my ship!"],
    ["ฮอย! ข้าเอาเรือเทียบท่ามาหาเจ้าอีกแล้ว ลมพัดมาทางร้านนี้ทุกที", "Ahoy! I moored my ship here again. The wind always blows toward your shop."],
    ["ฮอย! ข้าเล่าเรื่องพิซซ่าของเจ้าให้ลูกเรือทั้งลำฟัง พวกเขาอยากมาชิมกันใหญ่เลย", "Ahoy! I told my whole crew about your pizza, and they all want a taste."],
    ["ฮอย! ยี่สิบครั้งแล้ว! ข้าจะขีดร้านของเจ้าลงในแผนที่เดินเรือของข้าเลย", "Ahoy! Twenty visits! I am marking your shop on my sea chart."],
    ["ฮอย! เจ้าคือลูกเรือคนสำคัญของข้า ไม่ว่าลมจะพัดไปทางไหน ข้าจะแล่นกลับมาท่านี้เสมอ", "Ahoy! You are a dear crewmate. Wherever the wind goes, I will sail back to this harbour."],
  ],
};
// The special guests share five letters per heart, so that neighbours in the book never read the same one. {r} and {R} are the guest's favourite recipe.
const POOL = [
  [["ได้ชิมพิซซ่าฝีมือเชฟแล้วนะ อร่อยจนอยากแวะมาอีกเลย", "I tried your pizza, Chef. So good I want to come back."],
   ["วันนี้ได้รู้จักร้านนี้เป็นครั้งแรก ขอบคุณที่ต้อนรับอย่างอบอุ่นนะ", "My first time at your shop today. Thank you for the warm welcome."],
   ["กลิ่นพิซซ่าหอมมาก เชฟก็ใจดีด้วย ประทับใจจังเลย", "The pizza smelled lovely and you were so kind. I am charmed."],
   ["ชิม{r}แล้วถูกปากสุด ๆ ไว้จะแวะมาอีกนะ", "That {R} was just my taste. I will visit again!"],
   ["ขอบคุณสำหรับพิซซ่าถาดแรกนะ ยิ้มได้ทั้งวันเลย", "Thank you for my first pizza here. I smiled all day."]],
  [["แวะมาหลายครั้งแล้ว เริ่มรู้สึกว่าร้านนี้เป็นที่ประจำของเราแล้วล่ะ", "I have visited a few times now. This is starting to feel like my regular spot."],
   ["ชอบมองเชฟตั้งใจทำพิซซ่ามากเลย ดูแล้วอุ่นใจ", "I love watching you work so carefully. It feels cozy."],
   ["{r}ของเชฟอร่อยขึ้นทุกครั้งเลยนะ สังเกตได้จริง ๆ", "Your {R} gets better every time. I can really tell."],
   ["วันนี้อากาศดี เลยแวะมาทักทายเชฟก่อนกินพิซซ่า", "Lovely weather, so I stopped to say hello before my pizza."],
   ["เพื่อน ๆ ถามว่าไปกินที่ไหนมา ก็บอกว่าร้านของเชฟนี่แหละ", "My friends asked where I ate. I told them: Chef's shop."]],
  [["สิบครั้งแล้วนะ เวลาผ่านไปเร็วจริง ๆ ขอบคุณที่ใจดีกับเรามาตลอด", "Ten visits already! Time flies. Thank you for always being kind."],
   ["ถ้าวันไหนไม่ได้แวะมา คงคิดถึง{r}ของเชฟแน่ ๆ", "If I miss a day, I will surely miss your {R}."],
   ["เชฟจำเมนูโปรดของเราได้ด้วย ดีใจจังเลย", "You remember my favourite. That makes me so happy."],
   ["บอกใคร ๆ แล้วว่าร้านนี้ต้องลอง สิบครั้งแล้วที่ไม่เคยผิดหวังเลย", "I tell everyone to try this place. Ten visits and never let down."],
   ["มีเรื่องเล่าให้เชฟฟังเต็มไปหมด ไว้มานั่งคุยกันอีกนะ", "I have so many stories to tell you. Let us chat again soon."]],
  [["ยี่สิบครั้งแล้ว เชฟกลายเป็นเพื่อนที่ดีของเราไปแล้วนะ", "Twenty visits. You have become a good friend."],
   ["ที่นี่เหมือนมุมโปรดริมบึงที่อยากเก็บไว้คนเดียว แต่ก็อดบอกเพื่อน ๆ ไม่ได้", "Your shop is like a secret nook by the pond I cannot help telling friends about."],
   ["ไม่ว่าจะเหนื่อยแค่ไหน พอได้กิน{r}ที่นี่ก็หายเหนื่อยทุกที", "However tired I am, a {R} here always fixes it."],
   ["เชฟทำให้ทุกมื้อพิเศษขึ้นมาเลย ขอบคุณจริง ๆ นะ", "You make every meal feel special. Thank you, truly."],
   ["ยี่สิบครั้งแล้ว แต่ยังตื่นเต้นทุกครั้งที่เดินเข้าร้านเลย", "Twenty visits and I still get excited walking in."]],
  [["สามสิบห้าครั้ง! ขอบคุณที่เป็นเพื่อนกับเรามาตลอดนะ เชฟคือเพื่อนที่ดีที่สุดคนหนึ่งเลย", "Thirty-five visits! Thank you for being a friend. You are one of the best."],
   ["ร้านนี้ไม่ใช่แค่ร้านพิซซ่าแล้วนะ แต่เป็นบ้านหลังที่สองของเราไปแล้ว", "This is not just a pizza shop anymore. It is my second home."],
   ["ขอบคุณสำหรับ{r}และรอยยิ้มทุกครั้งที่ได้รับมา จะแวะมาอีกเสมอนะ", "Thank you for the {R} and every smile. I will always drop by."],
   ["ถ้ามีใครถามว่าที่ไหนอบอุ่นที่สุดในบึง จะตอบว่าที่นี่เลย", "If anyone asks where the warmest place by the pond is, I will say: here."],
   ["ขอบคุณที่ใจดีและตั้งใจกับทุกถาด เพื่อนคนนี้จะอยู่ข้างร้านของเชฟเสมอ", "Thank you for caring about every pizza. This friend will always be on your side."]],
];
/** the favourite recipes the data already has for this guest: [{ th, en }] */
export function favOf(id) {
  const d = CUSTOMERS[id] || GUESTS[id];
  return ((d && d.fav) || []).filter((r) => RECIPES[r]).map((r) => ({ th: RECIPES[r].th, en: RECIPES[r].en }));
}
/** the letter for heart h (1 … 5) of friend id → { th, en } or null */
export function letter(id, h) {
  if (!isFriend(id) || !(h >= 1 && h <= 5)) return null;
  if (LETTERS[id]) { const [th, en] = LETTERS[id][h - 1]; return { th, en }; }
  const ids = Object.keys(GUESTS), i = Math.max(0, ids.indexOf(id)), [th, en] = POOL[h - 1][(i + (h > 2 ? h - 1 : 0)) % 5], f = favOf(id)[0] || { th: "พิซซ่า", en: "pizza" };
  return { th: th.replace(/\{r\}/g, f.th), en: en.replace(/\{R\}/g, f.en) };
}

// ── drawn bits: a heart with a pencil outline and a soft highlight, an empty one stitched, a wrapped gift ──
const HEART = "M12 21.2C5.4 15.9 2.2 12.5 2.2 8.5c0-2.8 2.1-4.9 4.8-4.9 2 0 3.7 1.1 5 3 1.3-1.9 3-3 5-3 2.7 0 4.8 2.1 4.8 4.9 0 4-3.2 7.4-9.8 12.7z";
export const heartSvg = (on) => on
  ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART}" fill="#E4606D" stroke="#8A3A34" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 21.2C7 17 4.2 14 3.6 10.6c2.6 4.3 6.4 6.3 8.4 6.8z" fill="#C9444F" opacity=".55"/><path d="M5.6 7.3c.7-1.5 2.1-2 3.2-1.5" fill="none" stroke="#FFD9D3" stroke-width="1.7" stroke-linecap="round"/></svg>`
  : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART}" fill="#F3E3CB" stroke="#B49474" stroke-width="1.5" stroke-linejoin="round" stroke-dasharray="2.6 2"/></svg>`;
export const heartsRow = (n, big) => `<span class="fr-hs${big ? " big" : ""}" role="img" aria-label="หัวใจ ${n} จาก 5 ดวง · ${n} of 5 hearts">${[1, 2, 3, 4, 5].map((i) => heartSvg(i <= n)).join("")}</span>`;
export const giftSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="10.5" width="17" height="10" rx="2" fill="#E8A94E" stroke="#8A5230" stroke-width="1.6"/><rect x="2.5" y="7" width="19" height="4.6" rx="2" fill="#F2C265" stroke="#8A5230" stroke-width="1.6"/><path d="M12 7v13.5" stroke="#C0463F" stroke-width="2.6"/><path d="M12 7C9.8 3 6.2 3.6 7 5.9c.6 1.5 3.1.9 5 1.1zM12 7c2.2-4 5.8-3.4 5-1.1-.6 1.5-3.1.9-5 1.1z" fill="#E36A5E" stroke="#8A3A34" stroke-width="1.3" stroke-linejoin="round"/></svg>`;

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/**
 * The guest card. ctx: { G, $, show, animIn, save() , persist, track, audio, setCoins, reduced, UI, custDef, IMG,
 *   makeDuck, drawDuckBox, greet, play, talk, lookAt, loadLazy, loadPoses, loadGuests, POSES, refresh() }
 */
export function createFriends(ctx) {
  const { $ } = ctx;
  let cur = null, duck = null, from = null, token = 0;
  const seenMap = () => { const s = ctx.save(); if (!s.rewardSeen || typeof s.rewardSeen !== "object") s.rewardSeen = {}; return s.rewardSeen; };
  const metOf = (id) => (ctx.save().met && ctx.save().met[id]) | 0;
  const unclaimed = (id) => { const n = heartsFor(metOf(id)), seen = seenMap(); let c = 0; for (let h = 2; h <= n; h++) if (giftFor(h) && !seen[giftKey(id, h)]) c++; return c; };
  const left = (n) => nextAt(n) - n;
  const nextLine = (id) => { const n = metOf(id), h = heartsFor(n); if (h >= 5) return `<span class="fr-nx">หัวใจเต็มแล้ว<small>All five hearts</small></span>`; const k = left(n);
    return `<span class="fr-nx">เสิร์ฟอีก ${k} ครั้ง ได้หัวใจดวงที่ ${h + 1}<small>${k} more for heart ${h + 1}</small></span>`; };
  /** the hearts, the way to the next heart and the gift mark that go inside a card of the book */
  const cardBits = (id) => { const n = metOf(id), g = unclaimed(id);
    return `${heartsRow(heartsFor(n))}${nextLine(id)}${g ? `<span class="fr-gift" role="img" aria-label="มีของขวัญรอรับ · A gift is waiting">${giftSvg}</span>` : ""}`; };

  function render() {
    if (!cur) return;
    const id = cur, d = ctx.custDef(id), n = metOf(id), h = heartsFor(n), seen = seenMap(), favs = favOf(id), card = $("#friend .fr-card");
    $("#fr-name").innerHTML = `${esc(d.th)}<small>${esc(d.en)}</small>`;
    $("#fr-role").innerHTML = `${esc(d.roleTh)} · ${esc(d.roleEn)}`;
    $("#fr-hearts").innerHTML = heartsRow(h, true);
    $("#fr-count").innerHTML = `เสิร์ฟแล้ว ${n} ครั้ง<small>Served ${n} time${n === 1 ? "" : "s"}</small>`;
    $("#fr-fav").innerHTML = favs.length ? `<b>ชอบ</b> ${favs.map((f) => esc(f.th)).join(" · ")}<small>Likes ${favs.map((f) => esc(f.en)).join(" · ")}</small>` : "";
    $("#fr-fav").classList.toggle("hide", !favs.length);
    let html = "";
    for (let i = 1; i <= h; i++) { const L = letter(id, i), g = giftFor(i), got = !!seen[giftKey(id, i)];
      html += `<article class="fr-let" id="fr-let-${i}" tabindex="-1"><div class="fr-lh">${heartSvg(true)}<b>หัวใจดวงที่ ${i}</b><small>Heart ${i}</small></div><p lang="th">${esc(L.th)}</p><p class="en" lang="en">${esc(L.en)}</p>`
        + (g ? (got ? `<span class="fr-got"><img src="${ctx.UI("ui-coin")}" alt="">รับของขวัญแล้ว +${g}<small>Gift claimed</small></span>`
          : `<button type="button" class="btn jade fr-claim" data-h="${i}"><img src="${ctx.UI("ui-coin")}" alt="">รับของขวัญ ${g} เหรียญ<small>Claim ${g} coins</small></button>`) : "") + `</article>`; }
    if (h < 5) { const g = giftFor(h + 1), k = left(n);
      html += `<div class="fr-seal"><img src="${ctx.UI("lock-envelope")}" alt=""><span><b>จดหมายฉบับต่อไปยังปิดผนึกอยู่</b>เสิร์ฟอีก ${k} ครั้งจะเปิดได้${g ? ` · มีของขวัญ ${g} เหรียญ` : ""}<small>The next letter is sealed. Serve ${k} more${g ? `, with a gift of ${g} coins` : ""}.</small></span></div>`; }
    $("#fr-letters").innerHTML = html;
    $("#fr-letters").querySelectorAll(".fr-claim").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); claim(id, +b.dataset.h); }));
    card.classList.toggle("none", !h);
  }
  function claim(id, h) {
    const seen = seenMap(), g = giftFor(h), key = giftKey(id, h);
    if (!g || heartsFor(metOf(id)) < h || seen[key]) return false; // once only, and only for a heart that is earned
    seen[key] = true; ctx.save().coins += g; ctx.persist(); ctx.track("coins_earned", { n: g, src: "friend_gift" });
    ctx.setCoins(true); ctx.audio.coin(0); setTimeout(() => ctx.audio.coin(1), 90);
    render(); ctx.refresh(); const el = $("#fr-let-" + h); if (el) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: "nearest" }); } return true;
  }
  async function open(id, el) {
    const d = ctx.custDef(id); if (!d) return; cur = id; from = el || null; const my = ++token;
    render(); const card = $("#friend .fr-card"); ctx.show("#friend"); ctx.animIn(card); $("#fr-letters").scrollTop = 0; $("#fr-x").focus({ preventScroll: true });
    duck = ctx.makeDuck({ sprite: d.sprite }, 0, 0, 1); duck.mood = "happy"; duck.live = false; const cv = $("#fr-duck canvas"); if (cv) cv.getContext("2d").clearRect(0, 0, cv.width, cv.height);
    try { if (d.guest) await ctx.loadGuests([{ guest: true, cust: id }]); else await ctx.loadLazy(["happy", "neutral", "meh"].map((m) => `${d.sprite}-${m}`)); ctx.loadPoses(d.sprite); } catch (e) { /* the still frame is enough */ }
    if (my !== token || cur !== id) return; duck.live = true; duck.entrance = 1; setTimeout(() => { if (my === token && cur === id && duck) ctx.greet(duck); }, 250); draw();
  }
  function close() {
    if (!cur) return; const id = cur; cur = null; duck = null; token++; ctx.show("#friend", false);
    const b = document.querySelector(`#al-list .al-card[data-id="${id}"]`); if (b && b.focus) b.focus({ preventScroll: true }); else if (from && from.focus) from.focus({ preventScroll: true }); from = null;
  }
  function react() {
    if (!duck || !duck.live) return; const d = ctx.custDef(cur); ctx.play(duck.actor, Math.random() < 0.5 ? "cheer" : "wave"); ctx.talk(duck.actor, 1); ctx.audio.quack(d.pitch || 1, true);
    if (!ctx.reduced()) { duck.hop = 0.45; duck.sqv += 1.1; }
    const box = $("#fr-duck"), p = document.createElement("i"); p.className = "fr-pop"; p.innerHTML = heartSvg(true); p.style.left = 30 + Math.random() * 40 + "%"; box.appendChild(p); setTimeout(() => p.remove(), 1100);
  }
  function draw() { if (cur && duck && duck.live) ctx.drawDuckBox("#fr-duck", duck); }
  function update(dt) { if (!cur || !duck || !duck.live) return; ctx.updateDuck(duck, dt); if (!ctx.reduced() && Math.random() < dt * 0.12) { ctx.lookAt(duck.actor, Math.random() * 1.6 - 0.8, Math.random() * 0.6 - 0.2, 1.4); } draw(); }
  function wire() {
    const m = $("#friend"); if (!m) return;
    $("#fr-x").addEventListener("click", (e) => { e.stopPropagation(); ctx.audio.tap(); close(); });
    m.addEventListener("pointerdown", (e) => { if (e.target === m) close(); });
    $("#fr-duck").addEventListener("click", (e) => { e.stopPropagation(); react(); });
    document.addEventListener("keydown", (e) => {
      if (!cur) return;
      if (e.key === "Escape" || e.key === "Esc") { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (e.key === "Tab") { const f = [...m.querySelectorAll("button, [tabindex='0']")].filter((x) => !x.disabled && x.offsetParent !== null); if (!f.length) return; const i = f.indexOf(document.activeElement); e.preventDefault(); f[e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i + 1) % f.length].focus(); }
    }, true);
  }
  return { cardBits, unclaimed, open, close, claim, render, update, draw, wire, isOpen: () => !!cur, current: () => cur };
}
