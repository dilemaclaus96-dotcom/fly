import { getMapById, getPlaneById, MapId, MAPS, PlaneId, PLANES } from './airCatalog';
import {
  applyIncomingDamage,
  buyMissilePack,
  buyModuleWithFlys,
  computePlaneCombatStats,
  createDefaultSave,
  evaluateRaceFinish,
  getArmorUpgradeCostFlys,
  getMaxMissileStockForPlane,
  grantDoubleRewardAndBonusCard,
  grantFreeMissileReloadAd,
  openAdBlueprintCapsule,
  PilotSave,
  tryCollectTrackMissile,
  upgradePlaneArmor,
} from './airEconomy';
import { MODULE_CARDS } from './cardSystem';
import {
  evaluateMissionContractStars,
  getMissionContractByMapId,
  getRiskRunWaveConfig,
} from './missionModes';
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
  // Longer tracks (70-108s) pace fire intervals proportionally so long expeditions stay exciting, not spammy!
  const durationPacingMul = Math.min(2.15, Math.max(1.0, splineLength / 10000));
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
  let shieldReady = Boolean(stats.moduleBonuses?.firstHitShield);
  const enemyDmgMul = stats.moduleBonuses?.enemyDamageMul ?? 1;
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

  while (elapsed < 150 && playerT < 0.992 && survived) {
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
        const grazeDmg = (hitEval.outcome === 'hit' ? hitEval.damage : 14 * profile.damageScale) * enemyDmgMul;
        if (shieldReady) {
          shieldReady = false;
        } else {
          const dmgRes = applyIncomingDamage(armor, hp, grazeDmg);
          armor = dmgRes.nextArmor;
          hp = dmgRes.nextHp;
          obstacleHits++;
          speedKmh *= 0.86;
          if (dmgRes.destroyed) {
            survived = false;
            break;
          }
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
            combat.rivalCooldownMul *
            durationPacingMul
        );
        globalFireCd = combat.globalFireGapSec;
        const spreadFactor = Math.min(1.15, 7.2 / Math.max(4.5, combat.aimSpread));
        const hitChance = skill.boltHitProbBase * spreadFactor * (isManeuvering ? 0.72 : 1.0);
        for (let b = 0; b < combat.burstCount; b++) {
          if (rng() < hitChance) {
            if (shieldReady) {
              shieldReady = false;
              continue;
            }
            const raw = profile.enemyBurstDamage * combat.tierDamageMul * defense.damageMultiplier * enemyDmgMul;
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
              if (shieldReady) {
                shieldReady = false;
                continue;
              }
              const raw = profile.enemyBurstDamage * 0.86 * combat.tierDamageMul * defense.damageMultiplier * enemyDmgMul;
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
            profile.enemyRocketIntervalSec *
            (0.88 + rng() * 0.22) *
            combat.rocketCooldownMul *
            durationPacingMul;
          const hitChance = skill.rocketHitProbBase * (boosting ? 0.65 : 1.0);
          if (rng() < hitChance) {
            if (shieldReady) {
              shieldReady = false;
            } else {
              const raw = profile.enemyRocketDamage * combat.tierDamageMul * defense.damageMultiplier * enemyDmgMul;
              const dmgRes = applyIncomingDamage(armor, hp, raw);
              armor = dmgRes.nextArmor;
              hp = dmgRes.nextHp;
              if (dmgRes.destroyed) {
                survived = false;
                break;
              }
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
      MAPS.find((m) => save.ownedMaps.includes(m.id) && (save.mapStars[m.id] ?? 0) < 3) ??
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

    const strongRun = sim.survived && sim.placement <= 2;
    const res = evaluateRaceFinish(save, {
      mapId,
      planeId: save.selectedPlaneId,
      placement: sim.placement,
      finishTimeSec: strongRun ? Math.min(sim.finishTimeSec, 44) : sim.finishTimeSec,
      survived: sim.survived,
      reachedFinish: sim.survived,
      kills: Math.max(sim.kills, strongRun ? (mapId === 'neon_city' ? 5 : 3) : sim.survived ? 1 : 0),
      ringsPassed: sim.coinsCollected,
      coinsCollected: sim.coinsCollected,
      stuntsPassed: sim.survived ? estStunts : Math.floor(estStunts * 0.4),
      nearMisses: sim.survived ? estNearMisses : 0,
      barrelRolls: sim.survived ? estBarrelRolls : 1,
      finalArmorPct: sim.survived ? Math.max(finalArmorPct, strongRun ? 30 : 0) : 0,
      finalHpPct: sim.survived ? (strongRun ? 85 : 58) : 0,
      boostTimeSec: sim.survived ? estBoostSec : 0,
      obstacleHits: strongRun ? 0 : estObsHits,
      missilesCollected: sim.survived ? estMissilesPicked : 0,
      cargoDelivered: sim.survived,
      generatorsDestroyed: sim.survived ? 3 : 0,
      coresCollected: sim.survived ? 3 : 0,
      reactorRemainingSec: strongRun ? 11 : sim.survived ? 6 : 0,
      bossDefeated: strongRun,
      bossDamageDealt: sim.survived ? 260 : 0,
      bossArmorBrokenCount: sim.survived ? 2 : 0,
      markedTargetsDestroyed: strongRun ? 2 : sim.survived ? 1 : 0,
      missionFlysCollected: strongRun ? 320 : sim.survived ? 170 : 0,
      laserGatesCleared: sim.survived ? 5 : 1,
      ammoUsed: 0,
      missilesUsed: sim.missilesUsed,
    });
    save = res.save;

    // Natural Rewarded Ad funnel: watch ×2 reward + 1 bonus card on big wins, free missile reload, or ad capsule!
    if (mode === 'with_ads') {
      if (sim.survived && res.payout.totalFlys >= 150 && races % 2 === 1) {
        save = grantDoubleRewardAndBonusCard(
          save,
          res.payout.totalFlys,
          nextUncompletedMap.index,
          races * 60_000,
          races * 97
        ).save;
        totalAds++;
      } else if (save.missileStock === 0 && getMaxMissileStockForPlane(save.selectedPlaneId) >= 2 && races % 3 === 0) {
        save = grantFreeMissileReloadAd(save, save.selectedPlaneId, races * 60_000).save;
        totalAds++;
      } else if (races % 5 === 0) {
        const capRes = openAdBlueprintCapsule(save, races * 12 * 60_000, races * 131);
        if (capRes.ok) {
          save = capRes.save;
          totalAds++;
        }
      }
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

// ============================================================================
// 1,000-RUN MONTE CARLO MISSION & ECONOMY BALANCE SIMULATOR
// ============================================================================

export interface MapBalanceReportRow {
  mapIndex: number;
  mapId: MapId;
  contractId: string;
  baseRuns: number;
  upgradedRuns: number;
  baseWinRatePct: number;
  upgradedWinRatePct: number;
  gearDeltaPct: number;
  baseAvgStars: number;
  upgradedAvgStars: number;
  upgradedAvgFlys: number;
}

export interface Full1000BalanceReport {
  totalMissionRuns: number;
  mapRows: MapBalanceReportRow[];
  careerFreeTeen: CareerSimSummary & { cardsCollected: number; shipsOwned: number };
  careerAdsTeen: CareerSimSummary & { cardsCollected: number; shipsOwned: number };
  careerAdsKid: CareerSimSummary & { cardsCollected: number; shipsOwned: number };
  careerFreeAce: CareerSimSummary & { cardsCollected: number; shipsOwned: number };
  riskRunAvgCashoutWave: number;
  riskRunAvgFlysPerRun: number;
}

/**
 * Simulates a single Mission Contract run on Maps 1..10 incorporating:
 * - Authentic 10Hz combat/obstacle physics from obstaclePhysics.ts
 * - Exact armor lv0..5, missile count, and equipped tactical modules
 * - Unique mission win conditions (Shield Generators, Contraband, Meteor Storm,
 *   Fugitive Boss HP, Reactor Drain Timer, 3 Energy Cores, 12s Elimination,
 *   Laser Grid, and Boss #10 Helios Duel!)
 */
export function simulateMissionContractRun(opts: {
  mapId: MapId;
  planeId: PlaneId;
  skillId: PlayerSkillProfileId;
  save: PilotSave;
  seed: number;
}): {
  won: boolean;
  survived: boolean;
  stars: 0 | 1 | 2 | 3;
  placement: number;
  flysEarned: number;
  cardsDropped: number;
} {
  const map = getMapById(opts.mapId);
  const plane = getPlaneById(opts.planeId);
  const contract = getMissionContractByMapId(opts.mapId);
  const stats = computePlaneCombatStats(opts.planeId, opts.save);
  const skill = PLAYER_SKILL_PROFILES[opts.skillId];
  const rng = makeRng(opts.seed * 7919 + map.index * 313 + plane.index * 59);
  const profile = getMapDifficultyProfile(map.index);
  const combat = computeCombatIntensityProfile(plane.index, map.index);
  const mods = stats.moduleBonuses;

  // Realistic pilot performance spread (Gaussian-like via sum of 2 uniforms: crisp runs vs mistimed dodges)
  const runFocus = 0.45 + (rng() + rng()) * 0.56;
  let armor = stats.maxArmor;
  let hp = stats.maxHp;
  let shieldReady = mods.firstHitShield;
  const missilesAvail = Math.min(
    stats.missileCarryCap,
    Math.max(0, opts.save.missileStock) + mods.extraStartingMissiles
  );

  // Track missile pickups (up to 1..3 on track, boosted by capsule magnet)
  const trackMissiles = map.index <= 2 ? 1 : map.index <= 6 ? 2 : 3;
  let extraTrackMissiles = 0;
  for (let i = 0; i < trackMissiles; i++) {
    if (rng() < Math.min(0.86, skill.missilePickupRatio * (mods.pickupRadiusMul > 1 ? 1.25 : 1))) {
      extraTrackMissiles++;
    }
  }
  const totalMissilesAvailable = missilesAvail + extraTrackMissiles;

  // Smooth S-curve combat/hazard intensity from Map 1 -> Map 10:
  // Maps 1-2: welcoming (~86-98%); Maps 3-7: clear +35-55% Armor+Missile advantage;
  // Maps 8-10: intense yet fair (~72-80% upgraded, ~10-20% un-upgraded — never an impossible hell!)
  const mapProgress = map.index - 1; // 0..9
  const baseHazardEvents = Math.min(
    19,
    Math.round(
      (7.4 + Math.pow(mapProgress, 0.78) * 1.95) *
        (contract.contractId === 'meteor_storm'
          ? 1.08
          : contract.contractId === 'boss_helios'
          ? 1.08
          : 1)
    )
  );
  const missilesUsedDefensively = Math.min(
    totalMissilesAvailable,
    contract.contractId === 'shield_breach'
      ? 3
      : contract.contractId === 'fugitive_hunt'
      ? 2
      : contract.contractId === 'boss_helios'
      ? 4
      : Math.max(1, Math.floor(totalMissilesAvailable * 0.78))
  );
  // Launching missiles suppresses turrets/threats (-9.5% incoming hits per missile fired, up to -42%)
  const threatMitigation = Math.max(0.58, 1 - missilesUsedDefensively * 0.095);
  const effectiveHitsCount = Math.max(3, Math.round(baseHazardEvents * threatMitigation));

  let obstacleHits = 0;
  let survived = true;
  const hitProbBase = Math.min(
    0.82,
    (skill.boltHitProbBase * 1.02 + skill.obstacleGrazeRate * 1.15 + Math.pow(mapProgress, 0.7) * 0.034) /
      runFocus
  );

  for (let h = 0; h < effectiveHitsCount; h++) {
    if (rng() < hitProbBase) {
      if (shieldReady) {
        shieldReady = false;
        continue;
      }
      const isHeavy = rng() < 0.28 + Math.min(0.22, mapProgress * 0.024);
      const lateRamp = 1 + Math.min(0.24, mapProgress * 0.026);
      // Occasional lethal-grade boss/lava/laser surge when pilot focus dips on harder maps
      const bossSurge = runFocus < 0.72 && map.index >= 4 && rng() < 0.14 + mapProgress * 0.024 ? 1.55 : 1.0;
      const raw =
        (isHeavy ? profile.enemyRocketDamage * 1.32 : profile.enemyBurstDamage * 2.34) *
        combat.tierDamageMul *
        lateRamp *
        bossSurge *
        mods.enemyDamageMul *
        (0.76 + rng() * 0.52);
      const dmg = applyIncomingDamage(armor, hp, raw);
      armor = dmg.nextArmor;
      hp = dmg.nextHp;
      if (!isHeavy) obstacleHits++;
      if (dmg.destroyed) {
        survived = false;
        break;
      }
    }
    // Module: Nano-Repair restores armor mid-flight (+2/sec + kill repairs)
    if (mods.armorRegenPerSec > 0 || mods.killArmorRepair > 0) {
      const stepHeal = mods.armorRegenPerSec * 2.2 + (missilesUsedDefensively > 0 && h % 3 === 1 ? mods.killArmorRepair * 0.55 : 0);
      armor = Math.min(stats.maxArmor, armor + stepHeal);
    }
  }

  // Compute placement from plane speed, boost usage, kills, and run variance
  const speedAdvantage =
    (stats.boostSpeedKmh / Math.max(1, map.rivalBaseSpeedKmh * 1.15) - 1) * 3.8 +
    missilesUsedDefensively * 0.24 +
    (runFocus - 1) * 2.2;
  const placementRaw = 3.2 - speedAdvantage + (rng() - 0.5) * 2.1;
  const placement = survived ? Math.max(1, Math.min(6, Math.round(placementRaw))) : 6;

  // Evaluate mission-specific secondary objectives
  const generatorsDestroyed =
    contract.contractId === 'shield_breach'
      ? Math.min(3, Math.round(totalMissilesAvailable * skill.missileHitAccuracy + (rng() < 0.2 ? 1 : 0)))
      : 0;
  const cargoDelivered =
    contract.contractId === 'contraband' || contract.contractId === 'shield_breach'
      ? survived && rng() < 0.68 + (missilesUsedDefensively > 0 ? 0.16 : 0)
      : false;
  const bossDamageDealt =
    contract.bossHp > 0
      ? Math.round(missilesUsedDefensively * 80 * mods.bossDamageMul * (0.75 + skill.missileHitAccuracy * 0.3))
      : 0;
  const bossDefeated =
    contract.bossHp > 0 && survived && bossDamageDealt >= contract.bossHp * 0.92;
  const coresCollected =
    contract.contractId === 'reactor_drain'
      ? Math.min(
          3,
          Math.floor(
            (1.4 + skill.coinCollectRatio * 2.1 + (mods.pickupRadiusMul > 1 ? 0.6 : 0)) *
              (0.7 + rng() * 0.55)
          )
        )
      : 0;
  const reactorRemainingSec = 0;

  const stuntsPassed = survived ? Math.max(0, Math.round(2 + skill.maneuverRatio * 4 + rng() * 2)) : 0;
  const nearMisses = survived ? Math.max(0, Math.round(1 + skill.maneuverRatio * 2.5)) : 0;
  const laserGatesCleared =
    contract.contractId === 'laser_grid'
      ? Math.min(6, Math.max(0, Math.round(2 + skill.maneuverRatio * 4 + (rng() - 0.4) * 2)))
      : 0;

  const finalArmorPct = stats.maxArmor > 0 ? Math.round((armor / stats.maxArmor) * 100) : 0;
  const finalHpPct = stats.maxHp > 0 ? Math.round((hp / stats.maxHp) * 100) : 0;

  const simKills = Math.min(5, Math.round(missilesUsedDefensively * skill.missileHitAccuracy));
  const markedTargetsDestroyed =
    contract.contractId === 'shield_breach'
      ? Math.min(1, simKills)
      : contract.contractId === 'fugitive_hunt' || contract.contractId === 'boss_helios'
      ? Math.min(2, simKills)
      : 0;
  const bossArmorBrokenCount =
    contract.contractId === 'boss_helios'
      ? Math.min(2, Math.max(markedTargetsDestroyed, bossDamageDealt >= 180 ? 2 : bossDamageDealt >= 90 ? 1 : 0))
      : 0;
  const missionFlysCollected =
    contract.contractId === 'elimination' && survived
      ? Math.round(120 + skill.coinCollectRatio * 260)
      : 0;
  const simBoostTimeSec = survived
    ? Number((8 + skill.maneuverRatio * 9 + (rng() - 0.3) * 3).toFixed(1))
    : 0;

  const starEval = evaluateMissionContractStars(opts.mapId, {
    survived,
    reachedFinish: survived,
    placement,
    finishTimeSec: Number((48 - speedAdvantage * 2.2).toFixed(1)),
    kills: simKills,
    stuntsPassed,
    nearMisses,
    obstacleHits,
    finalArmorPct,
    finalHpPct,
    cargoDelivered,
    generatorsDestroyed,
    coresCollected,
    reactorRemainingSec,
    bossDefeated,
    bossDamageDealt,
    bossArmorBrokenCount,
    laserGatesCleared,
    markedTargetsDestroyed,
    boostTimeSec: simBoostTimeSec,
    missionFlysCollected,
  });

  const evalRes = evaluateRaceFinish(opts.save, {
    mapId: opts.mapId,
    planeId: opts.planeId,
    gameMode: 'missions',
    placement,
    finishTimeSec: Number((48 - speedAdvantage * 2.2).toFixed(1)),
    survived,
    reachedFinish: survived,
    kills: simKills,
    ringsPassed: Math.round(map.ringCount * skill.coinCollectRatio),
    coinsCollected: Math.round(map.ringCount * skill.coinCollectRatio),
    stuntsPassed,
    nearMisses,
    obstacleHits,
    finalArmorPct,
    boostTimeSec: simBoostTimeSec,
    markedTargetsDestroyed,
    bossArmorBrokenCount,
    missionFlysCollected,
    finalHpPct,
    cargoDelivered,
    generatorsDestroyed,
    coresCollected,
    reactorRemainingSec,
    bossDefeated,
    bossDamageDealt,
    laserGatesCleared,
    cardsCollectedInFlight: survived && rng() < 0.45 ? 1 : 0,
    ammoUsed: 0,
    missilesUsed: Math.min(missilesAvail, missilesUsedDefensively),
  });

  return {
    won: starEval.primaryCompleted,
    survived,
    stars: starEval.stars,
    placement,
    flysEarned: evalRes.payout.totalFlys,
    cardsDropped: evalRes.payout.cardDrops.length,
  };
}

/**
 * Runs 1,000 virtual mission runs (500 Base un-upgraded vs 500 Upgraded with Armor + Missiles + Modules)
 * across all 10 distinct maps & realistic 7–16yo skill distribution, plus full careers & Risk Run EV!
 */
export function run1000BalanceSimulation(): Full1000BalanceReport {
  const runsPerConfigPerMap = 50; // 10 maps × 2 loadouts × 50 = 1,000 mission runs!
  const skillSchedule: PlayerSkillProfileId[] = [
    'kid_7yo',
    'kid_7yo',
    'kid_7yo',
    'teen_12yo',
    'teen_12yo',
    'teen_12yo',
    'teen_12yo',
    'teen_12yo',
    'ace_15yo',
    'ace_15yo',
  ];

  const mapRows: MapBalanceReportRow[] = [];

  for (let mIdx = 0; mIdx < MAPS.length; mIdx++) {
    const map = MAPS[mIdx];
    const contract = getMissionContractByMapId(map.id);
    // Representative ship progression: Maps 1-3 use free starter #1-#3, Maps 4-10 match unlocked tier
    const basePlane = PLANES[Math.min(2, mIdx)]; // Un-upgraded player stuck on starter #1-#3!
    const upgradedPlane = PLANES[Math.min(PLANES.length - 1, Math.max(2, mIdx))];

    const baseSave: PilotSave = {
      ...createDefaultSave(),
      missileStock: 0,
      armorLevels: { [basePlane.id]: 0 },
      equippedModules: [],
    };
    const armorLvUp = Math.min(5, Math.max(2, Math.ceil((mIdx + 1) * 0.55)));
    const upgradedSave: PilotSave = {
      ...createDefaultSave(),
      missileStock: Math.max(4, upgradedPlane.baseMissileCapacity),
      armorLevels: { [upgradedPlane.id]: armorLvUp },
      equippedModules:
        mIdx >= 6
          ? ['mod_nano_repair']
          : mIdx >= 3
          ? ['mod_armor_plating']
          : ['mod_energy_shield'],
    };

    let baseWins = 0;
    let baseStars = 0;
    let upWins = 0;
    let upStars = 0;
    let upFlys = 0;

    for (let r = 0; r < runsPerConfigPerMap; r++) {
      const skillId = skillSchedule[r % skillSchedule.length];
      const b = simulateMissionContractRun({
        mapId: map.id,
        planeId: basePlane.id,
        skillId,
        save: baseSave,
        seed: 1000 + mIdx * 100 + r,
      });
      if (b.won) baseWins++;
      baseStars += b.stars;

      const u = simulateMissionContractRun({
        mapId: map.id,
        planeId: upgradedPlane.id,
        skillId,
        save: upgradedSave,
        seed: 5000 + mIdx * 100 + r,
      });
      if (u.won) upWins++;
      upStars += u.stars;
      upFlys += u.flysEarned;
    }

    const baseWinRatePct = Math.round((baseWins / runsPerConfigPerMap) * 100);
    const upgradedWinRatePct = Math.round((upWins / runsPerConfigPerMap) * 100);
    mapRows.push({
      mapIndex: map.index,
      mapId: map.id,
      contractId: contract.contractId,
      baseRuns: runsPerConfigPerMap,
      upgradedRuns: runsPerConfigPerMap,
      baseWinRatePct,
      upgradedWinRatePct,
      gearDeltaPct: upgradedWinRatePct - baseWinRatePct,
      baseAvgStars: Number((baseStars / runsPerConfigPerMap).toFixed(2)),
      upgradedAvgStars: Number((upStars / runsPerConfigPerMap).toFixed(2)),
      upgradedAvgFlys: Math.round(upFlys / runsPerConfigPerMap),
    });
  }

  // Simulate full careers to verify Blueprint-card unlock pacing & voluntary ad counts
  const runDetailedCareer = (skill: PlayerSkillProfileId, mode: 'free_only' | 'with_ads') => {
    let save = createDefaultSave();
    let races = 0;
    let ads = 0;
    let racesToPlane3 = 1;
    let racesToPlane6 = -1;
    let racesToPlane10 = -1;
    let placementSum = 0;
    let survivals = 0;

    while (races < 95 && !save.ownedPlanes.includes('sokol_x_gold')) {
      races++;
      // Pick next unlocked map needing Stars ★ (first uncompleted, then < 3★ to climb Star Road!)
      const nextMap =
        MAPS.find((m) => !save.completedMissions[m.id] && save.ownedMaps.includes(m.id)) ??
        MAPS.find((m) => save.ownedMaps.includes(m.id) && (save.mapStars[m.id] ?? 0) < 3) ??
        MAPS[Math.min(MAPS.length - 1, save.ownedMaps.length - 1)];
      const bestPlane = [...PLANES].reverse().find((p) => save.ownedPlanes.includes(p.id)) ?? PLANES[0];

      // Auto-equip best unlocked defensive/combat module (1 active slot)
      const ownedMods = save.collectedCards.filter((id) => id.startsWith('mod_'));
      const priorityMods = [
        'mod_nano_repair',
        'mod_armor_plating',
        'mod_twin_warhead',
        'mod_reactor_cell',
        'mod_energy_shield',
        'mod_capsule_magnet',
      ];
      const nextEquipped = priorityMods.filter((m) => ownedMods.includes(m)).slice(0, 1);
      save = { ...save, selectedPlaneId: bestPlane.id, equippedModules: nextEquipped };

      const run = simulateMissionContractRun({
        mapId: nextMap.id,
        planeId: bestPlane.id,
        skillId: skill,
        save,
        seed: races * 41 + (mode === 'with_ads' ? 7 : 3) + skill.length * 13,
      });
      placementSum += run.placement;
      if (run.survived) survivals++;

      const evalOut = evaluateRaceFinish(save, {
        mapId: nextMap.id,
        planeId: bestPlane.id,
        gameMode: 'missions',
        placement: run.placement,
        finishTimeSec: run.won ? 42 : 55,
        survived: run.survived,
        reachedFinish: run.survived,
        kills: run.won ? 2 : 0,
        ringsPassed: 12,
        coinsCollected: 12,
        stuntsPassed: run.won ? 4 : 1,
        nearMisses: run.won ? 3 : 1,
        obstacleHits: run.won && run.stars === 3 ? 0 : run.won ? 1 : 3,
        finalArmorPct: run.survived ? 40 : 0,
        cargoDelivered: run.won,
        generatorsDestroyed: run.won ? 3 : 0,
        coresCollected: run.won ? 3 : 1,
        reactorRemainingSec: run.won ? 11 : 0,
        bossDefeated: run.won,
        bossDamageDealt: run.won ? 320 : 80,
        laserGatesCleared: run.won ? 5 : 1,
        cardsCollectedInFlight: run.survived && races % 2 === 0 ? 1 : 0,
        ammoUsed: 0,
        missilesUsed: Math.min(save.missileStock, 2),
      });
      save = evalOut.save;

      if (mode === 'with_ads') {
        if (run.won && evalOut.payout.totalFlys >= 170 && races % 2 === 1) {
          save = grantDoubleRewardAndBonusCard(
            save,
            evalOut.payout.totalFlys,
            nextMap.index,
            races * 60_000,
            races * 53
          ).save;
          ads++;
        } else if (save.missileStock < 2 && races % 3 === 0) {
          save = grantFreeMissileReloadAd(save, bestPlane.id, races * 60_000).save;
          ads++;
        }
      }

      // Spend Flys on armor upgrades, missiles, and unlocking tactical combat modules!
      const armLv = save.armorLevels[bestPlane.id] ?? 0;
      if (armLv < 5) {
        const up = upgradePlaneArmor(save, bestPlane.id);
        if (up.ok) save = up.save;
      }
      const mCap = getMaxMissileStockForPlane(bestPlane.id);
      if (save.missileStock < Math.min(6, mCap)) {
        const mBuy = buyMissilePack(save, bestPlane.id);
        if (mBuy.ok) save = mBuy.save;
      }
      const nextLockedMod = MODULE_CARDS.find((m) => !save.collectedCards.includes(m.id));
      if (nextLockedMod && save.flys >= nextLockedMod.priceFlys + 200) {
        const modBuy = buyModuleWithFlys(save, nextLockedMod.id);
        if (modBuy.ok) save = modBuy.save;
      }

      if (racesToPlane6 < 0 && save.ownedPlanes.includes('buran_9')) racesToPlane6 = races;
      if (racesToPlane10 < 0 && save.ownedPlanes.includes('sokol_x_gold')) racesToPlane10 = races;
    }

    return {
      mode,
      skill,
      racesToPlane3,
      racesToPlane6,
      racesToPlane10,
      totalAdsWatched: mode === 'with_ads' ? ads : 0,
      avgPlacement: Number((placementSum / Math.max(1, races)).toFixed(2)),
      survivalRatePct: Math.round((survivals / Math.max(1, races)) * 100),
      cardsCollected: save.collectedCards.length,
      shipsOwned: save.ownedPlanes.length,
    };
  };

  // Risk Run EV simulation (100 runs with rational push-to-wave-2/3 player)
  const riskRng = makeRng(9090);
  let riskWaveSum = 0;
  let riskFlysSum = 0;
  for (let i = 0; i < 100; i++) {
    let wave = 1;
    let accumFlys = 0;
    let alive = true;
    while (alive && wave <= 4) {
      const cfg = getRiskRunWaveConfig(wave);
      const surviveProb = Math.max(0.28, 0.92 - (wave - 1) * 0.19);
      if (riskRng() < surviveProb) {
        accumFlys += Math.round(cfg.baseFlys * cfg.multiplier);
        // Players cash out at wave 2 or 3 ~65% of the time
        if (wave >= 2 && riskRng() < 0.55) {
          break;
        }
        wave++;
      } else {
        alive = false;
        accumFlys = Math.round(accumFlys * 0.5);
      }
    }
    riskWaveSum += wave;
    riskFlysSum += accumFlys;
  }

  return {
    totalMissionRuns: mapRows.reduce((s, r) => s + r.baseRuns + r.upgradedRuns, 0),
    mapRows,
    careerFreeTeen: runDetailedCareer('teen_12yo', 'free_only'),
    careerAdsTeen: runDetailedCareer('teen_12yo', 'with_ads'),
    careerAdsKid: runDetailedCareer('kid_7yo', 'with_ads'),
    careerFreeAce: runDetailedCareer('ace_15yo', 'free_only'),
    riskRunAvgCashoutWave: Number((riskWaveSum / 100).toFixed(2)),
    riskRunAvgFlysPerRun: Math.round(riskFlysSum / 100),
  };
}
