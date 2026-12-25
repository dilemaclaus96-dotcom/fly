import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { GlowLayer } from '@babylonjs/core/Layers/glowLayer';

const FIXED_STEP = 1 / 60;
const COURSE_LENGTH = 640;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function coursePoint(z) {
  return new Vector3(
    Math.sin(z * 0.012) * 7 + Math.sin(z * 0.027) * 2.5,
    0.65 + Math.sin(z * 0.016) * 1.3,
    z
  );
}

function courseTangent(z) {
  return new Vector3(
    7 * 0.012 * Math.cos(z * 0.012) + 2.5 * 0.027 * Math.cos(z * 0.027),
    1.3 * 0.016 * Math.cos(z * 0.016),
    1
  ).normalize();
}

function pbr(scene, name, color, metallic = 0.35, roughness = 0.42, glow = null) {
  const material = new PBRMaterial(name, scene);
  material.albedoColor = Color3.FromHexString(color);
  material.metallic = metallic;
  material.roughness = roughness;
  if (glow) material.emissiveColor = Color3.FromHexString(glow);
  return material;
}

function addStaticCollider(rapier, world, shape, x, y, z) {
  const body = world.createRigidBody(
    rapier.RigidBodyDesc.fixed().setTranslation(x, y, z)
  );
  world.createCollider(shape, body);
}

function createWing(scene, name, sign, material, root) {
  const contour = [
    [0.32, 1.75],
    [4.65, -0.7],
    [4.12, -2.1],
    [0.38, -1.1],
  ].map(([x, z]) => [x * sign, z]);

  const count = contour.length;
  const positions = [];
  const indices = [];
  const half = 0.13;

  for (const [x, z] of contour) positions.push(x, half, z);
  for (const [x, z] of contour) positions.push(x, -half, z);

  for (let i = 1; i < count - 1; i++) {
    indices.push(0, i, i + 1);
    indices.push(count, count + i + 1, count + i);
  }

  for (let i = 0; i < count; i++) {
    const next = (i + 1) % count;
    indices.push(i, count + i, count + next);
    indices.push(i, count + next, next);
  }

  const mesh = new Mesh(name, scene);
  const data = new VertexData();
  const normals = [];
  data.positions = positions;
  data.indices = indices;
  VertexData.ComputeNormals(positions, indices, normals);
  data.normals = normals;
  data.applyToMesh(mesh);
  mesh.material = material;
  mesh.parent = root;
  mesh.isPickable = false;
  return mesh;
}

function createAircraft(scene) {
  const root = new Mesh('player-interceptor-root', scene);
  root.isPickable = false;

  const hull = pbr(scene, 'interceptor-ceramic-titanium', '#a8bdce', 0.86, 0.24);
  const dark = pbr(scene, 'interceptor-carbon-composite', '#18283b', 0.72, 0.3);
  const accent = pbr(scene, 'interceptor-cyan-alloy', '#1abce0', 0.7, 0.2, '#087eaa');
  const canopy = pbr(scene, 'interceptor-glass', '#276b8d', 0.62, 0.12, '#0b293f');
  const exhaust = pbr(scene, 'interceptor-plasma', '#26cfff', 0.18, 0.18, '#17cfff');

  const fuselage = MeshBuilder.CreateCylinder('interceptor-longitudinal-fuselage', {
    height: 8.2,
    diameterTop: 0.22,
    diameterBottom: 1.12,
    tessellation: 32,
  }, scene);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.position.z = -0.05;
  fuselage.material = hull;
  fuselage.parent = root;

  const nose = MeshBuilder.CreateCylinder('interceptor-needle-nose', {
    height: 2.2,
    diameterTop: 0.025,
    diameterBottom: 0.56,
    tessellation: 28,
  }, scene);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 4.9;
  nose.material = accent;
  nose.parent = root;

  createWing(scene, 'interceptor-right-delta-wing', 1, hull, root);
  createWing(scene, 'interceptor-left-delta-wing', -1, hull, root);

  const canopyMesh = MeshBuilder.CreateSphere('interceptor-panoramic-canopy', {
    diameter: 1,
    segments: 24,
  }, scene);
  canopyMesh.scaling.set(0.49, 0.3, 1.34);
  canopyMesh.position.set(0, 0.43, 0.95);
  canopyMesh.material = canopy;
  canopyMesh.parent = root;

  for (const side of [-1, 1]) {
    const enginePod = MeshBuilder.CreateCylinder(`interceptor-engine-pod-${side}`, {
      height: 3.1,
      diameterTop: 0.55,
      diameterBottom: 0.82,
      tessellation: 20,
    }, scene);
    enginePod.rotation.x = Math.PI / 2;
    enginePod.position.set(side * 0.72, -0.12, -2.72);
    enginePod.material = dark;
    enginePod.parent = root;

    const nozzle = MeshBuilder.CreateTorus(`interceptor-nozzle-ring-${side}`, {
      diameter: 0.72,
      thickness: 0.12,
      tessellation: 24,
    }, scene);
    nozzle.position.set(side * 0.72, -0.12, -4.25);
    nozzle.material = accent;
    nozzle.parent = root;

    const plume = MeshBuilder.CreateSphere(`interceptor-plasma-plume-${side}`, {
      diameter: 1,
      segments: 12,
    }, scene);
    plume.scaling.set(0.22, 0.22, 1.7);
    plume.position.set(side * 0.72, -0.12, -5.05);
    plume.material = exhaust;
    plume.parent = root;
    plume.isPickable = false;
    if (!root.metadata) root.metadata = {};
    if (!root.metadata.plumes) root.metadata.plumes = [];
    root.metadata.plumes.push(plume);
  }

  const tail = MeshBuilder.CreateBox('interceptor-twin-tailplane', {
    width: 3.3,
    height: 0.17,
    depth: 0.85,
  }, scene);
  tail.position.set(0, 0.05, -3.55);
  tail.rotation.y = -0.08;
  tail.material = dark;
  tail.parent = root;

  for (const side of [-1, 1]) {
    const fin = MeshBuilder.CreateBox(`interceptor-canted-fin-${side}`, {
      width: 0.18,
      height: 1.2,
      depth: 1.4,
    }, scene);
    fin.position.set(side * 0.82, 0.58, -3.2);
    fin.rotation.z = side * -0.22;
    fin.material = accent;
    fin.parent = root;
  }

  const belly = MeshBuilder.CreateBox('interceptor-armored-keel', {
    width: 0.72,
    height: 0.22,
    depth: 4.2,
  }, scene);
  belly.position.set(0, -0.48, -0.15);
  belly.material = dark;
  belly.parent = root;

  return root;
}

function createPlanet(scene) {
  const planetMaterial = pbr(scene, 'cerulean-world-surface', '#345e78', 0.08, 0.94);
  const planet = MeshBuilder.CreateSphere('cerulean-exoplanet', {
    diameter: 270,
    segments: 64,
  }, scene);
  planet.position.set(178, 155, 455);
  planet.material = planetMaterial;
  planet.isPickable = false;

  const oceanBand = MeshBuilder.CreateTorus('planet-orbital-ring', {
    diameter: 345,
    thickness: 2.5,
    tessellation: 128,
  }, scene);
  oceanBand.position.copyFrom(planet.position);
  oceanBand.rotation.set(0.32, 0.18, -0.36);
  oceanBand.material = pbr(scene, 'planet-ring-ice', '#74d5e8', 0.74, 0.22, '#1c8baf');
  oceanBand.isPickable = false;

  const atmosphereMaterial = new StandardMaterial('planet-atmosphere', scene);
  atmosphereMaterial.diffuseColor = new Color3(0.08, 0.42, 0.66);
  atmosphereMaterial.emissiveColor = new Color3(0.035, 0.18, 0.32);
  atmosphereMaterial.alpha = 0.16;
  atmosphereMaterial.backFaceCulling = false;
  const atmosphere = MeshBuilder.CreateSphere('planet-atmosphere-shell', {
    diameter: 278,
    segments: 48,
  }, scene);
  atmosphere.position.copyFrom(planet.position);
  atmosphere.material = atmosphereMaterial;
  atmosphere.isPickable = false;
}

function createOrbitalStation(scene) {
  const station = new Mesh('orbital-station-root', scene);
  station.position.set(-108, 48, 330);

  const bodyMaterial = pbr(scene, 'station-armored-ceramic', '#8d9eae', 0.9, 0.32);
  const darkMaterial = pbr(scene, 'station-graphite', '#1a2938', 0.85, 0.3);
  const lightMaterial = pbr(scene, 'station-navigation-lights', '#23d6f1', 0.25, 0.2, '#12bfe6');

  const core = MeshBuilder.CreateCylinder('station-central-spine', {
    height: 70,
    diameter: 9,
    tessellation: 32,
  }, scene);
  core.rotation.x = Math.PI / 2;
  core.parent = station;
  core.material = bodyMaterial;

  for (let i = 0; i < 3; i++) {
    const ring = MeshBuilder.CreateTorus(`station-rotating-habitat-ring-${i}`, {
      diameter: 33 + i * 18,
      thickness: 1.3,
      tessellation: 72,
    }, scene);
    ring.rotation.y = i * 0.18;
    ring.parent = station;
    ring.material = i === 1 ? lightMaterial : darkMaterial;
  }

  for (const side of [-1, 1]) {
    const solar = MeshBuilder.CreateBox(`station-solar-wing-${side}`, {
      width: 30,
      height: 0.35,
      depth: 12,
    }, scene);
    solar.position.set(side * 34, 0, -14);
    solar.parent = station;
    solar.material = darkMaterial;
  }
}

function createStars(scene) {
  const starMaterial = new StandardMaterial('distant-star-material', scene);
  starMaterial.emissiveColor = new Color3(0.58, 0.77, 1);
  starMaterial.disableLighting = true;

  const starBase = MeshBuilder.CreateSphere('star-instance-source', {
    diameter: 0.7,
    segments: 4,
  }, scene);
  starBase.material = starMaterial;
  starBase.isVisible = false;

  let seed = 8093;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  for (let i = 0; i < 220; i++) {
    const star = starBase.createInstance(`distant-star-${i}`);
    const z = random() * 1100 - 120;
    const angle = random() * Math.PI * 2;
    const radius = 250 + random() * 700;
    star.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, z);
    star.scaling.setAll(0.08 + random() * 0.34);
  }
  starBase.dispose(false, false);
}

function createAsteroidField(scene, rapier, world) {
  const rockMaterial = pbr(scene, 'asteroid-iron-basalt', '#59636d', 0.62, 0.88);
  const source = MeshBuilder.CreateSphere('asteroid-instance-source', {
    diameter: 1,
    segments: 8,
  }, scene);
  source.material = rockMaterial;
  source.isVisible = false;

  let seed = 4117;
  const random = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };

  for (let i = 0; i < 34; i++) {
    const z = 375 + random() * 145;
    const center = coursePoint(z);
    const x = center.x + (random() > 0.5 ? 1 : -1) * (15 + random() * 16);
    const y = 5 + random() * 33;
    const radius = 2.1 + random() * 5.2;
    const rock = source.createInstance(`iron-asteroid-${i}`);
    rock.position.set(x, y, z);
    rock.scaling.set(radius * (0.72 + random() * 0.5), radius * (0.62 + random() * 0.7), radius * (0.7 + random() * 0.6));
    rock.rotation.set(random() * 3, random() * 3, random() * 3);

    const colliderRadius = radius * 0.8;
    addStaticCollider(
      rapier,
      world,
      rapier.ColliderDesc.ball(colliderRadius),
      x,
      y,
      z
    );
  }
  source.dispose(false, false);
}

export class BabylonSpaceRuntime {
  constructor(canvas, onTelemetry) {
    this.canvas = canvas;
    this.onTelemetry = onTelemetry;
    this.keys = new Set();
    this.pointerSteer = { x: 0, y: 0, active: false };
    this.disposed = false;
    this.lastHudAt = 0;
    this.lastFrameAt = 0;
    this.frameAccumulator = 0;
    this.frameSamples = 0;
    this.fps = 0;
    this.world = null;
    this.planeBody = null;

    this.onKeyDown = (event) => {
      const key = event.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'shift'].includes(key)) {
        event.preventDefault();
      }
      this.keys.add(key);
    };
    this.onKeyUp = (event) => this.keys.delete(event.key.toLowerCase());
    this.onBlur = () => {
      this.keys.clear();
      this.pointerSteer.active = false;
      this.pointerSteer.x = 0;
      this.pointerSteer.y = 0;
    };
    this.onPointerDown = (event) => {
      this.pointerSteer.active = true;
      this.canvas.setPointerCapture?.(event.pointerId);
      this.updatePointer(event);
    };
    this.onPointerMove = (event) => {
      if (this.pointerSteer.active) this.updatePointer(event);
    };
    this.onPointerUp = () => {
      this.pointerSteer.active = false;
      this.pointerSteer.x = 0;
      this.pointerSteer.y = 0;
    };
  }

  async start() {
    this.engine = new Engine(this.canvas, true, {
      antialias: true,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    });
    this.engine.setHardwareScalingLevel(
      Math.max(1, Math.min(window.devicePixelRatio || 1, 1.5))
    );

    this.scene = new Scene(this.engine);
    this.scene.clearColor = new Color4(0.004, 0.009, 0.026, 1);
    this.scene.fogMode = Scene.FOGMODE_EXP2;
    this.scene.fogDensity = 0.00028;
    this.scene.fogColor = new Color3(0.018, 0.04, 0.085);
    this.scene.imageProcessingConfiguration.toneMappingEnabled = true;
    this.scene.imageProcessingConfiguration.exposure = 1.18;
    this.scene.imageProcessingConfiguration.contrast = 1.16;

    this.camera = new FreeCamera('flight-follow-camera', new Vector3(0, 19, -25), this.scene);
    this.camera.minZ = 0.15;
    this.camera.fov = 0.82;
    this.camera.setTarget(new Vector3(0, 12, 12));

    const sun = new DirectionalLight('blue-white-stellar-key', new Vector3(-0.45, -0.8, 0.3), this.scene);
    sun.position.set(180, 260, -80);
    sun.intensity = 2.25;
    const fill = new HemisphericLight('planet-bounce-light', new Vector3(0, 1, 0), this.scene);
    fill.intensity = 0.58;
    fill.groundColor = new Color3(0.08, 0.12, 0.2);
    const rim = new PointLight('cyan-rim-light', new Vector3(-28, 28, 48), this.scene);
    rim.diffuse = new Color3(0.1, 0.66, 1);
    rim.intensity = 115;
    rim.range = 230;

    this.glow = new GlowLayer('selective-plasma-glow', this.scene, {
      blurKernelSize: 40,
    });
    this.glow.intensity = 0.72;

    const sky = MeshBuilder.CreateSphere('deep-space-sky-dome', {
      diameter: 2300,
      segments: 24,
      sideOrientation: Mesh.BACKSIDE,
    }, this.scene);
    sky.position.z = 330;
    const skyMaterial = new StandardMaterial('deep-space-sky', this.scene);
    skyMaterial.disableLighting = true;
    skyMaterial.emissiveColor = new Color3(0.006, 0.014, 0.04);
    skyMaterial.backFaceCulling = false;
    sky.material = skyMaterial;
    sky.isPickable = false;

    createStars(this.scene);
    createPlanet(this.scene);
    createOrbitalStation(this.scene);

    const rapierModule = await import('@dimforge/rapier3d-compat');
    const rapier = rapierModule.default ?? rapierModule;
    await rapier.init();
    if (this.disposed) return;

    this.rapier = rapier;
    this.world = new rapier.World({ x: 0, y: -2.4, z: 0 });
    this.world.timestep = FIXED_STEP;

    const floorBody = this.world.createRigidBody(
      rapier.RigidBodyDesc.fixed().setTranslation(0, -20, 320)
    );
    this.world.createCollider(rapier.ColliderDesc.cuboid(260, 1, 420), floorBody);

    this.buildTrack();
    createAsteroidField(this.scene, rapier, this.world);
    this.buildFlightHazards();

    this.shipRoot = createAircraft(this.scene);
    const shipDescriptor = rapier.RigidBodyDesc.dynamic()
      .setTranslation(0, 14, 0)
      .setLinearDamping(0.06)
      .setAngularDamping(1.75)
      .setCanSleep(false);
    this.planeBody = this.world.createRigidBody(shipDescriptor);
    this.world.createCollider(
      rapier.ColliderDesc.cuboid(0.92, 0.38, 3.35).setMass(12).setFriction(0.25),
      this.planeBody
    );

    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerUp);
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);

    this.resizeObserver = new ResizeObserver(() => this.engine?.resize());
    this.resizeObserver.observe(this.canvas);
    this.lastFrameAt = performance.now();

    this.renderLoop = () => {
      if (this.disposed) return;
      const now = performance.now();
      const elapsed = clamp((now - this.lastFrameAt) / 1000, 0, 0.05);
      this.lastFrameAt = now;
      this.frameAccumulator += elapsed;

      let steps = 0;
      while (this.frameAccumulator >= FIXED_STEP && steps < 4) {
        this.stepPhysics(FIXED_STEP);
        this.frameAccumulator -= FIXED_STEP;
        steps++;
      }
      if (steps === 4) this.frameAccumulator = 0;

      this.updateVisuals(now);
      this.scene.render();

      this.frameSamples++;
      if (now - this.lastHudAt >= 180) {
        this.fps = Math.round(this.frameSamples * 1000 / Math.max(1, now - this.lastHudAt));
        this.frameSamples = 0;
        this.lastHudAt = now;
        this.emitTelemetry();
      }
    };
    this.engine.runRenderLoop(this.renderLoop);
    this.emitTelemetry();
  }

  buildTrack() {
    const left = [];
    const right = [];
    const laneLeft = [];
    const laneRight = [];

    for (let z = 0; z <= COURSE_LENGTH; z += 8) {
      const center = coursePoint(z);
      const tangent = courseTangent(z);
      const rightVector = Vector3.Cross(Vector3.Up(), tangent).normalize();
      const leftEdge = center.subtract(rightVector.scale(11));
      const rightEdge = center.add(rightVector.scale(11));
      left.push(leftEdge.add(new Vector3(0, 0.25, 0)));
      right.push(rightEdge.add(new Vector3(0, 0.25, 0)));
      laneLeft.push(center.add(rightVector.scale(-3.2)).add(new Vector3(0, 0.31, 0)));
      laneRight.push(center.add(rightVector.scale(3.2)).add(new Vector3(0, 0.31, 0)));
    }

    const road = MeshBuilder.CreateRibbon('continuous-curved-raceway-deck', {
      pathArray: [left, right],
      sideOrientation: Mesh.DOUBLESIDE,
      updatable: false,
    }, this.scene);
    road.material = pbr(this.scene, 'raceway-dark-brushed-titanium', '#1a2a3c', 0.88, 0.31);
    road.isPickable = false;

    const railMaterial = pbr(this.scene, 'raceway-cyan-edge-rails', '#1d9ab9', 0.7, 0.2, '#087baf');
    for (const [index, path] of [left, right].entries()) {
      const raised = path.map((point) => point.add(new Vector3(0, 0.8, 0)));
      const rail = MeshBuilder.CreateTube(`raceway-edge-rail-${index}`, {
        path: raised,
        radius: 0.24,
        tessellation: 10,
      }, this.scene);
      rail.material = railMaterial;
      rail.isPickable = false;
    }

    const laneMaterial = pbr(this.scene, 'raceway-lane-markers', '#4b8aa3', 0.4, 0.28, '#14536c');
    for (const [index, path] of [laneLeft, laneRight].entries()) {
      const marker = MeshBuilder.CreateTube(`raceway-painted-lane-${index}`, {
        path,
        radius: 0.055,
        tessellation: 6,
      }, this.scene);
      marker.material = laneMaterial;
      marker.isPickable = false;
    }

    const gateMats = [
      pbr(this.scene, 'race-gate-ion-cyan', '#16d9f5', 0.25, 0.18, '#0bb9ff'),
      pbr(this.scene, 'race-gate-ice-blue', '#5b9fff', 0.25, 0.2, '#286bff'),
      pbr(this.scene, 'race-gate-solar-gold', '#ffc66e', 0.38, 0.2, '#ff9b32'),
    ];
    for (let z = 58, index = 0; z < COURSE_LENGTH - 14; z += 66, index++) {
      const point = coursePoint(z).add(new Vector3(0, 12, 0));
      const tangent = courseTangent(z);
      const gate = MeshBuilder.CreateTorus(`full-scale-flight-gate-${index + 1}`, {
        diameter: index % 4 === 2 ? 17 : 19,
        thickness: 0.52,
        tessellation: 64,
      }, this.scene);
      gate.position.copyFrom(point);
      gate.rotation.y = Math.atan2(tangent.x, tangent.z);
      gate.rotation.x = -Math.atan2(tangent.y, 1);
      gate.material = gateMats[index % gateMats.length];
      gate.isPickable = false;
    }

    const beaconMat = pbr(this.scene, 'raceway-navigation-beacons', '#ffb86b', 0.24, 0.22, '#ff7a25');
    for (let z = 35; z < COURSE_LENGTH; z += 44) {
      const center = coursePoint(z);
      const beacon = MeshBuilder.CreateCylinder(`route-beacon-${z}`, {
        height: 2.8,
        diameterTop: 0.18,
        diameterBottom: 0.55,
        tessellation: 16,
      }, this.scene);
      beacon.position.set(center.x - 12.3, center.y + 1.5, center.z);
      beacon.material = beaconMat;
      beacon.isPickable = false;
    }
  }

  buildFlightHazards() {
    const dark = pbr(this.scene, 'hazard-black-ceramic', '#172838', 0.82, 0.3);
    const red = pbr(this.scene, 'hazard-warning-plasma', '#ff4f62', 0.2, 0.22, '#c51634');
    const hazardPoints = [
      { z: 142, side: -1 }, { z: 142, side: 1 },
      { z: 232, side: -1 }, { z: 232, side: 1 },
      { z: 365, side: -1 }, { z: 365, side: 1 },
    ];

    for (const [index, spec] of hazardPoints.entries()) {
      const center = coursePoint(spec.z);
      const x = center.x + spec.side * 8.7;
      const y = 10.5;
      const pylon = MeshBuilder.CreateCylinder(`armored-trajectory-pylon-${index}`, {
        height: 19,
        diameterTop: 1.65,
        diameterBottom: 3.6,
        tessellation: 20,
      }, this.scene);
      pylon.position.set(x, y, spec.z);
      pylon.material = dark;
      pylon.isPickable = false;

      const band = MeshBuilder.CreateTorus(`pylon-warning-band-${index}`, {
        diameter: 2.3,
        thickness: 0.24,
        tessellation: 24,
      }, this.scene);
      band.position.set(x, y + 4.5, spec.z);
      band.material = red;
      band.isPickable = false;

      addStaticCollider(
        this.rapier,
        this.world,
        this.rapier.ColliderDesc.cuboid(1.45, 9.3, 1.45),
        x,
        y,
        spec.z
      );
    }

    for (const [index, z] of [294, 506].entries()) {
      const center = coursePoint(z);
      const beam = MeshBuilder.CreateBox(`transverse-plasma-barrier-${index}`, {
        width: 14.5,
        height: 1.1,
        depth: 1.4,
      }, this.scene);
      beam.position.set(center.x, index === 0 ? 8.1 : 17.4, z);
      beam.rotation.z = index === 0 ? 0.12 : -0.12;
      beam.material = red;
      beam.isPickable = false;

      addStaticCollider(
        this.rapier,
        this.world,
        this.rapier.ColliderDesc.cuboid(7.25, 0.7, 0.9),
        center.x,
        beam.position.y,
        z
      );
    }
  }

  updatePointer(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerSteer.x = clamp(((event.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1);
    this.pointerSteer.y = clamp(((event.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1);
  }

  stepPhysics(dt) {
    const body = this.planeBody;
    const velocity = body.linvel();
    const speed = Math.hypot(velocity.x, velocity.y, velocity.z);
    const rotationData = body.rotation();
    const rotation = new Quaternion(
      rotationData.x,
      rotationData.y,
      rotationData.z,
      rotationData.w
    );

    const forward = new Vector3(0, 0, 1);
    forward.rotateByQuaternionToRef(rotation, forward);
    const up = new Vector3(0, 1, 0);
    up.rotateByQuaternionToRef(rotation, up);

    const key = (name, alternate) => this.keys.has(name) || this.keys.has(alternate);
    const pitchInput =
      (key('w', 'arrowup') ? 1 : 0) - (key('s', 'arrowdown') ? 1 : 0) -
      (this.pointerSteer.active ? this.pointerSteer.y * 0.85 : 0);
    const rollInput =
      (key('d', 'arrowright') ? 1 : 0) - (key('a', 'arrowleft') ? 1 : 0) +
      (this.pointerSteer.active ? this.pointerSteer.x * 0.85 : 0);
    const yawInput = (this.keys.has('e') ? 1 : 0) - (this.keys.has('q') ? 1 : 0) + rollInput * 0.22;
    const boost = this.keys.has(' ') || this.keys.has('space');
    const braking = this.keys.has('shift');

    const angular = body.angvel();
    const thrust = boost ? 430 : braking ? 135 : 275;
    const drag = speed * speed * (braking ? 0.024 : 0.0105);
    const lift = clamp(speed * speed * 0.00135, 0, 28);

    body.applyForce({
      x: forward.x * (thrust - drag),
      y: forward.y * (thrust - drag) + up.y * lift,
      z: forward.z * (thrust - drag),
    }, true);

    body.applyTorque({
      x: pitchInput * 20 - angular.x * 5.8,
      y: yawInput * 12 - angular.y * 4.5,
      z: -rollInput * 29 - angular.z * 6.4,
    }, true);

    this.world.step();

    const nextVelocity = body.linvel();
    const nextSpeed = Math.hypot(nextVelocity.x, nextVelocity.y, nextVelocity.z);
    if (nextSpeed > 165) {
      const factor = 165 / nextSpeed;
      body.setLinvel({
        x: nextVelocity.x * factor,
        y: nextVelocity.y * factor,
        z: nextVelocity.z * factor,
      }, true);
    }
    void dt;
  }

  updateVisuals(now) {
    const pose = this.planeBody.translation();
    const rotation = this.planeBody.rotation();
    this.shipRoot.position.set(pose.x, pose.y, pose.z);
    this.shipRoot.rotationQuaternion = new Quaternion(rotation.x, rotation.y, rotation.z, rotation.w);

    const boost = this.keys.has(' ') || this.keys.has('space');
    const plumes = this.shipRoot.metadata?.plumes ?? [];
    const pulse = 0.95 + Math.sin(now * 0.018) * 0.08;
    for (const plume of plumes) {
      plume.scaling.z = (boost ? 2.75 : 1.6) * pulse;
      plume.scaling.x = boost ? 0.31 : 0.22;
      plume.scaling.y = boost ? 0.31 : 0.22;
    }

    const desiredCamera = this.shipRoot.position.add(new Vector3(0, 6.5, -19));
    this.camera.position = Vector3.Lerp(this.camera.position, desiredCamera, 0.105);
    this.camera.setTarget(
      this.shipRoot.position.add(new Vector3(0, 1.5, 10))
    );

    const roll = this.planeBody.angvel().z;
    this.shipRoot.rotation.z += clamp(-roll * 0.0012, -0.015, 0.015);
  }

  emitTelemetry() {
    if (!this.planeBody || !this.onTelemetry) return;
    const pose = this.planeBody.translation();
    const velocity = this.planeBody.linvel();
    this.onTelemetry({
      speedKmh: Math.hypot(velocity.x, velocity.y, velocity.z) * 3.6,
      altitude: pose.y,
      progress: clamp((pose.z / COURSE_LENGTH) * 100, 0, 100),
      fps: this.fps,
      boost: this.keys.has(' ') || this.keys.has('space'),
    });
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;

    this.engine?.stopRenderLoop(this.renderLoop);
    this.resizeObserver?.disconnect();
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerUp);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);

    this.world?.free();
    this.scene?.dispose();
    this.engine?.dispose();
  }
}
