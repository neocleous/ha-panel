// Every word and every movement of the guide. Parts are named as in boards.json, which comes from the ordered KiCad boards.
const EL = ["Electronics page", "https://claude.ai/artifact/8RJGBsVPPSDXNigAoCBctf"], BUILD = ["Into the enclosure: HA panel 3D assembly", "https://claude.ai/artifact/V3xKh3buZ1q9cuuH6EpY8e"];
const POLAR = {main: ["U100", "U1", "D1", "D2", "C5", "C6", "C7", "PS1", "J1", "J8", "J9", "J5", "J6", "J10", "J11"], touch: ["U1"], mic: ["D1", "D2", "D3"]};
const HEAT = ["150 °C: hold 90 s once the plate is there.", "230 °C: the paste turns from grey to shiny.", "Switch off 30 s after the last pad turns shiny. Let it cool where it lies."];
const RAILS = [["ground", "TP7"], ["20 V in", "TP1"], ["20 V", "TP2"], ["5 V", "TP9"], ["3.3 V", "TP16"], ["amplifier fuse", "F5.2"]];

/* A step: b board, t title, do, warn, tip, link, table;
   rows   [value, refs]: placed one row at a time; empty: true marks places that stay empty
   put    refs that this step places all at once; try  refs only tried in place, taken off again
   paste  "stencil" moves the stencil down and leaves paste; heat  the paste becomes solder
   marks  [text, ref or test pad]; ring  extra refs whose pin 1 gets its red ring; plain  a strip with its plain face up; kapton  the tape goes on */
const STEPS = [
 {b: "main", t: "Try the power module", do: ["Meter on beep. The end of the pin row whose four end pins beep together is pin 1.", "Push it into its 13 holes, pin 1 at “+Vo”. Don't solder.", "Hold it upright and look straight down: inside its printed rectangle, clear of C5, C6 and L1."],
  warn: "Not clear? Stop.", try: ["PS1"], ring: ["PS1"], marks: [["C5", "C5"], ["C6", "C6"], ["L1", "L1"]]},
 {b: "main", t: "Check the bare board", do: ["Meter on ohms, black on ground. Red on each of the others: each reads open."], warn: "Not open? Stop: the board is faulty.", marks: RAILS.filter(r => r[1] !== "TP1")},
 {b: "main", t: "Paste", do: ["Stencil onto the pads, taped along one edge.", "One firm pass, then lift it straight up.", "Paste on every surface-mount pad, empty places too. None on test pads or holes."],
  tip: "Smeared, or thin under the amplifier: wipe with IPA, let it dry, paste again.", paste: "stencil"},
 {b: "main", t: "Chips", do: ["Dot at the red ring. U2 fits one way: three legs, three pads.", "Set each down square; nudge, don't drag."], rows: [["amplifier", "U100"], ["protection chip", "U1"], ["3.3 V regulator", "U2"]]},
 {b: "main", t: "Diodes", do: ["Band at the red ring. They look alike: straight from the tape."], rows: [["20 V surge", "D1"], ["5 V surge", "D2"]]},
 {b: "main", t: "Small resistors, 0603", do: ["Straight from the tape. Close it before the next."],
  rows: [["412 kΩ", "R1"], ["9.09 kΩ", "R2"], ["22.1 kΩ", "R3"], ["5.49 kΩ", "R4"], ["10 kΩ", "R5 R10 R11"], ["100 kΩ", "R6 R13 R17 R18 R100 R102 R103 R104 R105"], ["150 kΩ", "R101"], ["4.7 kΩ", "R19"], ["0 Ω", "R7 R14 R15 R16 R26"], ["stay empty", "R20 R21 R22 R23 R24 R25 R27", true]]},
 {b: "main", t: "Small capacitors, 0603", do: ["No marking on them: straight from the tape, close it before the next."],
  rows: [["100 nF", "C2 C4 C9 C100 C121"], ["47 nF", "C3"], ["0.22 µF", "C104 C108 C111 C115"], ["1 µF, 50 V", "C103"], ["1 µF, 25 V", "C105 C112 C118 C119 C120"], ["2.2 µF", "C106 C107 C113 C114"]]},
 {b: "main", t: "0805 parts", do: [], rows: [["2.2 Ω", "R12"], ["1 µF", "C1 C10"], ["0.68 µF", "C109 C110 C116 C117"], ["4.7 µF", "C12 C101 C102 C122 C123"], ["stay empty", "R8 R9", true]]},
 {b: "main", t: "1206 capacitors and fuses", do: ["F1, F2 and F3 look alike: straight from the tape."],
  rows: [["10 µF", "C8 C11"], ["0.2 A resettable", "F4"], ["2.6 A resettable", "F5"], ["5 A fuse", "F1"], ["10 A fuse", "F2"], ["1 A fuse", "F3"]]},
 {b: "main", t: "Coils", do: [], rows: [["10 µH", "L100 L101 L102 L103"], ["15 µH", "L1"]]},
 {b: "main", t: "Check before heating", do: ["Every pasted place has its part; nine stay empty.", "Parts square on their pads, dots and bands at the red rings.", "Read the marking on the three fuses."],
  ring: ["U100", "U1", "D1", "D2"], marks: [["5 A", "F1"], ["10 A", "F2"], ["1 A", "F3"]], empty: "R8 R9 R20 R21 R22 R23 R24 R25 R27"},
 {b: "main", t: "Reflow", do: ["On the hotplate, parts up.", HEAT[0], "230 °C: the paste turns from grey to shiny, last under the large parts.", HEAT[2]], warn: "One pass only.", heat: true},
 {b: "main", t: "Inspect", do: ["Magnifier: no bridge and no lifted pin on U100 and U1. Then every other joint.", "Bridge: flux, then a clean iron tip along the pins, or wick. Leave the flux residue."], marks: [["U100", "U100"], ["U1", "U1"]]},
 {b: "main", t: "Check the supplies", do: ["Meter on ohms, black on ground, red on each of the others.", "20 V in settles at a few hundred kΩ. The rest read open or climb."], warn: "A steady few ohms is a short.", marks: RAILS},
 {b: "main", t: "Wire link", do: ["1.0 mm tinned copper wire. In from the parts side, soldered on the back, like every part from here.", "Solder one end, check it lies flat, then the other.", "J7 stays empty."], put: ["LK1"], marks: [["J7", "J7"]]},
 {b: "main", t: "Pi power socket", do: ["Flat on the board. All 16 contacts and the 4 shell stakes.", "Fine tip, fill each hole: the pins barely come through."], put: ["J2"]},
 {b: "main", t: "Plug sockets", do: ["Socket edge toward you. 2-way: slotted wall away from you. 4-way: slotted wall to the left.", "Solder one pin, check it sits flat, then the rest.", "Mark the board beside each red ring as in the table."],
  warn: "Turned round, a socket reverses its plug. Check all five before soldering.", rows: [["20 V", "J1", , "red dot"], ["left speaker", "J8"], ["right speaker", "J9"], ["radar", "J5", , "RA"], ["touch", "J6", , "T"]]},
 {b: "main", t: "Sensor headers", do: ["Short pins through the board.", "Mark the board beside each red ring as in the table."], rows: [["BME680", "J10", , "B"], ["light sensor", "J11", , "LX"]]},
 {b: "main", t: "Round capacitors", do: ["Long (+) lead in the hole at the red ring, stripe on the other side. Can seated on the board."], rows: [["22 µF", "C7"], ["120 µF", "C5 C6"]]},
 {b: "main", t: "Power module", do: ["Pin 1 at the red ring and “+Vo”, upright and seated.", "Solder the two end pins, check it is upright, then the rest."], put: ["PS1"]},
 {b: "main", t: "Trim, check again", do: ["Cut the leads of C5, C6, C7 and the wire link flush.", "Ohms again, black on ground, red on each of the others."], warn: "A steady few ohms or less: find the short before power.", view: [0, -.05, 1], marks: RAILS},

 {b: "touch", t: "Check the bare board", do: ["Ohms between VCC and GND: open."], marks: [["VCC", "J1.1"], ["GND", "J1.2"]]},
 {b: "touch", t: "Paste", do: ["Touch pads down. Second stencil, its strip openings taped over.", "One pass, then lift it straight up."], tip: "Openings off the pads: turn the stencil over. The four lead pads get no paste.", paste: "stencil"},
 {b: "touch", t: "Parts", do: ["Chip: dot at the red ring."], rows: [["touch chip", "U1"], ["4.7 kΩ", "R1 R2 R3 R4"], ["100 nF", "C1"], ["10 µF", "C2"]]},
 {b: "touch", t: "Reflow", do: ["On clean aluminium foil on the hotplate, parts up.", ...HEAT], heat: true},
 {b: "touch", t: "Check", do: ["Magnifier: no bridge on the chip's pins.", "Ohms between VCC and GND: climbs above 1 kΩ."], marks: [["VCC", "J1.1"], ["GND", "J1.2"], ["U1", "U1"]]},

 {b: "mic", t: "Check the bare strips", do: ["Do every step for both strips.", "Hold it to the light: light comes through the sound hole.", "Ohms between pads 1 and 2: open."], marks: [["1", "J1.1"], ["2", "J1.2"], ["sound hole", "MK1"]]},
 {b: "mic", t: "Tape and jig", do: ["Kapton over the sound hole on the plain face.", "Face down in a pocket its size, or ringed by spare strips each on a layer of Kapton. Its back level with them."], warn: "Keep flux, paste, water, alcohol and compressed air out of the hole.", plain: true, kapton: true},
 {b: "mic", t: "Paste", do: ["Second stencil, its touch-board openings taped over.", "One pass, then lift it straight up."], warn: "Paste in the sound hole or inside its ring pad: wipe clean, paste again.", paste: "stencil"},
 {b: "mic", t: "Parts", do: ["Diodes: dot or notch at the red ring, the closed end of the printed bracket. The logic chip fits one way: three legs, three pads.", "Microphone last: lid up, port over the hole. Hold it by the lid only."],
  rows: [["logic chip", "U1"], ["protection diodes", "D1 D2 D3"], ["100 Ω", "R1"], ["100 kΩ", "R2"], ["33 Ω", "R4"], ["0 Ω", "R5"], ["10 µF", "C1"], ["100 nF", "C2 C3"], ["microphone", "MK1"]]},
 {b: "mic", t: "Reflow", do: ["Out of the jig, straight on the hotplate, parts up.", ...HEAT], warn: "One pass: the microphone takes only two more heatings.", heat: true},
 {b: "mic", t: "Check", do: ["Peel off the Kapton once it is cool. Don't wash the strip.", "Diode test: red on pad 2, black on 1, 3 and 5 in turn, then swapped. Each conducts one way only; pad 1 climbs to open.", "Ohms between pads 1 and 2: climbs above 1 kΩ."],
  link: [EL, BUILD], tip: "Next: the leads and first power, on the Electronics page.", marks: [["1", "J1.1"], ["2", "J1.2"], ["3", "J1.3"], ["5", "J1.5"], ["R5 fitted", "R5"]]},
];
const BOARD = {main: "Main board", touch: "Touch board", mic: "Microphone strips"};
const NAMES = {main: {U100: "Amplifier", U1: "Protection chip", U2: "3.3 V regulator", PS1: "5 V power module", LK1: "Wire link", J1: "20 V socket", J2: "Pi power socket", J5: "Radar socket", J6: "Touch socket", J8: "Left speaker socket", J9: "Right speaker socket", J10: "BME680 header", J11: "Light sensor header"},
 touch: {U1: "Touch chip"}, mic: {U1: "Logic chip", MK1: "Microphone"}};
