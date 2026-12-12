# Game Child

- Creator: Oddloop
- Source: https://oddloop42.itch.io/game-child
- Downloaded: 2026-10-19
- File: game_child_low_poly.glb (renamed game-child.glb)
- License: CC0, as stated by the creator on the source page.
- Source page discloses AI-assisted graphics.
- Adaptations: normalized scale, display stand, placement and scene lighting.

The satchel, sketchbook, drumsticks, circuit board and terminal display are original procedural geometry/graphics in src/stations/build-desk-objects.js. Computer monitor and keyboard are from the CC0 Kenney Furniture Kit, credited separately.

# Counter route sign frames

- File: route-placard.glb
- Source geometry: departure_board.glb from Low Poly Subway Free 1.0.2 by heyheythere, already included under ../subway/.
- Source: https://heyheythere.itch.io/low-poly-subway-free
- License: CC BY 4.0. See ../subway/LICENSE.txt.
- Adaptations: the departure board was oriented for the ticket counter and its supports were removed. The signs retain the original beveled frame with a brighter brass finish. Route lettering is an original canvas texture on a depth-tested scene surface.
- Reproduction: `blender --background --python scripts/prepare-route-placard.py`.
