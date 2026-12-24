// Swap this configuration and a compatible visual model to make another robot game.
export const santaMechConfig={
 id:'santa-mech',
 duration:60,
 halfSize:22,
 workbenchScale:.55,
 player:{x:0,z:0,health:100,radius:.88,speed:7.5},
 enemies:{
  scout:{health:66,speed:2.35,radius:.8,preferredDistance:1.6,ranged:false},
  sentry:{health:86,speed:1.55,radius:.95,preferredDistance:9,ranged:true}
 },
 obstacles:[
  {x:-9,z:5,radius:1.17},{x:9,z:5,radius:1.17},
  {x:-9,z:-8,radius:1.17},{x:9,z:-8,radius:1.17},
  {x:6,z:-2,radius:1.17}
 ],
 spawns:[
  {kind:'scout',x:-6,z:-15,at:0},{kind:'scout',x:7,z:-13,at:0},
  {kind:'sentry',x:0,z:-18,at:9},{kind:'scout',x:-17,z:1,at:18},
  {kind:'sentry',x:16,z:-13,at:28},{kind:'scout',x:3,z:-19,at:38}
 ]
};
