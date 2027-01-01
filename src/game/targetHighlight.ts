import * as THREE from 'three';

export interface TargetRimMaterialSet {
  fresnelMat: THREE.ShaderMaterial;
  contourMat: THREE.ShaderMaterial;
  haloMat: THREE.SpriteMaterial;
  haloTex: THREE.CanvasTexture | null;
  dispose: () => void;
}

function createRedAuraTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(255, 68, 72, 0.58)');
  grad.addColorStop(0.28, 'rgba(255, 24, 52, 0.34)');
  grad.addColorStop(0.62, 'rgba(220, 12, 42, 0.11)');
  grad.addColorStop(1.0, 'rgba(180, 0, 24, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Shared lightweight Three.js material set for unmistakable, dramatic glowing red edge/rim
 * outlines around mission-target enemy spacecraft (e.g. dark stealth Spectre / Helios).
 *
 * Combines:
 *  1. FrontSide additive Fresnel rim shader — wraps curved fuselage & wing edges in a blazing
 *     scarlet rim glow while preserving the dark stealth body inside.
 *  2. Distance-adaptive normal-extruded BackSide silhouette outline shader — draws a crisp,
 *     high-contrast glowing crimson edge around wings, tail fins, and fuselage that stays clearly
 *     visible both up close (40m) and far ahead (300-550m).
 *  3. Soft additive crimson aura halo sprite behind the target ship so it pops unmistakably
 *     against dark space and starfields without turning the ship itself red.
 */
export function createTargetRimMaterialSet(): TargetRimMaterialSet {
  const fresnelMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorCore: { value: new THREE.Color(0xff1836) },
      uColorHot: { value: new THREE.Color(0xff8c69) },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColorCore;
      uniform vec3 uColorHot;

      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        float ndotv = clamp(abs(dot(normalize(vViewDir), normalize(vNormal))), 0.0, 1.0);
        float rim = pow(1.0 - ndotv, 1.45);
        float pulse = 0.84 + 0.16 * sin(uTime * 6.2);
        vec3 col = mix(uColorCore, uColorHot, smoothstep(0.38, 0.92, rim));
        // Keep center dark stealth hull visible while lighting every bevel & wing edge intensely
        float alpha = clamp((rim * 1.95 + 0.07) * pulse, 0.0, 0.98);
        if (alpha < 0.04) discard;
        gl_FragColor = vec4(col * 1.25, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    toneMapped: false,
  });

  const contourMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOutlineWidth: { value: 0.17 },
      uColor: { value: new THREE.Color(0xff1f3a) },
    },
    vertexShader: `
      uniform float uOutlineWidth;
      uniform float uTime;

      void main() {
        float breathe = 1.0 + 0.16 * sin(uTime * 6.2);
        vec4 mvCenter = modelViewMatrix * vec4(position, 1.0);
        float viewDist = length(mvCenter.xyz);
        // Scale extrusion gently with distance so the red contour stays unmistakable even at 400m
        float distScale = clamp(viewDist * 0.009, 1.0, 4.6);
        vec3 n = length(normal) > 0.0001 ? normalize(normal) : vec3(0.0, 1.0, 0.0);
        vec3 extruded = position + n * (uOutlineWidth * breathe * distScale);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(extruded, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;

      void main() {
        float pulse = 0.84 + 0.16 * sin(uTime * 6.2);
        gl_FragColor = vec4(uColor * (1.35 * pulse), 0.98);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    toneMapped: false,
  });

  const haloTex = createRedAuraTexture();
  const haloMat = new THREE.SpriteMaterial({
    map: haloTex,
    color: new THREE.Color(0xff243d),
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });

  return {
    fresnelMat,
    contourMat,
    haloMat,
    haloTex,
    dispose: () => {
      fresnelMat.dispose();
      contourMat.dispose();
      haloMat.dispose();
      haloTex?.dispose();
    },
  };
}

/**
 * Attaches glowing red edge/rim highlight overlays + soft crimson backlight aura onto all
 * structural meshes of a target aircraft rig.
 * Returns the list of attached overlay objects so the caller can toggle visibility on crash.
 */
export function attachTargetRedRimHighlight(
  rigRoot: THREE.Object3D,
  mats: TargetRimMaterialSet
): THREE.Object3D[] {
  const overlays: THREE.Object3D[] = [];
  const sourceMeshes: THREE.Mesh[] = [];

  rigRoot.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.userData?.isTargetRimOverlay) return;
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (!mat) return;
    // Skip additive/transparent exhaust plumes, thruster flames, shadows, and tiny FX sprites
    if (mat.transparent && (mat.opacity ?? 1) < 0.72) return;
    if (mat.blending === THREE.AdditiveBlending) return;
    const geo = obj.geometry;
    if (!geo || !geo.attributes?.position || !geo.attributes?.normal) return;
    sourceMeshes.push(obj);
  });

  for (const src of sourceMeshes) {
    // 1. Intense glowing Fresnel rim overlay along every hull bevel and wingtip
    const rimMesh = new THREE.Mesh(src.geometry, mats.fresnelMat);
    rimMesh.scale.setScalar(1.022);
    rimMesh.renderOrder = 6;
    rimMesh.frustumCulled = src.frustumCulled;
    rimMesh.userData.isTargetRimOverlay = true;
    src.add(rimMesh);
    overlays.push(rimMesh);

    // 2. Distance-adaptive normal-extruded outer glowing crimson silhouette edge
    const contourMesh = new THREE.Mesh(src.geometry, mats.contourMat);
    contourMesh.renderOrder = 5;
    contourMesh.frustumCulled = src.frustumCulled;
    contourMesh.userData.isTargetRimOverlay = true;
    src.add(contourMesh);
    overlays.push(contourMesh);
  }

  // 3. Soft crimson radial halo aura centered on the ship so it reads instantly even at 450m
  const auraSprite = new THREE.Sprite(mats.haloMat);
  auraSprite.scale.set(16.5, 11.5, 1);
  auraSprite.position.set(0, 0.4, 0.4);
  auraSprite.renderOrder = 4;
  auraSprite.userData.isTargetRimOverlay = true;
  rigRoot.add(auraSprite);
  overlays.push(auraSprite);

  return overlays;
}

export function setTargetRimHighlightVisible(
  overlays: THREE.Object3D[] | undefined,
  visible: boolean
): void {
  if (!overlays) return;
  for (const m of overlays) {
    m.visible = visible;
  }
}

export function updateTargetRimMaterialTime(
  mats: TargetRimMaterialSet,
  elapsedSec: number
): void {
  mats.fresnelMat.uniforms.uTime.value = elapsedSec;
  mats.contourMat.uniforms.uTime.value = elapsedSec;
  mats.haloMat.opacity = 0.72 + 0.2 * Math.sin(elapsedSec * 6.2);
}

export interface MissionTargetPacingInput {
  rivalT: number;
  playerT: number;
  courseLengthMeters: number;
  playerSpeedKmh: number;
  playerTopSpeedKmh: number;
  playerBoostSpeedKmh: number;
  playerBoosting: boolean;
  wobblePhase: number;
  targetSlotIndex: number; // 0 for primary ace/boss, 1 for second escort target
}

/**
 * Pure dogfight pacing logic for mission-target enemy spacecraft (Map 3 Ace, Map 5 Convoy Targets,
 * Map 10 Helios Boss):
 * - Always surges ahead into a thrilling visible dogfight corridor (roughly 95m..245m ahead) so the
 *   player NEVER loses sight of the target over the horizon, yet feels real chase tension!
 * - If the player overtakes without destroying it yet, the target fires afterburners to cut back
 *   ahead into the forward firing arc.
 * - If the target drifts too far ahead, it eases throttle smoothly so an afterburner chase can catch it.
 */
export function computeMissionTargetPacingSpeedKmh(input: MissionTargetPacingInput): {
  targetSpeedKmh: number;
  surging: boolean;
  leadMeters: number;
} {
  const courseLen = Math.max(8000, input.courseLengthMeters);
  const leadMeters = (input.rivalT - input.playerT) * courseLen;
  const slotShiftM = Math.max(0, input.targetSlotIndex) * 58;
  const minLeadM = 95 + slotShiftM;
  const idealLeadM = 165 + slotShiftM;
  const maxLeadM = 245 + slotShiftM;

  // Player overtook or got right on top of the target -> dramatic afterburner surge ahead!
  if (leadMeters < minLeadM) {
    const urgency = Math.min(1, Math.max(0, (minLeadM - leadMeters) / 110));
    const surgeSpeed = Math.max(
      input.playerSpeedKmh * (1.14 + urgency * 0.18),
      input.playerBoostSpeedKmh * (0.98 + urgency * 0.1)
    );
    return {
      targetSpeedKmh: Math.round(surgeSpeed),
      surging: true,
      leadMeters,
    };
  }

  // Target pulled too far away -> smoothly hold inside sightline so player can catch & shoot!
  if (leadMeters > maxLeadM) {
    const excess = Math.min(1, (leadMeters - maxLeadM) / 140);
    const holdFactor = 0.88 - excess * 0.16; // 0.88 down to 0.72 of player's current speed
    const catchableSpeed = Math.max(
      input.playerTopSpeedKmh * 0.68,
      input.playerSpeedKmh * holdFactor
    );
    return {
      targetSpeedKmh: Math.round(catchableSpeed),
      surging: false,
      leadMeters,
    };
  }

  // Inside the thrilling visible engagement window -> agile dogfight tempo!
  const leadRatio = (leadMeters - idealLeadM) / Math.max(1, maxLeadM - idealLeadM);
  const tempoWave = Math.sin(input.wobblePhase * 0.9) * 0.08;
  const boostCloseFactor = input.playerBoosting ? 0.94 : 1.02;
  const cruiseSpeed =
    Math.max(input.playerSpeedKmh, input.playerTopSpeedKmh * 0.96) *
    (boostCloseFactor - leadRatio * 0.12 + tempoWave);

  return {
    targetSpeedKmh: Math.round(Math.max(input.playerTopSpeedKmh * 0.78, cruiseSpeed)),
    surging: tempoWave > 0.05 && leadMeters < idealLeadM + 20,
    leadMeters,
  };
}
