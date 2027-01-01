import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { MAPS, PLANES } from './airCatalog';
import {
  buyModuleWithFlys,
  buyPlaneWithFlys,
  computePlaneCombatStats,
  createDefaultSave,
  evaluateRaceFinish,
  FREE_MAP_IDS,
  FREE_PLANE_IDS,
  grantDoubleRewardAndBonusCard,
  grantFreeMissileReloadAd,
  isMapUnlocked,
  isPlaneUnlockedByMissions,
  MIDGAME_AD_MIN_INTERVAL_MS,
  openAdBlueprintCapsule,
  rescueRiskRunHaulAd,
  shouldShowMidgameAd,
  toggleEquipModuleCard,
} from './airEconomy';
import { run1000BalanceSimulation } from './balanceSimulator';
import {
  AD_CAPSULE_COOLDOWN_MS,
  computeModuleBonuses,
  getRequiredStarsForPlane,
  isTestDriveEligible,
  MAX_EQUIPPED_MODULES,
  MODULE_CARDS,
  rollCardDrops,
  SHIP_UNLOCK_STARS,
} from './cardSystem';
import {
  computeRiskRunCrashOutcome,
  evaluateMissionContractStars,
  getMissionContractByMapId,
  MISSION_CONTRACTS,
} from './missionModes';
import { resolveSolidAsteroidCollision } from './obstaclePhysics';

test('Initial progression opens 3 starter ships (#1-#3) & League I (Maps 1-3) while locking League II+ & #4-#10 behind Stars', () => {
  const save = createDefaultSave();
  assert.deepEqual(FREE_PLANE_IDS, ['strizh_1', 'korsar_2', 'typhoon_s']);
  assert.deepEqual(FREE_MAP_IDS, ['canyon', 'emerald_bay', 'alpine']);
  assert.equal(save.ownedPlanes.length, 3);
  assert.equal(save.ownedMaps.length, 3);
  assert.equal(isMapUnlocked(save, 'canyon'), true);
  assert.equal(isMapUnlocked(save, 'emerald_bay'), true);
  assert.equal(isMapUnlocked(save, 'alpine'), true);
  assert.equal(isMapUnlocked(save, 'glacier'), false);
  assert.equal(isPlaneUnlockedByMissions(save, 'typhoon_s'), true);
  assert.equal(isPlaneUnlockedByMissions(save, 'yastreb_m'), false);

  // Anti-ad-abuse: even with 99,999 Flys, Ships #4-#10 CANNOT be bought with Flys!
  const richSave = { ...save, flys: 99_999 };
  assert.equal(buyPlaneWithFlys(richSave, 'yastreb_m').ok, false);
  assert.equal(buyPlaneWithFlys(richSave, 'sokol_x_gold').ok, false);

  // Test Drive hook is eligible on EVERY locked ship (#4 Altair through #10 Helios), never on owned ships
  assert.equal(isTestDriveEligible(0, save.ownedPlanes, 'strizh_1'), false);
  assert.equal(isTestDriveEligible(0, save.ownedPlanes, 'yastreb_m'), true);
  assert.equal(isTestDriveEligible(0, save.ownedPlanes, 'valkyrie_gt'), true);
  assert.equal(isTestDriveEligible(0, save.ownedPlanes, 'sokol_x_gold'), true);
});

test('6 high-impact Combat Modules with 1 active slot, zero free starters, serious Flys pricing, 2-missile boss kill math, and real Vega PNGs', () => {
  assert.equal(MODULE_CARDS.length, 6);
  assert.equal(MAX_EQUIPPED_MODULES, 1);

  const fresh = createDefaultSave();
  assert.deepEqual(fresh.collectedCards, [], 'Zero free combat modules at start');
  assert.deepEqual(fresh.equippedModules, [], 'Zero equipped modules until purchased');

  // Verify serious Flys pricing (1200..4800) with Heavy Warhead as top flagship module
  const prices = MODULE_CARDS.map((m) => m.priceFlys);
  assert.deepEqual(prices, [1200, 1800, 2400, 2900, 3400, 4800]);

  const imgPaths = new Set<string>();
  for (const mod of MODULE_CARDS) {
    assert.ok(mod.imageSrc, `Module ${mod.id} must define imageSrc`);
    const cleanRel = mod.imageSrc.split('?')[0].replace(/^\/+/, '');
    assert.equal(imgPaths.has(cleanRel), false, `Duplicate module image: ${cleanRel}`);
    imgPaths.add(cleanRel);
    const fullDiskPath = path.join(process.cwd(), 'public', cleanRel);
    assert.equal(fs.existsSync(fullDiskPath), true, `Missing module PNG on disk: ${fullDiskPath}`);
  }

  // Cannot buy Armor Plating (2400) with only 1500 Flys
  assert.equal(buyModuleWithFlys({ ...fresh, flys: 1500 }, 'mod_armor_plating').ok, false);

  // Buy Armor Plating (2400) & Energy Shield (1800) with Flys and verify 1-slot auto-equip + swap
  const rich = { ...fresh, flys: 5000 };
  const buyArmor = buyModuleWithFlys(rich, 'mod_armor_plating');
  assert.equal(buyArmor.ok, true);
  assert.equal(buyArmor.save.flys, 2600);
  assert.deepEqual(buyArmor.save.equippedModules, ['mod_armor_plating']);

  const bonuses = computeModuleBonuses(buyArmor.save.equippedModules);
  assert.equal(bonuses.firstHitShield, false);
  assert.ok(bonuses.armorBonusPct >= 0.30);

  const statsWithMods = computePlaneCombatStats('strizh_1', buyArmor.save);
  assert.ok(statsWithMods.maxArmor > PLANES[0].baseArmor);

  const buyShield = buyModuleWithFlys(buyArmor.save, 'mod_energy_shield');
  assert.equal(buyShield.ok, true);
  assert.deepEqual(buyShield.save.equippedModules, ['mod_energy_shield']);

  // 1-click swap back to Armor Plating cleanly replaces the single slot
  const swapRes = toggleEquipModuleCard(buyShield.save, 'mod_armor_plating');
  assert.equal(swapRes.ok, true);
  assert.deepEqual(swapRes.save.equippedModules, ['mod_armor_plating']);

  // Boss 2-missile math: without Warhead 2 missiles (210) leave a tense sliver on Fugitive (240) & Helios (260);
  // with Heavy Warhead (x1.65), 2 missiles (346) completely destroy ANY boss!
  const map5BossHp = getMissionContractByMapId('sunset_city').bossHp;
  const map10BossHp = getMissionContractByMapId('stratosphere').bossHp;
  assert.equal(map5BossHp, 240);
  assert.equal(map10BossHp, 260);
  const warheadBonuses = computeModuleBonuses(['mod_twin_warhead']);
  assert.ok(2 * 105 < map5BossHp && 2 * 105 < map10BossHp, 'Base 2 missiles leave boss sliver');
  assert.ok(
    2 * Math.round(105 * warheadBonuses.bossDamageMul) >= map10BossHp,
    'Heavy Warhead destroys both bosses in exactly 2 missiles'
  );
  assert.equal(computeModuleBonuses(['mod_reactor_cell']).reactorTimeBonusSec, 4);

  // Nano-Repair replaces redundant ECM Jammer with unique kill + passive armor repair
  const repairBonuses = computeModuleBonuses(['mod_nano_repair']);
  assert.equal(repairBonuses.killArmorRepair, 25);
  assert.equal(repairBonuses.armorRegenPerSec, 2);
});

test('All 10 maps have escalating durations (36s..108s), 10 unique 3D finishes, and progressive Star Road unlocks #4 Altair at 7★', () => {
  assert.equal(MISSION_CONTRACTS.length, 10);
  const uniqueContractIds = new Set(MISSION_CONTRACTS.map((c) => c.contractId));
  const uniqueFinishKinds = new Set(MISSION_CONTRACTS.map((c) => c.finishKind));
  assert.equal(uniqueContractIds.size, 10, 'Every map must have a unique mission contract');
  assert.equal(uniqueFinishKinds.size, 10, 'Every map must have a unique 3D finish landmark (zero repetitive tunnel)');

  // Strictly escalating track lengths from short Map 1 sprint (~36s) to epic Map 10 finale (~108s)
  for (let i = 1; i < MAPS.length; i++) {
    assert.ok(
      MAPS[i].courseLengthMeters > MAPS[i - 1].courseLengthMeters,
      `Map ${i + 1} should be longer than Map ${i}`
    );
  }
  assert.ok(MAPS[9].courseLengthMeters >= MAPS[0].courseLengthMeters * 4);

  // Earning 3★ on Map 1 alone must NOT unlock Ship #4 Altair (7★) or League II (6★); mastering Maps 1-3 unlocks both!
  assert.equal(getRequiredStarsForPlane('yastreb_m'), SHIP_UNLOCK_STARS.yastreb_m);
  assert.equal(SHIP_UNLOCK_STARS.yastreb_m, 7);
  const save = createDefaultSave();
  const res1 = evaluateRaceFinish(save, {
    mapId: 'canyon',
    planeId: 'strizh_1',
    gameMode: 'missions',
    placement: 1,
    finishTimeSec: 36.2,
    survived: true,
    reachedFinish: true,
    kills: 1,
    ringsPassed: 10,
    coinsCollected: 10,
    cardsCollectedInFlight: 1,
    ammoUsed: 0,
    missilesUsed: 0,
  });
  assert.equal(res1.payout.stars, 3);
  assert.equal(isPlaneUnlockedByMissions(res1.save, 'yastreb_m'), false);
  assert.equal(isMapUnlocked(res1.save, 'glacier'), false);
  assert.equal(res1.payout.cardDrops.length, 0, 'Zero free module drops in flight — modules are bought strictly with Flys');

  const res2 = evaluateRaceFinish(res1.save, {
    mapId: 'emerald_bay',
    planeId: 'typhoon_s',
    gameMode: 'missions',
    placement: 1,
    finishTimeSec: 44.0,
    survived: true,
    reachedFinish: true,
    kills: 2,
    ringsPassed: 10,
    coinsCollected: 10,
    cargoDelivered: true,
    ammoUsed: 0,
    missilesUsed: 0,
  });
  assert.equal(isMapUnlocked(res2.save, 'glacier'), true);
  assert.equal(isPlaneUnlockedByMissions(res2.save, 'yastreb_m'), false);

  const res3 = evaluateRaceFinish(res2.save, {
    mapId: 'alpine',
    planeId: 'typhoon_s',
    gameMode: 'missions',
    placement: 2,
    finishTimeSec: 50.0,
    survived: true,
    reachedFinish: true,
    kills: 3,
    ringsPassed: 10,
    coinsCollected: 10,
    generatorsDestroyed: 3,
    ammoUsed: 0,
    missilesUsed: 0,
  });
  assert.equal(isPlaneUnlockedByMissions(res3.save, 'yastreb_m'), true);
  assert.equal(isPlaneUnlockedByMissions(res3.save, 'valkyrie_gt'), false);

  // Test Drive trial flight NEVER skips a mission, NEVER awards stars, and NEVER unlocks ships/maps!
  const tdRes = evaluateRaceFinish(save, {
    mapId: 'canyon',
    planeId: 'yastreb_m',
    gameMode: 'missions',
    placement: 1,
    finishTimeSec: 32.0,
    survived: true,
    reachedFinish: true,
    kills: 2,
    ringsPassed: 8,
    coinsCollected: 8,
    ammoUsed: 0,
    missilesUsed: 0,
    isTestDrive: true,
  });
  assert.equal(tdRes.payout.stars, 0, 'Test Drive must award 0 stars');
  assert.equal(tdRes.payout.missionCompleted, false, 'Test Drive must NOT mark mission completed');
  assert.equal(isPlaneUnlockedByMissions(tdRes.save, 'yastreb_m'), false, 'Test Drive must NOT unlock ship');
  assert.equal(isMapUnlocked(tdRes.save, 'glacier'), false, 'Test Drive must NOT unlock League II');

  // Map 3 Dogfight: zero turret-hunting or generator jargon — strictly harder than Map 2 (2 rival kills + Top-3/Top-2!)
  const map3Contract = getMissionContractByMapId('alpine');
  assert.equal(/генератор|турел/i.test(map3Contract.titleRu + map3Contract.briefRu + map3Contract.hudLabelRu), false);
  assert.equal(
    MISSION_CONTRACTS.every((c) => !/турел/i.test(c.titleRu + c.briefRu + c.hudLabelRu)),
    true,
    'No mission should require hunting turrets'
  );
  const s3Base = {
    survived: true,
    reachedFinish: true,
    finishTimeSec: 52,
    stuntsPassed: 4,
    nearMisses: 2,
    obstacleHits: 0,
    finalArmorPct: 60,
    cargoDelivered: false,
    generatorsDestroyed: 0,
    coresCollected: 0,
    reactorRemainingSec: 0,
    bossDefeated: false,
    bossDamageDealt: 0,
    laserGatesCleared: 0,
  };
  assert.equal(evaluateMissionContractStars('alpine', { ...s3Base, kills: 0, placement: 1 }).stars, 0);
  assert.equal(evaluateMissionContractStars('alpine', { ...s3Base, kills: 1, placement: 4 }).stars, 1);
  assert.equal(evaluateMissionContractStars('alpine', { ...s3Base, kills: 2, placement: 4 }).stars, 1);
  assert.equal(evaluateMissionContractStars('alpine', { ...s3Base, kills: 2, placement: 3 }).stars, 2);
  const s3 = evaluateMissionContractStars('alpine', { ...s3Base, kills: 2, placement: 2 });
  assert.equal(s3.stars, 3);
  assert.equal(s3.primaryCompleted, true);

  // Map 7 Combat Strike: zero fake crystals & zero turrets — 3 rival kills + Top-3/Top-2
  const map7Contract = getMissionContractByMapId('neon_city');
  assert.equal(/энергоядр|эвакуация ядер|турел/i.test(map7Contract.titleRu + map7Contract.briefRu + map7Contract.hudLabelRu), false);
  const s7 = evaluateMissionContractStars('neon_city', {
    ...s3Base,
    placement: 2,
    finishTimeSec: 70,
    kills: 3,
    finalArmorPct: 50,
  });
  assert.equal(s7.stars, 3);

  // Map 1 (Terra Prime): strict podium stars (1st=3★, 2nd=2★, 3rd=1★, 4th=0★)
  const baseMetrics = {
    survived: true,
    reachedFinish: true,
    finishTimeSec: 40,
    kills: 1,
    stuntsPassed: 2,
    nearMisses: 1,
    obstacleHits: 0,
    finalArmorPct: 70,
    cargoDelivered: false,
    generatorsDestroyed: 0,
    coresCollected: 0,
    reactorRemainingSec: 0,
    bossDefeated: false,
    bossDamageDealt: 0,
    laserGatesCleared: 0,
  };
  assert.equal(evaluateMissionContractStars('canyon', { ...baseMetrics, placement: 1 }).stars, 3);
  assert.equal(evaluateMissionContractStars('canyon', { ...baseMetrics, placement: 2 }).stars, 2);
  assert.equal(evaluateMissionContractStars('canyon', { ...baseMetrics, placement: 3 }).stars, 1);
  assert.equal(evaluateMissionContractStars('canyon', { ...baseMetrics, placement: 4 }).stars, 0);
  assert.equal(evaluateMissionContractStars('canyon', { ...baseMetrics, placement: 4 }).primaryCompleted, false);
});

test('Risk Run cash-out vs crash loss + voluntary Rewarded Ad hooks & Anti-Annoyance Guard', () => {
  const crashOut = computeRiskRunCrashOutcome(600, 4, false);
  assert.equal(crashOut.keptFlys, 300);
  assert.equal(crashOut.lostFlys, 300);
  assert.equal(crashOut.keptCards, 2);
  assert.equal(crashOut.lostCards, 2);

  let save = createDefaultSave();
  const now = 1_000_000;

  // Hook #1: ×2 Flys + bonus module/Flys
  const dbl = grantDoubleRewardAndBonusCard(save, 220, 3, now, 77);
  assert.ok(dbl.flysGranted >= 220);
  save = dbl.save;

  // Hook #2: Free Full Missile Reload
  save = { ...save, missileStock: 0 };
  const rel = grantFreeMissileReloadAd(save, 'typhoon_s', now + 10_000);
  assert.equal(rel.save.missileStock, 2);
  save = rel.save;

  // Hook #3: Risk Run Haul Rescue
  const resc = rescueRiskRunHaulAd(save, 300, 2, 5, now + 20_000, 99);
  assert.ok(resc.restoredFlys >= 300);
  save = resc.save;

  // Hook #5: Cooldown check
  const cap1 = openAdBlueprintCapsule(save, now + 30_000, 55);
  assert.equal(cap1.ok, true);
  const capBlocked = openAdBlueprintCapsule(cap1.save, now + 60_000, 56);
  assert.equal(capBlocked.ok, false);
  const capReady = openAdBlueprintCapsule(cap1.save, now + 30_000 + AD_CAPSULE_COOLDOWN_MS + 1, 57);
  assert.equal(capReady.ok, true);

  // Anti-annoyance Midgame Ad Guard
  assert.equal(shouldShowMidgameAd({ lastRewardedAdAtMs: 0 }, 1, 500_000, 0), false);
  assert.equal(shouldShowMidgameAd({ lastRewardedAdAtMs: 0 }, 2, 500_000, 0), false);
  assert.equal(shouldShowMidgameAd({ lastRewardedAdAtMs: 490_000 }, 5, 500_000, 0), false);
  assert.equal(
    shouldShowMidgameAd({ lastRewardedAdAtMs: 100_000 }, 3, 100_000 + MIDGAME_AD_MIN_INTERVAL_MS + 1000, 0),
    true
  );

  // When all 6 modules are owned, duplicate module pickups cleanly grant +180 Flys
  const allMods = MODULE_CARDS.map((m) => m.id);
  const dupRoll = rollCardDrops({
    collectedCards: allMods,
    ownedPlanes: PLANES.map((p) => p.id),
    count: 2,
    mapIndex: 5,
    seed: 123,
  });
  assert.equal(dupRoll.bonusFlysFromDuplicates, 360);
});

test('1,000-run virtual balance simulation confirms escalating difficulty, real Armor+Missile+Module advantage, and fair Map 10 finale', () => {
  const report = run1000BalanceSimulation();
  assert.equal(report.totalMissionRuns, 1000);
  assert.equal(report.mapRows.length, 10);

  // Maps 1-2 welcoming for newcomers
  assert.ok(report.mapRows[0].baseWinRatePct >= 80, 'Map 1 base should be welcoming (>=80%)');
  assert.ok(report.mapRows[1].baseWinRatePct >= 70, 'Map 2 base should be approachable (>=70%)');

  // Maps 3-10 show real escalating difficulty and strong value from Armor + Missiles + Module!
  for (let i = 2; i < 10; i++) {
    const row = report.mapRows[i];
    assert.ok(
      row.gearDeltaPct >= 25,
      `Map ${row.mapIndex} should reward Armor+Missiles+Module by >= +25%, got +${row.gearDeltaPct}%`
    );
  }

  // Map 10 Finale: challenging without upgrades, yet fair & winnable (65%..92%) with full Armor+Missiles+Module
  const map10 = report.mapRows[9];
  assert.ok(map10.baseWinRatePct <= 25, `Map 10 base should require upgrades, got ${map10.baseWinRatePct}%`);
  assert.ok(
    map10.upgradedWinRatePct >= 65 && map10.upgradedWinRatePct <= 92,
    `Map 10 upgraded should stay exciting & fair (65..92%), got ${map10.upgradedWinRatePct}%`
  );

  // Risk Run EV stays exciting
  assert.ok(report.riskRunAvgCashoutWave >= 1.8 && report.riskRunAvgFlysPerRun >= 300);
});

test('Solid 3D asteroid swept-sphere collision blocks pass-through at 1,010 km/h and cleanly deflects ship outside rock surface', () => {
  // 1. Direct penetration pushes ship strictly outside rockRadius + shipRadius
  const direct = resolveSolidAsteroidCollision(0, 0, 18, 0, 0, 4, 0, 0, 0, 10, 3.2);
  assert.equal(direct.hit, true);
  assert.ok(
    Math.hypot(direct.outX, direct.outY, direct.outZ) >= 13.2 + 1.8,
    'Ship must be pushed strictly outside combined radius'
  );
  assert.ok(direct.outZ > 0, 'Head-on entry from +Z must bounce off +Z front face, not teleport behind rock');

  // 2. High-speed anti-tunneling sweep (1,010 km/h frame jumping 50m straight through a 10m asteroid)
  const fastSweep = resolveSolidAsteroidCollision(0, 0, 25, 0, 0, -25, 0, 0, 0, 10, 3.2);
  assert.equal(fastSweep.hit, true);
  assert.ok(
    Math.hypot(fastSweep.outX, fastSweep.outY, fastSweep.outZ) >= 13.2 + 1.8,
    'Fast sweep must detect rock and push ship outside surface'
  );
  assert.ok(
    fastSweep.outZ > 0,
    'High-speed head-on impact must rebound off approaching front/shoulder face, never pop out far side'
  );

  // 3. Glancing shoulder swipe deflects sideways cleanly along +X
  const glance = resolveSolidAsteroidCollision(11, 0, 20, 11, 0, -20, 0, 0, 0, 10, 3.2);
  assert.equal(glance.hit, true);
  assert.ok(glance.outX >= 14.5, 'Glancing swipe at +X shoulder must push cleanly out to +X');

  // 4. Safe pass outside rockRadius + shipRadius returns hit=false and untouched coordinates
  const miss = resolveSolidAsteroidCollision(18, 0, 20, 18, 0, -20, 0, 0, 0, 10, 3.2);
  assert.equal(miss.hit, false);
  assert.equal(miss.outX, 18);
  assert.equal(miss.outZ, -20);
});
