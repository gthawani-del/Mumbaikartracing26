import * as THREE from 'three';
// Game-ready geometry prototype; replace meshes with a rigged GLB through the same group contract.
const metal=(color,emissive=0)=>new THREE.MeshStandardMaterial({color,metalness:.68,roughness:.31,emissive,emissiveIntensity:emissive?.9:0});
const matte=color=>new THREE.MeshStandardMaterial({color,metalness:.18,roughness:.78});
const sphere=new THREE.SphereGeometry(1,12,10),cube=new THREE.BoxGeometry(1,1,1),cylinder=new THREE.CylinderGeometry(1,1,1,12);
function part(parent,geometry,material,pos,size,rotation){
 const m=new THREE.Mesh(geometry,material);m.position.set(...pos);m.scale.set(...size);
 if(rotation)m.rotation.set(...rotation);parent.add(m);return m;
}
const box=(p,m,x,y,z,w,h,d)=>part(p,cube,m,[x,y,z],[w,h,d]);
const ball=(p,m,x,y,z,sx,sy=sx,sz=sx)=>part(p,sphere,m,[x,y,z],[sx,sy,sz]);
const tube=(p,m,x,y,z,r,h,rotation)=>part(p,cylinder,m,[x,y,z],[r,h,r],rotation);
export function createMechVisual({santa=false,accent=0xcc404b}={}){
 const root=new THREE.Group();root.name=santa?'player':'rival';
 const shell=metal(accent),trim=metal(0xd9e2e4),joint=metal(0x17242d),rubber=matte(0x263039),gold=metal(0xdba450);
 const glow=new THREE.MeshBasicMaterial({color:santa?0xffaa41:0xff534d});
 const white=matte(0xe7e9e6),skin=matte(0xedb99a),eyes=new THREE.MeshBasicMaterial({color:0x17242a});
 const legs=[],arms=[];
 const upper=new THREE.Group();upper.name='santa-aiming-torso';root.add(upper);
 box(root,joint,0,1.14,0,.9,.38,.6);
 box(upper,shell,0,1.75,.04,1.14,.93,.74);
 box(upper,trim,0,2.13,-.31,.94,.11,.18);
 box(upper,rubber,0,1.26,-.35,.82,.13,.2);
 for(const x of [-1,1]){
  const leg=new THREE.Group();leg.position.set(x*.35,1.11,.03);root.add(leg);legs.push(leg);
  ball(leg,joint,0,-.18,0,.21);
  box(leg,shell,0,-.42,-.03,.42,.63,.43);
  ball(leg,trim,0,-.73,-.01,.19);
  box(leg,joint,0,-.84,0,.25,.33,.28);
  box(leg,shell,0,-.98,-.17,.51,.25,.78);
  box(leg,rubber,0,-1.11,-.17,.56,.10,.79);
  const arm=new THREE.Group();arm.position.set(x*.77,2.05,.02);upper.add(arm);arms.push(arm);
  ball(arm,joint,0,0,0,.22);
  box(arm,shell,x*.08,-.12,0,.54,.44,.57);
  box(arm,joint,x*.10,-.45,-.02,.24,.46,.26);
  ball(arm,trim,x*.10,-.56,-.04,.16);
  box(arm,shell,x*.10,-.76,-.07,.46,.45,.44);
  box(arm,joint,x*.10,-1.02,-.08,.31,.18,.31);
  if(santa){ball(arm,white,x*.10,-.96,-.07,.27,.12,.28);}
 }
 if(santa){
  // Mechanical human Santa: human face remains separate from exoskeleton, not a visor.
  box(upper,joint,0,2.39,.06,.47,.38,.44);
  ball(upper,skin,0,2.51,-.22,.37,.41,.33);
  ball(upper,skin,-.39,2.49,-.18,.10,.15,.12);ball(upper,skin,.39,2.49,-.18,.10,.15,.12);
  for(const x of [-1,1]){
   ball(upper,white,x*.175,2.58,-.49,.105,.06,.045);
   ball(upper,eyes,x*.17,2.56,-.535,.036,.045,.018);
   ball(upper,white,x*.19,2.35,-.52,.23,.105,.12);
  }
  ball(upper,skin,0,2.45,-.54,.13,.13,.12);
  for(let i=0;i<7;i++){
   const x=(i-3)*.108;
   ball(upper,white,x,2.22-Math.abs(x)*.3,-.45+Math.abs(x)*.12,.115,.30-Math.abs(x)*.2,.13);
  }
  tube(upper,shell,0,2.9,-.15,.38,.31,[0,0,-.09]);
  tube(upper,white,0,2.77,-.17,.41,.12);
  ball(upper,white,.29,3.08,-.04,.14);
  // Fur collar and cuffs, shoulder insignia / reactor / cooling exhaust.
  for(const x of [-1,1]){
   ball(upper,white,x*.53,2.14,-.17,.28,.13,.28);
   box(upper,trim,x*.83,2.13,-.21,.56,.14,.36);
  }
  tube(upper,joint,0,1.77,-.41,.3,.10,[Math.PI/2,0,0]);
  tube(upper,gold,0,1.77,-.48,.235,.06,[Math.PI/2,0,0]);
  ball(upper,glow,0,1.77,-.535,.16,.16,.045);
  box(upper,trim,0,1.14,-.35,.34,.16,.13);
  for(const x of [-.37,.37]){
   box(upper,joint,x,1.19,-.36,.21,.21,.16);
   tube(upper,joint,x,1.87,.51,.20,.63,[Math.PI/2,0,0]);
   ball(upper,glow,x,1.87,.81,.13,.13,.03);
  }
 }else{
  box(upper,joint,0,2.42,-.04,.66,.46,.45);
  box(upper,glow,0,2.47,-.302,.50,.13,.07);
  box(upper,trim,0,1.74,-.37,.55,.15,.08);
 }
 // Mechanical Gatling mounted to right arm; muzzle socket is exposed.
 const weapon=new THREE.Group();arms[1].add(weapon);weapon.position.set(.1,-.78,-.47);
 box(weapon,joint,0,0,-.23,.42,.34,.72);
 tube(weapon,shell,0,.01,-.48,.2,.37,[Math.PI/2,0,0]);
 for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const barrel=tube(weapon,trim,Math.cos(a)*.105,Math.sin(a)*.105,-.85,.045,.70,[Math.PI/2,0,0]);barrel.userData.barrel=true;}
 tube(weapon,gold,0,0,-1.06,.17,.08,[Math.PI/2,0,0]);
 const muzzle=new THREE.Object3D();muzzle.position.set(0,0,-1.25);weapon.add(muzzle);
 const flash=ball(weapon,glow,0,0,-1.28,.20,.20,.28);flash.visible=false;
 return {
  group:root,upper,muzzle,flash,
  setFacing(travelHeading,aimHeading){
   root.rotation.y=travelHeading;
   // Preserve the original position of every arm, leg and weapon.
   upper.rotation.y=Math.atan2(Math.sin(aimHeading-travelHeading),Math.cos(aimHeading-travelHeading));
  },
  animate(time,locomotion=0,firing=false,hit=false){
   const s=Math.sin(time*10)*Math.min(1,locomotion/6);
   legs[0].rotation.x=s*.38;legs[1].rotation.x=-s*.38;
   arms[0].rotation.x=-s*.22;arms[1].rotation.x=-.24+(firing?Math.sin(time*42)*.055:0);
   upper.rotation.z=hit?.03:0;
   flash.visible=firing;
  }
 };
}
