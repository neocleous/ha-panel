# HA panel build page

The step-by-step assembly page, published as the artifact "HA panel build":
https://claude.ai/artifact/H3KpwaGfybVUUUYroaykwQ

It covers the PLA trial of model version 94, and setting up the finished panel. Covering with cloth and service come after the trial.

| File | What it is |
|---|---|
| `page.py` | every word of the page: edit here |
| `build.py` | checks `page.py` and writes `site/page.json` |
| `site/index.html` | the viewer |
| `site/marks.json` | where the numbers and letters sit on each picture |
| `site/img/` | the pictures, rendered from the model |
| `pictures/` | `shots.js` and `render.mjs`: make the pictures that show leads, plugs or the grommet, from the 3D guide's parts |

```
python3 enclosure/assembly-page/build.py           # check and write site/page.json
python3 enclosure/assembly-page/build.py --check   # check only, and that site/page.json is up to date
```

Add `--allow-missing-pictures` to build while a new picture is not in `site/img/` yet.

The build stops if screws or inserts do not add up to the parts list, a printed part is used before it is printed,
a check does not say what to do on a No, the 20 V plug is not first and Pi power last, a mark is missing on a picture,
or a line is too long or carries a code from the project's records.

Wiring, boards and first power are on the electronics page (`hardware/guide/`), not here.
