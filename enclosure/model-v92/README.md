# Model version 92 to 93: the grommet's slit closed (2026-12-31)

One printed part. World mm: x + = viewer's left, y + toward the screen, z up from the base plate's underside.

The 1.8 high slit above the grommet's sleeve had no function: what limits the cable's plug is the height of the frame's
opening (12.8), not the slit. A strip 0.8 thick now closes it, just behind the port's face: x ±12.6, y −84.5 to −83.7,
z 28.0 to 30.4. The sleeve stays where it is, because the grommet lifts about 2 to hook over the door's edge.

| Body | Before, mm³ | After, mm³ |
|---|---|---|
| `GROMMET_usbc_F` | 863.410 | 903.602 |

The body as it was is kept, hidden, as `GROMMET_usbc_F_v92`. The other 16 printed bodies are unchanged.

**Checks:** one lump, nothing removed, no tiny faces. The door is the nearest body at 0.300, as before. The way in (lifted 2.0
to 2.4, moved out 0 to 0.6) meets nothing. The strip prints as a full wall, two lines wide and about 2 high, in both slices.
Not checked: the door cloth's thickness against the strip, on a real part.

**Print files:** `~/Documents/HA_panel_renders/print_files_v93/`, plate P4b only: `1_PLA_trial` (26 min, 1.8 g) and
`3_ABS_black_set` (76 min, 8.4 g of ABS and 0.5 g of Support for ABS). They replace the grommet's files in `print_files_v91/`.

`c10_slit.py` builds, places and checks the strip; it runs in Fusion's Python.
