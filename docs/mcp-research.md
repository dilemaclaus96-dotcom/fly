# MCP and tooling research for the Babylon.js game pipeline

Research status: initial technical shortlist, 2026-12-26.
Target engine: Babylon.js. Three.js is not a target renderer for the finished game.

This document distinguishes MCP servers (agent-facing authoring/automation tools) from runtime libraries and asset generators. A repository existing on GitHub does not mean its MCP server is installed or connected to this project.

## Selection criteria

1. Works with Babylon.js directly, or exports interoperable GLB/glTF/FBX/OBJ assets.
2. Supports real editable geometry/materials/scenes, not only concept images.
3. Provides a visual feedback loop (render/screenshot/turntable) so output can be inspected and corrected.
4. Supports game constraints: collision meshes, LODs, UVs, texture/material budgets, instancing, performance.
5. Has inspectable source, documentation, a usable license, and a practical local setup.
6. Does not require replacing the Babylon.js runtime or adding a second renderer to the game.

## Priority A — directly relevant

### 1. Babylon.js Editor MCP
- Repository: https://github.com/BabylonJS/Editor
- Evidence: mcp/ workspace and documented MCP tool contract.
- Scope in the contract: scene hierarchy/settings; mesh creation and instancing; materials; asset/marketplace operations; physics setup using Havok; runtime play/stop; simulated input; inspection of live node transforms/velocity; console logs and screenshots.
- Why it matters: closest match to authoring actual Babylon scenes and validating them from the running game, not just generating isolated assets.
- Important constraints: it is a separate Babylon.js Editor application/workflow. The MCP talks to a local editor process on loopback and uses a token. It is not automatically a remote control for this GitHub repository. Evaluate whether importing/exporting the existing project is practical before adopting the editor as the main authoring workflow.
- References:
  - https://github.com/BabylonJS/Editor/blob/master/mcp/mcp-tools-contract.md
  - https://github.com/BabylonJS/Editor/blob/master/CLAUDE.md

### 2. Official Babylon.js MCP graph servers
- Repository: https://github.com/BabylonJS/Babylon.js
- Package: https://www.npmjs.com/package/@babylonjs/mcp-servers
- Scope: Node Material Editor, Node Geometry Editor, Node Render Graph Editor, Node Particle Editor, GUI Editor, Flow Graph Editor, Smart Filters Editor.
- Why it matters: directly targets Babylon materials/shaders, procedural geometry graphs, render pipeline, particles, GUI and filters.
- Usage documented through npx -y @babylonjs/mcp-servers <dispatcher>.
- Limitation: these are editor graph authoring servers, not a complete end-to-end game scene authoring/runtime automation system by themselves.
- References:
  - https://doc.babylonjs.com/toolsAndResources/mcpServers
  - https://github.com/BabylonJS/Babylon.js/tree/master/packages/public/@babylonjs/mcp-servers

### 3. Blender Asset MCP
- Repository: https://github.com/yi00it/blender-asset-mcp
- Scope stated by repository: 126 typed tools for meshes, modifiers, materials, textures, UVs, cameras, lighting, rendering, checkpoints, export, validation, collision and LODs. Can render previews/turntables and export GLB/glTF/FBX/OBJ.
- Why it matters: best candidate found so far for high-quality aircraft, stations, asteroids, props and reusable environment assets with a render-inspect-revise loop.
- Constraints: requires Blender 5.2+ and a local Blender add-on/bridge. This session cannot silently install or connect to a user's local Blender process. Exported assets still need review and Babylon.js integration.
- Reference: https://github.com/yi00it/blender-asset-mcp

## Priority B — useful specialist tools

### 4. Chisel MCP
- Repository: https://github.com/EYamanS/chisel
- Scope: constructive solid geometry from primitives and boolean operations; multi-view CPU-rendered preview; GLB/OBJ export.
- Good for: hard-surface blockouts, modular sci-fi structures, mechanical forms, collision-friendly prototypes.
- Limitation: not a photorealistic material/lighting system; use for geometry and then finish assets in Blender/Babylon.
- Reference: https://github.com/EYamanS/chisel

### 5. MCP Game Asset Generation
- Repository: https://github.com/Flux159/mcp-game-asset-gen
- Scope: image generation providers, seamless texture generation, multi-view object sheets, image-to-3D via Trellis/Hunyuan3D, GLB/glTF output.
- Good for: concept-to-asset experiments, texture drafts and generating candidate props.
- Limitations: provider/API dependencies and possible usage costs; generated meshes require topology, UV, scale, material and collision validation. It is not a replacement for authored game-ready assets.
- Reference: https://github.com/Flux159/mcp-game-asset-gen

### 6. SCAD-GLTF MCP
- Repository: https://github.com/iliagrigorevdev/scad-gltf
- Scope: procedural OpenSCAD-style modeling to GLB/glTF with PBR attributes, scene lights, animation/skinning and texture baking; project also documents agentic render-and-refine workflows.
- Good for: precise procedural hard-surface components and repeatable modular geometry.
- Limitation: procedural CAD-style shapes are not a full organic/hero-asset workflow; exported results need Babylon validation.
- Reference: https://github.com/iliagrigorevdev/scad-gltf

### 7. Poly.Kitchen MCP
- Repository: https://github.com/poly-kitchen/mcp
- Scope: local conversion, inspection, repair, optimization and preview across many CAD and 3D formats including GLB/glTF, FBX, OBJ and USD.
- Good for: asset pipeline interoperability and repairing/converting sourced models.
- Limitation: asset processing rather than game-scene creation.
- Reference: https://github.com/poly-kitchen/mcp

## Physics: engine integration, not necessarily MCP

### 8. Havok for Babylon.js
- Runtime repository: https://github.com/BabylonJS/havok
- Documentation: https://doc.babylonjs.com/features/featuresDeepDive/physics/havokPlugin/
- This is a physics runtime/plugin, not an MCP server. Babylon's official Editor MCP contract includes a set_mesh_physics tool that configures Havok bodies.
- Use for rigid-body collisions and physical props where needed. Aircraft handling still needs a deliberate flight model: thrust, drag, lift, angular inertia, damping, control response and camera feedback. A rigid-body engine alone does not make aircraft flight feel convincing.

### 9. Rapier physics MCP research candidate
- Repository: https://github.com/IBM-Labs/chuk-mcp-physics
- Exposes physics calculations and rigid-body simulations using Rapier, plus trajectories and motion analysis.
- Good for offline calculations/prototyping and checking forces/collisions.
- Limitation: not a Babylon scene authoring integration and not a substitute for the actual in-game flight controller.
- Reference: https://github.com/IBM-Labs/chuk-mcp-physics

## Technical direction for this game

- Babylon.js remains the single production renderer.
- Use Babylon-native scene/material/render/particle tooling first.
- Use Blender Asset MCP for hero assets and reusable high-detail props if its local bridge can be made available.
- Use Chisel or SCAD-GLTF only for geometry tasks where their deterministic modeling approach is useful.
- Use generated 3D assets only as candidates; inspect topology, UVs, PBR maps, scale, silhouette, animation, collision and LOD before acceptance.
- Use Havok for suitable physical interactions, but design and tune the airplane flight model separately.
- Require screenshots/renders from the actual race camera and repeatable runtime tests before approving a map or asset.

## Current decision

The strongest first combination to evaluate is:
1. Babylon.js Editor MCP for scene authoring and runtime inspection.
2. Official Babylon.js graph MCP servers for materials, geometry, render graph, particles and GUI.
3. Blender Asset MCP for high-quality aircraft and environment assets.
4. Havok as the physics runtime where appropriate.

No tool in this list is declared installed or connected merely because its repository was inspected. Adoption requires a real setup and a successful test against the project's existing Babylon.js branch/runtime.
