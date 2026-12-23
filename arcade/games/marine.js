import * as THREE from 'three';

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const mix=(a,b,t)=>a+(b-a)*t;
const configs={
  'jet-ski':{distance:470,max:24,base:10,color:0xf28c34,label:'GATES',goal:5},
  speedboat:{distance:680,max:33,base:13,color:0xe9edf4,label:'GATES',goal:6},
  submarine:{distance:390,max:13,base:9,color:0xfab43e,label:'SAMPLES',goal:4},
  surfing:{distance:460,max:23,base:10,color:0x78e6c0,label:'STYLE',goal:200}
};
const material=(color,metalness=.08,roughness=.46)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
function mesh(parent,geometry,color,x=0,y=0,z=0){
 const o=new THREE.Mesh(geometry,typeof color==='number'?material(color):color);o.position.set(x,y,z);parent.add(o);return o;
}
function box(p,w,h,d,c,x,y,z){return mesh(p,new THREE.BoxGeometry(w,h,d),c,x,y,z)}
function ellipsoid(p,w,h,d,c,x,y,z){const o=mesh(p,new THREE.SphereGeometry(1,16,10),c,x,y,z);o.scale.set(w,h,d);return o}
function ring(p,r,c,x,y,z){
 const o=mesh(p,new THREE.TorusGeometry(r,.095,8,36),new THREE.MeshBasicMaterial({color:c}),x,y,z);return o;
}
function wave(x,z,t){return Math.sin(z*.22+t*1.7+x*.12)*.55+Math.cos(x*.31-z*.12+t)*.24}
function water(scene,storm=false){
 const geo=new THREE.PlaneGeometry(130,240,52,96);geo.rotateX(-Math.PI/2);
 const mat=new THREE.ShaderMaterial({uniforms:{t:{value:0},storm:{value:storm?1:0}},vertexShader:`
 uniform float t; uniform float storm; varying vec3 p; varying float h;
 void main(){vec3 v=position;h=sin(v.z*.22+t*1.7+v.x*.12)*.55+cos(v.x*.31-v.z*.12+t)*.24;
 h*=1.+storm*.32; v.y+=h;p=v;gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);}`,
 fragmentShader:`
 uniform float t;uniform float storm; varying vec3 p;varying float h;
 void main(){float s=sin(p.z*.86+p.x*.13+t*2.)*.5+.5;
 float small=sin(p.x*1.7-p.z*.48+t)*.5+.5;
 vec3 c=mix(vec3(.035,.30,.40),vec3(.07,.59,.68),clamp(.48+h*.4,0.,1.));
 float foam=smoothstep(.83,.99,s*small)*smoothstep(.1,.7,h);
 c=mix(c,vec3(.72,.96,.92),foam*.78);
 c=mix(c,vec3(.40,.69,.77),smoothstep(20.,108.,-p.z)*.67); c=mix(c,c*vec3(.69,.78,.84)+vec3(.02),storm);
 gl_FragColor=vec4(c,1.);}`});
 const ocean=mesh(scene,geo,mat,0,0,-65);ocean.name='procedural-ocean';return mat;
}
function rider(p,standing=false){
 const skin=0xe0af83, suit=0x1c324a;
 const torso=ellipsoid(p,.29,.47,.20,suit,0,standing?1.15:.93,.12);torso.rotation.x=standing?.18:-.3;
 ellipsoid(p,.20,.22,.19,skin,0,standing?1.67:1.42,-.02);
 ellipsoid(p,.22,.11,.20,0xf3deb2,0,standing?1.82:1.58,-.04);
 for(const sign of [-1,1]){
  const arm=box(p,.12,.58,.14,suit,sign*.32,standing?1.22:.94,-.18);arm.rotation.z=sign*(standing?.90:.25);arm.rotation.x=standing?0:.73;
  const leg=box(p,.15,standing?.64:.34,.18,0x273f50,sign*.17,standing?.48:.45,.07);leg.rotation.x=standing?.3:-.45;
 }
}
function vehicle(id, color){
 const p=new THREE.Group(); p.name='player';
 if(id==='jet-ski'){
   ellipsoid(p,.67,.31,1.52,color,0,.14,0);ellipsoid(p,.49,.3,1.13,0x172e3a,0,.38,.1);
   ellipsoid(p,.40,.18,.45,0xffede3,0,.46,-.87);box(p,.51,.09,.08,0x0e1b24,0,.89,-.43);
   box(p,.12,.38,.12,0x354451,0,.68,-.43);rider(p);
 }else if(id==='speedboat'){
   ellipsoid(p,1.1,.42,2.33,0xdbe5e9,0,.23,0);ellipsoid(p,.94,.27,1.84,0xe54744,0,.45,.02);
   ellipsoid(p,.75,.29,.62,0x213e55,0,.72,-.78);
   box(p,1.35,.22,1.25,0x243c4d,0,.67,.38);box(p,1.18,.33,.32,0xffede3,0,.85,1.05);
   for(const side of [-1,1])ellipsoid(p,.19,.16,1.58,0x536777,side*.89,.37,-.15);
 }else if(id==='submarine'){
   ellipsoid(p,.70,.62,1.75,color,0,0,0);ellipsoid(p,.48,.47,.45,0x19465c,0,0,-1.36);
   box(p,.45,.49,.8,color,0,.59,.11);box(p,.14,.62,.14,0xc9e1e5,0,1.12,.11);
   box(p,1.76,.12,.42,0xa99343,0,0,.9);box(p,.16,1.34,.45,0xa99343,0,0,1.24);
   for(const side of [-1,1])ellipsoid(p,.105,.105,.105,0x83e7fe,side*.63,.04,-.50);
 }else {
   ellipsoid(p,.47,.095,1.52,color,0,0,0);ellipsoid(p,.30,.065,1.1,0x253d47,0,.05,0);
   rider(p,true);
 }
 return p;
}
function decorSurface(scene,rng){
 const sun=mesh(scene,new THREE.SphereGeometry(5,24,12),new THREE.MeshBasicMaterial({color:0xffedc5}),-24,24,-110);
 for(let i=0;i<13;i++){
   const s=i%2===0?-1:1, z=-18-i*8;
   const land=ellipsoid(scene,5+rng()*4,1.5+rng()*2,6+rng()*5,0x94b79a,s*(28+rng()*9),.2,z);
   land.rotation.y=rng()*Math.PI;
   if(i%3===0){
    const tree=new THREE.Group();tree.position.set(s*(30+rng()*3),2,z);scene.add(tree);
    const trunk=mesh(tree,new THREE.CylinderGeometry(.09,.17,3,7),0x756b4a,0,1.5,0);trunk.rotation.z=.15;
    for(let j=0;j<6;j++){const leaf=ellipsoid(tree,1.4,.12,.36,0x417d5b,Math.cos(j*Math.PI/3)*.8,3.0,Math.sin(j*Math.PI/3)*.8);leaf.rotation.y=-j*Math.PI/3;}
   }
 }
 return sun;
}
function decorDeep(scene,rng){
 const floor=mesh(scene,new THREE.PlaneGeometry(150,240),material(0x22515b,0,.9),0,-14,-65);floor.rotation.x=-Math.PI/2;
 for(let i=0;i<54;i++){
   const x=(rng()-.5)*45,z=-rng()*150;
   ellipsoid(scene,.6+rng()*1.9,.5+rng()*1.7,.6+rng()*2, i%3===0?0x476c65:0x345f6a,x,-13.4,z);
   if(i%3===0){
     const coral=new THREE.Group();coral.position.set(x,-12.6,z);scene.add(coral);
     for(let j=0;j<4;j++){const stem=mesh(coral,new THREE.CylinderGeometry(.05,.21,1.3+rng()*1.8,6),i%2?0xd89c68:0xca6285,(rng()-.5),.8,(rng()-.5));stem.rotation.z=(rng()-.5)*.7}
   }
 }
}
function gateMesh(id,x,depth,z){
 const p=new THREE.Group();p.position.set(x,depth,z);
 if(id==='submarine'){
   const core=mesh(p,new THREE.OctahedronGeometry(.65),new THREE.MeshBasicMaterial({color:0xffdf74}));
   ring(p,1.12,0x59e7ed,0,0,0);ring(p,1.22,0x59e7ed,0,0,0).rotation.y=Math.PI/2;
 }else{
   const radius=id==='speedboat'?2.7:2.18;
   for(const s of [-1,1]){
      const c=s<0?0xff7954:0x8cf0eb;
      mesh(p,new THREE.CylinderGeometry(.21,.34,2.4,12),c,s*radius,.9,0);
      mesh(p,new THREE.SphereGeometry(.22,10,6),0xdcece5,s*radius,2.25,0);
   }
   const o=ring(p,radius,0xffdb89,0,2,0);o.scale.y=.67;
 }
 return p;
}
export function createGame(ctx,spec){
 const {scene,camera,emit=()=>{},rng=Math.random}=ctx;
 const id=spec.id;const c=configs[id];if(!c)throw Error('Unknown marine game '+id);
 const deep=id==='submarine',surf=id==='surfing',ski=id==='jet-ski',storm=id==='speedboat';
 scene.background=new THREE.Color(deep?0x0a3b55:storm?0x7c9aaa:0x9cc9d5);
 scene.fog=new THREE.Fog(deep?0x0b3d53:storm?0x7c9aaa:0x9cc9d5,deep?16:55,deep?85:150);
 scene.add(new THREE.HemisphereLight(deep?0x7dd9ec:0xd9f7ff,deep?0x12353d:0x476c79,2.0));
 const light=new THREE.DirectionalLight(deep?0x7dd9ec:storm?0xbcddea:0xffe1b0,storm?1.25:2.3);light.position.set(-14,28,10);scene.add(light);
 const ocean=deep?null:water(scene,storm);
 if(deep)decorDeep(scene,rng);else {const sun=decorSurface(scene,rng);if(storm)sun.visible=false;}
 const actor=vehicle(id,c.color);scene.add(actor);actor.position.set(0,deep?-5:.45,0);
 const rain=[];
 if(storm){
   const points=[];
   for(let i=0;i<90;i++){const x=(rng()-.5)*47,y=2+rng()*16,z=(rng()-.5)*44;points.push(x,y,z,x-.17,y-.9,z+.25);rain.push({x,y,z});}
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
   const streaks=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0xbde4ed,transparent:true,opacity:.24}));scene.add(streaks);
   rain.lines=streaks;
 }
 const wake=[];
 if(!deep)for(let i=0;i<25;i++){
   const o=mesh(scene,new THREE.PlaneGeometry(.13+i*.06,.65),new THREE.MeshBasicMaterial({color:0xcaf5ed,transparent:true,opacity:.45*(1-i/25),depthWrite:false}),0,.04,2+i*.34);
   o.rotation.x=-Math.PI/2;wake.push(o);
 }
 const targets=[];
 const gap=deep?33:ski?39:50;
 if(!surf)for(let d=23,n=0;d<c.distance-10;d+=gap,n++){
   const x=n===0?0:clamp((rng()-.5)*(ski?16:12),-7,7);
   const depth=deep?(-3.5-rng()*7):0;
   const o=gateMesh(id,x,depth,-d);scene.add(o);targets.push({o,x,depth,d,cleared:false});
 }
 if(surf)for(let d=24,n=0;d<c.distance-10;d+=47,n++){
   const x=(rng()-.5)*13;
   const o=ring(scene,1.05,0xffdb88,x,1.6,-d);targets.push({o,x,depth:0,d,cleared:false});
 }
 let dist=0,t=0,speed=c.base,score=0,count=0,energy=1,depth=-5,cooldown=0,status='playing',message='Ready';
 const view={x:0,y:0}, cameraTarget=new THREE.Vector3();
 const snapshot=()=>({score,progress:clamp(dist/c.distance,0,1),status,
   primary:deep?`DEPTH ${Math.round(-depth)}m`:`${Math.round(speed*1.94)} kn`,
   secondary:surf?`STYLE ${score}`:deep?`SAMPLES ${count}/${c.goal}`:storm?`${Math.max(0,Math.ceil(35-t))} sec · GATES ${count}/${c.goal} · BOOST ${Math.round(energy*100)}%`:`GATES ${count}/${c.goal} · BOOST ${Math.round(energy*100)}%`,
   message});
 const step=(dt,input={})=>{
  if(status!=='playing')return snapshot();dt=clamp(dt||0,0,.1);
  const x=clamp(input.x||0,-1,1),y=clamp(input.y||0,-1,1);
  if(dt>0){
   t+=dt;cooldown=Math.max(0,cooldown-dt);
   let desired=deep?c.base:(c.base+(c.max-c.base)*Math.max(0,y));
   if(input.brake)desired=deep?5:3.3;
   const boost=!!input.boost&&!input.brake&&!deep&&energy>.02;
   if(boost){desired+=c.max*.38;energy=clamp(energy-dt*.21,0,1)}else energy=clamp(energy+dt*.09,0,1);
   speed=mix(speed,desired,Math.min(1,dt*2));dist=Math.min(c.distance,dist+speed*dt);
   actor.position.x=clamp(actor.position.x+(x*(deep?6.1:9)+(storm?Math.sin(t*1.2)*.72:0))*dt,-10,10);
   if(deep){depth=clamp(depth-y*dt*4.2,-11.5,-2.2);actor.position.y=depth;actor.rotation.x=-y*.12;}
   else{actor.position.y=wave(actor.position.x,65,t)+.23;actor.rotation.x=.08*Math.sin(t*2.9);actor.rotation.z=mix(actor.rotation.z,-x*(surf?.44:.18),dt*5);}
   if(surf&&input.action&&cooldown<=0){
    if(Math.abs(wave(actor.position.x,65,t))>.12){score+=50;cooldown=1.5;message='CREST TRICK +50';emit('score');actor.rotation.y+=.25;}
    else{cooldown=.3;message='Wait for the swell';}
   }
   if(surf)actor.rotation.y=mix(actor.rotation.y,-x*.14,dt*4);
   for(const target of targets){
     target.o.position.z=dist-target.d;
     if(target.cleared)continue;
     const dz=target.d-dist, near=Math.abs(dz)<(deep?5:1.2);
     if(deep&&near&&input.action&&Math.abs(actor.position.x-target.x)<2&&Math.abs(depth-target.depth)<2.4){
       target.cleared=true;target.o.visible=false;count++;score+=180;message='SAMPLE LOGGED +180';emit('score');
     }else if(!deep&&near&&Math.abs(actor.position.x-target.x)<(surf?1.7:ski?2.1:2.7)){
       target.cleared=true;target.o.visible=false;count++;score+=surf?75:100;message=surf?'WAVE LINE +75':'GATE CLEAR +100';emit('score');
     }
     if(dz<-5&&!target.cleared){target.cleared=true;target.o.visible=false;if(!surf&&!deep)message='Gate missed — line up early';}
   }
   if(dist>=c.distance||t>=(storm?35:90)){
     status=dist>=c.distance&&(surf?score>=c.goal:count>=c.goal)?'won':'lost';
     message=status==='won'?'Course complete!':dist<c.distance?'Time expired — power through the swell':'Objective missed — try again';emit(status==='won'?'win':'lose');
   }
  }
  if(ocean)ocean.uniforms.t.value=t;
  if(rain.lines){const a=rain.lines.geometry.attributes.position;for(let i=0;i<rain.length;i++){const drop=rain[i];const y=((drop.y-t*10)%18+18)%18;const x=drop.x;const z=drop.z-10; a.setXYZ(i*2,x,y,z);a.setXYZ(i*2+1,x-.17,y-.9,z+.25);}a.needsUpdate=true;}
  for(let i=0;i<wake.length;i++){
    const o=wake[i];o.position.x=actor.position.x*(1-i/wake.length*.3)+Math.sin(i*.5+t*3)*.22;
    o.position.y=wave(o.position.x,65+o.position.z,t)+.045;
    o.material.opacity=(.5*(1-i/wake.length))*(speed/c.max);
  }
  if(!deep){camera.position.set(actor.position.x*.28,surf?9.5:11,17);cameraTarget.set(actor.position.x*.35,.6,-10);}
  else{camera.position.set(actor.position.x*.35,depth+5.6,14);cameraTarget.set(actor.position.x*.4,depth-.6,-14);}
  camera.lookAt(cameraTarget);
  if(dt===0&&t===0)message=deep?'Dive or rise; scan nearby samples':surf?'Ride the swell · action at crest':storm?'Beat the clock · steer through gusts':'Follow the marked gates';
  return snapshot();
 };
 return {step};
}
