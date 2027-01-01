import { PlaneId, PLANES } from './airCatalog';

export type PodiumRank = 1 | 2 | 3;

export interface PodiumRivalCandidate {
  planeId: PlaneId;
  name: string;
  finished: boolean;
  splineT: number;
  state: 'alive' | 'crashing' | 'dead';
  rankIndex: number;
}

export interface PodiumSlotLayout {
  rank: PodiumRank;
  x: number;
  pedestalY: number;
  planeY: number;
  z: number;
  accentHex: number;
  emissiveHex: number;
  accentCss: string;
  labelColor: string;
  planeScale: number;
}

export interface PodiumEntry {
  rank: PodiumRank;
  isPlayer: boolean;
  planeId: PlaneId;
  callsign: string;
  layout: PodiumSlotLayout;
}

export function shouldShowPodiumCeremony(
  survived: boolean,
  reachedFinish: boolean,
  placement: number
): boolean {
  return survived && reachedFinish && placement >= 1 && placement <= 3;
}

export type ResultModalKind = 'finish' | 'defeat';

/**
 * Any run where the pilot survived AND crossed the finish portal must display the
 * honest finish/placement screen (even in 4th-6th place or 0 stars) — never the
 * "did not reach finish" defeat screen.
 */
export function resolveResultModalKind(opts: {
  survived: boolean;
  reachedFinish: boolean;
  gameMode: string;
  riskRunCashedOut?: boolean;
}): ResultModalKind {
  if (opts.gameMode === 'risk_run') {
    return opts.riskRunCashedOut ? 'finish' : 'defeat';
  }
  return opts.survived && opts.reachedFinish ? 'finish' : 'defeat';
}

export interface AirshowCameraShot {
  camX: number;
  camY: number;
  camZ: number;
  lookX: number;
  lookY: number;
  lookZ: number;
  fov: number;
  phase: 'hero_closeup' | 'festival_reveal';
}

export interface AirshowJetPose {
  x: number;
  y: number;
  z: number;
  dirX: number;
  dirY: number;
  dirZ: number;
  bankRad: number;
  active: boolean;
}

export function getPodiumSlotLayout(rank: PodiumRank): PodiumSlotLayout {
  if (rank === 1) {
    // 1st place flies closest to the screen at lead center in hero scale!
    return {
      rank: 1,
      x: 0,
      pedestalY: 4.7,
      planeY: 7.7,
      z: 6.8,
      accentHex: 0xfbbf24,
      emissiveHex: 0xf59e0b,
      accentCss: '#fbbf24',
      labelColor: '#fef08a',
      planeScale: 1.32,
    };
  }
  if (rank === 2) {
    // 2nd place flies slightly further back on the left wing!
    return {
      rank: 2,
      x: -13.2,
      pedestalY: 2.7,
      planeY: 5.5,
      z: -4.2,
      accentHex: 0x93c5fd,
      emissiveHex: 0x38bdf8,
      accentCss: '#93c5fd',
      labelColor: '#e0f2fe',
      planeScale: 0.98,
    };
  }
  // 3rd place flies slightly further back on the right wing!
  return {
    rank: 3,
    x: 13.2,
    pedestalY: 1.5,
    planeY: 4.3,
    z: -5.6,
    accentHex: 0xfb923c,
    emissiveHex: 0xea580c,
    accentCss: '#fb923c',
    labelColor: '#ffedd5',
    planeScale: 0.94,
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Pure air-to-air camera choreography for the flying 1-2-3 airshow formation:
 * - Phase 1 (0..2.0s): Dramatic close-up right in front of the player's flying jet
 *   as it blasts toward the screen while the airshow squadron streaks behind it.
 * - Phase 2 (2.0s+): Smooth pull-back to show the full 3-jet V-formation flying
 *   toward the camera (#1 closest in foreground, #2 left-back, #3 right-back).
 */
export function computeAirshowCameraShot(
  elapsedSec: number,
  playerLayout: PodiumSlotLayout
): AirshowCameraShot {
  const blend = smoothstep(1.9, 3.8, elapsedSec);

  // Air-to-air hero close-up flying right ahead of the player's jet
  const closeOrbit = Math.sin(elapsedSec * 0.78) * 2.5;
  const closeCamX = playerLayout.x * 0.9 + closeOrbit;
  const closeCamY = playerLayout.planeY - 0.95 + Math.sin(elapsedSec * 1.1) * 0.3;
  const closeCamZ = playerLayout.z + 15.2;
  const closeLookX = playerLayout.x;
  const closeLookY = playerLayout.planeY - 0.65;
  const closeLookZ = playerLayout.z;
  const closeFov = 40;

  // Full flying V-formation showcase (#1 closest in center, #2 left, #3 right)
  const revTime = Math.max(0, elapsedSec - 1.9);
  const revCamX = Math.sin(revTime * 0.34) * 5.2;
  const revCamY = 4.2 + Math.sin(revTime * 0.56) * 0.45;
  const revCamZ = 31.8;
  const revLookX = 0;
  const revLookY = 4.9;
  const revLookZ = 0.0;
  const revFov = 44;

  return {
    camX: closeCamX + (revCamX - closeCamX) * blend,
    camY: closeCamY + (revCamY - closeCamY) * blend,
    camZ: closeCamZ + (revCamZ - closeCamZ) * blend,
    lookX: closeLookX + (revLookX - closeLookX) * blend,
    lookY: closeLookY + (revLookY - closeLookY) * blend,
    lookZ: closeLookZ + (revLookZ - closeLookZ) * blend,
    fov: closeFov + (revFov - closeFov) * blend,
    phase: blend < 0.5 ? 'hero_closeup' : 'festival_reveal',
  };
}

/**
 * Pure trajectory evaluator for a 5-jet airshow festival flypast squadron.
 * Alternates between diagonal V-formation flypasts (L->R, R->L) and a
 * grand-finale upward fan-out split ("bomb burst") behind the podium!
 */
export function sampleAirshowJetPose(
  passTimeSec: number,
  passDurationSec: number,
  passIndex: number,
  jetSlot: number // 0 = center leader, 1..4 = wingmen (-2, -1, +1, +2)
): AirshowJetPose {
  const u = passTimeSec / passDurationSec;
  if (u < 0 || u > 1) {
    return { x: 0, y: -200, z: -200, dirX: 1, dirY: 0, dirZ: 0, bankRad: 0, active: false };
  }

  // Wingman formation rank: slot 0=center, 1=-1, 2=+1, 3=-2, 4=+2
  const wingRank = jetSlot === 0 ? 0 : jetSlot % 2 === 1 ? -Math.ceil(jetSlot / 2) : Math.ceil(jetSlot / 2);
  const absRank = Math.abs(wingRank);
  const maneuver = ((passIndex % 3) + 3) % 3;

  const evalPos = (t: number): { x: number; y: number; z: number; bank: number } => {
    if (maneuver === 0 || maneuver === 1) {
      // Sweeping diagonal airshow V-formation flypast arcing across the festival sky!
      const dir = maneuver === 0 ? 1 : -1;
      const sweepX = dir * (-58 + t * 116) - dir * absRank * 3.1;
      const archY = 12.2 + Math.sin(t * Math.PI) * 6.8 + t * 2.4 + wingRank * 1.15;
      const curveZ = -18.5 - Math.cos(t * Math.PI) * 6.5 - absRank * 2.2 + wingRank * 1.4;
      const bank = dir * (0.28 + Math.sin(t * Math.PI) * 0.34);
      return { x: sweepX, y: archY, z: curveZ, bank };
    }

    // Maneuver 2: Airshow Grand Finale "Bomb Burst" — climb straight up behind #1 then fan out radially!
    const split = smoothstep(0.32, 0.95, t);
    const fanAngle = wingRank * 0.44;
    const climbY = 2.0 + t * 22.0 + Math.cos(fanAngle) * split * 7.5;
    const fanX = wingRank * (2.6 + split * 14.5);
    const fanZ = -17.5 - absRank * 1.6 - split * 5.0;
    const bank = -wingRank * 0.48 * split;
    return { x: fanX, y: climbY, z: fanZ, bank };
  };

  const p0 = evalPos(u);
  const p1 = evalPos(Math.min(1, u + 0.015));
  let dx = p1.x - p0.x;
  let dy = p1.y - p0.y;
  let dz = p1.z - p0.z;
  const len = Math.hypot(dx, dy, dz) || 1;
  dx /= len;
  dy /= len;
  dz /= len;

  return {
    x: p0.x,
    y: p0.y,
    z: p0.z,
    dirX: dx,
    dirY: dy,
    dirZ: dz,
    bankRad: p0.bank,
    active: true,
  };
}

/**
 * Builds the exact 3-slot virtual podium lineup (1st, 2nd, 3rd) placing the player
 * on their achieved rank and filling the other two steps with the top-performing bots
 * from the race (using each bot's actual aircraft model).
 */
export function buildPodiumLineup(
  playerPlacement: PodiumRank,
  playerPlaneId: PlaneId,
  playerCallsign: string,
  rivals: PodiumRivalCandidate[]
): [PodiumEntry, PodiumEntry, PodiumEntry] {
  const sortedRivals = [...rivals].sort((a, b) => {
    if (a.finished !== b.finished) return a.finished ? -1 : 1;
    const aAlive = a.state === 'alive' ? 0 : 1;
    const bAlive = b.state === 'alive' ? 0 : 1;
    if (aAlive !== bAlive) return aAlive - bAlive;
    if (Math.abs(b.splineT - a.splineT) > 1e-5) return b.splineT - a.splineT;
    return a.rankIndex - b.rankIndex;
  });

  // Fallback distinct bot planes if a preview URL invokes podium directly with < 2 rivals
  const fallbackPlanes = PLANES.filter((p) => p.id !== playerPlaneId);
  const pickRival = (idx: number): { planeId: PlaneId; name: string } => {
    const r = sortedRivals[idx];
    if (r) return { planeId: r.planeId, name: r.name };
    const fb = fallbackPlanes[Math.min(fallbackPlanes.length - 1, idx)];
    return { planeId: fb.id, name: idx === 0 ? 'VORTEX' : 'BLITZ' };
  };

  let rivalCursor = 0;
  const ranks: [PodiumRank, PodiumRank, PodiumRank] = [1, 2, 3];
  const entries = ranks.map((rank): PodiumEntry => {
    const layout = getPodiumSlotLayout(rank);
    if (rank === playerPlacement) {
      return {
        rank,
        isPlayer: true,
        planeId: playerPlaneId,
        callsign: playerCallsign,
        layout,
      };
    }
    const bot = pickRival(rivalCursor++);
    return {
      rank,
      isPlayer: false,
      planeId: bot.planeId,
      callsign: bot.name,
      layout,
    };
  });

  return [entries[0], entries[1], entries[2]];
}
