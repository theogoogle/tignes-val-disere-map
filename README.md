# Tignes and Val d'Isère in 3D

Interactive 3D ski map of Tignes and Val d'Isère with live GPS. The map is in `index.html`; it installs as an app and works offline (`manifest.webmanifest`, `sw.js`).

- Terrain: Terrain Tiles (Mapzen, hosted by AWS)
- Buildings, roads, water, glaciers, forest: IGN BD TOPO. Building heights are estimated.
- Pistes, lifts, summits, car parks: © OpenStreetMap contributors (ODbL), pistes and lifts through OpenSkiMap and openskistats
- 3D: three.js r128 (MIT)

Opening status comes from the bulletins of both resorts twice a day in season (after 09:05 and 12:05 Paris time): `.github/workflows/bulletin.yml` writes `status.json` on the `data` branch. Not for navigation or avalanche decisions.
