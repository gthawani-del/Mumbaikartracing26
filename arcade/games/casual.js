import * as THREE from 'three';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const std=(color,metalness=.08,roughness=.42)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
const basic=color=>new THREE.MeshBasicMaterial({color});
function obj(parent,geo,mat,x=0,y=0,z=0){const m=new THREE.Mesh(geo,typeof mat==='number'?std(mat):mat);m.position.set(x,y,z);parent.add(m);return m}
function box(p,w,h,d,c,x,y,z){return obj(p,new THREE.BoxGeometry(w,h,d),c,x,y,z)}
function cyl(p,rt,rb,h,c,x,y,z){return obj(p,new THREE.CylinderGeometry(rt,rb,h,24),c,x,y,z)}
function sphere(p,r,c,x,y,z){return obj(p,new THREE.SphereGeometry(r,18,12),c,x,y,z)}
function ring(p,r,c,x,y,z,flat=true){const o=obj(p,new THREE.TorusGeometry(r,.04,6,40),basic(c),x,y,z);if(flat)o.rotation.x=-Math.PI/2;return o}
function stage(ctx,bg,fog=0){
 const {scene}=ctx;scene.background=new THREE.Color(bg);scene.add(new THREE.HemisphereLight(0xf7f4ed,0x303e53,1.75));
 const key=new THREE.DirectionalLight(0xffffff,2.4);key.position.set(-7,14,7);scene.add(key);
 if(fog)scene.fog=new THREE.Fog(bg,35,fog);
}
function hockey(ctx){
 const {scene,camera,emit=()=>{}}=ctx;stage(ctx,0x111c2c);
 box(scene,34,.3,36,0x273645,0,-.75,0);box(scene,14.2,.55,21.3,0x273849,0,-.16,0);box(scene,13,.12,20,0xcbdee2,0,.20,0);
 box(scene,12.8,.024,.075,0x1b82a4,0,.275,0);ring(scene,2.05,0x1b82a4,0,.28,0);
 for(const z of [-8,8]){ring(scene,2.4,0x1b82a4,0,.28,z);box(scene,4.8,.02,.075,0x1b82a4,0,.28,z);}
 for(const s of [-1,1]){
  box(scene,.32,.72,20.4,0x0d273a,s*6.58,.52,0);
  box(scene,.11,.05,20,0x65d5e1,s*6.38,.93,0);
  for(const sx of [-1,1]){box(scene,4.32,.72,.32,0x0d273a,sx*4.2,.52,s*10.1);box(scene,4.30,.08,.11,0x65d5e1,sx*4.2,.93,s*9.96)}
  box(scene,4.6,.08,1.1,0x314e63,0,.28,s*10.58);
  box(scene,4.6,.65,.15,s<0?0xfc946d:0x47d3e9,0,.56,s*11.05);
 }
 function mallet(color,z,name){const p=new THREE.Group();p.name=name;p.position.set(0,.33,z);scene.add(p);cyl(p,.8,.8,.18,color,0,.13,0);cyl(p,.51,.69,.31,0x172f46,0,.31,0);cyl(p,.23,.28,.30,color,0,.53,0);return p;}
 const actor=mallet(0x13d4ec,6.3,'player'),opp=mallet(0xff805b,-6.3,'opponent');
 const puck=cyl(scene,.36,.36,.13,0x263442,0,.36,0);puck.name='puck';
 let vx=2.3,vz=5.2,t=0,score=0,against=0,status='playing',message='Sweep the puck into the far goal',lastAction=false,think=0,aimX=0,aimZ=-6.3,stuck=0;
 function reset(serving){puck.position.set(0,.36,0);vx=serving%2?2.8:-2.8;vz=serving>0?5.2:-5.2}
 function contact(p,dx,dz,power){
   const x=puck.position.x-p.position.x,z=puck.position.z-p.position.z,d=Math.hypot(x,z),r=1.17;
   if(d>=r)return;
   const nx=d>.01?x/d:0,nz=d>.01?z/d:(p.position.z>0?-1:1);
   puck.position.x=p.position.x+nx*(r+.015);puck.position.z=p.position.z+nz*(r+.015);
   const inward=(vx-dx)*nx+(vz-dz)*nz;
   if(inward<0||power){const hit=Math.max(4,-inward*1.25)+(power?7:0);vx=nx*hit+dx*.48;vz=nz*hit+dz*.48;emit('hit');}
 }
 function snap(){return {score,progress:clamp(Math.max(t/65,Math.max(score,against)/5),0,1),status,primary:`${score} : ${against}`,secondary:`${Math.max(0,Math.ceil(65-t))} sec · FIRST TO 5`,message}}
 function step(dt,input={}){
  if(status!=='playing')return snap();dt=clamp(dt||0,0,.10);
  if(dt){
   t+=dt;let ox=actor.position.x,oz=actor.position.z;
   actor.position.x=clamp(ox+(input.x||0)*dt*11,-5.65,5.65);
   actor.position.z=clamp(oz-(input.y||0)*dt*10,1.25,9.05);
   const ax=(actor.position.x-ox)/dt,az=(actor.position.z-oz)/dt;
   const tx=opp.position.x,tz=opp.position.z;
   think-=dt;if(think<=0){think=.30;aimX=puck.position.z<-.8?clamp(puck.position.x+vx*.08,-5.4,5.4):puck.position.x*.14;aimZ=puck.position.z<-.8?clamp(puck.position.z-.48,-8.9,-1.2):-6.7;}
   opp.position.x+=clamp(aimX-tx,-dt*4.3,dt*4.3);opp.position.z+=clamp(aimZ-tz,-dt*4.5,dt*4.5);
   const power=input.action&&!lastAction;
   if(power&&Math.hypot(puck.position.x-actor.position.x,puck.position.z-actor.position.z)<1.65&&puck.position.z<actor.position.z+.32){
     const goal=opp.position.x>=0?-1.60:1.60,dx=goal-puck.position.x,dz=-10.1-puck.position.z,len=Math.hypot(dx,dz);
     vx=dx/len*19;vz=dz/len*19;puck.position.z-=.16;message='POWER STRIKE';emit('action');
   }
   for(let i=0;i<3;i++){
    const d=dt/3;
    const speed=Math.hypot(vx,vz);if(speed>19){vx*=19/speed;vz*=19/speed;}
    puck.position.x+=vx*d;puck.position.z+=vz*d;
    vx*=Math.pow(.997,d*60);vz*=Math.pow(.997,d*60);
    if(Math.hypot(vx,vz)<2.2){const sign=puck.position.z>0?-1:1;vz+=sign*d*1.8}
    if(Math.abs(puck.position.x)>6.16){puck.position.x=Math.sign(puck.position.x)*6.16;vx=-Math.sign(puck.position.x)*Math.abs(vx)*.94;emit('hit')}
    if(Math.abs(puck.position.z)>9.85){
      if(Math.abs(puck.position.x)<1.93){
        if(puck.position.z<0){score++;message='GOAL!';emit('score');reset(1)}else{against++;message='Rival scores';emit('hit');reset(-1)}
      }else{puck.position.z=Math.sign(puck.position.z)*9.85;vz=-Math.sign(puck.position.z)*Math.abs(vz)*.94;}
    }
    contact(actor,ax,az,false);
    contact(opp,(opp.position.x-tx)/dt,(opp.position.z-tz)/dt,false);
   }
   if(Math.abs(puck.position.x)>5.85&&Math.abs(puck.position.z)>9.4){stuck+=dt;if(stuck>1.1){reset(puck.position.z>0?-1:1);stuck=0;message='Corner face-off'}}else stuck=0;
   if(score>=5||against>=5||t>=65){status=score>against?'won':'lost';message=status==='won'?'MATCH WON':'MATCH OVER';emit(status==='won'?'win':'lose')}
   lastAction=!!input.action;
  }
  camera.position.set(0,24,15);camera.lookAt(0,0,0);return snap();
 }
 return {step};
}
function bowling(ctx){
 const {scene,camera,emit=()=>{}}=ctx;stage(ctx,0x202d3a);
 box(scene,24,.3,34,0x243242,0,-.45,-3);
 for(let i=0;i<15;i++){box(scene,.65,.13,24.8,i%2?0xc9a877:0xd4b38a,(i-7)*.65,-.02,-2.5);}
 for(const side of [-1,1]){
  box(scene,.9,.08,25.5,0x253a4e,side*5.33,-.10,-2.5);
  box(scene,.19,.53,25.6,0x5c6d7b,side*5.82,.14,-2.5);
 }
 box(scene,9.7,.035,.12,basic(0xf8e0a8),0,.065,8.6);
 for(let i=-3;i<=3;i++){box(scene,.09,.026,.6,0x665046,i*.9,.055,3);box(scene,.10,.026,.12,0x665046,i*.9,.055,-2)}
 box(scene,10.8,3.7,.6,0x192c3e,0,1.8,-15.4);
 box(scene,10.8,.15,.1,basic(0x8ddbe5),0,3.15,-14.99);
 const actor=sphere(scene,.43,std(0x274f85,.30,.20),0,.435,9.6);actor.name='player';
 const arrow=new THREE.Group();arrow.position.set(0,.07,7.5);scene.add(arrow);
 for(let i=0;i<9;i++)box(arrow,.09,.028,.37,basic(0x2e7990),0,0,-i*.65);
 const pins=[];
 for(let row=0;row<4;row++)for(let column=0;column<=row;column++){
  const g=new THREE.Group();const x=(column-row/2)*.66,z=-10.5-row*.65;g.position.set(x,0,z);scene.add(g);
  const body=sphere(g,.20,0xfaf4e7,0,.34,0);body.scale.set(.89,1.7,.89);
  cyl(g,.094,.12,.25,0xfaf4e7,0,.62,0);sphere(g,.12,0xfaf4e7,0,.83,0);cyl(g,.104,.105,.07,0xb94a48,0,.66,0);
  pins.push({g,x,z,fallen:false,vx:0,vz:0,fall:0});
 }
 let score=0,balls=0,t=0,power=.58,status='playing',message='Aim · set power · roll',mode='aim',rollTime=0,dx=0,v=0,lastAction=false,downBefore=0;
 const count=()=>pins.filter(p=>p.fallen).length;
 function resetPins(){for(const p of pins){p.g.visible=true;p.g.position.set(p.x,0,p.z);p.g.rotation.set(0,0,0);p.fallen=false;p.fall=0;p.vx=p.vz=0;}downBefore=0;}
 function knock(p,power,side){p.fallen=true;p.fall=0;p.vx=side*power*.14;p.vz=-power*.20;emit('hit')}
 function nextBall(){
  const n=count(),hit=n-downBefore;score+=hit;balls++;emit(hit>0?'score':'hit');
  message=hit>0?`${hit} PIN${hit===1?'':'S'} DOWN`:'Gutter — adjust aim';
  if(balls%2===0||n===10){resetPins();}else{downBefore=n;for(const p of pins)if(p.fallen)p.g.visible=false;}
  actor.position.set(0,.435,9.6);arrow.visible=true;mode='aim';rollTime=0;
  if(balls>=10){status=score>=26?'won':'lost';message=status==='won'?'TARGET CLEARED':'ROUND COMPLETE';emit(status==='won'?'win':'lose');}
 }
 function snap(){return {score,progress:clamp(balls/10,0,1),status,primary:`PINS ${score}`,secondary:`FRAME ${Math.min(5,1+Math.floor(balls/2))}/5 · POWER ${Math.round(power*100)}%`,message}}
 function step(dt,input={}){
  if(status!=='playing')return snap();dt=clamp(dt||0,0,.10);
  if(dt){
   t+=dt;
   if(mode==='aim'){
      actor.position.x=clamp(actor.position.x+(input.x||0)*dt*4,-4.2,4.2);
      power=clamp(power+(input.y||0)*dt*.55,.30,1);
      arrow.position.x=actor.position.x;
      if(input.action&&!lastAction){
        v=8+power*10;dx=(input.x||0)*.95;mode='roll';arrow.visible=false;emit('action');message='BALL IN PLAY';
      }
   }else{
      rollTime+=dt;
      actor.position.z-=v*dt;actor.position.x+=dx*dt;actor.rotation.x-=v*dt/.43;v=Math.max(3,v-dt*.65);
      for(const p of pins)if(!p.fallen&&Math.hypot(actor.position.x-p.g.position.x,actor.position.z-p.g.position.z)<.64){
        const side=Math.sign(p.g.position.x-actor.position.x)||1;knock(p,v,side);v*=.90;
      }
      for(const p of pins)if(p.fallen&&p.g.visible){p.fall=Math.min(1,p.fall+dt*3);p.g.position.x+=p.vx*dt;p.g.position.z+=p.vz*dt;p.g.rotation.z=p.fall*(p.vx>0?-1:1)*1.25;p.g.rotation.x=-p.fall*.6;p.vx*=Math.pow(.95,dt*60);p.vz*=Math.pow(.96,dt*60);
        for(const q of pins)if(!q.fallen&&Math.hypot(p.g.position.x-q.g.position.x,p.g.position.z-q.g.position.z)<.62&&Math.hypot(p.vx,p.vz)>.5)knock(q,Math.hypot(p.vx,p.vz)*2,Math.sign(q.x-p.x)||1);
      }
      if(actor.position.z<-17||rollTime>6.5)nextBall();
   }
   if(t>110&&status==='playing'){status='lost';message='Time expired';emit('lose')}
   lastAction=!!input.action;
  }
  camera.position.set(actor.position.x*.14,14.5,20);camera.lookAt(0,.15,-2.6);return snap();
 }
 return {step};
}
function runner(ctx){
 const {scene,camera,emit=()=>{},rng=Math.random}=ctx;stage(ctx,0xd2aa94,125);
 box(scene,15,.4,160,0x354956,0,-.2,-55);
 for(const s of [-1,1]){box(scene,.32,.34,158,0xe8e4d6,s*7,.14,-55);box(scene,.08,.015,158,basic(0xf9bb76),s*6.5,.02,-55);}
 const stripes=[];
 for(let i=0;i<38;i++){const z=4-i*5;const g=new THREE.Group();g.position.z=z;scene.add(g);for(const x of [-2.33,2.33])box(g,.095,.02,2.1,0x93a1a0,x,.03,0);stripes.push({g,z});}
 for(let i=0;i<23;i++){
   const side=i%2===0?-1:1,x=side*(11+rng()*7),z=-i*6,h=3+rng()*14;
   const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);box(g,4.4,h,4.9,0x637b84,0,h/2-3,0);
   for(let k=0;k<h-2;k+=2.4)box(g,3.8,.30,.03,basic(i%3?0x8fc0bf:0xe9ce91),0,k-1,2.48);
 }
 const actor=new THREE.Group();actor.name='player';scene.add(actor);
 box(actor,.66,.76,.38,0xf06c46,0,1.18,0);
 sphere(actor,.28,0xd0a585,0,1.88,-.01);sphere(actor,.30,0x283b4b,0,2.0,-.01).scale.y=.45;
 const legs=[],arms=[];
 for(const side of [-1,1]){
  const leg=new THREE.Group();leg.position.set(side*.18,.80,0);actor.add(leg);box(leg,.23,.60,.24,0x293b4d,0,-.3,0);box(leg,.26,.14,.39,0xeee7d9,0,-.65,-.07);legs.push(leg);
  const arm=new THREE.Group();arm.position.set(side*.43,1.44,0);actor.add(arm);box(arm,.15,.60,.18,0xe0ac87,0,-.24,0);arms.push(arm);
 }
 const obstacles=[],collectibles=[];
 const lanes=[-4.6,0,4.6];
 for(let d=18,i=0;d<360;d+=14,i++){
  const lane=Math.floor(rng()*3),x=lanes[lane];const o=new THREE.Group();o.position.set(x,.0,-d);scene.add(o);
  box(o,2.6,1.0,1.15,i%2?0xec8b55:0x697987,0,.5,0);
  box(o,2.65,.13,1.17,basic(0xffb65c),0,1.04,0);
  obstacles.push({o,d,x,used:false});
  const coins=ring(scene,.43,0xffdb76,lanes[(lane+1)%3],1.1,-d-6,false);
  collectibles.push({o:coins,d:d+6,x:lanes[(lane+1)%3],used:false});
 }
 let t=0,dist=0,speed=10,hearts=3,score=0,y=0,vy=0,lastAction=false,status='playing',message='Jump barriers · collect rings';
 function snap(){return {score,progress:clamp(dist/360,0,1),status,primary:`${Math.round(dist)} / 360 m`,secondary:`LIVES ${hearts} · RINGS ${score/50}`,message}}
 function step(dt,input={}){
  if(status!=='playing')return snap();dt=clamp(dt||0,0,.10);
  if(dt){
   t+=dt;speed=mix(speed,input.brake?6:12+Math.max(0,input.y||0)*5+(input.boost?3:0),dt*2);
   dist=Math.min(360,dist+speed*dt);actor.position.x=clamp(actor.position.x+(input.x||0)*dt*9,-5.8,5.8);
   if(input.action&&!lastAction&&y<=.005){vy=7;emit('action')}
   vy-=dt*15;y+=vy*dt;if(y<0){y=0;vy=0;}
   actor.position.y=y;
   const swing=Math.sin(t*12)*.72;legs[0].rotation.x=y>.05?-.5:swing;legs[1].rotation.x=y>.05?.5:-swing;arms[0].rotation.x=-swing*.8;arms[1].rotation.x=swing*.8;
   for(const s of stripes)s.g.position.z=((s.z+dist+180)%180)-170;
   for(const b of obstacles){b.o.position.z=dist-b.d;if(!b.used&&Math.abs(b.o.position.z)<.95&&Math.abs(actor.position.x-b.x)<1.55&&y<.96){b.used=true;hearts--;message='BARRIER HIT';emit('hit');b.o.visible=false;}if(b.o.position.z>8)b.o.visible=false;}
   for(const c of collectibles){c.o.position.z=dist-c.d;c.o.rotation.y=t*2.5;if(!c.used&&Math.abs(c.o.position.z)<1&&Math.abs(actor.position.x-c.x)<1.25){c.used=true;c.o.visible=false;score+=50;message='RING +50';emit('score')}if(c.o.position.z>8)c.o.visible=false;}
   if(hearts<=0||dist>=360){status=hearts>0?'won':'lost';message=status==='won'?'ROOFTOP FINISH!':'OUT OF LIVES';emit(status==='won'?'win':'lose')}
   lastAction=!!input.action;
  }
  camera.position.set(actor.position.x*.30,8.3,14);camera.lookAt(actor.position.x*.33,1,-13);return snap();
 }
 return {step};
}
export function createGame(ctx,spec){
 if(spec.id==='air-hockey')return hockey(ctx);
 if(spec.id==='bowling')return bowling(ctx);
 if(spec.id==='endless-runner')return runner(ctx);
 throw Error('Unknown casual game '+spec.id);
}
