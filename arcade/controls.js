const clamp=v=>Number.isFinite(v)?Math.max(-1,Math.min(1,v)):0;
const dead=v=>Math.abs(v||0)>.18?clamp(v):0;
export const gameplayKeys=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','Space','KeyJ','ShiftLeft','ShiftRight','KeyK','KeyB','ControlLeft','ControlRight']);
export function createInput(){
 const keys=new Set(), held=new Set(); let x=0,y=0,actionPulse=false;
 return {
  key(code,down){if(gameplayKeys.has(code)){if(down&&!keys.has(code)&&['Space','KeyJ'].includes(code))actionPulse=true;down?keys.add(code):keys.delete(code)}},
  axis(a,b){x=clamp(a);y=clamp(b)},
  button(name,down){if(['throttle','action','boost','brake'].includes(name)){if(name==='action'&&down&&!held.has(name))actionPulse=true;down?held.add(name):held.delete(name)}},
  consume(){actionPulse=false},
  reset(){keys.clear();held.clear();x=y=0;actionPulse=false},
  read(pad){
   const has=(...k)=>k.some(v=>keys.has(v));
   const kx=Number(has('ArrowRight','KeyD'))-Number(has('ArrowLeft','KeyA'));
   const ky=Number(has('ArrowUp','KeyW'))-Number(has('ArrowDown','KeyS'));
   const gp=n=>Boolean(pad?.buttons?.[n]?.pressed);
   return {x:kx||x||dead(pad?.axes?.[0]),y:ky||(held.has('throttle')?1:y)||dead(-pad?.axes?.[1]),action:actionPulse||held.has('action')||has('Space','KeyJ')||gp(0)||gp(7),boost:held.has('boost')||has('ShiftLeft','ShiftRight','KeyK')||gp(1)||gp(5),brake:held.has('brake')||has('KeyB','ControlLeft','ControlRight')||gp(2)||gp(6)};
  }
 };
}
export function createStepper(h=1/60,maxSteps=6){
 let acc=0;
 return {advance(dt,step){acc+=Math.min(Math.max(0,Number.isFinite(dt)?dt:0),h*maxSteps);let n=0;while(acc+1e-9>=h&&n<maxSteps){step(h);acc-=h;n++}return n},reset(){acc=0}};
}
export function shapeStick(x,y,sensitivity=1){const d=Math.hypot(x,y);if(d<=.08)return [0,0];const gain=Math.pow(Math.min(1,(d-.08)/.92),1/Math.max(.65,Math.min(1.4,Number(sensitivity)||1)))/d;return [x*gain,y*gain]}
export function bindControls(root,profile,input,{wake=()=>{},togglePause=()=>{}}={}){
 const pad=root.querySelector('#thumbpad'),knob=pad.querySelector('.stick'),buttons=root.querySelector('#action-buttons');
 pad.setAttribute('aria-label',profile.axis);
 const axisText=root.querySelector('#axis-label');axisText.textContent=profile.axis;
 const keyLabels={throttle:'W',action:'SPACE',boost:'SHIFT',brake:'B'},buttonHolds=[];
 for(const name of ['brake','boost','throttle','action']){
  if(!profile[name])continue;
  const b=document.createElement('button');b.className='game-key '+name;b.dataset.control=name;b.setAttribute('aria-label',profile[name]);b.setAttribute('aria-pressed','false');b.innerHTML='<span class="button-mark">'+({action:'✚',boost:'»',brake:'−',throttle:'↑'}[name])+'</span><strong></strong><small>'+keyLabels[name]+'</small>';b.querySelector('strong').textContent=profile[name];buttons.append(b);
  const held=new Set();let keyActive=false;
  const sync=()=>{const active=held.size>0||keyActive;input.button(name,active);b.classList.toggle('held',active);b.setAttribute('aria-pressed',String(active))};
  buttonHolds.push(()=>{held.clear();keyActive=false;sync()});
  const release=e=>{held.delete(e.pointerId);sync()};
  b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);held.add(e.pointerId);wake();sync()});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,release);
  b.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();wake();keyActive=true;sync()}});
  b.addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();keyActive=false;sync()}});
  b.addEventListener('blur',()=>{keyActive=false;sync()});
 }
 let pid=null,sensitivity=1;
 const update=e=>{const r=pad.getBoundingClientRect(),radius=Math.min(r.width,r.height)*.34;let dx=(e.clientX-r.left-r.width/2)/radius,dy=(e.clientY-r.top-r.height/2)/radius;const mag=Math.hypot(dx,dy);if(mag>1){dx/=mag;dy/=mag}const [ax,ay]=shapeStick(dx,-dy,sensitivity);input.axis(ax,ay);knob.style.transform='translate('+dx*radius+'px,'+dy*radius+'px)';pad.classList.add('held')};
 pad.addEventListener('pointerdown',e=>{if(pid!==null)return;e.preventDefault();pid=e.pointerId;pad.setPointerCapture(pid);wake();update(e)});
 pad.addEventListener('pointermove',e=>{if(pid===e.pointerId)update(e)});
 const reset=()=>{pid=null;buttonHolds.forEach(release=>release());input.reset();knob.style.transform='';pad.classList.remove('held');root.querySelectorAll('.game-key').forEach(el=>{el.classList.remove('held');el.setAttribute('aria-pressed','false')})};
 const end=e=>{if(pid===e.pointerId){pid=null;input.axis(0,0);knob.style.transform='';pad.classList.remove('held')}};
 for(const type of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(type,end);
 const key=e=>{if(e.code==='Escape'&&e.type==='keydown'&&!e.repeat){e.preventDefault();togglePause();return}if(e.type==='keyup'&&gameplayKeys.has(e.code)){input.key(e.code,false);return}if(e.target instanceof HTMLElement && (e.target.matches('button,input,a,select')||e.target.isContentEditable))return;if(gameplayKeys.has(e.code)){e.preventDefault();wake();input.key(e.code,true)}};
 window.addEventListener('keydown',key);window.addEventListener('keyup',key);window.addEventListener('blur',reset);
 return {reset,setSensitivity(v){sensitivity=Math.max(.65,Math.min(1.4,Number(v)||1))},dispose(){reset();window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);window.removeEventListener('blur',reset)}};
}
