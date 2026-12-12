# Four train choices

Source: Kenney Train Kit 1.1, already downloaded in assets/vendor/kenney-train-kit/.
Creator: Kenney. Additional pack credits: Guus Vermeulen and Tony Schaer.
License: CC0 1.0. See License.txt in this directory.
Official source: https://kenney.nl/assets/train-kit
License: https://creativecommons.org/publicdomain/zero/1.0/

Choices selected by Abish from the existing-model gallery:
- 02 Bullet: train-electric-bullet-a.glb, used at both cab ends.
- 05 Square electric: train-electric-square-a.glb, used at both cab ends.
- 08 Steam: train-locomotive-a.glb with train-locomotive-passenger-a.glb.
- 03 Double-decker: train-electric-double-a.glb, used at both cab ends.

Adaptations: shared atlas material, slightly emissive texture fill for dark stations,
uniform scale/center/ground normalization, track/roof clearance limits, two-car
placement and cab orientation. Existing cube/glow/smoke particle tuning is retained,
with wheel contacts derived from each model. No new train artwork was generated.

Static selection thumbnails under train-previews/ were rendered from these exact
models in Blender 4.5, then trimmed to their visible bounds. They carry the same
CC0 source credit. The train selector lazily loads only a chosen model's files;
there is no online asset dependency in the running site.

December 11, 2026: the rear electric cab faces outward (+Z), opposing the leading cab (-Z). This reuses the existing modeled nose, windshield and lamps instead of presenting the flat inter-car end to the chase camera. The steam locomotive and passenger coach retain their original orientation. The cab reversal adds no meshes or textures; the separate coach-window adaptation is described below.
The steam coach also receives a rear window assembled from 50 existing side-window faces, including the original frame and glass UVs, in Blender. Reproduce with `blender --background --python scripts/prepare-coach-rear.py` using the retained Kenney source pack. It adds one mesh and 50 triangles; the original engine/coach orientation, palette and wheel nodes remain intact. The complete steam train now has 3,024 triangles.
