import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { MAPS } from './airCatalog';
import { getEngineStrings } from './airI18n';
import { CargoHeistScene } from './cargoHeistScene';
import { createHazardAsteroidGeo } from './worldBuilder';
import {
  createDefaultSave,
  decryptAlienCard,
  equipAtlasCosmetic,
  evaluateRaceFinish,
  isMapUnlocked,
  recordAlienScan,
} from './airEconomy';
import {
  ALIEN_CREATURES,
  ATLAS_MILESTONES,
  getAlienById,
  getAlienPortraitDataUri,
} from './alienAtlas';
import {
  CARGO_MISSIONS,
  CARGO_TYPES,
  CHAPTER_META,
  getCargoMissionByMapId,
  RIVAL_ROLES,
} from './cargoCatalog';
import {
  applyCargoImpactDamage,
  computeCargoFlightModifiers,
  createInitialCargoHeistState,
  evaluateCargoDelivery,
  LASER_LOCK_TELEGRAPH_SEC,
  stepCargoHeist,
  triggerDecoyFlare,
  triggerEnergyShield,
} from './cargoHeistLogic';

test('Cargo Catalog: 30 unique missions map 1-to-1 onto all 30 tracks across Chapters 1-3', () => {
  assert.equal(CARGO_MISSIONS.length, 30);
  assert.equal(MAPS.length, 30);
  assert.deepEqual(Object.keys(CHAPTER_META).sort(), ['1', '2', '3']);

  const mapIds = new Set(MAPS.map((m) => m.id));
  const missionIds = new Set(CARGO_MISSIONS.map((m) => m.mapId));
  assert.equal(missionIds.size, 30);

  for (const map of MAPS) {
    assert.ok(missionIds.has(map.id), `Missing cargo mission for ${map.id}`);
    const mission = getCargoMissionByMapId(map.id);
    assert.equal(mission.index, map.index);
    assert.equal(mission.chapter, map.chapter);
    assert.ok(CARGO_TYPES[mission.cargoType], `Invalid cargo type on ${map.id}`);
    assert.ok(mission.rivalRoles.length >= 2, `Expected >=2 rival roles on ${map.id}`);
    for (const role of mission.rivalRoles) {
      assert.ok(RIVAL_ROLES[role], `Invalid rival role ${role}`);
    }
    assert.ok(getAlienById(mission.creatureId), `Missing linked alien ${mission.creatureId}`);
    assert.ok(mapIds.has(mission.mapId));
  }

  // Signature Showcase Mission 5: Pelageya Ocean World
  const m5 = CARGO_MISSIONS[4];
  assert.equal(m5.index, 5);
  assert.match(m5.titleRu, /Пелагея/i);
  assert.ok(m5.mineCount >= 6);
  assert.ok(m5.laserTowerCount >= 2);
  assert.ok(m5.hazards.includes('mines'));
  assert.ok(m5.hazards.includes('laser_towers'));
  assert.equal(m5.secretObjType, 'scan_alien');
});

test('Galactic Atlas: 50 unique holographic alien creatures with portraits, transparent decryption & cosmetic milestones', () => {
  assert.equal(ALIEN_CREATURES.length, 50);

  const ids = new Set<string>();
  const numbers = new Set<number>();
  const rarityCounts: Record<string, number> = {
    common: 0,
    rare: 0,
    epic: 0,
    legendary: 0,
  };

  for (const c of ALIEN_CREATURES) {
    assert.ok(!ids.has(c.id), `Duplicate creature id ${c.id}`);
    assert.ok(!numbers.has(c.number), `Duplicate creature number ${c.number}`);
    ids.add(c.id);
    numbers.add(c.number);
    rarityCounts[c.rarity] = (rarityCounts[c.rarity] ?? 0) + 1;
    assert.ok(c.decryptCredits > 0);
    const svg = getAlienPortraitDataUri(c);
    assert.ok(svg.startsWith('data:image/svg+xml'));
    assert.ok(svg.length > 200);
  }

  assert.equal(ids.size, 50);
  assert.equal(numbers.size, 50);
  assert.ok(rarityCounts.common > 0);
  assert.ok(rarityCounts.rare > 0);
  assert.ok(rarityCounts.epic > 0);
  assert.ok(rarityCounts.legendary > 0);

  // Transparent direct decryption with Galactic Credits (no random lootbox)
  let save = createDefaultSave();
  save.flys = 1200;
  const target = ALIEN_CREATURES[4]; // Pelageya creature
  assert.ok(!(save.unlockedAliens ?? []).includes(target.id));

  const decrypted = decryptAlienCard(save, target.id, 'ru');
  assert.equal(decrypted.ok, true);
  assert.equal(decrypted.save.flys, 1200 - target.decryptCredits);
  assert.ok((decrypted.save.unlockedAliens ?? []).includes(target.id));

  // Duplicate decrypt rejected
  const dup = decryptAlienCard(decrypted.save, target.id, 'ru');
  assert.equal(dup.ok, false);

  // Insufficient funds rejected
  save = createDefaultSave();
  save.flys = 10;
  const broke = decryptAlienCard(save, ALIEN_CREATURES[49].id, 'ru');
  assert.equal(broke.ok, false);

  // Bio-scan unlocks & marks scanned cleanly
  const scanned = recordAlienScan(save, target.id);
  assert.equal(scanned.newlyUnlocked, true);
  assert.ok((scanned.save.unlockedAliens ?? []).includes(target.id));
  assert.ok((scanned.save.scannedAliens ?? []).includes(target.id));

  // Cosmetic milestone equip gated purely by collection progress
  assert.ok(ATLAS_MILESTONES.length >= 5);
  const firstMs = ATLAS_MILESTONES[0];
  const lockedEquip = equipAtlasCosmetic(save, firstMs.id, firstMs.kind);
  assert.equal(lockedEquip.ok, false);

  const richCollection = {
    ...save,
    unlockedAliens: ALIEN_CREATURES.map((c) => c.id),
  };
  const okEquip = equipAtlasCosmetic(richCollection, firstMs.id, firstMs.kind);
  assert.equal(okEquip.ok, true);
  assert.ok(
    okEquip.save.equippedLivery === firstMs.id ||
      okEquip.save.equippedTrail === firstMs.id ||
      okEquip.save.equippedEmblem === firstMs.id
  );
});

test('Cargo Heist Loop: Find -> Grab -> Hunt -> Stolen -> Recapture -> Deliver + Shield, Decoy, Laser & Bio-Scan', () => {
  const mission = CARGO_MISSIONS[4]; // Pelageya: Bio-Capsule + Mines + Lasers
  let state = createInitialCargoHeistState(mission);
  assert.equal(state.phase, 'find');
  assert.equal(state.holder, 'world');
  assert.equal(computeCargoFlightModifiers(state, mission).speedMultiplier, 1);

  // Flying straight through without a trick does NOT capture levitating cargo and emits trickRequiredCue
  const noTrickRes = stepCargoHeist(state, mission, {
    dt: 0.2,
    elapsedSec: 0.1,
    playerT: mission.cargoSpawnT,
    distToCargo: 22,
    closestStealerDist: 100,
    closestStealerId: null,
    inLaserTowerCone: false,
    evadingLaser: false,
    distToAlienNode: 300,
    hitCargoCarrier: false,
    rivalGrabbedWorldId: null,
    trickActive: false,
  });
  assert.equal(noTrickRes.state.holder, 'world');
  assert.equal(noTrickRes.events.trickRequiredCue, true);

  // Approach cargo and execute a stunt trick (barrel roll / sharp bank) to snatch it cleanly
  for (let i = 0; i < 6; i++) {
    const res = stepCargoHeist(state, mission, {
      dt: 0.12,
      elapsedSec: i * 0.12,
      playerT: mission.cargoSpawnT,
      distToCargo: 25,
      closestStealerDist: 100,
      closestStealerId: null,
      inLaserTowerCone: false,
      evadingLaser: false,
      distToAlienNode: 300,
      hitCargoCarrier: false,
      rivalGrabbedWorldId: null,
      trickActive: true,
    });
    state = res.state;
  }
  assert.equal(state.holder, 'player');
  assert.equal(state.phase, 'hunt');

  // Carrying Bio-Capsule reduces speed slightly and amplifies fragility
  const mods = computeCargoFlightModifiers(state, mission);
  assert.ok(mods.speedMultiplier < 1 && mods.speedMultiplier > 0.8);
  const hitNoShield = applyCargoImpactDamage(state, mission, 10);
  assert.equal(hitNoShield.shielded, false);
  assert.ok(hitNoShield.integrityLost > 10, 'Bio-capsule should take amplified impact damage');

  // Energy Shield [G] blocks cargo impact damage 100%
  const shielded = triggerEnergyShield(state);
  assert.equal(shielded.activated, true);
  const hitWithShield = applyCargoImpactDamage(shielded.next, mission, 15);
  assert.equal(hitWithShield.shielded, true);
  assert.equal(hitWithShield.integrityLost, 0);

  // Laser Tower Lock-On telegraph builds up over frames and Decoy Flare [C] clears it cleanly
  let lockState = state;
  for (let i = 0; i < 6; i++) {
    const lockStep = stepCargoHeist(lockState, mission, {
      dt: Math.min(0.18, LASER_LOCK_TELEGRAPH_SEC * 0.12),
      elapsedSec: 12 + i * 0.18,
      playerT: 0.52,
      distToCargo: 10,
      closestStealerDist: 80,
      closestStealerId: null,
      inLaserTowerCone: true,
      evadingLaser: false,
      distToAlienNode: 200,
      hitCargoCarrier: false,
      rivalGrabbedWorldId: null,
    });
    lockState = lockStep.state;
  }
  assert.ok(lockState.laserLockProgress > 0.5);

  const decoyed = triggerDecoyFlare(lockState);
  assert.equal(decoyed.activated, true);
  assert.equal(decoyed.next.laserLockProgress, 0);

  // Rival steals cargo when closing tightly without shield/decoy
  let contested = state;
  let stolenFlag = false;
  for (let i = 0; i < 35; i++) {
    const step = stepCargoHeist(contested, mission, {
      dt: 0.15,
      elapsedSec: 15 + i * 0.15,
      playerT: 0.6,
      distToCargo: 10,
      closestStealerDist: 12,
      closestStealerId: 2,
      inLaserTowerCone: false,
      evadingLaser: false,
      distToAlienNode: 300,
      hitCargoCarrier: false,
      rivalGrabbedWorldId: null,
    });
    contested = step.state;
    if (step.events.stolenByRival) {
      stolenFlag = true;
      break;
    }
  }
  assert.equal(stolenFlag, true);
  assert.equal(contested.phase, 'stolen');
  assert.equal(contested.holder, 'rival');

  // Hitting the rival cargo carrier recaptures cargo immediately!
  const recap = stepCargoHeist(contested, mission, {
    dt: 0.1,
    elapsedSec: 22,
    playerT: 0.85,
    distToCargo: 45,
    closestStealerDist: 45,
    closestStealerId: 2,
    inLaserTowerCone: false,
    evadingLaser: false,
    distToAlienNode: 30,
    hitCargoCarrier: true,
    rivalGrabbedWorldId: null,
  });
  assert.equal(recap.events.recapturedByPlayer, true);
  assert.equal(recap.state.holder, 'player');
  assert.equal(recap.state.phase, 'deliver');

  // Alien bio-signal scan completes when flying close
  let scanState = recap.state;
  let scannedEvt = false;
  for (let i = 0; i < 15; i++) {
    const s = stepCargoHeist(scanState, mission, {
      dt: 0.12,
      elapsedSec: 24 + i * 0.12,
      playerT: 0.87,
      distToCargo: 10,
      closestStealerDist: 100,
      closestStealerId: null,
      inLaserTowerCone: false,
      evadingLaser: false,
      distToAlienNode: 40,
      hitCargoCarrier: false,
      rivalGrabbedWorldId: null,
    });
    scanState = s.state;
    if (s.events.alienJustScanned) scannedEvt = true;
  }
  assert.equal(scannedEvt, true);
  assert.equal(scanState.alienScanned, true);
});

test('Medals & Progression: Bronze unlocks next map, Gold requires integrity + top rival placement + secret objective', () => {
  const mission = CARGO_MISSIONS[2]; // Map 3 (last initially unlocked map; Map 4 starts locked)
  const save = createDefaultSave();
  assert.equal(isMapUnlocked(save, MAPS[3].id), false);

  // Bronze delivery (5th place, 55% integrity, cargo delivered) unlocks Map 4!
  const bronzeEval = evaluateCargoDelivery({
    mission,
    survived: true,
    reachedFinish: true,
    cargoDelivered: true,
    cargoIntegrity: 55,
    finishTimeSec: 75,
    placement: 5,
    kills: 0,
    stealsSuffered: 1,
    alienScanned: false,
  });
  assert.equal(bronzeEval.medal, 'bronze');
  assert.ok(bronzeEval.totalCargoBonus > 0);

  const raceRes = evaluateRaceFinish(save, {
    mapId: mission.mapId,
    planeId: save.selectedPlaneId,
    placement: 5,
    finishTimeSec: 75,
    survived: true,
    reachedFinish: true,
    kills: 0,
    ringsPassed: 2,
    coinsCollected: 2,
    ammoUsed: 0,
    missilesUsed: 0,
    cargoDelivered: true,
    cargoIntegrity: 55,
    stealsSuffered: 1,
    alienScannedId: mission.creatureId,
  });
  assert.equal(raceRes.payout.cargoMedal, 'bronze');
  assert.equal(raceRes.payout.newlyUnlockedMapId, MAPS[3].id);
  assert.equal(isMapUnlocked(raceRes.save, MAPS[3].id), true);
  assert.equal(raceRes.save.mapMedals?.[mission.mapId], 'bronze');
  assert.ok((raceRes.save.unlockedAliens ?? []).includes(mission.creatureId));

  // Gold delivery (1st place, 95% integrity, secret objective met) upgrades medal to gold
  const goldEval = evaluateCargoDelivery({
    mission,
    survived: true,
    reachedFinish: true,
    cargoDelivered: true,
    cargoIntegrity: 95,
    finishTimeSec: 42,
    placement: 1,
    kills: 2,
    stealsSuffered: 0,
    alienScanned: true,
  });
  assert.equal(goldEval.medal, 'gold');
  assert.equal(goldEval.secretObjectiveCompleted, true);
  assert.ok(goldEval.totalCargoBonus > bronzeEval.totalCargoBonus);
});

test('Defense turrets are balanced (1..4), detect upcoming hints, lock forward missiles, and silence laser cones when destroyed', () => {
  for (const m of CARGO_MISSIONS) {
    assert.ok(
      m.laserTowerCount >= 1 && m.laserTowerCount <= 4,
      `Mission ${m.mapId} laserTowerCount=${m.laserTowerCount} should be 1..4`
    );
  }

  const map = MAPS[0];
  const mission = CARGO_MISSIONS[0];
  const spline = new THREE.CatmullRomCurve3(
    map.waypoints.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    false,
    'catmullrom',
    0.45
  );

  const scene = new CargoHeistScene();
  scene.rebuildForMission(mission, spline);

  const liveBefore = scene.getLiveTurrets();
  assert.equal(liveBefore.length, mission.laserTowerCount);
  const turret = liveBefore[0];

  // Approaching turret surfaces upcoming hint
  const upcoming = scene.findUpcomingTurret(turret.t - 0.04);
  assert.equal(upcoming?.id, turret.id);

  // Forward missile lock-on finds turret in front of player
  const playerPos = turret.emitterPos.clone().add(new THREE.Vector3(0, 0, 120));
  const playerFwd = new THREE.Vector3(0, 0, -1);
  const lock = scene.findBestForwardTurret(playerPos, playerFwd);
  assert.equal(lock.turret?.id, turret.id);
  assert.ok(lock.distM > 80 && lock.distM < 160);

  // Inside laser cone while alive
  assert.equal(scene.isInLaserTowerCone(playerPos, turret.t - 0.02), true);

  // Destroying turret hides it, removes it from live list, and immediately silences its cone
  const hitPos = scene.destroyTurret(turret.id);
  assert.ok(hitPos);
  assert.equal(scene.getLiveTurrets().length, 0);
  assert.equal(scene.findUpcomingTurret(turret.t - 0.04), null);
  assert.equal(scene.isInLaserTowerCone(playerPos, turret.t - 0.02), false);

  // Resetting run restores live turret
  scene.resetRun();
  assert.equal(scene.getLiveTurrets().length, mission.laserTowerCount);
  scene.dispose();
});

test('Realistic cratered asteroid geometry has vertex shading and irregular rocky relief', () => {
  const geo = createHazardAsteroidGeo(42, 8);
  const pos = geo.getAttribute('position');
  const col = geo.getAttribute('color');
  const norm = geo.getAttribute('normal');
  assert.ok(pos && pos.count > 200);
  assert.ok(col && col.count === pos.count, 'Asteroid geometry should carry per-vertex crevice shading');
  assert.ok(norm && norm.count === pos.count);

  let minR = Infinity;
  let maxR = 0;
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getY(i), pos.getZ(i));
    if (r < minR) minR = r;
    if (r > maxR) maxR = r;
  }
  assert.ok(maxR - minR > 2.2, `Expected pronounced cratered/triaxial relief, got range ${minR.toFixed(2)}..${maxR.toFixed(2)}`);
  geo.dispose();
});

test('Space world removes wireframes, wingtip trails, and coin pickups while keeping localized turret hints', () => {
  const worldSrc = fs.readFileSync('src/game/worldBuilder.ts', 'utf8');
  const cargoSceneSrc = fs.readFileSync('src/game/cargoHeistScene.ts', 'utf8');
  const engineSrc = fs.readFileSync('src/game/airRaceEngine.ts', 'utf8');

  assert.equal(worldSrc.includes('wireframe: true'), false, 'worldBuilder.ts must not contain wireframe meshes');
  assert.equal(cargoSceneSrc.includes('wireframe: true'), false, 'cargoHeistScene.ts must not contain wireframe meshes');
  assert.equal(worldSrc.includes("kind: 'coin'"), false, 'worldBuilder.ts must not spawn collectible coins/crystals');
  assert.equal(engineSrc.includes('this.createTrailRibbon('), false, 'airRaceEngine.ts must not spawn wingtip trails');

  const ru = getEngineStrings('ru');
  const en = getEngineStrings('en');
  assert.ok(ru.hintDestroyTurret.toLowerCase().includes('турель'));
  assert.ok(en.hintDestroyTurret.toLowerCase().includes('turret'));
  assert.equal(ru.countdownIntro.includes('МОНЕТЫ'), false);
  assert.equal(en.countdownIntro.includes('COINS'), false);
});

test('Orbital Cargo Docking Port keeps cargo stationary, renders GTA arrow, flashes RED on rival carrier, and HUD removes coins/extra buttons/text hints', () => {
  const map = MAPS[0];
  const mission = CARGO_MISSIONS[0];
  const spline = new THREE.CatmullRomCurve3(
    map.waypoints.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    false,
    'catmullrom',
    0.45
  );

  const scene = new CargoHeistScene();
  scene.rebuildForMission(mission, spline);

  const port = scene.root.getObjectByName('cargo-docking-port');
  const container = scene.root.getObjectByName('cargo-container');
  const gtaArrow = scene.root.getObjectByName('cargo-gta-arrow');
  assert.ok(port, 'Expected detailed cargo-docking-port group');
  assert.ok(container, 'Expected cargo-container group');
  assert.ok(gtaArrow, 'Expected GTA-style cargo-gta-arrow marker');

  let portMeshCount = 0;
  port.traverse((o) => {
    if (o instanceof THREE.Mesh) portMeshCount++;
  });
  assert.ok(portMeshCount >= 25, `Expected richly detailed docking port (>=25 meshes), got ${portMeshCount}`);

  // World cargo stays anchored in X/Z above the floating square stop platform and gently levitates in Y
  const worldState = createInitialCargoHeistState(mission);
  const spawnPos = scene.getCargoSpawnPos();
  scene.update(0.016, 1.0, worldState, null, null, null, null);
  const posAt1s = container.position.clone();
  scene.update(0.016, 4.7, worldState, null, null, null, null);
  const posAt4s = container.position.clone();
  assert.ok(Math.hypot(posAt1s.x - spawnPos.x, posAt1s.z - spawnPos.z) < 0.001, 'Cargo must stay centered in X/Z above square pad');
  assert.ok(Math.hypot(posAt4s.x - spawnPos.x, posAt4s.z - spawnPos.z) < 0.001, 'Cargo must not drift away from square pad');
  assert.ok(posAt1s.y > spawnPos.y + 3.5 && posAt1s.y < spawnPos.y + 6.2, 'Cargo must levitate clearly above the square pad');
  assert.ok(Math.abs(posAt1s.y - posAt4s.y) > 0.1, 'Levitating cargo should gently bob vertically');
  assert.equal(gtaArrow.visible, true, 'GTA arrow must be visible over levitating cargo');

  // When a rival holds the cargo, GTA arrow locks over the rival ship and flashes RED
  const rivalPos = new THREE.Vector3(120, 14, -420);
  const rivalQuat = new THREE.Quaternion();
  const stolenState = { ...worldState, holder: 'rival' as const, holderRivalId: 2, phase: 'stolen' as const };
  scene.update(0.016, 0.1, stolenState, null, null, rivalPos, rivalQuat);
  assert.equal(gtaArrow.visible, true);
  assert.ok(Math.abs(gtaArrow.position.x - rivalPos.x) < 0.01);
  assert.ok(gtaArrow.position.y > rivalPos.y + 10);
  const arrowMesh = gtaArrow.children[0] as THREE.Mesh;
  const arrowMat = arrowMesh.material as THREE.MeshBasicMaterial;
  assert.ok(arrowMat.color.r > 0.9 && arrowMat.color.g < 0.55, 'Stolen cargo GTA arrow must flash red');

  // When player holds the cargo, GTA arrow hides cleanly
  const playerState = { ...worldState, holder: 'player' as const, holderRivalId: null, phase: 'hunt' as const };
  scene.update(0.016, 2.0, playerState, new THREE.Vector3(0, 0, -200), new THREE.Quaternion(), null, null);
  assert.equal(gtaArrow.visible, false);

  // Verify AirFlightHud removed coins, shield/decoy buttons, and top-center text hints
  const hudSrc = fs.readFileSync('src/components/AirFlightHud.tsx', 'utf8');
  assert.equal(hudSrc.includes('data-hud-coins='), false);
  assert.equal(hudSrc.includes('data-trigger-shield='), false);
  assert.equal(hudSrc.includes('data-trigger-decoy='), false);
  assert.equal(hudSrc.includes('data-hud-hint='), false);
  assert.equal(hudSrc.includes('data-hud-cargo='), false);

  scene.dispose();
});

test('Unique Map Finish Landmark builds unified solid glowing portal without metal ring on all maps', async () => {
  const { createUniqueMapFinishLandmark } = await import('./missionProps3d');
  const finish = createUniqueMapFinishLandmark(
    'stadium_arch',
    new THREE.Vector3(0, 0, -1000),
    new THREE.Vector3(0, 0, -1),
    0x38bdf8
  );
  assert.equal(finish.group.name, 'unique-finish-stadium_arch');
  assert.ok(finish.group.children.length >= 4, `Expected rich 3D finish portal layers, got ${finish.group.children.length}`);
  assert.ok(finish.group.getObjectByName('portal-solid-membrane'), 'Portal must have a solid opaque center membrane');
  finish.group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      assert.notEqual(mesh.geometry.type, 'TorusGeometry', 'Portal must NOT have a metal ring/torus');
    }
  });
  assert.equal(typeof finish.update, 'function');
});

test('Distinct typed cargo containers show glowing ! on secret cargo and open contents on standard cargo', async () => {
  const { buildTypedCargoContainer, isSecretCargoType } = await import('./models/cargoStationAssets');

  assert.equal(isSecretCargoType('secret_archive'), true);
  assert.equal(isSecretCargoType('unknown_artifact'), true);
  assert.equal(isSecretCargoType('bio_capsule'), false);
  assert.equal(isSecretCargoType('energy_core'), false);

  const secretBox = buildTypedCargoContainer('secret_archive', 0xa855f7);
  assert.ok(secretBox.secretBadge, 'Secret cargo must expose holographic ! badge');
  assert.ok(secretBox.group.getObjectByName('secret-cargo-exclamation'), 'Secret cargo must show holographic ! marker');

  const artifactBox = buildTypedCargoContainer('unknown_artifact', 0xec4899);
  assert.ok(artifactBox.secretBadge, 'Unknown artifact cargo must expose holographic ! badge');
  assert.ok(artifactBox.group.getObjectByName('secret-cargo-exclamation'), 'Unknown artifact cargo must show holographic ! marker');

  const bioBox = buildTypedCargoContainer('bio_capsule', 0x22c55e);
  assert.equal(bioBox.secretBadge, null, 'Open bio_capsule should not show secret ! badge');
  assert.equal(bioBox.group.getObjectByName('secret-cargo-exclamation'), undefined);

  const crystalBox = buildTypedCargoContainer('rare_crystal', 0xf59e0b);
  assert.equal(crystalBox.secretBadge, null);
  assert.equal(crystalBox.group.getObjectByName('secret-cargo-exclamation'), undefined);
});

test('Levitating anti-grav drone turrets hover in open space and fire glowing plasma pulse bolts instead of continuous beams', () => {
  const map = MAPS[0];
  const mission = CARGO_MISSIONS[0];
  const spline = new THREE.CatmullRomCurve3(
    map.waypoints.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    false,
    'catmullrom',
    0.45
  );

  const scene = new CargoHeistScene();
  scene.rebuildForMission(mission, spline);
  const turrets = scene.getLiveTurrets();
  assert.ok(turrets.length > 0, 'Expected live levitating turrets');
  assert.equal(turrets[0].group.userData.levitatingTurret, true, 'Turrets must be levitating anti-grav drones');

  const baseY = turrets[0].group.position.y;
  const targetPos = turrets[0].emitterPos.clone().add(new THREE.Vector3(0, 0, 120));
  const state = createInitialCargoHeistState(mission);

  // Advance enough time to trigger hover bob + plasma pulse bolt salvo
  let totalShots = 0;
  for (let i = 0; i < 40; i++) {
    const res = scene.update(0.05, 0.2 + i * 0.05, state, targetPos, new THREE.Quaternion(), null, null);
    totalShots += res.turretShotsFired;
  }

  assert.ok(Math.abs(turrets[0].group.position.y - baseY) > 0.05, 'Levitating turret should gently bob in space');
  assert.ok(totalShots > 0, 'Levitating turret must fire plasma pulse bolts when player is in range');
  assert.ok(scene.getActivePulseBoltCount() > 0, 'Fired plasma pulse bolts must travel through 3D space');
  assert.equal(turrets[0].beam.visible, false, 'Continuous laser beam must stay disabled in favor of pulse bolts');

  scene.dispose();
});

test('HUD has long horizontal HP/Armor bars, no DIST progress bar, fiery red BOOST dial, and ResultModal shows Giant Cosmic Creature Card for Victory & Monochrome Defeat', () => {
  const hudSrc = fs.readFileSync('src/components/AirFlightHud.tsx', 'utf8');
  assert.equal(hudSrc.includes('data-hud-progress='), false, 'Top-center DIST progress bar must be removed');
  assert.equal(hudSrc.includes('DIST'), false, 'DIST label must not appear in HUD');
  assert.equal(hudSrc.includes('data-pause-btn='), false, 'Top-right Pause button must be removed from HUD');
  assert.ok(hudSrc.includes('data-hud-vitals="true"'), 'Compact HP & Armor bars must be present');
  assert.ok(hudSrc.includes('data-boost="true"'), 'Precision BOOST dial must be present');
  assert.ok(hudSrc.includes('data-boost-rmb-mouse="true"'), 'RMB mouse icon must be inside BOOST dial');
  assert.ok(hudSrc.includes('BOOST'), 'BOOST dial must clearly display BOOST label');

  const modalSrc = fs.readFileSync('src/components/RaceResultModal.tsx', 'utf8');
  assert.ok(modalSrc.includes('data-result-outcome="victory"'), 'Victory screen must exist');
  assert.ok(modalSrc.includes('data-result-outcome="defeat"'), 'Defeat screen must exist');
  assert.ok(modalSrc.includes('data-giant-creature-card='), 'Giant Creature Card must be rendered on finish screens');
  assert.ok(modalSrc.includes('data-creature-card-locked="true"'), 'Defeat screen must render monochrome locked card');
  assert.ok(modalSrc.includes('grayscale'), 'Defeat card must be greyed out / monochrome');
  assert.ok(modalSrc.includes('Увы, не в этот раз'), 'Defeat screen must include encouraging Russian message');

  // Portal 1st-place victory must unlock the level creature card in evaluateRaceFinish
  const map = MAPS[0];
  const mission = CARGO_MISSIONS[0];
  const baseSave = createDefaultSave();
  const winRes = evaluateRaceFinish(baseSave, {
    mapId: map.id,
    planeId: baseSave.selectedPlaneId,
    placement: 1,
    finishTimeSec: 45,
    survived: true,
    reachedFinish: true,
    kills: 1,
    ringsPassed: 0,
    ammoUsed: 0,
    missilesUsed: 0,
    cargoDelivered: true,
    cargoIntegrity: 95,
    stealsSuffered: 0,
    alienScannedId: null,
  });
  assert.ok((winRes.save.unlockedAliens ?? []).includes(mission.creatureId), '1st-place Portal Victory must unlock the level creature card');
});



