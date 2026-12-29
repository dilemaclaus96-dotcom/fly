import * as THREE from 'three';
import { getAlienById } from './alienAtlas';
import { CargoMissionDef, getCargoTypeDef } from './cargoCatalog';
import { CargoHeistState } from './cargoHeistLogic';
import {
  buildTypedCargoContainer,
  getStationPbrTextures,
} from './models/cargoStationAssets';

const WORLD_UP = new THREE.Vector3(0, 1, 0);
const _pt = new THREE.Vector3();
const _tan = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _back = new THREE.Vector3();
const _lookMat = new THREE.Matrix4();
const _muzzleWorld = new THREE.Vector3();

interface EnergyMineEntity {
  group: THREE.Group;
  ring: THREE.Mesh;
  pos: THREE.Vector3;
  basePos: THREE.Vector3;
  t: number;
  phase: number;
  detonated: boolean;
}

export interface LaserTowerEntity {
  id: number;
  group: THREE.Group;
  turretHead: THREE.Group;
  repulsorRing: THREE.Mesh;
  muzzleFlashMats: THREE.MeshBasicMaterial[];
  muzzleLeft: THREE.Object3D;
  muzzleRight: THREE.Object3D;
  basePos: THREE.Vector3;
  emitterPos: THREE.Vector3;
  hoverPhase: number;
  fireCooldown: number;
  barrelToggle: boolean;
  muzzleFlashTimer: number;
  t: number;
  /** Kept for compatibility with tests/interfaces; hidden because turrets fire discrete glowing pulse bolts. */
  beam: THREE.Mesh;
  beamMat: THREE.MeshBasicMaterial;
  alive: boolean;
}

interface TurretPulseBoltEntity {
  group: THREE.Group;
  vel: THREE.Vector3;
  life: number;
}

interface FakeSignalEntity {
  group: THREE.Group;
  pos: THREE.Vector3;
  t: number;
  cleared: boolean;
}

interface DecoyFlareEntity {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

export interface CargoSceneUpdateResult {
  turretShotsFired: number;
  turretBoltHitPlayer: boolean;
}

function seededRand(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 10000) / 10000;
  };
}

/**
 * 3D visual & spatial query layer for the Space Cargo Heist loop:
 * - AAA+ Procedural PBR Orbital Cargo Docking Terminal (sweeping docking rings, solar vanes, lit bridge, reactor core)
 * - Visually distinct stationary Cargo models per CargoTypeId (open contents OR classified vault with glowing "!")
 * - Softened translucent GTA-style downward Arrow Marker above the Cargo Port (or flashing RED above rival carrier)
 * - Levitating Anti-Grav Orbital Pulse-Bolt Turrets firing visible glowing plasma bolts ("тюф-тюф-тюф")
 * - Glowing Energy Mines & Alien Bio-Signal Node
 */
export class CargoHeistScene {
  public readonly root = new THREE.Group();

  private portGroup: THREE.Group | null = null;
  private dockingPadRing: THREE.Mesh | null = null;
  private dockingPadMat: THREE.MeshBasicMaterial | null = null;
  private portTowerStrobes: THREE.MeshBasicMaterial[] = [];
  private portReactorRing: THREE.Mesh | null = null;

  private cargoGroup: THREE.Group | null = null;
  private cargoCoreMat: THREE.MeshBasicMaterial | null = null;
  private cargoTrimMat: THREE.MeshBasicMaterial | null = null;
  private cargoRing: THREE.Mesh | null = null;
  private cargoRingMat: THREE.MeshBasicMaterial | null = null;
  private cargoSecretBadge: THREE.Sprite | null = null;
  private cargoBaseColor = 0x38bdf8;
  private cargoWorldPos = new THREE.Vector3();
  private cargoSpawnPos = new THREE.Vector3();

  private gtaArrowGroup: THREE.Group | null = null;
  private gtaArrowMat: THREE.MeshBasicMaterial | null = null;
  private gtaArrowHaloMat: THREE.MeshBasicMaterial | null = null;
  private gtaArrowGlowSpriteMat: THREE.SpriteMaterial | null = null;

  private carrierAlertRing: THREE.Mesh | null = null;
  private carrierAlertMat: THREE.MeshBasicMaterial | null = null;

  private tetherMesh: THREE.Mesh | null = null;
  private tetherMat: THREE.MeshBasicMaterial | null = null;

  private alienGroup: THREE.Group | null = null;
  private alienRing: THREE.Mesh | null = null;
  private alienCoreMat: THREE.MeshBasicMaterial | null = null;
  private alienPos = new THREE.Vector3();

  private shieldMesh: THREE.Mesh | null = null;
  private shieldMat: THREE.MeshBasicMaterial | null = null;

  private mines: EnergyMineEntity[] = [];
  private laserTowers: LaserTowerEntity[] = [];
  private turretPulseBolts: TurretPulseBoltEntity[] = [];
  private fakeSignals: FakeSignalEntity[] = [];
  private decoys: DecoyFlareEntity[] = [];

  private flareGeo = new THREE.OctahedronGeometry(1.15, 0);
  private flareMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  private boltCoreGeo = new THREE.CylinderGeometry(0.28, 0.28, 6.2, 8);
  private boltGlowGeo = new THREE.CylinderGeometry(0.68, 0.68, 7.2, 8);
  private boltCoreMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4, toneMapped: false });
  private boltGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff2e3b,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });

  constructor() {
    this.root.name = 'cargo_heist_root';
    this.boltCoreGeo.rotateX(Math.PI / 2);
    this.boltGlowGeo.rotateX(Math.PI / 2);
  }

  public rebuildForMission(
    mission: CargoMissionDef,
    spline: THREE.CatmullRomCurve3
  ): void {
    this.clearDynamicEntities();

    const rand = seededRand(mission.index * 9173 + 31);
    const cargoDef = getCargoTypeDef(mission.cargoType);
    const cargoColor = cargoDef.colorHex;
    this.cargoBaseColor = cargoColor;

    // 1. Sample Orbital Cargo Docking Port position cleanly along the main flight corridor
    this.sampleCorridorPoint(
      spline,
      mission.cargoSpawnT,
      (rand() - 0.5) * 6,
      -2.2,
      this.cargoSpawnPos
    );
    this.cargoWorldPos.copy(this.cargoSpawnPos);

    const clampedSpawnT = Math.min(0.985, Math.max(0.015, mission.cargoSpawnT));
    spline.getTangentAt(clampedSpawnT, _tan).normalize();
    _right.crossVectors(_tan, WORLD_UP).normalize();
    _up.crossVectors(_right, _tan).normalize();

    const portGroup = this.buildCargoDockingPort(cargoColor);
    portGroup.position.copy(this.cargoSpawnPos);
    _lookMat.makeBasis(_right, _up, _tan);
    portGroup.quaternion.setFromRotationMatrix(_lookMat);
    this.root.add(portGroup);
    this.portGroup = portGroup;

    // 2. AAA+ Visually Distinct Levitating Cargo Container hovering above the floating square stop platform
    const builtCargo = buildTypedCargoContainer(mission.cargoType, cargoColor);
    builtCargo.group.position.set(
      this.cargoSpawnPos.x,
      this.cargoSpawnPos.y + 4.8,
      this.cargoSpawnPos.z
    );
    builtCargo.group.quaternion.copy(portGroup.quaternion);
    this.root.add(builtCargo.group);
    this.cargoGroup = builtCargo.group;
    this.cargoCoreMat = builtCargo.coreMat;
    this.cargoTrimMat = builtCargo.trimMat;
    this.cargoRing = builtCargo.haloRing;
    this.cargoRingMat = builtCargo.haloRingMat;
    this.cargoSecretBadge = builtCargo.secretBadge;

    // 3. Softened, Sleek GTA-Style 3D Pulsing Downward Arrow Marker
    const gtaArrow = this.buildGtaArrowMarker();
    gtaArrow.position.set(this.cargoSpawnPos.x, this.cargoSpawnPos.y + 27, this.cargoSpawnPos.z);
    this.root.add(gtaArrow);
    this.gtaArrowGroup = gtaArrow;

    // 4. Pulsing RED Carrier Highlight Ring (wraps around whichever rival ship stole the cargo!)
    const carrierAlertMat = new THREE.MeshBasicMaterial({
      color: 0xff1738,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const carrierAlertRing = new THREE.Mesh(
      new THREE.TorusGeometry(6.4, 0.42, 8, 32),
      carrierAlertMat
    );
    carrierAlertRing.rotation.x = Math.PI / 2;
    carrierAlertRing.visible = false;
    this.root.add(carrierAlertRing);
    this.carrierAlertRing = carrierAlertRing;
    this.carrierAlertMat = carrierAlertMat;

    // 5. Towing Tether Beam (connects carrier craft to towed container)
    const tetherMat = new THREE.MeshBasicMaterial({
      color: cargoColor,
      transparent: true,
      opacity: 0.78,
    });
    const tether = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1, 6), tetherMat);
    tether.visible = false;
    this.root.add(tether);
    this.tetherMesh = tether;
    this.tetherMat = tetherMat;

    // 6. Player Energy Shield Bubble
    const shieldMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const shield = new THREE.Mesh(new THREE.SphereGeometry(5.6, 24, 18), shieldMat);
    const shieldRing = new THREE.Mesh(
      new THREE.TorusGeometry(5.75, 0.08, 8, 36),
      new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    shieldRing.rotation.x = Math.PI / 2;
    shield.add(shieldRing);
    shield.visible = false;
    this.root.add(shield);
    this.shieldMesh = shield;
    this.shieldMat = shieldMat;

    // 7. Glowing Energy Mines along the escape corridor (t = 0.28..0.88)
    const mineBodyGeo = new THREE.IcosahedronGeometry(2.3, 0);
    const mineRingGeo = new THREE.TorusGeometry(4.2, 0.14, 6, 20);
    const mineCount = Math.min(18, Math.max(0, mission.mineCount));
    for (let i = 0; i < mineCount; i++) {
      const frac = (i + 0.5) / Math.max(1, mineCount);
      const t = 0.27 + frac * 0.61;
      const offX = (rand() - 0.5) * 52;
      const offY = (rand() - 0.5) * 22;
      const pos = new THREE.Vector3();
      this.sampleCorridorPoint(spline, t, offX, offY, pos);

      const g = new THREE.Group();
      g.position.copy(pos);
      const body = new THREE.Mesh(
        mineBodyGeo,
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xf43f5e : 0xf97316 })
      );
      g.add(body);
      const ring = new THREE.Mesh(
        mineRingGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfda4af,
          transparent: true,
          opacity: 0.72,
        })
      );
      g.add(ring);
      this.root.add(g);

      this.mines.push({
        group: g,
        ring,
        pos: pos.clone(),
        basePos: pos.clone(),
        t,
        phase: rand() * Math.PI * 2,
        detonated: false,
      });
    }

    // 8. AAA+ Levitating Anti-Grav Orbital Pulse-Bolt Turrets (NOT lighthouse towers, NO continuous lasers!)
    const tex = getStationPbrTextures();
    const towerCount = Math.min(4, Math.max(0, mission.laserTowerCount));
    for (let i = 0; i < towerCount; i++) {
      const frac = (i + 0.5) / Math.max(1, towerCount);
      const t = towerCount === 1 ? 0.48 : 0.36 + frac * 0.48;
      const side = i % 2 === 0 ? -1 : 1;
      const offX = side * (32 + rand() * 14);
      const offY = -4 + rand() * 14;
      const basePos = new THREE.Vector3();
      this.sampleCorridorPoint(spline, t, offX, offY, basePos);

      const builtTurret = this.buildLevitatingPulseTurret(i + 1, basePos, t, rand() * Math.PI * 2, tex);
      this.root.add(builtTurret.group);
      this.root.add(builtTurret.beam);
      this.laserTowers.push(builtTurret);
    }

    // 9. Fake Signal Decoys (solid amber beacon core — zero wireframe!)
    const fakeCount = Math.min(4, Math.max(0, mission.fakeSignalCount));
    for (let i = 0; i < fakeCount; i++) {
      const t = Math.max(0.08, mission.cargoSpawnT - 0.055 + i * 0.036);
      const side = i % 2 === 0 ? 1 : -1;
      const pos = new THREE.Vector3();
      this.sampleCorridorPoint(spline, t, side * (24 + i * 4), (rand() - 0.5) * 10, pos);

      const g = new THREE.Group();
      g.position.copy(pos);
      const pod = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.85, 0),
        new THREE.MeshStandardMaterial({
          color: 0x334155,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.7,
          metalness: 0.7,
          roughness: 0.28,
        })
      );
      g.add(pod);
      const fakeBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 1.8, 105, 8, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.18,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      fakeBeam.position.y = 52;
      g.add(fakeBeam);
      this.root.add(g);

      this.fakeSignals.push({
        group: g,
        pos,
        t,
        cleared: false,
      });
    }

    // 10. Glowing Alien Creature Bio-Signal Node (discoverable in flight!)
    const creature = getAlienById(mission.creatureId);
    const bioColor = creature ? new THREE.Color(creature.glowColor).getHex() : 0x34d399;
    const alienT = 0.44 + (mission.index % 5) * 0.055;
    const alienSide = mission.index % 2 === 0 ? 1 : -1;
    this.sampleCorridorPoint(spline, alienT, alienSide * 22, 5 + (mission.index % 3) * 3, this.alienPos);

    const alienGroup = new THREE.Group();
    alienGroup.position.copy(this.alienPos);

    const alienCoreMat = new THREE.MeshBasicMaterial({
      color: bioColor,
      transparent: true,
      opacity: 0.92,
    });
    const alienCore = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4, 0), alienCoreMat);
    alienGroup.add(alienCore);

    const alienRing = new THREE.Mesh(
      new THREE.TorusGeometry(5.6, 0.2, 8, 28),
      new THREE.MeshBasicMaterial({
        color: bioColor,
        transparent: true,
        opacity: 0.78,
      })
    );
    alienGroup.add(alienRing);

    const alienHalo = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 3.0, 95, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: bioColor,
        transparent: true,
        opacity: 0.17,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    alienHalo.position.y = 44;
    alienGroup.add(alienHalo);

    this.root.add(alienGroup);
    this.alienGroup = alienGroup;
    this.alienRing = alienRing;
    this.alienCoreMat = alienCoreMat;
  }

  /**
   * AAA+ Levitating Anti-Grav Orbital Combat Drone Turret:
   * - Hovers gently in open space with a glowing cyan/crimson anti-grav repulsor ring underneath (NO ground pylon!)
   * - Faceted carbon-titanium armored drone shell + glowing target sensor eye
   * - Articulated twin rapid-fire rail-blaster barrels that fire glowing plasma pulse bolts ("тюф, тюф, тюф")
   */
  private buildLevitatingPulseTurret(
    id: number,
    basePos: THREE.Vector3,
    t: number,
    hoverPhase: number,
    tex: ReturnType<typeof getStationPbrTextures>
  ): LaserTowerEntity {
    const g = new THREE.Group();
    g.name = `defense-turret-${id}`;
    g.userData.levitatingTurret = true;
    g.position.copy(basePos);

    const armorMat = new THREE.MeshStandardMaterial({
      color: 0x263448,
      map: tex.turretAlbedo,
      bumpMap: tex.hullBump,
      bumpScale: 0.14,
      metalness: 0.86,
      roughness: 0.24,
    });
    const gunmetalMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.88,
      roughness: 0.2,
    });
    const accentGlowMat = new THREE.MeshBasicMaterial({ color: 0xff2d48, toneMapped: false });
    const repulsorMat = new THREE.MeshBasicMaterial({
      color: 0x38f2ff,
      transparent: true,
      opacity: 0.88,
      toneMapped: false,
    });

    // Lower hovering anti-grav repulsor ring & saucer skirt
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 3.2, 1.8, 12), armorMat);
    skirt.position.y = -2.2;
    g.add(skirt);

    const repulsorRing = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.36, 8, 28), repulsorMat);
    repulsorRing.rotation.x = Math.PI / 2;
    repulsorRing.position.y = -3.35;
    g.add(repulsorRing);

    // Subtle glowing anti-grav thruster halo beneath the hovering drone
    if (tex.glowHalo) {
      const hoverSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tex.glowHalo,
          color: 0x38f2ff,
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      hoverSprite.position.y = -4.0;
      hoverSprite.scale.set(11, 11, 1);
      g.add(hoverSprite);
    }

    // 4 outer armored stabilizing wing-fins around the hovering hull
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 3.4), gunmetalMat);
      fin.position.set(Math.cos(a) * 4.7, -1.2, Math.sin(a) * 4.7);
      fin.rotation.y = -a;
      g.add(fin);
    }

    // Articulated rotating combat turret head (tracks player smoothly)
    const turretHead = new THREE.Group();
    turretHead.position.y = 0.6;

    const coreHull = new THREE.Mesh(new THREE.OctahedronGeometry(3.4, 1), armorMat);
    coreHull.scale.set(1.15, 0.78, 1.25);
    turretHead.add(coreHull);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.85, 0.9), accentGlowMat);
    visor.position.set(0, 0.55, 3.35);
    turretHead.add(visor);

    // Armored dorsal radar crest
    const crest = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.3, 4.4), gunmetalMat);
    crest.position.set(0, 2.3, -0.3);
    turretHead.add(crest);

    const muzzleFlashMats: THREE.MeshBasicMaterial[] = [];
    const muzzleLeft = new THREE.Object3D();
    const muzzleRight = new THREE.Object3D();

    for (const [idx, sx] of [-2.4, 2.4].entries()) {
      // Side weapon pod housing
      const pod = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.6, 3.8), armorMat);
      pod.position.set(sx, -0.1, 1.6);
      turretHead.add(pod);

      // Twin elongated rail-blaster barrel
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 6.2, 10), gunmetalMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(sx, -0.1, 5.4);
      turretHead.add(barrel);

      // Glowing accelerator coil ring along barrel
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.11, 6, 16), accentGlowMat);
      coil.position.set(sx, -0.1, 6.6);
      turretHead.add(coil);

      // Illuminated muzzle flash orb (pulses bright white-orange on each "тюф!" shot)
      const flashMat = new THREE.MeshBasicMaterial({
        color: 0xff3b47,
        transparent: true,
        opacity: 0.85,
        toneMapped: false,
      });
      muzzleFlashMats.push(flashMat);
      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.66, 10, 8), flashMat);
      muzzle.position.set(sx, -0.1, 8.6);
      turretHead.add(muzzle);

      if (idx === 0) {
        muzzleLeft.position.set(sx, -0.1, 8.8);
        turretHead.add(muzzleLeft);
      } else {
        muzzleRight.position.set(sx, -0.1, 8.8);
        turretHead.add(muzzleRight);
      }
    }

    g.add(turretHead);

    // Hidden compatibility beam placeholder (turrets shoot glowing discrete pulse bolts, NOT continuous beams!)
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xff2d55,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 6), beamMat);
    beam.visible = false;

    return {
      id,
      group: g,
      turretHead,
      repulsorRing,
      muzzleFlashMats,
      muzzleLeft,
      muzzleRight,
      basePos: basePos.clone(),
      emitterPos: basePos.clone().add(new THREE.Vector3(0, 0.6, 0)),
      hoverPhase,
      fireCooldown: 0.25 + (id % 3) * 0.14,
      barrelToggle: false,
      muzzleFlashTimer: 0,
      t,
      beam,
      beamMat,
      alive: true,
    };
  }

  /**
   * AAA+ Floating Square Orbital Stop Platform ("остановка" without stopping the ship!).
   * Sleek open flat square hover-deck with beveled titanium perimeter, corner repulsor thrusters,
   * glowing levitation emitter core, and rotating holographic stunt capture frame surrounding the levitating cargo.
   */
  private buildCargoDockingPort(cargoColor: number): THREE.Group {
    const tex = getStationPbrTextures();
    const port = new THREE.Group();
    port.name = 'cargo-docking-port';

    const platformDeckMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.deckAlbedo,
      bumpMap: tex.deckBump ?? tex.hullBump,
      bumpScale: 0.22,
      metalness: 0.72,
      roughness: 0.3,
    });
    const hullArmorMat = new THREE.MeshStandardMaterial({
      color: 0x3b4d68,
      map: tex.hullAlbedo,
      bumpMap: tex.hullBump,
      bumpScale: 0.18,
      metalness: 0.84,
      roughness: 0.26,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.9,
      roughness: 0.2,
    });
    const cyanGlowMat = new THREE.MeshBasicMaterial({ color: 0x38f2ff, toneMapped: false });
    const amberGlowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, toneMapped: false });

    // 1. Wide open floating square armored deck (34 x 34 units, zero blocking overhead walls!)
    const mainSlab = new THREE.Mesh(new THREE.BoxGeometry(34, 1.8, 34), platformDeckMat);
    mainSlab.position.set(0, -1.6, 0);
    port.add(mainSlab);

    const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(26, 2.2, 26), hullArmorMat);
    lowerHull.position.set(0, -3.5, 0);
    port.add(lowerHull);

    // 4 beveled perimeter side bumper rails with thin futuristic light strips
    for (const dir of [
      { x: 0, z: 17.2, rx: 0, ry: 0, w: 30, d: 1.5 },
      { x: 0, z: -17.2, rx: 0, ry: 0, w: 30, d: 1.5 },
      { x: 17.2, z: 0, rx: 0, ry: Math.PI / 2, w: 30, d: 1.5 },
      { x: -17.2, z: 0, rx: 0, ry: Math.PI / 2, w: 30, d: 1.5 },
    ]) {
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(dir.w, 1.25, dir.d), hullArmorMat);
      bumper.position.set(dir.x, -0.9, dir.z);
      bumper.rotation.set(dir.rx, dir.ry, 0);
      port.add(bumper);

      const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(dir.w - 6, 0.28, 0.35), cyanGlowMat);
      ledStrip.position.set(dir.x * 0.96, -0.15, dir.z * 0.96);
      ledStrip.rotation.set(dir.rx, dir.ry, 0);
      port.add(ledStrip);
    }

    // 4 Corner Hover Repulsor Pods + sleek beacon pylons + anti-grav cyan thruster halos
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const cx = sx * 15.8;
        const cz = sz * 15.8;

        const pod = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 3.2, 8), hullArmorMat);
        pod.position.set(cx, -2.4, cz);
        port.add(pod);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.9, 3.8), trimMat);
        cap.position.set(cx, -0.5, cz);
        port.add(cap);

        const nozzleRing = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.24, 8, 20), cyanGlowMat);
        nozzleRing.rotation.x = Math.PI / 2;
        nozzleRing.position.set(cx, -4.1, cz);
        port.add(nozzleRing);

        // Sleek low corner beacon stanchion (leaves sky 100% open for high-speed stunt flyby!)
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 4.6, 8), trimMat);
        post.position.set(sx * 14.5, 1.9, sz * 14.5);
        port.add(post);

        const strobeMat = new THREE.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false });
        const strobe = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), strobeMat);
        strobe.position.set(sx * 14.5, 4.6, sz * 14.5);
        port.add(strobe);
        this.portTowerStrobes.push(strobeMat);
      }
    }

    // Central Magnetic Levitation Emitter Pad (projects soft tractor field upward to levitating cargo)
    const emitterRim = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.8, 0.85, 8), trimMat);
    emitterRim.position.set(0, -0.35, 0);
    port.add(emitterRim);

    const reactorRing = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.34, 8, 32), cyanGlowMat);
    reactorRing.rotation.x = Math.PI / 2;
    reactorRing.position.set(0, -0.05, 0);
    port.add(reactorRing);
    this.portReactorRing = reactorRing;

    // Holographic levitation glow beam cone under the hovering cargo
    const beamMat = new THREE.MeshBasicMaterial({
      color: cargoColor,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const liftBeam = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 5.2, 6.2, 16, 1, true), beamMat);
    liftBeam.position.set(0, 2.8, 0);
    port.add(liftBeam);

    // Floating holographic Stunt Capture Ring framing the levitating cargo (signals trick required!)
    const dockingPadMat = new THREE.MeshBasicMaterial({
      color: cargoColor,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const dockingPadRing = new THREE.Mesh(new THREE.TorusGeometry(9.2, 0.34, 10, 48), dockingPadMat);
    dockingPadRing.position.set(0, 4.8, 0);
    port.add(dockingPadRing);
    this.dockingPadRing = dockingPadRing;
    this.dockingPadMat = dockingPadMat;

    // 4 sleek diamond chevron markers around the stunt ring (instant readability at high speed)
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      const tick = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), amberGlowMat);
      tick.position.set(Math.cos(a) * 10.6, Math.sin(a) * 10.6, 0);
      dockingPadRing.add(tick);
    }

    return port;
  }

  /**
   * Softened, Sleek Translucent GTA-Style 3D Downward Cargo Arrow:
   * - Smooth curved rounded LatheGeometry arrow body (children[0], zero harsh boxy edges!)
   * - Soft concentric floating halo rings + additive radial glow sprite
   */
  private buildGtaArrowMarker(): THREE.Group {
    const tex = getStationPbrTextures();
    const group = new THREE.Group();
    group.name = 'cargo-gta-arrow';

    const arrowMat = new THREE.MeshBasicMaterial({
      color: 0xffe46b,
      transparent: true,
      opacity: 0.86,
      toneMapped: false,
    });
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x5eead4,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });

    // Smooth curved rounded downward arrow pointer (28-segment LatheGeometry — zero sharp boxy pyramid!)
    const profile: THREE.Vector2[] = [
      new THREE.Vector2(0.01, -5.8),
      new THREE.Vector2(0.62, -5.0),
      new THREE.Vector2(1.95, -3.1),
      new THREE.Vector2(3.35, -1.1),
      new THREE.Vector2(3.45, -0.35),
      new THREE.Vector2(2.8, 0.25),
      new THREE.Vector2(1.42, 0.35),
      new THREE.Vector2(1.38, 4.9),
      new THREE.Vector2(1.05, 5.7),
      new THREE.Vector2(0.01, 6.0),
    ];
    const smoothArrowGeo = new THREE.LatheGeometry(profile, 28);
    const arrowMesh = new THREE.Mesh(smoothArrowGeo, arrowMat);
    group.add(arrowMesh); // children[0] keeps material contract for tests!

    // Soft translucent concentric pulse rings around the arrow waist
    const halo = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.22, 10, 36), haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = -0.5;
    group.add(halo);

    const outerHalo = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.12, 8, 36), haloMat);
    outerHalo.rotation.x = Math.PI / 2;
    outerHalo.position.y = -1.6;
    group.add(outerHalo);

    // Soft additive radial aura sprite behind the smooth arrow
    const glowSpriteMat = new THREE.SpriteMaterial({
      map: tex.glowHalo,
      color: 0xffe46b,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const glowSprite = new THREE.Sprite(glowSpriteMat);
    glowSprite.scale.set(22, 22, 1);
    group.add(glowSprite);

    this.gtaArrowMat = arrowMat;
    this.gtaArrowHaloMat = haloMat;
    this.gtaArrowGlowSpriteMat = glowSpriteMat;
    return group;
  }

  public resetRun(): void {
    this.cargoWorldPos.set(
      this.cargoSpawnPos.x,
      this.cargoSpawnPos.y + 4.8,
      this.cargoSpawnPos.z
    );
    if (this.cargoGroup) {
      this.cargoGroup.visible = true;
      this.cargoGroup.position.copy(this.cargoWorldPos);
      if (this.portGroup) {
        this.cargoGroup.quaternion.copy(this.portGroup.quaternion);
      }
    }
    if (this.cargoCoreMat) this.cargoCoreMat.color.setHex(this.cargoBaseColor);
    if (this.cargoTrimMat) this.cargoTrimMat.color.setHex(this.cargoBaseColor);
    if (this.cargoRingMat) this.cargoRingMat.color.setHex(this.cargoBaseColor);
    if (this.cargoSecretBadge) this.cargoSecretBadge.visible = true;
    if (this.gtaArrowGroup) {
      this.gtaArrowGroup.visible = true;
      this.gtaArrowGroup.position.set(
        this.cargoSpawnPos.x,
        this.cargoSpawnPos.y + 27,
        this.cargoSpawnPos.z
      );
    }
    if (this.gtaArrowMat) this.gtaArrowMat.color.setHex(0xffe46b);
    if (this.gtaArrowHaloMat) this.gtaArrowHaloMat.color.setHex(0x5eead4);
    if (this.gtaArrowGlowSpriteMat) this.gtaArrowGlowSpriteMat.color.setHex(0xffe46b);
    if (this.carrierAlertRing) this.carrierAlertRing.visible = false;
    if (this.tetherMesh) this.tetherMesh.visible = false;
    if (this.shieldMesh) this.shieldMesh.visible = false;
    for (const m of this.mines) {
      m.detonated = false;
      m.group.visible = true;
      m.pos.copy(m.basePos);
      m.group.position.copy(m.basePos);
    }
    for (const t of this.laserTowers) {
      t.alive = true;
      t.group.visible = true;
      t.group.position.copy(t.basePos);
      t.emitterPos.copy(t.basePos).add(new THREE.Vector3(0, 0.6, 0));
      t.beam.visible = false;
      t.fireCooldown = 0.25 + (t.id % 3) * 0.14;
      t.muzzleFlashTimer = 0;
    }
    this.clearPulseBolts();
    for (const f of this.fakeSignals) {
      f.cleared = false;
      f.group.visible = true;
    }
    for (const d of this.decoys) {
      this.root.remove(d.mesh);
    }
    this.decoys = [];
    if (this.alienGroup) this.alienGroup.visible = true;
  }

  private clearPulseBolts(): void {
    for (const b of this.turretPulseBolts) {
      this.root.remove(b.group);
    }
    this.turretPulseBolts = [];
  }

  public triggerDecoyVisual(playerPos: THREE.Vector3, playerQuat: THREE.Quaternion): void {
    _back.set(0, 0, 1).applyQuaternion(playerQuat).normalize();
    for (let i = 0; i < 4; i++) {
      const mesh = new THREE.Mesh(this.flareGeo, this.flareMat);
      mesh.position.copy(playerPos).addScaledVector(_back, 5 + i * 2);
      const spreadX = (i - 1.5) * 18;
      const spreadY = (i % 2 === 0 ? 1 : -1) * 10;
      const vel = _back.clone().multiplyScalar(55).add(new THREE.Vector3(spreadX, spreadY, 0));
      this.root.add(mesh);
      this.decoys.push({ mesh, vel, life: 2.3 });
    }
  }

  public update(
    dt: number,
    elapsedSec: number,
    state: CargoHeistState,
    playerPos: THREE.Vector3 | null,
    playerQuat: THREE.Quaternion | null,
    carrierRivalPos: THREE.Vector3 | null,
    carrierRivalQuat: THREE.Quaternion | null
  ): CargoSceneUpdateResult {
    let turretShotsFired = 0;
    let turretBoltHitPlayer = false;

    // 0. Pulse Orbital Docking Port tower strobes, spinning reactor ring & bay cradle docking progress ring
    const strobeOn = Math.sin(elapsedSec * 5.2) > 0.15;
    for (const st of this.portTowerStrobes) {
      st.color.setHex(strobeOn ? 0xff3b30 : 0x5c1010);
    }
    if (this.portReactorRing) {
      this.portReactorRing.rotation.z = elapsedSec * 1.4;
    }
    if (this.dockingPadRing && this.dockingPadMat) {
      if (state.holder === 'world') {
        const grabScale = state.phase === 'grab' ? 1 + (state.grapplePct / 100) * 0.26 : 1 + Math.sin(elapsedSec * 2.6) * 0.04;
        this.dockingPadRing.scale.setScalar(grabScale);
        this.dockingPadRing.rotation.z = elapsedSec * (state.phase === 'grab' ? 2.4 : 0.75);
        this.dockingPadMat.color.setHex(state.phase === 'grab' ? 0x34f5a8 : this.cargoBaseColor);
        this.dockingPadMat.opacity =
          state.phase === 'grab' ? 0.98 : 0.68 + Math.sin(elapsedSec * 3.8) * 0.18;
      } else {
        this.dockingPadRing.scale.setScalar(1);
        this.dockingPadMat.color.setHex(0x334155);
        this.dockingPadMat.opacity = 0.28;
      }
    }

    // 1. Update Cargo Container Position, Softened GTA Arrow & Red-Flashing Rival Carrier Alert
    if (this.cargoGroup) {
      if (this.cargoSecretBadge) {
        this.cargoSecretBadge.position.y = 4.8 + Math.sin(elapsedSec * 3.2) * 0.35;
      }
      if (state.holder === 'world') {
        // LEVITATING smoothly above the floating square orbital stop platform (X/Z anchored, gentle hover bob!)
        const hoverY = 4.8 + Math.sin(elapsedSec * 2.8) * 0.95;
        this.cargoWorldPos.set(
          this.cargoSpawnPos.x,
          this.cargoSpawnPos.y + hoverY,
          this.cargoSpawnPos.z
        );
        this.cargoGroup.position.copy(this.cargoWorldPos);
        if (this.portGroup) {
          this.cargoGroup.quaternion.copy(this.portGroup.quaternion);
          this.cargoGroup.rotateY(elapsedSec * 0.65);
        }
        if (this.cargoCoreMat) this.cargoCoreMat.color.setHex(this.cargoBaseColor);
        if (this.cargoTrimMat) this.cargoTrimMat.color.setHex(this.cargoBaseColor);
        if (this.cargoRingMat) this.cargoRingMat.color.setHex(this.cargoBaseColor);
        if (this.tetherMesh) this.tetherMesh.visible = false;
        if (this.carrierAlertRing) this.carrierAlertRing.visible = false;

        if (this.gtaArrowGroup) {
          this.gtaArrowGroup.visible = true;
          this.gtaArrowGroup.position.set(
            this.cargoSpawnPos.x,
            this.cargoSpawnPos.y + 28 + Math.sin(elapsedSec * 3.8) * 2.1,
            this.cargoSpawnPos.z
          );
          this.gtaArrowGroup.rotation.y = elapsedSec * 1.8;
          this.gtaArrowGroup.scale.setScalar(1.0);
        }
        if (this.gtaArrowMat) {
          this.gtaArrowMat.color.setHex(state.phase === 'grab' ? 0x34f5a8 : 0xffe46b);
        }
        if (this.gtaArrowHaloMat) {
          this.gtaArrowHaloMat.color.setHex(0x5eead4);
        }
        if (this.gtaArrowGlowSpriteMat) {
          this.gtaArrowGlowSpriteMat.color.setHex(state.phase === 'grab' ? 0x34f5a8 : 0xffe46b);
          this.gtaArrowGlowSpriteMat.opacity = 0.42 + Math.sin(elapsedSec * 3.8) * 0.1;
        }
      } else if (state.holder === 'player' && playerPos && playerQuat) {
        _back.set(0, 0, 1).applyQuaternion(playerQuat).normalize();
        this.cargoWorldPos.copy(playerPos).addScaledVector(_back, 11.2);
        this.cargoWorldPos.y -= 1.4;
        this.cargoGroup.position.copy(this.cargoWorldPos);
        this.cargoGroup.quaternion.copy(playerQuat);
        if (this.cargoCoreMat) this.cargoCoreMat.color.setHex(this.cargoBaseColor);
        if (this.cargoTrimMat) this.cargoTrimMat.color.setHex(this.cargoBaseColor);
        if (this.cargoRingMat) this.cargoRingMat.color.setHex(this.cargoBaseColor);
        if (this.gtaArrowGroup) this.gtaArrowGroup.visible = false;
        if (this.carrierAlertRing) this.carrierAlertRing.visible = false;
        this.orientBeam(this.tetherMesh, playerPos, this.cargoWorldPos);
        if (this.tetherMat) {
          this.tetherMat.color.setHex(this.cargoBaseColor);
          this.tetherMat.opacity = state.stealPressure > 20 ? 0.95 : 0.72;
        }
      } else if (state.holder === 'rival' && carrierRivalPos && carrierRivalQuat) {
        _back.set(0, 0, 1).applyQuaternion(carrierRivalQuat).normalize();
        this.cargoWorldPos.copy(carrierRivalPos).addScaledVector(_back, 9.2);
        this.cargoGroup.position.copy(this.cargoWorldPos);
        this.cargoGroup.quaternion.copy(carrierRivalQuat);

        const flashHigh = Math.sin(elapsedSec * 14.0) > 0;
        const redColor = flashHigh ? 0xff1433 : 0xff7082;
        if (this.cargoCoreMat) this.cargoCoreMat.color.setHex(redColor);
        if (this.cargoTrimMat) this.cargoTrimMat.color.setHex(redColor);
        if (this.cargoRingMat) this.cargoRingMat.color.setHex(0xff1433);
        if (this.tetherMat) {
          this.tetherMat.color.setHex(0xff1433);
          this.tetherMat.opacity = 0.92;
        }
        this.orientBeam(this.tetherMesh, carrierRivalPos, this.cargoWorldPos);

        if (this.gtaArrowGroup) {
          this.gtaArrowGroup.visible = true;
          this.gtaArrowGroup.position.set(
            carrierRivalPos.x,
            carrierRivalPos.y + 15.5 + Math.sin(elapsedSec * 7.4) * 1.5,
            carrierRivalPos.z
          );
          this.gtaArrowGroup.rotation.y = elapsedSec * 3.0;
          this.gtaArrowGroup.scale.setScalar(flashHigh ? 1.06 : 0.94);
        }
        if (this.gtaArrowMat) this.gtaArrowMat.color.setHex(redColor);
        if (this.gtaArrowHaloMat) this.gtaArrowHaloMat.color.setHex(0xff1433);
        if (this.gtaArrowGlowSpriteMat) {
          this.gtaArrowGlowSpriteMat.color.setHex(0xff1433);
          this.gtaArrowGlowSpriteMat.opacity = flashHigh ? 0.56 : 0.24;
        }

        if (this.carrierAlertRing && this.carrierAlertMat) {
          this.carrierAlertRing.visible = true;
          this.carrierAlertRing.position.copy(carrierRivalPos);
          this.carrierAlertRing.rotation.z = elapsedSec * 3.0;
          this.carrierAlertRing.scale.setScalar(flashHigh ? 1.15 : 0.95);
          this.carrierAlertMat.color.setHex(redColor);
          this.carrierAlertMat.opacity = flashHigh ? 0.95 : 0.45;
        }
      }

      if (this.cargoRing) {
        this.cargoRing.rotation.z = elapsedSec * 2.0;
      }
    }

    // 2. Player Energy Shield Visual
    if (this.shieldMesh && this.shieldMat) {
      if (state.shieldActiveSec > 0 && playerPos) {
        this.shieldMesh.visible = true;
        this.shieldMesh.position.copy(playerPos);
        this.shieldMesh.rotation.y = elapsedSec * 2.5;
        this.shieldMesh.rotation.x = elapsedSec * 1.3;
        this.shieldMat.opacity = 0.22 + Math.sin(elapsedSec * 14) * 0.08;
      } else {
        this.shieldMesh.visible = false;
      }
    }

    // 3. Pulsing Energy Mines
    for (const m of this.mines) {
      if (m.detonated) continue;
      const bob = Math.sin(elapsedSec * 2.4 + m.phase) * 2.0;
      m.pos.set(m.basePos.x, m.basePos.y + bob, m.basePos.z);
      m.group.position.copy(m.pos);
      m.ring.rotation.x = elapsedSec * 2.6 + m.phase;
      m.ring.rotation.y = elapsedSec * 1.8;
    }

    // 4. Levitating Anti-Grav Pulse-Bolt Turrets (hover bobbing + rapid illuminated "тюф, тюф, тюф" shots!)
    for (const tower of this.laserTowers) {
      tower.beam.visible = false; // Zero continuous laser beam — discrete illuminated pulse bolts only!
      if (!tower.alive) continue;

      // Gentle mid-space anti-grav levitation bob & spinning repulsor halo
      const hoverY = Math.sin(elapsedSec * 2.3 + tower.hoverPhase) * 2.1;
      tower.group.position.set(tower.basePos.x, tower.basePos.y + hoverY, tower.basePos.z);
      tower.emitterPos.set(tower.basePos.x, tower.basePos.y + hoverY + 0.6, tower.basePos.z);
      tower.repulsorRing.rotation.z = elapsedSec * 3.4;

      if (tower.muzzleFlashTimer > 0) {
        tower.muzzleFlashTimer = Math.max(0, tower.muzzleFlashTimer - dt);
        const flashColor = tower.muzzleFlashTimer > 0.04 ? 0xfff3a8 : 0xff3b47;
        for (const fm of tower.muzzleFlashMats) fm.color.setHex(flashColor);
      }

      if (playerPos) {
        const d2 = tower.emitterPos.distanceToSquared(playerPos);
        if (d2 < 460 * 460) {
          tower.turretHead.lookAt(playerPos);
        }
        // Fire rapid illuminated plasma pulse bolts when player is in engagement range!
        if (d2 < 340 * 340 && d2 > 22 * 22) {
          tower.fireCooldown -= dt;
          if (tower.fireCooldown <= 0) {
            tower.fireCooldown = 0.42;
            tower.barrelToggle = !tower.barrelToggle;
            tower.muzzleFlashTimer = 0.11;
            const muzzleObj = tower.barrelToggle ? tower.muzzleLeft : tower.muzzleRight;
            tower.group.updateMatrixWorld(true);
            muzzleObj.getWorldPosition(_muzzleWorld);
            this.spawnTurretPulseBolt(_muzzleWorld, playerPos);
            turretShotsFired++;
          }
        }
      }
    }

    // 4b. Advance glowing pulse bolts through space & check dodgeable hit against player
    for (let i = this.turretPulseBolts.length - 1; i >= 0; i--) {
      const bolt = this.turretPulseBolts[i];
      bolt.life -= dt;
      bolt.group.position.addScaledVector(bolt.vel, dt);
      if (playerPos && bolt.group.position.distanceToSquared(playerPos) < 5.2 * 5.2) {
        turretBoltHitPlayer = true;
        this.root.remove(bolt.group);
        this.turretPulseBolts.splice(i, 1);
        continue;
      }
      if (bolt.life <= 0) {
        this.root.remove(bolt.group);
        this.turretPulseBolts.splice(i, 1);
      }
    }

    // 5. Fake Signal Decoys fade when player gets close
    for (const f of this.fakeSignals) {
      if (f.cleared) continue;
      f.group.rotation.y = elapsedSec * 3.2;
      if (playerPos && f.pos.distanceToSquared(playerPos) < 52 * 52) {
        f.cleared = true;
        f.group.visible = false;
      }
    }

    // 6. Alien Bio-Signal Node Animation
    if (this.alienGroup && this.alienRing) {
      this.alienGroup.position.y = this.alienPos.y + Math.sin(elapsedSec * 2.2) * 1.8;
      this.alienRing.rotation.x = elapsedSec * 1.9;
      this.alienRing.rotation.y = elapsedSec * 1.3;
      if (this.alienCoreMat && state.alienScanned) {
        this.alienCoreMat.color.setHex(0xfde047);
        this.alienCoreMat.opacity = 0.55;
      }
    }

    // 7. Decoy Flare Orbs
    for (let i = this.decoys.length - 1; i >= 0; i--) {
      const d = this.decoys[i];
      d.life -= dt;
      d.mesh.position.addScaledVector(d.vel, dt);
      d.mesh.rotation.x += dt * 7;
      d.mesh.rotation.y += dt * 5;
      const sc = Math.max(0.1, d.life / 2.3);
      d.mesh.scale.setScalar(sc);
      if (d.life <= 0) {
        this.root.remove(d.mesh);
        this.decoys.splice(i, 1);
      }
    }

    return { turretShotsFired, turretBoltHitPlayer };
  }

  private spawnTurretPulseBolt(origin: THREE.Vector3, targetPos: THREE.Vector3): void {
    const boltGroup = new THREE.Group();
    boltGroup.position.copy(origin);
    boltGroup.add(new THREE.Mesh(this.boltCoreGeo, this.boltCoreMat));
    boltGroup.add(new THREE.Mesh(this.boltGlowGeo, this.boltGlowMat));

    // Slight realistic scatter so bolts are exciting, vivid, and dodgeable by maneuvering!
    const dir = _dir.subVectors(targetPos, origin).normalize();
    dir.x += (Math.random() - 0.5) * 0.045;
    dir.y += (Math.random() - 0.5) * 0.045;
    dir.normalize();
    boltGroup.lookAt(origin.clone().add(dir));

    this.root.add(boltGroup);
    this.turretPulseBolts.push({
      group: boltGroup,
      vel: dir.clone().multiplyScalar(275),
      life: 1.85,
    });
  }

  public getActivePulseBoltCount(): number {
    return this.turretPulseBolts.length;
  }

  public getDistToCargo(playerPos: THREE.Vector3): number {
    return playerPos.distanceTo(this.cargoWorldPos);
  }

  public isInsideCargoPortBay(pos: THREE.Vector3): boolean {
    return pos.distanceTo(this.cargoSpawnPos) <= 30;
  }

  public getCargoSpawnPos(): THREE.Vector3 {
    return this.cargoSpawnPos.clone();
  }

  public getDistToAlienNode(playerPos: THREE.Vector3): number {
    return playerPos.distanceTo(this.alienPos);
  }

  public isInLaserTowerCone(playerPos: THREE.Vector3, playerT: number): boolean {
    for (const tower of this.laserTowers) {
      if (!tower.alive) continue;
      const dt = tower.t - playerT;
      if (dt > -0.025 && dt < 0.055 && tower.emitterPos.distanceToSquared(playerPos) < 340 * 340) {
        return true;
      }
    }
    return false;
  }

  public getLiveTurrets(): LaserTowerEntity[] {
    return this.laserTowers.filter((t) => t.alive);
  }

  public getTurretById(id: number): LaserTowerEntity | null {
    return this.laserTowers.find((t) => t.id === id && t.alive) ?? null;
  }

  public findUpcomingTurret(playerT: number): LaserTowerEntity | null {
    let closest: LaserTowerEntity | null = null;
    let minDt = Infinity;
    for (const tower of this.laserTowers) {
      if (!tower.alive) continue;
      const dt = tower.t - playerT;
      if (dt > 0.006 && dt < 0.095 && dt < minDt) {
        minDt = dt;
        closest = tower;
      }
    }
    return closest;
  }

  public findBestForwardTurret(
    playerPos: THREE.Vector3,
    playerFwd: THREE.Vector3
  ): { turret: LaserTowerEntity | null; distM: number } {
    let best: LaserTowerEntity | null = null;
    let bestScore = Infinity;
    let bestDist = 0;

    for (const tower of this.laserTowers) {
      if (!tower.alive) continue;
      _dir.subVectors(tower.emitterPos, playerPos);
      const dist = _dir.length();
      if (dist < 14 || dist > 420) continue;
      const dot = _dir.normalize().dot(playerFwd);
      if (dot < 0.76) continue;
      const score = dist * (1.22 - dot);
      if (score < bestScore) {
        bestScore = score;
        best = tower;
        bestDist = Math.round(dist);
      }
    }
    return { turret: best, distM: bestDist };
  }

  public destroyTurret(id: number): THREE.Vector3 | null {
    const tower = this.laserTowers.find((t) => t.id === id);
    if (!tower || !tower.alive) return null;
    tower.alive = false;
    tower.group.visible = false;
    tower.beam.visible = false;
    return tower.emitterPos.clone();
  }

  public checkMineHit(playerPos: THREE.Vector3): THREE.Vector3 | null {
    for (const m of this.mines) {
      if (m.detonated) continue;
      if (m.pos.distanceToSquared(playerPos) < 8.6 * 8.6) {
        m.detonated = true;
        m.group.visible = false;
        return m.pos.clone();
      }
    }
    return null;
  }

  private sampleCorridorPoint(
    spline: THREE.CatmullRomCurve3,
    t: number,
    offX: number,
    offY: number,
    out: THREE.Vector3
  ): void {
    const clampedT = Math.min(0.985, Math.max(0.015, t));
    spline.getPointAt(clampedT, _pt);
    spline.getTangentAt(clampedT, _tan).normalize();
    _right.crossVectors(_tan, WORLD_UP).normalize();
    _up.crossVectors(_right, _tan).normalize();
    out.copy(_pt).addScaledVector(_right, offX).addScaledVector(_up, offY);
  }

  private orientBeam(beam: THREE.Mesh | null, a: THREE.Vector3, b: THREE.Vector3): void {
    if (!beam) return;
    _dir.subVectors(b, a);
    const len = _dir.length();
    if (len < 0.01) {
      beam.visible = false;
      return;
    }
    beam.visible = true;
    _mid.addVectors(a, b).multiplyScalar(0.5);
    beam.position.copy(_mid);
    beam.scale.set(1, len, 1);
    beam.quaternion.setFromUnitVectors(WORLD_UP, _dir.normalize());
  }

  private clearDynamicEntities(): void {
    const sharedGeos = new Set<THREE.BufferGeometry>([
      this.flareGeo,
      this.boltCoreGeo,
      this.boltGlowGeo,
    ]);
    const sharedMats = new Set<THREE.Material>([
      this.flareMat,
      this.boltCoreMat,
      this.boltGlowMat,
    ]);

    while (this.root.children.length > 0) {
      const child = this.root.children[0];
      this.root.remove(child);
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if (obj.geometry && !sharedGeos.has(obj.geometry)) obj.geometry.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => {
              if (!sharedMats.has(m)) m.dispose();
            });
          } else if (mat && !sharedMats.has(mat)) {
            mat.dispose();
          }
        }
      });
    }
    this.portGroup = null;
    this.dockingPadRing = null;
    this.dockingPadMat = null;
    this.portTowerStrobes = [];
    this.portReactorRing = null;
    this.cargoGroup = null;
    this.cargoCoreMat = null;
    this.cargoTrimMat = null;
    this.cargoRing = null;
    this.cargoRingMat = null;
    this.cargoSecretBadge = null;
    this.gtaArrowGroup = null;
    this.gtaArrowMat = null;
    this.gtaArrowHaloMat = null;
    this.gtaArrowGlowSpriteMat = null;
    this.carrierAlertRing = null;
    this.carrierAlertMat = null;
    this.tetherMesh = null;
    this.tetherMat = null;
    this.alienGroup = null;
    this.alienRing = null;
    this.alienCoreMat = null;
    this.shieldMesh = null;
    this.shieldMat = null;
    this.mines = [];
    this.laserTowers = [];
    this.turretPulseBolts = [];
    this.fakeSignals = [];
    this.decoys = [];
  }

  public dispose(): void {
    this.clearDynamicEntities();
    this.flareGeo.dispose();
    this.flareMat.dispose();
    this.boltCoreGeo.dispose();
    this.boltGlowGeo.dispose();
    this.boltCoreMat.dispose();
    this.boltGlowMat.dispose();
  }
}
