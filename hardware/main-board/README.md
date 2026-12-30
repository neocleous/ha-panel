# Main board, rev 3.3

The panel's power and audio board. It sits behind the display on a printed carrier.

- It takes 20 V from the USB-C inlet board (Adafruit 5807, a HUSB238 PD sink) and protects it.
- It makes 5 V for the Raspberry Pi 5 and the radar, and 3.3 V for the sensors.
- It drives the two speakers with a TAS5756M amplifier.
- It carries the sockets for the touch board, the radar and the two sensor leads, and the wire pads for the Pi's signals.

**State (2026-11-21):** rev 3.3, fab files issued on 2026-11-21 after the pre-order review. From rev 3.2: PS1's row of
13 pins moved 3.0 toward +v to match Mean Well's side view (its body and box did not move; see the test fit of PS1
below); the touch socket J6 takes +3V3 ahead of F4; the via in one of U100's paste
windows is taken out; every silk line is 0.15 wide. The board has not been built or tested yet.

**Checks (KiCad 9.0.9, 2026-11-21):** schematic 0 errors, 0 warnings (`erc-report.txt`); board 0 errors, 0 open
connections, 0 differences to the schematic, 3 warnings: the footprints of J6, J2 and C6 differ from KiCad's library
copies, on purpose (`drc-report.txt`; C6's + mark is 0.1 smaller to clear L1's outline with the wider silk).

**PS1, a test fit before anything is soldered:** push the module into its 13 holes on the bare board, pin 1 at "+Vo", and
look straight down. Its body must lie inside its printed rectangle, clear of the outlines of C5, C6 and L1. If it does
not, stop: rev 3.2 had the pin row 3.0 lower (commit `5db1985`).

## Files
| File | What |
|---|---|
| `main-board.kicad_pro`, `main-board.kicad_pcb`, five `.kicad_sch` | the design, KiCad 9.0.9. Project libraries: `lib/ha_panel.kicad_sym`, `lib/ha_panel.pretty` |
| `main-board-schematic.pdf` | the schematic, 5 pages |
| `main-board-rev3.3-assembly.pdf` | **the assembly drawing**, A3, 4 pages: all 120 part names; all values; the placing list with the maker's part numbers; the test pads, connectors and the back face. Previews of pages 1 and 2: `main-board-rev3.3-assembly-names.png`, `-values.png` |
| [`fab/`](fab/) | **what goes to JLC:** `main-board-rev3.3-jlc-2026-11-21.zip`, the same files unzipped in `gerbers/`, the hole list, the check of the set, and the order sheet; `superseded/` at commit `bf751c3` holds the rev 3.2 set, which must not be ordered |
| [`NOTES.md`](NOTES.md) | every value of the circuit with its source; the test pads; the layout |
| [`gpio-leads.md`](gpio-leads.md) | the 13 Pi signal wires: pad, Pi pin, housing, colour |
| `main-board-rev3.2.step`, `main-board-rev3.1-plug-envelopes.step`, [`MAIN_env.md`](MAIN_env.md) | for the enclosure model: the populated board, the plug envelopes, the outline, holes and heights. The STEP file is rev 3.2's: on rev 3.3 only PS1's 13 pin holes sit 3.0 further toward +v, and its pin ends behind the board are in `MAIN_env.md` §5. It was not exported again because this session had no KiCad 3D-model library |
| `main-board-copper-F-B.png` | both outer copper layers (rev 3.3) |
| `main-board-3d-door-side.png`, `main-board-3d-back.png` | renders of the populated board, rev 3.2: on rev 3.3 PS1's pins and its two legends sit 3.0 higher, and the back reads `REV 3.3 2026-11-21` |
| `erc-report.txt`, `drc-report.txt` | KiCad's schematic and board checks |
| [`tools/`](tools/) | scripts that export and check the fab set and the stencil, and draw the assembly drawing |

## How to order
- **Upload** `fab/main-board-rev3.3-jlc-2026-11-21.zip` to JLC as a bare board: no assembly, so no BOM or placement
  file. sha256 `26ff743470ad6834af4412218b2413478ce8ec22a962c775d0f4b1875617acdd`. It replaces the rev 3.2 zip.
- **Options in short:** 4 layers, 87.0 × 57.9 mm, FR-4, 1.6 mm, black with white silkscreen, ENIG, 1 oz outer and
  0.5 oz inner copper, stack-up JLC04161H-7628, vias plugged, outline tolerance ±0.2, "Remove Mark", 5 pieces (1 needed).
  Every option with its reason, and what JLC's review may ask: [`fab/ORDER-SHEET.md`](fab/ORDER-SHEET.md).
- **Paste stencil:** a separate line, 100 × 100 mm, for this board alone: [`../stencil/`](../stencil/).

## Parts
- Every part with its DigiKey line: [`../notes/bom-2026-11-17.md`](../notes/bom-2026-11-17.md), section "Main board
  rev 3.2" (rev 3.3 changed no part). The DigiKey quick-add list is [`../notes/digikey-bom.csv`](../notes/digikey-bom.csv).
- **One 0805 part reads 4.7 µF:** TDK C2012X7R1H475K125AC (50 V). It goes to all five places: C12, C101, C102, C122
  and C123.
- **Not from DigiKey:** LK1, a short piece of 1.0 mm tinned copper wire.

## The board in numbers
- **87.0 × 57.9 × 1.6 mm, 4 layers,** with a relief 1.5 deep in the side edge toward the left speaker (floor over
  v +1.5 … +13.0, inner corners r 1.0). Four 3.2 holes for M3 × 8 screws.
- **Layers:** door side parts and signals · layer 2 ground · layer 3 +5 V, +20 V and the amplifier's supply · back
  signals and ground. Stack-up JLC04161H-7628: copper 0.035 / 0.0152 / 0.0152 / 0.035, prepreg 0.2104, core 1.065.
- **120 names:** 72 surface-mount parts fitted and 9 not fitted, 13 through-hole parts, 3 blocks of wire pads
  (J3, J4, J7), 19 test pads, 4 holes. **Every part is on the door side; nothing is fitted on the back.**
- **Sizes:** nothing smaller than 0603; the finest pitches are U100 (0.5) and U1 (0.65). Connectors are through-hole.
- **Vias:** 243 — 87 of 0.2/0.45, 131 of 0.3/0.6, 25 of 0.4/0.8. Tracks 0.15 and wider. Copper to the edge 0.30;
  the pours 0.50 at the relief.
- **Frame used in every document:** seen from the door, u to the right (toward the left speaker), v up, origin in the
  middle of the board. "From the left edge" is u + 43.5; "from the bottom edge" is v + 28.95.

## Sheets
1. Root — index.
2. **20 V inlet and protection** — J1 (from the USB-C inlet board) → F1 5 A → TPS16630 (under-voltage 17.05 V,
   over-voltage 24.06 V, current limit 3.28 A, soft start 19.6 ms) → +20 V with D1 SMBJ22A.
3. **5 V supply and outputs** — 120 µF – L1 15 µH – 120 µF → NID100-5 (enabled by the protection chip's power-good) →
   22 µF + D2 SMBJ6.0A-E → Pi branch (F2 10 A → wire link LK1 → USB-C socket J2, 10 kΩ on each CC pin) and radar
   branch (F3 1 A). Trim network R8/R9 not fitted.
4. **3.3 V, Pi link, sensors, radar, echo tap** — TPS70933 (enabled by the Pi's 3.3 V) → sensor branch through F4
   (BME680 and VEML6030), the touch socket J6 straight from the regulator (since 2026-11-21) and the amplifier's logic
   rail; 13 wire pads for the Pi's signals (J3, J4); radar (J5) and touch (J6) sockets; one
   4-pin header each for the BME680 (J10) and the VEML6030 (J11); echo tap J7 with six links not fitted.
5. **Amplifier** — TAS5756M stereo, I²C address 0x4C, mute on GPIO22, 10 µH + 0.68 µF output filters, speaker sockets
   J8 (left) and J9 (right).

Every value's source: [`NOTES.md`](NOTES.md) §1 to §4.

## Default fit
| Option | Default | Alternative |
|---|---|---|
| Echo reference | **from USB:** R20–R25 not fitted, J7 empty | from I²S: fit R20–R23 (and R24/R25), other firmware |
| 5 V trim | R8, R9 not fitted (5.0 V) | R8 raises the output; value found on the bench at TP13 |
| Amplifier logic rail | R26 fitted (from the board's 3.3 V) | R27 instead of R26 (from the Pi's 3.3 V) |
| I²S series resistors | R14–R16 0 Ω | 22–47 Ω if the edges ring |
| 5 V module enable | R7 0 Ω (from power-good) | R7 open: the module runs whenever 20 V is there |
| Pi branch | LK1 fitted | LK1 open with a 10 A meter in its place (bench) |

## How to assemble
One pass on the hotplate for every surface-mount part, then the through-hole parts by iron. **Work from
`main-board-rev3.3-assembly.pdf`:** page 1 names, page 2 values, page 3 the placing list, page 4 the back.

**Before you start**
- **Paste:** Sn63/Pb37 no-clean (Chip Quik SMD291AXT4). Check its date.
- **Stencil:** the main board's own stencil, 100 × 100, 0.12 thick.
- **Four parts are moisture-sensitive.** Once its bag is open, each must be soldered within its floor life at 30 °C /
  60 % humidity or less; open the bags on the day. A part whose bag has been open longer is baked per J-STD-033 first.
  - U100 TAS5756M: level 3, 168 hours (TI's package information in the datasheet);
  - U1 TPS16630PWPT: level 2, 1 year (TI);
  - F4 Bel 0ZCJ0020FF2E: level 2a, 4 weeks (Bel, September 2025);
  - F5 Littelfuse 2920L260/33DR: level 2a, 4 weeks (Littelfuse, 2025-02-13).
- **Bare board, meter on ohms:** TP2 (20 V), pad 2 of F5 (amplifier supply), TP9 (5 V) and TP16 (3.3 V) each read open
  to TP7 (ground).

**Order**
1. **Paste** the door side through the stencil.
2. **Place the 72 surface-mount parts,** one line of the placing list at a time.
   - Leave nine places empty: R8, R9, R20 to R25, R27. Their pads get paste like the others.
   - D1 and D2: the band is the cathode and goes to pad 1 (red dot on the drawing).
   - U1, U2, U100: pin 1 at the red dot.
   - F1, F2 and F3 share one body: 5 A, 10 A and 1 A. Read the marking.
3. **Hotplate,** door side up. The back is bare, so the board lies flat. Profile below.
4. **Inspect** U100 and U1 under magnification for bridges and lifted pins, then every other joint.
5. **By iron: 13 through-hole parts,** fitted from the door side and soldered on the back, low to high:
   LK1 (tinned copper wire, 1.0 across) · J2 · J1, J8, J9, J5, J6 · J10, J11 · C7 · C5, C6 · PS1.
   - C5, C6, C7: the + lead in pad 1 (red dot). The stripe on the can marks the − lead.
   - PS1: pin 1 at the end the board marks "+Vo".
   - J2: its pin ends reach only 0.5 behind the board. Solder all 16 contacts and the 4 shell stakes.
   - **Cut the leads of C5, C6, C7 and LK1 to 1.5 or less behind the board.** In the unit the ReSpeaker and the
     display's power lead lie behind the board, and pin ends may stand out 4.0 at most there ([`MAIN_env.md`](MAIN_env.md) §5).
6. **The 13 Pi signal wires** (J3, J4): cut the terminal off the board end, push the wire in **from the back** and
   solder it **on the door side**. Pad by pad: [`gpio-leads.md`](gpio-leads.md). The back prints "PI 1-15" and "PI 35-40".
7. **J7 stays empty.**

**Hotplate profile**
- Follow the paste maker's profile. Chip Quik's chart for SMD291AX (datasheet rev 1.1) runs 25 → 100 → 150 °C, crosses
  the 183 °C melting point and tops at 235 °C, about 240 s in all.
- U100 is rated for 260 °C peak (TI), above that profile.
- U100's thermal pad: the stencil's 2 × 4 windows put 20.16 mm² of paste on it, 72.8 % of the package's nominal
  exposed pad and 61.9 % of the board's 3.70 × 8.80 opening; TI asks for 70 to 80 % (SLAS988B 11.1.3.2). Of the 39
  holes under the pad, 3 lie inside the opening and can take some solder; the other 36 are under soldermask.
- The flux is no-clean: nothing is washed.

**In the unit** (the panel's assembly instructions hold the steps): the display's power lead is plugged onto the
display before the board is screwed on. Plugging order on the board: **20 V first, on the middle 2-way socket (J1)**, then
the speakers, touch and radar, the BME680 and the VEML6030, the Pi's power last.

**The three 2-way plugs are alike. 20 V on a speaker socket would feed the board backwards through the amplifier, past F1
and U1** (read from the schematic, not tested). So: charger unplugged before any plug is moved; the 20 V plug comes off
last and goes on first.

## Test pads
19 bare round pads, 1.5 across, **on the door side**. No paste, no part. Distances in mm to the pad's centre, from the
board's left edge and from its bottom edge (the edge with the sockets), seen from the door. Map: page 4 of the drawing.

| Pad | Name | Net | From the left edge | From the bottom edge | What it is | Beside it |
|---|---|---|---|---|---|---|
| TP1 | VIN | VIN_EF | 22.5 | 10.3 | 20 V after the fuse F1, before the protection chip | left of R17; below D1 |
| TP2 | 20V | +20V | 31.1 | 19.6 | 20 V after the protection chip | above R5; left of R6 |
| TP3 | IMON | EF_IMON | 40.3 | 12.7 | current monitor, 0.279 V per A on the 20 V bus | right of R3; below J11 |
| TP4 | FLT | EF_FLT_N | 37.7 | 20.3 | protection chip fault (low = fault) | right of R6; above R4 |
| TP5 | PG | EF_PGOOD | 34.5 | 21.5 | power good (enables the 5 V module) | above R6; below PS1 |
| TP6 | SHDN | EF_SHDN | 40.8 | 20.4 | shutdown pin | above J11; below PS1 |
| TP7 | GND | GND | 42.3 | 9.2 | ground | right of C3; above J1 |
| TP8 | NID_IN | NID_VIN | 15.5 | 49.8 | 5 V module input, after the coil L1 | above C6; left of R21 |
| TP9 | 5V | +5V | 47.6 | 41.2 | 5 V module output | left of C7; right of C5 |
| TP10 | 5V_F | 5V_PI_F | 50.2 | 14.5 | 5 V after the Pi fuse F2 | right of J11; below LK1 |
| TP11 | EXT5V | VBUS_PI | 51.1 | 11.6 | 5 V at the Pi's USB-C socket | left of J6; above R16 |
| TP12 | RADAR | 5V_RADAR | 9.3 | 10.4 | radar 5 V, after its fuse F3 | below C10; left of J10 |
| TP13 | TRIM | NID_TRIM | 4.6 | 26.1 | 5 V module trim pin | left of PS1; below R7 |
| TP14 | RC | NID_RC | 4.6 | 32.5 | 5 V module on/off pin | left of PS1; above R7 |
| TP15 | GND | GND | 48.3 | 11.4 | ground | above R18; above R16 |
| TP16 | 3V3 | +3V3 | 27.2 | 21.2 | 3.3 V | right of C12; above D1 |
| TP17 | GND | GND | 21.4 | 14.6 | ground | left of D1; below U2 |
| TP19 | FAULT | AMP_FAULT_N | 67.5 | 52.5 | amplifier fault (low = fault) | above R26; above C119 |
| TP20 | GND | GND | 67.8 | 55.4 | ground | above R26; left of C118 |

- **There is no TP18.** The amplifier's supply is probed at **pad 2 of the fuse F5**, the pad nearer the right-hand
  edge (54.9 from the left edge, 53.3 from the bottom).
- **LK1** is the place for a meter in series with the Pi's 5 V (bench only).
- Seven test pads each have a via in them (TP2, TP7, TP9, TP15, TP17, TP19, TP20). No paste goes there, so they were
  left as they are. The via that lay inside one of the paste windows of U100's centre pad was taken out on 2026-11-21:
  its solder would have drained into the hole; the pad keeps its 39 thermal holes.

## Bring-up
On the bench, with the board out of the enclosure. A meter is enough. Ground: TP7, TP15, TP17 or TP20.

**Stage 1: 20 V only.** The USB-C inlet board and its charger on J1; no Pi, no leads, no sensors.
The inlet board ships set to 5 V and 1 A: cut its 5V and 1A jumpers and leave the others open, or U1 stays off (5V) or the
charger is asked for too little current (1A). Use the 5 A cable. Check 19 to 21 V at the inlet board before it meets J1.

| Probe | Expect | Why |
|---|---|---|
| TP1, TP2, TP8, pad 2 of F5 | about 20 V, all equal | the protection chip is on above 17.05 V and off above 24.06 V (`NOTES.md` §1) |
| TP3 | 0.279 V per A of bus current: record it | `NOTES.md` §1 |
| TP6 | about 2.7 V | the pin's own open-circuit voltage (SLVSET9G 6.5) |
| TP9; TP10, TP11, TP12 | 4.90 to 5.10 V, all about equal | NID100-5, ± 2 % |
| TP13 | record it | 5 V trim (`NOTES.md` §2) |
| TP16, TP19, TP4 | about 0 V | the 3.3 V regulator waits for the Pi's 3.3 V on wire A1; both fault lines are pulled up to rails that are still off |

**Stage 2: Pi on.**
- Connect J2 to the Pi's USB-C; the three housings of the Pi signal wires (1 × 3 on pins 1-3-5, 2 × 5 on pins 7 to 16,
  2 × 3 on pins 35 to 40); the display's power lead on pins 2-4-6.
- Expect:

| Probe | Expect | Why |
|---|---|---|
| TP16 | 3.21 to 3.34 V | TPS70933-Q1: ± 1 % at 1 mA, plus up to 50 mV load and 10 mV line regulation (SLVSCE6D) |
| TP4, TP19 | about 3.3 V | no fault at the protection chip, none at the amplifier |
| `vcgencmd get_throttled` | `0x0` | the Pi's own under-voltage detector never tripped |
| TP11 and `vcgencmd pmic_read_adc EXT5V_V`, with the Pi under full load (all cores busy, display on) | 4.87 V or more | the upper tolerance of the Pi's under-voltage detector (4.63 V ± 5 %). If lower, R8 is found on the bench at TP13 (`NOTES.md` §2) before the panel goes into use |

**Stage 3: configuration and buses.** Apply [`../notes/pi-config.md`](../notes/pi-config.md), then plug the BME680
(J10), the VEML6030 (J11), the touch lead (J6) and the radar (J5).
- On 2026-11-21 the software on `main` did not yet carry all that `pi-config.md` plans. Still to come in the software
  step: the amplifier overlay `rpi-digiampplus,auto_mute_amp`, `dtparam=uart0=on`, `usb_max_current_enable=1`, the
  EEPROM's `PSU_MAX_CURRENT=5000`, and a driver for the LD2410C on `/dev/ttyAMA0`.
- **Start with everything plugged in:** switch the 20 V off and on with the Pi, the display, the radar and the sensors
  connected. TP9 must rise to 4.90–5.10 V once, without the module restarting, and the Pi must boot. Mean Well allows
  100 µF on the module's output; the board carries about 35 µF (`NOTES.md` §2), and the Pi's, the display's and the
  radar's own input capacitance is not published.
- `sudo i2cdetect -y 1`: **1b** (touch), **48** (VEML6030), **UU** at 4c (TAS5756M, held by its driver), and the
  BME680 at **76 or 77** (set by the sensor board's own strap).
- Radar: record TP12 with the LD2410C running and the Pi under full load. The LD2410C manual gives 5 to 12 V; the
  rail can sit just under 5 V (4.90 V at the module's lowest, less the drop to TP12). Expect no invalid frame at
  256000 8N1 on `/dev/ttyAMA0` at the lowest TP12 seen.
- Then the audio and voice tests on the bench.

## Earlier revisions
- **Rev 3.2 (fab issue of 2026-11-16):** its set is in `fab/superseded/` at commit `bf751c3` and must not be ordered: PS1's pin row did not
  match Mean Well's side view. Rev 3.3 also moved J6's supply ahead of F4, took out the via in U100's paste window and
  widened the silk; the paste did not change.
- **Rev 3.2 of 2026-11-14:** rev 3.1 with the relief in the side edge. The fab issue of 2026-11-16 changed copper and
  texts only: 39 vias moved out of pasted pads and 1 taken out, so that no hole can take a pad's solder on the hotplate;
  the pours kept 0.50 back from the relief (0.30 everywhere else); the stack-up JLC04161H-7628 written into the board
  file; the revision text on the back reads `REV 3.2 2026-11-16`. Outline, holes, heights and parts did not change.
- **Rev 3.1 (2026-11-11):** rev 3 with the top right hole moved, two headers moved, wider supply copper and ground
  pours on both outer layers.
- **Rev 3 (2026-11-11):** the board laid out again for its site behind the display, every part on the door side.
- **Rev 2.1 (2026-11-08):** the board for the earlier site, 90 × 55, with its own fab set of 2026-11-08, which is **not**
  for this board.

They are no longer in this folder. The history keeps each one with its reports and checks:
[`hardware/main-board/` before the clean-up (commit 45a38e4)](https://github.com/neocleous/ha-panel/tree/45a38e49d72cf125aab3f4aa91dd065b3bc4f7ee/hardware/main-board).
