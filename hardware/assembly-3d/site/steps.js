// Every word and every movement of the guide. Parts are named as in boards.json, which comes from the ordered KiCad boards.
const EL = ["Electronics page", "https://claude.ai/artifact/8RJGBsVPPSDXNigAoCBctf"], BUILD = ["Into the enclosure: HA panel 3D assembly", "https://claude.ai/artifact/V3xKh3buZ1q9cuuH6EpY8e"];
const POLAR = {main: ["U100", "U1", "D1", "D2", "C5", "C6", "C7", "PS1", "J1", "J8", "J9", "J5", "J6", "J10", "J11"], touch: ["U1"], mic: ["D1", "D2", "D3"]};
const RAILS = [["ground", "TP7"], ["20 V in", "TP1"], ["20 V", "TP2"], ["5 V", "TP9"], ["3.3 V", "TP16"], ["amplifier fuse", "F5.2"]];

const RUN = (s, r = "OL", w = "open") => s.map(x => [x[1], r, w, x[0]]);

/* A step: b board, t title, do (lines that hold for every picture), warn, tip, link;
   its pictures, in this order: pics, rows, then. Next goes from picture to picture.
   rows   [value, refs, empty, pen mark]: one value each; empty: true marks places that stay empty
   A picture (pics, then):
   say    its line of text; v direction it is seen from; f what it closes in on (refs, pads or [x, y]); pad mm round that; far: seen from far away, so that heights don't hide the board
   put    parts that go on; try  parts only tried in place; hover  they stay this high; guides  a line from each pin to its hole
   probe  {k black probe, s [[red probe, reading, note, name], ...], mode}; on several stops the red probe goes from one to the next
   iron   refs whose pins it solders on the back, or [ref, n] for the first n pins of each, or pads
   paste  "set", "wipe", "lift"; plate  "on", "150", "230", "off"; cut  leads that are cut; bridge  a solder bridge that the iron takes away
   light, kapton ("on", "off"), jig   the microphone strip's own
   marks  [text, ref, pad or [x, y, z]]; ring  extra refs whose pin 1 gets its red ring; empty  places that stay empty */
const TOP = [0, -.002, 1], BACK = [0, .42, -1], STENCIL = ["Stencil onto the pads, taped along one edge.", "One firm pass."], PLATE = [
  {say: "On the hotplate, parts up.", plate: "on"}, {say: "150 °C: hold 90 s once the plate is there.", plate: "150"},
  {say: "230 °C: the paste turns from grey to shiny.", plate: "230"}, {say: "Switch off 30 s after the last pad turns shiny. Let it cool where it lies.", plate: "off"}];
const STEPS = [
 {b: "main", t: "Try the power module", warn: "Not clear? Stop.", pics: [
   {say: "Six pins go to “+Vo”, seven to “Vin”. It fits one way.", try: ["PS1"], hover: 15, guides: true, v: [.1, -1, .27], f: ["PS1"], pad: 3, marks: [["+Vo", [51.5, -23.3, 0]], ["Vin", [16.5, -23.3, 0]], ["6 pins", [49.6, -26.25, 12]], ["7 pins", [15.4, -26.25, 12]]]},
   {say: "Push it into its 13 holes. Don't solder.", try: ["PS1"], v: [.1, -1, .27], f: ["PS1"], pad: 3},
   {say: "From straight above, it stands inside its printed rectangle, clear of C5, C6 and L1.", try: ["PS1"], down: true, v: TOP, far: true, f: ["PS1", "C5", "C6", "L1"], pad: 5, marks: [["C5", "C5"], ["C6", "C6"], ["L1", "L1"]], gap: true}]},
 {b: "main", t: "Check the bare board", warn: "Not open? Stop: the board is faulty.", pics: [
   {say: "Meter on ohms, black on ground. Red on each of the others: each reads open.", probe: {k: "TP7", s: RUN(RAILS.slice(2))}}]},
 {b: "main", t: "Paste", tip: "Smeared, or thin under the amplifier: wipe with IPA, let it dry, paste again.", pics: [
   {say: STENCIL[0], paste: "set"}, {say: STENCIL[1], paste: "wipe"}, {say: "Lift it straight up. Paste on every surface-mount pad, empty places too; none on test pads or holes.", paste: "lift"}]},
 {b: "main", t: "Chips", do: ["Dot at the red ring. U2 fits one way: three legs, three pads.", "Set each down square; nudge, don't drag."], rows: [["amplifier", "U100"], ["protection chip", "U1"], ["3.3 V regulator", "U2"]]},
 {b: "main", t: "Diodes", do: ["Band at the red ring. They look alike: straight from the tape."], rows: [["20 V surge", "D1"], ["5 V surge", "D2"]]},
 {b: "main", t: "Small resistors, 0603", do: ["Straight from the tape. Close it before the next."],
  rows: [["412 kΩ", "R1"], ["9.09 kΩ", "R2"], ["22.1 kΩ", "R3"], ["5.49 kΩ", "R4"], ["10 kΩ", "R5 R10 R11"], ["100 kΩ", "R6 R13 R17 R18 R100 R102 R103 R104 R105"], ["150 kΩ", "R101"], ["4.7 kΩ", "R19"], ["0 Ω", "R7 R14 R15 R16 R26"], ["stay empty", "R20 R21 R22 R23 R24 R25 R27", true]]},
 {b: "main", t: "Small capacitors, 0603", do: ["No marking on them: straight from the tape, close it before the next."],
  rows: [["100 nF", "C2 C4 C9 C100 C121"], ["47 nF", "C3"], ["0.22 µF", "C104 C108 C111 C115"], ["1 µF, 50 V", "C103"], ["1 µF, 25 V", "C105 C112 C118 C119 C120"], ["2.2 µF", "C106 C107 C113 C114"]]},
 {b: "main", t: "0805 parts", rows: [["2.2 Ω", "R12"], ["1 µF", "C1 C10"], ["0.68 µF", "C109 C110 C116 C117"], ["4.7 µF", "C12 C101 C102 C122 C123"], ["stay empty", "R8 R9", true]]},
 {b: "main", t: "1206 capacitors and fuses", do: ["F1, F2 and F3 look alike: straight from the tape."],
  rows: [["10 µF", "C8 C11"], ["0.2 A resettable", "F4"], ["2.6 A resettable", "F5"], ["5 A fuse", "F1"], ["10 A fuse", "F2"], ["1 A fuse", "F3"]]},
 {b: "main", t: "Coils", rows: [["10 µH", "L100 L101 L102 L103"], ["15 µH", "L1"]]},
 {b: "main", t: "Check before heating", pics: [
   {say: "Every pasted place has its part; these nine stay empty.", empty: "R8 R9 R20 R21 R22 R23 R24 R25 R27"},
   {say: "Amplifier: dot at the red ring, square on its pads.", ring: ["U100"], f: ["U100"], pad: 4}, {say: "Protection chip and 20 V diode: dot and band at the red rings.", ring: ["U1", "D1"], f: ["U1", "D1"], pad: 4}, {say: "5 V diode: band at the red ring.", ring: ["D2"], f: ["D2"], pad: 8},
   {say: "Read the marking on the three fuses.", marks: [["5 A", "F1"], ["10 A", "F2"], ["1 A", "F3"]]}]},
 {b: "main", t: "Reflow", warn: "One pass only.", pics: PLATE.map((p, i) => i === 2 ? {...p, say: "230 °C: the paste turns from grey to shiny, last under the large parts.", f: ["F5", "D2", "C7"], pad: 3} : p)},
 {b: "main", t: "Inspect", tip: "Leave the flux residue.", pics: [
   {say: "Magnifier on the amplifier: no bridge, no lifted pin.", v: [-.8, -.45, .8], f: ["U100"], pad: 1.5}, {say: "The same on the protection chip. Then every other joint.", v: [0, -.8, .8], f: ["U1"], pad: 1.5},
   {say: "A bridge: flux, then a clean iron tip along the pins, or wick.", bridge: ["U1", 2.6, -3], v: [0, -.7, .8], f: ["U1"], pad: 1.5}]},
 {b: "main", t: "Check the supplies", warn: "A steady few ohms is a short.", pics: [
   {say: "Meter on ohms, black on ground, red on each of the others. 20 V in settles at a few hundred kΩ. The rest read open or climb.", probe: {k: "TP7", s: [["TP1", "≈ 400 kΩ", "settles", "20 V in"], ...RUN(RAILS.slice(2), "OL", "open or climbing")]}}]},
 {b: "main", t: "Wire link", tip: "J7 stays empty.", pics: [
   {say: "1.0 mm tinned copper wire, in from the parts side.", put: ["LK1"], v: [0, -.9, .7], marks: [["J7", "J7"]]}, {say: "Board over. Solder one end, check it lies flat, then the other.", iron: ["LK1"]}]},
 {b: "main", t: "Pi power socket", pics: [
   {say: "Flat on the board, mouth over the edge.", put: ["J2"], v: [.25, -.9, .7]}, {say: "Board over: 16 contacts and 4 shell stakes. Fine tip, fill each hole; the pins barely come through.", iron: ["J2"]}]},
 {b: "main", t: "Plug sockets", do: ["Slots in the socket's wall as shown.", "Mark the board beside each red ring as in the table."], warn: "Turned round, a socket reverses its plug. Check all five before soldering.",
  rows: [["20 V", "J1", , "red dot"], ["left speaker", "J8"], ["right speaker", "J9"], ["radar", "J5", , "RA"], ["touch", "J6", , "T"]],
  then: [{say: "Board over. One pin of each, check it sits flat.", iron: [["J1", 1], ["J8", 1], ["J9", 1], ["J5", 1], ["J6", 1]]}, {say: "Then the rest.", iron: ["J1", "J8", "J9", "J5", "J6"]}]},
 {b: "main", t: "Sensor headers", do: ["Short pins through the board.", "Mark the board beside each red ring as in the table."], rows: [["BME680", "J10", , "B"], ["light sensor", "J11", , "LX"]], then: [{say: "Board over, solder.", iron: ["J10", "J11"]}]},
 {b: "main", t: "Round capacitors", do: ["Long lead (+) in the hole at the red ring, stripe (−) on the other side. Can seated on the board."], rows: [["22 µF", "C7"], ["120 µF", "C5 C6"]], then: [{say: "Board over, solder.", iron: ["C7", "C5", "C6"]}]},
 {b: "main", t: "Power module", pics: [
   {say: "Six pins to “+Vo”, seven to “Vin”. Down until it is seated, upright.", put: ["PS1"], v: [.1, -1, .27], f: ["PS1"], pad: 3, guides: true}, {say: "Board over. Solder the two end pins, check it is upright.", iron: [["PS1", 2]]}, {say: "Then the rest.", iron: ["PS1"]}]},
 {b: "main", t: "Trim, check again", warn: "A steady few ohms or less: find the short before power.", pics: [
   {say: "Cut the leads of C5, C6, C7 and the wire link flush.", cut: ["C5", "C6", "C7", "LK1"], v: [.25, .9, -.75], f: ["C6", "C5", "C7", "LK1"], pad: 6, marks: [["C6", "C6"], ["C5", "C5"], ["C7", "C7"], ["link", "LK1"]]},
   {say: "Ohms again, black on ground, red on each of the others.", v: [0, -.12, 1], probe: {k: "TP7", s: [["TP1", "≈ 400 kΩ", "settles", "20 V in"], ...RUN(RAILS.slice(2), "OL", "open or climbing")]}}]},

 {b: "touch", t: "Check the bare board", pics: [{say: "Ohms between VCC and GND: open.", f: ["J1.1", "J1.4", "U1"], pad: 5, probe: {k: "J1.2", kn: "GND", s: [["J1.1", "OL", "open", "VCC"]]}}]},
 {b: "touch", t: "Paste", tip: "Openings off the pads: turn the stencil over. The four lead pads get no paste.", pics: [
   {say: "Touch pads down. Second stencil, taped along one edge, its strip openings taped over.", paste: "set"}, {say: "One pass.", paste: "wipe", f: ["U1", "R1", "C2"], pad: 8}, {say: "Lift it straight up.", paste: "lift", f: ["U1", "R1", "C2"], pad: 8}]},
 {b: "touch", t: "Parts", do: ["Chip: dot at the red ring."], rows: [["touch chip", "U1"], ["4.7 kΩ", "R1 R2 R3 R4"], ["100 nF", "C1"], ["10 µF", "C2"]]},
 {b: "touch", t: "Reflow", pics: PLATE.map((p, i) => i === 2 ? {...p, f: ["U1", "C2", "R4"], pad: 4} : i ? p : {...p, say: "On clean aluminium foil on the hotplate, parts up."})},
 {b: "touch", t: "Check", pics: [{say: "Magnifier: no bridge on the chip's pins.", v: [0, -.7, .8], f: ["U1"], pad: 2}, {say: "Ohms between VCC and GND: climbs above 1 kΩ.", f: ["J1.1", "J1.4", "U1"], pad: 5, probe: {k: "J1.2", kn: "GND", s: [["J1.1", "↑ 1 kΩ", "climbing", "VCC"]]}}]},

 {b: "mic", t: "Check the bare strips", tip: "Do every step for both strips.", pics: [
   {say: "Hold it to the light: light comes through the sound hole.", light: true, v: [-.5, -.75, .6]}, {say: "Ohms between pads 1 and 2: open.", probe: {k: "J1.2", kn: "2", s: [["J1.1", "OL", "open", "1"]]}}]},
 {b: "mic", t: "Tape and jig", warn: "Keep flux, paste, water, alcohol and compressed air out of the hole.", pics: [
   {say: "Kapton over the sound hole on the plain face.", kapton: "on", v: [0, .5, -1]}, {say: "Turn it over, into a pocket its size or a ring of spare strips, each on a layer of Kapton. Its back level with them.", jig: true, v: [-.3, -.8, .8]}]},
 {b: "mic", t: "Paste", warn: "Paste in the sound hole or inside its ring pad: wipe clean, paste again.", pics: [
   {say: "Second stencil, its touch-board openings taped over.", paste: "set"}, {say: "One pass.", paste: "wipe"}, {say: "Lift it straight up.", paste: "lift"}]},
 {b: "mic", t: "Parts", do: ["Diodes: dot or notch at the red ring, the closed end of the printed bracket. The logic chip fits one way: three legs, three pads.", "Microphone last: lid up, port over the hole. Hold it by the lid only."],
  rows: [["logic chip", "U1"], ["protection diodes", "D1 D2 D3"], ["100 Ω", "R1"], ["100 kΩ", "R2"], ["33 Ω", "R4"], ["0 Ω", "R5"], ["10 µF", "C1"], ["100 nF", "C2 C3"], ["microphone", "MK1"]]},
 {b: "mic", t: "Reflow", warn: "One pass: the microphone takes only two more heatings.", pics: PLATE.map((p, i) => i ? p : {...p, say: "Out of the jig, straight on the hotplate, parts up."})},
 {b: "mic", t: "Check", link: [EL, BUILD], tip: "Next: the leads and first power, on the Electronics page.", pics: [
   {say: "Peel off the Kapton once it is cool. Don't wash the strip.", kapton: "off", v: [0, .5, -1]},
   {say: "Diode test: red on pad 2, black on 1, 3 and 5. Each conducts.", probe: {mode: "diode", swap: true, k: "J1.2", kn: "2", s: [["J1.1", "≈ 0.7 V", "conducts", "1"], ["J1.3", "≈ 0.7 V", "conducts", "3"], ["J1.5", "≈ 0.7 V", "conducts", "5"]]}},
   {say: "Swapped: black on pad 2, red on 1, 3 and 5. None conducts; pad 1 climbs to open.", probe: {mode: "diode", k: "J1.2", kn: "2", s: [["J1.1", "↑ OL", "climbs to open", "1"], ["J1.3", "OL", "open", "3"], ["J1.5", "OL", "open", "5"]]}},
   {say: "Ohms between pads 1 and 2: climbs above 1 kΩ. R5 is fitted.", marks: [["R5", "R5"]], probe: {k: "J1.2", kn: "2", s: [["J1.1", "↑ 1 kΩ", "climbing", "1"]]}}]},
];
const frames = s => [...(s.pics || []), ...(s.rows || []).map((r, i) => ({row: r, i})), ...(s.then || [])];
const BOARD = {main: "Main board", touch: "Touch board", mic: "Microphone strips"};
const NAMES = {main: {U100: "Amplifier", U1: "Protection chip", U2: "3.3 V regulator", PS1: "5 V power module", LK1: "Wire link", J1: "20 V socket", J2: "Pi power socket", J5: "Radar socket", J6: "Touch socket", J8: "Left speaker socket", J9: "Right speaker socket", J10: "BME680 header", J11: "Light sensor header"},
 touch: {U1: "Touch chip"}, mic: {U1: "Logic chip", MK1: "Microphone"}};
