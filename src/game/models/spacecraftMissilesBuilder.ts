import * as THREE from 'three';
import type { PlaneId } from '../airCatalog';

/**
 * Metadata describing the distinct 3D geometry architecture of each ship's bespoke missile.
 * Verified by unit tests to ensure no two spacecraft share the same missile model.
 */
export interface UniqueMissileSpec {
  planeId: PlaneId;
  archetype: string;
  length: number;
  finCount: number;
  accentHex: number;
}

export const UNIQUE_MISSILE_SPECS: Record<PlaneId, UniqueMissileSpec> = {
  strizh_1: { planeId: 'strizh_1', archetype: 'ceramic_needle_dart', length: 2.05, finCount: 4, accentHex: 0x38f0ff },
  korsar_2: { planeId: 'korsar_2', archetype: 'heavy_breacher_broadhead', length: 2.15, finCount: 4, accentHex: 0xff3b5c },
  typhoon_s: { planeId: 'typhoon_s', archetype: 'forward_blade_coil_seeker', length: 1.98, finCount: 4, accentHex: 0x4ff0ff },
  yastreb_m: { planeId: 'yastreb_m', archetype: 'twin_barrel_cluster_pod', length: 1.92, finCount: 4, accentHex: 0xff5e57 },
  valkyrie_gt: { planeId: 'valkyrie_gt', archetype: 'diamond_stealth_cruise_blade', length: 2.08, finCount: 2, accentHex: 0xc084fc },
  buran_9: { planeId: 'buran_9', archetype: 'armored_siege_torpedo', length: 2.18, finCount: 4, accentHex: 0xffbe55 },
  phantom_x: { planeId: 'phantom_x', archetype: 'hypersonic_ring_lance', length: 2.32, finCount: 3, accentHex: 0x38f2ff },
  mirage_v: { planeId: 'mirage_v', archetype: 'xfin_proton_orb_torpedo', length: 2.02, finCount: 4, accentHex: 0x52b4ff },
  thunder_s: { planeId: 'thunder_s', archetype: 'tri_fin_talon_predator', length: 2.12, finCount: 3, accentHex: 0xd09eff },
  sokol_x_gold: { planeId: 'sokol_x_gold', archetype: 'omega_royal_rail_missile', length: 2.28, finCount: 6, accentHex: 0xffe074 },
};

function makeMetalMat(color: number, metalness = 0.72, roughness = 0.28, emissive = 0x000000, emissiveIntensity = 0): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    metalness,
    roughness,
    emissive: new THREE.Color(emissive),
    emissiveIntensity,
  });
}

function makeGlowMat(color: number): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color,
    toneMapped: false,
  });
}

function addSweptFin(
  group: THREE.Group,
  angleRad: number,
  radialOffset: number,
  zPos: number,
  chord: number,
  span: number,
  sweep: number,
  thickness: number,
  mat: THREE.Material
): void {
  const shape = new THREE.Shape();
  shape.moveTo(0, -chord * 0.5);
  shape.lineTo(span, -chord * 0.5 + sweep);
  shape.lineTo(span, chord * 0.5);
  shape.lineTo(0, chord * 0.5);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
  });
  // Extrude is in XY (+X span, +Y along chord, +Z thickness) -> map +Y to +Z (aft) and +X to radial out
  geo.translate(0, 0, -thickness * 0.5);
  geo.rotateX(Math.PI / 2);

  const fin = new THREE.Mesh(geo, mat);
  const holder = new THREE.Group();
  holder.position.set(0, 0, zPos);
  holder.rotation.z = angleRad;
  fin.position.set(radialOffset, 0, 0);
  holder.add(fin);
  group.add(holder);
}

function addNozzleGlow(group: THREE.Group, zRear: number, radius: number, glowHex: number, darkMat: THREE.Material): void {
  const shroud = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.85, radius * 1.05, 0.16, 12),
    darkMat
  );
  shroud.rotation.x = Math.PI / 2;
  shroud.position.set(0, 0, zRear + 0.05);
  group.add(shroud);

  const core = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.78, 12),
    makeGlowMat(glowHex)
  );
  core.position.set(0, 0, zRear + 0.135);
  group.add(core);
}

/**
 * Builds a genuinely unique 3D missile mesh tailored specifically to one of the 10 spacecraft.
 * Forward direction is -Z (matching aircraft orientation).
 */
export function buildUniqueSpacecraftMissile(planeId: PlaneId, scale = 1.0): THREE.Group {
  const g = new THREE.Group();
  g.name = `unique-missile-${planeId}`;
  g.userData.missileArchetype = UNIQUE_MISSILE_SPECS[planeId].archetype;

  const darkSteel = makeMetalMat(0x263143, 0.84, 0.34);

  switch (planeId) {
    // #1: Ceramic Needle Dart — ultra-slim pearl-ceramic needle + glowing cyan pulse ring + 4 swept razor fins
    case 'strizh_1': {
      const ceramic = makeMetalMat(0xe6eef7, 0.42, 0.24);
      const graphite = makeMetalMat(0x273447, 0.8, 0.32);
      const glow = makeGlowMat(0x38f0ff);

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 1.48, 14), ceramic);
      body.rotation.x = Math.PI / 2;
      g.add(body);

      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.54, 14), graphite);
      nose.rotation.x = -Math.PI / 2;
      nose.position.z = -1.01;
      g.add(nose);

      const pulseRing = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.016, 8, 18), glow);
      pulseRing.position.z = -0.35;
      g.add(pulseRing);

      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.076, 0.18, 14), graphite);
      collar.rotation.x = Math.PI / 2;
      collar.position.z = 0.42;
      g.add(collar);

      for (let i = 0; i < 4; i++) {
        addSweptFin(g, (i * Math.PI) / 2 + Math.PI / 4, 0.065, 0.56, 0.36, 0.17, 0.22, 0.016, graphite);
      }
      addNozzleGlow(g, 0.74, 0.062, 0x38f0ff, darkSteel);
      break;
    }

    // #2: Broadhead Heavy Breacher — chunky faceted crimson-nose armor-piercing warhead + dual longitudinal strakes
    case 'korsar_2': {
      const silver = makeMetalMat(0xd5e0ec, 0.65, 0.26);
      const crimson = makeMetalMat(0xd9304f, 0.55, 0.28, 0x450a18, 0.2);
      const glow = makeGlowMat(0xff4d6d);

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.092, 1.42, 8), silver);
      body.rotation.x = Math.PI / 2;
      g.add(body);

      // Faceted hexagonal heavy armor-piercing broadhead
      const warhead = new THREE.Mesh(new THREE.ConeGeometry(0.122, 0.52, 6), crimson);
      warhead.rotation.x = -Math.PI / 2;
      warhead.position.z = -0.94;
      g.add(warhead);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.11, 8), glow);
      band.rotation.x = Math.PI / 2;
      band.position.z = -0.52;
      g.add(band);

      // Long dorsal/ventral stabilizer rails + wide rear cruciform fins
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2;
        addSweptFin(g, ang, 0.09, 0.06, 0.84, 0.06, 0.1, 0.022, darkSteel);
        addSweptFin(g, ang + Math.PI / 4, 0.088, 0.58, 0.34, 0.21, 0.16, 0.022, crimson);
      }
      addNozzleGlow(g, 0.72, 0.082, 0xff5a6e, darkSteel);
      break;
    }

    // #3: Forward-Blade Coil Seeker — forward-swept mid-body blades + ribbed glowing aqua plasma coils
    case 'typhoon_s': {
      const cobalt = makeMetalMat(0x3a6f96, 0.72, 0.26);
      const pearl = makeMetalMat(0xb6cde0, 0.58, 0.24);
      const glow = makeGlowMat(0x4ff0ff);

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.078, 1.38, 12), cobalt);
      body.rotation.x = Math.PI / 2;
      g.add(body);

      // Glassy optical seeker dome + pointed spear tip
      const seeker = new THREE.Mesh(new THREE.SphereGeometry(0.086, 12, 10), glow);
      seeker.scale.set(1, 1, 1.65);
      seeker.position.z = -0.74;
      g.add(seeker);

      // 3 glowing plasma accelerator coils
      for (let c = 0; c < 3; c++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.094, 0.015, 8, 16), glow);
        ring.position.z = -0.34 + c * 0.22;
        g.add(ring);
      }

      // Forward-swept maneuvering blades (negative sweep!)
      for (let i = 0; i < 4; i++) {
        addSweptFin(g, (i * Math.PI) / 2 + Math.PI / 4, 0.078, 0.38, 0.42, 0.22, -0.22, 0.018, pearl);
      }
      addNozzleGlow(g, 0.70, 0.072, 0x4ff0ff, darkSteel);
      break;
    }

    // #4: Twin-Barrel Cluster Pod — side-by-side catamaran twin-warhead salvo pod in titanium shroud
    case 'yastreb_m': {
      const titanium = makeMetalMat(0x9cb1c4, 0.76, 0.26);
      const glow = makeGlowMat(0xff5e57);

      // Outer armored pod chassis bridging the two micro-missiles
      const casing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 1.12), darkSteel);
      casing.position.z = 0.04;
      g.add(casing);

      for (const side of [-0.082, 0.082]) {
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 1.44, 10), titanium);
        tube.rotation.x = Math.PI / 2;
        tube.position.x = side;
        g.add(tube);

        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.36, 10), glow);
        tip.rotation.x = -Math.PI / 2;
        tip.position.set(side, 0, -0.90);
        g.add(tip);

        const exhaust = new THREE.Mesh(new THREE.CircleGeometry(0.048, 10), glow);
        exhaust.position.set(side, 0, 0.73);
        g.add(exhaust);
      }

      // Twin outboard horizontal stub wings + upper/lower twin tail tabs
      addSweptFin(g, 0, 0.13, 0.42, 0.44, 0.14, 0.18, 0.018, titanium);
      addSweptFin(g, Math.PI, 0.13, 0.42, 0.44, 0.14, 0.18, 0.018, titanium);
      addSweptFin(g, Math.PI / 2, 0.07, 0.48, 0.32, 0.11, 0.16, 0.018, darkSteel);
      addSweptFin(g, -Math.PI / 2, 0.07, 0.48, 0.32, 0.11, 0.16, 0.018, darkSteel);
      break;
    }

    // #5: Diamond Stealth Cruise Blade — flat angular diamond fuselage (NO round cylinder!) + wide folding blade wings
    case 'valkyrie_gt': {
      const stealth = makeMetalMat(0x374c6b, 0.74, 0.26);
      const glow = makeGlowMat(0xc084fc);

      // Angular diamond-section flattened body
      const diamondBody = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 1.46, 4), stealth);
      diamondBody.rotation.x = Math.PI / 2;
      diamondBody.scale.set(1.45, 0.56, 1);
      g.add(diamondBody);

      const wedgeNose = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.52, 4), darkSteel);
      wedgeNose.rotation.x = -Math.PI / 2;
      wedgeNose.scale.set(1.45, 0.56, 1);
      wedgeNose.position.z = -0.98;
      g.add(wedgeNose);

      // Glowing violet horizontal slit sensor + wide flat stealth wings
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.04), glow);
      slit.position.set(0, 0.01, -0.78);
      g.add(slit);

      addSweptFin(g, 0, 0.11, 0.12, 0.52, 0.28, 0.28, 0.018, stealth);
      addSweptFin(g, Math.PI, 0.11, 0.12, 0.52, 0.28, 0.28, 0.018, stealth);

      // Rectangular rear stealth slit nozzle
      const rectExhaust = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.055, 0.06), glow);
      rectExhaust.position.set(0, 0, 0.75);
      g.add(rectExhaust);
      break;
    }

    // #6: Armored Siege Torpedo — thick heavy crimson-and-gold armored warhead + blast collar + boxed heavy fins
    case 'buran_9': {
      const crimsonArmor = makeMetalMat(0x8e3444, 0.68, 0.30);
      const bronze = makeMetalMat(0xc89346, 0.84, 0.24);
      const glow = makeGlowMat(0xffbe55);

      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.115, 1.44, 10), crimsonArmor);
      core.rotation.x = Math.PI / 2;
      g.add(core);

      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), bronze);
      dome.scale.set(1, 1, 1.85);
      dome.position.z = -0.72;
      g.add(dome);

      // Heavy armored octagonal blast collar mid-hull
      const blastCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.146, 0.146, 0.22, 8), darkSteel);
      blastCollar.rotation.x = Math.PI / 2;
      blastCollar.position.z = -0.25;
      g.add(blastCollar);

      const glowStrip = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.07, 10), glow);
      glowStrip.rotation.x = Math.PI / 2;
      glowStrip.position.z = 0.08;
      g.add(glowStrip);

      // 4 chunky armored stabilizer paddles
      for (let i = 0; i < 4; i++) {
        addSweptFin(g, (i * Math.PI) / 2, 0.105, 0.54, 0.44, 0.19, 0.06, 0.032, bronze);
      }
      addNozzleGlow(g, 0.74, 0.105, 0xff8a3d, darkSteel);
      break;
    }

    // #7: Hypersonic Ring Lance — extra-long ultra-thin needle spike + 4 glowing cyan halo accelerator rings + 3 tail blades
    case 'phantom_x': {
      const gunmetal = makeMetalMat(0x52647d, 0.82, 0.24);
      const silver = makeMetalMat(0xd2e2f2, 0.76, 0.20);
      const glow = makeGlowMat(0x38f2ff);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.062, 1.72, 12), gunmetal);
      shaft.rotation.x = Math.PI / 2;
      g.add(shaft);

      const needle = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.64, 12), silver);
      needle.rotation.x = -Math.PI / 2;
      needle.position.z = -1.18;
      g.add(needle);

      // Floating concentric magnetic accelerator rings!
      for (let r = 0; r < 4; r++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.105 - r * 0.008, 0.013, 8, 18), glow);
        ring.position.z = -0.62 + r * 0.34;
        g.add(ring);
      }

      // 3-way 120-degree delta razor fins
      for (let i = 0; i < 3; i++) {
        addSweptFin(g, (i * Math.PI * 2) / 3 + Math.PI / 6, 0.056, 0.62, 0.42, 0.18, 0.28, 0.014, silver);
      }
      addNozzleGlow(g, 0.88, 0.068, 0x38f2ff, darkSteel);
      break;
    }

    // #8: X-Fin Proton Orb Torpedo — luminous blue plasma orb warhead held by 4 titanium claws + dramatic X-fins
    case 'mirage_v': {
      const sapphire = makeMetalMat(0x416fa3, 0.76, 0.24);
      const pearl = makeMetalMat(0xd0e2f5, 0.64, 0.22);
      const glow = makeGlowMat(0x52b4ff);

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.082, 1.32, 12), sapphire);
      body.rotation.x = Math.PI / 2;
      body.position.z = 0.08;
      g.add(body);

      // Glowing proton plasma orb tip inside 4 pronged claws!
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.112, 14, 12), glow);
      orb.position.z = -0.72;
      g.add(orb);

      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + Math.PI / 4;
        const claw = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.028, 0.42), pearl);
        claw.position.set(Math.cos(ang) * 0.115, Math.sin(ang) * 0.115, -0.64);
        claw.rotation.z = ang;
        g.add(claw);

        // Tall X-silhouette tail wings with glowing tips
        addSweptFin(g, ang, 0.082, 0.52, 0.42, 0.26, 0.18, 0.018, pearl);
      }
      addNozzleGlow(g, 0.76, 0.078, 0x52b4ff, darkSteel);
      break;
    }

    // #9: Tri-Fin Talon Predator — triangular-cross-section fuselage + 3 spiked nose petals + 3 swept violet-edged fins
    case 'thunder_s': {
      const plum = makeMetalMat(0x4f4d74, 0.78, 0.26);
      const pewter = makeMetalMat(0xaeb6cc, 0.74, 0.26);
      const glow = makeGlowMat(0xd09eff);

      // Distinct 3-sided triangular stealth hull
      const triBody = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.118, 1.48, 3), plum);
      triBody.rotation.x = Math.PI / 2;
      g.add(triBody);

      const triNose = new THREE.Mesh(new THREE.ConeGeometry(0.108, 0.54, 3), pewter);
      triNose.rotation.x = -Math.PI / 2;
      triNose.position.z = -1.01;
      g.add(triNose);

      // 3 longitudinal glowing violet spine slits along the 3 edges of the prism
      for (let i = 0; i < 3; i++) {
        const ang = (i * Math.PI * 2) / 3 + Math.PI / 2;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 1.24), glow);
        bar.position.set(Math.cos(ang) * 0.105, Math.sin(ang) * 0.105, -0.04);
        g.add(bar);

        addSweptFin(g, ang, 0.092, 0.52, 0.46, 0.24, 0.24, 0.02, pewter);
      }
      addNozzleGlow(g, 0.76, 0.086, 0xd09eff, darkSteel);
      break;
    }

    // #10: Omega Royal Rail-Missile — flagship obsidian-and-24K-gold dual-stage plasma rail torpedo with 6 crowned fins
    case 'sokol_x_gold': {
      const obsidian = makeMetalMat(0x232a3b, 0.74, 0.22);
      const gold = makeMetalMat(0xe8bc52, 0.94, 0.16, 0x7c5812, 0.3);
      const glow = makeGlowMat(0xffe484);

      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.104, 1.56, 12), obsidian);
      core.rotation.x = Math.PI / 2;
      g.add(core);

      const goldTip = new THREE.Mesh(new THREE.ConeGeometry(0.096, 0.58, 12), gold);
      goldTip.rotation.x = -Math.PI / 2;
      goldTip.position.z = -1.07;
      g.add(goldTip);

      // Twin golden rail-accelerator rails flanking the missile
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.036, 1.38), gold);
        rail.position.set(side * 0.118, 0, -0.05);
        g.add(rail);
      }

      // Luminous solar-gold core rings
      for (const rz of [-0.52, 0.04, 0.44]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.017, 8, 20), glow);
        ring.position.z = rz;
        g.add(ring);
      }

      // 6 crowned fins (2 forward golden canards + 4 sculpted rear obsidian/gold wings)
      addSweptFin(g, 0, 0.095, -0.42, 0.28, 0.14, 0.16, 0.018, gold);
      addSweptFin(g, Math.PI, 0.095, -0.42, 0.28, 0.14, 0.16, 0.018, gold);
      for (let i = 0; i < 4; i++) {
        addSweptFin(g, (i * Math.PI) / 2 + Math.PI / 4, 0.096, 0.56, 0.46, 0.24, 0.22, 0.02, i % 2 === 0 ? gold : obsidian);
      }
      addNozzleGlow(g, 0.80, 0.094, 0xffe484, gold);
      break;
    }
  }

  g.scale.setScalar(scale);
  return g;
}
