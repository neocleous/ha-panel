# HA panel 3D board assembly

Soldering the main board, the touch board and the two microphone strips, with the parts dropping onto the boards one value at a time:
https://claude.ai/artifact/RsWMdAmbZAqKKXCagng3T9

Assembly and its checks only. The leads, first power and the rest are on the Electronics page, built from [`../guide/`](../guide/).
A change to a step in `../guide/src/assembly.py` belongs here too.

| File | What it is |
|---|---|
| `site/steps.js` | every word, and which parts each step places: edit here |
| `site/viewer.js`, `site/index.html` | the viewer (three.js 0.160.1 from jsDelivr, no build step) |
| `site/boards.json`, `site/*.png` | outlines, parts and faces of the three ordered boards (made by `export_boards.py`) |
| `export_boards.py` | reads the KiCad boards; part models come from KiCad 9's library, a few are drawn in the script |
| `check.mjs` | every fitted part is placed once with the board's value, surface-mount parts before the heat |

```
python3 hardware/assembly-3d/export_boards.py <folder to keep the downloaded KiCad models in>
node hardware/assembly-3d/check.mjs
python3 -m http.server -d hardware/assembly-3d/site
```
