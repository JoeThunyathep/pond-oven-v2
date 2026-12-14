// On-device, interpretable taste model. No network, model service, or API key.
// Dimensions: savory, sweet, smoky, fresh, spicy, cheesy, crispy (0..1).
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const pct = n => Math.round(clamp(n) * 100);
export const FLAVORS = {
  sauce: [.65,.35,.05,.4,0,0,0], // the game's single tomato sauce
  cheese: [.65,.1,.05,.05,0,1,0], // the game's single mozzarella
  pepper: [.2,.4,0,.9,0,0,.65], corn: [.25,.95,0,.45,0,0,.45],
  tomato: [.45,.55,0,1,0,0,.2], mushroom: [1,.05,.3,.2,0,0,.25],
  basil: [.25,.1,0,1,0,0,.15], olive: [.9,.05,.1,.35,0,0,.2],
  onion: [.4,.45,.1,.65,.1,0,.65], chili: [.25,.1,.05,.4,1,0,.3],
  shrimp: [1,.3,.2,.2,0,0,.35], pineapple: [.1,1,0,.9,0,0,.35],
  // book 2
  ham: [.9,.25,.35,.15,0,0,.1], sausage: [1,.15,.6,.05,.05,0,.3], crab: [.75,.4,.05,.25,0,0,.1], squid: [.9,.15,.15,.2,0,0,.3],
  pumpkin: [.3,.9,.05,.3,0,0,.1], lotus: [.3,.3,.05,.65,0,0,.9], garlic: [.75,.2,.2,.3,.25,0,.2], broccoli: [.35,.15,.05,.95,0,0,.55],
  morning: [.35,.1,.05,1,0,0,.45], mozza: [.55,.15,0,.3,0,.9,0],
  raw: [.1,.15,0,.1,0,0,0], soft: [.3,.2,.08,0,0,0,.3],
  golden: [.45,.2,.25,0,0,0,.65], crisp: [.5,.15,.55,0,0,0,1],
  burnt: [.1,0,1,0,0,0,.6],
};
const NAMES = {pepper:'พริกหยวก',corn:'ข้าวโพด',tomato:'มะเขือเทศ',mushroom:'เห็ด',basil:'โหระพา',olive:'มะกอก',onion:'หอมแดง',chili:'พริก',shrimp:'กุ้ง',pineapple:'สับปะรด',
  ham:'แฮม',sausage:'ไส้กรอก',crab:'ปูอัด',squid:'ปลาหมึก',pumpkin:'ฟักทอง',lotus:'รากบัว',garlic:'กระเทียม',broccoli:'บรอกโคลี',morning:'ผักบุ้ง',mozza:'ชีสสด'};
const MOODS = [
  {id:'rain', name:'ฝนพรำ', lines:['วันนี้ฝนตกปรอย ๆ','ฟังฝนแล้วหิวจัง'], desire:'อยากได้ชีสอุ่น ๆ', vector:[.8,.25,.3,.35,0,1,.5]},
  {id:'garden', name:'สวนริมบึง', lines:['เดินเล่นริมบึงมา','วันนี้คิดถึงสวนสีสดใส'], desire:'อยากได้ผักสดกรุบ ๆ', vector:[.4,.5,.1,1,0,.5,.6]},
  {id:'picnic', name:'ปิกนิก', lines:['แดดอุ่นเหมาะกับปิกนิก','วันนี้อารมณ์ดีจัง'], desire:'ขอรสหวานละมุนหน่อย', vector:[.4,1,.1,.7,0,.6,.5]},
  {id:'rest', name:'พักใจ', lines:['เดินทางมาเหนื่อย ๆ','วันนี้ขอพักปีกหน่อย'], desire:'ขอรสกลมกล่อมหอม ๆ', vector:[1,.3,.3,.4,0,.8,.5]},
  // asked for only where one of these toppings is at hand (`needs`), so the moods of book 1 stay as they were
  {id:'pond', name:'บึงบัว', lines:['เพิ่งพายเรือเล่นในบึงมา','ลมริมบึงเย็นสบายจัง'], desire:'อยากได้ของจากในน้ำ', vector:[.75,.25,.1,.75,0,.5,.6], needs:['lotus','morning','squid','crab']},
  {id:'grill', name:'ปิ้งย่าง', lines:['ได้กลิ่นย่างลอยข้ามบึงมา','เดินตลาดเรือจนหิวเลย'], desire:'ขอรสเค็มหอมควันหน่อย', vector:[1,.2,.6,.2,0,.6,.5], needs:['ham','sausage']},
];
// what must be on the pizza before a mood feels understood, and what the guest says when it isn't
const MOOD_TOPS = {
  garden: [['basil','pepper','tomato','onion','broccoli','morning','lotus'], 'ยังคิดถึงผักกรุบ ๆ'], picnic: [['corn','pineapple','pumpkin'], 'ยังขาดรสหวานละมุน'],
  pond: [['lotus','morning','shrimp','squid','crab'], 'ยังไม่มีของจากในน้ำเลย'], grill: [['ham','sausage'], 'ยังไม่ได้กลิ่นปิ้งย่างเลย'],
};
function random(seed) { let n = seed >>> 0; return () => { n = (1664525*n+1013904223) >>> 0; return n/4294967296; }; }
const cosine = (a,b) => { const den = Math.hypot(...a)*Math.hypot(...b); return den ? clamp(a.reduce((s,v,i)=>s+v*b[i],0)/den) : 0; };
/** Seeded mood inference and 2–4 explicit desires; ingredients remain the player’s choice. */
export function generateCravingOrder(ctx = {}) {
  const R = random(ctx.seed ?? Date.now()), A = ctx.adaptation || {complexity:2};
  const available = ctx.available || Object.keys(NAMES);
  const pools = MOODS.filter(m => m.id !== 'picnic' || available.some(t=>['corn','pineapple'].includes(t))).filter(m => !m.needs || m.needs.some(t=>available.includes(t)));
  const mood = pools[(Math.floor(R()*pools.length)+(ctx.profile?.speed > .7 ? 1 : 0)) % pools.length];
  const bake = R() < .5 ? 'soft' : 'crisp';
  const constraints = [bake];
  if (A.complexity >= 2) constraints.push('even');
  if (A.complexity >= 3) constraints.push(mood.id==='rain' ? 'cheesy' : 'colorful');
  if (A.complexity >= 4) constraints.push('nospicy');
  const fragments = {soft:'อบนุ่มนิด ๆ',crisp:'ขอบกรอบนิด ๆ',even:'กระจายหน้าให้ทั่ว',cheesy:'ชีสเยอะหน่อย',colorful:'ขอหน้าหลายสี',nospicy:'ไม่เผ็ดนะ'};
  const vector = [...mood.vector]; vector[6] = bake==='crisp' ? .95 : .3;
  return {kind:'craving', mood:mood.id, moodName:mood.name, vector, bakeTarget:bake==='crisp'?1.04:.89,
    constraints, forbidden:constraints.includes('nospicy')?['chili']:[],
    text:`${mood.lines[Math.floor(R()*mood.lines.length)]} ${mood.desire} ${constraints.map(k=>fragments[k]).join(' ')}ก๊าบ`,
    tag:'ออเดอร์ตามอารมณ์'};
}
export function pizzaVector(P) {
  const sum = Array(7).fill(0); let weight = 0;
  const add = (id,w) => { if (!w || !FLAVORS[id]) return; weight += w; FLAVORS[id].forEach((v,i)=>sum[i]+=v*w); };
  add('sauce',clamp(P.sauceCov||0)*2);
  add('cheese',clamp(P.cheeseCov||0)*(2+clamp(P.cheese2||0)*2));
  (P.toppings||[]).forEach(t=>add(t.type,.65));
  const b = P.bake||0;
  add(b>1.2?'burnt':b>=1?'crisp':b>=.92?'golden':b>=.7?'soft':'raw',b>0?1.2:0);
  return sum.map(v=>weight?v/weight:0);
}
// Coordinates are the game’s real pizza units; dough is the radius in those same units.
export function spatialBalance(P) {
  const tops = P.toppings||[], n=tops.length, radius=Math.max(.1,P.dough||1);
  if (!n) return {score:0,side:null,quadrants:[0,0,0,0],radial:0,clustering:0,margin:0,dots:[]};
  const dots=tops.map(t=>({x:t.x/radius,y:t.y/radius,type:t.type})), q=[0,0,0,0];
  let cx=0,cy=0,inner=0,edge=0,close=0;
  dots.forEach((t,i)=>{ q[(t.x>=0?1:0)+(t.y>=0?2:0)]++; cx+=t.x/n; cy+=t.y/n;
    if(Math.hypot(t.x,t.y)<.3) inner++;
    edge+=clamp((Math.hypot(t.x,t.y)+(P.topR||.115)/radius-.84)/.16);
    if(n>1) { const nn=Math.min(...dots.filter((_,j)=>j!==i).map(o=>Math.hypot(o.x-t.x,o.y-t.y))); close+=clamp((.24-nn)/.24); }
  });
  const quadrant=1-q.reduce((s,v)=>s+Math.abs(v/n-.25),0)/1.5;
  const radial=clamp(1-Math.abs(inner/n-.25)*.7-Math.hypot(cx,cy));
  const clustering=close/n, margin=edge/n;
  const side=Math.max(Math.abs(cx),Math.abs(cy))>.16 ? Math.abs(cx)>Math.abs(cy)?(cx<0?'ซ้าย':'ขวา'):(cy<0?'บน':'ล่าง') : null;
  return {score:pct(.35*quadrant+.3*radial+.25*(1-clustering)+.1*(1-margin)),side,quadrants:q,radial,clustering,margin,dots};
}
/** Pure critic: five measured dimensions, weighted 32 / 24 / 18 / 16 / 10. */
export function evaluatePizza(P, craving = null) {
  const C=craving || {vector:[.7,.4,.25,.65,0,.7,.6],constraints:[],forbidden:[],bakeTarget:.96,moodName:'ริมบึง'};
  const tops=P.toppings||[], vector=pizzaVector(P), spatial=spatialBalance(P), constraints=C.constraints||[];
  let alignment=cosine(vector,C.vector);
  const misses=[];
  if(tops.some(t=>(C.forbidden||[]).includes(t.type))) { alignment-=.3; misses.push('ขอไม่เผ็ด แต่เจอพริก'); }
  if(constraints.includes('colorful') && new Set(tops.map(t=>t.type)).size<3) {alignment-=.12;misses.push('อยากได้สีเพิ่มอีกนิด');}
  const wish=MOOD_TOPS[C.mood]; if(wish && !tops.some(t=>wish[0].includes(t.type))) {alignment-=.15;misses.push(wish[1]);}
  if(C.want) { const miss=Object.keys(C.want).filter(k=>!tops.some(t=>t.type===k)); if(miss.length) { alignment-=.1*miss.length; misses.push('ยังขาด'+miss.map(k=>NAMES[k]||'').join(' ')); } }
  const sauce=clamp(P.sauceCov||0), cheese=clamp(P.cheeseCov||0), extra=clamp(P.cheese2||0);
  let harmony=clamp(.45*sauce+.45*cheese+.1*(1-Math.abs(sauce-cheese))-(P.spill||0)*.015);
  const ratio=cheese*(1+extra*.8)/Math.max(.15,sauce), wantedRatio=constraints.includes('cheesy')?1.6:1;
  harmony*=1-clamp(Math.abs(ratio-wantedRatio)-.3)*.25;
  if(constraints.includes('cheesy')) {harmony*=.7+.3*extra;if(extra<.5)misses.push('ชีสยังไม่เยอะตามใจ');}
  const bake=P.bake||0, precision=bake>1.2?0:clamp(1-Math.max(0,Math.abs(bake-C.bakeTarget)-.04)/.45);
  const cuts=P.cuts||[], rays=cuts.flatMap(k=>[k.ang%Math.PI,k.ang%Math.PI+Math.PI]).sort((a,b)=>a-b);
  let even=0;
  if(rays.length) {const ideal=2*Math.PI/rays.length; const dev=rays.reduce((s,a,i)=>s+Math.abs((rays[(i+1)%rays.length]+(i===rays.length-1?2*Math.PI:0)-a)-ideal),0)/(2*Math.PI);
    even=clamp(1-dev)*clamp(1-cuts.reduce((s,k)=>s+Math.abs(k.off||0),0)/cuts.length*2);}
  const breakdown=[['flavor','รสตรงใจ',pct(alignment),.32],['spatial','จัดวางสวย',spatial.score,.24],['harmony','ซอสชีสลงตัว',pct(harmony),.18],['bake','อบพอดี',pct(precision),.16],['slice','หั่นเท่ากัน',pct(even),.1]].map(([id,label,score,weight])=>({id,label,score,weight}));
  const counts={};tops.forEach(t=>counts[t.type]=(counts[t.type]||0)+1);
  // r32: an order with a recipe (the daily ones) is checked piece by piece: 3 points for each missing or extra piece (30 at most), 8 for a wrong slice number
  let off=0;
  if(C.secret&&C.need) { const d=Object.fromEntries([...new Set([...Object.keys(C.need),...Object.keys(counts)])].map(k=>[k,(counts[k]||0)-(C.need[k]||0)])), lack=Object.keys(d).filter(k=>d[k]<0), more=Object.keys(d).filter(k=>d[k]>0);
    off=Math.min(30,3*Object.values(d).reduce((s,v)=>s+Math.abs(v),0));
    if(lack.length&&!misses.some(m=>m.startsWith('ยังขาด'))) misses.push('ยังขาด'+lack.map(k=>`${NAMES[k]||k} ${-d[k]} ชิ้น`).join(' ')); else if(more.length) misses.push('มี'+(NAMES[more[0]]||more[0])+'เกินมา');
    if(cuts.length&&C.slices&&cuts.length*2!==C.slices) {off+=8;misses.push(`อยากได้ ${C.slices} ชิ้น`);} }
  const total=Math.max(0,Math.min(bake>1.2?64:100,Math.round(breakdown.reduce((s,d)=>s+d.score*d.weight,0))-off));
  const main=Object.keys(counts).sort((a,b)=>counts[b]-counts[a]).slice(0,2).map(t=>NAMES[t]||'').join('');
  const dishName=`พิซซ่า${main||(sauce>.1?'ซอส':'แป้ง')}${cheese>.5?'ชีส':''}${bake>1.2?'เกรียม':bake>=1?'กรอบ':'อุ่น'}${C.moodName||'ริมบึง'}`;
  const placement = !tops.length ? '… ถาดยังโล่งรอหน้าอร่อย' : tops.length === 1 ? 'ยังมีที่ให้เพื่อนอีกเยอะ' : spatial.side ? `กองทาง${spatial.side}จนปีกเอียง` : spatial.score >= 75 ? 'กระจายสวยทั่วถาด' : 'ยังเกาะกลุ่มชิดกัน';
  const bakeFact = bake > 1.2 ? 'ขอบเกรียมจนขอพัด' : precision < .65 ? (bake < C.bakeTarget ? (C.bakeTarget >= 1 ? 'ขอกรอบแต่ยังนุ่มอยู่' : 'ยังอบนุ่มไม่ถึงใจ') : 'อบกรอบเกินใจไปนิด') : bake >= 1 ? 'ขอบกรอบเคี้ยวเพลิน' : 'อบนุ่มอุ่นพอดี';
  const detail = misses[0] || (extra > .5 ? 'ชีสใจป้ำจนปีกสั่น' : bakeFact);
  return {total,dishName,review:`${tops.length} ชิ้น${placement} · ${detail}ก๊าบ`,breakdown,vector,alignment:pct(alignment),spatial,misses,slices:cuts.length*2};
}
const PROFILE_KEY='dkp.ai.director.v1';
export class Director {
  constructor(storage) {
    if(arguments.length===0) { try { storage=globalThis.localStorage; } catch { /* blocked storage: keep a session profile */ } }
    this.storage=storage; this.profile={speed:.5,generosity:.5,spatialArtistry:.5,accuracy:.5,favoriteToppings:{},ordersSeen:0,archetype:'เชฟมือใหม่ขี้สงสัย'};
    try {const p=JSON.parse(storage?.getItem(PROFILE_KEY)||'null');if(p&&typeof p==='object'){for(const k of ['speed','generosity','spatialArtistry','accuracy'])if(Number.isFinite(p[k]))this.profile[k]=clamp(p[k]);this.profile.ordersSeen=Math.max(0,Math.floor(Number(p.ordersSeen)||0));this.profile.favoriteToppings=Object.fromEntries(Object.entries(p.favoriteToppings||{}).filter(([k,v])=>NAMES[k]&&Number.isFinite(v)&&v>=0));this.classify();}}catch{/* private storage */}
  }
  classify(){const p=this.profile;p.archetype=p.ordersSeen<2?'เชฟมือใหม่ขี้สงสัย':p.spatialArtistry>.72?'เชฟสายละเมียด':p.generosity>.7?'เชฟสายใจป้ำ':p.speed>.7?'เชฟสายสปีด':'เชฟสายอบอุ่น';}
  adaptation(){const p=this.profile;return {patience:+clamp(1.15-p.speed*.3,.85,1.15).toFixed(3),complexity:p.ordersSeen<2?2:p.accuracy>.8?4:p.accuracy>.6?3:2,hint:p.spatialArtistry<.6?'ลองแบ่งหน้าให้ครบสี่มุมนะ':p.accuracy<.6?'ค่อย ๆ อบให้หอมก็ได้นะ':'เชฟลองเล่นสีหน้าพิซซ่าดูสิ'};}
  update(P,critic,{seconds=90,accuracy=critic.total/100}={}){const p=this.profile, observations={speed:clamp(1-seconds/180),generosity:clamp((P.toppings||[]).length/16+(P.cheese2||0)*.25),spatialArtistry:critic.spatial.score/100,accuracy:clamp(accuracy)};
    for(const k in observations)p[k]=p[k]*.75+observations[k]*.25;
    (P.toppings||[]).forEach(t=>{if(NAMES[t.type])p.favoriteToppings[t.type]=(p.favoriteToppings[t.type]||0)+1;});p.ordersSeen++;this.classify();try{this.storage?.setItem(PROFILE_KEY,JSON.stringify(p));}catch{/* gameplay continues without persistence */}return this.profile;
  }
}
export const PondAI={generateCravingOrder,evaluatePizza,pizzaVector,spatialBalance,Director,FLAVORS,dimensions:['อูมามิ / savory','หวาน / sweet','ควัน / smoky','สด / fresh','เผ็ด / spicy','ชีส / cheesy','กรอบ / crispy']};
if(typeof window!=='undefined')window.PondAI=PondAI;
