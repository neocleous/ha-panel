// Every word and every movement of the guide. Millimetres, coordinates of the enclosure model:
// x+ is the viewer's left, y+ is toward the screen, z is up. The base plate leans 12 degrees.
const S12 = Math.sin(Math.PI / 15), C12 = Math.cos(Math.PI / 15);
const up = d => [0, S12 * d, C12 * d];          // square to the base plate
const fwd = d => [0, C12 * d, -S12 * d];        // along the base plate, toward the screen
const add = (a, b) => a.map((v, i) => v + b[i]);
const UP = up(1), DOWN = up(-1), FWD = fwd(1), REAR = fwd(-1), IN = [0, -1, 0], OUT = [0, 1, 0];
const at = (pts, o) => pts.map(p => add(p, o));

// Screw seats, read from the holes of the model
const PI = at([[-42.2, -82.12, -124.19], [15.8, -82.12, -124.19], [-42.2, -34.19, -134.38], [15.8, -34.19, -134.38]], up(3.25));
const CRADLE = [[3.95, -97.23, -108.71], [-4.05, -97.23, -108.71]];
const FLOOR = [[48.45, -43.38, -136.77], [61.45, -73.71, -130.32], [-53.55, -43.38, -136.77], [-74.55, -66.86, -131.78]];
const DOORS = [[47.45, -95.23, -125.75], [16.45, -102.56, -124.19], [-21.55, -104.98, -123.67], [-52.55, -95.23, -125.75]];
const DRV = [[85.7, -28.81, -129.9], [50.2, -28.81, -129.9], [50.2, -21.43, -95.17], [85.7, -21.43, -95.17],
  [-90.8, -28.81, -129.9], [-55.3, -28.81, -129.9], [-55.3, -21.43, -95.17], [-90.8, -21.43, -95.17]];
const POSTS = [[19.15, -32.6, -2.45], [-37.05, -32.6, -5.45], [30.95, -32.6, -52.7], [-31.05, -32.6, -52.7]];
const PLATE = [[82.45, -9, -82], [-87.55, -9, -82], [67.45, -9, 27], [-72.55, -9, 27]];
const CAP = at([[40.81, -26.36, 33.97], [23.36, -31.2, 35], [-28.46, -31.2, 35], [-45.91, -26.36, 33.97]], up(-1.55));
const DOORMAG = [[[-42.69, -60.52, .16], [-.305, -.832, .464]], [[13.56, -56.46, 16.95], [.105, -.85, .517]], [[70.51, -84.27, -103.27], [.669, -.71, .22]],
  [[65.63, -76.76, -69.18], [.617, -.734, .284]], [[-75.61, -84.27, -103.27], [-.669, -.71, .22]], [[-18.67, -56.43, 16.9], [-.105, -.85, .517]],
  [[-61.75, -69.02, -35.29], [-.516, -.778, .358]], [[37.55, -60.52, .16], [.305, -.832, .464]], [[56.68, -69.02, -35.23], [.513, -.779, .361]], [[-70.73, -76.76, -69.26], [-.617, -.734, .283]]];
const SHELLMAG = [[[-18.37, -53.97, 15.89], [.105, .85, -.517]], [[-60.25, -66.74, -35.92], [.516, .778, -.358]], [[-73.66, -82.2, -103.7], [.669, .71, -.22]],
  [[36.67, -58.1, -.74], [-.305, .832, -.464]], [[63.84, -74.62, -69.73], [-.617, .734, -.284]], [[68.56, -82.2, -103.7], [-.669, .71, -.22]],
  [[55.2, -66.75, -35.93], [-.513, .779, -.361]], [[13.26, -53.96, 15.9], [-.105, .85, -.517]], [[-68.94, -74.61, -69.73], [.617, .734, -.283]], [[-41.81, -58.1, -.75], [.305, .832, -.464]]];
const neg = v => v.map(c => -c);

// Groups of bodies
const BASE = ["FLOOR_PLATE"], PI5 = ["PI5_F", "PI5_F_cooler"], PIP = ["PIPWR_a_env", "USBA_plug_env"], INLET = ["CRADLE_5807", "PD_5807_env"];
const LOWER = [...BASE, ...PI5, ...PIP, ...INLET], BOXES = ["SPKBOX_L", "SPKBOX_R", "SPK_L", "SPK_R"];
const LCD = ["LCD_glass", "LCD_board"], RESP = ["RESP_pcb", "RESP_top_env", "RESP_mic_env"];
const MAIN = ["MAIN_pcb", "MAIN_low", "MAIN_tall", "MAIN_conn", "MAIN_PS1"];
const DISPLAY = [...LCD, "SLAB_frame", "RESP_CARRIER", ...RESP];
const TOUCH = ["TOUCH_PCB", "TOUCH_components_env", "TOUCH_CLIP_L", "TOUCH_CLIP_R"], RADAR = ["RADAR_HOLDER", "LD2410C_env_F"];
const CAPS = ["HOUSING_F_cap", "MIC_CLAMP_L", "MIC_CLAMP_R", "MIC_strip_L_env", "MIC_strip_R_env", "VEML_env"];
const HOOD = ["BME680_env", "BME_HOOD"];
const UNIT = [...LOWER, ...BOXES, "HOUSING_F_plate", ...HOOD, ...TOUCH, ...RADAR, ...CAPS];
const m2 = (...n) => n.map(i => "SCREWS_M2x6_env." + i);
const FI = [.55, .75, .38], BI = [.45, -.8, .45], BACK = [.08, -1, .28];
const BUILD = ["HA panel build", "https://claude.ai/artifact/H3KpwaGfybVUUUYroaykwQ"];
const EL = ["Electronics page", "https://claude.ai/artifact/8RJGBsVPPSDXNigAoCBctf"];

/* A step: s section, t title, need, do, warn, table, link;
   base  bodies already there: "name" or ["name", offset]; ghost  see-through bodies
   move  what this step adds, in order. n bodies, f fastener kind with p seats and d its way in, from  where it starts,
         via  points between, c colour (b second part, lead), w  "same" plays it together with the one before
   view  direction to look from; fit  bodies to fill the picture with; marks  [text, point]           */
const STEPS = [
 {s: "Prepare", t: "Inserts: base and boxes", need: ["14 M3 inserts", "4 M2.5 inserts", "4.0 drill"],
  do: ["Open the holes in the boxes' floors with the drill, by hand.", "Melt the inserts in straight and flush. M2.5 go in the four Pi posts."],
  warn: "On the box fronts, none may stand above its pad.",
  base: ["FLOOR_PLATE", ["SPKBOX_L", up(75)], ["SPKBOX_R", up(75)]], view: FI,
  move: [{f: "i25", p: PI, d: DOWN}, {f: "i3", p: at([[3.95, -98.7, -115.66], [-4.05, -98.7, -115.66]], up(3.35)), d: DOWN, w: "same"},
   {f: "i3", p: at([[50.2, -27.91, -93.8], [85.7, -27.91, -93.8], [-55.3, -27.91, -93.8], [-90.8, -27.91, -93.8]], add(up(75), fwd(3.8))), d: REAR},
   {f: "i3", p: at([[50.2, -35, -128.58], [85.7, -35.29, -128.52], [-55.3, -35, -128.58], [-90.8, -35.29, -128.52]], add(up(75), fwd(3.8))), d: REAR, w: "same"},
   {f: "i3", p: at([[48.45, -42.03, -130.41], [61.45, -72.32, -123.82], [-53.55, -42.03, -130.41], [-74.55, -65.48, -125.27]], up(75 - 3.3)), d: UP}],
  marks: [["M2.5", add(PI[2], up(14))]]},
 {s: "Prepare", t: "Inserts: door, cap, carrier", need: ["12 M3 inserts"],
  do: ["Straight and flush. Stop at level: the visible face is just behind."],
  base: ["HOUSING_F_door", ["RESP_CARRIER", [0, 0, 100]], ["HOUSING_F_cap", [0, 0, 95]]], view: [.4, -.8, -.4],
  move: [{f: "i3", p: at([[-21.55, -103.72, -117.61], [16.45, -101.27, -118.13], [-52.55, -93.94, -119.68], [47.45, -93.94, -119.68]], up(-3.9)), d: UP},
   {f: "i3", p: at(POSTS, [0, 1.4, 100]), d: OUT},
   {f: "i3", p: at([[40.81, -25.43, 38.38], [23.36, -30.27, 39.4], [-28.46, -30.27, 39.4], [-45.91, -25.43, 38.38]], add(up(-2.95), [0, 0, 95])), d: UP}]},
 {s: "Prepare", t: "Inserts: shell and screen plate", need: ["6 M3 inserts", "4.0 drill"],
  do: ["Shell posts: drill 1 mm deep, then insert flush. Pare off any bulge.", "Screen plate: lay it face down on a flat surface. From the back, along the leaning holes, down to the surface. They stay 1.7 mm proud."],
  warn: "None may stand above a shell post.",
  base: ["HOUSING_F_front", ["HOUSING_F_plate", [0, 70, 0]]], view: [.75, .62, .3],
  move: [{f: "i3", p: [[82.45, -11.6, -82], [-87.55, -11.6, -82], [67.45, -12.8, 27], [-72.55, -12.8, 27]], d: IN},
   {f: "i3", p: at([[56.02, -13.5, -61.84], [-61.16, -13.5, -61.84]], [0, 69, 0]), d: null, ds: [[.174, .963, -.205], [-.174, .963, -.205]]}]},
 {s: "Prepare", t: "Open five screw holes", need: ["1.6 drill"],
  do: ["Cradle and radar holder: one light pass through both holes.", "Shell, right wall: one light pass, 5.3 mm deep at most."],
  warn: "Deeper goes toward the outside of the shell.",
  base: ["CRADLE_5807", "RADAR_HOLDER"], ghost: ["HOUSING_F_front"], view: BI,
  move: [{f: "drill", p: [[5.2, -104.7, -103.5], [-10.04, -104.7, -103.5]], d: DOWN}, {f: "drill", p: [[37.95, -23.4, -91.6], [19.95, -27.1, -108.5]], d: FWD},
   {f: "drill", p: [[-60, -58.7, -31.8]], d: [-.927, .366, -.078]}],
  marks: [["cradle", [-2, -98, -97]], ["radar holder", [20, -30, -78]], ["shell", [-52, -61, -31]]]},
 {s: "Prepare", t: "Magnets", need: ["10 magnets Ø8 × 2", "10 magnets Ø8 × 1", "tape"],
  do: ["Door: Ø8 × 2 from outside, all the same pole up.", "Shell: Ø8 × 1 from inside, each turned so it pulls its partner.", "Tape over them. Trial build: no glue."],
  base: [["HOUSING_F_door", [0, -70, 0]]], ghost: ["HOUSING_F_front"], view: [.8, -.55, .35],
  move: [{f: "mag2", ps: DOORMAG.map(m => [add(m[0], [0, -70, 0]), neg(m[1])])}, {f: "mag1", ps: SHELLMAG.map(m => [m[0], neg(m[1])])}]},

 {s: "Base", t: "Raspberry Pi", need: ["4 M2.5 × 6"],
  do: ["Cooler on, microSD card in, then onto the posts."],
  base: BASE, view: [.45, -.7, .7], move: [{n: PI5, from: up(45)}, {f: "c25", p: at(PI, up(1.4)), d: DOWN, far: 80}]},
 {s: "Base", t: "Pi cables", need: ["90° adapter", "Pi power cable", "flat USB cable", "Kapton"],
  do: ["Adapter into the power socket, its opening toward the left speaker. Power cable into the adapter.",
   "The USB-A plug goes in the lower blue port, beside Ethernet. Its cable must leave toward the back; if not, use the S3J-T2G cable.",
   "Kapton on the plug's bare back. Fold the cable at 45°, 6.6 mm behind the sleeve: straight up, free part away from Ethernet. Tape the fold, plug in."],
  warn: "Fold the cable only once.",
  base: [...BASE, ...PI5], view: [.7, -.7, .5], fit: ["PI5_F", "USBA_plug_env", "PIPWR_a_env"],
  move: [{n: ["PIPWR_a_env"], from: fwd(-35)}, {n: ["USBA_plug_env"], from: [30, 0, 0]}, {f: "usb", p: [[46.6, -74.5, -116.5]], d: [-1, 0, 0], far: 30, c: "lead", w: "same"}]},
 {s: "Base", t: "Inlet board", need: ["2 M3 × 8", "2 M2 × 6"],
  do: ["Cradle onto its posts, two M3.", "Board in. Two M2 straight down through the slots in the roof. Stop when the heads touch."],
  warn: "No component may lie under a head.",
  base: [...BASE, ...PI5, ...PIP], view: BI, fit: ["CRADLE_5807", "b3", ...m2(4, 5)],
  move: [{n: ["CRADLE_5807"], from: up(35)}, {f: "b3", p: at(CRADLE, up(-.75)), d: DOWN, far: 65}, {n: ["PD_5807_env"], from: fwd(-35), c: "b"}, {n: m2(4, 5), from: up(65), c: "screw"}]},
 {s: "Base", t: "Speaker drivers", need: ["8 M3 × 8", "hot-melt"],
  do: ["Lead out through the rear hole, 35 mm left inside.", "Driver in on its foam, tabs toward the box's roof. Tighten the four screws in turn.",
   "Hot-melt the rear hole from outside. Then contacts into the housing: red-marked wire over the square pad."],
  link: EL, base: ["SPKBOX_L", "SPKBOX_R"], view: FI,
  move: [{n: ["SPK_L"], from: fwd(50)}, {n: ["SPK_R"], from: fwd(50), w: "same"}, {n: ["FOAM_spk_L_env", "FOAM_spk_R_env"], from: fwd(50), c: "dark", w: "same"}, {f: "b3", p: at(DRV, fwd(-.8)), d: REAR, far: 72}]},
 {s: "Base", t: "Boxes onto the base", need: ["4 M3 × 8"],
  do: ["Right box: straight down.", "Left box: set it down 50 mm in front, slide it back over the USB plug.", "Screws from below."],
  warn: "Nothing may press on the USB plug or its cable.",
  base: LOWER, view: FI,
  move: [{n: ["SPKBOX_R", "SPK_R"], from: up(60)}, {n: ["SPKBOX_L", "SPK_L"], from: add(fwd(50), up(40)), via: [fwd(50)]}, {f: "b3", p: at(FLOOR, up(.5)), d: UP}]},
 {s: "Base", t: "Radar onto its holder", need: ["2 M2 × 6", "1 cable tie"],
  do: ["Antenna side toward the holder's three feet. Stop when the heads touch.", "Tie the lead in the top slot, 10 mm slack behind the radar."],
  base: ["RADAR_HOLDER"], view: BI, move: [{n: ["LD2410C_env_F"], from: fwd(-28)}, {n: m2(8, 10), from: fwd(-48), c: "screw"}]},

 {s: "Display", t: "Carrier onto the display", need: ["4 M2.5 × 5"],
  do: ["Display face down, ribbon connector on your right.", "Carrier on, arrow toward the top."], warn: "It also fits upside down.",
  base: LCD, view: BI, move: [{n: ["RESP_CARRIER"], from: [0, -40, 0]}, {f: "c25", p: [[39, -17.2, -2.93], [-19, -17.2, -2.93], [39, -17.2, -51.93], [-19, -17.2, -51.93]], d: OUT, far: 66}],
  marks: [["top", [-2.5, -4, 36]], ["ribbon connector", [72, -4, -27]]]},
 {s: "Display", t: "ReSpeaker", need: ["2 M2 × 6"],
  do: ["USB-C socket toward the left speaker. Stop when the heads touch."], warn: "No component may lie under a head.",
  base: [...LCD, "RESP_CARRIER"], view: BI, move: [{n: RESP, from: [0, -35, 0]}, {n: m2(1, 9), from: [0, -58, 0], c: "screw"}],
  marks: [["USB-C", [47, -26, -20]]]},
 {s: "Display", t: "Display into its frame", need: [],
  do: ["In from the front, glass flat on the ledge.", "The frame's wider border goes on the right-speaker side. It stays loose for now."],
  base: ["SLAB_frame"], view: FI, move: [{n: [...LCD, "RESP_CARRIER", ...RESP], from: [0, 60, 0]}], marks: [["wider border", [-103, 0, -27]]]},
 {s: "Display", t: "Microphones and light sensor", need: ["2 M2 × 6", "1 mm foam"],
  do: ["Solder a lead to each strip and beep it.", "Foam gasket, 28 × 6 mm, on each strip: clear of the pads, a hole over the microphone.", "Cap upside down: light sensor on its two pins, strips in, gasket down.", "Clamps: lug round the peg, finger under the sensor's edge."],
  warn: "Stop when the head touches, 0.7 mm proud. Deeper comes through the cap's top.", link: EL,
  base: ["HOUSING_F_cap"], view: [.15, .35, -1],
  move: [{n: ["VEML_env"], from: up(-22), c: "b"}, {n: ["MIC_strip_L_env", "MIC_strip_R_env"], from: up(-22), c: "b"}, {n: ["MIC_CLAMP_L", "MIC_CLAMP_R"], from: up(-30)}, {n: m2(2, 7), from: up(-46), c: "screw"}],
  marks: [["light sensor", [-2.5, -26, 36]], ["left", [28, -20, 36]], ["right", [-34, -20, 36]]]},
 {s: "Display", t: "Microphone leads", need: ["soldering iron"],
  do: ["Cap beside the display's top edge. Left strip to L, right strip to R on the ReSpeaker."], link: EL,
  base: [...DISPLAY, ...CAPS], view: [.15, -1, .25], move: [{n: ["LEAD_MIC_L", "LEAD_MIC_R"], from: [0, -25, 0], c: "lead"}],
  marks: [["L", [37.4, -22, -31]], ["R", [-33.5, -22, -31]]]},
 {s: "Display", t: "Display ribbon", need: ["200 mm ribbon", "steel ruler"],
  do: ["Contacts must be on the same face at both ends.", "Wide end into the display, contacts away from its board. Mark it at the connector's mouth and where the stiff end stops. Take it out.",
   "Fold at the distances below, from the mouth mark; between rows, use the longer. Free part always toward the middle: 1st down along the display, 2nd back toward the door, 3rd straight down.", "Plug in, close the latch."],
  warn: "Fold once only. Stiff end more than 3.8 mm past the mark: stop.",
  table: [["Stiff end past mark", "1st, 45°", "2nd, 45°", "3rd, 39°"], ["up to 1.5", "15.5", "24.7", "70.5"], ["2.5", "16.5", "25.8", "72.6"], ["3.3", "17.3", "26.6", "74.2"], ["3.8", "17.8", "27.1", "75.2"]],
  base: DISPLAY, view: [.5, -.9, .25], fit: ["LEAD_DSI", "RESP_CARRIER"], move: [{n: ["LEAD_DSI"], from: [25, -15, 0], c: "lead"}]},
 {s: "Display", t: "Display power lead", need: ["tape"],
  do: ["Onto the display's 4-pin header.", "Along the ReSpeaker's top edge, then straight down, 12 mm to the right-speaker side of centre. Tape it in two places."],
  base: [...DISPLAY, "LEAD_DSI"], view: BACK, move: [{n: ["LEAD_LCD_5V"], from: [0, -30, 0], c: "lead"}], marks: [["4-pin header", [31, -17, -1]]]},
 {s: "Display", t: "Main board", need: ["4 M3 × 8"],
  do: ["Microphone leads out over the top, ribbon out on the left-speaker side, power lead flat in the gap in the power module's pins.", "Start all four screws by hand. Then tape the cap to the board's back."],
  warn: "No lead may be pinched under the board.",
  base: [...DISPLAY, "LEAD_DSI", "LEAD_LCD_5V", "LEAD_MIC_L", "LEAD_MIC_R"], view: BI, fit: ["LCD_glass", "LEAD_DSI"], move: [{n: MAIN, from: [0, -45, 0]}, {f: "b3", p: POSTS, d: OUT, far: 88}]},

 {s: "Shell", t: "Grommet", need: ["2 M2 × 6"],
  do: ["In from outside, sleeve through the opening. Screws from inside; stop when the heads touch."],
  base: [], ghost: ["HOUSING_F_door"], view: [.5, .75, .55], fit: ["GROMMET_usbc_F", ...m2(3, 6)], move: [{n: ["GROMMET_usbc_F"], from: fwd(-35)}, {n: m2(3, 6), from: up(28), c: "screw"}]},
 {s: "Shell", t: "BME680", need: ["1 M2 × 6", "2 mm foam", "0.5 mm foam"],
  do: ["Lead down through the tray's slot; plug the slot with 2 mm foam. Board into the tray.", "Foam: 21 × 16 mm of the 2 mm on the board, 21 × 9 mm of the 0.5 mm on top.", "Hood down onto its two pins. Stop when the head touches."],
  base: [], ghost: ["HOUSING_F_front"], view: [1, -.45, .4], fit: ["BME_HOOD", "BME680_env", ...m2(0)],
  move: [{n: ["BME680_env"], from: [22, -8, 6], via: [[0, 0, 6]], c: "b"}, {n: ["FOAM_bme_env", "FOAM_bme_top_env"], from: [22, -8, 26], via: [[0, 0, 26]], c: "dark"}, {n: ["BME_HOOD"], from: [22, -8, 48], via: [[0, 0, 48]]}, {n: m2(0), from: [26, -10, -2], c: "screw"}]},
 {s: "Shell", t: "Screen plate", need: ["4 M3 × 8"],
  do: ["Shell on its back. Plate straight down onto the two pegs.", "Start all four by hand, bottom two first. Tighten in turn."], warn: "It must not rock.",
  base: ["HOUSING_F_front"], view: FI, move: [{n: ["HOUSING_F_plate"], from: [0, 50, 0]}, {f: "b3", p: PLATE, d: IN, far: 82}]},
 {s: "Shell", t: "Shell over the base", need: [],
  do: ["Loose plugs over the boxes, toward the back.", "Shell forward, the door frame's lower edge against the backs of the boxes. Straight down, then slide back until it stops."], warn: "Don't catch a lead. Don't force it.",
  base: [...LOWER, ...BOXES], view: [-.6, -.72, .42],
  move: [{n: ["HOUSING_F_front", ...HOOD], from: add(up(95), [0, 1.6, 0]), via: [[0, 1.6, 0]]}, {n: ["HOUSING_F_plate"], from: add(up(95), [0, 1.6, 0]), via: [[0, 1.6, 0]], c: "b", w: "same"}]},
 {s: "Shell", t: "Boxes to the screen plate", need: ["2 M3 × 8"],
  do: ["Through the door opening, key leaning 10° toward the middle."], warn: "Won't start? Pull the shell 1 mm forward and slide it back.",
  base: [...LOWER, ...BOXES, "HOUSING_F_plate"], ghost: ["HOUSING_F_front"], view: [.3, -.9, .75], fit: ["SPKBOX_L", "SPKBOX_R"],
  move: [{f: "b3", p: [[56.37, -16.7, -61.18], [-61.49, -16.7, -61.18]], d: null, ds: [[.174, .963, -.205], [-.174, .963, -.205]], far: 45}]},
 {s: "Shell", t: "Touch board", need: ["2 M3 × 8"],
  do: ["Tilt it in below the screen: flat side forward, lead at the top edge.", "Right clip with its slot high, left clip with its slot low. Use the key's short arm."],
  base: LOWER, ghost: ["HOUSING_F_front", "SPKBOX_L", "SPKBOX_R"], view: [.3, -.8, .75], fit: ["TOUCH_PCB", "TOUCH_CLIP_L", "TOUCH_CLIP_R"],
  move: [{n: ["TOUCH_PCB", "TOUCH_components_env"], from: [0, -45, 45]}, {n: ["TOUCH_CLIP_R"], from: [0, -32, 14], c: "b"}, {f: "b3", p: [[-43, -30.5, -98.1]], d: [-1, 0, 0]}, {n: ["TOUCH_CLIP_L"], from: [0, -32, 14], c: "b"}, {f: "b3", p: [[38, -31.8, -104]], d: [1, 0, 0]}],
  marks: [["right", [-52, -30, -84]], ["left", [47, -30, -84]]]},
 {s: "Shell", t: "Radar holder", need: ["1 M3 × 8"],
  do: ["Push it onto the back of the touch board until all three feet touch.", "Screw into the left box: snug, not hard."],
  base: [...LOWER, ...TOUCH], ghost: ["HOUSING_F_front", "SPKBOX_L", "SPKBOX_R"], view: [-.15, -.8, .75], fit: ["TOUCH_PCB", ...RADAR],
  move: [{n: RADAR, from: [0, -40, 20]}, {f: "b3", p: [[34.05, -25, -82.3]], d: [1, 0, 0]}]},
 {s: "Shell", t: "Cap", need: ["4 M3 × 8"],
  do: ["Display stays in front, on its leads. Cap in through the screen opening.", "Stand it on end, lower end 20° toward the door. Push it up through the middle of the top opening.", "Level it, lower it onto its seat, the light sensor's lead hanging inside. Screws from inside; stop when the heads touch."],
  base: [...LOWER, ...BOXES, ...TOUCH, ...RADAR, "HOUSING_F_plate"], ghost: ["HOUSING_F_front"], view: [.75, -.7, .35],
  move: [{n: CAPS, cap: true, slow: 3}, {f: "b3", p: CAP, d: UP}]},

 {s: "Join", t: "USB cable and leads", need: ["Kapton"],
  do: ["Fold the USB cable once at 39°, 15 mm behind the USB-C sleeve: straight down, free part toward the middle. Tape the fold.", "Out through the screen opening and into the ReSpeaker.",
   "Leads into the notches. A: 3- and 6-wire Pi leads, display power. B: 4-wire Pi lead. C: microphones."],
  base: [...LOWER, "HOUSING_F_plate", ...[...DISPLAY, ...MAIN].map(n => [n, [0, 75, 0]])], ghost: ["HOUSING_F_front", "SPKBOX_L", "SPKBOX_R"], view: [.75, -.7, .4], fit: ["HOUSING_F_plate"],
  move: [{n: ["RESP_usbc_plug_env"], from: [40, 75, 0], to: [0, 75, 0], c: "lead"}],
  marks: [["A", [-19, -10, -59]], ["B", [7, -10, -59]], ["C", [-29.5, -10, 5]], ["C", [31.5, -10, 7]]]},
 {s: "Join", t: "Display into the shell", need: ["4 M3 × 5", "2.5 key"],
  do: ["Ribbon on edge, on the left-speaker side.", "Push straight in, drawing the USB cable back through the door opening. Stop 15 mm short and look from behind: nothing pinched, ribbon not under the board. Push home.", "Screws from behind."],
  warn: "From now on never hold the unit by the display frame.",
  base: UNIT, ghost: ["HOUSING_F_front"], view: [.8, .5, .35],
  move: [{n: [...DISPLAY, ...MAIN, "RESP_usbc_plug_env"], from: [0, 80, 0]}, {f: "c3", p: [[47.5, -12.8, 6.57], [-47.5, -12.8, 6.57], [47.5, -12.8, -61.43], [-47.5, -12.8, -61.43]], d: OUT, far: 45}]},
 {s: "Join", t: "Coil the microphone leads", need: ["tape"],
  do: ["Three turns each, 19 mm across, taped. Push them up behind the screen plate, one each side of the light sensor's lead."],
  base: [...UNIT, "RESP_CARRIER", ...MAIN, "RESP_usbc_plug_env", "LEAD_VEML"], ghost: ["HOUSING_F_front"], view: [.3, -1, .2], fit: ["MAIN_pcb", "HOUSING_F_cap"],
  move: [{n: ["LEAD_MIC_L", "LEAD_MIC_R"], from: [0, -40, -12], c: "lead"}]},
 {s: "Join", t: "Plugs onto the Pi", need: [],
  do: ["Four plugs, by pin number and colour."], warn: "Each also fits turned round, and pins 2 and 4 carry 5 V. Check before you press.", link: EL,
  base: [...BASE, ...PI5, ...PIP], ghost: ["MAIN_pcb"], view: [.08, -.32, .95], fit: ["PI5_F", "LEAD_GPIO_B"],
  move: [{f: "h13", p: [[-33.34, -29.7, -107.47]], d: DOWN, c: "lead"}, {n: ["LEAD_GPIO_A1"], c: "lead", from: up(25), w: "same"}, {f: "h25", p: [[-22.68, -28.47, -107.73]], d: DOWN, c: "lead"}, {n: ["LEAD_GPIO_A2"], c: "lead", from: up(25), w: "same"},
   {f: "h23", p: [[10.06, -28.47, -107.73]], d: DOWN, c: "lead"}, {n: ["LEAD_GPIO_B"], c: "lead", from: up(25), w: "same"}, {f: "h13", p: [[-33.34, -27.16, -108]], d: DOWN, c: "a"}],
  table: [["Plug", "Pins", "Colour"], ["Main board 1 × 3", "1, 3, 5", "red at 1"], ["Main board 2 × 5", "7 to 16", "green at 8"], ["Main board 2 × 3", "35 to 40", "white at 35"], ["Display 1 × 3", "2, 4, 6", "red at 2, black at 6"]],
  marks: [["1, 3, 5", [-45, -37, -105]], ["7 to 16", [-22.7, -40, -105]], ["35 to 40", [10, -40, -105]], ["2, 4, 6", [-45, -18, -105]]]},
 {s: "Join", t: "Plugs onto the main board", need: [],
  do: ["Charger unplugged. In this order, each plug's mark to the board's mark.", "8, the ribbon: Pi connector nearest Ethernet, contacts toward the jack. Close its latch."],
  warn: "20 V on a speaker socket can destroy the board.", link: EL,
  base: [...LOWER, ...BOXES, "RESP_CARRIER", ...MAIN], ghost: [], view: [.1, -1, .4], fit: ["MAIN_pcb", "PI5_F"],
  move: [["LEAD_PIGTAIL_20V", "MAIN_plug_env.4"], ["LEAD_SPK_R", "MAIN_plug_env.1"], ["LEAD_SPK_L", "MAIN_plug_env.6"], ["LEAD_TOUCH", "MAIN_plug_env.5"], ["LEAD_RADAR", "MAIN_plug_env.0"], ["LEAD_BME680", "MAIN_plug_env.2"], ["LEAD_VEML", "MAIN_plug_env.3"], ["LEAD_DSI"], ["LEAD_PI_POWER", "MAIN_J2_plug_env"]].map(n => ({n, from: [0, -28, 0], c: "lead", hide: true})),
  marks: [["1", [0, -53, -55]], ["2", [-39, -53, -55]], ["3", [38.7, -53, -55]], ["4", [12.8, -53, -50]], ["5", [-39.8, -53, -41]], ["6", [-30.5, -58, -41]], ["7", [-.7, -58, -40]], ["8", [9, -82, -118]], ["9", [21.6, -38, -72]]],
  table: [["1", "20 V, the middle 2-way socket"], ["2", "right speaker"], ["3", "left speaker"], ["4", "touch"], ["5", "radar"], ["6", "BME680"], ["7", "light sensor"], ["8", "display ribbon"], ["9", "Pi power"]]},
 {s: "Join", t: "Stow the spare cable", need: ["2 cable ties"],
  do: ["Pi power: one upright loop behind its plug, tied.", "USB: a flat roll, 17 × 25 mm, round the left speaker's lead, on edge behind the left box. Tie it loosely through the slot in the base."],
  base: [...UNIT, "RESP_CARRIER", ...MAIN, "MAIN_J2_plug_env", "RESP_usbc_plug_env", "LEAD_MIC_L", "LEAD_MIC_R"], ghost: ["HOUSING_F_front"], view: [.4, -1, .3], fit: ["MAIN_pcb", "PI5_F", "SPKBOX_L"],
  move: [{n: ["LEAD_PI_POWER"], from: [0, -25, 0], c: "lead"}, {n: ["LEAD_USB_RESP"], from: [0, -25, 0], c: "lead"}],
  marks: [["Pi power", [14, -90, -78]], ["USB", [62, -86, -92]]]},
 {s: "Close", t: "Power test", need: ["charger"],
  do: ["Charger in. Electronics page, Fit in the unit: Speakers, then Check again.", "Each speaker plays on its own side; every sensor and the ReSpeaker are listed. Charger out."],
  warn: "PLA build: short tests only, it softens in the heat.", link: EL,
  base: [...UNIT, ...DISPLAY, ...MAIN, "HOUSING_F_front"], view: [-.35, .9, .25], move: []},
 {s: "Close", t: "Door and feet", need: ["4 M3 × 8", "4 feet"],
  do: ["Unit on its face, on a cloth. Door on: the magnets hold it.", "Four screws from below, then the feet."],
  warn: "To open it later, use the hollows at the back of the base. Never pull at the grommet.",
  base: [...UNIT, ...DISPLAY, ...MAIN, "HOUSING_F_front"], view: [.5, -.75, -.38],
  move: [{n: ["HOUSING_F_door", "GROMMET_usbc_F"], from: [0, -55, 0]}, {f: "b3", p: at(DOORS, up(.5)), d: UP}, {n: ["FOOT_FL", "FOOT_FR", "FOOT_RL", "FOOT_RR"], from: up(-25), c: "dark"}]},
];

const NAMES = {HOUSING_F_front: "Shell", HOUSING_F_plate: "Screen plate", SLAB_frame: "Display frame", HOUSING_F_door: "Door", FLOOR_PLATE: "Base plate", SPKBOX_R: "Right speaker box", SPKBOX_L: "Left speaker box",
 RESP_CARRIER: "Carrier", HOUSING_F_cap: "Cap", CRADLE_5807: "Inlet cradle", RADAR_HOLDER: "Radar holder", BME_HOOD: "BME680 hood", GROMMET_usbc_F: "Grommet", MIC_CLAMP_L: "Left microphone clamp", MIC_CLAMP_R: "Right microphone clamp",
 TOUCH_CLIP_L: "Left touch clip", TOUCH_CLIP_R: "Right touch clip", LCD_glass: "Display", LCD_board: "Display board", PI5_F: "Raspberry Pi 5", PI5_F_cooler: "Pi cooler", PD_5807_env: "Inlet board", PIPWR_a_env: "90° adapter", USBA_plug_env: "USB-A plug",
 RESP_pcb: "ReSpeaker", RESP_top_env: "ReSpeaker", RESP_mic_env: "ReSpeaker", RESP_usbc_plug_env: "USB-C plug", MAIN_pcb: "Main board", MAIN_low: "Main board", MAIN_tall: "Main board", MAIN_conn: "Main board", MAIN_PS1: "Power module",
 MAIN_J2_plug_env: "Pi power plug", TOUCH_PCB: "Touch board", TOUCH_components_env: "Touch board", MIC_strip_L_env: "Left microphone strip", MIC_strip_R_env: "Right microphone strip", VEML_env: "Light sensor", BME680_env: "BME680",
 FOAM_bme_env: "2 mm foam", FOAM_bme_top_env: "0.5 mm foam", LD2410C_env_F: "Radar", SPK_L: "Left driver", SPK_R: "Right driver", FOAM_spk_L_env: "Driver's foam", FOAM_spk_R_env: "Driver's foam",
 FOOT_FL: "Foot", FOOT_FR: "Foot", FOOT_RL: "Foot", FOOT_RR: "Foot", LEAD_PIGTAIL_20V: "20 V lead", LEAD_GPIO_A1: "Pi lead, pins 1, 3, 5", LEAD_GPIO_A2: "Pi lead, pins 7 to 16", LEAD_GPIO_B: "Pi lead, pins 35 to 40", LEAD_VEML: "Light sensor lead",
 LEAD_BME680: "BME680 lead", LEAD_LCD_5V: "Display power lead", LEAD_PI_POWER: "Pi power cable", LEAD_DSI: "Display ribbon", LEAD_MIC_L: "Left microphone lead", LEAD_MIC_R: "Right microphone lead", LEAD_USB_RESP: "ReSpeaker USB cable",
 LEAD_TOUCH: "Touch lead", LEAD_RADAR: "Radar lead", LEAD_SPK_L: "Left speaker lead", LEAD_SPK_R: "Right speaker lead", SCREWS_M2x6_env: "M2 × 6", MAIN_plug_env: "Plug",
 b3: "M3 × 8", c3: "M3 × 5", c25: "M2.5", i3: "M3 insert", i25: "M2.5 insert", mag2: "Magnet Ø8 × 2", mag1: "Magnet Ø8 × 1", drill: "1.6 drill", h13: "1 × 3 plug", h25: "2 × 5 plug", h23: "2 × 3 plug", usb: "ReSpeaker USB cable"};
