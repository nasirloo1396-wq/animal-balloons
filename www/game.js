'use strict';
// The existing ab2 key and localhost origin preserve the installed user's data.
const int=(v,lo=0,hi=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)?Math.max(lo,Math.min(hi,v)):lo;
const validKey=k=>typeof k==='string'&&ALL.includes(k);
const shuffled=a=>{const out=[...a];for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out};
let storageFailed=false;
function normalize(raw){
 const s=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
 const rd=int(s.rd,0,GR.length);
 const out={schema:2,rd,st:int(s.st),best:Math.max(int(s.best),int(s.st)),alb:Array.isArray(s.alb)?[...new Set(s.alb.filter(validKey))]:[],muted:s.muted===true,phase:'home',tg:[],ix:0,n:0,lv:0,miss:0,combo:0,fresh:[]};
 if(!rd)return out;
 const pool=GR[rd-1].a;
 if(s.schema===2&&Array.isArray(s.tg)&&s.tg.length===pool.length&&new Set(s.tg).size===pool.length&&s.tg.every(k=>pool.includes(k))){
  out.tg=s.tg.slice();out.ix=int(s.ix,0,pool.length);out.n=int(s.n,0,4);out.lv=int(s.lv);out.miss=int(s.miss);out.combo=int(s.combo);out.fresh=Array.isArray(s.fresh)?[...new Set(s.fresh.filter(k=>pool.includes(k)&&out.alb.includes(k)))]:[];
  out.phase=s.phase==='end'&&out.ix===pool.length?'end':s.phase==='fact'&&out.ix>0?'fact':out.ix===pool.length?'end':'play';
  if(out.phase!=='play')out.n=0;
 }else if(s.resumeNext===true){
  out.tg=[...pool];out.ix=pool.length;out.phase='end';
 }else{out.tg=shuffled(pool);out.phase='play'}
 return out;
}
let raw;try{raw=JSON.parse(localStorage.getItem('ab2')||'null')}catch(e){raw=null}
let SV=normalize(raw);
function save(){try{localStorage.setItem('ab2',JSON.stringify(SV));storageFailed=false}catch(e){storageFailed=true}$('#storageNotice').classList.toggle('hide',!storageFailed)}
function show(sel){for(const id of ['#start','#fact','#end'])$(id).classList.toggle('hide',id!==sel)}
function muteLabel(){const t=SV.muted?'🔇 صدا خاموش':'🔊 صدا روشن';for(const id of ['#sound','#homeSound']){$(id).textContent=t;$(id).setAttribute('aria-pressed',String(SV.muted))}}
// Single media element, local speech only, no overlap with older requests.
let audio=null, audioEpoch=0, AC=null;const nodes=new Set();
function stopSound(){
 audioEpoch++;if(audio){audio.pause();audio.removeAttribute('src');audio.load()}
 try{window.speechSynthesis?.cancel()}catch(e){}
 for(const o of nodes){try{o.stop()}catch(e){}}nodes.clear();
}
function speak(text,epoch=audioEpoch){
 if(SV.muted||epoch!==audioEpoch||document.hidden)return;
 try{const synth=window.speechSynthesis;if(!synth||typeof SpeechSynthesisUtterance==='undefined')return;
 const voice=synth.getVoices().find(v=>v.localService===true&&/^fa(?:[-_]|$)/i.test(v.lang));if(!voice)return;
 synth.cancel();const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang=voice.lang;u.rate=.8;synth.speak(u)}catch(e){}
}
function play(k,forceName=false){
 if(SV.muted||!validKey(k)||document.hidden)return;stopSound();const ep=audioEpoch;const list=SND[k];
 if(forceName||!list){speak(A[k][1],ep);return}
 try{audio=audio||new Audio();audio.preload='none';audio.src=list[Math.floor(Math.random()*list.length)];
 const result=audio.play();if(result?.catch)result.catch(()=>{if(ep===audioEpoch)speak(A[k][1],ep)})}catch(e){speak(A[k][1],ep)}
}
function tone(f0,f1,d,delay,type='sine'){
 if(SV.muted||document.hidden)return;
 try{const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;AC=AC||new Ctx();if(AC.state==='suspended')AC.resume().catch(()=>{});
 const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+delay;o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.linearRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+.03);g.gain.linearRampToValueAtTime(0,t+d);o.connect(g);g.connect(AC.destination);nodes.add(o);o.onended=()=>{nodes.delete(o);o.disconnect();g.disconnect()};o.start(t);o.stop(t+d+.03)}catch(e){}
}
const jingle=a=>a.forEach((f,i)=>tone(f,f,.16,i*.13,'triangle'));
function toggleSound(){SV.muted=!SV.muted;if(SV.muted)stopSound();muteLabel();save()}
let screen='home',modal=null,raf=0,last=0,acc=0,ht=0,bs=[],W=0,H=0,exiting=false;
const timers=new Set();
function later(fn,ms){const id=setTimeout(()=>{timers.delete(id);fn()},ms);timers.add(id);return id}
function clearEffects(){for(const id of timers)clearTimeout(id);timers.clear();document.querySelectorAll('.p,.b.pop').forEach(e=>e.remove());$('#say').classList.remove('go')}
function stopLoop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;acc=0}
function clearBalloons(){bs.forEach(b=>b.el.remove());bs=[];clearEffects()}
function freeze(){stopLoop();stopSound();clearEffects();save()}
function active(){return screen==='play'&&!modal&&!document.hidden&&!exiting}
function prog(){
 const tg=SV.tg,i=SV.ix,n=SV.n;
 $('#prog').textContent=tg.map((k,j)=>j<i?'✅':j===i?A[k][0]+' '+n+'/5':'○').join(' ');
 $('#st').textContent='⭐ '+SV.st;$('#bar i').style.width=(tg.length?Math.min(100,(i*5+n)/(tg.length*5)*100):0)+'%';
}
function say(t){const s=$('#say');s.textContent=t;s.classList.remove('go');void s.offsetWidth;s.classList.add('go')}
function burst(x,y,e,count=8){for(let i=0;i<count;i++){const p=document.createElement('div');p.className='p';p.textContent=i%3?'✨':e;p.style.cssText=`left:${x}px;top:${y}px;--dx:${(Math.random()-.5)*230}px;--dy:${(Math.random()-.5)*230}px`;ar.appendChild(p);later(()=>p.remove(),1000)}}
function confetti(){for(let i=0;i<30;i++){const p=document.createElement('div');p.className='p';p.textContent=['🎉','⭐','🎈','✨','🎊'][i%5];p.style.cssText=`left:${Math.random()*app.clientWidth}px;top:-20px;--dx:${(Math.random()-.5)*160}px;--dy:${app.clientHeight+40}px;animation-duration:${1.6+Math.random()*1.4}s;z-index:9`;app.appendChild(p);later(()=>p.remove(),3200)}}
function target(){return SV.tg[SV.ix]}
function spawn(k){
 const w=ar.clientWidth,h=ar.clientHeight;if(w<100||h<80)return false;
 const L=Math.max(2,Math.floor(w/125)),lw=w/L;
 const free=Array.from({length:L},(_,i)=>i).filter(i=>!bs.some(o=>o.lane===i&&o.y+o.s*1.2+56>h+8));
 if(!free.length)return false;
 const lane=free[Math.floor(Math.random()*free.length)],s=Math.max(24,Math.min(lw-24,104,w*.24+Math.random()*12)),c=COL[Math.floor(Math.random()*COL.length)];
 const el=document.createElement('div');el.className='b'+(k==='gold'?' gold':'');
 el.style.cssText=`--s:${s}px;--c1:${k==='gold'?'#ffe066':c[0]};--c2:${k==='gold'?'#f0a500':c[1]}`;
 const icon=document.createElement('i');icon.textContent=k==='gold'?'⭐':A[k][0];el.appendChild(icon);
 const b={k,el,s,lane,x:lane*lw+(lw-s)/2,y:h+8,vy:40+Math.min(SV.rd,10)*2,t:0,ph:Math.random()*6};
 el.style.transform=`translate3d(${b.x}px,${b.y}px,0)`;
 el.addEventListener('pointerdown',e=>{e.preventDefault();pop(b)});
 ar.appendChild(el);bs.push(b);return true;
}
function removeBalloon(b){const i=bs.indexOf(b);if(i<0)return false;bs.splice(i,1);b.el.classList.add('pop');later(()=>b.el.remove(),230);return true}
function addPoints(p){SV.st=int(SV.st+p);SV.lv=int(SV.lv+p);SV.best=Math.max(SV.best,SV.st)}
function pop(b){
 if(!active()||!bs.includes(b))return;
 if(b.k==='gold'){removeBalloon(b);addPoints(300);save();burst(b.x+b.s/2,b.y+b.s*.6,'⭐',12);jingle([880,1175,1568]);say('🌟 +۳۰۰');prog();return}
 if(b.k!==target()){SV.combo=0;SV.miss++;save();const el=b.el.firstChild;el.classList.remove('sh');void el.offsetWidth;el.classList.add('sh');play(b.k);say(A[b.k][0]+' '+A[b.k][1]);return}
 removeBalloon(b);play(b.k);SV.combo++;const m=Math.min(3,1+Math.floor(SV.combo/3)),points=100*m;addPoints(points);SV.n++;
 if(SV.n===5){const k=b.k;if(!SV.alb.includes(k)){SV.alb.push(k);SV.fresh.push(k)}SV.n=0;SV.ix++;SV.phase='fact';save();showFact();return}
 save();burst(b.x+b.s/2,b.y+b.s*.6,A[b.k][0]);tone(500+Math.min(SV.combo,15)*60,700,.12,.02);say('+'+points+' '+A[b.k][0]+' '+SV.n+'/5');prog();
}
function setTarget(read=true){
 const k=target();if(!k)return;ht=0;$('#te').textContent=A[k][0];$('#tn').textContent=A[k][1]+' کدومه؟';prog();if(read)play(k);
}
function tick(t){
 raf=0;if(!active())return;
 const dt=last?Math.min(.05,(t-last)/1000):0;last=t;acc+=dt;ht+=dt;
 if(W!==ar.clientWidth||H!==ar.clientHeight){W=ar.clientWidth;H=ar.clientHeight;clearBalloons();acc=0}
 const k=target(),G=GR[SV.rd-1];
 if(k&&!bs.some(b=>b.k===k)&&bs.length<7)spawn(k);
 else if(acc>.7&&bs.length<7){acc=0;const r=Math.random();spawn(r<.08?'gold':r<.4&&k?k:G.a[Math.floor(Math.random()*G.a.length)])}
 for(const b of [...bs]){b.y-=b.vy*dt;b.t+=dt;b.el.style.transform=`translate3d(${b.x+Math.sin(b.t*1.5+b.ph)*5}px,${b.y}px,0)`;b.el.classList.toggle('hint',b.k===k&&ht>7);if(b.y<-b.s*1.2-60){b.el.remove();bs.splice(bs.indexOf(b),1)}}
 if(active())raf=requestAnimationFrame(tick);
}
function startLoop(){if(!raf&&active()){last=0;raf=requestAnimationFrame(tick)}}
function theme(i){const T=TH[i],s=$('#scene');document.body.style.background=T.s[0];s.style.background='linear-gradient('+T.s[0]+','+T.s[1]+')';s.innerHTML='<div style="position:absolute;left:0;right:0;bottom:0;height:'+T.g[2]+'%;background:linear-gradient('+T.g[0]+','+T.g[1]+')"></div>'+T.d.map(d=>'<span class="dc'+(d[0]==='☁️'||d[0]==='🫧'?' cl':'')+'" style="left:'+d[1]+'%;top:'+d[2]+'%;font-size:'+d[3]+'px">'+d[0]+'</span>').join('')}
function stageUI(){const G=GR[SV.rd-1];theme(SV.rd-1);$('#grp').textContent='مرحله '+SV.rd+' از '+GR.length+' · '+G.e+' '+G.n;$('#hud').classList.remove('hide');prog()}
function beginRound(rd,reset=false){
 freeze();clearBalloons();if(reset){SV.best=Math.max(SV.best,SV.st);SV.st=0}
 Object.assign(SV,{rd,tg:shuffled(GR[rd-1].a),ix:0,n:0,lv:0,miss:0,combo:0,fresh:[],phase:'play'});save();showPlay();
}
function showPlay(read=true){screen='play';show(null);stageUI();setTarget(read);startLoop()}
function showFact(read=true){
 freeze();clearBalloons();screen='fact';show('#fact');stageUI();
 const k=SV.tg[SV.ix-1];if(!validKey(k)){finishRound();return}
 const a=A[k];$('#fe').textContent=a[0];$('#fn').textContent=a[1];$('#fl').innerHTML='<p>🏠 زیستگاه: '+HAB[k]+'</p><p>🍽️ می‌خوره: '+a[2]+'</p><p>💡 '+a[3]+'</p>';
 if(read)speak(a[1]+'. زیستگاهش '+HAB[k]+'. غذایش '+a[2]);
}
function finishRound(){SV.phase='end';SV.n=0;SV.ix=SV.tg.length;save();showEnd(true)}
function showEnd(celebrate=false){
 freeze();clearBalloons();screen='end';show('#end');stageUI();
 const stars=SV.miss===0?3:SV.miss<3?2:1,fin=SV.rd===GR.length;
 $('#medal').textContent=fin?'🏆':['','🥉','🥈','🥇'][stars];$('#stars').textContent='⭐'.repeat(stars)+'☆'.repeat(3-stars);
 $('#es').textContent=fin?'🏆 پایان بازی! امتیاز نهایی: '+SV.st:'امتیاز این مرحله: '+SV.lv+' · مجموع: '+SV.st;
 $('#rank').textContent='رتبه: '+RANKS.filter(r=>SV.st>=r[0]).pop()[1]+' · رکورد: '+SV.best;
 $('#nw').textContent=(SV.fresh.length?'🎁 جدید: '+SV.fresh.map(k=>A[k][0]).join(' ')+' · ':'')+SV.alb.length+' از '+ALL.length;
 $('#alb').innerHTML=ALL.map(k=>'<span class="'+(SV.alb.includes(k)?'':'l')+'">'+(SV.alb.includes(k)?A[k][0]:'❔')+'</span>').join('');
 $('#next').textContent=fin?'شروع دوباره بازی 🔄':'مرحله بعدی 🚀';
 if(celebrate){jingle([523,659,784,1047]);confetti()}
}
function home(){freeze();clearBalloons();screen='home';show('#start');$('#hud').classList.add('hide');$('#scene').innerHTML='';document.body.style.background='';$('#go').textContent=SV.rd?'ادامه بازی 🎈':'شروع 🎈';$('#homeProgress').textContent=SV.rd?'مرحله '+SV.rd+' از '+GR.length+' · ⭐ '+SV.st:'';muteLabel()}
function resume(){if(!SV.rd)beginRound(1);else if(SV.phase==='fact')showFact();else if(SV.phase==='end')showEnd();else showPlay()}
function openModal(kind){
 if(modal||exiting)return;freeze();modal=kind;const d=$('#modal');d.classList.remove('hide');
 $('#modalTitle').textContent=kind==='exit'?'خروج از بازی':'توقف بازی';$('#modalText').textContent=kind==='exit'?'آیا می‌خواهید از بازی خارج شوید؟':(storageFailed?'ذخیره پیشرفت ممکن نیست؛ بازی متوقف شده است.':'پیشرفت بازی ذخیره شده است.');
 $('#modalContinue').textContent=kind==='exit'?'ادامه بازی':'ادامه';$('#modalOther').textContent=kind==='exit'?'بله، خروج':'صفحه اصلی';$('#modalContinue').focus();
}
function closeModal(){if(!modal)return;modal=null;$('#modal').classList.add('hide');if(screen==='play')startLoop()}
function back(){if(exiting)return;if(modal){closeModal();return}if(screen==='home'){openModal('exit');return}if(screen==='end'){home();return}openModal('pause')}
async function confirmOther(){if(modal==='pause'){closeModal();home();return}if(modal!=='exit'||exiting)return;save();freeze();exiting=true;
 try{const plugin=window.Capacitor?.Plugins?.App;if(plugin&&window.Capacitor.isNativePlatform()){await plugin.exitApp();return}}catch(e){}
 exiting=false;closeModal();$('#homeProgress').textContent='برای خروج، این صفحه را ببندید.';
}
function background(){freeze();if(screen==='play'&&!modal)openModal('pause')}
$('#go').onclick=resume;$('#next').onclick=()=>beginRound(SV.rd===GR.length?1:SV.rd+1,SV.rd===GR.length);
$('#fb').onclick=()=>{if(screen!=='fact'||modal)return;if(SV.ix===SV.tg.length)finishRound();else{SV.phase='play';save();showPlay()}};
$('#tc').onclick=()=>{if(active()&&target())play(target())};$('#tc').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('#tc').click()}};
$('#pause').onclick=back;$('#sound').onclick=toggleSound;$('#homeSound').onclick=toggleSound;$('#modalContinue').onclick=closeModal;$('#modalOther').onclick=confirmOther;
document.addEventListener('visibilitychange',()=>{if(document.hidden)background();else if(screen==='play'&&!modal)startLoop()});
window.addEventListener('pagehide',freeze);
window.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();back()}});
(async()=>{try{const cap=window.Capacitor,plugin=cap?.Plugins?.App;if(cap?.isNativePlatform()&&plugin){await plugin.addListener('backButton',back);await plugin.addListener('appStateChange',s=>{if(!s.isActive)background()})}}catch(e){console.warn('Native navigation unavailable',e)}})();
home();
