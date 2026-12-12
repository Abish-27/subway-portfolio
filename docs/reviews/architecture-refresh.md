# Architecture refresh review — December 11, 2026

These are **offline Blender renders of the Three.js scene geometry**, including authored GLBs, canvas signs, transforms and material maps. They are composition/asset reviews, not screenshots of the WebGL app. Blender lighting, tone mapping, transparency and fog differ from the application. Live localhost browser access was declined during this session; browser behavior and device FPS remain unverified.

## Main hall

![Hall architectural composition](architecture-hall.webp)

The thin counter fluting and beam grid are replaced by Kenney cabinet fronts and recessed modular coffers. The large cylindrical columns are replaced by authored columns, and the gate frames by arched entrances. The existing subway kit supplies tiled flooring, ceiling infills and fixture housings. Windowed panels give the side walls a consistent architectural rhythm. Ticket prop anchors and countertop height are preserved. The latest hall renders also show the subsequent darker green palette, removal of central ceiling fixtures, swapped TTC/New York route colors, and physical route placards adapted from the subway departure-board frame. Rear phone-layout signs use taller supports to remain visible above the objects.

![Compact hall layout](architecture-hall-mobile.webp)

## City stations

![New York](architecture-newyork.webp)
![Toronto](architecture-toronto.webp)
![Mumbai](architecture-mumbai.webp)
![Singapore](architecture-singapore.webp)

The review exports omit the running scene's train, rails, project exhibits and global fog; those systems are unchanged. New York/Toronto retain their distinct signs and tile bands. Mumbai uses imported safety panels, fans and canopy modules. Singapore keeps its efficient curved shell and screen-door layout, with new wall panels and backed fixtures.

## Train ends

![Bullet rear cab](architecture-train-bullet.webp)
![Double-decker rear cab](architecture-train-double.webp)
![Steam coach rear window](architecture-train-steam.webp)

Electric cabs oppose one another, presenting the authored nose instead of the flat inter-car end to the chase camera. The steam coach reuses a 50-triangle source window assembly on its rear wall.

## Resource review

The ten new architecture modules total 141.9 KiB with embedded palettes. Main-pass scene estimates below exclude train, rails, particles, shadow passes and billboards. The hall includes real furniture and animated fare gates.

| Desktop environment | Previous draws | Current draws | Current triangles |
| --- | ---: | ---: | ---: |
| Hall | 220 | 217 | 47,394 |
| New York | 185 | 180 | 20,562 |
| Mumbai | 208 | 198 | 41,710 |
| Toronto | 140 | 150 | 18,072 |
| Singapore | 204 | 180 | 68,132 |

Actual renderer counters and timings are available through `?perf=1`. `?quality=low` forces the constrained rendering profile. Hardware capability hints also select this profile for older devices; absent hints preserve the existing defaults. Phone and constrained profiles have six lights, smaller textures/shadow maps, reduced visible route chunks and bounded caches.

## Remaining verification and next work

1. Run moving and idle `?perf=1` checks in a permitted browser at desktop and phone widths. Record p95 frame intervals, uploaded textures, draw calls and shader errors. Compare before/after on the same device and journey.
2. Verify all four ticket choices, boarding through each arch, map hit area, reduced motion, route return, the four train choices and rapid switching. Geometry checks cover dimensions and clearances, but do not substitute for these interactions.
3. Test on an older integrated-GPU laptop and an actual Android/iPhone. Inspect a cold load and repeated route/train changes for memory growth and thermal throttling. Tune the preset from these measurements.
4. If Toronto is CPU-bound, consolidate additional static source pieces; its desktop submissions increased by ten. If Mumbai is geometry-bound, create a simplified mobile version of the corrugated safety panel while preserving its silhouette.
5. Keep bespoke signs, display props and functional doors until replacement assets offer a clear visual improvement. A more elaborate imported Singapore roof should only replace the efficient curved shell after measured comparison.

Validation: `npm run check:architecture`, `npm run check:stations`, `npm run check:trains`, `npm run check:rail-effects`, `npm run build`. Source and license details are in [the architecture source notes](../../public/models/architecture/SOURCE.md).
