import assert from 'node:assert/strict';
import * as THREE from 'three';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { FLYS_STORE_PACKS, MAPS, PLANES } from './airCatalog';
import {
  applyIncomingDamage,
  buyMapWithFlys,
  buyMissilePack,
  buyPlaneWithFlys,
  canStartCoinFarm,
  COIN_FARM_COOLDOWN_MS,
  computeMapMissilePickupCount,
  computePlaneCombatStats,
  consumePurchasedMissile,
  createDefaultSave,
  evaluateMissionProgress,
  evaluateRaceFinish,
  FLYS_PER_COIN,
  FREE_MAP_IDS,
  FREE_PLANE_IDS,
  getCoinFarmCooldownRemainingMs,
  getCompletedMissionCount,
  getCrashRecommendation,
  getMaxMissileStockForPlane,
  grantAdBonusFlys,
  isMapUnlocked,
  isPlaneUnlockedByMissions,
  KILL_BONUS_FLYS,
  loadPilotSave,
  MAX_MAP_MISSILE_PICKUPS,
  MAX_MISSILE_STOCK,
  MISSILE_PACK_COST_FLYS,
  MISSILE_PACK_QTY,
  MISSION_BRIEFING_MAX_SHOWS,
  purchaseFlysPack,
  recordMissionBriefingSeen,
  SAVE_KEY,
  savePilotSave,
  shouldShowMissionBriefing,
  tryCollectTrackMissile,
  upgradePlaneArmor,
} from './airEconomy';
import {
  COIN_FARM_CONFIGS,
  computeCoinFarmPlacement,
  GAME_MODE_META,
  getCoinFarmConfigByMapId,
} from './missionModes';
import {
  detectDefaultLang,
  getEngineStrings,
  getLocalizedMap,
  getLocalizedMission,
  getLocalizedPack,
  getLocalizedPlane,
  getLocalizedRivalCallsigns,
  getUiStrings,
} from './airI18n';
import {
  canEnemyFireForward,
  computeCombatIntensityProfile,
  computeFlightAgility,
  computeHullDamageFxPlan,
  computeRivalBaseSpeedKmh,
  computeRivalRankRatios,
  computeRivalTargetSpeedKmh,
  evaluateObstacleInteraction,
  getBoostCombatDefense,
  getDynamicObstacleOffsets,
  getMapDifficultyProfile,
  getTrackSurpriseEvents,
  ObstacleLogicSpec,
  selectDistinctRivalModelIndices,
  selectPortalShapeKind,
} from './obstaclePhysics';
import { AirAudioEngine, getAcousticSpec } from './airAudio';
import { simulateCareer, simulateRace } from './balanceSimulator';
import {
  buildInterleavedEncounterSequence,
  buildMapEncounterSpecs,
  EncounterMechanicKind,
  getMapEncounterMix,
  getMapSurfaceDangerKind,
  SET_PIECE_CATALOG_10,
} from './courseEncounters';
import {
  addAlpinePassLandmarks,
  addMapSignatureLandmark,
  addMilitaryBaseLandmarks,
} from './worldBuilder';
import {
  createAngledSupersonicIntake,
  createPlaneMatchedMissile,
  createSculptedPropBladeGeometry,
  FuselageStation,
  loftAirfoilWing,
  loftFuselage,
  mirrorGeometryX,
} from './models/aircraftGeoUtils';
import {
  initCrazyGamesSdk,
  isCrazyGamesHosted,
  notifyGameplayStart,
  requestMidgameAd,
  requestRewardedAd,
  resetCrazyGamesSdkForTests,
  subscribeCrazyGamesAudioMute,
} from './crazyGamesSdk';
import {
  buildPodiumLineup,
  computeAirshowCameraShot,
  getPodiumSlotLayout,
  resolveResultModalKind,
  sampleAirshowJetPose,
  shouldShowPodiumCeremony,
} from './podiumCeremony';

test('catalog defines 10 planes (first 3 free, 4-10 mission-only) and 10 mission tracks', () => {
  assert.equal(PLANES.length, 10);
  assert.equal(MAPS.length, 10);

  const freePlanes = PLANES.filter((p) => p.isFree);
  assert.equal(freePlanes.length, 3);
  assert.deepEqual(
    freePlanes.map((p) => p.id),
    ['strizh_1', 'korsar_2', 'typhoon_s']
  );
  assert.equal(PLANES[0].hasMissiles, true);
  assert.equal(PLANES[0].salvoSize, 1);
  assert.equal(PLANES[1].hasMissiles, true);
  assert.equal(PLANES[1].salvoSize, 1);
  assert.equal(PLANES[2].hasMissiles, true);
  assert.equal(PLANES[2].salvoSize, 1);

  for (const p of PLANES.slice(2, 5)) {
    assert.equal(p.hasMissiles, true);
    assert.equal(p.salvoSize, 1);
  }
  for (const p of PLANES.slice(5, 10)) {
    assert.equal(p.hasMissiles, true);
    assert.equal(p.salvoSize, 2);
  }

  for (const p of PLANES.slice(3)) {
    assert.equal(p.isFree, false);
    assert.equal(p.priceFlys, 0);
    assert.ok((p.unlockMissionsRequired ?? 0) > 0, `Locked plane ${p.id} must require missions`);
  }

  for (const p of PLANES) {
    assert.ok(!/\d/.test(p.name), `Plane name should not contain digits: ${p.name}`);
  }

  const starterArmor = PLANES[0].baseArmor;
  const topArmor = PLANES[9].baseArmor;
  assert.ok(topArmor - starterArmor <= 50, `Expected base armor spread <= 50, got ${topArmor - starterArmor}`);
  assert.deepEqual(
    PLANES.map((p) => p.baseMissileCapacity),
    [1, 2, 2, 4, 4, 4, 4, 4, 2, 4],
    'Exact missile loadouts per plane'
  );
  assert.deepEqual(
    PLANES.map((p) => p.maxMissileCapacity),
    [1, 2, 2, 4, 4, 4, 4, 4, 2, 4]
  );

  assert.equal(PLANES[8].name, 'Эклипс');
  assert.equal(PLANES[8].modelCode, 'EC-09');

  const uniqueThemes = new Set(MAPS.map((m) => m.theme));
  assert.equal(uniqueThemes.size, 10);
  assert.equal(MAPS.filter((m) => m.chapter === 1).length, 10);
  assert.ok(
    MAPS.slice(0, 9).every((map, index) => map.difficultyTier <= MAPS[index + 1].difficultyTier),
    'Chapter I difficulty tiers should never step backwards before the finale'
  );
  assert.equal(MAPS[9].difficultyTier, 7, 'Orbital Station must be the hardest Chapter I tier');

  for (let i = 0; i < MAPS.length; i++) {
    assert.equal(MAPS[i].index, i + 1);
    assert.equal(MAPS[i].isFree, i < 3);
    assert.ok(MAPS[i].difficultyLabel.length > 0);
    assert.ok(MAPS[i].difficultyTier >= 1 && MAPS[i].difficultyTier <= 10);
    assert.ok(MAPS[i].mission.target >= 1);
  }
});

test('armor absorbs 100% of incoming damage before HP takes overflow, then full HP damage once broken', () => {
  const hit1 = applyIncomingDamage(60, 100, 20);
  assert.equal(hit1.armorLost, 20);
  assert.equal(hit1.hpLost, 0);
  assert.equal(hit1.nextArmor, 40);
  assert.equal(hit1.nextHp, 100);
  assert.equal(hit1.destroyed, false);

  const overflow = applyIncomingDamage(12, 100, 30);
  assert.equal(overflow.armorLost, 12);
  assert.equal(overflow.hpLost, 18);
  assert.equal(overflow.nextArmor, 0);
  assert.equal(overflow.nextHp, 82);
  assert.equal(overflow.destroyed, false);

  const broken = applyIncomingDamage(0, 50, 30);
  assert.equal(broken.nextArmor, 0);
  assert.equal(broken.nextHp, 20);

  const lethal = applyIncomingDamage(0, 20, 25);
  assert.equal(lethal.destroyed, true);
  assert.equal(lethal.nextHp, 0);
});

test('first 3 aircraft start owned, planes #4-#10 cannot be bought with Flys and unlock strictly via missions', () => {
  let save = createDefaultSave();
  assert.deepEqual(FREE_PLANE_IDS, ['strizh_1', 'korsar_2', 'typhoon_s']);
  assert.deepEqual(save.ownedPlanes, ['strizh_1', 'korsar_2', 'typhoon_s']);

  // Free plane #3 selects cleanly
  const pick3 = buyPlaneWithFlys(save, 'typhoon_s');
  assert.equal(pick3.ok, true);
  assert.equal(pick3.save.selectedPlaneId, 'typhoon_s');

  // Even with huge Flys balance, locked planes cannot be purchased
  for (let k = 0; k < 20; k++) {
    save = purchaseFlysPack(save, 'flys_9500').save;
  }
  assert.equal(buyPlaneWithFlys(save, 'yastreb_m').ok, false);
  assert.equal(buyPlaneWithFlys(save, 'sokol_x_gold').ok, false);

  // Mastering the 3 Starter League maps (7+★ total) unlocks Yastreb (#4 Altair) while keeping #5 Nova (11★) locked
  let progressed = createDefaultSave();
  for (const map of MAPS.slice(0, 3)) {
    progressed = evaluateRaceFinish(progressed, {
      mapId: map.id,
      planeId: 'typhoon_s',
      placement: 1,
      finishTimeSec: 46,
      survived: true,
      reachedFinish: true,
      kills: 3,
      ringsPassed: 12,
      coinsCollected: 12,
      stuntsPassed: 8,
      nearMisses: 5,
      barrelRolls: 5,
      finalArmorPct: 80,
      cargoDelivered: true,
      generatorsDestroyed: 3,
      ammoUsed: 0,
      missilesUsed: 0,
    }).save;
  }
  assert.equal(getCompletedMissionCount(progressed), 3);
  assert.equal(isPlaneUnlockedByMissions(progressed, 'yastreb_m'), true);
  assert.equal(progressed.ownedPlanes.includes('yastreb_m'), true);
  assert.equal(isPlaneUnlockedByMissions(progressed, 'valkyrie_gt'), false);

  // All 10 missions unlock Flagship Sokol Gold with 4-missile twin salvo + upgradeable armor
  const fullMissions: Partial<Record<(typeof MAPS)[number]['id'], boolean>> = {};
  for (const m of MAPS) fullMissions[m.id] = true;
  const masterSave = { ...save, completedMissions: fullMissions, ownedPlanes: [...save.ownedPlanes, 'sokol_x_gold' as const] };
  assert.equal(isPlaneUnlockedByMissions(masterSave, 'sokol_x_gold'), true);

  const beforeStats = computePlaneCombatStats('sokol_x_gold', masterSave);
  assert.equal(beforeStats.missileCarryCap, 4);
  assert.equal(beforeStats.salvoSize, 2);

  const upgraded = upgradePlaneArmor(masterSave, 'sokol_x_gold').save;
  const afterStats = computePlaneCombatStats('sokol_x_gold', upgraded);
  assert.ok(afterStats.maxArmor > beforeStats.maxArmor);
  assert.equal(afterStats.missileCarryCap, 4);
});

test('missile stock strictly caps at each ship physical bay capacity (1, 2, or 4 — zero 10-missile reserve)', () => {
  assert.equal(MAX_MISSILE_STOCK, 4);
  for (const plane of PLANES) {
    assert.equal(
      getMaxMissileStockForPlane(plane.id),
      plane.baseMissileCapacity,
      `Ship ${plane.id} must cap purchasable missiles strictly at baseMissileCapacity (${plane.baseMissileCapacity})`
    );
  }
  assert.equal(getMaxMissileStockForPlane('strizh_1'), 1);
  assert.equal(getMaxMissileStockForPlane('korsar_2'), 2);
  assert.equal(getMaxMissileStockForPlane('typhoon_s'), 2);
  assert.equal(getMaxMissileStockForPlane('yastreb_m'), 4);
  assert.equal(getMaxMissileStockForPlane('thunder_s'), 2);
  assert.equal(getMaxMissileStockForPlane('sokol_x_gold'), 4);

  let save = createDefaultSave();
  save.flys = 2000;
  save.missileStock = 0;

  assert.equal(MISSILE_PACK_QTY, 1, 'Missiles are purchased strictly 1 at a time');
  assert.equal(MISSILE_PACK_COST_FLYS, 115, 'Each missile costs 115 Flys');

  // Plane #1 (Vega) caps strictly at 1 missile
  const cap1 = buyMissilePack(save, 'strizh_1');
  assert.equal(cap1.ok, true);
  assert.equal(cap1.save.missileStock, 1);
  assert.equal(cap1.save.flys, 2000 - 115);
  assert.equal(buyMissilePack(cap1.save, 'strizh_1').ok, false);

  // Plane #3 (Kestrel) fills 1-by-1 up to its 2-missile bay (2 × 115 = 230 Flys)
  const cap3a = buyMissilePack(save, 'typhoon_s');
  assert.equal(cap3a.ok, true);
  assert.equal(cap3a.save.missileStock, 1);
  const cap3b = buyMissilePack(cap3a.save, 'typhoon_s');
  assert.equal(cap3b.ok, true);
  assert.equal(cap3b.save.missileStock, 2);
  assert.equal(cap3b.save.flys, 2000 - 230);
  assert.equal(buyMissilePack(cap3b.save, 'typhoon_s').ok, false);

  // Plane #4 (Altair) fills 1-by-1 up to its 4-missile bay (4 × 115 = 460 Flys from 0)
  let altairSave = { ...save, missileStock: 0 };
  for (let m = 1; m <= 4; m++) {
    const step = buyMissilePack(altairSave, 'yastreb_m');
    assert.equal(step.ok, true);
    assert.equal(step.save.missileStock, m);
    altairSave = step.save;
  }
  assert.equal(altairSave.flys, 2000 - 4 * 115);
  const cap4 = { ok: true, save: altairSave };

  const overCap = buyMissilePack(cap4.save, 'yastreb_m');
  assert.equal(overCap.ok, false);
  assert.equal(overCap.save.missileStock, 4);

  // Spending missiles during defeat/crash STILL depletes hangar stock (never resets to full!)
  const afterCrashSpent = evaluateRaceFinish(cap4.save, {
    mapId: 'canyon',
    planeId: 'yastreb_m',
    placement: 6,
    finishTimeSec: 18.0,
    survived: false,
    reachedFinish: false,
    kills: 1,
    ringsPassed: 3,
    missilesCollected: 3,
    ammoUsed: 0,
    missilesUsed: 2,
  });
  assert.equal(
    afterCrashSpent.save.missileStock,
    2,
    'Spent purchased missiles must stay depleted even after being shot down and picking up track rockets'
  );

  // Live per-shot deduction via consumePurchasedMissile + authoritative remainingPurchasedMissiles prevents double deduction
  const liveAfter1 = consumePurchasedMissile(cap4.save, 'yastreb_m', 3);
  assert.equal(liveAfter1.missileStock, 3);
  const liveAfter2 = consumePurchasedMissile(liveAfter1, 'yastreb_m', 2);
  assert.equal(liveAfter2.missileStock, 2);
  const finishWithAuth = evaluateRaceFinish(liveAfter2, {
    mapId: 'canyon',
    planeId: 'yastreb_m',
    placement: 6,
    finishTimeSec: 21.0,
    survived: false,
    reachedFinish: false,
    kills: 0,
    ringsPassed: 2,
    missilesCollected: 4,
    ammoUsed: 0,
    missilesUsed: 2,
    remainingPurchasedMissiles: 2,
  });
  assert.equal(finishWithAuth.save.missileStock, 2);

  // Spending all 4 missiles on Altair empties the bay to 0/4 (zero hidden reserve!)
  const afterAllSpent = evaluateRaceFinish(cap4.save, {
    mapId: 'canyon',
    planeId: 'yastreb_m',
    placement: 2,
    finishTimeSec: 44.0,
    survived: true,
    reachedFinish: true,
    kills: 2,
    ringsPassed: 8,
    ammoUsed: 0,
    missilesUsed: 4,
  });
  assert.equal(afterAllSpent.save.missileStock, 0);
});

test('podium awards bonus Flys and collected Flys coins always reward players even on non-podium runs', () => {
  const save = createDefaultSave();
  const win = evaluateRaceFinish(save, {
    mapId: 'canyon',
    planeId: 'typhoon_s',
    placement: 1,
    finishTimeSec: 94.5,
    survived: true,
    reachedFinish: true,
    kills: 2,
    ringsPassed: 8,
    coinsCollected: 8,
    ammoUsed: 0,
    missilesUsed: 2,
  });
  assert.equal(win.payout.podiumFlys, MAPS[0].podiumFlys[0]);
  assert.equal(win.payout.killFlys, 2 * KILL_BONUS_FLYS);
  assert.equal(win.payout.coinFlys, 8 * FLYS_PER_COIN);
  assert.equal(
    win.payout.totalFlys,
    win.payout.podiumFlys +
      win.payout.killFlys +
      win.payout.coinFlys +
      win.payout.missionBonusFlys +
      win.payout.starBonusFlys +
      win.payout.moduleBonusFlys
  );
  // Strictly zero secret missile refill — spending missiles empties stock to 0 until repurchased!
  assert.equal(win.save.missileStock, 0);
  assert.equal(win.payout.isNewRecord, true);

  // Free plane finishing 5th keeps collected Flys coins!
  const fifth = evaluateRaceFinish(save, {
    mapId: 'canyon',
    planeId: 'strizh_1',
    placement: 5,
    finishTimeSec: 118.2,
    survived: true,
    reachedFinish: true,
    kills: 0,
    ringsPassed: 12,
    coinsCollected: 12,
    ammoUsed: 0,
    missilesUsed: 0,
  });
  assert.equal(fifth.payout.podiumFlys, 0);
  assert.ok(fifth.payout.finishFlys >= 25, 'Finishing 5th awards encouraging completion Flys');
  assert.equal(fifth.payout.coinFlys, 12 * FLYS_PER_COIN);
  assert.equal(
    fifth.payout.totalFlys,
    fifth.payout.finishFlys +
      12 * FLYS_PER_COIN +
      fifth.payout.missionBonusFlys +
      fifth.payout.starBonusFlys +
      fifth.payout.moduleBonusFlys
  );
});

test('Chapter 1 signature landmarks add real 3D scenery outside the racing corridor', () => {
  const spline = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 100, 0),
      new THREE.Vector3(90, 102, -900),
      new THREE.Vector3(-65, 98, -1800),
      new THREE.Vector3(20, 104, -2700),
    ],
    false,
    'catmullrom',
    0.45
  );

  const baseGroup = new THREE.Group();
  addMilitaryBaseLandmarks(spline, 4, baseGroup);
  assert.equal(baseGroup.children.filter((child) => child.name.startsWith('military-hangar-')).length, 3);
  assert.equal(baseGroup.children.filter((child) => child.name === 'military-control-tower').length, 1);
  for (const structure of baseGroup.children) {
    assert.ok(structure.position.y >= 4, 'Airbase landmarks must sit above the runway floor');
  }

  const alpineGroup = new THREE.Group();
  addAlpinePassLandmarks(spline, alpineGroup);
  assert.equal(alpineGroup.children.filter((child) => child.name.startsWith('alpine-cable-pylon-')).length, 2);
  assert.equal(alpineGroup.children.filter((child) => child.name.startsWith('alpine-cable-gondola-')).length, 3);
  for (const gondola of alpineGroup.children.filter((child) => child.name.startsWith('alpine-cable-gondola-'))) {
    assert.ok(gondola.position.y > spline.getPointAt(0.47).y + 120, 'Gondolas must remain well above the flight corridor');
  }
});

test('all 27 later tracks receive a distinct elevated 3D signature landmark', () => {
  const spline = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 100, 0),
      new THREE.Vector3(90, 102, -900),
      new THREE.Vector3(-65, 98, -1800),
      new THREE.Vector3(20, 104, -2700),
    ],
    false,
    'catmullrom',
    0.45
  );

  for (const map of MAPS.slice(3)) {
    const group = new THREE.Group();
    addMapSignatureLandmark(spline, map, group);
    const signature = group.children.find((child) => child.name === `signature-${map.id}`);
    assert.ok(signature, `Map #${map.index} (${map.id}) must have a signature landmark`);
    assert.ok(signature.children.length >= 3, `Map ${map.id} landmark needs a readable multi-part silhouette`);
    assert.ok(signature.position.y > 220, `Map ${map.id} landmark must sit well above the flight envelope`);
  }
});

test('all 10 maps escalate durations from snappy 36s sprints to 108s epic finale with scaled distances', () => {
  for (const map of MAPS) {
    const match = map.durationLabel.match(/(\d+)/);
    assert.ok(match, `Missing numeric seconds in durationLabel: ${map.durationLabel}`);
    const sec = Number(match[1]);
    assert.ok(sec >= 35 && sec <= 115, `Map ${map.id} duration ${sec}s must be within 35..115s`);
    assert.ok(
      map.courseLengthMeters >= 5200 && map.courseLengthMeters <= 32000,
      `Map ${map.id} courseLengthMeters=${map.courseLengthMeters} out of escalated 36-108s range`
    );
  }
});

test('Aurora shear weave rewards the clear moving corridor and damages crystal-fin collisions', () => {
  const weave: ObstacleLogicSpec = {
    id: 21,
    kind: 'aurora_shear_weave',
    t: 0.72,
    offsetX: 6,
    offsetY: 1,
    gapRadius: 9,
    pillarRadius: 2.2,
    pillarTopY: 36,
    motionType: 'oscillate_x',
    motionAmp: 2.8,
    motionSpeed: 1.2,
    motionPhase: 0,
    resolved: false,
  };

  const clear = evaluateObstacleInteraction(0.721, 0.717, 6, 1, weave, 0.2);
  assert.equal(clear.outcome, 'clean_pass');
  assert.equal(clear.rewardKind, 'aurora_weave');
  assert.equal(clear.damage, 0);

  const edge = evaluateObstacleInteraction(0.721, 0.717, 24, 1, weave, 0.2);
  assert.equal(edge.outcome, 'hit');
  assert.ok(edge.damage > 0);

  const highBypass = evaluateObstacleInteraction(0.721, 0.717, 20, 25, weave, 0.2);
  assert.equal(highBypass.outcome, 'none');
});

test('slalom rock spire detects direct hit, near-miss bonus, and safe wide bypass', () => {
  const spire: ObstacleLogicSpec = {
    id: 2,
    kind: 'pillar',
    t: 0.4,
    offsetX: -10,
    offsetY: 0,
    gapRadius: 0,
    pillarRadius: 6,
    pillarTopY: 18,
    resolved: false,
  };

  const hit = evaluateObstacleInteraction(0.401, 0.398, -8, 5, spire);
  assert.equal(hit.outcome, 'hit');
  assert.ok(hit.damage > 0);
  assert.ok(hit.pushX > 0, 'Should push player away to the right of spire');

  const nearMiss = evaluateObstacleInteraction(0.401, 0.398, -1, 6, spire);
  assert.equal(nearMiss.outcome, 'near_miss');
  assert.equal(nearMiss.damage, 0);

  const safeOver = evaluateObstacleInteraction(0.401, 0.398, -10, 21, spire);
  assert.equal(safeOver.outcome, 'none');
});

test('map difficulty escalates cleanly from map 1 to map 10 with kid-friendly armor and HP pressure', () => {
  const m1 = getMapDifficultyProfile(1);
  const m3 = getMapDifficultyProfile(3);
  const m10 = getMapDifficultyProfile(10);

  assert.ok(m1.turretCount >= 2 && m1.enemyRocketIntervalSec >= 11 && m1.enemyBurstDamage >= 5.5 && m1.enemyBurstDamage <= 7.5);
  assert.ok(m3.obstacleCount >= 10, `Map 3 should feel engaging without clutter, got ${m3.obstacleCount}`);
  assert.ok(m3.turretCount >= 3 && m3.enemyRocketIntervalSec <= 12.0);
  assert.ok(
    m10.obstacleCount >= 16 &&
      m10.obstacleCount <= 22 &&
      m10.archGapRadius >= 13.0 &&
      m10.damageScale <= 1.5 &&
      m10.enemyBurstDamage >= 10.5 &&
      m10.enemyRocketDamage >= 28,
    'Map 10 escalates obstacle & combat pressure meaningfully while staying readable'
  );

  for (let i = 1; i < 10; i++) {
    const cur = getMapDifficultyProfile(i);
    const next = getMapDifficultyProfile(i + 1);
    assert.ok(next.obstacleCount > cur.obstacleCount, `Map ${i + 1} should have more obstacles than Map ${i}`);
    assert.ok(next.archGapRadius < cur.archGapRadius, `Map ${i + 1} arch gap should be tighter than Map ${i}`);
    assert.ok(next.slitHalfWidth < cur.slitHalfWidth, `Map ${i + 1} slit width should be tighter than Map ${i}`);
    assert.ok(next.damageScale > cur.damageScale, `Map ${i + 1} damage should exceed Map ${i}`);
    assert.ok(next.turretCount >= cur.turretCount, `Map ${i + 1} turrets should be >= Map ${i}`);
  }
});

test('rivals ahead of the player NEVER shoot or fire rockets backward; only chasing fighters fire forward', () => {
  const fwd = { x: 0, y: 0, z: -1 };
  // Rival is AHEAD of last-place player (shooterT=0.25, targetT=0.20, target behind at z=+100): CANNOT fire backward!
  assert.equal(
    canEnemyFireForward(0.25, 0.2, { x: 0, y: 50, z: -500 }, fwd, { x: 0, y: 50, z: -400 }),
    false
  );
  // Rival is BEHIND player (shooterT=0.20, targetT=0.24, target 120u ahead along -Z): CAN fire forward!
  assert.equal(
    canEnemyFireForward(0.2, 0.24, { x: 0, y: 50, z: -400 }, fwd, { x: 5, y: 52, z: -520 }),
    true
  );
});

test('twin-pillar slit and horizontal skybridge beam evaluate clean pass and scaled damage hits', () => {
  const slit: ObstacleLogicSpec = {
    id: 3,
    kind: 'slit',
    t: 0.5,
    offsetX: -6,
    offsetY: 0,
    gapRadius: 8,
    pillarRadius: 0,
    pillarTopY: 40,
    damageMultiplier: 1.5,
    resolved: false,
  };
  assert.equal(evaluateObstacleInteraction(0.501, 0.498, -4, 4, slit).outcome, 'clean_pass');
  const slitHit = evaluateObstacleInteraction(0.501, 0.498, 8, 4, slit);
  assert.equal(slitHit.outcome, 'hit');
  assert.equal(slitHit.damage, 39);
  assert.ok(slitHit.pushX < 0);

  const beam: ObstacleLogicSpec = {
    id: 4,
    kind: 'beam',
    t: 0.65,
    offsetX: 0,
    offsetY: 2,
    gapRadius: 0,
    pillarRadius: 5,
    pillarTopY: 0,
    damageMultiplier: 2,
    resolved: false,
  };
  const beamHit = evaluateObstacleInteraction(0.651, 0.648, 0, 3, beam);
  assert.equal(beamHit.outcome, 'hit');
  assert.equal(beamHit.damage, 50);

  const beamNear = evaluateObstacleInteraction(0.651, 0.648, 0, 9, beam);
  assert.equal(beamNear.outcome, 'near_miss');
  assert.equal(beamNear.damage, 0);

  const beamClear = evaluateObstacleInteraction(0.651, 0.648, 0, -12, beam);
  assert.equal(beamClear.outcome, 'clean_pass');
});

test('aircraft agility stays progressive while retaining more flight inertia', () => {
  let prev = computeFlightAgility(PLANES[0].index, PLANES[0].handling);
  assert.ok(prev.lateralSpeed >= 60, 'Tier 1 must stay controllable while retaining deliberate movement');
  for (let i = 1; i < PLANES.length; i++) {
    const cur = computeFlightAgility(PLANES[i].index, PLANES[i].handling);
    assert.ok(
      cur.lateralSpeed > prev.lateralSpeed,
      `Plane ${PLANES[i].name} should steer faster than ${PLANES[i - 1].name}`
    );
    assert.ok(
      cur.responseDamping > prev.responseDamping,
      `Plane ${PLANES[i].name} should snap tighter than ${PLANES[i - 1].name}`
    );
    assert.ok(cur.barrelEvadeBurst > prev.barrelEvadeBurst);
    prev = cur;
  }
  const freeTier2 = computeFlightAgility(PLANES[1].index, PLANES[1].handling);
  const paidTier3 = computeFlightAgility(PLANES[2].index, PLANES[2].handling);
  assert.ok(
    paidTier3.lateralSpeed - freeTier2.lateralSpeed >= 18,
    'Paid/ad-unlocked jets from Tier 3 onward should have noticeably superior agility over free starter planes'
  );
  assert.ok(prev.lateralSpeed >= 130 && prev.lateralSpeed < 135, 'Top-tier jet should stay fast without arcade-like lateral snap');
});

test('floating sky obstacles allow flying cleanly underneath, around, and animate dynamically', () => {
  const skyDrone: ObstacleLogicSpec = {
    id: 10,
    kind: 'pillar',
    t: 0.45,
    offsetX: 0,
    offsetY: 4,
    gapRadius: 0,
    pillarRadius: 6,
    pillarBottomY: -4,
    pillarTopY: 12,
    motionType: 'oscillate_x',
    motionAmp: 16,
    motionSpeed: Math.PI / 2,
    motionPhase: 0,
    resolved: false,
  };

  // At t=0, drone is centered at X=0 -> flying under (Y=-9) is safe!
  const underSafe = evaluateObstacleInteraction(0.451, 0.448, 0, -9, skyDrone, 0);
  assert.equal(underSafe.outcome, 'none');

  // At elapsed=1.0s, sin(pi/2)=1 -> drone shifted to X=+16! Center X=0 is completely clear, X=+16 hits!
  const shiftedOffsets = getDynamicObstacleOffsets(skyDrone, 1.0);
  assert.ok(Math.abs(shiftedOffsets.offsetX - 16) < 0.01);

  const centerClear = evaluateObstacleInteraction(0.451, 0.448, 0, 4, skyDrone, 1.0);
  assert.equal(centerClear.outcome, 'none');

  const hitMoving = evaluateObstacleInteraction(0.451, 0.448, 16, 4, skyDrone, 1.0);
  assert.equal(hitMoving.outcome, 'hit');
});

test('maps 2..10 schedule unexpected mid-flight weather/turbulence moments within safe spline bounds', () => {
  assert.equal(getTrackSurpriseEvents(1).length, 0);
  for (let m = 2; m <= 10; m++) {
    const events = getTrackSurpriseEvents(m);
    assert.ok(events.length >= 1, `Map ${m} should have dynamic surprise events`);
    for (const ev of events) {
      assert.ok(ev.triggerT > 0.2 && ev.triggerT < 0.85);
      assert.ok(ev.banner.length > 0);
      assert.ok(Math.hypot(ev.impulseX, ev.impulseY) >= 15);
    }
  }
});

test('first 3 tracks (League I) open immediately and League II+ tracks unlock via Stars/missions', () => {
  const save = createDefaultSave();
  assert.equal(FREE_MAP_IDS.length, 3);
  assert.deepEqual(FREE_MAP_IDS, ['canyon', 'emerald_bay', 'alpine']);
  assert.deepEqual(save.ownedMaps, FREE_MAP_IDS);

  assert.equal(isMapUnlocked(save, 'canyon'), true);
  assert.equal(isMapUnlocked(save, 'emerald_bay'), true);
  assert.equal(isMapUnlocked(save, 'alpine'), true);
  assert.equal(isMapUnlocked(save, 'glacier'), false);
  assert.equal(buyMapWithFlys(save, 'glacier').ok, false);

  // Earning 3★ on Track 1 alone does NOT bypass League I; earning 6★ across Tracks 1-2 unlocks League II!
  const firstMap = MAPS[0];
  const res1 = evaluateRaceFinish(save, {
    mapId: firstMap.id,
    planeId: 'typhoon_s',
    placement: 1,
    finishTimeSec: 36,
    survived: true,
    reachedFinish: true,
    kills: 2,
    ringsPassed: 12,
    coinsCollected: 12,
    stuntsPassed: 8,
    nearMisses: 5,
    barrelRolls: 4,
    finalArmorPct: 90,
    ammoUsed: 0,
    missilesUsed: 0,
  });
  assert.equal(res1.payout.missionNewlyCompleted, true);
  assert.equal(isMapUnlocked(res1.save, 'glacier'), false);

  const res2 = evaluateRaceFinish(res1.save, {
    mapId: MAPS[1].id,
    planeId: 'typhoon_s',
    placement: 1,
    finishTimeSec: 44,
    survived: true,
    reachedFinish: true,
    kills: 2,
    ringsPassed: 12,
    coinsCollected: 12,
    cargoDelivered: true,
    ammoUsed: 0,
    missilesUsed: 0,
  });
  assert.equal(isMapUnlocked(res2.save, 'glacier'), true);
  const selected = buyMapWithFlys(res2.save, 'glacier');
  assert.equal(selected.ok, true);
  assert.equal(selected.save.selectedMapId, 'glacier');
});

test('evaluateMissionProgress checks all 10 mission objective types accurately', () => {
  const baseRun = {
    survived: true,
    reachedFinish: true,
    placement: 1,
    kills: 3,
    ringsPassed: 12,
    coinsCollected: 12,
    stuntsPassed: 6,
    nearMisses: 4,
    barrelRolls: 5,
    finalArmorPct: 75,
    boostTimeSec: 12,
    obstacleHits: 0,
    missilesCollected: 3,
  };
  const seenTypes = new Set<string>();
  for (const m of MAPS) {
    seenTypes.add(m.mission.type);
    const ev = evaluateMissionProgress(m.id, {
      ...baseRun,
      placement: 1,
      kills: m.mission.type === 'destroy_rivals' ? m.mission.target : 0,
      coinsCollected: m.mission.type === 'collect_coins' ? m.mission.target : 0,
      ringsPassed: m.mission.type === 'collect_coins' ? m.mission.target : 0,
      stuntsPassed: m.mission.type === 'clean_stunts' ? m.mission.target : 0,
      nearMisses: m.mission.type === 'near_misses' ? m.mission.target : 0,
      barrelRolls: m.mission.type === 'barrel_rolls' ? m.mission.target : 0,
      finalArmorPct: m.mission.type === 'survive_armor' ? m.mission.target : 0,
      boostTimeSec: m.mission.type === 'boost_time' ? m.mission.target : 0,
      obstacleHits: m.mission.type === 'clean_finish' ? m.mission.target : 9,
      missilesCollected: m.mission.type === 'collect_missiles' ? m.mission.target : 0,
    });
    assert.equal(ev.completed, true, `Map ${m.id} (${m.mission.type}) should complete when target met`);

    const fail = evaluateMissionProgress(m.id, {
      survived: false,
      reachedFinish: false,
      placement: 6,
      kills: 0,
      ringsPassed: 0,
      coinsCollected: 0,
      stuntsPassed: 0,
      nearMisses: 0,
      barrelRolls: 0,
      finalArmorPct: 0,
      boostTimeSec: 0,
      obstacleHits: 9,
      missilesCollected: 0,
    });
    assert.equal(fail.completed, false, `Map ${m.id} (${m.mission.type}) should fail on 0 progress / DNF`);
  }
  assert.ok(seenTypes.size >= 8, `Mission types should cover broad variety across 10 tracks, got ${seenTypes.size}`);

  // Extra edge check: clean_finish fails if finished with too many hits
  const volcanoFail = evaluateMissionProgress('volcano', {
    ...baseRun,
    obstacleHits: 3,
  });
  assert.equal(volcanoFail.completed, false, 'clean_finish must fail when hits exceed target');

  // Extra edge check: boost_time & collect_missiles fail below target
  assert.equal(evaluateMissionProgress('sunset_city', { ...baseRun, boostTimeSec: 2 }).completed, false);
  assert.equal(evaluateMissionProgress('sahara', { ...baseRun, missilesCollected: 1 }).completed, false);
});

test('Map 8 keeps its deep-space vertical dive route and a readable escape lane', () => {
  for (const id of ['storm_sea'] as const) {
    const storm = MAPS.find((m) => m.id === id)!;
    const minY = Math.min(...storm.waypoints.map((w) => w[1]));
    const startY = storm.waypoints[0][1];
    const endY = storm.waypoints[storm.waypoints.length - 1][1];
    assert.ok(startY > 70 && endY > 70, `${id} starts and finishes high above ocean surface`);
    assert.ok(minY < 25, `${id} must dive below y=25, got ${minY}`);
    const flak = buildMapEncounterSpecs(storm, 15.0, 1.0).filter((spec) => spec.kind === 'aa_flak_curtain');
    assert.ok(flak.length >= 6, `${id} keeps its naval flak challenge`);
    assert.ok(flak.every((spec) => (spec.motionAmp ?? 0) <= 7.0 && (spec.motionSpeed ?? 0) <= 1.2),
      `${id} flak drift must stay readable near the underwater route`);
  }
});

test('falling rock motion plunges dynamically and lethal Map 9 lava kills immediately on touch', () => {
  const boulder: ObstacleLogicSpec = {
    id: 21,
    kind: 'pillar',
    t: 0.35,
    offsetX: 6,
    offsetY: 0,
    gapRadius: 0,
    pillarRadius: 5.5,
    pillarBottomY: -9,
    pillarTopY: 9,
    motionType: 'fall_loop',
    motionAmp: 24,
    motionSpeed: 0.5,
    motionPhase: 0,
    resolved: false,
  };
  const yStart = getDynamicObstacleOffsets(boulder, 0).offsetY;
  const yLater = getDynamicObstacleOffsets(boulder, 1.0).offsetY;
  assert.ok(yLater < yStart, 'Falling boulder should drop downward over elapsed time');

  const lethalEnergyBeam: ObstacleLogicSpec = {
    id: 99,
    kind: 'beam',
    t: 0.5,
    offsetX: 0,
    offsetY: 0,
    gapRadius: 10,
    pillarRadius: 4,
    pillarTopY: 0,
    lethal: true,
    resolved: false,
  };
  const lethalBeamHit = evaluateObstacleInteraction(0.501, 0.498, 22, 0, lethalEnergyBeam);
  assert.equal(lethalBeamHit.outcome, 'hit');
  assert.equal(lethalBeamHit.damage, 999);
});

test('loadPilotSave sanitizes malformed localStorage fields instead of crashing UI render', () => {
  const originalWindow = (globalThis as { window?: unknown }).window;
  try {
    const store = new Map<string, string>();
    store.set(
      SAVE_KEY,
      JSON.stringify({
        flys: null,
        ammo: 'bad',
        missileStock: NaN,
        selectedPlaneId: 'nonexistent',
        selectedMapId: 'nonexistent_map',
        ownedPlanes: ['strizh_1', 'invalid_plane'],
        ownedMaps: null,
        armorLevels: null,
        bestTimesSec: [1, 2],
      })
    );
    (globalThis as { window: unknown }).window = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
      },
    };
    const safe = loadPilotSave();
    assert.equal(typeof safe.flys, 'number');
    assert.equal(Number.isFinite(safe.flys), true);
    assert.equal(safe.selectedPlaneId, 'strizh_1');
    assert.equal(safe.selectedMapId, 'canyon');
    assert.deepEqual(safe.armorLevels, {});
    assert.deepEqual(safe.bestTimesSec, {});
    assert.equal(typeof safe.flys.toLocaleString('ru-RU'), 'string');
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  }
});

test('tilted slit and tilted skybridge beam rotate safe corridors and push vectors cleanly', () => {
  // 90-degree (PI/2) tilted slit becomes a horizontal corridor around offsetY:
  // at tiltAngle = Math.PI/2, rx = dy, ry = -dx -> safe band is |dy| <= gapRadius (8), while dx up to 40 is inside height band.
  const tiltedSlit: ObstacleLogicSpec = {
    id: 101,
    kind: 'slit',
    variant: 1,
    t: 0.5,
    offsetX: 0,
    offsetY: 4,
    gapRadius: 8,
    pillarRadius: 0,
    pillarTopY: 40,
    tiltAngle: Math.PI / 2,
    resolved: false,
  };
  assert.equal(evaluateObstacleInteraction(0.501, 0.498, 12, 4, tiltedSlit).outcome, 'clean_pass');
  const tiltedSlitHit = evaluateObstacleInteraction(0.501, 0.498, 0, 16, tiltedSlit);
  assert.equal(tiltedSlitHit.outcome, 'hit');
  assert.ok(tiltedSlitHit.pushY < 0, 'Tilted slit hit above gap should push downward along local rotated normal');

  // 45-degree diagonal beam blocks along the diagonal axis rx = (dx + dy)/sqrt(2), ry = (-dx + dy)/sqrt(2)
  const diagBeam: ObstacleLogicSpec = {
    id: 102,
    kind: 'beam',
    variant: 1,
    t: 0.7,
    offsetX: 0,
    offsetY: 0,
    gapRadius: 0,
    pillarRadius: 4,
    pillarTopY: 0,
    tiltAngle: Math.PI / 4,
    resolved: false,
  };
  // Along the diagonal centerline (dx=10, dy=10): ry = 0 -> direct hit!
  assert.equal(evaluateObstacleInteraction(0.701, 0.698, 10, 10, diagBeam).outcome, 'hit');
  // Perpendicular far away from the diagonal (dx=-12, dy=12): |ry| ~ 16.97 > 4 -> clean pass!
  assert.equal(evaluateObstacleInteraction(0.701, 0.698, -12, 12, diagBeam).outcome, 'clean_pass');
});

test('surpriseShift obstacle motion stays bounded while adding non-uniform harmonic weave', () => {
  const harmonicObstacle: ObstacleLogicSpec = {
    id: 103,
    kind: 'pillar',
    variant: 2,
    t: 0.6,
    offsetX: 3,
    offsetY: 1,
    gapRadius: 12,
    pillarRadius: 0,
    pillarTopY: 0,
    motionType: 'oscillate_x',
    motionAmp: 10,
    motionSpeed: 1.4,
    motionPhase: 0.5,
    surpriseShift: true,
    resolved: false,
  };
  const samples = [0, 0.5, 1.2, 2.3, 4.7, 8.1];
  const values = samples.map((sec) => getDynamicObstacleOffsets(harmonicObstacle, sec));
  const distinctX = new Set(values.map((v) => v.offsetX.toFixed(3)));
  assert.ok(distinctX.size >= 5, 'Dynamic harmonic obstacle should vary smoothly across timestamps');
  for (const v of values) {
    // Max possible amplitude: motionAmp * (1 + 0.35) = 13.5 around offsetX=3
    assert.ok(Math.abs(v.offsetX - 3) <= 13.6, `offsetX=${v.offsetX} exceeded bounded envelope`);
  }
});

test('CrazyGames multi-video rewarded packs remove flys_18000, enforce step progress, and scale value per ad monotonically', () => {
  assert.equal(FLYS_STORE_PACKS.length, 4);
  assert.equal(
    FLYS_STORE_PACKS.some((p) => p.id === 'flys_18000'),
    false,
    'Overgenerous flys_18000 max drop must be removed'
  );

  let prevValuePerAd = 0;
  for (const pack of FLYS_STORE_PACKS) {
    assert.equal('priceRub' in pack, false, `Pack ${pack.id} must not expose fiat pricing`);
    assert.equal('oldPriceRub' in pack, false, `Pack ${pack.id} must not expose old fiat pricing`);
    assert.ok(pack.adLabel.length > 0);
    assert.ok(pack.flysGrant > 0);
    assert.ok(pack.adsRequired >= 1 && pack.adsRequired <= 4);
    const valPerAd = (pack.flysGrant + (pack.bonusMissiles ?? 0) * (MISSILE_PACK_COST_FLYS / MISSILE_PACK_QTY)) / pack.adsRequired;
    assert.ok(
      valPerAd >= prevValuePerAd,
      `Larger multi-video pack ${pack.id} (${valPerAd.toFixed(1)}/ad) must be at least as rewarding per ad as previous tier (${prevValuePerAd.toFixed(1)}/ad)`
    );
    prevValuePerAd = valPerAd;
  }

  // 1-video starter pack grants instantly
  const base = createDefaultSave();
  const afterAdCrate = purchaseFlysPack(base, 'flys_starter');
  assert.equal(afterAdCrate.ok, true);
  assert.equal(afterAdCrate.completed, true);
  assert.equal(afterAdCrate.save.flys, base.flys + 450);

  // 3-video pack requires 3 completed ads and resets after claiming
  let progSave = afterAdCrate.save;
  const w1 = purchaseFlysPack(progSave, 'flys_3500');
  assert.equal(w1.completed, false);
  assert.equal(w1.watched, 1);
  assert.equal(w1.required, 3);
  assert.equal(w1.save.flys, progSave.flys);
  assert.equal(w1.save.adPackProgress.flys_3500, 1);

  const w2 = purchaseFlysPack(w1.save, 'flys_3500');
  assert.equal(w2.completed, false);
  assert.equal(w2.watched, 2);
  assert.equal(w2.save.flys, progSave.flys);

  const w3 = purchaseFlysPack(w2.save, 'flys_3500');
  assert.equal(w3.completed, true);
  assert.equal(w3.flysGranted, 1250);
  assert.equal(w3.missilesGranted, 3);
  assert.equal(w3.save.flys, progSave.flys + 1250);
  assert.equal(w3.save.adPackProgress.flys_3500, undefined);

  const doubled = grantAdBonusFlys(w3.save, 140);
  assert.equal(doubled.flys, w3.save.flys + 140);
  assert.equal(grantAdBonusFlys(doubled, 0).flys, doubled.flys);
  assert.equal(grantAdBonusFlys(doubled, -50).flys, doubled.flys);
});

test('RU and EN localization covers all 10 planes, 10 maps, surprise banners, and save.lang persistence', () => {
  for (const plane of PLANES) {
    const ru = getLocalizedPlane(plane, 'ru');
    const en = getLocalizedPlane(plane, 'en');
    assert.ok(ru.name.length > 0 && en.name.length > 0);
    assert.notEqual(ru.name, en.name, `Plane ${plane.id} should have distinct EN title`);
  }
  for (const map of MAPS) {
    const ru = getLocalizedMap(map, 'ru');
    const en = getLocalizedMap(map, 'en');
    assert.ok(ru.name.length > 0 && en.name.length > 0);
    assert.notEqual(ru.name, en.name, `Map ${map.id} should have distinct EN title`);
    assert.ok(getLocalizedMission(map, 'ru').title.length > 0);
    assert.ok(getLocalizedMission(map, 'en').title.length > 0);
  }
  for (const pack of FLYS_STORE_PACKS) {
    assert.ok(getLocalizedPack(pack, 'en').title.length > 0);
  }

  assert.equal(getLocalizedRivalCallsigns('en').length, 5);
  assert.equal(getLocalizedRivalCallsigns('ru').length, 5);
  assert.equal(getUiStrings('en').allTracksFreeBadge, '3 OPEN · 30 TRACKS');
  assert.equal(getEngineStrings('en').boostActive, 'AFTERBURNER ENGAGED!');
  assert.notEqual(
    getTrackSurpriseEvents(3, 'en')[0].banner,
    getTrackSurpriseEvents(3, 'ru')[0].banner
  );

  assert.equal(detectDefaultLang(), 'en');
  assert.equal(getUiStrings('en').formatPlacement(1), '1ST PLACE');
  assert.equal(getUiStrings('en').formatPlacement(2), '2ND PLACE');
  assert.equal(getUiStrings('en').formatPlacement(3), '3RD PLACE');
  assert.equal(getUiStrings('en').formatPlacement(4), '4TH PLACE');
  assert.equal(getUiStrings('ru').formatPlacement(3), '3 МЕСТО');

  const originalWindow = (globalThis as { window?: unknown }).window;
  try {
    const store = new Map<string, string>();
    store.set(SAVE_KEY, JSON.stringify({ lang: 'ru', flys: 500 }));
    (globalThis as { window: unknown }).window = {
      location: { hostname: 'localhost' },
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
      },
    };
    const loadedRu = loadPilotSave();
    assert.equal(loadedRu.lang, 'ru');

    store.set(SAVE_KEY, JSON.stringify({ lang: 'invalid' }));
    const fallbackEn = loadPilotSave();
    assert.equal(fallbackEn.lang, 'en');
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  }
});

test('afterburner boost and active maneuvers reduce hit exposure without granting a damage immunity shield', () => {
  const normalStraight = getBoostCombatDefense(false, 680, false);
  const normalManeuver = getBoostCombatDefense(false, 680, true);
  const boostingStraight = getBoostCombatDefense(true, 920, false);
  const boostingManeuver = getBoostCombatDefense(true, 920, true);

  assert.equal(normalStraight.damageMultiplier, 1);
  assert.equal(boostingManeuver.damageMultiplier, 1);
  assert.ok(normalManeuver.enemyBoltHitDistSq < normalStraight.enemyBoltHitDistSq);
  assert.ok(boostingStraight.enemyBoltHitDistSq < normalStraight.enemyBoltHitDistSq);
  assert.ok(boostingManeuver.enemyBoltHitDistSq < boostingStraight.enemyBoltHitDistSq);
  assert.ok(boostingManeuver.enemyMissileTurnRate < boostingStraight.enemyMissileTurnRate);
  assert.ok(boostingStraight.enemyMissileTurnRate < normalManeuver.enemyMissileTurnRate);

  const playerBoostWorldSpeed = 920 * 0.32;
  assert.ok(
    boostingStraight.enemyMissileSpeedUnits > playerBoostWorldSpeed &&
      boostingStraight.enemyMissileTurnRate < normalStraight.enemyMissileTurnRate,
    `Expected boosted player (${playerBoostWorldSpeed}) to weaken missile turn tracking without straight-line speed immunity`
  );
  assert.ok(normalStraight.enemyMissileSpeedUnits > 680 * 0.32);
});

test('rivals separate into realistic tiers: top aces contest P1/P2 while backmarkers stay behind skilled pilots', () => {
  const falconStats = computePlaneCombatStats(PLANES[9].id, createDefaultSave()); // Tier 10 flagship (~770 top, ~1010 boost)
  const matchedAceBase = computeRivalBaseSpeedKmh(falconStats.topSpeedKmh, 10, 10, 0);
  const earlyMapAceBase = computeRivalBaseSpeedKmh(falconStats.topSpeedKmh, 10, 1, 0);

  // 1. On matched Map 10, when player cruises without boosting and Rank 0 Ace ignites afterburner, Ace surges to overtake!
  const rivalSurgeSpeed = computeRivalTargetSpeedKmh({
    rivalBaseSpeedKmh: matchedAceBase,
    rivalT: 0.498,
    playerT: 0.5,
    playerSpeedKmh: falconStats.topSpeedKmh,
    playerTopSpeedKmh: falconStats.topSpeedKmh,
    playerBoostSpeedKmh: falconStats.boostSpeedKmh,
    playerBoosting: false,
    rivalBoosting: true,
    aggression: 0.9,
    rankIndex: 0,
  });
  assert.ok(
    rivalSurgeSpeed > falconStats.topSpeedKmh + 60,
    `Expected boosting Ace rival (${rivalSurgeSpeed}) to challenge & pass cruising Tier 10 player (${falconStats.topSpeedKmh})`
  );

  // 2. When player fires afterburner, player gets decisive overtake edge past rivals!
  const rivalWhilePlayerBoosts = computeRivalTargetSpeedKmh({
    rivalBaseSpeedKmh: matchedAceBase,
    rivalT: 0.501,
    playerT: 0.5,
    playerSpeedKmh: falconStats.boostSpeedKmh,
    playerTopSpeedKmh: falconStats.topSpeedKmh,
    playerBoostSpeedKmh: falconStats.boostSpeedKmh,
    playerBoosting: true,
    rivalBoosting: false,
    aggression: 0.9,
    rankIndex: 0,
  });
  assert.ok(
    rivalWhilePlayerBoosts < falconStats.boostSpeedKmh &&
      rivalWhilePlayerBoosts >= falconStats.topSpeedKmh * 0.95,
    `Boosted player (${falconStats.boostSpeedKmh}) must pull past rival (${rivalWhilePlayerBoosts})`
  );

  // 3. Trailing Ace (Rank 0) on matched Map 10 catches up via slipstream to stay on player's tail
  const aceChaseSpeed = computeRivalTargetSpeedKmh({
    rivalBaseSpeedKmh: matchedAceBase,
    rivalT: 0.485,
    playerT: 0.5,
    playerSpeedKmh: falconStats.topSpeedKmh,
    playerTopSpeedKmh: falconStats.topSpeedKmh,
    playerBoostSpeedKmh: falconStats.boostSpeedKmh,
    playerBoosting: false,
    rivalBoosting: true,
    aggression: 0.9,
    rankIndex: 0,
  });
  assert.ok(aceChaseSpeed > falconStats.topSpeedKmh * 1.12);

  // 3b. On early Map 1, unlocked Flagship #10 does NOT suffer rubber-banding from trailing rivals!
  const earlyAceBehindSpeed = computeRivalTargetSpeedKmh({
    rivalBaseSpeedKmh: earlyMapAceBase,
    rivalT: 0.48,
    playerT: 0.5,
    playerSpeedKmh: falconStats.topSpeedKmh,
    playerTopSpeedKmh: falconStats.topSpeedKmh,
    playerBoostSpeedKmh: falconStats.boostSpeedKmh,
    playerBoosting: false,
    rivalBoosting: false,
    aggression: 0.55,
    rankIndex: 0,
  });
  assert.ok(
    earlyAceBehindSpeed <= falconStats.topSpeedKmh * 1.02,
    `Early-map rival (${earlyAceBehindSpeed}) should not rubber-band past Flagship #10 (${falconStats.topSpeedKmh})`
  );

  // 4. Trailing Backmarker (Rank 4) does NOT rubber-band past a cleanly flying player (prevents stuck-in-6th bug!)
  const backmarkerBehindSpeed = computeRivalTargetSpeedKmh({
    rivalBaseSpeedKmh: computeRivalBaseSpeedKmh(falconStats.topSpeedKmh, 10, 10, 4),
    rivalT: 0.45,
    playerT: 0.5,
    playerSpeedKmh: falconStats.topSpeedKmh,
    playerTopSpeedKmh: falconStats.topSpeedKmh,
    playerBoostSpeedKmh: falconStats.boostSpeedKmh,
    playerBoosting: false,
    rivalBoosting: false,
    aggression: 0.9,
    rankIndex: 4,
  });
  assert.ok(
    backmarkerBehindSpeed < falconStats.topSpeedKmh,
    `Backmarker behind player (${backmarkerBehindSpeed}) must stay slower than clean cruise speed (${falconStats.topSpeedKmh})`
  );
});

test('Map 6 and Map 9 keep their authored fog and difficulty tuning after the storm-rain update', () => {
  const sahara = MAPS.find((m) => m.id === 'sahara')!;
  const volcano = MAPS.find((m) => m.id === 'volcano')!;
  assert.ok(sahara.palette.fogDensity <= 0.00028, 'Sahara should have clean visibility without mud fog');
  assert.equal(volcano.palette.fogDensity, 0.00215, 'Map 9 Storm Break keeps dense heavy-rain low visibility fog');

  const m6 = getMapDifficultyProfile(6);
  const m9 = getMapDifficultyProfile(9);
  assert.ok(m6.archGapRadius >= 13, 'Sahara sky arches should have comfortable fly-through clearance');
  assert.ok(m9.archGapRadius < m6.archGapRadius, 'Map 9 remains tighter and harder than Sahara');
});

test('tightened combat pressure wears down armor, creates close-call danger, and rewards upgrades', () => {
  const baseSave = createDefaultSave();

  // 1. Tier 1 Swift on Map 1 is fair and finishable, while passive flight shreds base armor
  const swiftStats = computePlaneCombatStats('strizh_1', baseSave);
  const swiftMap1Combat = computeCombatIntensityProfile(1, 1);
  const swiftMap1Skilled = applyIncomingDamage(swiftStats.maxArmor, swiftStats.maxHp, swiftMap1Combat.expectedRawDamageRange[0]);
  const swiftMap1Passive = applyIncomingDamage(swiftStats.maxArmor, swiftStats.maxHp, swiftMap1Combat.expectedRawDamageRange[1]);
  assert.equal(swiftMap1Skilled.destroyed, false, 'Active Swift survives Map 1');
  assert.ok(swiftMap1Skilled.nextArmor < swiftStats.maxArmor, 'Swift takes visible armor wear on Map 1');
  assert.ok(swiftMap1Passive.nextArmor <= 10, `Passive Map 1 shreds armor, got ${swiftMap1Passive.nextArmor}`);

  // 2. Under-tiered Starter Swift on Map 8 takes MUCH heavier overmatch damage than on Map 1
  const swiftMap8Combat = computeCombatIntensityProfile(1, 8);
  assert.ok(
    swiftMap8Combat.tierDamageMul > swiftMap1Combat.tierDamageMul + 0.5 &&
      swiftMap8Combat.rivalCooldownMul < swiftMap1Combat.rivalCooldownMul,
    'Under-tiered starter plane suffers authentic combat overmatch on harder tracks'
  );

  // 3. Tier 3 Typhoon on Map 3: armor upgrades widen survival margin clearly
  const typhoonStats = computePlaneCombatStats('typhoon_s', baseSave);
  const typhoonCombat = computeCombatIntensityProfile(3, 3);
  const typhoonPassive = applyIncomingDamage(typhoonStats.maxArmor, typhoonStats.maxHp, typhoonCombat.expectedRawDamageRange[1]);
  const upgradedSave = { ...baseSave, armorLevels: { typhoon_s: 3 } };
  const typhoonUpgraded = computePlaneCombatStats('typhoon_s', upgradedSave);
  const typhoonUpgradedRes = applyIncomingDamage(
    typhoonUpgraded.maxArmor,
    typhoonUpgraded.maxHp,
    typhoonCombat.expectedRawDamageRange[1]
  );
  assert.equal(typhoonUpgradedRes.destroyed, false, 'Buying Armor protects Tier 3 on Map 3');
  assert.ok(
    typhoonUpgradedRes.nextArmor + typhoonUpgradedRes.nextHp > typhoonPassive.nextArmor + typhoonPassive.nextHp + 35,
    'Buying Armor visibly widens survival margin'
  );

  // 4. Tier 6 Buran & Tier 10 Falcon Gold feel real late-track danger when unarmored
  for (const [planeId, mapIdx] of [
    ['buran_9', 6],
    ['sokol_x_gold', 6],
    ['sokol_x_gold', 10],
  ] as const) {
    const pDefIdx = planeId === 'buran_9' ? 6 : 10;
    const stats = computePlaneCombatStats(planeId, baseSave);
    const combat = computeCombatIntensityProfile(pDefIdx, mapIdx);
    const passiveFull = applyIncomingDamage(stats.maxArmor, stats.maxHp, combat.expectedRawDamageRange[1]);
    assert.ok(
      passiveFull.nextArmor === 0,
      `${planeId} flying passively on map ${mapIdx} should break all base armor, got ${passiveFull.nextArmor}/${stats.maxArmor}`
    );
    const skilledFull = applyIncomingDamage(stats.maxArmor, stats.maxHp, combat.expectedRawDamageRange[0]);
    assert.ok(skilledFull.nextArmor < stats.maxArmor * 0.5, `${planeId} still feels real combat wear on map ${mapIdx}`);
  }

  const falconMatchedRatios = computeRivalRankRatios(10, 10);
  assert.ok(
    falconMatchedRatios[0] > 1.0 && falconMatchedRatios[3] < 1.0,
    'Matched Map 10 keeps top aces competitive while backmarkers trail cleanly'
  );
  const falconEarlyRatios = computeRivalRankRatios(10, 1);
  assert.ok(
    falconEarlyRatios[1] < 1.0 && falconEarlyRatios[2] < 1.0,
    'Unlocked Flagship #10 dominates early maps without rubber-band drag'
  );
});

test('getCrashRecommendation advises armor, missiles, and new aircraft according to pilot state in RU and EN', () => {
  const base = createDefaultSave();

  // Starter plane on Map 3+ -> recommends switching to 3rd starter Kestrel + armor
  const oldPlaneAdviceRu = getCrashRecommendation(base, 'strizh_1', 'alpine', 'ru');
  assert.equal(oldPlaneAdviceRu.suggestNewPlane, true);
  assert.equal(oldPlaneAdviceRu.suggestArmor, true);
  assert.equal(oldPlaneAdviceRu.targetHangarStep, 'planes');
  assert.ok(oldPlaneAdviceRu.secondaryArmorLabel);
  assert.match(oldPlaneAdviceRu.message, /брон/i);

  const oldPlaneAdviceEn = getCrashRecommendation(base, 'korsar_2', 'alpine', 'en');
  assert.equal(oldPlaneAdviceEn.suggestNewPlane, true);
  assert.equal(oldPlaneAdviceEn.targetHangarStep, 'planes');

  // Mid/elite plane with 0 armor upgrades and empty missiles -> recommends buying armor & missiles
  const lowArmorLowMissiles = { ...base, armorLevels: {}, missileStock: 1 };
  const jetAdviceRu = getCrashRecommendation(lowArmorLowMissiles, 'buran_9', 'sahara', 'ru');
  assert.equal(jetAdviceRu.suggestArmor, true);
  assert.equal(jetAdviceRu.suggestMissiles, true);
  assert.equal(jetAdviceRu.targetHangarStep, 'tuning');
  assert.match(jetAdviceRu.message, /ракет/i);
  assert.match(jetAdviceRu.message, /брон/i);

  // Max armor + low missiles -> recommends restocking missiles & maneuvering
  const maxArmorLowMissiles = { ...base, armorLevels: { sokol_x_gold: 5 }, missileStock: 2 };
  const missileAdviceEn = getCrashRecommendation(maxArmorLowMissiles, 'sokol_x_gold', 'stratosphere', 'en');
  assert.equal(missileAdviceEn.suggestArmor, false);
  assert.equal(missileAdviceEn.suggestMissiles, true);
  assert.equal(missileAdviceEn.targetHangarStep, 'tuning');
});

test('selectDistinctRivalModelIndices always assigns 5 unique aircraft models distinct from the player across all 10x10 tier matchups', () => {
  for (let planeIdx = 1; planeIdx <= PLANES.length; planeIdx++) {
    for (let mapTier = 1; mapTier <= 10; mapTier++) {
      const picked = selectDistinctRivalModelIndices(planeIdx, mapTier, PLANES.length);
      assert.equal(picked.length, 5);
      const unique = new Set(picked);
      assert.equal(
        unique.size,
        5,
        `Expected 5 distinct rivals for plane=${planeIdx}, tier=${mapTier}, got ${JSON.stringify(picked)}`
      );
      assert.equal(
        unique.has(planeIdx - 1),
        false,
        `Rivals must not clone player plane ${planeIdx} on tier ${mapTier}`
      );
      for (let i = 1; i < picked.length; i++) {
        assert.ok(picked[i] < picked[i - 1], 'Rival tiers should descend cleanly from Ace to Backmarker');
      }
    }
  }
});

test('10x10 balance simulation across 6-16yo skill tiers maintains tension, under-tiered kill risk, upgrade feel, and rewarded-ad pacing', () => {
  const baseSave = createDefaultSave();

  // 1. All 10 matched plane=tier combinations stay exciting: early tiers approachable, late tiers demand skill/armor
  let teenCloseCalls = 0;
  for (let i = 0; i < 10; i++) {
    const p = PLANES[i];
    const m = MAPS.find((cand) => cand.difficultyTier === p.index) ?? MAPS[i];
    const teen = simulateRace(p.id, m.id, 'teen_12yo', baseSave, i + 10);
    const ace = simulateRace(p.id, m.id, 'ace_15yo', baseSave, i + 20);
    assert.equal(ace.survived, true, `Skilled ace should finish matched ${p.id} on ${m.id}`);
    if (i < 7) {
      assert.equal(teen.survived, true, `Casual teen should finish early/mid matched ${p.id} on ${m.id}`);
    }
    if (teen.survived && (teen.finalArmor <= 5 || teen.finalHp < 80)) {
      teenCloseCalls++;
    }
  }
  assert.ok(teenCloseCalls >= 2, `Expected real close-call tension on matched runs, got ${teenCloseCalls}`);

  // 2. Upgraded Flagship #10 dominates early maps while Starter #1 faces real death/loss risk on Maps 6-10
  for (let mIdx = 0; mIdx < 5; mIdx++) {
    const flagshipEarly = simulateRace('sokol_x_gold', MAPS[mIdx].id, 'kid_7yo', baseSave, mIdx + 100);
    assert.equal(flagshipEarly.survived, true);
    assert.equal(flagshipEarly.placement, 1, `Flagship #10 should win Map ${mIdx + 1} cleanly`);
    assert.ok(flagshipEarly.photoFinishGapSec >= 0.7, `Flagship #10 should pull away on Map ${mIdx + 1}, got ${flagshipEarly.photoFinishGapSec}s`);
  }
  let starterLateDeaths = 0;
  for (let mIdx = 5; mIdx < 10; mIdx++) {
    const starterLate = simulateRace('strizh_1', MAPS[mIdx].id, 'kid_7yo', baseSave, mIdx + 200);
    if (!starterLate.survived) starterLateDeaths++;
  }
  assert.ok(starterLateDeaths >= 4, `Starter #1 on Maps 6-10 should face lethal upgrade pressure, got ${starterLateDeaths}/5 deaths`);

  // 3. Mission-based career progression: Plane #3 starts unlocked, missions unlock planes #4..#10 across 30 tracks
  const kidFree = simulateCareer('kid_7yo', 'free_only', 80);
  const teenFree = simulateCareer('teen_12yo', 'free_only', 80);
  const teenAds = simulateCareer('teen_12yo', 'with_ads', 80);

  assert.equal(kidFree.racesToPlane3, 1, 'Plane #3 (Typhoon) starts unlocked from mission 1');
  assert.ok(teenFree.racesToPlane6 > 0, 'Casual teen reaches Plane #6 via missions');
  assert.ok(teenAds.racesToPlane10 > 0, 'Active teen with armor/missile upgrades unlocks Flagship #10 via missions');
  assert.ok(teenFree.survivalRatePct >= 65 && teenFree.survivalRatePct <= 100, `Expected healthy teen survival band, got ${teenFree.survivalRatePct}%`);
});

test('virtual podium ceremony triggers strictly for 1st-3rd place with stepped elevations and exact player/bot aircraft slots', () => {
  assert.equal(shouldShowPodiumCeremony(true, true, 1), true);
  assert.equal(shouldShowPodiumCeremony(true, true, 2), true);
  assert.equal(shouldShowPodiumCeremony(true, true, 3), true);
  assert.equal(shouldShowPodiumCeremony(true, true, 4), false);
  assert.equal(shouldShowPodiumCeremony(true, true, 6), false);
  assert.equal(shouldShowPodiumCeremony(false, false, 1), false);

  const s1 = getPodiumSlotLayout(1);
  const s2 = getPodiumSlotLayout(2);
  const s3 = getPodiumSlotLayout(3);
  assert.ok(s1.pedestalY > s2.pedestalY && s2.pedestalY > s3.pedestalY, '1st > 2nd > 3rd pedestal height');
  assert.ok(s1.planeY > s2.planeY && s2.planeY > s3.planeY, '1st > 2nd > 3rd aircraft height');
  assert.ok(Math.abs(s2.x - s1.x) >= 10 && Math.abs(s3.x - s1.x) >= 10, 'Podium jets have wing clearance');

  const rivals = [
    { planeId: 'sokol_x_gold' as const, name: 'VORTEX', finished: true, splineT: 0.995, state: 'alive' as const, rankIndex: 0 },
    { planeId: 'buran_9' as const, name: 'BLITZ', finished: false, splineT: 0.96, state: 'alive' as const, rankIndex: 1 },
    { planeId: 'mirage_v' as const, name: 'VIPER', finished: false, splineT: 0.88, state: 'alive' as const, rankIndex: 2 },
  ];

  // Player finishes 2nd -> winning bot VORTEX takes #1, Player takes #2, runner-up bot BLITZ takes #3!
  const secondPlaceLineup = buildPodiumLineup(2, 'yastreb_m', 'ВЫ', rivals);
  assert.equal(secondPlaceLineup[0].rank, 1);
  assert.equal(secondPlaceLineup[0].isPlayer, false);
  assert.equal(secondPlaceLineup[0].planeId, 'sokol_x_gold');
  assert.equal(secondPlaceLineup[1].rank, 2);
  assert.equal(secondPlaceLineup[1].isPlayer, true);
  assert.equal(secondPlaceLineup[1].planeId, 'yastreb_m');
  assert.equal(secondPlaceLineup[2].rank, 3);
  assert.equal(secondPlaceLineup[2].isPlayer, false);
  assert.equal(secondPlaceLineup[2].planeId, 'buran_9');

  // Player finishes 1st -> Player takes #1, top 2 bots take #2 and #3!
  const firstPlaceLineup = buildPodiumLineup(1, 'buran_9', 'YOU', rivals);
  assert.equal(firstPlaceLineup[0].isPlayer, true);
  assert.equal(firstPlaceLineup[0].planeId, 'buran_9');
  assert.equal(firstPlaceLineup[1].planeId, 'sokol_x_gold');
  assert.equal(firstPlaceLineup[2].planeId, 'buran_9');
});

test('sculpted angled supersonic intakes for Planes 4 and 6 have sharp forward-raked mouths, outer sweep, and outward normals', () => {
  const intake = createAngledSupersonicIntake({
    innerX: 0.72,
    width: 0.9,
    halfHeight: 0.35,
    centerY: 0,
    frontZ: -2.02,
    rearZ: 2.48,
    bottomRakeZ: 0.66,
    outerSweepZ: 0.44,
  });

  const pos = intake.shellGeo.attributes.position;
  const norm = intake.shellGeo.attributes.normal;
  assert.ok(pos.count > 40);
  // Vertex 0 is top-inner leading lip; vertex 2 is outer-upper chine; vertex 5 is bottom-inner lip
  const topInnerZ = pos.getZ(0);
  const outerUpperZ = pos.getZ(2);
  const botInnerZ = pos.getZ(5);
  assert.ok(outerUpperZ > topInnerZ + 0.35, 'Outer intake cheek sweeps sharply backward instead of square box');
  assert.ok(botInnerZ > topInnerZ + 0.55, 'Bottom intake lip rakes sharply backward under overhanging top lip');
  // Second station (index 9..17) top edge must have positive +Y outward normal
  assert.ok(norm.getY(9) > 0.3, `Expected outward +Y normal on top intake skin, got ${norm.getY(9)}`);
  assert.ok(intake.throatGeo.attributes.position.count >= 9);
  assert.ok(intake.rampGeo.attributes.position.count === 4);
});

test('airshow festival podium stages #1 in foreground hero close-up, pulls back to #2/#3 depth formation, and drives 5-jet flypast passes', () => {
  const s1 = getPodiumSlotLayout(1);
  const s2 = getPodiumSlotLayout(2);
  const s3 = getPodiumSlotLayout(3);

  // #1 stands significantly closer to the viewer (+Z) and larger than recessed #2 and #3!
  assert.ok(s1.z > s2.z + 8 && s1.z > s3.z + 8, '1st place must dominate foreground depth ahead of 2nd & 3rd');
  assert.ok(s1.planeScale > s2.planeScale + 0.25 && s1.planeScale > s3.planeScale + 0.25);

  // Camera choreography opens in dramatic hero close-up on player, then pulls back to festival reveal
  const closeShot = computeAirshowCameraShot(0.5, s1);
  const revealShot = computeAirshowCameraShot(4.8, s1);
  assert.equal(closeShot.phase, 'hero_closeup');
  assert.equal(revealShot.phase, 'festival_reveal');
  assert.ok(closeShot.camZ < revealShot.camZ - 8, 'Close-up camera must be much closer to hero jet than reveal shot');
  assert.ok(closeShot.fov < revealShot.fov);

  // 2nd place player STILL gets a dedicated hero close-up centered on their own jet before reveal!
  const p2Close = computeAirshowCameraShot(0.4, s2);
  assert.equal(p2Close.phase, 'hero_closeup');
  assert.ok(Math.abs(p2Close.lookX - s2.x) < 0.5, 'Close-up must glorify the player jet even on 2nd place');

  // 5-jet airshow squadron produces valid active trajectories across all 3 maneuvers (L->R, R->L, Bomb Burst)
  for (const passIdx of [0, 1, 2]) {
    const positions = [0, 1, 2, 3, 4].map((slot) => sampleAirshowJetPose(1.75, 3.5, passIdx, slot));
    for (const p of positions) {
      assert.equal(p.active, true);
      const dirLen = Math.hypot(p.dirX, p.dirY, p.dirZ);
      assert.ok(Math.abs(dirLen - 1) < 1e-3, 'Airshow jet velocity direction must be normalized');
    }
    // Distinct slots must maintain formation separation
    assert.ok(Math.hypot(positions[1].x - positions[2].x, positions[1].y - positions[2].y) > 1.5);
  }
});

test('track missile pickups stay strictly <= 4 across all maps and never accumulate into persistent stock', () => {
  assert.equal(MAX_MAP_MISSILE_PICKUPS, 4);
  for (const map of MAPS) {
    const count = computeMapMissilePickupCount(map.courseLengthMeters, map.difficultyTier);
    assert.ok(count >= 2 && count <= 4, `Map ${map.id} missile pickups=${count} must be 2..4`);
    if (map.mission.type === 'collect_missiles') {
      assert.ok(
        count >= map.mission.target,
        `Map ${map.id} collects ${map.mission.target} missiles but only spawns ${count}`
      );
    }
  }
  assert.ok(
    computeMapMissilePickupCount(MAPS[0].courseLengthMeters, MAPS[0].difficultyTier) <
      computeMapMissilePickupCount(MAPS[9].courseLengthMeters, MAPS[9].difficultyTier),
    'Short starter tracks spawn fewer missile pickups than the final track'
  );

  // Chapter I keeps standard track pickups to a restrained 2..4; the rack itself
  // remains capped at each aircraft's 2- or 4-missile capacity.
  const chapterOnePickupCounts = [2, 2, 3, 3, 3, 3, 3, 4, 4, 4];
  MAPS.slice(0, 10).forEach((map, index) => {
    const count = computeMapMissilePickupCount(map.courseLengthMeters, map.difficultyTier);
    assert.equal(count, chapterOnePickupCounts[index], `Map ${index + 1} pickup pacing changed unexpectedly`);
    assert.ok(count <= 4, `Chapter I Map ${index + 1} must not spawn more than 4 standard missile pickups`);
  });
  assert.ok(
    PLANES.every((plane) => plane.maxMissileCapacity <= 4),
    'No aircraft may carry more than four missiles at once'
  );

  // Collecting missiles mid-race MUST NOT add to persistent Hangar/ad missileStock!
  const save = { ...createDefaultSave(), missileStock: 4 };
  const collectedOnly = evaluateRaceFinish(save, {
    mapId: 'canyon',
    planeId: 'yastreb_m',
    placement: 1,
    finishTimeSec: 46.2,
    survived: true,
    reachedFinish: true,
    kills: 1,
    ringsPassed: 8,
    missilesCollected: 4,
    ammoUsed: 0,
    missilesUsed: 0,
  });
  assert.equal(
    collectedOnly.save.missileStock,
    4,
    'In-flight collected missiles vanish at race end and must NEVER raise persistent missileStock'
  );

  // Firing Hangar stock and then picking up track missiles must still deduct used Hangar rockets (no refund!)
  const spentTwoHangar = evaluateRaceFinish(save, {
    mapId: 'canyon',
    planeId: 'yastreb_m',
    placement: 2,
    finishTimeSec: 47.0,
    survived: true,
    reachedFinish: true,
    kills: 1,
    ringsPassed: 6,
    missilesCollected: 2,
    ammoUsed: 0,
    missilesUsed: 2,
  });
  assert.equal(spentTwoHangar.save.missileStock, 2);
});

test('all 10 maps keep three distinct challenge mechanics', () => {
  assert.equal(MAPS.length, 10, 'The career must contain exactly ten maps');

  for (const map of MAPS) {
    const mix = getMapEncounterMix(map);
    const activeMechanics = Object.entries(mix.counts).filter(([, count]) => (count ?? 0) > 0);
    assert.equal(activeMechanics.length, 3, `Map ${map.index} (${map.id}) must combine exactly three challenge mechanics`);
    assert.ok(activeMechanics.every(([, count]) => Number(count) >= 1));
  }
});

test('hull damage FX trails smoke at or below 80% HP and triggers fire at or below 20% HP', () => {
  const intact = computeHullDamageFxPlan(40, 100, 100, 12.0, 17);
  assert.equal(intact.armorBroken, false);
  assert.equal(intact.emitSmoke, false);
  assert.equal(intact.fireEligible, false);
  assert.equal(intact.fireActive, false);

  const armorBrokenAbove80 = computeHullDamageFxPlan(0, 90, 100, 12.0, 17);
  assert.equal(armorBrokenAbove80.armorBroken, true);
  assert.equal(armorBrokenAbove80.emitSmoke, false, 'Smoke must not start until 20% hull damage (<=80% HP)');
  assert.equal(armorBrokenAbove80.fireEligible, false);

  const smokeAt80 = computeHullDamageFxPlan(0, 80, 100, 12.0, 17);
  assert.equal(smokeAt80.emitSmoke, true, 'Smoke must begin at 80% HP remaining');
  assert.ok(smokeAt80.smokeIntervalSec < 0.2);
  assert.equal(smokeAt80.fireEligible, false);
  assert.equal(smokeAt80.fireActive, false);

  const midDamage50 = computeHullDamageFxPlan(0, 50, 100, 12.0, 17);
  assert.equal(midDamage50.emitSmoke, true);
  assert.equal(midDamage50.fireEligible, false, 'Fire must not begin above 20% HP');

  const justAboveFireThreshold = computeHullDamageFxPlan(0, 21, 100, 12.0, 17);
  assert.equal(justAboveFireThreshold.emitSmoke, true);
  assert.equal(justAboveFireThreshold.fireEligible, false, 'Fire must not begin above 20% HP');

  const atFireThreshold = computeHullDamageFxPlan(0, 20, 100, 12.0, 17);
  assert.equal(atFireThreshold.emitSmoke, true);
  assert.equal(atFireThreshold.fireEligible, true, 'Fire must begin at 20% HP');

  const onSamples = new Set<string>();
  let onCount = 0;
  let offCount = 0;
  for (let i = 0; i < 60; i++) {
    const t = i * 0.14;
    const fx = computeHullDamageFxPlan(0, 12, 100, t, 42);
    assert.equal(fx.emitSmoke, true);
    assert.equal(fx.fireEligible, true);
    if (fx.fireActive) {
      onCount++;
      onSamples.add(fx.activeZone);
      assert.ok(fx.fireIntensity > 0 && fx.fireIntensity <= 1);
    } else {
      offCount++;
    }
  }
  assert.ok(onCount > 8 && offCount > 4, `Fire at or below 20% HP should burn in variable bursts (on=${onCount}, off=${offCount})`);
  assert.ok(onSamples.size >= 3, `Expected fire to shift across >= 3 aircraft zones, got ${Array.from(onSamples).join(',')}`);

  const dead = computeHullDamageFxPlan(0, 0, 100, 15.0, 42);
  assert.equal(dead.emitSmoke, false);
  assert.equal(dead.fireActive, false);
});

test('sculpted portal selector cycles across distinct non-circular geometries per biome and gate sequence', () => {
  const canyonShapes = new Set(
    [0, 1, 2, 3, 4].map((idx) => selectPortalShapeKind('canyon', idx % 3, idx))
  );
  assert.ok(canyonShapes.size >= 4, `Expected >= 4 varied portal geometries, got ${Array.from(canyonShapes).join(',')}`);

  const forestShapes = [0, 1, 2, 3, 4].map((idx) => selectPortalShapeKind('forest', idx % 2, idx));
  assert.ok(new Set(forestShapes).size >= 4);
  assert.equal(selectPortalShapeKind('city_sunset', 0, 2), 'chevron_pylons');
});

test('all ten aircraft use distinct futuristic jet-engine profiles with escalating boost roar', () => {
  const specs = PLANES.map((plane) => getAcousticSpec(plane.id, plane.silhouette, plane.index));
  for (const [index, plane] of PLANES.entries()) {
    const spec = specs[index];
    assert.equal(spec.isProp, false, `${plane.id} must use a jet turbine profile`);
    assert.notEqual(spec.oscType, 'sawtooth', `${plane.id} must avoid a synthetic sawtooth buzz`);
    assert.notEqual(spec.oscType, 'square', `${plane.id} must avoid a square-wave buzz`);
    assert.ok(spec.jetNoiseGain > 0.3, `${plane.id} must have audible turbine airflow`);
    assert.ok(spec.stereoWidth >= 0.14, `${plane.id} must retain a spatial engine image`);
    assert.equal(spec.propLfoDepth, 0, `${plane.id} must not retain piston propeller modulation`);
  }

  assert.notEqual(specs[0].baseHz, specs[1].baseHz, 'Starter craft must have distinct engine pitches');
  assert.ok(specs[0].whineGain > specs[1].whineGain, 'Iskra should have a brighter turbine whine than heavy Korsar-X');

  let prevBoostNoise = 0.95;
  for (const jetPlane of PLANES.slice(2)) {
    const spec = getAcousticSpec(jetPlane.id, jetPlane.silhouette, jetPlane.index);
    assert.ok(
      spec.jetBoostNoiseGain > prevBoostNoise,
      `Jet #${jetPlane.index} (${jetPlane.id}) boost roar (${spec.jetBoostNoiseGain}) must escalate above previous (${prevBoostNoise})`
    );
    prevBoostNoise = spec.jetBoostNoiseGain;
  }

  assert.equal(new Set(PLANES.map((plane) => plane.flameColor)).size, 10, 'Each aircraft must have a distinct exhaust color');
});
test('all 10 maps use 10 distinct raster cover images with zero cartoon SVGs', () => {
  const assetsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/airAssets.ts'), 'utf8');
  assert.equal(/\.svg['"]/.test(assetsSrc), false, 'airAssets.ts must not reference vector .svg track covers');

  const mapBlockMatch = assetsSrc.match(/export const MAP_CARD_ART:\s*Record<MapId,\s*string>\s*=\s*\{([\s\S]*?)\};/);
  assert.ok(mapBlockMatch, 'MAP_CARD_ART block should exist in airAssets.ts');

  const entries = new Map<string, string>();
  const lineRe = /^\s*([a-z_]+)\s*:\s*([a-zA-Z0-9_]+)\s*,/gm;
  let match: RegExpExecArray | null;
  while ((match = lineRe.exec(mapBlockMatch[1])) !== null) {
    entries.set(match[1], match[2]);
  }

  assert.equal(entries.size, 10, `Expected all 10 maps in MAP_CARD_ART, found ${entries.size}`);
  for (const map of MAPS) {
    assert.ok(entries.has(map.id), `Map ${map.id} missing distinct cover entry in MAP_CARD_ART`);
  }
  const uniqueAssetSymbols = new Set(entries.values());
  assert.equal(
    uniqueAssetSymbols.size,
    10,
    `Every map must have a unique cover image, found ${uniqueAssetSymbols.size}/10`
  );
});

test('tryCollectTrackMissile prevents overfill on full racks and refills strictly after salvo launch', () => {
  // Prop planes without missile bays cannot load missiles
  assert.deepEqual(tryCollectTrackMissile(0, 0), { collected: false, nextMissiles: 0 });

  // 2-missile Striker / Buran / Hawk / Typhoon: full at 2 -> refuses overfill; after firing -> refills 0 -> 1 -> 2
  assert.deepEqual(tryCollectTrackMissile(2, 2), { collected: false, nextMissiles: 2 });
  assert.deepEqual(tryCollectTrackMissile(0, 2), { collected: true, nextMissiles: 1 });
  assert.deepEqual(tryCollectTrackMissile(1, 2), { collected: true, nextMissiles: 2 });

  // 4-missile Falcon Gold / Mirage / Phantom / Valkyrie: full at 4 -> refuses overfill; after twin salvo -> refills 2 -> 3 -> 4
  assert.deepEqual(tryCollectTrackMissile(4, 4), { collected: false, nextMissiles: 4 });
  assert.deepEqual(tryCollectTrackMissile(2, 4), { collected: true, nextMissiles: 3 });
  assert.deepEqual(tryCollectTrackMissile(3, 4), { collected: true, nextMissiles: 4 });
});

test('createPlaneMatchedMissile constructs distinct bespoke geometries per fighter aircraft', () => {
  const sokolMissile = createPlaneMatchedMissile('sokol_x_gold');
  const buranMissile = createPlaneMatchedMissile('buran_9');
  const mirageMissile = createPlaneMatchedMissile('mirage_v');
  const strikerMissile = createPlaneMatchedMissile('thunder_s');

  assert.ok(sokolMissile.children.length >= 6);
  assert.ok(buranMissile.children.length >= 6);
  assert.ok(mirageMissile.children.length >= 6);
  assert.ok(strikerMissile.children.length >= 6);

  // Falcon Gold missile uses dark obsidian hull vs Buran silver-white tactical hull
  const sokolBodyColor = (
    sokolMissile.children[0] as unknown as { material: { color: { getHex: () => number } } }
  ).material.color.getHex();
  const buranBodyColor = (
    buranMissile.children[0] as unknown as { material: { color: { getHex: () => number } } }
  ).material.color.getHex();
  assert.notEqual(sokolBodyColor, buranBodyColor);
  assert.equal(sokolBodyColor, 0x161923);
  assert.equal(buranBodyColor, 0xe2e8f0);
});

test('all 10 maps deploy max 3 non-circular set-piece mechanics from 21 core types and 2 pickup variants', () => {
  const legacyKinds = new Set([
    'arch',
    'pillar',
    'slit',
    'beam',
    'chevron_gate',
    'laser_beacons',
    'drone_wave',
    'thermal_vortex',
    'convoy_skim',
  ]);
  const chCounts: Record<1 | 2 | 3, number[]> = { 1: [], 2: [], 3: [] };

  assert.equal(SET_PIECE_CATALOG_10.length, 23);

  for (const map of MAPS) {
    const mix = getMapEncounterMix(map);
    const seq = buildInterleavedEncounterSequence(mix.counts);
    const specs = buildMapEncounterSpecs(map, 15.0, 1.0 + map.difficultyTier * 0.04);

    assert.equal(specs.length, seq.length);
    chCounts[map.chapter].push(specs.length);

    const activeKinds = (Object.keys(mix.counts) as EncounterMechanicKind[]).filter(
      (k) => (mix.counts[k] ?? 0) > 0
    );
    assert.ok(
      activeKinds.length >= 2 && activeKinds.length <= 3,
      `Map ${map.index} (${map.id}) must use strictly 2..3 distinct mechanics (got ${activeKinds.length})`
    );

    for (const s of specs) {
      assert.equal(legacyKinds.has(s.kind), false, `Map ${map.id} must not spawn legacy kind ${s.kind}`);
      assert.equal(s.lethal, false, `Encounter ${s.kind} on ${map.id} must remain fair non-insta-kill`);
      if (map.theme === 'storm') {
        assert.ok(
          !(s.t >= 0.6 && s.t <= 0.72),
          `Storm map ${map.id} must keep steep escape pull-up t=0.60..0.72 clear (found ${s.kind} at t=${s.t.toFixed(3)})`
        );
        if (
          s.kind === 'bridge_underpass_skim' ||
          s.kind === 'closing_blast_doors' ||
          s.kind === 'roller_crest_hills'
        ) {
          assert.ok(
            !(s.t >= 0.24 && s.t <= 0.71),
            `Storm map ${map.id} must keep ${s.kind} out of underwater seabed tunnel (t=${s.t.toFixed(3)})`
          );
        }
      }
    }

    // Check mission feasibility against generated encounter counts
    if (map.mission.type === 'clean_stunts') {
      const stuntCap = specs.filter((s) => s.kind !== 'aa_flak_curtain').length;
      assert.ok(
        stuntCap >= map.mission.target + 2,
        `Map ${map.id} clean_stunts target=${map.mission.target} needs comfortable margin above ${stuntCap}`
      );
    }
    if (map.mission.type === 'near_misses') {
      const nearMissCap = specs.filter(
        (s) =>
          s.kind === 'aa_flak_curtain' ||
          s.kind === 'razor_canyon_slot' ||
          s.kind === 'closing_blast_doors' ||
          s.kind === 'bridge_underpass_skim' ||
          s.kind === 'jetstream_slingshot' ||
          s.kind === 'wall_boost_bank' ||
          s.kind === 'obsidian_reef_slalom' ||
          s.kind === 'pagoda_lantern_switchback' ||
          s.kind === 'fortress_shield_sweep'
      ).length;
      assert.ok(
        nearMissCap >= map.mission.target,
        `Map ${map.id} near_misses target=${map.mission.target} needs achievable encounters (got ${nearMissCap})`
      );
    }
  }

  // No map applies legacy water/lava floor damage in the production space environment.
  for (const map of MAPS) {
    assert.equal(getMapSurfaceDangerKind(map), 'none', `Space map ${map.id} must not have a ground-surface damage zone`);
  }

  // Chapter 1 starts with a deliberately lighter 9-piece onboarding map; later Ch1 maps scale to 12..18.
  // Ch2 and Ch3 continue the intended escalation without weakening the first-map learning curve.
  const avg = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length;
  assert.deepEqual(
    chCounts[1],
    [9, 13, 14, 15, 15, 16, 16, 17, 18, 18],
    'Chapter I encounter density should build steadily into the orbital finale'
  );
  assert.equal(chCounts[1][0], 9, 'Solar Canyon stays a readable 9-piece first map');
  assert.ok(Math.min(...chCounts[1].slice(1)) >= 12 && Math.max(...chCounts[1]) <= 18);

  // Sequence interleaver avoids consecutive repeats when balanced counts allow
  const balancedSeq = buildInterleavedEncounterSequence({
    blocked_climb_ridge: 4,
    bridge_underpass_skim: 4,
    tunnel_shortcut_missile: 4,
  });
  assert.equal(balancedSeq.length, 12);
  for (let i = 1; i < balancedSeq.length; i++) {
    assert.notEqual(balancedSeq[i], balancedSeq[i - 1], `Adjacent duplicate at index ${i}: ${balancedSeq[i]}`);
  }
});

test('all 8 interactive set-piece obstacle mechanics compute climb crests, tunnel rockets, blast jaws, underpasses, flak dodge, and collisions accurately', () => {
  // 1. blocked_climb_ridge: climbing above crest awards surge; crashing into bulkhead hurts & pushes UP
  const ridge: ObstacleLogicSpec = {
    id: 1,
    kind: 'blocked_climb_ridge',
    t: 0.2,
    offsetX: 0,
    offsetY: 0,
    gapRadius: 7.5,
    pillarRadius: 0,
    pillarTopY: 7.5,
    resolved: false,
  };
  const ridgeClimb = evaluateObstacleInteraction(0.201, 0.197, 0, 11.5, ridge);
  assert.equal(ridgeClimb.outcome, 'clean_pass');
  assert.equal(ridgeClimb.rewardKind, 'climb_ridge');
  assert.ok((ridgeClimb.speedImpulseKmh ?? 0) >= 24);
  const ridgeSkim = evaluateObstacleInteraction(0.201, 0.197, 0, 9.0, ridge);
  assert.equal(ridgeSkim.outcome, 'near_miss');
  assert.equal(ridgeSkim.rewardKind, 'climb_ridge');
  const ridgeHit = evaluateObstacleInteraction(0.201, 0.197, 0, 3.0, ridge);
  assert.equal(ridgeHit.outcome, 'hit');
  assert.ok(ridgeHit.damage > 0 && ridgeHit.pushY > 0);

  // 2. tunnel_shortcut_missile: inside bore grants +1 missile & +25 Flys; center flank blocker hits
  const tunnel: ObstacleLogicSpec = {
    id: 2,
    kind: 'tunnel_shortcut_missile',
    t: 0.3,
    offsetX: 16,
    offsetY: 2,
    gapRadius: 9.2,
    pillarRadius: 0,
    pillarTopY: 13.5,
    resolved: false,
  };
  const tunnelWin = evaluateObstacleInteraction(0.301, 0.297, 16, 2, tunnel);
  assert.equal(tunnelWin.outcome, 'clean_pass');
  assert.equal(tunnelWin.rewardKind, 'tunnel_missile');
  assert.equal(tunnelWin.missileBonus, 1);
  assert.equal(tunnelWin.flysBonus, 25);

  // The opposite-flank cliff is centered at +/-30 in track-local coordinates.
  const tunnelFlankHit = evaluateObstacleInteraction(0.301, 0.297, -30, 1, tunnel);
  assert.equal(tunnelFlankHit.outcome, 'hit');
  assert.ok(tunnelFlankHit.damage > 0);

  // The center lane stays open; neither the tunnel lip nor the outer cliff blocks it.
  const centerLaneClear = evaluateObstacleInteraction(0.301, 0.297, 0, 0, tunnel);
  assert.equal(centerLaneClear.outcome, 'none');

  // The production map now marks this as an open asteroid side-route, not a cave or arch.
  const canyonShortcut = buildMapEncounterSpecs(MAPS[0], 15.0, 1.0).find(
    (spec) => spec.kind === 'tunnel_shortcut_missile'
  );
  assert.ok(canyonShortcut, 'Solar Canyon must keep its optional missile side-route');
  assert.ok(Math.abs(canyonShortcut.offsetX) >= 12, 'The reward route must remain clearly off the central flight line');
  assert.ok(Number.isFinite(canyonShortcut.t) && canyonShortcut.t > 0 && canyonShortcut.t < 1);

  // 3. roller_crest_hills ("горки"): skimming wave crest awards rollercoaster speed & lift; clipping deck hurts
  const hills: ObstacleLogicSpec = {
    id: 3,
    kind: 'roller_crest_hills',
    t: 0.38,
    offsetX: 5,
    offsetY: 2,
    gapRadius: 19.5,
    pillarRadius: 0,
    pillarTopY: 2,
    resolved: false,
  };
  const hillCrest = evaluateObstacleInteraction(0.381, 0.377, 6, 6.2, hills);
  assert.equal(hillCrest.outcome, 'clean_pass');
  assert.equal(hillCrest.rewardKind, 'roller_crest');
  assert.ok((hillCrest.speedImpulseKmh ?? 0) >= 30);
  const hillHit = evaluateObstacleInteraction(0.381, 0.377, 5, 0.5, hills);
  assert.equal(hillHit.outcome, 'hit');
  assert.ok(hillHit.damage > 0);

  // 4. razor_canyon_slot: narrow center threads cleanly; near wall grazes; wall slams
  const slot: ObstacleLogicSpec = {
    id: 4,
    kind: 'razor_canyon_slot',
    t: 0.45,
    offsetX: -4,
    offsetY: 0,
    gapRadius: 9.5,
    pillarRadius: 0,
    pillarTopY: 17.5,
    resolved: false,
  };
  const slotClean = evaluateObstacleInteraction(0.451, 0.447, -3, 2, slot);
  assert.equal(slotClean.outcome, 'clean_pass');
  assert.equal(slotClean.rewardKind, 'razor_slot');
  const slotHit = evaluateObstacleInteraction(0.451, 0.447, 11, 2, slot);
  assert.equal(slotHit.outcome, 'hit');
  assert.ok(slotHit.damage > 0);

  // 4b. tilted razor_canyon_slot rewards knife_edge wing-bank roll!
  const tiltedSlot: ObstacleLogicSpec = {
    ...slot,
    tiltAngle: 0.52,
  };
  const slotKnife = evaluateObstacleInteraction(0.451, 0.447, -3, 1, tiltedSlot, 0, 0.4);
  assert.equal(slotKnife.outcome, 'clean_pass');
  assert.equal(slotKnife.rewardKind, 'knife_edge');
  assert.equal(slotKnife.speedImpulseKmh, 40);
  const slotFlat = evaluateObstacleInteraction(0.451, 0.447, -3, 1, tiltedSlot, 0, 0);
  assert.equal(slotFlat.outcome, 'clean_pass');
  assert.equal(slotFlat.rewardKind, 'razor_slot');

  // 5. closing_blast_doors: open jaw passes, closed jaw slams at same lateral X
  const blast: ObstacleLogicSpec = {
    id: 5,
    kind: 'closing_blast_doors',
    t: 0.55,
    offsetX: 0,
    offsetY: 0,
    gapRadius: 13.0,
    pillarRadius: 0,
    pillarTopY: 18,
    motionAmp: 6.5,
    motionSpeed: 2.0,
    motionPhase: 0,
    resolved: false,
  };
  const blastOpen = evaluateObstacleInteraction(0.551, 0.547, 9, 0, blast, 0);
  assert.equal(blastOpen.outcome, 'clean_pass');
  assert.equal(blastOpen.rewardKind, 'blast_doors');
  const blastShut = evaluateObstacleInteraction(0.551, 0.547, 9, 0, blast, Math.PI / 4);
  assert.equal(blastShut.outcome, 'hit');

  // 6. bridge_underpass_skim: the lower flight lane stays open beneath a straight elevated deck.
  const bridge: ObstacleLogicSpec = {
    id: 6,
    kind: 'bridge_underpass_skim',
    t: 0.65,
    offsetX: 0,
    offsetY: 4,
    gapRadius: 19,
    pillarRadius: 2.5,
    pillarTopY: 6.5,
    resolved: false,
  };
  const underWin = evaluateObstacleInteraction(0.651, 0.647, 0, -4, bridge);
  assert.equal(underWin.outcome, 'clean_pass');
  assert.equal(underWin.rewardKind, 'underpass_skim');
  assert.equal(underWin.flysBonus, 25);

  // There is no curved arch shoulder; all points below the flat underside are clear.
  const centerlinePass = evaluateObstacleInteraction(0.651, 0.647, 0, 2, bridge);
  assert.equal(centerlinePass.outcome, 'clean_pass');

  const deckHit = evaluateObstacleInteraction(0.651, 0.647, 0, 8.5, bridge);
  assert.equal(deckHit.outcome, 'hit');

  // The top face and deck thickness are solid, while a close skim above it is rewarded.
  const upperDeckHit = evaluateObstacleInteraction(0.651, 0.647, 0, 12, bridge);
  assert.equal(upperDeckHit.outcome, 'hit');

  const aboveDeckSkim = evaluateObstacleInteraction(0.651, 0.647, 0, 13, bridge);
  assert.equal(aboveDeckSkim.outcome, 'near_miss');
  assert.equal(aboveDeckSkim.rewardKind, 'underpass_skim');

  // Isolated side supports stand outside the safe flight channel.
  const pierHit = evaluateObstacleInteraction(0.651, 0.647, 28, -10, bridge);
  assert.equal(pierHit.outcome, 'hit');

  // 7. aa_flak_curtain: shave grants near_miss flak_dodge; direct core hits
  const flak: ObstacleLogicSpec = {
    id: 7,
    kind: 'aa_flak_curtain',
    t: 0.72,
    offsetX: 0,
    offsetY: 3,
    gapRadius: 12.6,
    pillarRadius: 4.5,
    pillarTopY: 0,
    resolved: false,
  };
  const flakDodge = evaluateObstacleInteraction(0.721, 0.717, 8.2, 3, flak);
  assert.equal(flakDodge.outcome, 'near_miss');
  assert.equal(flakDodge.rewardKind, 'flak_dodge');
  const flakHit = evaluateObstacleInteraction(0.721, 0.717, 0.8, 3, flak);
  assert.equal(flakHit.outcome, 'hit');

  // 8. jetstream_slingshot: zero-damage supersonic wind boost
  const jetstream: ObstacleLogicSpec = {
    id: 8,
    kind: 'jetstream_slingshot',
    t: 0.8,
    offsetX: 6,
    offsetY: 1,
    gapRadius: 13.5,
    pillarRadius: 0,
    pillarTopY: 20,
    resolved: false,
  };
  const jetWin = evaluateObstacleInteraction(0.801, 0.797, 7, 2, jetstream);
  assert.equal(jetWin.outcome, 'clean_pass');
  assert.equal(jetWin.damage, 0);
  assert.equal(jetWin.rewardKind, 'jetstream');
  assert.ok((jetWin.speedImpulseKmh ?? 0) >= 35);

  // 8b. wall_boost_bank: hugging the flank wall triggers slingshot speed boost, amplified when banking
  const wallBoost: ObstacleLogicSpec = {
    id: 9,
    kind: 'wall_boost_bank',
    t: 0.86,
    offsetX: 20,
    offsetY: 0,
    gapRadius: 11.5,
    pillarRadius: 0,
    pillarTopY: 16,
    resolved: false,
  };
  const wallSkim = evaluateObstacleInteraction(0.861, 0.857, 14, 1, wallBoost, 0, 0);
  assert.equal(wallSkim.outcome, 'clean_pass');
  assert.equal(wallSkim.rewardKind, 'wall_boost');
  assert.equal(wallSkim.speedImpulseKmh, 36);
  const wallBankSkim = evaluateObstacleInteraction(0.861, 0.857, 14, 1, wallBoost, 0, 0.35);
  assert.equal(wallBankSkim.outcome, 'clean_pass');
  assert.equal(wallBankSkim.rewardKind, 'wall_boost');
  assert.equal(wallBankSkim.speedImpulseKmh, 46);
  const wallHit = evaluateObstacleInteraction(0.861, 0.857, 24, 1, wallBoost, 0, 0);
  assert.equal(wallHit.outcome, 'hit');
  assert.ok(wallHit.damage > 0 && wallHit.pushX < 0);

  // 9. encounterFlys adds cleanly to Flys payout without inflating legacy coin mission count
  const save = createDefaultSave();
  const paid = evaluateRaceFinish(save, {
    mapId: 'canyon',
    planeId: 'typhoon_s',
    placement: 5,
    finishTimeSec: 46,
    survived: true,
    reachedFinish: true,
    kills: 1,
    ringsPassed: 3,
    coinsCollected: 3,
    encounterFlys: 55,
    ammoUsed: 0,
    missilesUsed: 0,
  });
  assert.equal(paid.payout.coinFlys, 3 * FLYS_PER_COIN + 55);
  assert.equal(paid.payout.missionCompleted, false, 'Canyon 5th place with 3 coins must NOT complete mission via encounterFlys');
});

test('full 30-map x 3-skill balance sweep verifies survivability, completion pacing, stunts, and escalated Ch1->Ch3 tension', () => {
  const baseSave = createDefaultSave();
  const ch2Save = { ...baseSave, armorLevels: { miraj_4: 2, yastreb_m: 2, valkyrie_gt: 2, mirage_v: 2, buran_9: 2, phantom_x: 2, thunder_s: 2 } };
  const ch3Save = { ...baseSave, armorLevels: { buran_9: 4, mirage_v: 4, phantom_x: 4, thunder_s: 4, sokol_x_gold: 4 } };

  for (const map of MAPS) {
    // Realistic progressive aircraft choice per chapter
    let planeId: (typeof PLANES)[number]['id'];
    let simSave = baseSave;
    if (map.chapter === 1) {
      planeId = PLANES[Math.min(9, map.difficultyTier - 1)].id;
    } else if (map.chapter === 2) {
      const idx = Math.min(8, Math.max(3, map.index - 8));
      planeId = PLANES[idx].id;
      simSave = ch2Save;
    } else {
      const idx = Math.min(9, Math.max(6, map.index - 18));
      planeId = PLANES[idx].id;
      simSave = ch3Save;
    }

    const ace = simulateRace(planeId, map.id, 'ace_15yo', simSave, map.index);
    const teen = simulateRace(planeId, map.id, 'teen_12yo', simSave, map.index + 50);
    const kid = simulateRace(planeId, map.id, 'kid_7yo', simSave, map.index + 100);

    assert.equal(ace.survived, true, `Skilled Ace in ${planeId} must finish Map #${map.index} (${map.id})`);
    assert.ok(
      ace.finishTimeSec >= 30 && ace.finishTimeSec <= 125,
      `Map #${map.index} (${map.id}) finish time ${ace.finishTimeSec}s out of escalated 30..125s pacing`
    );
    assert.ok(
      ace.stuntsPassed >= 6,
      `Map #${map.index} (${map.id}) Ace stuntsPassed=${ace.stuntsPassed} should show rich encounter play`
    );
    if (map.chapter <= 2) {
      assert.equal(teen.survived, true, `Casual teen in ${planeId} should clear Ch${map.chapter} Map #${map.index} (${map.id})`);
    }
    if (map.chapter === 1 && map.index <= 4) {
      assert.equal(kid.survived, true, `Early onboarding Map #${map.index} (${map.id}) must remain welcoming to 7yo players`);
    }
  }
});

function computeSignedMeshVolume(geo: import('three').BufferGeometry): number {
  const pos = geo.attributes.position;
  const idx = geo.index;
  assert.ok(pos && idx, 'Geometry must have position and index attributes');
  let vol6 = 0;
  for (let i = 0; i < idx.count; i += 3) {
    const i0 = idx.getX(i);
    const i1 = idx.getX(i + 1);
    const i2 = idx.getX(i + 2);
    const ax = pos.getX(i0), ay = pos.getY(i0), az = pos.getZ(i0);
    const bx = pos.getX(i1), by = pos.getY(i1), bz = pos.getZ(i1);
    const cx = pos.getX(i2), cy = pos.getY(i2), cz = pos.getZ(i2);
    const crossX = by * cz - bz * cy;
    const crossY = bz * cx - bx * cz;
    const crossZ = bx * cy - by * cx;
    vol6 += ax * crossX + ay * crossY + az * crossZ;
  }
  return vol6 / 6;
}

test('loftFuselage, loftAirfoilWing, mirrorGeometryX, and sculpted prop blades are solid with strictly outward normals (positive signed volume)', () => {
  const f117Stations: FuselageStation[] = [
    { z: -4.55, rx: 0.03, ryTop: 0.02, ryBot: 0.02, cy: -0.18, u: 0.0, flatBottom: 1.0 },
    { z: -1.75, rx: 1.48, ryTop: 1.02, ryBot: 0.1, cy: -0.14, u: 0.34, flatBottom: 1.0, chinePower: 1.5 },
    { z: 1.35, rx: 1.54, ryTop: 0.78, ryBot: 0.1, cy: -0.12, u: 0.72, flatBottom: 1.0, chinePower: 1.3 },
    { z: 3.45, rx: 0.74, ryTop: 0.24, ryBot: 0.06, cy: -0.06, u: 1.0, flatBottom: 1.0 },
  ];
  const yakStations: FuselageStation[] = [
    { z: -3.34, rx: 0.44, ryTop: 0.44, ryBot: 0.44, cy: 0.02, u: 0.02 },
    { z: -1.62, rx: 0.68, ryTop: 0.72, ryBot: 0.62, cy: 0.02, u: 0.3 },
    { z: 1.15, rx: 0.52, ryTop: 0.6, ryBot: 0.48, cy: 0.04, u: 0.68 },
    { z: 3.55, rx: 0.02, ryTop: 0.05, ryBot: 0.04, cy: 0.09, u: 1.0 },
  ];

  const f117Geo = loftFuselage(f117Stations, 6);
  const yakGeo = loftFuselage(yakStations, 32);
  assert.ok(computeSignedMeshVolume(f117Geo) > 3.0, 'Faceted stealth fuselage must have strictly positive outward signed volume');
  assert.ok(computeSignedMeshVolume(yakGeo) > 4.0, 'Cylindrical prop fuselage must have strictly positive outward signed volume');

  // Verify top vertex normal points strictly +Y and front/rear caps point -Z / +Z
  const yakNorm = yakGeo.attributes.normal;
  const yakPos = yakGeo.attributes.position;
  let foundTopOutward = false;
  let foundFrontCap = false;
  let foundRearCap = false;
  for (let i = 0; i < yakPos.count; i++) {
    const x = yakPos.getX(i), y = yakPos.getY(i), z = yakPos.getZ(i);
    const ny = yakNorm.getY(i), nz = yakNorm.getZ(i);
    if (Math.abs(x) < 0.01 && y > 0.65 && Math.abs(z + 1.62) < 0.05 && ny > 0.8) {
      foundTopOutward = true;
    }
    if (Math.abs(x) < 0.001 && Math.abs(y - 0.02) < 0.001 && Math.abs(z + 3.34) < 0.001 && nz < -0.95) {
      foundFrontCap = true;
    }
    if (Math.abs(x) < 0.001 && Math.abs(y - 0.09) < 0.001 && Math.abs(z - 3.55) < 0.001 && nz > 0.95) {
      foundRearCap = true;
    }
  }
  assert.equal(foundTopOutward, true, 'Fuselage upper spine normals must point +Y outward');
  assert.equal(foundFrontCap, true, 'Fuselage nose bulkhead cap must exist and point -Z outward');
  assert.equal(foundRearCap, true, 'Fuselage tail bulkhead cap must exist and point +Z outward');

  const wingR = loftAirfoilWing({
    spanStart: 0.5,
    spanEnd: 5.5,
    rootLeZ: -1.8,
    rootTeZ: 1.4,
    tipLeZ: 0.4,
    tipTeZ: 1.6,
    rootThickness: 0.32,
    tipThickness: 0.08,
    sharpLeadingEdge: true,
  });
  const wingL = mirrorGeometryX(wingR);
  assert.ok(computeSignedMeshVolume(wingR) > 0.2, 'Right lofted wing must have positive outward signed volume');
  assert.ok(computeSignedMeshVolume(wingL) > 0.2, 'Mirrored left wing must preserve positive outward signed volume');

  const propBlade = createSculptedPropBladeGeometry(1.0);
  assert.ok(computeSignedMeshVolume(propBlade) > 0.005, 'Sculpted propeller blade must have positive outward signed volume');
});

test('CrazyGames SDK v3 wrapper awaits init() before checking environment, stops gameplay before ads, and prioritizes muteAudio', async () => {
  const originalWindow = (globalThis as { window?: unknown }).window;
  const events: string[] = [];
  const settingsListeners: Array<(s: { muteAudio?: boolean }) => void> = [];

  try {
    resetCrazyGamesSdkForTests();

    const mockSdk: {
      environment: 'disabled' | 'crazygames';
      init: () => Promise<void>;
      game: {
        gameplayStart: () => void;
        gameplayStop: () => void;
        settings: { muteAudio: boolean };
        addSettingsChangeListener: (fn: (s: { muteAudio?: boolean }) => void) => void;
      };
      ad: {
        requestAd: (
          type: 'midgame' | 'rewarded',
          cb: { adStarted?: () => void; adFinished?: () => void; adError?: () => void }
        ) => void;
      };
    } = {
      // Simulate CrazyGames SDK v3 returning 'disabled' before init() completes!
      environment: 'disabled',
      async init() {
        events.push('init');
        mockSdk.environment = 'crazygames';
      },
      game: {
        gameplayStart() {
          events.push('gameplayStart');
        },
        gameplayStop() {
          events.push('gameplayStop');
        },
        settings: { muteAudio: false },
        addSettingsChangeListener(fn) {
          settingsListeners.push(fn);
        },
      },
      ad: {
        requestAd(type, cb) {
          events.push(`requestAd:${type}`);
          cb.adStarted?.();
          cb.adFinished?.();
        },
      },
    };

    (globalThis as { window: unknown }).window = {
      location: { search: '' },
      CrazyGames: { SDK: mockSdk },
    };

    const audio = new AirAudioEngine();
    const unsub = subscribeCrazyGamesAudioMute((muted) => audio.setPlatformMuted(muted));

    await initCrazyGamesSdk();
    assert.equal(isCrazyGamesHosted(), true, 'SDK must become ready after init() even if environment was disabled pre-init');

    notifyGameplayStart();
    let adPaused = 0;
    let adResumed = 0;
    const midRes = await requestMidgameAd(
      () => {
        adPaused++;
        audio.setAdMuted(true);
      },
      () => {
        adResumed++;
        audio.setAdMuted(false);
      }
    );
    assert.equal(midRes.shown, true);
    assert.equal(adPaused, 1);
    assert.equal(adResumed, 1);

    const stopIdx = events.indexOf('gameplayStop');
    const adIdx = events.indexOf('requestAd:midgame');
    assert.ok(stopIdx >= 0 && adIdx > stopIdx, `gameplayStop must flush before requestAd:midgame (${events.join(' -> ')})`);

    const rewRes = await requestRewardedAd(
      () => adPaused++,
      () => adResumed++,
      'en'
    );
    assert.equal(rewRes.rewarded, true);
    assert.equal(rewRes.simulated, false, 'Rewarded ad must use live CrazyGames SDK, not simulated fallback');
    assert.equal(adPaused, 2);
    assert.equal(adResumed, 2);

    // CrazyGames muteAudio setting must strictly override in-game setMuted(false)
    assert.equal(settingsListeners.length, 1, 'addSettingsChangeListener must be registered');
    settingsListeners[0]({ muteAudio: true });
    audio.setMuted(false);
    assert.equal(audio.isEffectivelyMuted(), true, 'Platform muteAudio=true must override in-game unmute');
    settingsListeners[0]({ muteAudio: false });
    assert.equal(audio.isEffectivelyMuted(), false, 'Audio unmutes when platform muteAudio returns to false');

    unsub();
  } finally {
    resetCrazyGamesSdkForTests();
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  }
});

test('Settings Sound and Music toggles persist independently and respect CrazyGames platform/ad mute overrides', () => {
  const def = createDefaultSave();
  assert.equal(def.muted, false);
  assert.equal(def.musicMuted, false);

  const originalWindow = (globalThis as { window?: unknown }).window;
  try {
    const store = new Map<string, string>();
    (globalThis as { window: unknown }).window = {
      location: { hostname: 'localhost' },
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
      },
    };

    store.set(SAVE_KEY, JSON.stringify({ muted: true, musicMuted: false }));
    const sfxOffOnly = loadPilotSave();
    assert.equal(sfxOffOnly.muted, true);
    assert.equal(sfxOffOnly.musicMuted, false);

    store.set(SAVE_KEY, JSON.stringify({ muted: false, musicMuted: true }));
    const musicOffOnly = loadPilotSave();
    assert.equal(musicOffOnly.muted, false);
    assert.equal(musicOffOnly.musicMuted, true);

    const audio = new AirAudioEngine();
    assert.equal(audio.isEffectivelyMuted(), false);
    assert.equal(audio.isMusicMuted(), false);

    // Muting SFX leaves Music active
    audio.setMuted(true);
    assert.equal(audio.isEffectivelyMuted(), true);
    assert.equal(audio.isMusicMuted(), false);

    // Re-enabling SFX and muting Music leaves SFX active
    audio.setMuted(false);
    audio.setMusicMuted(true);
    assert.equal(audio.isEffectivelyMuted(), false);
    assert.equal(audio.isMusicMuted(), true);

    // Re-enabling both, then CrazyGames platform mute overrides BOTH
    audio.setMusicMuted(false);
    audio.setPlatformMuted(true);
    assert.equal(audio.isEffectivelyMuted(), true);
    assert.equal(audio.isMusicMuted(), true);

    // Turning platform mute off restores user settings
    audio.setPlatformMuted(false);
    assert.equal(audio.isEffectivelyMuted(), false);
    assert.equal(audio.isMusicMuted(), false);

    // Ad break mute also overrides BOTH
    audio.setAdMuted(true);
    assert.equal(audio.isEffectivelyMuted(), true);
    assert.equal(audio.isMusicMuted(), true);
    audio.setAdMuted(false);
    assert.equal(audio.isEffectivelyMuted(), false);
    assert.equal(audio.isMusicMuted(), false);
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  }
});

test('pre-flight Mission Briefing shows strictly three times per map in Missions mode, never in Free Flight, and persists per map', async () => {
  assert.equal(MISSION_BRIEFING_MAX_SHOWS, 3);
  let save = createDefaultSave();

  // First, second & third plays on Canyon show briefing; Free Flight never shows briefing
  assert.equal(shouldShowMissionBriefing(save, 'canyon', 'missions'), true);
  assert.equal(shouldShowMissionBriefing(save, 'canyon', 'free_flight'), false);

  save = recordMissionBriefingSeen(save, 'canyon');
  assert.equal(save.missionBriefingSeen?.canyon, 1);
  assert.equal(shouldShowMissionBriefing(save, 'canyon', 'missions'), true);

  save = recordMissionBriefingSeen(save, 'canyon');
  assert.equal(save.missionBriefingSeen?.canyon, 2);
  assert.equal(shouldShowMissionBriefing(save, 'canyon', 'missions'), true);

  save = recordMissionBriefingSeen(save, 'canyon');
  assert.equal(save.missionBriefingSeen?.canyon, 3);
  assert.equal(shouldShowMissionBriefing(save, 'canyon', 'missions'), false);

  // Additional calls clamp cleanly and never re-open briefing
  save = recordMissionBriefingSeen(save, 'canyon');
  assert.equal(save.missionBriefingSeen?.canyon, 3);
  assert.equal(shouldShowMissionBriefing(save, 'canyon', 'missions'), false);

  // Other maps are tracked independently
  assert.equal(shouldShowMissionBriefing(save, 'emerald_bay', 'missions'), true);
  save = recordMissionBriefingSeen(save, 'emerald_bay');
  assert.equal(shouldShowMissionBriefing(save, 'emerald_bay', 'missions'), true);

  // Persistence round-trip through localStorage + CrazyGames SDK.data mirror (never calls data.setItem pre-init!)
  const originalWindow = (globalThis as { window?: unknown }).window;
  try {
    resetCrazyGamesSdkForTests();
    const store = new Map<string, string>();
    const cgStore = new Map<string, string>();
    let sdkInitialized = false;
    (globalThis as { window: unknown }).window = {
      location: { hostname: 'localhost', search: '' },
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
      },
      CrazyGames: {
        SDK: {
          environment: 'crazygames',
          init: async () => {
            sdkInitialized = true;
          },
          data: {
            setItem: (k: string, v: string) => {
              if (!sdkInitialized) {
                throw new Error('CrazySDK is not initialized yet. Check docs.crazygames.com for more info.');
              }
              cgStore.set(k, v);
            },
          },
        },
      },
    };
    savePilotSave(save);
    assert.equal(cgStore.has(SAVE_KEY), false, 'savePilotSave must NOT call SDK.data.setItem before init()');
    await initCrazyGamesSdk();
    assert.ok(cgStore.has(SAVE_KEY), 'savePilotSave must flush queued progress to CrazyGames SDK.data after init()');
    const reloaded = loadPilotSave();
    assert.equal(reloaded.missionBriefingSeen?.canyon, 3);
    assert.equal(reloaded.missionBriefingSeen?.emerald_bay, 1);
    assert.equal(shouldShowMissionBriefing(reloaded, 'canyon', 'missions'), false);
    assert.equal(shouldShowMissionBriefing(reloaded, 'emerald_bay', 'missions'), true);
  } finally {
    resetCrazyGamesSdkForTests();
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  }
});

test('Coin Farm replaces Free Flight with exact 10-map durations (2..60 min), 1 coin = 2 Flys, exact Flys caps (250..20,000), and global 24h single-map daily lock', () => {
  assert.equal(GAME_MODE_META.free_flight.titleRu, 'Фарм монет');
  assert.equal(GAME_MODE_META.free_flight.titleEn, 'Coin Farm');

  const expected: Array<[(typeof MAPS)[number]['id'], number, number]> = [
    ['canyon', 2, 250],
    ['emerald_bay', 4, 350],
    ['alpine', 6, 500],
    ['glacier', 8, 750],
    ['sunset_city', 10, 1500],
    ['sahara', 20, 3000],
    ['neon_city', 30, 4000],
    ['storm_sea', 40, 7500],
    ['volcano', 50, 13500],
    ['stratosphere', 60, 20000],
  ];

  assert.equal(Object.keys(COIN_FARM_CONFIGS).length, 10);
  for (const [mapId, mins, maxFlys] of expected) {
    const cfg = getCoinFarmConfigByMapId(mapId);
    assert.equal(cfg.durationMin, mins, `${mapId} durationMin`);
    assert.equal(cfg.durationSec, mins * 60, `${mapId} durationSec`);
    assert.equal(cfg.maxFlys, maxFlys, `${mapId} maxFlys`);
    assert.equal(cfg.coinValueFlys, 2, `${mapId} coinValueFlys must be exactly 2`);
  }

  const t0 = 1_750_000_000_000;
  // Payout awards exact collected Flys up to maxFlys, never awards Stars or completes Missions,
  // and locks ALL 10 maps for 24h after completing any single map!
  const base = createDefaultSave();
  assert.equal(canStartCoinFarm(base, t0), true);
  const partial = evaluateRaceFinish(base, {
    mapId: 'canyon',
    planeId: 'strizh_1',
    gameMode: 'free_flight',
    placement: 1,
    finishTimeSec: 120,
    survived: true,
    reachedFinish: true,
    kills: 0,
    ringsPassed: 94,
    coinsCollected: 94,
    coinFarmEarnedFlys: 188,
    ammoUsed: 0,
    missilesUsed: 0,
    nowMs: t0,
  });
  assert.equal(partial.payout.totalFlys, 188);
  assert.equal(partial.payout.stars, 0);
  assert.equal(partial.payout.missionCompleted, false);
  assert.equal(partial.save.flys, base.flys + 188);
  assert.equal(partial.save.mapStars?.canyon, undefined);
  assert.equal(partial.save.lastCoinFarmMapId, 'canyon');
  assert.equal(partial.save.lastCoinFarmAtMs, t0);

  // Immediately blocked on Map 1 AND all other 9 maps during the next 24h
  assert.equal(canStartCoinFarm(partial.save, t0 + 60_000), false);
  assert.ok(getCoinFarmCooldownRemainingMs(partial.save, t0 + 60_000) > COIN_FARM_COOLDOWN_MS - 120_000);
  const blockedSecond = evaluateRaceFinish(partial.save, {
    mapId: 'stratosphere',
    planeId: 'sokol_x_gold',
    gameMode: 'free_flight',
    placement: 1,
    finishTimeSec: 3600,
    survived: true,
    reachedFinish: true,
    kills: 0,
    ringsPassed: 999,
    coinsCollected: 999,
    coinFarmEarnedFlys: 20000,
    ammoUsed: 0,
    missilesUsed: 0,
    nowMs: t0 + 60 * 60 * 1000,
  });
  assert.equal(blockedSecond.payout.totalFlys, 0, 'Cannot farm a second map within 24h');
  assert.equal(blockedSecond.save.flys, partial.save.flys);

  // After full 24h elapses, Coin Farm unlocks globally and clamps cleanly at per-map cap
  const tNextDay = t0 + COIN_FARM_COOLDOWN_MS + 1000;
  assert.equal(canStartCoinFarm(partial.save, tNextDay), true);
  const capped = evaluateRaceFinish(partial.save, {
    mapId: 'stratosphere',
    planeId: 'sokol_x_gold',
    gameMode: 'free_flight',
    placement: 1,
    finishTimeSec: 3600,
    survived: true,
    reachedFinish: true,
    kills: 0,
    ringsPassed: 999,
    coinsCollected: 999,
    coinFarmEarnedFlys: 25000,
    ammoUsed: 0,
    missilesUsed: 0,
    nowMs: tNextDay,
  });
  assert.equal(capped.payout.totalFlys, 20000);
  assert.equal(capped.save.flys, partial.save.flys + 20000);
  assert.equal(capped.save.lastCoinFarmMapId, 'stratosphere');
});

test('resolveResultModalKind shows finish screen whenever pilot survived and reached finish (never "НЕ УСПЕЛ ДО ФИНИША")', () => {
  // Missions: even with 0 stars / 4th-6th place, crossing the finish alive is a finish screen
  assert.equal(
    resolveResultModalKind({ survived: true, reachedFinish: true, gameMode: 'missions' }),
    'finish'
  );
  // Test drive & Coin farm
  assert.equal(
    resolveResultModalKind({ survived: true, reachedFinish: true, gameMode: 'test_drive' }),
    'finish'
  );
  assert.equal(
    resolveResultModalKind({ survived: true, reachedFinish: true, gameMode: 'free_flight' }),
    'finish'
  );
  // Destroyed or did not reach finish -> defeat screen
  assert.equal(
    resolveResultModalKind({ survived: false, reachedFinish: false, gameMode: 'missions' }),
    'defeat'
  );
  assert.equal(
    resolveResultModalKind({ survived: true, reachedFinish: false, gameMode: 'missions' }),
    'defeat'
  );
  // Risk run respects cash-out flag
  assert.equal(
    resolveResultModalKind({ survived: true, reachedFinish: true, gameMode: 'risk_run', riskRunCashedOut: true }),
    'finish'
  );
  assert.equal(
    resolveResultModalKind({ survived: true, reachedFinish: true, gameMode: 'risk_run', riskRunCashedOut: false }),
    'defeat'
  );
  // Ensure misleading "НЕ УСПЕЛ ДО ФИНИША" text is gone from RaceResultModal
  const modalSrc = fs.readFileSync(
    path.join(process.cwd(), 'src/components/RaceResultModal.tsx'),
    'utf8'
  );
  assert.ok(!modalSrc.includes('НЕ УСПЕЛ ДО ФИНИША'), 'Misleading "НЕ УСПЕЛ ДО ФИНИША" text must be removed');
});

test('computeCoinFarmPlacement generates engaging, moderately scattered 3D spreads across all 10 maps that reward active steering', () => {
  for (let mapIndex = 1; mapIndex <= 10; mapIndex++) {
    let prevAnchorLat = 0;
    let prevAnchorVert = 0;
    let minLat = Infinity;
    let maxLat = -Infinity;
    let minVert = Infinity;
    let maxVert = -Infinity;
    let straightCenterHits = 0;
    const isEarly = mapIndex <= 4;
    const maxAllowedStepFromAnchorLat = isEarly ? 28.1 : 32.1;
    const maxAllowedStepFromAnchorVert = isEarly ? 12.1 : 14.1;

    for (let i = 0; i < 60; i++) {
      const p = computeCoinFarmPlacement({ mapIndex, coinIndex: i, prevLat: prevAnchorLat, prevVert: prevAnchorVert });
      assert.ok(Math.abs(p.lat) <= 74.1, `Map ${mapIndex} coin ${i} lat ${p.lat} out of fair corridor`);
      assert.ok(Math.abs(p.vert) <= 26.1, `Map ${mapIndex} coin ${i} vert ${p.vert} out of fair corridor`);
      if (i >= 5) {
        const dLat = Math.abs(p.lat - prevAnchorLat);
        const dVert = Math.abs(p.vert - prevAnchorVert);
        assert.ok(
          dLat <= maxAllowedStepFromAnchorLat,
          `Map ${mapIndex} coin ${i} dLat ${dLat.toFixed(1)} too wide to steer`
        );
        assert.ok(
          dVert <= maxAllowedStepFromAnchorVert,
          `Map ${mapIndex} coin ${i} dVert ${dVert.toFixed(1)} too tall to steer`
        );
      }
      // Count how many coins a pilot flying dead straight down (0,0) with 20-unit magnet would catch
      if (Math.hypot(p.lat, p.vert) <= 20) {
        straightCenterHits++;
      }
      prevAnchorLat = p.nextAnchorLat;
      prevAnchorVert = p.nextAnchorVert;
      minLat = Math.min(minLat, p.lat);
      maxLat = Math.max(maxLat, p.lat);
      minVert = Math.min(minVert, p.vert);
      maxVert = Math.max(maxVert, p.vert);
    }
    // Must spread clearly across left/right & high/low (not a boring straight tunnel!)
    assert.ok(maxLat - minLat >= 75, `Map ${mapIndex} should have lively lateral spread (got ${(maxLat - minLat).toFixed(1)})`);
    assert.ok(maxVert - minVert >= 22, `Map ${mapIndex} should have lively vertical spread (got ${(maxVert - minVert).toFixed(1)})`);
    // Flying dead straight without steering must miss at least half the coins!
    assert.ok(
      straightCenterHits <= 28,
      `Map ${mapIndex} too many coins (${straightCenterHits}/60) caught by flying straight without steering`
    );
  }
});




