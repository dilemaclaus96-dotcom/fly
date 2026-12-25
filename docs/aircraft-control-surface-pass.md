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
