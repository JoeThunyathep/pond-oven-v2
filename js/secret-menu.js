// r11 · AI Secret Menu — on-device prompt-to-order engine. No network, no model service, no API key.
// Transparent keyword/theme matching (Thai + English) + seeded fallback; output is always a valid playable order.
import { PondAI } from './pond-ai.js?v=20261214r34';
// ALL, THEMES and their toppings decide today's order for everybody (its prompt is a date, so it always takes the seeded fallback). Never add to them, or players with
// an older page get another order than the rest. What came later sits in MORE and is used only when the caller's pantry (ctx.available) holds those toppings.
const ALL = ['pepper','corn','tomato','mushroom','basil','olive','onion','chili','shrimp','pineapple'];
const NAMES = {pepper:'พริกหยวก',corn:'ข้าวโพด',tomato:'มะเขือเทศ',mushroom:'เห็ด',basil:'โหระพา',olive:'มะกอก',onion:'หอมแดง',chili:'พริก',shrimp:'กุ้ง',pineapple:'สับปะรด',
  ham:'แฮม',sausage:'ไส้กรอก',crab:'ปูอัด',squid:'ปลาหมึก',pumpkin:'ฟักทอง',lotus:'รากบัว',garlic:'กระเทียม',broccoli:'บรอกโคลี',morning:'ผักบุ้ง',mozza:'ชีสสด'};
export const BAKES = {soft:{th:'ขอบนุ่ม',target:.89},golden:{th:'เหลืองกรอบกำลังดี',target:.97},crisp:{th:'กรอบพิเศษ',target:1.04}};
// Each theme: trigger words, topping weights, default bake/slices, preferred customers, name parts, reason words.
const THEMES = [
  {id:'rain', add:'ข้างนอกฝนก็ตกพรำ ๆ', words:['ฝน','พรำ','rain','storm','cloud','ครึ้ม','หนาว','cold','winter'], tops:{mushroom:3,corn:2,onion:1,basil:1}, bake:'golden', slices:6, cust:['sali','na'], name:'วันฝนพรำ', tag:'ฝนตก', quote:'ฟังเสียงฝนแล้วอยากได้อะไรอุ่น ๆ'},
  {id:'heart', add:'ใจก็บางนิด ๆ ด้วย', words:['อกหัก','เศร้า','เหงา','ร้องไห้','เสียใจ','ผิดหวัง','sad','lonely','heartbreak','broken','cry','blue'], tops:{corn:3,mushroom:2,tomato:1}, bake:'golden', slices:6, cust:['sali','mali'], name:'กอดอุ่น', tag:'อกหัก', quote:'วันนี้ใจบางนิดนึง ขอพิซซ่ากอดใจหน่อย'},
  {id:'healthy', add:'ขอผักสดเยอะ ๆ', words:['เฮลตี้','เฮลธี้','สุขภาพ','คลีน','ผัก','ลดน้ำหนัก','ไดเอท','healthy','clean','vegan','veggie','green','salad','diet','light'], tops:{basil:3,tomato:3,pepper:2,olive:1}, bake:'soft', slices:6, cust:['na','klah'], name:'สวนผักริมบึง', tag:'สายเฮลตี้', quote:'อยากกินอร่อยแต่ยังเบาท้องนะ'},
  {id:'night', add:'ดึกแล้วด้วยนะ', words:['ดึก','กลางคืน','นอนไม่หลับ','night','midnight','late','sleep'], tops:{tomato:2,basil:2,mushroom:1}, bake:'soft', slices:4, cust:['foo','na'], name:'แสงจันทร์', tag:'กินดึก', quote:'ดึกแล้วแต่ท้องยังร้อง ขอเบา ๆ นะ'},
  {id:'spicy', add:'แซ่บจนปีกสั่นด้วย', words:['เผ็ด','ร้อนแรง','แซ่บ','พริก','spicy','hot','fire','chili','zesty'], tops:{chili:3,pepper:2,onion:2}, bake:'crisp', slices:8, cust:['hoi','klah'], name:'ไฟลุก', tag:'เผ็ดร้อน', quote:'เอาแบบแซ่บจนปีกสั่นเลย'},
  {id:'party', add:'เพื่อนมาเต็มบ้านเลย', words:['ปาร์ตี้','เพื่อน','ฉลอง','วันเกิด','สังสรรค์','party','friends','celebrate','birthday','fiesta'], tops:{shrimp:2,pepper:2,olive:2,corn:2}, bake:'golden', slices:8, cust:['hoi','mali'], name:'ปาร์ตี้ริมบึง', tag:'ปาร์ตี้', quote:'แก๊งเป็ดมากันเต็มบ้าน ขอถาดใหญ่ ๆ'},
  {id:'cheese', add:'ชีสยืดดึงไม่ขาดด้วย', words:['ชีส','เยิ้ม','ยืด','cheese','cheesy','melty','gooey'], tops:{mushroom:2,olive:1,corn:1}, bake:'golden', slices:6, cust:['mali','sali'], name:'ชีสเยิ้ม', tag:'ชีสเยิ้ม', quote:'ขอชีสยืด ๆ แบบดึงไม่ขาด', cheesy:true},
  {id:'sunday', add:'อุ่นเหมือนวันอาทิตย์', words:['อบอุ่น','อาทิตย์','ครอบครัว','บ้าน','แม่','ยาย','sunday','weekend','cozy','home','family','warm','comfort'], tops:{tomato:3,mushroom:2,basil:2}, bake:'golden', slices:6, cust:['sali','na'], name:'อบอุ่นใจ', tag:'อบอุ่นใจ', quote:'อยากได้รสบ้าน ๆ ที่กินแล้วยิ้มได้'},
  {id:'crispy', add:'ขอบกรอบกร๊อบ ๆ ด้วย', words:['กรอบ','กรุบ','crispy','crunchy','crisp','crust'], tops:{onion:3,pepper:2,corn:2}, bake:'crisp', slices:8, cust:['klah','hoi'], name:'กรอบกรุบ', tag:'กรอบพิเศษ', quote:'ขอขอบกรอบเสียงดังกร๊อบ ๆ'},
  {id:'sweet', add:'หวานสดใสนิดนึง', words:['หวาน','สับปะรด','ผลไม้','ทะเลร้อน','ทรอปิคอล','sweet','pineapple','fruit','tropical','summer','beach','sunny'], tops:{pineapple:3,corn:2,shrimp:1}, bake:'soft', slices:6, cust:['mali','hoi'], name:'หวานซัมเมอร์', tag:'หวานละมุน', quote:'วันนี้อยากได้รสหวานสดใส'},
  {id:'sea', add:'คิดถึงทะเลด้วย', words:['กุ้ง','ทะเล','ซีฟู้ด','กัปตัน','เรือ','shrimp','seafood','ocean','sea','fish'], tops:{shrimp:3,basil:2,olive:1}, bake:'golden', slices:6, cust:['hoi','na'], name:'ทะเลริมบึง', tag:'ซีฟู้ด', quote:'คิดถึงลมทะเลจัง ขอกุ้งเยอะ ๆ'},
  {id:'love', add:'มีนัดหวานใจด้วย', words:['รัก','แฟน','เดท','หัวใจ','คู่','love','date','valentine','crush','romantic'], tops:{tomato:3,basil:2,olive:1}, bake:'golden', slices:4, cust:['mali','klah'], name:'ใจเต้นตุ้บ', tag:'หัวใจ', quote:'วันนี้มีนัด ขอพิซซ่าสีแดงหวานใจ'},
  {id:'tired', add:'เหนื่อยมาทั้งวันเลย', words:['เหนื่อย','งาน','ประชุม','สอบ','เครียด','ง่วง','tired','work','exam','stress','busy','monday'], tops:{mushroom:2,olive:2,onion:1,corn:1}, bake:'golden', slices:4, cust:['foo','klah'], name:'ชาร์จพลัง', tag:'ชาร์จพลัง', quote:'เหนื่อยมาทั้งวัน ขอพลังเต็มถาด'},
  {id:'magic', add:'แบบลึกลับนิด ๆ', words:['เวทมนตร์','พ่อมด','แปลก','ลึกลับ','magic','wizard','mystery','secret','weird','surprise'], tops:{olive:2,mushroom:2,pineapple:1,basil:1}, bake:'golden', slices:6, cust:['foo','mali'], name:'มนตร์ลับ', tag:'ลึกลับ', quote:'ขอสูตรลับที่ไม่มีใครเคยกิน'},
];
const MORE = [
  {id:'pond', add:'หอมกลิ่นน้ำในบึงด้วย', words:['บัว','บึง','ผักบุ้ง','พายเรือ','lotus','pond','river','boat'], tops:{lotus:3,morning:2,shrimp:1}, bake:'golden', slices:6, cust:['na','mali'], name:'ริมบึงบัว', tag:'บึงบัว', quote:'เพิ่งพายเรือกลับมา ขอของจากในบึงหน่อย'},
  {id:'grill', add:'อยากได้กลิ่นควันด้วย', words:['ปิ้ง','ย่าง','แฮม','ไส้กรอก','ham','sausage','bacon','bbq','grill','meat'], tops:{sausage:3,ham:2,garlic:1}, bake:'crisp', slices:8, cust:['klah','hoi'], name:'ปิ้งย่าง', tag:'ปิ้งย่าง', quote:'ขอหอม ๆ เหมือนเพิ่งยกลงจากเตาย่าง'},
  {id:'catch', add:'ขอของทะเลเต็ม ๆ', words:['ปลาหมึก','ปูอัด','ปู','squid','crab','octopus'], tops:{squid:3,crab:2,garlic:1}, bake:'golden', slices:6, cust:['hoi','foo'], name:'ขุมทรัพย์ทะเล', tag:'ทะเล', quote:'ขอของทะเลเต็มแห ไม่เอาแค่ตัวเดียว'},
  {id:'golden', add:'หวานมันนิดนึง', words:['ฟักทอง','ฮาโลวีน','โคม','pumpkin','autumn','halloween','lantern'], tops:{pumpkin:3,mozza:2,basil:1}, bake:'soft', slices:6, cust:['sali','mali'], name:'โคมฟักทอง', tag:'หวานมัน', quote:'อยากได้รสหวานมันนุ่ม ๆ ใต้แสงโคม'},
  {id:'forest', add:'ขอต้นไม้จิ๋วด้วย', words:['บรอกโคลี','ป่า','ต้นไม้','broccoli','forest','tree'], tops:{broccoli:3,mushroom:2,mozza:1}, bake:'golden', slices:6, cust:['mali','klah'], name:'ป่าจิ๋ว', tag:'ป่าจิ๋ว', quote:'อยากเคี้ยวป่าจิ๋วทั้งป่าเลย'},
];
const SOFT = ['นุ่ม','ละมุน','soft','fluffy','tender'], CRISP = ['กรอบ','กรุบ','crisp','crispy','crunchy'];
const MIDS = ['กอด','ยิ้ม','ฟิน','หอม','อุ่น','ใจฟู','ปีกฟู','ละมุน'];
function hash(s) { let h = 2166136261; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
function rand(seed) { let n = seed >>> 0 || 1; return () => { n = (1664525 * n + 1013904223) >>> 0; return n / 4294967296; }; }
const clean = s => String(s ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
/** Turn any prompt into a valid playable order. ctx.available = topping ids with art; ctx.met = customers met. */
export function generateSecretOrder(prompt, ctx = {}) {
  const raw = clean(prompt), low = raw.toLowerCase(), available = (ctx.available || ALL).filter(t => NAMES[t]);
  const R = rand(hash(low || 'pond'));
  const hits = [...THEMES, ...MORE.filter(m => Object.keys(m.tops).every(t => available.includes(t)))].map(t => ({t, words:t.words.filter(w => low.includes(w))})).filter(h => h.words.length);
  hits.sort((a, b) => b.words.length - a.words.length || THEMES.indexOf(a.t) - THEMES.indexOf(b.t)); // (MORE is -1: a word that names a pond topping wins)
  const fallback = !hits.length, used = fallback ? [{t:THEMES[hash(low || 'x') % THEMES.length], words:[]}] : hits.slice(0, 2);
  const FEEL = ['heart','sunday','love','tired','cheese','healthy','crispy'], named = used.map(h => h.t).sort((a, b) => (FEEL.includes(b.id) ? 1 : 0) - (FEEL.includes(a.id) ? 1 : 0));
  // merge topping weights (primary theme counts double); tiny seeded jitter breaks ties per prompt
  const w = {};
  used.forEach((h, i) => Object.entries(h.t.tops).forEach(([k, v]) => { w[k] = (w[k] || 0) + v * (i ? 1 : 2); }));
  if (/ไม่เผ็ด|no spice|not spicy|mild/.test(low)) delete w.chili;
  Object.keys(w).forEach(k => { if (!available.includes(k)) delete w[k]; else w[k] += R() * .4; });
  let tops = Object.keys(w).sort((a, b) => w[b] - w[a]).slice(0, 3);
  while (tops.length < 3) { const k = available[Math.floor(R() * available.length)]; if (!tops.includes(k) && !(k === 'chili' && /ไม่เผ็ด|mild/.test(low))) tops.push(k); }
  const counts = [4, 3, 2], need = {}; tops.forEach((k, i) => need[k] = counts[i] + (fallback && i === 0 && R() < .5 ? 1 : 0));
  const main = used[0].t;
  let bake = main.bake;
  if (SOFT.some(x => low.includes(x))) bake = 'soft';
  if (CRISP.some(x => low.includes(x))) bake = 'crisp';
  const num = low.match(/(\d+)\s*(ชิ้น|slice|pcs|piece)/);
  let slices = num ? +num[1] : (used[1]?.t.slices > main.slices ? used[1].t.slices : main.slices);
  slices = [4, 6, 8].reduce((b, v) => Math.abs(v - slices) < Math.abs(b - slices) ? v : b, 6);
  const cheesy = used.some(h => h.t.cheesy);
  const met = ctx.met || ['na'];
  const cust = [...main.cust, ...(used[1]?.t.cust || [])].find(c => met.includes(c)) || met[Math.floor(R() * met.length)] || 'na';
  const mid = MIDS[Math.floor(R() * MIDS.length)];
  const name = fallback ? 'พิซซ่าปริศนา' + mid + (raw ? '·' + [...raw].slice(0, 8).join('') : 'ริมบึง') : used[1] ? 'พิซซ่า' + named[0].name + named[1].name : 'พิซซ่า' + mid + main.name;
  const said = raw ? '“' + [...raw].slice(0, 26).join('') + ([...raw].length > 26 ? '…' : '') + '”' : 'เมนูลับ';
  const quote = fallback ? 'โจทย์ ' + said + ' ก็อบได้ก๊าบ! ขอ' + tops.map(k => NAMES[k]).slice(0, 2).join('กับ') + ' ' + BAKES[bake].th + 'นะ'
    : main.quote + (used[1] ? ' ' + used[1].t.add : '') + 'ก๊าบ';
  const keys = used.flatMap(h => h.words.slice(0, 1)).map(x => '"' + x + '"');
  const reason = fallback ? 'ไม่พบคีย์เวิร์ดที่รู้จัก → สุ่มแบบมีเมล็ดจากตัวอักษรโจทย์ (สูตรเดิมทุกครั้ง) → ' + tops.map(k => NAMES[k]).join(' + ')
    : 'จับคีย์เวิร์ด ' + keys.join(' + ') + ' → เลือก' + tops.map(k => NAMES[k]).join(' + ') + ' + ' + BAKES[bake].th + ' ' + slices + ' ชิ้น';
  // flavor target = the vector of the recipe itself, so following the card scores well (same critic as every pizza)
  const synth = {sauceCov:1, cheeseCov:1, cheese2:cheesy ? .9 : 0, bake:BAKES[bake].target, toppings:Object.entries(need).flatMap(([type, n]) => Array.from({length:n}, () => ({type, x:0, y:0})))};
  const vector = PondAI.pizzaVector(synth);
  const constraints = [bake === 'crisp' ? 'crisp' : 'soft', 'even'];
  if (cheesy) constraints.push('cheesy');
  return {kind:'craving', secret:true, prompt:raw, themes:used.map(h => h.t.id), fallback, mood:'secret', moodName:main.tag,
    name, quote, cust, need, bake, bakeTh:BAKES[bake].th, bakeTarget:BAKES[bake].target, slices, cheesy, reason, vector,
    constraints, forbidden:/ไม่เผ็ด|mild|not spicy/.test(low) ? ['chili'] : [], want:need,
    text:quote, tag:'ออเดอร์พิเศษ'};
}
export const SECRET_CHIPS = ['เป็ดอกหักตอนฝนตก', 'สายเฮลตี้กินดึก', 'ปาร์ตี้ชีสเยิ้มเผ็ดร้อน', 'อบอุ่นใจวันอาทิตย์', 'Super Crispy Comfort'];
export const TOPPING_TH = NAMES;
