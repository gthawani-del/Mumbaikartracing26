const g=(id,name,family,description,profile,accent,route)=>({id,name,family,description,profile,accent,route});
export const catalog=[
 g('santa-mech','Santa Mech: Workshop Defence','Arena','Santa powers up for a 60-second robot-combat showdown.','santa','#ff6f54'),
 g('neon-bike','Neon Breaker','Racing','High-speed night circuit with rival combat.','bike','#d9ff5b'),
 g('formula','Apex Formula','Racing','Chase the finish on a purpose-built circuit.','race','#ff6b42'),
 g('mumbai-street','Mumbai Street Racing','Racing','Three laps through Marine Drive.','native','#ffbd6d','/marine-drive.html?race=1'),
 g('kart-racing','Sea Link Kart Sprint','Racing','Bandra to Worli, racing through coastal weather.','native','#48c7fb','/sea-link-cinematic/'),
 g('downhill-cycling','Urban Downhill','Racing','Precision riding on a steep city descent.','native','#85d68a','/urban-downhill/'),
 g('fighter-jet','Afterburn','Aerial','Aerial interception with responsive flight controls.','flight','#7ecdfb'),
 g('space-shooter','Orbital Siege','Aerial','Defend your ship and survive the asteroid lanes.','flight','#c9a7ff'),
 g('drone-race','Drone Circuit','Aerial','Navigate gates with precision and speed.','drone','#ffbe58'),
 g('helicopter-rescue','Sky Rescue','Aerial','Reach rescue zones and extract survivors.','rescue','#fbca69'),
 g('jet-ski','Wake Runner','Marine','Slalom through a buoy-marked water course.','water','#6ce3e6'),
 g('speedboat','Storm Runner','Marine','Race a fast boat across open water.','water','#4b9ef8'),
 g('submarine','Deep Signal','Marine','Explore the depths and scan underwater targets.','sub','#64f2cf'),
 g('surfing','Swell Rider','Marine','Ride the moving swell and perform tricks.','surf','#f0d173'),
 g('tank-combat','Iron District','Arena','Clear a tactical arena with armored mobility.','arena','#d1df81'),
 g('robot-combat','Mech Clash','Arena','Close-range powered combat in a steel arena.','mech','#fa8b66'),
 g('demolition-derby','Impact League','Arena','Use momentum to survive a demolition round.','derby','#ffad5f'),
 g('hovercraft-combat','Vector Assault','Arena','Glide and attack in a low-friction arena.','arena','#d9a5fd'),
 g('air-hockey','Puck Arena','Arcade','Place your shots and defend your goal.','hockey','#90ddeb'),
 g('bowling','Tenpin Studio','Arcade','Aim, set power and roll for strikes.','bowling','#fbc77f'),
 g('endless-runner','Metro Rush','Arcade','Dodge and jump through an obstacle run.','runner','#ffb65c')
];
export const families=['Racing','Aerial','Marine','Arena','Arcade'];
export const gameById=id=>catalog.find(g=>g.id===id);
export const gameHref=game=>game.route || '/arcade/play.html?game='+encodeURIComponent(game.id);
export const profiles={
 santa:{axis:'Move / strafe',action:'Gatling',boost:'Dash',brake:'Snow pulse'},
 bike:{axis:'Steer / accelerate',action:'Pulse',boost:'Boost',brake:'Brake'},
 race:{axis:'Steer / accelerate',boost:'Boost',brake:'Brake'},
 flight:{axis:'Pilot',action:'Fire',boost:'Boost',brake:'Brake'},
 drone:{axis:'Navigate',boost:'Boost',brake:'Brake'},
 rescue:{axis:'Pilot',action:'Rescue',boost:'Boost',brake:'Brake'},
 water:{axis:'Steer / accelerate',boost:'Boost',brake:'Brake'},
 sub:{axis:'Steer / dive',action:'Scan'},
 surf:{axis:'Steer / pump',action:'Trick',brake:'Slow'},
 arena:{axis:'Move / steer',action:'Fire',boost:'Boost',brake:'Brake'},
 mech:{axis:'Move',action:'Attack',boost:'Dash',brake:'Guard'},
 derby:{axis:'Steer / accelerate',action:'Brace',boost:'Ram',brake:'Brake'},
 hockey:{axis:'Move mallet',action:'Strike'},
 bowling:{axis:'Aim / power',action:'Roll'},
 runner:{axis:'Steer / pace',action:'Jump',brake:'Slow'}
};
