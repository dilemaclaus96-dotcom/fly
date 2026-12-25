# 30-track signature landmark pass

This pass gives every track a readable 3D identity without adding new collision volumes or changing race logic.

## Tracks 1–3

- **Solar Canyon:** river, waterfalls, distant aerospace bridges and stone arch; curved bridge collision matches the visible arch opening.
- **Military Airbase:** three arched hangars and a radar control tower outside the runway corridor.
- **Alpine Pass:** elevated cableway with two pylons and three gondolas above the local flight envelope.

## Tracks 4–30

Each later track now receives a dedicated elevated skyline silhouette keyed by its map ID:

| Track | Signature |
|---|---|
| 4 Glacier | Crystal cluster |
| 5 Sunset City | Three-tier pagoda |
| 6 Sahara | Sunlit obelisk |
| 7 Neon City | Neon skyline |
| 8 Storm Sea | Airship |
| 9 Volcano | Magma vent |
| 10 Stratosphere | Orbital ring and solar panels |
| 11 Red Mesa Rally | Canyon arch |
| 12 Iron Fortress | Fortified bastion |
| 13 Pine Avalanche | Alpine spires |
| 14 Aurora Drift | Aurora crystal cluster |
| 15 Crimson Pagoda | Crimson pagoda |
| 16 Mirage Dunes | Desert obelisk |
| 17 Cyber Grid | Holographic skyline |
| 18 Maelstrom Dive | Storm airship |
| 19 Magma Ridge | Magma vent |
| 20 Solar Ring | Orbital ring and solar panels |
| 21 Obsidian Canyon | Obsidian arch |
| 22 Bunker Gauntlet | Heavy fortress |
| 23 Thunder Peaks | Thunder spires |
| 24 Frostbite Chasm | Large ice crystals |
| 25 Amber Metropolis | Amber pagoda |
| 26 Sirocco Sprint | Sirocco obelisk |
| 27 Midnight Overdrive | Night skyline |
| 28 Kraken Trench | Deep-sea airship |
| 29 Inferno Core | Inferno vent |
| 30 Zenith Orbit | Zenith orbital ring |

## Placement and gameplay constraints

- Signature landmarks are placed at a lateral offset of 252 world units from the spline centerline and elevated 180–285 units above the local route.
- They are scenic silhouettes, not gates, obstacles, pickups, or collision volumes.
- Existing route geometry, encounter counts, race length, missions, rewards, unlocks and economy are unchanged by this pass.
- The 27-track regression test checks that each later map receives its own named, multi-part 3D landmark above the flight envelope. Separate tests cover the first three tracks.

## Validation boundary

GitHub Actions runs locked dependency installation, lint, TypeScript checks, regression tests and production build. These checks pass on the current code commit. Browser playtesting is still needed to inspect actual composition, occlusion, clipping and FPS on all maps.
