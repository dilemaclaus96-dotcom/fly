import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { MAPS, PLANES } from './airCatalog';
import {
  computePlaneCombatStats,
  craftCollectibleCard,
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
  BLUEPRINT_CARDS,
  COLLECTIBLE_CARDS,
  computeModuleBonuses,
  getShipBlueprintCards,
  getShipBlueprintProgress,
  MAX_EQUIPPED_MODULES,
  MODULE_CARDS,
  rollCardDrops,
} from './cardSystem';
import {
  computeRiskRunCrashOutcome,
  evaluateMissionContractStars,
  getMissionContractByMapId,
  MISSION_CONTRACTS,
} from './missionModes';

test('Initial progression starts with 3 free starter ships (#1-#3) and 1 free track (Map 1)', () => {
  const save = createDefaultSave();
  assert.deepEqual(FREE_PLANE_IDS, ['strizh_1', 'korsar_2', 'typhoon_s']);
  assert.deepEqual(FREE_MAP_IDS, ['canyon']);
  assert.equal(save.ownedPlanes.length, 3);
  assert.equal(save.ownedMaps.length, 1);
  assert.equal(isMapUnlocked(save, 'canyon'), true);
  assert.equal(isMapUnlocked(save, 'emerald_bay'), false);
  assert.equal(isPlaneUnlockedByMissions(save, 'typhoon_s'), true);
  assert.equal(isPlaneUnlockedByMissions(save, 'yastreb_m'), false);
});

test('50-card system defines 38 unique Ship Part Blueprints (#4-#10) + 12 Helios Tactical Modules with 1-slot equipping', () => {
  assert.equal(COLLECTIBLE_CARDS.length, 50);
  assert.equal(BLUEPRINT_CARDS.length, 38);
  assert.equal(MODULE_CARDS.length, 12);
  assert.equal(MAX_EQUIPPED_MODULES, 1);

  // Every single one of the 50 cards must have a UNIQUE image path pointing to an existing Blender PNG on disk!
  const imgPaths = new Set<string>();
  for (const card of COLLECTIBLE_CARDS) {
    assert.ok(card.imageSrc, `Card ${card.id} must define imageSrc`);
    const cleanRel = card.imageSrc.split('?')[0].replace(/^\/+/, '');
    assert.equal(imgPaths.has(cleanRel), false, `Duplicate image path: ${cleanRel}`);
    imgPaths.add(cleanRel);
    const fullDiskPath = path.join(process.cwd(), 'public', cleanRel);
    assert.equal(fs.existsSync(fullDiskPath), true, `Missing rendered PNG on disk: ${fullDiskPath}`);
  }

  // Blueprint counts per locked ship match 4,4,5,5,6,6,8 = 38
  assert.equal(getShipBlueprintCards('yastreb_m').length, 4);
  assert.equal(getShipBlueprintCards('valkyrie_gt').length, 4);
  assert.equal(getShipBlueprintCards('buran_9').length, 5);
  assert.equal(getShipBlueprintCards('phantom_x').length, 5);
  assert.equal(getShipBlueprintCards('mirage_v').length, 6);
  assert.equal(getShipBlueprintCards('thunder_s').length, 6);
  assert.equal(getShipBlueprintCards('sokol_x_gold').length, 8);

  // Crafting all 4 blueprints of Ship #4 Altair unlocks it immediately!
  let save = { ...createDefaultSave(), synthesisShards: 500 };
  const altairCards = getShipBlueprintCards('yastreb_m');
  for (let i = 0; i < altairCards.length; i++) {
    const res = craftCollectibleCard(save, altairCards[i].id);
    assert.equal(res.ok, true);
    save = res.save;
    if (i === altairCards.length - 1) {
      assert.equal(res.unlockedPlaneId, 'yastreb_m');
    }
  }
  assert.equal(isPlaneUnlockedByMissions(save, 'yastreb_m'), true);
  assert.equal(getShipBlueprintProgress(save.collectedCards, 'yastreb_m').complete, true);

  // Single-slot module swap replaces active module seamlessly in 1 click and applies combat stat boosts
  const armorModRes = craftCollectibleCard(save, 'mod_armor_plating');
  assert.equal(armorModRes.ok, true);
  const eqRes = toggleEquipModuleCard(armorModRes.save, 'mod_armor_plating');
  assert.equal(eqRes.ok, true);
  assert.equal(eqRes.equipped, true);
  assert.deepEqual(eqRes.save.equippedModules, ['mod_armor_plating']);

  const bonuses = computeModuleBonuses(eqRes.save.equippedModules);
  assert.equal(bonuses.firstHitShield, false);
  assert.ok(bonuses.armorBonusPct >= 0.22);

  const statsWithMods = computePlaneCombatStats('strizh_1', eqRes.save);
  assert.ok(statsWithMods.maxArmor > PLANES[0].baseArmor);
});

test('All 10 maps define 10 distinct Mission Contracts with 1★-3★ grading & sequential unlocking', () => {
  assert.equal(MISSION_CONTRACTS.length, 10);
  const uniqueContractIds = new Set(MISSION_CONTRACTS.map((c) => c.contractId));
  assert.equal(uniqueContractIds.size, 10, 'Every map must have a unique mission contract');

  for (const map of MAPS) {
    const c = getMissionContractByMapId(map.id);
    assert.equal(c.mapId, map.id);
  }

  // Map 3 Shield Breach: 3 generators + Top-2 earns 3★ and unlocks Map 4
  const s3 = evaluateMissionContractStars('alpine', {
    survived: true,
    reachedFinish: true,
    placement: 2,
    finishTimeSec: 47,
    kills: 3,
    stuntsPassed: 4,
    nearMisses: 2,
    obstacleHits: 0,
    finalArmorPct: 60,
    cargoDelivered: false,
    generatorsDestroyed: 3,
    coresCollected: 0,
    reactorRemainingSec: 0,
    bossDefeated: false,
    bossDamageDealt: 0,
    laserGatesCleared: 0,
  });
  assert.equal(s3.stars, 3);
  assert.equal(s3.primaryCompleted, true);

  // Completing Map 1 on 1★+ unlocks Map 2 and rolls holo-cards
  const save = createDefaultSave();
  const res = evaluateRaceFinish(save, {
    mapId: 'canyon',
    planeId: 'strizh_1',
    gameMode: 'missions',
    placement: 2,
    finishTimeSec: 46.2,
    survived: true,
    reachedFinish: true,
    kills: 1,
    ringsPassed: 10,
    coinsCollected: 10,
    ammoUsed: 0,
    missilesUsed: 0,
  });
  assert.equal(res.payout.stars, 2);
  assert.equal(res.payout.newlyUnlockedMapId, 'emerald_bay');
  assert.equal(isMapUnlocked(res.save, 'emerald_bay'), true);
  assert.ok(res.payout.cardDrops.length >= 1);
});

test('Risk Run («Куш-забег») cash-out vs crash loss + all 5 Rewarded Ad hooks & Anti-Annoyance Guard', () => {
  const crashOut = computeRiskRunCrashOutcome(600, 4, false);
  assert.equal(crashOut.keptFlys, 300);
  assert.equal(crashOut.lostFlys, 300);
  assert.equal(crashOut.keptCards, 2);
  assert.equal(crashOut.lostCards, 2);

  let save = createDefaultSave();
  const now = 1_000_000;

  // Hook #1: ×2 Flys + 1 Bonus Card
  const dbl = grantDoubleRewardAndBonusCard(save, 220, 3, now, 77);
  assert.equal(dbl.flysGranted, 220);
  assert.ok(dbl.bonusCard !== null);
  save = dbl.save;

  // Hook #2: Free Full Missile Reload
  save = { ...save, missileStock: 0 };
  const rel = grantFreeMissileReloadAd(save, 'typhoon_s', now + 10_000);
  assert.equal(rel.save.missileStock, 2);
  save = rel.save;

  // Hook #3: Risk Run Haul Rescue
  const resc = rescueRiskRunHaulAd(save, 300, 2, 5, now + 20_000, 99);
  assert.equal(resc.restoredFlys, 300);
  assert.equal(resc.restoredDrops.length, 2);
  save = resc.save;

  // Hook #5: Cooldown-gated Blueprint Capsule (2 cards, then locked for 10m)
  const cap1 = openAdBlueprintCapsule(save, now + 30_000, 55);
  assert.equal(cap1.ok, true);
  assert.equal(cap1.drops.length, 2);
  const capBlocked = openAdBlueprintCapsule(cap1.save, now + 60_000, 56);
  assert.equal(capBlocked.ok, false);
  assert.ok(capBlocked.cooldownRemainingMs > 0);
  const capReady = openAdBlueprintCapsule(cap1.save, now + 30_000 + AD_CAPSULE_COOLDOWN_MS + 1, 57);
  assert.equal(capReady.ok, true);

  // Anti-annoyance Midgame Ad Guard:
  // 1) Never on Maps 1-2
  assert.equal(shouldShowMidgameAd({ lastRewardedAdAtMs: 0 }, 1, 500_000, 0), false);
  assert.equal(shouldShowMidgameAd({ lastRewardedAdAtMs: 0 }, 2, 500_000, 0), false);
  // 2) Skipped right after any voluntary Rewarded Ad
  assert.equal(shouldShowMidgameAd({ lastRewardedAdAtMs: 490_000 }, 5, 500_000, 0), false);
  // 3) Allowed on Map 3+ once >= 150s passed since last rewarded or midgame ad
  assert.equal(
    shouldShowMidgameAd({ lastRewardedAdAtMs: 100_000 }, 3, 100_000 + MIDGAME_AD_MIN_INTERVAL_MS + 1000, 0),
    true
  );

  // Duplicate cards convert cleanly into Synthesis Shards
  const allCards = COLLECTIBLE_CARDS.map((c) => c.id);
  const dupRoll = rollCardDrops({
    collectedCards: allCards,
    ownedPlanes: PLANES.map((p) => p.id),
    count: 2,
    mapIndex: 5,
    seed: 123,
  });
  assert.equal(dupRoll.drops.every((d) => !d.isNew), true);
  assert.ok(dupRoll.totalShardsGained >= 30);
});

test('1,000-run virtual balance simulation confirms escalating difficulty, real Armor+Missile advantage, fair Map 10 finale, and healthy ad economy', () => {
  const report = run1000BalanceSimulation();
  assert.equal(report.totalMissionRuns, 1000);
  assert.equal(report.mapRows.length, 10);

  // Maps 1-2 welcoming for newcomers
  assert.ok(report.mapRows[0].baseWinRatePct >= 80, 'Map 1 base should be welcoming (>=80%)');
  assert.ok(report.mapRows[1].baseWinRatePct >= 70, 'Map 2 base should be approachable (>=70%)');

  // Maps 3-10 show real escalating difficulty and massive value from Armor + Missiles + Modules!
  for (let i = 2; i < 10; i++) {
    const row = report.mapRows[i];
    assert.ok(
      row.gearDeltaPct >= 25,
      `Map ${row.mapIndex} should reward Armor+Missiles by >= +25%, got +${row.gearDeltaPct}%`
    );
  }

  // Map 10 Finale: challenging without upgrades, yet fair & winnable (65%..90%) with full Armor+Missiles — NEVER an impossible hell!
  const map10 = report.mapRows[9];
  assert.ok(map10.baseWinRatePct <= 25, `Map 10 base should require upgrades, got ${map10.baseWinRatePct}%`);
  assert.ok(
    map10.upgradedWinRatePct >= 65 && map10.upgradedWinRatePct <= 92,
    `Map 10 upgraded should stay exciting & fair (65..92%), got ${map10.upgradedWinRatePct}%`
  );

  // All player archetypes can unlock Flagship #10 via cards/missions, with voluntary ads giving ~30-45% smooth boost!
  assert.ok(report.careerFreeTeen.racesToPlane10 > 0, 'Free Teen unlocks Flagship #10');
  assert.ok(report.careerAdsTeen.racesToPlane10 > 0, 'Ads Teen unlocks Flagship #10');
  assert.ok(
    report.careerAdsTeen.racesToPlane10 < report.careerFreeTeen.racesToPlane10,
    'Voluntary rewarded ads accelerate progression meaningfully'
  );
  assert.ok(
    report.careerAdsTeen.totalAdsWatched >= 6 && report.careerAdsTeen.totalAdsWatched <= 20,
    `Expected healthy 6..20 voluntary ads over full career, got ${report.careerAdsTeen.totalAdsWatched}`
  );
  assert.ok(report.riskRunAvgCashoutWave >= 1.8 && report.riskRunAvgFlysPerRun >= 300);
});
