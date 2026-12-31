# Enclosure

The panel's housing: rev F of the v5 "tapered" design. The display sits in a slab in front of a body that tapers gently
from the base to a flat, vented top, with the two speakers firing forward. Every printed part is black; the shell and the
door are covered with cloth.

**The model is in Autodesk Fusion, not in this repo:** document "HA Panel v5 - tapered", **version 94**.

**State (2026-12-31):**
- Version 92 holds the fixes from the blind audit of version 91. It changed three printed parts: the shell and both
  speaker boxes.
- Version 93 closes the slit above the grommet's sleeve ([`model-v92/`](model-v92/)).
- Version 94 gives the leads printed clips, so that nothing is taped, tied or glued ([`model-v93/`](model-v93/)). It changed
  the boxes, the radar's holder, the inlet cradle, the cap and the base plate, and added a loose cable clip.
- **The print files:** version 94's for P1a, P1b, P2, P7 and P4a, 93's for the grommet, 91's for the rest. The shell must be
  sliced again, and every project once more with the values read from the calibration plate.
- No part of this enclosure has been printed yet.
- Next: the PLA calibration plate, the PLA fit trial, then the black ABS set.

## The printed parts
| Plate | Parts |
|---|---|
| P1a | the base plate |
| P1b | both speaker boxes and the two touch clips |
| P2 | the ReSpeaker carrier, the cradle of the USB-C inlet board and the BME680 hood |
| P7 | the two clamps of the microphone strips, the radar's holder and two cable clips (one a spare) |
| P3b | the screen plate |
| P3a | the shell |
| P5 | the display slab |
| P4a | the top cap |
| P4b | the USB-C grommet |
| P6 | the rear door |

Before the set: a calibration plate (a frame, a tower and a hole block with a sideways pilot) and an adhesion test (the
shell's first 8 mm).

## Material and print settings, in short
- **Printer and slicer:** Bambu Lab X2D, both nozzles 0.4 High Flow; Bambu Studio 02.09.02.62.
- **First a fit trial in Bambu PLA Basic:** the calibration plate and ten plates, about 22 h of printing, 513 g, on
  Textured PEI without glue, plain tree supports. Print the inside parts first (P1a, P1b, P2, P7: about 6 h) and fit the
  boards and speakers to them before the rest.
- **Then black Bambu ABS:** the calibration plate and the adhesion test, then the ten plates: about 30 h of printing, 555 g
  of black ABS and 38 g of Bambu Support for ABS. Glue on every ABS plate; Textured PEI, except the slab, the cap and the
  grommet, which go on the Engineering plate.
- **Support for ABS** feeds the auxiliary nozzle from its external spool. It prints as a thin interface under the faces
  that need support; the base plate and the slab take all their support in it.
- **Common settings:** "0.20mm Standard" (2 walls, 5 top and 3 bottom layers, 15 % grid); the cap and grommet and the
  slab on "0.12mm High Quality". Tree supports (auto, 30°), X-Y hole compensation 0.1, elephant foot 0.15. The shell has
  4 walls; the speaker boxes, the touch clips and the screen plate print solid.
- **Shrinkage** is 100 % in every project until it is set from the calibration; slice each project again before
  printing.
- **Inserts:** 36 Ruthex per set (32 × M3 × 5.7, 4 × M2.5).

## Where the files are
- **The model:** Fusion only, on Autodesk's cloud. A Fusion archive, a STEP file and the print files go out as a GitHub
  release once the shell is sliced again.
- **The print files** (Bambu Studio projects, `.3mf`) are kept on the Mac in
  `~/Documents/HA_panel_renders/`: `print_files_v94/`, `print_files_v93/` (the grommet) and `print_files_v91/`. The scripts are in
  [`print-files/v91/`](print-files/v91/) and [`print-files/v94/`](print-files/v94/).
- **The assembly steps:** [`assembly-page/`](assembly-page/), and shorter, in 3D, [`assembly-3d/`](assembly-3d/).
- **The boards' assembly, the wiring and first power:** [`../hardware/guide/`](../hardware/guide/).

## Folders and files
| Path | What |
|---|---|
| [`print-files/`](print-files/) | the scripts that export the printed parts from the Fusion model, set them on the bed and make the Bambu Studio projects |
| `HA Panel Final.step` | **the first panel's enclosure (v1),** exported from Shapr3D and in the repo since 2026-08-24: the housing of the panel that is built and in use. `main`'s README links to it |

The build scripts of rev E and rev F, the model and print audits and the change passes are no longer in the tree; the
history keeps them ([`enclosure/fusion/` at commit 45a38e4](https://github.com/neocleous/ha-panel/tree/45a38e49d72cf125aab3f4aa91dd065b3bc4f7ee/enclosure/fusion)).

The scripts that took the model from version 67 to version 91 left the tree on 2026-12-30. They change the model in Fusion
and cannot build it from nothing. The history keeps them ([`enclosure/` at commit bf751c3](https://github.com/neocleous/ha-panel/tree/bf751c341d8a3b966deac0f91b71c4b26531d1e4/enclosure)).
