# Chapter 1 environment pass: Maps 1–3

This pass adds readable, map-specific 3D landmarks to the first three onboarding tracks without changing their spline routes, encounter counts, reward tables, or collision rules.

## Map 1 — Solar Canyon

- Keep the existing spline-following turquoise river and two waterfall landmarks below the flight corridor.
- Keep the distant aerospace service bridges and carved stone arch as skyline scenery.
- Bridge encounter collision now follows the curved underside of the actual extruded arch; the amber trim sits on the deck crest, not through the opening.
- Optional missile caves remain off the centerline and are not required to finish.

## Map 2 — Military Airbase

- Add three large arched aircraft hangars at alternating sides of the runway.
- Add a control tower with a glass observation band and radar dish.
- All new structures are visual-only and placed approximately 218–270 world units from the spline centerline, well outside the playable corridor.
- Keep runway strip and approach lights; the military-base biome is not a water-surface map, so low-dive drag, spray and water-warning styling are disabled.

## Map 3 — Alpine Pass

- Add a high cableway crossing the valley with two support pylons and three gondola cabins.
- Keep the cable and cabins approximately 160–188 units above the local course spline; they are skyline scenery, not obstacles.
- Existing forest river, alpine terrain, pine stands and encounter logic remain intact.

## Regression coverage

- The landmark tests build real Three.js groups from a sample Catmull–Rom course.
- They verify expected hangar/tower/pylon/gondola counts and check the cable cars remain high above the local flight corridor.
- These tests do not replace browser playtesting: final visual placement, clipping, collision feel and FPS still require runtime verification.

## Scope discipline

No new collision volumes, mission requirements, pickups, or economy rewards are introduced by this environment pass. The three maps retain their current course lengths, race pacing, and chapter unlock structure.
