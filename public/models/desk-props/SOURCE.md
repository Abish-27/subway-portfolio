# Game Child

- Creator: Oddloop
- Source: https://oddloop42.itch.io/game-child
- Downloaded: 2026-10-19
- File: game_child_low_poly.glb (renamed game-child.glb)
- License: CC0, as stated by the creator on the source page.
- Source page discloses AI-assisted graphics.
- Adaptations: normalized scale, display stand, placement and scene lighting.

The satchel, sketchbook, drumsticks, circuit board and terminal display are original procedural geometry/graphics in src/stations/build-desk-objects.js. Computer monitor and keyboard are from the CC0 Kenney Furniture Kit, credited separately.

# Tabletop route placards

- File: route-placard.glb (16,752 bytes)
- Source geometry: departure_board.glb from Low Poly Subway Free 1.0.2 by heyheythere, already included under ../subway/.
- Source: https://heyheythere.itch.io/low-poly-subway-free
- License: CC BY 4.0. See ../subway/LICENSE.txt.
- Adaptations: the original board and suspension rods were inverted in Blender, the rods shortened into tabletop supports, and materials replaced with aged brass and opaque enamel. The authored frame geometry is retained. Route lettering is an original canvas texture on a depth-tested scene surface.
- Reproduction: `blender --background --python scripts/prepare-route-placard.py`.
