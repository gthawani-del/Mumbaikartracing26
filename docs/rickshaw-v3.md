# Marine Drive V3

Select Auto or Bike on the Marine Drive page. Accelerate with W or the up arrow, including during the countdown. Touch mode accelerates automatically. Tap the switch button or press T when a cyan gate activates. The two switch windows, damage, rewards and garage use the V2 rules.

## Folding assembly

The normal CPU race plays 48 poses in 1.64 seconds and reads them in reverse to rebuild the auto. The change in handling takes effect at the gate. The camera moves closer during the switch, allowing extra clearance on a portrait screen. The legacy webgl query option still runs the old race without these changes.

The offline Three.js rig cuts the existing auto mesh along the centre and two horizontal joints. It interpolates normals and UVs along cut edges. The canopy halves hinge outward, articulated links extend and the axle assemblies rotate in as the bike and rider rise. Nested parts reduce in scale to stow inside the bike. This is an animated assembly, not an engineering model. The saved sequence uses one rear-to-quarter camera move, independent of steering. During sharp steering the viewing angle can change slightly at the endpoints.

To regenerate from the repository root, run npm ci, then python scripts/rickshaw/bake_folding.py with Pillow, Python Playwright and Chromium installed. Set CHROMIUM to the browser executable if needed. The script binds a temporary loopback server and uses software WebGL through SwiftShader. It writes public/assets/fold-views.webp with eight columns and six rows of 320-pixel tiles. The game uses the sheet directly and needs no Python, WebGL or external APIs on the default path.

## Waterfront

The renderer caches a seeded sunset panorama, sea reflections, silhouettes, six Art Deco facade variations, lamps, figures and signs. Building names and placement are illustrative. The route remains the existing arcade circuit. The camera projects the horizon from its pitch and raises the normal chase position for a clearer view over the sea wall.

## Checks

Run npm test and npm run build. Check the two transitions at race speed in both orientations. For software performance, disable GPU acceleration in Chromium and count full game-canvas background draws over wall time while driving. Fixed-step video capture is a separate check. The browser audio graph can also render offline with a simulation clock for synchronized playback.
