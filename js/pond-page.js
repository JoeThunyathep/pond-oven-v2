// What game.js shows when a new book opens: the card after the royal order (and once for a player who finished book 1 before there was a second one), and the shelf.
import { bookById, isOpen, starsOf } from "./books.js?v=20261214r33";
import { SHELF } from "./levels/book01.js?v=20261214r33";
import { TOPPINGS } from "./content.js?v=20261214r33";
import { halfIcon } from "./halves.js?v=20261214r33";

/** ctx: { G, $, show, animIn, audio, toast, save(), persist, UI, imgURL, go(page, level), buy(from) } */
export function createPondPage(ctx) {
  const { G, $ } = ctx, B = bookById(2), seen = () => (ctx.save().tut.seen ||= {});
  /** has the card to come? Book 2 is open, nobody has cooked there and the card was never shown */
  const due = () => isOpen(B, ctx.save().days) && !ctx.save().days[21] && !seen().book2;
  function open() {
    const s = ctx.save(); seen().book2 = true; s.unlockSeen = true; ctx.persist();
    $("#pd-tops").innerHTML = B.newToppings.map((t) => `<img src="${ctx.imgURL("top-" + t)}" alt="${TOPPINGS[t].th}">`).join(""); $("#pd-half").innerHTML = halfIcon();
    ctx.show("#pond"); ctx.animIn($("#pond .pd-card")); ctx.audio.fanfare(true); $("#pd-go").focus({ preventScroll: true });
  }
  function shelf() {
    const s = ctx.save(), lock = `<img class="sh-lock" src="${ctx.UI("ui-lock")}" alt="">`, more = { 3: "ทุ่งข้าวหอม · พิซซ่าข้าวโพด", 4: "ป่าเห็ด · สูตรเห็ดหอม", 5: "ปราสาทราชาเป็ด · ถาดหลวง" };
    $("#shelf-list").innerHTML = SHELF.map((b) => { const play = bookById(b.id), n = `<span class="bk-n">เล่ม ${b.id}</span><b>${b.th}</b>`;
      if (play && isOpen(play, s.days)) return `<button class="bk open${play.more ? " art" : ""}" data-b="${b.id}">${play.more ? `<img class="bk-art" src="${ctx.imgURL("book/world-lotus")}" alt="">` : ""}${n}<small>${starsOf(play, s.days)}/${play.levels.length * 3} ดาว · ${play.more ? `${play.levels.length} ด่านแรกเปิดแล้ว หน้าต่อไปกำลังตามมา` : "เล่นได้เลย"}</small></button>`;
      if (play) return `<button class="bk peek" data-b="${b.id}"><img class="bk-art" src="${ctx.imgURL("decor-2")}" alt="">${lock}${n}<small>ผ่านด่าน ${play.levels[0].index - 1} แล้วเปิดเลย · ${b.teaser}</small></button>`;
      if (!b.soon) return `<button class="bk locked" data-b="${b.id}">${lock}${n}<small>${more[b.id]}</small></button>`;
      return `<div class="bk soon">${n}<small>เร็ว ๆ นี้</small></div>`; }).join("");
    $("#shelf-list").querySelectorAll("button.bk").forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); ctx.audio.tap(); const b = bookById(+el.dataset.b);
      if (b && !isOpen(b, s.days)) { ctx.toast(`ผ่านด่าน ${b.levels[0].index - 1} แล้วเล่มนี้จะเปิดนะ`, `Clear level ${b.levels[0].index - 1} to open it`, "warn"); return; }
      ctx.show("#shelf", false); if (b) ctx.go(b); else ctx.buy("book"); }));
    ctx.show("#shelf"); ctx.animIn($("#shelf .sh-card"));
  }
  function wire(tap) { tap("#pd-go", () => { ctx.show("#pond", false); ctx.go(B, B.levels[0].index); }); tap("#pd-x", () => ctx.show("#pond", false)); $("#pond").addEventListener("pointerdown", (e) => { if (e.target.id === "pond") ctx.show("#pond", false); }); }
  return { due, open, shelf, wire };
}
