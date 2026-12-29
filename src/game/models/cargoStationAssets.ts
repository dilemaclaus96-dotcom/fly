import * as THREE from 'three';
import type { CargoTypeId } from '../cargoCatalog';

export interface StationPbrTextures {
  hullAlbedo: THREE.Texture | null;
  hullBump: THREE.Texture | null;
  deckAlbedo: THREE.Texture | null;
  deckBump: THREE.Texture | null;
  turretAlbedo: THREE.CanvasTexture | null;
  glowHalo: THREE.CanvasTexture | null;
}

let cachedStationTextures: StationPbrTextures | null = null;

/**
 * Generates lightweight procedural PBR CanvasTextures for the Orbital Cargo Terminal,
 * typed Cargo Vaults, and Levitating Pulse Turrets. Zero external asset downloads.
 * Safely returns nulls in headless Node unit tests where `document` is unavailable.
 */
export function getStationPbrTextures(): StationPbrTextures {
  if (cachedStationTextures) return cachedStationTextures;
  if (typeof document === 'undefined') {
    cachedStationTextures = {
      hullAlbedo: null,
      hullBump: null,
      deckAlbedo: null,
      deckBump: null,
      turretAlbedo: null,
      glowHalo: null,
    };
    return cachedStationTextures;
  }

  // 1. Armored Orbital Station Hull Albedo + Panel Seam Bump Map (512x512)
  const hullCanvas = document.createElement('canvas');
  hullCanvas.width = 512;
  hullCanvas.height = 512;
  const hctx = hullCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bctx = bumpCanvas.getContext('2d')!;

  hctx.fillStyle = '#263449';
  hctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Subtle metallic brushed grain
  for (let y = 0; y < 512; y += 2) {
    const shade = 34 + ((y * 17) % 14);
    hctx.fillStyle = `rgba(${shade + 20}, ${shade + 32}, ${shade + 50}, 0.25)`;
    hctx.fillRect(0, y, 512, 1);
  }

  // Layered aerospace armor plates with recessed seams and rivet lines
  const plates: Array<[number, number, number, number, string]> = [
    [8, 8, 240, 152, '#33455f'],
    [260, 8, 244, 152, '#2d3d55'],
    [8, 172, 160, 164, '#29384e'],
    [180, 172, 324, 164, '#364863'],
    [8, 348, 308, 156, '#30415a'],
    [328, 348, 176, 156, '#27354a'],
  ];

  for (const [x, y, w, h, col] of plates) {
    hctx.fillStyle = col;
    hctx.fillRect(x, y, w, h);

    // Highlight bevel edge (top-left) and recessed groove (bottom-right)
    hctx.strokeStyle = 'rgba(186, 212, 245, 0.22)';
    hctx.lineWidth = 2;
    hctx.strokeRect(x + 2, y + 2, w - 4, h - 4);

    hctx.strokeStyle = '#0c1320';
    hctx.lineWidth = 4;
    hctx.strokeRect(x, y, w, h);

    bctx.fillStyle = '#a8a8a8';
    bctx.fillRect(x + 3, y + 3, w - 6, h - 6);
    bctx.strokeStyle = '#202020';
    bctx.lineWidth = 5;
    bctx.strokeRect(x, y, w, h);

    // Corner titanium rivets
    hctx.fillStyle = '#647996';
    bctx.fillStyle = '#e5e5e5';
    for (const [rx, ry] of [
      [x + 12, y + 12],
      [x + w - 12, y + 12],
      [x + 12, y + h - 12],
      [x + w - 12, y + h - 12],
    ]) {
      hctx.beginPath();
      hctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
      hctx.fill();
      bctx.beginPath();
      bctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
      bctx.fill();
    }
  }

  // Industrial tech louver vent strip & cyan telemetry accent line
  hctx.fillStyle = '#121b2b';
  hctx.fillRect(204, 210, 120, 62);
  for (let i = 0; i < 6; i++) {
    hctx.fillStyle = '#475e7d';
    hctx.fillRect(212, 218 + i * 9, 104, 4);
    bctx.fillStyle = '#303030';
    bctx.fillRect(212, 218 + i * 9, 104, 4);
  }
  hctx.fillStyle = '#38bdf8';
  hctx.fillRect(22, 320, 130, 5);
  hctx.fillStyle = '#f59e0b';
  hctx.fillRect(344, 366, 144, 8);
  hctx.fillStyle = '#111827';
  for (let s = 0; s < 7; s++) {
    hctx.fillRect(352 + s * 20, 366, 9, 8);
  }

  const hullAlbedo = new THREE.CanvasTexture(hullCanvas);
  hullAlbedo.colorSpace = THREE.SRGBColorSpace;
  hullAlbedo.wrapS = THREE.RepeatWrapping;
  hullAlbedo.wrapT = THREE.RepeatWrapping;

  const hullBump = new THREE.CanvasTexture(bumpCanvas);
  hullBump.wrapS = THREE.RepeatWrapping;
  hullBump.wrapT = THREE.RepeatWrapping;

  // 2. Docking Deck Runway Texture (illuminated center lane + hazard chevrons)
  const deckCanvas = document.createElement('canvas');
  deckCanvas.width = 512;
  deckCanvas.height = 512;
  const dctx = deckCanvas.getContext('2d')!;
  dctx.fillStyle = '#141e2f';
  dctx.fillRect(0, 0, 512, 512);

  // Subtle floor grating grid
  dctx.strokeStyle = 'rgba(94, 124, 162, 0.22)';
  dctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 32) {
    dctx.beginPath();
    dctx.moveTo(i, 0);
    dctx.lineTo(i, 512);
    dctx.stroke();
    dctx.beginPath();
    dctx.moveTo(0, i);
    dctx.lineTo(512, i);
    dctx.stroke();
  }
  // Caution border stripes along edges
  for (const bx of [24, 464]) {
    dctx.fillStyle = '#f59e0b';
    dctx.fillRect(bx, 0, 24, 512);
    dctx.fillStyle = '#111827';
    for (let y = -32; y < 544; y += 44) {
      dctx.beginPath();
      dctx.moveTo(bx, y);
      dctx.lineTo(bx + 24, y + 18);
      dctx.lineTo(bx + 24, y + 36);
      dctx.lineTo(bx, y + 18);
      dctx.closePath();
      dctx.fill();
    }
  }
  // Center docking guide rails
  dctx.fillStyle = '#38e8ff';
  dctx.fillRect(198, 0, 8, 512);
  dctx.fillRect(306, 0, 8, 512);

  const deckAlbedo = new THREE.CanvasTexture(deckCanvas);
  deckAlbedo.colorSpace = THREE.SRGBColorSpace;
  deckAlbedo.wrapS = THREE.RepeatWrapping;
  deckAlbedo.wrapT = THREE.RepeatWrapping;

  // 3. Carbon-Titanium Turret Armor Texture
  const turCanvas = document.createElement('canvas');
  turCanvas.width = 256;
  turCanvas.height = 256;
  const tctx = turCanvas.getContext('2d')!;
  tctx.fillStyle = '#1b2434';
  tctx.fillRect(0, 0, 256, 256);
  tctx.strokeStyle = '#090d16';
  tctx.lineWidth = 3;
  for (let y = 0; y < 256; y += 64) {
    tctx.strokeRect(4, y + 4, 248, 56);
  }
  tctx.fillStyle = '#ef4444';
  tctx.fillRect(16, 120, 224, 10);
  tctx.fillStyle = '#64748b';
  tctx.fillRect(16, 20, 96, 12);
  tctx.fillRect(144, 220, 96, 12);
  const turretAlbedo = new THREE.CanvasTexture(turCanvas);
  turretAlbedo.colorSpace = THREE.SRGBColorSpace;
  turretAlbedo.wrapS = THREE.RepeatWrapping;
  turretAlbedo.wrapT = THREE.RepeatWrapping;

  // 4. Soft Radial Halo Glow Texture (for softened GTA arrow & turret repulsors)
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 128;
  glowCanvas.height = 128;
  const gctx = glowCanvas.getContext('2d')!;
  const grad = gctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.55)');
  grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.16)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, 128, 128);
  const glowHalo = new THREE.CanvasTexture(glowCanvas);
  glowHalo.colorSpace = THREE.SRGBColorSpace;

  // 5. Photorealistic generated PBR textures (override procedural fallback on browser runtime!)
  const loader = new THREE.TextureLoader();
  const realHullAlbedo = loader.load('/textures/cargo_hull.jpg');
  realHullAlbedo.colorSpace = THREE.SRGBColorSpace;
  realHullAlbedo.wrapS = THREE.RepeatWrapping;
  realHullAlbedo.wrapT = THREE.RepeatWrapping;

  const realHullBump = loader.load('/textures/cargo_hull.jpg');
  realHullBump.wrapS = THREE.RepeatWrapping;
  realHullBump.wrapT = THREE.RepeatWrapping;

  const realDeckAlbedo = loader.load('/textures/cargo_platform.jpg');
  realDeckAlbedo.colorSpace = THREE.SRGBColorSpace;
  realDeckAlbedo.wrapS = THREE.RepeatWrapping;
  realDeckAlbedo.wrapT = THREE.RepeatWrapping;

  const realDeckBump = loader.load('/textures/cargo_platform.jpg');
  realDeckBump.wrapS = THREE.RepeatWrapping;
  realDeckBump.wrapT = THREE.RepeatWrapping;

  // Dispose unused procedural textures since photorealistic generated textures are active
  hullAlbedo.dispose();
  hullBump.dispose();
  deckAlbedo.dispose();

  cachedStationTextures = {
    hullAlbedo: realHullAlbedo,
    hullBump: realHullBump,
    deckAlbedo: realDeckAlbedo,
    deckBump: realDeckBump,
    turretAlbedo,
    glowHalo,
  };
  return cachedStationTextures;
}

/**
 * Glowing holographic "!" emblem texture for SECRET / CLASSIFIED cargo containers.
 */
export function createSecretExclamationTexture(accentCss = '#facc15'): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);

  // Soft outer glow
  const glow = ctx.createRadialGradient(128, 128, 18, 128, 128, 118);
  glow.addColorStop(0, 'rgba(250, 204, 21, 0.52)');
  glow.addColorStop(0.6, 'rgba(245, 158, 11, 0.18)');
  glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  // Rounded dark classified diamond/hex plaque
  ctx.save();
  ctx.translate(128, 128);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * 84;
    const y = Math.sin(a) * 84;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(14, 18, 30, 0.92)';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = accentCss;
  ctx.stroke();

  // Crisp glowing "!" mark
  ctx.fillStyle = '#fffbeb';
  ctx.shadowColor = accentCss;
  ctx.shadowBlur = 18;
  ctx.font = '900 124px "Chakra Petch", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 0, 6);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function isSecretCargoType(cargoType: CargoTypeId): boolean {
  return cargoType === 'secret_archive' || cargoType === 'unknown_artifact';
}

export interface BuiltCargoContainer {
  group: THREE.Group;
  coreMat: THREE.MeshBasicMaterial;
  trimMat: THREE.MeshBasicMaterial;
  haloRing: THREE.Mesh;
  haloRingMat: THREE.MeshBasicMaterial;
  secretBadge: THREE.Sprite | null;
}

/**
 * Builds an AAA+ distinct 3D Cargo model visually communicating its exact contents:
 * - Secret cargo (`secret_archive`, `unknown_artifact`): sealed armored vault + glowing holographic "!"
 * - Open cargo: visible crystal cluster, alien bio-specimen in glass stasis cylinder, exposed plasma reactor coils, or cryogenic medical vial rack.
 */
export function buildTypedCargoContainer(
  cargoType: CargoTypeId,
  cargoColor: number
): BuiltCargoContainer {
  const tex = getStationPbrTextures();
  const group = new THREE.Group();
  group.name = 'cargo-container';
  group.userData.cargoType = cargoType;
  group.userData.isSecret = isSecretCargoType(cargoType);

  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0xb8c4d4,
    map: tex.hullAlbedo,
    bumpMap: tex.hullBump,
    bumpScale: 0.16,
    metalness: 0.86,
    roughness: 0.24,
  });
  const darkArmorMat = new THREE.MeshStandardMaterial({
    color: 0x8090a8,
    map: tex.hullAlbedo,
    bumpMap: tex.hullBump,
    bumpScale: 0.14,
    metalness: 0.82,
    roughness: 0.28,
  });
  const coreMat = new THREE.MeshBasicMaterial({ color: cargoColor });
  const trimMat = new THREE.MeshBasicMaterial({ color: cargoColor });
  let secretBadge: THREE.Sprite | null = null;

  if (isSecretCargoType(cargoType)) {
    // CLASSIFIED SECRET VAULT + glowing holographic "!" marker
    const vaultBody = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.8, 5.8), darkArmorMat);
    group.add(vaultBody);

    // Chamfered heavy locking ribs & armored corner bumpers
    for (const sz of [-2.4, 0, 2.4]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(4.9, 3.25, 0.72), titaniumMat);
      rib.position.z = sz;
      group.add(rib);
    }
    for (const sx of [-2.3, 2.3]) {
      const sideGlow = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.45, 4.4), trimMat);
      sideGlow.position.set(sx, 0.1, 0);
      group.add(sideGlow);
    }
    const lockCore = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.5, 6), coreMat);
    lockCore.position.set(0, 1.58, 0);
    group.add(lockCore);

    // Glowing holographic "!" plaque floating cleanly above the secret vault!
    const exclTex = createSecretExclamationTexture(
      cargoType === 'unknown_artifact' ? '#facc15' : '#fb923c'
    );
    const exclMat = new THREE.SpriteMaterial({
      map: exclTex,
      color: exclTex ? 0xffffff : cargoColor,
      transparent: true,
      depthWrite: false,
    });
    secretBadge = new THREE.Sprite(exclMat);
    secretBadge.name = 'secret-cargo-exclamation';
    secretBadge.position.set(0, 4.8, 0);
    secretBadge.scale.set(4.6, 4.6, 1);
    group.add(secretBadge);
  } else if (cargoType === 'bio_capsule') {
    // OPEN GLASS STASIS CYLINDER visibly holding a glowing alien bio-helix specimen!
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xa7f3d0,
      transparent: true,
      opacity: 0.36,
      roughness: 0.08,
      metalness: 0.1,
      transmission: 0.45,
      depthWrite: false,
    });
    const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.65, 4.8, 20), glassMat);
    cylinder.rotation.x = Math.PI / 2;
    group.add(cylinder);

    // Heavy titanium end caps + external protective cradle rails
    for (const sz of [-2.6, 2.6]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.75, 16), titaniumMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.z = sz;
      group.add(cap);
    }
    for (const angle of [0.5, 2.64, 3.64, 5.78]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 5.2, 8), darkArmorMat);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(Math.cos(angle) * 1.95, Math.sin(angle) * 1.95, 0);
      group.add(bar);
    }
    // Visible glowing alien bio-organism helix & nucleus inside the glass tube
    const specimenCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.92, 1), coreMat);
    specimenCore.scale.set(0.95, 0.95, 1.6);
    group.add(specimenCore);
    for (let i = -2; i <= 2; i++) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), trimMat);
      orb.position.set(Math.cos(i * 1.1) * 0.72, Math.sin(i * 1.1) * 0.72, i * 0.85);
      group.add(orb);
    }
  } else if (cargoType === 'energy_core') {
    // OPEN FUSION PLASMA REACTOR CORE with glowing cyan coils & capacitor rods
    const sled = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.8, 5.6), darkArmorMat);
    sled.position.y = -1.1;
    group.add(sled);

    for (const sz of [-2.4, 2.4]) {
      const bulkhead = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.1, 0.7, 12), titaniumMat);
      bulkhead.rotation.x = Math.PI / 2;
      bulkhead.position.z = sz;
      group.add(bulkhead);
    }
    // Glowing inner plasma core sphere + 3 containment coil rings
    const plasmaSphere = new THREE.Mesh(new THREE.IcosahedronGeometry(1.38, 1), coreMat);
    plasmaSphere.position.y = 0.25;
    group.add(plasmaSphere);

    for (const sz of [-1.25, 0, 1.25]) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(1.82, 0.16, 8, 24), trimMat);
      coil.position.set(0, 0.25, sz);
      group.add(coil);
    }
    // Twin side copper-gold busbars
    const busMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.25 });
    for (const sx of [-1.95, 1.95]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4.8, 8), busMat);
      rod.rotation.x = Math.PI / 2;
      rod.position.set(sx, 0.25, 0);
      group.add(rod);
    }
  } else if (cargoType === 'rare_crystal') {
    // OPEN ARMORED CRADLE showcasing gleaming multi-faceted crystal cluster!
    const cradleBase = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.0, 5.4), darkArmorMat);
    cradleBase.position.y = -0.9;
    group.add(cradleBase);

    for (const sx of [-2.05, 2.05]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.85, 5.2), titaniumMat);
      rail.position.set(sx, -0.1, 0);
      group.add(rail);
    }

    // Gleaming crystal shards rising unmistakably out of the open cradle
    const shardSpecs: Array<[number, number, number, number, number, number]> = [
      [0, 0.75, 0, 0.82, 2.9, 0.1],
      [-0.95, 0.55, 0.85, 0.55, 2.2, -0.28],
      [0.98, 0.5, -0.75, 0.58, 2.35, 0.26],
      [-0.7, 0.45, -1.1, 0.48, 1.9, -0.18],
      [0.75, 0.4, 1.15, 0.46, 1.85, 0.22],
    ];
    for (const [x, y, z, r, h, rz] of shardSpecs) {
      const crystal = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), coreMat);
      crystal.position.set(x, y, z);
      crystal.rotation.z = rz;
      group.add(crystal);
    }
    const baseGlow = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 4.4), trimMat);
    baseGlow.position.y = -0.35;
    group.add(baseGlow);
  } else {
    // MEDICAL_CARGO: Open cryogenic white-ceramic & crimson medical vial rack + glowing cross
    const whiteCeramic = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.32,
      roughness: 0.28,
    });
    const rackBase = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.9, 5.4), whiteCeramic);
    rackBase.position.y = -0.95;
    group.add(rackBase);

    for (const sz of [-2.45, 2.45]) {
      const endFrame = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.5, 0.55), whiteCeramic);
      endFrame.position.set(0, 0.2, sz);
      group.add(endFrame);
    }

    // 6 visible glowing medical bio-vials in twin rows
    for (const sx of [-1.05, 1.05]) {
      for (const sz of [-1.2, 0, 1.2]) {
        const vial = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 2.0, 12), coreMat);
        vial.position.set(sx, 0.3, sz);
        group.add(vial);
      }
    }

    // Crisp glowing medical cross emblem on top crossbar
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.28, 0.52), trimMat);
    crossH.position.set(0, 1.55, 0);
    group.add(crossH);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.28, 1.9), trimMat);
    crossV.position.set(0, 1.55, 0);
    group.add(crossV);
  }

  // Subtle translucent docking alignment ring around the container
  const haloRingMat = new THREE.MeshBasicMaterial({
    color: cargoColor,
    transparent: true,
    opacity: 0.74,
  });
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.14, 8, 32), haloRingMat);
  haloRing.rotation.x = Math.PI / 2;
  group.add(haloRing);

  return { group, coreMat, trimMat, haloRing, haloRingMat, secretBadge };
}
