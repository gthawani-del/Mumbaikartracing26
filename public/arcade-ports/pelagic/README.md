# Pelagic — The Water World

An interactive underwater experience for GT's 3D-world portfolio. Swim through a kelp canyon, visit a shipwreck and coral garden, watch schools of fish and manta rays, or follow a guided current.

## Run

Serve `dist/` over HTTPS or localhost and open `index.html`. All runtime code is served from this project; no paid API, external media, CDN or model-generation service is called during exploration.

## Build

```sh
cd source
npm ci
npm run build
```

The build writes `dist/index.html` and `dist/compat.js`. `index.html` contains the WebGPU experience. The compatibility module is loaded only when a WebGPU adapter is unavailable, or when explicitly selected using `?renderer=webgl`.

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Move | W A S D | Hold the scene |
| Look | Mouse / drag | Drag to steer |
| Rise / descend | E / Q | Rise / Sink buttons |
| Faster | Shift | Second finger |
| Guided drift | Take the current / Drift | Same buttons |
| Named viewpoints | 1–6 or menu | Menu |
| Sound | M or Sound | Sound |
| Menu | Esc or Menu | Menu |

## Implementation

- The WebGPU renderer is an attributed adaptation of **Abyssal Garden**, by Noniv / Maksymilian Dendura.
- Upstream: https://github.com/Noniv/abyssal-garden
- Upstream revision: `a596354eff400d458bc2aeb9bdf5e0a9734b2bcf`.
- Its MIT license is retained in `LICENSE` and embedded in the built HTML.
- The WebGL compatibility renderer is a separate procedural implementation using a locally bundled Three.js dependency. It has its own composition and effects; it is not a pixel-identical port of the WebGPU renderer.
- Changes to the original include natural sea-green / blue materials, removal of floating rocks and the whale sculpture, a responsive native-orientation interface, named viewpoint navigation, touch rise/descend, guided drift and isolated settings.
- No photorealism or universal device-performance guarantee is made. Quality presets control rendering load.

## Project layout

- `source/src/`: WebGPU world generation, shaders, controls and synthesized sound.
- `source/compat.js`: WebGL world and interaction implementation.
- `source/template.html`: interface and layout.
- `source/build.mjs`: deterministic build and bundling.
- `dist/`: deployable runtime files.
- `upstream-prompt.txt`: original upstream development brief, preserved as provenance.
- `evidence/`: verification record and actual rendered captures when available.

## Scope

This is an atmospheric exploration experience. It has bounded navigation and terrain collision, not a survival-game rule set. In the WebGPU path, decorative props including the wreck are not all collidable.

## Verification

See `evidence/verification.md` for the exact renderer, interactions and limitations observed during QA. Source checks alone are not treated as proof of visual or runtime quality.
