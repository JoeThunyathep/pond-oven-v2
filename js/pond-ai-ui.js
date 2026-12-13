import { PondAI } from './pond-ai.js?v=20261211r12';
// Native viewport drawer: independent of the game's scaled 390px stage.
export function createBrain(read, force) {
  const button=document.createElement('button');button.id='ai-brain-button';button.className='ai-quiet hide';button.textContent='✦ AI Brain';button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','ai-brain');
  const drawer=document.createElement('aside');drawer.id='ai-brain';drawer.className='hide';drawer.setAttribute('aria-label','AI Brain · สมุดชิมริมบึง');
  drawer.innerHTML=`<div class="ai-brain-head"><span>✦ AI Brain <small>สมุดชิมริมบึง · on-device</small></span><button id="ai-brain-close" aria-label="ปิด AI Brain">×</button></div><button id="ai-secret-open" class="ai-quiet ai-secret-open">✦ เปิดเมนูลับ AI <small>สั่งตามใจกรรมการ</small></button><div class="ai-legend">ความอยาก <i></i> · พิซซ่าจริง <i></i> <span id="ai-alignment"></span></div><div id="ai-vectors"></div><div class="ai-spatial"><svg id="ai-dotmap" viewBox="-1.1 -1.1 2.2 2.2" aria-label="ตำแหน่งหน้าพิซซ่าจริง"></svg><span>จัดวางสวย <span id="ai-spatial-score"></span><small id="ai-spatial-note"></small></span></div><div id="ai-director"></div><footer>AI Disclosure · on-device Flavor & Spatial Taste Engine + Adaptive Player Director<br>คำนวณในเบราว์เซอร์ · ไม่ใช้อินเทอร์เน็ตหรือโมเดลภายนอก<br>ทีมใช้ AI ช่วยผลิต: code · Claude Code; art · Codex/ChatGPT image gen และทีมปรับแก้</footer>`;
  document.body.append(button,drawer);
  let opened=false,last='',lastMode,lastScene,lastTop;
  const close=()=>{if(!opened)return;opened=false;drawer.classList.add('hide');button.setAttribute('aria-expanded','false');button.focus();};
  button.onclick=()=>{opened=!opened;drawer.classList.toggle('hide',!opened);button.setAttribute('aria-expanded',String(opened));last='';update();if(opened)drawer.querySelector('button').focus();};
  drawer.querySelector('button').onclick=close;
  drawer.querySelector('#ai-secret-open').onclick=()=>{close();document.dispatchEvent(new CustomEvent('pond:secret'));};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&opened){e.stopPropagation();close();}});
  const toggle=document.querySelector('#ai-craving-toggle');toggle.onclick=()=>force(toggle.getAttribute('aria-pressed')!=='true');
  function update(){const data=read(opened), active=['dough','sauce','cheese','toppings','oven','slice','result'].includes(data.scene) && !document.body.classList.contains('tut-on');
    if(lastTop!==data.faceBottom) { lastTop=data.faceBottom; drawer.style.setProperty('--ai-panel-top',(lastTop||116)+'px'); button.style.setProperty('--ai-button-top',(lastTop||12)+'px'); }
    if(lastScene!==data.scene) {lastScene=data.scene;button.dataset.scene=data.scene;}
    button.classList.toggle('hide',!active);if(!active&&opened)close();
    if(lastMode!==data.forced) {lastMode=data.forced;toggle.setAttribute('aria-pressed',String(data.forced));toggle.innerHTML=`<svg class="smi" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c.7 4.6 2.9 6.8 7.5 7.5-4.6.7-6.8 2.9-7.5 7.5-.7-4.6-2.9-6.8-7.5-7.5 4.6-.7 6.8-2.9 7.5-7.5Z" fill="#F2C45A" stroke="#6B3E2A" stroke-width="1.3" stroke-linejoin="round"/><path d="M19 16.5v4M17 18.5h4" stroke="#5F7A4A" stroke-width="1.4" stroke-linecap="round"/></svg> โหมดออเดอร์ตามอารมณ์ · ${data.forced?'เปิด':'ปิด'}`;}
    toggle.classList.toggle('hide', !!data.craving);
    if(!opened||!data.pizza)return;
    const sig=JSON.stringify([data.pizza,data.craving,data.profile]);if(sig===last)return;last=sig;
    const c=PondAI.evaluatePizza(data.pizza,data.craving), target=data.craving?.vector||[.7,.4,.25,.65,0,.7,.6];
    document.querySelector('#ai-alignment').textContent=`ตรงใจ ${c.alignment}%`;
    document.querySelector('#ai-vectors').innerHTML=PondAI.dimensions.map((label,i)=>`<div class="ai-vector"><span>${label}</span><div class="ai-pair"><i style="width:${target[i]*100}%"></i><i style="width:${c.vector[i]*100}%"></i></div><small>${Math.round(target[i]*100)} / ${Math.round(c.vector[i]*100)}</small></div>`).join('');
    document.querySelector('#ai-spatial-score').textContent=c.spatial.score+'%';
    document.querySelector('#ai-spatial-note').textContent=c.spatial.side?`หน้าเอนไปทาง${c.spatial.side}`:`${data.pizza.toppings.length} ชิ้น · พิกัดจริง`;
    document.querySelector('#ai-dotmap').innerHTML=`<circle r="1" fill="#F8E6C4" stroke="#8e6c50" stroke-width=".04"/><path d="M-1 0H1M0-1V1" stroke="#b49b7b" stroke-width=".025"/>`+c.spatial.dots.map(t=>`<circle cx="${t.x}" cy="${t.y}" r=".08" fill="#789572"/>`).join('');
    const p=data.profile,A=data.adaptation;
    document.querySelector('#ai-director').innerHTML=`<div class="ai-director-title">${p.archetype} <small>ชิมแล้ว ${p.ordersSeen} ถาด</small></div><div class="ai-style">${[['speed','สปีด'],['generosity','ใจป้ำ'],['spatialArtistry','ศิลป์'],['accuracy','แม่น']].map(([k,l])=>`<label>${l}<meter min="0" max="1" value="${p[k]}"></meter><small>${Math.round(p[k]*100)}%</small></label>`).join('')}</div><div class="ai-adaptation">อดทน ×${A.patience.toFixed(2)} · ความอยาก ${A.complexity} ข้อ<br>${A.hint}</div>`;
  }
  return {update,close};
}
export function criticMarkup(critic){return `<div class="ai-taste-title">AI ลิ้มรสพบว่า… · Taste & Craft · on-device</div><div class="ai-taste-bars">${critic.breakdown.map(d=>`<div><span>${d.label}</span><i><em style="width:${d.score}%"></em></i><span>${d.score}</span></div>`).join('')}</div>`;}
