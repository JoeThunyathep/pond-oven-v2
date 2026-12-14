// The online side of the Rankings page: real players from server/ (names only). The pond league of in-game chefs stays in game.js.
import { account, getBoard, openAccount } from "./account.js?v=20261214r29";
const DUCKS = ["rosie", "momo", "bobby", "plum", "sunny", "clover", "avocado", "biscuit", "berry", "puddle", "snowy", "bubble"]; // album pictures; a name always gets the same duck
const duckOf = (name) => { let h = 7; for (const c of name.toLowerCase()) h = (h * 31 + c.charCodeAt(0)) >>> 0; return DUCKS[h % DUCKS.length]; };
const LABEL = { all: "ตลอดกาล", day: "วันนี้", week: "สัปดาห์นี้", challenge: "ออเดอร์พิเศษ" };
let asked = 0;

/** h: { $, esc, fmtN, medal, ico, imgURL, myFace, wire, still(): is this tab still open?, again(): draw it again }; → false when the server doesn't answer */
export async function renderOnline(which, h) {
  const { $, esc, fmtN, medal, ico } = h, n = ++asked, me = account(), daily = which === "challenge";
  $("#rk-me").innerHTML = `<div class="rk-chase">กำลังเปิดกระดาน…</div>`; $("#rk-list").innerHTML = ""; $("#rk-foot").textContent = "";
  let b; try { b = await getBoard(which); if (!Array.isArray(b.rows)) throw 0; } catch (e) { return n !== asked || !h.still(); }
  if (n !== asked || !h.still()) return true;
  const mine = b.me, face = `<span class="rk-pic"><img src="${h.myFace()}" alt=""></span>`;
  const stat = (i, v, t) => `<span>${ico(i)}<b>${v}</b><small>${t}</small></span>`;
  if (mine) {
    const ahead = b.rows[mine.rank - 2];
    $("#rk-me").innerHTML = `<div class="rk-me-top">${face}<span class="rk-who"><b data-noglue>${esc(mine.name)}</b><em>ออนไลน์ · ${LABEL[which]}</em></span>
      <span class="rk-pos"><b>#${fmtN(mine.rank)}</b><small class="rk-of">จาก ${fmtN(b.total)} คน</small></span></div>
      <div class="rk-stats">${daily ? stat("star", mine.score + "/100", "คะแนนดีที่สุด") + stat("flag", mine.seconds + " วิ", "เวลา") + stat("crown", mine.rank <= 3 ? "ท็อป 3" : mine.rank <= 10 ? "ท็อป 10" : "—", "วันนี้") : stat("flag", mine.levels, "ด่าน") + stat("star", mine.stars, "ดาว") + stat("pizza", mine.pizzas, "ถาด")}</div>
      <div class="rk-chase">${mine.rank === 1 ? `${ico("crown")}<span>คุณอยู่อันดับ 1 แล้ว!</span>` : ahead ? `${ico("star")}<span>ตามหลัง <span class="rk-nw" data-noglue>${esc(ahead.name)}</span> อยู่ <b>${fmtN(Math.max(1, ahead.score - mine.score))}</b> คะแนน</span>` : ""}</div>`;
  } else {
    const [line, btn] = !me ? ["เข้าสู่ระบบแล้วเล่น คะแนนใหม่จะขึ้นกระดานนี้", "เข้าสู่ระบบ"] : me.banned ? ["บัญชีนี้ถูกระงับจากกระดานอันดับ", ""] : !me.name ? ["ตั้งชื่อก่อน แล้วคะแนนใหม่จะขึ้นกระดานนี้", "ตั้งชื่อ"] : [daily ? "ทำออเดอร์พิเศษวันนี้ให้จบ ชื่อจะขึ้นที่นี่" : "เล่นจบหนึ่งด่าน ชื่อจะขึ้นที่นี่", ""];
    $("#rk-me").innerHTML = `<div class="rk-me-top">${face}<span class="rk-who rk-ask"><b data-noglue>${esc(me?.name || "ยังไม่มีชื่อบนกระดาน")}</b><span>${line}</span></span></div>${btn ? `<button id="rk-join" class="btn mint">${btn}</button>` : ""}`;
    if (btn) h.wire("#rk-join", () => openAccount(h.again, "name"));
  }
  $("#rk-list").innerHTML = b.rows.map((r) => `<div data-rank="${r.rank}" class="rk-row${r.me ? " me" : ""}${r.rank <= 3 ? " top" + r.rank : ""}"><span class="rk-n">${r.rank <= 3 ? medal(r.rank) : r.rank}</span>
    <span class="rk-av${r.me ? " chef" : ""}"><img src="${r.me ? h.myFace() : h.imgURL("album/" + duckOf(r.name))}" alt="" loading="lazy"></span>
    <span class="rk-nm"><b data-noglue>${esc(r.name)}${r.me ? '<i class="rk-you">คุณ</i>' : ""}</b><span class="rk-mini">${daily ? `<span>${fmtN(r.seconds)} วิ</span>` : `<span>${ico("flag")}${r.levels}</span><span>${ico("star")}${r.stars}</span><span>${ico("pizza")}${r.pizzas}</span>`}</span></span>
    <span class="rk-pill">${daily ? r.score + "/100" : fmtN(r.score)}</span></div>`).join("") || `<div class="rk-empty">ยังไม่มีใครขึ้นกระดาน${which === "all" ? "" : LABEL[which]}<br>มาเป็นคนแรกกัน!</div>`;
  $("#rk-foot").textContent = daily ? "คะแนนเท่ากัน คนที่ใช้เวลาน้อยกว่าอยู่บน" : "นับเฉพาะด่านที่เล่นจบตอนเข้าสู่ระบบ" + (b.total > b.rows.length ? ` · แสดง ${b.rows.length} อันดับแรก` : "");
  requestAnimationFrame(() => { const l = $("#rk-list"), row = l.querySelector(".rk-row.me"); if (row) l.scrollTop = Math.max(0, row.offsetTop - l.offsetTop - l.clientHeight / 2 + row.offsetHeight / 2); });
  return true;
}
