import * as THREE from 'three';
import {aggregateSurface,contactShadow,bakeParts} from './arena-casual-art.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const M=(color,e=0)=>new THREE.MeshStandardMaterial({color,emissive:e,emissiveIntensity:.65,roughness:.63,metalness:.2});
const B=c=>new THREE.MeshBasicMaterial({color:c});
function mesh(parent,g,m,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o}
const box=(p,m,w,h,d,x=0,y=0,z=0)=>mesh(p,new THREE.BoxGeometry(w,h,d),m,x,y,z);
const cy=(p,m,r1,r2,h,x=0,y=0,z=0)=>mesh(p,new THREE.CylinderGeometry(r1,r2,h,16),m,x,y,z);
const ring=(p,m,r,t,x=0,y=0,z=0)=>mesh(p,new THREE.TorusGeometry(r,t,8,36),m,x,y,z);
function model(scene,mode,color){
 const p=new THREE.Group();scene.add(p);let m=M(color),dark=M(0x182a32),hi=B(color),glass=M(0x8bd5d9,0x0f4b60);
 if(mode==='tank-combat'){
  // Original tracked armored vehicle, with bevelled glacis, separate turret and running gear.
  const friendly=color===0xe8e19a, painted=M(friendly?0x7c8661:0x7c5141), panel=M(friendly?0x8d9273:0x885b46), tire=M(0x252925), steel=M(0x626964), black=M(0x171b19);
  painted.roughness=.75;panel.roughness=.67;steel.roughness=.48;steel.metalness=.65;
  const hull=new THREE.Group();hull.name='armored-hull';p.add(hull);
  const hullG=new THREE.BoxGeometry(2.42,.68,3.78);
  const pos=hullG.attributes.position;for(let i=0;i<pos.count;i++){
   const y=pos.getY(i)>0,x=pos.getX(i),z=pos.getZ(i);
   if(y){pos.setX(i,x*.91);pos.setZ(i,z<0?z*.71:z*.89)}
  }hullG.computeVertexNormals();
  mesh(hull,hullG,painted,0,.89,0);
  box(hull,black,2.31,.35,3.54,0,.40,0);
  box(hull,panel,2.0,.16,1.18,0,1.25,1.10);
  for(let j=0;j<6;j++)box(hull,black,1.55,.024,.075,0,1.345,.81+j*.13);
  box(hull,panel,2.48,.14,.34,0,.84,-1.67);box(hull,steel,1.92,.19,.12,0,.77,1.86);
  for(const a of [-1,1]){
   box(hull,painted,.32,.14,3.65,a*1.16,1.13,0);
   box(hull,black,.12,.05,.83,a*.98,1.338,-.9);
   box(hull,steel,.14,.14,.30,a*.79,.72,-1.88);
   box(hull,M(0xf4ca8a),.24,.13,.06,a*.82,1.0,-1.68);
  }
  bakeParts(hull,'hull-component');
  for(const x of [-1.25,1.25]){
   const track=new THREE.Group();track.name='road-track';track.position.x=x;p.add(track);
   const shape=new THREE.Shape();shape.moveTo(-1.55,-.42);shape.lineTo(1.55,-.42);
   shape.quadraticCurveTo(1.96,-.42,1.96,0);shape.quadraticCurveTo(1.96,.42,1.55,.42);shape.lineTo(-1.55,.42);
   shape.quadraticCurveTo(-1.96,.42,-1.96,0);shape.quadraticCurveTo(-1.96,-.42,-1.55,-.42);
   const band=mesh(track,new THREE.ExtrudeGeometry(shape,{depth:.44,bevelEnabled:false,curveSegments:6}),tire,-.22,.49,0);band.rotation.y=Math.PI/2;
   for(let j=0;j<7;j++){
    const z=-1.46+j*.486;const out=Math.sign(x)*.25;
    const wheel=cy(track,steel,.32,.32,.15,out,.48,z);wheel.rotation.z=Math.PI/2;
    const rim=cy(track,black,.20,.20,.17,out,.48,z);rim.rotation.z=Math.PI/2;
    const hub=cy(track,steel,.085,.085,.22,out,.48,z);hub.rotation.z=Math.PI/2;
   }
   for(let j=0;j<16;j++){
    const z=-1.65+j*.22;box(track,steel,.50,.065,.14,0,.94,z);box(track,tire,.50,.06,.12,0,.04,z);
   }
   for(const e of [-1,1])for(let j=0;j<5;j++){
    const a=-Math.PI/2+j*Math.PI/4;
    const tread=box(track,steel,.50,.063,.16,0,.49+.42*Math.sin(a),e*(1.55+.42*Math.cos(a)));
    tread.rotation.x=e*a;
   }
   bakeParts(track,'track-component');
  }
  const turret=new THREE.Group();turret.name='turret-armor';p.add(turret);
  cy(turret,black,.74,.81,.14,0,1.34,.06);
  const t=mesh(turret,new THREE.CylinderGeometry(.72,1.04,.57,8),painted,0,1.65,.08);t.rotation.y=Math.PI/8;
  box(turret,panel,1.35,.18,1.16,0,1.98,.03);box(turret,painted,.64,.36,.56,0,1.67,-.78);
  cy(turret,black,.24,.24,.06,-.37,2.10,.19);cy(turret,steel,.28,.28,.085,-.37,2.16,.19);
  box(turret,black,.29,.18,.27,.42,2.10,-.25);box(turret,glass,.17,.11,.05,.42,2.1,-.409);
  const cannon=cy(turret,steel,.108,.152,1.91,0,1.72,-1.64);cannon.rotation.x=Math.PI/2;
  const sleeve=cy(turret,painted,.19,.22,.51,0,1.72,-1.09);sleeve.rotation.x=Math.PI/2;
  const muzzle=cy(turret,black,.15,.15,.24,0,1.72,-2.61);muzzle.rotation.x=Math.PI/2;
  const cap=cy(turret,black,.105,.105,.028,0,1.72,-2.745);cap.rotation.x=Math.PI/2;
  box(turret,steel,.012,.67,.012,.61,2.25,.44);
  for(const x of [-.47,.47])box(turret,hi,.28,.075,.012,x,1.92,-.57);
  bakeParts(turret,'turret-component');
  const shadow=contactShadow(p,4.2,5.5,.62);shadow.position.set(.12,.022,.23);
 }else if(mode==='robot-combat'){
  box(p,dark,1.35,.55,1.05,0,.39);box(p,m,1.7,1.9,.94,0,1.65);
  box(p,glass,1.08,.57,.32,0,2.62,-.37);box(p,hi,.8,.09,.08,0,2.65,-.57);
  for(const x of [-1,1]){
   box(p,dark,.48,.92,.55,x*.53,.6,.05);box(p,m,.74,.38,1.1,x*.53,.19,-.13);
   box(p,m,.56,.7,.58,x*1.16,2.09);const arm=new THREE.Group();p.add(arm);arm.position.set(x*1.18,1.63,0);
   box(arm,dark,.47,.74,.46,0,-.28,0);box(arm,m,.56,.57,.54,0,-.7,-.05);arm.userData.arm=true;
  }
  const shield=ring(p,B(0x5effdf),1.7,.065,0,.15,0);shield.rotation.x=Math.PI/2;shield.userData.shield=true;shield.visible=false;
 }else if(mode==='demolition-derby'){
  box(p,dark,2.6,.46,4.1,0,.45);box(p,m,2.25,.78,3.9,0,.88);
  box(p,glass,1.78,.65,1.62,0,1.54,.27);box(p,m,1.93,.14,1.72,0,1.94,.3);
  box(p,dark,2.4,.36,.3,0,.56,-2.06);box(p,dark,2.4,.36,.3,0,.56,2.06);
  for(const x of [-1.25,1.25])for(const z of [-1.28,1.28]){
   const wheel=cy(p,dark,.57,.57,.51,x,.59,z);wheel.rotation.z=Math.PI/2;const hub=cy(p,M(0x9aa6a8),.29,.29,.54,x,.59,z);hub.rotation.z=Math.PI/2;
  }
  for(const x of [-.8,.8]){box(p,B(0xffdf9a),.54,.23,.09,x,1.07,-1.99);box(p,B(0xe74b4a),.4,.21,.09,x,1.07,1.99);}
 }else{
  cy(p,dark,1.71,1.95,.37,0,.39);cy(p,m,1.55,1.77,.52,0,.84);
  box(p,glass,1.25,.8,1.5,0,1.43,-.18);
  for(const x of [-1.25,1.25]){const motor=cy(p,dark,.52,.52,1.15,x,1.12,.65);motor.rotation.x=Math.PI/2;ring(p,hi,.46,.09,x,1.12,1.25);box(p,m,.63,.22,1.85,x,.95,.12)}
  const glow=ring(p,B(0x6af1f0),1.88,.08,0,.31,0);glow.rotation.x=Math.PI/2;
 }
 if(mode!=='tank-combat'){
  const shadow=contactShadow(p,mode==='robot-combat'?3.2:4.1,mode==='demolition-derby'?5.1:4.3,.51);
  shadow.position.y=.024;
 }
 // Thin identification ring remains a tactical readability cue.
 const r=ring(p,hi,2.12,.026,0,.08,0);r.rotation.x=Math.PI/2;
 return p;
}
export function createGame({scene,camera,emit,rng},spec){
 const mode=spec.id, robot=mode==='robot-combat',derby=mode==='demolition-derby',hover=mode==='hovercraft-combat';
 const theme=hover?{sky:0x0b475d,ground:0x126583,line:0x56bad1,wall:0x214b58}:robot?{sky:0x171d35,ground:0x323b58,line:0x7685bd,wall:0x432e61}:derby?{sky:0x754b30,ground:0x605d53,line:0xbba375,wall:0x715141}:{sky:0x9c9d7b,ground:0x827b5e,line:0xa7a186,wall:0x4f5c45};
 scene.background=new THREE.Color(theme.sky);scene.fog=new THREE.Fog(theme.sky,65,130);
 scene.add(new THREE.HemisphereLight(0xd5ebff,0x584d48,2.3));const sun=new THREE.DirectionalLight(0xffdcac,2.6);sun.position.set(-10,18,8);scene.add(sun);
 const floor=mesh(scene,new THREE.PlaneGeometry(160,160),aggregateSurface(theme.ground,{repeat:26,roughness:.84,bump:.042}),0,-.025,0);floor.name='arena-ground';floor.rotation.x=-Math.PI/2;
 if(robot||hover){const grid=new THREE.GridHelper(64,16,theme.line,theme.line);grid.position.y=.015;scene.add(grid);}
 else {
  // Interrupted boundary paint and concrete drainage stripes, not a debug grid.
  const marks=new THREE.Group();scene.add(marks);const paint=M(0xc6be9c);
  for(let i=-27;i<=27;i+=6)for(const a of [-1,1]){
    box(marks,paint,2.8,.012,.13,i,.002,a*28);box(marks,paint,.13,.012,2.8,a*28,.002,i);
  }
  bakeParts(marks,'paint-markings');
 }
 const wallM=aggregateSurface(theme.wall,{repeat:2,bump:.023}),edge=B(hover?0x48d5f1:robot?0xaf85ff:0xf5c368),walls=new THREE.Group();scene.add(walls);
 for(const s of [-1,1]){
  box(walls,wallM,1,1.4,64,s*32,.7,0);box(walls,edge,.16,.1,64,s*31.44,.82,0);
  box(walls,wallM,64,1.4,1,0,.7,s*32);box(walls,edge,64,.1,.16,0,.82,s*31.44);
 }
 // Perimeter infrastructure is decorative only; gameplay bounds remain unchanged.
 if(!hover){
  const scenery=new THREE.Group();scene.add(scenery);
  const concrete=aggregateSurface(robot?0x384553:0x888473,{repeat:3,bump:.025}),
    steel=M(0x4c5351),roof=M(robot?0x3b4450:0x544d42),panel=M(0x343a35);
  for(let j=0;j<8;j++){
   let x=-30+j*8.7;
   const h=3.2+(j%3)*.9;
   box(scenery,concrete,7.3,h,5.4,x,h/2,-38);
   box(scenery,roof,7.7,.18,5.7,x,h+.06,-38);
   box(scenery,panel,2.7,2.3,.12,x,1.32,-35.24);
   for(let k=0;k<5;k++)box(scenery,steel,2.69,.055,.08,x,.44+k*.36,-35.16);
  }
  for(const side of [-1,1])for(let j=0;j<9;j++){
   const z=-30+j*7.5;box(scenery,steel,.19,2.65,.19,side*32.9,1.7,z);
   box(scenery,concrete,.73,.30,1.12,side*32.9,.15,z);
  }
  for(const side of [-1,1])for(const y of [1.9,2.6])box(scenery,steel,.075,.075,65,side*32.9,y,0);
  bakeParts(scenery,'industrial-perimeter');
 }
 const obstacle=[];
 if(!derby){
  for(const [x,z] of [[-13,-12],[13,-12],[-14,8],[14,8]]){
   const o=hover?cy(scene,M(0x4a817b),3.3,4.3,1.0,x,.35,z):box(scene,wallM,4,2.7,4,x,1.35,z);
   if(hover){const r=ring(scene,edge,3.0,.09,x,.89,z);r.rotation.x=Math.PI/2}
   else {
    box(scene,edge,3.95,.1,.3,x,2.75,z);
    const detail=new THREE.Group();scene.add(detail);const frame=M(0x504d43);
    for(const side of [-1,1]){box(detail,frame,.12,2.62,4.08,x+side*1.98,1.37,z);box(detail,frame,4.08,.14,.13,x,.15,z+side*2.02);}
    box(detail,frame,4.07,.10,4.07,x,2.73,z);bakeParts(detail,'obstacle-trim');
    const shadow=contactShadow(scene,5.3,5.3,.34);shadow.position.set(x+.35,.026,z+.35);
   }
   obstacle.push({x,z,r:hover?4.5:2.7});
  }
 }else{
  for(let i=0;i<18;i++){const a=i*Math.PI*2/18;const x=Math.cos(a)*36,z=Math.sin(a)*36;box(scene,wallM,4.5,4+rng()*3,3,x,2,z)}
  const center=ring(scene,B(0xf2bd71),8,.085,0,.04,0);center.rotation.x=Math.PI/2;
 }
 const player=model(scene,mode,hover?0x52e9dd:robot?0x9d97ff:derby?0xffb14e:0xe8e19a);player.name="player";player.position.set(0,0,14);
 const count=robot?5:hover?7:derby?6:4;
 const bots=[];
 for(let i=0;i<count;i++){
  let a=(i/(count-1)-.5)*Math.PI*1.35;const p=model(scene,mode,i%2?0xe16f60:0xda7455);
  p.name="rival";p.position.set(Math.sin(a)*17,0,-Math.cos(a)*16-4);
  bots.push({p,hp:100,theta:0,cd:1+rng()*2,impact:0,dead:false,seed:rng()*10});
 }
 let score=0,status='playing',elapsed=0,health=100,theta=0,vx=0,vz=0,attack=0,lastHit=-1,msg='';
 let shots=[];
 const pulseMat=B(hover?0x8effff:0xffcf78),enemyMat=B(0xff514b),bulletG=new THREE.SphereGeometry(.22,8,8);
 function fire(x,z,angle,enemy=false){
  let obj=mesh(scene,bulletG,enemy?enemyMat:pulseMat,x+Math.sin(angle)*2,hover?1.07:.95,z-Math.cos(angle)*2);
  shots.push({obj,vx:Math.sin(angle)*(hover?24:31),vz:-Math.cos(angle)*(hover?24:31),enemy,life:2.4});
  if(!enemy)emit('shot');
 }
 function damage(bot,amount){
  if(bot.dead)return;
  bot.hp-=amount; bot.p.scale.y=.83+Math.max(0,bot.hp)/100*.17;
  if(bot.hp<=0){bot.dead=true;bot.p.visible=false;score+=robot?200:derby?250:hover?140:175;emit('success')}
  else{score+=10;emit('hit')}
 }
 function move(actor,dx,dz){
  actor.position.x=clamp(actor.position.x+dx,-29,29);actor.position.z=clamp(actor.position.z+dz,-29,29);
  for(const o of obstacle){
   const x=actor.position.x-o.x,z=actor.position.z-o.z,d=Math.hypot(x,z),r=o.r+1.24;
   if(d<r){if(d>.001){actor.position.x=o.x+x/d*r;actor.position.z=o.z+z/d*r}else actor.position.x=o.x+r;}
  }
 }
 function step(dt,input){
  if(status==='playing'&&dt>0){
   elapsed+=dt;attack=Math.max(0,attack-dt);
   theta+=input.x*dt*(robot?2.7:derby?2.5:2.1);player.rotation.y=-theta;
   let sp=(robot?8:hover?12:derby?13:7.3)*(input.boost?1.65:1);
   let throttle=clamp(input.y,-.7,1);
   if(input.brake)throttle=0;
   const tx=Math.sin(theta)*throttle*sp,tz=-Math.cos(theta)*throttle*sp;
   const drag=input.brake?12:hover?1.55:derby?3.0:6.0;
   vx+=(tx-vx)*Math.min(1,dt*drag);vz+=(tz-vz)*Math.min(1,dt*drag);
   move(player,vx*dt,vz*dt);
   if(robot){
    let near=bots.filter(b=>!b.dead&&Math.hypot(player.position.x-b.p.position.x,player.position.z-b.p.position.z)<4.4);
    if(input.action&&attack<=0){attack=.5;emit('shot');for(const b of near)damage(b,32)}
    player.traverse(o=>{if(o.userData.arm)o.rotation.x=attack>0?-Math.sin(attack/.5*Math.PI)*1.4:0;if(o.userData.shield)o.visible=input.brake});
   }else if(!derby&&input.action&&attack<=0){fire(player.position.x,player.position.z,theta);attack=hover?.32:.62}
   for(const bot of bots){
    if(bot.dead)continue;bot.cd-=dt;bot.impact=Math.max(0,bot.impact-dt);
    const dx=player.position.x-bot.p.position.x,dz=player.position.z-bot.p.position.z,d=Math.hypot(dx,dz);
    const desired=Math.atan2(dx,-dz);let da=((desired-bot.theta+Math.PI*3)%(Math.PI*2))-Math.PI;
    bot.theta+=clamp(da,-dt*1.55,dt*1.55);bot.p.rotation.y=-bot.theta;
    const speed=derby?7.0:robot?3.5:hover?4.8:3.0;
    const ideal=derby?2.25:robot?2.9:hover?7:10;
    if(d>ideal)move(bot.p,Math.sin(bot.theta)*speed*dt,-Math.cos(bot.theta)*speed*dt);
    if(robot&&d<3.3&&bot.cd<=0){health-=input.brake?3:9;bot.cd=1.45;emit('hit')}
    else if(!robot&&!derby&&d<24&&Math.abs(da)<.42&&bot.cd<=0){fire(bot.p.position.x,bot.p.position.z,bot.theta,true);bot.cd=2.8+rng()*1.3}
    if(derby&&d<3.6&&bot.impact<=0){
     const ram=Math.hypot(vx,vz);const dealt=ram>=7?Math.min(65,ram*3.1):5;
     damage(bot,dealt);health-=input.action?3:ram>=7?8:13;bot.impact=.85;
     const dSafe=Math.max(.1,d);move(bot.p,-dx/dSafe*2,-dz/dSafe*2);move(player,dx/dSafe*.45,dz/dSafe*.45);vx*=.67;vz*=.67;
    }
    // Keep bot bodies apart, avoiding stacks.
    for(const other of bots){if(other===bot||other.dead)continue;const x=bot.p.position.x-other.p.position.x,z=bot.p.position.z-other.p.position.z,dist=Math.hypot(x,z);if(dist<2.65&&dist>.01)move(bot.p,x/dist*(2.65-dist)*.22,z/dist*(2.65-dist)*.22)}
   }
   for(const shot of shots){
    const o=shot.obj;shot.life-=dt;o.position.x+=shot.vx*dt;o.position.z+=shot.vz*dt;
    if(Math.abs(o.position.x)>31||Math.abs(o.position.z)>31)shot.life=0;
    if(obstacle.some(a=>Math.hypot(o.position.x-a.x,o.position.z-a.z)<a.r))shot.life=0;
    if(shot.life<=0)continue;
    if(shot.enemy){
     if(Math.hypot(o.position.x-player.position.x,o.position.z-player.position.z)<1.65){health-=hover?9:14;shot.life=0;emit('hit')}
    }else for(const bot of bots){
     if(!bot.dead&&Math.hypot(o.position.x-bot.p.position.x,o.position.z-bot.p.position.z)<1.65){damage(bot,hover?25:45);shot.life=0;break}
    }
   }
   shots=shots.filter(s=>{if(s.life<=0){scene.remove(s.obj);return false}return true});
   msg=robot?'Close the distance • attack the rival':derby?'Build speed and ram • hold action to brace':hover?'Drift around islands • pulse rivals':'Aim your turret and hold ACTION';
   if(health<=0){health=0;status='lost';msg='Vehicle disabled.'}
   else if(bots.every(b=>b.dead)){status='won';msg='Arena cleared!'}
   else if(elapsed>=90){status='lost';msg='Time expired.'}
  }
  if(mode==='tank-combat'){
   camera.position.set(player.position.x*.9,12.5,player.position.z*.91+13.1);camera.lookAt(player.position.x*.92,.65,player.position.z*.91-7.8);
  }else{camera.position.set(player.position.x*.68,22,player.position.z*.68+18);camera.lookAt(player.position.x*.72,.25,player.position.z*.72-5);}
  const eliminated=bots.filter(b=>b.dead).length;
  return {score,progress:eliminated/count,status,primary:'Rivals '+eliminated+'/'+count,secondary:'Hull '+Math.max(0,Math.ceil(health))+'% • '+Math.max(0,Math.ceil(90-elapsed))+'s',message:msg||'Clear the arena'};
 }
 return {step};
}
