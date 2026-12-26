# Visual reference standard — cinematic space-racing

This is the visual acceptance contract for every race map, aircraft, gameplay object and HUD screen. The two user-supplied race screenshots are the quality and cohesion reference. They are a target for rendering quality and composition, not templates to copy literally.

## 1. One game, one visual language

All 30 maps and all 10 aircraft must look as if they belong to the same premium sci-fi racing game. Worlds may change biome, architecture, celestial bodies, palette accents and atmosphere; they must not change the rendering quality, material fidelity, lighting discipline, camera language, VFX quality or HUD design.

Do not solve variety by recoloring the same geometry. Each world needs its own recognizable silhouettes, landmark set, route rhythm and environmental story.

## 2. Required image qualities

- Cinematic spatial depth: layered foreground, readable race corridor, mid-ground landmarks and distant celestial environment.
- Rich but controlled color: deep space blues and violets, cyan/ice-blue technology light, warm amber/orange energy accents, and world-specific secondary colors.
- High-detail PBR surfaces: believable metal, painted hulls, glass, ceramics, rock, ice, crystal and volcanic material response; visible roughness variation, edge wear and fine surface detail where scale permits.
- Strong silhouettes and scale cues: aircraft, track, hazards and landmarks remain immediately readable at gameplay speed.
- High-quality atmosphere: planets with visible surface detail, atmospheric rims and terminators; nebulae with layered volume; asteroid fields with varied scale and lighting; stars that add depth rather than noise.
- Race-speed presentation: controlled motion blur, directional streaks, engine trails, particles and camera response. Effects must reinforce the route and aircraft, not obscure them.
- HUD cohesion: dark translucent glass/metal panels, crisp typography, cyan edge lighting, restrained warm highlights, consistent iconography and clear hierarchy.

## 3. Lighting is split into independent domains

Never use one global light or exposure adjustment to solve every readability problem.

1. Space/background: starfield, nebula layers and distant objects establish depth and color. The background must not swallow the route.
2. Celestial bodies: independent key direction, surface shading, atmosphere rim, clouds and emissive phenomena.
3. Aircraft: dedicated key/fill/rim lighting and material response. Hull color and panel detail remain visible against both bright planets and dark space. Engine cores and exhaust have their own emissive and bloom behavior.
4. Track and gameplay objects: independent material response, local highlights and readable edge accents. Emissive strips are accents, not substitutes for geometry or lighting.

Validate each domain separately, then inspect the combined frame from the actual chase/race camera. No near-black aircraft against a near-black background. No clipped white hulls. No bloom that erases detail.

## 4. Geometry and map composition

- No architectural arches, arched tunnels, arch-shaped obstacles, circular portal hoops or recycled arch silhouettes. This restriction overrides any shape visible in the reference screenshots.
- Keep the flight corridor open and legible. Obstacles and landmarks must create interesting choices without visually closing the route.
- Build depth through layered platforms, suspended structures, broken terrain, pylons, cables, towers, mineral formations, ships, debris and celestial scale—not repeated gate frames.
- Foreground objects may frame the shot, but must not block the aircraft or hide upcoming route decisions.
- Every map must have a distinct landmark silhouette and at least one memorable environmental set-piece.
- Coins, rockets, boost pickups, hazards and route markers must have strong contrast and predictable visual language.

## 5. Aircraft quality

Each aircraft needs a distinct silhouette, not merely a different paint job. Use layered hull panels, canopy/glass, wing geometry, engine ducts/nozzles, control surfaces, hardpoints, landing details where visible, material breakup, decals and readable engine effects. The selected aircraft must remain the visual hero without obscuring the track.

## 6. Performance and asset constraints

- Target Babylon.js as the only final renderer; Three.js is migration-only and must not receive new target features.
- Prefer optimized GLB/glTF assets with PBR textures, sensible draw calls, LODs where useful, and collision geometry separate from render geometry.
- Procedural geometry is appropriate for repeatable structures and effects, but must not be used as an excuse for primitive-looking final landmarks or aircraft.
- Track asset provenance, license, source, texture size, triangle count and runtime cost. Never import an asset solely because an MCP can download it.
- External MCPs and generators are candidates, not assumed dependencies. Evaluate their actual output quality, license, engine compatibility, reproducibility, cost and ability to edit parts independently before adoption.

## 7. Step-by-step acceptance workflow

1. Lock this visual standard.
2. Select one representative map and build a complete visual benchmark scene in Babylon: sky/nebula, planet, terrain/track, landmarks, aircraft, pickups, hazards, lighting, VFX and race camera.
3. Capture the benchmark at the actual gameplay resolution and camera. Compare it directly against the supplied references for depth, detail, contrast, material quality, aircraft readability and cohesive composition.
4. Fix the benchmark until it reaches the target quality. Do not spread an unapproved weak style across 30 maps.
5. Reuse the validated rendering/material/lighting/VFX pipeline while giving every map its own geometry and environment identity.
6. Only then scale the same quality bar across all maps and aircraft.

A successful TypeScript build is not visual acceptance. Final acceptance requires real in-game screenshots and hands-on gameplay review at target resolution and camera distance.
