# Four station environments

## Scope

Reusable parametric 3D environments for the four agreed lines. Each has three sample stops using the same railway grid, train, eye-level camera and scroll journey. This work establishes the station models; it does not migrate the complete portfolio content.

| Line | City | Architecture and props | Mood |
| --- | --- | --- | --- |
| Experience | Mumbai | Open elevated platform, twin sloping canopy, blue enamel signs, bilingual line labels, metal railing, fans, stainless seating and a distant skyline | Blue night sky and warm platform lighting |
| Games | New York | Riveted I-columns, exposed utility pipes, ceramic subway tile, mosaic station plaques, black directional signs, amber departure board and clock | Worn steel with late-night amber |
| Projects & Builds | Toronto | Cream glazed tiles, green bands, large station lettering on both walls, square columns, red seats, game-themed poster and linear fluorescent lighting | Warm, legible and graphic |
| Music & Creative | Singapore | Curved satin-metal roof with ribs, glass platform doors, amber door headers, route codes, bilingual exit sign, vending machines and a small planter | Warm metal with restrained cyan accents |

The city signatures are original adaptations, not station replicas. Geographic themes remain distinct rather than applying the Singapore cyberpunk accents to every route.

## Controls

- City selector switches the environment without rebuilding the shared train or loading four environments simultaneously.
- Scroll forward/backward, or choose a stop in the footer or Station index.
- Station tour hides exhibit screens. Toronto's Show project displays button restores the three working project exhibits and their large popups.
- City selection persists in the URL; no remote service or account is required.

## Rendering and resources

- One city environment exists at a time. The prior environment's generated resources are disposed on city changes.
- Unit geometry, materials and imported asset templates are shared. Static repetitions are consolidated into InstancedMesh batches. Exhibit frames remain separate because their placement changes at the mobile breakpoint.
- Texture details are drawn into local canvas textures, avoiding additional remote art downloads. Existing licensed subway props supply bins, ticket machines and metal benches.
- Structural checks without imported dressing: New York 55 mesh objects / 9 lights, Mumbai 53 / 9, Toronto 75 / 12, Singapore 80 / 9. Shared rail/train and imported dressing add to these counts. These are structural budgets, not FPS benchmarks.
- One existing overhead tube per sample station has pronounced, staggered power dips every 5–7 seconds. The fixtures are chosen from the row visible to the platform camera. Tube emission and its point-light brightness change together; most fixtures stay steady. No extra lamp posts are added. Reduced motion disables the effect and restores baseline brightness. The cycle pauses while the project popup is open or the page is hidden.

## Reference direction

Official reference pages were used to inform the broad city identities, without downloading their photographs into the application:

- TTC station lettering and station treatments: https://www.ttc.ca/subway-stations/museum-station and https://www.ttc.ca/subway-stations/york-mills-station
- MTA mosaic treatments: https://www.mta.info/agency/arts-design/collection/migration
- Singapore platform-door context: https://rpsonline.com.sg/proceedings/9789810863968/html/978-981-08-6396-8_T3-06.php
- Mumbai elevated station/platform context: https://www.mmmocl.co.in/uploads/tender_notice_pdf/55_1.pdf

Asset attribution remains available from Station index → 3D asset credits and in `public/models/subway/`.

## Validation

- Production build passes.
- Geometry checks cover finite bounds, route coverage, the light/mesh budgets, separate exhibit mounts, instancing and stable resource counts across a rebuild.
- Browser views checked at 1440 × 900 and the narrow in-app preview. City selection updates the environment, city labels, line colors and stop controls.
- Browser console checked after city switching; no asset-loading or rendering errors observed.
- Screenshots are retained in `.qa/` for visual review.

## Next content pass

The planned stop order and unresolved content decisions are recorded in [STATION-CONTENT-PLAN.md](STATION-CONTENT-PLAN.md). Use that document for the next content pass; the current sample stops are not the final order.

Populate the complete Experience, Projects & Builds, Games and Music & Creative routes from the original repository. Preserve the reusable geometry and make final station counts data-driven once the content map is settled. Music and Hardware still require the additional source content identified during planning.
