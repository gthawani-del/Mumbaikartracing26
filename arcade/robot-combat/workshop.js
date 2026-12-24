import * as THREE from 'three';
const mat=(color,metalness=.48,roughness=.57,emissive=0)=>new THREE.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity:emissive?.5:0});
const make=(parent,g,m,x,y,z)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o};
const box=(p,m,x,y,z,w,h,d)=>make(p,new THREE.BoxGeometry(w,h,d),m,x,y,z);
export function buildWorkshop(scene,config){
 scene.background=new THREE.Color(0x0b1721);scene.fog=new THREE.FogExp2(0x102631,.016);
 scene.add(new THREE.HemisphereLight(0x9dc6df,0x261b19,1.45));
 const sun=new THREE.DirectionalLight(0xffc38e,2.3);sun.position.set(-12,25,8);scene.add(sun);
 const floor=mat(0x203642,.76,.48),steel=mat(0x304654),dark=mat(0x152631),red=mat(0x993b43),gold=mat(0xdaa457),snow=mat(0xc1e2e9,.15,.84),light=mat(0x9eefff,.2,.3,0x4cbcd3);
 const h=config.halfSize;
 box(scene,floor,0,-.14,0,h*2+.7,.3,h*2+.7);
 for(let i=-h+2;i<h;i+=4){
  box(scene,dark,i,.008,0,.06,.015,h*2);
  box(scene,dark,0,.01,i,h*2,.015,.06);
 }
 for(const side of [-1,1]){
  box(scene,steel,side*h,2.6,0,.6,5.2,h*2+.8);
  box(scene,steel,0,2.6,side*h,h*2+.8,5.2,.6);
  box(scene,gold,side*(h-.1),.11,0,.12,.12,h*2);
  box(scene,gold,0,.11,side*(h-.1),h*2,.12,.12);
 }
 for(const o of config.obstacles){
  const crates=new THREE.Group();crates.position.set(o.x,0,o.z);scene.add(crates);
  box(crates,dark,0,.7,0,2.7,1.4,2.7);
  box(crates,red,0,1.45,0,2.82,.19,2.82);
  box(crates,steel,0,.77,-1.40,2.77,1.22,.09);
  for(const x of [-1.18,1.18])box(crates,gold,x,.75,-1.48,.11,1.2,.08);
  box(crates,snow,0,1.56,0,2.1,.06,1.9);
 }
 // Long shelving, overhead pipes and holiday workshop machinery outside combat lanes.
 for(const x of [-18,18]){
  for(const z of [-15,0,15]){
   box(scene,dark,x,2.1,z,2.1,4.2,4.9);
   for(let y=.65;y<4;y+=1.05){
    box(scene,steel,x,y,z,2.4,.12,4.8);
    box(scene,red,x,y+.28,z-.9,.75,.46,.85);
    box(scene,gold,x+.5,y+.28,z+.95,.54,.46,.65);
   }
  }
 }
 for(const z of [-16,0,16]){
  box(scene,steel,0,5.1,z,h*2,.23,.22);
  for(const x of [-15,0,15]){
   const fixture=box(scene,light,x,4.94,z,2.4,.08,.5);fixture.material=light;
  }
 }
 // A distinct workshop focal point beyond the arena, readable from third-person view.
 box(scene,red,0,3,-21,11,5,1.2);
 box(scene,dark,0,2.1,-21.75,4.8,2.1,.15);
 for(const x of [-4.2,4.2])box(scene,gold,x,3.7,-21.75,.28,2.9,.16);
 // Sparse snow drifts, outside navigation obstacles.
 for(const x of [-20,20])for(const z of [-20,20]){
  const drift=make(scene,new THREE.SphereGeometry(1,12,8),snow,x,.10,z);drift.scale.set(1.75,.22,1.35);
 }
}
