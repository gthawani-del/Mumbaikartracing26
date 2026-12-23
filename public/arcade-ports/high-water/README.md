# High Water
A single-room, fixed-camera horror encounter for touch and keyboard. Enter the gallery, turn the wheel three times at your own pace and listen for the reply. During the quiet that follows, turn once more or wait. Both endings support replay.

Serve this directory over HTTP. It is a static site with no package installation, external asset calls or build step. For a future Vercel preview, use `high-water` as the root directory with the Other preset. No deployment has been configured.

The room uses a clean photographic plate. The independently textured creature meshes are animated in WebGL from a fixed view. Two-bone leg posing, skin deformation, a tapered tongue surface and washer contacts run locally. Web Audio synthesizes the ratchet, pump and replies. The two intervals between the player's three turns drive the three reply contacts. The demo tests this encounter only. It does not include free exploration.

Run `node --test encounter.test.mjs` for both decision paths. Physical-phone playtesting should check toe planting, hand alignment, tongue contact, tap feedback and sound resumption after backgrounding.
