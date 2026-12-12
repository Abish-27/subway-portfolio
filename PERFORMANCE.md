# Rendering performance

The environment now shares repeated label, pillar and boarding-arrow textures;
uses 1024px large signs and 256px pillar labels (half those dimensions on phones);
and batches repeated architecture separately within each station. Station groups
outside the nearby window are hidden. Singapore glass uses one transparent pass,
and tactile dots use six-sided geometry without shadows.

## Resource comparison

Estimated texture storage in MiB, including mipmaps, calculated from the unique
generated environment texture dimensions using width × height × 4 × 4/3:

| Route | Before | Desktop now | Phone now |
| --- | ---: | ---: | ---: |
| Toronto | 697.9 | 71.7 | 17.9 |
| New York | 291.4 | 53.9 | 13.5 |
| Mumbai | 170.2 | 35.2 | 8.8 |
| Singapore | 118.4 | 30.9 | 7.7 |

These are full-residency estimates, not measured GPU allocations. They exclude
imported assets, project billboards and the ticket hall. Initially hidden textures
may not yet be uploaded. Tests enforce <100 MiB per desktop environment and
<25 MiB per phone environment.

## Runtime behavior

- Phones start with a 1.25 maximum pixel ratio, 512px directional shadows, six
  point lights and smaller billboard textures. Desktop starts at a maximum 1.5
  ratio, 1024px shadows and nine lights (twelve in Toronto). Device pixel ratio
  is still respected if it is lower. Hardware is classified at page load.
- The light pool has a fixed size throughout a route. Nearest fixtures populate
  the pool without changing shader light counts at the first or last station.
- Sustained moving-frame measurements can lower pixel ratio in bounded steps.
  Recovery and degradation have a six-second cooldown. Idle scenes render at
  30fps to retain fixture flicker. Hidden tabs and open modals skip rendering.
- Shadow maps update for camera/object movement and layout changes, rather than
  every idle frame. Phone hall spotlights and tiny architectural details do not
  cast shadows.
- City geometry construction yields between stations and batching chunks. The
  previous view remains available while a destination is prepared. Shaders and
  initially visible environment textures are warmed before activation.
- Boarding starts preparation during the travel animation. The active route is
  retained alongside at most two cached destinations on desktop or one on phones;
  eviction disposes generated materials, textures and geometry.
- Project frames appear without waiting for every route image. Nearby previews
  load/decode asynchronously. Repeated frame parts are instanced per board.
- Hover raycasts run at most once per rendered frame and are skipped on touch.
  Ticket-hall bounds and DOM references are cached. Accessibility equivalents
  update inert state only when it changes. Mobile UI backdrop blurs are disabled.

## Verification

`npm run check:stations` covers route content, transforms, billboard occlusion,
texture/light budgets, fixed shader light counts, async construction yielding,
cache eviction/disposal and adaptive resolution limits. `npm run build` validates
the production bundle.

For browser diagnostics, append `?perf=1` or `&perf=1` to a local route URL. An
opt-in readout shows frame intervals, draw calls, triangles, uploaded texture
counts, visible environment meshes, estimated environment texture size and initial
preparation time. The readout remains present across in-app navigation. Its frame
percentile includes the intentional ~33ms idle frames; it is not a claim of moving
performance. Preparation time is initial preparation, not cached navigation time.

Local browser checks include desktop route switching/travel and a 390×844 viewport
using the phone profile. Emulation verifies layout and configuration, not an actual
phone GPU. Real Android/iPhone timing, thermal behavior and slow-network checks
remain necessary before claiming stable 60fps on those devices.


### Rail trail and replacement props

Rail sparks/dust use one transparent, depth-tested Points draw with fixed typed-array buffers: 180 desktop / 72 mobile slots. Emission caps at 240 / 90 per second, stops below 0.12 m/s and expires within 0.8 seconds. The trail is disabled by Reduce Motion and clears on destination changes or jumps over 12 m per update. It adds no shadow caster, light, image or post-processing target. Idle frames retain the existing 30 Hz cap. The diagnostic overlay reports active slots and capacity.

The new clock is a 13.3 KiB self-contained 588-triangle GLB with one palette material. Singapore’s vending model is 190.1 KiB, 2,383 triangles, with one 512 px albedo and opaque materials. Bench template consolidation reduces nine atlas pieces to a single draw; repeated static transforms continue through the existing station batching/culling. Source models and Blender work files are outside public/ and do not ship.

### Supplied sprite-sheet update (November 26)

This supersedes the point-particle figures above: the new effect uses 8 desktop / 4 mobile Points billboards, one shared atlas and one draw call. Atlas: 2304 x 880, 1,080,310 PNG bytes, 7.73 MiB GPU RGBA, no mipmaps. Frame UVs address 9 columns x 8 rows at 36 fps. No dynamic lights or shadow passes. Fixed buffers and staggered phases are reused; opacity follows train speed and fades after stopping. The shader filters the source's baked orange floor instead of generating replacement artwork. Reduced motion and route/teleport reset still clear the effect.

Density update: 64 desktop / 24 mobile sprite copies (eight / six per wheel contact), still one draw and the same texture allocation. Fixed per-copy size/spread/lift buffers and staggered phases produce a backward fan; no per-frame allocations or new lights are added. Direction and spread are covered by the rail-effect checks.

### Hybrid sparks and smoke (current)

Supersedes full-sheet sprite counts above. Generated spark pool: 180 desktop / 72 mobile, no spark texture. Supplied smoke pool: 16 / 8, sharing the existing atlas. Two draws maximum while both layers are active; the atlas's transfer/GPU size is unchanged. Smoke spawns at spark expiry and is rate-limited to 18 / 8 puffs per second. Both fixed pools dispose their buffers/materials and the single atlas. Separate spark/smoke diagnostics and lifetime/direction/resource checks cover the combined effect.

### Fracturing cube budget (current)

The spark Points layer is replaced by one InstancedMesh sharing one unit BoxGeometry and one unlit, face-shaded material. All parents and fragments share 180 desktop / 72 mobile slots: at full capacity this is 2,160 / 864 triangles. Only active slots are compacted into the draw count. Desktop emits at most 28 parents/sec with three children per split; mobile emits at most 12/sec with two children. Children do not fracture again, and capacity exhaustion skips emission. Cube instances do not cast or receive shadows and introduce no lights.

The shared supplied-smoke layer is still one additional draw, with 16 / 8 puffs and the unchanged atlas allocation. Cube lifetimes total 1.55–2.15 seconds before final disappearance; smoke starts during the last 32% of fragment life and lasts 1.05–1.45 seconds. Fixed typed arrays, a reusable transform, and a bounded pending-split buffer avoid per-frame simulation allocations. Existing diagnostics show fragment and split counts as well as active cubes/smoke.

### Soft cube glow (current)

Adds one bounded additive Points draw to the existing cube/smoke effect, for three draws maximum. Halos reuse the cube color/dissolve arrays, use fixed position/size buffers and draw only the active cube count. Diameter caps: 48 desktop / 32 mobile pixels. No new texture, light, shadow pass or full-screen bloom pipeline is used. Cube faces are slightly darker with a small shader rim highlight. Existing lifecycle/resource checks cover halo limits and cleanup.

### Train selection and resource budgets

Four choices are available. Startup loads only the chosen train (Bullet by default), plus one shared palette; the other model files load on demand. Each whole two-car train uses 2,522–3,232 triangles. Cab cars reuse their source geometry/materials. Model dimensions are capped for the existing tracks, roof and camera. Emitters follow the selected train's wheel positions.

TrainFleet retains at most two prepared trains on desktop and one on mobile after a selection settles; old resources are disposed. A switch may temporarily hold the current and newly prepared model while loading. Its shader preparation uses the existing scene's light setup before the swap. The shared palette has glTF's flipY=false convention. Picker thumbnails are small static PNG renders, loaded lazily when the modal opens. Scene animation pauses while that modal is open. No second renderer, live thumbnail scenes, new lights, external requests or frame-loop model work are added.

`?perf=1` includes the current train ID and cache size. `npm run check:trains` exercises dimensions, actual wheel alignment, invalid/blocked storage, bounded caching, repeated model reuse, stale load races, cancellation, failed loads and shared-texture disposal.

### Imported architecture refresh (December 11, 2026)

Ten selected Kenney modules total 141.9 KiB including embedded palette textures. Repeated architecture uses the existing per-station instancing/culling path. Imported material variants are shared within each environment and disposed on eviction; source geometry and maps remain alive for reuse. Subway GLBs share the two atlas texture wrappers before GPU upload instead of allocating separate wrappers per source document. Hall plants and props share material variants so repeated pieces can batch.

The hall respects a six-light mobile budget and twelve-light desktop budget. Mobile architectural modules do not cast shadows. Hall-generated canvas textures use approximately 5.31 MiB on mobile / 21.25 MiB on desktop, excluding shared imported images and the separate desk-object canvases. Environment estimates report only owned canvas textures, not total renderer memory.

`npm run check:architecture` loads the production mesh buffers/material layout and all hall furniture, including animated fare gates. Current scene estimates (main passes, excluding shadows and the train/track/particle scene): hall 217 draw submissions / 47,394 triangles; nearby routes at the first stop: New York 180 / 20,562, Mumbai 198 / 41,710, Toronto 150 / 18,072, Singapore 180 / 68,132. Mobile visibility reduces New York/Mumbai/Toronto to 145/159/121 submissions. These are scene traversal estimates, not GPU timings. Singapore's coplanar panes are merged per station, removing 36 submissions at its first stop without removing glass.

The checks also verify actual arch passage clearance, requested module dimensions, material reuse, no source-geometry disposal during eviction, rebuild stability, and endpoint station visibility. Existing particle, station and train checks continue to run. Offline Blender renders review source geometry and composition; they do not reproduce the WebGL renderer exactly. Live browser access was declined by the localhost permission gate during this session. Actual moving/idle frame timing, GPU memory and interaction regression checks remain pending in a browser and on lower-end hardware; no measured FPS guarantee is made.

Older hardware can select the bounded rendering profile automatically when the browser reports at most 4 GiB device memory or at most four logical processors. Missing capability values do not force a downgrade. `?quality=low` forces this profile; `?quality=high` bypasses the hardware heuristic (phone viewport/coarse-pointer settings still apply). The profile is chosen at scene startup and affects rendering cost, cache size and light counts; viewport-based camera and UI layouts remain separate. Append `&perf=1` to inspect the active `lowPower` value and measured frame data.

Using the same imported prop sources, the previous/current desktop environment draw estimates are: hall 220/217, New York 185/180, Mumbai 208/198, Toronto 140/150, Singapore 204/180. Detail adds geometry; this comparison does not imply measured FPS improvement. Steam's source-derived rear window adds 50 triangles and one mesh to its coach, bringing the complete steam train to 3,024 triangles.

### Physical route placards

The floating DOM labels are replaced by scene-mounted enamel/brass placards adapted from the existing CC BY 4.0 departure-board asset (16.4 KiB GLB, no textures). Four canvas faces add approximately 4 MiB with mipmaps on desktop and 1 MiB in the constrained profile. They require no new lights or animation loops. The transparent accessible HTML targets cover both each prop and its projected placard corners; keyboard labels and boarding actions are retained.

Rear-row signs rise on simple 12-triangle supports in the phone layout to avoid foreground object occlusion. Tests raycast the center and four interior corners of every actual label in both layouts and verify viewport bounds. With center ceiling lights disabled and physical labels added, current hall estimates are 224 submissions / 47,930 triangles on desktop and 228 / 47,978 on mobile. Source and reproduction notes are in public/models/desk-props/SOURCE.md. Offline Blender desktop/phone renders were reviewed; live browser interaction verification is still pending.
