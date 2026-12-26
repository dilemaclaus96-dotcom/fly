# Babylon.js world and aircraft art direction

This document is the visual acceptance contract for the final Babylon.js-only renderer. The legacy Three.js renderer is temporary migration source, not a target. Babylon is not yet the production default until full feature parity is reached.

## World identity

Every track is a specific environment, not a shared space background with a different tint. The map selector, catalog IDs, map waypoints and Babylon scene share the same source data.

| Map | World identity | Primary visual signature |
|---:|---|---|
| 01 | Lumen basalt islands | Floating mesas, fractured mineral blades and luminous faults |
| 02 | Ash volcanic moon | Obsidian calderas and magma vents |
| 03 | Astra orbital shipyard | Dry docks, cranes and assembly gantries |
| 04 | Cryo crystal moon | Ice needles, transparent walls and aurora |
| 05 | Eden bioluminescent ecology | Giant spores, living roots and glowing falls |
| 06 | Redshift desert | Erosion fins, fractured mesas and dune ridges |
| 07 | Nacre vertical city | Glass towers, elevated bridges and aerial lanes |
| 08 | Europa under-ice ocean | Ice roof, hydrothermal vents and abyssal light |
| 09 | Shard mining belt | Broken asteroid masses and refinery platforms |
| 10 | Helios orbital gates | Solar collectors and layered transit rings |
| 11 | Obsidian rift | Black-glass canyon walls and violet fault lines |
| 12 | Storm Crown gas giant | Atmospheric bands, storm eye and lightning towers |
| 13 | Titanium citadel | Fortress bastions, shields and armored passages |
| 14 | Prism expanse | Crystal desert and refracting light bridges |
| 15 | Gravity well | Lensing rings and suspended lift platforms |
| 16 | Vesper ring works | Massive habitat ring and radial spokes |
| 17 | Mycelial depths | Open fungal asteroid groves, branching roots and spore clouds |
| 18 | Nova scar | Wreckage, torn sails and flare fragments |
| 19 | Eclipse bazaar | Suspended market terraces and magma canals |
| 20 | Event horizon | Black hole, accretion disk and photon ring |
| 21 | Quantum reef | Branching mineral coral structures |
| 22 | Chronos array | Rotating gears and synchronized rings |
| 23 | Phantom nebula | Nebula clouds and derelict silhouettes |
| 24 | Leviathan graveyard | Fossilized vertical ribs, vertebrae and open skeletal fields |
| 25 | Solar furnace | Nearby star, corona and shielded collectors |
| 26 | Broken dimension | Floating terrain slabs and phase gates |
| 27 | Ancient ark | Mothership hull, hangars and docking structures |
| 28 | Magnetar passage | Magnetic coils and charged field lines |
| 29 | Silent singularity | Dark core, molten streams and warped light |
| 30 | Galactic crown | Seven orbital spires and a grand crown halo |

## Aircraft progression

The fleet has ten different base silhouettes. Aircraft 01 and 02 are intentionally simple starter craft. Complexity and performance rise toward 10: sculpted fuselage, airfoil wings, control surfaces, engine ducts, vector nozzles, sensor systems, armor structures, hardpoints and flagship-only aerodynamic details.

1. Iskra — light single-engine starter interceptor.
2. Korsar-X — heavier twin-engine starter raider.
3. Typhoon-Sigma — swept-wing fighter with early active surfaces.
4. Hawk Zenith — delta/canard high-altitude interceptor.
5. Valkyrie Nova — forward-swept experimental craft.
6. Buran — four-engine heavy strike aircraft.
7. Phantom-X — stealth interceptor.
8. Mirage-V — long-body hypersonic needle.
9. Thunder Striker — wide heavy stealth bomber.
10. Sokol Omega — flagship hyperjet with advanced sensors, vector thrust and plasma edge detailing.

## Audio and flight

Babylon reuses the game's existing Web Audio engine rather than replacing it with a generic loop. Aircraft profiles drive tonal engine layers, compressor/noise layers, speed pitch, afterburner, and bank-dependent stereo pan. Audio starts on the first input gesture.

Rapier provides rigid-body integration and collision. The custom flight model still supplies lift, drag, thrust and control torques. It is not a full CFD/aerodynamic simulation; flight tuning still requires hands-on playtesting across all ten aircraft and mobile/desktop targets.

## Asset policy

External code and models are not copied solely because a repository is public. Reuse requires a compatible, verified license and an asset that materially improves this game. The prototype currently uses procedural geometry and the project's existing audio profiles; no third-party plane model has been silently inserted or represented as a custom aircraft.


## Non-negotiable composition and lighting rules

- No architectural arches, arched tunnels, arch-shaped obstacle frames, or recycled arch silhouettes on any map. Do not replace them with a differently colored arch. Open flight corridors must remain visually open.
- Distinguish four lighting domains instead of washing the whole scene with one global setup:
  1. **Space/background:** emissive sky, nebula and starfield; these establish color and depth but do not black out gameplay.
  2. **Planet/celestial bodies:** their own key direction, atmosphere rim, cloud response and terminator; planet emission must not be used as a substitute for readable surface lighting.
  3. **Aircraft:** a dedicated local cool key, warm fill and colored rim restricted to aircraft meshes; preserve hull albedo and metallic reflections so the silhouette stays readable against both bright and dark backgrounds.
  4. **Gameplay geometry:** material-specific roughness/metalness, restrained emissive accents and local bounce; hazards and route edges must separate from the background without turning every surface into a lamp.
- Preserve independent material response and physical flight/collision behavior. Visual effects may not replace flight weight, momentum or collision response.
- Validate each domain independently, then validate the final composite from the actual race camera. A bright planet, a readable aircraft and a dark space backdrop must all coexist without exposure compensation crushing any one of them.
- No global exposure or ambient-light increase is accepted as the sole fix for a dark aircraft or unreadable obstacle. Tune the affected lighting domain and material response directly.
