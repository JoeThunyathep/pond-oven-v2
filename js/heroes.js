// The player's main character (save.hero). Two of them are the layered paper doll (girl / boy, dressed in Dress-up); the ducks are painted sprites like the
// customers (hero-<kind>-neutral | happy | meh | wave1 | wave2 | cheer, eyes and feet in rig-data.js) and wear their own outfit.
// tint = the soft colour behind the portrait. look = what a doll starts with, on top of LOOK_DEFAULT. No player data here.
export const HEROES = [
  { id: "girl", th: "ปิ๊ง", en: "Ping", kind: ["เด็กหญิง", "Girl"], chef: "เชฟปิ๊ง", shop: "ร้านพิซซ่าริมบึง", tint: "#ffd9c4", pitch: 1, look: {},
    say: ["มาอบพิซซ่าด้วยกันนะ!", "Let’s bake together!"] },
  { id: "boy", th: "ต้น", en: "Ton", kind: ["เด็กชาย", "Boy"], chef: "เชฟต้น", shop: "เตาฟืนริมบึง", tint: "#cfe6dd", pitch: 1, body: "chef/l-body-boy", mask: "chef/l-skinmask-boy", look: { hair: "c-hair-messy" },
    say: ["เตาร้อนแล้ว ลุยเลย!", "The oven is hot, let’s go!"] },
  { id: "duck-butter", th: "เนย", en: "Butter", kind: ["เป็ดเหลือง", "Yellow duck"], chef: "เชฟเนย", shop: "เตาเนยริมบึง", tint: "#ffe9a8", pitch: 1.2, sprite: "hero-butter",
    say: ["ก้าบ! ขอเนยเยอะ ๆ นะ", "Quack! Extra butter, please"] },
  { id: "duck-mallard", th: "ใบบัว", en: "Lotus", kind: ["เป็ดหัวเขียว", "Mallard"], chef: "เชฟใบบัว", shop: "ครัวใบบัว", tint: "#cfe8c4", pitch: 0.9, sprite: "hero-mallard",
    say: ["แป้งนุ่ม ๆ ไว้ใจเราได้", "Soft dough is my thing"] },
  { id: "duck-berry", th: "เบอร์รี", en: "Berry", kind: ["เป็ดชมพู", "Pink duck"], chef: "เชฟเบอร์รี", shop: "บ้านพิซซ่าเบอร์รี", tint: "#ffd3dc", pitch: 1.3, sprite: "hero-berry",
    say: ["วันนี้แต่งหน้าหวาน ๆ ดีไหม", "Something sweet today?"] },
  { id: "duck-mocha", th: "มอคค่า", en: "Mocha", kind: ["เป็ดน้ำตาล", "Brown duck"], chef: "เชฟมอคค่า", shop: "มอคค่าพิซซ่า", tint: "#ecd2b2", pitch: 0.8, sprite: "hero-mocha",
    say: ["ขอบกรอบ ๆ หอม ๆ มาแล้ว", "Crispy crust, coming up"] },
  { id: "duck-snow", th: "ปุยหิมะ", en: "Snow", kind: ["เป็ดขาว", "White duck"], chef: "เชฟปุยหิมะ", shop: "เตาอุ่นปุยหิมะ", tint: "#d5e6f3", pitch: 1.08, sprite: "hero-snow",
    say: ["หนาว ๆ ต้องพิซซ่าร้อน ๆ", "Hot pizza for a cold day"] },
];
export const HERO_MOODS = ["neutral", "happy", "meh"], HERO_POSES = ["wave1", "wave2", "cheer"];
export const heroDef = (id) => HEROES.find((h) => h.id === id) || HEROES[0];
/** the picture files a character needs on top of what every player loads (the girl needs none) */
export const heroKeys = (id) => { const h = heroDef(id); return h.body ? [h.body, h.mask] : h.sprite ? [...HERO_MOODS, ...HERO_POSES].map((m) => `${h.sprite}-${m}`) : []; };
