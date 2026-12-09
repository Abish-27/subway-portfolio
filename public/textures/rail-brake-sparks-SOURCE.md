# Rail brake sparks sprite sheet

User-supplied file: rail-brake-sparks-sheet.png (5184 x 1976).
Integrated November 26, 2026. No artwork was generated or recreated.

The original has 9 columns and 8 rows (72 frames, 576 x 247 pixels each).
The production PNG resamples each existing frame to 256 x 110, preserving the
9 x 8 layout at 2304 x 880. Transfer size: 1,080,310 bytes; GPU RGBA storage
approximately 7.73 MiB, without mipmaps. The original Downloads file is untouched.

The runtime shader suppresses the baked orange floor using channel ratios,
retains the supplied streak/smoke pixels and tints the bright streaks yellow/orange.
Frames play at 36 fps with staggered starts across wheel contacts. The same
single texture is shared by eight desktop or four mobile sprites in one draw.
The animation fades out when travel stops and is disabled by reduced motion.

This is user-provided artwork; no third-party author or license is asserted.

Current use: only the upper-left smoke region of each supplied frame is sampled.
The asset's spark imagery and orange floor are masked out. Original generated
spark streaks supply the bright yellow/orange effect; source smoke is emitted
from their fading endpoints. Smoke is slightly brightened for dark stations.
No new artwork has been generated from the source sheet.

The current cube effect uses this same smoke-only sampling. Smoke begins during
the final dissolution of small cube fragments; the cubes and their breakup are
code-native instanced geometry, not images generated from this sprite sheet.
