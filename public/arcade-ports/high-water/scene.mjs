const W=1672,H=941,clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const vertex=`
attribute vec2 uv;uniform vec4 rect,skin,pose;uniform vec2 pivot,knee,ankle,hipShift,kneeShift,footShift;
uniform mediump float kind;uniform float upperAngle,lowerAngle,clock,angle;varying mediump vec2 tex,stageUV;
vec2 rotate(vec2 v,float a){return mat2(cos(a),sin(a),-sin(a),cos(a))*v;}
void main(){
 tex=uv;vec2 p=rect.xy+uv*rect.zw;
 if(kind==0.){
   vec2 r=p-vec2(336.,455.); float weight=1.-smoothstep(110.,168.,length(r));
   p=vec2(336.,455.)+rotate(r,angle*weight);
 }else if(kind==1.){
   p+=hipShift;float rib=exp(-pow(abs(p.x-800.-hipShift.x)/235.,2.));
   p.y+=rib*sin(clock*2.)*3.5*(.35+uv.y);
 }else if(kind==2.){
   vec2 thigh=pivot+hipShift+rotate(p-pivot,upperAngle);
   vec2 shin=knee+kneeShift+rotate(p-knee,lowerAngle);
   float blend=smoothstep(knee.y-16.,knee.y+16.,p.y);
   p=mix(mix(thigh,shin,blend),p+footShift,smoothstep(ankle.y-12.,ankle.y+7.,p.y));
 }else if(kind==3.){
   float u=uv.x*pose.x;vec2 q=vec2(1470.+46.*sin(2.05*u)-6.*u*u,475.+(42.+20.*pose.y)*u*u);
   vec2 d=normalize(vec2(94.*cos(2.05*u)-12.*u,2.*(42.+20.*pose.y)*u));
   p=q+vec2(-d.y,d.x)*(uv.y-.5)*12.*(1.-uv.x*uv.x)+hipShift;
 }
 stageUV=p/vec2(1672.,941.);
 gl_Position=vec4(p.x/836.-1.,1.-p.y/470.5,0.,1.);
}`;
const fragment=`
precision mediump float;uniform sampler2D photo; uniform vec4 sampleBox;uniform mediump float kind;uniform float dim;varying mediump vec2 tex,stageUV;
// Soft pools of light stay fixed in the gallery as the rig moves through them.
float pool(vec2 center,vec2 radius){
 vec2 d=(stageUV-center)/radius;
 return 1.-smoothstep(.08,1.,dot(d,d));
}
void main(){vec4 c=texture2D(photo,sampleBox.xy+tex*sampleBox.zw);
 if(kind==3.){float s=exp(-pow(abs(tex.y-.67)*4.,2.));c=vec4(.24+.38*s,.045+.11*s,.075+.09*s,1.);}
 if(kind==4.){float r=length((tex-.5)*2.);c=vec4(.04,.038,.028,.26*(1.-smoothstep(.12,1.,r)));}
 if(kind==5.){float r=length((tex-.5)*2.);c=vec4(mix(vec3(.30,.23,.15),vec3(.84,.73,.58),1.-tex.y),smoothstep(.45,.57,r)*(1.-smoothstep(.83,.98,r)));}

 float luma=dot(c.rgb,vec3(.213,.715,.072));
 float hands=pool(vec2(.157,.445),vec2(.125,.205));
 float exitLamp=pool(vec2(.975,.40),vec2(.060,.18));
 float rail=pool(vec2(.895,.563),vec2(.092,.040));
 float foot=pool(vec2(.663,.792),vec2(.075,.085));
 if(kind==0. || kind==6.){
   float practical=max(hands,exitLamp);
   float floorFade=smoothstep(.64,.93,stageUV.y)*(1.-foot);
   vec3 slate=mix(vec3(luma),c.rgb,.58)*vec3(.84,.98,1.055);
   vec3 warm=c.rgb*vec3(1.10,1.045,.96);
   c.rgb=mix(slate,warm,practical);
   c.rgb*=.87+.43*hands+.15*exitLamp+.12*rail-.22*floorFade;
 }else if(kind==1. || kind==2.){
   float jaw=pool(vec2(.87,.49),vec2(.145,.085));
   float nearFoot=foot*smoothstep(.72,.80,stageUV.y);
   c.rgb=mix(vec3(luma),c.rgb,.32)*vec3(.93,.99,1.045);
   c.rgb*=.63+.22*jaw+.51*nearFoot;
 }
 // Retain fine texture just above black; roll the practical highlights off gently.
 c.rgb+=.009*(1.-smoothstep(.015,.19,luma));
 c.rgb-=.12*max(c.rgb-vec3(.69),vec3(0.));
 c.rgb*=1.-dim*(.13-.085*max(max(hands,foot),rail));
 gl_FragColor=c;
}`;
function program(gl){
 const p=gl.createProgram();
 for(const [type,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,text);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));gl.attachShader(p,shader);
 }
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;
}
const legs=[
 {name:'rear',rect:[488,288,201,398],hip:[652,315],knee:[585,447],foot:[539,648],offset:.68},
 {name:'middle',rect:[738,365,230,315],hip:[767,380],knee:[753,463],foot:[887,653],offset:.35},
 {name:'front',rect:[1036,348,292,417],hip:[1052,356],knee:[1101,494],foot:[1206,716],offset:0}
];
// The toe is a world-space target. Solve the two bones without stretching while the foot bears weight.
function solve(leg,bx,by,fx,fy){
 const [hx,hy]=leg.hip,[kx,ky]=leg.knee,[ax,ay]=leg.foot;
 const l1=Math.hypot(kx-hx,ky-hy),l2=Math.hypot(ax-kx,ay-ky);
 const dx=ax+fx-hx-bx,dy=ay+fy-hy-by,d=Math.max(.01,Math.min(Math.hypot(dx,dy),l1+l2-.001));
 const sign=Math.sign((ax-hx)*(ky-hy)-(ay-hy)*(kx-hx));
 const a=Math.atan2(dy,dx)+sign*Math.acos(Math.min(1,Math.max(-1,(l1*l1+d*d-l2*l2)/(2*l1*d))));
 const x=hx+bx+l1*Math.cos(a),y=hy+by+l1*Math.sin(a);
 return [x-kx,y-ky,a-Math.atan2(ky-hy,kx-hx),Math.atan2(ay+fy-y,ax+fx-x)-Math.atan2(ay-ky,ax-kx)];
}
export async function scene(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'low-power'});if(!gl)throw Error('WebGL unavailable');
 const pr=program(gl);gl.useProgram(pr);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 const loc={};for(const k of ['rect','kind','pose','pivot','knee','ankle','hipShift','kneeShift','footShift','upperAngle','lowerAngle','clock','angle','sampleBox','dim'])loc[k]=gl.getUniformLocation(pr,k);
 const scalar=(k,v)=>gl.uniform1f(loc[k],v),vec=(k,x,y)=>gl.uniform2f(loc[k],x,y),four=(k,r)=>gl.uniform4fv(loc[k],r);
 const meshes=new Map();
 function grid(nx,ny){
  const key=nx+','+ny;if(meshes.has(key))return meshes.get(key);
  const vertices=[],indices=[];for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++)vertices.push(x/nx,y/ny);
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const a=y*(nx+1)+x;indices.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1)}
  const vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  const mesh={vb,ib,count:indices.length};meshes.set(key,mesh);return mesh;
 }
 const loaded=await Promise.all(['station','body',...legs.map(l=>l.name)].map(async name=>{
  const img=new Image();img.src=new URL('./assets/'+name+'.webp',import.meta.url);await img.decode();
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
  return [name,tex];
 }));
 const textures=Object.fromEntries(loaded), attr=gl.getAttribLocation(pr,'uv');gl.enableVertexAttribArray(attr);
 const quad=grid(1,1),room=grid(104,60),limb=grid(12,40),torso=grid(32,12),tongue=grid(40,3);
 function draw(name,kind,rect,mesh=quad,sample=[0,0,1,1]){
  gl.bindTexture(gl.TEXTURE_2D,textures[name]);four('sampleBox',sample);four('rect',rect);scalar('kind',kind);
  gl.bindBuffer(gl.ARRAY_BUFFER,mesh.vb);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.ib);
  gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0);
 }
 function overlay(x,y,w,h){draw('station',6,[x,y,w,h],quad,[x/W,y/H,w/W,h/H])}
 return s=>{
  const t=s.time,age=t-s.started,back=s.phase==='return'||s.phase==='found',away=s.phase==='depart'||s.phase==='safe';
  const step=s.phase==='found'?1:ease((age-.27)/1.14);
  const travel=away?(s.phase==='safe'?1290:1290*ease(age/3.8)):0;
  const shift=back?-41*step:travel, drop=back?9*Math.sin(Math.PI*step):away?5*Math.sin(travel/160*Math.PI*2):0;
  gl.viewport(0,0,canvas.width,canvas.height);scalar('clock',t);scalar('dim',s.taps.length===3?ease((t-s.taps[2])/.8):0);
  const recent=t-s.lastTurn;scalar('angle',recent<.52?.084*Math.sin(Math.PI*ease(recent/.52)):0);
  draw('station',0,[0,0,W,H],room);
  const poses=legs.map(l=>{
   let fx=0,fy=0;
   if(back&&l.name==='front'){fx=-114*step;fy=-52*Math.sin(step*Math.PI)}
   if(away){
    const cycle=travel/160+l.offset,frac=cycle%1, swing=ease((frac-.45)/.55);
    fx=(Math.floor(cycle)+swing)*160;
    // Start at the photographed stance and blend into alternating plants.
    fx*=ease(travel/90);fy=-39*Math.sin(swing*Math.PI)*ease(travel/80);
   }
   return {fx,fy};
  });
  for(let i=0;i<legs.length;i++){
   const l=legs[i],{fx,fy}=poses[i];draw('station',4,[l.foot[0]+fx-52,l.foot[1]+22,132,17+fy*.12]);
  }
  vec('hipShift',shift,drop);
  function leg(i){const l=legs[i],{fx,fy}=poses[i],k=solve(l,shift,drop,fx,fy);
   vec('pivot',...l.hip);vec('knee',...l.knee);vec('ankle',...l.foot);vec('footShift',fx,fy);vec('kneeShift',k[0],k[1]);scalar('upperAngle',k[2]);scalar('lowerAngle',k[3]);draw(l.name,2,l.rect,limb);
  }
  leg(0);leg(1);draw('body',1,[486,99,1068,421],torso);leg(2);
  overlay(475,534,1197,17);overlay(914,550,22,222);overlay(1384,550,24,230);
  let contact=0,extension=0,bounce=0;
  for(const beat of s.reply){
    const dt=t-beat;contact=Math.max(contact,Math.exp(-((dt/.073)**2)));
    if(dt>=0&&dt<.27)bounce=Math.max(bounce,19*Math.sin(Math.PI*dt/.27));
  }
  if(s.reply.length)extension=ease((t-s.reply[0]+.40)/.35)*(1-ease((t-s.reply[2]-.13)/.38));
  if(extension>.005){four('pose',[extension,contact,0,0]);draw('body',3,[0,0,1,1],tongue)}
  draw('station',5,[1495,515-bounce,22,22]);
 };
}
