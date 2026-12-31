{
const $ = s => document.querySelector(s), T = window.THREE, V = (a) => new T.Vector3(...a);
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const INTRO = {t: "Before you start", do: [
  "Print the parts: HA panel build. Make the boards and leads: Electronics page.",
  "Tools: ball-end keys 2.0 and 2.5, small Phillips, drills 1.6 and 4.0, iron with insert tips, hot-melt, long-nose pliers, tweezers.",
  "Left and right are as seen from the screen.",
  "Orange: this step. Red: screws. Blue: leads. Drag to turn, pinch or scroll to zoom, tap a part for its name."], link: [BUILD, EL],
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

const COL = {print: 0xc3c7cc, board: 0x6f9a83, metal: 0x9ba1a8, glass: 0x33383e, a: 0xe2801a, b: 0xb5651d, screw: 0xd23c3c, lead: 0x2f6fd6, dark: 0x4a4d52, brass: 0xc99a2e, old: 0x93acd0};
const kind = n => /^LEAD_|plug_env/.test(n) ? "old" : /^(FOAM|FOOT)/.test(n) ? "dark" : n === "LCD_glass" ? "glass" : /cooler|^SPK_|PS1|PIPWR|conn$/.test(n) ? "metal" : /pcb|PCB|PI5|_low|_tall|components|RESP_top|RESP_mic|LCD_board|PD_5807|strip|VEML_env|BME680_env|LD2410/.test(n) ? "board" : "print";
const mats = {};
const mat = (c, ghost) => mats[c + !!ghost] ||= new T.MeshStandardMaterial({color: COL[c], roughness: .72, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, side: T.DoubleSide, ...(ghost ? {transparent: true, opacity: .1, depthWrite: false} : {})});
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
    i3: () => cyl(2.3, -5.7, 0), i25: () => cyl(1.8, -5.7, 0), mag2: () => cyl(4, -1, 1), mag1: () => cyl(4, -.5, .5), drill: () => { cyl(.8, -5.3, 22); cyl(2.6, 22, 34); },
    h13: () => box(7.6, 2.5, -9, 5), h25: () => box(12.7, 5, -9, 5), h23: () => box(7.6, 5, -9, 5),
    usb: () => { for (const [x, y, z, a, b, c] of [[2.4, 9, 5.6, 0, -4.5, 0], [2.4, 5.6, 62, 2.4, -6.5, 28.2]]) { const g = new T.BoxGeometry(x, y, z); g.translate(a, b, c); L.push(g); } }})[k]();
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
  const q = /^[A-Z]/.test(n) ? geom(n) : fast(n), o = new T.Group(), m = new T.Mesh(q.g, mat(c, ghost)), l = new T.LineSegments(q.e, ghost ? inkGhost : ink);
  m.userData = {name: NAMES[n] || NAMES[n.replace(/\.\d+$/, "")] || "", ghost};
  if (ghost) m.renderOrder = 5;
  o.add(m, l);
  return o;
}
const box = new T.Box3(), wantPts = (o, off) => { box.setFromObject(o); if (box.isEmpty()) return; for (let i = 0; i < 8; i++) fitPts.push(new T.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).add(off)); };

// The cap's way: stood on end inside the unit, pushed up through the top opening, levelled, lowered (as checked in the model)
const CC = new T.Vector3(-2.55, -28.75, 39.9);
function capKeys() {
  const b = Math.PI / 9, d = new T.Vector3(0, Math.sin(b), Math.cos(b)), x = new T.Vector3(1, 0, 0), q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(d, x, d.clone().cross(x)));
  const on = s => new T.Vector3(-2.55, -26, 36).addScaledVector(d, s), I = new T.Quaternion();
  return [[on(-82), q], [on(0), q], [on(98), q], [CC.clone().add(V(up(62))), I], [CC.clone(), I]];
}
function scene(s) {
  world.clear(); items = []; markers = []; fitPts = []; $("#marks").innerHTML = ""; $("#tip").textContent = "";
  const O = new T.Vector3(), only = s.fit && new Set(s.fit);
  for (const e of s.base) { const [n, off] = Array.isArray(e) ? e : [e, [0, 0, 0]], o = body(n, kind(n)); o.position.set(...off); world.add(o); if (!only || only.has(n)) wantPts(o, O); }
  for (const n of s.ghost || []) { const o = body(n, "print", true); world.add(o); if (!only || only.has(n)) wantPts(o, O); }
  let slot = 0, k = -1;
  for (const m of s.move) {
    const len = m.slow || 1;
    if (m.w === "same") { slot -= len; } else k++;
    const reg = (o, keys, focus) => {
      world.add(o);
      const line = new T.Line(new T.BufferGeometry().setFromPoints(keys.map(q => q[0])), path);
      items.push({o, keys, a: slot, len, hide: m.hide});
      if (focus) for (const q of [keys[0], keys[keys.length - 1]]) { o.position.set(0, 0, 0); if (q[1]) o.quaternion.copy(q[1]); o.updateMatrixWorld(true); wantPts(o, q[0]); }
      return line;
    };
    if (m.n) {
      const c = m.c || "a", end = m.to || [0, 0, 0];
      if (m.cap) {
        const g = new T.Group(); for (const n of m.n) { const o = body(n, /HOUSING/.test(n) ? "a" : "b"); o.position.copy(CC).negate(); g.add(o); }
        reg(g, capKeys(), true);
      } else {
        const g = new T.Group(); for (const n of m.n) g.add(body(n, c === "own" ? kind(n) : c));
        const keys = [m.from, ...(m.via || []), end].map(p => [V(p)]);
        reg(g, keys, !only || m.n.some(n => only.has(n)));
        if (!s.intro && c !== "screw" && c !== "dark") {
          box.setFromObject(g); const ctr = box.getCenter(new T.Vector3()).sub(g.position), ln = new T.Line(new T.BufferGeometry().setFromPoints(keys.map(q => q[0].clone().add(ctr))), path); ln.computeLineDistances(); ln.userData.path = items.length - 1; world.add(ln);
        }
      }
    } else {
      const seats = m.ps || m.p.map((p, i) => [p, m.d || m.ds[i]]), col = m.c || (/^i|mag/.test(m.f) ? "brass" : "screw");
      for (const [p, d] of seats) {
        const o = body(m.f, col), dir = V(d).normalize(), q = new T.Quaternion();
        if (/^[hu]/.test(m.f)) q.setFromEuler(new T.Euler(-Math.PI / 15, 0, 0)); else q.setFromUnitVectors(new T.Vector3(0, 0, -1), dir);
        reg(o, [[V(p).addScaledVector(dir, -(m.far || 26)), q], [V(p), q]], !only || only.has(m.f));
        const ln = new T.Line(new T.BufferGeometry().setFromPoints([V(p).addScaledVector(dir, -(m.far || 26)), V(p)]), path); ln.computeLineDistances(); ln.userData.path = items.length - 1; world.add(ln);
      }
    }
    slot += len;
  }
  slots = Math.max(1, slot);
  for (const [w, p] of s.marks || []) { const d = document.createElement("div"); d.className = "mk"; d.textContent = w; $("#marks").append(d); markers.push({d, p: V(p)}); }
  $("#play").hidden = !s.move.length;
  viewDir = s.view; touched = false; fit(true);
  pose(reduce ? .0 : s.intro ? .0 : 0);
  play = !reduce && s.move.length ? -.55 : 0;           // a short look at the parts before they move
  if (reduce) $("#pl").textContent = "Play";
  playing = !reduce && !!s.move.length;
  dirty = true; loop();
}
let playing = false;
function pose(x) {
  t = x; $("#t").value = Math.round(x * 1000);
  for (const it of items) {
    let u = Math.min(1, Math.max(0, (x * slots - it.a) / it.len));
    it.u = u;
    const n = it.keys.length - 1, f = Math.min(n - 1, Math.floor(u * n)), r = u * n - f, e = r * r * (3 - 2 * r), A = it.keys[f], B = it.keys[f + 1];
    it.o.position.lerpVectors(A[0], B[0], e);
    if (A[1]) it.o.quaternion.slerpQuaternions(A[1], B[1], e);
    it.o.visible = !it.hide || x * slots >= it.a - .001;
  }
  world.children.forEach(o => { if (o.userData.path != null) o.visible = items[o.userData.path].u < .98 && items[o.userData.path].o.visible; });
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
    play += dt / (slots * .95);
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
