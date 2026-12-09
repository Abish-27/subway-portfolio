# Trash Bin by CreativeTrio

- Source: https://poly.pizza/m/AAX1n0Bt0v
- Creator: CreativeTrio
- License: Public Domain (CC0), as stated on the model page
- License URL: https://creativecommons.org/publicdomain/zero/1.0/
- Downloaded: 2026-10-19
- Local file: trash-bin-creativetrio.glb
- GLB includes its texture; no external texture dependency.
- Adaptations: normalized to 0.95 m tall, centered ground pivot, platform placement, station material roughness.

Used as a static Singapore station prop. No throwing game or bottle interaction is implemented.


# Analog clock by Poly by Google

- Source: https://poly.pizza/m/5gAoMR2YHs3
- Creator: Poly by Google
- License: Creative Commons Attribution 3.0 (CC BY 3.0)
- License URL: https://creativecommons.org/licenses/by/3.0/
- Downloaded: 2026-11-24
- Local file: analog-clock-google.glb
- 588 triangles, one material, embedded palette texture; 13,656 bytes.
- Adaptations: computed normals, rotated dial toward +Z, centered pivot, normalized to 1 m diameter, station/hall placement and material roughness.
- Used for the ticket hall and all four city lines. The modeled hands are static.

# Vending Machine by J-Toastie

- Source: https://poly.pizza/m/ZhziWexNWk
- Creator: J-Toastie
- License: Creative Commons Attribution 3.0 (CC BY 3.0)
- License URL: https://creativecommons.org/licenses/by/3.0/
- Downloaded: 2026-11-24
- Local file: vending-machine-jtoastie.glb
- 2,383 triangles across all primitives (the listing counts only the 958-triangle main body).
- Adaptations in Blender 4.5: normalized to 2.2 m tall with a centered ground pivot, baked source hierarchy, downsampled embedded albedo to 512 px. File reduced from 536,480 to 194,660 bytes. Opaque glass retained; no transparency pass.
- Used for the Singapore vending pair. Rebuild with scripts/optimize-station-props.py in Blender; original retained under assets/vendor/station-props/ (excluded from production).

# Platform benches

The existing Low Poly Subway Free bench by heyheythere (CC BY 4.0; ../subway/SOURCE.md) now replaces the hand-built seating on Toronto, Mumbai and Singapore. Nine static mesh pieces are combined into one shared mesh at load time. No additional bench download or texture is needed.
