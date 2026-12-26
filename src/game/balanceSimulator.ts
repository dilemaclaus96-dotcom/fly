import { getMapById, getPlaneById, MapId, MAPS, PlaneId, PLANES } from './airCatalog';
import {
  applyIncomingDamage,
  buyMissilePack,
  buyPlaneWithFlys,
  computePlaneCombatStats,
  createDefaultSave,
  evaluateRaceFinish,
  getArmorUpgradeCostFlys,
  getMaxMissileStockForPlane,
  grantAdBonusFlys,
  PilotSave,
  tryCollectTrackMissile,
  upgradePlaneArmor,
} from './airEconomy';
import { buildMapEncounterSpecs } from './courseEncounters';
import {
  computeCombatIntensityProfile,
  computeRivalBaseSpeedKmh,
  computeRivalRankRatios,
  computeRivalTargetSpeedKmh,
  evaluateObstacleInteraction,
  getBoostCombatDefense,
  getMapDifficultyProfile,
} from './obstaclePhysics';

export type PlayerSkillProfileId = 'kid_7yo' | 'teen_12yo' | 'ace_15yo';

export interface PlayerSkillSpec {
  id: PlayerSkillProfileId;
  label: string;
  boostUsageThreshold: number; // nitro % threshold to trigger boost
  boostDutyFactor: number; // chance to tap boost when above threshold
  maneuverRatio: number; // share of race spent actively dodging
  boltHitProbBase: number; // probability an enemy burst bolt connects
  rocketHitProbBase: number; // probability an incoming rocket hits
  obstacleGrazeRate: number; // fraction of map obstacles accidentally grazed
  coinCollectRatio: number; // share of track Flys coins collected
  missilePickupRatio: number; // share of 5 track missiles picked up
  missileHitAccuracy: number; // probability a fired homing missile downs a rival
}

export const PLAYER_SKILL_PROFILES: Record<PlayerSkillProfileId, PlayerSkillSpec> = {
  kid_7yo: {
    id: 'kid_7yo',
    label: 'Kid (6-9y)',
    boostUsageThreshold: 72,
    boostDutyFactor: 0.45,
    maneuverRatio: 0.42,
    boltHitProbBase: 0.46,
    rocketHitProbBase: 0.52,
    obstacleGrazeRate: 0.14,
    coinCollectRatio: 0.42,
    missilePickupRatio: 0.25,
    missileHitAccuracy: 0.72,
  },
  teen_12yo: {
    id: 'teen_12yo',
    label: 'Casual (10-13y)',
    boostUsageThreshold: 45,
    boostDutyFactor: 0.78,
    maneuverRatio: 0.68,
    boltHitProbBase: 0.31,
    rocketHitProbBase: 0.34,
    obstacleGrazeRate: 0.06,
    coinCollectRatio: 0.65,
    missilePickupRatio: 0.48,
    missileHitAccuracy: 0.85,
  },
  ace_15yo: {
    id: 'ace_15yo',
    label: 'Skilled (14-16y)',
    boostUsageThreshold: 30,
    boostDutyFactor: 0.94,
    maneuverRatio: 0.88,
    boltHitProbBase: 0.18,
    rocketHitProbBase: 0.18,
    obstacleGrazeRate: 0.015,
    coinCollectRatio: 0.84,
    missilePickupRatio: 0.68,
    missileHitAccuracy: 0.94,
  },
};

export interface SimulatedRaceResult {
  planeId: PlaneId;
  planeIndex: number;
  mapId: MapId;
  mapIndex: number;
  skill: PlayerSkillProfileId;
  survived: boolean;
  placement: number; // 1..6
  finishTimeSec: number;
  finalArmor: number;
  maxArmor: number;
  finalHp: number;
  maxHp: number;
  kills: number;
  missilesUsed: number;
  missilesCollected: number;
  boostTimeSec: number;
  coinsCollected: number;
  encounterFlys: number;
  stuntsPassed: number;
  nearMisses: number;
  obstacleHits: number;
  totalFlysEarned: number;
  photoFinishGapSec: number; // gap to #1 rival (positive = beat #1, negative = behind #1)
}

export interface CareerSimSummary {
  mode: 'free_only' | 'with_ads';
  skill: PlayerSkillProfileId;
  racesToPlane3: number;
  racesToPlane6: number;
  racesToPlane10: number;
  totalAdsWatched: number;
  avgPlacement: number;
  survivalRatePct: number;
}

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Deterministic 10Hz full-race simulation mirroring airRaceEngine.ts pacing,
 * rival speeds, boosts, gunfire, turrets, homing missiles, obstacles, and payouts.
 */
export function simulateRace(
  planeId: PlaneId,
  mapId: MapId,
  skillId: PlayerSkillProfileId,
  save: PilotSave = createDefaultSave(),
  seedOffset = 0,
  customRivalBaseSpeedFn?: (
    topSpeedKmh: number,
    planeIdx: number,
    mapIdx: number,
    mapRivalBase: number,
    rankIdx: number,
    rankRatio: number
  ) => number
): SimulatedRaceResult {
  const plane = getPlaneById(planeId);
  const map = getMapById(mapId);
  const stats = computePlaneCombatStats(planeId, save);
  const skill = PLAYER_SKILL_PROFILES[skillId];
  const tier = map.difficultyTier ?? Math.min(10, map.index);
  const profile = getMapDifficultyProfile(tier);
  const combat = computeCombatIntensityProfile(plane.index, tier);
  const rankRatios = computeRivalRankRatios(plane.index, tier);
  const rng = makeRng(plane.index * 997 + map.index * 131 + skillId.length * 37 + seedOffset * 17);

  const splineLength = Math.max(4000, map.courseLengthMeters);
  const effectiveAggression = Math.max(
    map.rivalAggression,
    Math.min(0.95, 0.34 + plane.index * 0.064)
  );

  // Initialize 5 rivals matching spawnRivals in airRaceEngine.ts
  const rivals = [0, 1, 2, 3, 4].map((idx) => {
    const baseSpeedKmh = customRivalBaseSpeedFn
      ? customRivalBaseSpeedFn(
          stats.topSpeedKmh,
          plane.index,
          tier,
          map.rivalBaseSpeedKmh,
          idx,
          rankRatios[idx]
        )
      : computeRivalBaseSpeedKmh(stats.topSpeedKmh, plane.index, tier, idx);
    return {
      id: idx + 1,
      rankIndex: idx,
      splineT: 0.0044 + (4 - idx) * 0.0005,
      baseSpeedKmh,
      boosting: false,
      boostTimer: 0,
      boostCooldown: idx <= 1 ? 2.6 + idx * 1.8 : 6.0 + idx * 1.8,
      fireCooldown: 2.2 + idx * 0.65,
      alive: true,
      finished: false,
      finishSec: 999,
    };
  });

  let playerT = 0.003;
  let speedKmh = stats.topSpeedKmh * 0.94;
  let nitroPct = 45;
  let boosting = false;
  let armor = stats.maxArmor;
  let hp = stats.maxHp;
  let elapsed = 0;
  let kills = 0;
  let globalFireCd = 0;
  let rocketCd = profile.enemyRocketIntervalSec > 0 ? Math.max(6.0, profile.enemyRocketIntervalSec * 0.68) : 999;
  let missilesAvail = stats.hasMissiles ? Math.min(stats.missileCarryCap, Math.max(0, save.missileStock)) : 0;
  let missilesUsed = 0;
  let missilesCollected = 0;
  let boostTimeSec = 0;
  let missileShootCd = 4.5;
  let coinsCollected = 0;
  let encounterFlys = 0;
  let stuntsPassed = 0;
  let nearMisses = 0;
  let obstacleHits = 0;

  // Pre-schedule track coins, 5 track missiles, turrets, and actual combined 30-map encounters
  const totalCoins = map.ringCount;
  let nextCoinIdx = 0;
  const missileTList = [0.16, 0.34, 0.52, 0.70, 0.85];
  let nextMissileIdx = 0;
  const encounterSpecs = buildMapEncounterSpecs(map, profile.archGapRadius, profile.damageScale);
  let nextObsIdx = 0;
  const turretTs = Array.from({ length: profile.turretCount }, (_, i) => 0.14 + (i + 0.5) * (0.76 / Math.max(1, profile.turretCount)));
  const turretCds = turretTs.map(() => 0);

  const dt = 0.1;
  let survived = true;

  while (elapsed < 95 && playerT < 0.992 && survived) {
    elapsed += dt;

    // Player boost decision
    if (!boosting && nitroPct >= skill.boostUsageThreshold && rng() < skill.boostDutyFactor * dt * 2.4) {
      boosting = true;
    }
    if (boosting) {
      boostTimeSec += dt;
      nitroPct = Math.max(0, nitroPct - 35 * dt);
      if (nitroPct <= 0.5) {
        nitroPct = 0;
        boosting = false;
      }
    } else {
      nitroPct = Math.min(100, nitroPct + 7.5 * dt);
    }

    const targetPlayerKmh = boosting ? stats.boostSpeedKmh : stats.topSpeedKmh;
    speedKmh += (targetPlayerKmh - speedKmh) * Math.min(1, dt * 3.8);
    playerT += (speedKmh * 0.32 * dt) / splineLength;

    const isManeuvering = rng() < skill.maneuverRatio;
    const defense = getBoostCombatDefense(boosting, speedKmh, isManeuvering);

    // Collect coins along spline
    const coinT = 0.06 + (nextCoinIdx / Math.max(1, totalCoins)) * 0.88;
    if (nextCoinIdx < totalCoins && playerT >= coinT) {
      nextCoinIdx++;
      if (rng() < skill.coinCollectRatio) {
        coinsCollected++;
        nitroPct = Math.min(100, nitroPct + 10);
      }
    }

    // Collect in-flight track missiles (strictly capped at aircraft rack capacity)
    if (nextMissileIdx < missileTList.length && playerT >= missileTList[nextMissileIdx]) {
      nextMissileIdx++;
      if (rng() < skill.missilePickupRatio) {
        const res = tryCollectTrackMissile(missilesAvail, stats.missileCarryCap);
        if (res.collected) {
          missilesCollected++;
          missilesAvail = res.nextMissiles;
        }
        nitroPct = Math.min(100, nitroPct + 12);
      }
    }

    // High-stakes track set-pieces (<= 3 distinct mechanics per map)
    while (nextObsIdx < encounterSpecs.length && playerT >= encounterSpecs[nextObsIdx].t) {
      const obs = encounterSpecs[nextObsIdx++];
      const canCollide = obs.kind !== 'jetstream_slingshot';
      const grazeBias =
        obs.kind === 'aa_flak_curtain' ? 1.1 : obs.kind === 'roller_crest_hills' ? 0.72 : 0.95;

      if (canCollide && rng() < skill.obstacleGrazeRate * grazeBias) {
        const probeOffsetX =
          obs.kind === 'blocked_climb_ridge' ||
          obs.kind === 'bridge_underpass_skim' ||
          obs.kind === 'roller_crest_hills'
            ? obs.offsetX
            : obs.kind === 'wall_boost_bank'
            ? obs.offsetX + (obs.offsetX >= 0 ? 4 : -4)
            : obs.kind === 'citadel_fan_blades' ||
              obs.kind === 'habitat_spoke_weave' ||
              obs.kind === 'nova_wreckage_drift' ||
              obs.kind === 'bazaar_terrace_shear' ||
              obs.kind === 'event_horizon_shards' ||
              obs.kind === 'chronos_gear_planes' ||
              obs.kind === 'phantom_beacon_lattice'
            ? obs.offsetX + obs.gapRadius
            : obs.offsetX + obs.gapRadius + 2.0;
        const probeOffsetY =
          obs.kind === 'blocked_climb_ridge'
            ? obs.gapRadius - 3.0
            : obs.kind === 'roller_crest_hills'
            ? obs.offsetY - 2.0
            : obs.offsetY;
        const hitEval = evaluateObstacleInteraction(
          obs.t + 0.001,
          obs.t - 0.002,
          probeOffsetX,
          probeOffsetY,
          obs,
          elapsed,
          0
        );
        const grazeDmg = hitEval.outcome === 'hit' ? hitEval.damage : 14 * profile.damageScale;
        const dmgRes = applyIncomingDamage(armor, hp, grazeDmg);
        armor = dmgRes.nextArmor;
        hp = dmgRes.nextHp;
        obstacleHits++;
        speedKmh *= 0.86;
        if (dmgRes.destroyed) {
          survived = false;
          break;
        }
      } else if (obs.kind === 'aa_flak_curtain') {
        nearMisses++;
        nitroPct = Math.min(100, nitroPct + 10);
        speedKmh = Math.min(stats.boostSpeedKmh + 14, speedKmh + 12);
      } else if (rng() < Math.min(0.95, skill.coinCollectRatio + 0.14)) {
        const passOffX =
          obs.kind === 'wall_boost_bank'
            ? obs.offsetX - Math.sign(obs.offsetX) * 6.0
            : obs.offsetX;
        const passOffY =
          obs.kind === 'blocked_climb_ridge'
            ? obs.gapRadius + 4.5
            : obs.kind === 'bridge_underpass_skim'
            ? obs.offsetY - 6.0
            : obs.kind === 'roller_crest_hills'
            ? obs.offsetY + 4.5
            : obs.offsetY;
        const passEval = evaluateObstacleInteraction(
          obs.t + 0.001,
          obs.t - 0.002,
          passOffX,
          passOffY,
          obs,
          elapsed,
          0.35
        );
        if (passEval.outcome === 'clean_pass' || passEval.outcome === 'near_miss') {
          if (passEval.outcome === 'clean_pass') stuntsPassed++;
          else nearMisses++;
          nitroPct = Math.min(100, nitroPct + (passEval.nitroBonus ?? 8));
          speedKmh = Math.min(stats.boostSpeedKmh + 22, speedKmh + (passEval.speedImpulseKmh ?? 14));
          if (passEval.flysBonus) encounterFlys += passEval.flysBonus;
          if (passEval.missileBonus) {
            const mRes = tryCollectTrackMissile(missilesAvail, stats.missileCarryCap);
            if (mRes.collected) {
              missilesCollected++;
              missilesAvail = mRes.nextMissiles;
            }
          }
        }
      }
    }
    if (!survived) break;

    // Player fires missile at a rival ahead
    missileShootCd -= dt;
    if (missilesAvail > 0 && missileShootCd <= 0 && elapsed >= 2.0) {
      const target = rivals.find(
        (r) => r.alive && r.splineT > playerT + 0.003 && r.splineT - playerT < 0.055
      );
      if (target) {
        const salvo = Math.min(missilesAvail, Math.max(1, stats.salvoSize));
        missilesAvail -= salvo;
        missilesUsed += salvo;
        missileShootCd = 1.8;
        if (rng() < skill.missileHitAccuracy) {
          target.alive = false;
          kills++;
        }
      }
    }

    // Update rivals
    globalFireCd = Math.max(0, globalFireCd - dt);
    for (const r of rivals) {
      if (!r.alive) continue;
      if (r.boosting) {
        r.boostTimer -= dt;
        if (r.boostTimer <= 0) {
          r.boosting = false;
          r.boostCooldown =
            r.rankIndex <= 1 ? 5.2 + ((r.id * 1.37) % 2.8) : 9.5 + ((r.id * 1.6) % 3.5);
        }
      } else {
        r.boostCooldown -= dt;
        if (r.boostCooldown <= 0) {
          r.boosting = true;
          r.boostTimer = r.rankIndex <= 1 ? 2.4 + (r.id % 2) * 0.65 : 1.5;
        }
      }

      const rKmh = computeRivalTargetSpeedKmh({
        rivalBaseSpeedKmh: r.baseSpeedKmh,
        rivalT: r.splineT,
        playerT,
        playerSpeedKmh: speedKmh,
        playerTopSpeedKmh: stats.topSpeedKmh,
        playerBoostSpeedKmh: stats.boostSpeedKmh,
        playerBoosting: boosting,
        rivalBoosting: r.boosting,
        aggression: effectiveAggression,
        rankIndex: r.rankIndex,
      });
      r.splineT = Math.min(0.996, r.splineT + (rKmh * 0.32 * dt) / splineLength);
      if (!r.finished && r.splineT >= 0.992) {
        r.finished = true;
        r.finishSec = elapsed;
      }

      // Rival forward fire when behind player
      r.fireCooldown -= dt;
      const distUnits = (playerT - r.splineT) * splineLength;
      if (
        elapsed >= 6.5 &&
        playerT >= 0.1 &&
        r.fireCooldown <= 0 &&
        globalFireCd <= 0 &&
        distUnits >= 28 &&
        distUnits <= 340
      ) {
        r.fireCooldown = Math.max(
          1.35,
          ((2.45 - effectiveAggression * 0.55) * profile.enemyFireIntervalMul + rng() * 0.55) *
            combat.rivalCooldownMul
        );
        globalFireCd = combat.globalFireGapSec;
        const spreadFactor = Math.min(1.15, 7.2 / Math.max(4.5, combat.aimSpread));
        const hitChance = skill.boltHitProbBase * spreadFactor * (isManeuvering ? 0.72 : 1.0);
        for (let b = 0; b < combat.burstCount; b++) {
          if (rng() < hitChance) {
            const raw = profile.enemyBurstDamage * combat.tierDamageMul * defense.damageMultiplier;
            const dmgRes = applyIncomingDamage(armor, hp, raw);
            armor = dmgRes.nextArmor;
            hp = dmgRes.nextHp;
            if (dmgRes.destroyed) {
              survived = false;
              break;
            }
          }
        }
      }
      if (!survived) break;
    }
    if (!survived) break;

    // Turrets ahead of player
    if (elapsed >= 6.5 && playerT >= 0.1) {
      for (let ti = 0; ti < turretTs.length; ti++) {
        const aheadT = turretTs[ti] - playerT;
        if (aheadT <= 0.005 || aheadT > 0.068) continue;
        turretCds[ti] -= dt;
        if (turretCds[ti] <= 0) {
          turretCds[ti] = Math.max(1.2, 1.75 * profile.enemyFireIntervalMul * combat.turretCooldownMul);
          const hitChance = skill.boltHitProbBase * 0.82 * (isManeuvering ? 0.72 : 1.0);
          for (let b = 0; b < combat.burstCount; b++) {
            if (rng() < hitChance) {
              const raw = profile.enemyBurstDamage * 0.86 * combat.tierDamageMul * defense.damageMultiplier;
              const dmgRes = applyIncomingDamage(armor, hp, raw);
              armor = dmgRes.nextArmor;
              hp = dmgRes.nextHp;
              if (dmgRes.destroyed) {
                survived = false;
                break;
              }
            }
          }
        }
        if (!survived) break;
      }
    }
    if (!survived) break;

    // Enemy homing rockets
    if (elapsed >= 9.0 && playerT >= 0.14 && profile.enemyRocketIntervalSec > 0) {
      rocketCd -= dt;
      if (rocketCd <= 0) {
        const hasShooter =
          rivals.some(
            (r) =>
              r.alive &&
              (playerT - r.splineT) * splineLength >= 36 &&
              (playerT - r.splineT) * splineLength <= 390
          ) ||
          (playerT >= 0.18 && turretTs.some((tt) => tt - playerT > 0.016 && tt - playerT < 0.09));
        if (hasShooter) {
          rocketCd =
            profile.enemyRocketIntervalSec * (0.88 + rng() * 0.22) * combat.rocketCooldownMul;
          const hitChance = skill.rocketHitProbBase * (boosting ? 0.65 : 1.0);
          if (rng() < hitChance) {
            const raw = profile.enemyRocketDamage * combat.tierDamageMul * defense.damageMultiplier;
            const dmgRes = applyIncomingDamage(armor, hp, raw);
            armor = dmgRes.nextArmor;
            hp = dmgRes.nextHp;
            if (dmgRes.destroyed) {
              survived = false;
              break;
            }
          }
        } else {
          rocketCd = 1.2;
        }
      }
    }
  }

  // Placement calculation
  let aheadCount = 0;
  let bestRivalFinishSec = 999;
  for (const r of rivals) {
    if (!r.alive) continue;
    if (r.finished || r.splineT > playerT) {
      aheadCount++;
    }
    if (r.finishSec < bestRivalFinishSec) bestRivalFinishSec = r.finishSec;
  }
  const placement = survived ? Math.min(6, 1 + aheadCount) : 6;
  const payout = evaluateRaceFinish(save, {
    mapId,
    planeId,
    placement,
    finishTimeSec: elapsed,
    survived,
    reachedFinish: survived && playerT >= 0.992,
    kills,
    ringsPassed: coinsCollected,
    coinsCollected,
    encounterFlys,
    stuntsPassed,
    nearMisses,
    obstacleHits,
    ammoUsed: 0,
    missilesUsed,
  }).payout;

  // Estimate photo-finish gap vs best alive rival
  const bestAliveRival = rivals
    .filter((r) => r.alive)
    .sort((a, b) => b.splineT - a.splineT)[0];
  let photoFinishGapSec = 0;
  if (bestAliveRival) {
    if (bestAliveRival.finished) {
      photoFinishGapSec = Number((bestAliveRival.finishSec - elapsed).toFixed(2));
    } else {
      const remUnits = (0.992 - bestAliveRival.splineT) * splineLength;
      photoFinishGapSec = Number((remUnits / (bestAliveRival.baseSpeedKmh * 0.32)).toFixed(2));
    }
  }

  return {
    planeId,
    planeIndex: plane.index,
    mapId,
    mapIndex: map.index,
    skill: skillId,
    survived,
    placement,
    finishTimeSec: Number(elapsed.toFixed(1)),
    finalArmor: Number(armor.toFixed(1)),
    maxArmor: stats.maxArmor,
    finalHp: Number(hp.toFixed(1)),
    maxHp: stats.maxHp,
    kills,
    missilesUsed,
    missilesCollected,
    boostTimeSec: Number(boostTimeSec.toFixed(1)),
    coinsCollected,
    encounterFlys,
    stuntsPassed,
    nearMisses,
    obstacleHits,
    totalFlysEarned: payout.totalFlys,
    photoFinishGapSec,
  };
}

/**
 * Simulates a full career progression from Plane #1 -> Plane #10, comparing
 * Free-Only vs Occasional-Rewarded-Ad play (watching ×2 Ad on big podiums or a Video Crate
 * when within reach of the next aircraft).
 */
export function simulateCareer(
  skillId: PlayerSkillProfileId,
  mode: 'free_only' | 'with_ads',
  maxRaces = 120
): CareerSimSummary {
  let save = createDefaultSave();
  let races = 0;
  let totalAds = 0;
  let racesToPlane3 = -1;
  let racesToPlane6 = -1;
  let racesToPlane10 = -1;
  let placementSum = 0;
  let survivals = 0;
  let lastSurvived = true;

  while (races < maxRaces && !save.ownedPlanes.includes('sokol_x_gold')) {
    races++;
    const nextUncompletedMap =
      MAPS.find((m) => !save.completedMissions[m.id] && save.ownedMaps.includes(m.id)) ??
      MAPS.find((m) => save.ownedMaps.includes(m.id)) ??
      MAPS[0];
    const mapId = nextUncompletedMap.id;

    // Select highest unlocked plane so mission pacing matches player hangar
    const bestOwnedPlane = [...PLANES]
      .reverse()
      .find((p) => save.ownedPlanes.includes(p.id));
    if (bestOwnedPlane && bestOwnedPlane.id !== save.selectedPlaneId) {
      save = { ...save, selectedPlaneId: bestOwnedPlane.id };
    }

    const sim = simulateRace(save.selectedPlaneId, mapId, skillId, save, races);
    lastSurvived = sim.survived;
    placementSum += sim.placement;
    if (sim.survived) survivals++;

    const finalArmorPct = sim.maxArmor > 0 ? Math.round((sim.finalArmor / sim.maxArmor) * 100) : 0;
    const mSpec = nextUncompletedMap.mission;
    const skillFactor = skillId === 'ace_15yo' ? 1.0 : skillId === 'teen_12yo' ? 0.85 : 0.65;
    const estStunts =
      mSpec.type === 'clean_stunts'
        ? Math.max(4, Math.round(mSpec.target * skillFactor) + (races % 2))
        : skillId === 'ace_15yo' ? 9 : skillId === 'teen_12yo' ? 6 : 4;
    const estNearMisses =
      mSpec.type === 'near_misses'
        ? Math.max(2, Math.round(mSpec.target * skillFactor) + (races % 2))
        : skillId === 'ace_15yo' ? 5 : skillId === 'teen_12yo' ? 3 : 2;
    const estBarrelRolls =
      mSpec.type === 'barrel_rolls'
        ? Math.max(3, Math.round(mSpec.target * skillFactor) + (races % 2))
        : skillId === 'ace_15yo' ? 6 : skillId === 'teen_12yo' ? 4 : 2;
    const estBoostSec =
      mSpec.type === 'boost_time'
        ? Math.max(sim.boostTimeSec, Math.round(mSpec.target * skillFactor) + (races % 2))
        : sim.boostTimeSec;
    const estMissilesPicked =
      mSpec.type === 'collect_missiles'
        ? Math.max(sim.missilesCollected, Math.round(mSpec.target * skillFactor) + (races % 2))
        : sim.missilesCollected;
    const estObsHits =
      mSpec.type === 'clean_finish'
        ? (skillId === 'ace_15yo' ? 0 : Math.min(mSpec.target, races % (mSpec.target + 1)))
        : 0;

    const res = evaluateRaceFinish(save, {
      mapId,
      planeId: save.selectedPlaneId,
      placement: sim.placement,
      finishTimeSec: sim.finishTimeSec,
      survived: sim.survived,
      reachedFinish: sim.survived,
      kills: sim.kills,
      ringsPassed: sim.coinsCollected,
      coinsCollected: sim.coinsCollected,
      stuntsPassed: sim.survived ? estStunts : Math.floor(estStunts * 0.4),
      nearMisses: sim.survived ? estNearMisses : 0,
      barrelRolls: sim.survived ? estBarrelRolls : 1,
      finalArmorPct: sim.survived ? finalArmorPct : 0,
      boostTimeSec: sim.survived ? estBoostSec : 0,
      obstacleHits: estObsHits,
      missilesCollected: sim.survived ? estMissilesPicked : 0,
      ammoUsed: 0,
      missilesUsed: sim.missilesUsed,
    });
    save = res.save;

    // Natural Rewarded Ad funnel: watch ×2 reward on podium wins (~every 2nd race)
    if (mode === 'with_ads' && sim.survived && res.payout.totalFlys >= 120 && races % 2 === 1) {
      save = grantAdBonusFlys(save, res.payout.totalFlys);
      totalAds++;
    }

    // Spend Flys on armor upgrades and missile restocks to clear harder mission chapters
    const curArmorLv = save.armorLevels[save.selectedPlaneId] || 0;
    const lowSurvival = !sim.survived || sim.finalArmor <= 12;
    if ((lowSurvival || mode === 'with_ads') && curArmorLv < 5) {
      const armCost = getArmorUpgradeCostFlys(save.selectedPlaneId, curArmorLv);
      if (save.flys >= armCost) {
        const up = upgradePlaneArmor(save, save.selectedPlaneId);
        if (up.ok) save = up.save;
      }
    }
    const mCap = getMaxMissileStockForPlane(save.selectedPlaneId);
    const mTarget = Math.min(mode === 'with_ads' ? 8 : 6, mCap);
    while (mCap > 0 && save.missileStock < mTarget) {
      const mRes = buyMissilePack(save, save.selectedPlaneId);
      if (!mRes.ok) break;
      save = mRes.save;
    }

    if (racesToPlane3 < 0 && save.ownedPlanes.includes('typhoon_s')) racesToPlane3 = races;
    if (racesToPlane6 < 0 && save.ownedPlanes.includes('buran_9')) racesToPlane6 = races;
    if (racesToPlane10 < 0 && save.ownedPlanes.includes('sokol_x_gold')) racesToPlane10 = races;
  }

  return {
    mode,
    skill: skillId,
    racesToPlane3,
    racesToPlane6,
    racesToPlane10,
    totalAdsWatched: totalAds,
    avgPlacement: Number((placementSum / Math.max(1, races)).toFixed(2)),
    survivalRatePct: Math.round((survivals / Math.max(1, races)) * 100),
  };
}
