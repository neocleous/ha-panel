# Model version 93 to 94: a clip for every lead (2026-12-31)

No tape, cable ties or hot-melt on the leads, so that every one comes out again. World mm: x + = viewer's left, y + toward the
screen, z up from the base plate's underside.

| Body | Before, mm³ | After, mm³ | What came |
|---|---|---|---|
| `SPKBOX_L`, `SPKBOX_R` | 27 033.2, 27 070.0 | 27 108.3, 27 127.3 | a clip on the roof for the speaker's lead |
| `RADAR_HOLDER` | 1 120.9 | 1 386.4 | two clips: the touch lead on top, the radar's lead on the arm |
| `CRADLE_5807` | 1 771.2 | 2 047.0 | a clip beside the inlet board for the 20 V lead |
| `HOUSING_F_cap` | 10 129.7 | 10 689.8 | a peg under it for the two microphone coils |
| `FLOOR_PLATE` | 31 507.0 | 31 944.4 | a wall behind the left box that holds the USB cable's roll |
| `CABLE_CLIP` | new | 181.0 | loose part, pushed over the two strands of the Pi power cable's loop |

The bodies as they were are kept, hidden, as `…_v93`. The shell did not need a change.

**The clips** are rigid: a wall with a lip, a floor, a low wall. One wire at a time goes in through a gap of 2.1 to 2.6; the bundle
stays. **The peg** ends 41 to 43 behind the origin, so the cap goes up through the shell's top opening turned about 12°, with 2 to spare.

**Not in a clip:** the BME680's, the light sensor's, the Pi header's and the display power leads. They are short or hang between
two plugs. The holes where the speaker leads leave the boxes need an air seal: poster putty, which comes out again.

**Checks:** every body one lump, no tiny faces; every movement of the 35 assembly steps walked, nothing passes through anything else
([`../assembly-3d/motion.py`](../assembly-3d/motion.py)); all five plates sliced, support under the peg and the holder's clips.
Not checked: how firmly a printed clip holds the wires, on a real part.

`clips.py` holds the shapes; `c20_clips.py` builds, places and saves them in Fusion's Python.
