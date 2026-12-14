// r25: typing on a phone. Android makes the window ~300 px shorter while its keyboard is open, and resize() would shrink the whole game with it; the iPhone keeps the
// window and lays the keyboard over its lower half. Both are handled the same way here: the game keeps the size it had, <body> gets the class "typing", and
// --vt / --vb say how much is hidden above and below what the player can see (px). The name forms use them to sit in the visible part (css/welcome.css).
// Closing the keyboard ends it, and since nothing was laid out anew the page is exactly what it was.
const field = (e) => !!(e && e.matches && e.matches("input:not([type=checkbox]):not([type=range]), textarea"));
export function createKeyboard({ G, cv, changed, naming }) {
  let held = false, on = false, timer = 0;
  const touch = () => matchMedia("(pointer: coarse)").matches || ("ontouchstart" in window && !G.wide);
  /** the part of the page above the keyboard, client px. Until the keyboard has told its size it is taken to cover the lower 45 % */
  function view() { const v = window.visualViewport, top = v ? Math.max(0, v.offsetTop) : 0, bottom = Math.min(innerHeight, v ? v.offsetTop + v.height : innerHeight); return { top, bottom: held || bottom - top < G.vh * 0.8 ? bottom : top + G.vh * 0.55 }; }
  function apply() {
    const t = on || held, st = document.documentElement.style, a = document.activeElement; document.body.classList.toggle("typing", t);
    if (t) { const w = view(); st.setProperty("--vt", w.top.toFixed(0) + "px"); st.setProperty("--vb", Math.max(0, innerHeight - w.bottom).toFixed(0) + "px"); } else { st.removeProperty("--vt"); st.removeProperty("--vb"); }
    changed(); if (!t || !field(a)) return;
    const m = a.closest(".modal"); if (m) { const w = view(), r = a.getBoundingClientRect(); if (r.bottom > w.bottom - 8 || r.top < w.top + 30) m.scrollTop += r.top - w.top - (w.bottom - w.top) * 0.35; } // the field being typed in is always in sight
  }
  document.addEventListener("focusin", (e) => { if (!field(e.target) || !touch()) return; clearTimeout(timer); on = true; apply(); });
  document.addEventListener("focusout", () => { if (!on) return; clearTimeout(timer); timer = setTimeout(() => { if (!field(document.activeElement)) { on = false; apply(); } }, 260); }); // late enough for the tap that took the focus to land
  if (window.visualViewport) for (const ev of ["resize", "scroll"]) visualViewport.addEventListener(ev, () => { if (on || held) apply(); });
  return {
    typing: () => on || held, view,
    /** resize() asks first: true = this is only the keyboard, keep the layout */
    hold(vw, vh) {
      if (held) { if (vw === G.vw && vh < G.vh - 90) { apply(); return true; } held = on = false; cv.style.height = ""; apply(); return false; } // closed (Android's back key leaves the focus in the field)
      if (vw !== G.vw || !(vh < G.vh * 0.82) || !(field(document.activeElement) || (naming() && touch()))) return false;
      held = true; cv.style.height = G.vh + "px"; apply(); return true;
    },
  };
}
