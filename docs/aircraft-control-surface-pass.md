# Aircraft control-surface and exhaust detail pass

Branch: `redesign/baseline-2026-12-24`

## Implemented

- All 10 aircraft rigs now expose hinged trailing-edge aileron pivots. The two propeller aircraft use the shared control-surface builder; the eight jet aircraft use planform-specific placement, including the forward-swept and delta-wing variants.
- Player ailerons animate against the live roll input. Rival aircraft built through the shared silhouette rig also receive hinged ailerons and follow their roll pose. The surfaces are separate from the main wing meshes, so the existing aircraft silhouettes and flight/collision model remain unchanged.
- Jet exhaust nozzles now include a segmented 12-petal titanium sleeve and an exit retaining ring. The petals are built into one geometry per nozzle rather than one draw call per petal.
- Afterburner plume length and brightness now respond to speed and boost state, with a stronger, longer plume under boost.
- Existing aircraft-specific hulls, canopies, intakes, wing planforms, liveries, and afterburner plumes are retained.

## Scope and validation

- No aircraft handling values, hitboxes, weapon mounts, missile capacity, or race progression were changed.
- The new ailerons are visual control surfaces only; they do not add collision geometry.
- GitHub Actions validates TypeScript, regression tests, and the production bundle. This does not replace visual browser testing at race speed, across all aircraft, quality settings, and mobile devices.
- Exhaust and aileron placement still need an in-game visual pass to confirm there is no clipping or silhouette interference.


## Combat damage and hangar selection pass

- Existing deterministic damage thresholds are preserved and explicitly regression-tested: armor at zero produces a persistent dark smoke trail while the aircraft is alive; fire becomes eligible strictly below 50% hull HP and flickers across engine, wing, and tail hardpoints.
- Fire hardpoints now shed dark soot from the actual damaged zone as well as the flame burst, instead of routing all smoke from one central tail point.
- Enemy homing missile impacts on the player now trigger a short 0.52-second impact time-dilation, player-focused camera pull, and a dedicated directional layered impact sound. This is a brief hit reaction, not the rival missile kill-cam.
- The hangar's selected aircraft frame now uses electric blue instead of white, with a stronger 1.09x card scale and blue glow to make the active choice unmistakable.
