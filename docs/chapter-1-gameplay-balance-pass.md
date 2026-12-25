# Chapter I gameplay and balance pass (Maps 1–10)

Status: code-level configuration and regression coverage updated; browser/runtime playtesting remains open.

## Encounter progression

| Map | Identity | Tier | Set pieces | Encounter mix |
|---:|---|---:|---:|---|
| 1 | Solar Canyon | 1 | 9 | 3 ridge climbs, 3 bridge underpasses, 3 optional missile caves |
| 2 | Military Airbase | 2 | 13 | 4 hangar-side tunnels, 5 overpasses, 4 AA flak encounters |
| 3 | Alpine Pass | 3 | 14 | 6 roller crests, 4 optional tunnels, 4 wall-boost runs |
| 4 | Arctic Glow | 3 | 15 | 6 razor slots, 5 jetstreams, 4 wall-boost runs |
| 5 | Sunset Metropolis | 4 | 15 | 5 bridge underpasses, 6 razor slots, 4 wall-boost runs |
| 6 | Sahara Winds | 4 | 16 | 6 razor slots, 5 ridge climbs, 5 wall-boost runs |
| 7 | Neon City | 5 | 16 | 6 blast-door sequences, 5 optional tunnels, 5 wall-boost runs |
| 8 | Storm Airships | 5 | 17 | 5 bridge underpasses, 6 blast-door sequences, 6 AA flak encounters |
| 9 | Ashen Caldera | 6 | 18 | 6 ridge climbs, 6 optional tunnels, 6 blast-door sequences |
| 10 | Orbital Station | 7 | 18 | 7 blast-door sequences, 6 moving solar slots, 5 jetstreams |

The density progression is deliberately stepped rather than linear: 9, 13, 14, 15, 15, 16, 16, 17, 18, 18. The first map remains a readable onboarding track. Map 10 gets the highest Chapter I difficulty tier, more active solar-slot motion and a slightly tighter energy-door rhythm without adding extra obstacle spam.

## Missile pacing

Standard track pickup counts for Maps 1–10 are:

`2, 2, 3, 3, 3, 3, 3, 4, 4, 4`

- The first chapter never spawns more than four standard track pickups on a map.
- Aircraft missile racks remain capped at their configured two- or four-missile capacity.
- Optional cave rewards refill an open hardpoint only; they do not overfill the rack.
- Track pickups are temporary race ammo and do not increase persistent Hangar stock.
- Map 6's collect-two-missiles mission has at least two standard pickups available.

## Map-specific corrections

- Map 2 retains the legacy `emerald_bay` save ID, but its current biome is an abandoned military airbase. It is no longer treated as a water-surface map for low-dive drag, spray and missile warning colors.
- Map 3 remains a water-risk map because its alpine course is built around a mountain lake.
- Map 10 is now tier 7, above Map 9's tier 6, and its solar-slot / blast-door challenge parameters reflect the Chapter I finale.

## Fairness constraints

- No Chapter I set-piece blueprint marks an encounter as an unavoidable lethal gate.
- Side tunnels are optional rewards; the main course line remains available without collecting or firing missiles.
- Missile pickup collection is capped by each aircraft's actual rack capacity.
- Storm Sea keeps its underwater dive and steep climb-out corridor clear of conflicting set pieces.
- Bridge underpass collision follows the curved visible arch opening; visual trim does not cross the flight opening.

## Validation boundary

The regression suite checks encounter counts, mission feasibility, missile pickup pacing, rack caps, obstacle collision rules and the Chapter I tier progression. GitHub Actions runs TypeScript checks, deterministic regression tests and a production build. These checks do not establish in-browser visual composition, real collision feel, mobile touch handling or FPS; those still require runtime playtesting.
