// The leads and their plugs, drawn from a table: route, wires and plugs. Routes follow the leads of the enclosure model;
// pins, colours and plugs follow hardware/guide (harness list, gpio-leads.md) and the main board's pads.
const onBase = (x, f, u) => [x, f * C12 + u * S12, -f * S12 + u * C12];      // f along the base plate, u square to it
const INK = {red: 0xd3302a, black: 0x272b2f, blue: 0x1c63c4, yellow: 0xe0ad00, green: 0x1f8655, purple: 0x7442bf, white: 0xf4f4f1, orange: 0xe07000, grey: 0x8a9399,
  xh: 0xf1ecdd, dupont: 0x33383d, usb: 0x3a3f45, metal: 0xb4bac0, film: 0x3b4046, tape: 0xd9a441};
const line = (n, a, d) => Array.from({length: n}, (_, i) => a.map((v, k) => v + d[k] * (i - (n - 1) / 2)));
const flat = n => Array.from({length: n}, (_, i) => [i - (n - 1) / 2, 0]);
const pin = n => { const c = (n - 1) >> 1; return onBase(-37.33 + 2.54 * c, n % 2 ? -6.71 : -4.17, -105.4); };      // top of the housing on Pi pin n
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
const micPads = s => line(5, [s > 0 ? 12.2 : -17.2, -18.9, 37.6], [0, 1.076, -.229]), respPads = s => line(5, [s > 0 ? 36.6 : -34.5, -20.6, -29.6], [.85 * s, 0, 0]);
const micCoil = (s, cx) => {                   // three turns, 19 mm across, bound
  const c = [cx, -19.7, 14.8], P = [];
  for (let k = 0; k <= 96; k++) { const a = Math.PI * (.5 + 2 * k / 32 * 1) * 1, R = 8.6; P.push([c[0] - s * R * Math.cos(a), c[1] - 1.9 + 3.8 * k / 96, c[2] + R * Math.sin(a)]); }
  return P;
};
const mic = (s, coil) => ({r: .42, side: [0, 1, 0], bend: 4, fan: [7, 8], w: MIC, lay: [[-1, .3], [0, .9], [1, .3], [.6, -.8], [-.6, -.8]], from: micPads(s), to: respPads(s),
  path: s > 0 ? [mid(micPads(1)), [12.6, -18.9, 31], ...(coil ? micCoil(1, 18) : [[17, -18.6, 26]]), [28, -18.6, 11], [34.4, -20.6, 3], [36.6, -19.7, -12], mid(respPads(1))]
    : [mid(micPads(-1)), [-17.6, -18.9, 31], ...(coil ? micCoil(-1, -23) : [[-21, -18.6, 26]]), [-26.8, -18.7, 11], [-31, -20.6, 3], [-34.3, -19.6, -12], mid(respPads(-1))],
  ...(coil ? {bands: [[s > 0 ? 26.6 : -31.6, -19.7, 14.8, 2.6, 5.4, 4]]} : {})});
const J2 = [21.55, -33.4, -56.6], piCable = [onBase(5, -65.3, -132.3), onBase(18, -65.3, -132.3), onBase(27.4, -66.6, -126), onBase(28, -66.6, -112)];
const lap = () => { const P = []; for (let k = 1; k <= 45; k++) { const a = Math.PI * 1.5 * 2 * k / 48; P.push([28 - 6 * k / 45, -72.6 - 14 * Math.cos(a), -76 + 14 * Math.sin(a)]); } return P; };
const adapter = [["box", onBase(-31, -65.3, -132.3), [19, 11, 8.4], "usb"], ["box", onBase(-36.2, -57.6, -132.3), [8.4, 4.5, 2.6], "metal"], ["usbc", onBase(-21, -65.3, -132.3), FWD, NX, "short"]];

const WIRES = {
  LEAD_PIGTAIL_20V: boardLead("J1", {at: [-.05, -52.45], zc: -52.9, row: X, w: MARKED, path: [[-.05, -53.5, -52.6], [-1, -60, -64], [-2.7, -82, -96], [-2.7, -88.4, -104.6]], to: line(2, [-2.7, -88.4, -104.6], [3.5, 0, 0])}),
  LEAD_SPK_L: boardLead("J8", {at: [38.7, -52.45], zc: -52.9, row: X, w: MARKED, path: [[38.7, -54.5, -52.8], [42, -76, -80], [59.7, -85, -93], [59.7, -78, -99.4], [59.7, -68, -101]], bend: 14}),
  LEAD_SPK_R: boardLead("J9", {at: [-39.05, -52.45], zc: -52.9, row: X, w: MARKED, path: [[-39.05, -54.5, -52.8], [-44, -74, -77], [-64.6, -83.5, -92], [-64.6, -77, -99], [-64.6, -68, -101]], bend: 14}),
  LEAD_RADAR: boardLead("J5", {at: [-40.35, -41.3], row: Z, w: ["black/red", "black", "black/purple", "black/green"], r: .7, bend: 9, path: [[-40.35, -53.5, -41.8], [-32, -55.5, -51], [16, -31.5, -86.5], [22.6, -28.6, -91.5], [22.6, -28.2, -98.5]], to: line(4, [22.6, -28.2, -98.5], [1.4, 0, 0])}),
  LEAD_TOUCH: boardLead("J6", {at: [12.25, -49.64], row: Z, w: BUSM, r: .7, bend: 12, fan: [12, 12], path: [[12.25, -55.5, -52], [6, -28, -70], [9.4, -18.6, -84], [9.4, -17.9, -95.4]], to: line(4, [9.4, -17.9, -95.4], [3.5, 0, 0])}),
  LEAD_BME680: boardLead("J10", {at: [-30.45, -41.56], row: NZ, dupont: true, w: ["red", "brown/black", "blue", "yellow"].map(c => c === "brown/black" ? "black" : c), r: .7, bend: 14, path: [[-30.45, -64, -41.8], [-52, -66.5, -45.4], [-66, -50, -48], [-74.4, -50.4, -50.5], [-74, -49.6, -40]], to: line(4, [-74, -49.6, -40], [0, 1.9, -.4])}),
  LEAD_VEML: boardLead("J11", {at: [-.74, -40.45], row: X, dupont: true, w: BUS, r: .7, bend: 9, path: [[-.74, -61, -40], [-.8, -65.5, -30], [-.8, -65, -18], [-2.6, -44, 6], [-2.5, -34.3, 30], [-2.4, -32.6, 38]], to: line(4, [-2.4, -32.6, 38], [2, 0, 0])}),
  LEAD_GPIO_A1: {r: .65, bend: 6, fan: [8, 14], side: X, w: ["red", "blue", "yellow"], from: [pad(-25.35, -54.45), pad(-25.35, -51.91), pad(-22.81, -54.45)], to: [1, 3, 5].map(pin), plugs: [["dupont", onBase(-34.79, -6.71, -119.4), X, 3, DOWN, 1]], pi: 3, solder: true,
    path: [mid([pad(-25.35, -54.45), pad(-25.35, -51.91), pad(-22.81, -54.45)]), [-24.6, -26.2, -54], [-26, -26, -63], [-34, -26.6, -92], add(pin(3), up(4)), pin(3)]},
  LEAD_GPIO_A2: {r: .65, bend: 6, fan: [9, 15], side: X, w: ["green", "purple", "black", "black", "white", "grey"], lay: [[-1, .55], [0, .55], [1, .55], [-1, -.55], [0, -.55], [1, -.55]],
    from: [pad(-22.81, -51.91), pad(-20.27, -51.91), pad(-17.73, -51.91), pad(-20.27, -54.45), pad(-17.73, -54.45), pad(-15.19, -54.45)], to: [8, 10, 14, 9, 12, 15].map(pin), solder: true,
    plugs: [["dupont", onBase(-24.63, -5.44, -119.4), X, 5, DOWN, 2]], path: [pad(-19, -53.2), [-19, -25.8, -53.6], [-19.6, -25.6, -63], [-24, -25.6, -92], add(mid([pin(11), pin(12)]), up(5)), mid([pin(11), pin(12)])]},
  LEAD_GPIO_B: {r: .65, bend: 6, fan: [9, 14], side: X, w: ["orange", "orange", "white", "black"], lay: [[-.5, .5], [.5, .5], [-.5, -.5], [.5, -.5]],
    from: [pad(5.6, -51.91), pad(8.14, -51.91), pad(5.6, -54.45), pad(8.14, -54.45)], to: [38, 40, 35, 39].map(pin), solder: true,
    plugs: [["dupont", onBase(8.39, -5.44, -119.4), X, 3, DOWN, 2]], path: [pad(6.87, -53.2), [6.9, -25.8, -53.6], [7, -25.6, -63], [8.2, -25.6, -92], add(mid([pin(37), pin(38)]), up(5)), mid([pin(37), pin(38)])]},
  LEAD_LCD_5V: {r: .65, bend: 5, fan: [5, 9], side: X, w: ["red", "black"], from: line(2, [30.6, -19.6, -2.2], [2, 0, 0]), to: [pin(2), pin(6)],
    plugs: [["dupont", [30.6, -12.6, -2.2], X, 2, Y, 2, 7], ["dupont", onBase(-34.79, -4.17, -119.4), X, 3, DOWN, 1]],
    path: [[30.6, -19.6, -2.2], [30.6, -24.8, -2.6], [30.2, -25, -12], [-3.5, -25, -12], [-10, -28.2, -12.2], [-12.2, -28.4, -18], [-12.2, -28.2, -47], [-12.2, -25, -58], [-20, -21.8, -75], [-30.5, -22.4, -90], add(pin(4), up(5)), pin(4)]},
  LEAD_MIC_L: mic(1), LEAD_MIC_R: mic(-1), LEAD_MIC_L_coil: mic(1, true), LEAD_MIC_R_coil: mic(-1, true),
  PI_ADAPTER: {boxes: adapter},
  LEAD_PI_POWER_free: {cable: 1.9, bend: 11, path: [...piCable, [27, -90, -72], [25, -74, -52], [22, -48, -52]], boxes: adapter, plugs: [["usbc", [21.5, -22, -52], X, Y]]},
  LEAD_PI_POWER: {cable: 1.9, bend: 9, path: [...piCable, ...lap(), [21.55, -57, -86], [21.55, -34, -90], add(J2, [0, 0, -24])], boxes: adapter, plugs: [["usbc", add(J2, [0, 0, -.4]), X, Z]]},
  LEAD_DSI: {mesh: "film"}, LEAD_USB_RESP: {mesh: "film"}, RESP_usbc_plug_env: {mesh: "usb"}, USBA_plug_env: {mesh: "usb"},
  USB_free: {boxes: [["base", [46.3, -51.5, -129.3], [.9, 6, 5.7], "film"], ["base", [47.1, -54.4, -100], [.9, 5.7, 64.3], "film"], ["base", [46.7, -54.4, -129.3], [1.8, 5.7, 5.7], "film"]]},
};

// Geometry: one mesh with vertex colours, plus the edges of the plugs
function wireGeometry(T, o) {
  const P = [], N = [], C = [], I = [], E = [], v3 = a => new T.Vector3(...a), col = new T.Color();
  const put = (g, c) => {
    const k = P.length / 3, pos = g.attributes.position, nor = g.attributes.normal; col.setHex(INK[c]);
    for (let i = 0; i < pos.count; i++) { P.push(pos.getX(i), pos.getY(i), pos.getZ(i)); N.push(nor.getX(i), nor.getY(i), nor.getZ(i)); C.push(col.r, col.g, col.b); }
    if (g.index) for (const i of g.index.array) I.push(i + k); else for (let i = 0; i < pos.count; i++) I.push(i + k);
  };
  const solid = (g, c) => { put(g, c); E.push(...new T.EdgesGeometry(g, 35).attributes.position.array); };
  // A corner of the route becomes an arc
  const round = (pts, R) => {
    const q = pts.map(v3), out = [q[0]];
    for (let i = 1; i < q.length - 1; i++) {
      const a = q[i - 1].clone().sub(q[i]), b = q[i + 1].clone().sub(q[i]), la = a.length(), lb = b.length(); a.divideScalar(la); b.divideScalar(lb);
      const h = Math.acos(Math.max(-1, Math.min(1, -a.dot(b)))), d = Math.min(R * Math.tan(h / 2), la * .5, lb * .5);
      if (h < .03) { out.push(q[i]); continue; }
      const A = q[i].clone().addScaledVector(a, d), B = q[i].clone().addScaledVector(b, d), n = Math.max(3, Math.ceil(h * 7));
      for (let k = 0; k <= n; k++) { const t = k / n; out.push(A.clone().multiplyScalar((1 - t) * (1 - t)).addScaledVector(q[i], 2 * t * (1 - t)).addScaledVector(B, t * t)); }
    }
    out.push(q[q.length - 1]);
    const L = [0]; for (let i = 1; i < out.length; i++) L.push(L[i - 1] + out[i].distanceTo(out[i - 1]));
    const len = L[L.length - 1], n = Math.ceil(len / 1.1), S = []; let j = 1;
    for (let k = 0; k <= n; k++) { const s = len * k / n; while (j < L.length - 1 && L[j] < s) j++; S.push(out[j - 1].clone().lerp(out[j], L[j] > L[j - 1] ? (s - L[j - 1]) / (L[j] - L[j - 1]) : 0)); }
    return {S, len};
  };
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
    const {S, len} = round(o.path, o.bend), F = frames(S, o.side), pitch = o.r * 2.12, lay = o.lay || flat(o.w.length), ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    const a0 = v3(o.path[0]), a1 = v3(o.path[o.path.length - 1]);
    o.w.forEach((w, i) => {
      const [c, m] = w.split("/"), d0 = o.from && v3(o.from[i]).sub(a0), d1 = o.to && v3(o.to[i]).sub(a1), n = S.length - 1;
      const Q = S.map((p, k) => { const s = len * k / n, q = F[k].n.clone().multiplyScalar(lay[i][0] * pitch).addScaledVector(F[k].b, lay[i][1] * pitch); if (d0) q.lerp(d0, 1 - ease(s / o.fan[0])); if (d1) q.lerp(d1, 1 - ease((len - s) / o.fan[1])); return p.clone().add(q); });
      tube(Q, o.r, c);
      if (m) for (const k of [4, n - 9]) tube(Q.slice(Math.max(0, k), k + 6), o.r + .14, m);
      if (o.solder) { const g = new T.SphereGeometry(1.05, 10, 8); g.scale(1, .75, 1); g.translate(...o.from[i]); put(g, "metal"); }
    });
  }
  if (o.cable) tube(round(o.path, o.bend).S, o.cable, "usb");
  for (const [x, y, z, a, b, c] of o.bands || []) { const g = new T.BoxGeometry(a, b, c); g.translate(x, y, z); solid(g, "tape"); }
  for (const [k, at, s, c, z] of o.boxes || []) {
    if (k === "usbc") { usbc(at, s, c); continue; }
    const g = new T.BoxGeometry(...s); g.rotateX(-Math.PI / 15); g.translate(...(k === "base" ? onBase(...at) : at)); solid(g, c);
  }
  function usbc(at, x, z) {
    put(place(rbox(8.3, 2.5, 0, 6.5, 1.2), at, x, z), "metal"); solid(place(rbox(11.4, 6.3, -19, 0, 1.6), at, x, z), "usb"); solid(place(rbox(5.4, 5, -24, -19, 2.3), at, x, z), "usb");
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
