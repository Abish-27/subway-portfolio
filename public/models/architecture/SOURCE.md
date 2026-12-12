# Architecture asset refresh

The ten GLBs in this directory are adaptations of existing authored assets, exported with Blender 4.5. Their combined transfer size is 145,332 bytes (141.9 KiB). No generated concept artwork or remote runtime assets are used.

## Building modules

Creator: Kenney. Pack: Building Kit 1.0 (2024-06-19).
Official source: https://kenney.nl/assets/building-kit
Download mirror, uploaded by Kenney: https://opengameart.org/content/building-kit
Downloaded archive: https://opengameart.org/sites/default/files/kenney_building-kit.zip
License: CC0. See BUILDING-LICENSE.txt.

- column.glb: column.glb
- arch.glb: wall-doorway-wide-round.glb
- wall-panel.glb: wall-window-wide-round-detailed.glb
- roof.glb: roof-flat-square.glb
- railing.glb: plating-detailed.glb
- cornice.glb: border.glb

## Furniture modules

Creator: Kenney. Pack: Furniture Kit, already retained under assets/vendor/kenney-furniture-kit.
Source: https://kenney.nl/assets/furniture-kit
License: CC0. See FURNITURE-LICENSE.txt.

- counter.glb: kitchenBar.glb
- counter-end.glb: kitchenBarEnd.glb
- ceiling-fan.glb: ceilingFan.glb
- wall-lamp.glb: lampWall.glb

## Adaptations and reproduction

scripts/prepare-architecture.py imports the selected source GLBs, flattens source parenting while preserving world transforms, aligns wall widths with local X, centers the ground pivot, and embeds the original small palette images. Architectural window glass is converted to opaque dark glazing to avoid layered transparent surfaces. Runtime material variants tint the sources to the station palette and set roughness. Source geometry and texture buffers are shared; each environment owns its cloned material variants.

Run from the repository with Blender 4.5 installed:

    blender --background --python scripts/prepare-architecture.py

The source packs live under assets/vendor/ (excluded from Git). Only the selected exports and license files ship. Existing subway floors, tiled walls, ceiling infills and trough lamps retain the separate heyheythere CC BY 4.0 attribution at /models/subway/SOURCE.md and /credits.html.
