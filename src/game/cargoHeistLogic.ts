import {
  CargoMedal,
  CargoMissionDef,
  getCargoTypeDef,
} from './cargoCatalog';

export type CargoPhase = 'find' | 'grab' | 'hunt' | 'stolen' | 'deliver';

export interface CargoHeistState {
  phase: CargoPhase;
  cargoIntegrity: number; // 0..100
  grapplePct: number; // 0..100
  holder: 'world' | 'player' | 'rival';
  holderRivalId: number | null;
  cargoSplineT: number;
  stealPressure: number; // 0..100 rival attempt to break tether
  stealsSuffered: number;
  recapturesCount: number;
  deliveryTimerLeftSec: number | null;
  radarGlitchIntensity: number; // 0..1 for unknown_artifact
  shieldActiveSec: number;
  shieldCooldownSec: number;
  decoyActiveSec: number;
  decoyCooldownSec: number;
  laserLockSec: number; // >0 = warning telegraph active
  laserLockProgress: number; // 0..1 -> fires at 1
  alienScanPct: number; // 0..100
  alienScanned: boolean;
  fakeSignalsCleared: number;
  cargoDelivered: boolean;
}

export const SHIELD_DURATION_SEC = 3.2;
export const SHIELD_COOLDOWN_SEC = 10.5;
export const DECOY_DURATION_SEC = 2.6;
export const DECOY_COOLDOWN_SEC = 9.0;
export const LASER_LOCK_TELEGRAPH_SEC = 1.65;
export const GRAPPLE_FILL_RATE_PER_SEC = 62; // ~1.6s smooth capture at high speed
export const ALIEN_SCAN_RATE_PER_SEC = 75; // ~1.3s flyby scan near glowing creature

export function createInitialCargoHeistState(mission: CargoMissionDef): CargoHeistState {
  const cargoDef = getCargoTypeDef(mission.cargoType);
  // Mission 19 ("Похищение" / "The Heist"): rival starts with the artifact for an instant chase!
  const startsStolen = mission.index === 19;
  return {
    phase: startsStolen ? 'stolen' : 'find',
    cargoIntegrity: 100,
    grapplePct: 0,
    holder: startsStolen ? 'rival' : 'world',
    holderRivalId: startsStolen ? 1 : null,
    cargoSplineT: mission.cargoSpawnT,
    stealPressure: 0,
    stealsSuffered: 0,
    recapturesCount: 0,
    deliveryTimerLeftSec: cargoDef.deliveryTimerSec,
    radarGlitchIntensity: 0,
    shieldActiveSec: 0,
    shieldCooldownSec: 0,
    decoyActiveSec: 0,
    decoyCooldownSec: 0,
    laserLockSec: 0,
    laserLockProgress: 0,
    alienScanPct: 0,
    alienScanned: false,
    fakeSignalsCleared: 0,
    cargoDelivered: false,
  };
}

export interface CargoFlightModifiers {
  speedMultiplier: number;
  handlingMultiplier: number;
}

/**
 * Carrying cargo adds tangible weight & inertia while leaving the aircraft responsive and fun.
 */
export function computeCargoFlightModifiers(
  state: Pick<CargoHeistState, 'holder'>,
  mission: CargoMissionDef
): CargoFlightModifiers {
  if (state.holder !== 'player') {
    return { speedMultiplier: 1, handlingMultiplier: 1 };
  }
  const cargo = getCargoTypeDef(mission.cargoType);
  return {
    speedMultiplier: cargo.speedCarryMultiplier,
    handlingMultiplier: cargo.handlingCarryMultiplier,
  };
}

export function triggerEnergyShield(state: CargoHeistState): {
  next: CargoHeistState;
  activated: boolean;
} {
  if (state.shieldCooldownSec > 0 || state.shieldActiveSec > 0) {
    return { next: state, activated: false };
  }
  return {
    activated: true,
    next: {
      ...state,
      shieldActiveSec: SHIELD_DURATION_SEC,
      shieldCooldownSec: SHIELD_COOLDOWN_SEC,
      stealPressure: Math.max(0, state.stealPressure - 45),
    },
  };
}

export function triggerDecoyFlare(state: CargoHeistState): {
  next: CargoHeistState;
  activated: boolean;
} {
  if (state.decoyCooldownSec > 0 || state.decoyActiveSec > 0) {
    return { next: state, activated: false };
  }
  return {
    activated: true,
    next: {
      ...state,
      decoyActiveSec: DECOY_DURATION_SEC,
      decoyCooldownSec: DECOY_COOLDOWN_SEC,
      laserLockSec: 0,
      laserLockProgress: 0,
    },
  };
}

/**
 * Applies damage to the carried cargo container.
 * Active Energy Shield absorbs 100% of cargo impact damage!
 */
export function applyCargoImpactDamage(
  state: CargoHeistState,
  mission: CargoMissionDef,
  baseDamage: number
): { next: CargoHeistState; integrityLost: number; shielded: boolean } {
  if (state.holder !== 'player' || baseDamage <= 0) {
    return { next: state, integrityLost: 0, shielded: false };
  }
  if (state.shieldActiveSec > 0) {
    return { next: state, integrityLost: 0, shielded: true };
  }
  const cargo = getCargoTypeDef(mission.cargoType);
  const loss = Math.max(1, Math.round(baseDamage * cargo.impactDamageMultiplier));
  const nextIntegrity = Math.max(10, state.cargoIntegrity - loss);
  return {
    shielded: false,
    integrityLost: state.cargoIntegrity - nextIntegrity,
    next: {
      ...state,
      cargoIntegrity: nextIntegrity,
    },
  };
}

export interface CargoStepInput {
  dt: number;
  elapsedSec: number;
  playerT: number;
  /** World distance in units from player aircraft to cargo container (or rival carrier). */
  distToCargo: number;
  /** World distance from player to closest contesting rival able to steal cargo. */
  closestStealerDist: number;
  closestStealerId: number | null;
  /** Whether a laser defense tower currently has line-of-sight lock on the player. */
  inLaserTowerCone: boolean;
  /** Whether the player is performing a barrel roll or boosting sharply (breaks laser lock). */
  evadingLaser: boolean;
  /** World distance from player to the map's glowing alien bio-signal node. */
  distToAlienNode: number;
  /** True if player just hit the rival holding the cargo (instant recapture!). */
  hitCargoCarrier: boolean;
  /** Optional rival grabbing uncollected world cargo if player falls far behind. */
  rivalGrabbedWorldId: number | null;
  /** Whether the player is actively executing a stunt trick (barrel roll / sharp bank) required to snatch levitating cargo. */
  trickActive?: boolean;
}

export interface CargoStepEvents {
  grabbedByPlayer: boolean;
  stolenByRival: boolean;
  recapturedByPlayer: boolean;
  laserFiredHit: boolean;
  laserEvaded: boolean;
  alienJustScanned: boolean;
  timerExpiredPenalty: boolean;
  trickRequiredCue: boolean;
}

export function stepCargoHeist(
  prev: CargoHeistState,
  mission: CargoMissionDef,
  input: CargoStepInput
): { state: CargoHeistState; events: CargoStepEvents } {
  const dt = Math.max(0, Math.min(0.2, input.dt));
  const cargoDef = getCargoTypeDef(mission.cargoType);
  const events: CargoStepEvents = {
    grabbedByPlayer: false,
    stolenByRival: false,
    recapturedByPlayer: false,
    laserFiredHit: false,
    laserEvaded: false,
    alienJustScanned: false,
    timerExpiredPenalty: false,
    trickRequiredCue: false,
  };

  let next: CargoHeistState = {
    ...prev,
    shieldActiveSec: Math.max(0, prev.shieldActiveSec - dt),
    shieldCooldownSec: Math.max(0, prev.shieldCooldownSec - dt),
    decoyActiveSec: Math.max(0, prev.decoyActiveSec - dt),
    decoyCooldownSec: Math.max(0, prev.decoyCooldownSec - dt),
  };

  // Unknown Artifact periodic radar glitch pulse
  if (cargoDef.radarInterference && next.holder === 'player') {
    const wave = Math.sin(input.elapsedSec * 2.4) * Math.sin(input.elapsedSec * 7.1);
    next.radarGlitchIntensity = wave > 0.45 ? Number(((wave - 0.45) / 0.55).toFixed(2)) : 0;
  } else {
    next.radarGlitchIntensity = 0;
  }

  // Alien Bio-Signal scanning (works in any phase when flying close to glowing creature node)
  if (!next.alienScanned && input.distToAlienNode < 95) {
    next.alienScanPct = Math.min(100, next.alienScanPct + dt * ALIEN_SCAN_RATE_PER_SEC);
    if (next.alienScanPct >= 100) {
      next.alienScanned = true;
      events.alienJustScanned = true;
    }
  } else if (!next.alienScanned && next.alienScanPct > 0) {
    next.alienScanPct = Math.max(0, next.alienScanPct - dt * 14);
  }

  // Phase 1 & 2: Fly past the floating square cargo pad & execute a stunt trick (barrel roll / sharp bank) to snatch the levitating cargo!
  if (next.holder === 'world') {
    const insidePadZone = input.distToCargo < 42;
    const stuntReady = input.trickActive !== false;
    if (insidePadZone && stuntReady) {
      next.phase = 'grab';
      // Crisp, rewarding stunt snatch — a single well-timed barrel roll or sharp bank grabs the cargo without braking!
      const snatchBoost = input.distToCargo < 28 ? 5.2 : 3.8;
      next.grapplePct = Math.min(100, next.grapplePct + dt * GRAPPLE_FILL_RATE_PER_SEC * snatchBoost);
      if (next.grapplePct >= 100) {
        next.grapplePct = 100;
        next.holder = 'player';
        next.holderRivalId = null;
        next.phase = 'hunt';
        next.cargoSplineT = input.playerT;
        events.grabbedByPlayer = true;
      }
    } else if (insidePadZone && !stuntReady) {
      next.phase = 'find';
      next.grapplePct = Math.max(0, next.grapplePct - dt * 18);
      events.trickRequiredCue = true;
    } else if (input.rivalGrabbedWorldId !== null) {
      next.holder = 'rival';
      next.holderRivalId = input.rivalGrabbedWorldId;
      next.phase = 'stolen';
      next.grapplePct = 0;
      events.stolenByRival = true;
    } else {
      next.phase = 'find';
      next.grapplePct = Math.max(0, next.grapplePct - dt * 22);
    }
  } else if (next.holder === 'player') {
    next.cargoSplineT = input.playerT;
    // Delivery zone opens on the final 18% of the route
    next.phase = input.playerT >= 0.82 ? 'deliver' : 'hunt';

    // Medical cargo countdown timer
    if (next.deliveryTimerLeftSec !== null) {
      const prevTimer = next.deliveryTimerLeftSec;
      next.deliveryTimerLeftSec = Math.max(0, prevTimer - dt);
      if (prevTimer > 0 && next.deliveryTimerLeftSec <= 0) {
        next.cargoIntegrity = Math.max(25, next.cargoIntegrity - 12);
        events.timerExpiredPenalty = true;
      }
    }

    // Rival steal pressure when a hunter/interceptor closes within grapple range
    if (
      input.closestStealerId !== null &&
      input.closestStealerDist < 21 &&
      next.shieldActiveSec <= 0 &&
      next.decoyActiveSec <= 0
    ) {
      const rate = 26 * cargoDef.hunterAggroMultiplier;
      next.stealPressure = Math.min(100, next.stealPressure + dt * rate);
      if (next.stealPressure >= 100) {
        next.holder = 'rival';
        next.holderRivalId = input.closestStealerId;
        next.phase = 'stolen';
        next.stealPressure = 0;
        next.stealsSuffered += 1;
        events.stolenByRival = true;
      }
    } else {
      next.stealPressure = Math.max(0, next.stealPressure - dt * 28);
    }
  } else if (next.holder === 'rival') {
    next.phase = 'stolen';
    // Player can recapture cargo by hitting the carrier OR closing in tightly to yank it back!
    if (input.hitCargoCarrier || input.distToCargo < 28) {
      next.holder = 'player';
      next.holderRivalId = null;
      next.phase = input.playerT >= 0.82 ? 'deliver' : 'hunt';
      next.stealPressure = 0;
      next.recapturesCount += 1;
      events.recapturedByPlayer = true;
    }
  }

  // Laser Defense Tower Lock-On Telegraph («ОБНАРУЖЕНО ЛАЗЕРНОЕ НАВЕДЕНИЕ»)
  if (input.inLaserTowerCone && next.decoyActiveSec <= 0) {
    if (input.evadingLaser) {
      if (next.laserLockProgress > 0.25) events.laserEvaded = true;
      next.laserLockSec = 0;
      next.laserLockProgress = 0;
    } else {
      next.laserLockSec += dt;
      next.laserLockProgress = Math.min(1, next.laserLockSec / LASER_LOCK_TELEGRAPH_SEC);
      if (next.laserLockProgress >= 1) {
        next.laserLockSec = 0;
        next.laserLockProgress = 0;
        if (next.shieldActiveSec <= 0) {
          events.laserFiredHit = true;
          const dmg = applyCargoImpactDamage(next, mission, 14);
          next = dmg.next;
        } else {
          events.laserEvaded = true;
        }
      }
    }
  } else {
    next.laserLockSec = Math.max(0, next.laserLockSec - dt * 1.6);
    next.laserLockProgress = Math.max(0, next.laserLockSec / LASER_LOCK_TELEGRAPH_SEC);
  }

  return { state: next, events };
}

export interface CargoDeliveryEvalInput {
  mission: CargoMissionDef;
  survived: boolean;
  reachedFinish: boolean;
  cargoDelivered: boolean;
  cargoIntegrity: number;
  finishTimeSec: number;
  placement: number;
  kills: number;
  stealsSuffered: number;
  alienScanned: boolean;
}

export interface CargoDeliveryEvaluation {
  medal: CargoMedal;
  secretObjectiveCompleted: boolean;
  cargoCreditsBonus: number;
  medalCreditsBonus: number;
  totalCargoBonus: number;
}

export const MEDAL_RANK: Record<CargoMedal, number> = {
  none: 0,
  bronze: 1,
  silver: 2,
  gold: 3,
};

export function pickBetterMedal(a: CargoMedal | undefined, b: CargoMedal): CargoMedal {
  const prev = a ?? 'none';
  return MEDAL_RANK[b] > MEDAL_RANK[prev] ? b : prev;
}

export function evaluateCargoDelivery(input: CargoDeliveryEvalInput): CargoDeliveryEvaluation {
  const { mission } = input;
  const delivered = input.survived && input.reachedFinish && input.cargoDelivered;

  if (!delivered) {
    return {
      medal: 'none',
      secretObjectiveCompleted: false,
      cargoCreditsBonus: 0,
      medalCreditsBonus: 0,
      totalCargoBonus: 0,
    };
  }

  let secretOk = false;
  switch (mission.secretObjType) {
    case 'scan_alien':
      secretOk = input.alienScanned;
      break;
    case 'zero_steals':
      secretOk = input.stealsSuffered === 0;
      break;
    case 'high_integrity':
      secretOk = input.cargoIntegrity >= mission.goldIntegrityMin;
      break;
    case 'defeat_hunter':
      secretOk = input.kills >= 1;
      break;
    case 'fast_extract':
      secretOk = input.finishTimeSec <= mission.goldTimeMaxSec;
      break;
  }

  // Bronze: cargo delivered -> unlocks next map!
  // Silver: good integrity & solid pace/placement
  // Gold: beat rivals (top 2), preserved cargo integrity, AND secret objective completed
  let medal: CargoMedal = 'bronze';
  const meetsSilver =
    input.cargoIntegrity >= mission.silverIntegrityMin &&
    (input.placement <= 3 || input.finishTimeSec <= mission.goldTimeMaxSec + 12);
  const meetsGold =
    input.cargoIntegrity >= mission.goldIntegrityMin &&
    input.placement <= 2 &&
    secretOk;

  if (meetsGold) {
    medal = 'gold';
  } else if (meetsSilver) {
    medal = 'silver';
  }

  const cargoDef = getCargoTypeDef(mission.cargoType);
  const integrityRatio = Math.max(0.25, Math.min(1, input.cargoIntegrity / 100));
  const cargoCreditsBonus = Math.round(
    cargoDef.baseCreditBonus * integrityRatio * cargoDef.integrityCreditMultiplier
  );
  const medalCreditsBonus =
    medal === 'gold'
      ? Math.round(mission.baseCredits * 0.55)
      : medal === 'silver'
      ? Math.round(mission.baseCredits * 0.28)
      : Math.round(mission.baseCredits * 0.12);

  return {
    medal,
    secretObjectiveCompleted: secretOk,
    cargoCreditsBonus,
    medalCreditsBonus,
    totalCargoBonus: cargoCreditsBonus + medalCreditsBonus,
  };
}
