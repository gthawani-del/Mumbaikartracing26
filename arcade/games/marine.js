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
// Tileable noise gradients, baked once and sampled at different scales.
function oceanNoise(){
 const n=128, heights=new Float32Array(n*n),data=new Uint8Array(n*n*4);
 function hash(x,y,k){let h=Math.imul(x+11,374761393)^Math.imul(y+23,668265263)^Math.imul(k,1274126177);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
 function layer(x,y,k){
  const u=x*k/n,v=y*k/n,ix=Math.floor(u),iy=Math.floor(v);
  let fx=u-ix,fy=v-iy;fx*=fx*(3-2*fx);fy*=fy*(3-2*fy);
  return mix(mix(hash(ix%k,iy%k,k),hash((ix+1)%k,iy%k,k),fx),mix(hash(ix%k,(iy+1)%k,k),hash((ix+1)%k,(iy+1)%k,k),fx),fy);
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)heights[y*n+x]=layer(x,y,8)*.56+layer(x,y,16)*.27+layer(x,y,32)*.13+layer(x,y,64)*.04;
 const at=(x,y)=>heights[((y+n)%n)*n+(x+n)%n];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4,dx=(at(x+1,y)-at(x-1,y))*5,dy=(at(x,y+1)-at(x,y-1))*5;
  data[i]=Math.round(clamp(.5+dx,0,1)*255);data[i+1]=Math.round(clamp(.5+dy,0,1)*255);data[i+2]=Math.round(clamp(at(x,y),0,1)*255);data[i+3]=255;
 }
 const texture=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearFilter;texture.needsUpdate=true;return texture;
}
// Analytic ocean, independent of postprocessing or texture fetches.
// The displacement uses the existing gameplay swell. Extra micro-wave normals,
// Fresnel and rough-sky reflection add optical detail without changing buoyancy.
function water(scene,storm=false,quality='balanced'){
 const geo=new THREE.PlaneGeometry(250,320,quality==='performance'?56:80,quality==='performance'?72:104);geo.rotateX(-Math.PI/2);
 const mat=new THREE.ShaderMaterial({uniforms:{t:{value:0},storm:{value:storm?1:0},uCraft:{value:new THREE.Vector2(0,0)},uWake:{value:.25},uTurn:{value:0},uNoise:{value:oceanNoise()}},vertexShader:`
 uniform float t; varying vec3 vPosition; varying vec3 vNormal; varying float vHeight;
 void main(){
  vec3 v=position;
  float a=v.z*.22+t*1.7+v.x*.12,b=v.x*.31-v.z*.12+t;
  vHeight=sin(a)*.55+cos(b)*.24; v.y+=vHeight;
  float dx=.066*cos(a)-.0744*sin(b), dz=.121*cos(a)+.0288*sin(b);
  vNormal=normalize(vec3(-dx,1.,-dz));
  vPosition=(modelMatrix*vec4(v,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(vPosition,1.);
 }`,fragmentShader:`
 uniform float t;uniform float storm;uniform vec2 uCraft;uniform float uWake;uniform float uTurn;uniform sampler2D uNoise;
 varying vec3 vPosition;varying vec3 vNormal;varying float vHeight;
 void main(){
  vec2 p=vPosition.xz;
  float d=length(cameraPosition-vPosition);
  float chop=1.-smoothstep(24.,105.,d);
  vec3 broad=texture2D(uNoise,p*vec2(.067,.039)+vec2(t*.026,-t*.033)).rgb;
  vec3 ripple=texture2D(uNoise,vec2(p.x+p.y*.37,p.y)*.186+vec2(-t*.042,t*.041)).rgb;
  vec2 noise=(broad.rg-.5)*.52+(ripple.rg-.5)*.29;
  vec3 n=normalize(vec3(vNormal.x*.7+noise.x*chop,1.,vNormal.z*.75+noise.y*chop));
  vec3 v=normalize(cameraPosition-vPosition);
  vec3 r=reflect(-v,n);
  float fresnel=.024+.976*pow(1.-max(dot(n,v),0.),5.);
  vec3 sun=normalize(vec3(-.47,.52,-.71));
  float elevation=clamp(r.y,0.,1.);
  float cloud=.5+.5*sin(r.x*8.1+r.z*4.7+sin(r.z*7.)*1.4);
  float haze=exp(-elevation*2.8);
  vec3 horizon=mix(vec3(.28,.44,.53),vec3(.20,.29,.34),storm);
  vec3 sky=mix(mix(vec3(.09,.25,.43),vec3(.075,.125,.17),storm),horizon,haze);
  sky=mix(sky,mix(vec3(.67,.76,.80),vec3(.23,.30,.35),storm),cloud*.19);
  float gleam=pow(max(dot(sun,r),0.),mix(48.,18.,storm));
  vec3 body=mix(vec3(.009,.079,.105),vec3(.008,.054,.076),storm);
  body+=mix(vec3(.016,.048,.039),vec3(.015,.028,.025),storm)*(vHeight*.6+.5);
  vec3 col=mix(body,sky,clamp(fresnel*.73+.10,0.,1.));
  col+=vec3(.70,.62,.48)*gleam*mix(.65,.13,storm);
  // Whitecaps: lace-like cellular interference restricted to steep crests.
  float crest=smoothstep(.40,.74,vHeight)*(1.-smoothstep(90.,135.,d));
  float lace=clamp((broad.b*.65+ripple.b*.35)*2.,0.,2.);
  float caps=crest*smoothstep(1.15,1.52,lace)*mix(.28,.60,storm);
  // Kelvin-style twin wake and aerated prop wash, all on the displaced surface.
  vec2 q=p-uCraft;
  float yaw=uTurn*.25;
  float trail=q.y;
  float lateral=abs(q.x+trail*yaw);
  float fwd=step(.5,trail)*(1.-smoothstep(7.,29.,trail));
  float ridge=(lateral-(.43+max(0.,trail)*.16))/(.15+max(0.,trail)*.04);
  float propWash=lateral/(.35+max(0.,trail)*.055);
  float line=exp(-ridge*ridge);
  float wash=exp(-propWash*propWash);
  float turbulence=.22+.78*smoothstep(.39,1.55,lace+sin(trail*2.1-t*5.)*.2);
  float foam=max(caps,(line*.92+wash*.46)*fwd*turbulence*uWake);
  col=mix(col,mix(vec3(.65,.8,.8),vec3(.65,.69,.70),storm),clamp(foam,0.,.93));
  col=mix(col,horizon,smoothstep(90.,155.,d)*.96);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
 const ocean=mesh(scene,geo,mat,0,0,-65);ocean.name='procedural-ocean';return mat;
}
function plate(parent,vertices,mat,name){
 const geo=new THREE.BufferGeometry();
 const points=[];for(let i=1;i<vertices.length-1;i++)points.push(...vertices[0],...vertices[i],...vertices[i+1]);
 geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));geo.computeVertexNormals();
 const o=mesh(parent,geo,mat);if(name)o.name=name;return o;
}
function rails(parent,points,radius,mat){
 const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
 return mesh(parent,new THREE.TubeGeometry(path,Math.max(8,points.length*3),radius,6,false),mat);
}
function loft(parent,sections,mat,name){
 const ary=[],indices=[];
 for(const row of sections)for(const point of row)ary.push(...point);
 const width=sections[0].length;
 for(let i=0;i<sections.length-1;i++)for(let j=0;j<width-1;j++){
  const a=i*width+j,b=a+width;
  indices.push(a,b,a+1,a+1,b,b+1);
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(ary,3));
 geo.setIndex(indices);geo.computeVertexNormals();
 const o=mesh(parent,geo,mat);o.name=name;return o;
}
function buildSpeedboat(p){
 const ivory=new THREE.MeshPhysicalMaterial({color:0xf2efe5,metalness:.08,roughness:.22,clearcoat:1,clearcoatRoughness:.12,side:THREE.DoubleSide});
 const navy=material(0x17364e,.33,.25);navy.side=THREE.DoubleSide;
 const racing=material(0xb93731,.28,.27);racing.side=THREE.DoubleSide;
 const charcoal=material(0x171e24,.14,.53);charcoal.side=THREE.DoubleSide;
 const alloy=material(0xbdc9cb,.9,.22);
 const leather=material(0xd8c6a7,.01,.65);
 const glass=new THREE.MeshPhysicalMaterial({color:0x467384,metalness:.65,roughness:.15,clearcoat:1,transparent:true,opacity:.77,side:THREE.DoubleSide});
 // Longitudinal stations, bow to transom, with a pronounced chine and deep V.
 const stations=[[-2.78,.035,.71],[-2.45,.40,.65],[-1.8,.82,.53],[-1.15,1.02,.52],[-.75,1.13,.51],[.35,1.20,.52],[.95,1.17,.50],[1.45,1.12,.48],[2.18,1.03,.43]];
 const body=stations.map(([z,w,y])=>[[-w,y,z],[-w*.91,.09,z],[-w*.60,-.13,z],[0,-.28+(z< -1.9?(-z-1.9)*.5:0),z],[w*.6,-.13,z],[w*.91,.09,z],[w,y,z]]);
 loft(p,body,ivory,'marine-v-hull');
 for(const sign of [-1,1]){
  loft(p,stations.map(([z,w,y])=>[[sign*(w+.008),y-.10,z],[sign*(w*.973+.008),y-.20,z]]),racing,'marine-stripe');
  loft(p,stations.map(([z,w,y])=>[[sign*w*.91,.088,z],[sign*w*.6,-.135,z],[0,-.284+(z< -1.9?(-z-1.9)*.5:0),z]]),navy,'marine-chine');
  rails(p,stations.map(([z,w,y])=>[sign*w,y+.026,z]),.037,alloy);
 }
 const top=stations.map(([z,w,y])=>[[ -w,y,z],[0,y+.045,z],[w,y,z]]);
 const bow=loft(p,top.slice(0,3).concat([[[-1.03,.52,-1.04],[0,.565,-1.04],[1.03,.52,-1.04]]]),ivory,'marine-deck');
 for(const sign of [-1,1])loft(p,stations.slice(2).map(([z,w,y])=>[[sign*w,y,z],[sign*w*.70,y+.015,z]]),ivory,'marine-gunwale');
 plate(p,[[-.73,.20,-1.07],[.73,.20,-1.07],[.74,.2,1.7],[-.74,.2,1.7]],charcoal,'marine-cockpit');
 plate(p,[[-1.03,.43,2.18],[-.67,-.13,2.18],[.67,-.13,2.18],[1.03,.43,2.18]],ivory,'marine-transom');
 // Aft sun pad and swim deck with non-skid strips and number plate.
 box(p,1.84,.17,.66,ivory,0,.555,1.7);
 box(p,1.58,.10,.52,leather,0,.67,1.7);
 box(p,1.69,.085,.51,ivory,0,.22,2.43).name='marine-swim-platform';
 for(let j=0;j<7;j++)box(p,1.54,.022,.032,charcoal,0,.275,2.22+j*.066);
 for(const side of [-1,1]){
  box(p,.67,.13,.60,leather,side*.40,.41,.12);
  const back=box(p,.67,.50,.18,leather,side*.40,.69,.49);back.rotation.x=-.15;
  box(p,.54,.06,.55,charcoal,side*.40,.36,.12);
  rails(p,[[side*.76,.53,.8],[side*.84,.75,1.03],[side*.83,.76,1.43],[side*.77,.57,1.63]],.025,alloy);
  for(let z of [-1.8,1.98]){
   const cleat=box(p,.22,.045,.09,alloy,side*(z<0?.59:.87),z<0?.63:.49,z);cleat.rotation.y=.18*side;
  }
  const tail=mesh(p,new THREE.CylinderGeometry(.11,.11,.17,12),alloy,side*.55,.04,2.18);tail.rotation.x=Math.PI/2;
 }
 plate(p,[[-.87,.54,-1.06],[.87,.54,-1.06],[.65,.97,-.56],[-.65,.97,-.56]],glass,'marine-windscreen');
 for(const side of [-1,1]){
  plate(p,[[side*.87,.54,-1.06],[side*.65,.97,-.56],[side*.88,.63,-.16]],glass);
  rails(p,[[side*.87,.54,-1.06],[side*.65,.97,-.56],[side*.88,.63,-.16]],.024,alloy);
 }
 rails(p,[[-.65,.97,-.56],[0,.995,-.56],[.65,.97,-.56]],.024,alloy);
 box(p,1.46,.22,.25,navy,0,.58,-.63);
 const helm=mesh(p,new THREE.TorusGeometry(.13,.022,6,20),charcoal,.4,.73,-.43);helm.rotation.x=-.46;helm.name='marine-helm';
 box(p,.20,.11,.03,alloy,.4,.69,-.47);
 // Bow rub rail and anchor fitting.
 box(p,.15,.07,.28,alloy,0,.71,-2.49);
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
   const hull=material(color,.12,.25);hull.side=THREE.DoubleSide;
   loft(p,[[-1.7,.02,.39],[-1.27,.39,.39],[-.4,.67,.30],[.3,.67,.30],[1.15,.56,.30],[1.43,.41,.19]].map(([z,w,y])=>[[-w,y,z],[-w*.82,.02,z],[0,-.17,z],[w*.82,.02,z],[w,y,z]]),hull,'marine-ski-hull');
   ellipsoid(p,.49,.3,1.13,0x172e3a,0,.38,.1);
   for(const side of [-1,1]){rails(p,[[side*.4,.22,-1.27],[side*.67,.19,-.4],[side*.66,.19,.3],[side*.54,.17,1.15]],.028,material(0x22282b,.12,.70));box(p,.19,.07,.85,0x2a363b,side*.39,.39,.35);}
   const jet=mesh(p,new THREE.CylinderGeometry(.17,.12,.15,12),material(0x999e9f,.7,.37),0,.06,1.42);jet.rotation.x=Math.PI/2;
   ellipsoid(p,.40,.18,.45,0xffede3,0,.46,-.87);box(p,.51,.09,.08,0x0e1b24,0,.89,-.43);
   box(p,.12,.38,.12,0x354451,0,.68,-.43);rider(p);
 }else if(id==='speedboat'){
   buildSpeedboat(p);
 }else if(id==='submarine'){
   ellipsoid(p,.70,.62,1.75,material(color,.32,.42),0,0,0);ellipsoid(p,.48,.47,.45,material(0x315564,.65,.15),0,0,-1.36);
   const frame=ring(p,.44,0xa48e55,0,0,-1.46);frame.material=material(0x817c66,.8,.35);frame.scale.y=.95;
   for(let j=0;j<4;j++){const hoop=mesh(p,new THREE.TorusGeometry(.61,.018,6,24),material(0x716c50,.5,.43),0,0,-.72+j*.42);hoop.scale.y=.91;}
   for(const side of [-1,1]){
    const head=mesh(p,new THREE.CylinderGeometry(.14,.19,.34,12),material(0x536361,.7,.28),side*.46,-.1,-1.1);head.rotation.x=Math.PI/2;
    rails(p,[[side*.33,.40,-.6],[side*.4,.73,-.32],[side*.4,.73,.7],[side*.33,.4,.94]],.022,material(0xc7cbba,.75,.24));
   }
   const prop=mesh(p,new THREE.CylinderGeometry(.13,.19,.28,12),material(0xa88a46,.8,.34),0,0,1.72);prop.rotation.x=Math.PI/2;
   for(let j=0;j<3;j++){const blade=ellipsoid(p,.29,.055,.11,material(0x827746,.75,.38),0,0,1.86);blade.rotation.z=j*2.094;}
   box(p,.45,.49,.8,color,0,.59,.11);box(p,.14,.62,.14,0xc9e1e5,0,1.12,.11);
   box(p,1.76,.12,.42,0xa99343,0,0,.9);box(p,.16,1.34,.45,0xa99343,0,0,1.24);
   for(const side of [-1,1])ellipsoid(p,.105,.105,.105,0x83e7fe,side*.63,.04,-.50);
 }else {
   ellipsoid(p,.47,.095,1.52,color,0,0,0);ellipsoid(p,.30,.065,1.1,0x253d47,0,.05,0);
   rider(p,true);
 }
 return p;
}
function coastline(scene,x,z,sx,sy,sz,rotation,index,storm){
 // A single indexed mesh: eroded irregular shore and rocky, vegetated ridgeline.
 const vertices=[],colors=[],indices=[],n=34,m=17;
 const sand=new THREE.Color(storm?0x8a8878:0xbcac8b),stone=new THREE.Color(0x565c58),plant=new THREE.Color(storm?0x333f35:0x425d39);
 for(let j=0;j<=m;j++){
  const r=j/m;
  for(let i=0;i<=n;i++){
   const a=i/n*Math.PI*2, coast=1+.11*Math.sin(a*3+index*1.7)+.065*Math.sin(a*7-index);
   const xx=Math.cos(a)*r*coast, zz=Math.sin(a)*r*coast;
   const hill=Math.pow(Math.max(0,1-r*r),1.6)*(1+.15*Math.sin(xx*8+index)*Math.cos(zz*7.1)+.12*Math.sin(xx*4.4+zz*9));
   const yy=-.28+sy*hill;
   vertices.push(xx*sx,yy,zz*sz);
   const col=stone.clone().lerp(plant,Math.max(0,Math.min(1,hill*1.6+Math.sin(a*7+r*10)*.16)));
   if(hill<.17)col.lerp(sand,Math.max(0,1-hill/.17));
   col.multiplyScalar(.85+.15*Math.sin(xx*17+zz*14+index));
   colors.push(col.r,col.g,col.b);
   if(j<m&&i<n){const k=j*(n+1)+i,l=k+n+1;indices.push(k,l,k+1,l,l+1,k+1);}
  }
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
 const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide});
 const island=mesh(scene,geo,mat,x,.1,z);island.rotation.y=rotation;island.name='marine-coastline';
 return island;
}
function palm(scene,x,y,z,index){
 const tree=new THREE.Group();tree.position.set(x,y,z);scene.add(tree);
 const bark=material(0x615746,.02,.96);
 rails(tree,[[0,0,0],[.14,1.2,.03],[.3,2.5,.12],[.48,3.45,.22]],.10,bark);
 // All fronds share a single geometry; irregular narrow blade silhouettes.
 const vertices=[],colors=[];
 const green=new THREE.Color(0x456e3a),tip=new THREE.Color(0x81904c);
 const emit=(v,w,u,phase)=>{vertices.push(...v,...w,...u);for(const t of [.15,.45,.85]){const c=green.clone().lerp(tip,t*phase);colors.push(c.r,c.g,c.b);}};
 for(let f=0;f<7;f++){
  const a=f*6.283/7+index*.24,L=2.25+.24*Math.sin(f*5+index);
  const D=[Math.cos(a),Math.sin(a)],S=[-D[1],D[0]];
  const center=t=>[.48+D[0]*L*t,3.45+.52*Math.sin(t*3.14)-.65*t*t,.22+D[1]*L*t];
  for(let k=1;k<9;k++){
   const t=k/10,root=center(t),next=center(t+.085),span=.44*Math.sin(t*Math.PI)+.06;
   for(const sign of [-1,1]){
    const blade=[root[0]+S[0]*span*sign+D[0]*.28,root[1]-.17,root[2]+S[1]*span*sign+D[1]*.28];
    emit(root,next,blade,.5+.5*t);
   }
  }
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 mesh(tree,geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,side:THREE.DoubleSide}));
}
function decorSurface(scene,rng,storm=false){
 const sun=mesh(scene,new THREE.SphereGeometry(3.8,24,12),new THREE.MeshBasicMaterial({color:0xffeed5}),-49,34,-139);
 for(let i=0;i<13;i++){
   const s=i%2===0?-1:1,z=-21-i*10;
   // Consume the same seeded random values as the old decoration to preserve gate layout.
   const sx=5+rng()*4,sy=1.5+rng()*2,sz=6+rng()*5,x=s*(28+rng()*9),rotation=rng()*Math.PI;
   coastline(scene,x,z,sx*1.67,sy*1.65,sz*1.4,rotation,i,storm);
   if(i%3===0){const treeX=s*(30+rng()*3);palm(scene,treeX,2.6,z,i);}
 }
 // A low distant continuous headland breaks the horizon without obstructing the route.
 for(let i=0;i<4;i++)coastline(scene,-66+i*44,-144-i%2*9,32,9+i%2*6,24,.4*i,i+19,storm);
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
      mesh(p,new THREE.CylinderGeometry(.22,.30,2.25,16),material(c,.12,.36),s*radius,.86,0);
      mesh(p,new THREE.CylinderGeometry(.43,.36,.23,16),material(0x202729,0,.84),s*radius,.12,0);
      mesh(p,new THREE.CylinderGeometry(.225,.225,.31,16),material(0xe6e3da,.1,.4),s*radius,1.47,0);
      mesh(p,new THREE.SphereGeometry(.19,12,8),material(0xe1e7e2,.1,.2),s*radius,2.05,0);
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
 const ocean=deep?null:water(scene,storm,ctx.quality);
 if(deep)decorDeep(scene,rng);else {const sun=decorSurface(scene,rng,storm);if(storm)sun.visible=false;}
 const actor=vehicle(id,c.color);scene.add(actor);actor.position.set(0,deep?-5:.45,0);
 const rain=[];
 if(storm){
   const points=[];
   for(let i=0;i<90;i++){const x=(rng()-.5)*47,y=2+rng()*16,z=(rng()-.5)*44;points.push(x,y,z,x-.17,y-.9,z+.25);rain.push({x,y,z});}
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
   const streaks=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0xbde4ed,transparent:true,opacity:.24}));scene.add(streaks);
   rain.lines=streaks;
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
  if(ocean){ocean.uniforms.t.value=t;ocean.uniforms.uCraft.value.set(actor.position.x,actor.position.z);ocean.uniforms.uWake.value=.25+.75*clamp(speed/c.max,0,1);ocean.uniforms.uTurn.value=-actor.rotation.z;}
  if(rain.lines){const a=rain.lines.geometry.attributes.position;for(let i=0;i<rain.length;i++){const drop=rain[i];const y=((drop.y-t*10)%18+18)%18;const x=drop.x;const z=drop.z-10; a.setXYZ(i*2,x,y,z);a.setXYZ(i*2+1,x-.17,y-.9,z+.25);}a.needsUpdate=true;}
  if(!deep){camera.position.set(actor.position.x*.48,surf?5.9:storm?4.6:6.7,storm?10.4:12.5);cameraTarget.set(actor.position.x*.6,.5,storm?-8.5:-12);}
  else{camera.position.set(actor.position.x*.35,depth+5.6,14);cameraTarget.set(actor.position.x*.4,depth-.6,-14);}
  camera.lookAt(cameraTarget);
  if(dt===0&&t===0)message=deep?'Dive or rise; scan nearby samples':surf?'Ride the swell · action at crest':storm?'Beat the clock · steer through gusts':'Follow the marked gates';
  return snapshot();
 };
 return {step,dispose:()=>ocean?.uniforms.uNoise.value.dispose()};
}
