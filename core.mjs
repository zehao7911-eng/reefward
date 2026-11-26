import {createFish,swimFish,FISH_MAX} from './life-source.mjs';
export const coralTypes=[
 {name:'Staghorn',color:0xffad6b,tip:0xffe3a7,hex:'#ffbb7e',symbol:'♧'},
 {name:'Sea fan',color:0xe77ca9,tip:0xffbfd8,hex:'#ffa5d0',symbol:'✺'},
 {name:'Anemone',color:0x937be0,tip:0x96f1e1,hex:'#c1b1ff',symbol:'✿'},
];
export const reefs=[
 {name:'First Light',caption:'THE REEF BEGINS WITH YOU',water:0x168b9e,fog:0x309cae,stone:0x5a9692,sand:0xb3c9b3,sky:0xc3eeec,count:4,speed:1,slots:[[-1.85,1.4,0],[.15,2.2,1],[1.8,.15,2],[-.4,-1.6,3]]},
 {name:'Blooming Lagoon',caption:'MAKE ROOM FOR LIFE',water:0x118aa2,fog:0x288faa,stone:0x4f8f8e,sand:0xc3d2ba,sky:0xc1e9f1,count:5,speed:1,slots:[[-2,1.7,0],[.3,2.8,1],[2,1.25,2],[-1.3,-1,3],[1,-2,0]]},
 {name:'Kelp Cathedral',caption:'A FOREST BENEATH THE WAVES',water:0x217a81,fog:0x3a9491,stone:0x527e77,sand:0xb7c6a7,sky:0xcde3cc,count:6,speed:1,slots:[[-2,2,0],[.1,2.9,1],[2,1.9,2],[-1.8,-.5,3],[.6,-.6,0],[1,-2.7,1]]},
 {name:'Opal Grotto',caption:'SMALL LIGHTS FIND EACH OTHER',water:0x305485,fog:0x406b97,stone:0x687789,sand:0xadb8c7,sky:0xb0bde5,count:7,speed:1,slots:[[-2.1,2.3,0],[.1,3.1,1],[2.1,2,2],[-2.1,-.25,3],[.1,.5,0],[2,-.7,1],[.1,-2.7,2]]},
 {name:'Sunken Garden',caption:'LET THE GARDEN FIND ITS RHYTHM',water:0x197d91,fog:0x3b8d9c,stone:0x648d8d,sand:0xcac6ac,sky:0xe9dfca,count:8,speed:1,slots:[[-2.4,2.3,0],[-.2,3.5,1],[2.1,2.35,2],[-2.5,-.1,3],[.05,.9,0],[2.4,-.2,1],[-1.2,-2.2,2],[1.25,-2.4,3]]},
 {name:'Aurora Sanctuary',caption:'A WHOLE WORLD, ALIVE',water:0x275787,fog:0x397d9a,stone:0x627f92,sand:0xc2c5d2,sky:0xc0cae6,count:9,speed:1,slots:[[-2.4,2.5,0],[-.1,3.5,1],[2.3,2.5,2],[-2.45,.0,3],[0,.65,0],[2.4,-.1,1],[-2.2,-2.4,2],[.05,-2.9,3],[2.25,-2.5,0]]},
];
export const species=[
 {name:'Lagoon Clownfish',color:0xffa245,accent:0xffeee0,shape:0},
 {name:'Sapphire Tang',color:0x469bf1,accent:0xffdf72,shape:1},
 {name:'Rose Anthias',color:0xff97ae,accent:0xf7e0ad,shape:0},
 {name:'Copper Butterflyfish',color:0xfac96c,accent:0x425173,shape:1},
 {name:'Lilac Damselfish',color:0x9f8df0,accent:0xabf4e7,shape:0},
 {name:'Moon Angelfish',color:0xa7e7e0,accent:0x6093be,shape:2},
 {name:'Peach Parrotfish',color:0x79d6b5,accent:0xefacbc,shape:1},
 {name:'Pearl Moorish Idol',color:0xffeab9,accent:0x465a73,shape:2},
 {name:'Aurora Wrasse',color:0x83d6e4,accent:0xcf9cdb,shape:0},
];
export const wrap=a=>(a% (Math.PI*2)+Math.PI*2)%(Math.PI*2);
export function bedHeight(x,z){
 return .43+.64*Math.exp(-(x*x*.11+z*z*.042))+.13*Math.sin(x*1.7+z*.6)*Math.cos(z*1.1);
}
export function newReef(index){
 return {index,time:0,direction:0,pulses:0,cooldown:0,seed:473+index*31,next:0,planted:reefs[index].slots.map(()=>null),packets:[],pellets:[],fish:[createFish(0,1,1)],feedings:0,blooms:0,echo:0,done:false,usedHint:false};
}
export function plant(r,slot,type){
 if(r.done||!Number.isInteger(slot)||slot<0||slot>=r.planted.length||r.planted[slot]||!Number.isInteger(type)||!coralTypes[type])return false;
 r.planted[slot]={type,growth:.16,bloomed:false,flash:1,aligned:0};
 return true;
}
export function setCurrent(r,angle){
 if(Number.isFinite(angle))r.direction=wrap(angle);
}
export function aligned(r,i){
 const need=reefs[r.index].slots[i][2]*Math.PI/2;
 return Math.cos(need-r.direction)>.70;
}
export function releaseFood(r){
 if(r.done||r.cooldown>0||!r.planted.some(Boolean))return false;
 r.cooldown=.82;r.pulses++;
 const config=reefs[r.index];
 r.planted.forEach((c,i)=>{
  if(!c||c.bloomed)return;
  const [x,z]=config.slots[i],match=aligned(r,i),amount=match?.30:.045;
  r.packets.push({id:++r.next,slot:i,time:.72+i*.055,age:0,amount,match,x,z});
 });
 // Pellet movement and fish food pursuit originate in lifecycler.
 for(let i=0;i<5&&r.pellets.length<32;i++){
  const a=r.direction,s=(i-2)*.65;
  r.pellets.push({id:++r.next,x:-Math.sin(a)*2.7+Math.cos(a)*s,y:2.5+(i%2)*.45,z:-Math.cos(a)*2.7-Math.sin(a)*s,life:11});
 }
 return true;
}
export function tick(r,dt){
 if(r.done||!Number.isFinite(dt)||dt<=0)return [];
 const events=[];r.time+=dt;r.cooldown=Math.max(0,r.cooldown-dt);r.echo=Math.max(0,r.echo-dt);
 for(const c of r.planted)if(c)c.flash=Math.max(0,c.flash-dt);
 for(const p of r.packets){
  p.age+=dt;
  if(p.age>=p.time&&!p.used){
   p.used=true;
   const c=r.planted[p.slot],was=c.bloomed;
   c.growth=Math.min(1,c.growth+p.amount);c.flash=1;
   if(p.match)c.aligned++;
   events.push({type:'nourish',slot:p.slot,match:p.match});
   if(!was&&c.growth>=1){
    c.bloomed=true;r.blooms++;r.echo=1.8;
    events.push({type:'bloom',slot:p.slot});
    const kind=(r.index+c.type*2+r.blooms-1)%species.length;
    for(let i=0;i<2&&r.fish.length<FISH_MAX;i++){
     const id=r.fish.length;
     const f=createFish(id,kind,r.index*6+id+1);r.fish.push(f);
    }
    events.push({type:'arrival',kind});
   }
  }
 }
 r.packets=r.packets.filter(p=>!p.used);
 for(const p of r.pellets){
  p.life-=dt;p.x+=Math.sin(r.direction)*dt*.32;p.z+=Math.cos(r.direction)*dt*.32;p.y=Math.max(1.7,p.y-dt*.048);
 }
 const consumed=new Set();
 for(const fish of r.fish){
  const id=swimFish(fish,r.pellets.filter(p=>!consumed.has(p.id)),dt,r.time);
  if(id!==null){consumed.add(id);r.feedings++;if(r.feedings%5===1)events.push({type:'feeding'});}
 }
 r.pellets=r.pellets.filter(p=>p.life>0&&!consumed.has(p.id));
 if(r.blooms===r.planted.length&&r.feedings>=3){
  r.done=true;events.push({type:'complete'});
 }
 return events;
}
export function rating(r){
 if(!r.done)return 0;
 const diverse=new Set(r.planted.filter(Boolean).map(c=>c.type)).size>=3;
 const efficient=r.planted.filter(Boolean).every(c=>c.aligned>=2);
 return 1+Number(diverse)+Number(efficient);
}
export function validRound(raw){
 if(!raw||!Number.isInteger(raw.index)||!reefs[raw.index]||raw.done!==false||!Number.isFinite(raw.time)||raw.time<0||raw.time>86400)return null;
 if(!Array.isArray(raw.planted)||raw.planted.length!==reefs[raw.index].count||!Number.isFinite(raw.direction))return null;
 for(const c of raw.planted)if(c&&(!coralTypes[c.type]||!Number.isFinite(c.growth)||c.growth<.16||c.growth>1||typeof c.bloomed!=='boolean'||!Number.isFinite(c.aligned)||c.aligned<0))return null;
 if(!Array.isArray(raw.fish)||raw.fish.length<1||raw.fish.length>FISH_MAX||!Array.isArray(raw.pellets)||raw.pellets.length>32||!Array.isArray(raw.packets)||raw.packets.length>30)return null;
 const finiteTree=x=>typeof x==='number'?Number.isFinite(x):x&&typeof x==='object'?Object.values(x).every(finiteTree):true;
 if(!finiteTree(raw))return null;
 for(const f of raw.fish)if(!species[f.kind]||![f.x,f.y,f.z,f.angle,f.satiation,f.bulk,f.ageClock,f.timer,f.eaten,f.target?.x,f.target?.y,f.target?.z].every(Number.isFinite)||f.bulk<0||f.bulk>32)return null;
 for(const p of raw.packets)if(!raw.planted[p.slot]||p.age<0||p.time<=0||p.amount<0||p.amount>.3)return null;
 for(const key of ['pulses','cooldown','seed','next','feedings','blooms','echo'])if(!Number.isFinite(raw[key])||raw[key]<0)return null;
 return JSON.parse(JSON.stringify(raw));
}
export function profile(raw){
 return {best:reefs.map((_,i)=>Number.isInteger(raw?.best?.[i])?Math.max(0,Math.min(3,raw.best[i])):0),rewards:{like:raw?.rewards?.like===true,comment:raw?.rewards?.comment===true},muted:raw?.muted===true,journal:species.map((_,i)=>raw?.journal?.[i]===true),active:validRound(raw?.active),updated:Number.isFinite(raw?.updated)?raw.updated:0};
}
export function mergeProfile(local,raw){
 const remote=profile(raw);
 return {best:local.best.map((n,i)=>Math.max(n,remote.best[i])),rewards:{like:local.rewards.like||remote.rewards.like,comment:local.rewards.comment||remote.rewards.comment},muted:local.muted,journal:local.journal.map((n,i)=>n||remote.journal[i]),active:remote.updated>local.updated?remote.active:local.active,updated:Math.max(local.updated,remote.updated)};
}


