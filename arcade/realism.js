import * as THREE from 'three';

// All color maps are original, deterministic and generated locally.
// A small environment map supplies reflected sky and ground illumination,
// without network downloads or costly per-frame reflection passes.
export function createSky({day=true,indoor=false,underwater=false,storm=false}={}){
 const w=256,h=128,data=new Uint8Array(w*h*4);
 const lerp=(a,b,t)=>a+(b-a)*t;
 const bound=v=>Math.round(Math.max(0,Math.min(255,v)));
 for(let y=0;y<h;y++){
  const lat=(.5-(y+.5)/h)*Math.PI,alt=Math.sin(lat);
  for(let x=0;x<w;x++){
   const lon=(x+.5)/w*Math.PI*2,idx=(y*w+x)*4;
   const horizon=Math.exp(-Math.abs(alt)*6),up=Math.max(0,alt);
   const cloud=Math.max(0,Math.sin(lon*3+Math.sin(lat*9)*1.8)+.5*Math.sin(lon*9+lat*17)+.3*Math.sin(lon*21-lat*29)-.88)*Math.max(0,Math.sin(lat*3))*36;
   const sun=Math.pow(Math.max(0,Math.cos(lat-.36)*Math.cos(lon-1.1)),75);
   let col;
   if(underwater)col=[12+45*up,43+75*up,65+105*up];
   else if(indoor){const panel=Math.pow(Math.max(0,Math.cos(lon*3)),18)*Math.pow(up,2)*130;col=[30+panel+35*up,34+panel+35*up,39+panel+35*up]}
   else if(storm){const shade=18*Math.sin(lon*4+lat*8)+10*Math.sin(lon*11-lat*16)+cloud*.58;col=alt>=0?[lerp(111,198,horizon)+shade,lerp(132,207,horizon)+shade,lerp(149,216,horizon)+shade]:[71+55*horizon,94+44*horizon,105+53*horizon]}
   else if(day)col=alt>=0?[lerp(72,199,horizon)+cloud+sun*105,lerp(136,212,horizon)+cloud+sun*75,lerp(202,230,horizon)+cloud+sun*24]:[lerp(58,174,horizon),lerp(62,184,horizon),lerp(55,190,horizon)];
   else col=[9+23*horizon+sun*25,15+25*horizon+sun*30,32+38*horizon+sun*46];
   data[idx]=bound(col[0]);data[idx+1]=bound(col[1]);data[idx+2]=bound(col[2]);data[idx+3]=255;
  }
 }
 const t=new THREE.DataTexture(data,w,h,THREE.RGBAFormat);t.colorSpace=THREE.SRGBColorSpace;t.mapping=THREE.EquirectangularReflectionMapping;t.flipY=true;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
}
export function renderConfig({touch=false,dpr=1,quality='balanced',software=false}={}){
 const performance=quality==='performance'||(quality!=='balanced'&&software);
 return {pixelRatio:Math.min(Number.isFinite(dpr)?Math.max(.5,dpr):1,performance ? .7:touch?1:1.5),antialias:!touch&&!performance,quality:performance?'performance':'balanced'};
}
export function applyRealism(scene,spec,{quality='balanced'}={}){
 const underwater=spec.id==='submarine',space=spec.id==='space-shooter',night=spec.id==='neon-bike'||space;
 const indoor=['bowling','air-hockey'].includes(spec.id);
 const env=createSky({day:!night,indoor,underwater,storm:spec.id==='speedboat'});
 if(quality!=='performance')scene.environment=env;scene.environmentIntensity=underwater ? .52 : night ? .6 : indoor ? .73:.82;
 if(quality!=='performance')scene.traverse(o=>{if(o.isHemisphereLight)o.intensity*=.72;else if(o.isDirectionalLight)o.intensity*=.88});
 // Use the original fog and authored scenery; only replace generic daytime clear colors.
 if(scene.background?.isColor&&!indoor&&!underwater&&!night){scene.background=env;scene.backgroundIntensity=1;scene.backgroundBlurriness=0}
 return ()=>{if(scene.environment===env)scene.environment=null;if(scene.background===env)scene.background=null;env.dispose()};
}
