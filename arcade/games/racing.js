import * as THREE from 'three';
import {surface,loft,planform,compact,shadowTexture} from './race-air-art.js';
const TAU=Math.PI*2, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const THEMES={
  'neon-bike': {bike:true,sky:0x070d22,fog:0x10162d,ground:0x101c2c,road:0x172137,edge:0x2cecf4,stripe:0x8ee8ff,car:0xff4d78,rivals:[0x4de1ff,0xffbc56,0x9d7bff],top:44,laps:2},
  formula: {bike:false,sky:0x88b5cc,fog:0x9ebac7,ground:0x425b38,road:0x353c42,edge:0xe5e9e9,stripe:0xedddbe,car:0xff6948,rivals:[0x55b9ed,0xf0bd37,0x82d38a],top:43,laps:1}
};
const material=(color,emissive=0)=>new THREE.MeshStandardMaterial({color,roughness:.66,metalness:.18,emissive,emissiveIntensity:emissive?1.4:0});
function box(w,h,d,mat,x=0,y=0,z=0){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);return mesh}
function cylinder(r,h,mat,segments=10){return new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,segments),mat)}
function vehicle(color,bike,glow=false,low=false){
  const g=new THREE.Group();
  const paint=new THREE.MeshStandardMaterial({color,roughness:.22,metalness:.52});
  const dark=new THREE.MeshStandardMaterial({color:0x161b20,roughness:.73,metalness:.08});
  const rubber=new THREE.MeshStandardMaterial({color:0x17191c,roughness:.97});
  const metal=new THREE.MeshStandardMaterial({color:0x9299a5,roughness:.28,metalness:.82});
  const glass=new THREE.MeshStandardMaterial({color:0x243344,roughness:.13,metalness:.6});
  const white=new THREE.MeshStandardMaterial({color:0xf1f1ec,roughness:.27,metalness:.17});
  const lamp=new THREE.MeshStandardMaterial({color:glow?0x6ef7ff:0xd81332,emissive:glow?0x5bdeff:0xd81332,emissiveIntensity:glow?2.5:1.6,roughness:.22});
  const body=(sections,mat=paint,x=0)=>{const o=new THREE.Mesh(loft(sections,low?12:20),mat);o.position.x=x;g.add(o);return o};
  const sphere=(w,h,d,mat,x,y,z)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(1,low?10:16,low?7:12),mat);o.scale.set(w,h,d);o.position.set(x,y,z);g.add(o);return o};
  const wing=(points,mat,y,t=.07)=>{const o=new THREE.Mesh(planform(points,t),mat);o.position.y=y;g.add(o);return o};
  const strut=(a,b,r,m)=>{const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),v=to.clone().sub(from),o=cylinder(r,v.length(),m,low?6:8);
    o.position.copy(from).lerp(to,.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());g.add(o)};
  const tire=(x,z,r,w)=>{
    const t=cylinder(r*.95,w,rubber,low?14:28);t.rotation.z=Math.PI/2;t.position.set(x,r,z);g.add(t);
    for(const side of [-1,1]){
      const shoulder=new THREE.Mesh(new THREE.TorusGeometry(r*.86,.052,low?5:8,low?14:28),rubber);
      shoulder.rotation.y=Math.PI/2;shoulder.position.set(x+side*w*.42,r,z);g.add(shoulder);
      const rim=cylinder(r*.56,.024,metal,low?12:20);rim.rotation.z=Math.PI/2;rim.position.set(x+side*(w*.5+.012),r,z);g.add(rim);
      const brake=cylinder(r*.34,.035,dark,low?10:18);brake.rotation.z=Math.PI/2;brake.position.set(x+side*(w*.5+.024),r,z);g.add(brake);
      const axle=cylinder(r*.15,.046,paint,low?8:12);axle.rotation.z=Math.PI/2;axle.position.set(x+side*(w*.5+.036),r,z);g.add(axle);
    }
  };
  if(bike){
    for(const z of [-.88,.94])tire(0,z,.46,.22);
    body([[-1.32,.66,.03,.05],[-1.12,.76,.29,.18],[-.55,.81,.35,.31],[.18,.84,.35,.27],[.62,.88,.24,.2],[1.15,.9,.04,.05]]);
    body([[-.75,.92,.2,.12],[-.42,1.01,.29,.07],[.18,1.02,.14,.07],[.58,.96,.04,.025]],dark);
    sphere(.24,.19,.31,glass,0,1.11,.58);
    for(const side of [-1,1]){
      strut([side*.14,.49,.94],[side*.21,1.16,.42],.045,metal);
      strut([side*.16,.5,-.88],[side*.31,.71,-.05],.055,metal);
      strut([side*.13,1.04,.28],[side*.43,1.14,.42],.033,metal);
      g.add(box(.07,.05,.39,lamp,side*.28,.81,-.36));
    }
    sphere(.24,.25,.25,white,0,1.41,.15);
    sphere(.225,.135,.13,glass,0,1.44,.3);
    const pilot=sphere(.21,.25,.36,dark,0,1.15,-.06);pilot.rotation.x=-.45;
    for(const side of [-1,1]){
      strut([side*.17,1.28,.03],[side*.34,1.15,.42],.087,dark);
      strut([side*.19,1.03,-.24],[side*.29,.61,.1],.095,dark);
    }
    g.add(box(.30,.05,.08,lamp,0,.93,-1.18));
  }else{
    for(const x of [-.91,.91])for(const z of [-1.22,1.15])tire(x,z,.42,z<0?.44:.34);
    // Aerodynamic body: narrow front nose, sculpted sidepods, cockpit, tapered rear.
    body([[-1.58,.42,.08,.08],[-1.3,.51,.27,.19],[-.95,.58,.36,.32],[-.54,.61,.49,.28],[-.15,.56,.38,.23],[.4,.49,.27,.19],[.85,.44,.18,.14],[1.38,.36,.10,.10],[1.65,.29,.025,.035]]);
    for(const side of [-1,1]){
      body([[-1.25,.41,.05,.04],[-.95,.43,.18,.14],[-.45,.48,.27,.23],[.02,.47,.26,.17],[.42,.39,.13,.09],[.67,.36,.03,.03]],paint,side*.46);
      const inlet=sphere(.16,.11,.06,dark,side*.46,.55,.36);inlet.rotation.y=side*.1;
      for(const z of [-1.18,1.12]){
        strut([side*.28,.37,z-.32],[side*.81,.39,z],.035,dark);
        strut([side*.28,.40,z+.32],[side*.81,.39,z],.035,dark);
      }
      // Front wing curved endplates; rear wing and diffuser strakes.
      g.add(box(.06,.22,.50,dark,side*.96,.30,1.34),box(.065,.36,.59,paint,side*.87,.86,-1.40));
      g.add(box(.035,.12,.53,dark,side*.42,.20,-1.25));
      strut([side*.2,.48,-1.12],[side*.2,.89,-1.4],.035,metal);
    }
    const floor=wing([[-.77,-1.55],[.77,-1.55],[.73,.58],[.24,1.0],[-.24,1.0],[-.73,.58]],dark,.19,.045);
    wing([[-1,1.45],[-.87,1.1],[-.28,1.14],[0,1.27],[.28,1.14],[.87,1.1],[1,1.45],[.89,1.66],[-.89,1.66]],paint,.27,.06);
    wing([[-.89,-1.61],[.89,-1.61],[.82,-1.14],[-.82,-1.14]],dark,.94,.075);
    wing([[-.89,-1.58],[.89,-1.58],[.89,-1.28],[-.89,-1.28]],paint,1.04,.065);
    sphere(.28,.18,.42,dark,0,.69,-.22);sphere(.20,.23,.21,white,0,.94,-.15);
    sphere(.17,.10,.10,glass,0,.97,.005);
    const halo=new THREE.Mesh(new THREE.TorusGeometry(.27,.035,low?5:8,low?14:24,Math.PI*1.65),dark);halo.rotation.set(Math.PI/2,0,-.38);halo.position.set(0,.98,-.19);halo.scale.y=1.27;g.add(halo);
    strut([0,.67,.40],[0,.98,.13],.038,dark);
    body([[-.035,.72,.08,.025],[.43,.65,.055,.025],[.87,.56,.047,.022],[1.28,.45,.038,.023],[1.58,.34,.012,.012]],white);
    g.add(box(.16,.09,.045,lamp,0,.42,-1.62));
  }
  compact(g);
  const contact=new THREE.Mesh(new THREE.PlaneGeometry(bike?1.8:3.25,4.1),new THREE.MeshBasicMaterial({
      map:shadowTexture(),transparent:true,depthWrite:false,opacity:.83,polygonOffset:true,polygonOffsetFactor:-1}));
  contact.rotation.x=-Math.PI/2;contact.position.y=.005;g.add(contact);
  return g;
}
function makeCourse(bike){
  const points=[],steps=bike?12:11;
  for(let i=0;i<steps;i++){
    const a=i/steps*TAU,radius=(bike?70:60)+(bike?12:17)*Math.sin(a*3)+(bike?7:6)*Math.cos(a*5);
    points.push(new THREE.Vector3(Math.cos(a)*radius*1.13,0,Math.sin(a)*radius*.86))
  }
  const curve=new THREE.CatmullRomCurve3(points,true,'catmullrom',.52),length=curve.getLength(),count=256;
  const frames=Array.from({length:count},(_,i)=>{const t=i/count,point=curve.getPointAt(t),forward=curve.getTangentAt(t).normalize();return {point,forward,right:new THREE.Vector3(-forward.z,0,forward.x)}});
  function sample(distance){
    const k=((distance%length+length)%length)/length*count,i=Math.floor(k),t=k-i,a=frames[i],b=frames[(i+1)%count],point=a.point.clone().lerp(b.point,t),forward=a.forward.clone().lerp(b.forward,t).normalize();
    return {point,forward,right:new THREE.Vector3(-forward.z,0,forward.x)}
  }
  return {length,frames,sample}
}
function strip(frames,inner,outer,y,mat){
  const positions=[],indices=[],uv=[];
  for(const f of frames)for(const offset of [inner,outer]){const p=f.point.clone().addScaledVector(f.right,offset);positions.push(p.x,y,p.z);uv.push(p.x/4,p.z/4)}
  for(let i=0;i<frames.length;i++){const a=i*2,b=((i+1)%frames.length)*2;indices.push(a,b,a+1,a+1,b,b+1)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();mat.side=THREE.DoubleSide;return new THREE.Mesh(geo,mat)
}
function meshAt(mesh,frame,x,y=0){mesh.position.copy(frame.point).addScaledVector(frame.right,x);mesh.position.y+=y;mesh.rotation.y=Math.atan2(frame.forward.x,frame.forward.z)}
function instances(scene,geometry,mat,items){
  const out=new THREE.InstancedMesh(geometry,mat,items.length);
  const dummy=new THREE.Object3D();
  items.forEach((t,i)=>{
    if(t.frame)meshAt(dummy,t.frame,t.offset,t.y);
    else{dummy.position.set(...t.position);dummy.rotation.set(0,t.rotation??0,0)}
    dummy.scale.set(...(t.scale??[1,1,1]));dummy.updateMatrix();out.setMatrixAt(i,dummy.matrix);
    if(t.color!==undefined)out.setColorAt(i,new THREE.Color(t.color));
  });
  out.instanceMatrix.needsUpdate=true;out.computeBoundingSphere();scene.add(out);return out;
}
export function createGame(ctx,spec){
  const {scene,camera}=ctx,theme=THEMES[spec.id];if(!theme) throw new Error('Unknown racing mode: '+spec.id);
  const bike=theme.bike,low=ctx.quality==='performance',rng=ctx.rng??Math.random,emit=ctx.emit??(()=>{});
  const terrainMat=(color,map,params={})=>low?new THREE.MeshLambertMaterial({color,map}):new THREE.MeshStandardMaterial({color,map,...params});
  scene.background=new THREE.Color(theme.sky);scene.fog=new THREE.Fog(theme.fog,bike?50:85,bike?200:260);
  const {length,frames,sample}=makeCourse(bike),total=length*theme.laps;
  const grass=surface(bike?'asphalt':'grass');grass.repeat.set(72,72);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(550,550),terrainMat(theme.ground,grass,{roughness:.96}));ground.rotation.x=-Math.PI/2;ground.position.y=-.12;scene.add(ground);
  scene.add(new THREE.HemisphereLight(bike?0x9dbbff:0xfff6dd,bike?0x432b64:0x50623d,bike?1.6:1.45));
  const sun=new THREE.DirectionalLight(bike?0xbad1ff:0xfff0d5,bike?1.8:3.1);sun.position.set(24,35,15);scene.add(sun);
  const road=terrainMat(bike?0x4a5368:0x606365,surface('asphalt'),{roughness:bike?.57:.94,metalness:bike?.12:0}),edge=material(theme.edge,bike?theme.edge:0),stripe=material(theme.stripe,bike?0x287078:0);
  const track=strip(frames,-6,6,0,road);track.name='circuit-surface';
  scene.add(track,strip(frames,-6.4,-5.9,.015,edge),strip(frames,5.9,6.4,.015,edge),strip(frames,-5.45,-5.35,.025,stripe),strip(frames,5.35,5.45,.025,stripe));
  const line=material(bike?0xbbecff:0xf3ece0,bike?0x316172:0);
  if(bike){const marks=[];for(let d=0;d<length;d+=9)marks.push({frame:sample(d),offset:0,y:.03});instances(scene,new THREE.BoxGeometry(.11,.025,3.5),line,marks)}
  if(bike){
    const panes=surface('windows');panes.repeat.set(2,3);
    const towerMats=[0x8fa0bb,0x9fa2b8,0x718ca5,0x987fab].map(c=>new THREE.MeshStandardMaterial({color:c,map:panes,emissive:0x7c9dd4,emissiveMap:panes,emissiveIntensity:.28,roughness:.42,metalness:.3})),bands=[material(0x37cbd6,0x15717c),material(0xdd5597,0x6e2258)];
    for(let i=0;i<34;i++){
      const f=sample(length*i/34),side=i%2?1:-1,offset=side*(13+rng()*14),height=6+rng()*17,width=3+rng()*4;
      const tower=box(width,height,5+rng()*5,towerMats[i%4]);meshAt(tower,f,offset,height/2);scene.add(tower);
      if(i%2===0){const halo=box(width+.07,.18,5,bands[i%2]);halo.position.copy(tower.position);halo.position.y=height*.77;halo.rotation.y=tower.rotation.y;scene.add(halo)}
    }
    for(let i=0;i<12;i++){const frame=sample(length*i/12);for(const side of [-1,1]){const pole=box(.1,4,.12,edge);meshAt(pole,frame,side*7,2);scene.add(pole)}const arch=box(14,.12,.2,edge);meshAt(arch,frame,0,4);scene.add(arch)}
  }else{
    const curb1=material(0xb52928),curb2=material(0xeeece1),rail=new THREE.MeshStandardMaterial({color:0x929da1,roughness:.35,metalness:.72});
    const red=[],white=[],guards=[],posts=[];
    const n=Math.ceil(length/3);
    for(let i=0;i<n;i++)for(const side of [-1,1]){
      const f=sample(length*i/n);(i%2?red:white).push({frame:f,offset:side*6.23,y:.04});
      guards.push({frame:f,offset:side*8,y:.36});if(i%2===0)posts.push({frame:f,offset:side*8.19,y:.29});
    }
    instances(scene,new THREE.BoxGeometry(.64,.105,2.8),curb1,red);
    instances(scene,new THREE.BoxGeometry(.64,.105,2.8),curb2,white);
    instances(scene,new THREE.BoxGeometry(.13,.30,3.1),rail,guards);
    instances(scene,new THREE.BoxGeometry(.19,.64,.19),rail,posts);
    // Dense, naturally irregular, instanced canopy volumes and branching trunks.
    const leaves=terrainMat(0xffffff,null,{roughness:.97});
    const trunkMat=material(0x765844),trunks=[],canopies=[];
    const shades=[0x2f5631,0x3e6a3c,0x467646,0x5f793c,0x37653c];
    for(let i=0;i<68;i++){
      const f=sample(length*i/68),x=(i%2?1:-1)*(13+rng()*17),sz=1.3+rng()*1.8,k=.75+rng()*.55;
      const p=f.point.clone().addScaledVector(f.right,x);
      trunks.push({position:[p.x,sz*.65,p.z],scale:[k,sz*.65,k],rotation:rng()*TAU});
      for(let j=0;j<4;j++){
        const a=j/4*TAU,dx=j===0?0:Math.cos(a)*sz*.56,dz=j===0?0:Math.sin(a)*sz*.56;
        canopies.push({position:[p.x+dx,sz*1.35+(j===0?sz*.32:0),p.z+dz],scale:[sz*.63,sz*.74,sz*.57],rotation:rng()*TAU,color:shades[Math.floor(rng()*shades.length)]});
      }
    }
    instances(scene,new THREE.CylinderGeometry(.11,.20,2,8),trunkMat,trunks);
    instances(scene,new THREE.IcosahedronGeometry(1,ctx.quality==='performance'?0:1),leaves,canopies);
    const stand=material(0x6e767c),roof=material(0xcdd4d4),seat=material(0xffffff),seats=[],columns=[];
    for(let k=0;k<4;k++){
      const f=sample(length*(.016+k*.023));
      for(let h=0;h<4;h++){
        const row=box(1.22,.48+h*.45,8.2,stand);meshAt(row,f,10.0+h*1.1,.24+h*.225);scene.add(row);
        for(let j=0;j<14;j++){
          const p=f.point.clone().addScaledVector(f.right,10+h*1.1).addScaledVector(f.forward,-3.8+j*.58);
          seats.push({position:[p.x,.55+h*.46,p.z],rotation:Math.atan2(f.forward.x,f.forward.z),color:(j+h)%4===0?0xb63536:(j+h)%3?0xd7d8da:0x345b7a});
        }
      }
      const canopy=box(6,.19,8.6,roof);meshAt(canopy,f,11.4,4.45);scene.add(canopy);
      for(const z of [-3.9,3.9]){
        const p=f.point.clone().addScaledVector(f.right,13.9).addScaledVector(f.forward,z);
        columns.push({position:[p.x,2.25,p.z],rotation:0});
      }
    }
    instances(scene,new THREE.BoxGeometry(.42,.17,.47),seat,seats);
    instances(scene,new THREE.BoxGeometry(.16,4.5,.16),rail,columns);
  }
  const finish=sample(0),white=material(0xffffff),black=material(0x222333);
  for(let i=0;i<12;i++)for(let j=0;j<2;j++){const tile=box(.98,.02,.55,(i+j)%2?white:black);meshAt(tile,finish,-5.5+i,.04);tile.position.addScaledVector(finish.forward,(j-.5)*.55);scene.add(tile)}
  const player=vehicle(theme.car,bike,bike,low);player.name='player';scene.add(player);
  const opponents=theme.rivals.map((color,i)=>{const car=vehicle(color,bike,bike,low);scene.add(car);return {car,d:10+i*7,lane:(i-1)*2.7,speed:0,slowed:0,base:(bike?34:32)+i*1.8}})
  const pulse=new THREE.Mesh(new THREE.SphereGeometry(.38,10,8),material(0xa7ffff,0x50eafa));pulse.visible=false;scene.add(pulse);
  let d=0,speed=0,lane=-.4,energy=100,boostCharge=100,cooldown=0,pulseDistance=0,pulseLane=0,activePulse=false,age=0,status='playing',hits=0,notice='',noticeTime=0,score=0;
  function noticeFor(message){notice=message;noticeTime=1.8}
  function snapshot(){
    const rank=1+opponents.filter(o=>o.d>d+1).length,progress=clamp(d/total,0,1),lap=Math.min(theme.laps,Math.floor(d/length)+1);
    score=Math.floor(progress*900)+hits*125+(status==='won'?300:0);
    return {score,progress,status,primary:Math.round(speed*3.6)+' KM/H',secondary:bike?'ENERGY '+Math.round(energy)+'% · P'+rank+' · LAP '+lap+'/'+theme.laps:'P'+rank+' / 4 · BOOST '+Math.round(boostCharge)+'%',message:status==='won'?'Finish! P'+rank:status==='lost'?'Race complete — P'+rank:noticeTime>0?notice:bike?'Overtake rivals. Fire pulse to slow them.':'Find a clean line. Brake into curves; boost on exit.'}
  }
  function step(dt,input){
    dt=clamp(dt,0,.1);
    if(status==='playing'&&dt>0){
      age+=dt;noticeTime-=dt;cooldown=Math.max(0,cooldown-dt);
      const boosting=input.boost&&!input.brake&&input.y>0&&(bike?energy:boostCharge)>1;
      const drag=input.brake?29:input.y<-.1?20:input.y>.1?0:9;
      speed=clamp(speed+((input.y>.1?14:0)-drag)*(dt),0,theme.top+(boosting?10:0));
      if(boosting){if(bike)energy=Math.max(0,energy-dt*19);else boostCharge=Math.max(0,boostCharge-dt*22)}
      else {if(bike)energy=Math.min(100,energy+dt*6);else boostCharge=Math.min(100,boostCharge+dt*8)}
      const lateral=(bike?9.5:8.2)*(0.32+.68*clamp(speed/18,0,1));
      if(speed>.2)lane=clamp(lane+clamp(input.x,-1,1)*dt*lateral,-5.2,5.2);
      if(Math.abs(lane)>4.94&&speed>8){speed-=dt*(bike?10:17);noticeFor('Stay on the circuit')}
      d=Math.min(total,d+speed*dt);
      for(const [i,o] of opponents.entries()){
        o.slowed=Math.max(0,o.slowed-dt);
        o.speed=Math.min(o.base*(o.slowed>0?.52:1),o.speed+dt*10);
        o.d=Math.min(total+8,o.d+o.speed*dt);
        o.lane=clamp((i-1)*2.7+Math.sin(age*.65+i*1.8)*.75,-4.9,4.9);
        if(Math.abs(o.d-d)<2.6&&Math.abs(o.lane-lane)<(bike?.75:1.18)&&speed>o.speed){speed=Math.max(0,speed-5);lane=clamp(lane+(lane>=o.lane?.45:-.45),-5.2,5.2);emit('hit');noticeFor('Contact — find a clear line')}
      }
      if(bike&&input.action&&cooldown===0&&energy>=12){energy-=12;cooldown=.72;activePulse=true;pulseDistance=d+2;pulseLane=lane;emit('action');noticeFor('Pulse launched')}
      if(activePulse){
        pulseDistance+=dt*75;
        for(const o of opponents)if(activePulse&&Math.abs(o.d-pulseDistance)<3&&Math.abs(o.lane-pulseLane)<1.75){o.slowed=3;activePulse=false;hits++;noticeFor('Rival disabled +125');emit('hit')}
        if(pulseDistance-d>70)activePulse=false;
      }
      if(d>=total){status=opponents.filter(o=>o.d>=total).length<3?'won':'lost';emit(status)}
    }
    const f=sample(d);meshAt(player,f,lane,.04);player.rotation.z=(input.x||0)*(bike?.35:.04);
    for(const o of opponents)meshAt(o.car,sample(o.d),o.lane,.04);
    pulse.visible=activePulse;if(activePulse)meshAt(pulse,sample(pulseDistance),pulseLane,.75);
    const follow=f.point.clone().addScaledVector(f.right,lane*.55).addScaledVector(f.forward,bike?-7.8:-9.5);follow.y=bike?3.6:4.1;
    camera.position.copy(follow);const target=f.point.clone().addScaledVector(f.forward,11).addScaledVector(f.right,lane*.28);target.y=.95;camera.lookAt(target);
    return snapshot()
  }
  return {step};
}
