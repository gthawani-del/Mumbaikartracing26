import * as THREE from 'three';
import {surface,loft,planform,compact} from './race-air-art.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const M=(color,emissive=0x000000)=>new THREE.MeshStandardMaterial({color,emissive,emissiveIntensity:.8,roughness:.62,metalness:.25});
const B=(c)=>new THREE.MeshBasicMaterial({color:c});
function mesh(parent,geometry,material,x=0,y=0,z=0){
 const o=new THREE.Mesh(geometry,material); o.position.set(x,y,z);parent.add(o);return o;
}
const box=(p,m,w,h,d,x=0,y=0,z=0)=>mesh(p,new THREE.BoxGeometry(w,h,d),m,x,y,z);
const cyl=(p,m,r1,r2,h,x=0,y=0,z=0)=>mesh(p,new THREE.CylinderGeometry(r1,r2,h,12),m,x,y,z);
const ring=(p,m,r,t,x=0,y=0,z=0)=>mesh(p,new THREE.TorusGeometry(r,t,8,40),m,x,y,z);
function setup(scene,sky,fog){
 scene.background=new THREE.Color(sky);scene.fog=new THREE.Fog(sky,55,fog);
 scene.add(new THREE.HemisphereLight(0xe2f5ff,0x867d6c,1.55));
 const sun=new THREE.DirectionalLight(0xffebbe,2.7);sun.position.set(-9,16,8);scene.add(sun);
}
function jet(parent,color,isSpace=false){
 const p=new THREE.Group();parent.add(p);
 // Original fictional twin-engine airframe. Smooth loft sections, swept tapered surfaces,
 // metallic paint, smoked canopy and layered turbine nozzle. Static parts are merged.
 const main=new THREE.MeshStandardMaterial({color,roughness:.29,metalness:.57});
 const panels=new THREE.MeshStandardMaterial({color:new THREE.Color(color).multiplyScalar(.63),roughness:.48,metalness:.48});
 const bare=new THREE.MeshStandardMaterial({color:0x9ea9b6,roughness:.24,metalness:.84});
 const dark=new THREE.MeshStandardMaterial({color:0x19222b,roughness:.51,metalness:.62});
 const glass=new THREE.MeshStandardMaterial({color:0x263e59,roughness:.12,metalness:.82});
 const fins=new THREE.MeshStandardMaterial({color:isSpace?0x4bcfff:0xd99839,roughness:.41,metalness:.38});
 const engine=new THREE.MeshStandardMaterial({color:isSpace?0x67d7ff:0xffa24b,roughness:.32,emissive:isSpace?0x41bfff:0xff601a,emissiveIntensity:2.7});
 const fus=mesh(p,loft([[-2.95,-.07,.018,.018],[-2.67,-.035,.16,.13],[-2.2,.01,.30,.24],[-1.46,.03,.49,.36],[-.76,.03,.55,.42],[.06,.02,.57,.36],[.84,-.04,.53,.30],[1.6,-.04,.30,.23],[1.92,-.04,.18,.14]],24),main);
 // Black smoked cockpit with airframe frame.
 const bubble=mesh(p,new THREE.SphereGeometry(1,22,14),glass,0,.31,-.96);bubble.scale.set(.40,.31,.87);
 const frame=mesh(p,new THREE.TorusGeometry(.35,.028,7,20),bare,0,.34,-.38);frame.scale.y=.74;
 for(const s of [-1,1]){
   // Main tapered wings and secondary leading-edge root extensions.
   mesh(p,planform([[s*.36,-1.38],[s*1.1,-.57],[s*2.43,.50],[s*2.34,1.04],[s*1.62,1.00],[s*.54,.47]],.10,.022),main,0,-.055,0);
   mesh(p,planform([[s*.73,.61],[s*2.33,.67],[s*2.34,1.03],[s*1.65,.99],[s*.73,.72]],.026,.006),panels,0,.02,0);
   mesh(p,planform([[s*2.12,.36],[s*2.44,.52],[s*2.31,.98],[s*2.06,.92]],.025,.006),fins,0,.034,0);
   mesh(p,planform([[s*.42,.57],[s*1.42,1.48],[s*1.33,1.88],[s*.36,1.54]],.075,.013),main,0,.07,0);
   // Twin stabilizers tipped outward; original swept tail geometry.
   const fin=mesh(p,planform([[0,.61],[.68,1.09],[.62,1.74],[0,1.94]],.09,.016),main,s*.50,.09,0);
   fin.rotation.z=s*(Math.PI/2-.20);
   const finTrim=mesh(p,planform([[.54,1.00],[.68,1.09],[.62,1.74],[.50,1.77]],.096,.01),fins,s*.5,.09,0);finTrim.rotation.z=fin.rotation.z;
   // Sculpted side nacelles, inlet lip and dark opening.
   const pod=mesh(p,loft([[-1.12,-.09,.09,.07],[-.9,-.08,.25,.18],[-.55,-.09,.31,.27],[.15,-.09,.31,.29],[.88,-.09,.31,.29],[1.55,-.09,.27,.26],[1.83,-.09,.24,.22]],18),panels,s*.48,0,0);
   const inlet=mesh(p,new THREE.SphereGeometry(1,14,10),dark,s*.58,-.09,-.79);inlet.scale.set(.24,.17,.07);
   const nozzle=mesh(p,new THREE.CylinderGeometry(.24,.27,.24,20,1,true),dark,s*.48,-.09,1.69);nozzle.rotation.x=Math.PI/2;
   ring(p,bare,.249,.036,s*.48,-.09,1.82);
   const inner=mesh(p,new THREE.CircleGeometry(.19,20),engine,s*.48,-.09,1.775);
   if(isSpace){mesh(p,planform([[s*2.03,.26],[s*2.57,.5],[s*2.46,1.35],[s*2.1,1.2]],.2,.03),panels,0,-.08,0);ring(p,engine,.21,.045,s*2.24,-.08,1.30)}
 }
 box(p,panels,.10,.06,1.25,0,.382,.31);
 box(p,bare,.12,.06,.055,0,.4,.88);
 return compact(p);
}
function quad(parent,color){
 const p=new THREE.Group();parent.add(p);const m=M(color),dm=M(0x182433),light=B(0x53ffc9);
 box(p,m,1.25,.6,1.15);box(p,dm,.54,.35,.68,0,.3,-.2); box(p,light,.68,.1,.12,0,.15,-.63);
 for(const x of [-1,1])for(const z of [-1,1]){
   const arm=box(p,dm,1.6,.14,.17,x*.74,0,z*.74);arm.rotation.y=-x*z*Math.PI/4;
   cyl(p,m,.23,.28,.4,x*1.32,.08,z*1.32);
   const blade=box(p,B(0xb7d9dd),1.25,.045,.15,x*1.32,.34,z*1.32);blade.userData.spin=true;
   ring(p,B(0x224c56),.64,.035,x*1.32,.33,z*1.32).rotation.x=Math.PI/2;
 }
 return p;
}
function heli(parent){
 const p=new THREE.Group();parent.add(p);const main=M(0xf0b737),dark=M(0x172736),glass=M(0x47aaca,0x153549);
 mesh(p,new THREE.SphereGeometry(.9,18,10),main,0,0,-.3).scale.set(.82,.75,1.45);
 mesh(p,new THREE.SphereGeometry(.87,16,10),glass,0,.08,-.92).scale.set(.72,.62,.75);
 box(p,main,.35,.3,3.1,0,.13,1.45);box(p,main,.15,1.1,.9,0,.55,2.8);
 for(const x of [-.72,.72]){box(p,dark,.12,.13,2.8,x,-.75,-.28);box(p,dark,.12,.7,.15,x,-.39,0)}
 cyl(p,dark,.1,.1,.75,0,.9,0);const rotor=new THREE.Group();p.add(rotor);rotor.position.y=1.29;
 box(rotor,dark,5.6,.06,.21);box(rotor,dark,.21,.06,5.6);rotor.userData.spin=true;
 return p;
}
function makeRescue({scene,camera,emit,rng}){
 setup(scene,0x375b83,180);
 const sea=M(0x0c6393);sea.roughness=.42;
 const plane=mesh(scene,new THREE.PlaneGeometry(450,450),sea,0,-.35,-100);plane.rotation.x=-Math.PI/2;
 const craft=heli(scene);craft.name="player";craft.position.set(0,4,0);
 const sunline=B(0x73c4df); const wave=new THREE.Group();scene.add(wave);
 for(let i=0;i<110;i++){const x=(rng()-.5)*110,z=-rng()*160;box(wave,sunline,2+rng()*4,.035,.06,x,-.28,z)}
 const zones=[{x:0,z:-23},{x:-13,z:-48},{x:14,z:-72},{x:-6,z:-100}].map((d,i)=>{
  const root=new THREE.Group();root.name="rescue-zone";scene.add(root);root.position.set(d.x,0,d.z);
  const boat=box(root,M(0xfa6b35),2,.42,3,0,.1,0);boat.rotation.y=.6;
  box(root,M(0xffd789),1.2,.19,1.8,0,.36,0);
  const buoy=ring(root,B(0xffe361),3.15,.08,0,.01,0);buoy.rotation.x=-Math.PI/2;
  const beacon=box(root,B(0x73ffe6),.12,2,.12,0,1.0,0);return {...d,root,beacon,charge:0,done:false};
 });
 for(let i=0;i<19;i++){const x=(i%2?1:-1)*(32+rng()*20),z=-i*8;const isle=mesh(scene,new THREE.DodecahedronGeometry(7+rng()*6,0),M(0x68817a),x,-3,z);isle.scale.y=.5}
 const cable=box(craft,B(0xf9f0cd),.05,3.2,.05,0,-2,0);cable.visible=false;
 let elapsed=0,score=0,status='playing',msg='Fly over a rescue ring and hold ACTION to hoist.',vx=0,vz=0;
 const step=(dt,input)=>{
  if(status==='playing'&&dt>0){
   elapsed+=dt;const thrust=input.boost?19:11;
   vx+=(clamp(input.x,-1,1)*thrust-vx)*Math.min(1,dt*3.2);vz+=(-clamp(input.y,-1,1)*thrust-vz)*Math.min(1,dt*3.2);
   if(input.brake){vx*=Math.exp(-5*dt);vz*=Math.exp(-5*dt)}
   craft.position.x=clamp(craft.position.x+vx*dt,-27,27);craft.position.z=clamp(craft.position.z+vz*dt,-116,9);
   craft.rotation.z=-vx*.019;craft.rotation.x=vz*.018;
   craft.traverse(o=>{if(o.userData.spin)o.rotation.y+=dt*20});
   cable.visible=false;
   let nearest=zones.filter(z=>!z.done).sort((a,b)=>Math.hypot(craft.position.x-a.x,craft.position.z-a.z)-Math.hypot(craft.position.x-b.x,craft.position.z-b.z))[0];
   if(nearest){
    const d=Math.hypot(craft.position.x-nearest.x,craft.position.z-nearest.z);
    msg=d<3.2?'In rescue range • hold ACTION':'Next boat '+Math.round(d)+'m • '+(nearest.z<craft.position.z?'ahead':'behind');
    if(d<3.2&&input.action&&Math.hypot(vx,vz)<4.8){
     cable.visible=true;nearest.charge+=dt;msg='Hoisting '+Math.round(nearest.charge/1.3*100)+'%';
     if(nearest.charge>=1.3){nearest.done=true;nearest.root.visible=false;score+=250;emit('success');}
    }else nearest.charge=Math.max(0,nearest.charge-dt*.7);
   }
   const rescued=zones.filter(z=>z.done).length;
   if(rescued===zones.length){status='won';msg='All four crews safely aboard!'}
   else if(elapsed>=120){status='lost';msg='Rescue window closed.'}
  }
  camera.position.set(craft.position.x*.95,13,craft.position.z+12);
  camera.lookAt(craft.position.x,0,craft.position.z-8);
  return {score,progress:zones.filter(z=>z.done).length/zones.length,status,primary:'Rescued '+zones.filter(z=>z.done).length+'/4',secondary:'Time '+Math.max(0,Math.ceil(120-elapsed))+'s',message:msg};
 };
 return {step};
}
export function createGame(ctx,spec){
 if(spec.id==='helicopter-rescue')return makeRescue(ctx);
 const {scene,camera,emit,rng}=ctx;
 const space=spec.id==='space-shooter',drone=spec.id==='drone-race';
 const c=space?0x061230:drone?0x123348:0x90aab7;setup(scene,c,space?220:155);
 const bright=space?0x81f4ff:drone?0x6cffc1:0xffbf65;
 const craft=drone?quad(scene,0xc2fc70):jet(scene,space?0x50bef7:0x8a99a7,space);
 craft.name="player";craft.position.set(0,0,0);
 const stage=new THREE.Group();scene.add(stage);
 const decor=[],scrollingTerrain=[];
 if(space){
   const stars=new Float32Array(600*3);for(let i=0;i<600;i++){stars[3*i]=(rng()-.5)*220;stars[3*i+1]=(rng()-.5)*140;stars[3*i+2]=-rng()*250}
   const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(stars,3));scene.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xc6e8ff,size:.11})));
   mesh(scene,new THREE.SphereGeometry(17,32,24),M(0x4b6aaa),-41,12,-130);
   const orbital=ring(scene,M(0x89a7ce),24,1.9,-41,12,-130);orbital.rotation.set(1.2,.2,-.4);
   for(let i=0;i<19;i++){let a=mesh(stage,new THREE.IcosahedronGeometry(1.7+rng()*3,0),M(0x685b70),(i%2?1:-1)*(15+rng()*16),(rng()-.5)*15,-i*13-20);decor.push(a);}
 }else{
   if(drone){
     const ground=mesh(scene,new THREE.PlaneGeometry(180,400),new THREE.MeshStandardMaterial({color:0x42655a,map:surface('stone'),roughness:.88}),0,-5.5,-110);
     ground.material.map.repeat.set(28,50);ground.rotation.x=-Math.PI/2;
     const facade=surface('windows');facade.repeat.set(1,2);
     const towerM=new THREE.MeshStandardMaterial({color:0x76959e,map:facade,roughness:.36,metalness:.43});
     for(let i=0;i<32;i++){
       let side=i%2?1:-1,z=-i*8-16,x=side*(16+rng()*17);
       let a=box(stage,towerM,2.8,4+rng()*8,3.7,x,-1.5,z);decor.push(a);
       let b=box(stage,B(0x55c7bc),3,.12,.16,x,1.2,z+1.95);decor.push(b);
     }
     for(let i=0;i<24;i++){let a=box(stage,B(0x43b595),.15,.05,4,i%2?8:-8,-5.4,-i*11);decor.push(a)}
   }else{
     // A moving procedural valley tile; seamless at the wrap boundary, rocky color
     // bands and actual relief geometry with neutral natural lighting.
     const geo=new THREE.PlaneGeometry(180,240,ctx.quality==='performance'?32:56,ctx.quality==='performance'?56:100);geo.rotateX(-Math.PI/2);
     const v=geo.attributes.position,colors=[];
     const rock=new THREE.Color(0x8c8d79),grass=new THREE.Color(0x67836a),sand=new THREE.Color(0xb29c79);
     for(let i=0;i<v.count;i++){
       const x=v.getX(i),z=v.getZ(i),t=z/240*Math.PI*2;
       const channel=9*Math.sin(t*2+.35);
       const bank=Math.max(0,Math.abs(x-channel)-12),hill=Math.min(1,bank/39);
       const rugged=(.5+.5*Math.cos(x*.18+Math.sin(t*7)*1.8))*(.55+.45*Math.sin(t*9+x*.056)**2);
       const h=hill*(3+12*rugged+4*Math.cos(t*3-x*.09)**2)+.33*Math.sin(x*.5+t*24);
       v.setY(i,h);
       const col=sand.clone().lerp(grass,Math.min(1,bank/15)).lerp(rock,Math.max(0,Math.min(1,(h-4)/6)));
       col.multiplyScalar(.83+.17*(.5+.5*Math.sin(t*18+x*.75)));colors.push(col.r,col.g,col.b);
     }
     geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
     const texture=surface('stone');texture.repeat.set(32,42);
     const terrainMat=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,map:texture,roughness:.96});
     for(let i=0;i<2;i++){
       const ground=mesh(scene,geo,terrainMat,0,-6.3,-100-i*240);ground.name=i?'flight-terrain-tile':'flight-terrain';scrollingTerrain.push(ground);
     }
     // Preserve the original scenery RNG budget: enemy trajectories remain untouched.
     for(let i=0;i<32;i++){rng();rng();rng()}
   }
 }
 let elapsed=0,score=0,health=100,status='playing',hits=0,misses=0,msg='',cooldown=0;
 let vx=0,vy=0,shotList=[];
 const enemyList=[];
 const gates=[];const hazards=[];
 if(space){for(let i=0;i<7;i++){let x=(i%2?1:-1)*(2.7+rng()*5.2);let y=(rng()-.5)*4;let o=mesh(scene,new THREE.IcosahedronGeometry(1.08+rng()*.64,0),M(0x837687),x,y,-56-i*24);hazards.push({o,done:false,base:x,phase:rng()*6.28})}}
 if(drone){
  const coords=[[0,0],[3,1],[-3,-.5],[1,2],[-4,1],[4,-1],[-2,0],[0,1],[3,-1],[0,0]];
  coords.forEach(([x,y],i)=>{
    const o=new THREE.Group();o.name="gate";stage.add(o);o.position.set(x,y,-32-i*32);
    const color=i===0?0xffd363:bright;
    ring(o,B(color),2.55,.12);ring(o,M(0x204b46),2.72,.06);
    for(let j=0;j<8;j++){const ang=j*Math.PI/4;box(o,B(color),.35,.12,.1,Math.cos(ang)*2.67,Math.sin(ang)*2.67,0)}
    gates.push({o,done:false});
  });
 }else{
  for(let i=0;i<(space?16:11);i++){
   const p=space?new THREE.Group():jet(stage,0xe6745a);if(space){
    stage.add(p);mesh(p,new THREE.IcosahedronGeometry(.95,1),M(0xdf718c,0x61203b));ring(p,B(0xff987c),1.34,.09);box(p,M(0x60384d),3.2,.23,.45);ring(p,B(0xf7a2ca),.31,.09,0,0,.8)
   }
   p.position.set(i===0?0:(rng()-.5)*12,i===0?0:(rng()-.5)*6,-29-i*(space?18:24));enemyList.push({p,x:p.position.x,y:p.position.y,done:false,phase:rng()*Math.PI*2});
  }
 }
 const pulseMat=B(bright);const bulletGeo=new THREE.BoxGeometry(.08,.08,1.05);
 const total=drone?gates.length:enemyList.length;
 function fire(){const p=mesh(scene,bulletGeo,pulseMat,craft.position.x,craft.position.y,craft.position.z-2.4);shotList.push(p);emit('shot')}
 function step(dt,input){
  if(status==='playing'&&dt>0){
   elapsed+=dt;
   const speed=(drone?14:space?12:17)*(input.boost?1.55:input.brake?.55:1);
   vx+=(input.x*7-vx)*Math.min(1,dt*7);vy+=(input.y*5-vy)*Math.min(1,dt*7);
   craft.position.x=clamp(craft.position.x+vx*dt,-10,10);craft.position.y=clamp(craft.position.y+vy*dt,-3.3,4.8);
   craft.rotation.z=-vx*.065;craft.rotation.x=vy*.045;
   if(drone)craft.traverse(o=>{if(o.userData.spin)o.rotation.y+=dt*30});
   for(const d of decor){d.position.z+=dt*speed;if(d.position.z>20)d.position.z-=240;if(space)d.rotation.y+=dt*.12;}
   for(const d of scrollingTerrain){d.position.z+=dt*speed;if(d.position.z>145)d.position.z-=480;}
   for(const h of hazards){if(h.done)continue;h.o.position.z+=dt*speed;h.o.position.x=h.base+Math.sin(elapsed*.9+h.phase)*1.45;h.o.rotation.x+=dt*.5;h.o.rotation.y+=dt*.4;if(h.o.position.z>=-.4){h.done=true;h.o.visible=false;if(Math.hypot(h.o.position.x-craft.position.x,h.o.position.y-craft.position.y)<2.2){health-=18;emit("hit")}}}
   if(drone){
    for(const g of gates){if(g.done)continue;g.o.position.z+=dt*speed;
     if(g.o.position.z>=0){
      g.done=true;g.o.visible=false;
      if(Math.hypot(g.o.position.x-craft.position.x,g.o.position.y-craft.position.y)<=2.5){hits++;score+=100;emit('success')}
      else{misses++;emit('hit')}
     }
    }
    msg='Align the drone with the illuminated ring';
    const next=gates.find(g=>!g.done);
    if(next)msg='Next ring '+Math.round(-next.o.position.z)+'m • '+(next.o.position.x<craft.position.x-.8?'left':next.o.position.x>craft.position.x+.8?'right':'center');
    if(hits+misses===total){status=hits>=7?'won':'lost';msg=hits>=7?'Course complete!':'Missed too many gates.'}
   }else{
    cooldown-=dt;if(input.action&&cooldown<=0){fire();cooldown=space?.16:.24}
    for(const p of shotList)p.position.z-=dt*(space?75:62);
    for(const e of enemyList){
     if(e.done)continue;
     e.p.position.z+=dt*speed;
     if(elapsed>1.6&&e.x!==0){e.p.position.x=e.x+Math.sin(elapsed*1.65+e.phase)*(space?1.7:.65);e.p.position.y=e.y+Math.cos(elapsed*1.2+e.phase)*.45}
     for(const p of shotList){
      if(!p.visible)continue;
      if(Math.abs(p.position.z-e.p.position.z)<1.8&&Math.hypot(p.position.x-e.p.position.x,p.position.y-e.p.position.y)<(space?1.25:1.8)){
       p.visible=false;e.p.visible=false;e.done=true;score+=space?120:175;hits++;emit('hit');break;
      }
     }
     if(!e.done&&e.p.position.z>=-.6){e.done=true;e.p.visible=false;misses++;if(Math.hypot(e.p.position.x-craft.position.x,e.p.position.y-craft.position.y)<2.4){health-=25;emit('hit')}else if(space){health-=8}}
    }
    shotList=shotList.filter(p=>{if(p.position.z<-220||!p.visible){scene.remove(p);return false}return true});
    msg=space?'Defend the sector: fire at drones and dodge asteroids':'Intercept hostile aircraft • hold ACTION to fire';
    if(health<=0){status='lost';msg=space?'Shields depleted.':'Aircraft disabled.'}
    else if(hits+misses===total){status=hits>=(space?8:5)?'won':'lost';msg=status==='won'?'Airspace secured!':'Too many targets escaped.'}
   }
  }
  camera.position.set(craft.position.x*.35,craft.position.y*.35+(drone?3.6:2.8),drone?8.4:7.6);camera.lookAt(craft.position.x*.34,craft.position.y*.32-.1,-17);
  return {score,progress:clamp((hits+misses)/total,0,1),status,primary:drone?'Rings '+hits+'/'+total:'Targets '+hits+'/'+total,secondary:(drone?'Misses '+misses:'Shield '+Math.max(0,health)+'%')+' • '+Math.floor(elapsed)+'s',message:msg|| (drone?'Fly through each ring.':'Hold ACTION to fire.')};
 }
 return {step};
}
