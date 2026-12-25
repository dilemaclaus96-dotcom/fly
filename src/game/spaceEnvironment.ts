import * as THREE from 'three';
import type { MapDef } from './airCatalog';

export type CelestialBodyKind = 'rocky' | 'ice' | 'gas' | 'crystal' | 'blackhole' | 'star';
export type SpaceStructureKind = 'shipyard' | 'ring_station' | 'crystal_reef' | 'citadel' | 'solar_array' | 'chrono' | 'ark' | 'wreckage' | 'magnetar' | 'crown';

export interface SpaceWorldProfile {
  name: string;
  archetype: string;
  body: CelestialBodyKind;
  structure: SpaceStructureKind;
  primary: number;
  secondary: number;
  accent: number;
  atmosphere: number;
  debris: boolean;
  rings: boolean;
}

const PROFILES: SpaceWorldProfile[] = [
  { name: 'Lumen Asteroid Frontier', archetype: 'floating basalt asteroid cathedral', body: 'rocky', structure: 'ring_station', primary: 0x344c6d, secondary: 0x111b35, accent: 0x48eaff, atmosphere: 0x397dce, debris: true, rings: true },
  { name: 'Ashen Moon', archetype: 'volcanic moon and plasma vents', body: 'rocky', structure: 'citadel', primary: 0x512d3b, secondary: 0x180d20, accent: 0xff744e, atmosphere: 0xf05a4f, debris: true, rings: false },
  { name: 'Astra Shipyards', archetype: 'industrial orbital shipyard and dry docks', body: 'gas', structure: 'shipyard', primary: 0x385b79, secondary: 0x101d32, accent: 0x42dfff, atmosphere: 0x2d98c4, debris: true, rings: true },
  { name: 'Cryo Halo', archetype: 'fractured ice moon and aurora', body: 'ice', structure: 'crystal_reef', primary: 0x4589ad, secondary: 0x0a2947, accent: 0x86fff2, atmosphere: 0x55caff, debris: true, rings: false },
  { name: 'Eden-9', archetype: 'bioluminescent exoplanet canopy in orbit', body: 'rocky', structure: 'ring_station', primary: 0x236e69, secondary: 0x071f2b, accent: 0x83ffd2, atmosphere: 0x34dbb5, debris: false, rings: true },
  { name: 'Sirocco Belt', archetype: 'sandstone moon fragments in a dust belt', body: 'rocky', structure: 'wreckage', primary: 0x99623c, secondary: 0x2a1726, accent: 0xffc66d, atmosphere: 0xd89552, debris: true, rings: false },
  { name: 'Neon Vertical', archetype: 'orbital megacity towers and skybridges', body: 'rocky', structure: 'citadel', primary: 0x3e438a, secondary: 0x0a1031, accent: 0x65eaff, atmosphere: 0x7164d9, debris: false, rings: true },
  { name: 'Pelagic Abyss', archetype: 'ocean moon with submerged orbital vents', body: 'ice', structure: 'magnetar', primary: 0x155d83, secondary: 0x031b31, accent: 0x55eaff, atmosphere: 0x258fc7, debris: true, rings: false },
  { name: 'Asterion Refinery', archetype: 'asteroid refinery and mining platforms', body: 'rocky', structure: 'shipyard', primary: 0x626e80, secondary: 0x111827, accent: 0xffb35f, atmosphere: 0x647da1, debris: true, rings: false },
  { name: 'Helios Gate', archetype: 'solar collectors and an enormous orbital gate', body: 'star', structure: 'solar_array', primary: 0xe9a94f, secondary: 0x392c42, accent: 0xffe29b, atmosphere: 0xffae55, debris: false, rings: true },
  { name: 'Obsidian Rift', archetype: 'black glass moon split by a violet spatial rift', body: 'rocky', structure: 'chrono', primary: 0x282443, secondary: 0x080a1b, accent: 0xb18cff, atmosphere: 0x6749d5, debris: true, rings: false },
  { name: 'Tempest-12', archetype: 'striped gas giant and lightning superstorm', body: 'gas', structure: 'magnetar', primary: 0x92614c, secondary: 0x252447, accent: 0xffd17c, atmosphere: 0xe28c62, debris: true, rings: true },
  { name: 'Fortress of the Void', archetype: 'armoured orbital fortress and shield arrays', body: 'rocky', structure: 'citadel', primary: 0x536178, secondary: 0x111827, accent: 0xff5d67, atmosphere: 0x46618e, debris: false, rings: true },
  { name: 'Prism Expanse', archetype: 'giant refractive crystal formations in deep nebula', body: 'crystal', structure: 'crystal_reef', primary: 0x7957b6, secondary: 0x17122d, accent: 0x83efff, atmosphere: 0xa579e8, debris: true, rings: false },
  { name: 'Gravity Lens', archetype: 'gravitational lensing rings and floating platforms', body: 'blackhole', structure: 'ring_station', primary: 0x33365d, secondary: 0x060817, accent: 0x73ecff, atmosphere: 0xa78bfa, debris: false, rings: true },
  { name: 'Asteria Habitat', archetype: 'rotating orbital habitat ring and spokes', body: 'rocky', structure: 'ring_station', primary: 0x526d7d, secondary: 0x101b2c, accent: 0x72e7ff, atmosphere: 0x498ab5, debris: false, rings: true },
  { name: 'Mycelium Deep', archetype: 'cavernous asteroid with glowing alien fungal growth', body: 'crystal', structure: 'crystal_reef', primary: 0x49477a, secondary: 0x100d2b, accent: 0xc3a3ff, atmosphere: 0x7d6de0, debris: true, rings: false },
  { name: 'Nova Graveyard', archetype: 'derelict starships and torn solar sails', body: 'rocky', structure: 'wreckage', primary: 0x56647b, secondary: 0x101827, accent: 0xff9f7b, atmosphere: 0x8e78bc, debris: true, rings: false },
  { name: 'Magma Bazaar', archetype: 'alien floating bazaar above a molten moon', body: 'rocky', structure: 'ark', primary: 0x733e4a, secondary: 0x210d25, accent: 0xffbd67, atmosphere: 0xd96756, debris: false, rings: true },
  { name: 'Event Horizon', archetype: 'black hole photon ring and accretion disk', body: 'blackhole', structure: 'ring_station', primary: 0x11162e, secondary: 0x02030a, accent: 0x68dfff, atmosphere: 0x7b62d8, debris: true, rings: true },
  { name: 'Quantum Reef', archetype: 'crystalline mineral reef drifting in a nebula', body: 'crystal', structure: 'crystal_reef', primary: 0x3c758e, secondary: 0x07192f, accent: 0x79f4ff, atmosphere: 0x56b9e8, debris: true, rings: false },
  { name: 'Chronos Array', archetype: 'clockwork megastructure with rotating gears', body: 'rocky', structure: 'chrono', primary: 0x84704b, secondary: 0x1c1b35, accent: 0xffd16e, atmosphere: 0x9676a7, debris: false, rings: true },
  { name: 'Ghost Nebula', archetype: 'purple nebula and derelict silhouettes', body: 'gas', structure: 'wreckage', primary: 0x5c4b8c, secondary: 0x100b2c, accent: 0xb69cff, atmosphere: 0x795cd0, debris: true, rings: false },
  { name: 'Leviathan Ossuary', archetype: 'colossal alien skeletons and frozen orbital remains', body: 'ice', structure: 'ark', primary: 0x8ba9b7, secondary: 0x15243c, accent: 0x9cf7ff, atmosphere: 0x65b7d7, debris: true, rings: false },
  { name: 'Solar Furnace', archetype: 'close star with collector shields and flare lanes', body: 'star', structure: 'solar_array', primary: 0xffaa52, secondary: 0x491e36, accent: 0xffe6a1, atmosphere: 0xff754f, debris: false, rings: true },
  { name: 'Broken Dimension', archetype: 'fractured space-time slabs and phase gates', body: 'crystal', structure: 'chrono', primary: 0x6052a1, secondary: 0x11102a, accent: 0x6ef4ff, atmosphere: 0x9b7aff, debris: true, rings: false },
  { name: 'Ancient Ark', archetype: 'world-sized alien mothership and hangar doors', body: 'rocky', structure: 'ark', primary: 0x59607c, secondary: 0x101426, accent: 0x8eeeff, atmosphere: 0x7568c3, debris: false, rings: true },
  { name: 'Magnetar Passage', archetype: 'magnetar with charged debris and field coils', body: 'star', structure: 'magnetar', primary: 0x3e719d, secondary: 0x07162c, accent: 0x8eeaff, atmosphere: 0x4fc4e8, debris: true, rings: false },
  { name: 'Silent Singularity', archetype: 'dark singularity with a distorted photon halo', body: 'blackhole', structure: 'ring_station', primary: 0x25243e, secondary: 0x03040c, accent: 0xe29cff, atmosphere: 0x7652b8, debris: true, rings: true },
  { name: 'Galactic Crown', archetype: 'galactic crown with seven orbital spires', body: 'gas', structure: 'crown', primary: 0x536b9c, secondary: 0x11142e, accent: 0xffdf8b, atmosphere: 0x6b8ee7, debris: true, rings: true },
];

export function getSpaceWorldProfile(index: number): SpaceWorldProfile {
  const safeIndex = Math.max(1, Math.min(PROFILES.length, Math.floor(index || 1)));
  return PROFILES[safeIndex - 1];
}

function seededRandom(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function hex(value: number): string {
  return `#${value.toString(16).padStart(6, '0')}`;
}

function createSkyTexture(map: MapDef): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size * 2;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable for the space sky.');
  const profile = getSpaceWorldProfile(map.index);
  const random = seededRandom(map.index * 701 + 19);
  const base = new THREE.Color(profile.secondary);
  const nebula = new THREE.Color(profile.accent);
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, hex(base.clone().multiplyScalar(0.38).getHex()));
  gradient.addColorStop(0.52, hex(base.getHex()));
  gradient.addColorStop(1, '#02040c');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 38; i++) {
    const x = random() * canvas.width;
    const y = random() * canvas.height;
    const radius = 65 + random() * 210;
    const tint = i % 3 === 0 ? nebula : new THREE.Color(profile.atmosphere);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, `rgba(${Math.round(tint.r * 255)},${Math.round(tint.g * 255)},${Math.round(tint.b * 255)},0.15)`);
    glow.addColorStop(0.5, `rgba(${Math.round(tint.r * 255)},${Math.round(tint.g * 255)},${Math.round(tint.b * 255)},0.055)`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  for (let i = 0; i < 900; i++) {
    const x = random() * canvas.width;
    const y = random() * canvas.height;
    const r = random() < 0.96 ? 0.45 + random() * 0.9 : 1.3 + random() * 1.8;
    const warm = random() > 0.82;
    ctx.fillStyle = warm ? 'rgba(255,218,170,0.9)' : 'rgba(220,241,255,0.92)';
    ctx.globalAlpha = 0.35 + random() * 0.65;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.needsUpdate = true;
  return texture;
}

function createNebulaTexture(map: MapDef, layer: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable for nebula clouds.');
  const profile = getSpaceWorldProfile(map.index);
  const random = seededRandom(map.index * 997 + layer * 137 + 5);
  for (let i = 0; i < 46; i++) {
    const x = random() * canvas.width;
    const y = random() * canvas.height;
    const radius = 18 + random() * 118;
    const color = i % 2 === 0 ? new THREE.Color(profile.accent) : new THREE.Color(profile.atmosphere);
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, `rgba(${Math.round(color.r * 255)},${Math.round(color.g * 255)},${Math.round(color.b * 255)},0.16)`);
    g.addColorStop(0.55, `rgba(${Math.round(color.r * 255)},${Math.round(color.g * 255)},${Math.round(color.b * 255)},0.05)`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createPlanetGeometry(radius: number, kind: CelestialBodyKind, seed: number): THREE.BufferGeometry {
  const geometry = new THREE.SphereGeometry(radius, 96, 64);
  if (kind === 'blackhole' || kind === 'star') return geometry;
  const positions = geometry.attributes.position;
  const colors = new Float32Array(positions.count * 3);
  const low = new THREE.Color(kind === 'ice' ? 0x254f72 : kind === 'gas' ? 0x75445e : kind === 'crystal' ? 0x352a79 : 0x3b342c);
  const high = new THREE.Color(kind === 'ice' ? 0x9be8f6 : kind === 'gas' ? 0xe2a878 : kind === 'crystal' ? 0xb6a3ff : 0x9b805f);
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i) / radius;
    const y = positions.getY(i) / radius;
    const z = positions.getZ(i) / radius;
    const n = Math.sin(x * 13 + seed) * Math.cos(z * 11 - seed * 0.7) + Math.sin(y * 17 + z * 5 + seed * 0.4) * 0.48;
    const band = kind === 'gas' ? Math.sin(y * 38 + Math.sin(x * 9 + seed) * 2.5) * 0.5 + 0.5 : (n + 1.5) / 3;
    const color = low.clone().lerp(high, Math.max(0, Math.min(1, band)));
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

function addCelestialBody(map: MapDef, spline: THREE.CatmullRomCurve3, worldGroup: THREE.Group): void {
  const profile = getSpaceWorldProfile(map.index);
  const anchor = spline.getPointAt(0.44);
  const tangent = spline.getTangentAt(0.44).normalize();
  const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
  const radius = profile.body === 'blackhole' ? 630 : profile.body === 'star' ? 1180 : 1020 + (map.index % 4) * 105;
  const center = anchor.clone().addScaledVector(right, (map.index % 2 === 0 ? 1 : -1) * (2450 + (map.index % 3) * 280));
  center.y += 820 + (map.index % 5) * 110;
  const group = new THREE.Group();
  group.name = `space-body-${map.index}`;
  group.position.copy(center);

  if (profile.body === 'blackhole') {
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.64, 64, 48),
      new THREE.MeshBasicMaterial({ color: 0x010106 })
    );
    group.add(core);
    const disk = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 1.06, radius * 0.24, 18, 128),
      new THREE.MeshBasicMaterial({ color: profile.accent, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    disk.rotation.x = Math.PI * 0.46;
    group.add(disk);
    const photonRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.78, radius * 0.035, 12, 144),
      new THREE.MeshBasicMaterial({ color: 0xffe0b0, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    photonRing.rotation.x = Math.PI * 0.46;
    group.add(photonRing);
  } else {
    const material = new THREE.MeshStandardMaterial({
      vertexColors: profile.body !== 'star',
      color: profile.body === 'star' ? profile.accent : 0xffffff,
      emissive: profile.body === 'star' ? profile.accent : 0x000000,
      emissiveIntensity: profile.body === 'star' ? 1.7 : 0.08,
      roughness: profile.body === 'gas' ? 0.72 : 0.9,
      metalness: profile.body === 'crystal' ? 0.22 : 0.04,
    });
    const body = new THREE.Mesh(createPlanetGeometry(radius, profile.body, map.index * 13), material);
    group.add(body);

    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.055, 64, 48),
      new THREE.MeshBasicMaterial({ color: profile.atmosphere, transparent: true, opacity: 0.14, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    group.add(atmosphere);

    if (profile.body === 'gas' || profile.rings) {
      for (let i = 0; i < (profile.body === 'gas' ? 3 : 2); i++) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(radius * (1.25 + i * 0.16), radius * (1.34 + i * 0.16), 128),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? profile.accent : profile.atmosphere, transparent: true, opacity: 0.28 + i * 0.08, side: THREE.DoubleSide, depthWrite: false })
        );
        ring.rotation.x = Math.PI / 2.35;
        group.add(ring);
      }
    }
  }

  group.rotation.set(0.14 * map.index, 0.23 * map.index, -0.07 * map.index);
  worldGroup.add(group);
}

function addSignatureStructure(map: MapDef, spline: THREE.CatmullRomCurve3, worldGroup: THREE.Group): void {
  const profile = getSpaceWorldProfile(map.index);
  const t = 0.56;
  const point = spline.getPointAt(t);
  const tangent = spline.getTangentAt(t).normalize();
  const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
  const group = new THREE.Group();
  group.name = `space-structure-${map.index}-${profile.structure}`;
  group.position.copy(point).addScaledVector(right, map.index % 2 === 0 ? 520 : -520);
  group.position.y += 300 + (map.index % 4) * 95;
  group.rotation.y = Math.atan2(tangent.x, tangent.z);
  const hull = new THREE.MeshStandardMaterial({ color: profile.primary, metalness: 0.84, roughness: 0.28 });
  const trim = new THREE.MeshStandardMaterial({ color: profile.secondary, metalness: 0.78, roughness: 0.32 });
  const glow = new THREE.MeshBasicMaterial({ color: profile.accent });

  const addBox = (w: number, h: number, d: number, x: number, y: number, z: number, material: THREE.Material = hull) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };

  switch (profile.structure) {
    case 'shipyard':
    case 'ark': {
      addBox(420, 42, 110, 0, 0, 0);
      addBox(290, 22, 56, 0, 84, -25, trim);
      for (const x of [-175, -58, 58, 175]) {
        addBox(12, 210, 14, x, 118, 0, trim);
        addBox(76, 11, 16, x + (x < 0 ? 34 : -34), 218, 0, hull);
        addBox(8, 64, 8, x, -52, 0, glow);
      }
      addBox(520, 8, 12, 0, 232, 0, glow);
      if (profile.structure === 'ark') {
        for (const x of [-1, 1]) {
          const fin = new THREE.Mesh(new THREE.ConeGeometry(84, 250, 5), trim);
          fin.position.set(x * 285, 0, 28);
          fin.rotation.z = x * -0.55;
          group.add(fin);
        }
      }
      break;
    }
    case 'ring_station': {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(190, 12, 12, 96), hull);
      group.add(ring);
      const inner = new THREE.Mesh(new THREE.TorusGeometry(115, 7, 10, 80), glow);
      group.add(inner);
      const core = new THREE.Mesh(new THREE.SphereGeometry(58, 32, 24), trim);
      group.add(core);
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2;
        const spoke = addBox(9, 9, 185, Math.cos(a) * 91, Math.sin(a) * 91, 0, trim);
        spoke.rotation.z = -a;
      }
      for (const x of [-1, 1]) addBox(210, 5, 72, x * 280, 0, 0, hull);
      break;
    }
    case 'crystal_reef': {
      for (let i = 0; i < 11; i++) {
        const height = 100 + (i % 4) * 72;
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(38 + (i % 3) * 16, 1), i % 2 === 0 ? glow : hull);
        crystal.position.set((i - 5) * 54, height * 0.35, Math.sin(i * 1.7) * 72);
        crystal.scale.y = 2.5 + (i % 3) * 0.35;
        crystal.rotation.z = (i - 5) * 0.08;
        group.add(crystal);
      }
      break;
    }
    case 'citadel': {
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * 82;
        const height = 115 + (i % 3) * 70;
        addBox(62, height, 62, x, height * 0.5, 0, i % 2 === 0 ? hull : trim);
        const spire = new THREE.Mesh(new THREE.ConeGeometry(40, 62, 6), glow);
        spire.position.set(x, height + 32, 0);
        group.add(spire);
      }
      addBox(650, 16, 20, 0, 145, 0, glow);
      break;
    }
    case 'solar_array': {
      addBox(90, 75, 90, 0, 0, 0);
      for (const x of [-1, 1]) {
        const beam = addBox(340, 12, 8, x * 220, 0, 0, trim);
        beam.rotation.z = x * 0.1;
        const panel = addBox(250, 6, 170, x * 400, 0, 0, hull);
        panel.rotation.y = x * 0.18;
        for (let i = -3; i <= 3; i++) addBox(2, 8, 170, x * 400 + i * 34, 0, 0, glow);
      }
      break;
    }
    case 'chrono': {
      for (let i = 0; i < 4; i++) {
        const radius = 90 + i * 58;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 8 + (i % 2) * 5, 10, 80), i % 2 === 0 ? glow : hull);
        ring.rotation.set(i * 0.38, i * 0.52, i * 0.22);
        group.add(ring);
      }
      for (let i = 0; i < 8; i++) {
        const gear = new THREE.Mesh(new THREE.BoxGeometry(15, 75, 18), trim);
        const a = i / 8 * Math.PI * 2;
        gear.position.set(Math.cos(a) * 230, Math.sin(a) * 230, 0);
        gear.rotation.z = a;
        group.add(gear);
      }
      break;
    }
    case 'wreckage': {
      for (let i = 0; i < 12; i++) {
        const size = 35 + (i % 4) * 25;
        const debris = new THREE.Mesh(new THREE.DodecahedronGeometry(size, 1), i % 2 === 0 ? hull : trim);
        debris.position.set((i - 5.5) * 72, Math.sin(i * 2.1) * 90, Math.cos(i * 1.2) * 100);
        debris.rotation.set(i * 0.3, i * 0.55, i * 0.17);
        group.add(debris);
        if (i % 3 === 0) {
          const strip = addBox(size * 1.8, 4, 9, debris.position.x, debris.position.y + size, debris.position.z, glow);
          strip.rotation.z = i * 0.21;
        }
      }
      break;
    }
    case 'magnetar': {
      const core = new THREE.Mesh(new THREE.SphereGeometry(85, 32, 24), glow);
      group.add(core);
      for (let i = 0; i < 5; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(150 + i * 45, 3.5, 8, 96), i % 2 ? trim : glow);
        ring.rotation.set(i * 0.34, i * 0.47, 0);
        group.add(ring);
      }
      for (const x of [-1, 1]) {
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(8, 2, 360, 12), glow);
        beam.position.set(0, x * 220, 0);
        beam.rotation.z = x * Math.PI * 0.08;
        group.add(beam);
      }
      break;
    }
    case 'crown': {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(245, 9, 12, 128), glow);
      halo.rotation.x = 0.2;
      group.add(halo);
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * Math.PI * 2;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(24, 240 + (i % 2) * 80, 8), hull);
        spire.position.set(Math.cos(a) * 250, 60, Math.sin(a) * 250);
        spire.rotation.z = -Math.cos(a) * 0.28;
        spire.rotation.x = Math.sin(a) * 0.28;
        group.add(spire);
        const node = new THREE.Mesh(new THREE.SphereGeometry(12, 16, 12), glow);
        node.position.copy(spire.position).add(new THREE.Vector3(0, 140, 0));
        group.add(node);
      }
      break;
    }
  }
  worldGroup.add(group);
}

function addAsteroidBelt(map: MapDef, spline: THREE.CatmullRomCurve3, worldGroup: THREE.Group): void {
  const profile = getSpaceWorldProfile(map.index);
  if (!profile.debris) return;
  const random = seededRandom(map.index * 173 + 61);
  const count = 88;
  const geometry = new THREE.DodecahedronGeometry(1, 1);
  const material = new THREE.MeshStandardMaterial({ color: profile.primary, roughness: 0.94, metalness: 0.16, flatShading: true });
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const color = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const t = random() * 0.98 + 0.01;
    const point = spline.getPointAt(t);
    const tangent = spline.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
    position.copy(point)
      .addScaledVector(right, (random() > 0.5 ? 1 : -1) * (560 + random() * 1850))
      .add(new THREE.Vector3((random() - 0.5) * 250, (random() - 0.5) * 1050, (random() - 0.5) * 260));
    scale.set(12 + random() * 54, 9 + random() * 38, 12 + random() * 52);
    euler.set(random() * Math.PI, random() * Math.PI, random() * Math.PI);
    rotation.setFromEuler(euler);
    matrix.compose(position, rotation, scale);
    mesh.setMatrixAt(i, matrix);
    color.setHex(i % 3 === 0 ? profile.accent : i % 3 === 1 ? profile.primary : profile.secondary);
    color.multiplyScalar(0.55 + random() * 0.55);
    mesh.setColorAt(i, color);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  worldGroup.add(mesh);
}

export function buildSpaceEnvironment(
  map: MapDef,
  spline: THREE.CatmullRomCurve3,
  splineLength: number,
  worldGroup: THREE.Group
): { skyMesh: THREE.Mesh; ambientParticles: THREE.Points } {
  const profile = getSpaceWorldProfile(map.index);
  const skyTexture = createSkyTexture(map);
  const skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(Math.max(18000, splineLength * 1.75), 48, 32),
    new THREE.MeshBasicMaterial({ map: skyTexture, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  skyMesh.position.copy(spline.getPointAt(0.5));
  skyMesh.name = `deep-space-sky-${map.index}`;
  worldGroup.add(skyMesh);

  const random = seededRandom(map.index * 409 + 7);
  const starCount = 5200;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const starPalette = [new THREE.Color(0xffffff), new THREE.Color(0xb9dcff), new THREE.Color(0xffd4a3), new THREE.Color(profile.accent)];
  for (let i = 0; i < starCount; i++) {
    const t = random() * 0.98 + 0.01;
    const point = spline.getPointAt(t);
    const tangent = spline.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
    const side = (random() > 0.5 ? 1 : -1) * (900 + random() * 7600);
    const up = (random() - 0.5) * 5200;
    const depth = (random() - 0.5) * 1200;
    const pos = point.clone().addScaledVector(right, side).add(new THREE.Vector3(0, up, depth));
    starPositions.set([pos.x, pos.y, pos.z], i * 3);
    const c = starPalette[Math.floor(random() * starPalette.length)];
    starColors.set([c.r, c.g, c.b], i * 3);
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeometry.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const starMaterial = new THREE.PointsMaterial({ size: 5.2, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 0.96, depthWrite: false, fog: false });
  const ambientParticles = new THREE.Points(starGeometry, starMaterial);
  ambientParticles.name = `deep-space-starfield-${map.index}`;
  worldGroup.add(ambientParticles);

  for (let i = 0; i < 5; i++) {
    const t = 0.12 + i * 0.18;
    const point = spline.getPointAt(t);
    const tangent = spline.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
    const side = (i % 2 === 0 ? 1 : -1) * (1650 + (i % 3) * 260);
    const cloud = new THREE.Mesh(
      new THREE.PlaneGeometry(2300 + (i % 2) * 700, 1250 + (i % 3) * 180),
      new THREE.MeshBasicMaterial({ map: createNebulaTexture(map, i), color: 0xffffff, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })
    );
    cloud.position.copy(point).addScaledVector(right, side);
    cloud.position.y += 250 + (i % 3) * 180;
    cloud.rotation.y = Math.atan2(tangent.x, tangent.z);
    cloud.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.18;
    cloud.name = `nebula-cloud-${map.index}-${i}`;
    worldGroup.add(cloud);
  }

  addCelestialBody(map, spline, worldGroup);
  addSignatureStructure(map, spline, worldGroup);
  addAsteroidBelt(map, spline, worldGroup);

  const smallMoon = new THREE.Mesh(
    new THREE.SphereGeometry(130 + (map.index % 3) * 30, 32, 20),
    new THREE.MeshStandardMaterial({ color: profile.secondary, roughness: 0.92, metalness: 0.06 })
  );
  const moonPoint = spline.getPointAt(0.72);
  const moonTangent = spline.getTangentAt(0.72).normalize();
  const moonRight = new THREE.Vector3().crossVectors(moonTangent, new THREE.Vector3(0, 1, 0)).normalize();
  smallMoon.position.copy(moonPoint).addScaledVector(moonRight, map.index % 2 === 0 ? -3100 : 3100);
  smallMoon.position.y += 1250 + (map.index % 4) * 140;
  smallMoon.name = `orbital-moon-${map.index}`;
  worldGroup.add(smallMoon);

  return { skyMesh, ambientParticles };
}
