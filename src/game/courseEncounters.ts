import type { MapDef, MapId, MapTheme } from './airCatalog';
import type { ObstacleLogicSpec, ObstacleMotionType } from './obstaclePhysics';

export type EncounterMechanicKind =
  | 'blocked_climb_ridge'
  | 'tunnel_shortcut_missile'
  | 'roller_crest_hills'
  | 'razor_canyon_slot'
  | 'aurora_shear_weave'
  | 'obsidian_reef_slalom'
  | 'pagoda_lantern_switchback'
  | 'fortress_shield_sweep'
  | 'mycelial_root_weave'
  | 'citadel_fan_blades'
  | 'habitat_spoke_weave'
  | 'nova_wreckage_drift'
  | 'bazaar_terrace_shear'
  | 'event_horizon_shards'
  | 'chronos_gear_planes'
  | 'phantom_beacon_lattice'
  | 'closing_blast_doors'
  | 'bridge_underpass_skim'
  | 'aa_flak_curtain'
  | 'jetstream_slingshot'
  | 'wall_boost_bank';

export const SET_PIECE_CATALOG_21 = [
  'blocked_climb_ridge',
  'tunnel_shortcut_missile',
  'roller_crest_hills',
  'razor_canyon_slot',
  'aurora_shear_weave',
  'obsidian_reef_slalom',
  'pagoda_lantern_switchback',
  'fortress_shield_sweep',
  'mycelial_root_weave',
  'citadel_fan_blades',
  'habitat_spoke_weave',
  'nova_wreckage_drift',
  'bazaar_terrace_shear',
  'event_horizon_shards',
  'chronos_gear_planes',
  'phantom_beacon_lattice',
  'closing_blast_doors',
  'bridge_underpass_skim',
  'aa_flak_curtain',
  'jetstream_slingshot',
  'wall_boost_bank',
  'high_altitude_rocket',
  'danger_surface_rocket',
] as const;

// Backwards-compatible exports for older UI/test imports.
export const SET_PIECE_CATALOG_13 = SET_PIECE_CATALOG_21;
export const SET_PIECE_CATALOG_14 = SET_PIECE_CATALOG_21;
export const SET_PIECE_CATALOG_10 = SET_PIECE_CATALOG_21;

export type SurfaceDangerKind = 'none' | 'water' | 'lava';

export function getMapSurfaceDangerKind(_map: Pick<MapDef, 'id' | 'theme'>): SurfaceDangerKind {
  // All production courses now take place in open space; legacy water/lava floor damage is obsolete.
  return 'none';
}

export interface MapEncounterMix {
  mapId: MapId;
  mapIndex: number;
  chapter: 1 | 2 | 3;
  theme: MapTheme;
  difficultyTier: number;
  counts: Partial<Record<EncounterMechanicKind, number>>;
  motionProbability: number;
  gapScale: number;
}

type BlueprintDef = Omit<MapEncounterMix, 'mapId' | 'mapIndex' | 'chapter' | 'theme' | 'difficultyTier'>;

// At most 3 active encounter mechanics per map; two additional catalog entries describe missile pickup challenge variants.
const MIX_BLUEPRINTS: Record<MapId, BlueprintDef> = {
  // ==================== CHAPTER 1: THRILLING VARIETY (9 onboarding, then 12..18) ====================
  canyon: {
    // Beginner canyon rhythm: readable ridge climbs, open elevated decks,
    // and optional asteroid-scree missile detours. The side channel is a reward route, never a finish gate.
    counts: { blocked_climb_ridge: 3, bridge_underpass_skim: 3, tunnel_shortcut_missile: 3 },
    motionProbability: 0,
    gapScale: 1.12,
  },
  emerald_bay: {
    // Abandoned military airbase: hangar-side shortcut tunnels + runway overpasses + AA flak patrols (3 mechanics)
    counts: { tunnel_shortcut_missile: 4, bridge_underpass_skim: 5, aa_flak_curtain: 4 },
    motionProbability: 0.15,
    gapScale: 1.08,
  },
  alpine: {
    // Mountain peaks: sky roller-coaster "горки" + pine ridge caves + banked speed wall (3 mechanics)
    counts: { roller_crest_hills: 6, tunnel_shortcut_missile: 4, wall_boost_bank: 4 },
    motionProbability: 0.2,
    gapScale: 1.06,
  },
  glacier: {
    // Ice gorge: slanted knife-edge glacier cracks + Antarctica neon square gates + banked ice wall (3 mechanics)
    counts: { razor_canyon_slot: 6, jetstream_slingshot: 5, wall_boost_bank: 4 },
    motionProbability: 0.25,
    gapScale: 1.04,
  },
  sunset_city: {
    // Golden Harbor Metropolis: rooftop crosswind lanes, moving patrol drones and precise skyline cuts.
    // Replaces the repeated bridge set piece with a city-specific aerial route rhythm.
    counts: { aa_flak_curtain: 5, razor_canyon_slot: 6, jetstream_slingshot: 4 },
    motionProbability: 0.34,
    gapScale: 1.03,
  },
  sahara: {
    // Scorching Desert: canyon monolith slots + blocked sand-ramp climbs + desert wall boosts (3 mechanics)
    counts: { razor_canyon_slot: 6, blocked_climb_ridge: 5, wall_boost_bank: 5 },
    motionProbability: 0.3,
    gapScale: 1.02,
  },
  neon_city: {
    // Night Neon Grid: closing cyber blast doors + neon bypass caves + glowing neon wall boosts (3 mechanics)
    counts: { closing_blast_doors: 6, tunnel_shortcut_missile: 5, wall_boost_bank: 5 },
    motionProbability: 0.38,
    gapScale: 1.0,
  },
  storm_sea: {
    // Stormy Naval Corridor: swoop under carrier/bridge spans + closing sea-lock doors + flak mines (3 mechanics)
    counts: { bridge_underpass_skim: 5, closing_blast_doors: 6, aa_flak_curtain: 6 },
    motionProbability: 0.4,
    gapScale: 1.0,
  },
  volcano: {
    // Molten Caldera: blocked basalt ridge climbs + magma shortcut tunnels + closing blast jaws (3 mechanics)
    counts: { blocked_climb_ridge: 6, tunnel_shortcut_missile: 6, closing_blast_doors: 6 },
    motionProbability: 0.44,
    gapScale: 0.98,
  },
  stratosphere: {
    // High Orbit Finale Ch1: closing iris blast doors + razor solar monoliths + ion jetstreams (3 mechanics)
    counts: { closing_blast_doors: 7, razor_canyon_slot: 6, jetstream_slingshot: 5 },
    // Chapter finale: more active solar slots and a slightly tighter energy-door rhythm.
    motionProbability: 0.56,
    gapScale: 0.95,
  },

  // ==================== CHAPTER 2: HIGH-STAKES ESCALATION (19..23) ====================
  red_mesa_rally: {
    counts: { blocked_climb_ridge: 7, roller_crest_hills: 6, tunnel_shortcut_missile: 6 },
    motionProbability: 0.46,
    gapScale: 0.97,
  },
  iron_fortress: {
    // Iron Fortress: independent shield slabs, flak drones and synchronized side shutters.
    counts: { fortress_shield_sweep: 7, aa_flak_curtain: 7, closing_blast_doors: 6 },
    motionProbability: 0.5,
    gapScale: 0.96,
  },
  pine_avalanche: {
    // Titanium Citadel: swept defensive fan blades, staggered flak drones, and an upper jetstream release.
    counts: { citadel_fan_blades: 7, aa_flak_curtain: 7, jetstream_slingshot: 6 },
    motionProbability: 0.52,
    gapScale: 0.95,
  },
  aurora_drift: {
    // Aurora Drift: moving vertical crystal shear fins, banked ion walls and jetstream releases.
    // The new weave replaces another repeated canyon-slot set piece with its own route geometry.
    counts: { aurora_shear_weave: 8, wall_boost_bank: 7, jetstream_slingshot: 6 },
    motionProbability: 0.55,
    gapScale: 0.94,
  },
  crimson_pagoda: {
    // Crimson Pagoda: alternating red terraces, lantern-lit S-turn lanes and flak patrols.
    counts: { pagoda_lantern_switchback: 7, aa_flak_curtain: 7, jetstream_slingshot: 7 },
    motionProbability: 0.56,
    gapScale: 0.94,
  },
  mirage_dunes: {
    // Vesper Ringworks: staggered radial spokes, cargo-shell climbs, and slipstream releases.
    counts: { habitat_spoke_weave: 8, blocked_climb_ridge: 7, jetstream_slingshot: 7 },
    motionProbability: 0.58,
    gapScale: 0.93,
  },
  cyber_grid: {
    // Mycelial Depths: branching living roots form a serpentine corridor beneath giant caps.
    counts: { mycelial_root_weave: 8, wall_boost_bank: 7, jetstream_slingshot: 7 },
    motionProbability: 0.62,
    gapScale: 0.92,
  },
  maelstrom_dive: {
    // Nova Scar: shattered hull debris, flare patrols, and marked escape updrafts.
    counts: { nova_wreckage_drift: 7, aa_flak_curtain: 8, jetstream_slingshot: 7 },
    motionProbability: 0.64,
    gapScale: 0.92,
  },
  magma_ridge: {
    // Eclipse Bazaar: offset vendor terraces and lava-side drops with a protected center line.
    counts: { bazaar_terrace_shear: 8, closing_blast_doors: 8, tunnel_shortcut_missile: 7 },
    motionProbability: 0.66,
    gapScale: 0.91,
  },
  solar_ring: {
    // Event Horizon: gravitational lensing shards, contracting field shutters, and high-speed boost walls.
    counts: { event_horizon_shards: 8, wall_boost_bank: 8, closing_blast_doors: 7 },
    motionProbability: 0.62,
    gapScale: 0.93,
  },

  // ==================== CHAPTER 3: APEX GAMBLE (21..30) ====================
  obsidian_canyon: {
    // Obsidian Canyon: black-glass crystal slalom, aurora shear and open jetstream releases.
    counts: { obsidian_reef_slalom: 9, aurora_shear_weave: 8, jetstream_slingshot: 7 },
    motionProbability: 0.72,
    gapScale: 0.9,
  },
  bunker_gauntlet: {
    // Chronos Array: staggered gear planes, flak timing windows, and shutter beats.
    counts: { chronos_gear_planes: 9, aa_flak_curtain: 8, closing_blast_doors: 7 },
    motionProbability: 0.74,
    gapScale: 0.89,
  },
  thunder_peaks: {
    // Phantom Nebula: beacon triangulation through ghost wrecks, climb breaks, and ion streams.
    counts: { phantom_beacon_lattice: 9, blocked_climb_ridge: 8, jetstream_slingshot: 7 },
    motionProbability: 0.76,
    gapScale: 0.89,
  },
  frostbite_chasm: {
    counts: { razor_canyon_slot: 9, aa_flak_curtain: 9, closing_blast_doors: 7 },
    motionProbability: 0.78,
    gapScale: 0.88,
  },
  amber_metropolis: {
    counts: { bridge_underpass_skim: 8, razor_canyon_slot: 9, roller_crest_hills: 8 },
    motionProbability: 0.8,
    gapScale: 0.88,
  },
  sirocco_sprint: {
    counts: { roller_crest_hills: 9, tunnel_shortcut_missile: 8, wall_boost_bank: 9 },
    motionProbability: 0.82,
    gapScale: 0.88,
  },
  midnight_overdrive: {
    counts: { closing_blast_doors: 9, tunnel_shortcut_missile: 8, aa_flak_curtain: 9 },
    motionProbability: 0.84,
    gapScale: 0.87,
  },
  kraken_trench: {
    counts: { bridge_underpass_skim: 8, closing_blast_doors: 9, aa_flak_curtain: 9 },
    motionProbability: 0.84,
    gapScale: 0.87,
  },
  inferno_core: {
    counts: { blocked_climb_ridge: 9, closing_blast_doors: 9, tunnel_shortcut_missile: 9 },
    motionProbability: 0.86,
    gapScale: 0.87,
  },
  zenith_orbit: {
    counts: { razor_canyon_slot: 10, wall_boost_bank: 10, jetstream_slingshot: 8 },
    motionProbability: 0.88,
    gapScale: 0.86,
  },
};

export function getMapEncounterMix(map: MapDef): MapEncounterMix {
  const bp = MIX_BLUEPRINTS[map.id] ?? MIX_BLUEPRINTS.canyon;
  return {
    mapId: map.id,
    mapIndex: map.index,
    chapter: map.chapter,
    theme: map.theme,
    difficultyTier: map.difficultyTier,
    ...bp,
  };
}

/**
 * Interleaves the <= 3 selected encounter mechanics evenly across the route so the track
 * flows rhythmically without monotonous spam of a single obstacle.
 */
export function buildInterleavedEncounterSequence(
  counts: Partial<Record<EncounterMechanicKind, number>>
): EncounterMechanicKind[] {
  const kinds = (Object.keys(counts) as EncounterMechanicKind[]).filter((k) => (counts[k] ?? 0) > 0);
  const total = kinds.reduce((sum, k) => sum + (counts[k] || 0), 0);
  if (total <= 0) return [];

  const remaining: Record<string, number> = {};
  for (const k of kinds) remaining[k] = counts[k] || 0;

  const result: EncounterMechanicKind[] = [];
  let prevKind: EncounterMechanicKind | null = null;

  for (let i = 0; i < total; i++) {
    let best: EncounterMechanicKind | null = null;
    let bestScore = -1e9;
    const progress = (i + 0.5) / total;

    for (const k of kinds) {
      const rem = remaining[k] || 0;
      if (rem <= 0) continue;
      const targetDone = (counts[k] || 0) * progress;
      const actuallyDone = (counts[k] || 0) - rem;
      const urgency = targetDone - actuallyDone + rem / total;
      const repeatPenalty =
        k === prevKind && kinds.some((o) => o !== k && (remaining[o] || 0) > 0) ? -1.4 : 0;
      const score = urgency + repeatPenalty;
      if (score > bestScore) {
        bestScore = score;
        best = k;
      }
    }

    const chosen = best ?? kinds.find((k) => (remaining[k] || 0) > 0)!;
    remaining[chosen]--;
    result.push(chosen);
    prevKind = chosen;
  }
  return result;
}

/**
 * Generates balanced, readable, high-stakes set-piece specs across all 30 maps.
 * - Max 3 distinct obstacle mechanics per map (9 core mechanics; two catalog entries are pickup challenge variants)
 * - Zero circular stone rings
 * - Preserves storm hydro-tunnel & steep escape pull-up clearance
 */
export function buildMapEncounterSpecs(
  map: MapDef,
  archGapRadiusBase: number,
  damageScale: number
): ObstacleLogicSpec[] {
  const mix = getMapEncounterMix(map);
  const seq = buildInterleavedEncounterSequence(mix.counts);
  const total = seq.length;
  if (total === 0) return [];

  const specs: ObstacleLogicSpec[] = [];
  const tier = map.difficultyTier ?? 1;
  const maxLat = Math.min(20, 11 + tier * 0.95);
  const maxVert = Math.min(8.5, 4.0 + tier * 0.45);

  for (let i = 0; i < total; i++) {
    const kind = seq[i];
    let t = 0.078 + (i / Math.max(1, total - 1)) * 0.855;

    // Storm Sea / Maelstrom Dive / Kraken Trench underwater hydro-tunnel (0.24..0.71) & steep escape climb (0.60..0.72) safety
    if (map.theme === 'storm') {
      if (t >= 0.6 && t <= 0.72) {
        t = i % 2 === 0 ? 0.582 : 0.738;
      }
      if (
        (kind === 'bridge_underpass_skim' || kind === 'closing_blast_doors' || kind === 'roller_crest_hills') &&
        t >= 0.24 &&
        t <= 0.71
      ) {
        t = t < 0.47 ? 0.145 + (i % 3) * 0.028 : 0.76 + (i % 3) * 0.052;
      }
    }

    const sideSign = (i + map.index) % 2 === 0 ? -1 : 1;
    const waveFrac = 0.48 + (((i * 31 + map.index * 17) % 45) / 100);
    const seedPhase = i * 1.37 + map.index * 0.61;
    const rollHash = ((i * 73 + map.index * 41) % 100) / 100;
    const canMove = rollHash < mix.motionProbability;

    if (kind === 'blocked_climb_ridge') {
      // Impassable lower bulkhead blocking up to crestY (+6.8 .. +9.2): forces sharp climb UP over crest!
      const crestY = Number(Math.min(9.5, 6.4 + tier * 0.28).toFixed(2));
      specs.push({
        id: i + 1,
        kind: 'blocked_climb_ridge',
        variant: (i + map.index) % 4,
        t,
        offsetX: 0,
        offsetY: 0,
        gapRadius: crestY,
        pillarRadius: 0,
        pillarTopY: crestY,
        motionType: 'static',
        damageMultiplier: damageScale * 0.9,
        lethal: false,
        resolved: false,
      });
    } else if (kind === 'tunnel_shortcut_missile') {
      // Flanking cliff wall + carved secret side tunnel containing +1 tactical missile!
      const boreR = Number(Math.max(8.2, 10.6 * mix.gapScale - tier * 0.12).toFixed(2));
      const tunnelX = Math.round(sideSign * (15.5 + (i % 2) * 3.0));
      const tunnelY = Math.round(i % 2 === 0 ? 3.5 : -4.0);
      specs.push({
        id: i + 1,
        kind: 'tunnel_shortcut_missile',
        variant: (i + map.index) % 4,
        t,
        offsetX: tunnelX,
        offsetY: tunnelY,
        gapRadius: boreR,
        pillarRadius: 0,
        pillarTopY: 13.5,
        motionType: 'static',
        damageMultiplier: damageScale * 0.9,
        lethal: false,
        resolved: false,
      });
    } else if (kind === 'roller_crest_hills') {
      // Alternating "горки" rollercoaster crests! Flying just above crest (+1..+9) gives speed surge
      const waveTopY = i % 2 === 0 ? 2.5 : -6.5;
      specs.push({
        id: i + 1,
        kind: 'roller_crest_hills',
        variant: (i + map.index) % 4,
        t,
        offsetX: Math.round(sideSign * (5 + waveFrac * 5)),
        offsetY: waveTopY,
        gapRadius: 19.5,
        pillarRadius: 0,
        pillarTopY: waveTopY,
        motionType: canMove && tier >= 5 ? 'oscillate_y' : 'static',
        motionAmp: canMove && tier >= 5 ? 2.4 : 0,
        motionSpeed: 0.9 + tier * 0.05,
        motionPhase: seedPhase,
        damageMultiplier: damageScale * 0.85,
        lethal: false,
        resolved: false,
      });
    } else if (kind === 'razor_canyon_slot') {
      // Dramatic diagonal canyon/glacier crack requiring a knife-edge WING BANK maneuver!
      const halfW = Number(Math.max(8.8, (archGapRadiusBase - 2.6) * mix.gapScale).toFixed(2));
      const tilt = Number((sideSign * (0.48 + (i % 2) * 0.14)).toFixed(2)); // ~28..36 deg bank!
      const motionType: ObstacleMotionType = canMove && tier >= 6 ? 'oscillate_x' : 'static';
      specs.push({
        id: i + 1,
        kind: 'razor_canyon_slot',
        variant: (i + map.index) % 4,
        t,
        offsetX: Math.round(sideSign * maxLat * 0.54 * waveFrac),
        offsetY: 0,
        gapRadius: halfW,
        pillarRadius: 0,
        pillarTopY: 17.5,
        tiltAngle: tilt,
        motionType,
        motionAmp: motionType === 'oscillate_x' ? 3.8 + tier * 0.35 : 0,
        motionSpeed: 1.0 + tier * 0.05,
        motionPhase: seedPhase,
        damageMultiplier: damageScale * 0.92,
        lethal: false,
        resolved: false,
      });
    } else if (kind === 'aurora_shear_weave') {
      // A sequence of vertical aurora fins leaves a moving, readable flight corridor.
      const safeHalfWidth = Number(Math.max(8.2, 10.8 * mix.gapScale - tier * 0.1).toFixed(2));
      const motionType: ObstacleMotionType = canMove ? 'oscillate_x' : 'static';
      specs.push({
        id: i + 1,
        kind: 'aurora_shear_weave',
        variant: (i + map.index) % 4,
        t,
        offsetX: Math.round(sideSign * maxLat * 0.34 * waveFrac),
        offsetY: Number((Math.sin(seedPhase) * 1.8).toFixed(2)),
        gapRadius: safeHalfWidth,
        pillarRadius: 2.2,
        pillarTopY: 36,
        motionType,
        motionAmp: motionType === 'oscillate_x' ? 2.2 + tier * 0.12 : 0,
        motionSpeed: 0.85 + tier * 0.04,
        motionPhase: seedPhase,
        damageMultiplier: damageScale * 0.9,
        lethal: false,
        resolved: false,
      });
    } else if (kind === 'obsidian_reef_slalom') {
      // Black-glass mineral blades alternate around a narrow, readable S-shaped channel.
      const safeHalfWidth = Number(Math.max(6.2, 7.8 * mix.gapScale - tier * 0.08).toFixed(2));
      const laneOffsetX = Number((sideSign * Math.min(3.8, maxLat * 0.22) + Math.sin(seedPhase) * 0.8).toFixed(2));
      specs.push({
        id: i + 1, kind: 'obsidian_reef_slalom', variant: (i + map.index) % 4, t,
        offsetX: laneOffsetX,
        offsetY: Number((Math.cos(seedPhase * 0.7) * 1.2).toFixed(2)),
        gapRadius: safeHalfWidth, pillarRadius: 2.4, pillarTopY: 15.5, pillarBottomY: -15.5,
        motionType: 'static', damageMultiplier: damageScale * 0.96, lethal: false, resolved: false,
      });
    } else if (kind === 'pagoda_lantern_switchback') {
      // The corridor alternates laterally and vertically between independent terrace stacks.
      const safeHalfWidth = Number(Math.max(5.8, 7.2 * mix.gapScale - tier * 0.06).toFixed(2));
      const laneOffsetX = Math.round(sideSign * Math.min(4.2, maxLat * 0.24));
      const laneOffsetY = i % 2 === 0 ? 3.2 : -3.2;
      specs.push({
        id: i + 1, kind: 'pagoda_lantern_switchback', variant: (i + map.index) % 4, t,
        offsetX: laneOffsetX, offsetY: laneOffsetY,
        gapRadius: safeHalfWidth, pillarRadius: 3.2, pillarTopY: 10.5, pillarBottomY: -10.5,
        motionType: 'static', damageMultiplier: damageScale * 0.9, lethal: false, resolved: false,
      });
    } else if (kind === 'fortress_shield_sweep') {
      // Offset armor slabs create alternating high/low apertures without closing the course.
      const safeHalfWidth = Number(Math.max(6.5, 8.3 * mix.gapScale - tier * 0.05).toFixed(2));
      specs.push({
        id: i + 1, kind: 'fortress_shield_sweep', variant: (i + map.index) % 4, t,
        offsetX: Math.round(sideSign * Math.min(3.6, maxLat * 0.2)),
        offsetY: Number((Math.sin(seedPhase) * 2.2).toFixed(2)),
        gapRadius: safeHalfWidth, pillarRadius: 2.6, pillarTopY: 17, pillarBottomY: -17,
        motionType: 'static', damageMultiplier: damageScale * 0.98, lethal: false, resolved: false,
      });
    } else if (kind === 'mycelial_root_weave') {
      // Thick living roots reach inward from both sides; a gently shifting central lane remains open.
      const safeHalfWidth = Number(Math.max(7.0, 8.8 * mix.gapScale - tier * 0.08).toFixed(2));
      const laneOffsetX = Number((sideSign * Math.min(3.6, maxLat * 0.2) + Math.sin(seedPhase) * 1.1).toFixed(2));
      specs.push({
        id: i + 1,
        kind: 'mycelial_root_weave',
        variant: (i + map.index) % 4,
        t,
        offsetX: laneOffsetX,
        offsetY: Number((Math.cos(seedPhase * 0.8) * 1.8).toFixed(2)),
        gapRadius: safeHalfWidth,
        pillarRadius: 2.8,
        pillarTopY: 13.5,
        pillarBottomY: -13.5,
        motionType: 'static',
        damageMultiplier: damageScale * 0.92,
        lethal: false,
        resolved: false,
      });
    } else if (kind === 'citadel_fan_blades') {
      const safeHalfWidth = Number(Math.max(6.7, 8.4 * mix.gapScale - tier * 0.07).toFixed(2));
      specs.push({
        id: i + 1, kind: 'citadel_fan_blades', variant: (i + map.index) % 4, t,
        offsetX: Number((sideSign * Math.min(4.0, maxLat * 0.23) + Math.sin(seedPhase) * 0.55).toFixed(2)),
        offsetY: Number((Math.cos(seedPhase * 0.8) * 1.6).toFixed(2)),
        gapRadius: safeHalfWidth, pillarRadius: 2.4, pillarTopY: 16.5, pillarBottomY: -16.5,
        motionType: 'static', damageMultiplier: damageScale * 0.96, lethal: false, resolved: false,
      });
    } else if (kind === 'habitat_spoke_weave') {
      const safeHalfWidth = Number(Math.max(6.5, 8.1 * mix.gapScale - tier * 0.07).toFixed(2));
      specs.push({
        id: i + 1, kind: 'habitat_spoke_weave', variant: (i + map.index) % 4, t,
        offsetX: Number((sideSign * Math.min(4.4, maxLat * 0.25)).toFixed(2)),
        offsetY: Number((Math.sin(seedPhase * 0.72) * 2.4).toFixed(2)),
        gapRadius: safeHalfWidth, pillarRadius: 2.1, pillarTopY: 14.5, pillarBottomY: -14.5,
        motionType: 'static', damageMultiplier: damageScale * 0.92, lethal: false, resolved: false,
      });
    } else if (kind === 'nova_wreckage_drift') {
      const safeHalfWidth = Number(Math.max(7.5, 9.2 * mix.gapScale - tier * 0.06).toFixed(2));
      specs.push({
        id: i + 1, kind: 'nova_wreckage_drift', variant: (i + map.index) % 4, t,
        offsetX: Number((sideSign * Math.min(5.2, maxLat * 0.29) + Math.cos(seedPhase) * 0.7).toFixed(2)),
        offsetY: Number((Math.sin(seedPhase * 0.6) * 2.8).toFixed(2)),
        gapRadius: safeHalfWidth, pillarRadius: 2.8, pillarTopY: 17, pillarBottomY: -17,
        motionType: 'static', damageMultiplier: damageScale * 0.9, lethal: false, resolved: false,
      });
    } else if (kind === 'bazaar_terrace_shear') {
      const safeHalfWidth = Number(Math.max(6.4, 8.0 * mix.gapScale - tier * 0.07).toFixed(2));
      specs.push({
        id: i + 1, kind: 'bazaar_terrace_shear', variant: (i + map.index) % 4, t,
        offsetX: Number((sideSign * Math.min(4.1, maxLat * 0.24)).toFixed(2)),
        offsetY: i % 2 === 0 ? 3.8 : -3.2,
        gapRadius: safeHalfWidth, pillarRadius: 3.2, pillarTopY: 14, pillarBottomY: -14,
        motionType: 'static', damageMultiplier: damageScale * 0.94, lethal: false, resolved: false,
      });
    } else if (kind === 'event_horizon_shards') {
      const safeHalfWidth = Number(Math.max(6.8, 8.3 * mix.gapScale - tier * 0.06).toFixed(2));
      specs.push({
        id: i + 1, kind: 'event_horizon_shards', variant: (i + map.index) % 4, t,
        offsetX: Number((sideSign * Math.min(4.5, maxLat * 0.26) + Math.sin(seedPhase * 0.65) * 0.65).toFixed(2)),
        offsetY: Number((Math.cos(seedPhase * 0.85) * 2.0).toFixed(2)),
        gapRadius: safeHalfWidth, pillarRadius: 2.6, pillarTopY: 18, pillarBottomY: -18,
        motionType: 'static', damageMultiplier: damageScale * 0.98, lethal: false, resolved: false,
      });
    } else if (kind === 'chronos_gear_planes') {
      const safeHalfWidth = Number(Math.max(6.9, 8.5 * mix.gapScale - tier * 0.06).toFixed(2));
      specs.push({
        id: i + 1, kind: 'chronos_gear_planes', variant: (i + map.index) % 4, t,
        offsetX: Number((sideSign * Math.min(4.2, maxLat * 0.24)).toFixed(2)),
        offsetY: Number((Math.sin(seedPhase * 0.9) * 2.2).toFixed(2)),
        gapRadius: safeHalfWidth, pillarRadius: 2.5, pillarTopY: 15.5, pillarBottomY: -15.5,
        motionType: 'static', damageMultiplier: damageScale * 0.98, lethal: false, resolved: false,
      });
    } else if (kind === 'phantom_beacon_lattice') {
      const safeHalfWidth = Number(Math.max(7.2, 8.9 * mix.gapScale - tier * 0.07).toFixed(2));
      specs.push({
        id: i + 1, kind: 'phantom_beacon_lattice', variant: (i + map.index) % 4, t,
        offsetX: Number((sideSign * Math.min(3.9, maxLat * 0.22) + Math.cos(seedPhase) * 0.8).toFixed(2)),
        offsetY: Number((Math.sin(seedPhase * 0.8) * 2.1).toFixed(2)),
        gapRadius: safeHalfWidth, pillarRadius: 1.9, pillarTopY: 17.5, pillarBottomY: -17.5,
        motionType: 'static', damageMultiplier: damageScale * 0.9, lethal: false, resolved: false,
      });
    } else if (kind === 'closing_blast_doors') {
      // Synchronized sliding heavy doors narrowing & opening rhythmically!
      const openHalfW = Number(Math.max(12.2, 15.8 * mix.gapScale).toFixed(2));
      specs.push({
        id: i + 1,
        kind: 'closing_blast_doors',
        variant: (i + map.index) % 4,
        t,
        offsetX: Math.round(sideSign * maxLat * 0.36 * waveFrac),
        offsetY: Math.round(Math.sin(seedPhase) * maxVert * 0.35),
        gapRadius: openHalfW,
        pillarRadius: 0,
        pillarTopY: 18,
        motionType: 'static',
        motionAmp: Number(Math.min(7.2, 4.2 + tier * 0.28).toFixed(2)),
        motionSpeed: Number((1.35 + tier * 0.1).toFixed(2)),
        motionPhase: seedPhase,
        damageMultiplier: damageScale * 0.92,
        lethal: false,
        resolved: false,
      });
    } else if (kind === 'bridge_underpass_skim') {
      // The beginner canyon bridges sit close to the flight line and deepen progressively.
      // Other maps retain their established elevated bridge heights.
      const bridgeOrdinal = specs.filter((existing) => existing.kind === 'bridge_underpass_skim').length;
      const deckY =
        map.id === 'canyon'
          ? Number((1.9 - bridgeOrdinal * 0.3).toFixed(2))
          : map.theme === 'storm'
          ? 8.0
          : 7.5;
      specs.push({
        id: i + 1,
        kind: 'bridge_underpass_skim',
        variant: (i + map.index) % 4,
        t,
        offsetX: Math.round(sideSign * Math.min(10, maxLat * 0.35)),
        offsetY: deckY,
        gapRadius: 19.0,
        pillarRadius: 2.5,
        pillarTopY: deckY + 2.5,
        motionType: 'static',
        damageMultiplier: damageScale * 0.88,
        lethal: false,
        resolved: false,
      });
    } else if (kind === 'aa_flak_curtain') {
      // Armored tethered AA flak mines / patrol drones with wide shave zone
      const coreR = Number((4.2 + Math.min(1.0, tier * 0.09)).toFixed(2));
      const motionType: ObstacleMotionType = i % 3 === 0 ? 'oscillate_y' : 'oscillate_x';
      const isStormRoute = map.theme === 'storm';
      specs.push({
        id: i + 1,
        kind: 'aa_flak_curtain',
        variant: (i + map.index) % 4,
        t,
        offsetX: Math.round(sideSign * (6 + waveFrac * 10)),
        offsetY: Math.round(Math.sin(seedPhase) * 6.5),
        gapRadius: coreR + 8.4,
        pillarRadius: coreR,
        pillarTopY: 0,
        motionType,
        // Storm mines stay visibly in motion but drift more slowly so the underwater
        // corridor and steep escape climb remain readable at high race speed.
        motionAmp: isStormRoute
          ? motionType === 'oscillate_x' ? 4.6 + tier * 0.24 : 3.4 + tier * 0.18
          : motionType === 'oscillate_x' ? 7.0 + tier * 0.44 : 4.8 + tier * 0.28,
        motionSpeed: isStormRoute ? 0.78 + tier * 0.035 : 1.05 + tier * 0.06,
        motionPhase: seedPhase,
        surpriseShift: tier >= 8,
        damageMultiplier: damageScale * 0.94,
        lethal: false,
        resolved: false,
      });
    } else if (kind === 'wall_boost_bank') {
      // Huge curved/angled banked side wall lined with animated neon boost chevrons!
      const wallSide = sideSign;
      specs.push({
        id: i + 1,
        kind: 'wall_boost_bank',
        variant: (i + map.index) % 4,
        t,
        offsetX: wallSide * 22,
        offsetY: Math.round(Math.cos(seedPhase) * 3.5),
        gapRadius: 15.5, // generous safe boost lane right beside wall face
        pillarRadius: 0,
        pillarTopY: 20,
        motionType: 'static',
        damageMultiplier: damageScale * 0.72,
        lethal: false,
        resolved: false,
      });
    } else {
      // 'jetstream_slingshot' — sleek Antarctica-style angled neon square speed gates!
      const streamR = Number(Math.max(11.4, 14.8 - tier * 0.25).toFixed(2));
      specs.push({
        id: i + 1,
        kind: 'jetstream_slingshot',
        variant: (i + map.index) % 4,
        t,
        offsetX: Math.round(sideSign * maxLat * 0.62 * waveFrac),
        offsetY: Math.round(Math.cos(seedPhase) * maxVert * 0.55),
        gapRadius: streamR,
        pillarRadius: 0,
        pillarTopY: 20,
        motionType: 'static',
        spinSpeed: (sideSign > 0 ? 1 : -1) * (2.6 + tier * 0.15),
        damageMultiplier: 0,
        lethal: false,
        resolved: false,
      });
    }
  }

  return specs;
}
