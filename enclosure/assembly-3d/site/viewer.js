{
const $ = s => document.querySelector(s), T = window.THREE, V = (a) => new T.Vector3(...a);
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const INTRO = {t: "Before you start", do: [
  "Print the parts: HA panel build. Make the boards and leads: Electronics page.",
  "Tools: ball-end keys 2.0 and 2.5, small Phillips, drills 1.6 and 4.0, iron with insert tips, hot-melt, long-nose pliers, tweezers.",
  "Left and right are as seen from the screen.",
  "Orange: this step. Red: screws. Wires: their real colours, black ones with their marks. Drag to turn, pinch or scroll to zoom, tap a part for its name."], link: [BUILD, EL],
  base: [], view: [.7, .62, .35], intro: true,
  move: [{n: ["HOUSING_F_front", "HOUSING_F_plate"], c: "print", from: [0, 0, 0]}, {n: CAPS, c: "print", from: [0, 0, 60], w: "same"}, {n: [...DISPLAY, ...MAIN], c: "own", from: [0, 110, 0], w: "same"},
   {n: ["HOUSING_F_door", "GROMMET_usbc_F"], c: "print", from: [0, -90, 0], w: "same"}, {n: [...LOWER, ...BOXES, ...TOUCH, ...RADAR], c: "own", from: up(-120), w: "same"}]};
const ALL = [INTRO, ...STEPS];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- step list and words: these work even if the 3D does not
let cur = -1, show = null;
$("#pick").innerHTML = `<option value="0">Before you start</option>` + [...new Set(STEPS.map(s => s.s))].map(g => `<optgroup label="${g}">` + STEPS.map((s, i) => s.s === g ? `<option value="${i + 1}">${i + 1}. ${esc(s.t)}</option>` : "").join("") + `</optgroup>`).join("");
function words(s) {
  const head = s.table && s.table[0].length > 2;
  $("#txt").innerHTML = `<h2>${esc(s.t)}</h2><div class="need">${(s.need || []).map(n => `<span>${esc(n)}</span>`).join("")}</div><ol class="${s.do.length < 2 || s.intro ? "one" : ""}">${s.do.map(d => `<li>${esc(d)}</li>`).join("")}</ol>`
    + (s.warn ? `<p class="warn">${esc(s.warn)}</p>` : "")
    + (s.table ? `<table>${s.table.map((r, i) => `<tr>${r.map(c => head && !i ? `<th>${esc(c)}</th>` : `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table>` : "")
    + (s.link ? (Array.isArray(s.link[0]) ? s.link : [s.link]).map(l => `<a href="${l[1]}" target="_blank" rel="noopener">${l[0]}</a>`).join(" ") : "");
  $("#txt").scrollTop = 0;
}
function go(i, hash = true) {
  i = Math.max(0, Math.min(ALL.length - 1, i));
  if (i === cur) return;
  cur = i;
  words(ALL[i]);
  $("#pick").value = i;
  $("#back").disabled = i === 0;
  $("#next").textContent = i === 0 ? "Start" : i === ALL.length - 1 ? "Back to start" : "Next";
  if (hash) { try { history.replaceState(null, "", i ? "#step-" + i : "#start") } catch (e) {} }
  if (show) show(ALL[i]);
}
const fromHash = () => +(/^#step-(\d+)$/.exec(location.hash) || [0, 0])[1];
$("#pick").onchange = e => go(+e.target.value);
$("#back").onclick = () => go(cur - 1);
$("#next").onclick = () => go((cur + 1) % ALL.length);
addEventListener("hashchange", () => go(fromHash(), false));
addEventListener("keydown", e => { if (/SELECT|INPUT/.test(e.target.tagName)) return; if (e.key === "ArrowRight") go(cur + 1); if (e.key === "ArrowLeft") go(cur - 1); });
go(fromHash(), false);

// ---------- 3D
if (!T) $("#tip").textContent = "The 3D library did not load. Reload the page.";
else start();

function start() {
const cv = $("#c"), stage = $("#stage");
let R;
try { R = new T.WebGLRenderer({canvas: cv, antialias: true, alpha: true}); } catch (e) { $("#tip").textContent = "This browser can't show 3D."; return; }
R.setPixelRatio(Math.min(devicePixelRatio, 2));
const sc = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 10, 4000);
cam.up.set(0, 0, 1);
const sun = new T.DirectionalLight(0xffffff, 2.1), fill = new T.DirectionalLight(0xffffff, .7);
sc.add(new T.HemisphereLight(0xffffff, 0x9a9da3, 1.5), sun, sun.target, fill, fill.target);
const world = new T.Group(); sc.add(world);

const COL = {print: 0xc3c7cc, board: 0x6f9a83, metal: 0x9ba1a8, glass: 0x33383e, a: 0xe2801a, b: 0xb5651d, screw: 0xd23c3c, dark: 0x4a4d52, brass: 0xc99a2e, film: INK.film, usb: INK.usb};
const kind = n => /^(FOAM|FOOT)/.test(n) ? "dark" : n === "LCD_glass" ? "glass" : /cooler|^SPK_|PS1|PIPWR|conn$/.test(n) ? "metal" : /pcb|PCB|PI5|_low|_tall|components|RESP_top|RESP_mic|LCD_board|PD_5807|strip|VEML_env|BME680_env|LD2410/.test(n) ? "board" : "print";
const mats = {};
const mat = (c, ghost) => mats[c + (ghost || false)] ||= new T.MeshStandardMaterial({color: COL[c], roughness: .72, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, side: T.DoubleSide, ...(ghost ? {transparent: true, opacity: ghost === "glass" ? .4 : .1, depthWrite: false} : {})});
const wireMat = new T.MeshStandardMaterial({vertexColors: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, side: T.DoubleSide});
const ink = new T.LineBasicMaterial({color: 0x15171a, transparent: true, opacity: .42}), inkGhost = new T.LineBasicMaterial({color: 0x808890, transparent: true, opacity: .3, depthWrite: false});
const path = new T.LineDashedMaterial({color: 0x2f6fd6, dashSize: 3, gapSize: 2.5, transparent: true, opacity: .9});

let geo = {}, items = [], slots = 1, markers = [], play = 0, t = 0, touched = false, fitPts = [], dirty = true, viewDir = [1, 1, 1];
const parts = {};
function geom(n) {
  if (geo[n]) return geo[n];
  const m = parts[n];
  if (!m) throw new Error("no part " + n);
  const raw = (s, A) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new A(u.buffer); };
  const q = raw(m.p, Int16Array), p = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) p[i] = q[i] / 100;
  const g = new T.BufferGeometry(), pos = new T.BufferAttribute(p, 3);
  g.setAttribute("position", pos); g.setIndex(new T.BufferAttribute(raw(m.i, Uint16Array), 1)); g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
  const e = new T.BufferGeometry();
  e.setAttribute("position", pos); 
  const E = raw(m.e, Uint16Array), keep = [];            // specks: edges too short to see shine through what is in front of them
  for (let k = 0; k < E.length; k += 2) { const a = E[k] * 3, b = E[k + 1] * 3; if (Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]) > .6 || E.length < 3000) keep.push(E[k], E[k + 1]); }
  e.setIndex(keep);
  parts[n] = 1;
  return geo[n] = {g, e};
}
// Fasteners stand along +z; z = 0 is the seat, the tip is at -z
function fast(k) {
  if (geo[k]) return geo[k];
  const L = [], cyl = (r, z0, z1, n = 20) => { const c = new T.CylinderGeometry(r, r, z1 - z0, n); c.rotateX(Math.PI / 2); c.translate(0, 0, (z0 + z1) / 2); L.push(c); };
  const box = (x, y, z0, z1) => { const c = new T.BoxGeometry(x, y, z1 - z0); c.translate(0, 0, (z0 + z1) / 2); L.push(c); };
  ({b3: () => { cyl(2.85, 0, 1.65); cyl(1.5, -8, 0); }, c3: () => { cyl(2.75, 0, 3); cyl(1.5, -5, 0); }, c25: () => { cyl(2.25, 0, 2.5); cyl(1.25, -6, 0); },
    i3: () => cyl(2.3, -5.7, 0), i25: () => cyl(1.8, -5.7, 0), mag2: () => cyl(4, -1, 1), mag1: () => cyl(4, -.5, .5), drill: () => { cyl(.8, -5.3, 22); cyl(2.6, 22, 34); }})[k]();
  const P = [], I = [], N = [], E = [];
  let o = 0, eo = 0;
  for (const c of L) {
    P.push(...c.attributes.position.array); N.push(...c.attributes.normal.array); for (const i of c.index.array) I.push(i + o); o += c.attributes.position.count;
    E.push(...new T.EdgesGeometry(c, 30).attributes.position.array);
  }
  const g = new T.BufferGeometry(), e = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setIndex(I); g.computeBoundingBox();
  e.setAttribute("position", new T.Float32BufferAttribute(E, 3));
  return geo[k] = {g, e};
}
function body(n, c, ghost) {
  const at = n.split("@"); n = at[0];
  const w = WIRES[n], q = w && !w.mesh ? geo[at.join("@")] ||= wireGeometry(T, w, at[1] && leadState(T, n, at[1])) : /^[A-Z]/.test(n) ? geom(n) : fast(n), o = new T.Group(), m = new T.Mesh(q.g, w && !w.mesh ? wireMat : mat(w ? w.mesh : c, ghost)), l = new T.LineSegments(q.e, ghost === true ? inkGhost : ink);
  m.userData = {name: NAMES[n] || NAMES[n.replace(/\.\d+$/, "")] || "", ghost};
  if (ghost) m.renderOrder = 5;
  o.add(m, l);
  return o;
}
const box = new T.Box3(), wantPts = (o, off) => { box.setFromObject(o); if (box.isEmpty()) return; for (let i = 0; i < 8; i++) fitPts.push(new T.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).add(off)); };

const boxOf = n => { const w = WIRES[n]; return (w && !w.mesh ? geo[n] ||= wireGeometry(T, w) : /^[A-Z]/.test(n) ? geom(n) : fast(n)).g.boundingBox; };
// 8 shapes per stretch of a bending lead; in between they are blended
function bender(o, n, it) {                               // o: the lead's group; the shapes are made when they are first needed
  const w = WIRES[n], FR = it.fr || 8, shape = {}, get = i => shape[i] ||= wireGeometry(T, w, i === it.segs * FR ? it.lead(it.segs - 1, 1) : it.lead(Math.floor(i / FR), i % FR / FR));
  const live = o.children.map((c, k) => { const src = k ? get(0).e : get(0).g, g = new T.BufferGeometry(); for (const a of Object.keys(src.attributes)) g.setAttribute(a, src.attributes[a].clone()); if (src.index) g.setIndex(src.index); c.geometry = g; c.frustumCulled = false; return g; });
  let was = -1;
  return u => {
    const [f, e] = span(it.segs, u), x = (f + e) * FR; if (Math.abs(x - was) < 1e-4) return; was = x;
    const i = Math.min(it.segs * FR - 1, Math.floor(x)), r = x - i, A = get(i), B = get(i + 1);
    live.forEach((g, k) => { const a = (k ? A.e : A.g).attributes, b = (k ? B.e : B.g).attributes; for (const q of ["position", "normal"]) { if (!g.attributes[q]) continue; const P = a[q].array, Q = b[q].array, O = g.attributes[q].array; for (let j = 0; j < O.length; j++) O[j] = P[j] + (Q[j] - P[j]) * r; g.attributes[q].needsUpdate = true; } });
  };
}
let views = [];
function scene(s) {
  world.clear(); items = []; markers = []; fitPts = []; $("#marks").innerHTML = ""; $("#tip").textContent = "";
  const M = motion(T, s, boxOf), O = new T.Vector3(), only = s.fit && new Set(s.fit), wants = n => !only || only.has(n);
  for (const b of M.still) { if (b.unseen) continue; const see = !b.ghost && s.glass && s.glass.includes(b.n) ? "glass" : b.ghost, o = body(b.n, b.ghost ? "print" : kind(b.n), see); o.position.copy(b.k.p); o.quaternion.copy(b.k.q); o.updateMatrixWorld(true); world.add(o); if (only ? only.has(b.n) : !b.n.includes("@")) wantPts(o, O); }
  for (const it of M.items) {
    const m = it.m, o = new T.Group(), col = m.c || (it.fast ? (/^i|mag/.test(m.f) ? "brass" : "screw") : m.cap ? "b" : "a"); world.add(o);
    for (const n of it.n) o.add(body(n, m.cap && /HOUSING/.test(n) ? "a" : col === "own" ? kind(n) : col, s.glass && s.glass.includes(n) ? "glass" : undefined));
    const q = {o, it, a: it.slot, len: it.len, show: m.show || s.intro}; items.push(q);
    if (it.lead) for (const p of items) if (p !== q && p.it.n[0] === it.n[0] && !p.end) p.end = it.slot;      // the same lead goes on in a later move
    if (it.lead) q.bend = bender(o.children[0], it.n[0], it);
    if (!it.keys) continue;
    if (it.fast ? wants(m.f) : !only || it.n.some(n => only.has(n))) for (const u of it.fast ? [.6, 1] : [0, 1]) { const k = poseAt(T, it, u); o.position.copy(k.p); o.quaternion.copy(k.q); o.updateMatrixWorld(true); for (const c of o.children) if (!isLead(it.n[o.children.indexOf(c)])) wantPts(c, O); }
    if (!s.intro && col !== "dark" && !(col === "screw" && !it.fast)) {     // its way, as a dashed line
      const c = it.c || (m.cap ? V(CC) : O), pts = []; for (let i = 0; i <= 40; i++) { const k = poseAt(T, it, i / 40); pts.push(c.clone().applyQuaternion(k.q).add(k.p)); }
      const ln = new T.Line(new T.BufferGeometry().setFromPoints(pts), path); ln.computeLineDistances(); ln.userData.path = items.length - 1; world.add(ln);
    }
  }
  slots = M.slots;
  views = [[0, s.view, fitPts]];
  for (const it of M.items) if (it.m.view || it.m.fit) {     // a move can turn the picture, and fill it with other bodies (at home) or points
    let pts = views[views.length - 1][2]; if (it.m.fit) { pts = []; for (const n of it.m.fit) { if (Array.isArray(n)) { pts.push(V(n)); continue; } const b = boxOf(n); for (let i = 0; i < 8; i++) pts.push(new T.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z)); } }
    views.push([it.slot, it.m.view || views[views.length - 1][1], pts]);
  }
  for (const [w, p, from] of s.marks || []) { const d = document.createElement("div"); d.className = "mk"; d.textContent = w; $("#marks").append(d); const f = from == null ? null : M.items.find(i => i.mi === from); markers.push({d, p: V(p), a: f ? f.slot : 0}); }
  $("#play").hidden = !s.move.length;
  viewDir = s.view; touched = false; fit(true);
  play = !reduce && s.move.length ? -.55 / slots : 0;     // a short look at the parts before they move
  pose(reduce && s.move.length ? 1 : 0);
  if (reduce) $("#pl").textContent = "Play";
  playing = !reduce && !!s.move.length;
  dirty = true; loop();
}
let playing = false;
function pose(x) {
  t = x; $("#t").value = Math.round(x * 1000);
  const now_ = x * slots;
  for (const q of items) {
    const u = q.u = Math.min(1, Math.max(0, (now_ - q.a) / q.len));
    if (q.bend) q.bend(u); else if (q.it.keys) { const k = poseAt(T, q.it, u); q.o.position.copy(k.p); q.o.quaternion.copy(k.q); }
    q.o.visible = (q.show || now_ >= q.a - .001) && !(q.end && now_ >= q.end - .001);            // a part shows up when its turn comes
  }
  world.children.forEach(o => { if (o.userData.path != null) o.visible = items[o.userData.path].u < .98 && items[o.userData.path].o.visible; });
  for (const m of markers) m.d.hidden = now_ < m.a - .001;
  let v = views[0]; for (const w of views) if (now_ >= w[0] - .001) v = w;
  if (v && (v[1] !== viewDir || v[2] !== fitPts)) { viewDir = v[1]; fitPts = v[2]; if (!touched) fit(true); }
  dirty = true;
}

// ---------- camera: orbit about a target, z up
const tgt = new T.Vector3(), want = {tgt: new T.Vector3(), th: 0, ph: 1, d: 500}, now = {th: 0, ph: 1, d: 500};
let first = true;
function fit(reset) {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h || !fitPts.length) return;
  const d = V(viewDir).normalize();
  if (reset) { want.th = Math.atan2(d.y, d.x); want.ph = Math.acos(d.z); while (want.th - now.th > Math.PI) want.th -= 2 * Math.PI; while (want.th - now.th < -Math.PI) want.th += 2 * Math.PI; }
  const r = new T.Vector3(0, 0, 1).cross(d).normalize(), u = d.clone().cross(r);
  const lim = a => { let lo = 1e9, hi = -1e9; for (const p of fitPts) { const v = p.dot(a); lo = Math.min(lo, v); hi = Math.max(hi, v); } return [lo, hi]; };
  const [x0, x1] = lim(r), [y0, y1] = lim(u), [z0, z1] = lim(d), tan = Math.tan(cam.fov * Math.PI / 360);
  const uh = Math.max(80, h - 64);                       // keep the parts above the slider
  want.d = Math.max((y1 - y0) / 2 / tan * h / uh, (x1 - x0) / 2 / tan * h / w) * 1.08 + (z1 - z0) / 2;
  const lift = want.d * tan * (h - uh) / h;
  want.tgt.copy(r).multiplyScalar((x0 + x1) / 2).addScaledVector(u, (y0 + y1) / 2 - lift * .8).addScaledVector(d, (z0 + z1) / 2);
  if (first || reduce) { first = false; tgt.copy(want.tgt); Object.assign(now, {th: want.th, ph: want.ph, d: want.d}); }
  dirty = true; loop();
}
const size = new ResizeObserver(() => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (!touched) fit(false); dirty = true; loop(); });

let running = false, last = 0;
function loop() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
function frame(ts) {
  const dt = Math.min(.05, Math.max(0, (ts - last) / 1000)); last = ts;
  let busy = false;
  if (playing) {
    play += dt / (slots * 1.05);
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
    cam.position.copy(tgt).addScaledVector(dir, now.d); cam.lookAt(tgt); cam.near = Math.max(8, now.d - 330); cam.far = now.d + 420; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const side = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), over = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    sun.target.position.copy(tgt); sun.position.copy(tgt).addScaledVector(dir, 200).addScaledVector(side, -140).addScaledVector(over, 220);
    fill.target.position.copy(tgt); fill.position.copy(tgt).addScaledVector(dir, 200).addScaledVector(side, 220);
    R.render(sc, cam);
    const w = stage.clientWidth, h = stage.clientHeight, v = new T.Vector3();
    for (const m of markers) { v.copy(m.p).project(cam); m.d.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px) translate(-50%,-50%)`; }
  }
  if (busy) requestAnimationFrame(frame); else running = false;
}

// ---------- hands
const ptr = new Map(); let moved = 0, pinch = 0;
const pan = (dx, dy) => { const f = 2 * now.d * Math.tan(cam.fov * Math.PI / 360) / stage.clientHeight; want.tgt.addScaledVector(new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), -dx * f).addScaledVector(new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), dy * f); };
const zoom = f => { want.d = Math.min(1800, Math.max(60, want.d * f)); touched = true; loop(); };
cv.addEventListener("pointerdown", e => { cv.setPointerCapture(e.pointerId); if (!ptr.size) moved = 0; ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
cv.addEventListener("pointermove", e => {
  const o = ptr.get(e.pointerId); if (!o) return;
  const dx = e.clientX - o[0], dy = e.clientY - o[1]; moved += Math.abs(dx) + Math.abs(dy); ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (moved < 5) return;
  touched = true;
  if (ptr.size === 1) { if (e.buttons & 2 || e.shiftKey) pan(dx, dy); else { want.th -= dx * .008; want.ph = Math.min(3.1, Math.max(.04, want.ph - dy * .008)); } }
  else if (ptr.size === 2) { const [a, b] = [...ptr.values()], L = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) want.d = Math.min(1800, Math.max(60, want.d * pinch / L)); pinch = L; pan(dx / 2, dy / 2); }
  loop();
});
const lift = e => { if (!ptr.delete(e.pointerId)) return; pinch = 0; if (e.type === "pointerup" && moved < 5 && !ptr.size) name(e); };
cv.addEventListener("pointerup", lift); cv.addEventListener("pointercancel", lift);
cv.addEventListener("contextmenu", e => e.preventDefault());
cv.addEventListener("wheel", e => { e.preventDefault(); zoom(Math.exp(e.deltaY * (e.ctrlKey ? .01 : .0012))); }, {passive: false});
function name(e) {
  const b = cv.getBoundingClientRect(), ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam);
  const hits = ray.intersectObjects(world.children, true).filter(h => { if (!h.object.isMesh) return false; let o = h.object; while (o) { if (!o.visible) return false; o = o.parent; } return true; });
  const hit = hits.find(h => !h.object.userData.ghost) || hits[0];
  $("#tip").textContent = hit ? hit.object.userData.name : "";
}
$("#fitb").onclick = () => { touched = false; fit(true); };
$("#t").oninput = e => { playing = false; $("#pl").textContent = "Play"; pose(e.target.value / 1000); loop(); };
$("#pl").onclick = () => { if (playing) { playing = false; $("#pl").textContent = "Play"; } else { play = t >= .999 ? 0 : t; playing = true; loop(); } };

// ---------- parts
(async () => {
  try {
    const r = await fetch("model.json");
    if (!r.ok) throw new Error(r.status);
    const rd = r.body.getReader(), buf = []; let got = 0;
    for (;;) { const {done, value} = await rd.read(); if (done) break; buf.push(value); got += value.length; $("#tip").textContent = `Loading the parts… ${(got / 1e6).toFixed(1)} MB`; }
    Object.assign(parts, JSON.parse(await new Blob(buf).text()));
    show = scene; size.observe(stage); scene(ALL[cur]);
    window.guide = {ALL, go, pose, jump: x => { playing = false; tgt.copy(want.tgt); Object.assign(now, {th: want.th, ph: want.ph, d: want.d}); pose(x); loop(); }};
  } catch (e) { $("#tip").textContent = "The 3D parts did not load. Reload the page."; console.error(e); }
})();
}
}
