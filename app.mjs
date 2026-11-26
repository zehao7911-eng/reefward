import * as C from './core.mjs';
import * as Life from './life-source.mjs';
import {ReefView} from './art.mjs';
import {RushAudio} from './audio.mjs';
import {bridge} from './sdk.mjs';
const $=id=>document.getElementById(id);
const show=(id,on)=>{$(id).hidden=!on;};
const text=(id,value)=>{$(id).textContent=value;};
const app=$('app'),key='reefward-v1',reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let loaded;
try{loaded=JSON.parse(localStorage.getItem(key));}catch{}
let profile=C.profile(loaded),round=null,mode='menu',modeTime=0,totalTime=0,last=0,saveClock=0,selected=0,index=profile.active?.index??0;
let resumeMode='play',session=false,toastTime=0,heldFeed=false,feedPointer=null,dialPointer=null,dragStart=null,registration={like:false,comment:false};
const audio=new RushAudio(profile.muted);
let accumulator=0;
let view,images={seeds:[],fishes:[]},graphic=true;
try{view=new ReefView($('sea'));images=view.thumbnails();}
catch(error){graphic=false;console.error(error);}
function localSave(){
 profile.updated=Date.now();
 try{localStorage.setItem(key,JSON.stringify(profile));}catch{}
}
function checkpoint(){
 if(round&&!round.done&&['play','ready','paused'].includes(mode))profile.active=round;
 localSave();
}
function note(message){
 text('toast',message);$('toast').classList.add('show');toastTime=2.0;
}
function unlocks(i){return i===0||profile.best.slice(0,i).every(Boolean);}
function sumStars(){return profile.best.reduce((a,b)=>a+b,0);}
function rewards(update=true){
 const actual={like:profile.rewards.like||sumStars()>=6,comment:profile.rewards.comment||sumStars()>=12};
 if(!update)return actual;
 const descriptions=[];
 if(registration.like)descriptions.push(profile.rewards.like?'Golden beds unlocked':'Like on GameWave for golden planting beds');
 if(registration.comment)descriptions.push(profile.rewards.comment?'Pearl halo unlocked':'Leave a direct comment for a pearl halo');
 text('reward-note',descriptions.join(' · '));show('reward-note',descriptions.length>0);
 return actual;
}
const sdk=bridge({read:()=>profile,write(data,cloud){
 const incoming=cloud?C.mergeProfile(profile,data):C.profile(data);
 if(cloud&&mode!=='menu')incoming.active=profile.active;
 profile=incoming;
 try{localStorage.setItem(key,JSON.stringify(profile));}catch{}
},changed(event){
 if(event.type==='support'){registration={like:event.like,comment:event.comment};rewards();}
 if(event.type==='reward'){rewards();if(mode==='play'||mode==='ready')note(event.kind==='like'?'Golden planting beds unlocked':'Pearl halo unlocked');}
 if(event.type==='cloud'&&mode==='menu'){index=profile.active?.index??index;menu();}
}});
function preview(){
 const r=C.newReef(index);
 r.planted.forEach((_,i)=>{C.plant(r,i,i%3);Object.assign(r.planted[i],{growth:1,bloomed:true,aligned:3});});
 r.fish=Array.from({length:9},(_,i)=>Life.createFish(i,(i+index)%C.species.length,i+4));
 r.fish.forEach((f,i)=>{f.x=Math.sin(i*2.4)*3;f.y=2.2+(i%3)*.62;f.z=Math.cos(i*2.4)*3;});
 r.blooms=r.planted.length;r.feedings=3;r.done=true;return r;
}
let demonstration=preview();
function phase(next){
 mode=next;modeTime=0;accumulator=0;app.dataset.mode=next;if(next!=='play'){heldFeed=false;feedPointer=null;}
 $('toast').classList.remove('show');toastTime=0;
 const playing=next==='play'||next==='ready';
 show('hud',playing);show('tools',playing);show('sockets',playing);
 show('intro',next==='intro'||next==='outro');show('panel',!playing&&next!=='intro'&&next!=='outro');
 show('corner',next!=='intro'&&next!=='outro');
 audio.setActive(!['paused','journal'].includes(next));
 if(view)view.resize();
}
function configureReef(i){
 index=i;
 if(view?.index!==i)view?.setReef(i);
 // All planting roots belong to a particular visit, including replaying the same reef.
 else if(view)view.setReef(i);
}
function actions(primary,secondary){
 text('primary',primary);text('secondary',secondary||'');show('secondary',!!secondary);$('primary').disabled=!graphic;
}
function routeChoices(){
 const el=$('progress');el.replaceChildren();
 if(profile.active||!profile.best.some(Boolean)){el.hidden=true;return;}
 el.hidden=false;
 C.reefs.forEach((reef,i)=>{
  const b=document.createElement('button'),star=document.createElement('small');
  b.className='reef-button';b.textContent=String(i+1).padStart(2,'0');star.textContent=profile.best[i]?'★'.repeat(profile.best[i]):'–';b.append(star);
  b.disabled=!unlocks(i);b.setAttribute('aria-current',String(index===i));b.setAttribute('aria-label',reef.name+', '+profile.best[i]+' stars');
  b.onclick=()=>{configureReef(i);demonstration=preview();text('description',reef.name+' · '+reef.count+' coral beds');routeChoices();};
  el.append(b);
 });
}
function menu(){
 round=null;phase('menu');configureReef(index);demonstration=preview();
 text('eyebrow','A LITTLE CARE. A WORLD OF LIFE.');text('title','REEFWARD');
 text('description',!graphic?'This reef needs a browser with WebGL.':profile.active?'Your living garden is waiting.':'Plant. Nourish. Watch life return.');
 show('rating',false);actions(profile.active?'Continue reef':'Grow a reef',profile.active?'New garden':null);routeChoices();rewards();
}
function begin(){
 audio.unlock();sdk.prepare();session=false;round=C.newReef(index);profile.active=round;selected=0;configureReef(index);renderBeds();renderSeeds();updateHUD();localSave();
 if(!reduced){
  phase('intro');text('film-tag',C.reefs[index].caption);text('film-title','Every reef starts small.');
 }else phase('ready');
}
function resume(){
 round=profile.active;if(!round)return;
 configureReef(round.index);sdk.prepare();session=false;selected=0;renderBeds();renderSeeds();phase('ready');updateHUD();audio.unlock();
}
function committed(){
 if(!session){sdk.start();session=true;}
 if(mode==='ready')phase('play');
}
function plantBed(i){
 if(!['play','ready'].includes(mode)||!C.plant(round,i,selected))return;
 committed();audio.unlock();audio.event('plant');view.burst(i,C.coralTypes[selected].tip);
 $('bed-'+i).hidden=true;note(C.coralTypes[selected].name+' planted');
 updateHUD();checkpoint();
}
function feed(){
 if(!['play','ready'].includes(mode))return;
 if(!round.planted.some(Boolean)){note('Tap a glowing bed to plant');return;}
 if(!C.releaseFood(round))return;
 committed();audio.unlock();audio.event('feed');checkpoint();updateHUD();
}
function turn(delta){if(!round||!['play','ready'].includes(mode))return;C.setCurrent(round,round.direction+delta);updateDial();checkpoint();}
function updateDial(){
 if(!round)return;
 const degree=Math.round(round.direction*180/Math.PI)%360;
 $('needle').style.transform='rotate('+(degree)+'deg)';
 $('dial').setAttribute('aria-valuenow',String(degree));
 
 const count=round.planted.reduce((n,c,i)=>n+Number(c&&!c.bloomed&&C.aligned(round,i)),0);
 $('dial').setAttribute('aria-valuetext',['North','East','South','West'][Math.round(degree/90)%4]+' current, '+count+' coral aligned');
}
function renderSeeds(){
 const tray=$('seed-tray');tray.replaceChildren();
 C.coralTypes.forEach((type,i)=>{
  const b=document.createElement('button'),image=document.createElement('img'),name=document.createElement('span');
  b.className='seed';b.setAttribute('aria-label','Plant '+type.name);b.setAttribute('aria-pressed',String(i===selected));image.src=images.seeds[i]||'';image.alt='';name.textContent=type.name;
  b.append(image,name);b.onclick=()=>{selected=i;renderSeeds();audio.unlock();};tray.append(b);
 });
}
function renderBeds(){
 const root=$('sockets');root.replaceChildren();
 C.reefs[index].slots.forEach((s,i)=>{
  const b=document.createElement('button'),plus=document.createElement('span');
  b.id='bed-'+i;b.className='plant-bed';b.setAttribute('aria-label','Plant coral in bed '+(i+1)+', '+['north','east','south','west'][s[2]]+' current');
  plus.textContent='+';b.append(plus);b.hidden=!!round.planted[i];b.onclick=()=>plantBed(i);root.append(b);
 });
}
function updateHUD(){
 if(!round)return;
 text('chapter','SANCTUARY '+String(index+1).padStart(2,'0'));text('reef-name',C.reefs[index].name);
 $('goal').innerHTML='<b>'+round.blooms+'</b> / '+round.planted.length+' in bloom';
 const empty=round.planted.findIndex(c=>!c);
 [...$('sockets').children].forEach((el,i)=>el.classList.toggle('selected',i===empty));
 let hint;
 if(empty>=0)hint='Tap + to plant. Mix all three coral.';
 else if(round.blooms<round.planted.length){
  const count=round.planted.reduce((n,c,i)=>n+Number(c&&!c.bloomed&&C.aligned(round,i)),0);
  hint=count?'Feed · '+count+' coral love this current':'Turn the tide. Find a glowing bed.';
 }else hint='Feed your new visitors.';
 text('hint',hint);updateDial();
}
function pause(){
 if(!['play','ready'].includes(mode))return;
 resumeMode=mode;checkpoint();phase('paused');
 text('eyebrow',C.reefs[index].name.toUpperCase());text('title','A quiet moment');
 text('description',round.blooms+' of '+round.planted.length+' coral in bloom');
 actions('Resume','Home');show('rating',false);show('progress',false);rewards();
}
function complete(){
 if(!round.done||mode!=='play')return;
 sdk.end();session=false;
 profile.best[index]=Math.max(profile.best[index],C.rating(round));
 round.fish.forEach(f=>{profile.journal[f.kind]=true;});
 profile.active=null;localSave();sdk.save();audio.event('complete');
 if(reduced){result();return;}
 phase('outro');text('film-tag',C.reefs[index].name.toUpperCase());text('film-title','Life found its way back.');
}
function result(){
 phase('result');show('rating',true);show('progress',false);
 const stars=C.rating(round);text('eyebrow','A SANCTUARY RESTORED');text('title','A living reef');
  const diverse=new Set(round.planted.map(c=>c.type)).size>=3;
 const advice=stars===3?'Perfect tide care':!diverse?'Mix three coral for another star':'Follow each current for gold';
 text('description',round.planted.length+' coral · '+round.fish.length+' fish · '+advice);
 text('rating','★'.repeat(stars)+'☆'.repeat(3-stars));$('rating').setAttribute('aria-label',stars+' of 3 stars');
 actions(index<C.reefs.length-1?'Next sanctuary':'Grow again','Reef journal');rewards();
}
function journal(){
 resumeMode=mode;
 if(['play','ready'].includes(mode))checkpoint();
 audio.setActive(false);
 $('species-grid').replaceChildren();
 C.species.forEach((s,i)=>{
  const unlocked=profile.journal[i]||round?.fish.some(f=>f.kind===i),card=document.createElement('article'),image=document.createElement('img'),name=document.createElement('span');
  card.className='species'+(unlocked?'':' locked');image.src=images.fishes[i]||'';image.alt=unlocked?s.name:'Undiscovered fish';name.textContent=unlocked?s.name:'Undiscovered';
  card.append(image,name);$('species-grid').append(card);
 });
 mode='journal';$('journal').showModal();
}
function closeJournal(){if(mode!=='journal')return;$('journal').close();mode=resumeMode;audio.setActive(mode!=='paused');last=0;}
function drawPositions(){
 if(!round||!['play','ready'].includes(mode))return;
 const rect=$('sea').getBoundingClientRect();
 for(const [i,s] of view.sockets.entries()){
  const el=$('bed-'+i);if(el.hidden)continue;
  const [x,y]=view.point(s.point.x,s.point.y+.13,s.point.z);
  el.style.left=clamp(x+rect.left,22,innerWidth-22)+'px';el.style.top=clamp(y+rect.top,62,innerHeight-118)+'px';
 }
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function onEvents(events){
 for(const event of events){
  if(event.type==='nourish'){
   const s=view.sockets[event.slot];view.burst(event.slot,event.match?0xf1e4aa:0xd0e9da);
   audio.event('nourish',event.match?2:1);
  }else if(event.type==='bloom'){
   audio.event('bloom',round.blooms);view.burst(event.slot,C.coralTypes[round.planted[event.slot].type].tip);
  }else if(event.type==='arrival'){
   profile.journal[event.kind]=true;note(C.species[event.kind].name+' arrived');checkpoint();
  }else if(event.type==='feeding'){audio.event('eat');}
  else if(event.type==='complete')complete();
 }
 if(events.length)updateHUD();
}
function frame(now){
 requestAnimationFrame(frame);
 const dt=last?Math.min((now-last)/1000,.05):0;last=now;
 if(document.hidden||!graphic||mode==='paused'||mode==='journal')return;
 totalTime+=dt;modeTime+=dt;toastTime-=dt;
 if(toastTime<=0)$('toast').classList.remove('show');
 if(mode==='intro'&&modeTime>2.9)phase('ready');
 else if(mode==='outro'&&modeTime>3.3)result();
 if(mode==='play'){
  if(heldFeed&&round.cooldown<=0)feed();
  accumulator+=dt;
  while(accumulator>=1/60&&mode==='play'){accumulator-=1/60;onEvents(C.tick(round,1/60));}
  saveClock+=dt;
  if(saveClock>.65){checkpoint();saveClock=0;}
 }
 if(mode==='menu'){
  for(const f of demonstration.fish)Life.swimFish(f,[],dt,totalTime);
 }
 const pictured=mode==='menu'?demonstration:round;
 view.frame(mode,mode==='intro'||mode==='outro'||mode==='result'?modeTime:totalTime,pictured,dt,rewards(false));
 drawPositions();
 $('feed').classList.toggle('cooling',!!round&&round.cooldown>0);
}
$('primary').onclick=()=>{
 if(mode==='menu'){profile.active?resume():begin();}
 else if(mode==='paused'){phase(resumeMode);audio.unlock();updateHUD();}
 else if(mode==='result'){index=index<C.reefs.length-1?index+1:0;begin();}
};
$('secondary').onclick=()=>{
 if(mode==='menu'){profile.active=null;localSave();begin();}
 else if(mode==='paused'){sdk.end();session=false;menu();}
 else if(mode==='result')journal();
};
$('pause').onclick=pause;$('skip').onclick=()=>{if(mode==='intro')phase('ready');else if(mode==='outro')result();};
$('book').onclick=journal;$('close-journal').onclick=closeJournal;
$('journal').addEventListener('cancel',e=>{e.preventDefault();closeJournal();});
$('sound').onclick=()=>{profile.muted=!profile.muted;audio.mute(profile.muted);$('sound').setAttribute('aria-label',profile.muted?'Enable sound':'Mute sound');$('sound').textContent=profile.muted?'♩':'♪';localSave();};
$('feed').addEventListener('pointerdown',e=>{
 if(e.button!==0)return;e.preventDefault();feedPointer=e.pointerId;heldFeed=true;$('feed').setPointerCapture(e.pointerId);feed();
});
function endFeed(e){if(e.pointerId!==feedPointer)return;heldFeed=false;feedPointer=null;}
$('feed').addEventListener('pointerup',endFeed);$('feed').addEventListener('pointercancel',endFeed);$('feed').addEventListener('lostpointercapture',()=>{heldFeed=false;feedPointer=null;});
$('feed').addEventListener('click',e=>{if(e.detail===0)feed();});
$('turn-left').onclick=()=>turn(-Math.PI/2);$('turn-right').onclick=()=>turn(Math.PI/2);
function dialAngle(e){
 const r=$('dial').getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
 return Math.atan2(x,-y);
}
$('dial').addEventListener('pointerdown',e=>{
 if(e.button!==0||!['play','ready'].includes(mode))return;
 e.preventDefault();dialPointer=e.pointerId;dragStart={a:dialAngle(e),direction:round.direction,x:e.clientX,y:e.clientY};
 $('dial').setPointerCapture(e.pointerId);
});
$('dial').addEventListener('pointermove',e=>{
 if(e.pointerId!==dialPointer||!dragStart)return;
 C.setCurrent(round,dragStart.direction+(dialAngle(e)-dragStart.a));updateDial();
});
$('dial').addEventListener('pointerup',e=>{
 if(e.pointerId!==dialPointer)return;
 if(Math.hypot(e.clientX-dragStart.x,e.clientY-dragStart.y)<5)turn(Math.PI/2);
 else {C.setCurrent(round,Math.round(round.direction/(Math.PI/2))*Math.PI/2);updateDial();checkpoint();}
 dialPointer=null;dragStart=null;audio.unlock();audio.event('turn');
});
$('dial').addEventListener('pointercancel',()=>{dialPointer=null;dragStart=null;});
document.addEventListener('keydown',e=>{
 if(e.target.closest('dialog'))return;
 if(e.key==='Escape'){if(['play','ready'].includes(mode))pause();return;}
 if(['ArrowLeft','ArrowRight',' ','1','2','3'].includes(e.key))e.preventDefault();
 if(e.repeat)return;
 if(e.key==='ArrowLeft')turn(-Math.PI/2);
 if(e.key==='ArrowRight')turn(Math.PI/2);
 if(e.key===' ')feed();
 if(['1','2','3'].includes(e.key)){selected=Number(e.key)-1;renderSeeds();}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();audio.setActive(false);}else{last=0;audio.setActive(!['paused','journal'].includes(mode));}});
window.addEventListener('pagehide',e=>{checkpoint();if(!e.persisted)sdk.stop();});
if(view){
 let inspection=null;
 const surface=view.renderer.domElement;
 surface.addEventListener('pointerdown',event=>{
  if(event.button!==0||!['play','ready','menu'].includes(mode))return;
  inspection={id:event.pointerId,x:event.clientX,angle:view.orbit||0};
  surface.setPointerCapture(event.pointerId);
 });
 surface.addEventListener('pointermove',event=>{
  if(inspection?.id===event.pointerId)view.orbit=clamp(inspection.angle+(event.clientX-inspection.x)*.006,-.70,.70);
 });
 surface.addEventListener('pointerup',()=>{inspection=null;});
 surface.addEventListener('pointercancel',()=>{inspection=null;});
 new ResizeObserver(()=>view.resize()).observe($('sea'));
 view.renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();graphic=false;$('primary').disabled=true;text('description','Reconnecting to the graphics device…');});
 view.renderer.domElement.addEventListener('webglcontextrestored',()=>{graphic=true;view.resize();$('primary').disabled=false;});
}
renderSeeds();menu();requestAnimationFrame(frame);



