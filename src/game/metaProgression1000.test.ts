import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { MAPS, PLANES } from './airCatalog';
import {
  ARMOR_BAR_COST_FLYS,
  buyFullArmorFromDefeat,
  buyModuleWithFlys,
  buyPlaneWithFlys,
  computePlaneCombatStats,
  createDefaultSave,
  evaluateRaceFinish,
  FREE_MAP_IDS,
  FREE_PLANE_IDS,
  FULL_ARMOR_COST_FLYS,
  getArmorRepairCostFlys,
  getPlaneArmorFilledBars,
  getPlaneCurrentArmor,
  grantDoubleRewardAndBonusCard,
  grantFreeMissileReloadAd,
  isMapUnlocked,
  isPlaneUnlockedByMissions,
  MAX_ARMOR_LEVEL,
  MIDGAME_AD_MIN_INTERVAL_MS,
  openAdBlueprintCapsule,
  rescueRiskRunHaulAd,
  shouldShowMidgameAd,
  toggleEquipModuleCard,
  upgradePlaneArmor,
} from './airEconomy';
import { computeMissionTargetPacingSpeedKmh } from './targetHighlight';
import { spawnFallingMeteorState, stepFallingMeteorSim } from './meteorShower';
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

  // Map 10 Twin Helios math: each Helios has 200 HP (100 Armor + 100 Hull), 50 HP/missile -> 4 hits base (2 hits crack armor);
  // with Heavy Warhead (x1.65), 83 HP/missile -> 3 hits destroy each Helios!
  const map10BossHp = getMissionContractByMapId('stratosphere').bossHp;
  assert.equal(map10BossHp, 200);
  const warheadBonuses = computeModuleBonuses(['mod_twin_warhead']);
  assert.ok(3 * 50 < map10BossHp && 4 * 50 >= map10BossHp, 'Base 4 missiles destroy one Helios');
  assert.ok(
    3 * Math.round(50 * warheadBonuses.bossDamageMul) >= map10BossHp,
    'Heavy Warhead destroys one Helios in 3 missiles'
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

  // Map 3 Ace Hunt: zero turret-hunting or generator jargon — hunt the red-outlined Ace!
  const map3Contract = getMissionContractByMapId('alpine');
  assert.equal(/генератор|турел/i.test(map3Contract.titleRu + map3Contract.briefRu + map3Contract.hudLabelRu), false);
  assert.equal(
    MISSION_CONTRACTS.every((c) => !/турел|золот.*корабл/i.test(c.titleRu + c.briefRu + c.hudLabelRu)),
    true,
    'No mission should require hunting turrets or mention a non-existent golden ship'
  );
  const s3Base = {
    survived: true,
    reachedFinish: true,
    finishTimeSec: 52,
    kills: 0,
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
    markedTargetsDestroyed: 0,
    boostTimeSec: 0,
  };
  assert.equal(map3Contract.bossHp, 200, 'Map 3 Spectre must have 200 HP (2x base hull / 5 missile hits)');
  assert.equal(map3Contract.enableCargoHeist, true, 'Map 3 Spectre duel must enable Cargo Heist');
  assert.equal(evaluateMissionContractStars('alpine', { ...s3Base, bossDamageDealt: 0, placement: 1 }).stars, 0);
  assert.equal(
    evaluateMissionContractStars('alpine', { ...s3Base, bossDamageDealt: 40, cargoDelivered: false, placement: 2 }).stars,
    1,
    'Map 3 1★: wound Spectre and finish'
  );
  assert.equal(
    evaluateMissionContractStars('alpine', { ...s3Base, bossDamageDealt: 80, cargoDelivered: true, placement: 2 }).stars,
    2,
    'Map 3 2★: wound Spectre, intercept cargo, and finish'
  );
  assert.equal(
    evaluateMissionContractStars('alpine', { ...s3Base, bossDefeated: true, cargoDelivered: false, placement: 1 }).stars,
    1,
    'Map 3 without cargo cannot earn 2★ or 3★'
  );
  const s3 = evaluateMissionContractStars('alpine', {
    ...s3Base,
    bossDefeated: true,
    bossDamageDealt: 200,
    cargoDelivered: true,
    placement: 1,
  });
  assert.equal(s3.stars, 3, 'Map 3 3★: destroy Spectre, intercept cargo, and finish 1st');
  assert.equal(s3.primaryCompleted, true);

  // Map 5 Twin Red-Outlined Convoy Intercept: 0/1/2 marked targets + 1st place for 3★
  assert.equal(evaluateMissionContractStars('sunset_city', { ...s3Base, markedTargetsDestroyed: 0, placement: 1 }).stars, 0);
  assert.equal(evaluateMissionContractStars('sunset_city', { ...s3Base, markedTargetsDestroyed: 1, placement: 4 }).stars, 1);
  assert.equal(evaluateMissionContractStars('sunset_city', { ...s3Base, markedTargetsDestroyed: 2, placement: 3 }).stars, 2);
  assert.equal(evaluateMissionContractStars('sunset_city', { ...s3Base, markedTargetsDestroyed: 2, placement: 1 }).stars, 3);

  // Map 6 Triple Cargo Run: 1★ (1 cargo + 1 kill + finish), 2★ (2 cargo + 3 kills + 1st), 3★ (3 cargo + 2 kills + 1st)
  const map6Contract = getMissionContractByMapId('sahara');
  assert.equal(map6Contract.reactorStartSec, 0, 'Map 6 has no countdown timer');
  assert.equal(map6Contract.coresRequired, 3, 'Map 6 requires 3 cargo crates');
  assert.equal(evaluateMissionContractStars('sahara', { ...s3Base, coresCollected: 0, kills: 2, placement: 1 }).stars, 0);
  assert.equal(evaluateMissionContractStars('sahara', { ...s3Base, coresCollected: 1, kills: 1, placement: 4 }).stars, 1);
  assert.equal(evaluateMissionContractStars('sahara', { ...s3Base, coresCollected: 2, kills: 3, placement: 1 }).stars, 2);
  assert.equal(evaluateMissionContractStars('sahara', { ...s3Base, coresCollected: 3, kills: 2, placement: 1 }).stars, 3);

  // Map 7 Permanent Overdrive Gauntlet: 1★ (Top-3 + 1 kill + >=50% HP), 2★ (1st + 3 kills), 3★ (1st + 5 kills + 0 hits)
  const map7Contract = getMissionContractByMapId('neon_city');
  assert.equal(/энергоядр|эвакуация ядер|турел/i.test(map7Contract.titleRu + map7Contract.briefRu + map7Contract.hudLabelRu), false);
  assert.equal(
    evaluateMissionContractStars('neon_city', { ...s3Base, placement: 3, kills: 1, finalHpPct: 40 }).stars,
    0,
    'Map 7 <50% HP with 1 kill fails 1★'
  );
  assert.equal(
    evaluateMissionContractStars('neon_city', { ...s3Base, placement: 3, kills: 1, finalHpPct: 55 }).stars,
    1,
    'Map 7 1★: Top-3 + 1 kill + >=50% HP'
  );
  assert.equal(
    evaluateMissionContractStars('neon_city', { ...s3Base, placement: 1, kills: 3, finalHpPct: 30, obstacleHits: 2 }).stars,
    2,
    'Map 7 2★: 1st place + 3 kills'
  );
  assert.equal(
    evaluateMissionContractStars('neon_city', { ...s3Base, placement: 1, kills: 5, obstacleHits: 1 }).stars,
    2,
    'Map 7 3★ strictly requires 0 meteorite collisions'
  );
  assert.equal(
    evaluateMissionContractStars('neon_city', { ...s3Base, placement: 1, kills: 5, obstacleHits: 0 }).stars,
    3,
    'Map 7 3★: 1st place + 5 kills + 0 hits'
  );

  // Map 8 Golden Flys Belt (no elimination timer): 1★ (150 Flys + 1 kill + 1st), 2★ (250 Flys + 3 kills), 3★ (300 Flys + 3 kills)
  const map8Contract = getMissionContractByMapId('storm_sea');
  assert.equal(map8Contract.eliminationIntervalSec, 0, 'Map 8 has no elimination self-destruct timer');
  assert.equal(
    evaluateMissionContractStars('storm_sea', { ...s3Base, missionFlysCollected: 140, kills: 1, placement: 1 }).stars,
    0
  );
  assert.equal(
    evaluateMissionContractStars('storm_sea', { ...s3Base, missionFlysCollected: 150, kills: 1, placement: 1 }).stars,
    1
  );
  assert.equal(
    evaluateMissionContractStars('storm_sea', { ...s3Base, missionFlysCollected: 250, kills: 3, placement: 4 }).stars,
    2
  );
  assert.equal(
    evaluateMissionContractStars('storm_sea', { ...s3Base, missionFlysCollected: 300, kills: 3, placement: 5 }).stars,
    3
  );

  // Map 10 Twin Helios Finale: 1★ (break both armors + finish), 2★ (destroy 1 Helios + 1st), 3★ (destroy both Helios + 1st)
  assert.equal(
    evaluateMissionContractStars('stratosphere', { ...s3Base, bossArmorBrokenCount: 1, markedTargetsDestroyed: 0, placement: 2 }).stars,
    0
  );
  assert.equal(
    evaluateMissionContractStars('stratosphere', { ...s3Base, bossArmorBrokenCount: 2, markedTargetsDestroyed: 0, placement: 3 }).stars,
    1
  );
  assert.equal(
    evaluateMissionContractStars('stratosphere', { ...s3Base, bossArmorBrokenCount: 1, markedTargetsDestroyed: 1, placement: 1 }).stars,
    2
  );
  assert.equal(
    evaluateMissionContractStars('stratosphere', { ...s3Base, bossArmorBrokenCount: 2, markedTargetsDestroyed: 2, bossDefeated: true, placement: 1 }).stars,
    3
  );

  // Early defeat (even at 5% progress) MUST ALWAYS enable the 300-Flys Buy Armor offer!
  const earlyCrash = evaluateRaceFinish(save, {
    mapId: 'canyon',
    planeId: 'strizh_1',
    gameMode: 'missions',
    placement: 6,
    finishTimeSec: 6.2,
    survived: false,
    reachedFinish: false,
    progressPct: 5,
    kills: 0,
    ringsPassed: 0,
    ammoUsed: 0,
    missilesUsed: 0,
  });
  assert.equal(earlyCrash.payout.canEmergencyRevive, true, '300-Flys Buy Armor offer must ALWAYS show on defeat regardless of progress');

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

test('Consumable armor depletes across races/maps, costs 170 Flys per bar (5 bars = 850 Flys full), and restores 5/5 for 850 Flys on defeat', () => {
  assert.equal(ARMOR_BAR_COST_FLYS, 170);
  assert.equal(FULL_ARMOR_COST_FLYS, 850);

  let save = { ...createDefaultSave(), flys: 3000 };
  const planeId = 'typhoon_s';
  const baseMax = computePlaneCombatStats(planeId, save).maxArmor;

  // Fresh ship starts with full base armor and 0/5 upgraded bars
  assert.equal(getPlaneCurrentArmor(save, planeId), baseMax);
  assert.equal(getPlaneArmorFilledBars(save, planeId), 0);
  assert.equal(getArmorRepairCostFlys(save, planeId), 0);

  // Buying 1 bar when undamaged costs 170 Flys and fills bar 1/5 (+20 maxArmor)
  const up1 = upgradePlaneArmor(save, planeId, 'ru');
  assert.equal(up1.ok, true);
  assert.equal(up1.save.flys, save.flys - 170);
  assert.equal(getPlaneArmorFilledBars(up1.save, planeId), 1);
  assert.equal(getPlaneCurrentArmor(up1.save, planeId), baseMax + 20);
  save = up1.save;

  // Finishing a race with 22 armor left persists 22 armor into the next race/map
  save = evaluateRaceFinish(save, {
    mapId: 'canyon',
    planeId,
    gameMode: 'missions',
    placement: 2,
    finishTimeSec: 46,
    survived: true,
    reachedFinish: true,
    kills: 1,
    ringsPassed: 10,
    ammoUsed: 0,
    missilesUsed: 1,
    remainingArmor: 22,
  }).save;
  assert.equal(getPlaneCurrentArmor(save, planeId), 22);
  const barsAfterDmg = getPlaneArmorFilledBars(save, planeId);
  assert.ok(barsAfterDmg >= 0 && barsAfterDmg < MAX_ARMOR_LEVEL);
  assert.equal(getArmorRepairCostFlys(save, planeId), (MAX_ARMOR_LEVEL - barsAfterDmg) * 170);

  // Coin Farm never drains armor
  save = evaluateRaceFinish(save, {
    mapId: 'canyon',
    planeId,
    gameMode: 'free_flight',
    placement: 1,
    finishTimeSec: 60,
    survived: true,
    reachedFinish: true,
    kills: 0,
    ringsPassed: 0,
    ammoUsed: 0,
    missilesUsed: 0,
    remainingArmor: 0,
    coinFarmEarnedFlys: 100,
  }).save;
  assert.equal(getPlaneCurrentArmor(save, planeId), 22);

  // Clicking Buy Armor while damaged buys +1 bar for exactly 170 Flys until 5/5 MAX
  const flysBeforeBar = save.flys;
  const stepRes = upgradePlaneArmor(save, planeId, 'ru');
  assert.equal(stepRes.ok, true);
  assert.equal(stepRes.save.flys, flysBeforeBar - 170);
  assert.equal(getPlaneArmorFilledBars(stepRes.save, planeId), barsAfterDmg + 1);
  save = stepRes.save;

  // Getting shot down even at MAX armor level (5/5) breaks armor to 0/5; 5 clicks × 170 = 850 OR 1 click 850 on defeat restores 5/5!
  save = { ...save, flys: 2000, armorLevels: { ...save.armorLevels, [planeId]: MAX_ARMOR_LEVEL } };
  const defeat = evaluateRaceFinish(save, {
    mapId: 'alpine',
    planeId,
    gameMode: 'missions',
    placement: 6,
    finishTimeSec: 18,
    survived: false,
    reachedFinish: false,
    progressPct: 35,
    kills: 0,
    ringsPassed: 3,
    ammoUsed: 0,
    missilesUsed: 1,
    remainingArmor: 0,
  });
  assert.equal(getPlaneCurrentArmor(defeat.save, planeId), 0);
  assert.equal(getPlaneArmorFilledBars(defeat.save, planeId), 0);
  assert.equal(getArmorRepairCostFlys(defeat.save, planeId), 850);
  assert.equal(defeat.payout.canEmergencyRevive, true);

  // Path A: 5 individual bar purchases in Tuning = 5 × 170 = 850 Flys -> 5/5 FULL MAX
  let barSave = defeat.save;
  for (let b = 1; b <= 5; b++) {
    const r = upgradePlaneArmor(barSave, planeId, 'ru');
    assert.equal(r.ok, true, `Bar ${b} should succeed`);
    barSave = r.save;
    assert.equal(getPlaneArmorFilledBars(barSave, planeId), b);
  }
  assert.equal(barSave.flys, defeat.save.flys - 850);
  assert.equal(getPlaneCurrentArmor(barSave, planeId), computePlaneCombatStats(planeId, barSave).maxArmor);

  // Path B: 1-click Defeat modal Buy Armor = 850 Flys -> 5/5 FULL MAX
  const rebuy = buyFullArmorFromDefeat(defeat.save, planeId, FULL_ARMOR_COST_FLYS, 'ru');
  assert.equal(rebuy.ok, true);
  assert.equal(rebuy.save.flys, defeat.save.flys - 850);
  assert.equal(getPlaneArmorFilledBars(rebuy.save, planeId), MAX_ARMOR_LEVEL);
  assert.equal(
    getPlaneCurrentArmor(rebuy.save, planeId),
    computePlaneCombatStats(planeId, rebuy.save).maxArmor
  );
});

test('Mission target dogfight pacing keeps Spectre ace exciting, visible, and catchable ahead', () => {
  // 1. Target pulled too far ahead (400m) -> eases throttle below player speed so it stays visible & catchable
  const tooFar = computeMissionTargetPacingSpeedKmh({
    rivalT: 0.222,
    playerT: 0.2,
    courseLengthMeters: 18000,
    playerSpeedKmh: 620,
    playerTopSpeedKmh: 600,
    playerBoostSpeedKmh: 760,
    playerBoosting: false,
    wobblePhase: 1.0,
    targetSlotIndex: 0,
  });
  assert.ok(tooFar.leadMeters > 350);
  assert.ok(
    tooFar.targetSpeedKmh < 620,
    `Far target should ease throttle below player speed, got ${tooFar.targetSpeedKmh}`
  );
  assert.equal(tooFar.surging, false);

  // 2. Player overtook target without killing it (-30m) -> target surges ahead back into firing cone
  const overtaken = computeMissionTargetPacingSpeedKmh({
    rivalT: 0.198,
    playerT: 0.2,
    courseLengthMeters: 18000,
    playerSpeedKmh: 640,
    playerTopSpeedKmh: 600,
    playerBoostSpeedKmh: 760,
    playerBoosting: false,
    wobblePhase: 2.0,
    targetSlotIndex: 0,
  });
  assert.ok(
    overtaken.targetSpeedKmh > 700,
    `Overtaken target should surge ahead aggressively, got ${overtaken.targetSpeedKmh}`
  );
  assert.equal(overtaken.surging, true);

  // 3. Inside sweet spot (165m) with player boosting -> player can close in to lock missile
  const closing = computeMissionTargetPacingSpeedKmh({
    rivalT: 0.2092,
    playerT: 0.2,
    courseLengthMeters: 18000,
    playerSpeedKmh: 740,
    playerTopSpeedKmh: 600,
    playerBoostSpeedKmh: 760,
    playerBoosting: true,
    wobblePhase: 0.0,
    targetSlotIndex: 0,
  });
  assert.ok(
    closing.targetSpeedKmh < 740,
    `Boosting player should close in on target inside window, got ${closing.targetSpeedKmh}`
  );
});

test('Map 4 (Selena Rift) Lunar Meteor Shower stars and falling meteor physics', () => {
  const map4Contract = getMissionContractByMapId('glacier');
  assert.equal(map4Contract.titleRu, 'Метеоритный дождь');
  assert.equal(/ледян/i.test(map4Contract.titleRu + map4Contract.briefRu), false);

  const base = {
    survived: true,
    reachedFinish: true,
    finishTimeSec: 55,
    kills: 0,
    stuntsPassed: 2,
    nearMisses: 1,
    obstacleHits: 0,
    finalArmorPct: 80,
    cargoDelivered: false,
    generatorsDestroyed: 0,
    coresCollected: 0,
    reactorRemainingSec: 0,
    bossDefeated: false,
    bossDamageDealt: 0,
    laserGatesCleared: 0,
    placement: 2,
  };

  assert.equal(evaluateMissionContractStars('glacier', { ...base, kills: 0, obstacleHits: 0, placement: 1 }).stars, 0);
  assert.equal(evaluateMissionContractStars('glacier', { ...base, kills: 1, obstacleHits: 4, placement: 4 }).stars, 1);
  assert.equal(evaluateMissionContractStars('glacier', { ...base, kills: 1, obstacleHits: 2, placement: 3 }).stars, 2);
  assert.equal(evaluateMissionContractStars('glacier', { ...base, kills: 3, obstacleHits: 1, placement: 2 }).stars, 2);
  assert.equal(evaluateMissionContractStars('glacier', { ...base, kills: 3, obstacleHits: 3, placement: 1 }).stars, 3);

  // Pure falling meteor physics (volumetric deep-field storm):
  // 1. Dynamic spawn enters FAR down the horizon (1050–1650u) high in the distant upper sky with smooth fade-in!
  const basis = {
    playerPos: { x: 0, y: 100, z: 0 },
    prevPlayerPos: { x: 0, y: 100, z: 10 },
    forward: { x: 0, y: 0, z: -1 },
    right: { x: 1, y: 0, z: 0 },
    up: { x: 0, y: 1, z: 0 },
    playerSpeedUnitsPerSec: 200,
  };
  const m = spawnFallingMeteorState(0, 42, true, basis, 0);
  const ahead0 = -(m.z - basis.playerPos.z);
  const height0 = m.y - basis.playerPos.y;
  assert.ok(ahead0 >= 1000 && ahead0 <= 1700, `Dynamic meteor must spawn deep down the horizon (1050–1650u), got ${ahead0}`);
  assert.ok(
    height0 >= (ahead0 + 30) * 0.50,
    `Meteor must enter high in the distant upper sky, got height=${height0} at ahead=${ahead0}`
  );
  assert.equal(m.fadeAge, 0, 'Dynamic horizon spawn must start at fadeAge=0 for smooth entry');
  assert.ok(m.vy < -65, 'Meteor must plunge decisively downward across the sky');

  const yBefore = m.y;
  const step1 = stepFallingMeteorSim(m, 0.05, basis, 43, 4.6, false);
  assert.equal(step1.collided, false);
  assert.equal(step1.recycled, false);
  assert.ok(m.y < yBefore, 'Meteor Y position must decrease as it falls');
  assert.ok(m.fadeAge > 0 && m.fadeAge < 1, `fadeAge should ramp smoothly toward 1, got ${m.fadeAge}`);

  // 2. NEVER disappears mid-screen: at ahead=300 and y=-84 (old premature recycle), MUST keep falling!
  m.x = 0;
  m.y = basis.playerPos.y - 84;
  m.z = basis.playerPos.z - 300;
  const midScreenStep = stepFallingMeteorSim(m, 0.02, basis, 44, 4.6, false);
  assert.equal(
    midScreenStep.recycled,
    false,
    'Meteor at ahead=300, y=-84 is still in the middle of the screen and MUST NOT vanish'
  );

  // Once completely below the bottom viewport edge (ahead=150, y=-320), it recycles cleanly far downrange high above!
  m.x = 0;
  m.y = basis.playerPos.y - 320;
  m.z = basis.playerPos.z - 150;
  const belowBottomStep = stepFallingMeteorSim(m, 0.02, basis, 45, 4.6, false);
  assert.equal(belowBottomStep.recycled, true);
  const aheadRespawn = -(m.z - basis.playerPos.z);
  assert.ok(aheadRespawn >= 1000 && aheadRespawn <= 1700, `Recycled meteor must spawn far ahead, got ${aheadRespawn}`);
  assert.ok(m.y - basis.playerPos.y >= (aheadRespawn + 30) * 0.50);
  assert.equal(m.fadeAge, 0, 'Recycled meteor must reset fadeAge to 0');

  // 3. Continuous swept 3D segment-sphere collision catches high-speed head-on pass-through (zero tunneling!)
  m.x = 0;
  m.y = 100;
  m.z = -10;
  m.vx = 0;
  m.vy = 0;
  m.vz = 120; // moving +6 units toward player over 0.05s
  m.radius = 6.5;
  m.hitCooldown = 0;
  const sweptBasis = {
    ...basis,
    prevPlayerPos: { x: 0, y: 100, z: 12 }, // player was at z=+12
    playerPos: { x: 0, y: 100, z: -26 }, // player flew straight through z=-10 to z=-26 (22u past end point!)
  };
  const sweptHit = stepFallingMeteorSim(m, 0.05, sweptBasis, 46, 4.6, false);
  assert.equal(sweptHit.collided, true, 'Swept collision must catch high-speed pass-through with zero tunneling');
  assert.equal(sweptHit.recycled, true);
  const aheadAfterHit = -(m.z - basis.playerPos.z);
  assert.ok(aheadAfterHit >= 1000, `Collided meteor must recycle deep downrange, got ${aheadAfterHit}`);
  assert.ok(m.y > basis.playerPos.y + 400, 'Collided meteor must recycle high in the distant upper sky');

  // 4. Balanced maneuverability: player approaches meteors (NOT meteors lunging into the camera),
  // initial hazards stay well ahead (>= 460u), compact dodgeable radius, and ambient bolides stay distant!
  const hazardInitNear = spawnFallingMeteorState(1, 55, true, basis, 1.0);
  const aheadInitNear = -(hazardInitNear.z - basis.playerPos.z);
  assert.ok(aheadInitNear >= 459, `Nearest initial hazard must start >= 460u ahead, got ${aheadInitNear}`);
  assert.ok(hazardInitNear.vz <= 0, `Hazard must NOT lunge head-on toward camera (expected vz <= 0, got ${hazardInitNear.vz})`);
  assert.ok(hazardInitNear.radius <= 9.0, `Hazard radius must stay compact & dodgeable, got ${hazardInitNear.radius}`);

  const amb = spawnFallingMeteorState(0, 77, false, basis, 1.0);
  const ambAhead = -(amb.z - basis.playerPos.z);
  assert.ok(ambAhead >= 919, `Nearest ambient bolide must stay >= 920u away, got ${ambAhead}`);
  amb.x = -350;
  amb.y = basis.playerPos.y + 40;
  amb.z = basis.playerPos.z - 500; // inside 540u cutoff
  const ambStep = stepFallingMeteorSim(amb, 0.02, basis, 78, 4.6, false);
  assert.equal(ambStep.recycled, true, 'Ambient distant bolide must recycle before crowding close-up (< 540u)');
});

test('Missions 3–10 are eased by 20% while Missions 1–2 and Coin Farm stay unchanged', async () => {
  const { getMissionDifficultyEase } = await import('./missionModes');
  for (const idx of [1, 2]) {
    const ease = getMissionDifficultyEase('missions', idx);
    assert.equal(ease.isEased, false);
    assert.equal(ease.damageMul, 1);
    assert.equal(ease.fireIntervalMul, 1);
    assert.equal(ease.laserGateRadiusMul, 1);
  }
  for (const idx of [3, 4, 5, 6, 7, 8, 9, 10]) {
    const ease = getMissionDifficultyEase('missions', idx);
    assert.equal(ease.isEased, true);
    assert.equal(ease.damageMul, 0.8);
    assert.equal(ease.fireIntervalMul, 1.25);
    assert.equal(ease.laserGateRadiusMul, 1.2);
    const farmEase = getMissionDifficultyEase('free_flight', idx);
    assert.equal(farmEase.isEased, false);
    assert.equal(farmEase.damageMul, 1);
  }
});
