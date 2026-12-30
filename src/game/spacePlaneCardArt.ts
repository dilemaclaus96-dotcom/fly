import type { PlaneId } from './airCatalog';

/**
 * Unified true-color 3D renders of the actual Blender .glb starships (#1..#10)
 * over an identical luminous sapphire hangar backdrop so every ship — both
 * jet-black obsidian and bright pearl-white — reads crisply with authentic colors.
 */
export const SPACE_PLANE_CARD_ART: Record<PlaneId, { src: string; tintClass: string }> = {
  strizh_1: { src: '/assets/ships/thumbs/ship_01.png?v=4', tintClass: '' },
  korsar_2: { src: '/assets/ships/thumbs/ship_02.png?v=4', tintClass: '' },
  typhoon_s: { src: '/assets/ships/thumbs/ship_03.png?v=4', tintClass: '' },
  yastreb_m: { src: '/assets/ships/thumbs/ship_04.png?v=4', tintClass: '' },
  valkyrie_gt: { src: '/assets/ships/thumbs/ship_05.png?v=4', tintClass: '' },
  buran_9: { src: '/assets/ships/thumbs/ship_06.png?v=4', tintClass: '' },
  phantom_x: { src: '/assets/ships/thumbs/ship_07.png?v=4', tintClass: '' },
  mirage_v: { src: '/assets/ships/thumbs/ship_08.png?v=4', tintClass: '' },
  thunder_s: { src: '/assets/ships/thumbs/ship_09.png?v=4', tintClass: '' },
  sokol_x_gold: { src: '/assets/ships/thumbs/ship_10.png?v=4', tintClass: '' },
};
