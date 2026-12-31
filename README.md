# HA Panel: design files

This branch, `docs`, holds the design of a Home Assistant touch panel: its custom circuit boards and its 3D-printed
enclosure. The panel's software is on the [`main`](https://github.com/neocleous/ha-panel/tree/main) branch.

## The panel
A free-standing Home Assistant panel. A Raspberry Pi 5 shows a full-screen dashboard on a Waveshare 8-inch DSI
touchscreen (1280 × 800, landscape). Around it:
- two speakers (Dayton Audio DMA45-4), driven by the main board's TAS5756M amplifier;
- two microphones for voice, through a ReSpeaker Lite;
- a presence radar (Hi-Link LD2410C);
- air and light sensors (BME680, VEML6030);
- four touch keys below the screen;
- power from a 20 V USB-C charger.

Home Assistant runs on a separate server; the panel is its display, sensor and voice client.

## State (2026-12-30)
- **The boards:** the main board (rev 3.3), the touch board (rev E), the mic strips (rev 3) and the two paste stencils are
  ordered. None is built or tested yet.
- **The enclosure:** the Fusion model is at version 92. The print files are version 91's; the shell and both speaker boxes
  must be sliced again. Nothing is printed yet.
- **The instructions:** the electronics guide is done ([`hardware/guide/`](hardware/guide/)). The assembly page covers the
  PLA trial ([`enclosure/assembly-page/`](enclosure/assembly-page/)); cloth, final tests and service follow the trial.
- **Next:** the PLA calibration plate, the PLA fit trial, the boards' assembly, the black ABS set, the build and bring-up.
- **The first panel (v1)** is built and in use. `main` installs its software.

## Folder map
```
hardware/              the three boards and the paste stencil
  main-board/          rev 3.3: power, amplifier, sockets
  mic-strip/           rev 3: one microphone per strip, two strips per panel
  touch-board/         rev E: the four touch keys
  stencil/             the paste stencils: the main board; the touch board with the mic strips
  guide/               the electronics guide: assembly, wiring, first power (generated)
  assembly-3d/         the short soldering guide with the parts moving into place in 3D
  notes/               parts lists, DigiKey and JLC notes, Raspberry Pi settings
  rev-c/               the first panel's touch board
enclosure/             the housing
  assembly-page/       the step-by-step assembly page (generated)
  assembly-3d/         the short assembly guide with moving 3D parts
  print-files/         the scripts that make the print files from the Fusion model
  HA Panel Final.step  the first panel's enclosure
```

Start with [`hardware/README.md`](hardware/README.md) for the boards and [`enclosure/README.md`](enclosure/README.md)
for the housing.

## Where things are that are not in this repo
- **The enclosure model:** Autodesk Fusion, document "HA Panel v5 - tapered", version 92.
- **The print files:** Bambu Studio projects on the Mac, in `~/Documents/HA_panel_renders/print_files_v91/`.
- Both go out as a GitHub release once the shell and the speaker boxes are sliced again.

## The software
On [`main`](https://github.com/neocleous/ha-panel/tree/main): the installer, the kiosk set-up and the sensor daemon. The
panel pulls `main` every night.

## History
This branch was cleaned up twice; the history keeps everything.
- 2026-11-19: earlier board revisions, the enclosure's build scripts and audits, and the design's working notes.
  Tree before: [commit 45a38e4](https://github.com/neocleous/ha-panel/tree/45a38e49d72cf125aab3f4aa91dd065b3bc4f7ee).
- 2026-12-30: the scripts of model versions 68 to 91 and the superseded fab sets. Tree before: [commit bf751c3](https://github.com/neocleous/ha-panel/tree/bf751c341d8a3b966deac0f91b71c4b26531d1e4).

## Licence
PolyForm Noncommercial 1.0.0: see [`LICENSE.md`](LICENSE.md).
