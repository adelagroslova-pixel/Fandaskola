// Herní jádro Fandovy školy: XP, levely, krystaly, řada dní, zvuky a oznámení.
// Sdílí ho rozcestník i všechna témata. Stav je v localStorage pod klíčem f-hra.
(function(){
'use strict';
const KEY='f-hra';
function ld(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}}
function sv(s){try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}}
function dayNo(d){d=d||new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*60000)/86400000)}
function levelOf(xp){return Math.floor(Math.sqrt((xp||0)/40))}
function xpFor(l){return 40*l*l}
function soundOn(){return localStorage.getItem('f-zvuk')!=='0'}

let actx=null;
function beep(kind){
 if(!soundOn())return;
 try{
  actx=actx||new (window.AudioContext||window.webkitAudioContext)();
  if(actx.state==='suspended')actx.resume();
  const seq={ok:[[660,.06],[990,.09]],bad:[[196,.12],[147,.16]],lvl:[[523,.08],[659,.08],[784,.08],[1047,.18]],gem:[[1319,.06],[1760,.07],[2349,.12]],combo:[[784,.05],[988,.05],[1175,.09]]}[kind]||[];
  let t=actx.currentTime;
  seq.forEach(function(n){const o=actx.createOscillator(),g=actx.createGain();o.type='square';o.frequency.value=n[0];
   g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+n[1]);o.connect(g);g.connect(actx.destination);o.start(t);o.stop(t+n[1]+.02);t+=n[1]});
 }catch(e){}
}

let toastEl=null,toastTimer=null;
function toast(title,text){
 if(!toastEl){toastEl=document.createElement('div');toastEl.className='toast';toastEl.setAttribute('role','status');document.body.appendChild(toastEl)}
 toastEl.innerHTML='<span class="t1">'+title+'</span>'+text;
 toastEl.classList.add('on');clearTimeout(toastTimer);
 toastTimer=setTimeout(function(){toastEl.classList.remove('on')},2400);
}
function pop(text,el){
 try{const r=el.getBoundingClientRect(),p=document.createElement('div');p.className='pop';p.textContent=text;
  p.style.left=Math.max(8,Math.min(window.innerWidth-120,r.left+r.width/2-40))+'px';p.style.top=(r.top-8)+'px';
  document.body.appendChild(p);setTimeout(function(){p.remove()},1000)}catch(e){}
}
// čeká nějaká písemka? (rozcestník ukládá nejbližší do f-pisemka)
function needVy(){try{const p=JSON.parse(localStorage.getItem('f-pisemka')||'null');return !!(p&&p.datum&&dayNo(new Date(p.datum+'T12:00:00'))>=dayNo())}catch(e){return false}}
function streakNow(s){const t=dayNo();return (s.last===t||s.last===t-1)?(s.streak||0):0}

function render(){
 const s=ld(),xp=s.xp||0,l=levelOf(xp),a=xpFor(l),b=xpFor(l+1),pct=Math.round((xp-a)/(b-a)*100);
 document.querySelectorAll('[data-hud]').forEach(function(el){
  el.innerHTML='<div class="xpbar" title="'+xp+' XP, do dalšího levelu chybí '+(b-xp)+' XP"><i style="width:'+pct+'%"></i><b>'+l+'</b></div>'+
   '<span class="gem" title="krystaly">'+(s.gems||0)+'</span><span class="fire" title="dní v řadě">🔥 '+streakNow(s)+'</span>';
 });
}

window.HRA={
 state:ld,level:levelOf,today:dayNo,beep:beep,toast:toast,pop:pop,render:render,
 soundOn:soundOn,setSound:function(on){try{localStorage.setItem('f-zvuk',on?'1':'0')}catch(e){}},
 streak:function(){return streakNow(ld())},
 addXP:function(n,el){
  const s=ld(),before=levelOf(s.xp);s.xp=(s.xp||0)+n;sv(s);
  if(el)pop('+'+n+' XP',el);
  const after=levelOf(s.xp);
  if(after>before){beep('lvl');toast('LEVEL UP!','Teď máš level '+after)}
  render();
 },
 addGems:function(n,why){
  const s=ld();s.gems=(s.gems||0)+n;sv(s);beep('gem');
  toast(why||'Odměna','<span class="gem"></span>+'+n+(n===1?' krystal':n<5?' krystaly':' krystalů'));render();
 },
 // Denní úkoly: aj = jedno kolo angličtiny (vždy), vy = výprava v jiném předmětu (jen když čeká písemka).
 // task(k) zapíše splnění úkolu a vrací true jen poprvé za den.
 task:function(k){const s=ld(),t=dayNo();if(s[k]===t)return false;s[k]=t;sv(s);return true},
 needVy:needVy,
 tasks:function(){const s=ld(),t=dayNo();return {aj:s.aj===t,vy:s.vy===t,needVy:needVy()}},
 // když jsou splněné všechny dnešní úkoly: počítá řadu dní; vrací true jen poprvé za den
 dayDone:function(){
  const s=ld(),t=dayNo();if(s.last===t)return false;
  if(s.aj!==t||(needVy()&&s.vy!==t))return false;
  s.streak=(s.last===t-1)?(s.streak||0)+1:1;s.last=t;sv(s);render();
  setTimeout(function(){toast('Dnešní úkoly splněny!','🔥 '+s.streak+(s.streak===1?' den':s.streak<5?' dny':' dní')+' v řadě · +20 XP')},2600);
  return true;
 }
};
document.addEventListener('DOMContentLoaded',render);
window.addEventListener('pageshow',render);
window.addEventListener('storage',function(e){if(e.key===KEY)render()});
})();
