// ── Book 2 · บึงบัว (Lotus Pond) ─────────────────────────────────────
// The first two pages: levels 21 to 30, pages 5 and 6 of the whole shelf (levels and pages are counted through all books, so a save needs nothing new).
// It opens when level 20 is cleared. Every 5th level makes the page's recipe in full and unlocks it.
// The orders are all hand-made (`fixed`), so that every new topping and every half-and-half order is really dealt, and in this order.
//
// Field notes: see book01.js. New here: by = the guest who tells the story; a request { type: "half", with } puts the recipe on the left half and `with` on the right one
// (js/halves.js). Never more than six kinds of topping on one order: the bowls stand side by side.
const B = ["pepper", "corn", "tomato", "mushroom", "basil", "olive", "onion", "chili", "shrimp", "pineapple"]; // all of book 1
const upTo = (...more) => [...B, ...more];
const slices = (n) => ({ type: "slices", n }), half = (w) => ({ type: "half", with: w }), nox = (top) => ({ type: "nox", top }), CRISP = { type: "crisp" }, THIN = { type: "thin" }, CHEESE = { type: "cheese" }, MILD = { type: "nospicy", top: "chili" };

// 0-100 on the same scale as book 1 (level 19 = 60, level 20 = 65). Level 21 starts gently after the royal order, level 26 lets the player breathe while half and half is new.
const CURVE = [42, 50, 56, 60, 62, 56, 60, 62, 64, 65];
function knobs(d) {
  const k = (d - 10) / 55, r = Math.round, c = 0.96, w = Math.max(0.12 - 0.065 * k, (0.2 + 0.075 * k) * 0.35); // the formulas of book 1
  return { stars: [r(50 + 10 * k), Math.min(84, r(70 + 25 * k)), 89], bake: [+(c - w).toFixed(3), +(c + w).toFixed(3)], rate: +(0.2 + 0.075 * k).toFixed(3), tol: +(1 - 0.5 * k).toFixed(2), cnt: +(0.7 + 0.55 * k).toFixed(2) };
}

const RAW = [
  // ── page 5 · บึงบัว (Lotus Pond) ──
  { th: "เรือตลาดเช้าในบึง", en: "The morning boat", introduces: "ham", by: "na",
    story: ["ลุงพายเรือมาถึงบึงบัวแล้วจ้า เรือตลาดมีแฮมชิ้นโต ๆ ลองวางคู่กับสับปะรดดูนะ", "We've reached the Lotus Pond! The market boat has ham. Try it with pineapple."],
    cust: ["na", "mali", "sali"], tops: upTo("ham"), reqs: ["slices"], trays: 5,
    fixed: [["na", "hawaii"], ["mali", "hawaii", [slices(6)]], ["sali", "margherita"]] },
  { th: "ไส้กรอกควันลอยน้ำ", en: "Smoke on the water", introduces: "sausage", by: "klah",
    story: ["ข้าได้กลิ่นไส้กรอกย่างลอยข้ามบึงมา! ใส่กับข้าวโพดและหอมแดงให้ข้าที เจ้าเชฟ", "I smell sausage across the pond! With corn and red onion, Chef."],
    cust: ["klah", "mali", "hoi", "na"], tops: upTo("ham", "sausage"), reqs: ["slices", "crisp", "nox"], trays: 5,
    fixed: [["klah", "sausage"], ["mali", "hawaii", [CRISP]], ["hoi", "seafood", [slices(6)]], ["na", "sausage", [nox("onion")]]] },
  { th: "คาถาผักบุ้งไฟแดง", en: "Morning glory on fire", introduces: "morning", by: "foo",
    story: ["ผักบุ้งริมน้ำ กระเทียม แล้วก็พริก ข้าเรียกว่าคาถาไฟแดง ฮึ ฮึ แต่บางคนไม่กินเผ็ดนะ", "Morning glory, garlic and chili: my fire spell, heh heh. Not everyone likes it hot."],
    cust: ["foo", "sali", "klah"], tops: upTo("ham", "sausage", "garlic", "morning"), reqs: ["slices", "nospicy", "crisp"], trays: 6,
    fixed: [["foo", "morning"], ["sali", "morning", [MILD]], ["klah", "sausage", [CRISP]], ["foo", "morning", [slices(6)]]] },
  { th: "รากบัวใต้ผืนน้ำ", en: "Under the lotus leaves", introduces: "lotus", by: "sali",
    story: ["รากบัวเพิ่งขึ้นจากน้ำจ้ะหลาน ฝานบาง ๆ แล้วกรุบดีนัก ยายชอบกินกับเห็ด", "Lotus root, fresh from the water, dear. Sliced thin it's so crunchy. I like it with mushroom."],
    cust: ["sali", "na", "mali", "foo"], tops: upTo("ham", "sausage", "garlic", "morning", "lotus"), reqs: ["slices", "cheese", "thin"], trays: 6,
    fixed: [["sali", "lotus"], ["na", "lotus", [slices(4)]], ["mali", "hawaii", [CHEESE]], ["foo", "lotus", [THIN]]] },
  { th: "บัวบานเต็มบึง", en: "Full Lotus Pond", introduces: "recipe", unlocks: "pond", by: "mali",
    story: ["บัวบานเต็มบึงเลยค่ะ! ขอพิซซ่าที่มีทั้งบึงในถาดเดียวนะคะ ผ่านแล้วหนูจะจดสูตรลงตำราให้ค่ะ", "The lotus is in bloom! The whole pond on one pizza, please. Clear it and I'll write it in the cookbook."],
    cust: ["mali", "na", "hoi", "sali"], tops: upTo("ham", "sausage", "garlic", "morning", "lotus"), reqs: ["slices", "crisp", "thin"], trays: 6,
    fixed: [["mali", "pond"], ["na", "pond", [slices(6)]], ["hoi", "pond", [CRISP]], ["sali", "pond", [THIN, slices(6)]]] },
  // ── page 6 · ตลาดเรือ (Floating Market) ──
  { th: "ถาดเดียวสองใจ", en: "Half and half", introduces: "half", by: "na",
    story: ["ลุงอยากกินแฮม แต่ยายสาลีอยากกินรากบัว งั้นขอครึ่ง-ครึ่งนะจ้า ดูเส้นแบ่งกลางถาดให้ดีล่ะ", "I want ham, Granny wants lotus root. Half and half, please! Mind the line down the middle."],
    cust: ["na", "klah", "mali"], tops: upTo("ham", "sausage", "garlic", "morning", "lotus"), reqs: ["slices", "half"], trays: 5,
    fixed: [["na", "hawaii", [half("lotus")]], ["klah", "pond", [slices(6)]], ["mali", "margherita", [half("hawaii")]]] },
  { th: "ขุมทรัพย์กัปตันหอย", en: "The captain's treasure", introduces: "squid", by: "hoi",
    story: ["ฮอย! ข้าทอดแหได้ปลาหมึกมาเต็มลำ แถมปูอัดจากเรือตลาด ใส่กระเทียมด้วยนะลูกเรือ!", "Ahoy! My net is full of squid, and the market boat had crab sticks. Add garlic, sailor!"],
    cust: ["hoi", "foo", "mali", "klah"], tops: upTo("ham", "sausage", "garlic", "morning", "lotus", "squid", "crab"), reqs: ["slices", "crisp", "half"], trays: 6, time: 72,
    fixed: [["hoi", "catch"], ["foo", "catch", [CRISP]], ["mali", "hawaii", [half("catch")]], ["klah", "sausage", [slices(6), CRISP]]] },
  { th: "ป่าจิ๋วลอยน้ำ", en: "The tiny floating forest", introduces: "broccoli", by: "mali",
    story: ["ต้นไม้จิ๋วลอยน้ำมาค่ะ! อ๋อ บรอกโคลีนี่เอง ขอใส่กับกุ้งตัวโตนะคะ", "Tiny trees are floating by! Oh, it's broccoli. With big shrimp, please."],
    cust: ["mali", "na", "sali", "hoi"], tops: upTo("ham", "sausage", "garlic", "morning", "lotus", "squid", "crab", "broccoli"), reqs: ["slices", "cheese", "nox", "half"], trays: 6, time: 70,
    fixed: [["mali", "broccoli"], ["na", "broccoli", [slices(6), nox("garlic")]], ["sali", "broccoli", [half("lotus")]], ["hoi", "catch", [CHEESE]]] },
  { th: "ฟักทองใต้แสงโคม", en: "Pumpkin by lantern light", introduces: "pumpkin", by: "sali",
    story: ["ฟักทองลูกนี้ยายปลูกเองจ้ะ เนื้อหวานมัน วางกับชีสสดก้อนนุ่ม ๆ แล้วโรยโหระพานะหลาน", "I grew this pumpkin myself, dear. Sweet and soft, with fresh mozzarella and basil."],
    cust: ["sali", "klah", "foo", "hoi", "mali"], tops: upTo("ham", "sausage", "garlic", "morning", "lotus", "squid", "crab", "broccoli", "pumpkin", "mozza"), reqs: ["slices", "thin", "crisp", "nospicy", "half"], trays: 6, time: 68,
    fixed: [["sali", "pumpkin"], ["klah", "sausage", [half("pumpkin")]], ["foo", "morning", [CRISP, slices(6)]], ["mali", "pumpkin", [THIN]], ["hoi", "catch", [half("hawaii"), slices(6)]]] },
  { th: "งานเลี้ยงตลาดเรือ", en: "The floating market feast", introduces: "recipe", unlocks: "feast", by: "klah",
    story: ["เจ้าเชฟ! คืนนี้เรือทุกลำมาเทียบท่า ทำตลาดเรือเต็มสูตรให้ทั้งบึง แล้วปิดท้ายด้วยครึ่ง-ครึ่งของข้า", "Every boat is in tonight! Make the full Floating Market for the pond, then my half and half to finish."],
    cust: ["na", "hoi", "mali", "klah"], tops: upTo("ham", "sausage", "garlic", "morning", "lotus", "squid", "crab", "broccoli", "pumpkin", "mozza"), reqs: ["slices", "crisp", "cheese", "half"], trays: 6, time: 68,
    fixed: [["na", "feast"], ["hoi", "feast", [CRISP]], ["mali", "feast", [CHEESE, slices(6)]], ["klah", "pond", [half("feast"), slices(6)]]] },
];

export const PAGES2 = [
  { page: 5, recipe: "pond", teaches: ["ham", "sausage", "morning", "lotus"], art: "b01-page",
    ing: [["top:ham", "แฮม"], ["top:sausage", "ไส้กรอก"], ["top:morning", "ผักบุ้ง"], ["top:lotus", "รากบัว"], ["ui:ing-4", "เต็มสูตร"]] },
  { page: 6, recipe: "feast", teaches: ["half", "squid", "broccoli", "pumpkin"], art: "b01-page",
    ing: [["req:half", "ครึ่ง-ครึ่ง"], ["top:squid", "ปลาหมึก"], ["top:broccoli", "บรอกโคลี"], ["top:pumpkin", "ฟักทอง"], ["ui:ing-4", "เต็มสูตร"]] },
];

export const BOOK2 = {
  id: 2, slug: "lotus", th: "บึงบัว", en: "Lotus Pond", free: true, newElement: "half", newToppings: ["ham", "sausage", "crab", "squid", "pumpkin", "lotus", "garlic", "broccoli", "morning", "mozza"], newDucks: [], more: true, // more: pages that are still to come
  levels: RAW.map((L, k) => { const index = 21 + k, d = CURVE[k], kn = knobs(d);
    return { id: `b02-l${index}`, book: 2, page: 5 + Math.floor(k / 5), index, tier: d < 55 ? "medium" : "hard", difficulty: d, ...kn, recipes: null, gen: null, festival: null, ...L }; }),
};
