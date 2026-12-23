export function soundscape(){
  let ac, master, motor, muted=false;
  function start(){
    if(!ac){
      const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
      ac=new Audio();master=ac.createGain();master.gain.value=muted?0:.6;master.connect(ac.destination);
      const oscillator=ac.createOscillator();motor=ac.createGain();motor.gain.value=0;
      oscillator.type='triangle';oscillator.frequency.value=67;oscillator.connect(motor).connect(master);oscillator.start();
    }
    ac.resume().catch(()=>{});
  }
  function note(freq,duration,volume,pan){
    if(!ac)return;
    const t=ac.currentTime, o=ac.createOscillator(), g=ac.createGain();o.frequency.value=freq;
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.004);
    g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);
    if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;g.connect(p).connect(master)}else g.connect(master);
    o.start();o.stop(t+duration+.01);
  }
  return {start, mute(value){muted=value;if(master)master.gain.setTargetAtTime(value?0:.6,ac.currentTime,.02)},
    pump(on){if(motor)motor.gain.setTargetAtTime(on?.053:0,ac.currentTime,on?.25:.45)},
    pause(){ac?.suspend().catch(()=>{})},
    play(type){const echo=type==='echo',foot=type==='foot';const f=foot?63:echo?1110:860,p=echo?.76:-.56;
      note(f,foot?.30:.13,.28,p);note(f*2.58,.06,.11,p);note(f*.47,.19,.065,p)}
  };
}
