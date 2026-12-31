// The leads and their plugs, drawn from a table: route, wires and plugs. Routes follow the leads of the enclosure model;
// pins, colours and plugs follow hardware/guide (harness list, gpio-leads.md) and the main board's pads.
const onBase = (x, f, u) => [x, f * C12 + u * S12, -f * S12 + u * C12];      // f along the base plate, u square to it
const wd = (x, y, z) => { z -= 143.305; return [x - 2.55, y * C12 + z * S12, -y * S12 + z * C12]; };      // from the printing coordinates of the lead clips (../model-v93/clips.py)
const INK = {red: 0xd3302a, black: 0x272b2f, blue: 0x1c63c4, yellow: 0xe0ad00, green: 0x1f8655, purple: 0x7442bf, white: 0xf4f4f1, orange: 0xe07000, grey: 0x8a9399,
  xh: 0xf1ecdd, dupont: 0x33383d, usb: 0x3a3f45, metal: 0xb4bac0, film: 0xe6e8e2, gold: 0xe0b23c, tape: 0xd9a441, putty: 0x4f8fd0, foam: 0x55595f, mark: 0xe02020};
const line = (n, a, d) => Array.from({length: n}, (_, i) => a.map((v, k) => v + d[k] * (i - (n - 1) / 2)));
const flat = n => Array.from({length: n}, (_, i) => [i - (n - 1) / 2, 0]);
const pin = n => { const c = (n - 1) >> 1; return onBase(-37.33 + 2.54 * c, n % 2 ? -6.71 : -4.17, -117); };      // top of the housing on Pi pin n
const pad = (x, z) => [x, -32.8, z];
const mid = a => a[0].map((_, k) => a.reduce((s, p) => s + p[k], 0) / a.length);
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], NX = [-1, 0, 0], NZ = [0, 0, -1];

/* A lead: path, the middle of the bundle; r wire radius; w wires, "insulation/mark"; from and to, where each wire starts and ends;
   lay, places in the bundle in wire diameters along [side, across]; side, the bundle's side direction at the start; bend, corner radius; fan, length of the fan at each end
   Plugs: xh and dupont [middle of the mouth, row direction, pins, direction into the socket, rows]; usbc [mouth, width direction, into]        */
function boardLead(ref, o) {
  const n = o.w.length, [x, z] = o.at, row = o.row, y = o.dupont ? -49.6 : -44.6, from = line(n, [x, y, z], row.map(v => v * (o.dupont ? 2.54 : 2.5)));
  return {r: .8, bend: 7, fan: [13, 10], side: row, from, ...o, path: [[x, y, z], ...o.path], plugs: [o.dupont ? ["dupont", [x, y + 14, z], row, n, Y, 1] : ["xh", [x, y + 9.8, o.zc || z], row, n, Y]]};
}
const MARKED = ["black/red", "black"], BUS = ["red", "black", "blue", "yellow"], BUSM = ["black/red", "black", "black/blue", "black/yellow"], MIC = ["black/red", "black", "black/white", "black/grey", "black/orange"];
const micPads = s => line(5, [s > 0 ? 12.2 : -17.2, -18.9, 38.1], [0, 1.076, -.229]);
// The emptied microphone footprints on the ReSpeaker's underside (Seeed's STEP file: U5 and U4). Pads by number; which row is up, and which footprint is L, the meter tells
const FOOT_AT = s => [s > 0 ? 36.34 : -34.67, -22.2, -31], FOOT_PAD = {3: [.9, 1.15], 2: [0, 1.15], 1: [-.9, 1.15], 4: [.9, -1.15], 5: [0, -1.15], 6: [-.9, -1.15]};
const respPads = s => [1, 4, 2, 5, 3].map(n => add(FOOT_AT(s), [FOOT_PAD[n][0], .45, FOOT_PAD[n][1]]));          // the strip's wires 1 to 5
const PEG = [0, -30.4, 156.9], PEG_R = [0, -36.6, 156.9];       // the coils' middles, hanging on the cap's peg
const micCoil = (s, c) => Array.from({length: 97}, (_, k) => { const a = Math.PI * 6 * k / 96; return wd(c[0] + s * 8.6 * Math.cos(a), c[1] + 1.9 - 3.8 * k / 96, c[2] + 8.6 * Math.sin(a)); });      // three turns, 19 mm across
const mic = (s, coil) => ({r: .42, side: [0, 1, 0], bend: 4, fan: [7, 8], w: MIC, lay: [[-1, .3], [0, .9], [1, .3], [.6, -.8], [-.6, -.8]], from: micPads(s), to: respPads(s),
  path: s > 0 ? [mid(micPads(1)), [12.6, -18.9, 31], ...(coil ? [wd(12, -28, 158), ...micCoil(1, PEG), wd(12, -32, 146)] : [[17, -18.6, 26]]), [28, -18.6, 11], [34.4, -20.6, 3], [36.6, -19.7, -12], mid(respPads(1))]
    : [mid(micPads(-1)), [-17.6, -18.9, 31], ...(coil ? [wd(-12, -34, 158), ...micCoil(-1, PEG_R), wd(-12, -38, 146)] : [[-21, -18.6, 26]]), [-26.8, -18.7, 11], [-31, -20.6, 3], [-31, -19.8, -9.5], [-31.5, -19.8, -19], [-34.3, -20, -25.5], mid(respPads(-1))]});
const J2 = [21.55, -33.4, -56.6], piCable = [onBase(5, -65.3, -132.3), onBase(18, -65.3, -132.3), onBase(27.4, -66.6, -126), onBase(28, -66.6, -112)];
// Flat cables: the display ribbon (16 wide) and the ReSpeaker's USB cable (5.7 wide), folded as the steps say
const RW = [0, 7.82, -1.66], UW = [0, 2.79, -.59], down3 = (d, x = 35.15) => [x, -58.2 - .208 * d, -35.5 - .978 * d];
const DSI_HEAD = [[[41.2, -9.1, -27.5], [0, 0, 8]], [[45.4, -9.1, -27.5], [0, 0, 8]], [[47.6, -10, -27.5], [0, 0, 8]], [[48.1, -12, -27.5], [0, 0, 8]], [[48.1, -21.7, -27.5], [0, 8, 8]], [[47.2, -21.7, -35.5], [0, 8, 8]],
  [[46.55, -37.5, -35.5], [0, 0, 8]], [[45.6, -39.6, -35.5], [0, 0, 8]], [[43.6, -40.7, -35.5], [0, 0, 8]], [[38.9, -40.7, -35.5], [0, 0, 8]], [[37.2, -41.3, -35.5], [0, 0, 8]], [[36.1, -42.7, -35.5], [0, 0, 8]], [[35.9, -44, -35.5], [0, 0, 8]], [[35.7, -58.2, -35.5], [0, 9.88, 8]]];
const DSI_DROP = [down3(62), [34.6, -71.8, -99.4], [33, -72.2, -101.4], [31, -72.3, -101.9], [17, -72.3, -101.9], [15, -72.2, -101.5], [13.6, -72, -100.2], [13.2, -71.7, -98.7]].map(c => [c, RW]);
const swing = (Q, a, cx, cy) => { const s = Math.sin(a), c = Math.cos(a), t = (x, y) => [x * c - y * s, x * s + y * c]; return Q.map(([p, h]) => { const [x, y] = t(p[0] - cx, p[1] - cy), [u, v] = t(h[0], h[1]); return [[cx + x, cy + y, p[2]], [u, v, h[2]]]; }); };
const push = (Q, y) => Q.map(([p, h]) => [[p[0], p[1] + y, p[2]], h]), FX = [2.85, 0, 0], RX = [7.9, 0, 0];
const PI_USB = [[[46.9, -79.5, -112.3], UW], [[46.3, -80.1, -115.2], [0, -2.2, 3.38]], [[46.3, -74.3, -116.4], [0, .59, 2.79]]];       // fold 2 and the way into the USB-A plug
const USB_TOP = [[[44.45, -44.3, -20.2], [0, 0, 2.65]], [[44.3, -50, -20.2], [0, 0, 2.65]], [[43.2, -59.4, -20.2], [0, 3.27, 2.65]], [[42, -60.5, -25], UW], [[42, -70.4, -71.5], UW]];                                        // plug, fold 1, down
const usbRoll = () => { const y = z => -77.9 + .2126 * (z + 100), P = [[42.6, -76.5], [44.5, -78.8], [47.5, -79.5], [55.5, -79.5], [60.5, -81], [63.5, -84.5], [64.4, -89], [64.4, -111]], arc = (cx, cz, r, a0, a1) => { for (let k = 0; k <= 8; k++) { const a = (a0 + (a1 - a0) * k / 8) * Math.PI / 180; P.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); } };
  arc(57.4, -111.4, 7, 0, -180); arc(53.45, -90, 3, 180, 0); arc(59.45, -108.4, 3, -180, 0); arc(55.5, -89.3, 7, 0, 180); return P.map(([x, z]) => [[x, y(z), z], UW]); };
const lap = () => { const P = []; for (let k = 1; k <= 45; k++) { const a = Math.PI * 1.5 * 2 * k / 48; P.push([28 - 7.6 * k / 45, -72.6 - 14 * Math.cos(a), -76 + 14 * Math.sin(a)]); } return P; };
// Each lead's way through its clip, from the plug's side to the fixed end
const FOLD4 = [[-.5, .5], [.5, .5], [-.5, -.5], [.5, -.5]];
const C20 = [wd(14.4, -78, 21), wd(14.4, -73, 18.2), wd(14.4, -64, 18.2), wd(13, -60, 23), wd(8, -60.5, 28.5), wd(1, -62.5, 28.5)], CSL = [wd(59.65, -41, 80), wd(59.65, -44, 77.1), wd(59.65, -53.7, 77.1), wd(60.5, -53.7, 70), wd(62.25, -53.7, 40), wd(62.25, -55.6, 30)],
  CSR = [wd(-61.65, -42, 86), wd(-61.65, -45, 83.1), wd(-61.65, -53.7, 83.1), wd(-62, -53.7, 76), wd(-62.05, -53.7, 40), wd(-62.05, -55.6, 30)],
  CRA = [wd(10, -5, 48.5), wd(14, -3.45, 45.6), wd(19.5, -3.45, 45.6), wd(21, -7, 47.2), wd(23, -10, 47.5), wd(25.15, -9.5, 47)], CTO = [wd(33, -14, 60.5), wd(30.5, -8.5, 56), wd(29.85, -4.5, 54.6), wd(29.85, 1, 54.6), wd(26, 2.2, 55.5), wd(16, 1.6, 55.5), wd(12, 1.3, 52)];
const adapter = [["box", onBase(-31, -65.3, -132.3), [19, 11, 8.4], "usb"], ["box", onBase(-36.2, -57.6, -132.3), [8.4, 4.5, 2.6], "metal"], ["usbc", onBase(-21, -65.3, -132.3), FWD, NX, [11.4, 6.3, 12.8]]];

const gasket = (x, hole) => { const s = hole > x ? 1 : -1, a = x - s * 14, b = x + s * 14, y = -18.79, z = 40.4, b_ = (x0, x1, dy, w) => ["box", add([(x0 + x1) / 2, y, z], [0, dy * C12, -dy * S12]), [Math.abs(x1 - x0), w, 1], "foam"];        // foam with a 3 mm hole over the microphone
  return {boxes: [b_(a + s * 9, hole - s * 1.5, 0, 6), b_(hole + s * 1.5, b, 0, 6), b_(hole - s * 1.5, hole + s * 1.5, 2.25, 1.5), b_(hole - s * 1.5, hole + s * 1.5, -2.25, 1.5)]}; };
const WIRES = {
  LEAD_PIGTAIL_20V: boardLead("J1", {at: [-.05, -52.45], zc: -52.9, row: X, w: MARKED, bend: 5, path: [[-.05, -53.5, -52.6], wd(4, -58, 66), wd(11, -80, 40), ...C20, [-2.7, -88.4, -104.6]], to: line(2, [-2.7, -88.4, -104.6], [3.5, 0, 0])}),
  LEAD_SPK_L: boardLead("J8", {at: [38.7, -52.45], zc: -52.9, row: X, w: MARKED, bend: 6, path: [[38.7, -54.5, -52.8], wd(44, -50, 82), wd(53, -43, 83), ...CSL, [59.7, -68, -101]]}),
  LEAD_SPK_R: boardLead("J9", {at: [-39.05, -52.45], zc: -52.9, row: X, w: MARKED, bend: 6, path: [[-39.05, -54.5, -52.8], wd(-42, -50, 82), wd(-54, -43, 86), ...CSR, [-64.6, -68, -101]]}),
  LEAD_RADAR: boardLead("J5", {at: [-40.35, -41.3], row: Z, w: ["black/red", "black", "black/purple", "black/green"], lay: FOLD4, r: .7, bend: 4, path: [[-40.35, -53.5, -41.8], wd(-30, -47, 84), wd(0, -24, 64), wd(7, -10, 54), ...CRA, [22.6, -28.2, -98.5]], to: line(4, [22.6, -28.2, -98.5], [1.4, 0, 0])}),
  LEAD_TOUCH: boardLead("J6", {at: [12.25, -49.64], row: Z, w: BUSM, lay: FOLD4, r: .7, bend: 4, fan: [12, 6], path: [[12.25, -55.5, -52], wd(23, -45, 75), wd(33.5, -27, 67), ...CTO, [9.4, -17.9, -95.4]], to: line(4, [9.4, -17.9, -95.4], [3.5, 0, 0])}),
  LEAD_BME680: boardLead("J10", {at: [-30.45, -41.56], row: NZ, dupont: true, w: ["red", "brown/black", "blue", "yellow"].map(c => c === "brown/black" ? "black" : c), r: .7, bend: 14, path: [[-30.45, -64, -41.8], [-52, -66.5, -43.5], [-64.5, -52, -44.8], [-74.4, -50.4, -49.5], [-74, -49.6, -40]], to: line(4, [-74, -49.6, -40], [0, 1.9, -.4])}),
  LEAD_VEML: boardLead("J11", {at: [-.74, -40.45], row: X, dupont: true, w: BUS, r: .7, bend: 9, path: [[-.74, -61, -40], [-.8, -65.5, -30], [-.8, -65, -18], wd(.1, -52, 140), wd(.1, -46.5, 156), wd(.1, -45.5, 166), [-2.4, -32.6, 38]], to: line(4, [-2.4, -32.6, 38], [2, 0, 0])}),
  LEAD_GPIO_A1: {r: .65, bend: 6, fan: [8, 14], side: X, w: ["red", "blue", "yellow"], from: [pad(-25.35, -54.45), pad(-25.35, -51.91), pad(-22.81, -54.45)], to: [1, 3, 5].map(pin), plugs: [["dupont", onBase(-34.79, -6.71, -131), X, 3, DOWN, 1]], pi: 3, solder: true,
    path: [mid([pad(-25.35, -54.45), pad(-25.35, -51.91), pad(-22.81, -54.45)]), [-24.6, -26.2, -54], [-26, -26, -63], [-34, -26.6, -92], add(pin(3), up(4)), pin(3)]},
  LEAD_GPIO_A2: {r: .65, bend: 6, fan: [9, 15], side: X, w: ["green", "purple", "black", "black", "white", "grey"], lay: [[-1, .55], [0, .55], [1, .55], [-1, -.55], [0, -.55], [1, -.55]],
    from: [pad(-22.81, -51.91), pad(-20.27, -51.91), pad(-17.73, -51.91), pad(-20.27, -54.45), pad(-17.73, -54.45), pad(-15.19, -54.45)], to: [8, 10, 14, 9, 12, 15].map(pin), solder: true,
    plugs: [["dupont", onBase(-24.63, -5.44, -131), X, 5, DOWN, 2]], path: [pad(-19, -53.2), [-19, -25.8, -53.6], [-19.6, -25.6, -63], [-24, -25.6, -92], add(mid([pin(11), pin(12)]), up(5)), mid([pin(11), pin(12)])]},
  LEAD_GPIO_B: {r: .65, bend: 6, fan: [9, 14], side: X, w: ["orange", "orange", "white", "black"], lay: [[-.5, .5], [.5, .5], [-.5, -.5], [.5, -.5]],
    from: [pad(5.6, -51.91), pad(8.14, -51.91), pad(5.6, -54.45), pad(8.14, -54.45)], to: [38, 40, 35, 39].map(pin), solder: true,
    plugs: [["dupont", onBase(8.39, -5.44, -131), X, 3, DOWN, 2]], path: [pad(6.87, -53.2), [6.9, -25.8, -53.6], [7, -25.6, -63], [8.2, -25.6, -92], add(mid([pin(37), pin(38)]), up(5)), mid([pin(37), pin(38)])]},
  LEAD_LCD_5V: {r: .65, bend: 5, fan: [5, 9], side: X, w: ["red", "black"], from: line(2, [30.6, -19.6, -2.2], [2, 0, 0]), to: [pin(2), pin(6)],
    plugs: [["dupont", [30.6, -12.6, -2.2], X, 2, Y, 2, 7], ["dupont", onBase(-34.79, -4.17, -131), X, 3, DOWN, 1]],
    path: [[30.6, -19.6, -2.2], [30.6, -24.8, -2.6], [30.2, -25, -12], [-3.5, -25, -12], [-10, -28.2, -12.2], [-12.2, -28.4, -18], [-12.2, -28.2, -47], [-12.2, -25, -58], [-20, -21.8, -75], [-30.5, -22.4, -90], add(pin(4), up(5)), pin(4)]},
  LEAD_MIC_L: mic(1), LEAD_MIC_R: mic(-1), LEAD_MIC_L_coil: mic(1, true), LEAD_MIC_R_coil: mic(-1, true),
  RESP_pads: {boxes: [1, -1].flatMap(s => Object.values(FOOT_PAD).map(([x, z]) => ["flat", add(FOOT_AT(s), [x, .08, z]), [.62, .16, .75], "gold"]))},
  RESP_bridge: {boxes: [1, -1].flatMap(s => [[[0, -2.25], [2.42, .3, .4]], [[.9, -1.75], [.62, .3, .7]], [[-.9, -1.75], [.62, .3, .7]]].map(([p, z]) => ["flat", add(FOOT_AT(s), [p[0], .17, p[1]]), z, "metal"]))},      // pads 4 and 6, clear of 5
  PI_ADAPTER: {boxes: adapter.slice(0, 2)},
  LEAD_PI_POWER: {cable: 1.9, bend: 9, path: [...piCable, ...lap(), [21.55, -57, -86], [21.55, -34, -90], add(J2, [0, 0, -24])], boxes: adapter.slice(2), plugs: [["usbc", add(J2, [0, 0, -.4]), X, Z]]},
  LEAD_SPK_L_in: {r: .8, bend: 6, side: X, w: MARKED, from: line(2, [59.7, -140, -104], [-2.5, 0, 0]), fan: [13, 1], path: [[59.7, -140, -104], [59.7, -122, -102], [59.7, -100, -101], [59.7, -80, -100.5], [59.7, -64, -100], [61, -59, -98], [66, -49.2, -92.4]]},
  LEAD_SPK_R_in: {r: .8, bend: 6, side: X, w: MARKED, from: line(2, [-64.6, -140, -104], [-2.5, 0, 0]), fan: [13, 1], path: [[-64.6, -140, -104], [-64.6, -122, -102], [-64.6, -100, -101], [-64.6, -80, -100.5], [-64.6, -64, -100], [-66, -59, -98], [-71, -49.2, -92.4]]},
  LEAD_DSI: {strip: [...DSI_HEAD, ...DSI_DROP, ...[[13.2, -70.6, -94], [12.6, -70.2, -92], [11.2, -70, -91.2], [9.9, -70.3, -92.3], [9.25, -71, -95.5], [9.25, -76, -119]].map(c => [c, RW])], t: .3, ink: "film", folds: [4, 5, 13]},
  LEAD_USB_RESP: {strip: [...USB_TOP, ...usbRoll(), ...PI_USB], t: 1.4, ink: "usb"},
  // small things without a body in the enclosure model
  SD_CARD: {boxes: [["box", onBase(-42.5, -30, -136.1), [15, 11, .9], "dupont"]]},
  SPK_XH_L: {plugs: [["xh", [59.7, -149.8, -104.45], NX, 2, [0, -1, 0]]]}, SPK_XH_R: {plugs: [["xh", [-64.6, -149.8, -104.45], NX, 2, [0, -1, 0]]]},
  SEAL_L: {boxes: [["ball", wd(62.25, -52.4, 30.2), [4.6, 1.9, 4.6], "putty"]]}, SEAL_R: {boxes: [["ball", wd(-62.05, -52.4, 30.2), [4.6, 1.9, 4.6], "putty"]]},
  GASKET_L: gasket(20.95, 33), GASKET_R: gasket(-26.05, -38.2),
  MARK_STRIPS: {boxes: [["flat", [20.95, -15.8, 38.2], [24, .3, 1], "mark"], ["flat", [-26.05, -15.8, 38.2], [24, .3, 1], "mark"]]},
  MARK_DSI: {boxes: [["flat", [48.4, -9.35, -27.5], [.8, .15, 16], "mark"]]},
  TAPE_5V: {boxes: [["flat", [10, -26, -12], [8, .3, 12], "tape"], ["flat", [-12.2, -29.3, -38], [16, .3, 8], "tape"]]},
  TAPE_CAP: {boxes: [["flat", [-2.5, -33.5, 20], [16, .3, 60], "tape"]]},
  CHARGER: {plugs: [["usbc", wd(0, -86.4, 22.5), X, FWD, [12.4, 7, 22]]], cable: 1.8, path: [wd(0, -112, 22.5), wd(0, -150, 22.5), wd(10, -190, 8)], bend: 20},
  RESP_usbc_plug_env: {mesh: "usb"}, USBA_plug_env: {mesh: "usb"},
};

// Where the leads are before they are plugged in. back: out through the door side; near: in front of its socket; hang: just above the Pi's pins;
// front: the display held HELD in front of the unit; slack: plugged, the spare not yet stowed
const F = [0, HELD, 0], NEAR = {a: {d: [0, -24, 0]}}, LIE = [-78, 0, 0];
const place = (n, at) => { WIRES[n].at = at; };
const nearBy = (...head) => ({a: {d: [0, -24, 0]}, mid: head});
const lifted = (P, n, d) => P.map((p, i) => i < n ? add(p, up(d)) : p);
place("LEAD_PIGTAIL_20V", {over: {a: {p: wd(14.4, -140, 42), r: AWAY}, mid: [wd(14.4, -122, 42), wd(14.4, -92, 40), ...lifted(C20, 4, 12)]}, near: nearBy([-.05, -78, -56], wd(4, -84, 58), wd(12, -92, 34), ...C20), back: {a: {p: wd(14.4, -145, 24), r: AWAY}, mid: [wd(14.4, -125, 26), wd(14.4, -90, 27), ...C20]}, loose: {a: {p: [-2, -146, -116], r: AWAY}, mid: [[-2, -130, -110], [-2.5, -115, -91], [-2.7, -96, -89]]}});
place("LEAD_SPK_L", {upright: {a: {p: wd(60, -64, 128), r: AWAY}, mid: [wd(60, -61, 110), wd(60, -58.5, 92), wd(61, -57.5, 70), wd(62.25, -57.5, 40), wd(62.25, -55.6, 30)]}, near: nearBy([38.7, -78.5, -52.8], wd(45, -66, 88), wd(55, -45, 87), ...CSL), back: {a: {p: wd(45.5, -84, 90), r: AWAY}, mid: [wd(46, -70, 90), wd(49.5, -55, 89), wd(57.5, -41, 86), ...CSL]}, straight: {a: {p: [59.7, -140, -104], r: AWAY}, mid: [[59.7, -124, -102], [59.7, -102, -101], [59.7, -80, -100]]}});
place("LEAD_SPK_R", {upright: {a: {p: wd(-62, -64, 133), r: AWAY}, mid: [wd(-62, -61, 115), wd(-62, -58.5, 97), wd(-62, -57.5, 70), wd(-62.05, -57.5, 40), wd(-62.05, -55.6, 30)]}, near: nearBy([-39.05, -78.5, -52.8], wd(-45, -66, 90), wd(-56, -46, 91), ...CSR), back: {a: {p: wd(-42.5, -85, 94), r: AWAY}, mid: [wd(-43, -72, 94), wd(-49, -55, 93), wd(-59.5, -41, 90), ...CSR]}, straight: {a: {p: [-64.6, -140, -104], r: AWAY}, mid: [[-64.6, -124, -102], [-64.6, -102, -101], [-64.6, -80, -100]]}});
place("LEAD_RADAR", {over: {a: {p: wd(4, -86, 84), r: AWAY}, mid: [wd(4, -72, 82), wd(4, -34, 74), wd(7, -14, 66), ...lifted(CRA, 4, 11)]}, near: nearBy([-40.35, -78, -42], wd(-26, -66, 80), wd(0, -30, 66), wd(7, -10, 54), ...CRA), back: {a: {p: wd(4, -86, 72), r: AWAY}, mid: [wd(4, -72, 70), wd(4, -34, 64), wd(7, -10, 54), ...CRA]}, loose: {a: {p: wd(12, -110, 70), r: AWAY}, mid: [wd(12, -94, 72), wd(13, -60, 72), wd(15, -30, 66), wd(20, -16, 58), wd(24, -12, 50)]}});
place("LEAD_TOUCH", {over: {a: {p: wd(22, -72, 86), r: AWAY}, mid: [wd(24, -60, 84), wd(30, -28, 78), wd(30, -14, 72), wd(29.85, -8.5, 69), wd(29.85, -4.5, 66), wd(29, -1, 64), wd(26, 1, 60), wd(16, 1.6, 55.5), wd(12, 1.3, 52)]}, near: nearBy([12.25, -80, -52], wd(22, -66, 74), wd(33.5, -27, 67), ...CTO), back: {a: {p: wd(22, -68, 72), r: AWAY}, mid: [wd(24, -56, 70), wd(33.5, -27, 67), ...CTO]}, loose: {a: {p: [2, -140, -76], r: AWAY}, mid: [[2, -122, -68], [4, -80, -62], [8, -40, -66], [9.4, -20, -80], [9.4, -18, -88]]}});
place("LEAD_BME680", {near: nearBy([-36, -84, -40], [-52, -72, -42], [-61, -62, -40.3], [-65, -56, -42.9], [-74.4, -50.8, -49.6]), back: {a: {p: [-34, -136, -44], r: AWAY}, mid: [[-36, -118, -30], [-49, -86, -27], [-59.5, -62.5, -41], [-66.5, -53.5, -44.5], [-74.4, -51, -49.8]]}});
place("LEAD_VEML", {near: nearBy([-.8, -84, -32], [-.8, -74, -20], wd(.1, -56, 122), wd(.1, -50, 142), wd(.1, -46.5, 157), wd(.1, -45.5, 167)), back: {a: {p: [-3, -140, -44], r: AWAY}, mid: [[-3, -122, -34], wd(.1, -80, 108), wd(.1, -57, 117), wd(.1, -52, 141), wd(.1, -46.5, 158), wd(.1, -45.5, 167)]}});
// Fed through the screen plate: in(h) is the lead while the display stands h in front of its seat (HELD to 0); the notches hold it at the plate
const RUN = {}, part = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const fed = (n, x, e, head) => {
  const p = WIRES[n].path, home = p[p.length - 1], hang = add(home, up(20)), top = h => head ? [...p.slice(1, head).map(v => add(v, [0, h, 0])), [x, h - 28, -47]] : [[x, h - 26.3, -54]];
  RUN[n] = h => { const g = part(48, 4, h), y = h - 26; return {a: {d: [0, h, 0]}, b: {p: lerp([e, -24, -59], hang, g), r: LIE.map(v => v * (1 - g))}, mid: [...top(h), [x, y, -59], [x, Math.min(-15, y), -58.6], lerp([(x + e) / 2, -19, -58.8], [(x + home[0]) / 2, -26.4, -74], g)]}; };
  place(n, {hang: {b: {d: up(20)}}, held: {a: {d: F}, b: {d: add(F, up(20))}}, front: RUN[n](HELD),
    aim: {a: {d: F}, b: {p: [e, 14, -50], r: LIE}, mid: [...top(HELD), [x, 33.5, -76], [x, 26, -80], [e, 20, -56]]}, thru: {a: {d: F}, b: {p: [e, -24, -49], r: LIE}, mid: [...top(HELD), [x, 33.5, -64], [x, 24, -66], [x, 8, -52], [x, -4, -49.5]]}});
};
fed("LEAD_GPIO_A1", -25, -31); fed("LEAD_GPIO_A2", -18.5, -17.5); fed("LEAD_GPIO_B", 6.9, 7); fed("LEAD_LCD_5V", -12.2, -6, 6);
{ const m = [...WIRES.LEAD_LCD_5V.path.slice(1, 7), [-13, -25.2, -58], [-22, -23.5, -71]], h = WIRES.LEAD_LCD_5V.at; h.hang.mid = m; h.held.mid = m.map(p => add(p, F)); }
RUN.LEAD_MIC_L = h => ({b: {d: [0, h, 0]}, mid: [[12.6, -18.9, 31], [20, -20, 18], [30, -18, 6.6], [31.5, Math.min(0, Math.max(-18, h - 20.6)), 6], [34.4, h - 20.6, 3], [36.6, h - 19.7, -12]]});
RUN.LEAD_MIC_R = h => ({b: {d: [0, h, 0]}, mid: [[-17.6, -18.9, 31], [-23, -20, 16], [-29.5, -16, 4.2], [-29.6, Math.min(0, Math.max(-17, h - 20.6)), 4.2], [-31, h - 20.6, 3], [-31, h - 19.8, -9.5], [-31.5, h - 19.8, -19], [-34.3, h - 20, -25.5]]});
for (const [n, s] of [["LEAD_MIC_L", 1], ["LEAD_MIC_R", -1]]) place(n, {front: RUN[n](HELD), side: {a: {d: [0, 0, 30]}}, tosolder: {a: {d: [0, 0, 30]}, b: {d: [s > 0 ? 0 : 5, 0, 18]}}, free: {a: {d: [0, 0, 16]}, b: {d: [s > 0 ? 0 : 5, 0, 4]}}});
for (const [n, s, c] of [["LEAD_MIC_L_coil", 1, PEG], ["LEAD_MIC_R_coil", -1, PEG_R]]) {       // wound out over the main board, lifted over the peg's lip, hung on it
  const p = WIRES[n].path, m = p.length, tail = p.slice(s > 0 ? m - 4 : m - 6, m - 1), at_ = (c, a, b) => ({mid: [p[1], ...a, ...micCoil(s, c), ...b, ...tail]});
  place(n, {out: at_([s * 12, -58, 119], [wd(s * 15, -34, 168), wd(s * 22, -40, 145)], [wd(s * 25, -51, 126), wd(s * 27, -34, 140)]), under: at_([s * 3, -49.5, 142], [wd(s * 14, -36, 164)], [wd(s * 20, -52, 144), wd(s * 25, -32, 149)]), over: at_([0, -48.6, 159.6], [wd(s * 14, -34, 168)], [wd(s * 16, -48, 148), wd(s * 24, -30, 149)]), on: at_([0, c[1], 159.9], [wd(s * 12, c[1] + 1, 163)], [wd(s * 13, c[1], 148)])});
}
place("LEAD_PI_POWER", {swing: {b: {p: [23, -158, -78], r: [70, 0, 0]}, mid: [...piCable.slice(1), [28, -108, -93], [26, -134, -88]]}, back: {b: {p: [22, -146, -112], r: [90, 0, 0]}, mid: [...piCable.slice(1, 3), [27, -98, -116], [23, -122, -110]]}, near: {b: {d: [0, -3, -15]}, mid: [...piCable.slice(1), [28, -100, -92], [28, -122, -76], [25, -116, -62], [22, -84, -74], [21.55, -44, -98]]}, slack: {mid: [...piCable.slice(1), [28, -100, -92], [28, -122, -76], [25, -116, -62], [22, -84, -74], [21.55, -42, -90]]}});
const upTo = i => Array.from({length: i}, (_, k) => k), DSI_IN = [...DSI_HEAD, ...DSI_DROP];
// The ribbon in front of the plate: its free end hangs in a loop (t = 0) or is through the opening (t = 1)
const DSI_BACK = [[31, -9.6, -48], [31, -18, -49.5], [31, -26, -52.5], [30.5, -31, -58], [30.5, -36, -66], [30.5, -42, -74], [30.5, -50, -79], [30.5, -60, -81], [30.5, -70, -82], [30.5, -80, -83], [30.5, -88, -84], [30.5, -100, -86]];
const cut = (P, t) => { const L = [0]; P.forEach((p, i) => { if (i) L.push(L[i - 1] + Math.hypot(...p.map((v, k) => v - P[i - 1][k]))); }); const s = Math.max(.5, t * L[L.length - 1]), i = L.findIndex(l => l >= s); return {left: L[L.length - 1] - s, P: [...P.slice(0, i), lerp(P[i - 1], P[i], (s - L[i - 1]) / (L[i] - L[i - 1]))]}; };
const dsiThread = t => {
  const {left, P} = cut(DSI_BACK, t), d = left / 2, k = part(0, 24, d), U = [];
  for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; U.push([[lerp([33], [31], i / 8)[0], 5 + 5 * Math.cos(a), -54 - d - 5 * Math.sin(a)], RX]); }
  return {sec: [...push(DSI_HEAD, HELD), [[35.4, 4 + 3 * k, -41], [0, 7.4, -3]], [[34.6, 6 + 3 * k, -46], [3.5, 5, -4.5]], [[33.4, 5 + 5 * k, -51 - 3 * k], [7, .5, -3]], ...U, [[31, -1.5, -53 - d * .5], RX], [[31, -4, -49], RX], ...P.map(p => [p, RX])]};
};
const DSI_UP = [...DSI_IN, ...[[13.2, -70.6, -94], [13.2, -69.8, -90], [13.2, -68.8, -85.5], [13.2, -67.8, -81], [13.2, -66.8, -76], [13.2, -65, -68]].map(c => [c, RW])], DSI_HALF = [...push(DSI_HEAD, 42), [[35, -18, -43], [0, 7.4, -3]], [[34.4, -23, -47.5], [3.5, 5, -4.5]], ...DSI_BACK.slice(2).map(p => [add(p, [0, -10, 0]), RX])];
place("LEAD_DSI", {flat: {sec: [41.2, 45.4, 47.6, 60, 80, 110, 150, 200].map(x => [[x, -9.1, -27.5], [0, 0, 8]])}, up: {sec: DSI_UP}, side: {sec: [...DSI_HEAD.slice(0, 6), ...swing([...DSI_HEAD.slice(6), ...upTo(14).map(k => [down3(8 + 9.2 * k), RW])], 1.3, 47, -30)]}, loop: dsiThread(0), front: dsiThread(1), half: {sec: DSI_HALF}});
WIRES.LEAD_DSI.at.held = {sec: push(WIRES.LEAD_DSI.at.side.sec, HELD)}; // the display on its face: the ribbon curled up, clear of the unit
{ const S = WIRES.LEAD_DSI.at.side.sec.slice(0, 16), [[x, y, z], h] = S[15], C = []; for (let i = 1; i <= 8; i++) { const a = Math.PI * i / 8; C.push([[x, y - 14 + 14 * Math.cos(a), z - 14 * Math.sin(a)], h]); } for (let i = 1; i <= 6; i++) C.push([[x, y - 28, z + 9 * i], h]); WIRES.LEAD_DSI.at.curl = {sec: [...S, ...C]}; }
RUN.LEAD_DSI = x => x <= 1 ? dsiThread(x) : x < 1.3 ? {mix: ["front", "half"], t: (x - 1) / .3} : {mix: ["half", "up"], t: (x - 1.3) / .7};      // 1 to 2: the display going home
// The USB cable: o, how far its plug is from home; r, how far the plug's end has turned round
const LOOP = [[[43, -112, -92], FX], [[45, -120, -106], FX], [[46.5, -110, -114], FX], [[46.9, -96, -102], FX], [[46.9, -84, -91], [1.5, 2.2, 0]], [[46.9, -78, -96], UW]];
const usbAt = (o, mid) => ({sec: [...[[[44.45, -44.3, -20.2], [0, 0, 2.65]], [[44.3, -50.3, -20.2], [0, 0, 2.65]], [[43.2, -59.3, -20.2], [0, 3.27, 2.65]], [[42.4, -61.3, -25], [1, 2.4, -.5]], [[42.4, -68.3, -31], [2.4, 1, 0]], [[42.6, -78.3, -36], FX]].map(([p, h]) => [add(p, o), h]), ...mid.map(p => [p, FX]), ...LOOP, ...PI_USB]});
RUN.LEAD_USB_RESP = h => {
  const g = part(26, 2, h), y = h - 44.3, m = (a, b) => [lerp(a[0], b[0], g), lerp(a[1], b[1], g)];
  return {sec: [[[44.45, y, -20.2], [0, 0, 2.65]], [[44.3, y - 6, -20.2], [0, 0, 2.65]], [[43.2, y - 15, -20.2], [0, 3.27, 2.65]], m([[42.4, y - 17, -25], [1, 2.4, -.5]], [[42, y - 16.2, -25], UW]), m([[41, y - 24, -31], [2.4, 1, 0]], [[40.6, y - 22, -52], UW]), m([[40.5, y - 34, -36], FX], [[40.6, y - 26.1, -71.5], [1, 2.3, -.4]]), m([[40, Math.min(-40, y - 50), -44], FX], [[40.6, -78, -79], FX]), m([[41, -88, -62], FX], [[41.4, -94, -85], FX]), ...LOOP, ...PI_USB]};
};
place("LEAD_USB_RESP", {back: {sec: [[[30, -160, -118], FX], [[31, -130, -100], FX], [[34, -105, -76], FX], [[40, -88, -60], [2.4, 1.4, 0]], [[44.5, -76, -54.5], [1, 2.6, -.4]], [[46.7, -69.5, -60], UW], [[46.9, -72, -72], UW], [[46.9, -78.6, -102], UW], ...PI_USB]},
  turn: usbAt([-20, -75, -24], [[28, -160, -66], [40, -148, -80]]), inside: usbAt([-14, -20, -20], [[32, -108, -62], [41, -114, -78]]), through: usbAt([8, 20, 0], [[44, -72, -46], [42, -96, -64]]), front: RUN.LEAD_USB_RESP(HELD), slack: RUN.LEAD_USB_RESP(0), above: {sec: [...USB_TOP, ...usbRoll().map(([p, h]) => [add(p, add(add(up(27), fwd(-1)), [-5.5, 0, 0])), h]), [[46.9, -92, -86], UW], [[46.9, -82, -98], UW], PI_USB[0], ...PI_USB.slice(1)]}});
const FRONT12 = WIRES.LEAD_USB_RESP.at.front.sec; WIRES.LEAD_USB_RESP.at.beside = {sec: FRONT12.map(([p, h], i) => [add(p, [[8, 8, 8, 6, 3, 1][i] || 0, 0, 0]), h])};

// A lead in one of its places. An end: d how far it is from home, or p where it is; r how it is turned (degrees, about its own end).
// mid: the route between the ends; without it the lead gives way evenly. k: the coil's offset. sec: a strip's sections.
function leadState(T, name, st) {
  const o = WIRES[name]; if (typeof st === "string") { const n = st; st = n ? (o.at || {})[n] : {}; if (!st) throw new Error(name + " has no state " + n); }
  st = st || {};
  if (o.strip) return {sec: (st.sec || o.strip).map(([c, h]) => [new T.Vector3(...c), new T.Vector3(...h)])};
  const P = o.path.map(p => new T.Vector3(...p)), end = (e, p0) => { e = e || {}; const r = new T.Vector3(...(e.r || [0, 0, 0])).multiplyScalar(Math.PI / 180), t = r.length(); return {c: p0, d: e.p ? new T.Vector3(...e.p).sub(p0) : new T.Vector3(...(e.d || [0, 0, 0])), q: new T.Quaternion().setFromAxisAngle(t ? r.clone().divideScalar(t) : new T.Vector3(1, 0, 0), t)}; };
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + P[i].distanceTo(P[i - 1]));
  const A = end(st.a, P[0]), B = end(st.b, P[P.length - 1]), W = L[L.length - 1], K = new T.Vector3(...(st.k || [0, 0, 0]));
  const pts = st.mid ? [P[0].clone().add(A.d), ...st.mid.map(p => new T.Vector3(...p)), P[P.length - 1].clone().add(B.d)]
    : P.map((p, i) => { const f = L[i] / W, w = f * f * (3 - 2 * f); return p.clone().addScaledVector(A.d, 1 - w).addScaledVector(B.d, w).addScaledVector(K, Math.min(1, 10 * Math.min(f, 1 - f))); });
  o.n ||= Math.ceil(roundRoute(T, P, o.bend).len / 1.3);
  return {S: roundRoute(T, pts, o.bend, o.n).S, A, B, K};
}
function mixState(T, a, b, e) {
  if (a.sec) return {sec: a.sec.map((s, i) => [s[0].clone().lerp(b.sec[i][0], e), s[1].clone().lerp(b.sec[i][1], e)])};
  const m = (x, y) => ({c: x.c, d: x.d.clone().lerp(y.d, e), q: x.q.clone().slerp(y.q, e)});
  return {S: a.S.map((p, i) => p.clone().lerp(b.S[i], e)), A: m(a.A, b.A), B: m(a.B, b.B), K: a.K.clone().lerp(b.K, e)};
}
// Corners become arcs; n + 1 points at equal distances
function roundRoute(T, q, R, n) {
  const out = [q[0]];
  for (let i = 1; i < q.length - 1; i++) {
    const a = q[i - 1].clone().sub(q[i]), b = q[i + 1].clone().sub(q[i]), la = a.length(), lb = b.length(); a.divideScalar(la || 1); b.divideScalar(lb || 1);
    const h = Math.acos(Math.max(-1, Math.min(1, -a.dot(b)))), d = Math.min(R * Math.tan(h / 2), la * .5, lb * .5);
    if (h < .03) { out.push(q[i]); continue; }
    const A = q[i].clone().addScaledVector(a, d), B = q[i].clone().addScaledVector(b, d), m = Math.max(3, Math.ceil(h * 7));
    for (let k = 0; k <= m; k++) { const t = k / m; out.push(A.clone().multiplyScalar((1 - t) * (1 - t)).addScaledVector(q[i], 2 * t * (1 - t)).addScaledVector(B, t * t)); }
  }
  out.push(q[q.length - 1]);
  const L = [0]; for (let i = 1; i < out.length; i++) L.push(L[i - 1] + out[i].distanceTo(out[i - 1]));
  const len = L[L.length - 1], S = []; n ||= Math.ceil(len / 1.1); let j = 1;
  for (let k = 0; k <= n; k++) { const s = len * k / n; while (j < L.length - 1 && L[j] < s) j++; S.push(out[j - 1].clone().lerp(out[j], L[j] > L[j - 1] ? (s - L[j - 1]) / (L[j] - L[j - 1]) : 0)); }
  return {S, len};
}

// Geometry: one mesh with vertex colours, plus the edges of the plugs. st: the lead's place (home if left out)
function wireGeometry(T, o, st) {
  if (st && st.S) {                                   // the ends carry their wires and plugs with them
    const P0 = st.A.c, P1 = st.B.c, on = (E, p) => { const v = new T.Vector3(...p).sub(E.c).applyQuaternion(E.q).add(E.c).add(E.d); return [v.x, v.y, v.z]; }, turn = (E, d) => { const v = new T.Vector3(...d).applyQuaternion(E.q); return [v.x, v.y, v.z]; };
    const near = p => { const v = new T.Vector3(...p); return v.distanceTo(P0) <= v.distanceTo(P1) ? st.A : st.B; };
    o = {...o, from: o.from && o.from.map(p => on(st.A, p)), to: o.to && o.to.map(p => on(st.B, p)), plugs: (o.plugs || []).map(p => { const E = near(p[1]); return p[0] === "usbc" ? [p[0], on(E, p[1]), turn(E, p[2]), turn(E, p[3])] : [p[0], on(E, p[1]), turn(E, p[2]), p[3], turn(E, p[4]), ...p.slice(5)]; }),
      bands: o.bands && o.bands.map(b => [b[0] + st.K.x, b[1] + st.K.y, b[2] + st.K.z, ...b.slice(3)])};
  }
  const P = [], N = [], C = [], I = [], E = [], v3 = a => new T.Vector3(...a), col = new T.Color();
  const put = (g, c) => {
    const k = P.length / 3, pos = g.attributes.position, nor = g.attributes.normal; col.setHex(INK[c]);
    for (let i = 0; i < pos.count; i++) { P.push(pos.getX(i), pos.getY(i), pos.getZ(i)); N.push(nor.getX(i), nor.getY(i), nor.getZ(i)); C.push(col.r, col.g, col.b); }
    if (g.index) for (const i of g.index.array) I.push(i + k); else for (let i = 0; i < pos.count; i++) I.push(i + k);
  };
  const solid = (g, c) => { put(g, c); E.push(...new T.EdgesGeometry(g, 35).attributes.position.array); };
  const frames = (S, side) => {
    const F = []; let n = v3(side);
    for (let i = 0; i < S.length; i++) {
      const t = S[Math.min(i + 1, S.length - 1)].clone().sub(S[Math.max(i - 1, 0)]).normalize();
      n = n.clone().addScaledVector(t, -n.dot(t)); if (n.lengthSq() < 1e-4) n = Math.abs(t.x) < .9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0), n.addScaledVector(t, -n.dot(t));
      n.normalize(); F.push({t, n, b: t.clone().cross(n)});
    }
    return F;
  };
  const tube = (S, r, c, caps) => {
    const F = frames(S, Math.abs(S[1].x - S[0].x) > .7 * S[1].distanceTo(S[0]) ? [0, 1, 0] : [1, 0, 0]), K = 8, k0 = P.length / 3; col.setHex(INK[c]);
    S.forEach((p, i) => { for (let k = 0; k < K; k++) { const a = 2 * Math.PI * k / K, d = F[i].n.clone().multiplyScalar(Math.cos(a)).addScaledVector(F[i].b, Math.sin(a)); P.push(p.x + d.x * r, p.y + d.y * r, p.z + d.z * r); N.push(d.x, d.y, d.z); C.push(col.r, col.g, col.b); } });
    for (let i = 0; i < S.length - 1; i++) for (let k = 0; k < K; k++) { const a = k0 + i * K + k, b = k0 + i * K + (k + 1) % K; I.push(a, a + K, b, b, a + K, b + K); }
    for (const e of [0, S.length - 1]) { const m = P.length / 3, s = e ? 1 : -1; P.push(S[e].x, S[e].y, S[e].z); N.push(F[e].t.x * s, F[e].t.y * s, F[e].t.z * s); C.push(col.r, col.g, col.b); for (let k = 0; k < K; k++) { const a = k0 + e * K + k, b = k0 + e * K + (k + 1) % K; e ? I.push(m, a, b) : I.push(m, b, a); } }
  };
  const place = (g, at, x, z) => { const ez = v3(z).normalize(), ex = v3(x).normalize(), ey = ez.clone().cross(ex); g.applyMatrix4(new T.Matrix4().makeBasis(ex, ey, ez).setPosition(...at)); return g; };
  const bx = (w, h, z0, z1, x = 0, y = 0) => { const g = new T.BoxGeometry(w, h, z1 - z0); g.translate(x, y, (z0 + z1) / 2); return g; };
  const rbox = (w, h, z0, z1, r) => { const s = new T.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, 1.5 * Math.PI); const g = new T.ExtrudeGeometry(s, {depth: z1 - z0, bevelEnabled: false, curveSegments: 5}); g.translate(0, 0, z0); return g; };
  if (o.w) {
    const S = st ? st.S : roundRoute(T, o.path.map(v3), o.bend, o.n).S, len = S.reduce((s, p, i) => i ? s + p.distanceTo(S[i - 1]) : 0, 0), F = frames(S, o.side), pitch = o.r * 2.12, lay = o.lay || flat(o.w.length), ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    const a0 = S[0], a1 = S[S.length - 1];
    o.w.forEach((w, i) => {
      const [c, m] = w.split("/"), d0 = o.from && v3(o.from[i]).sub(a0), d1 = o.to && v3(o.to[i]).sub(a1), n = S.length - 1;
      const Q = S.map((p, k) => { const s = len * k / n, q = F[k].n.clone().multiplyScalar(lay[i][0] * pitch).addScaledVector(F[k].b, lay[i][1] * pitch); if (d0) q.lerp(d0, 1 - ease(s / o.fan[0])); if (d1) q.lerp(d1, 1 - ease((len - s) / o.fan[1])); return p.clone().add(q); });
      tube(Q, o.r, c);
      if (m) for (const k of [4, n - 9]) tube(Q.slice(Math.max(0, k), k + 6), o.r + .14, m);
      if (o.solder) { const g = new T.SphereGeometry(1.05, 10, 8); g.scale(1, .75, 1); g.translate(...o.from[i]); put(g, "metal"); }
    });
  }
  if (o.cable) tube(st ? st.S : roundRoute(T, o.path.map(v3), o.bend, o.n).S, o.cable, "usb");
  if (o.strip) strip(st ? st.sec : o.strip.map(([c, h]) => [v3(c), v3(h)]));
  for (const [x, y, z, a, b, c] of o.bands || []) { const g = new T.BoxGeometry(a, b, c); g.translate(x, y, z); solid(g, o.bandInk || "tape"); }
  for (const [k, at, s, c, z] of o.boxes || []) {
    if (k === "usbc") { usbc(at, s, c, z); continue; }
    if (k === "ball") { const g = new T.SphereGeometry(1, 20, 14); g.scale(...s); g.translate(...at); put(g, c); continue; }
    const g = new T.BoxGeometry(...s); if (k !== "flat") g.rotateX(-Math.PI / 15); g.translate(...(k === "base" ? onBase(...at) : at)); solid(g, c);
  }
  // Flat cable: sections [middle, half width]; a crease is a section along the fold
  function strip(Q) {
    const t = o.t / 2, col = INK[o.ink], off = [];
    for (let i = 0; i < Q.length; i++) { const a = Q[Math.max(0, i - 1)][0], b = Q[Math.min(Q.length - 1, i + 1)][0], d = b.clone().sub(a), n = d.cross(Q[i][1]); off.push(n.lengthSq() > 1e-6 ? n.normalize() : off[i - 1].clone()); if (i && off[i].dot(off[i - 1]) < -.2) off[i].negate(); }
    const C4 = Q.map(([c, h], i) => { const n = off[i].clone().multiplyScalar(t); return [c.clone().add(h).add(n), c.clone().sub(h).add(n), c.clone().sub(h).sub(n), c.clone().add(h).sub(n)]; });
    const tri = (a, b, c) => { const k = P.length / 3, n = b.clone().sub(a).cross(c.clone().sub(a)); if (n.lengthSq() > 1e-12) n.normalize(); const cc = new T.Color(col); for (const p of [a, b, c]) { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); C.push(cc.r, cc.g, cc.b); } I.push(k, k + 1, k + 2); };
    for (let i = 0; i < Q.length - 1; i++) { const a = C4[i], b = C4[i + 1]; for (let k = 0; k < 4; k++) { const l = (k + 1) % 4; tri(a[k], a[l], b[l]); tri(a[k], b[l], b[k]); } for (const k of [0, 1]) E.push(a[k].x, a[k].y, a[k].z, b[k].x, b[k].y, b[k].z); }
    const z = C4[0], y = C4[C4.length - 1]; tri(z[0], z[2], z[1]); tri(z[0], z[3], z[2]); tri(y[0], y[1], y[2]); tri(y[0], y[2], y[3]);
    for (const c of [z, y]) E.push(c[0].x, c[0].y, c[0].z, c[1].x, c[1].y, c[1].z);
    for (const i of o.folds || []) { const c = C4[i]; if (!c) continue; for (const k of [0, 2]) E.push(c[k].x, c[k].y, c[k].z, c[k + 1].x, c[k + 1].y, c[k + 1].z); }
  }
  function usbc(at, x, z, m = [11.4, 6.3, 19]) {           // m: the plug body's width, height and length
    put(place(rbox(8.3, 2.5, 0, 6.5, 1.2), at, x, z), "metal"); solid(place(rbox(m[0], m[1], -m[2], 0, 1.6), at, x, z), "usb"); solid(place(rbox(5.4, 5, -24, -m[2], 2.3), at, x, z), "usb");
  }
  for (const [k, at, x, n, z, rows, len] of o.plugs || []) {
    if (k === "usbc") { usbc(at, x, n); continue; }
    if (k === "xh") { const w = 2.5 * n + 2.2; for (const g of [bx(w, 4.4, -9.8, 0), bx(w + .7, 5.2, -9.8, -7.4), ...[-1, 1].map(s => bx(1, 5.2, -7.4, -2.5, s * (w / 2 - 1.1)))]) solid(place(g, at, x, z), "xh"); }
    else for (let i = 0; i < n; i++) for (let r = 0; r < rows; r++) solid(place(bx(2.5, 2.5, -(len || 14), 0, 2.54 * (i - (n - 1) / 2), 2.54 * (r - (rows - 1) / 2)), at, x, z), "dupont");
  }
  const g = new T.BufferGeometry(), e = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("color", new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingBox();
  e.setAttribute("position", new T.Float32BufferAttribute(E, 3));
  return {g, e};
}
