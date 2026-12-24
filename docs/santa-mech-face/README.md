# Santa Mech V5: Facial production and quality gate

Status: **TECHNICALLY VERIFIED / VISUAL GATE NOT PASSED** (24 December 2026).
Do not merge to main or replace the current playable Santa GLB with this study.

## Reproducible pipeline
- CPU render: Blender 5.3.1, Cycles, 26 samples, 768 x 768, AgX.
- Source character: CharMorph v0.4.2 with CC0 Vitruvian v1.6.1 database.
- Age shape: `Age_Old=1.0` through CharMorph, plus real CC0 face skin colour, roughness, pore and age-height textures.
- Groom: 32,859 editable Blender strand splines attached by BVH raycast to the morphed face. No opaque procedural beard shell.
- Face views: `santa-front.png`, `santa-profile.png`, `santa-three-quarter.png`.
- Exact script: `scripts/santa-mech/charmorph_face_gate.py`.
- Blender Actions report: `docs/santa-mech-face/audit.json`.
- Artifact: a downloadable `.blend` in the successful GitHub Actions run. It references the CC0 Vitruvian texture package; retain that package for rerenders.

## Evidence
- Passed: CharMorph addon load, actual CC0 base and texture detection, Age_Old morph API, face UV mapping, rooted hair generation, three Cycles views, saved audit and editable Blender source.
- Failed: cinematic visual quality. At a front view, the facial age reads too young, the moustache is too horizontal, the beard is too straight and lacks naturally curled clumps, and the red hat still looks too synthetic. Side and three-quarter views must be used in review.
- Unverified: Rigify facial rig export, facial animation/phonemes, armature/skin compatibility with mechanical body, hair-to-game cards/LODs, mobile FPS, gameplay footage.

## Next viable asset pipeline
1. Make the face elderly using measurable age shape deformation; verify `Age_Old` geometry displacement before and after, not just a successful API call.
2. Refine a smaller controlled set of scalp/jaw-attached beard guide curves, interpolate natural curl/clumps and gravity. Preserve strand-level shading and avoid primitive undercoat.
3. Rebuild fabric hat and separate locks with sculpted seam/folds and measured PBR material response.
4. Confirm hero head front/profile/three-quarter at intended game camera and 720p before attaching to the existing armature.
5. Once approved, make one merged cinema master and a separate game-ready GLB with hair cards, rig and LODs, then validate actual Third Person gameplay and performance.

Repository authority: feature branch `feature/santa-mech-arena-2026-12-24`, PR #2. Production `main` unchanged.
