# Abish Central

![Abish Kulkarni Station ticket hall with four objects for choosing a line](docs/screenshots/ticket-hall.webp)

| Mumbai Local · Experience | Toronto TTC · Projects & Builds |
| --- | --- |
| ![Tides exhibit on the elevated Mumbai Local platform](docs/screenshots/mumbai-local.webp) | ![SHADE exhibit and a bullet train on the Toronto TTC platform](docs/screenshots/toronto-ttc.webp) |
| **New York Subway · Games** | **Singapore MRT · Music & Creative** |
| ![Flock exhibit and the Choose train prompt on the New York Subway platform](docs/screenshots/new-york-subway.webp) | ![Silver Linings station with vending machines and glass platform doors on the Singapore MRT line](docs/screenshots/singapore-mrt.webp) |
| **Tides exhibit** | **Flock exhibit** |
| ![Tides exhibit page showing the marketplace and its product gallery](docs/screenshots/tides-exhibit.webp) | ![Flock exhibit page showing the cover art, team details, and trailer](docs/screenshots/flock-exhibit.webp) |

![Interactive subway map showing all four lines and their stations](docs/screenshots/subway-map.webp)

Abish Kulkarni’s portfolio is a 3D subway built with Three.js and Vite. Pick an object at the ticket counter to board a line, then scroll or select a stop to visit its exhibit. Click the train to switch models or open the subway map to jump to a station.

Visit the live portfolio at [abishkulkarni.com](https://abishkulkarni.com/).

### Imported architecture refresh (December 11, 2026)

The ticket hall now uses Kenney cabinet sections, columns, arched platform openings, recessed roof modules and windowed wall panels. Existing subway floor, ceiling and light assets are reused. New York and Toronto receive imported columns, ceiling modules and subway wall panels; Mumbai receives imported canopy modules, columns, safety panels and ceiling fans; Singapore receives modeled wall panels and lamp housings. Singapore retains its efficient custom curved roof and functional screen-door layout. Portfolio display props, route signs, structural backing surfaces, and functional glass remain custom where appropriate.

The electric trains' rear cabs face outward, exposing the authored cab nose, windshield and lamp details at the back. The steam engine still leads its passenger coach, whose rear now reuses an authored side-window assembly. Dimensions, wheel contacts, caching and selection behavior remain covered by the train checks.

Architecture provenance and included licenses: [SOURCE.md](public/models/architecture/SOURCE.md). Reproduction: `scripts/prepare-architecture.py`. Validate with `npm run check:architecture` alongside the existing three check scripts and production build. Blender renders were used for geometry, material and camera review. Live browser access was blocked in this session, so browser interaction and actual device frame rates still require verification.

Offline composition renders and before/after resource estimates: [architecture review](docs/reviews/architecture-refresh.md). Older devices automatically use bounded rendering settings when capability hints are available; `?quality=low` forces that profile.
