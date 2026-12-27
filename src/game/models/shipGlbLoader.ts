import type { AircraftRig } from '../aircraftBuilder';
import type { PlaneDef, PlaneId } from '../airCatalog';
import {
  buildShip01Iskra,
  buildShip02Blackbird,
  buildShip03CrimsonSpear,
  buildShip04XWing,
  buildShip05Valkyrie,
} from './starships/starshipsGroupA';
import {
  buildShip06Buran,
  buildShip07Phantom,
  buildShip08Mirage,
  buildShip09Darkstar,
  buildShip10Flagship,
} from './starships/starshipsGroupB';

type BespokeStarshipBuilder = (def: PlaneDef, visibleMissiles: number) => AircraftRig;

const STARSHIP_BUILDERS: Record<PlaneId, BespokeStarshipBuilder> = {
  strizh_1: buildShip01Iskra,
  korsar_2: buildShip02Blackbird,
  typhoon_s: buildShip03CrimsonSpear,
  yastreb_m: buildShip04XWing,
  valkyrie_gt: buildShip05Valkyrie,
  buran_9: buildShip06Buran,
  phantom_x: buildShip07Phantom,
  mirage_v: buildShip08Mirage,
  thunder_s: buildShip09Darkstar,
  sokol_x_gold: buildShip10Flagship,
};

/**
 * Builds each of the 10 bespoke, crisp hard-surface 3D starfighters (#1..#10)
 * sculpted directly from the user's 10 reference concepts with exact colors,
 * glossy integrated mirror canopies, monolithic recessed rear turbines, bold
 * cohesive plasma jets, slim twin micro-struts, and 10 unique missile designs.
 */
export function buildStarshipGlbRig(
  def: PlaneDef,
  visibleMissiles: number
): AircraftRig {
  const builder = STARSHIP_BUILDERS[def.id] ?? buildShip01Iskra;
  return builder(def, visibleMissiles);
}
