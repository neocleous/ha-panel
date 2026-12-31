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
const C3 = [[47.5, -12.8, 6.57], [-47.5, -12.8, 6.57], [47.5, -12.8, -61.43], [-47.5, -12.8, -61.43]], C3WAY = [[[0, -24, 0]], [[0, -24, 0]], [[5, -24, 24], [0, -7, 0]], [[-5, -24, 24], [0, -7, 0]]];
const HELD = 60, AWAY = [0, 0, 180], BENCH = [0, 110, -140, -90, 0, 0];       // the display held in front of the unit, a loose plug pointing to the back, the display on its face in front of the unit
const neg = v => v.map(c => -c);

// Groups of bodies
const BASE = ["FLOOR_PLATE"], PI5 = ["PI5_F", "PI5_F_cooler"], PIP = ["PI_ADAPTER", "USBA_plug_env"], PIC = ["USBA_plug_env", "LEAD_PI_POWER@back", "LEAD_USB_RESP@back", ["RESP_usbc_plug_env", [-9, -136.5, -98, 0, 0, 180]]], INLET = ["CRADLE_5807", "PD_5807_env"];
const LOWER = [...BASE, ...PI5, ...PIP, ...INLET], LOW = [...BASE, ...PI5, ...INLET], BOXES = ["SPKBOX_L", "SPKBOX_R", "SPK_L", "SPK_R"];
const LCD = ["LCD_glass", "LCD_board"], RESP = ["RESP_pcb", "RESP_top_env", "RESP_mic_env"];
const MAIN = ["MAIN_pcb", "MAIN_low", "MAIN_tall", "MAIN_conn", "MAIN_PS1"];
const DISPLAY = [...LCD, "SLAB_frame", "RESP_CARRIER", ...RESP];
const TOUCH = ["TOUCH_PCB", "TOUCH_components_env", "TOUCH_CLIP_L", "TOUCH_CLIP_R"], RADAR = ["RADAR_HOLDER", "LD2410C_env_F"];
const CAPS = ["HOUSING_F_cap", "MIC_CLAMP_L", "MIC_CLAMP_R", "MIC_strip_L_env", "MIC_strip_R_env", "VEML_env"];
const HOOD = ["BME680_env", "BME_HOOD"];
const PIL = ["LEAD_GPIO_A1", "LEAD_GPIO_A2", "LEAD_GPIO_B"], CAPUP = {n: CAPS, at: [0, 0, 30]}, SIDE = [CAPUP, "LEAD_MIC_L@side", "LEAD_MIC_R@side"], q = (l, p) => l.map(n => n + "@" + p);
const TRAIL = q(["LEAD_PIGTAIL_20V", "LEAD_SPK_L", "LEAD_SPK_R"], "back"), INSIDE = q(["LEAD_TOUCH", "LEAD_RADAR", "LEAD_BME680", "LEAD_VEML"], "back"), PLUGGED = ["LEAD_PIGTAIL_20V", "LEAD_SPK_R", "LEAD_SPK_L", "LEAD_TOUCH", "LEAD_RADAR", "LEAD_BME680", "LEAD_VEML", "LEAD_DSI", "LEAD_PI_POWER"];
const COILS = ["LEAD_MIC_L_coil", "LEAD_MIC_R_coil"], SHELL = ["HOUSING_F_front", "HOUSING_F_plate"], MODULE = [...DISPLAY, ...MAIN], fro = (n, o) => ({n, at: o});
const N3 = d => [.115 * d, .301 * d, .947 * d], M3 = (d, f = 0) => [.927 * d + 5.8 * f, -.367 * d + 4.9 * f, .078 * d - 1.5 * f];     // the BME680's tray: along the hood's pins, toward the middle
const UNIT = [...LOWER, ...BOXES, "HOUSING_F_plate", ...HOOD, ...TOUCH, ...RADAR, ...CAPS];
const m2 = (...n) => n.map(i => "SCREWS_M2x6_env." + i);
const FI = [.55, .75, .38], BI = [.45, -.8, .45], BACK = [.08, -1, .28];
const BUILD = ["HA panel build", "https://claude.ai/artifact/H3KpwaGfybVUUUYroaykwQ"];
const EL = ["Electronics page", "https://claude.ai/artifact/8RJGBsVPPSDXNigAoCBctf"];

/* A step: s section, t title, need, do, warn, table, link;
   base  bodies already there: "name" or ["name", offset]; ghost  see-through bodies
         "LEAD_X@back" is a lead in one of its places (wires.js); {n, at} moves a group as one
   also  bodies that are there but not drawn: ../check.mjs and ../motion.mjs count them as in the way
   glass bodies drawn half see-through, so that what is under them shows
   move  what this step adds, in order. n bodies, f fastener kind with p seats and d its way in, from  where it starts,
         via  points between, st  a lead's places one after the other, c colour (b second part; leads keep their own), w  "same" plays it together with the one before
   view  direction to look from; a move can have its own view and fit (bodies at home, or points): the picture turns there when it begins
   fit  bodies to fill the picture with; marks  [text, point, number of the move from which it shows]
   After any change run ../motion.mjs: no part may pass through another           */
const STEPS = [
 {s: "Prepare", t: "Inserts: base and boxes", need: ["14 M3 inserts", "4 M2.5 inserts", "4.0 drill"],
  do: ["Open the holes in the boxes' floors with the drill, by hand.", "Melt the inserts in straight and flush. M2.5 go in the four Pi posts."],
  warn: "On the box fronts, none may stand above its pad.",
  base: ["FLOOR_PLATE", ["SPKBOX_L", up(75)], ["SPKBOX_R", up(75)]], view: FI,
  move: [{f: "i25", p: PI, d: DOWN}, {f: "i3", p: at([[3.95, -98.7, -115.66], [-4.05, -98.7, -115.66]], up(3.35)), d: DOWN, w: "same"},
   {f: "i3", p: at([[50.2, -27.91, -93.8], [85.7, -27.91, -93.8], [-55.3, -27.91, -93.8], [-90.8, -27.91, -93.8]], add(up(75), fwd(3.8))), d: REAR},
   {f: "i3", p: at([[50.2, -35, -128.58], [85.7, -35.29, -128.52], [-55.3, -35, -128.58], [-90.8, -35.29, -128.52]], add(up(75), fwd(3.8))), d: REAR, w: "same"},
   {f: "i3", p: at([[48.45, -42.03, -130.41], [61.45, -72.32, -123.82], [-53.55, -42.03, -130.41], [-74.55, -65.48, -125.27]], up(75 - 3.3)), d: UP, view: [.5, .55, -.65]}],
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

 {s: "Base", t: "Raspberry Pi", need: ["4 M2.5 × 6", "90° adapter", "Pi power cable"],
  do: ["Cooler on, microSD card in.", "Adapter into the power socket, its opening toward the left speaker. Power cable into the adapter: it cannot go in later.", "Then all of it straight down onto the posts."],
  base: BASE, view: [.35, -.85, .5], fit: ["FLOOR_PLATE", "PI5_F"],
  move: [{n: PI5, from: up(45), via: [up(45), up(45)], slow: 4, show: true}, {n: ["PI_ADAPTER"], from: add(up(45), fwd(-30)), via: [up(45), up(45)], slow: 4, c: "b", w: "same"}, {n: ["LEAD_PI_POWER@back"], from: add(up(45), [48, 0, 0]), via: [add(up(45), [48, 0, 0]), up(45)], slow: 4, w: "same"},
   {f: "c25", p: at(PI, up(1.4)), d: DOWN, far: 80, view: [.25, -.45, 1]}],
  marks: [["power", [-33, -96, -108], 3]]},
 {s: "Base", t: "ReSpeaker's USB cable", need: ["flat USB cable", "Kapton"],
  do: ["The USB-A plug goes in the lower blue port, beside Ethernet. Its cable must leave toward the back; if not, use the S3J-T2G cable.",
   "Kapton on the plug's bare back. Fold the cable at 45°, 6.6 mm behind the sleeve: straight up, free part away from Ethernet. Tape the fold, plug in."],
  warn: "Fold the cable only once.",
  base: [...BASE, ...PI5, "PI_ADAPTER", "LEAD_PI_POWER@back"], view: [.8, -.7, .45], fit: ["PI5_F", "USBA_plug_env", "PI_ADAPTER"],
  move: [{n: ["USBA_plug_env", "LEAD_USB_RESP@back"], from: fwd(-35)}],
  marks: [["USB-A", [46, -62, -108]]]},
 {s: "Base", t: "Inlet board", need: ["2 M3 × 8", "2 M2 × 6"],
  do: ["Cradle onto its posts, two M3.", "Board down in front of the cradle, then back under its roof. Two M2 straight down through the slots in the roof. Stop when the heads touch."],
  warn: "No component may lie under a head.",
  base: [...BASE, ...PI5, ...PIC, "PI_ADAPTER"], view: [.55, -.65, .75], fit: ["CRADLE_5807", "b3", ...m2(4, 5)],
  move: [{n: ["CRADLE_5807"], from: up(35)}, {f: "b3", p: at(CRADLE, up(-.75)), d: DOWN, far: 40}, {n: ["PD_5807_env", "LEAD_PIGTAIL_20V@back"], from: add(fwd(7), up(35)), via: [fwd(7)], c: "b"}, {n: m2(4, 5), from: up(40), c: "screw", view: [-.55, -.35, .9]}], glass: ["PD_5807_env"]},
 {s: "Base", t: "Speaker drivers", need: ["8 M3 × 8", "hot-melt"],
  do: ["Lead out through the rear hole, 35 mm left inside.", "Driver in on its foam: lean it back, top edge with the tabs in first, then swing the bottom in. Tighten the four screws in turn.",
   "Hot-melt the rear hole from outside. Then contacts into the housing: red-marked wire over the square pad."],
  link: EL, base: [], ghost: ["SPKBOX_L", "SPKBOX_R"], view: [.8, .5, .35],
  move: [{n: ["SPK_L"], from: [.9, 48, -9, 40, 20, -15], via: [[1, 24, -4, 38, 18, -15], [1, 16.4, -1.9, 28, 13, -10], [.2, 8.2, -2.1, 8, 13, -4], [.1, 6.5, -2.1, 6, 10, -1]], slow: 3},
   {n: ["SPK_R"], from: [-.9, 48, -9, 40, -20, 15], via: [[-1, 24, -4, 38, -18, 15], [-1, 16.4, -1.9, 28, -13, 10], [-.2, 8.2, -2.1, 8, -13, 4], [-.1, 6.5, -2.1, 6, -10, 1]], slow: 3, w: "same"},
   {n: ["LEAD_SPK_L_in"], on: 0, slow: 3, w: "same"}, {n: ["LEAD_SPK_R_in"], on: 1, slow: 3, w: "same"},
   {f: "b3", p: at(DRV, fwd(-.8)), d: REAR, far: 50}],
  marks: [["rear hole", [59.7, -80, -101]], ["rear hole", [-64.6, -80, -101]]]},
 {s: "Base", t: "Boxes onto the base", need: ["4 M3 × 8"],
  do: ["Right box: straight down.", "Left box: set it down 50 mm in front, slide it back over the USB plug.", "Screws from below."],
  warn: "Nothing may press on the USB plug or its cable.",
  base: [...LOWER, ...PIC, "LEAD_PIGTAIL_20V@back"], view: [.9, .55, .45], fit: ["FLOOR_PLATE", ...BOXES],
  move: [{n: ["SPKBOX_R", "SPK_R", "LEAD_SPK_R@back"], from: up(60)}, {n: ["SPKBOX_L", "SPK_L", "LEAD_SPK_L@back"], from: add(fwd(50), up(40)), via: [fwd(50)], slow: 2}, {f: "b3", p: at(FLOOR, up(.5)), d: UP, view: [.6, .5, -.75]}]},
 {s: "Base", t: "Radar onto its holder", need: ["2 M2 × 6", "1 cable tie"],
  do: ["Antenna side toward the holder's three feet. Stop when the heads touch.", "Tie the lead in the top slot, 10 mm slack behind the radar."],
  base: ["RADAR_HOLDER"], view: BI, fit: ["RADAR_HOLDER"], move: [{n: ["LD2410C_env_F", "LEAD_RADAR@back"], from: fwd(-28)}, {n: m2(8, 10), from: fwd(-32), c: "screw"}],
  marks: [["tie here", [20.5, -31, -84]]]},

 {s: "Display", t: "Carrier onto the display", need: ["4 M2.5 × 5"],
  do: ["Display face down, ribbon connector on your right.", "Carrier on, arrow toward the top."], warn: "It also fits upside down.",
  base: LCD, view: BI, move: [{n: ["RESP_CARRIER"], from: [0, -40, 0]}, {f: "c25", p: [[39, -17.2, -2.93], [-19, -17.2, -2.93], [39, -17.2, -51.93], [-19, -17.2, -51.93]], d: OUT, far: 66}],
  marks: [["top", [-2.5, -4, 36]], ["ribbon connector", [72, -4, -27]]]},
 {s: "Display", t: "Display into its frame", need: [],
  do: ["In from the front, glass flat on the ledge.", "The frame's wider border goes on the right-speaker side. It stays loose for now."],
  base: ["SLAB_frame"], view: FI, move: [{n: [...LCD, "RESP_CARRIER"], from: [0, 60, 0]}], marks: [["wider border", [-103, 0, -27]]]},
 {s: "Display", t: "Microphone leads", need: ["soldering iron"],
  do: ["All loose on the bench. Lay each strip in the cap once and mark the edge that faces the screen. Take it out, solder its lead on.", "ReSpeaker upside down, its own two microphones off. Left strip's lead to the pads marked L, right strip's to R. L, R and the pads may lie the other way round than drawn: go by your marks.", "Beep every wire."],
  warn: "Before the ReSpeaker goes onto the carrier: the carrier covers these pads.", link: EL,
  table: [["Strip", "Wire", "ReSpeaker"], ["1", "red mark", "pad 1"], ["2", "black", "pad 4, bridged to 6"], ["3", "white mark", "pad 2"], ["4", "grey mark", "pad 5"], ["5", "orange mark", "pad 3"]],
  base: ["RESP_pcb", "RESP_top_env", "RESP_pads", {n: ["MIC_strip_L_env", "MIC_strip_R_env"], at: [0, 0, 30]}], view: [-.12, 1, -.35],
  move: [{n: ["LEAD_MIC_L"], st: ["free", "tosolder"], fit: [[38, -20, 72], [-42, -20, 46]]}, {n: ["LEAD_MIC_R"], st: ["free", "tosolder"], w: "same"},
   {n: ["LEAD_MIC_L"], st: ["tosolder", "side"], fit: [[46, -22, -16], [24, -22, -40]]}, {n: ["LEAD_MIC_R"], st: ["tosolder", "side"], fit: [[-45, -22, -16], [-23, -22, -40]]},
   {n: ["RESP_bridge"], from: [0, 14, 0], c: "own", fit: [[44, -20, 74], [-42, -20, -48]]}],
  marks: [["left strip", [24, -18, 75]], ["right strip", [-29, -18, 75]], ["L", [36.3, -21, -36]], ["R", [-34.7, -21, -36]]]},
 {s: "Display", t: "Microphones and light sensor", need: ["2 M2 × 6", "1 mm foam"],
  do: ["Foam gasket, 28 × 6 mm, on each strip: clear of the pads, a hole over the microphone.", "Cap upside down, the ReSpeaker beside it on its leads. Light sensor on its two pins, strips in, gasket down.", "Clamps: lug round the peg, finger under the sensor's edge."],
  warn: "Stop when the head touches, 0.7 mm proud. Deeper comes through the cap's top.",
  base: [{n: ["HOUSING_F_cap"], at: [0, 0, 30]}], view: [.12, .5, -1], fit: ["HOUSING_F_cap"],
  move: [{n: ["VEML_env"], from: add(up(-22), [0, 0, 30]), to: [0, 0, 30], c: "b"}, {n: ["MIC_strip_L_env", "MIC_strip_R_env"], from: add(up(-22), [0, 0, 30]), to: [0, 0, 30], c: "b"}, {n: ["LEAD_MIC_L@side", "LEAD_MIC_R@side", "RESP_pcb", "RESP_top_env"], from: up(-22), w: "same", c: "own"},
   {n: ["MIC_CLAMP_L", "MIC_CLAMP_R"], from: add(up(-30), [0, 0, 30]), to: [0, 0, 30]}, {n: m2(2, 7), from: add(up(-36), [0, 0, 30]), to: [0, 0, 30], c: "screw", fit: [[44, -20, 66], [-50, -20, 66], [-3, -40, 62]]}],
  marks: [["light sensor", [-2.5, -46, 66], 0], ["left", [36, -9, 66], 1], ["right", [-42, -9, 66], 1]]},
 {s: "Display", t: "ReSpeaker", need: ["2 M2 × 6"],
  do: ["Turn it over: microphone leads behind it and up over its top edge, USB-C socket toward the left speaker.", "Stop when the heads touch."], warn: "No component may lie under a head. No lead between the board and its two posts.",
  base: [...LCD, "SLAB_frame", "RESP_CARRIER"], view: BI, glass: ["RESP_top_env"], fit: ["RESP_CARRIER", "LCD_board"],
  move: [{n: [...RESP, "LEAD_MIC_L@side", "LEAD_MIC_R@side"], from: [0, -40, 0], c: "own"}, {n: CAPS, from: [0, -40, 30], to: [0, 0, 30], w: "same", c: "own"}, {n: m2(1, 9), from: [0, -58, 0], c: "screw"}],
  marks: [["USB-C", [47, -26, -20]]]},
 {s: "Display", t: "Display ribbon", need: ["200 mm ribbon", "steel ruler"],
  do: ["Contacts must be on the same face at both ends.", "Wide end into the display, contacts away from its board. Mark it at the connector's mouth and where the stiff end stops. Take it out.",
   "Fold at the distances below, from the mouth mark; between rows, use the longer. Free part always toward the middle: 1st down along the display, 2nd back toward the door, 3rd straight down.", "Plug in, close the latch."],
  warn: "Fold once only. Stiff end more than 3.8 mm past the mark: stop.",
  table: [["Stiff end past mark", "1st, 45°", "2nd, 45°", "3rd, 39°"], ["up to 1.5", "15.5", "24.7", "70.5"], ["2.5", "16.5", "25.8", "72.6"], ["3.3", "17.3", "26.6", "74.2"], ["3.8", "17.8", "27.1", "75.2"]],
  base: [...DISPLAY, ...SIDE], view: [.75, -.75, .3], fit: ["RESP_CARRIER", "LCD_board"], move: [{n: ["LEAD_DSI@side"], from: [25, 0, 0], fit: ["RESP_CARRIER", "LCD_board", [80, -51, -84]]}],
  marks: [["1st", [48.1, -13, -17]], ["2nd", [47.2, -29, -47]], ["3rd", [60.5, -45.5, -24]]]},
 {s: "Display", t: "Display power lead", need: ["tape"],
  do: ["Onto the display's 4-pin header.", "Along the ReSpeaker's top edge, then straight down, 12 mm to the right-speaker side of centre. Tape it in two places."],
  base: [...DISPLAY, "LEAD_DSI@side", ...SIDE], view: BACK, fit: ["RESP_CARRIER", "LCD_board", "LEAD_LCD_5V"], move: [{n: ["LEAD_LCD_5V@hang"], from: [0, -30, 0]}], marks: [["4-pin header", [31, -17, -1]]]},
 {s: "Display", t: "Main board", need: ["4 M3 × 8"],
  do: ["Microphone leads out over the top, ribbon out on the left-speaker side, power lead flat in the gap in the power module's pins.", "Start all four screws by hand. Then tape the cap to the board's back."],
  warn: "No lead may be pinched under the board.",
  base: [...DISPLAY, "LEAD_DSI@side", "LEAD_LCD_5V@hang", ...SIDE], view: BI, fit: ["LCD_glass"], move: [{n: [...MAIN, ...q(PIL, "hang")], from: [0, -45, 0]}, {f: "b3", p: POSTS, d: OUT, far: 88}]},

 {s: "Shell", t: "Grommet", need: ["2 M2 × 6"],
  do: ["From outside, sleeve through the opening, lugs in first, then down flat. Screws from inside; stop when the heads touch."],
  base: [], ghost: ["HOUSING_F_door"], view: [.55, -.7, .4], fit: ["GROMMET_usbc_F", ...m2(3, 6)], move: [{n: ["GROMMET_usbc_F"], from: [0, -36, 11], via: [[0, -25.5, 6, -12, 0, 0], [0, -1, 2.5, 8, 0, 0]], slow: 2}, {n: m2(3, 6), from: [0, 13, 22.5], c: "screw", view: [.5, .75, .55]}]},
 {s: "Shell", t: "BME680", need: ["1 M2 × 6", "2 mm foam", "0.5 mm foam"],
  do: ["Lead down through the tray's slot; plug the slot with 2 mm foam. Board into the tray.", "Foam: 21 × 16 mm of the 2 mm on the board, 21 × 9 mm of the 0.5 mm on top.", "Hood: in from the middle, just above its two pins, then down onto them. Stop when the head touches."],
  base: [], ghost: ["HOUSING_F_front"], view: [1, -.45, .4], fit: ["BME_HOOD", "BME680_env", ...m2(0)],
  move: [{n: ["BME680_env", "LEAD_BME680@back"], from: M3(32, 1), via: [M3(0, 1)], c: "b", slow: 1.5}, {n: ["FOAM_bme_env", "FOAM_bme_top_env"], from: add(M3(32, 1), N3(2)), via: [add(M3(0, 1), N3(2)), N3(2)], c: "dark", slow: 1.5}, {n: ["BME_HOOD"], from: add(M3(38), N3(2.6)), via: [N3(2.6)], slow: 1.5}, {n: m2(0), from: [27.8, -11, 2.3], c: "screw"}]},
 {s: "Shell", t: "Screen plate", need: ["4 M3 × 8"],
  do: ["Shell on its back. Plate straight down onto the two pegs.", "Start all four by hand, bottom two first. Tighten in turn."], warn: "It must not rock.",
  base: ["HOUSING_F_front"], view: FI, move: [{n: ["HOUSING_F_plate"], from: [0, 50, 0]}, {f: "b3", p: PLATE, d: IN, far: 82}]},
 {s: "Shell", t: "Shell over the base", need: [],
  do: ["Loose plugs over the boxes, out toward the back.", "Shell forward, the door frame's lower edge against the backs of the boxes. Straight down, then slide back until it stops."], warn: "Don't catch a lead. Don't force it.",
  base: [...LOWER, ...BOXES, ...PIC, ...TRAIL], view: [-.6, -.72, .42], fit: ["FLOOR_PLATE", "HOUSING_F_front"],
  move: [{n: ["HOUSING_F_front", "HOUSING_F_plate", ...HOOD, "LEAD_BME680@back"], from: add(up(95), [0, 1.6, 0]), via: [[0, 1.6, 0]], slow: 2}]},
 {s: "Shell", t: "Boxes to the screen plate", need: ["2 M3 × 8"],
  do: ["Through the door opening, key leaning 10° toward the middle."], warn: "Won't start? Pull the shell 1 mm forward and slide it back.",
  base: [...LOWER, ...BOXES, "HOUSING_F_plate"], ghost: ["HOUSING_F_front"], also: [...HOOD, ...PIC, ...TRAIL], view: [.3, -.9, .75], fit: ["SPKBOX_L", "SPKBOX_R"],
  move: [{f: "b3", p: [[56.37, -16.7, -61.18], [-61.49, -16.7, -61.18]], d: null, ds: [[.174, .963, -.205], [-.174, .963, -.205]], far: 45}]},
 {s: "Shell", t: "Touch board", need: ["2 M3 × 8"],
  do: ["Lead first, in through the screen opening, flat side forward. Then straight down behind the front wall, to the bottom.", "Clips: down beside the board, then outward onto its edge. Right clip with its slot high, left clip with its slot low. Use the key's short arm."],
  base: [...LOWER, "HOUSING_F_plate"], ghost: ["HOUSING_F_front", "SPKBOX_L", "SPKBOX_R"], also: ["SPK_L", "SPK_R", ...HOOD, ...TRAIL, "LEAD_BME680@back"], view: [.6, .75, .4], fit: ["TOUCH_PCB", "HOUSING_F_plate"],
  move: [{n: ["TOUCH_PCB", "TOUCH_components_env"], from: [0, 60, 80], via: [[0, 9, 80], [0, -2, 4.5]], slow: 3},
   {n: ["LEAD_TOUCH"], st: [{a: {p: [2, -60, -34], r: AWAY}, b: {d: [0, 60, 80]}, mid: [[2, -46, -30], [4, -20, -26], [8, 22, -8], [9.2, 36, 0], [9.4, 41.4, -4]]}, {a: {p: [2, -110, -60], r: AWAY}, b: {d: [0, 9, 80]}, mid: [[2, -94, -50], [4, -62, -34], [9, -30, -12], [9.4, -13, -5], [9.4, -9.6, -9]]}, {a: {p: [2, -140, -76], r: AWAY}, b: {d: [0, -2, 4.5]}, mid: [[2, -122, -68], [4, -80, -61], [8, -42, -62], [9.4, -22.5, -75], [9.4, -20.4, -84]]}, "back"], slow: 3, w: "same"},
   {n: ["TOUCH_CLIP_R"], from: add([8, 0, 0], add(fwd(-14), up(26))), via: [[8, 0, 0]], c: "b", slow: 1.5, view: [.3, -.8, .75]}, {f: "b3", p: [[-43, -30.5, -98.1]], d: [-1, 0, 0]}, {n: ["TOUCH_CLIP_L"], from: add([-8, 0, 0], add(fwd(-14), up(26))), via: [[-8, 0, 0]], c: "b", slow: 1.5}, {f: "b3", p: [[38, -31.8, -104]], d: [1, 0, 0]}],
  marks: [["right", [-52, -30, -84], 2], ["left", [47, -30, -84], 4]]},
 {s: "Shell", t: "Radar holder", need: ["1 M3 × 8"],
  do: ["In through the door opening, straight onto the back of the touch board until all three feet touch.", "Screw into the left box: snug, not hard."],
  base: [...LOWER, ...TOUCH], ghost: ["HOUSING_F_front", "SPKBOX_L", "SPKBOX_R"], also: ["HOUSING_F_plate", "SPK_L", "SPK_R", ...HOOD, "LEAD_TOUCH@back"], view: [-.35, -.8, .6], fit: ["TOUCH_PCB", ...RADAR],
  move: [{n: [...RADAR, "LEAD_RADAR@back"], from: [0, -50, 25], via: [fwd(-18)], slow: 1.5}, {f: "b3", p: [[34.05, -25, -82.3]], d: [1, 0, 0], far: 17}]},
 {s: "Shell", t: "Cap", need: ["4 M3 × 8"],
  do: ["Lay the display on its face in front of the unit; the cap stays on its leads.", "Cap end first through the screen opening. Stand it up inside, lower end 20° toward the door. Push it up through the middle of the top opening.", "Level it, lower it onto its seat, the light sensor's lead hanging inside. Screws from inside; stop when the heads touch."],
  base: [...LOWER, ...BOXES, ...TOUCH, ...RADAR, "HOUSING_F_plate", {n: [...DISPLAY, ...MAIN, "LEAD_DSI@curl", "LEAD_LCD_5V@hang", ...q(PIL, "hang")], at: BENCH, pv: [0, 0, 0]}], ghost: ["HOUSING_F_front"], also: HOOD, view: [.95, .35, .4], fit: ["HOUSING_F_front", "HOUSING_F_plate", "LCD_glass"],
  move: [{n: CAPS, cap: true, slow: 5}, {n: ["LEAD_MIC_L"], mic: 1, slow: 5, w: "same"}, {n: ["LEAD_MIC_R"], mic: -1, slow: 5, w: "same"}, {f: "b3", p: CAP, d: UP, view: [.35, -.9, -.3], fit: ["HOUSING_F_cap"]}]},

 {s: "Join", t: "USB cable and leads", need: ["Kapton"],
  do: ["Hold the display in front of the opening.", "USB cable: fold it once at 39°, 15 mm behind the USB-C sleeve, straight down, free part toward the middle. Tape the fold. Out through the opening and into the ReSpeaker.",
   "Pi leads and display power into the lower notches, plugs through first. A: 3 and 6 wires, display power. B: 4 wires.", "Ribbon in on the left-speaker side. Microphone leads in the upper notches, C."],
  base: [...LOWER, "HOUSING_F_plate", fro(MODULE, [0, HELD, 0]), ...CAPS, "LEAD_MIC_L@front", "LEAD_MIC_R@front"], ghost: ["HOUSING_F_front", "SPKBOX_L", "SPKBOX_R"], also: [...TOUCH, ...RADAR, ...HOOD], view: [.8, -.62, .42], fit: ["HOUSING_F_plate"],
  move: [{n: ["LEAD_USB_RESP"], st: ["back", "turn", "inside", "through", "beside", "front"], slow: 4}, {n: ["RESP_usbc_plug_env"], from: [-9, -136.5, -98, 0, 0, 180], via: [[-20, -75, -24], [-14, -20, -20], [8, 20, 0], [8, HELD, 0]], to: [0, HELD, 0], slow: 4, w: "same"},
   {n: ["LEAD_GPIO_A1"], st: ["held", "aim", "thru", "front"], slow: 2, view: [.3, -.8, .3]}, {n: ["LEAD_GPIO_A2"], st: ["held", "aim", "thru", "front"], slow: 2}, {n: ["LEAD_LCD_5V"], st: ["held", "aim", "thru", "front"], slow: 2}, {n: ["LEAD_GPIO_B"], st: ["held", "aim", "thru", "front"], slow: 2},
   {n: ["LEAD_DSI"], st: ["held", "loop"], view: [.85, -.55, .3]}, {n: ["LEAD_DSI"], run: [0, 1], slow: 2}],
  marks: [["A", [-19, -10, -64]], ["B", [7, -10, -64]], ["C", [-29.5, -10, 9]], ["C", [31.5, -10, 11]]]},
 {s: "Join", t: "Display into the shell", need: ["4 M3 × 5", "2.5 key"],
  do: ["Ribbon on edge, on the left-speaker side.", "Push straight in, drawing the USB cable back through the door opening. Stop 15 mm short and look from behind: nothing pinched, ribbon not under the board. Push home.",
   "Four screws from behind, through the door opening: just outside the main board's corners, through the screen plate, into the display."],
  warn: "From now on never hold the unit by the display frame.",
  base: [...LOWER, "HOUSING_F_plate", ...CAPS], ghost: ["HOUSING_F_front", "SPKBOX_L", "SPKBOX_R"], also: [...TOUCH, ...RADAR, ...HOOD], view: [.8, -.6, .4], fit: ["HOUSING_F_plate", "RESP_CARRIER"],
  move: [{n: [...MODULE, "RESP_usbc_plug_env"], from: [0, HELD, 0], slow: 3, c: "own"}, {n: ["LEAD_USB_RESP"], run: [HELD, 0], slow: 3, w: "same"}, ...["LEAD_GPIO_A1", "LEAD_GPIO_A2", "LEAD_GPIO_B", "LEAD_LCD_5V"].map(n => ({n: [n], run: [HELD, 0], slow: 3, w: "same"})),
   {n: ["LEAD_DSI"], run: [1, 2], slow: 3, w: "same"}, {n: ["LEAD_MIC_L"], run: [HELD, 0], slow: 3, w: "same"}, {n: ["LEAD_MIC_R"], run: [HELD, 0], slow: 3, w: "same"},
   {f: "c3", p: C3, d: OUT, ways: C3WAY, slow: 2, view: [.33, -1, .2], fit: [[72, -12, 20], [-72, -12, 20], [72, -12, -72], [-72, -12, -72]]}],
  marks: C3.map((p, i) => ["screw", add(p, [i % 2 ? -14 : 14, -4, 0]), 9])},
 {s: "Join", t: "Coil the microphone leads", need: ["tape"],
  do: ["Draw each loop out over the main board. Three turns, 19 mm across, taped. Push them back up behind the screen plate, one each side of the light sensor's lead."],
  base: [...UNIT, "RESP_CARRIER", ...MAIN, "RESP_usbc_plug_env", "LEAD_VEML@back"], ghost: ["HOUSING_F_front"], also: [...LCD, "SLAB_frame", ...RESP, "LEAD_USB_RESP@slack", "LEAD_DSI@up"], view: [.3, -1, .35], fit: ["MAIN_pcb", "HOUSING_F_cap"],
  move: [{n: ["LEAD_MIC_L_coil"], st: ["out", "over", "behind", ""], slow: 2}, {n: ["LEAD_MIC_R_coil"], st: ["out", "over", "behind", ""], slow: 2}]},
 {s: "Join", t: "Plugs onto the Pi", need: [],
  do: ["Four plugs, by pin number and colour."], warn: "Each also fits turned round, and pins 2 and 4 carry 5 V. Check before you press.", link: EL,
  base: [...BASE, ...PI5, ...PIP], ghost: ["MAIN_pcb"], also: [...INLET, ...BOXES, ...SHELL, ...TOUCH, ...RADAR, ...MODULE], view: [.1, .55, .75], fit: ["LEAD_GPIO_A1", "LEAD_GPIO_B", "PI5_F_cooler"],
  move: ["LEAD_GPIO_A1", "LEAD_GPIO_A2", "LEAD_GPIO_B", "LEAD_LCD_5V"].map((n, i) => ({n: [n], st: ["hang", ""], show: true, ...(i ? {} : {fit: [[-70, -70, -118], [34, -70, -118], [-70, -20, -90], [34, -20, -130]]})})),
  table: [["Plug", "Pins", "Colour"], ["Main board 1 × 3", "1, 3, 5", "red at 1"], ["Main board 2 × 5", "7 to 16", "green at 8"], ["Main board 2 × 3", "35 to 40", "white at 35"], ["Display 1 × 3", "2, 4, 6", "red at 2, black at 6"]],
  marks: [["1, 3, 5", [-47, -38, -109]], ["7 to 16", [-22.7, -40, -105]], ["35 to 40", [10, -40, -105]], ["2, 4, 6", [-47, -20, -106]]]},
 {s: "Join", t: "Plugs onto the main board", need: [],
  do: ["Charger unplugged. In this order, each plug's mark to the board's mark.", "8, the ribbon: Pi connector nearest Ethernet, contacts toward the jack. Close its latch."],
  warn: "20 V on a speaker socket can destroy the board.", link: EL,
  base: [...LOWER, ...BOXES, "RESP_CARRIER", ...MAIN, ...TOUCH, ...RADAR, ...HOOD, ...PIL, "LEAD_LCD_5V"], ghost: ["HOUSING_F_front"], also: ["HOUSING_F_plate", ...CAPS, ...LCD, "SLAB_frame", ...RESP], view: [.1, -1, .4], fit: ["MAIN_pcb", "PI5_F"],
  move: PLUGGED.map(n => ({n: [n], st: n === "LEAD_DSI" ? ["up", ""] : n === "LEAD_PI_POWER" ? ["back", "swing", "near", "slack"] : ["back", "near", ""], show: true, slow: 2})),
  marks: [["1", [-8.6, -48, -58]], ["2", [-46.5, -48, -57]], ["3", [47, -48, -57]], ["4", [19.6, -48, -44]], ["5", [-48.5, -48, -36]], ["6", [-24, -52, -46]], ["7", [-9.5, -52, -40]], ["8", [2.5, -73, -99]], ["9", [31, -38, -68]]],
  table: [["1", "20 V, the middle 2-way socket"], ["2", "right speaker"], ["3", "left speaker"], ["4", "touch"], ["5", "radar"], ["6", "BME680"], ["7", "light sensor"], ["8", "display ribbon"], ["9", "Pi power"]]},
 {s: "Join", t: "Stow the spare cable", need: ["2 cable ties"],
  do: ["Pi power: one upright loop behind its plug, tied.", "USB: a flat roll, 17 × 25 mm, round the left speaker's lead, on edge behind the left box. Tie it loosely through the slot in the base."],
  base: [...UNIT, "RESP_CARRIER", ...MAIN, "RESP_usbc_plug_env", ...COILS, ...PIL, "LEAD_LCD_5V", ...PLUGGED.filter(n => n !== "LEAD_PI_POWER")], ghost: ["HOUSING_F_front"], also: [...LCD, "SLAB_frame", ...RESP], view: [.4, -1, .3], fit: ["MAIN_pcb", "PI5_F", "SPKBOX_L"],
  move: [{n: ["LEAD_PI_POWER"], st: ["slack", ""], show: true, slow: 2}, {n: ["LEAD_USB_RESP"], st: ["slack", ""], show: true, slow: 2}],
  marks: [["Pi power", [14, -90, -78], 0], ["USB", [62, -86, -92], 1]]},
 {s: "Close", t: "Power test", need: ["charger"],
  do: ["Charger in. Electronics page, Fit in the unit: Speakers, then Check again.", "Each speaker plays on its own side; every sensor and the ReSpeaker are listed. Charger out."],
  warn: "PLA build: short tests only, it softens in the heat.", link: EL,
  base: [...UNIT, ...DISPLAY, ...MAIN, "HOUSING_F_front"], view: [-.35, .9, .25], move: []},
 {s: "Close", t: "Door and feet", need: ["4 M3 × 8", "4 feet"],
  do: ["Unit on its face, on a cloth. Door on: the magnets hold it.", "Four screws from below, then the feet."],
  warn: "To open it later, use the hollows at the back of the base. Never pull at the grommet.",
  base: [...UNIT, ...MODULE, "HOUSING_F_front", ...PLUGGED, ...PIL, "LEAD_LCD_5V", "LEAD_USB_RESP", "RESP_usbc_plug_env"], view: [.5, -.75, .3],
  move: [{n: ["HOUSING_F_door", "GROMMET_usbc_F", ...m2(3, 6)], from: fwd(-55)}, {f: "b3", p: at(DOORS, up(.5)), d: UP, view: [.5, -.6, -.6]}, {n: ["FOOT_FL", "FOOT_FR", "FOOT_RL", "FOOT_RR"], from: up(-25), c: "dark"}]},
];

const NAMES = {HOUSING_F_front: "Shell", HOUSING_F_plate: "Screen plate", SLAB_frame: "Display frame", HOUSING_F_door: "Door", FLOOR_PLATE: "Base plate", SPKBOX_R: "Right speaker box", SPKBOX_L: "Left speaker box",
 RESP_CARRIER: "Carrier", HOUSING_F_cap: "Cap", CRADLE_5807: "Inlet cradle", RADAR_HOLDER: "Radar holder", BME_HOOD: "BME680 hood", GROMMET_usbc_F: "Grommet", MIC_CLAMP_L: "Left microphone clamp", MIC_CLAMP_R: "Right microphone clamp",
 TOUCH_CLIP_L: "Left touch clip", TOUCH_CLIP_R: "Right touch clip", LCD_glass: "Display", LCD_board: "Display board", PI5_F: "Raspberry Pi 5", PI5_F_cooler: "Pi cooler", PD_5807_env: "Inlet board", USBA_plug_env: "USB-A plug",
 RESP_pcb: "ReSpeaker", RESP_top_env: "ReSpeaker", RESP_mic_env: "ReSpeaker", RESP_pads: "Emptied microphone pads", RESP_bridge: "Solder bridge, pads 4 and 6", RESP_usbc_plug_env: "USB-C plug", MAIN_pcb: "Main board", MAIN_low: "Main board", MAIN_tall: "Main board", MAIN_conn: "Main board", MAIN_PS1: "Power module",
 TOUCH_PCB: "Touch board", TOUCH_components_env: "Touch board", MIC_strip_L_env: "Left microphone strip", MIC_strip_R_env: "Right microphone strip", VEML_env: "Light sensor", BME680_env: "BME680",
 FOAM_bme_env: "2 mm foam", FOAM_bme_top_env: "0.5 mm foam", LD2410C_env_F: "Radar", SPK_L: "Left driver", SPK_R: "Right driver", FOAM_spk_L_env: "Driver's foam", FOAM_spk_R_env: "Driver's foam",
 FOOT_FL: "Foot", FOOT_FR: "Foot", FOOT_RL: "Foot", FOOT_RR: "Foot", LEAD_PIGTAIL_20V: "20 V lead", LEAD_GPIO_A1: "Pi lead, pins 1, 3, 5", LEAD_GPIO_A2: "Pi lead, pins 7 to 16", LEAD_GPIO_B: "Pi lead, pins 35 to 40", LEAD_VEML: "Light sensor lead",
 LEAD_BME680: "BME680 lead", LEAD_LCD_5V: "Display power lead", LEAD_PI_POWER: "Pi power cable", LEAD_DSI: "Display ribbon", LEAD_MIC_L: "Left microphone lead", LEAD_MIC_R: "Right microphone lead", LEAD_USB_RESP: "ReSpeaker USB cable",
 LEAD_TOUCH: "Touch lead", LEAD_RADAR: "Radar lead", LEAD_SPK_L: "Left speaker lead", LEAD_SPK_R: "Right speaker lead", SCREWS_M2x6_env: "M2 × 6",
 b3: "M3 × 8", c3: "M3 × 5", c25: "M2.5", i3: "M3 insert", i25: "M2.5 insert", mag2: "Magnet Ø8 × 2", mag1: "Magnet Ø8 × 1", drill: "1.6 drill", PI_ADAPTER: "90° adapter", LEAD_SPK_L_in: "Left speaker lead", LEAD_SPK_R_in: "Right speaker lead", LEAD_MIC_L_coil: "Left microphone lead", LEAD_MIC_R_coil: "Right microphone lead"};
