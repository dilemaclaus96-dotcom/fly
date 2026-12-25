# Map 01 — Solar Canyon: redesign brief

Status: concept approved for prototype work  
Target branch: `redesign/baseline-2026-12-24`  
Existing map id: `canyon`

## Existing implementation (source audit)

- Chapter 1, track 1; free map; difficulty tier 1.
- Course length: 6,800 m; target duration label: ~45 sec; 20 rings.
- Mission: collect 8 Flys coins; mission bonus: 90 Flys.
- Podium rewards: 170 / 115 / 75 Flys.
- Current encounter blueprint: 3 `blocked_climb_ridge`, 3 `bridge_underpass_skim` and 3 optional `tunnel_shortcut_missile` side caves; no moving obstacles; gap scale 1.12.
- World theme is `canyon`; existing sky variant is `canyon`.
- Current map artwork is reused from the canyon card art; this concept is a separate art-direction reference, not a replacement for the 3D scene.

## New art direction

A cinematic desert canyon with a clear sense of scale and layered depth:
- Tall, sculpted red sandstone walls, natural arches, distant mesas and atmospheric haze.
- A deep ravine with a river and occasional waterfalls far below the flight corridor.
- Industrial aerospace structures integrated into the landscape: a heavy bridge, beacon pylons and a carved, cyan-lit side tunnel.
- Strong warm/cool contrast: sunlit orange rock against restrained cyan navigation lights.
- The player aircraft must remain the visual hero: readable silhouette, bright but controlled afterburner, crisp rim lighting and visible separation from the background.
- Keep the racing route legible. Avoid filling the whole screen with particles, rings or HUD decoration.

## Proposed race rhythm

1. **Launch / establish scale (0–15%)** — open canyon vista, broad flight lane, first coin line and a readable natural arch.
2. **Climb test (15–32%)** — one obvious ridge crest with a safe readable flight-over route; teach vertical control without a surprise collision.
3. **Bridge sequence (32–50%)** — approach and skim beneath a massive bridge. Clear warning lights and enough sightline to react.
4. **Risk/reward branch (50–72%)** — main route stays wide and safe; optional side tunnel is tighter and contains a tactical reward. The tunnel must have a visible entrance and exit and must not be required to finish.
5. **Rockfall / slalom (72–88%)** — readable falling-rock sequence with gaps that remain physically passable.
6. **Finish reveal (88–100%)** — widen the canyon, show the finish gate early, and give the player a strong final speed run.

## Gameplay and fairness constraints

- The main route must remain finishable without firing a missile.
- Optional missile rewards must never be required to complete the race.
- Do not increase the starting missile count for this beginner track as part of the visual redesign.
- Keep the first map forgiving: teach one new skill at a time and provide clear visual anticipation before hazards.
- Every obstacle needs a tested collision envelope, a visible safe passage and enough approach distance at the expected speed.
- Preserve the existing coin mission and rewards unless simulation demonstrates a concrete balance problem.
- The optional branch should reward risk with a missile or coin bonus, not gate progress.

## Prototype acceptance checks

- The aircraft reads clearly against sky, cliffs and bridge from the gameplay camera.
- Canyon walls, arches, river depth and bridge are actual 3D scene geometry; concept art is reference only.
- The race has a visible vertical climb, under-bridge passage and optional side route.
- No required path depends on ammunition.
- Existing controls, HUD, save data, race completion and CrazyGames lifecycle remain intact.
- Run the TypeScript check, build, and the existing deterministic economy/balance tests before proposing a merge.
- Compare low/medium/high rendering paths and check that the scene does not cause a major FPS regression.

## Reference image

The generated concept image for this map is maintained as a separate visual reference in the design conversation. It is not yet committed as a repository asset.

## Prototype implementation status

### Implemented in the prototype branch

- The canyon already uses a continuous generated 3D terrain mesh following the course spline; this remains the physical landscape rather than a background image.
- Added a spline-following river surface and two waterfall landmarks below the flight corridor. They are visual scenery only and do not create new collision volumes.
- Reworked the first map encounter mix to exactly **9 set pieces**, matching the tier-1 difficulty profile: 3 ridge climbs, 3 bridge underpasses and 3 optional side-cave shortcuts.
- All three encounter types are static on this beginner map. The player gets readable, repeatable approach patterns rather than moving hazards.
- The three canyon bridges are lowered close to the flight line and progressively deepen; the normal center-height approach contacts the deck envelope, while each controlled downward move clears the arch and earns the underpass reward.
- Side-cave shortcuts contain a missile reward visual; the main course remains finishable without entering a cave or firing a missile.
- The side-cave ridge now sits on the outer flank, leaving the center flight lane open; its visual crest is aligned to the collision height so the high-clearance route matches what the player sees.
- Existing course length (6,800 m), 20 coin gates, 8-coin mission, 2 track missile pickups and podium rewards are unchanged.

### Balance intent

| Element | Prototype target | Reason |
|---|---:|---|
| Set pieces | 9 | Matches tier-1 obstacle profile |
| Ridge climbs | 3 | Introduces vertical control with recovery space |
| Bridge underpasses | 3 | Teaches low-line precision |
| Optional cave routes | 3 | Risk/reward choice; never mandatory |
| Moving obstacles | 0 | Predictable first-map learning curve |
| Coin gates | 20 | Existing mission asks for 8 (40%) |
| Track missile pickups | 2 | Beginner allocation; not required for completion |
| Course length | 6,800 m | Preserves current race pacing target |

### Validation still required

Added `.github/workflows/quality.yml` to run the locked Bun install, `bun run lint`, `bun run test` and `bun run build` on pushes to `main` / `redesign/**` and pull requests to `main`. GitHub Actions passed locked dependency installation, `bun run lint`, `bun run test` (46/46) and `bun run build` on commit `425c3bd09e5b1780813d046ebb7f273e25a51571`. The test suite explicitly checks the Solar Canyon cave missile reward, opposite-flank ridge collision, clear center route, and the bridge's upper deck, underpass and support-pier collision bounds. These are deterministic code-level checks; actual in-browser collision feel, waterfall placement and low-end GPU frame rate still need visual/runtime validation. The balance values above remain design targets, not measured player telemetry.
