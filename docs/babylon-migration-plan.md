# Babylon.js + Rapier migration

Status: Babylon.js is the selected final renderer. The current production boot path still uses the legacy Three.js runtime, so the migration is NOT complete and the default must not be switched until the complete race loop has parity. Three.js is not an approved target renderer.

## Target architecture

- **React + TypeScript** remain the application shell: menus, hangar, map and aircraft selection, HUD, progression, settings, save data, and platform SDK adapters.
- **Babylon.js** owns the 3D runtime: scene graph, cameras, meshes, PBR materials, lighting, post-processing, particles, and rendering.
- **Rapier WASM** owns rigid-body collision and contact simulation. Aircraft flight remains a custom force model layered over Rapier: thrust, aerodynamic drag, lift, pitch, roll, yaw, and control response.
- **Platform adapters** stay outside the renderer. CrazyGames, Poki, Yandex Games, and Telegram should share the game core but use their own lifecycle, ads, persistence, and input adapters.

## First vertical slice

Open the development/prototype runtime with `?renderer=babylon`.

It contains a generated curved raceway mesh with raised rails and lane markings, flight gates, collision-backed pylons and transverse barriers, an asteroid field, a planet with atmosphere and orbital ring, a large orbital station, a PBR interceptor model with canopy, swept wings, twin engine pods and animated plasma exhaust, a follow camera, glow, directional/hemispheric lighting, and Rapier-backed flight controls.

Controls: W/S pitch, A/D roll and turn, Q/E yaw, Space boost, Shift brake; drag with the mouse while holding the primary button for pointer steering.

## Migration rules

1. Treat Babylon.js as the only target renderer. The legacy Three.js runtime is temporary migration source only; do not add new gameplay features to it. Do not ship a mixed-renderer game. Switch the production entry point only after Babylon has feature parity for hangar preview, all 30 map builders, aircraft rigs, AI, pickups, rockets, combat, podium sequence, effects, and platform lifecycle.
2. Port shared game rules and data before rendering code. Do not fork progression, balance, or save logic between renderers.
3. Move one vertical slice at a time: hangar aircraft, one production race map, flight physics and collisions, then the 30-track content pipeline and combat.
4. Keep Babylon and Rapier in lazy-loaded chunks; do not make the prototype or physics code part of the initial menu payload.
5. Check desktop, mobile/touch, low-memory devices, startup transfer size, and CrazyGames/Poki/Yandex/Telegram requirements before switching the default renderer.
6. Final acceptance: remove the Three.js renderer and dependencies from the production path; the complete game launches through Babylon.js only and passes the full race loop, 30 maps, 10 aircraft, desktop/mobile input, platform lifecycle and visual QA. Until then, explicitly report that the migration is incomplete.

This first slice is a technical foundation and visual/physics test, not yet a replacement for the complete production game.
