import type { PlaneId } from './airCatalog';

/**
 * Unified 3D studio renders of the actual Blender .glb starships (#1..#10),
 * framed to identical projected scale and studio angle so every menu card
 * matches its real in-game 3D model 1-to-1.
 */
export const SPACE_PLANE_CARD_ART: Record<PlaneId, { src: string; tintClass: string }> = {
  strizh_1: { src: '/assets/ships/thumbs/ship_01.png', tintClass: '' },
  korsar_2: { src: '/assets/ships/thumbs/ship_02.png', tintClass: '' },
  typhoon_s: { src: '/assets/ships/thumbs/ship_03.png', tintClass: '' },
  yastreb_m: { src: '/assets/ships/thumbs/ship_04.png', tintClass: '' },
  valkyrie_gt: { src: '/assets/ships/thumbs/ship_05.png', tintClass: '' },
  buran_9: { src: '/assets/ships/thumbs/ship_06.png', tintClass: '' },
  phantom_x: { src: '/assets/ships/thumbs/ship_07.png', tintClass: '' },
  mirage_v: { src: '/assets/ships/thumbs/ship_08.png', tintClass: '' },
  thunder_s: { src: '/assets/ships/thumbs/ship_09.png', tintClass: '' },
  sokol_x_gold: { src: '/assets/ships/thumbs/ship_10.png', tintClass: '' },
};
