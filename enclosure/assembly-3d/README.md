# HA panel 3D assembly

The short version of the assembly steps, with the model's own parts moving into place:
https://claude.ai/artifact/V3xKh3buZ1q9cuuH6EpY8e

Assembly only. Printing, calibration, the Yes/No checks and setting up are on the build page ([`../assembly-page/`](../assembly-page/)).
A change to a step there belongs here too. A change to `site/wires.js` or to the parts changes that page's pictures: run its
`pictures/render.mjs`.

| File | What it is |
|---|---|
| `site/steps.js` | every word and every movement: edit here. A step is a list of `pics`; each picture shows one action |
| `site/base.js` | the points, directions and helpers that the other files share |
| `site/wires.js` | the leads and plugs: route, wires, colours. Not from the model's lead bodies, except the ribbon and the USB cable |
| `site/viewer.js`, `site/index.html` | the viewer (three.js 0.160.1 from jsDelivr, no build step) |
| `site/motion.js` | the path and the lead shapes of every movement, shared by the viewer and the check |
| `site/model.json` | the parts, from model version 94 (made by `pack.py`) |
| `export_fusion.py` | run in Fusion: writes one mesh per body |
| `pack.py` | packs those meshes into `site/model.json` |
| `check.mjs` | screws, inserts and magnets add up to the parts list; every body exists |
| `motion.mjs`, `motion.py` | walk every movement and report any part or lead that passes through another (needs numpy, trimesh, open3d, and three in the output folder's node_modules). Run after every change to a movement, a lead or the model |

Each picture must show its action with the text covered; the text only adds what a picture cannot.
Every step must end on a view that shows its fasteners and where they go, and draw every lead it names.
The check knows nothing of hands and tools: for each solder joint, plug and screw, look yourself that it can be reached at that moment. The microphone leads go onto the ReSpeaker's underside, so before it is on the carrier.

Positions of screws and inserts in `steps.js` are read from model version 92; versions 93 and 94 moved none of them. The model's Pi cooler is a plain box; `pack.py` cuts out the corner over the display connectors. After a model change, export again and compare them.

```
python3 enclosure/assembly-3d/pack.py <folder with the .bin files>
node enclosure/assembly-3d/check.mjs
node enclosure/assembly-3d/motion.mjs /tmp/motion && python3 enclosure/assembly-3d/motion.py /tmp/motion    # add step numbers for some steps only
python3 -m http.server -d enclosure/assembly-3d/site
```
