{
const $ = s => document.querySelector(s), T = window.THREE, V = a => new T.Vector3(...a);
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const INTRO = {t: "Before you start", b: "main", intro: true, pics: [{}], do: ["Main board first, then the touch board and the two microphone strips.", "Orange: this picture. Red ring: pin 1, or +. Next goes picture by picture.", "Drag to turn, pinch or scroll to zoom, tap a part for its name.", "Leads and first power: Electronics page."], link: EL};
const ALL = [INTRO, ...STEPS], refs = s => s ? s.split(" ") : [];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

const last = i => frames(ALL[i]).length - 1;

// ---------- step list and words: these work even if the 3D does not
let cur = -1, row = 0, show = null;
$("#pick").innerHTML = `<option value="0">Before you start</option>` + Object.keys(BOARD).map(b => `<optgroup label="${BOARD[b]}">` + STEPS.map((s, i) => s.b === b ? `<option value="${i + 1}">${i + 1}. ${esc(s.t)}</option>` : "").join("") + `</optgroup>`).join("");
function words(s) {
  const extra = s.rows && s.rows.some(r => r[3]), P = s.pics || [], n = P.length + (s.rows || []).length, li = (p, i) => p.say ? `<li data-r="${i}">${esc(p.say)}</li>` : "";
  $("#txt").innerHTML = `<h2>${esc(s.t)}</h2>` + (s.do || []).map(d => `<p>${esc(d)}</p>`).join("") + (P.length ? `<ol class="${P.length < 2 ? "one" : ""}">${P.map(li).join("")}</ol>` : "")
    + (s.rows ? `<table>${s.rows.map((r, i) => `<tr data-r="${P.length + i}"><td>${esc(r[0])}</td><td>${esc(r[1])}</td>${extra ? `<td>${esc(r[3] || "")}</td>` : ""}</tr>`).join("")}</table>` : "")
    + (s.then ? `<ol class="one">${s.then.map((p, i) => li(p, n + i)).join("")}</ol>` : "") + (s.warn ? `<p class="warn">${esc(s.warn)}</p>` : "") + (s.tip ? `<p class="tip">${esc(s.tip)}</p>` : "")
    + (s.link ? (Array.isArray(s.link[0]) ? s.link : [s.link]).map(l => `<a href="${l[1]}" target="_blank" rel="noopener">${l[0]}</a>`).join(" ") : "");
  $("#txt").scrollTop = 0;
}
function lit() {
  document.querySelectorAll("[data-r]").forEach(e => { const i = +e.dataset.r; e.className = i === row ? "on" : i < row ? "done" : ""; });
  const e = $(".on[data-r]"); if (e && row) e.scrollIntoView({block: "nearest"});
}
function go(i, r = 0, hash = true) {
  i = Math.max(0, Math.min(ALL.length - 1, i));
  if (i === cur && r === row) return;
  const same = i === cur, s = ALL[i];
  cur = i; row = r;
  if (!same) words(s);
  lit();
  $("#pick").value = i;
  $("#back").disabled = i === 0;
  $("#next").textContent = i === 0 ? "Start" : i === ALL.length - 1 ? "Back to start" : row < last(i) && frames(s)[row + 1].row ? "Next: " + frames(s)[row + 1].row[0] : "Next";
  if (hash) { try { history.replaceState(null, "", i ? "#step-" + i : "#start") } catch (e) {} }
  if (show) show(s, same);
}

const next = () => { if (row < last(cur)) go(cur, row + 1); else go((cur + 1) % ALL.length); }, back = () => { if (row) go(cur, row - 1); else if (cur) go(cur - 1, last(cur - 1)); };
const fromHash = () => +(/^#step-(\d+)$/.exec(location.hash) || [0, 0])[1];
$("#pick").onchange = e => go(+e.target.value);
$("#back").onclick = back; $("#next").onclick = next;
$("#txt").addEventListener("click", e => { const r = e.target.closest("[data-r]"); if (r) go(cur, +r.dataset.r); });
addEventListener("hashchange", () => go(fromHash(), 0, false));
addEventListener("keydown", e => { if (/SELECT|INPUT/.test(e.target.tagName)) return; if (e.key === "ArrowRight") next(); if (e.key === "ArrowLeft") back(); });
go(fromHash(), 0, false);

// ---------- 3D
if (!T) $("#tip").textContent = "The 3D library did not load. Reload the page.";
else start();

function start() {
const cv = $("#c"), stage = $("#stage");
let R;
try { R = new T.WebGLRenderer({canvas: cv, antialias: true, alpha: true}); } catch (e) { $("#tip").textContent = "This browser can't show 3D."; return; }
R.localClippingEnabled = true;
R.setPixelRatio(Math.min(devicePixelRatio, 2));
const sc = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 10, 9000);
cam.up.set(0, 0, 1);
const sun = new T.DirectionalLight(0xffffff, 2), fill = new T.DirectionalLight(0xffffff, .7);
sc.add(new T.HemisphereLight(0xffffff, 0xa4a7ad, 1.7), sun, sun.target, fill, fill.target);
const world = new T.Group(); sc.add(world);

let data, geo = {}, tex = {}, items = [], markers = [], play = 0, t = 0, dur = 1.1, fov = 26, stages = null, stageNo = 0, touched = false, dirty = true, playing = false, box = null, sheet = null, fx = [], view = [0, -.42, 1];
const METAL = /^(d2d1c7|c9cbcd|dbbc7e|b0a998)$/, mats = {};
const mat = (c, now) => mats[c + !!now] ||= new T.MeshStandardMaterial({color: "#" + (now ? c === "b0a998" ? "ffffff" : METAL.test(c) ? c : "e2801a" : c), roughness: METAL.test(c) ? .45 : .75, metalness: METAL.test(c) ? .15 : 0, side: T.DoubleSide});
const raw = (s, A) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new A(u.buffer); };
function lib(n) {
  return geo[n] ||= data.libs[n].map(m => {
    const q = raw(m.p, Int16Array), p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = q[i] / 200;
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setIndex(new T.BufferAttribute(raw(m.i, Uint16Array), 1)); g.computeVertexNormals();
    return [g, m.c];
  });
}
const picture = n => tex[n] ||= new T.TextureLoader().load(n + ".png", x => { x.colorSpace = T.SRGBColorSpace; x.anisotropy = 8; x.generateMipmaps = true; x.needsUpdate = true; dirty = true; loop(); });
function shape(B) {
  const s = new T.Shape(B.outline.map(p => new T.Vector2(...p)));
  for (const [x, y, d] of B.holes) { const h = new T.Path(); h.absarc(x, y, d / 2, 0, 2 * Math.PI, true); s.holes.push(h); }
  return s;
}
function sheetGeo(B, s) { const g = new T.ShapeGeometry(s, 10), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / B.w, 1 + p.getY(i) / B.h); return g; }
// The parts' side of a board looks up. Board coordinates: x right and y up as seen from the front copper, z = 0 the back copper.
function boardOf(k) {
  const B = data.boards[k], g = new T.Group(), s = shape(B);
  const edge = new T.ExtrudeGeometry(s, {depth: B.t, bevelEnabled: false, curveSegments: 10});
  g.add(new T.Mesh(edge, [new T.MeshBasicMaterial({visible: false}), new T.MeshStandardMaterial({color: 0x8d8256, roughness: .8})]));
  for (const [side, z] of [["F", B.t], ["B", 0]]) { const m = new T.Mesh(sheetGeo(B, s), new T.MeshStandardMaterial({map: picture(k + "-" + side), roughness: .6, side: side === "F" ? T.FrontSide : T.BackSide})); m.position.z = z; g.add(m); }
  return g;
}
const over = (B, z) => B.side === "F" ? B.t + z : -z;               // z above the parts' face
function part(k, ref, now) {
  const B = data.boards[k], p = B.parts[ref], g = new T.Group();
  if (ref === "PS1") powerModule(g, now); else for (const [q, c] of lib(p.lib)) { const m = new T.Mesh(q, mat(c, now)); m.userData.name = ref + " " + (NAMES[k][ref] || nice[k + ref] || ""); g.add(m); }
  g.rotation.set(p.side === "B" ? Math.PI : 0, 0, p.rot * Math.PI / 180, "ZYX");
  g.position.set(p.at[0], p.at[1], p.side === "F" ? B.t : 0);
  return g;
}
const nice = {};
for (const s of STEPS) for (const r of s.rows || []) if (!r[2]) for (const x of refs(r[1])) nice[s.b + x] = r[0];
function ring(k, x, y, r, col, w) { const B = data.boards[k], m = new T.Mesh(new T.RingGeometry(r, r + w, 40), new T.MeshBasicMaterial({color: col, side: T.DoubleSide, depthTest: false, transparent: true})); m.position.set(x, y, over(B, .1)); m.renderOrder = 9; return m; }
const spot = (k, n) => { const [r, p] = n.split("."), q = data.boards[k].parts[r]; return p ? q.pads[p] : /^TP/.test(r) ? q.one : middle(k, r); };
const middle = (k, r) => { const q = data.boards[k].parts[r]; if (!q.lib) return Object.keys(q.pads).length ? Object.values(q.pads).reduce((a, p, i, l) => [a[0] + p[0] / l.length, a[1] + p[1] / l.length], [0, 0]) : q.at; const b = new T.Box3().setFromObject(part(k, r)), c = b.getCenter(new T.Vector3()); return [c.x, c.y]; };

// The power module as the datasheet's views give it: its board, the row of pins in front of it and, see-through, the space of its parts
function powerModule(g, now) {
  const b = (x0, y0, z0, x1, y1, z1, m) => { const q = new T.Mesh(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); q.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); q.userData.name = "PS1 5 V power module"; g.add(q); return q; };
  b(-1.25, 4, 1.4, 49.55, 5.4, 27.5, mat(now ? "c96a10" : "1d5a3a"));
  const e = new T.MeshStandardMaterial({color: now ? 0xe2801a : 0x3a3e43, transparent: true, opacity: .55, roughness: .8});
  b(-1.25, -5, 1.4, 49.55, 4, 27.5, e).renderOrder = 5; b(-1.25, 5.4, 1.4, 49.55, 7, 27.5, e).renderOrder = 5;
  for (let i = 0; i < 20; i++) if (i < 6 || i > 12) { const m = mat(now ? "dbbc7e" : "c9cbcd"); b(i * 2.54 - .32, -.32, -4.5, i * 2.54 + .32, .32, 3, m); b(i * 2.54 - .32, -.32, 2.4, i * 2.54 + .32, 4, 3, m); }
}
const extent = (k, r) => new T.Box3().setFromObject(part(k, r));
const pads = {};                                                     // the holes a part's pins come through, pin 1 first
function pinsOf(k, r) {
  return pads[k + r] ||= (() => {
    const g = part(k, r), B = data.boards[k], P = [], v = new T.Vector3(); g.updateMatrixWorld(true);
    g.traverse(o => { if (o.isMesh) { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); if (v.z < B.t - .5) P.push([v.x, v.y]); } } });
    const one = B.parts[r].one || B.parts[r].at;
    return B.holes.filter(h => P.some(p => Math.hypot(p[0] - h[0], p[1] - h[1]) < h[2] / 2 + .25)).map(h => [h[0], h[1], h[2]]).sort((a, b) => Math.hypot(a[0] - one[0], a[1] - one[1]) - Math.hypot(b[0] - one[0], b[1] - one[1]));
  })();
}
// [ref, n]: the first n of its pins to solder; of a row, its two ends come first
function joints(k, e) { const [r, n] = Array.isArray(e) ? e : [e], P = pinsOf(k, r); return n === 2 ? [P[0], P[P.length - 1]] : n ? P.slice(0, n) : P; }
const cyl = (r0, r1, h, c, y, m) => { const g = new T.CylinderGeometry(r1, r0, h, 20); g.rotateX(Math.PI / 2); g.translate(0, 0, y + h / 2); return new T.Mesh(g, m || new T.MeshStandardMaterial({color: c, roughness: .5, side: T.DoubleSide})); };      // from the tip up along z
function probe(c, f) { const g = new T.Group(); g.add(cyl(.12 * f, .5 * f, 5 * f, 0xc9cbcd, 0), cyl(1.3 * f, 1.5 * f, 3 * f, c, 5 * f), cyl(1.1 * f, 1.3 * f, 17 * f, c, 8 * f)); return g; }
function ironTool(f) { const g = new T.Group(); g.add(cyl(.25 * f, 1.5 * f, 8 * f, 0xb87333, 0), cyl(1.5 * f, 1.8 * f, 12 * f, 0xb4bac0, 8 * f), cyl(3 * f, 3.6 * f, 26 * f, 0x1c63c4, 20 * f)); return g; }
const lean = (g, x, y, z) => g.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(x, y, z).normalize());
const flat = (w, h, c, o = 1) => new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({color: c, side: T.DoubleSide, roughness: .5, transparent: o < 1, opacity: o}));
const slab = (x0, y0, z0, x1, y1, z1, c, o = 1) => { const m = new T.Mesh(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), new T.MeshStandardMaterial({color: c, roughness: .7, transparent: o < 1, opacity: o})); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return m; };
const ease = e => { e = Math.max(0, Math.min(1, e)); return e * e * (3 - 2 * e); }, ramp = (x, a, b) => ease((x - a) / (b - a));
const meter = (kind, mode, val, note) => { const m = $("#meter"); m.hidden = false; m.className = kind; m.children[0].textContent = mode; m.children[1].textContent = val; m.children[2].textContent = note; };

function scene(s, same) {
  world.clear(); items = []; markers = []; fx = []; $("#marks").innerHTML = ""; $("#tip").textContent = ""; $("#meter").hidden = true;
  const k = s.b, B = data.boards[k], i = ALL.indexOf(s), root = new T.Group(), mic = k === "mic", FF = frames(s), F = FF[row] || {}, R0 = F.row, rings = new Set(F.ring || []);
  const up = B.side === "F" ? 1 : -1, top = B.side === "F" ? B.t : 0, bottom = B.side === "F" ? 0 : B.t, Z = z => top + up * z, small = mic ? .3 : k === "touch" ? .8 : 1;
  world.add(root); root.add(boardOf(k));
  if (up < 0) { root.rotation.y = Math.PI; root.position.x = B.w; }
  const before = [...ALL.slice(1, i).filter(x => x.b === k).flatMap(frames), ...FF.slice(0, row)], done = [], now = [], soldered = [];
  if (s.intro) done.push(...Object.keys(B.parts).filter(r => B.parts[r].lib));
  for (const x of before) { if (x.row && !x.row[2]) done.push(...refs(x.row[1])); done.push(...(x.put || [])); for (const e of x.iron || []) soldered.push(...joints(k, e)); }
  if (R0 && !R0[2]) now.push(...refs(R0[1]));
  now.push(...(F.put || []), ...(F.try || []));

  // paste and solder
  const wiped = before.some(x => x.paste === "wipe") || s.intro, hot = before.some(x => x.plate === "230") || s.intro;
  if (wiped || F.paste === "wipe") {
    const m = new T.Mesh(sheetGeo(B, shape({...B, holes: []})), new T.MeshStandardMaterial({map: picture(k + "-paste"), transparent: true, side: T.DoubleSide, roughness: hot ? .25 : .9, color: hot ? 0xffffff : 0xa2a6ab}));
    m.position.z = Z(.06); m.renderOrder = 2; root.add(m); sheet = m;
  }
  if (F.paste) {                                                      // the stencil: the second one carries both patterns, the other one's taped over
    const two = k !== "main", px = two ? 20 : 16, S = two ? {x: k === "touch" ? -5 : -36, y: k === "touch" ? 20 : 74, w: 100, h: 100} : {x: -6.5, y: 21.05, w: 100, h: 100}, o = new T.Group(), c = document.createElement("canvas");
    const pat = two ? [["touch", k === "touch" ? 0 : -31, k === "touch" ? 0 : 54], ["mic", k === "touch" ? 31 : 0, k === "touch" ? -54 : 0]] : [["main", 0, 0]];
    c.width = S.w * px; c.height = S.h * px;
    const q = c.getContext("2d"), x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; q.fillStyle = "#b9bec4"; q.fillRect(0, 0, c.width, c.height);
    for (const [n, a, b] of pat) { const im = new Image(), D = data.boards[n]; im.onload = () => { q.globalCompositeOperation = "destination-out"; q.drawImage(im, (a - S.x) * px, (S.y - b) * px, D.w * px, D.h * px); x.needsUpdate = true; dirty = true; loop(); }; im.src = n + "-paste.png"; }
    const m = new T.Mesh(new T.PlaneGeometry(S.w, S.h), new T.MeshStandardMaterial({map: x, side: T.DoubleSide, roughness: .5, metalness: .1, alphaTest: .5})); m.position.set(S.x + S.w / 2, S.y - S.h / 2, 0); m.userData.name = "Stencil"; o.add(m);
    if (two) { const [n, a, b] = pat.find(p => p[0] !== k), D = data.boards[n], t = n === "touch" ? flat(24, 20, 0x2f6fbf) : flat(26, 8, 0x2f6fbf); t.position.set(a + (n === "touch" ? 46 : D.w / 2), b - (n === "touch" ? 16 : D.h / 2), up * .05); t.userData.name = "Tape"; o.add(t); }
    root.add(o);
    const L = [];                                                     // tape along the edge at the left
    for (const a of [.25, .75]) { const t = flat(16, 14, 0x2f6fbf); t.position.set(up > 0 ? S.x : S.x + S.w, S.y - S.h * a, Z(.2)); t.userData.name = "Tape"; root.add(t); L.push(t); }
    const wx = [0, B.w];                                              // the board in world x, left to right
    if (F.paste === "set") fx.push(x => { o.position.z = Z(.12 + 26 * (1 - ramp(x, .05, .55))); L.forEach((t, i) => { const e = ramp(x, .6 + .12 * i, .82 + .12 * i); t.visible = e > 0; t.position.z = Z(.2 + 14 * (1 - e)); }); });
    if (F.paste === "wipe") {
      const e = mic ? 3 : 8, H = Math.min(B.h, k === "touch" ? 26 : 99) + 2 * (mic ? 1 : 3), y = k === "touch" ? -14 : -B.h / 2, f = mic ? .35 : 1;
      const blade = new T.Group(), a = slab(-.6 * f, y - H / 2, 0, .6 * f, y + H / 2, 16 * f, 0xb4bac0), h = slab(-2.5 * f, y - H / 2, 14 * f, 2.5 * f, y + H / 2, 20 * f, 0x1c63c4), r = cyl(1.3 * f, 1.3 * f, H, 0x8b8f95, 0); r.geometry.rotateX(-Math.PI / 2); r.position.set(2.6 * f, y - H / 2, 1.2 * f);
      const w = new T.Group(); w.add(a, h); w.rotation.y = -.45; blade.add(w, r); world.add(blade); a.userData.name = h.userData.name = "Squeegee"; r.userData.name = "Paste";
      const plane = new T.Plane(new T.Vector3(-1, 0, 0), 0); sheet.material.clippingPlanes = [plane]; o.position.z = Z(.12); sheet.position.z = Z(.1);
      fx.push(x => { const X = wx[0] - e + (wx[1] - wx[0] + 2 * e) * ramp(x, .08, .92); blade.position.set(X, 0, up > 0 ? B.t + .2 : .2); plane.constant = X; });
    }
    if (F.paste === "lift") { L.forEach(t => t.visible = false); fx.push(x => { const e = ramp(x, .1, .6), g = ramp(x, .5, .95); o.position.z = Z(.12 + 26 * small * e); o.position.y = 130 * g; o.visible = g < 1; }); }
  }
  if (F.plate) {
    const e = mic ? 8 : 16, x = [slab(-e, -B.h - e, -9 * small, B.w + e, e, -.6, 0x50555b), slab(-e - 3 * small, -B.h - e - 3 * small, -16 * small, B.w + e + 3 * small, e + 3 * small, -9 * small, 0x2f3337)], g = new T.Group(); g.add(...x);
    if (k === "touch") { const f = flat(B.w + 14, B.h + 14, 0xdfe3e6); f.position.set(B.w / 2, -B.h / 2, -.3); f.userData.name = "Aluminium foil"; g.add(f); }
    g.children.forEach(m => m.userData.name ||= "Hotplate"); g.position.z = up > 0 ? 0 : -B.t; world.add(g);
    if (F.plate === "on") fx.push(x => { root.position.z = 20 * small * (1 - ramp(x, .1, .8)); });
    else if (F.plate === "150") fx.push(x => meter("plate", "Hotplate", Math.round(25 + 125 * ramp(x, 0, .4)) + " °C", x < .4 ? "heating" : "hold " + Math.round(90 * Math.min(1, (x - .4) / .55)) + " s"));
    else if (F.plate === "230") fx.push(x => { const e = ramp(x, .45, .85); sheet.material.color.set(0xa2a6ab).lerp(new T.Color(0xffffff), e); sheet.material.roughness = .9 - .65 * e; meter("plate", "Hotplate", Math.round(150 + 80 * ramp(x, 0, .4)) + " °C", e < .1 ? "paste is grey" : e < 1 ? "turning shiny" : "all shiny"); });
    else fx.push(x => meter("plate", "Hotplate", x < .45 ? "230 °C" : "off", x < .45 ? "30 s more" : "let it cool"));
  }
  if (sheet && s.b && !world.getObjectById(sheet.id)) sheet = null;

  // the strip's tape, its jig, the light
  const last = [...before, F].filter(x => x.kapton).pop();
  if (last && !(last.kapton === "off" && last !== F)) {
    const h = B.holes.find(h => h[2] < 1), m = flat(3.6, 3.6, 0xd08a1c, .85); m.position.set(h[0], h[1], B.t + .04); m.userData.name = "Kapton"; root.add(m);
    if (F.kapton) fx.push(x => { const e = F.kapton === "on" ? 1 - ramp(x, .15, .8) : ramp(x, .15, .8); m.position.z = B.t + .04 + 5 * e; m.rotation.y = -.9 * e; m.position.x = h[0] - 1.5 * e; });
  }
  const jigged = mic && (F.jig || before.some(x => x.jig)) && !F.plate && !before.some(x => x.plate);
  if (jigged) {
    const g = new T.Group(), one = (x, y, w, h) => { const b = slab(x, y, -B.t, x + w, y + h, 0, 0x3a4046), t = slab(x - .3, y - .3, -B.t - .07, x + w + .3, y + h + .3, -B.t, 0xd08a1c); b.userData.name = "Spare strip"; t.userData.name = "Kapton"; g.add(b, t); };
    one(0, .15, 28, 6); one(0, -12.15, 28, 6); one(-6.15, -17, 6, 28); one(28.15, -17, 6, 28); world.add(g);
    if (F.jig) fx.push(x => { const e = 1 - ramp(x, .1, .85); root.position.z = 9 * e; root.rotation.x = Math.PI * Math.min(1, 1.2 * e); root.position.y = 0; root.position.z += Math.sin(root.rotation.x) * B.h / 2; root.position.y = -B.h / 2 * (1 - Math.cos(root.rotation.x)); });
  }
  if (F.light) {
    const h = B.holes.find(h => h[2] < 1), m = new T.Mesh(new T.CylinderGeometry(.35, .35, 9, 24, 1, true), new T.MeshBasicMaterial({color: 0xffd84a, transparent: true, opacity: .75, side: T.DoubleSide, depthWrite: false})); m.geometry.rotateX(Math.PI / 2); m.position.set(h[0], h[1], -4.5); root.add(m);
    const lamp = new T.Mesh(new T.SphereGeometry(1.6, 24, 16), new T.MeshBasicMaterial({color: 0xffd84a})); lamp.position.set(h[0], h[1], B.t + 5); root.add(lamp);
    const beam = new T.Mesh(new T.CylinderGeometry(1.4, .4, 4, 24, 1, true), new T.MeshBasicMaterial({color: 0xffd84a, transparent: true, opacity: .4, side: T.DoubleSide, depthWrite: false})); beam.geometry.rotateX(Math.PI / 2); beam.position.set(h[0], h[1], B.t + 2.2); root.add(beam);
    fx.push(x => { const e = ramp(x, .3, .6); m.visible = e > 0; m.scale.z = e || .01; m.position.z = -4.5 * e; });
  }

  // parts
  for (const r of done) root.add(part(k, r));
  for (const r of now) {
    const o = part(k, r, true), z = o.position.z, from = F.hover || (r === "PS1" ? 15 : /^(J|C5|C6|C7|LK)/.test(r) && !mic ? 14 : mic ? 6 : k === "touch" ? 9 : 12); root.add(o); items.push({o, r});
    fx.push(x => o.position.z = z + up * from * (F.hover ? 1 : F.down ? 0 : 1 - ramp(x, .3, .85)));
    if (POLAR[k].includes(r) && !(F.v === TOP)) rings.add(r);
  }
  if (F.guides) for (const [n, [x, y]] of pinsOf(k, "PS1").entries()) { const c = x > 30 ? 0xe2801a : 0x2f8fe0, m = cyl(.16, .16, 1, c, 0, new T.MeshBasicMaterial({color: c})), l = root.children.find(o => o === items[0].o); m.position.set(x, y, B.t); root.add(m, ring(k, x, y, .95, c, .3)); fx.push(() => { const h = l.position.z - B.t - 4.5; m.visible = h > .2; m.scale.z = Math.max(.01, h); }); }
  if (F.gap) for (const q of [[6.2, -21.5, 57.5, -21], [6.2, -33.5, 57.5, -33], [6.2, -33.5, 6.7, -21], [57, -33.5, 57.5, -21]]) root.add(slab(q[0], q[1], B.t, q[2], q[3], B.t + .1, 0x35c46a));      // its printed rectangle

  // solder on the back: cones on the joints already made, then the iron
  const cone = ([x, y, d]) => { const m = cyl(d / 2 + .45, .3, .9, 0xd2d1c7, 0); m.rotation.x = Math.PI; m.position.set(x, y, 0); root.add(m); return m; };
  if (k === "main" && !s.intro) for (const p of soldered) cone(p);
  if (F.iron) {
    const J = F.iron.flatMap(e => joints(k, e)).filter(p => !soldered.some(q => q[0] === p[0] && q[1] === p[1])), t = ironTool(.8), C = J.map(cone); lean(t, -.55, -.35, -1); root.add(t); dur = 1.6 + .32 * J.length;
    for (const [x, y, d] of J) { const m = new T.Mesh(new T.RingGeometry(d / 2 + .7, d / 2 + 1.05, 32), new T.MeshBasicMaterial({color: 0xe2801a, side: T.DoubleSide})); m.position.set(x, y, -.05); root.add(m); }
    fx.push(x => { const u = Math.max(0, x - .12) / .8 * J.length, n = Math.min(J.length - 1, Math.floor(u)), e = ease((u - n) / .35), a = J[Math.max(0, n - 1)], b = J[n], out = x > .94 ? ramp(x, .94, 1) * 25 : 0; C.forEach((c, i) => c.visible = i < n || i === n && u - n > .45);
      t.position.set(a[0] + (b[0] - a[0]) * e - out, a[1] + (b[1] - a[1]) * e, -1 - 3 * Math.sin(Math.PI * Math.min(1, e)) - out); });
  } else dur = R0 || F.put || F.try ? 2.2 : F.paste || F.plate ? 3 : 1.6;
  if (F.cut) {
    const J = F.cut.flatMap(r => pinsOf(k, r)), g = [-1, 1].map(d => { const q = new T.Group(), b = new T.Mesh(new T.ConeGeometry(1.6, 6, 4), mat("b4bac0")), h = slab(0, -1.2, -1.2, 22, 1.2, 1.2, 0xc0392b); b.rotation.z = d * Math.PI / 2; b.position.x = d * 3; h.position.x = d * 17; q.add(b, h); return q; }).map(m => { m.userData.name = "Side cutters"; root.add(m); return m; }), W = J.map(([x, y]) => { const m = cyl(.3, .3, 8, 0xd2d1c7, 0); m.rotation.x = Math.PI; m.position.set(x, y, -.9); root.add(m); return m; }); dur = 5;
    fx.push(x => { const u = Math.max(0, x - .08) / .84 * J.length, n = Math.min(J.length - 1, Math.floor(u)), f = u - n, [px, py] = J[n], shut = f > .35 && f < .75 ? 0 : 1.4; W.forEach((w, i) => { const v = Math.max(0, u - i - .5); w.position.z = -.9 - 26 * v * v; w.visible = v < 1.2; }); g[0].position.set(px - shut, py, -1.9); g[1].position.set(px + shut, py, -1.9); g.forEach(m => m.visible = x < .95); });
  }
  if (F.bridge) {
    const [r, a, b] = F.bridge, p = B.parts[r].at, q = slab(p[0] + a, p[1] + b - .75, B.t, p[0] + a + .9, p[1] + b + .15, B.t + .4, 0xe4e6e8), t = ironTool(.25); lean(t, .3, -.8, .8); root.add(q, t); dur = 4;
    fx.push(x => { const e = ramp(x, .35, .8), out = 1 - ramp(x, .1, .35) + ramp(x, .85, 1); q.scale.y = Math.max(.01, 1 - e); q.visible = e < .98; t.position.set(p[0] + a + .45, p[1] + b - .4 * e - 1.2 * e - 6 * out, B.t + .3 + 5 * out); });
  }

  // the meter
  const stops = F.probe && F.probe.s, pt = n => spot(k, n);
  if (F.probe) {
    const f = mic ? .32 : k === "touch" ? .8 : 1, blk = probe(F.probe.swap ? 0xd3302a : 0x1b1d20, f), red = probe(F.probe.swap ? 0x1b1d20 : 0xd3302a, f), g = pt(F.probe.k); lean(blk, up * -.35, -.9, up * .75); lean(red, up * .45, .8, up * .8); root.add(blk, red); blk.position.set(g[0], g[1], Z(.1));
    dur = 1 + 1.5 * stops.length;
    fx.push(x => { const u = Math.max(0, x - .1) / .88 * stops.length, n = Math.min(stops.length - 1, Math.floor(u)), a = pt(stops[Math.max(0, n - 1)][0]), b = pt(stops[n][0]), e = n || u > 0 ? ease((u - n) / .3) : 0, h = n ? Math.sin(Math.PI * e) : 1 - e; red.position.set(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, Z(.1 + 6 * f * h));
      const on = e >= 1; meter("", F.probe.mode === "diode" ? "Diode test" : "Ohms", on ? stops[n][1] : "···", on ? (stops[n][3] ? stops[n][3] + ": " : "") + stops[n][2] : ""); });
  }

  // rings and labels
  if (!s.intro) {
    for (const r of rings) { const p = B.parts[r].one; root.add(ring(k, p[0], p[1], p[2] / 2 + (mic ? .1 : .25), 0xf03030, mic ? .16 : .6)); }
    for (const r of now) { const c = middle(k, r), q = extent(k, r).getSize(new T.Vector3()); if (Math.max(q.x, q.y) < 4) root.add(ring(k, c[0], c[1], mic ? 1.15 : 1.7, 0xe2801a, mic ? .12 : .35)); }
    for (const r of refs(R0 && R0[2] ? R0[1] : F.empty)) { const c = B.parts[r].at; root.add(ring(k, c[0], c[1], 1.6, 0xffffff, .3)); }
  }
  root.updateMatrixWorld(true);
  const label = (w, p, o = {}) => { const d = document.createElement("div"); d.className = "mk " + (o.cls || ""); d.textContent = w; $("#marks").append(d); markers.push({d, p: root.localToWorld(new T.Vector3(...p)), ...o}); };
  const marks = [...(F.marks || [])];
  if (R0 && now.length < 3 && !mic) for (const r of now) marks.push([r, r]);
  if (F.bridge) label("bridge", [B.parts[F.bridge[0]].at[0] + F.bridge[1] + 1.6, B.parts[F.bridge[0]].at[1] + F.bridge[2] + .9, Z(1.2)], {on: () => t < .7});
  if (stops) for (const [n, w] of [[F.probe.k, F.probe.kn || "ground"], ...stops.map(q => [q[0], q[3]])]) marks.push([w, n]);
  for (const [w, n] of marks) {
    if (Array.isArray(n)) { label(w, [n[0], n[1], Z(n[2])]); continue; }
    const p = spot(k, n), q = B.parts[n.split(".")[0]], pad = /^TP|\./.test(n); if (pad) root.add(ring(k, p[0], p[1], mic ? .4 : 1.1, 0xe2801a, mic ? .12 : .4));
    const z = pad || F.cut || !q.lib || !(done.includes(n) || now.includes(n)) ? .2 : extent(k, n).getSize(new T.Vector3()).z * .8;
    label(w, [p[0], p[1], F.cut ? -1 : Z(z)], {left: pad && mic, low: !pad || !mic ? pad || now.includes(n) || !done.includes(n) : false});
  }
  if (R0) for (const r of now) {                                      // what tells which way round a part goes
    const p = B.parts[r], o = items.find(i => i.r === r).o, at = (x, y, z) => () => o.localToWorld(new T.Vector3(x, y, z)), n = /B(\d)B-XH/.exec(p.lib || "");
    if (n) label("slots", [0, 0, 0], {at: at((n[1] - 1) * 1.25, 2.35, 7.6)});
    if (/^CP_/.test(p.lib || "")) { const w = /P5/.test(p.lib) ? 5 : 2, g = [0, w].map((x, i) => { const m = cyl(.3, .3, i ? 5 : 8, 0xd2d1c7, 0); m.rotation.x = Math.PI; m.position.set(x, 0, -1); o.add(m); return m; }); label("long: +", [0, 0, 0], {at: at(-3, 0, -6), on: () => t < .7}); label("stripe: −", [0, 0, 0], {at: at(w * 1.7, 0, w * 2)}); }
    if (r === "MK1") label("lid", [0, 0, 0], {at: at(0, 0, 1.5)});
    if (/^PinHeader/.test(p.lib || "")) label("short", [0, 0, 0], {at: at(3, -4, -2.5), on: () => t < .7});
  }

  for (const x of [...before, F]) if (x.row && x.row[3]) {              // the pen marks beside pin 1
    const q = B.parts[x.row[1]].one, d = PEN[x.row[1]], c = document.createElement("canvas"), g = c.getContext("2d"), dot = x.row[3] === "red dot"; c.width = 160; c.height = 96; g.fillStyle = "#ff5146"; g.font = "700 88px 'Bradley Hand','Comic Sans MS',cursive"; g.textAlign = "center"; g.textBaseline = "middle";
    if (dot) { g.arc(80, 48, 30, 0, 7); g.fill(); } else g.fillText(x.row[3], 80, 52);
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(5, 3), new T.MeshBasicMaterial({map: tx, transparent: true})); m.position.set(q[0] + d[0], q[1] + d[1], B.t + .07); m.renderOrder = 3; root.add(m);
  }

  // where to look: the whole board first, then close
  const tall = Math.max(6, ...now.map(r => extent(k, r).max.z - B.t + 4)), whole = [[0, B.w], [-B.h, 0], [bottom ? -1 : 0, mic ? 1 : now.includes("PS1") ? 34 : tall]];
  const spots = F.iron ? F.iron.flatMap(e => joints(k, e)).map(p => [p[0], p[1]]) : null, F0 = F.f || spots || (now.length && F.f !== null ? now : null), wide = F.paste === "set" ? (k === "main" ? 14 : 18) : F.plate ? (mic ? 8 : 16) : 0;
  let close = null;
  if (F0) {
    const b = new T.Box3(); for (const r of F0) { if (Array.isArray(r)) b.expandByPoint(new T.Vector3(r[0], r[1], top)); else if (/\./.test(r) || !B.parts[r].lib) { const p = spot(k, r); b.expandByPoint(new T.Vector3(p[0], p[1], top)); } else if (r !== "PS1" && !done.includes(r) && !now.includes(r)) { const e = extent(k, r); b.expandByPoint(new T.Vector3(e.min.x, e.min.y, top)); b.expandByPoint(new T.Vector3(e.max.x, e.max.y, top)); } else b.union(extent(k, r)); }
    b.applyMatrix4(new T.Matrix4().makeTranslation(root.position.x, 0, 0).multiply(new T.Matrix4().makeRotationY(root.rotation.y)));
    const p = F.pad ?? (spots ? 14 : mic ? 2.5 : k === "touch" ? 6 : 7), z = b.max.z; close = [[b.min.x - p, b.max.x + p], [b.min.y - p, b.max.y + p], [Math.min(0, b.min.z), z + (F.hover || (now.length ? 3 : 0)) * small]];
    if (close[0][1] - close[0][0] > B.w * .75 && !F.f) close = null;
  }
  for (const a of [0, 1]) { const e = wide; whole[a] = [whole[a][0] - e, whole[a][1] + e]; }
  if (F.iron || F.cut) whole[2] = [-4, 0];
  if (F.paste === "set" && k !== "main") { whole[1] = k === "touch" ? [-80, 20] : [-26, 74]; whole[0] = k === "touch" ? [-12, 95] : [-43, 64]; }
  view = F.v || s.view || (F.iron || F.cut ? BACK : now.some(r => /^(J|C[567]$)/.test(r)) && k === "main" ? [.18, -.8, .75] : [0, -.42, 1]);
  fov = F.far ? 5 : 26;
  stages = close && !F.f ? [whole, close] : [close || whole]; stageNo = 0; box = stages[0];
  $("#play").hidden = !fx.length;
  const key = i + "/" + row; if (key !== scene.key) { scene.key = key; touched = false; fit(true); } else if (!touched) fit(false);
  if (stages.length > 1) dur = Math.max(dur, 2.4);
  pose(0); play = -.12; playing = !!fx.length && !reduce; if (reduce) { $("#pl").textContent = "Play"; pose(1); }
  dirty = true; loop();
}
const PEN = {J1: [-4.6, 1], J5: [6.8, -4], J6: [-4.6, 0], J10: [-2.8, .4], J11: [0, 3.4]};
function pose(x) {
  t = x; $("#t").value = Math.round(x * 1000);
  for (const f of fx) f(x);
  const n = stages && stages.length > 1 && x > .22 ? 1 : 0;
  if (stages && n !== stageNo) { stageNo = n; box = stages[n]; if (!touched) fit(false); }
  world.updateMatrixWorld(true); dirty = true;
}

// ---------- camera: orbit about a target, z up
const tgt = new T.Vector3(), want = {tgt: new T.Vector3(), th: 0, ph: 1, d: 500}, now = {th: 0, ph: 1, d: 500};
let first = true;
function fit(reset) {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h || !box) return;
  if (cam.fov !== fov) { const f = Math.tan(cam.fov * Math.PI / 360) / Math.tan(fov * Math.PI / 360); now.d *= f; cam.fov = fov; }
  const d = V(view).normalize();
  if (reset) { want.th = Math.atan2(d.y, d.x); want.ph = Math.acos(d.z); while (want.th - now.th > Math.PI) want.th -= 2 * Math.PI; while (want.th - now.th < -Math.PI) want.th += 2 * Math.PI; }
  const r = new T.Vector3(0, 0, 1).cross(d).normalize(), u = d.clone().cross(r), pts = [];
  for (let i = 0; i < 8; i++) pts.push(V([box[0][i & 1], box[1][i >> 1 & 1], box[2][i >> 2]]));
  const lim = a => { const v = pts.map(p => p.dot(a)); return [Math.min(...v), Math.max(...v)]; };
  const [x0, x1] = lim(r), [y0, y1] = lim(u), [z0, z1] = lim(d), tan = Math.tan(cam.fov * Math.PI / 360);
  const uh = Math.max(80, h - 116);                      // clear of the slider and the button
  want.d = Math.max((y1 - y0) / 2 / tan * h / uh, (x1 - x0) / 2 / tan * h / w) * 1.06 + (z1 - z0) / 2;
  want.tgt.copy(r).multiplyScalar((x0 + x1) / 2).addScaledVector(u, (y0 + y1) / 2).addScaledVector(d, (z0 + z1) / 2);
  if (first || reduce) { first = false; tgt.copy(want.tgt); Object.assign(now, {th: want.th, ph: want.ph, d: want.d}); }
  dirty = true; loop();
}
const size = new ResizeObserver(() => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (!touched) fit(false); dirty = true; loop(); });

let running = false, lastT = 0;
function loop() { if (!running) { running = true; lastT = performance.now(); requestAnimationFrame(frame); } }
function frame(ts) {
  const dt = Math.min(.05, Math.max(0, (ts - lastT) / 1000)); lastT = ts;
  let busy = false;
  if (playing) {
    play += dt / dur;
    if (play >= 1) { play = 1; playing = false; $("#pl").textContent = "Replay"; } else $("#pl").textContent = "Pause";
    if (play >= 0) pose(play);
    busy = true;
  }
  const k = 1 - Math.exp(-dt * 9), g = (a, b) => Math.abs(b - a) > 1e-3 ? (busy = true, a + (b - a) * k) : b;
  now.th = g(now.th, want.th); now.ph = g(now.ph, want.ph); now.d = g(now.d, want.d);
  if (tgt.distanceTo(want.tgt) > .01) { tgt.lerp(want.tgt, k); busy = true; } else tgt.copy(want.tgt);
  if (busy || dirty) {
    dirty = false;
    const s = Math.sin(now.ph), dir = new T.Vector3(Math.cos(now.th) * s, Math.sin(now.th) * s, Math.cos(now.ph));
    cam.position.copy(tgt).addScaledVector(dir, now.d); cam.lookAt(tgt); cam.near = Math.max(1, now.d - 170); cam.far = now.d + 260; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const side = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), high = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    sun.target.position.copy(tgt); sun.position.copy(tgt).addScaledVector(dir, 200).addScaledVector(side, -140).addScaledVector(high, 220);
    fill.target.position.copy(tgt); fill.position.copy(tgt).addScaledVector(dir, 200).addScaledVector(side, 220);
    R.render(sc, cam);
    const w = stage.clientWidth, h = stage.clientHeight, v = new T.Vector3();
    const put = [];
    for (const m of markers) { m.d.hidden = m.on && !m.on(); if (m.d.hidden) continue; v.copy(m.at ? m.at() : m.p).project(cam); const x = (v.x + 1) / 2 * w - (m.left ? 34 : 0), y0 = (1 - v.y) / 2 * h, W = m.w ||= m.d.offsetWidth; let y = y0 - (m.low ? 22 : 0), X = x;
      const hit = (a, b) => put.some(q => Math.abs(q[0] - a) < (q[2] + W) / 2 + 2 && Math.abs(q[1] - b) < 23);       // no label over another
      if (!m.left && hit(x, y)) { const o = [[x, y0 + 22], [x - W / 2 - 14, y0], [x + W / 2 + 14, y0], [x, y0 - 44], [x, y0 + 44]].find(c => !hit(...c)); if (o) [X, y] = o; }
      put.push([X, y, W]); m.d.style.transform = `translate(${X.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; }
  }
  if (busy) requestAnimationFrame(frame); else running = false;
}

// ---------- hands
const ptr = new Map(); let moved = 0, pinch = 0;
const pan = (dx, dy) => { const f = 2 * now.d * Math.tan(cam.fov * Math.PI / 360) / stage.clientHeight; want.tgt.addScaledVector(new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), -dx * f).addScaledVector(new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), dy * f); };
const near = 12, far = 700, zoom = f => { want.d = Math.min(far, Math.max(near, want.d * f)); touched = true; loop(); };
cv.addEventListener("pointerdown", e => { cv.setPointerCapture(e.pointerId); if (!ptr.size) moved = 0; ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
cv.addEventListener("pointermove", e => {
  const o = ptr.get(e.pointerId); if (!o) return;
  const dx = e.clientX - o[0], dy = e.clientY - o[1]; moved += Math.abs(dx) + Math.abs(dy); ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (moved < 5) return;
  touched = true;
  if (ptr.size === 1) { if (e.buttons & 2 || e.shiftKey) pan(dx, dy); else { want.th -= dx * .008; want.ph = Math.min(3.1, Math.max(.04, want.ph - dy * .008)); } }
  else if (ptr.size === 2) { const [a, b] = [...ptr.values()], L = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) want.d = Math.min(far, Math.max(near, want.d * pinch / L)); pinch = L; pan(dx / 2, dy / 2); }
  loop();
});
const lift = e => { if (!ptr.delete(e.pointerId)) return; pinch = 0; if (e.type === "pointerup" && moved < 5 && !ptr.size) name(e); };
cv.addEventListener("pointerup", lift); cv.addEventListener("pointercancel", lift);
cv.addEventListener("contextmenu", e => e.preventDefault());
cv.addEventListener("wheel", e => { e.preventDefault(); zoom(Math.exp(e.deltaY * (e.ctrlKey ? .01 : .0012))); }, {passive: false});
function name(e) {
  const b = cv.getBoundingClientRect(), ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam);
  const hit = ray.intersectObjects(world.children, true).find(h => h.object.userData.name && h.object.visible);
  $("#tip").textContent = hit ? hit.object.userData.name : "";
}
$("#fitb").onclick = () => { touched = false; fit(true); };
$("#t").oninput = e => { playing = false; $("#pl").textContent = "Play"; pose(e.target.value / 1000); loop(); };
$("#pl").onclick = () => { if (playing) { playing = false; $("#pl").textContent = "Play"; } else { play = t >= .999 ? 0 : t; playing = true; loop(); } };

// ---------- parts
(async () => {
  try {
    const r = await fetch("boards.json");
    if (!r.ok) throw new Error(r.status);
    data = await r.json();
    show = scene; size.observe(stage); scene(ALL[cur]);
    window.guide = {ALL, frames, go, pose, tex, jump: x => { playing = false; tgt.copy(want.tgt); Object.assign(now, {th: want.th, ph: want.ph, d: want.d}); pose(x); loop(); }};
  } catch (e) { $("#tip").textContent = "The 3D parts did not load. Reload the page."; console.error(e); }
})();
}
}
