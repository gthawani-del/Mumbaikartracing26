// Original, deterministic low-cost geometry and texture helpers for the race/air families.
// No browser APIs, network requests, source-image dependencies or paid assets.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const fract=x=>x-Math.floor(x);
const hash=(x,y,seed)=>fract(Math.sin(x*127.1+y*311.7+seed*74.7)*43758.5453);
function noise(x,y,seed){
 const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
 const a=hash(ix,iy,seed),b=hash(ix+1,iy,seed),c=hash(ix,iy+1,seed),d=hash(ix+1,iy+1,seed);
 return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
}
function texture(size,pixel){
 const data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const i=(y*size+x)*4,p=pixel(x,y);for(let j=0;j<4;j++)data[i+j]=p[j]??255;
 }
 const t=new THREE.DataTexture(data,size,size);t.colorSpace=THREE.SRGBColorSpace;
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
export function surface(kind){
 return texture(128,(x,y)=>{
   const n=hash(x,y,41),coarse=noise(x/9,y/9,7),fine=noise(x/2,y/2,12);
   if(kind==='asphalt'){
     const aggregate=n>.97?37:n<.06?-42:(n-.5)*42;
     const v=191+(coarse-.5)*36+(fine-.5)*11+aggregate;
     return [v,v,v*.99,255];
   }
   if(kind==='grass'){
     const v=136+coarse*48+fine*37+n*18;
     return [v*.88,v,v*.71,255];
   }
   if(kind==='stone'){
     const v=137+coarse*44+fine*24+n*23;
     return [v*1.11,v*1.05,v*.94,255];
   }
   // Windows, mullions, reflective panes, scattered occupied offices.
   const xx=x%16,yy=y%16,frame=xx<3||yy<5;
   const lit=hash(Math.floor(x/16),Math.floor(y/16),9)>.48;
   return frame?[19,27,40,255]:lit?[158+35*coarse,187+20*n,180+26*coarse,255]:[32,47,64,255];
 });
}
export function shadowTexture(){
 return texture(64,(x,y)=>{
   const r=Math.sqrt(((x-31.5)/31.5)**2+((y-31.5)/31.5)**2);
   return [0,0,0,Math.round(165*Math.max(0,1-r*r)**2)];
 });
}
// Elliptical longitudinal loft: z, centerY, half width, half height. Rings ascending in z.
export function loft(sections,segments=20){
 const vertices=[],uv=[],indices=[];
 for(let i=0;i<sections.length;i++){
   const [z,y,w,h]=sections[i];
   for(let j=0;j<=segments;j++){
     const a=j/segments*Math.PI*2;vertices.push(w*Math.cos(a),y+h*Math.sin(a),z);
     uv.push(j/segments,i/(sections.length-1));
   }
 }
 for(let i=0;i<sections.length-1;i++)for(let j=0;j<segments;j++){
   const a=i*(segments+1)+j,b=a+segments+1;indices.push(a,a+1,b,b,a+1,b+1);
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
 return geo;
}
// Shape footprint in x/z coordinates. Extruded thickness and small beveled edge.
export function planform(points,thickness=.08,bevel=.015){
 const shape=new THREE.Shape();
 for(const [i,[x,z]] of points.entries())i?shape.lineTo(x,z):shape.moveTo(x,z);
 shape.closePath();
 const g=new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,steps:1,curveSegments:1});
 g.rotateX(Math.PI/2);g.translate(0,thickness/2,0);return g;
}
// Merge same-material static parts on a single object. Draw calls scale with materials,
// not each wheel strut, jet panel, etc.; original transforms remain baked into geometry.
export function compact(group) {
 group.updateMatrixWorld(true);
 const inv=new THREE.Matrix4().copy(group.matrixWorld).invert(),sets=new Map();
 group.traverse(o=>{
   if(!o.isMesh||Array.isArray(o.material))return;
   const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
   g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld));
   const a=sets.get(o.material)??[];a.push(g);sets.set(o.material,a);
 });
 const old=new Set();group.traverse(o=>{if(o.isMesh)old.add(o.geometry)});
 group.clear();
 for(const [material,parts] of sets){
   // Remove optional attributes not shared by each primitive (none needed by this art).
   for(const g of parts)for(const key of Object.keys(g.attributes))if(!['position','normal','uv'].includes(key))g.deleteAttribute(key);
   const merged=mergeGeometries(parts,false);
   if(!merged)throw new Error('Static art mesh merge failed');
   group.add(new THREE.Mesh(merged,material));
   for(const g of parts)g.dispose();
 }
 for(const g of old)g.dispose();
 return group;
}
