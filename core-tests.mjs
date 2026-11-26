import assert from 'node:assert/strict';
import * as C from './core.mjs';
import * as Life from './life-source.mjs';
let count=0;
function check(value,message){assert(value,message);count++;}
for(let level=0;level<C.reefs.length;level++){
 let r=C.newReef(level),blooms=0,finishes=0;
 r.planted.forEach((_,i)=>check(C.plant(r,i,i%3),'plant a free bed'));
 check(!C.plant(r,0,1),'one coral per bed, duplicate does not replace it');
 let recovered=false;
 for(let f=0;f<120*90&&!r.done;f++){
  const target=r.planted.findIndex(c=>!c.bloomed);
  if(target>=0)C.setCurrent(r,C.reefs[level].slots[target][2]*Math.PI/2);
  if(r.cooldown===0)C.releaseFood(r);
  const events=C.tick(r,1/120);
  for(const e of events){if(e.type==='bloom')blooms++;if(e.type==='complete')finishes++;}
  if(!recovered&&r.blooms>=1){
   const saved=JSON.parse(JSON.stringify(r));r=C.validRound(saved);assert.deepEqual(r,saved);recovered=true;
  }
 }
 check(r.done&&C.rating(r)===3&&recovered,'all six gardens finish with full rating and checkpoint recovery');
 check(blooms===r.planted.length&&finishes===1&&C.tick(r,1).length===0,'growth and completion are once-only');
 check(r.feedings>=3&&r.fish.length<=Life.FISH_MAX,'food pursuit runs the real fish lifecycle within cap');
 check(!C.releaseFood(r)&&!C.plant(r,0,0),'completed garden rejects further scoring actions');
}
let r=C.newReef(0);C.plant(r,0,0);C.plant(r,1,1);C.setCurrent(r,0);C.releaseFood(r);C.tick(r,1.0);
check(r.planted[0].growth>r.planted[1].growth,'aligned current has a genuine growth benefit');
check(C.rating(r)===0,'unfinished reefs never award medals');
const before=JSON.stringify(r);check(!C.plant(r,-1,0)&&!C.plant(r,1,4)&&!C.plant(r,999,0),'invalid inputs do not mutate');
check(before===JSON.stringify(r),'invalid inputs preserve state');
check(C.validRound({...r,time:Infinity})===null&&C.validRound({...r,fish:[]})===null,'invalid snapshots rejected');
const f=Life.createFish(0,0,2);f.x=f.y=f.z=0;f.satiation=34;
const near={id:5,x:.03,y:0,z:0},far={id:6,x:3,y:1,z:2};
check(Life.detectPellet(f,[far,near])===near,'ported nearest-pellet ranking');
check(Life.swimFish(f,[near],.01,0)===5&&f.satiation===39,'ported eat threshold and +5 satiation');
Life.swimFish(f,[],10,10);
check(f.bulk===1&&f.age===1&&f.satiation===38,'ported ten-second age/satiation/growth transition');
assert.deepEqual(Life.toward({x:0,y:0,z:0},{x:0,y:0,z:2},1),{x:0,y:0,z:1});
const p=C.profile({best:[3],journal:[true],rewards:{like:true},active:r,updated:10,muted:true});
const merged=C.mergeProfile(p,{best:[1,2],journal:[false,true],rewards:{comment:true},updated:5});
check(merged.best[0]===3&&merged.best[1]===2&&merged.journal[0]&&merged.journal[1]&&merged.rewards.comment&&merged.muted&&merged.active.time===r.time,'scoped cloud merge preserves progress and newer local garden');
console.log(JSON.stringify({checks:count,scope:'six complete reefs, actual source-port food/growth, checkpoints, rewards and current benefit'}));
