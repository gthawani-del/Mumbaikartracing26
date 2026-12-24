// Deterministic, rendering-independent robot combat simulation.
// Positive x = right, negative z = forward. The Arcade runtime supplies a fixed timestep.
export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const length=(x,z)=>Math.hypot(x,z);
const normalize=(x,z)=>{const d=length(x,z)||1;return [x/d,z/d]};
export function createRobotCombat(config,rng=Math.random){
 const limit=config.halfSize??22, radius=config.player.radius??.83;
 const hero={x:config.player.x??0,z:config.player.z??12,health:config.player.health??100,heading:0};
 const enemies=config.spawns.map((s,id)=>({id,kind:s.kind,x:s.x,z:s.z,at:s.at??0,active:(s.at??0)===0,dead:false,hp:config.enemies[s.kind].health,cooldown:.75+rng()*.6,frozen:0,heading:0}));
 const nearestSpawn=enemies.filter(e=>e.active).reduce((best,e)=>
  !best||Math.hypot(e.x-hero.x,e.z-hero.z)<Math.hypot(best.x-hero.x,best.z-hero.z)?e:best,null);
 if(nearestSpawn)hero.heading=Math.atan2(nearestSpawn.x-hero.x,-(nearestSpawn.z-hero.z));
 let targetId=null,moveHeading=hero.heading;
 const shots=[];let shotId=0,elapsed=0,score=0,status='playing',fireCooldown=0,pulseCooldown=0,dashCooldown=0,dashTime=0,kills=0;
 const events=[];
 function event(type,x,z){events.push({type,x,z})}
 function keepInside(a,r){a.x=clamp(a.x,-limit+r,limit-r);a.z=clamp(a.z,-limit+r,limit-r)}
 function move(a,dx,dz,r){
  a.x+=dx;a.z+=dz;keepInside(a,r);
  for(const o of config.obstacles){
   const vx=a.x-o.x,vz=a.z-o.z,d=length(vx,vz),minimum=o.radius+r;
   if(d<minimum){const [nx,nz]=normalize(d?vx:1,d?vz:0);a.x=o.x+nx*minimum;a.z=o.z+nz*minimum}
  }
  keepInside(a,r);
 }
 function nearest(source,range,checkLine=false){
  let target=null,min=range;
  for(const e of enemies){
   if(!e.active||e.dead)continue;
   const d=length(e.x-source.x,e.z-source.z);
   if(d>=min)continue;
   if(checkLine&&config.obstacles.some(o=>{
    const dx=e.x-source.x,dz=e.z-source.z,t=clamp(((o.x-source.x)*dx+(o.z-source.z)*dz)/(d*d||1),0,1);
    return length(source.x+dx*t-o.x,source.z+dz*t-o.z)<o.radius+.15;
   }))continue;
   min=d;target=e;
  }
  return target;
 }
 function damageEnemy(e,points){
  if(e.dead||!e.active)return;
  e.hp-=points;score+=10;event('hit',e.x,e.z);
  if(e.hp<=0){e.hp=0;e.dead=true;kills++;score+=150;event('destroy',e.x,e.z)}
 }
 function shoot(from,to,team){
  const [nx,nz]=normalize(to.x-from.x,to.z-from.z);
  shots.push({id:++shotId,team,x:from.x+nx*1.2,z:from.z+nz*1.2,vx:nx*(team==='player'?36:12),vz:nz*(team==='player'?36:12),life:team==='player'?.8:2.4,damage:team==='player'?28:9});
  event(team==='player'?'shot':'enemy-shot',from.x,from.z);
 }
 function snapshot(){
  return {hero:{...hero},enemies:enemies.map(e=>({...e})),shots:shots.map(s=>({...s})),events:[...events],score,status,elapsed,kills,total:enemies.length,progress:kills/enemies.length,fireCooldown,pulseCooldown,dashCooldown,targetId,moveHeading};
 }
 return {
  step(dt,input={x:0,y:0,action:false,boost:false,brake:false}){
   events.length=0;
   if(status!=='playing'||!Number.isFinite(dt)||dt<=0)return snapshot();
   dt=Math.min(dt,1/20);elapsed+=dt;
   for(const e of enemies)if(!e.active&&elapsed>=e.at){e.active=true;event('spawn',e.x,e.z)}
   fireCooldown=Math.max(0,fireCooldown-dt);pulseCooldown=Math.max(0,pulseCooldown-dt);
   dashCooldown=Math.max(0,dashCooldown-dt);dashTime=Math.max(0,dashTime-dt);
   let x=clamp(Number(input.x)||0,-1,1),z=-clamp(Number(input.y)||0,-1,1);
   const magnitude=Math.min(1,length(x,z));if(magnitude){[x,z]=normalize(x,z);x*=magnitude;z*=magnitude}
   if(input.boost&&dashCooldown<=0&&magnitude>.15){dashCooldown=3;dashTime=.3;event('dash',hero.x,hero.z)}
   const speed=(config.player.speed??7.4)*(dashTime>0?2.25:1);
   move(hero,x*speed*dt,z*speed*dt,radius);
   // Legs follow travel; upper body tracks only nearest unobstructed enemy
   // within 15m. A blocked/distant robot cannot steal the gun heading.
   if(magnitude>.15)moveHeading=Math.atan2(x,-z);
   const target=nearest(hero,15,true);
   targetId=target?.id??null;
   if(target)hero.heading=Math.atan2(target.x-hero.x,-(target.z-hero.z));
   else hero.heading=moveHeading;
   if(input.action&&fireCooldown<=0){fireCooldown=.16;
    shoot(hero,target??{x:hero.x+Math.sin(hero.heading)*20,z:hero.z-Math.cos(hero.heading)*20},'player');
   }
   if(input.brake&&pulseCooldown<=0){pulseCooldown=8;event('snow',hero.x,hero.z);
    for(const e of enemies)if(e.active&&!e.dead&&length(e.x-hero.x,e.z-hero.z)<5.5){e.frozen=2.7;damageEnemy(e,20)}
   }
   for(const e of enemies){
    if(!e.active||e.dead)continue;
    const type=config.enemies[e.kind];
    e.frozen=Math.max(0,e.frozen-dt);e.cooldown-=dt;
    let dx=hero.x-e.x,dz=hero.z-e.z,d=length(dx,dz),[nx,nz]=normalize(dx,dz);
    e.heading=Math.atan2(dx,-dz);
    if(e.frozen<=0&&d>type.preferredDistance)move(e,nx*type.speed*dt,nz*type.speed*dt,type.radius??.8);
    if(e.frozen<=0&&e.cooldown<=0){
     if(type.ranged&&d<19){shoot(e,hero,'enemy');e.cooldown=2.1+rng()*.9}
     else if(!type.ranged&&d<2.0){hero.health=Math.max(0,hero.health-8);e.cooldown=1.25;event('damage',hero.x,hero.z)}
    }
   }
   for(const s of shots){
    s.life-=dt;s.x+=s.vx*dt;s.z+=s.vz*dt;
    if(Math.abs(s.x)>limit||Math.abs(s.z)>limit||config.obstacles.some(o=>length(s.x-o.x,s.z-o.z)<o.radius))s.life=0;
    if(s.life<=0)continue;
    if(s.team==='enemy'){
     if(length(s.x-hero.x,s.z-hero.z)<radius+.35){hero.health=Math.max(0,hero.health-s.damage);s.life=0;event('damage',hero.x,hero.z)}
    }else for(const e of enemies){
     if(e.active&&!e.dead&&length(s.x-e.x,s.z-e.z)<(config.enemies[e.kind].radius??.8)+.38){
      damageEnemy(e,s.damage);s.life=0;break;
     }
    }
   }
   for(let i=shots.length-1;i>=0;i--)if(shots[i].life<=0)shots.splice(i,1);
   if(hero.health<=0){status='lost';event('lost',hero.x,hero.z)}
   else if(kills===enemies.length){status='won';event('won',hero.x,hero.z)}
   else if(elapsed>=config.duration){status='lost';event('timeout',hero.x,hero.z)}
   return snapshot();
  },
  getState:snapshot
 };
}
