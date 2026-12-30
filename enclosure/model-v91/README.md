# Model version 91 to 92: fixes from the blind audit (2026-12-30)

Printed parts only. The version is **not for print**: the shell and both speaker boxes must be meshed and sliced again.
World mm: x + = viewer's left, y + toward the screen, z up from the base plate's underside.

## What changed
| Finding | Body | Change | Volume, mm³ |
|---|---|---|---|
| F6 | `HOUSING_F_front` | The driver scallop beside the left middle lip pocket is filled back to 0.85 of skin (it ran out to nothing). A 2.5 key on its line keeps 1.78 to the shell | +1.4 |
| F9 | `HOUSING_F_front` | A rib behind the bar at the top, x ±64.5, y −23.2, z 174.4 to 177.0: 1.76 thick becomes about 2.9. Hidden under the cap; 0.30 to the microphone strips' envelope, 0.62 to their leads | +320.0 |
| F13 | `HOUSING_F_front` | The two sealed voids at x ±71.8 to 75.8 are filled | +0.03 |
| F8 | `SPKBOX_R` | The blind end of the unused Ø6.2 bore and the 0.2 recess in the rear face are filled; the microSD channel stays | +144.9 |
| F8 | `SPKBOX_L` | The same bore beside the USB-A pocket, up to the pocket's own faces, and the recess | +429.7 |
| F14 | the 17 printed bodies | Material ABS (was steel), door visible, selection set `PRINTED PARTS - current, 17 bodies` | 0 |

The bodies as they were are kept, hidden, as `HOUSING_F_front_v91`, `SPKBOX_R_v91`, `SPKBOX_L_v91`.

New guard volumes (preflight / very high): shell 111,590.090 / 111,600.363; right box 27,073.961 / 27,070.003;
left box 27,034.443 / 27,033.218. The other 14 printed bodies are unchanged.

## Checks
- Interference: 102 bodies, 5,151 pairs. The 92 pairs of version 91 are the same within 0.001 mm³. One is new, on purpose:
  the shell with the keep-out `KO_K5_LL`, 0.209 mm³ (the scallop fill, F6).
- Each changed body is one lump with one shell; no new face under 0.3 mm²; nothing added outside the cloth reference;
  nothing removed anywhere; the new level faces lie on the 0.20 grid.

## The shell's four upper lip pockets (D551)
No change to the model. The ABS shell plate (`A06_P3a`) was sliced again on Bambu Studio 02.09.02.62 with the new shell and an
extra blocker cylinder in those four pockets (`b20_lip.py`):

| Variant | Support inside the four pockets, mm³ | Deepest, mm |
|---|---|---|
| as held | 0.93 to 1.40 | 0.45 |
| blocker radius 5.3 | 0.07 to 0.17 | 0.12 |
| blocker radius 5.5 | 0.02 to 0.05 | 0.03 |
| **blocker radius 5.7** | **0** | **0** |
| blocker radius 5.9 to 6.1 | 0, but the support trees move into some speaker-grille holes | 0 |
| 1.0 chamfer at the mouth | 5.5 to 6.6 | 0.88 |
| 1.0 chamfer and blocker radius 5.4 | 3.2 to 4.2 | 0.70 |

Use radius 5.7 (the hole's + 1.55), from 0.3 behind the skin to 1.0 past the mouth, on the calibrated re-slice, and read the
pockets and the grille again there. With it, no hole of the shell holds more than 0.3 mm³ of support. The cost is a ring about
1.5 wide on the pads' inner faces that prints without support. Those faces are hidden and 2.1 clear of the door.

## Scripts
`b10_fix.py` build, put, save, check; `b11_state.py` material, visibility and selection set; `b20_lip.py` the test slices;
`b30_verify.py` the checks. They run in Fusion's Python and load the earlier passes' libraries from the Mac. Work files are in
`~/Documents/HA_panel_renders/blind_audit_v91/`.
