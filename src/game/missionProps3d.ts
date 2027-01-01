import * as THREE from 'three';
import type { FinishLandmarkKind } from './missionModes';

export interface FinishLandmarkRuntime {
  kind: FinishLandmarkKind;
  group: THREE.Group;
  update: (
    timeSec: number,
    playerT: number,
    opts?: { generatorsDestroyed?: number; generatorsRequired?: number }
  ) => void;
}

export interface HoloCardCapsuleNode {
  id: number;
  t: number;
  pos: THREE.Vector3;
  group: THREE.Group;
  innerCard: THREE.Mesh;
  outerRing: THREE.Mesh;
  collected: boolean;
}

export interface MissionPropNode {
  id: number;
  kind: 'reactor_ring' | 'energy_core' | 'laser_gate' | 'cargo_crate' | 'mission_coin';
  t: number;
  offsetX: number;
  offsetY: number;
  pos: THREE.Vector3;
  radius: number;
  group: THREE.Group;
  spinner: THREE.Object3D;
  resolved: boolean;
}

export interface RiskTwinPortalsNode {
  group: THREE.Group;
  greenCenter: THREE.Vector3;
  redCenter: THREE.Vector3;
  greenRing: THREE.Mesh;
  redRing: THREE.Mesh;
  active: boolean;
}

export function createHoloCardCapsuleMesh(accentHex = 0x38e8ff): {
  group: THREE.Group;
  innerCard: THREE.Mesh;
  outerRing: THREE.Mesh;
} {
  const group = new THREE.Group();

  // Giant unmistakable luminous holographic Ship-Component Crystal Core (visible from 500m+!)
  const coreGeo = new THREE.OctahedronGeometry(4.2, 0);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x0b1d3a,
    emissive: accentHex,
    emissiveIntensity: 2.1,
    metalness: 0.72,
    roughness: 0.16,
  });
  const innerCard = new THREE.Mesh(coreGeo, coreMat);
  innerCard.scale.set(0.95, 1.38, 0.95);
  group.add(innerCard);

  // Inner bright golden energy core
  const innerGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(2.1, 0),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, toneMapped: false })
  );
  innerCard.add(innerGem);

  // Translucent luminous containment cube frame
  const outerShell = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 6.8, 6.8),
    new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  innerCard.add(outerShell);

  // Dual wide luminous gyroscopic beacon rings
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(6.6, 0.36, 10, 36),
    new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  outerRing.rotation.x = Math.PI * 0.32;
  group.add(outerRing);

  const beaconRing = new THREE.Mesh(
    new THREE.TorusGeometry(8.4, 0.24, 8, 32),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  beaconRing.rotation.y = Math.PI * 0.44;
  outerRing.add(beaconRing);

  // Vertical glowing light beacon pillar so players immediately spot ship components from afar!
  const beaconBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 1.35, 42, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  group.add(beaconBeam);

  return { group, innerCard, outerRing };
}

export function createReactorRingMesh(): { group: THREE.Group; spinner: THREE.Object3D } {
  const group = new THREE.Group();
  const spinner = new THREE.Group();
  group.add(spinner);

  const outer = new THREE.Mesh(
    new THREE.TorusGeometry(13.5, 0.72, 10, 8),
    new THREE.MeshBasicMaterial({
      color: 0x38e8ff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  spinner.add(outer);

  const inner = new THREE.Mesh(
    new THREE.TorusGeometry(11.6, 0.32, 8, 24),
    new THREE.MeshBasicMaterial({
      color: 0xe0f8ff,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  spinner.add(inner);

  return { group, spinner };
}

export function createEnergyCoreMesh(): { group: THREE.Group; spinner: THREE.Object3D } {
  const group = new THREE.Group();
  const spinner = new THREE.Group();
  group.add(spinner);

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(3.8, 1),
    new THREE.MeshStandardMaterial({
      color: 0x2e1065,
      emissive: 0xc084fc,
      emissiveIntensity: 1.85,
      metalness: 0.6,
      roughness: 0.18,
    })
  );
  spinner.add(core);

  const ringA = new THREE.Mesh(
    new THREE.TorusGeometry(6.2, 0.3, 8, 28),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  ringA.rotation.x = Math.PI * 0.35;
  spinner.add(ringA);

  const ringB = new THREE.Mesh(
    new THREE.TorusGeometry(7.6, 0.2, 8, 24),
    new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  ringB.rotation.y = Math.PI * 0.42;
  spinner.add(ringB);

  // Single glowing downward chevron arrow above the core (clear pickup cue, less loud than twin arrows)
  const arrowGroup = new THREE.Group();
  const arrowMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const armGeo = new THREE.BoxGeometry(2.6, 0.52, 0.45);
  const leftArm = new THREE.Mesh(armGeo, arrowMat);
  leftArm.position.set(-0.92, 0.68, 0);
  leftArm.rotation.z = -Math.PI / 4;
  const rightArm = new THREE.Mesh(armGeo, arrowMat);
  rightArm.position.set(0.92, 0.68, 0);
  rightArm.rotation.z = Math.PI / 4;
  arrowGroup.add(leftArm, rightArm);
  arrowGroup.position.set(0, 10.6, 0);
  arrowGroup.scale.setScalar(1.35);
  group.add(arrowGroup);

  return { group, spinner };
}

export function createCargoCrateMesh(): { group: THREE.Group; spinner: THREE.Object3D } {
  const group = new THREE.Group();
  const spinner = new THREE.Group();
  group.add(spinner);

  // Armored sci-fi orbital cargo container
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 4.6, 5.2),
    new THREE.MeshStandardMaterial({
      color: 0x16243d,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.45,
      metalness: 0.78,
      roughness: 0.24,
    })
  );
  spinner.add(body);

  // Glowing golden-amber cargo lock bands
  const bandMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    toneMapped: false,
  });
  for (const sx of [-2.4, 2.4]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.95, 5.55), bandMat);
    band.position.x = sx;
    spinner.add(band);
  }
  const coreStripe = new THREE.Mesh(
    new THREE.BoxGeometry(7.5, 0.9, 5.55),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, toneMapped: false })
  );
  spinner.add(coreStripe);

  // Spinning holographic pickup ring so crate reads clearly at 400m+
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(6.8, 0.3, 8, 28),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  halo.rotation.x = Math.PI * 0.38;
  spinner.add(halo);

  // Subtle vertical cyan beacon beam
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 1.05, 34, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  group.add(beam);

  // Floating golden downward chevron above the crate
  const arrowGroup = new THREE.Group();
  const arrowMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const armGeo = new THREE.BoxGeometry(2.6, 0.52, 0.45);
  const leftArm = new THREE.Mesh(armGeo, arrowMat);
  leftArm.position.set(-0.92, 0.68, 0);
  leftArm.rotation.z = -Math.PI / 4;
  const rightArm = new THREE.Mesh(armGeo, arrowMat);
  rightArm.position.set(0.92, 0.68, 0);
  rightArm.rotation.z = Math.PI / 4;
  arrowGroup.add(leftArm, rightArm);
  arrowGroup.position.set(0, 9.6, 0);
  arrowGroup.scale.setScalar(1.3);
  group.add(arrowGroup);

  return { group, spinner };
}

export function createLaserGateBarrierMesh(): { group: THREE.Group; spinner: THREE.Object3D } {
  const group = new THREE.Group();

  // Outer hexagonal frame showing safe center opening
  const frame = new THREE.Mesh(
    new THREE.TorusGeometry(19.5, 0.65, 8, 6),
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.7,
      metalness: 0.85,
      roughness: 0.25,
    })
  );
  group.add(frame);

  // Rotating laser blades on outer rim (leave center r <= 12 safe!)
  const spinner = new THREE.Group();
  group.add(spinner);

  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xff245c,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });

  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 8.8, 8), beamMat);
    const rad = 14.5;
    blade.position.set(Math.cos(ang) * rad, Math.sin(ang) * rad, 0);
    blade.rotation.z = ang + Math.PI / 2;
    spinner.add(blade);
  }

  return { group, spinner };
}

export function createRiskTwinPortalsNode(
  centerPos: THREE.Vector3,
  tangent: THREE.Vector3
): RiskTwinPortalsNode {
  const group = new THREE.Group();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(tangent, worldUp);
  if (right.lengthSq() < 1e-4) right.set(1, 0, 0);
  right.normalize();

  const offset = 28;
  const greenCenter = centerPos.clone().addScaledVector(right, -offset);
  const redCenter = centerPos.clone().addScaledVector(right, offset);

  const buildPortal = (pos: THREE.Vector3, primaryHex: number, coreHex: number): THREE.Mesh => {
    const holder = new THREE.Group();
    holder.position.copy(pos);
    holder.lookAt(pos.clone().add(tangent));

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(18.5, 1.35, 12, 36),
      new THREE.MeshBasicMaterial({
        color: primaryHex,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    holder.add(ring);

    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(17.2, 32),
      new THREE.MeshBasicMaterial({
        color: coreHex,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    holder.add(disc);
    group.add(holder);
    return ring;
  };

  const greenRing = buildPortal(greenCenter, 0x10b981, 0x34d399);
  const redRing = buildPortal(redCenter, 0xff245c, 0xfb7185);

  return {
    group,
    greenCenter,
    redCenter,
    greenRing,
    redRing,
    active: true,
  };
}

/**
 * Unified Realistic Glowing Solid Portal Finish used identically on ALL 10 maps:
 * - ZERO physical/metal ring or pylons
 * - ZERO empty hole in the middle — completely filled, softly shimmering liquid-light membrane
 * - Multi-layer domain-warped GLSL shaders with subtle pearlescent iridescent color shifting,
 *   3D parallax depth sheen, natural atmospheric glow veil, and gently drifting stardust motes
 */
export function createUniqueMapFinishLandmark(
  kind: FinishLandmarkKind,
  pos: THREE.Vector3,
  tangent: THREE.Vector3,
  accentHex: number
): FinishLandmarkRuntime {
  const group = new THREE.Group();
  group.position.copy(pos);
  group.lookAt(pos.clone().add(tangent));
  group.name = `unique-finish-${kind}`;

  const accentColor = new THREE.Color(accentHex || 0x58d8ff);
  // Blend map accent gently with a unified pearlescent-celestial cyan/indigo/opal core palette
  // so every map's finish is unmistakably the same iconic, natural, photorealistic portal.
  const coreTint = new THREE.Color(0x9ceeff).lerp(accentColor, 0.22);

  const portalNoiseChunk = /* glsl */ `
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
        mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }
    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.52;
      mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
      for (int i = 0; i < 4; i++) {
        v += a * vnoise(p);
        p = rot * p * 2.04 + vec2(7.1, 13.3);
        a *= 0.5;
      }
      return v;
    }
  `;

  // 1. PRIMARY SOLID-CENTER SHIMMERING PORTAL MEMBRANE (NO hole, NO hard metal ring!)
  const membraneMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uProximity: { value: 0 },
      uAccent: { value: coreTint },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec3 p = position;
        float r = length(uv - vec2(0.5)) * 2.0;
        // Subtle organic liquid breathing ripple across the portal face
        float wave = sin(r * 7.5 - uTime * 1.45) * 1.25 + sin((uv.x - uv.y) * 9.0 + uTime * 1.1) * 0.6;
        p.z += wave * (1.0 - smoothstep(0.65, 1.0, r));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vViewPos = mv.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uProximity;
      uniform vec3 uAccent;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      ${portalNoiseChunk}

      void main() {
        vec2 c = (vUv - vec2(0.5)) * 2.0;
        float r = length(c);
        if (r > 1.0) discard;

        // Completely filled solid interior (alpha = 1.0 in center — ZERO hole!), smoothly feathering edge into space
        float solidMask = 1.0 - smoothstep(0.72, 1.0, r);
        float softEdge = 1.0 - smoothstep(0.52, 0.99, r);

        // Singularity-free organic silk-like currents swirling smoothly (zero center pinch!)
        float swirlAmt = smoothstep(0.0, 0.42, r) * 0.22;
        mat2 swirlRot = mat2(cos(uTime * 0.14 + r * 0.9), -sin(uTime * 0.14 + r * 0.9),
                             sin(uTime * 0.14 + r * 0.9),  cos(uTime * 0.14 + r * 0.9));
        vec2 warpCoord = mix(c, swirlRot * c, swirlAmt) * 2.15;
        float w1 = fbm(warpCoord + vec2(uTime * 0.16, -uTime * 0.11));
        float w2 = fbm(warpCoord * 1.65 + vec2(-uTime * 0.12, uTime * 0.15) + (w1 - 0.5) * 1.35);
        float shimmer = fbm(c * 4.2 + vec2(w2 * 1.4 - uTime * 0.22, w1 * 1.4 + uTime * 0.18));

        // Gentle concentric luminous breath ripples drifting softly inward/outward
        float ripple = 0.5 + 0.5 * sin(r * 10.5 - uTime * 1.7 + w1 * 3.8);
        float caustic = pow(clamp(shimmer * 0.68 + w2 * 0.45, 0.0, 1.0), 2.1);

        // Subtle pearlescent iridescent palette:
        // rich sapphire-indigo core depth -> natural cyan-aqua silk -> soft opal/lavender-gold shimmer glints
        vec3 deepSapphire = vec3(0.07, 0.22, 0.50);
        vec3 aquaSilk = mix(vec3(0.22, 0.66, 0.94), uAccent, 0.32);
        vec3 opalMist = vec3(0.72, 0.84, 0.98);
        vec3 pearlWarm = vec3(0.98, 0.92, 0.82);
        vec3 violetTint = vec3(0.58, 0.52, 0.94);

        float irid = 0.5 + 0.5 * sin((c.x * 2.2 - c.y * 1.8) + w2 * 4.8 - uTime * 0.40 + r * 3.1);
        vec3 col = mix(deepSapphire, aquaSilk, smoothstep(0.18, 0.82, w1 * 0.65 + w2 * 0.45));
        col = mix(col, violetTint, smoothstep(0.58, 0.95, irid) * (0.20 + 0.22 * r));
        col = mix(col, opalMist, caustic * 0.62 + ripple * 0.14);

        // Luminous velvety center glow (completely filled, zero dark hole!)
        float centerPearl = exp(-r * r * 3.0) * (0.58 + 0.20 * shimmer + 0.18 * uProximity);
        col = mix(col, pearlWarm, clamp(centerPearl * 0.72, 0.0, 0.76));

        // Natural soft atmospheric rim luminance (NO hard mechanical outline ring!)
        float rimBand = exp(-pow((r - 0.72) / 0.18, 2.0)) * (0.46 + 0.26 * w2);
        vec3 viewDir = normalize(-vViewPos);
        float fresnel = pow(1.0 - abs(dot(viewDir, vNormalView)), 1.6);
        col += (aquaSilk * 0.62 + opalMist * 0.36) * (rimBand * 0.62 + fresnel * 0.22);

        // Fine sparkling micro-caustic glints drifting organically inside the portal surface
        float glint = pow(clamp(fbm(c * 11.0 + vec2(uTime * 0.24, -uTime * 0.19)), 0.0, 1.0), 6.0);
        col += pearlWarm * glint * 0.85 * softEdge;

        // Smooth edge feathering into deep space while center stays lush and dense
        float alpha = clamp(solidMask * (0.94 + 0.06 * w1) + rimBand * 0.24, 0.0, 1.0);
        col *= 0.92 + uProximity * 0.20;

        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: true,
    side: THREE.DoubleSide,
  });

  const membrane = new THREE.Mesh(new THREE.CircleGeometry(78, 72), membraneMat);
  membrane.name = 'portal-solid-membrane';
  membrane.scale.set(1.0, 0.92, 1.0);
  membrane.renderOrder = 2;
  group.add(membrane);

  // 2. DEEP PARALLAX BACK-SHEEN (offset on Z to create real 3D window depth on approach!)
  const depthSheenMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAccent: { value: coreTint },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uAccent;
      varying vec2 vUv;
      ${portalNoiseChunk}

      void main() {
        vec2 c = (vUv - vec2(0.5)) * 2.0;
        float r = length(c);
        if (r > 1.0) discard;
        float fade = pow(clamp(1.0 - r, 0.0, 1.0), 1.65);
        float n = fbm(c * 2.6 + vec2(-uTime * 0.14, uTime * 0.11));
        vec3 col = mix(vec3(0.32, 0.62, 1.0), vec3(0.84, 0.72, 1.0), smoothstep(0.3, 0.85, n));
        col = mix(col, uAccent, 0.25);
        gl_FragColor = vec4(col * 0.95, fade * (0.28 + 0.22 * n));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const depthSheen = new THREE.Mesh(new THREE.CircleGeometry(96, 56), depthSheenMat);
  depthSheen.name = 'portal-depth-sheen';
  depthSheen.scale.set(1.02, 0.94, 1.0);
  depthSheen.position.z = -5.5;
  depthSheen.renderOrder = 1;
  group.add(depthSheen);

  // 3. SOFT ATMOSPHERIC RADIANCE HALO (diffused cosmic bloom with NO hard ring!)
  const haloMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uProximity: { value: 0 },
      uAccent: { value: coreTint },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uProximity;
      uniform vec3 uAccent;
      varying vec2 vUv;
      void main() {
        vec2 c = (vUv - vec2(0.5)) * 2.0;
        float r = length(c);
        if (r > 1.0) discard;
        // Ultra-soft falloff reaching EXACT zero long before the disc border (ZERO circular cutoff!)
        float edgeFade = smoothstep(0.96, 0.30, r);
        float coreAura = exp(-r * r * 3.8) * edgeFade;
        float pulse = 0.92 + 0.08 * sin(uTime * 1.4);
        vec3 col = mix(vec3(0.24, 0.56, 0.96), vec3(0.76, 0.92, 1.0), exp(-r * r * 5.8));
        col = mix(col, uAccent, 0.22);
        float alpha = coreAura * (0.38 + 0.14 * uProximity) * pulse;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const halo = new THREE.Mesh(new THREE.PlaneGeometry(250, 232), haloMat);
  halo.name = 'portal-atmospheric-halo';
  halo.position.z = -2.0;
  halo.renderOrder = 0;
  group.add(halo);

  // 4. SUBTLE DRIFTING STARDUST MOTES suspended inside & around the portal glow
  const moteCount = 64;
  const motePositions = new Float32Array(moteCount * 3);
  const moteSeeds = new Float32Array(moteCount * 3); // radius, angle, phase/speed
  for (let i = 0; i < moteCount; i++) {
    const h1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const f1 = h1 - Math.floor(h1);
    const h2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
    const f2 = h2 - Math.floor(h2);
    const h3 = Math.sin(i * 419.2 + 71.9) * 43758.5453;
    const f3 = h3 - Math.floor(h3);
    const rad = Math.sqrt(f1) * 86;
    const ang = f2 * Math.PI * 2;
    motePositions[i * 3] = Math.cos(ang) * rad;
    motePositions[i * 3 + 1] = Math.sin(ang) * rad * 0.92;
    motePositions[i * 3 + 2] = (f3 - 0.5) * 32;
    moteSeeds[i * 3] = rad;
    moteSeeds[i * 3 + 1] = ang;
    moteSeeds[i * 3 + 2] = f3;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  moteGeo.setAttribute('aSeed', new THREE.BufferAttribute(moteSeeds, 3));

  const moteMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAccent: { value: coreTint },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      attribute vec3 aSeed;
      varying float vTwinkle;
      void main() {
        float ang = aSeed.y + uTime * (0.06 + aSeed.z * 0.12);
        float rad = aSeed.x + sin(uTime * 0.8 + aSeed.z * 6.283) * 4.5;
        vec3 p = vec3(cos(ang) * rad, sin(ang) * rad * 0.92, position.z + sin(uTime * 1.1 + aSeed.z * 12.0) * 6.0);
        vTwinkle = 0.45 + 0.55 * sin(uTime * 2.4 + aSeed.z * 25.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp((165.0 / max(18.0, -mv.z)) * (0.65 + vTwinkle * 0.85), 2.0, 9.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uAccent;
      varying float vTwinkle;
      void main() {
        vec2 d = gl_PointCoord - vec2(0.5);
        float r = length(d) * 2.0;
        if (r > 1.0) discard;
        float glow = pow(1.0 - r, 2.2);
        vec3 col = mix(uAccent, vec3(1.0, 0.97, 0.92), 0.65);
        gl_FragColor = vec4(col, glow * vTwinkle * 0.82);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });

  const motes = new THREE.Points(moteGeo, moteMat);
  motes.name = 'portal-stardust-motes';
  motes.frustumCulled = false;
  motes.renderOrder = 3;
  group.add(motes);

  return {
    kind,
    group,
    update: (timeSec, playerT) => {
      const proximity = THREE.MathUtils.clamp((playerT - 0.82) / 0.17, 0, 1);
      membraneMat.uniforms.uTime.value = timeSec;
      membraneMat.uniforms.uProximity.value = proximity;
      depthSheenMat.uniforms.uTime.value = timeSec;
      haloMat.uniforms.uTime.value = timeSec;
      haloMat.uniforms.uProximity.value = proximity;
      moteMat.uniforms.uTime.value = timeSec;
    },
  };
}
