// Gameplay port from cxreiff/lifecycler, MIT option.
// c7b72421f5bd1109de6c6641c5188ee37adb5351
// The original Rust snapshots and license are in upstream/.
export const FISH_MAX=12;
export const FISH_SATIATION_MAX=64;
export const FISH_BULK_MAX=32;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export function toward(position,target,step){
 const d=distance(position,target);
 if(d<=step)return {...target};
 const f=step/d;
 return {x:position.x+(target.x-position.x)*f,y:position.y+(target.y-position.y)*f,z:position.z+(target.z-position.z)*f};
}
// behavior.rs detect_pellet ranks all food and chooses the nearest.
export function detectPellet(fish,pellets){
 let best=null,rank=Infinity;
 for(const p of pellets){
  const d=distance(fish,p);
  if(d<rank){best=p;rank=d;}
 }
 return rank<5.6?best:null;
}
export function createFish(id,kind,seed){
 return {id,kind,x:Math.sin(seed*4.1)*3,y:2.6+(id%3)*.42,z:2.7,angle:0,satiation:32,bulk:0,age:0,ageClock:0,behavior:'seek',target:{x:Math.sin(seed*5)*3.1,y:2.3,z:Math.cos(seed*3)*3.7},timer:0,eaten:0};
}
export function swimFish(fish,pellets,dt,time){
 let eaten=null;
 const food=fish.satiation<FISH_SATIATION_MAX?detectPellet(fish,pellets):null;
 // fish_behavior.rs behavior_seek_pellet: fourfold seek speed, then +5 satiation.
 if(food){
  fish.behavior='food';
  const next=toward(fish,food,dt*2.8);
  fish.angle=Math.atan2(food.x-fish.x,food.z-fish.z);
  Object.assign(fish,next);
  if(distance(fish,food)<.22){fish.satiation+=5;fish.eaten++;fish.timer=0;eaten=food.id;}
 }else{
  fish.behavior='seek';fish.timer+=dt;
  if(distance(fish,fish.target)<.22||fish.timer>8){
   const n=fish.id*2.17+time*.29;
   fish.target={x:Math.sin(n*1.7)*3.25,y:2.20+(1+Math.sin(n))*1.06,z:Math.cos(n)*3.7};
   fish.timer=0;
  }
  const next=toward(fish,fish.target,dt*.70);
  fish.angle=Math.atan2(next.x-fish.x,next.z-fish.z);
  Object.assign(fish,next);
 }
 // lifecycle.rs age_the_living_system: ten-second ticks, satiation and bulk.
 fish.ageClock+=dt;
 while(fish.ageClock>=10){
  fish.ageClock-=10;fish.age++;fish.satiation=Math.max(0,fish.satiation-1);
  if(fish.satiation>FISH_SATIATION_MAX/2&&fish.bulk<FISH_BULK_MAX)fish.bulk++;
 }
 // Adaptation: lifetime depletion sends a fish back to forage instead of killing it.
 fish.x=Math.max(-4.15,Math.min(4.15,fish.x));fish.y=Math.max(1.9,Math.min(4.6,fish.y));fish.z=Math.max(-4.5,Math.min(4.5,fish.z));
 return eaten;
}
