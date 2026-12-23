import {newEncounter,advance,turn} from './encounter.mjs';
import {scene} from './scene.mjs';
import {soundscape} from './sound.mjs';
const byId=id=>document.getElementById(id);
const view=byId('view'),title=byId('line'),hint=byId('hint'),button=byId('action'),soundButton=byId('sound');
const s=newEncounter(),audio=soundscape();
let render,previous=0,footPlayed=false,muted=false,paused=false,failed=false;
const copy={
 ready:['High Water','Raise the sluice in the lower gallery.','Enter gallery'],
 turn:['Turn the wheel','Give the ratchet three turns at your own pace.','Turn wheel'],
 listen:['The pump falls quiet','Watch the rail beneath its mouth.','Listening…'],
 choice:['Your hand is still on the wheel.','Turn again, or hold still.','Turn again'],
 return:['It heard you.','Watch its front foot.','Hold still'],
 depart:['Keep still.','The way to the stairs is clearing.','Hold still'],
 safe:['The gallery is clear.','You let it pass.','Play again'],
 found:['It found the wheel.','That fourth click brought it back.','Try again']
};
function sync(){
 const [line,help,act]=copy[s.phase];
 title.textContent=line;hint.textContent=help;
 button.textContent=s.phase==='turn'?act+' · '+s.taps.length+'/3':act;
 button.disabled=!['ready','turn','choice','safe','found'].includes(s.phase);
}
function use(){
 if(!render||paused||failed||button.disabled)return;
 audio.start();
 const event=turn(s);
 if(event==='start'){footPlayed=false;audio.pump(true)}
 if(event==='turn'){audio.play('turn');if(s.taps.length===3)audio.pump(false)}
 sync();
}
button.onclick=use;
window.addEventListener('keydown',e=>{
 if(e.code==='Space'&&e.target!==soundButton){e.preventDefault();if(!e.repeat)use()}
});
soundButton.onclick=()=>{muted=!muted;audio.start();audio.mute(muted);soundButton.textContent=muted?'Sound off':'Sound on';soundButton.setAttribute('aria-pressed',String(!muted))};
function pause(){paused=true;previous=0;audio.pause()}
function resume(){paused=false;previous=0;if(s.phase!=='ready')audio.start()}
document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
window.addEventListener('blur',pause);window.addEventListener('focus',resume);
function fail(){failed=true;audio.pause();title.textContent='The gallery could not load.';hint.textContent='Open in a browser with WebGL enabled and try again.';button.disabled=false;button.textContent='Reload gallery';button.onclick=()=>location.reload()}
view.addEventListener('webglcontextlost',e=>{e.preventDefault();fail()});
function loop(ms){
 if(failed)return;
 if(!paused){const old=s.phase;advance(s,previous?Math.min(.1,(ms-previous)/1000):0,event=>audio.play(event));
  if(old!==s.phase)sync();
  if(s.phase==='return'&&!footPlayed&&s.time-s.started>=1.4){footPlayed=true;audio.play('foot')}
  // Bound framebuffer cost and match the displayed aspect ratio including landscape phones.
  const width=Math.max(400,Math.min(1600,Math.round(Math.min(view.clientWidth,view.clientHeight*16/9)*Math.min(2,devicePixelRatio))));
  if(view.width!==width){view.width=width;view.height=Math.round(width*941/1672)}
  render(s);previous=ms;
 }requestAnimationFrame(loop);
}
try{render=await scene(view);sync();requestAnimationFrame(loop)}catch(error){console.error(error);fail()}
