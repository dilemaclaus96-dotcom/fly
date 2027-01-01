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
 * Unified Realistic Iridescent Cosmic Portal Finish used identically on ALL 10 maps:
 * - ZERO physical/metal ring or pylons (no TorusGeometry)
 * - Deep cosmic dimensional wormhole interior (rich midnight indigo void + swirling
 *   cyan/sapphire/violet/magenta/teal aurora ribbons & receding warp waves — NOT a white moon!)
 * - Subtle, delicate living iridescent energy contour framing the aperture so pilots
 *   instantly recognize it as a cosmic gateway to fly straight through
 * - True 3D receding tunnel layers on +Z (along flight tangent) + inward-spiraling sparks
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

  const accentColor = new THREE.Color(accentHex || 0x22d3ee);
  // Keep a vivid, unmistakable cosmic cyan/violet/magenta palette with a subtle map-accent hint
  const portalAccent = new THREE.Color(0x00d8ff).lerp(accentColor, 0.25);

  const portalGlslLib = /* glsl */ `
    const float PI = 3.14159265359;
    const float TAU = 6.28318530718;

    float hash21(vec2 p) {
      p = fract(p * vec2(234.34, 435.345));
      p += dot(p, p + 34.23);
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
      float a = 0.5;
      mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
      for (int i = 0; i < 4; i++) {
        v += a * vnoise(p);
        p = rot * p * 2.03 + vec2(5.7, 11.3);
        a *= 0.5;
      }
      return v;
    }

    // Cosine iridescent spectrum: deeply saturated cyan -> sapphire -> violet -> magenta -> teal
    // Carefully tuned so jewel tones pop vividly without clipping into a flat white moon!
    vec3 cosmicSpectrum(float t) {
      vec3 a = vec3(0.28, 0.25, 0.56);
      vec3 b = vec3(0.44, 0.42, 0.44);
      vec3 c = vec3(1.0, 1.0, 1.0);
      vec3 d = vec3(0.56, 0.82, 0.12);
      return clamp(a + b * cos(TAU * (c * t + d)), 0.0, 1.0);
    }
  `;

  // 1. PRIMARY DEEP COSMIC VORTEX MEMBRANE (rich dark indigo throat + iridescent spiral aurora + soft contour)
  const membraneMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uProximity: { value: 0 },
      uAccent: { value: portalAccent },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec3 p = position;
        vec2 c = (uv - vec2(0.5)) * 2.0;
        float r = length(c);
        // Funnel the interior slightly inward along +Z (away from approaching ship) for true concave portal depth!
        float dish = (1.0 - smoothstep(0.0, 0.88, r)) * 18.0;
        float ripple = sin(r * 12.0 + uTime * 2.4) * 1.15 * (1.0 - smoothstep(0.68, 0.96, r));
        p.z += dish + ripple;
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
      ${portalGlslLib}

      void main() {
        vec2 c = (vUv - vec2(0.5)) * 2.0;
        float r = length(c);
        if (r > 1.0) discard;

        // Subtle organic breathing warp on the aperture radius so edge feels alive like liquid space-time
        float safeR = max(r, 0.001);
        vec2 dir = c / safeR;
        float rimWave = (fbm(dir * 3.0 + vec2(uTime * 0.22, -uTime * 0.17)) - 0.5) * 0.032;
        float rEff = max(0.0, r + rimWave * smoothstep(0.55, 0.95, r));

        // Singularity-free angle factor (smoothly fades out near center r < 0.14 so zero pinch!)
        float ang = atan(c.y, c.x);
        float angFade = smoothstep(0.02, 0.20, rEff);

        // Domain-warped polar/cartesian vortex coordinates pulling smoothly inward
        float tunnelDepth = log(rEff + 0.12);
        float twistAngle = ang + (1.0 - smoothstep(0.0, 1.0, rEff)) * 3.1 - uTime * 0.42;
        mat2 swirlMat = mat2(cos(twistAngle - ang), -sin(twistAngle - ang),
                             sin(twistAngle - ang),  cos(twistAngle - ang));
        vec2 swirlUv = swirlMat * c;

        // Organic cosmic gas & aurora silk curtains spiraling into the gateway
        float n1 = fbm(swirlUv * 2.55 + vec2(uTime * 0.20, -uTime * 0.16));
        float n2 = fbm(swirlUv * 4.2 + vec2(-uTime * 0.26, uTime * 0.19) + (n1 - 0.5) * 1.45);

        // Three curved iridescent spiral arms streaming smoothly inward
        float armPhase = twistAngle * 3.0 + tunnelDepth * 4.8 - uTime * 1.45 + n1 * 2.1;
        float spiralArms = pow(0.5 + 0.5 * sin(armPhase), 2.1) * angFade;
        float fineFilaments = pow(0.5 + 0.5 * sin(armPhase * 2.0 + n2 * 3.2 + uTime * 0.85), 3.4) * angFade;

        // Concentric inward-moving warp waves guiding the eye straight into the portal throat
        float inwardWave = 0.5 + 0.5 * sin(tunnelDepth * 15.0 - uTime * 3.4 + n1 * 1.8);
        float warpBands = pow(inwardWave, 4.0) * smoothstep(0.06, 0.30, rEff) * (1.0 - smoothstep(0.82, 0.96, rEff));

        // Subtle curved gravitational lensing ripples inside the throat
        float lensRing = exp(-pow((rEff - 0.52) / 0.16, 2.0)) * (0.4 + 0.6 * n2);

        // Deep cosmic palette — rich midnight abyss center, luminous iridescent cyan/violet/magenta ribbons!
        vec3 abyssVoid = vec3(0.015, 0.012, 0.065);
        vec3 deepIndigo = vec3(0.06, 0.04, 0.24);
        vec3 royalBlue = vec3(0.08, 0.34, 0.92);
        vec3 elecCyan = mix(vec3(0.02, 0.82, 0.96), uAccent, 0.28);
        vec3 cosmicViolet = vec3(0.52, 0.18, 0.96);
        vec3 plasmaMagenta = vec3(0.92, 0.22, 0.72);
        vec3 goldSpark = vec3(0.98, 0.74, 0.28);

        // Continuous iridescent phase shifting across space and time
        float iridT = tunnelDepth * 0.62 + (ang / TAU) * 1.0 * angFade + n1 * 0.45 - uTime * 0.18;
        vec3 iridColor = cosmicSpectrum(iridT);
        iridColor = mix(iridColor, mix(elecCyan, plasmaMagenta, 0.5 + 0.5 * sin(iridT * TAU + 1.2)), 0.35);

        // Start from deep cosmic void inside the portal (so it reads as an OPENING into another world, NOT a moon!)
        vec3 col = mix(abyssVoid, deepIndigo, smoothstep(0.0, 0.72, rEff) * 0.85 + n1 * 0.25);

        // Distant faint stars & nebula glimpsed deep inside the other dimension
        vec2 starGrid = swirlUv * 13.0 + vec2(uTime * 0.08, -uTime * 0.06);
        vec2 starCell = floor(starGrid);
        vec2 starF = fract(starGrid) - 0.5;
        float starH = hash21(starCell);
        float starD = length(starF - (vec2(fract(starH * 17.3), fract(starH * 31.7)) - 0.5) * 0.6);
        float star = step(0.84, starH) * exp(-starD * starD * 95.0) * (1.0 - smoothstep(0.52, 0.86, rEff));
        float starTwinkle = 0.6 + 0.4 * sin(uTime * 3.8 + starH * 40.0);
        vec3 starCol = mix(elecCyan, vec3(0.86, 0.72, 1.0), fract(starH * 53.1));
        col += starCol * star * starTwinkle * 1.15;

        // Swirl the deep royal-blue & violet nebula volume
        col += mix(royalBlue, cosmicViolet, n2) * (0.20 + 0.44 * n1) * smoothstep(0.05, 0.88, rEff);

        // Layer the bold iridescent spiral energy arms & delicate filaments
        col += iridColor * spiralArms * (0.60 + 0.42 * smoothstep(0.10, 0.84, rEff));
        col += mix(elecCyan, plasmaMagenta, n2) * fineFilaments * 0.52;

        // Layer receding inward warp waves so the eye feels pulled INSIDE the portal
        col += mix(elecCyan, cosmicViolet, 0.5 + 0.5 * sin(tunnelDepth * 8.0 + uTime)) * warpBands * 0.70;
        col += iridColor * lensRing * 0.24;

        // Subtle glowing cyan-violet event-horizon inner lip (NOT pure white!)
        float innerRiftGlow = exp(-pow((rEff - 0.14) / 0.11, 2.0)) * (0.40 + 0.26 * sin(uTime * 2.2));
        col += mix(cosmicViolet, elecCyan, 0.6) * innerRiftGlow * 0.50;

        // Keep very center dark-indigo/sapphire gateway eye with tiny crisp cyan pinpoint (anti-moon contrast!)
        float coreEye = smoothstep(0.22, 0.0, rEff);
        col = mix(col, abyssVoid + vec3(0.02, 0.10, 0.26) * (0.6 + 0.4 * sin(uTime * 3.0)), coreEye * 0.76);
        float riftSpark = exp(-rEff * rEff * 210.0) * (0.65 + 0.35 * sin(uTime * 4.2));
        col += mix(elecCyan, goldSpark, 0.32) * riftSpark * 0.66;

        // Delicate, crisp iridescent energy CONTOUR right along rEff ~ 0.855 (tells pilot "fly here!" without white blowout)
        float contourMain = exp(-pow((rEff - 0.855) / 0.023, 2.0));
        float contourGlow = exp(-pow((rEff - 0.855) / 0.080, 2.0));
        float contourWave = 0.74 + 0.26 * sin(ang * 5.0 - uTime * 2.3 + n1 * 4.0);
        vec3 contourHue = cosmicSpectrum(ang / TAU + uTime * 0.15 + n2 * 0.22);
        contourHue = mix(contourHue, elecCyan, 0.22);
        col += contourHue * contourGlow * 0.56 * contourWave;
        col += contourHue * contourMain * 0.68;

        // Thin secondary inner harmonic echo contour (adds intricate cosmic lensing realism)
        float innerContour = exp(-pow((rEff - 0.765 + 0.014 * sin(ang * 3.0 + uTime * 1.6)) / 0.015, 2.0));
        col += mix(plasmaMagenta, elecCyan, 0.5 + 0.5 * sin(ang * 2.0 - uTime * 1.2)) * innerContour * 0.42;

        // Soft outer feather immediately past the contour (ZERO foggy moon halo!)
        float apertureMask = 1.0 - smoothstep(0.84, 0.96, rEff);
        float alpha = clamp(apertureMask * 0.97 + contourMain * 0.86 + contourGlow * 0.42, 0.0, 1.0);
        alpha *= 1.0 - smoothstep(0.94, 1.0, r);

        // Fresnel sheen subtly intensifies iridescent contour when viewed at oblique flight angles
        vec3 viewDir = normalize(-vViewPos);
        float fresnel = pow(1.0 - abs(dot(viewDir, vNormalView)), 2.2);
        col += iridColor * fresnel * 0.24 * apertureMask;

        // Proximity excitation when approaching final stretch
        col *= 1.02 + uProximity * 0.20;

        // Soft shoulder roll-off keeps cyan/violet/magenta jewel tones rich (zero white blowout)
        col = col / (vec3(1.0) + max(vec3(0.0), col - vec3(0.72)) * 0.78);

        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const membrane = new THREE.Mesh(new THREE.CircleGeometry(102, 96), membraneMat);
  membrane.name = 'portal-solid-membrane';
  membrane.scale.set(1.0, 0.95, 1.0);
  membrane.renderOrder = 2;
  group.add(membrane);

  // 2. SUBTLE FRONT IRIDESCENT ENERGY CONTOUR & WISPY FLARES (RingGeometry, NOT TorusGeometry!)
  const contourMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uProximity: { value: 0 },
      uAccent: { value: portalAccent },
    },
    vertexShader: /* glsl */ `
      varying vec2 vLocal;
      void main() {
        vLocal = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uProximity;
      uniform vec3 uAccent;
      varying vec2 vLocal;
      ${portalGlslLib}

      void main() {
        float r = length(vLocal);
        // Normalized across RingGeometry(80, 107) — aligns seamlessly with membrane contour at ~87.2m
        float rn = (r - 80.0) / 27.0;
        if (rn < 0.0 || rn > 1.0) discard;

        float ang = atan(vLocal.y, vLocal.x);
        float w = fbm(vec2(cos(ang) * 2.4, sin(ang) * 2.4) + vec2(uTime * 0.28, -uTime * 0.24));
        float w2 = fbm(vec2(cos(ang) * 5.2 + 3.1, sin(ang) * 5.2 - 1.7) + vec2(-uTime * 0.38, uTime * 0.21));

        // Delicate undulating iridescent rim filament around rn ~ 0.28 (vivid hue, NOT white ring!)
        float centerPos = 0.28 + (w - 0.5) * 0.14;
        float coreLine = exp(-pow((rn - centerPos) / 0.064, 2.0));
        float outerMist = exp(-pow((rn - (centerPos + 0.09)) / 0.24, 2.0)) * (0.44 + 0.56 * w2);

        // Delicate outward energy wisps licking tangentially off the rim
        float arcBreak = smoothstep(0.28, 0.78, sin(ang * 4.0 - uTime * 1.65 + w * 4.2) * 0.5 + 0.5);
        float secondaryStrand = exp(-pow((rn - (0.50 + 0.14 * sin(ang * 3.0 + uTime * 1.3))) / 0.056, 2.0)) * arcBreak;

        // Smooth multi-spectral iridescent shift around contour (cyan -> sapphire -> violet -> magenta -> teal)
        vec3 col = cosmicSpectrum(ang / TAU + uTime * 0.14 + w * 0.20);
        col = mix(col, vec3(0.04, 0.94, 0.80), smoothstep(0.62, 0.95, sin(ang * 2.0 + uTime * 0.8 + w * 3.0) * 0.5 + 0.5) * 0.32);
        col = mix(col, uAccent, 0.18);
        vec3 rimCoreCol = mix(col, vec3(0.84, 0.92, 1.0), 0.08);

        float edgeFade = smoothstep(0.0, 0.12, rn) * smoothstep(1.0, 0.72, rn);
        vec3 finalCol = rimCoreCol * coreLine * 0.74 + col * (outerMist * 0.46 + secondaryStrand * 0.62);
        float alpha = clamp((coreLine * 0.78 + outerMist * 0.36 + secondaryStrand * 0.54) * edgeFade, 0.0, 1.0);
        alpha *= 0.90 + 0.10 * sin(uTime * 2.1 + ang * 2.0);
        finalCol *= 1.0 + uProximity * 0.20;

        gl_FragColor = vec4(finalCol, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const eventContour = new THREE.Mesh(new THREE.RingGeometry(80, 107, 96, 1), contourMat);
  eventContour.name = 'portal-event-contour';
  eventContour.scale.set(1.0, 0.95, 1.0);
  eventContour.position.z = -1.6;
  eventContour.renderOrder = 3;
  group.add(eventContour);

  // 3. RECEDING 3D PARALLAX TUNNEL RINGS (+Z goes deeper along flight tangent away from ship!)
  const makeTunnelRingMat = (
    innerR: number,
    outerR: number,
    phaseOffset: number,
    opacityScale: number
  ) =>
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uInnerR: { value: innerR },
        uOuterR: { value: outerR },
        uPhase: { value: phaseOffset },
        uOpacity: { value: opacityScale },
        uAccent: { value: portalAccent },
      },
      vertexShader: /* glsl */ `
        varying vec2 vLocal;
        void main() {
          vLocal = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uInnerR;
        uniform float uOuterR;
        uniform float uPhase;
        uniform float uOpacity;
        uniform vec3 uAccent;
        varying vec2 vLocal;
        ${portalGlslLib}

        void main() {
          float r = length(vLocal);
          float rn = clamp((r - uInnerR) / max(0.001, uOuterR - uInnerR), 0.0, 1.0);
          float ang = atan(vLocal.y, vLocal.x);
          float swirl = fbm(vec2(cos(ang) * 2.2, sin(ang) * 2.2) + vec2(uTime * 0.35 + uPhase, -uTime * 0.22));
          float edgeSoft = sin(rn * PI);
          // Feathered organic aurora arcs (never stiff neon hoops!)
          float arc = 0.22 + 0.78 * pow(max(0.0, sin(ang * 3.0 - uTime * 2.1 + uPhase * 4.0 + swirl * 3.2) * 0.5 + 0.5), 1.6);
          float soft = pow(max(0.0, edgeSoft), 2.2) * arc;
          vec3 col = cosmicSpectrum(ang / TAU - uTime * 0.16 + uPhase * 0.36 + rn * 0.24 + swirl * 0.12);
          col = mix(col, uAccent, 0.16);
          float pulse = 0.78 + 0.22 * sin(uTime * 2.4 + uPhase * 6.0);
          gl_FragColor = vec4(col, soft * uOpacity * pulse);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

  const depthRingMidMat = makeTunnelRingMat(54, 85, 0.35, 0.46);
  const depthRingMid = new THREE.Mesh(new THREE.RingGeometry(54, 85, 72, 1), depthRingMidMat);
  depthRingMid.name = 'portal-depth-sheen';
  depthRingMid.scale.set(1.0, 0.95, 1.0);
  depthRingMid.position.z = 13.5;
  depthRingMid.renderOrder = 3;
  group.add(depthRingMid);

  const depthRingDeepMat = makeTunnelRingMat(27, 58, 1.1, 0.50);
  const depthRingDeep = new THREE.Mesh(new THREE.RingGeometry(27, 58, 64, 1), depthRingDeepMat);
  depthRingDeep.name = 'portal-depth-ring-deep';
  depthRingDeep.scale.set(1.0, 0.95, 1.0);
  depthRingDeep.position.z = 32.0;
  depthRingDeep.renderOrder = 3;
  group.add(depthRingDeep);

  // 4. SUBTLE COLORED COSMIC AURA (deep sapphire/violet/magenta glow outside the rim — NEVER a white moon fog!)
  const haloMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uProximity: { value: 0 },
      uAccent: { value: portalAccent },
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
      ${portalGlslLib}

      void main() {
        vec2 c = (vUv - vec2(0.5)) * 2.0;
        float r = length(c);
        if (r > 1.0) discard;
        // Ring-hugging aura peaked right outside the portal rim, reaching EXACT zero well before edge!
        float rimAura = exp(-pow((r - 0.62) / 0.18, 2.0)) * smoothstep(0.96, 0.56, r);
        float ang = atan(c.y, c.x);
        float w = 0.72 + 0.28 * fbm(vec2(cos(ang) * 2.2, sin(ang) * 2.2) + vec2(uTime * 0.16, -uTime * 0.14));
        vec3 col = mix(vec3(0.18, 0.24, 0.96), cosmicSpectrum(ang / TAU + uTime * 0.09), 0.72);
        col = mix(col, uAccent, 0.16);
        float pulse = 0.90 + 0.10 * sin(uTime * 1.6);
        float alpha = rimAura * w * (0.36 + 0.14 * uProximity) * pulse;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const halo = new THREE.Mesh(new THREE.PlaneGeometry(300, 285), haloMat);
  halo.name = 'portal-atmospheric-halo';
  halo.position.z = 4.0;
  halo.renderOrder = 0;
  group.add(halo);

  // 5. IRIDESCENT INWARD-SPIRALING PLASMA MOTES (drawn from outer rim into the vortex throat!)
  const moteCount = 96;
  const motePositions = new Float32Array(moteCount * 3);
  const moteSeeds = new Float32Array(moteCount * 4); // baseRadius, angle, phase, hueSeed
  for (let i = 0; i < moteCount; i++) {
    const h1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const f1 = h1 - Math.floor(h1);
    const h2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
    const f2 = h2 - Math.floor(h2);
    const h3 = Math.sin(i * 419.2 + 71.9) * 43758.5453;
    const f3 = h3 - Math.floor(h3);
    const h4 = Math.sin(i * 631.7 + 41.3) * 43758.5453;
    const f4 = h4 - Math.floor(h4);
    const rad = 64 + f1 * 52;
    const ang = f2 * Math.PI * 2;
    motePositions[i * 3] = Math.cos(ang) * rad;
    motePositions[i * 3 + 1] = Math.sin(ang) * rad * 0.95;
    motePositions[i * 3 + 2] = 0;
    moteSeeds[i * 4] = rad;
    moteSeeds[i * 4 + 1] = ang;
    moteSeeds[i * 4 + 2] = f3;
    moteSeeds[i * 4 + 3] = f4;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  moteGeo.setAttribute('aSeed', new THREE.BufferAttribute(moteSeeds, 4));

  const moteMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      attribute vec4 aSeed;
      varying float vLife;
      varying float vHue;
      void main() {
        // Continuous spiral suction inward from rim into the +Z wormhole throat
        float cycle = fract(aSeed.z + uTime * (0.14 + aSeed.w * 0.14));
        float rad = mix(aSeed.x, 14.0, cycle * cycle);
        float ang = aSeed.y + uTime * (0.35 + aSeed.w * 0.45) + cycle * 2.1;
        float z = mix(-12.0, 38.0, cycle);
        vec3 p = vec3(cos(ang) * rad, sin(ang) * rad * 0.95, z);
        vLife = sin(cycle * 3.14159265);
        vHue = aSeed.w;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp((225.0 / max(18.0, -mv.z)) * (0.6 + vLife * 0.9), 2.0, 10.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vLife;
      varying float vHue;
      void main() {
        vec2 d = gl_PointCoord - vec2(0.5);
        float r = length(d) * 2.0;
        if (r > 1.0) discard;
        float glow = pow(1.0 - r, 2.2);
        vec3 cyan = vec3(0.08, 0.92, 1.0);
        vec3 violet = vec3(0.62, 0.28, 1.0);
        vec3 magenta = vec3(0.98, 0.28, 0.78);
        vec3 gold = vec3(1.0, 0.78, 0.30);
        vec3 col = vHue < 0.38 ? cyan : (vHue < 0.68 ? violet : (vHue < 0.90 ? magenta : gold));
        gl_FragColor = vec4(col, glow * vLife * 0.88);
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
  motes.renderOrder = 4;
  group.add(motes);

  return {
    kind,
    group,
    update: (timeSec, playerT) => {
      const proximity = THREE.MathUtils.clamp((playerT - 0.82) / 0.17, 0, 1);
      membraneMat.uniforms.uTime.value = timeSec;
      membraneMat.uniforms.uProximity.value = proximity;
      contourMat.uniforms.uTime.value = timeSec;
      contourMat.uniforms.uProximity.value = proximity;
      depthRingMidMat.uniforms.uTime.value = timeSec;
      depthRingDeepMat.uniforms.uTime.value = timeSec;
      haloMat.uniforms.uTime.value = timeSec;
      haloMat.uniforms.uProximity.value = proximity;
      moteMat.uniforms.uTime.value = timeSec;
      // Subtle counter-rotation of the receding tunnel rings for real cosmic depth feel
      depthRingMid.rotation.z = timeSec * 0.12;
      depthRingDeep.rotation.z = -timeSec * 0.18;
    },
  };
}
