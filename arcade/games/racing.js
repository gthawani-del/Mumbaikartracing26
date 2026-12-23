import * as THREE from 'three';
const TAU=Math.PI*2, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const THEMES={
  'neon-bike': {bike:true,sky:0x070d22,fog:0x10162d,ground:0x101c2c,road:0x172137,edge:0x2cecf4,stripe:0x8ee8ff,car:0xff4d78,rivals:[0x4de1ff,0xffbc56,0x9d7bff],top:44,laps:2},
  formula: {bike:false,sky:0x88b5cc,fog:0x9ebac7,ground:0x425b38,road:0x353c42,edge:0xe5e9e9,stripe:0xedddbe,car:0xff6948,rivals:[0x55b9ed,0xf0bd37,0x82d38a],top:43,laps:1}
};
const material=(color,emissive=0)=>new THREE.MeshStandardMaterial({color,roughness:.66,metalness:.18,emissive,emissiveIntensity:emissive?1.4:0});
function box(w,h,d,mat,x=0,y=0,z=0){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);return mesh}
function cylinder(r,h,mat,segments=10){return new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,segments),mat)}
function vehicle(color,bike,glow=false){
  const g=new THREE.Group(), paint=material(color,glow?color:0), dark=material(0x151a20), metal=material(0x8993a4), lamp=material(glow?0xafffff:0xfff3ce,glow?0x60efff:0);
  if(bike){
    for(const z of [-.88,.94]) {
      const tire=cylinder(.46,.24,dark,16);tire.rotation.z=Math.PI/2;tire.position.set(0,.47,z);g.add(tire);
      const hub=cylinder(.31,.265,paint,12);hub.rotation.z=Math.PI/2;hub.position.copy(tire.position);g.add(hub);
    }
    g.add(box(.65,.42,1.55,paint,0,.75,-.02),box(.38,.45,.75,dark,0,1,-.25),box(.62,.37,.47,paint,0,.88,.73),box(.48,.1,.17,lamp,0,1,.97),box(.78,.09,.12,metal,0,1.12,.42));
    const helmet=new THREE.Mesh(new THREE.SphereGeometry(.24,10,8),material(0xe6edf5));helmet.position.set(0,1.39,.12);g.add(helmet);
    const pilot=box(.38,.4,.47,dark,0,1.14,-.07);pilot.rotation.x=-.5;g.add(pilot);
  }else{
    for(const x of [-.91,.91])for(const z of [-1.22,1.15]){
      const tire=cylinder(.42,.37,dark,12);tire.rotation.z=Math.PI/2;tire.position.set(x,.43,z);g.add(tire);
      const hub=cylinder(.18,.39,metal,10);hub.rotation.z=Math.PI/2;hub.position.copy(tire.position);g.add(hub);
    }
    g.add(box(.62,.26,2.7,paint,0,.42,.2),box(1.15,.42,1.62,paint,0,.53,-.25),box(1.9,.16,.46,paint,0,.31,1.55),box(1.7,.14,.57,paint,0,.95,-1.52),box(.19,.6,.28,dark,0,.67,-1.47),box(.57,.27,.66,dark,0,.76,-.2),box(.65,.53,.38,paint,0,.87,-.6),box(.12,.06,2.7,lamp,0,.66,.1));
    const helmet=new THREE.Mesh(new THREE.SphereGeometry(.23,12,8),material(0xf2f4f0));helmet.position.set(0,.99,-.12);g.add(helmet);
  }
  return g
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
  const positions=[],indices=[];
  for(const f of frames)for(const offset of [inner,outer]){const p=f.point.clone().addScaledVector(f.right,offset);positions.push(p.x,y,p.z)}
  for(let i=0;i<frames.length;i++){const a=i*2,b=((i+1)%frames.length)*2;indices.push(a,b,a+1,a+1,b,b+1)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();mat.side=THREE.DoubleSide;return new THREE.Mesh(geo,mat)
}
function meshAt(mesh,frame,x,y=0){mesh.position.copy(frame.point).addScaledVector(frame.right,x);mesh.position.y+=y;mesh.rotation.y=Math.atan2(frame.forward.x,frame.forward.z)}
export function createGame(ctx,spec){
  const {scene,camera}=ctx,theme=THEMES[spec.id];if(!theme) throw new Error('Unknown racing mode: '+spec.id);
  const bike=theme.bike,rng=ctx.rng??Math.random,emit=ctx.emit??(()=>{});
  scene.background=new THREE.Color(theme.sky);scene.fog=new THREE.Fog(theme.fog,bike?50:85,bike?200:260);
  const {length,frames,sample}=makeCourse(bike),total=length*theme.laps;
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(550,550),material(theme.ground));ground.rotation.x=-Math.PI/2;ground.position.y=-.12;scene.add(ground);
  scene.add(new THREE.HemisphereLight(bike?0x9dbbff:0xfff6dd,bike?0x432b64:0x50623d,bike?2.5:2.3));
  const sun=new THREE.DirectionalLight(bike?0xbad1ff:0xfff0d5,bike?1.5:2.9);sun.position.set(24,35,15);scene.add(sun);
  const road=material(theme.road),edge=material(theme.edge,bike?theme.edge:0),stripe=material(theme.stripe,bike?0x287078:0);
  scene.add(strip(frames,-6,6,0,road),strip(frames,-6.4,-5.9,.015,edge),strip(frames,5.9,6.4,.015,edge),strip(frames,-5.45,-5.35,.025,stripe),strip(frames,5.35,5.45,.025,stripe));
  const line=material(bike?0xbbecff:0xf3ece0,bike?0x316172:0);
  for(let d=0;d<length;d+=9){const mark=box(.11,.025,3.5,line);meshAt(mark,sample(d),0,.03);scene.add(mark)}
  if(bike){
    const towerMats=[0x152443,0x202b51,0x162941,0x35315d].map(c=>material(c)),bands=[material(0x37cbd6,0x15717c),material(0xdd5597,0x6e2258)];
    for(let i=0;i<34;i++){
      const f=sample(length*i/34),side=i%2?1:-1,offset=side*(13+rng()*14),height=6+rng()*17,width=3+rng()*4;
      const tower=box(width,height,5+rng()*5,towerMats[i%4]);meshAt(tower,f,offset,height/2);scene.add(tower);
      if(i%2===0){const halo=box(width+.07,.18,5,bands[i%2]);halo.position.copy(tower.position);halo.position.y=height*.77;halo.rotation.y=tower.rotation.y;scene.add(halo)}
    }
    for(let i=0;i<12;i++){const frame=sample(length*i/12);for(const side of [-1,1]){const pole=box(.1,4,.12,edge);meshAt(pole,frame,side*7,2);scene.add(pole)}const arch=box(14,.12,.2,edge);meshAt(arch,frame,0,4);scene.add(arch)}
  }else{
    const curb1=material(0xbd493d),curb2=material(0xf7f6ec),rail=material(0x929ca1),treeMat=material(0x315b37),trunkMat=material(0x725b42);
    for(let i=0;i<88;i++){
      const f=sample(length*i/88),side=i%2?1:-1,curb=box(.5,.11,4.5,i%2?curb1:curb2);meshAt(curb,f,side*6.1,.04);scene.add(curb);
      if(i%4===0){const guard=box(.24,.55,5,rail);meshAt(guard,f,side*7,.3);scene.add(guard)}
    }
    for(let i=0;i<28;i++){
      const f=sample(length*i/28),x=(i%2?1:-1)*(15+rng()*14),trunk=cylinder(.22,2,trunkMat),top=new THREE.Mesh(new THREE.ConeGeometry(2,4,7),treeMat);meshAt(trunk,f,x,1);meshAt(top,f,x,3.5);scene.add(trunk,top)
    }
    const stand=material(0x7a8c93),roof=material(0xe9e1cf);
    for(let k=0;k<3;k++){const f=sample(length*(.03+k*.038));for(let h=0;h<3;h++){const bleacher=box(2,1+h*.5,8,stand);meshAt(bleacher,f,9+h*1.65,.5+h*.25);scene.add(bleacher)}const canopy=box(6,.2,8.5,roof);meshAt(canopy,f,11,4.3);scene.add(canopy)}
  }
  const finish=sample(0),white=material(0xffffff),black=material(0x222333);
  for(let i=0;i<12;i++)for(let j=0;j<2;j++){const tile=box(.98,.02,.55,(i+j)%2?white:black);meshAt(tile,finish,-5.5+i,.04);tile.position.addScaledVector(finish.forward,(j-.5)*.55);scene.add(tile)}
  const player=vehicle(theme.car,bike,bike);scene.add(player);
  const opponents=theme.rivals.map((color,i)=>{const car=vehicle(color,bike,bike);scene.add(car);return {car,d:10+i*7,lane:(i-1)*2.7,speed:0,slowed:0,base:(bike?34:32)+i*1.8}})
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
    const follow=f.point.clone().addScaledVector(f.right,lane*.55).addScaledVector(f.forward,bike?-9:-11);follow.y=bike?4.4:5.2;
    camera.position.copy(follow);const target=f.point.clone().addScaledVector(f.forward,11).addScaledVector(f.right,lane*.28);target.y=.8;camera.lookAt(target);
    return snapshot()
  }
  return {step};
}
