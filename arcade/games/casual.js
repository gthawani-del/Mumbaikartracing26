import * as THREE from 'three';
import {aggregateSurface,mapleSurface,marbleBall,contactShadow,bakeParts} from './arena-casual-art.js';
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
 box(scene,34,.3,36,aggregateSurface(0x39434d,{repeat:7,roughness:.8}),0,-.75,0);box(scene,14.2,.55,21.3,std(0x273849,.35,.48),0,-.16,0);
 const table=std(0xc9d9e0,.08,.27);
 box(scene,13,.12,20,table,0,.20,0);
 const frame=new THREE.Group();scene.add(frame);
 const brushed=std(0x7b8d99,.62,.36),dark=std(0x18232d,.28,.52);
 for(const sx of [-1,1])for(const z of [-7.7,7.7]){
  box(frame,1.18,.58,1.55,dark,sx*4.8,-.42,z);
  box(frame,1.26,.08,1.64,brushed,sx*4.8,-.7,z);
 }
 for(const sx of [-1,1]) {box(frame,.15,.2,20.8,brushed,sx*6.8,.35,0);box(frame,.12,.08,20.8,basic(0x5acaf0),sx*6.92,.42,0);}
 bakeParts(frame,'hockey-cabinet');
 box(scene,12.8,.024,.075,0x1b82a4,0,.275,0);ring(scene,2.05,0x1b82a4,0,.28,0);
 for(const z of [-8,8]){ring(scene,2.4,0x1b82a4,0,.28,z);box(scene,4.8,.02,.075,0x1b82a4,0,.28,z);}
 for(const s of [-1,1]){
  box(scene,.32,.72,20.4,0x0d273a,s*6.58,.52,0);
  box(scene,.11,.05,20,0x65d5e1,s*6.38,.93,0);
  for(const sx of [-1,1]){box(scene,4.32,.72,.32,0x0d273a,sx*4.2,.52,s*10.1);box(scene,4.30,.08,.11,0x65d5e1,sx*4.2,.93,s*9.96)}
  box(scene,4.6,.08,1.1,0x314e63,0,.28,s*10.58);
  box(scene,4.6,.65,.15,s<0?0xfc946d:0x47d3e9,0,.56,s*11.05);
 }
 function mallet(color,z,name){const p=new THREE.Group();p.name=name;p.position.set(0,.33,z);scene.add(p);const rubber=std(0x14202a,.04,.75),shell=std(color,.25,.25);
 cyl(p,.80,.80,.095,rubber,0,.052,0);cyl(p,.77,.80,.095,shell,0,.132,0);
 cyl(p,.51,.69,.24,shell,0,.30,0);cyl(p,.27,.31,.20,rubber,0,.50,0);cyl(p,.28,.27,.09,shell,0,.64,0);
 const s=contactShadow(p,2.3,2.3,.35);s.position.y=-.061;return p;}
 const actor=mallet(0x13d4ec,6.3,'player'),opp=mallet(0xff805b,-6.3,'opponent');
 const puck=cyl(scene,.36,.36,.13,std(0x131820,.08,.83),0,.36,0);puck.name='puck';
 const puckShadow=contactShadow(scene,1.3,1.3,.37);puckShadow.position.y=.267;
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
  puckShadow.position.x=puck.position.x;puckShadow.position.z=puck.position.z;camera.position.set(0,24,15);camera.lookAt(0,0,0);return snap();
 }
 return {step};
}
function bowling(ctx){
 const {scene,camera,emit=()=>{}}=ctx;stage(ctx,0x202d3a);
 // A compact bowling center: maple approach, recessed pinsetter, runway lights and side lanes.
 const laneMaterial=mapleSurface(),gutter=std(0x142027,.38,.4),steel=std(0x5c7078,.55,.37);
 const wall=std(0x485360,.12,.78),trim=std(0x9eacaa,.55,.38),dark=std(0x17242d,.13,.77);
 box(scene,40,.30,40,aggregateSurface(0x2d353b,{roughness:.92,repeat:10}),0,-.45,-3);
 for(const x of [-11.8,0,11.8]){
  const lane=box(scene,9.75,.13,24.8,laneMaterial,x,-.02,-2.5);lane.name=x===0?'maple-lane':'adjacent-lane';
  box(scene,9.75,.13,8.3,laneMaterial,x,-.02,14.05);
  for(const side of [-1,1]){
   box(scene,.88,.1,25.7,gutter,x+side*5.33,-.09,-2.5);
   box(scene,.88,.12,25.7,steel,x+side*5.33,-.17,-2.5);
   box(scene,.16,.39,25.8,trim,x+side*5.78,.12,-2.5);
  }
  box(scene,9.75,.028,.10,dark,x,.062,8.6);
 }
 const decor=new THREE.Group();scene.add(decor);
 // Back wall with the pin chamber beneath a recessed canopy. No geometry obstructs the ball.
 box(decor,40,8.6,.45,wall,0,4.05,-16.3);
 box(decor,40,.20,37,std(0x4b5359,.01,.83),0,8.45,-1);
 for(const x of [-11.8,0,11.8]){
  box(decor,10.5,2.75,.85,dark,x,3.62,-15.25);
  box(decor,10,.25,.08,wall,x,4.6,-14.77);
  box(decor,8,.78,.085,std(0x26394a,.25,.55),x,4.03,-14.75);
  box(decor,10.6,.21,.95,trim,x,2.22,-15.0);
  box(decor,10.5,.095,.16,basic(0xb0edf2),x,2.38,-14.76);
  box(decor,.36,2.18,.62,wall,x-5.15,1.09,-15.05);
  box(decor,.36,2.18,.62,wall,x+5.15,1.09,-15.05);
  box(decor,8.4,.22,.76,dark,x,.02,-15.56);
  // Brushed side returns and pinsetter casing.
  for(const side of [-1,1]){
   box(decor,.27,.26,2.5,steel,x+side*4.95,.33,-13.8);
   box(decor,2.8,.11,.12,trim,x+side*2.7,3.13,-14.79);
  }
  for(let j=0;j<5;j++)box(decor,1.44,.057,.07,steel,x-3.2+j*1.6,3.75,-14.80);
 }
 const carpet=aggregateSurface(0x2b363e,{repeat:4,bump:.012});
 for(const sx of [-1,1]){
  box(decor,1.1,.1,37,carpet,sx*18.3,-.01,-1);
  box(decor,.4,8.6,37,wall,sx*19,4.05,-1);
   for(let z=-14;z<16;z+=5){box(decor,.62,8.4,.42,trim,sx*18.64,4.0,z);box(decor,.12,2.3,3.5,dark,sx*18.69,5.1,z+2.1);}
  box(decor,.15,.14,37,trim,sx*18.76,.36,-1);
  box(decor,.12,.10,37,basic(0xdfbd83),sx*18.73,3.8,-1);
 }
 // Ceiling luminaires stop short of the camera to keep portrait and replay views unobstructed.
 const light=basic(0xffe1b7);
 for(let z=-13;z<12;z+=5){
  box(decor,39,.38,.32,wall,0,8.1,z);
  for(const x of [-11.8,0,11.8]){
   box(decor,7.5,.16,.66,dark,x,7.6,z);
   box(decor,7.1,.055,.36,light,x,7.49,z);
   for(const sx of [-1,1])box(decor,.08,.52,.08,trim,x+sx*3.15,7.92,z);
  }
 }
 bakeParts(decor,'bowling-hall-detail');
 for(let i=-3;i<=3;i++){
  box(scene,.08,.018,.31,dark,i*.82,.055,3.1-Math.abs(i)*.13);
  const point=obj(scene,new THREE.ConeGeometry(.09,.16,3),dark,i*.82,.060,2.86-Math.abs(i)*.13);point.rotation.x=-Math.PI/2;point.scale.y=.12;
  box(scene,.085,.019,.095,dark,i*.82,.055,-2);
 }
 const actor=obj(scene,new THREE.SphereGeometry(.43,24,16),marbleBall(),0,.435,9.6);actor.name='player';
 const holes=std(0x0b1521,.05,.9);
 for(const [x,z] of [[-.17,-.08],[.1,-.11],[.01,.19]]){
   const n=new THREE.Vector3(x,.38,z).normalize(),hole=obj(actor,new THREE.CircleGeometry(.055,12),holes);
   hole.position.copy(n.clone().multiplyScalar(.431));hole.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),n);
 }
 const ballShadow=contactShadow(scene,1.55,1.55,.56);ballShadow.name='bowling-ball-shadow';ballShadow.position.set(0,.07,actor.position.z);
 const arrow=new THREE.Group();arrow.position.set(0,.07,7.5);scene.add(arrow);
 for(let i=0;i<9;i++)box(arrow,.064,.018,.32,basic(0x12778e),0,0,-i*.65);
 const pins=[],porcelain=std(0xf5eee0,.03,.27),stripe=std(0xb32e2b,.05,.31);
 const profile=[[.08,.015],[.116,.035],[.15,.095],[.187,.20],[.19,.33],[.173,.43],[.135,.53],[.091,.62],[.069,.71],[.078,.77],[.106,.83],[.112,.88],[.098,.935],[.061,.968],[0,.98]];
 const pinGeometry=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),24);
 for(let row=0;row<4;row++)for(let column=0;column<=row;column++){
  const g=new THREE.Group();const x=(column-row/2)*.66,z=-10.5-row*.65;g.position.set(x,0,z);scene.add(g);
  const pin=obj(g,pinGeometry,porcelain);pin.name='pin-profile';
  cyl(g,.086,.098,.031,stripe,0,.641,0);cyl(g,.074,.079,.029,stripe,0,.693,0);
  const shadow=contactShadow(scene,.90,.90,.34);shadow.position.set(x,.069,z);
  pins.push({g,x,z,fallen:false,vx:0,vz:0,fall:0,shadow});
 }
 let score=0,balls=0,t=0,power=.58,status='playing',message='Aim · set power · roll',mode='aim',rollTime=0,dx=0,v=0,lastAction=false,downBefore=0;
 const count=()=>pins.filter(p=>p.fallen).length;
 function resetPins(){for(const p of pins){p.g.visible=true;p.g.position.set(p.x,0,p.z);p.g.rotation.set(0,0,0);p.fallen=false;p.fall=0;p.vx=p.vz=0;}downBefore=0;}
 function knock(p,power,side){p.fallen=true;p.fall=0;p.vx=side*power*.14;p.vz=-power*.20;emit('hit')}
 function nextBall(){
  const n=count(),hit=n-downBefore;score+=hit;balls++;emit(hit>0?'score':'hit');
  message=hit>0?`${hit} PIN${hit===1?'':'S'} DOWN`:'Gutter — adjust aim';
  if(balls%2===0||n===10){resetPins();}else{downBefore=n;for(const p of pins)if(p.fallen)p.g.visible=false;}
  actor.position.set(0,.435,9.6);actor.rotation.set(0,0,0);arrow.visible=true;mode='aim';rollTime=0;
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
  ballShadow.position.x=actor.position.x;ballShadow.position.z=actor.position.z;
  for(const p of pins){p.shadow.visible=p.g.visible;p.shadow.position.x=p.g.position.x;p.shadow.position.z=p.g.position.z;}
  const camZ=mode==='aim'?18.8:Math.max(-5.4,actor.position.z+8.8),camY=mode==='aim'?6.9:5.2;
  const target=new THREE.Vector3(actor.position.x*.16,camY,camZ);
  if(dt===0)camera.position.copy(target);else camera.position.lerp(target,Math.min(1,dt*5));
  camera.lookAt(actor.position.x*.08,.55,Math.max(-12.6,actor.position.z-10));return snap();
 }
 return {step};
}
function runner(ctx){
 const {scene,camera,emit=()=>{},rng=Math.random}=ctx;stage(ctx,0xd2aa94,125);
 box(scene,15,.4,160,aggregateSurface(0x354956,{repeat:18,roughness:.93,bump:.035}),0,-.2,-55);
 for(const s of [-1,1]){box(scene,.32,.34,158,0xe8e4d6,s*7,.14,-55);box(scene,.08,.015,158,basic(0xf9bb76),s*6.5,.02,-55);}
 const stripes=[];
 for(let i=0;i<38;i++){const z=4-i*5;const g=new THREE.Group();g.position.z=z;scene.add(g);for(const x of [-2.33,2.33])box(g,.095,.02,2.1,0x93a1a0,x,.03,0);stripes.push({g,z});}
 for(let i=0;i<23;i++){
   const side=i%2===0?-1:1,x=side*(11+rng()*7),z=-i*6,h=3+rng()*14;
   const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);box(g,4.4,h,4.9,0x637b84,0,h/2-3,0);
   for(let k=0;k<h-2;k+=2.4)box(g,3.8,.30,.03,basic(i%3?0x8fc0bf:0xe9ce91),0,k-1,2.48);
 }
 const actor=new THREE.Group();actor.name='player';scene.add(actor);
 const cloth=std(0xc95e35,.02,.79),skin=std(0xc19671,.0,.75),hair=std(0x241f1b,0,.92),pants=std(0x263846,.04,.84);
 const torso=obj(actor,new THREE.CapsuleGeometry(.32,.43,5,12),cloth,0,1.18,0);torso.scale.z=.67;
 box(actor,.56,.06,.39,pants,0,.86,0);
 cyl(actor,.105,.12,.16,skin,0,1.65,0);
 const head=sphere(actor,.249,skin,0,1.89,-.01);head.scale.set(.84,1.16,.93);
 const cap=sphere(actor,.25,hair,0,2.025,-.015);cap.scale.set(.91,.52,.98);
 for(const side of [-1,1])sphere(actor,.052,skin,side*.214,1.89,-.01);
 sphere(actor,.057,skin,0,1.873,-.225);
 const pack=box(actor,.47,.56,.24,std(0x292f34,.05,.8),0,1.25,.24);pack.rotation.x=.06;
 for(const side of [-1,1])box(actor,.053,.51,.035,std(0xd1a46a,.03,.75),side*.20,1.22,-.165);
 const legs=[],arms=[];
 for(const side of [-1,1]){
  const leg=new THREE.Group();leg.position.set(side*.18,.80,0);actor.add(leg);obj(leg,new THREE.CapsuleGeometry(.125,.37,4,10),pants,0,-.27,0);box(leg,.25,.12,.36,std(0xece5d6,.02,.72),0,-.65,-.07);box(leg,.26,.05,.38,std(0x343337,.03,.85),0,-.717,-.07);legs.push(leg);
  const arm=new THREE.Group();arm.position.set(side*.43,1.44,0);actor.add(arm);obj(arm,new THREE.CapsuleGeometry(.105,.21,4,10),cloth,0,-.09,0);obj(arm,new THREE.CapsuleGeometry(.078,.20,4,10),skin,0,-.32,0);sphere(arm,.092,skin,0,-.49,0);arms.push(arm);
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
