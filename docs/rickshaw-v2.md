# Marine Drive V2

The default Marine Drive link opens the garage. Select Auto or Bike before starting. The optional webgl query flag retains the legacy V1 3D race without the new rules. No service or external API is needed.

## Controls and rules

- W or up accelerates. Touch mode accelerates automatically. A/D or the arrows steer. Space drifts, Shift boosts and Escape pauses. Enable sound and use H or tap the vehicle status for the horn.
- Two cyan gates per lap open a switch window of about 72 metres. Press T or tap the enabled switch. A gate can be used only once. The switch keeps lane, health, speed budget, coins and active pickups. Spinouts and jumps lock the switch.
- The auto has 32 m/s cruising speed and can ram light barriers above 18 m/s. The bike reaches 38 m/s, has a narrower footprint and faster steering, takes more damage and lifts its front wheel under boost.
- HP reaching zero caps cruise speed at 72 percent until repair. A shield absorbs the damage from the next damaging hit. Traffic remains solid even with a shield. The changing lanes of buses, loose tyres and parked taxis leave room to steer past.
- Gold coins add to this run. S protects, N refills boost, M increases coin pickup range for six seconds, + repairs 40 HP and 2× doubles awards for seven seconds.
- Stay above 12 m/s on a ramp. Pass alternating cones on the inside, drift for 0.55 seconds, pass close to traffic, reach the next checkpoint within 30 seconds or complete a damage-free lap for bonuses.
- Finish to bank coins. Local storage holds the wallet, upgrades and personal best per browser origin. The result ranks all six racers. Fireworks, confetti and a short finish celebration accompany the podium. Engine, crowd and percussion are synthesized in the browser when sound is enabled.
- In Garage, earned coins unlock underglow, trim, a twin horn and a turbo upgrade shared by both rides. They are applied immediately. No real-money purchases.

## Maintenance

Run npm ci, npm test and npm run build. Run the default race in Chromium with GPU disabled. Measure actual game-canvas background draws over wall time independently of video export. Test portrait touch and wide keyboard input. Confirm the bike is selectable at launch, both gates work, coins cannot be collected twice, pause works, restart clears transient effects and purchases persist on reload.

The course is projected from the original 3D spline. Props and vehicles use direction-dependent image sheets. The switch is a luminous scan across two baked views. The normal bike sheet contains 72 yaw samples in nine columns. The boost sheet contains 24 samples in six columns, with a pitch of −0.33 radians and vertical offset of 0.072. Lighting and wheel geometry are baked. For the original bike geometry see scripts/rickshaw/bike.js. The optional bake page can be served from a local static server at repository root after npm ci. Use software-rendered WebGL for offline baking. Gameplay reads the baked WebP files directly.
