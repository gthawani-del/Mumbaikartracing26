export function newEncounter() {
  return {phase:'ready', time:0, started:0, taps:[], reply:[], echoed:0, lastEcho:-10, lastTurn:-10};
}
function enter(s,phase) { s.phase=phase; s.started=s.time; }
export function turn(s) {
  if (s.phase==='ready' || s.phase==='safe' || s.phase==='found') {
    Object.assign(s,newEncounter()); enter(s,'turn'); return 'start';
  }
  if (s.phase==='choice') { s.lastTurn=s.time; enter(s,'return'); return 'turn'; }
  if (s.phase!=='turn' || s.time-s.lastTurn<0.14) return;
  s.lastTurn=s.time; s.taps.push(s.time);
  if(s.taps.length===3){
    s.reply=s.taps.map(t=>s.time+1.15+t-s.taps[0]);
    enter(s,'listen');
  }
  return 'turn';
}
export function advance(s,dt,emit) {
  s.time+=dt;
  if(s.phase==='listen'){
    while(s.echoed<3 && s.time>=s.reply[s.echoed]) {
      s.lastEcho=s.reply[s.echoed++]; emit('echo');
    }
    if(s.echoed===3 && s.time-s.lastEcho>.38) enter(s,'choice');
  } else if(s.phase==='choice' && s.time-s.started>2.8) enter(s,'depart');
  else if(s.phase==='depart' && s.time-s.started>3.8) enter(s,'safe');
  else if(s.phase==='return' && s.time-s.started>1.85) enter(s,'found');
}
