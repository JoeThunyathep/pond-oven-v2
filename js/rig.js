// r20: living characters. Every painted sprite is drawn through a small WebGL2 warp: it breathes, leans, turns its head, looks around, blinks and
// moves its wings, while the painting itself stays the painting. Big gestures (hello, cheer) swap to their own drawn frames (cust-<id>-wave1/wave2/cheer).
// Eye positions per frame come from rig-data.js (measured on the art). No WebGL2, or reduced motion: the caller draws the plain sprite.
import { clamp, makeCanvas, TAU } from "./util.js?v=20261214r29";
import { RIG } from "./rig-data.js?v=20261214r29";

const VS = `#version 300 es
in vec2 a; out vec2 v; void main(){ v = a; gl_Position = vec4(a * 2. - 1., 0., 1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D T; uniform vec2 S, C, M; uniform float U, BR, LE, HA, HY, NB; uniform vec2 NK; // sprite size, size with margin, margin; unit; breath, lean, head angle, head lift, neck band; neck
uniform vec4 E0, E1; uniform vec3 LID0, LID1; uniform float CL; uniform vec2 GZ, ES;                    // eyes (x, y, rx, ry), lid colours, closed 0..1, gaze
uniform vec4 W0, W1; uniform vec3 WA;                                                              // wing capsules (pivot → tip), angles + radius
uniform vec2 FT;                                                                                   // feet (x, y)
vec2 rot(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
vec2 wing(vec2 p, vec4 w, float a, float r){ if (a == 0.) return p; vec2 d = w.zw - w.xy, q = p - w.xy; float t = clamp(dot(q, d) / dot(d, d), 0., 1.1);
  float k = (1. - smoothstep(r * .75, r * 1.7, length(q - d * t))) * smoothstep(0., .35, t); return w.xy + rot(q, -a * k); }
vec4 eye(vec4 c, vec2 p, vec4 e, vec3 lid){ if (e.z <= 0. || CL < .03) return c; vec2 d = (p - e.xy) / (e.zw * ES); float m = dot(d, d); if (m > 1.) return c;
  float sx = sqrt(max(0., 1. - d.x * d.x)), a = clamp(CL / .62, 0., 1.), b = smoothstep(.5, .96, CL);
  float up = mix(-sx + a * 1.12, .16 + .56 * (sx - .5), b), lo = mix(1.1, .22 + .56 * (sx - .5), b);                      // the lid comes down as an arch and ends as a soft smile line
  float ed = 1. - smoothstep(.80, 1., m), grain = fract(sin(dot(floor(p * .6), vec2(12.9898, 78.233))) * 43758.5453) * .05 - .025;
  float shut = max(1. - smoothstep(-.05, .05, d.y - up), smoothstep(-.05, .05, d.y - lo));
  vec3 col = mix(c.rgb, lid * (1. + grain), shut * ed);
  float lash = (1. - smoothstep(.05, .15, abs(d.y - up))) * (1. - smoothstep(.62, .86, abs(d.x)));
  return vec4(mix(col, vec3(.30, .15, .08), lash * smoothstep(.12, .4, CL)), c.a); }
void main(){
  vec2 p = v * C - M; p.y = v.y * C.y - M.y; float y = clamp((FT.y - p.y) / U, 0., 1.3);
  p.x -= LE * y * y * U; float belly = exp(-pow((y - .34) / .26, 2.));
  p.x = FT.x + (p.x - FT.x) / (1. + BR * belly); p.y = FT.y - (FT.y - p.y) / (1. + BR * .42 * smoothstep(0., .5, y));
  float h = smoothstep(NK.y + NB, NK.y - NB, p.y); p.y += HY * h; p = NK + rot(p - NK, -HA * h);
  p = wing(p, W0, WA.x, WA.z); p = wing(p, W1, WA.y, WA.z);
  vec2 q = p;
  if (E0.z > 0.) { vec2 d = (p - E0.xy) / (E0.zw * 1.25); q -= GZ * E0.z * max(0., 1. - dot(d, d)); d = (p - E1.xy) / (E1.zw * 1.25); q -= GZ * E1.z * max(0., 1. - dot(d, d)); }
  vec2 t = q / S, b = min(q, S - q); float px = max(fwidth(q.x), fwidth(q.y)); vec4 c = texture(T, clamp(t, 0., 1.)); // sampled before any branch: a lookup inside one picks a wrong mip level and drew a hairline around the sprite
  if (b.x < 0. || b.y < 0.) { o = vec4(0.); return; }
  if (c.a > .5) { vec4 r = vec4(c.rgb / c.a, c.a); r = eye(r, p, E0, LID0); r = eye(r, p, E1, LID1); c = vec4(r.rgb * r.a, r.a); }
  o = c * smoothstep(0., px + 1., min(b.x, b.y)) * smoothstep(.02, .07, c.a);
}`;
let gl = null, prog = null, L = {}, cv = null, dead = false;
const texs = new Map(); let tick = 0;
function init() {
  if (gl || dead) return !!gl;
  try {
    cv = document.createElement("canvas"); cv.width = cv.height = 64;
    gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false, powerPreference: "low-power" });
    if (!gl) throw 0;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    ["S", "C", "M", "U", "BR", "LE", "HA", "HY", "NB", "NK", "E0", "E1", "LID0", "LID1", "CL", "GZ", "ES", "W0", "W1", "WA", "FT"].forEach((n) => { L[n] = gl.getUniformLocation(prog, n); });
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); gl = null; texs.clear(); });
  } catch (e) { if (e && e.message) console.warn("rig: plain sprites", e.message); gl = null; dead = true; }
  return !!gl;
}
function texture(img, live) {
  let r = texs.get(img); tick++;
  if (!r) { r = { t: gl.createTexture(), ver: -1 }; texs.set(img, r);
    if (texs.size > 28) { let o = null; for (const [k, q] of texs) if (k !== img && (!o || q.use < o[1].use)) o = [k, q]; gl.deleteTexture(o[1].t); texs.delete(o[0]); } }
  r.use = tick; gl.bindTexture(gl.TEXTURE_2D, r.t);
  const ver = live ? img._rigVer || 0 : 0;
  if (r.ver !== ver) { r.ver = ver; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
}
const NO = [0, 0, -1, -1];
/** Draw img warped by pose m into c with its feet anchor at (0, 0); k = stage units per art pixel. Returns false when the plain sprite must be drawn. */
export function drawRig(c, img, R, m, k) {
  if (!init() || !R) return false;
  const w = img.width, h = img.height, mg = Math.round(Math.max(w, h) * 0.07), W = w + mg * 2, H = h + mg * 2;
  const tr = c.getTransform(), px = Math.hypot(tr.a, tr.b) * k, ow = Math.max(8, Math.min(1400, Math.ceil(W * px))), oh = Math.max(8, Math.min(1600, Math.ceil(H * px)));
  if (cv.width < ow + 4 || cv.height < oh + 4) { cv.width = Math.max(cv.width, ow + 4); cv.height = Math.max(cv.height, oh + 4); } // 4 px of empty border: smoothing never picks up an older, larger drawing
  texture(img, !!img._rigLive);
  // v runs 0..1 bottom→top on screen, the art runs top→bottom: draw upside down, then read the region back flipped by drawImage's source rect
  gl.viewport(0, 0, ow, oh); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, ow + 4, oh + 4); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  const u2 = (n, a, b) => gl.uniform2f(L[n], a, b), u1 = (n, a) => gl.uniform1f(L[n], a), u4 = (n, a) => gl.uniform4f(L[n], a[0], a[1], a[2], a[3]), u3 = (n, a) => gl.uniform3f(L[n], a[0], a[1], a[2]);
  u2("S", w, h); u2("C", W, H); u2("M", mg, mg); u1("U", R.u || h); u2("FT", R.ax ?? w / 2, R.fy ?? h);
  u1("BR", m.breath || 0); u1("LE", m.lean || 0); u1("HA", m.head || 0); u1("HY", m.headY || 0); u2("NK", R.nk[0], R.nk[1]); u1("NB", R.nk[2]);
  const e = R.e; u4("E0", e ? e[0] : NO); u4("E1", e ? e[1] : NO); u3("LID0", e ? R.lid[0] : [0, 0, 0]); u3("LID1", e ? R.lid[1] : [0, 0, 0]);
  u1("CL", e ? clamp(m.close || 0) : 0); u2("GZ", m.gx || 0, m.gy || 0); u2("ES", R.es ? R.es[0] : 1.4, R.es ? R.es[1] : 1.3);
  u4("W0", R.w ? R.w[0] : NO); u4("W1", R.w && R.w[1] ? R.w[1] : NO); gl.uniform3f(L.WA, R.w ? m.wl || 0 : 0, R.w && R.w[1] ? m.wr || 0 : 0, R.wr || 40);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.SCISSOR_TEST);
  const ax = (R.ax ?? w / 2) + mg, ay = (R.fy ?? h) + mg;
  c.save(); c.imageSmoothingQuality = "high"; c.translate(-ax * k, (H - ay) * k); c.scale(1, -1); c.drawImage(cv, 0, cv.height - oh, ow, oh, 0, 0, W * k, H * k); c.restore();
  return true;
}
export const rigFor = (key) => RIG[key] || null;
export const rigReady = () => init();

// ── acting: one small performer per character (time in seconds). The scene only says what happens: hello, cheer, talk, sad, look at a point. ──
const ACTS = { // frame timeline: [until, frame, swing]; swing = wing / arm wave amount on top of the drawn frame
  wave: [[0.17, "wave1", 0], [1.5, "wave2", 1], [1.68, "wave1", 0]],
  cheer: [[0.16, "wave1", 0], [1.25, "cheer", 1], [1.42, "wave1", 0]],
  flap: [[0.5, "", 1]],
  nod: [[0.85, "", 0]], shake: [[0.9, "", 0]], sniff: [[1.3, "", 0]], dance: [[2.4, "", 1]], // r29: small gestures on the resting art
};
const GEST = { // how far each gesture moves head and body at progress q (0..1), e = eased in and out
  nod: (q, e) => ({ headY: -9 * e * Math.sin(q * TAU * 2) ** 2, head: 0.02 * e }),
  shake: (q, e) => ({ head: 0.085 * e * Math.sin(q * TAU * 3) }),
  sniff: (q, e) => ({ headY: e * (6 + 2.4 * Math.sin(q * TAU * 6)), lean: 0.02 * e, breath: 0.012 * e }),
  dance: (q, e) => ({ lean: 0.035 * e * Math.sin(q * TAU * 3), head: -0.06 * e * Math.sin(q * TAU * 3), headY: 5 * e * Math.sin(q * TAU * 6) }),
};
export function makeActor(seed = Math.random()) {
  return { t: seed * 10, blink: 0, nb: 0.8 + seed * 2, dbl: false, gx: 0, gy: 0, tx: 0, ty: 0, ng: 0.5, head: 0, ht: 0, act: null, at: 0, talk: 0, chew: 0, look: null, lookT: 0, sway: seed * 6 };
}
export function play(A, name) { if (!A || (A.act === name && A.at < 0.4)) return; A.act = name; A.at = 0; }
export const chew = (A, s = 0.4) => { if (A) { A.chew = s; A.talk = 0; } }; // the beak works on a mouthful
export const talk = (A, s = 1.2) => { if (A) A.talk = Math.max(A.talk, s); };
/** dir = where to look, −1..1 each way, for s seconds (pointer, pizza, the other character) */
export function lookAt(A, x, y, s = 1) { if (A) { A.look = [clamp(x, -1, 1), clamp(y, -1, 1)]; A.lookT = s; } }
export function stepActor(A, dt, mood = "neutral") {
  A.t += dt; A.nb -= dt;
  if (A.nb < 0) { A.blink = 1e-3; A.nb = A.dbl ? 2 + Math.random() * 3 : Math.random() < 0.22 ? 0.26 : 1.8 + Math.random() * 3; A.dbl = !A.dbl && A.nb < 0.3; }
  if (A.blink > 0) { A.blink += dt / 0.19; if (A.blink >= 1) A.blink = 0; }
  if (A.lookT > 0) { A.lookT -= dt; A.tx = A.look[0]; A.ty = A.look[1]; A.ng = 0.4; }
  else { A.ng -= dt; if (A.ng < 0) { const r = Math.random(); A.tx = r < 0.4 ? 0 : (Math.random() - 0.5) * 1.5; A.ty = r < 0.4 ? 0 : (Math.random() - 0.5) * 0.9; A.ht = (Math.random() - 0.5) * 0.085; A.ng = 0.9 + Math.random() * 2.2; } }
  const q = 1 - Math.exp(-dt * 17), s = 1 - Math.exp(-dt * 4.2); A.gx += (A.tx - A.gx) * q; A.gy += (A.ty - A.gy) * q;
  const lean = (A.lookT > 0 ? A.look[0] * 0.045 : A.ht) + (mood === "meh" ? 0.04 : 0); A.head += (lean - A.head) * s;
  A.talk = Math.max(0, A.talk - dt); A.chew = Math.max(0, A.chew - dt);
  if (A.act) { A.at += dt; const T = ACTS[A.act]; if (!T || A.at > T[T.length - 1][0]) A.act = null; }
}
/** the pose of this moment: { frame, swing, close, gaze, breath, … } */
export function poseOf(A, mood = "neutral") {
  let frame = "", swing = 0; if (A.act) { const r = ACTS[A.act].find((x) => A.at <= x[0]); if (r) { frame = r[1]; swing = r[2]; } }
  const b = Math.sin(A.t * TAU / 3.3), tk = A.talk > 0 ? Math.max(0, Math.sin(A.t * 17) * 0.6 + Math.sin(A.t * 11.3) * 0.4) : 0, wv = Math.sin(A.at * TAU * 2.6);
  const T = A.act && GEST[A.act] ? ACTS[A.act] : null, q = T ? clamp(A.at / T[T.length - 1][0]) : 0, ge = T ? GEST[A.act](q, Math.min(1, Math.sin(q * Math.PI) * 1.6)) : null;
  const ch = A.chew > 0 ? Math.sin(A.t * 24) : 0;
  const m = { frame, swing, wv, open: A.talk > 0 && tk > 0.18, talk: tk,
    close: A.hold != null ? A.hold : A.blink > 0 ? Math.sin(Math.min(1, A.blink) * Math.PI) ** 0.6 : mood === "meh" ? 0.16 : 0,
    gx: A.gx * 0.2, gy: A.gy * 0.15, breath: 0.018 * b + (frame === "cheer" ? 0.012 * wv : 0), lean: 0.004 * Math.sin(A.t * 0.9 + A.sway) + (swing && frame !== "cheer" ? 0.008 * wv : 0),
    head: A.head + 0.012 * Math.sin(A.t * 1.3 + A.sway) + tk * 0.012 + (swing ? 0.028 * wv : 0), headY: 1.6 * b + tk * 2.2,
    wl: swing ? 0.2 * wv : 0.03 * Math.sin(A.t * 1.9 + 1) * (1 + (A.talk > 0 ? 2.2 : 0)), wr: frame === "cheer" ? -0.2 * wv : swing && !frame ? -0.2 * wv : 0.03 * Math.sin(A.t * 1.7 + 2) * (1 + (A.talk > 0 ? 2.2 : 0)) };
  if (ch) { m.headY += 4 * ch; m.head += 0.014 * Math.sin(A.t * 12); m.close = Math.max(m.close, 0.5); } // eyes half shut: it tastes
  if (ge) for (const k in ge) m[k] += ge[k];
  return m;
}
