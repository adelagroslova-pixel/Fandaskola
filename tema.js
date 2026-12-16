// Engine tématu: z dat v window.TEMA postaví záložky Výprava, Přehled, Plán, Výpisky, Test, Kartičky, Tahák a Poznámky.
// Úlohy:  ['v', skupina, otázka, správně, [špatně…], vysvětlení]   výběr z možností
//         ['p', skupina, otázka, [správné varianty], vysvětlení]   psaní odpovědi
// Třídění: {s, q, m:[možnosti], w:[[slovo, index správné možnosti, vysvětlení?]…]}
(function(){
'use strict';
const T=window.TEMA,H=window.HRA,PFX='f-'+T.id+'-';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function load(k,d){try{const v=JSON.parse(localStorage.getItem(PFX+k));return v==null?d:v}catch(e){return d}}
function save(k,v){try{localStorage.setItem(PFX+k,JSON.stringify(v))}catch(e){}}
function mix(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function hash(s){let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return (h>>>0).toString(36)}
const SK=T.skupiny||['Vše'];
if(T.barva)document.documentElement.style.setProperty('--c',T.barva);

// ---------- úlohy ----------
const ITEMS=[],BYID={};
function addItem(it){it.id='i'+hash(it.t+'|'+it.q+'|'+it.s);if(BYID[it.id])return;BYID[it.id]=it;ITEMS.push(it)}
(T.ulohy||[]).forEach(u=>{
 if(u[0]==='v')addItem({t:'v',s:u[1],q:u[2],a:u[3],o:u[4],x:u[5]||'',h:u[6]||''});
 else addItem({t:'p',s:u[1],q:u[2],a:[].concat(u[3]),x:u[4]||'',h:u[5]||''});
});
(T.trideni||[]).forEach(g=>g.w.forEach(w=>addItem({t:'v',s:g.s,q:'<b>'+w[0]+'</b> – '+g.q,a:g.m[w[1]],o:g.m.filter((x,i)=>i!==w[1]),x:w[2]||'',h:g.h||'',fix:g.m})));

let ST=load('st',{});
const INT=[0,1,2,4,7,14];
function today(){return H.today()}
function mastered(it){const r=ST[it.id];return r&&r.b>=2}
function record(it,ok){
 const r=ST[it.id]||{b:0,d:0,n:0,w:0},t=today();
 r.n++;if(ok){if(r.t!==t||r.b===0)r.b=Math.min(r.b+1,5);r.d=t+INT[r.b]}else{r.b=0;r.w++;r.d=t+1}
 r.t=t;
 ST[it.id]=r;save('st',ST);
}
function daysLeft(){if(!T.datum)return null;const d=new Date(T.datum+'T12:00:00');return H.today(d)-today()}
function dateTxt(){if(!T.datum)return '';const d=new Date(T.datum+'T12:00:00');return ['ne','po','út','st','čt','pá','so'][d.getDay()]+' '+d.getDate()+'. '+(d.getMonth()+1)+'.'}

function planRound(){
 const t=today(),SIZE=T.velikost||10,seen=ITEMS.filter(i=>ST[i.id]);
 const wrong=mix(seen.filter(i=>ST[i.id].b===0&&ST[i.id].d<=t));
 const due=seen.filter(i=>ST[i.id].b>0&&ST[i.id].d<=t).sort((a,b)=>ST[a.id].b-ST[b.id].b);
 const fresh=mix(ITEMS.filter(i=>!ST[i.id]));
 let nNew=T.noveDenne||6;const dl=daysLeft();
 if(dl!=null&&dl>0)nNew=Math.max(nNew,Math.ceil(fresh.length/dl));
 let pick=wrong.slice(0,SIZE-3);
 pick=pick.concat(fresh.slice(0,Math.min(nNew,SIZE-pick.length)));
 pick=pick.concat(due.filter(i=>!pick.includes(i)).slice(0,SIZE-pick.length));
 if(pick.length<SIZE)pick=pick.concat(fresh.filter(i=>!pick.includes(i)).slice(0,SIZE-pick.length));
 if(pick.length<SIZE)pick=pick.concat(mix(seen.filter(i=>!pick.includes(i))).slice(0,SIZE-pick.length));
 return mix(pick);
}
function counts(){const t=today();let rep=0,bad=0;ITEMS.forEach(i=>{const r=ST[i.id];if(r&&r.d<=t){rep++;if(r.b===0)bad++}});return{rep,bad,fresh:ITEMS.filter(i=>!ST[i.id]).length}}

// ---------- kostra stránky ----------
const VIEWS=[['vyprava','⛏ Výprava'],['prehled','Přehled'],['plan','Plán'],['vypisky','Výpisky'],['test','Test'],['karticky','Kartičky'],['tahak','Tahák'],['poznamky','Poznámky']]
 .filter(v=>v[0]==='vyprava'||v[0]==='test'||v[0]==='karticky'||v[0]==='poznamky'||(v[0]==='prehled'&&T.prehled)||(v[0]==='plan'&&T.plan)||(v[0]==='vypisky'&&T.vypisky)||(v[0]==='tahak'&&T.tahak));
if(T.ustni)VIEWS.unshift(['ustni','🎤 Zkoušení']);
document.title=T.nazev+' – Fandova škola';
document.body.insertAdjacentHTML('afterbegin',`<div class="top"><div class="in">
 <button type="button" id="home" class="home" hidden>◀ Všechny předměty</button>
 <h1 class="ttl">${esc(T.nazev)}<small>${esc(T.predmet)}${T.datum?' · písemka '+dateTxt():T.kdy?' · '+esc(T.kdy):''}</small></h1>
 <div class="hud" data-hud></div>
 <nav class="tabs" aria-label="Záložky">${VIEWS.map(v=>`<button type="button" data-go="${v[0]}">${v[1]}</button>`).join('')}</nav>
</div></div>
<main>${VIEWS.map(v=>`<section class="view" id="v-${v[0]}"></section>`).join('')}<p class="note">${esc(T.zdroj||'')}</p></main>`);
H.render();

// ---------- výprava ----------
function drawStart(){
 const c=counts(),dl=daysLeft(),el=$('#v-vyprava');
 const bySk=SK.map((n,i)=>{const its=ITEMS.filter(x=>x.s===i);return its.length?{n,i,all:its.length,ok:its.filter(mastered).length}:null}).filter(Boolean);
 const sv=savedRound('vyprava');
 el.innerHTML=resumeBox('vyprava')+`<div class="panel"><h2>⛏ Denní výprava</h2>
 <p>${T.velikost||10} úloh, asi 5 minut. Za správnou odpověď dostaneš XP. Chyby se ti vrátí ještě v tomhle kole a pak znovu zítra.</p>
 ${dl!=null?`<p><b>${dl>1?'Písemka je za '+dl+' dní':dl===1?'Písemka je zítra!':dl===0?'Písemka je dnes!':'Písemka už byla – opakuj, ať to nezapomeneš.'}</b></p>`:''}
 <p class="note">Čeká na tebe ${c.rep} opakování${c.bad?` (z toho ${c.bad} chyb)`:''} a ${c.fresh} nových úloh.</p>
 <button class="btn ${sv?'':'go '}big" id="goRound">${sv?'Začít novou výpravu':'▶ Začít výpravu'}</button>
 ${c.bad?'<div class="row"><button class="btn gold" id="goBad">Opravit chyby ('+c.bad+')</button></div>':''}
 </div>
 <div class="panel"><h3>Co už umíš</h3>${bySk.map(b=>`<p class="lbl">${esc(b.n)} <span class="note">${b.ok} z ${b.all}</span></p><div class="xpbar" style="height:12px"><i style="width:${Math.round(b.ok/b.all*100)}%"></i></div>`).join('')}
 <p class="note" style="margin-top:12px">Úloha je „umím“, když ji dvakrát po sobě zodpovíš správně v různé dny.</p>
 <div class="row"><button class="btn" id="sndBtn">${H.soundOn()?'🔊 Zvuk zapnutý':'🔇 Zvuk vypnutý'}</button></div></div>`;
 $('#goRound').onclick=()=>runRound(planRound(),'vyprava');
 const rs=$('#resume-vyprava');if(rs)rs.onclick=()=>resumeRound('vyprava');
 const gb=$('#goBad');if(gb)gb.onclick=()=>{const t=today();runRound(mix(ITEMS.filter(i=>ST[i.id]&&ST[i.id].b===0)).slice(0,15),'vyprava')};
 $('#sndBtn').onclick=()=>{H.setSound(!H.soundOn());drawStart()};
}

let R=null;
function runRound(list,mode,host){
 if(!list.length){H.toast('Hotovo','Teď tu nic nečeká.');return}
 R={list:list.map(it=>({it,st:''})),queue:list.map((it,i)=>i),mode,host:host||(mode==='test'?'#v-test':'#v-vyprava'),ok:0,xp:0,combo:0,wrong:[],retried:{},hinted:{}};
 saveRound();reportHub();
 ask();
}
// rozdělané kolo se ukládá po každé odpovědi (synchronizuje se i na jiná zařízení)
function saveRound(){
 if(!R)return;
 save('kolo-'+R.mode,{ids:R.list.map(r=>r.it.id),st:R.list.map(r=>r.st),queue:R.queue,ok:R.ok,xp:R.xp,combo:R.combo,wrong:R.wrong.map(i=>i.id),retried:R.retried,hinted:R.hinted,sk:R.sk,draft:R.draft||null});
 reportHub();
}
function savedRound(mode){
 const k=load('kolo-'+mode,null);
 if(!k||!k.ids||!k.queue||!k.queue.length||!k.ids.every(id=>BYID[id]))return null;
 return k;
}
function dropRound(mode){try{localStorage.removeItem(PFX+'kolo-'+mode)}catch(e){}}
function resumeRound(mode){
 const k=savedRound(mode);if(!k){mode==='test'?drawTest():drawStart();return}
 R={list:k.ids.map((id,i)=>({it:BYID[id],st:k.st[i]||''})),queue:k.queue,mode,host:mode==='test'?'#v-test':'#v-vyprava',ok:k.ok||0,xp:k.xp||0,combo:k.combo||0,
  wrong:(k.wrong||[]).map(id=>BYID[id]).filter(Boolean),retried:k.retried||{},hinted:k.hinted||{},sk:k.sk,draft:k.draft||null};
 ask();
}
function resumeBox(mode){
 const k=savedRound(mode);if(!k)return '';
 const done=k.st.filter(Boolean).length;
 return `<div class="panel saved"><h3>⏸ ${mode==='test'?'Rozdělaný test':'Rozdělaná výprava'}</h3>
 <p>Máš hotovo ${done} z ${k.ids.length}. Všechno je uložené, můžeš pokračovat tam, kde jsi skončil.</p>
 <button class="btn go big" id="resume-${mode}">▶ Pokračovat</button></div>`;
}
function hintOf(it){return it.h||(T.napovedy&&T.napovedy[it.s])||''}
function Q(sel){return R?$(R.host).querySelector(sel):null}
function blocksHtml(cur){return '<div class="blocks" aria-hidden="true">'+R.list.map((r,i)=>`<i class="${r.st}${i===cur?' now':''}"></i>`).join('')+'</div>'}
// T.velkaPismena: psané odpovědi rozlišují velká a malá písmena
function norm(s,ci){s=String(s);if(!T.velkaPismena||ci)s=s.toLowerCase();return s.replace(/[.!?„“"]/g,'').replace(/\s+/g,' ').trim()}
function ask(){
 const host=$(R.host);
 if(!R.queue.length)return finishRound();
 const idx=R.queue[0],rec=R.list[idx],it=rec.it,done=R.list.filter(r=>r.st).length;
 let body;
 if(it.t==='v'){
  const opts=it.fix?it.fix.slice():mix([it.a].concat(it.o));
  const short=opts.every(o=>String(o).length<=16);
  body=`<div class="opts ${opts.length>4?'many':short&&opts.length<=4?'two':''}">${opts.map(o=>`<button type="button" class="opt">${o}</button>`).join('')}</div>`;
 }else{
  body=`<form class="inp" id="pf" autocomplete="off"><input id="pin" type="text" inputmode="text" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Odpověď"><button class="btn go" type="submit">Zkontrolovat</button></form>`;
 }
 host.innerHTML=`<div class="panel" id="qp">${blocksHtml(idx)}<div class="qmeta"><span>${done} z ${R.list.length}</span><span>${esc(SK[it.s]||'')}</span></div>
 <p class="q">${it.q}</p><div id="hbx"></div>${body}<div id="fbx"></div>
 <div class="row"><button class="btn" id="quit" type="button">⏸ Uložit a odejít</button>${hintOf(it)&&!R.hinted[idx]?'<button class="btn gold" id="hintBtn" type="button">💡 Nápověda</button>':''}</div></div>`;
 if(R.hinted[idx])Q('#hbx').innerHTML=`<div class="fb hint"><b>💡 Nápověda:</b> ${hintOf(it)}</div>`;
 const hb=Q('#hintBtn');if(hb)hb.onclick=()=>{R.hinted[idx]=1;saveRound();Q('#hbx').innerHTML=`<div class="fb hint"><b>💡 Nápověda:</b> ${hintOf(it)}</div>`;hb.remove();const f=Q('#pin');if(f)try{f.focus({preventScroll:true})}catch(e){}};
 Q('#quit').onclick=()=>{saveRound();R=null;reportHub();if(host.id==='v-test')drawTest();else drawStart();window.scrollTo(0,0);H.toast('Uloženo','Příště můžeš pokračovat.')};
 if(it.t==='v'){
  const bs=[...host.querySelectorAll('.opt')];
  bs.forEach(b=>b.onclick=()=>{
   const good=b.textContent===String(it.a).replace(/<[^>]+>/g,'')||b.innerHTML===it.a;
   bs.forEach(x=>{x.disabled=true;if(x.textContent===String(it.a).replace(/<[^>]+>/g,''))x.classList.add('ok')});
   if(!good)b.classList.add('bad');
   answered(good,b);
  });
 }else{
  const f=Q('#pf'),inp=Q('#pin');
  if(R.draft&&R.draft.i===idx)inp.value=R.draft.v;
  inp.oninput=()=>{R.draft={i:idx,v:inp.value};clearTimeout(R.dt);R.dt=setTimeout(saveRound,400)};
  setTimeout(()=>{try{inp.focus({preventScroll:true})}catch(e){}},60);
  f.onsubmit=e=>{e.preventDefault();
   const v=norm(inp.value);if(!v){inp.focus();return}
   const good=it.a.some(a=>norm(a)===v);
   R.caseNote=!good&&T.velkaPismena&&it.a.some(a=>norm(a,1)===norm(v,1));
   inp.disabled=true;f.querySelector('button').disabled=true;
   answered(good,f);
  };
 }
}
function answered(good,el){
 const idx=R.queue[0],rec=R.list[idx],it=rec.it,first=!R.retried[idx],test=R.mode==='test';
 record(it,good);
 let gain=0;
 if(good){
  R.ok+=first?1:0;R.combo++;
  gain=test?(R.hinted[idx]?3:5):first?(R.hinted[idx]?6:10):4;
  rec.st=first?'ok':'fix';H.beep('ok');
  if(!test&&R.combo%5===0){gain+=15;H.beep('combo');H.toast('KOMBO ×'+R.combo,'+15 XP navíc')}
 }else{
  R.combo=0;rec.st='bad';H.beep('bad');const p=Q('#qp');p.classList.add('shake');setTimeout(()=>p.classList.remove('shake'),300);
  if(!R.wrong.includes(it))R.wrong.push(it);
 }
 if(gain){R.xp+=gain;H.addXP(gain,el)}
 const ans=it.t==='p'?it.a[0]:it.a;
 const hb2=Q('#hintBtn');if(hb2)hb2.remove();
 const fb=Q('#fbx');
 fb.innerHTML=`<div class="fb ${good?'ok':'bad'}"><b>${good?'Správně!':'Ještě ne.'}</b> ${good?'':(R.caseNote?'<b>Pozor na velké a malé písmeno!</b> ':'')+'Správně je: <b>'+ans+'</b>. '}${it.x||''}</div>`;
 R.queue.shift();if(!good&&!test&&!R.retried[idx]){R.retried[idx]=1;R.queue.splice(Math.min(3,R.queue.length),0,idx)}
 R.draft=null;R.caseNote=false;saveRound();
 const next=()=>ask();
 if(!good&&it.t==='p'&&!test){
  // musí správnou odpověď jednou opsat
  fb.insertAdjacentHTML('beforeend',`<form class="inp" id="cf" autocomplete="off" style="margin-top:10px"><input id="cin" type="text" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Opiš správně: ${esc(ans)}" aria-label="Opiš správnou odpověď"><button class="btn gold" type="submit">Opsáno</button></form>`);
  const cf=Q('#cf'),cin=Q('#cin');setTimeout(()=>{try{cin.focus({preventScroll:true})}catch(e){}},60);
  cf.onsubmit=e=>{e.preventDefault();if(it.a.some(a=>norm(a)===norm(cin.value)))next();else{cin.value='';cin.placeholder='Ještě jednou: '+ans;cf.classList.add('shake');setTimeout(()=>cf.classList.remove('shake'),300)}};
  return;
 }
 fb.insertAdjacentHTML('beforeend',`<div class="row"><button class="btn go big" id="nx" type="button">${R.queue.length?'Dál ▶':'Výsledek ▶'}</button></div>`);
 const nx=Q('#nx');nx.onclick=next;
 try{nx.scrollIntoView({block:'nearest'})}catch(e){}
}
function finishRound(){
 const host=$(R.host),n=R.list.length,test=R.mode==='test';
 dropRound(R.mode);
 let gems=0,html='';
 if(test){
  const p=Math.round(R.ok/n*100),z=p>=90?1:p>=75?2:p>=50?3:p>=30?4:5;
  const msg=['','Výborně, to umíš!','Chvalitebně – jen pár drobností.','Dobře, ale zopakuj chyby.','Projdi si výpisky a zkus to znovu.','Zatím to nejde – nejdřív výpisky, pak znovu.'][z];
  if(n>=10){const best=load('best',{}),k=String(R.sk);if(!(best[k]>=p)){best[k]=p;save('best',best)}if(z===1)gems=2;else if(z===2)gems=1}
  html=`<div class="res">${R.ok} / ${n}</div><p style="font-size:20px"><b>${p} % · známka ${z}</b> – ${msg}</p>`;
 }else{
  if(H.task('vy')){gems=1;H.addXP(20)}
  if(H.dayDone())H.addXP(20);
  html=`<h2>Výprava dokončena!</h2>${blocksHtml(-1)}<p>Napoprvé správně ${R.ok} z ${n}.${R.wrong.length?' Úlohy s chybou se ti vrátí zítra.':' Bez chyby, paráda!'}</p>`;
 }
 html+=`<div class="reward"><span class="x">+${R.xp} XP</span>${gems?`<span class="d">+${gems} ${gems===1?'krystal':'krystaly'}</span>`:''}<span>🔥 ${H.streak()} ${H.streak()===1?'den':H.streak()>=2&&H.streak()<=4?'dny':'dní'} v řadě</span></div>`;
 if(R.wrong.length)html+=`<div class="miss"><b>Na tohle se podívej:</b><ol>${R.wrong.map(it=>`<li>${it.q}<br>Správně: <em>${it.t==='p'?it.a[0]:it.a}</em></li>`).join('')}</ol></div>`;
 const w=R.wrong.slice();
 html+=`<div class="row">${w.length?'<button class="btn gold" id="rw">Zopakovat jen chyby</button>':''}<button class="btn go" id="again">${test?'Nový test':'Další výprava'}</button><button class="btn" id="back">◀ Zpět</button></div>`;
 host.innerHTML=`<div class="panel">${html}</div>`;
 if(gems)H.addGems(gems,test?'Výborný test!':'Výprava splněna');
 const mode=R.mode,sk=R.sk,rw=Q('#rw');
 if(rw)rw.onclick=()=>{runRound(mix(w),mode);if(R)R.sk=sk};
 Q('#again').onclick=()=>{if(test)drawTest();else runRound(planRound(),'vyprava')};
 Q('#back').onclick=()=>{R=null;test?drawTest():drawStart()};
 window.scrollTo(0,0);reportHub();
}

// ---------- test ----------
let tcfg={s:-1,n:10};
function drawTest(){
 const el=$('#v-test'),best=load('best',{});
 const pool=ITEMS.filter(i=>tcfg.s<0||i.s===tcfg.s);
 const svt=savedRound('test');
 el.innerHTML=resumeBox('test')+`<div class="panel"><h2>Test nanečisto</h2><p>Jako ve škole: na konci dostaneš známku. Za jedničku 2 krystaly, za dvojku 1.</p>
 <p class="lbl">Co zkoušet</p><div class="chips" id="tsk"><button class="chip" data-s="-1" aria-pressed="${tcfg.s<0}">Vše</button>${SK.map((n,i)=>ITEMS.some(x=>x.s===i)?`<button class="chip" data-s="${i}" aria-pressed="${tcfg.s===i}">${esc(n)}</button>`:'').join('')}</div>
 <p class="lbl">Počet otázek</p><div class="chips" id="tn">${[10,20,0].map(n=>`<button class="chip" data-n="${n}" aria-pressed="${tcfg.n===n}">${n||'všechny'}</button>`).join('')}</div>
 <button class="btn ${svt?'':'go '}big" id="tgo">${svt?'Spustit nový test':'▶ Spustit test'}</button>
 <p class="note">K dispozici ${pool.length} otázek${best[String(tcfg.s)]!=null?` · nejlepší výsledek: ${best[String(tcfg.s)]} %`:''}.</p></div>`;
 $('#tsk').onclick=e=>{const b=e.target.closest('[data-s]');if(b){tcfg.s=+b.dataset.s;drawTest()}};
 $('#tn').onclick=e=>{const b=e.target.closest('[data-n]');if(b){tcfg.n=+b.dataset.n;drawTest()}};
 $('#tgo').onclick=()=>{runRound(mix(pool).slice(0,tcfg.n||undefined),'test');if(R){R.sk=tcfg.s;saveRound()}};
 const rt=$('#resume-test');if(rt)rt.onclick=()=>resumeRound('test');
}

// ---------- kartičky ----------
const CARDS=(T.karticky||[]).map(c=>({id:'c'+hash(c[0]),f:c[0],a:c[1],s:c[2]==null?-1:c[2]}));
if(!CARDS.length)ITEMS.filter(i=>i.t==='v'&&!i.fix).forEach(i=>CARDS.push({id:'c'+i.id,f:i.q,a:i.a+(i.x?'<div class="note" style="color:#5a4a2a;font-weight:400;margin-top:6px">'+i.x+'</div>':''),s:i.s}));
let FC=load('fc',{}),fcs=-1,deck=[],flip=false;
function fcStart(){deck=mix(CARDS.filter(c=>fcs<0||c.s===fcs)).sort((a,b)=>(FC[a.id]||0)-(FC[b.id]||0));flip=false;fcDraw()}
function fcDraw(){
 const el=$('#v-karticky'),all=CARDS.filter(c=>fcs<0||c.s===fcs),known=all.filter(c=>FC[c.id]>0).length;
 const groups=[...new Set(CARDS.map(c=>c.s))].filter(s=>s>=0);
 const chips=groups.length>1?`<div class="chips" id="fcg"><button class="chip" data-s="-1" aria-pressed="${fcs<0}">Vše</button>${groups.map(s=>`<button class="chip" data-s="${s}" aria-pressed="${fcs===s}">${esc(SK[s]||'')}</button>`).join('')}</div>`:'';
 if(!deck.length){el.innerHTML=`${chips}<div class="panel"><h2>Balíček hotový!</h2><p>Umíš ${known} z ${all.length} kartiček.</p><div class="row"><button class="btn go" id="fcA">Projít znovu</button><button class="btn" id="fcR">Vymazat pokrok</button></div></div>`;
  $('#fcA').onclick=fcStart;$('#fcR').onclick=()=>{all.forEach(c=>delete FC[c.id]);save('fc',FC);fcStart()};}
 else{const c=deck[0];
  el.innerHTML=`${chips}<p class="qmeta" style="color:#ddd"><span>Zbývá ${deck.length}</span><span>Umíš ${known} z ${all.length}</span></p>
  <button class="card" id="card" type="button" aria-live="polite"><div class="tag">${esc(SK[c.s]||T.nazev)}</div><div class="fq">${c.f}</div>${flip?`<div class="fa">${c.a}</div>`:'<span class="hint">Klepni pro odpověď</span>'}</button>
  ${flip?'<div class="fcb"><button class="btn red" id="no">Neumím</button><button class="btn go" id="yes">Umím</button></div>':''}`;
  $('#card').onclick=()=>{flip=!flip;fcDraw()};
  if(flip){$('#yes').onclick=e=>{FC[c.id]=(FC[c.id]||0)+1;save('fc',FC);H.addXP(2,e.currentTarget);deck.shift();flip=false;fcDraw()};
   $('#no').onclick=()=>{FC[c.id]=0;save('fc',FC);deck.shift();deck.splice(Math.min(3,deck.length),0,c);flip=false;fcDraw()};}
 }
 const g=$('#fcg');if(g)g.onclick=e=>{const b=e.target.closest('[data-s]');if(b){fcs=+b.dataset.s;fcStart()}};
}

// ---------- přehled, plán, výpisky, tahák, poznámky ----------
function drawPrehled(){
 if(!T.prehled)return;const dl=daysLeft();
 $('#v-prehled').innerHTML=`${T.datum?`<div class="panel"><h3>Písemka: ${dateTxt()}</h3><p>${dl>0?'Zbývá '+dl+(dl===1?' den':dl<5?' dny':' dní')+'. Každý den jedna výprava a jeden úkol z plánu.':dl===0?'Je to dnes. Hodně štěstí!':'Písemka už byla. Výpravy pomáhají, abys to nezapomněl.'}</p></div>`:''}<div class="book">${T.prehled}</div>`;
}
let DP=load('plan',{});
function drawPlan(){
 if(!T.plan)return;const t=today();
 $('#v-plan').innerHTML=`<p class="lead">Každý den asi 5 minut. Odškrtni, co máš hotové.</p>`+T.plan.map((d,i)=>{
  const isT=d.datum&&H.today(new Date(d.datum+'T12:00:00'))===t,dn=d.ukoly.filter((u,j)=>DP[i+'-'+j]).length;
  return `<div class="day${isT?' today':''}"><h3>${esc(d.den)}${isT?' – dnes':''}<small>${dn}/${d.ukoly.length}</small></h3>${d.ukoly.map((u,j)=>{const id=i+'-'+j,ok=!!DP[id];
   return `<div class="task${ok?' done':''}"><input type="checkbox" id="t${id}" data-id="${id}"${ok?' checked':''}><label for="t${id}">${u[0]}</label>${u[1]?`<button type="button" class="lk" data-go="${u[1]}"${u[2]!=null?` data-arg="${u[2]}"`:''}>Otevřít</button>`:''}</div>`}).join('')}</div>`}).join('');
}
let SEC=load('sec',0);
function drawVypisky(){
 if(!T.vypisky)return;if(SEC>=T.vypisky.length)SEC=0;
 const el=$('#v-vypisky');
 el.innerHTML=`<div class="secnav">${T.vypisky.map((s,i)=>`<button class="chip" data-sec="${i}" aria-pressed="${SEC===i}">${esc(s.nazev)}</button>`).join('')}</div>
 <div class="book" id="secBody"><h2>${esc(T.vypisky[SEC].nazev)}</h2>${T.vypisky[SEC].html}</div>
 <div class="row" style="justify-content:space-between">${SEC>0?`<button class="btn" data-sec="${SEC-1}">◀ ${esc(T.vypisky[SEC-1].nazev)}</button>`:'<span></span>'}${SEC<T.vypisky.length-1?`<button class="btn go" data-sec="${SEC+1}">${esc(T.vypisky[SEC+1].nazev)} ▶</button>`:`<button class="btn go" data-go="vyprava">⛏ Na výpravu</button>`}</div>`;
 initFigs(el);if(T.init)try{T.init(el,SEC)}catch(e){}
}
function initFigs(root){
 root.querySelectorAll('.fig[data-fig]').forEach(fig=>{
  const btn=fig.querySelector('[data-toggle]'),hint=fig.querySelector('.fhint');if(!btn)return;
  btn.onclick=()=>{
   fig.querySelectorAll('.lbl').forEach(g=>{if(g.dataset.ready)return;const t=g.querySelector('text');let b;try{b=t.getBBox()}catch(e){return}if(!b||!b.width)return;
    const ns='http://www.w3.org/2000/svg',r=document.createElementNS(ns,'rect');r.setAttribute('x',b.x-5);r.setAttribute('y',b.y-3);r.setAttribute('width',b.width+10);r.setAttribute('height',b.height+6);g.insertBefore(r,t);
    const q=document.createElementNS(ns,'text');q.setAttribute('class','qm');q.setAttribute('x',b.x+b.width/2);q.setAttribute('y',b.y+b.height/2+5);q.setAttribute('text-anchor','middle');q.textContent='?';g.appendChild(q);g.dataset.ready='1'});
   const on=fig.classList.toggle('quiz');fig.querySelectorAll('.lbl').forEach(g=>g.classList.remove('shown'));
   btn.textContent=on?'Ukázat popisky':'Zakrýt popisky';if(hint)hint.textContent=on?'Klepni na rámeček s otazníkem a zkontroluj se.':'';
  };
  fig.querySelectorAll('.lbl').forEach(g=>g.addEventListener('click',()=>{if(fig.classList.contains('quiz'))g.classList.toggle('shown')}));
 });
 root.querySelectorAll('[data-legend]').forEach(b=>{const l=root.querySelector('#'+b.dataset.legend);if(!l)return;
  b.onclick=()=>{const on=l.classList.toggle('hide');l.querySelectorAll('.nm').forEach(n=>n.classList.remove('shown'));b.textContent=on?'Ukázat názvy':'Zakrýt názvy'};
  l.addEventListener('click',e=>{const n=e.target.closest('.nm');if(n&&l.classList.contains('hide'))n.classList.toggle('shown')})});
}
function drawTahak(){if(T.tahak)$('#v-tahak').innerHTML=`<p class="lead">Udělej si snímek obrazovky a dej si ho jako tapetu.</p><div class="sheet"><div class="st">${esc(T.nazev)}</div>${T.tahak}</div>`}
function drawNotes(){
 const el=$('#v-poznamky');let notes=load('notes',''),tm=null;
 el.innerHTML=`<div class="panel"><h2>Poznámky</h2><p>Co ti nejde, co říkal učitel navíc, kdy je písemka. Ukládá se samo.</p><textarea id="nt" aria-label="Poznámky"></textarea><p class="saved" id="ns"></p></div>`;
 const ta=$('#nt'),ns=$('#ns');ta.value=notes;
 ta.oninput=()=>{clearTimeout(tm);ns.textContent='';tm=setTimeout(()=>{save('notes',ta.value);ns.textContent='Uloženo'},400)};
}

// ---------- 🎤 ústní zkoušení (T.ustni) ----------
// T.ustni = [{q, s, body:[[co, odpověď, [[kmeny], [kmeny]…]]…], vzor}] – bod platí, když v řeči zazní z každé skupiny aspoň jeden kmen
const SRec=window.SpeechRecognition||window.webkitSpeechRecognition;
let U=null,REC=null;
const uQ=s=>$('#v-ustni').querySelector(s);
const fold=t=>String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9 ]+/g,' ');
const hitPoint=(pt,txt)=>pt[2].every(g=>g.some(k=>txt.includes(fold(k).trim())));
if(T.ustni&&!document.getElementById('ust-css')){const st=document.createElement('style');st.id='ust-css';st.textContent=`
.uq{font-weight:800;font-size:22px;line-height:1.3;margin:6px 0 14px}.umic{width:100%;min-height:64px;font-size:20px}
.utr{background:#fff;border:2px solid var(--bookline,#bbb);padding:10px 12px;min-height:3.2em;font-size:17px;margin:10px 0;color:#222}
.utr i{color:#888}.urec{display:inline-block;width:12px;height:12px;border-radius:50%;background:var(--red,#d64541);margin-right:8px;animation:upl 1s infinite}
@keyframes upl{50%{opacity:.2}}.upts{list-style:none;padding:0;margin:10px 0}.upts li{display:flex;gap:10px;align-items:flex-start;padding:9px 10px;margin:6px 0;border:2px solid #ccc;background:#fff;color:#222;cursor:pointer;min-height:44px}
.upts li.ok{border-color:var(--ok,#2f9e3a);background:#e6f7e8}.upts li.no{border-color:var(--red,#d64541);background:#fdecec}.upts li b{flex:0 0 auto}.upts small{display:block;color:#555}
.uhint{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:6px}.uhint li{background:#fff;color:#222;border:2px solid #ccc;padding:4px 10px;font-weight:700}
.ubar{height:14px;background:#ddd;border:2px solid #333;margin:6px 0 2px}.ubar i{display:block;height:100%;background:var(--ok,#2f9e3a)}`;document.head.appendChild(st)}
function ustBest(){return load('ustni',{})}
function drawUstni(){
 if(REC){try{REC.abort()}catch(e){}REC=null}
 U=null;const el=$('#v-ustni'),B=ustBest(),dl=daysLeft();
 const rows=T.ustni.map((u,i)=>{const b=B[i]||0;return`<li style="margin:6px 0"><button class="chip" type="button" data-uq="${i}" style="width:100%;text-align:left">${b>=80?'✅':b>0?'🟡':'⬜'} ${esc(u.q)}${b?` <small>(${b} %)</small>`:''}</button></li>`}).join('');
 el.innerHTML=`<div class="panel"><h2>🎤 Zkoušení nanečisto</h2>
 <p>Aplikace se zeptá jako učitel. <b>Odpovídej nahlas celou větou</b> – telefon poslouchá a pak ti ukáže, co jsi řekl a co chybělo.</p>
 ${dl!=null?`<p><b>${dl>1?'Zkoušení je za '+dl+' dní':dl===1?'Zkoušení je zítra!':dl===0?'Zkoušení je dnes!':'Zkoušení už bylo.'}</b></p>`:''}
 ${SRec?'':'<p class="warn">Tenhle prohlížeč neumí poslouchat. Odpovídej nahlas a pak si sám zaškrtni, co jsi řekl. (V Chromu na telefonu poslouchání funguje.)</p>'}
 <div class="row"><button class="btn go" type="button" id="ugo">▶ Začít zkoušení (4 otázky)</button></div>
 <h3>Nebo si vyber otázku</h3><ul style="list-style:none;padding:0;margin:0">${rows}</ul></div>`;
 uQ('#ugo').onclick=()=>ustStart(ustPick(4));
 el.querySelectorAll('[data-uq]').forEach(b=>b.onclick=()=>ustStart([+b.dataset.uq]));
}
function ustPick(n){const B=ustBest();return mix(T.ustni.map((u,i)=>i)).sort((a,b)=>(B[a]||0)-(B[b]||0)).slice(0,n)}
function ustStart(list){U={list,pos:0,sum:0,xp:0,live:true};ustuQ()}
function ustuQ(){
 const el=$('#v-ustni'),i=U.list[U.pos],u=T.ustni[i];
 U.txt='';U.manual=null;
 el.innerHTML=`<div class="panel"><p class="note" style="margin:0">Otázka ${U.pos+1} z ${U.list.length}</p>
 <div class="uq">${esc(u.q)}</div>
 ${SRec?`<button class="btn go umic" type="button" id="umic">🎙 Odpovídat nahlas</button>`:''}
 <div class="utr" id="utr" ${SRec?'hidden':''}><i>Odpověz nahlas…</i></div>
 <div class="row"><button class="btn" type="button" id="uhint">💡 Na co nezapomenout</button><button class="btn" type="button" id="uself">${SRec?'Nemůžu mluvit – zaškrtám sám':'Odpověděl jsem – zaškrtám'}</button><button class="btn" type="button" id="uback">◀ Zpět</button></div>
 <div id="uhb" hidden><p>Řekni něco o tomhle (${u.body.length} bodů):</p><ul class="uhint">${u.body.map(p=>`<li>${esc(p[0])}</li>`).join('')}</ul></div></div>`;
 uQ('#uhint').onclick=()=>{uQ('#uhb').hidden=!uQ('#uhb').hidden;U.hint=true};
 uQ('#uback').onclick=()=>drawUstni();
 uQ('#uself').onclick=()=>{ustStop();ustEval(true)};
 if(SRec)uQ('#umic').onclick=()=>REC?ustStop(true):ustListen();
}
function ustListen(){
 const out=uQ('#utr'),btn=uQ('#umic');out.hidden=false;
 let base=U.txt?U.txt+' ':'',cur='';
 const show=()=>{out.innerHTML=(base+cur).trim()?`<span class="urec"></span>${esc((base+cur).trim())}`:'<span class="urec"></span><i>Poslouchám… mluv nahlas</i>'};
 const r=new SRec();r.lang='cs-CZ';r.interimResults=true;r.continuous=false;r.maxAlternatives=1;
 r.onresult=e=>{let f='',t='';for(let k=0;k<e.results.length;k++){const x=e.results[k][0].transcript;if(e.results[k].isFinal)f+=x+' ';else t+=x}cur=f+t;show()};
 r.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){REC=null;U.live=true;out.innerHTML='<b>Mikrofon není povolený.</b> V Chromu klepni na zámek vedle adresy → Mikrofon → Povolit. Zatím můžeš odpovědět nahlas a zaškrtat sám.';btn.textContent='🎙 Zkusit znovu'}else if(e.error==='network'){out.innerHTML='<b>Poslouchání potřebuje internet.</b> Odpověz nahlas a zaškrtej sám.'}};
 r.onend=()=>{base=(base+cur).trim()+' ';cur='';U.txt=base.trim();if(REC===r){try{r.start()}catch(e){}}};
 REC=r;btn.textContent='⏹ Hotovo – vyhodnotit';btn.classList.remove('go');btn.classList.add('gold');show();
 try{r.start()}catch(e){}
}
function ustStop(evalNow){
 const r=REC;REC=null;if(r){try{r.stop()}catch(e){}}
 if(evalNow)setTimeout(()=>ustEval(false),600);
}
function ustEval(self){
 const i=U.list[U.pos],u=T.ustni[i],txt=fold(U.txt||'');
 if(U.manual==null)U.manual=u.body.map(p=>self?false:hitPoint(p,' '+txt+' '));
 const draw=()=>{
  const n=U.manual.filter(Boolean).length,p=Math.round(n/u.body.length*100);
  $('#v-ustni').innerHTML=`<div class="panel"><p class="note" style="margin:0">Otázka ${U.pos+1} z ${U.list.length}</p><div class="uq">${esc(u.q)}</div>
  ${U.txt?`<p class="note">Slyšel jsem:</p><div class="utr">${esc(U.txt)}</div>`:''}
  <p><b>${self?'Klepni na body, které jsi řekl:':`Řekl jsi ${n} z ${u.body.length} bodů (${p} %).`}</b>${self?'':' Klepni na bod, pokud jsi ho řekl a telefon ho neslyšel.'}</p>
  <div class="ubar"><i style="width:${p}%"></i></div>
  <ul class="upts">${u.body.map((pt,k)=>`<li class="${U.manual[k]?'ok':'no'}" data-up="${k}"><b>${U.manual[k]?'✔':'✘'}</b><span>${esc(pt[0])}<small>${pt[1]}</small></span></li>`).join('')}</ul>
  <details><summary class="btn">📖 Vzorová odpověď</summary><p class="note" style="font-size:17px;color:inherit">${u.vzor}</p></details>
  <div class="row"><button class="btn" type="button" id="uagain">🔁 Zkusit znovu</button><button class="btn go" type="button" id="unext">${U.pos+1<U.list.length?'Další otázka ▶':'Dokončit'}</button></div></div>`;
  $('#v-ustni').querySelectorAll('[data-up]').forEach(li=>li.onclick=()=>{const k=+li.dataset.up;U.manual[k]=!U.manual[k];draw()});
  uQ('#uagain').onclick=()=>ustuQ();
  uQ('#unext').onclick=()=>{
   const n2=U.manual.filter(Boolean).length,p2=Math.round(n2/u.body.length*100),B=ustBest();
   if(!(B[i]>=p2)){B[i]=p2;save('ustni',B)}
   const g=Math.round(p2/10)-(U.hint?3:0);if(g>0){U.xp+=g;H.addXP(g,uQ('#unext'))}
   U.sum+=p2;U.hint=false;U.pos++;
   U.pos<U.list.length?ustuQ():ustDone();
  };
  window.scrollTo(0,0);
 };
 draw();
}
function ustDone(){
 const n=U.list.length,p=Math.round(U.sum/n);let gems=0;
 if(n>=3){if(H.task('vy')){gems=1;H.addXP(20)}if(H.dayDone())H.addXP(20)}
 $('#v-ustni').innerHTML=`<div class="panel"><h2>Zkoušení hotové!</h2><p style="font-size:20px"><b>Průměrně ${p} % bodů</b> – ${p>=85?'výborně, to bys u tabule zvládl!':p>=60?'dobře, doplň, co chybělo.':'projdi si vzorové odpovědi a zkus to znovu.'}</p>
 <div class="reward"><span class="x">+${U.xp} XP</span>${gems?'<span class="d">+1 krystal</span>':''}</div>
 <div class="row"><button class="btn go" type="button" id="umore">Další kolo</button><button class="btn" type="button" id="uback2">◀ Seznam otázek</button></div></div>`;
 if(gems)H.addGems(1,'Zkoušení splněno');
 U.live=false;
 uQ('#umore').onclick=()=>ustStart(ustPick(4));uQ('#uback2').onclick=()=>drawUstni();
 reportHub();window.scrollTo(0,0);
}

// ---------- navigace ----------
const VN=VIEWS.map(v=>v[0]);
function goView(v,arg){
 if(!VN.includes(v))v=T.ustni?'ustni':'vyprava';
 if(v==='ustni'&&!(U&&U.live))drawUstni();
 VN.forEach(n=>$('#v-'+n).classList.toggle('on',n===v));
 document.querySelectorAll('.tabs button').forEach(b=>{if(b.dataset.go===v){b.setAttribute('aria-current','page');try{b.scrollIntoView({block:'nearest',inline:'nearest'})}catch(e){}}else b.removeAttribute('aria-current')});
 if(v==='vyprava'&&!(R&&R.host==='#v-vyprava'))drawStart();
 if(v==='test'){if(arg!=null){tcfg.s=+arg;R=null}if(!(R&&R.host==='#v-test'))drawTest()}
 if(v==='karticky'&&arg!=null){fcs=+arg;fcStart()}
 if(v==='vypisky'&&arg!=null){SEC=+arg;save('sec',SEC);drawVypisky()}
 if(v==='plan')drawPlan();
 window.scrollTo(0,0);
 try{history.replaceState(null,'','#'+v)}catch(e){}
}
document.addEventListener('click',e=>{
 const s=e.target.closest('[data-sec]');if(s){SEC=+s.dataset.sec;save('sec',SEC);drawVypisky();window.scrollTo(0,0);return}
 const g=e.target.closest('[data-go]');if(g){e.preventDefault();goView(g.dataset.go,g.dataset.arg)}
});
document.addEventListener('change',e=>{const id=e.target.dataset&&e.target.dataset.id;if(!id||!T.plan)return;if(e.target.checked){DP[id]=1;H.addXP(5,e.target)}else delete DP[id];save('plan',DP);drawPlan();reportHub()});

// Pokrok pro rozcestník: "jistě" = správně ve dvou různých dnech, "zatím dobře" = naposledy správně.
// Lišta: šedá = procvičeno, zelená = vážený pokrok (jistě 1, zatím dobře 1/2).
function reportHub(){
 const n=Math.max(1,ITEMS.length);let ok=0,part=0,seen=0;
 ITEMS.forEach(i=>{const r=ST[i.id];if(!r)return;seen++;if(r.b>=2)ok++;else if(r.b===1)part++});
 try{localStorage.setItem('hub:'+T.soubor,JSON.stringify({pct:Math.round((ok+part/2)/n*100),seen:Math.round(seen/n*100),
  txt:`jistě ${ok} · zatím dobře ${part} · procvičeno ${seen} z ${ITEMS.length}`+((savedRound('vyprava')||savedRound('test'))?' · ⏸ rozdělané':'')}))}catch(e){}
}

drawPrehled();drawPlan();drawVypisky();drawTahak();drawNotes();fcStart();drawTest();
goView(location.hash.slice(1));reportHub();
try{const hb=$('#home');if(/github\.io$|netlify\.app$|^localhost$|^127\./.test(location.hostname)){hb.hidden=false;hb.onclick=()=>{location.href='./'}}}catch(e){}
try{if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')&&!/claude/.test(location.hostname))navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}
window.TEMA_DEBUG={ITEMS,planRound,CARDS};
})();
