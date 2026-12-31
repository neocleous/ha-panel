# HA panel 3D assembly

The short version of the assembly steps, with the model's own parts moving into place:
https://claude.ai/artifact/V3xKh3buZ1q9cuuH6EpY8e

Assembly only. Printing, calibration, the Yes/No checks and setting up are on the build page ([`../assembly-page/`](../assembly-page/)).
A change to a step there belongs here too.

| File | What it is |
|---|---|
| `site/steps.js` | every word and every movement: edit here |
| `site/viewer.js`, `site/index.html` | the viewer (three.js 0.160.1 from jsDelivr, no build step) |
| `site/model.json` | the parts, from model version 92 (made by `pack.py`) |
| `export_fusion.py` | run in Fusion: writes one mesh per body |
| `pack.py` | packs those meshes into `site/model.json` |
| `check.mjs` | screws, inserts, magnets and ties add up to the parts list; every body exists |

Positions of screws and inserts in `steps.js` are read from model version 92. After a model change, export again and compare them.

```
python3 enclosure/assembly-3d/pack.py <folder with the .bin files>
node enclosure/assembly-3d/check.mjs
python3 -m http.server -d enclosure/assembly-3d/site
```
