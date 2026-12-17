import assert from 'node:assert/strict';
import test from 'node:test';
import { FLYS_STORE_PACKS, MAPS, PLANES } from './airCatalog';
import {
  applyIncomingDamage,
  buyMapWithFlys,
  buyMissilePack,
  buyPlaneWithFlys,
  computePlaneCombatStats,
  createDefaultSave,
  evaluateRaceFinish,
  FLYS_PER_COIN,
  FREE_MAP_IDS,
  getCrashRecommendation,
  getMaxMissileStockForPlane,
  grantAdBonusFlys,
  KILL_BONUS_FLYS,
  loadPilotSave,
  MAX_MISSILE_STOCK,
  MISSILE_PACK_QTY,
  purchaseFlysPack,
  SAVE_KEY,
  upgradePlaneArmor,
} from './airEconomy';
import {
  detectDefaultLang,
  getEngineStrings,
  getLocalizedMap,
  getLocalizedPack,
  getLocalizedPlane,
  getLocalizedRivalCallsigns,
  getUiStrings,
} from './airI18n';
import {
  canEnemyFireForward,
  computeCombatIntensityProfile,
  computeFlightAgility,
  computeRivalRankRatios,
  computeRivalTargetSpeedKmh,
  evaluateObstacleInteraction,
  getBoostCombatDefense,
  getDynamicObstacleOffsets,
  getMapDifficultyProfile,
  getTrackSurpriseEvents,
  ObstacleLogicSpec,
  selectDistinctRivalModelIndices,
} from './obstaclePhysics';

test('catalog defines 10 planes (1-2 no missiles, 3-5 single salvo, 6-10 twin salvo up to 10 missiles) and 10 distinct maps', () => {
  assert.equal(PLANES.length, 10);
  assert.equal(MAPS.length, 10);

  const freePlanes = PLANES.filter((p) => p.isFree);
  assert.equal(freePlanes.length, 2);
  assert.equal(freePlanes[0].salvoSize, 0);
  assert.equal(freePlanes[1].salvoSize, 0);

  for (const p of PLANES.slice(2, 5)) {
    assert.equal(p.hasMissiles, true);
    assert.equal(p.salvoSize, 1);
  }
  for (const p of PLANES.slice(5, 10)) {
    assert.equal(p.hasMissiles, true);
    assert.equal(p.salvoSize, 2);
  }

  for (const p of PLANES) {
    assert.ok(!/\d/.test(p.name), `Plane name should not contain digits: ${p.name}`);
  }

  const starterArmor = PLANES[0].baseArmor;
  const topArmor = PLANES[9].baseArmor;
  assert.ok(topArmor - starterArmor <= 50, `Expected base armor spread <= 50, got ${topArmor - starterArmor}`);
  assert.equal(PLANES[9].baseMissileCapacity, 8);
  assert.equal(PLANES[9].maxMissileCapacity, 8);
  for (let i = 2; i < PLANES.length - 1; i++) {
    assert.ok(
      PLANES[i + 1].baseMissileCapacity >= PLANES[i].baseMissileCapacity,
      `Missile bays should scale monotonically from ${PLANES[i].name} to ${PLANES[i + 1].name}`
    );
  }

  assert.equal(PLANES[8].name, 'Страйкер');
  assert.equal(PLANES[8].modelCode, 'YF-23X');

  const uniqueThemes = new Set(MAPS.map((m) => m.theme));
  assert.equal(uniqueThemes.size, 10);
  for (let i = 0; i < MAPS.length; i++) {
    assert.equal(MAPS[i].index, i + 1);
    assert.ok(MAPS[i].difficultyLabel.length > 0);
  }
});

test('armor absorbs majority of hit while HP drops slightly, then full HP damage once broken', () => {
  const hit1 = applyIncomingDamage(60, 100, 20);
  assert.ok(hit1.armorLost > hit1.hpLost);
  assert.equal(hit1.destroyed, false);

  const broken = applyIncomingDamage(0, 50, 30);
  assert.equal(broken.nextArmor, 0);
  assert.equal(broken.nextHp, 20);

  const lethal = applyIncomingDamage(0, 20, 25);
  assert.equal(lethal.destroyed, true);
  assert.equal(lethal.nextHp, 0);
});

test('buying Flys unlocks jets with built-in missile bays (up to 8 on Sokol Gold) and armor upgrades', () => {
  let save = createDefaultSave();
  assert.deepEqual(save.ownedPlanes, ['strizh_1', 'korsar_2']);

  const blocked = buyPlaneWithFlys(save, 'typhoon_s');
  assert.equal(blocked.ok, false);

  for (let k = 0; k < 4; k++) {
    save = purchaseFlysPack(save, 'flys_18000').save;
  }
  const boughtTop = buyPlaneWithFlys(save, 'sokol_x_gold');
  assert.equal(boughtTop.ok, true);
  save = boughtTop.save;

  const beforeStats = computePlaneCombatStats('sokol_x_gold', save);
  assert.equal(beforeStats.missileCarryCap, 8);
  assert.equal(beforeStats.salvoSize, 2);

  save = upgradePlaneArmor(save, 'sokol_x_gold').save;
  const afterStats = computePlaneCombatStats('sokol_x_gold', save);
  assert.ok(afterStats.maxArmor > beforeStats.maxArmor);
  assert.equal(afterStats.missileCarryCap, 8);
});

test('missile stock caps at native bay on Plane #3 and unlocks buying up to 10 starting from Plane #4', () => {
  assert.equal(MAX_MISSILE_STOCK, 10);
  assert.equal(getMaxMissileStockForPlane('strizh_1'), 0);
  assert.equal(getMaxMissileStockForPlane('typhoon_s'), 2);
  assert.equal(getMaxMissileStockForPlane('yastreb_m'), 10);

  let save = createDefaultSave();
  save.flys = 2000;
  save.missileStock = 0;

  // Plane #3 (Typhoon) caps missile stock at its 2-missile bay
  const cap3 = buyMissilePack(save, 'typhoon_s');
  assert.equal(cap3.ok, true);
  assert.equal(cap3.save.missileStock, 2);
  assert.equal(buyMissilePack(cap3.save, 'typhoon_s').ok, false);

  // Starting from Plane #4 (Yastreb), missile stock can be stocked all the way up to 10!
  save = cap3.save;
  while (save.missileStock < MAX_MISSILE_STOCK) {
    const prev = save.missileStock;
    const res = buyMissilePack(save, 'yastreb_m');
    assert.equal(res.ok, true);
    assert.equal(res.save.missileStock, Math.min(MAX_MISSILE_STOCK, prev + MISSILE_PACK_QTY));
    save = res.save;
  }
  assert.equal(save.missileStock, 10);

  const overCap = buyMissilePack(save, 'yastreb_m');
  assert.equal(overCap.ok, false);
  assert.equal(overCap.save.missileStock, 10);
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
  assert.equal(win.payout.totalFlys, win.payout.podiumFlys + win.payout.killFlys + win.payout.coinFlys);
  assert.equal(win.save.missileStock, save.missileStock - 2);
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
  assert.equal(fifth.payout.coinFlys, 12 * FLYS_PER_COIN);
  assert.equal(fifth.payout.totalFlys, 12 * FLYS_PER_COIN);
});

test('all 10 maps target crisp 45 to 60 second race durations with scaled course distances', () => {
  for (const map of MAPS) {
    const match = map.durationLabel.match(/(\d+)/);
    assert.ok(match, `Missing numeric seconds in durationLabel: ${map.durationLabel}`);
    const sec = Number(match[1]);
    assert.ok(sec >= 45 && sec <= 60, `Map ${map.id} duration ${sec}s must be within 45..60s`);
    assert.ok(
      map.courseLengthMeters >= 6500 && map.courseLengthMeters <= 13500,
      `Map ${map.id} courseLengthMeters=${map.courseLengthMeters} out of snappy 45-60s range`
    );
  }
});

test('rock arch fly-through awards clean pass while clipping frame deals damage and nudges back', () => {
  const arch: ObstacleLogicSpec = {
    id: 1,
    kind: 'arch',
    t: 0.25,
    offsetX: 6,
    offsetY: 2,
    gapRadius: 17,
    pillarRadius: 0,
    pillarTopY: 0,
    resolved: false,
  };

  const clean = evaluateObstacleInteraction(0.251, 0.247, 8, 3, arch);
  assert.equal(clean.outcome, 'clean_pass');
  assert.equal(clean.damage, 0);

  const clip = evaluateObstacleInteraction(0.251, 0.247, 29, 2, arch);
  assert.equal(clip.outcome, 'hit');
  assert.ok(clip.damage > 0);
  assert.ok(clip.pushX < 0, 'Should push player back toward opening center');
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

  assert.ok(m1.turretCount >= 2 && m1.enemyRocketIntervalSec >= 15 && m1.enemyBurstDamage >= 4.0 && m1.enemyBurstDamage <= 5.5);
  assert.ok(m3.obstacleCount >= 10, `Map 3 should feel engaging without clutter, got ${m3.obstacleCount}`);
  assert.ok(m3.turretCount >= 3 && m3.enemyRocketIntervalSec <= 16.0);
  assert.ok(
    m10.obstacleCount >= 16 &&
      m10.obstacleCount <= 22 &&
      m10.archGapRadius >= 13.0 &&
      m10.damageScale <= 1.2 &&
      m10.enemyBurstDamage >= 7.5 &&
      m10.enemyRocketDamage >= 18,
    'Map 10 escalates obstacle & combat pressure while staying approachable for casual players'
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

test('aircraft agility scales monotonically from Tier 1 to Tier 10 with sharp agility boost on paid Tiers 3..10', () => {
  let prev = computeFlightAgility(PLANES[0].index, PLANES[0].handling);
  assert.ok(prev.lateralSpeed >= 64, 'Even Tier 1 should feel snappy and responsive');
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
  assert.ok(prev.lateralSpeed >= 130, 'Top-tier jet should have hyper-responsive agility');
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

test('all 10 maps are completely free and immediately selectable without spending Flys', () => {
  const save = createDefaultSave();
  assert.equal(FREE_MAP_IDS.length, 10);
  assert.deepEqual(save.ownedMaps, FREE_MAP_IDS);
  assert.equal(MAPS.every((m) => m.isFree && m.priceFlys === 0), true);

  const selected = buyMapWithFlys(save, 'stratosphere');
  assert.equal(selected.ok, true);
  assert.equal(selected.save.flys, save.flys);
  assert.equal(selected.save.ownedMaps.includes('stratosphere'), true);
  assert.equal(selected.save.selectedMapId, 'stratosphere');
});

test('Map 8 storm_sea waypoints dive underwater below y=52 and climb back out to stormy sea', () => {
  const storm = MAPS.find((m) => m.id === 'storm_sea')!;
  const minY = Math.min(...storm.waypoints.map((w) => w[1]));
  const startY = storm.waypoints[0][1];
  const endY = storm.waypoints[storm.waypoints.length - 1][1];
  assert.ok(startY > 70 && endY > 70, 'Storm sea starts and finishes high above ocean surface');
  assert.ok(minY < 25, `Expected underwater tunnel dive y < 25, got ${minY}`);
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

  const lavaRing: ObstacleLogicSpec = {
    id: 99,
    kind: 'arch',
    t: 0.5,
    offsetX: 0,
    offsetY: 0,
    gapRadius: 10,
    pillarRadius: 0,
    pillarTopY: 0,
    lethal: true,
    resolved: false,
  };
  const lavaHit = evaluateObstacleInteraction(0.501, 0.498, 22, 0, lavaRing);
  assert.equal(lavaHit.outcome, 'hit');
  assert.equal(lavaHit.damage, 999);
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
  const harmonicGate: ObstacleLogicSpec = {
    id: 103,
    kind: 'arch',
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
  const values = samples.map((sec) => getDynamicObstacleOffsets(harmonicGate, sec));
  const distinctX = new Set(values.map((v) => v.offsetX.toFixed(3)));
  assert.ok(distinctX.size >= 5, 'Dynamic harmonic obstacle should vary smoothly across timestamps');
  for (const v of values) {
    // Max possible amplitude: motionAmp * (1 + 0.35) = 13.5 around offsetX=3
    assert.ok(Math.abs(v.offsetX - 3) <= 13.6, `offsetX=${v.offsetX} exceeded bounded envelope`);
  }
});

test('CrazyGames economy removes all real-money packs and doubles post-race payouts via rewarded ad bonus', () => {
  assert.ok(FLYS_STORE_PACKS.length >= 4);
  for (const pack of FLYS_STORE_PACKS) {
    assert.equal('priceRub' in pack, false, `Pack ${pack.id} must not expose fiat pricing`);
    assert.equal('oldPriceRub' in pack, false, `Pack ${pack.id} must not expose old fiat pricing`);
    assert.ok(pack.adLabel.length > 0);
    assert.ok(pack.flysGrant > 0);
  }

  const base = createDefaultSave();
  const afterAdCrate = purchaseFlysPack(base, 'flys_starter');
  assert.equal(afterAdCrate.ok, true);
  assert.equal(afterAdCrate.save.flys, base.flys + 650);

  const doubled = grantAdBonusFlys(afterAdCrate.save, 140);
  assert.equal(doubled.flys, afterAdCrate.save.flys + 140);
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
  }
  for (const pack of FLYS_STORE_PACKS) {
    assert.ok(getLocalizedPack(pack, 'en').title.length > 0);
  }

  assert.equal(getLocalizedRivalCallsigns('en').length, 5);
  assert.equal(getLocalizedRivalCallsigns('ru').length, 5);
  assert.equal(getUiStrings('en').allTracksFreeBadge, 'ALL 10 TRACKS FREE');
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

  // 1. When player cruises without boosting and Rank 0 Ace (Striker) ignites afterburner, Ace surges to overtake!
  const rivalSurgeSpeed = computeRivalTargetSpeedKmh({
    rivalBaseSpeedKmh: falconStats.topSpeedKmh * 0.985,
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
    rivalBaseSpeedKmh: falconStats.topSpeedKmh * 1.0,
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

  // 3. Trailing Ace (Rank 0) catches up via slipstream to stay on player's tail
  const aceChaseSpeed = computeRivalTargetSpeedKmh({
    rivalBaseSpeedKmh: falconStats.topSpeedKmh * 0.98,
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

  // 4. Trailing Backmarker (Rank 4) does NOT rubber-band past a cleanly flying player (prevents stuck-in-6th bug!)
  const backmarkerBehindSpeed = computeRivalTargetSpeedKmh({
    rivalBaseSpeedKmh: falconStats.topSpeedKmh * 0.9,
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

test('Map 6 Sahara features clean sky visibility and open arches while Map 9 Volcano keeps original lethal lava rule', () => {
  const sahara = MAPS.find((m) => m.id === 'sahara')!;
  const volcano = MAPS.find((m) => m.id === 'volcano')!;
  assert.ok(sahara.palette.fogDensity <= 0.00028, 'Sahara should have clean visibility without mud fog');
  assert.equal(volcano.palette.fogDensity, 0.00038, 'Volcano keeps original dense volcanic heat haze');

  const m6 = getMapDifficultyProfile(6);
  const m9 = getMapDifficultyProfile(9);
  assert.ok(m6.archGapRadius >= 13, 'Sahara sky arches should have comfortable fly-through clearance');
  assert.ok(m9.archGapRadius < m6.archGapRadius, 'Volcano remains tighter and harder than Sahara');
  assert.ok(/мгновенно/i.test(volcano.description));
  assert.ok(/instantly/i.test(getLocalizedMap(volcano, 'en').description));
});

test('kid-friendly combat pressure lets starter and mid-tier jets finish while wearing down armor and rewarding upgrades', () => {
  const baseSave = createDefaultSave();

  // 1. Tier 1 free Swift: comfortable finish on Map 1 & Map 3, while passive flight visibly wears down armor
  const swiftStats = computePlaneCombatStats('strizh_1', baseSave);
  const swiftMap1Combat = computeCombatIntensityProfile(1, 1);
  const swiftMap1Skilled = applyIncomingDamage(swiftStats.maxArmor, swiftStats.maxHp, swiftMap1Combat.expectedRawDamageRange[0]);
  const swiftMap1Passive = applyIncomingDamage(swiftStats.maxArmor, swiftStats.maxHp, swiftMap1Combat.expectedRawDamageRange[1]);
  assert.equal(swiftMap1Skilled.destroyed, false, 'Starter Swift easily reaches finish on Map 1');
  assert.ok(swiftMap1Skilled.nextArmor < swiftStats.maxArmor, 'Starter Swift still takes visible armor wear on Map 1');
  assert.equal(swiftMap1Passive.destroyed, false, 'Casual Map 1 flight does not unfairly wipe out kids before finish');
  assert.ok(swiftMap1Passive.nextArmor <= 10, `Passive Map 1 flight drains nearly all base armor, got ${swiftMap1Passive.nextArmor}`);
  assert.ok(swiftMap1Combat.tierDamageMul <= 0.72 && swiftMap1Combat.rivalCooldownMul >= 1.45, 'Starter plane receives eased enemy damage & cadence');

  const swiftMap3Combat = computeCombatIntensityProfile(1, 3);
  const swiftMap3Skilled = applyIncomingDamage(swiftStats.maxArmor, swiftStats.maxHp, swiftMap3Combat.expectedRawDamageRange[0]);
  assert.equal(swiftMap3Skilled.destroyed, false, 'Active flying carries Starter Swift to finish on Map 3');

  // 2. Tier 3 Typhoon on Map 3: survives comfortably without mid-track wipeouts, and Armor upgrades widen margin
  const typhoonStats = computePlaneCombatStats('typhoon_s', baseSave);
  const typhoonCombat = computeCombatIntensityProfile(3, 3);
  const typhoonPassive = applyIncomingDamage(typhoonStats.maxArmor, typhoonStats.maxHp, typhoonCombat.expectedRawDamageRange[1]);
  const typhoonSkilled = applyIncomingDamage(typhoonStats.maxArmor, typhoonStats.maxHp, typhoonCombat.expectedRawDamageRange[0]);
  assert.equal(typhoonSkilled.destroyed, false, 'Tier 3 Typhoon finishes Map 3 cleanly');
  assert.equal(typhoonPassive.destroyed, false, 'Tier 3 Typhoon is no longer unfairly destroyed halfway on Map 3');
  assert.ok(typhoonPassive.nextArmor <= 15, `Passive Tier 3 drains almost all base armor on Map 3, got ${typhoonPassive.nextArmor}`);

  const upgradedSave = { ...baseSave, armorLevels: { typhoon_s: 3 } };
  const typhoonUpgraded = computePlaneCombatStats('typhoon_s', upgradedSave);
  const typhoonUpgradedRes = applyIncomingDamage(
    typhoonUpgraded.maxArmor,
    typhoonUpgraded.maxHp,
    typhoonCombat.expectedRawDamageRange[1]
  );
  assert.equal(typhoonUpgradedRes.destroyed, false, 'Buying Armor lets Tier 3 shrug off heavy Map 3 fire');
  assert.ok(
    typhoonUpgradedRes.nextArmor + typhoonUpgradedRes.nextHp > typhoonPassive.nextArmor + typhoonPassive.nextHp + 30,
    'Buying Armor visibly widens survival margin'
  );

  // 3. Tier 6 Buran & Tier 10 Falcon Gold: armor wears heavily on late tracks while remaining fair & finishable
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
      passiveFull.nextArmor < stats.maxArmor * 0.35,
      `${planeId} flying passively on map ${mapIdx} should lose most or all base armor, got ${passiveFull.nextArmor}/${stats.maxArmor}`
    );
    const skilledFull = applyIncomingDamage(stats.maxArmor, stats.maxHp, combat.expectedRawDamageRange[0]);
    assert.equal(skilledFull.destroyed, false, `${planeId} with good maneuvers & boost survives to finish map ${mapIdx}`);
    assert.ok(skilledFull.nextArmor < stats.maxArmor, `${planeId} still feels real combat wear on map ${mapIdx}`);
  }

  const falconRatios = computeRivalRankRatios(10, 10);
  assert.ok(falconRatios[1] < 1.0 && falconRatios[0] > 1.0, 'Elite plane enjoys speed edge over pack while #1 Ace stays competitive');
});

test('getCrashRecommendation advises armor, missiles, and new aircraft according to pilot state in RU and EN', () => {
  const base = createDefaultSave();

  // Starter plane -> recommends new plane + armor
  const oldPlaneAdviceRu = getCrashRecommendation(base, 'strizh_1', 'canyon', 'ru');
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

test('selectDistinctRivalModelIndices always assigns 5 unique aircraft models distinct from the player across all 10x10 matchups', () => {
  for (let planeIdx = 1; planeIdx <= PLANES.length; planeIdx++) {
    for (let mapIdx = 1; mapIdx <= MAPS.length; mapIdx++) {
      const picked = selectDistinctRivalModelIndices(planeIdx, mapIdx, PLANES.length);
      assert.equal(picked.length, 5);
      const unique = new Set(picked);
      assert.equal(
        unique.size,
        5,
        `Expected 5 distinct rivals for plane=${planeIdx}, map=${mapIdx}, got ${JSON.stringify(picked)}`
      );
      assert.equal(
        unique.has(planeIdx - 1),
        false,
        `Rivals must not clone player plane ${planeIdx} on map ${mapIdx}`
      );
      for (let i = 1; i < picked.length; i++) {
        assert.ok(picked[i] < picked[i - 1], 'Rival tiers should descend cleanly from Ace to Backmarker');
      }
    }
  }
});




