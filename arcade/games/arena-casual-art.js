import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// All surfaces are generated in-engine (no external artwork, image I/O or licensing dependencies).
const clamp8=n=>Math.max(0,Math.min(255,Math.round(n)));
function hash(x,y){let n=Math.imul(x+718,374761393)+Math.imul(y+297,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
function sample(w,h,fn,srgb=true,rx=1,ry=1){
 const bytes=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,[r,g,b,a=255]=fn(x,y,x/w,y/h);bytes[i]=clamp8(r);bytes[i+1]=clamp8(g);bytes[i+2]=clamp8(b);bytes[i+3]=clamp8(a);}
 const t=new THREE.DataTexture(bytes,w,h);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;
 t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.needsUpdate=true;return t;
}
// Interpolated periodic value noise keeps tiles seamless without periodic sine-wave patterns.
function periodicNoise(u,v,n){
 const x=u*n,y=v*n,ix=Math.floor(x),iy=Math.floor(y);
 const a=x-ix,b=y-iy,fx=a*a*(3-2*a),fy=b*b*(3-2*b);
 const q=(i,j)=>hash((i+n)%n,(j+n)%n);
 return THREE.MathUtils.lerp(THREE.MathUtils.lerp(q(ix,iy),q(ix+1,iy),fx),THREE.MathUtils.lerp(q(ix,iy+1),q(ix+1,iy+1),fx),fy);
}
export function aggregateSurface(color,{repeat=12,roughness=.88,metalness=0,bump=.035}={}){
 const grain=(x,y,u,v)=>(periodicNoise(u,v,9)-.5)*37+(periodicNoise(u,v,25)-.5)*18+(periodicNoise(u,v,58)-.5)*13+(hash(x,y)-.5)*26;
 const map=sample(128,128,(x,y,u,v)=>{const a=206+grain(x,y,u,v);const chip=hash(x*4,y*3)>.977?-38:0;return [a+chip,a+chip*.8,a-4+chip]},true,repeat,repeat);
 const height=sample(128,128,(x,y,u,v)=>{const a=128+grain(x,y,u,v)*2;return [a,a,a]},false,repeat,repeat);
 return new THREE.MeshStandardMaterial({color,map,bumpMap:height,bumpScale:bump,roughness,metalness});
}
export function mapleSurface(){
 const grain=(x,y,u,v)=>{
  const col=Math.min(38,Math.floor(u*39)),inside=u*39-col,base=hash(col,18)*21;
  const wavy=Math.sin((inside*14+Math.sin(v*30+col)*.17)*Math.PI)*3.5;
  const joint=((v+hash(col,1)*.35)%0.34)<(.0022)?12:0;
  return {value:base+wavy+(hash(x,Math.floor(y/8))-.5)*7-joint,seam:inside<.025||inside>.98};
 };
 const map=sample(512,512,(x,y,u,v)=>{const q=grain(x,y,u,v),a=q.seam?-14:q.value;return [198+a,148+a*.92,91+a*.69]},true);
 const bump=sample(512,512,(x,y,u,v)=>{const q=grain(x,y,u,v),a=q.seam?118:151+q.value*.45;return [a,a,a]},false);
 return new THREE.MeshStandardMaterial({color:0xffffff,map,bumpMap:bump,bumpScale:.007,roughness:.31,metalness:.03});
}
export function marbleBall(){
 const map=sample(256,128,(x,y,u,v)=>{
   const s=Math.sin((u*4+v*3+Math.sin(v*13)*.24+Math.sin(u*38+v*14)*.038)*Math.PI*2);
   const line=Math.pow(.5+.5*Math.sin((s*.5+u*4+v)*Math.PI*4),12);
   return [12+24*line+12*(s+1),36+60*line+9*s,74+103*line+22*s];
 });
 return new THREE.MeshPhysicalMaterial({color:0xffffff,map,roughness:.24,metalness:.14,clearcoat:.65,clearcoatRoughness:.2});
}
export function contactShadow(parent,w,d,opacity=.45){
 const data=sample(64,64,(x,y,u,v)=>{const r=((u-.5)*2)**2+((v-.5)*2)**2;return [11,10,8,Math.pow(Math.max(0,1-r),1.9)*255]},true);
 const s=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({map:data,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
 s.name='contact-shadow';s.rotation.x=-Math.PI/2;parent.add(s);return s;
}
// Bake fixed pieces once per material. Use for vehicle details and static scenery,
// not pivots or any child with independent animation.
export function bakeParts(parent,name){
 const map=new Map();
 for(const o of [...parent.children]){
  if(!o.isMesh || Array.isArray(o.material)||o.material.transparent||o.name)continue;
  o.updateMatrix();const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
  g.applyMatrix4(o.matrix);if(!map.has(o.material))map.set(o.material,[]);map.get(o.material).push(g);
  parent.remove(o);o.geometry.dispose();
 }
 for(const [mat,geos] of map){const g=mergeGeometries(geos);for(const temp of geos)temp.dispose();
  if(g){const o=new THREE.Mesh(g,mat);o.name=name;parent.add(o);}
 }
}
