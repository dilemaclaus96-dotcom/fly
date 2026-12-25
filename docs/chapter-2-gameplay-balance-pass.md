# Chapter II gameplay and balance pass (Maps 11–20)

Status: encounter configurations, mission feasibility simulation and regression coverage updated. Browser/runtime playtesting remains open.

## Encounter progression

| Map | Track | Set pieces | Encounter mix | Design rhythm |
|---:|---|---:|---|---|
| 11 | Red Mesa Rally | 19 | 7 ridge climbs, 6 roller crests, 6 optional missile tunnels | Alternating vertical climbs, fast crest launches and risk/reward cave cuts |
| 12 | Iron Fortress | 20 | 7 blast-door gates, 7 AA flak encounters, 6 optional missile tunnels | Heavy hangar shutters, moving flak and tactical side routes |
| 13 | Pine Avalanche | 20 | 7 roller crests, 7 razor slots, 6 jetstreams | Snow-peak drops, banked precision cuts and speed-stream rewards |
| 14 | Aurora Drift | 21 | 8 razor slots, 7 wall boosts, 6 jetstreams | Ice-canyon wing-bank precision with optional wall-hugging speed lines |
| 15 | Crimson Pagoda | 21 | 7 bridge underpasses, 7 AA flak encounters, 7 blast doors | Rooftop dives beneath moon arches, flak dodges and closing gates |
| 16 | Mirage Dunes | 22 | 8 roller crests, 7 ridge climbs, 7 jetstreams | Sand-ramp jumps and rolling crests with high-speed desert air currents |
| 17 | Cyber Grid | 22 | 8 blast doors, 7 wall boosts, 7 optional missile tunnels | Neon megacity shutter gauntlet with banked bypasses and hidden tunnels |
| 18 | Maelstrom Dive | 22 | 7 bridge underpasses, 8 AA flak encounters, 7 roller crests | Underwater carrier passages, naval flak and a demanding climb back to open air |
| 19 | Magma Ridge | 23 | 8 ridge climbs, 8 blast doors, 7 optional missile tunnels | Basalt ridges and hot industrial shutters; magma remains a lethal surface hazard |
| 20 | Solar Ring | 23 | 8 razor slots, 8 wall boosts, 7 contracting station shutters | Chapter finale: precision orbital cuts, banked solar walls and closing station gates |

Set-piece density rises from 19 to 23, but the number of distinct mechanics stays at three per map. The interleaver spreads those mechanics along the course rather than placing long blocks of the same obstacle back-to-back.

## Chapter II missile pacing

Standard track pickup counts for Maps 11–20 are:

`4, 4, 4, 4, 5, 5, 5, 5, 5, 5`

- The global track pickup cap remains five.
- Aircraft racks remain capped at their configured two- or four-missile capacity.
- Optional tunnel rewards do not become mandatory finish requirements.
- Map 12's two-rival mission is optional; the race itself remains finishable without firing a missile.
- Map 18's collect-two-missiles mission has five standard track pickups scheduled, leaving room for missed pickups and a rack that must first be fired to create space.

## Targeted tuning

- **Maelstrom Dive:** the storm route retains moving AA mines, but their lateral/vertical drift amplitude and speed are reduced. The intent is to preserve pressure while keeping the underwater tunnel and steep escape climb readable.
- **Solar Ring:** the former jetstream set-piece group is replaced by seven contracting station shutters. The final mix is now razor slots, solar wall boosts and blast shutters; the gap scale is eased from 0.91 to 0.93 so the new finale is demanding without relying on an unnecessarily narrow corridor.
- The storm-route generator continues to move underpasses, blast doors and roller crests away from the underwater seabed tunnel and the steep escape pull-up lane.
- The 3D environment pass already gives Maps 11–20 their own elevated signature landmarks: canyon arch, fortress, alpine spires, aurora crystals, pagoda, desert obelisk, neon skyline, storm airship, magma vent and orbital ring.

## Mission and fairness checks

The deterministic career-matched ace simulation now runs every Map 11–20 with the expected Chapter II aircraft progression and armor upgrades, then checks that the actual simulated result completes that map's configured mission. This covers:
- Map 11 coin collection;
- Map 12 rival takedowns;
- Map 13 boost time;
- Map 14 clean stunts;
- Map 15 near misses;
- Map 16 clean finish;
- Map 17 armor retention;
- Map 18 missile collection;
- Map 19 clean stunts;
- Map 20 first-place finish.

Regression checks also lock the exact 19–23 set-piece progression, missile pickup counts, storm dive/escape waypoints, readable storm flak drift, and the Solar Ring shutter encounter mix.

## Validation boundary

GitHub Actions passed locked dependency installation, TypeScript/lint, deterministic regression tests and production build on the Chapter II code commit. The simulation is deterministic and useful for balance regression, but it is not a substitute for human playtesting. Browser testing is still required for timing feel, readability at speed, visual/collision alignment, mobile controls and FPS.
