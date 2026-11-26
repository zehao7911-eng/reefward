import {coralTypes,reefs,species,bedHeight,aligned} from './core.mjs';
const T=globalThis.THREE,PI=Math.PI,TAU=PI*2;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const colors=new Map(),geometries={
 ball:new T.SphereGeometry(.5,20,13),rod:new T.CylinderGeometry(.5,.5,1,10),ring:new T.TorusGeometry(.5,.034,7,42),
 cone:new T.ConeGeometry(.5,1,12),plane:new T.PlaneGeometry(1,1),
};
function material(color,finish='soft'){
 const key=color+':'+finish;
 if(!colors.has(key)){
  const c=new T.Color(color).convertSRGBToLinear();
  const m=new T.MeshStandardMaterial({color:c,roughness:finish==='glass'?.27:.68,metalness:finish==='gold'?.36:0,emissive:finish==='glow'?c:0,emissiveIntensity:finish==='glow'?.32:0,side:T.DoubleSide});
  colors.set(key,m);
 }
 return colors.get(key);
}
function shape(p,geo,c,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,finish='soft'){
 const m=new T.Mesh(geometries[geo]??geo,material(c,finish));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);p.add(m);return m;
}
const ball=(p,c,x,y,z,a,b=a,d=a)=>shape(p,'ball',c,x,y,z,a,b,d);
function stem(p,c,a,b,r1,r2=r1){
 const length=a.distanceTo(b),mesh=shape(p,'rod',c,0,0,0,r1,length,r2);
 mesh.position.copy(a).lerp(b,.5);mesh.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());return mesh;
}
function instance(group){
 group.updateMatrix();
 for(const child of group.children)child.updateMatrix();
 const batches=new Map();
 for(const child of [...group.children]){
  if(!child.isMesh)continue;
  const k=child.geometry.id+':'+child.material.id;
  if(!batches.has(k))batches.set(k,[]);
  batches.get(k).push(child);
 }
 for(const list of batches.values()){
  if(list.length<3)continue;
  const batch=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);
  list.forEach((m,i)=>{batch.setMatrixAt(i,m.matrix);group.remove(m);});
  batch.castShadow=true;batch.receiveShadow=true;group.add(batch);
 }
}
function random(seed){return()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296;};}
function shade(c,f){return new T.Color(c).multiplyScalar(f).getHex();}
function branch(p,a,b,r,c){
 stem(p,c,a,b,r);ball(p,c,...b.toArray(),r*1.03);
}
function staghorn(p,seed){
 const rand=random(seed),palette=[0xe78554,0xf6a56b,0xffbc7d,0xffd6a0];
 for(let arm=0;arm<4;arm++){
  const phase=arm*2.4,base=V(Math.sin(phase)*.18,.05,Math.cos(phase)*.15);
  const h=1.25+rand()*.50,top=V(Math.sin(phase)*.43,h,Math.cos(phase)*.30);
  let last=base;
  for(let i=1;i<=6;i++){
   const f=i/6,pt=base.clone().lerp(top,f);pt.x+=Math.sin(f*3+phase)*.12;
   branch(p,last,pt,.17*(1-f*.48),palette[Math.min(3,Math.floor(f*3))]);last=pt;
  }
  for(let j=0;j<4;j++){
   const f=.28+j*.15,a=base.clone().lerp(top,f),turn=phase+j*2.63;
   const b=a.clone().add(V(Math.sin(turn)*(.29+rand()*.24),.38+rand()*.24,Math.cos(turn)*.32));
   let last=a;
   for(let k=1;k<=3;k++){
    const pt=a.clone().lerp(b,k/3);pt.y+=Math.sin(k/3*PI)*.06;
    branch(p,last,pt,.095-k*.014,palette[Math.min(3,1+k)]);last=pt;
   }
   ball(p,0xffe6b6,b.x,b.y+.025,b.z,.10);
   if(j%2===0){
    const tip=a.clone().lerp(b,.62).add(V(-Math.cos(turn)*.19,.21,Math.sin(turn)*.19));
    branch(p,a.clone().lerp(b,.62),tip,.064,palette[2]);
    ball(p,0xffe6b6,tip.x,tip.y,tip.z,.07);
   }
  }
  ball(p,0xffebc9,top.x,top.y+.035,top.z,.10,.13,.10);
 }
 for(let i=0;i<12;i++){
  const a=rand()*TAU,r=rand()*.33;
  ball(p,0xd17a68,Math.sin(a)*r,.035,Math.cos(a)*r,.16,.10,.13);
 }
}
function fan(p,seed){
 const rand=random(seed),a=V(0,.04,0),b=V(0,.42,0);
 branch(p,a,b,.15,0xb6749f);
 for(let n=0;n<11;n++){
  const angle=-1.08+n*.216,r=1.30+rand()*.25,root=V(0,.27,0);
  let last=root;
  for(let k=1;k<=7;k++){
   const f=k/7,pt=V(Math.sin(angle)*r*f,.27+Math.cos(angle)*r*f,Math.sin(f*5+angle*4)*.065);
   branch(p,last,pt,.075-f*.038,k<3?0xc47aa6:k<6?0xeaa1bd:0xffc9db);last=pt;
   if(k>2&&n<10){
    const nextAngle=angle+.216,pt2=V(Math.sin(nextAngle)*r*f,.27+Math.cos(nextAngle)*r*f,Math.sin(f*5+nextAngle*4)*.065);
    stem(p,k%2?0xe48fb4:0xf5b7cc,pt,pt2,.022);
    const mid=pt.clone().lerp(pt2,.5).add(V(0,.055,0));
    ball(p,0xffd0d9,mid.x,mid.y,mid.z,.041);
   }
  }
  ball(p,0xffd8df,last.x,last.y,last.z,.075);
 }
 // Perforated soft web with veins and visible holes.
 const verts=[],indices=[];
 for(let row=0;row<7;row++)for(let n=0;n<21;n++){
  const angle=-1.08+n*.108,r=.36+row*.175;
  verts.push(Math.sin(angle)*r,.27+Math.cos(angle)*r,Math.sin(r*4+angle*4)*.065);
 }
 for(let row=0;row<6;row++)for(let n=0;n<20;n++){
  if((row+n)%3===0)continue;
  const i=row*21+n;indices.push(i,i+1,i+21,i+1,i+22,i+21);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals();
 shape(p,geo,0xe28db6,0,0,0,1,1,1);
}
function anemone(p,seed){
 const rand=random(seed),arms=[];
 ball(p,0x9178bf,0,.18,0,.95,.35,.85);
 shape(p,'ring',0xc7a0e5,0,.32,0,.72,.72,.72,PI/2);
 for(let i=0;i<24;i++){
  const a=i*2.40,r=.15+rand()*.24,h=.68+rand()*.48;
  const group=new T.Group();group.position.set(Math.sin(a)*r,.20,Math.cos(a)*r);p.add(group);
  let last=V();
  for(let k=1;k<=5;k++){
   const f=k/5,point=V(Math.sin(a)*f*f*.25,h*f,Math.cos(a)*f*f*.25);
   branch(group,last,point,.10-f*.055,k<3?0x9d8bd4:0xb9a5e5);last=point;
  }
  ball(group,0xa2eadc,last.x,last.y,last.z,.125,.15,.125);
  instance(group);arms.push(group);
 }
 p.userData.arms=arms;
 for(let i=0;i<9;i++){
  const a=i*2.4;ball(p,0xd2b6ed,Math.sin(a)*.21,.37,Math.cos(a)*.21,.14,.07,.14);
 }
}
function coralModel(type,seed=473){
 const group=new T.Group();[staghorn,fan,anemone][type](group,seed);instance(group);
 group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 return group;
}
function rock(seed){
 const rand=random(seed),geo=new T.SphereGeometry(.5,19,13),p=geo.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.072*Math.sin(x*21+z*17)*Math.sin(y*24+seed);
  p.setXYZ(i,x*k,y*k,z*k);
 }
 geo.computeVertexNormals();return geo;
}
function terrain(){
 const verts=[],indices=[],N=46;
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
  const x=(i/N-.5)*9.1,z=(j/N-.5)*11.5,r=Math.sqrt((x/4.55)**2+(z/5.75)**2);
  const y=bedHeight(x,z)-smooth((r-.60)/.40)*1.31;
  verts.push(x,y,z);
 }
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const n=j*(N+1)+i;indices.push(n,n+N+1,n+1,n+1,n+N+1,n+N+2);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals();return geo;
}
function fishTexture(kind){
 const c=document.createElement('canvas');c.width=256;c.height=128;const ctx=c.getContext('2d'),s=species[kind];
 const css=x=>'#'+x.toString(16).padStart(6,'0');
 const g=ctx.createLinearGradient(0,0,0,128);g.addColorStop(0,css(s.color));g.addColorStop(.47,css(s.color));g.addColorStop(1,css(shade(s.color,.63)));ctx.fillStyle=g;ctx.fillRect(0,0,256,128);
 ctx.fillStyle=css(s.accent);
 if(kind===0||kind===3||kind===7){
  for(const x of [34,113,195]){ctx.beginPath();ctx.moveTo(x,0);ctx.bezierCurveTo(x+15,45,x-10,85,x+14,128);ctx.lineTo(x+31,128);ctx.bezierCurveTo(x+10,88,x+35,32,x+18,0);ctx.fill();}
 }else{
  ctx.globalAlpha=.75;
  for(let n=0;n<3;n++){ctx.beginPath();ctx.moveTo(0,34+n*17);ctx.bezierCurveTo(100,15+n*28,174,75+n*7,256,34+n*17);ctx.strokeStyle=css(s.accent);ctx.lineWidth=kind===1?4:7;ctx.stroke();}
 }
 ctx.globalAlpha=.16;ctx.strokeStyle='#fff9d7';ctx.lineWidth=.75;
 for(let y=28;y<112;y+=11)for(let x=(y%22)*.5;x<256;x+=14){ctx.beginPath();ctx.arc(x,y,6,.2,PI);ctx.stroke();}
 ctx.globalAlpha=1;
 const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=2;return t;
}
function finGeometry(points){
 const shape=new T.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();return new T.ShapeGeometry(shape);
}
const tailGeo=finGeometry([[0,0],[-.26,-.37],[-.34,-.52],[.30,-.52],[.27,-.28]]);
const dorsalGeo=finGeometry([[-.40,-.16],[-.34,.09],[.0,.30],[.38,.08],[.44,-.16]]);
function fishModel(kind){
 const s=species[kind],g=new T.Group(),bodyMat=material(0xffffff,'glass').clone();
 bodyMat.map=fishTexture(kind);bodyMat.roughness=.45;
 const body=shape(g,'ball',0xffffff,0,0,0,.46,s.shape===0?.63:.87,s.shape===2?.74:1.07);
 body.material=bodyMat;
 const belly=ball(g,shade(s.accent,.88),0,-.13,.04,.34,.34,.72);
 belly.scale.y=s.shape===0?.25:.34;
 const tail=new T.Group();tail.position.z=-.47;g.add(tail);
 ball(tail,s.color,0,0,-.03,.19,.24,.25);
 const tailShape=new T.BufferGeometry();
 const tailPoints=[0,0,0,0,.34,-.54,0,-.34,-.54,0,.16,-.25,0,.34,-.54,0,0,0,0,-.16,-.25,0,0,0,0,-.34,-.54];
 tailShape.setAttribute('position',new T.Float32BufferAttribute(tailPoints,3));
 tailShape.computeVertexNormals();
 shape(tail,tailShape,s.accent,0,0,-.06,1,1,1);
 const dorsal=shape(g,dorsalGeo,s.accent,0,.20,-.02,.9,s.shape===2?1.35:.77,1,0,PI/2);
 for(const side of [-1,1]){
  const fin=shape(g,tailGeo,s.accent,side*.20,-.07,.10,.42,.53,.56,PI*.28,side*PI*.20,side*PI*.13);
  fin.rotation.y=side*PI*.5;
  ball(g,s.accent,side*.198,.10,.29,.11,.15,.15);
  ball(g,0x132c42,side*.242,.10,.31,.052,.086,.080);
  ball(g,0xfff9e8,side*.260,.12,.333,.015,.025,.021);
  const gill=shape(g,'ring',shade(s.color,.53),side*.198,-.004,.14,.20,.29,.1,0,PI/2);
  gill.scale.z=.18;
 }
 ball(g,shade(s.color,.65),0,-.045,.516,.12,.052,.043);
 if(s.shape===2)stem(g,s.accent,V(0,.35,.05),V(0,.94,-.31),.038);
 g.userData.tail=tail;g.userData.dorsal=dorsal;g.userData.bodyMat=bodyMat;return g;
}
function lightMaterial(color){
 return new T.MeshBasicMaterial({color,transparent:true,opacity:.028,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
}
export class ReefView{
 constructor(container){
  this.container=container;this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
  this.renderer.outputEncoding=T.sRGBEncoding;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.03;
  this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;
  container.append(this.renderer.domElement);
  this.scene=new T.Scene();this.camera=new T.OrthographicCamera(-1,1,1,-1,.1,120);
  this.sun=new T.DirectionalLight(0xd8f9f2,1.25);this.sun.position.set(-5,13,5);this.sun.castShadow=true;
  this.sun.shadow.mapSize.set(1024,1024);this.sun.shadow.bias=-.0001;this.sun.shadow.normalBias=.025;
  Object.assign(this.sun.shadow.camera,{left:-8,right:8,top:9,bottom:-9,near:1,far:35});this.sun.shadow.camera.updateProjectionMatrix();
  this.sun.shadow.autoUpdate=false;
  this.hemi=new T.HemisphereLight(0xcdf4f5,0x34798e,.65);this.scene.add(this.sun,this.hemi);
  this.bounce=new T.DirectionalLight(0xc2b7ff,.25);this.bounce.position.set(5,6,-5);this.scene.add(this.bounce);
  this.uniforms={time:{value:0}};
  this.dynamic=new T.Group();this.scene.add(this.dynamic);
  this.points=[];this.effectsList=[];
  this.dummy=new T.Object3D();
  this.glints=new T.InstancedMesh(geometries.ball,material(0xe3fff0,'glow'),180);this.glints.frustumCulled=false;this.scene.add(this.glints);
  this.food=new T.InstancedMesh(geometries.ball,material(0xffdf9d,'glow'),90);this.food.frustumCulled=false;this.scene.add(this.food);
  this.fishes=[];
  this.resize();this.setReef(0);
 }
 wetMaterial(color){
  const m=material(color).clone(),uniform=this.uniforms;
  m.onBeforeCompile=shader=>{
   shader.uniforms.uReefTime=uniform.time;
   shader.vertexShader='varying vec3 vReefPosition;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvReefPosition=(modelMatrix*vec4(transformed,1.0)).xyz;');
   shader.fragmentShader='uniform float uReefTime; varying vec3 vReefPosition;\n'+shader.fragmentShader.replace('#include <dithering_fragment>',`
    vec2 p=vReefPosition.xz;
    float a=sin(p.x*3.6+sin(p.y*2.7+uReefTime*.26))*sin(p.y*3.2+cos(p.x*2.9-uReefTime*.2));
    float ca=pow(1.0-abs(a),18.0);
    gl_FragColor.rgb+=vec3(.035,.057,.048)*ca;
    #include <dithering_fragment>
   `);
  };
  return m;
 }
 resize(){
  this.width=this.container.clientWidth||1;this.height=this.container.clientHeight||1;
  this.aspect=this.width/this.height;
  this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5,Math.sqrt(2200000/(this.width*this.height))));
  this.renderer.setSize(this.width,this.height,false);
 }
 setReef(index){
  if(this.world){this.scene.remove(this.world);this.world.traverse(o=>{if(o.geometry&&!Object.values(geometries).includes(o.geometry))o.geometry.dispose();o.dispose?.();});}
  const config=reefs[index];this.index=index;this.orbit=0;this.scene.background=new T.Color(config.water).convertSRGBToLinear();this.scene.fog=new T.FogExp2(config.fog,.013);this.scene.fog.color.convertSRGBToLinear();
  this.world=new T.Group();this.scene.add(this.world);
  const decor=new T.Group();this.world.add(decor);
  const floor=shape(decor,'plane',config.sand,0,-.58,0,80,80,1,-PI/2);floor.material=this.wetMaterial(new T.Color(config.sand).lerp(new T.Color(config.water),.72).getHex());floor.receiveShadow=true;
  const base=shape(decor,rock(9),config.stone,0,-.3,0,8.7,1.8,10.9);base.material=this.wetMaterial(config.stone);
  const land=shape(decor,terrain(),config.stone,0,0,0,1,1,1);land.material=this.wetMaterial(shade(config.stone,1.19));land.receiveShadow=true;
  const rand=random(9901+index),kelpColor=index===3?0x6894ad:index===2?0x72b9a4:0x61b5a7;
  for(let i=0;i<72;i++){
   const a=rand()*TAU,r=5+rand()*8,x=Math.sin(a)*r,z=Math.cos(a)*r;
   const size=.17+rand()*.80;
   shape(decor,geometries.ball,shade(config.stone,.64+rand()*.36),x,-.47,z,size,size*.62,size*1.4,rand(),rand()*TAU);
   if(i%4===0){
    const star=new T.Group();star.position.set(x,-.42,z);decor.add(star);
    for(let j=0;j<5;j++){
     const ang=j*TAU/5;stem(star,index%2?0xe0aab7:0xf3c596,V(),V(Math.sin(ang)*.20,.015,Math.cos(ang)*.20),.11);
    }
    instance(star);
   }
  }
  this.kelps=[];
  for(let i=0;i<18;i++){
   const side=i%2?-1:1,z=-6+(i>>1)*1.24,x=side*(4.35+rand()*.73);
   const k=new T.Group();k.position.set(x,-.34,z);this.world.add(k);
   const h=1.6+rand()*1.7;
   for(let n=0;n<9;n++){
    const y=n*h/9,xx=Math.sin(n*.65+i)*.17;
    stem(k,shade(kelpColor,.77),V(Math.sin((n-1)*.65+i)*.17,(n-1)*h/9,0),V(xx,y,0),.045);
    const side=n%2?-1:1;
    shape(k,'ball',shade(kelpColor,1+(n%3)*.11),xx+side*.18,y,.04,.44,.13,.13,0,0,side*.48);
   }
   instance(k);this.kelps.push(k);
  }
  // Small original seabed details and recognisable landmarks.
  for(let i=0;i<16;i++){
   const a=rand()*TAU,r=3.5+rand()*.8,x=Math.sin(a)*r,z=Math.cos(a)*r*1.22,y=bedHeight(x,z)-.10;
   const c=i%2?0xccaca1:0xe0bda8;
   const shell=new T.Group();shell.position.set(x,y,z);shell.rotation.y=rand()*TAU;decor.add(shell);
   for(let j=0;j<7;j++){
    const theta=-.9+j*.3;
    stem(shell,c,V(0,0,0),V(Math.sin(theta)*.23,.075,Math.cos(theta)*.26),.055);
   }
   instance(shell);
  }
  if(index===3||index===5){
   const arch=shape(decor,new T.TorusGeometry(2,.44,12,33,PI),shade(config.stone,.84),0,0,-4.8,1.35,1,1,0,0,0);
   arch.position.y=.19;
   for(const side of [-1,1])shape(decor,rock(16),shade(config.stone,.86),side*2.7,-.19,-4.8,.95,1.13,.95);
  }else if(index===4){
   for(const x of [-2.7,2.7]){
    shape(decor,'rod',0xa4b6ae,x,.8,-4.6,.42,2.5,.42,0,0,x*.025);
    shape(decor,'rod',0xc4cdb9,x,2.1,-4.6,.69,.16,.69);
    shape(decor,'rod',0xc4cdb9,x,-.35,-4.6,.69,.16,.69);
    for(let j=0;j<8;j++)shape(decor,'rod',0x8eaaa3,x+Math.sin(j*TAU/8)*.20,.8,-4.6+Math.cos(j*TAU/8)*.20,.055,2.15,.055);
   }
  }
  this.models=[];this.sockets=[];
  config.slots.forEach(([x,z,need],i)=>{
   const y=bedHeight(x,z)+.02;
   const socket=new T.Group();socket.position.set(x,y,z);this.world.add(socket);
   shape(socket,'rod',0xd9d4b3,0,0,0,.75,.07,.75);
   const ring=shape(socket,'ring',0xc1f2ce,0,.051,0,.85,.85,.85,PI/2);
   const arrow=new T.Group();socket.add(arrow);arrow.rotation.y=need*PI/2;
   stem(arrow,0xc8eee0,V(0,.072,-.30),V(0,.072,.17),.026);
   for(const s of [-1,1])stem(arrow,0xc8eee0,V(0,.072,.17),V(s*.09,.072,.05),.026);
   const pick=shape(socket,'rod',0xffffff,0,.18,0,1.30,.85,1.30);pick.visible=false;pick.userData.slot=i;
   this.sockets.push({root:socket,ring,arrow,pick,point:V(x,y,z)});
  });
  // Background coral silhouettes imply the wider reef without obscuring the playable garden.
  for(let i=0;i<5;i++){
   const model=coralModel(i%3,73+i);model.scale.setScalar(.70+rand()*.40);
   model.position.set((i-2)*2.25,-.28,-6.4-rand()*1.1);decor.add(model);
  }
  instance(decor);
  this.rays=[];
  for(let i=0;i<5;i++){
   const ray=shape(this.world,'plane',0xffffff,-6.5+i*3.35,7.4,-5.4,1.1+rand(),17,1,0,0,-.33);
   ray.material=lightMaterial(config.sky);this.rays.push(ray);
  }
  this.effectsList=[];
  this.sun.shadow.needsUpdate=true;
  this.halo=new T.Group();this.world.add(this.halo);
  for(let i=0;i<64;i++){
   const a=i*TAU/64;
   ball(this.halo,0xe5edd8,Math.sin(a)*4.4,.07,Math.cos(a)*5.4,.07,.09,.07);
  }
  instance(this.halo);
  this.colonySeed=-1;
 }
 sync(round){
  if(!round)return;
  round.planted.forEach((c,i)=>{
   if(!c)return;
   if(!this.models[i]||this.models[i].userData.type!==c.type){
    if(this.models[i])this.world.remove(this.models[i]);
    const m=coralModel(c.type,round.seed+i*41);const a=this.sockets[i].point;
    m.position.copy(a);m.rotation.y=c.type===1?-.25+i*.18:Math.sin(i)*.24;m.userData.type=c.type;
    m.scale.setScalar(.1);this.world.add(m);this.models[i]=m;this.sun.shadow.needsUpdate=true;
   }
  });
  for(let i=0;i<round.fish.length;i++){
   const f=round.fish[i];
   if(!this.fishes[i]||this.fishes[i].userData.kind!==f.kind){
    if(this.fishes[i])this.dynamic.remove(this.fishes[i]);
    const model=fishModel(f.kind);model.userData.kind=f.kind;this.fishes[i]=model;this.dynamic.add(model);
   }
  }
 }
 point(x,y,z){const p=V(x,y,z).project(this.camera);return [(p.x*.5+.5)*this.width,(-p.y*.5+.5)*this.height];}
 pick(clientX,clientY){
  const rect=this.renderer.domElement.getBoundingClientRect(),p=new T.Vector2((clientX-rect.left)/rect.width*2-1,-(clientY-rect.top)/rect.height*2+1);
  const ray=new T.Raycaster();ray.setFromCamera(p,this.camera);
  const hits=ray.intersectObjects(this.sockets.map(s=>s.pick));
  return hits.length?hits[0].object.userData.slot:-1;
 }
 burst(slot,color){
  const a=this.sockets[slot].point;
  for(let i=0;i<26&&this.effectsList.length<180;i++){
   const angle=i*2.4,r=.18+Math.random()*.28;
   this.effectsList.push({x:a.x+Math.sin(angle)*r,y:a.y+.28,z:a.z+Math.cos(angle)*r,vx:Math.sin(angle)*.48,vy:.68+Math.random(),vz:Math.cos(angle)*.48,t:0,max:.70+Math.random()*.9,color});
  }
 }
 frame(mode,time,round,dt,rewards={}){
  if(!round)return;
  this.uniforms.time.value=time;
  this.halo.visible=!!rewards.comment;
  this.sync(round);
  const aspect=this.aspect,vertical=aspect<.95;
  const target=V(0,.95,.0),eye=V(vertical?.6:8,12.8,15.2);
  const height=Math.max(vertical?11.9:12.3,9.3/aspect);
  let h=height;
  if(mode==='intro'){
   const f=smooth((time-.3)/2.6);
   target.lerp(V(-1.85,1.1,1.4),1-f);eye.lerp(V(5,3.9,8.1),1-f);h=height*f+6.7*(1-f);
  }else if(mode==='menu'){
   target.set(0,1.3,.35);eye.set(8+Math.sin(time*.15)*.7,6.9,10.3);h=vertical?13.4:10.5;
  }else if(mode==='outro'||mode==='result'){
   const f=smooth(time/2.7);eye.x+=(vertical?3:4)*f;eye.y-=f*2.2;h=height-f*1.2;
  }
  if(this.orbit){
   eye.sub(target);const x=eye.x,z=eye.z;
   eye.x=x*Math.cos(this.orbit)+z*Math.sin(this.orbit);eye.z=-x*Math.sin(this.orbit)+z*Math.cos(this.orbit);eye.add(target);
  }
  this.camera.position.copy(eye);this.camera.lookAt(target);
  this.camera.left=-h*aspect/2;this.camera.right=h*aspect/2;this.camera.top=h/2;this.camera.bottom=-h/2;this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld();
  for(let i=0;i<this.kelps.length;i++){
   const k=this.kelps[i];k.rotation.z=Math.sin(time*.50+i*1.2)*.065;
   k.rotation.x=Math.cos(time*.43+i)*.035;
  }
  for(const [i,s] of this.sockets.entries()){
   const c=round.planted[i];s.root.visible=!c||!c.bloomed;
   s.ring.material=material(rewards.like?0xffe5a9:aligned(round,i)?0xd6fff1:0x7cbbb9,'glow');
   const scale=1+Math.sin(time*2.2+i)*.035;s.ring.scale.setScalar(scale*.85);
   if(c){
    const model=this.models[i],growth=.41+.91*smooth(c.growth),size=1.0;
    const goal=growth*size,prior=model.scale.x;
    model.scale.setScalar(prior+(goal-prior)*(1-Math.exp(-dt*5.6)));
    model.rotation.z=Math.sin(time*.74+i)*.018;
    model.rotation.x=Math.cos(time*.63+i*.9)*.015;
    if(model.userData.arms)model.userData.arms.forEach((arm,n)=>{arm.rotation.x=Math.sin(time*1.2+n*.7)*.075;arm.rotation.z=Math.cos(time*1.1+n*.9)*.075;});
   }
  }
  this.fishes.forEach((model,i)=>{
   const f=round.fish[i];model.visible=!!f;if(!f)return;
   model.position.set(f.x,f.y,f.z);
   let delta=f.angle-model.rotation.y;delta=Math.atan2(Math.sin(delta),Math.cos(delta));
   model.rotation.y+=delta*(1-Math.exp(-dt*5));
   model.rotation.z=Math.sin(time*3+i)*.06;
   model.userData.tail.rotation.y=Math.sin(time*9+i*1.4)*.45;
   model.userData.dorsal.rotation.z=Math.sin(time*4+i)*.035;
   model.scale.setScalar(.90+f.bulk/32*.32+(i%3)*.06);
  });
  const fx=this.effectsList;
  for(const p of fx){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;}
  this.effectsList=fx.filter(p=>p.t<p.max);
  this.glints.count=this.effectsList.length;
  const color=new T.Color();
  for(const [i,p] of this.effectsList.entries()){
   this.dummy.position.set(p.x,p.y,p.z);this.dummy.scale.setScalar((1-p.t/p.max)*.07+.013);this.dummy.updateMatrix();
   this.glints.setMatrixAt(i,this.dummy.matrix);this.glints.setColorAt(i,color.set(p.color).convertSRGBToLinear());
  }
  this.glints.instanceMatrix.needsUpdate=true;if(this.glints.instanceColor)this.glints.instanceColor.needsUpdate=true;
  const foods=[];
  for(const p of round.pellets)foods.push({x:p.x,y:p.y,z:p.z,size:.085});
  for(const p of round.packets){
   const f=clamp(p.age/p.time,0,1),s=this.sockets[p.slot].point;
   foods.push({x:s.x-Math.sin(round.direction)*(1-f)*3.1,y:s.y+.25+Math.sin(f*PI)*.75,z:s.z-Math.cos(round.direction)*(1-f)*3.1,size:p.match?.13:.075});
  }
  this.food.count=Math.min(foods.length,90);
  foods.slice(0,90).forEach((p,i)=>{this.dummy.position.set(p.x,p.y,p.z);this.dummy.scale.setScalar(p.size);this.dummy.updateMatrix();this.food.setMatrixAt(i,this.dummy.matrix);});
  this.food.instanceMatrix.needsUpdate=true;
  this.sun.shadow.needsUpdate=Math.floor(time*2)!==this.lastShadow;
  this.lastShadow=Math.floor(time*2);
  this.renderer.render(this.scene,this.camera);
 }
 thumbnails(){
  const oldSize=new T.Vector2();this.renderer.getSize(oldSize);const oldRatio=this.renderer.getPixelRatio();
  const scene=new T.Scene();scene.background=new T.Color(0x174a58);
  scene.add(new T.HemisphereLight(0xe9ffff,0x2f6572,2.4));const light=new T.DirectionalLight(0xffe8c6,3);light.position.set(-3,6,5);scene.add(light);
  const camera=new T.PerspectiveCamera(35,1,.1,20);camera.position.set(0,1.45,4.8);camera.lookAt(0,.8,0);
  this.renderer.setPixelRatio(1);this.renderer.setSize(160,160,false);
  const seeds=coralTypes.map((_,i)=>{
   const model=coralModel(i,473);scene.add(model);this.renderer.render(scene,camera);
   const url=this.renderer.domElement.toDataURL('image/png');scene.remove(model);return url;
  });
  const fishes=species.map((_,i)=>{
   const model=fishModel(i);model.position.y=.8;model.rotation.y=.9;model.scale.setScalar(2);scene.add(model);
   this.renderer.render(scene,camera);const url=this.renderer.domElement.toDataURL('image/png');scene.remove(model);return url;
  });
  this.renderer.setPixelRatio(oldRatio);this.renderer.setSize(oldSize.x,oldSize.y,false);
  return {seeds,fishes};
 }
}


