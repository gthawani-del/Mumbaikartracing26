import { staticCanvas, snapshot } from "./static-surface.js";

// Every 16 seconds vehicles move one stop. A bus dwells for three seconds,
// then accelerates and brakes symmetrically. Taxis keep rolling inboard.
export function route(time, index, length) {
  const bus = index % 3 === 0;
  const slot = time / 16, u = time % 16;
  const t = Math.max(0, u - 3);
  const travel = t < 2 ? t*t/4 : t < 11 ? t-1 : 11-(13-t)**2/4;
  const progress = bus ? Math.floor(slot) + travel / 11 : slot;
  const curb = bus ? Math.min(1,t/3,(13-t)/3) : 0;
  return {
    distance: ((index + .45 + progress) % 8) * length / 8,
    lane: (index % 2 ? 1 : -1) * (bus ? 6.8 - 1.15 * curb :
      5.14 + 1.28 * Math.cos(time * .42 + index)),
    stopped: bus && u < 3,
  };
}

const tau = Math.PI*2;
function paint(w,h,fn) {
  const c = staticCanvas(w,h), g = c.getContext("2d",{willReadFrequently:true});
  const box = (color,...a) => {g.fillStyle=color;g.fillRect(...a);};
  const dot = (color,x,y,r) => {
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
  };
  const line = (color,width,x,y,a,b) => {
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);
    g.lineTo(a,b);g.stroke();
  };
  const text = (s,size,x,y,color="#fff2bc") => {
    g.textAlign="center";g.font="900 "+size+"px sans-serif";
    g.fillStyle=color;g.fillText(s,x,y);
  };
  fn(g,box,dot,line,text);
  return snapshot(c);
}

function kiosk(i) {
  return paint(360,272,(g,box,dot,line,text)=>{
    const accent=["#aa2921","#0b6961","#b4511a"][i];
    const dark="#30272c";
    for(const x of [58,302]) {
      dot(dark,x,245,26);dot("#9e8671",x,245,17);dot(dark,x,245,12);
      box(dark,x-4,40,8,184);
    }
    box("#482a25",34,130,292,105);
    box(accent,41,146,278,80);
    box("#f7b252",41,148,278,5);
    text(["CUTTING CHAI","BHEL PURI","PAV BHAJI"][i],31,180,199);
    box("#e9d3a6",23,128,314,11);
    box("#fff1bb",193,90,46,38);
    dot("#955536",216,78,16);dot("#282024",216,68,14);
    box("#fff6e9",199,56,34,12);
    for(let j=0;j<4;j++){
      const x=71+j*28;
      box("#e0cba2",x,95,23,33);box("#946135",x,108,23,17);
      box("#662720",x-1,93,25,6);box("#fff4c7",x+3,101,3,19);
    }
    box("#8a999c",249,94,38,34);box("#fff1c9",257,94,6,34);
    line("#423734",5,245,93,291,93);
    for(let j=0;j<12;j++){
      const c=j%2?accent:"#ffdf91", x=12+j*28;
      box(c,x,24,28,28);dot(c,x+14,52,14);dot("#fff5b0",x+14,68,3);
    }
    box(dark,24,8,312,20);box("#e8a145",24,9,312,3);
  });
}

function shelter() {
  return paint(460,244,(g,box,dot,line,text)=>{
    box("#243743",19,62,418,144);
    for(let i=0;i<5;i++)box("#557576",25+i*82,69,76,122);
    for(const x of [18,225,432])box("#362c31",x,46,9,198);
    box("#ac2720",0,18,460,45);
    text("BEST    •    MARINE DRIVE",26,230,50);
    box("#fff6cc",28,63,404,4);
    box("#dbb078",55,170,345,10);
    box("#fff0c2",355,82,56,68);text("121",22,383,110,"#9d3022");
    for(let i=0;i<4;i++)box("#454247",363,118+i*6,38,2);
  });
}

function cinema() {
  return paint(560,400,(g,box,dot,line,text)=>{
    box("#dbb491",15,91,530,309);
    box("#9b4b39",206,36,148,364);
    for(let i=-2;i<=2;i++)box("#ffcd83",272+i*21,12+Math.abs(i)*14,16,224);
    for(const x of [41,380]){
      box("#303e46",x,122,139,94);
      for(let j=0;j<6;j++)box("#e5bf91",x+j*26,122,5,94);
    }
    box("#322b31",18,300,524,100);
    for(let j=0;j<9;j++)box("#9b493c",29+j*57,314,47,86);
    box("#742432",0,216,560,86);
    text("QUEEN’S   CINEMA",49,280,275);
    for(const y of [222,295])for(let x=8;x<560;x+=12)dot("#fff8b9",x,y,3);
    for(const x of [152,408]) {
      box("#e6b782",x,305,14,95);dot("#fff2ae",x+7,326,7);
    }
  });
}

function runners() {
  return paint(12*80,4*128,(g,box,dot,line)=>{
    g.lineCap="round";
    for(let i=0;i<4;i++)for(let j=0;j<12;j++){
      const u=j*tau/12, stride=Math.sin(u), x=j*80+39, y=i*128+57-5*stride**2;
      const shirt=["#f99a38","#138b94","#bd3345","#f6e4c4"][i];
      for(const side of [-1,1]){
        const foot=x+side*stride*27, h=y+62-18*Math.max(0,side*Math.cos(u));
        const knee=x+side*stride*14+8;
        line("#222c3a",10,x,y+8,knee,y+31);
        line("#493135",7,knee,y+31,foot,h);
        line("#fff1d5",5,foot,h,foot+7,h);
        line("#824b32",7,x+6,y-25,x-side*stride*19,y-6);
        line("#aa6741",6,x-side*stride*19,y-6,x-side*stride*25+9,y-17);
      }
      line(shirt,21,x,y+5,x+6,y-24);
      dot("#ad6944",x+9,y-43,10);dot("#231e25",x+6,y-47,9);
      box(shirt,x-2,y-52,27,4);
      line("#fff2c9",3,x-4,y-11,x+6,y-10);
    }
  });
}

function waveBreak() {
  return paint(480,96,(g,box,dot,line)=>{
    for(let i=0;i<22;i++){
      const x=19+(i*71)%441,y=32+i%5*10;
      for(let j=0;j<3;j++){
        const a=j*tau/3+i*1.7, dx=Math.cos(a)*26,dy=Math.sin(a)*22;
        line("#313a43",16,x,y,x+dx,y+dy);
        line("#797777",10,x,y-4,x+dx,y+dy-4);
        line("#c6ad8b",3,x,y-8,x+dx,y+dy-8);
      }
    }
  });
}

export function promenade() {
  const carts=[0,1,2].map(kiosk), stop=shelter(), theatre=cinema(),
    runnersSheet=runners(), rocks=waveBreak();
  return (g,name,k,ground,time)=>{
    if(name.startsWith("run")){
      const i=Number(name[3]), frame=Math.floor(time*19+i*3)%12;
      g.drawImage(runnersSheet,80*frame,128*i,80,128,-.66*k,ground-2*k,1.32*k,2.1*k);
    } else if(name.startsWith("cart")){
      g.drawImage(carts[Number(name[4])],-1.85*k,ground-2.79*k,3.7*k,2.79*k);
      g.fillStyle="#ffe9c791";
      for(let i=0;i<3;i++){
        const t=(time*1.5+i/3)%1;
        g.fillRect((.83+.09*Math.sin(8*t))*k,ground-(1.83+t*.32)*k,.042*k,.08*k);
      }
    } else if(name==="stop")g.drawImage(stop,-3*k,ground-3.18*k,6*k,3.18*k);
    else if(name==="cinema")g.drawImage(theatre,-8*k,ground-11.43*k,16*k,11.43*k);
    else if(name==="rocks"){
      g.drawImage(rocks,-3.5*k,ground-1.01*k,7*k,1.4*k);
      const swell=Math.max(0,Math.sin(time*2.4+k*.031));
      if (k>6 && swell>.15) {
        g.fillStyle="#d7eff7a1";
        for(let i=0;i<8;i++) {
          const rise=swell*(.32+.81*Math.sin(i*.43));
          g.fillRect((i*.52-1.9)*k,ground-rise*k,.28*k,.05*k);
          g.fillRect((i*.52-1.84)*k,ground-rise*1.22*k,.055*k,.06*k);
        }
      }
    } else return false;
    return true;
  };
}

// Horizon features stay aligned to the panorama as the camera rotates.
export function offshore(g,left,span,horizon,f,time) {
  for(let i=0;i<12;i++){
    const x=((left+span*(i/12+.0012*time))%span+span)%span;
    const y=horizon+f*(.022+(i%3)*.007+.0015*Math.sin(time*2+i));
    if(x<0||x>g.canvas.width)continue;
    const size=.033*f;
    g.fillStyle="#263640";g.fillRect(x,y,size,.004*f);
    g.fillStyle=i%2?"#ffe2af":"#e69356";
    g.beginPath();g.moveTo(x,y-2);g.lineTo(x+size*.6,y-size);
    g.lineTo(x+size*.6,y-2);g.fill();
    g.fillStyle="#fae4d582";
    g.fillRect(x-size,y+3,size*(1+.22*Math.sin(time*4+i)),1);
  }
  for(let j=0;j<8;j++){
    const x=((left+span*(.07+j*.138+time*.002))%span+span)%span;
    if(x<0||x>g.canvas.width)continue;
    const y=horizon-f*(.155+.038*Math.sin(j*5+time*.66));
    const wing=f*.009*Math.cos(time*5+j);
    g.strokeStyle="#323344";g.lineWidth=1.3;
    g.beginPath();g.moveTo(x-.014*f,y-wing);g.lineTo(x,y);
    g.lineTo(x+.014*f,y-wing);g.stroke();
  }
}
