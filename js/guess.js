// "Guess the pizza": in some orders the guest says only a feeling and the player picks the pizza from three recipe cards. It can't be failed: the right pick pays
// a few coins once, a wrong one brings a clearer hint, and then the order is cooked like any other.
// The pure part (fits, pickGuess, hintText ...) knows only the level and its orders, never the save: a retry asks the same question. createGuess(ctx) is the order page.
import { RECIPES, TOPPINGS, CUSTOMERS, dayDef } from "./content.js?v=20261214r33";
import { firstLevelOf, pizzaTag } from "./recipebook.js?v=20261214r33";
import { rng } from "./util.js?v=20261214r33";

export const GUESS_FROM = 6, GUESS_COINS = 10;
export const guessKey = (def, i) => `${def.id}:${i}:g`; // in save.paid, next to the tray's own coins: paid once, and two devices keep the better one

// ── hints. `when` says which recipes the words are true for, read from the recipe's own toppings: has = all of these, any = at least one, only = nothing else,
// kinds = at least so many different toppings, festival = that festival's recipe, or = any of these toppings makes them true as well. It is as wide as the words can be understood, so that a wrong card is really wrong.
// {me} = how the guest says "I", {p} = the guest's closing word (see VOICE).
const H = (when, ...say) => ({ when, say });
export const HINTS = {
  margherita: { feel: H({ any: ["basil", "morning"] },
    ["{me}เดินผ่านแปลงสมุนไพรมา กลิ่นใบไม้หอม ๆ ยังติดใจอยู่เลย{p}", "I walked past the herb patch. I can still smell those leaves."],
    ["{me}คิดถึงครัวเก่าที่มีใบไม้หอม ๆ อยู่ริมหน้าต่างเลย{p}", "I miss an old kitchen with fragrant leaves by the window."]),
    clear: H({ has: ["tomato", "basil"] }, ["ขอมะเขือเทศแดง ๆ กับใบโหระพาหอม ๆ {p}", "Red tomato with fragrant basil."]) },
  sauce: { feel: H({ only: ["tomato"] }, ["วันนี้{me}เหนื่อยมาทั้งวัน ขออะไรเรียบง่าย หน้าเดียวก็พอเลย{p}", "It was a long day. Something simple, with just one topping."]),
    clear: H({ only: ["tomato"] }, ["ขอแค่ซอสกับมะเขือเทศพอ{p}", "Only sauce and tomato."]) },
  tomato: { feel: H({ has: ["tomato"] }, ["{me}คิดถึงสวนหลังบ้าน ตอนลูกแดง ๆ สุกเต็มต้นเลย{p}", "I miss the garden when the red fruit is ripe."]),
    clear: H({ only: ["tomato"] }, ["ขอมะเขือเทศสดล้วน ๆ เลย{p}", "Fresh tomato and nothing else."]) },
  cheesy: { feel: H({ only: ["tomato"], or: ["mozza"] }, ["{me}อยากได้อะไรยืด ๆ ดึงแล้วไม่ยอมขาดเลย{p}", "I want something stretchy that never lets go."]),
    clear: H({ only: ["tomato"] }, ["ขอชีสยืด ๆ กับมะเขือเทศเลย{p}", "Stretchy cheese with tomato."]) },
  basil: { feel: H({ any: ["basil", "morning"] }, ["ลมพัดกลิ่นใบไม้สดมา {me}เลยเดินตามมาถึงนี่เลย{p}", "The wind smelled of fresh leaves, so I followed it here."]),
    clear: H({ has: ["basil", "tomato"] }, ["ขอใบโหระพาเยอะ ๆ กับมะเขือเทศนิดหน่อย{p}", "Lots of basil and a little tomato."]) },
  pepper: { feel: H({ any: ["pepper", "onion", "corn", "lotus", "broccoli", "morning"] },
    ["{me}อยากเคี้ยวผักกรุบ ๆ ให้ดังไปถึงริมบึงเลย{p}", "I want a vegetable crunch you can hear across the pond."],
    ["วันนี้{me}อารมณ์ดี อยากได้ผักกรุบ ๆ ทุกคำเลย{p}", "I'm in a good mood. Crunchy vegetables in every bite!"]),
    clear: H({ has: ["pepper", "tomato"] }, ["ขอพริกหยวกกรุบ ๆ กับมะเขือเทศ{p}", "Crunchy bell pepper with tomato."]) },
  cornpep: { feel: H({ any: ["corn", "pineapple", "pumpkin"] },
    ["{me}เพิ่งเดินผ่านทุ่งสีทองตอนแดดเช้ามา ยังอุ่นใจอยู่เลย{p}", "I just crossed a golden field in the morning sun."],
    ["{me}อยากได้อะไรหวานกรุบ สดใสเหมือนแดดเช้าเลย{p}", "Something sweet and bright, like morning sun."]),
    clear: H({ has: ["corn", "pepper"] }, ["ขอข้าวโพดหวานกับพริกหยวก{p}", "Sweet corn with bell pepper."]) },
  royal: { feel: H({ kinds: 4 }, ["{me}เลือกไม่ถูกเลย อยากได้ทุกอย่างในถาดเดียวเลย{p}", "I can't choose. I want everything on one pizza."]),
    clear: H({ has: ["shrimp", "pineapple", "mushroom"] }, ["ขอกุ้ง สับปะรด เห็ด แล้วก็ผักให้ครบ{p}", "Shrimp, pineapple, mushroom and all the vegetables."]) },
  veggie: { feel: H({ kinds: 3 },
    ["{me}เพิ่งไปตลาดมา เห็นผักสามสีวางเรียงกัน อยากกินให้ครบเลย{p}", "I saw vegetables in three colours at the market. I want them all."],
    ["วันนี้{me}อยากกินทั้งสวนเลย ขอผักสามอย่างในถาดเดียว{p}", "I could eat the whole garden today: three vegetables on one pizza."]),
    clear: H({ has: ["corn", "pepper", "onion"] }, ["ขอข้าวโพด พริกหยวก แล้วก็หอมแดง{p}", "Corn, bell pepper and red onion."]) },
  knight: { feel: H({ has: ["mushroom"] },
    ["{me}เดินชายป่ามาทั้งวัน ยังติดใจกลิ่นดินหลังฝนอยู่เลย{p}", "I walked the forest edge all day. I still smell the earth after rain."],
    ["{me}หิวมาก อยากได้ถาดอิ่ม ๆ ที่หอมเหมือนอยู่กลางป่าเลย{p}", "I'm so hungry. A big pizza that smells like the forest!"]),
    clear: H({ has: ["mushroom", "corn"] }, ["ขอเห็ดกับข้าวโพดในถาดเดียวกัน{p}", "Mushroom and corn together."]) },
  mushroom: { feel: H({ has: ["mushroom"] },
    ["ฝนเพิ่งหยุด {me}คิดถึงกลิ่นป่าชื้น ๆ ตอนเช้าเลย{p}", "The rain just stopped. I miss the smell of the damp forest."],
    ["{me}อยากถือตะกร้าไปเดินเก็บของในป่ากับเพื่อน ๆ เลย{p}", "I want to go into the forest with a basket and my friends."]),
    clear: H({ has: ["mushroom", "basil"] }, ["ขอเห็ดเยอะ ๆ โรยใบโหระพาด้วย{p}", "Lots of mushroom, with basil on top."]) },
  sweet: { feel: H({ any: ["pineapple", "corn", "pumpkin"] },
    ["{me}อยากกินขนมหวาน แต่ก็อยากกินพิซซ่าด้วย{p}", "I want dessert, but I want pizza too."],
    ["วันนี้{me}อยากได้อะไรหวานฉ่ำเหมือนวันหยุดเลย{p}", "Something sweet and juicy, like a holiday."]),
    clear: H({ has: ["pineapple", "corn"] }, ["ขอสับปะรดหวาน ๆ กับข้าวโพด{p}", "Sweet pineapple with corn."]) },
  corn: { feel: H({ any: ["corn", "pineapple", "pumpkin"] },
    ["{me}อยากได้เม็ดหวาน ๆ เคี้ยวแล้วแตกดังเป๊าะเลย{p}", "I want little sweet beads that pop when I bite."],
    ["เมื่อคืน{me}ฝันเห็นยุ้งที่เต็มไปด้วยเม็ดสีทองเลย{p}", "Last night I dreamed of a barn full of golden beads."]),
    clear: H({ has: ["corn", "onion"] }, ["ขอข้าวโพดเยอะ ๆ มีหอมแดงด้วย{p}", "Lots of corn, and some red onion."]) },
  wizard: { feel: H({ has: ["chili"] },
    ["ลมหนาวจนขนฟูหมดแล้ว {me}อยากได้อะไรร้อนแรงเลย{p}", "The cold wind puffed up my feathers. I need something fiery."],
    ["วันนี้{me}อยากพ่นไฟได้เหมือนมังกรเลย{p}", "Today I want to breathe fire like a dragon."]),
    clear: H({ has: ["chili", "olive"] }, ["ขอพริกเผ็ด ๆ กับมะกอกดำ{p}", "Hot chili with black olives."]) },
  olive: { feel: H({ has: ["olive"] },
    ["{me}อยากได้อะไรดำ ๆ เหมือนคืนไร้ดาวเลย{p}", "I want something as dark as a night without stars."],
    ["เมื่อคืน{me}ฝันเห็นวงแหวนสีดำลอยอยู่เต็มถาดเลย{p}", "Last night I dreamed of little black rings all over a pizza."]),
    clear: H({ has: ["olive", "mushroom"] }, ["ขอมะกอกดำกับเห็ด{p}", "Black olives with mushroom."]) },
  shrimppine: { feel: H({ any: ["shrimp", "pineapple", "squid", "crab"] },
    ["{me}ฝันว่าได้พักร้อนบนเกาะ มีทั้งทะเลและผลไม้ฉ่ำ ๆ เลย{p}", "I dreamed of an island holiday: the sea and juicy fruit."],
    ["{me}อยากใส่หมวกฟาง นอนฟังเสียงคลื่นทั้งวันเลย{p}", "I want a straw hat and the sound of waves all day."]),
    clear: H({ has: ["shrimp", "pineapple"] }, ["ขอกุ้งกับสับปะรด{p}", "Shrimp with pineapple."]) },
  seafood: { feel: H({ any: ["shrimp", "squid", "crab"] },
    ["วันนี้{me}คิดถึงทะเลจังเลย{p}", "I miss the sea today."],
    ["{me}ได้ยินเสียงคลื่นในเปลือกหอย แล้วก็หิวขึ้นมาเลย{p}", "I heard the waves in a shell, and it made me hungry."]),
    clear: H({ has: ["shrimp", "olive"] }, ["ขอกุ้งตัวโต ๆ กับมะกอกดำ{p}", "Big shrimp with black olives."]) },
  shrimpbasil: { feel: H({ any: ["shrimp", "basil", "squid", "crab", "morning"] },
    ["{me}อยากได้ลมทะเลที่มีกลิ่นใบไม้หอม ๆ ปนมาด้วย{p}", "I want a sea breeze with the scent of fresh leaves in it."],
    ["{me}คิดถึงครัวริมหาด มีของทะเลกับสมุนไพรสด ๆ เลย{p}", "I miss a beach kitchen with seafood and fresh herbs."]),
    clear: H({ has: ["shrimp", "basil", "chili"] }, ["ขอกุ้งกับใบโหระพา เผ็ดนิด ๆ ด้วย{p}", "Shrimp and basil, a little spicy."]) },
  // book 2
  hawaii: { feel: H({ any: ["ham", "sausage", "pineapple", "corn", "pumpkin"] },
    ["{me}อยากได้เค็มกับหวานในคำเดียวกันเลย{p}", "I want salty and sweet in the same bite."],
    ["{me}อยากกินมื้อเช้าริมหาด มีผลไม้ฉ่ำ ๆ ด้วย{p}", "Breakfast on the beach, with juicy fruit, please."]),
    clear: H({ has: ["ham", "pineapple"] }, ["ขอแฮมกับสับปะรด{p}", "Ham with pineapple."]) },
  sausage: { feel: H({ any: ["sausage", "ham", "corn", "squid", "shrimp"] },
    ["{me}ยังติดใจกลิ่นย่างหอม ๆ จากงานวัดเมื่อคืนอยู่เลย{p}", "I can still smell the grill at last night's fair."],
    ["{me}คิดถึงร้านปิ้งย่างหน้าโรงเรียนตอนเด็ก ๆ เลย{p}", "I miss the little grill cart by my old school."]),
    clear: H({ has: ["sausage", "corn"] }, ["ขอไส้กรอกหอม ๆ กับข้าวโพด{p}", "Smoky sausage with corn."]) },
  morning: { feel: H({ any: ["morning", "garlic", "chili", "broccoli"] },
    ["{me}อยากได้ยินเสียงกระทะไฟลุกดังฟู่ หอมไปทั้งซอยเลย{p}", "I want to hear a hot wok roar and smell it down the lane."],
    ["วันนี้{me}อยากกินผัดผักรสจัดจากร้านข้างทางเลย{p}", "I'm craving bold stir-fried greens from a street stall."]),
    clear: H({ has: ["morning", "garlic"] }, ["ขอผักบุ้งกับกระเทียม{p}", "Morning glory with garlic."]) },
  lotus: { feel: H({ any: ["lotus", "olive", "onion", "squid", "pepper", "morning"] },
    ["{me}อยากเคี้ยวอะไรกรุบ ๆ ที่มีรูเหมือนล้อเกวียนเลย{p}", "Something crunchy, with holes like a little wheel."],
    ["เมื่อเช้า{me}พายเรือผ่านดอกไม้สีชมพูบานเต็มน้ำเลย{p}", "This morning I rowed past pink flowers all over the water."]),
    clear: H({ has: ["lotus", "mushroom"] }, ["ขอรากบัวกับเห็ด{p}", "Lotus root with mushroom."]) },
  pond: { feel: H({ any: ["lotus", "morning", "shrimp", "squid", "crab"] },
    ["{me}นั่งแช่ขาในน้ำทั้งวัน อยากกินทุกอย่างที่อยู่ในน้ำเลย{p}", "I sat with my feet in the water all day. I want all that lives in it."],
    ["{me}หลับตาแล้วเห็นใบไม้กลม ๆ ลอยน้ำ มีกบนั่งอยู่ด้วย{p}", "I close my eyes and see round leaves on the water, and a frog."]),
    clear: H({ has: ["lotus", "morning", "shrimp"] }, ["ขอรากบัวกับผักบุ้ง มีกุ้งด้วย{p}", "Lotus root and morning glory, with shrimp."]) },
  catch: { feel: H({ any: ["squid", "crab", "shrimp"] },
    ["{me}ฝันว่าดำน้ำไปเจอเพื่อนที่มีหนวดเต็มไปหมดเลย{p}", "I dreamed I dived and met a friend with many arms."],
    ["วันนี้{me}อยากยกทะเลทั้งผืนมาไว้บนโต๊ะเลย{p}", "Today I want the whole sea on my table."]),
    clear: H({ has: ["squid", "crab"] }, ["ขอปลาหมึกกับปูอัด{p}", "Squid with crab stick."]) },
  broccoli: { feel: H({ any: ["broccoli", "mushroom", "morning", "basil", "pepper"] },
    ["{me}อยากกินป่าจิ๋ว เคี้ยวต้นไม้เล็ก ๆ ทีละต้นเลย{p}", "I want to eat a tiny forest, one little tree at a time."],
    ["{me}วิ่งรอบบึงมาสามรอบ อยากได้ของเขียว ๆ ให้มีแรงเลย{p}", "I ran three times around the pond. Something green to make me strong!"]),
    clear: H({ has: ["broccoli", "shrimp"] }, ["ขอบรอกโคลีกับกุ้ง{p}", "Broccoli with shrimp."]) },
  pumpkin: { feel: H({ any: ["pumpkin", "pineapple", "corn", "shrimp"] },
    ["{me}อยากได้อะไรหวานมัน สีเหมือนพระอาทิตย์ตกน้ำเลย{p}", "Something sweet and rich, the colour of a sunset on water."],
    ["คืนนี้{me}อยากจุดโคมยิ้มแฉ่ง แล้วกินอะไรนุ่ม ๆ อุ่น ๆ{p}", "Tonight I'll light a grinning lantern and eat something soft and warm."]),
    clear: H({ has: ["pumpkin", "basil"] }, ["ขอฟักทอง โรยใบโหระพา มีชีสก้อนนุ่ม ๆ ด้วย{p}", "Pumpkin and basil, with soft lumps of cheese."]) },
  feast: { feel: H({ kinds: 3 },
    ["{me}แวะเรือมาสามลำ อยากได้ของจากทุกลำในถาดเดียวเลย{p}", "I stopped at three boats. Something from each, on one pizza!"],
    ["{me}อยากได้ถาดที่มีสามสี เหมือนธงริมท่าน้ำเลย{p}", "I want three colours, like the flags on the pier."]),
    clear: H({ has: ["pumpkin", "broccoli"] }, ["ขอฟักทองกับบรอกโคลี มีชีสก้อนนุ่ม ๆ ด้วย{p}", "Pumpkin and broccoli, with soft lumps of cheese."]) },
  krathong: { feel: H({ festival: "lantern" }, ["คืนนี้พระจันทร์เต็มดวง {me}อยากลอยความสุขไปกับสายน้ำเลย{p}", "The moon is full. I want to float my wishes down the river."]),
    clear: H({ festival: "lantern" }, ["ขอสูตรงานลอยกระทง มีข้าวโพดกับใบโหระพา{p}", "The Loy Krathong recipe, with corn and basil."]) },
  winter: { feel: H({ festival: "winter" }, ["หิมะตกในฝัน {me}อยากห่มผ้าแล้วกินอะไรอุ่น ๆ เลย{p}", "I dreamed of snow. A blanket and something warm, please."]),
    clear: H({ festival: "winter" }, ["ขอสูตรหน้าหนาว มีเห็ดกับข้าวโพด{p}", "The winter recipe, with mushroom and corn."]) },
};
/** are the words of `when` true for this recipe? */
export function fits(when, id) {
  const R = RECIPES[id]; if (!R || !when) return false; const tops = Object.keys(R.need); if (when.or?.some((t) => tops.includes(t))) return true;
  return (!when.has || when.has.every((t) => tops.includes(t))) && (!when.any || when.any.some((t) => tops.includes(t))) && (!when.only || tops.every((t) => when.only.includes(t)))
    && (!when.kinds || tops.length >= when.kinds) && (!when.festival || R.festival === when.festival);
}
/** could a guest who says this recipe's hints also mean the other one? */
const alsoMeans = (id, other) => fits(HINTS[id].feel.when, other) || fits(HINTS[id].clear.when, other);

/** why tray i of level n is no place for a guess ("" = it is one) */
export function notHere(n, i, orders, def = dayDef(n)) {
  const o = orders[i], R = o && RECIPES[o.recipe]; if (!R || !HINTS[o.recipe]) return "no recipe";
  if (n < GUESS_FROM) return "early level"; if (def.royal || R.royal) return "royal"; if (i === 0) return "first order"; if (o.festival || R.festival) return "festival"; if (o.craving) return "mood order"; if (o.halves) return "half and half";
  if (firstLevelOf(o.recipe) >= n) return "new recipe"; if (TOPPINGS[def.introduces] && def.introduces in R.need) return "new topping";
  const known = new Set(); for (let k = 1; k < n; k++) (dayDef(k).reqs || []).forEach((t) => known.add(t));
  if (o.reqs.some((r) => !known.has(r.type))) return "new request";
  if (Object.keys(R.need).some((t) => !(t in o.need))) return "a topping is left out"; // the card would show a pizza the guest doesn't want
  return "";
}
/** the recipes that may stand next to the right one: met in an earlier level or an earlier tray of this one, and not also meant by the hints */
export function wrongPool(n, i, orders) {
  const id = orders[i].recipe; return Object.keys(RECIPES).filter((r) => r !== id && !RECIPES[r].festival && !RECIPES[r].royal && (firstLevelOf(r) < n || orders.slice(0, i).some((o) => o.recipe === r)) && !alsoMeans(id, r));
}
const shuffled = (a, R) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(R() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
/** The guess of level n: { i, recipe, cards, v } or null. At most one a level, always the same one. Trays with a request come first (mood orders take the plain ones), then later trays. */
export function pickGuess(n, orders, def = dayDef(n)) {
  const can = orders.map((o, i) => i).filter((i) => !notHere(n, i, orders, def) && wrongPool(n, i, orders).length >= 2); if (!can.length) return null;
  const rank = (i) => (orders[i].reqs.length ? 2 : 0) + (i >= 2 ? 1 : 0), top = Math.max(...can.map(rank)), best = can.filter((i) => rank(i) === top), i = best[n % best.length];
  const R = rng(n * 977 + i * 131 + 5), id = orders[i].recipe, pool = shuffled(wrongPool(n, i, orders), R), kinds = (r) => Object.keys(RECIPES[r].need).sort().join();
  const a = pool[0], b = pool.find((r) => r !== a && kinds(r) !== kinds(a)) || pool[1]; // two wrong cards with the same toppings would look like one
  return { i, recipe: id, cards: shuffled([id, a, b], R), v: n };
}

// ── voices: the same feeling, said the way this guest talks (see the voice lines in content.js)
const VOICE = {
  na: { me: "ลุง", p: "จ้า", no: "เอ… ยังไม่ใช่จ้า", yes: "ใช่เลยจ้า! เดาใจลุงเก่งจริง ๆ", ok: "ใช่แล้วจ้า ถาดนี้แหละ" },
  sali: { me: "ยาย", p: "จ้ะ", hi: "หลานจ๋า ", no: "ยังไม่ใช่จ้ะหลาน", yes: "ใช่เลยจ้ะ! หลานรู้ใจยายจริง ๆ", ok: "ใช่แล้วจ้ะหลาน ถาดนี้แหละ" },
  klah: { me: "ข้า", p: "", hi: "เจ้าเชฟ! ", no: "ยังไม่ใช่ถาดนั้น!", yes: "ใช่แล้ว! เจ้ารู้ใจข้ายิ่งนัก", ok: "ถาดนี้แหละที่ข้าตามหา" },
  mali: { me: "หนู", p: "ค่ะ", no: "อุ๊ย ยังไม่ใช่ค่ะ", yes: "ใช่เลยค่ะ! เชฟรู้ใจหนูที่สุด", ok: "ใช่แล้วค่ะ ถาดนี้แหละ" },
  foo: { me: "ข้า", p: "", end: " ฮึ ฮึ", no: "ฮึ… ยังไม่ใช่", yes: "ฮึ ฮึ ใช่เลย! เจ้าอ่านใจข้าออก", ok: "ฮึ ฮึ ถาดนี้แหละ" },
  hoi: { me: "ข้า", p: "", hi: "ฮอย! ", no: "ฮอย… ยังไม่ใช่ลูกเรือ", yes: "ฮอย! ใช่เลยลูกเรือ รู้ใจกัปตันจริง ๆ", ok: "ใช่แล้วลูกเรือ ถาดนี้แหละ" },
};
const FRIEND = { me: "เรา", p: "นะ", no: "อืม… ยังไม่ใช่นะ", yes: "ใช่เลย! รู้ใจเราจริง ๆ", ok: "ใช่แล้ว ถาดนี้แหละ" };
const GIRL = { me: "หนู", p: "ค่ะ", no: "อุ๊ย ยังไม่ใช่ค่ะ", yes: "ใช่เลยค่ะ! เชฟรู้ใจหนูจัง", ok: "ใช่แล้วค่ะ ถาดนี้แหละ" };
const GUEST_VOICE = { snowy: GIRL, rosie: GIRL, ash: { me: "ผม", p: "ครับ", no: "เอ่อ… ยังไม่ใช่ครับ", yes: "ใช่เลยครับ! เชฟรู้ใจผมจัง", ok: "ใช่แล้วครับ ถาดนี้แหละ" } };
const EN = { hoi: "Ahoy! ", foo: "Heh heh… " };
export const voiceOf = (cust) => (CUSTOMERS[cust] && VOICE[cust]) || GUEST_VOICE[cust] || FRIEND;
const fill = (t, V) => t.replace("{me}", V.me).replace(/ ?\{p\}/, (m) => (V.p ? (m[0] === " " ? " " : "") + V.p : ""));
/** what the guest says: the feeling (tries = 0), a clearer hint after a wrong card, and one last push when a single card is left */
export function hintText(g, cust, tries = 0) {
  const V = voiceOf(cust), h = HINTS[g.recipe];
  if (!tries) { const [th, en] = h.feel.say[g.v % h.feel.say.length]; return { th: (V.hi || "") + fill(th, V) + (V.end || ""), en: (EN[cust] || "") + en }; }
  if (tries >= g.cards.length - 1) return { th: `${V.no} งั้นต้องเป็นถาดสุดท้ายแน่ ๆ เลย${V.p}`, en: "Not that one. Then it must be the last one!" };
  const [th, en] = h.clear.say[0]; return { th: `${V.no} ${fill(th, V)}`, en: `Not that one. ${en}` };
}
export const yesText = (cust, first) => { const V = voiceOf(cust); return first ? { th: V.yes, en: "Yes! You read my mind." } : { th: V.ok, en: "Yes, that's the one." }; };

// ── the order page ──
const ASK = "อยากกินถาดไหนนะ ลองเดาใจดู", FIRST = "ลูกค้าบอกแค่ความรู้สึก แตะถาดที่คิดว่าใช่ได้เลย";
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
/**
 * ctx: { G, $, audio, track, save(), persist, setCoins, pics, UI, happy(first), sad(), solved(), layout(), reduced }
 * The mark { i, recipe, cards, v } sits on the order (order.guess, set when the level starts); what was already tried belongs to this visit only, so trying the tray again asks again.
 */
export function createGuess(ctx) {
  const { G, $ } = ctx; let cur = null, token = 0;
  const on = () => !!cur && !cur.done && G.scene === "order" && G.order === cur.order;
  const box = () => $("#bubble"), card = (id) => $(`#gs-cards .gs-c[data-id="${id}"]`);
  function words(t) { $("#b-line").innerHTML = t.th.replace(/ ๆ/g, "\u00a0ๆ").replace(/ๆ (?=\S{1,9}(?: |$))/g, "ๆ\u00a0").split(" ").map((w) => `<span class="gs-w">${esc(w)}</span>`).join(" "); /* a line breaks between phrases, never inside one that fits */ $("#gs-say").textContent = t.en; }
  /** the guest arrives: a marked order becomes a question, unless the tray is something else this time (memory) */
  function arm(order, blocked) { token++; cur = order.guess && !order.craving && !blocked ? { order, g: order.guess, tries: 0, tried: [], done: false } : null; }
  /** the mood orders took this one (only when they are forced by hand) */
  function drop() { if (!cur) return; const open = on(); cur = null; token++; box().classList.remove("guess"); if (open && G.orderShown) ctx.solved(); }
  function fill() { // after fillBubble(): the words and the cards instead of the order card
    const go = on(); box().classList.toggle("guess", go); if (!go) return;
    const sv = ctx.save(), seen = (sv.tut.seen ||= {}); if (!seen.guess) { seen.guess = true; cur.first = true; ctx.persist(); }
    words(hintText(cur.g, cur.order.cust, 0)); $("#gs-ask").classList.remove("off"); $("#gs-ask").textContent = cur.first ? FIRST : ASK;
    $("#gs-cards").innerHTML = cur.g.cards.map((id, k) => `<button type="button" class="gs-c" data-id="${id}" aria-label="${k + 1}: พิซซ่า${esc(RECIPES[id].th)} · ${esc(RECIPES[id].en)}">${pizzaTag(id, 200)}<b>${esc(RECIPES[id].th)}</b><span class="gs-in">${Object.keys(RECIPES[id].need).map((t) => `<img src="${G.toppingIcons[t]}" alt="">`).join("")}</span></button>`).join("");
    ctx.pics.paint($("#gs-cards"));
  }
  function choose(id) {
    if (!on() || !G.orderShown || cur.tried.includes(id) || !cur.g.cards.includes(id)) return; const el = card(id), my = token; cur.tried.push(id);
    if (id !== cur.g.recipe) {
      cur.tries++; el.classList.add("no"); el.disabled = true; words(hintText(cur.g, cur.order.cust, cur.tries)); ctx.sad();
      const left = cur.g.cards.filter((c) => !cur.tried.includes(c)); if (left.length === 1) card(left[0]).classList.add("last");
      if (el === document.activeElement || document.activeElement === document.body) card(left[0])?.focus({ preventScroll: true });
      ctx.track("guess", { level: G.day.n, recipe: cur.g.recipe, ok: false, tries: cur.tries }); ctx.layout(); return;
    }
    const first = cur.tries === 0, sv = ctx.save(), key = guessKey(G.day.def, G.day.i), pay = first && !sv.paid[key] ? GUESS_COINS : 0; cur.done = true; cur.pay = pay;
    if (pay) { sv.paid[key] = pay; sv.coins += pay; ctx.persist(); ctx.track("coins_earned", { n: pay, src: "guess" }); ctx.setCoins(true); ctx.audio.coin(0); setTimeout(() => ctx.audio.coin(1), 90); }
    ctx.track("guess", { level: G.day.n, recipe: id, ok: true, tries: cur.tries });
    words(yesText(cur.order.cust, first)); $("#gs-cards").querySelectorAll(".gs-c").forEach((c) => { c.classList.remove("last"); c.disabled = true; if (c !== el) c.classList.add("dim"); }); el.classList.add("yes"); $("#gs-ask").classList.add("off"); // answered: the question goes, its room stays, so the cards don't jump
    if (pay) el.insertAdjacentHTML("beforeend", `<span class="gs-plus"><img src="${ctx.UI("ui-coin")}" alt="">+${pay}</span>`);
    ctx.layout(); ctx.happy(first);
    const show = () => { if (my !== token || G.scene !== "order" || G.trans) return; if (G.paused) { setTimeout(show, 200); return; } ctx.solved(); }; setTimeout(show, 1700); // the order card comes back as usual
  }
  /** the keyboard (js/keys.js): 1-3 pick a card, the arrows walk over them, Enter or Space takes the one in focus */
  function key(k) {
    if (!on() || !G.orderShown) return false; const list = [...document.querySelectorAll("#gs-cards .gs-c")], i = list.indexOf(document.activeElement);
    if (/^[1-3]$/.test(k)) { choose(list[k - 1]?.dataset.id); return true; }
    const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[k]; if (!d) return false;
    const open = list.filter((c) => !c.disabled), at = open.indexOf(list[i]); open[at < 0 ? (d > 0 ? 0 : open.length - 1) : (at + d + open.length) % open.length]?.focus({ preventScroll: true }); return true;
  }
  function wire() { $("#gs-cards").addEventListener("click", (e) => { const b = e.target.closest(".gs-c"); if (!b) return; e.stopPropagation(); choose(b.dataset.id); }); }
  return { arm, drop, fill, choose, key, wire, active: on, state: () => (cur ? { ...cur.g, active: on(), tries: cur.tries, tried: cur.tried.slice(), done: cur.done, pay: cur.pay || 0, first: !!cur.first } : null) };
}
