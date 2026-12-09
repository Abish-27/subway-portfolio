# Abish Central — four-city railway prototype

Four city-inspired station environments share a scroll-controlled railway. Choose Mumbai (Experience), New York (Projects & Builds), Toronto (Games), or Singapore (Music & Creative) using the city selector. Each city includes three sample stops to inspect its architecture, signs and lighting. City choice is retained in the URL, e.g. `?city=singapore`.

The scene starts in station-tour view, with exhibit screens hidden so the architecture is visible. In New York, **Show project displays** restores the existing SHADE, Watchtower and Stock Trader exhibits. View more opens the large project popup. Closing it restores focus and the current stop. Reduced motion uses discrete stop changes. If WebGL fails, the three existing project exhibits appear in a normal list.

## Run

```sh
npm install
npm run dev
```

`npm run build` produces the static site in `dist/`. This prototype has not been deployed.

`npm run check:stations` checks city geometry bounds, light/draw-object budgets, responsive exhibit mounts, and stable rebuild counts.

## Performance

The site now uses smaller shared textures, station-local geometry batches, fixed-size
nearby light pools, phone rendering settings and bounded adaptive resolution. City
construction yields between chunks; boarding preloads the destination, warms its
shaders and caches recently visited routes. Project images load near the current
stop. See [PERFORMANCE.md](PERFORMANCE.md) for resource measurements, cache limits,
verification and the optional `?perf=1` browser diagnostics.

## Station models

- `src/stations/cities.js`: city/line identities, stop labels, environment colors and lighting settings.
- `src/stations/build-environment.js`: reusable parametric station models. New York has riveted I-columns, pipes, mosaic signs and ceramic walls; Mumbai has an open elevated hall, butterfly canopy, fans and skyline; Toronto has green tile bands, station lettering and red seats; Singapore has a barrel roof, glass platform barriers, amber signs and cyan vending machines.
- Shared primitives and imported prop templates are reused. Repeated static parts are GPU-instanced. Changing cities removes the previous scene and disposes its generated textures, geometry, materials and instance buffers.
- `STATION-DESIGN.md` records scope, visual references and browser verification.

## Content and assets

- Project copy and screenshots are from https://github.com/Abish-27/subway-portfolio (a reference checkout is stored in `reference/`, excluded from Git).
- To refresh content after updating the reference checkout: `node scripts/import-content.mjs`.
- Kenney Train Kit models are in `public/models/`, with the included CC0 license. Source: https://kenney.nl/assets/train-kit. The train picker offers Bullet, Square electric, Steam locomotive and Double-decker. All selected trains share a palette texture and station lighting treatment. The tunnel shell and exhibit frames use Three.js geometry.
- Station assets use Low Poly Subway Free 1.0.2 by heyheythere, CC BY 4.0: https://heyheythere.itch.io/low-poly-subway-free. GLBs, the shared texture atlas, original license and adaptation notes are in `public/models/subway/`. Visitor-facing attribution is linked from Station index to `/credits.html`. Ticket machines and departure boards are visual scenery in this prototype.
- The original downloaded asset pack is retained in `assets/vendor/`, excluded from Git. Only the selected assets enter the production build.

## Prototype scope

This pass builds the four station styles. The three existing project exhibits remain available on the New York line; the complete content migration and final station counts are a separate pass. Ticket selection is currently represented by the city selector. Project descriptions reflect the original portfolio, including its distinction between implemented and planned SHADE features. The stations are original stylized city studies; no exact real-station reproduction is implied.


## Abish Central ticket hall
The root URL opens a new 3D ticket hall. Four large tickets select Experience (Mumbai), Projects & Builds (Toronto), Games (New York), or Music & Creative (Singapore). Direct `?city=` links still open their line. The identity link returns to the hall, and browser back/forward follows navigation.

The hall uses original instanced architecture, a brass-trimmed counter, route gates, map, clock, departure board, warm ceiling lighting and route color accents. Subway kit gates and kiosks are reused; Kenney Furniture Kit CC0 plants, benches, desk and monitor are included under `public/models/furniture/`. Attribution is available at `/credits.html`. Selected tickets animate before entering the line; Reduce Motion skips this and keeps lighting steady.

Validation: production build and station/hall resource checks pass. Browser checked at 1440×900 and 390×844, ticket boarding, return to hall, reduced motion and the existing project popup.


### Counter objects (October 19)
Central now presents four physical objects: a work satchel (Experience), Kenney computer and circuit board (Projects & Builds), Oddloop's CC0 Game Child console (Games), and custom drumsticks/sketchbook (Music & Creative). Hover or keyboard focus reveals one of the existing paper tickets; selecting the ticket boards the line. On touch, select an object first, then take its ticket. Back to Objects and Escape dismiss the ticket. The labels follow the objects through the camera projection, with two rows on narrow screens. Reduced Motion removes ticket/lift transitions and flicker.

This changes only the landing experience; the final station content order remains recorded in STATION-CONTENT-PLAN.md. Production build and geometry/camera checks pass. Visual browser QA for this iteration was blocked by the localhost browser permission gate (reported declined access), so the final appearance and interaction still need a browser pass. Previous hall screenshots predate the object version.


### Route and boarding update
Projects & Builds remains the second choice and now uses Toronto architecture; Games is third and uses New York architecture. City IDs in URLs represent the actual city. Project display controls are attached to Toronto. Both the counter object and its ticket start the same boarding action: approach the object, travel to its route gate, then ease into the destination station. Reduced Motion enters immediately. The full station content plan remains planning-only.

Build and geometry/route checks pass. Browser visual verification remains pending after the earlier localhost access denial.


### Station signal reveal
Initial entry to the ticket hall now renders through a temporary screen shader: coarse black-and-white Bayer dithering, short horizontal band offsets, then increasing resolution and warm scene color over 1.65 seconds. It starts after asset loading and does not replay on returning from a city line. Direct city links skip it. Reduced Motion uses a 0.3-second fade without pixelation, bands or scanlines. Object controls remain disabled until the reveal completes; the existing Reduce Motion control remains available. The render target, full-screen geometry and shader material are disposed after completion so regular scene rendering has no ongoing post-processing cost. Resize updates the temporary target while it is active.

Production build and station checks pass. Shader appearance and transitions still require browser visual verification; localhost browser permission was previously declined.


The first paint is now pure black: a boot class and inline head styles hide the entire interface before the JavaScript/CSS bundle or models load. During the signal reveal, the masthead, motion button, loading copy, landing text, labels and footer remain hidden. They appear only after the scene resolves. Loading failures release the boot state to show the fallback.


### Station typography and small-sign legibility
Nippo now covers interface/navigation text and city station signage; Sentient supplies project and modal headings as well as ticket titles. The previous Google Fonts import has been removed. Station nameplate supporting text is larger and uses the high-contrast foreground rather than muted route color. Route maps and departure boards use larger medium-weight text and clearer contrast. Sign/map/board canvases render at double resolution, while repeating architectural textures retain their prior resolution. Landing sign supporting text also has larger type and stronger contrast; glow remains on the main Central title. All city sign canvases wait for the supplied fonts before drawing. Build and station resource checks pass; visual browser verification remains pending.


Singapore now uses the selected CC0 Trash Bin by CreativeTrio (Poly Pizza) in place of the Kenney bin. The self-contained GLB is normalized to 0.95 m tall with a centered ground pivot. Source/credit details are in public/models/props/SOURCE.md and /credits.html. This is a static prop only; the bottle game remains for later. Build and station checks pass; browser visual verification remains pending after the earlier localhost access denial.


### Physical project billboard example
The Toronto project preview now uses canvas-textured WebGL billboards instead of CSS3D overlays. Each freestanding board has steel posts, base plates, a brass frame and a lit hood. The title, overview, stack and screenshot are painted onto a depth-tested material. Existing station columns, train and props naturally occlude the board. Picking checks the closest visible opaque surface, so a pillar also blocks clicks through it. Clicking the board opens the existing full project modal. HTML equivalents remain for screen readers and fallback mode. Architecture and existing station dressing are preserved. Preview: `?city=toronto&preview=shade`.

Build and geometry/raycast checks pass; browser visual verification is still pending because localhost browser access is denied by the saved permission setting.


### Projects & Builds content pass
The user chose Projects & Builds first. Toronto now has nine stops in the agreed order, populated from the original portfolio: seven full entries plus explicit pending-content stops for NeuroNorth and Glacier. SCRAT is extracted from the nested Prototype Lab project. Supplied URLs are exposed as project links; complete source screenshots and technical breakdowns appear in the modal. Local optimized WebP previews supply the physical billboards, with originals retained for the modal. The route controls, scroll length, tracks and station shell are data-driven. At most three stations' point lights are enabled around the train (12 on Toronto) despite the nine-stop model. Other lines retain their sample content. `?city=toronto&preview=shade` opens SHADE at its new second stop.

Build, geometry, light-culling, content-order, local-image and raycast checks pass. Browser visual verification remains blocked by the saved localhost permission setting. Missing source content is tracked in CONTENT-INVENTORY.md.


NeuroNorth is now populated from the user-supplied Devpost and GitHub pages, using the supplied headset photo as the main image. `src/project-overrides.json` preserves it across imports. Toronto now has eight populated entries; Glacier remains pending. The original photo is retained for the gallery and a local WebP version supplies the billboard. Source notes: `public/projects/neuronorth/SOURCES.md`.


### All-line content pass
Games (New York) now has Graviton, Flock, Lunch Brake, Hunter’s Hollow, Trial in Error, Midnight Assassin and Missiles. Experience (Mumbai) has Tides, BACSA, Mindgate Internship, Volunteering, UofT and UWC High School. Music (Singapore) has blank Bands, Drumming History and Performances placeholders. `src/route-content.json` is generated by `scripts/import-routes.mjs`; sources are tracked in CONTENT-INVENTORY.md. No code from the source repositories is executed. Missing media is not replaced with unrelated screenshots.

All lines now use the physical, depth-tested billboard and the HTML detail modal. Route-specific boards are created on switching lines; obsolete asynchronous results are disposed, and previous board resources are released. Billboard line labels, colors, stop numbers and footer cities follow the selected route. Full source coursework and volunteering items are normalized into readable plain-text feature sections. The longest route determines shared rail/ground coverage; Mumbai's viaduct and skyline also extend with its station count. Nearby-light culling remains active. Route names and IDs can be linked directly with `?city=newyork&preview=flock`, for example.

Build and checks cover all four route orders, sourced descriptions, local media, placeholder integrity, geometry, bounds, resource rebuilds, active-light budgets and billboard occlusion. Browser visual QA remains pending because the saved localhost permission setting blocks browser automation.


### Rail particles and sourced station props (November 24)

Travel now emits small amber sparks and dust at the wheel/rail contacts. A single Three.js Points draw uses preallocated buffers (180 particles on desktop, 72 on mobile), scales emission with actual movement, leaves particles in world space and fades them after stopping. Both directions work. Reduced Motion clears the effect; route switches and teleports reset it. No particle textures, dynamic lights, physics engine or post-processing are added. `?perf=1` includes active particle counts.

Google Poly’s sourced analog clock replaces the primitive city clocks and flat hall clock, and Singapore also receives a matching clock. J-Toastie’s vending machine replaces Singapore’s hand-built vending pair; Blender 4.5 normalization and a 512 px embedded texture reduce its GLB from 524 to 190 KiB. The existing subway-kit bench replaces procedural platform seating, with nine pieces merged into one draw per bench. Asset credits and CC BY licenses are linked from `/credits.html` and `public/models/props/SOURCE.md`.

Run `node scripts/check-rail-effects.mjs` for movement, stop/fade, reverse, reduced-motion, teleport, disposal, production asset bounds and imported-prop draw budgets, alongside `npm run check:stations` and `npm run build`.

Validation for this pass: production build, station checks and rail-effect/production-prop checks pass. Browser checked at mobile and 1440×900 desktop: imported clock, Singapore vending pair, platform seating, forward/reverse rail particles, stop/fade, reduced-motion travel and ticket-hall return. No browser console errors observed.

### User-supplied brake sparks sheet (November 26)

The rail effect now uses the supplied 72-frame spark/smoke sprite sheet directly, replacing the generated point shapes. A runtime color mask removes its baked orange floor and tints retained bright streaks yellow/orange. Eight desktop / four mobile wheel-contact sprites share one draw call and a 2304 x 880 atlas (1.03 MiB transfer, 7.73 MiB RGBA without mipmaps). Frames run at 36 fps with staggered phases; movement controls visibility and stop/fade, reverse, reduced-motion and route resets remain supported. No artwork was regenerated. Source notes: `public/textures/rail-brake-sparks-SOURCE.md`.

Production build and rail lifecycle/atlas checks pass. Browser verified mobile and desktop movement, floor suppression, stop/fade and reduced motion, with no console errors.

### Spark density and direction correction

Each wheel now fans out eight staggered copies of the supplied animation (six on mobile), for 64 / 24 sprites total in the same single draw call. Sprite copies have varied scale, outward spread, lift and backward travel, rather than one static round hotspot at each wheel. The fine-streak floor mask is less aggressive, and the source's round hotspot is suppressed so the spray remains visible. Both the mirrored artwork and the flight offsets reverse with travel direction. Existing fade, reduced-motion and resource limits remain in place.

### Combined generated sparks and supplied smoke

The rail effect restores the original generated yellow/amber/orange streak shapes and glow. Only smoke is sampled from the supplied sprite sheet: its upper-left cloud region is cropped in the shader, with orange floor and bright spark pixels rejected. Smoke begins at the last position of extinguishing generated sparks, expands, drifts backward/upward and fades. This replaces the full-sheet spark sprites. The short wake follows the train so the smoke remains visible at travel speed.

Desktop uses fixed pools of 180 sparks plus 16 smoke puffs; mobile uses 72 plus 8. The effect uses at most two draw calls, one shared smoke atlas, no added lights and no per-frame allocations. Both layers clear on reduced motion, route changes and teleports. Diagnostics include separate sparks/smoke counts. Build, lifecycle/resource checks and mobile/desktop browser rendering pass.

### Fracturing cube particles (current)

Rail particles are now actual tumbling 3D cubes rendered in a single InstancedMesh. A parent lives 0.6–0.8 seconds and fractures once into three smaller cubes (two on mobile). The fragments fly another 0.95–1.35 seconds, then shrink and dissolve with a face-grain mask while the supplied smoke fades in at their positions. Backward launch velocity is now 3.4–5.2 m/s with a further fragment kick, giving a much longer wake than the former point sparks. A simple rail-bed bounce keeps longer flights above the tracks.

All stages share the same fixed cube budget: 180 desktop / 72 mobile, plus 16 / 8 smoke slots. Cube geometry is 12 triangles per instance, with no particle lights, shadow casts or physics engine. Fragmentation cannot recurse; when a pool is full, emissions are skipped. One cube draw plus one smoke draw remains the maximum. Matrices, fragment state, pending split requests and smoke buffers are preallocated and reused.

The lifecycle checks prove real cube geometry, a single bounded split, smaller fragments, extended travel, smoke overlap during dissolution, both travel directions, fixed buffers, reduced motion, teleport reset and complete disposal. Production build and station checks pass. Browser verified mobile and desktop cube breakup, longer wake, smoke overlap and reduced motion with no console errors.

### Darker amber cubes with soft glow

Cube faces now use slightly deeper gold/amber/orange colors, with a restrained bright rim and a soft additive halo around each active cube. The halo is a shared Points draw using the existing cube colors/dissolve values and fixed position/size buffers. Its screen diameter is capped at 48 px on desktop and 32 px on mobile. There are no bloom render targets, added lights or added textures. Cube emission, rear bias, breakup, speed, size and flight timing retain their latest tuning.

Current maximum is three effect draws: instanced cubes, soft halos and source-sheet smoke. Checks cover matching active halo/cube counts, shared color buffers, phone/desktop halo caps, resets and complete disposal. Production build and lifecycle checks pass; browser verified the darker cubes and glow with no shader errors.

### Four-model train picker (November 28)

Choose Bullet train, Square electric, Steam locomotive or Double-decker using the Train button in the ticket hall or above the route controls on any line. Bullet is the initial default. The selected train remains active across cities and reloads through browser-local storage; blocked storage still permits switching. The picker has model thumbnails, loading/error feedback, a native modal focus trap and Escape/focus return. Closing during a pending load cancels the selection; a failed download keeps the current train.

Only the selected model's files load initially. Models are prepared off-screen and shaders warmed against the current scene before swapping, preserving the current journey/camera position. Desktop keeps the active train and one previous choice; mobile keeps only the active train. Unused geometry/materials/textures are disposed, while the shared palette remains live. Late asynchronous loads cannot override a newer choice. The steam option pairs its actual engine with a passenger coach; the other choices use matching cab cars at both ends.

The selected geometry is bounded to 2.7 m width, 4.45 m height and roughly 10.4 m length. Its wheel positions drive the existing cube/glow/smoke emitters, retaining the latest particle tuning and rear-heavy emission. Complete trains use 2,522–3,232 triangles. Previews are Blender renders of the same existing CC0 models, not generated concept art.

Validation: `npm run check:trains`, `npm run check:stations`, `npm run check:rail-effects` and production build. Train checks cover all real GLBs, dimensions, wheel contacts, shared texture ownership, on-demand loading, repeated/rapid selections, cancellation, errors, cache eviction and saved preference handling. Browser verified all four models, mobile/desktop picker layout, saved selection after reload, city changes, hall selection before boarding, and Escape/focus return. Source notes: `public/models/TRAIN-SOURCE.md`.
