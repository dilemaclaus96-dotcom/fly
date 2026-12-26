# Space Era — full game redesign brief

Status: approved design direction from the game owner. Implementation target: `main` only. Do not create a feature branch or pull request.

## Product direction

Transform the existing Earth-based aircraft racing game into a futuristic space-racing game. Keep the 30-track career, racing identity, aircraft roster, combat/pickup loop, and progression where they remain useful, but rebuild the visual identity, track layouts, encounter design, aircraft presentation, flight feel, audio, and selection art around one coherent space setting.

This is not a recolor. Each track must have a distinct environment silhouette, lighting, palette, route rhythm, hazards, and reward decisions.

## 30-track world plan

### Chapter I — Frontier systems (1–10)
1. **Lumen Frontier** — blue-gold ocean planet, floating basalt islands, shallow orbital rings; teaches clean racing lines and safe ring collection.
2. **Cinder Moon** — low-gravity volcanic moon, lava fissures, ash plumes, basalt arches; vertical climbs and heat vents.
3. **Astra Foundry** — industrial orbital shipyard, gantries, cranes, moving cargo frames; timed openings and underpasses.
4. **Cryo Halo** — frozen moon with translucent ice ravines, aurora curtains, crystal bridges; narrow precision gates and low-friction turns.
5. **Verdant Exoplanet** — dense bioluminescent alien jungle, giant spores and floating roots; slalom and optional canopy shortcuts.
6. **Redshift Badlands** — rust-red desert planet, dust devils, eroded arches and buried machinery; crosswinds and ridge dives.
7. **Nacre City** — vertical alien megacity above cloud layers, skybridges and holographic traffic; layered routes and moving shutters.
8. **Pelagic Europa** — under-ice ocean world with transparent ice ceiling, pressure vents and luminous aquatic life; tunnel navigation and current boosts.
9. **Shardbelt Run** — asteroid belt with rotating rock clusters, mining platforms and debris streams; moving hazards and risk/reward lines.
10. **Helios Gate** — monumental solar gate above a star-facing planet, lens structures and solar flares; Chapter I skill check with readable timing.

### Chapter II — Hostile territories (11–20)
11. **Obsidian Rift** — fractured black-glass planet, deep crevasses and glowing magma seams; split routes and controlled dives.
12. **Tempest Crown** — gas giant upper atmosphere, enormous storms and lightning towers; turbulent air lanes and wind timing.
13. **Titanium Citadel** — alien defense fortress built into a moon, rotating shields and blast doors; timing and controlled combat exposure.
14. **Prism Expanse** — crystal desert under twin suns, refractive light bridges and mirrored canyons; visual deception with fair readable cues.
15. **Gravitas Well** — research station near a gravity anomaly; curved flight paths, lift zones and short gravity inversions.
16. **Vesper Ringworks** — huge ring habitat with rotating spokes, maintenance tunnels and exterior bypasses; moving geometry and route choice.
17. **Mycelium Deep** — subterranean alien cavern with giant luminous fungal structures and spore clouds; tight slalom and visibility management.
18. **Nova Scar** — damaged moon near a stellar eruption, falling fragments and plasma vents; dynamic hazards with safe warning windows.
19. **Eclipse Bazaar** — abandoned trading city on a tidally locked world, suspended platforms and alien towers; multi-level shortcuts and precision gates.
20. **Event Horizon Run** — research array at the edge of a black-hole lensing field; visual distortion kept cosmetic, with physically fair collision lanes.

### Chapter III — Anomaly frontier (21–30)
21. **Quantum Reef** — floating mineral reefs in a nebula; shifting but clearly telegraphed gates and boost currents.
22. **Chronos Array** — ancient orbital clockwork megastructure; synchronized rotating rings and timed passages.
23. **Phantom Nebula** — dense colored nebula with silhouettes, ion clouds and beacon corridors; navigation by clear lights and route markers.
24. **Leviathan Graveyard** — colossal fossilized alien megastructures drifting in space; scale changes, arch tunnels and debris.
25. **Solar Furnace** — close stellar orbit with heat shields, solar collectors and flare shelters; fast shelter-to-shelter routing.
26. **Fracture Dimension** — fractured moon with floating terrain plates and unstable-looking but deterministic crossings; precision and air-control challenge.
27. **Ark of the Ancients** — vast alien ark, interior hangars, rotating chambers and exterior hull runs; varied multi-stage set pieces.
28. **Magnetar Passage** — magnetic star environment with charged debris and electromagnetic barriers; timing, lateral control and shield windows.
29. **The Silent Singularity** — dark orbital structure with gravitational lens rings and collapsing light bridges; high-skill precision finale qualifier.
30. **Galactic Crown** — ultimate championship course spanning a planet, orbital megastructure, asteroid field and nebula gate; multi-phase final exam combining learned mechanics.

## Track design rules

- Every track gets its own route spline/waypoint plan, environment kit, preview art, sky/lighting setup, encounter mix, music/ambience identity, and difficulty profile.
- No two tracks may share the same dominant visual silhouette or the same three-mechanic encounter combination.
- Use three to four signature mechanics per track, introduced clearly before being combined.
- Every hazard needs a readable telegraph, a fair collision envelope, and enough reaction time at expected aircraft speed.
- Optional routes should create meaningful risk/reward decisions; a shortcut must not be the only viable route to finish.
- Scenic objects stay outside the flight envelope unless explicitly implemented and tested as gameplay hazards.
- Replace visibly boxy placeholder geometry with designed silhouettes, bevels/curves, coherent PBR materials, lighting, and optimized instancing. Avoid expensive geometry that causes frame-time spikes.

## Pickups and combat

- Hard cap: **no more than 4 track missile pickups on any map**.
- Configure pickup count per track and difficulty; never silently exceed the cap through duplicated encounter spawns.
- Missile pickups should be integrated into deliberate flight challenges (high climb, low dive, asteroid threading, or optional tunnel route) with clear visual affordances.
- Coins use a coherent collectible design, readable pickup radius, satisfying magnetic/collection animation, and distinct audio feedback.
- Missile pickup design must be visually distinct from coins and from live enemy projectiles.
- Keep weapon capacity and track pickup count as separate limits; HUD must show both accurately.
- Differentiate launch, lock-on, near miss, impact, shield break, armor depletion, smoke, and fire feedback. Player and rival impacts need distinct readable reactions.
- Prevent unavoidable chain hits; test homing, cooldowns, damage windows, and recovery time.

## Aircraft, handling, stunts, and audio

- Rework all aircraft toward believable futuristic racing interceptors: distinct silhouettes, cockpit/canopy, intakes, wing geometry, nozzle layout, landing/armor details, and individualized exhaust/plume effects.
- Do not give every aircraft the same flame. Use aircraft-specific nozzle shapes, plume color/length/segmentation and boost behavior.
- Improve acceleration, drag, banking, pitch response, inertia, boost, airbrake, collision recovery and camera follow as one tuned flight model.
- Add controlled stunt inputs (barrel roll/roll, flip where safe, optional trick scoring) without compromising core steering or making tricks mandatory for basic completion.
- Jet audio must respond continuously to throttle, speed, boost and damage; add Doppler pass-bys, weapon and environment layers. Avoid a repetitive fan-like loop.
- Preserve accessibility: adjustable sensitivity, remappable/clearly explained controls, reduced camera shake option, and readable HUD.

## Difficulty and validation

- Raise challenge moderately through route precision, timing, and optional risk—not unfair speed spikes or invisible hazards.
- Keep a deterministic balance test for all 30 tracks and verify every required mission is completable with its intended progression aircraft.
- Validate missile cap, coin placement, checkpoint/finish reachability, collision alignment, pickup reachability, and AI fairness.
- Run TypeScript/lint, regression tests and production build after each coherent implementation batch; then perform browser playtests at desktop and mobile aspect ratios.
- Automated simulation is not a replacement for human playtesting.

## CrazyGames readiness

- Audit the existing SDK integration, game lifecycle, pause/resume, focus handling, loading flow, and ad-safe integration points.
- Verify browser fullscreen/responsive behavior, keyboard and touch controls, persistence behavior, and no mandatory sign-in.
- Optimize startup bundle, texture sizes, draw calls, shadows, particles, and frame pacing on mid-range hardware.
- Prepare original game icon, capsule/thumbnail, screenshots, concise description, and a stable public build for review.
- Passing this checklist does not guarantee platform acceptance; final review is controlled by CrazyGames.

## Implementation constraints

- Work directly on the repository's `main` branch as requested.
- Do not create branches or pull requests.
- Preserve existing progress/save compatibility where practical; if IDs or save schemas change, add explicit migration logic.
- Do not claim a feature is complete until code, tests, and runtime behavior have been checked.


## Implementation progress — 26 December 2026

Changes have been committed directly to `main`; no new branch or pull request was created.

### Maps
- All 30 map definitions now have Space Era names, region tags, descriptions, revised palettes, and English localization.
- All 30 map-selection entries now point to unique Space Era preview artwork. The current set consists of one generated raster WebP cover for Lumen Frontier and 29 procedural SVG previews; these are functional previews, not the final set of bespoke photorealistic map renders.
- Non-orbital maps receive a distant planetary backdrop; orbital themes retain their dedicated orbital scene.
- Chapter I and II received dedicated alien flora / mycelium 3D environment props and refreshed landmark signatures. Chapter III landmark signatures were also rethemed.
- Existing route encounter blueprints remain in place for now; they still provide three distinct active mechanics per map, but the new gravity/anomaly mechanics and route-specific playtesting remain future work.

### Pickups and balance
- The collectible track missile count is capped at four.
- Aircraft missile rack capacities remain at or below four.
- Chapter II test expectations were updated to enforce the new four-missile maximum.

### Aircraft and audio
- All ten aircraft received Space Era names, designations, palette, exhaust colors, and new selection-card artwork.
- Player aircraft dispatch now sends all ten definitions through the modern jet rig; Iskra and Korsar-X have dedicated geometry paths instead of the former starter propeller rigs.
- Exhaust nozzle spacing, radius, and flattened/round profiles vary by aircraft; the ten exhaust colors are distinct.
- The first two aircraft have new turbine audio profiles; all ten are intended to use jet-engine audio rather than propeller modulation.

### Not yet complete
- Latest full CI validation after the current aircraft changes and browser playtesting.
- Verify that rival, podium, and preview render paths all use the new aircraft rigs.
- Tune flight inertia, lift/drag, banking, stunt controls, and camera response.
- Replace the 29 procedural map covers with bespoke high-resolution raster renders.
- Further redesign coin and missile pickup meshes, rocket launch/hit reactions, and obstacle geometry where blocky artifacts remain.
- Complete CrazyGames SDK, performance, mobile, and submission-readiness audit.

## Visual balance and full-rebuild acceptance rules (owner clarification, 2026-12-26)

### Lighting and composition — mandatory

- The scene must remain bright, colorful, and readable. Space atmosphere is not a license to crush exposure, black out aircraft materials, or make the whole course uniformly dark.
- Planet and environment illumination set the visual brightness reference. Aircraft hulls, wings, engine nacelles, and cockpit must remain clearly readable against the environment, with visible material separation and controlled specular highlights.
- Use a deliberate key / fill / rim arrangement. Preserve shadow detail in dark materials; use ambient/environment fill so the unlit side of the aircraft never collapses to featureless black.
- Keep bloom restrained. Brightness must come from balanced lighting, albedo, reflections, and composition—not from excessive emissive glow or a global dark grade.
- Every map needs a clear visual hierarchy: readable flight corridor first, aircraft second, signature landmark third, decorative particles last. Keep strong foreground/midground/background separation and deliberate negative space.
- Each map must have its own lighting direction, palette, atmospheric depth, and focal composition while preserving the same overall readability standard.

### Rebuild the course, do not reskin it

- Do not reuse the old Three.js obstacle set or its collision archetypes as the design foundation. Recoloring, resizing, rotating, or wrapping old arches, generic square gates, tunnels, ridges, doors, or wall-runs in new materials does not count as a new map.
- Remove legacy obstacle geometry and create new map-specific set pieces with distinct silhouettes, construction logic, animation, route choices, and collision envelopes.
- A map is accepted as rebuilt only when its route rhythm, obstacle sequence, optional branches, landmark composition, and gameplay geometry are independently designed—not merely when its sky, planet, or map-card image changes.
- Use the committed high-resolution map concept images as art-direction references where they exist. They guide palette, scale, landmarks, and lighting; they are not substitutes for actual 3D geometry or playable collision design.
- Validate the finished scene in the gameplay camera at race speed. A beautiful static concept is not sufficient if the route, aircraft, hazards, or pickup markers become hard to read in motion.

### Acceptance gate

A map cannot be marked complete until it passes all of these checks: (1) no legacy obstacle archetypes remain in its active route, (2) its dominant challenge combination is unique across all 30 maps, (3) the main route is physically passable with all 10 aircraft, (4) optional reward routes are genuinely optional, (5) rocket markers are visible and directionally clear, and (6) the aircraft and planet remain readable under the map's final lighting.
