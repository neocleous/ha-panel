{
const $ = s => document.querySelector(s), T = window.THREE, V = a => new T.Vector3(...a);
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const INTRO = {t: "Before you start", b: "main", intro: true, do: ["Main board first, then the touch board and the two microphone strips.", "Orange: this step. Red ring: pin 1, or +. With several values, Next goes one value at a time.", "Drag to turn, pinch or scroll to zoom, tap a part for its name.", "Leads and first power: Electronics page."], link: EL};
const ALL = [INTRO, ...STEPS], refs = s => s ? s.split(" ") : [];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- step list and words: these work even if the 3D does not
let cur = -1, row = 0, show = null;
$("#pick").innerHTML = `<option value="0">Before you start</option>` + Object.keys(BOARD).map(b => `<optgroup label="${BOARD[b]}">` + STEPS.map((s, i) => s.b === b ? `<option value="${i + 1}">${i + 1}. ${esc(s.t)}</option>` : "").join("") + `</optgroup>`).join("");
function words(s) {
  const extra = s.rows && s.rows.some(r => r[3]);
  $("#txt").innerHTML = `<h2>${esc(s.t)}</h2>` + (s.do.length ? `<ol class="${s.do.length < 2 || s.intro ? "one" : ""}">${s.do.map(d => `<li>${esc(d)}</li>`).join("")}</ol>` : "") + (s.warn ? `<p class="warn">${esc(s.warn)}</p>` : "") + (s.tip ? `<p class="tip">${esc(s.tip)}</p>` : "")
    + (s.rows ? `<table>${s.rows.map((r, i) => `<tr data-r="${i}"><td>${esc(r[0])}</td><td>${esc(r[1])}</td>${extra ? `<td>${esc(r[3] || "")}</td>` : ""}</tr>`).join("")}</table>` : "")
    + (s.link ? (Array.isArray(s.link[0]) ? s.link : [s.link]).map(l => `<a href="${l[1]}" target="_blank" rel="noopener">${l[0]}</a>`).join(" ") : "");
  $("#txt").scrollTop = 0;
}
function lit() {
  document.querySelectorAll("tr[data-r]").forEach((e, i) => { e.className = i === row ? "on" : i < row ? "done" : ""; });
  const e = $("tr.on"); if (e && row) e.scrollIntoView({block: "nearest"});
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
  $("#next").textContent = i === 0 ? "Start" : i === ALL.length - 1 ? "Back to start" : s.rows && row < s.rows.length - 1 ? "Next: " + s.rows[row + 1][0] : "Next";
  if (hash) { try { history.replaceState(null, "", i ? "#step-" + i : "#start") } catch (e) {} }
  if (show) show(s, same);
}
const last = i => ALL[i].rows ? ALL[i].rows.length - 1 : 0;
const next = () => { if (row < last(cur)) go(cur, row + 1); else go((cur + 1) % ALL.length); }, back = () => { if (row) go(cur, row - 1); else if (cur) go(cur - 1, last(cur - 1)); };
const fromHash = () => +(/^#step-(\d+)$/.exec(location.hash) || [0, 0])[1];
$("#pick").onchange = e => go(+e.target.value);
$("#back").onclick = back; $("#next").onclick = next;
$("#txt").addEventListener("click", e => { const r = e.target.closest("tr[data-r]"); if (r) go(cur, +r.dataset.r); });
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
R.setPixelRatio(Math.min(devicePixelRatio, 2));
const sc = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 10, 4000);
cam.up.set(0, 0, 1);
const sun = new T.DirectionalLight(0xffffff, 2), fill = new T.DirectionalLight(0xffffff, .7);
sc.add(new T.HemisphereLight(0xffffff, 0xa4a7ad, 1.7), sun, sun.target, fill, fill.target);
const world = new T.Group(); sc.add(world);

let data, geo = {}, tex = {}, items = [], markers = [], play = 0, t = 0, touched = false, dirty = true, playing = false, box = null, sheet = null, view = [0, -.42, 1];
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
  for (const [q, c] of lib(p.lib)) { const m = new T.Mesh(q, mat(c, now)); m.userData.name = ref + " " + (NAMES[k][ref] || nice[k + ref] || ""); g.add(m); }
  g.rotation.set(p.side === "B" ? Math.PI : 0, 0, p.rot * Math.PI / 180, "ZYX");
  g.position.set(p.at[0], p.at[1], p.side === "F" ? B.t : 0);
  return g;
}
const nice = {};
for (const s of STEPS) for (const r of s.rows || []) if (!r[2]) for (const x of refs(r[1])) nice[s.b + x] = r[0];
function ring(k, x, y, r, col, w) { const B = data.boards[k], m = new T.Mesh(new T.RingGeometry(r, r + w, 40), new T.MeshBasicMaterial({color: col, side: T.DoubleSide, depthTest: false, transparent: true})); m.position.set(x, y, over(B, .1)); m.renderOrder = 9; return m; }
const spot = (k, n) => { const [r, p] = n.split("."), q = data.boards[k].parts[r]; return p ? q.pads[p] : /^TP/.test(r) ? q.one : middle(k, r); };
const middle = (k, r) => { const q = data.boards[k].parts[r]; if (!q.lib) return Object.keys(q.pads).length ? Object.values(q.pads).reduce((a, p, i, l) => [a[0] + p[0] / l.length, a[1] + p[1] / l.length], [0, 0]) : q.at; const b = new T.Box3().setFromObject(part(k, r)), c = b.getCenter(new T.Vector3()); return [c.x, c.y]; };

function scene(s, same) {
  world.clear(); items = []; markers = []; $("#marks").innerHTML = ""; $("#tip").textContent = "";
  const k = s.b, B = data.boards[k], i = ALL.indexOf(s), root = new T.Group(), mic = k === "mic", rings = new Set(s.ring || []);
  world.add(root); root.add(boardOf(k));
  if (B.side === "B" && !s.plain) { root.rotation.y = Math.PI; root.position.x = B.w; }
  const before = ALL.slice(1, i).filter(x => x.b === k), done = [], now = [];
  if (s.intro) done.push(...Object.keys(B.parts).filter(r => B.parts[r].lib));
  for (const x of before) { for (const r of x.rows || []) if (!r[2]) done.push(...refs(r[1])); done.push(...(x.put || [])); }
  const R0 = s.rows && s.rows[row];
  if (s.rows) { for (const r of s.rows.slice(0, row)) if (!r[2]) done.push(...refs(r[1])); if (!R0[2]) now.push(...refs(R0[1])); }
  now.push(...(s.put || []), ...(s.try || []));
  const pasted = before.some(x => x.paste) || s.paste || s.intro, hot = before.some(x => x.heat) || s.intro;
  if (pasted) {
    const m = new T.Mesh(sheetGeo(B, shape({...B, holes: []})), new T.MeshStandardMaterial({map: picture(k + "-paste"), transparent: true, side: T.DoubleSide, roughness: hot ? .25 : .9, color: hot ? 0xffffff : 0xa2a6ab}));
    m.position.z = over(B, .06); m.renderOrder = 2; root.add(m); sheet = {m, B, paste: !!s.paste, heat: !!s.heat};
    if (s.paste) m.visible = false;
  } else sheet = null;
  if (s.paste) {
    const e = mic ? 3 : 7, g = new T.PlaneGeometry(B.w + 2 * e, B.h + 2 * e), o = new T.Group(), c = document.createElement("canvas"), px = mic ? 40 : 16;
    c.width = (B.w + 2 * e) * px; c.height = (B.h + 2 * e) * px;
    const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace;
    const draw = im => { const q = c.getContext("2d"); q.fillStyle = "#b9bec4"; q.fillRect(0, 0, c.width, c.height); q.globalCompositeOperation = "destination-out"; q.drawImage(im, e * px, e * px, B.w * px, B.h * px); q.globalCompositeOperation = "source-over"; x.needsUpdate = true; dirty = true; loop(); };
    const im = new Image(); im.onload = () => draw(im); im.src = k + "-paste.png";
    const m = new T.Mesh(g, new T.MeshStandardMaterial({map: x, side: T.DoubleSide, roughness: .5, metalness: .1, alphaTest: .5})); m.position.set(B.w / 2, -B.h / 2, 0); m.userData.name = "Stencil"; o.add(m); root.add(o);
    items.push({o, from: 24, stencil: true});
  }
  if (s.kapton || before.some(x => x.kapton) && !before.some(x => x.untape)) {          // on the plain face, over the sound hole
    const h = B.holes.reduce((a, b) => b[2] < a[2] ? b : a), m = new T.Mesh(new T.PlaneGeometry(3.4, 3.4), new T.MeshStandardMaterial({color: 0xd08a1c, side: T.DoubleSide, roughness: .4, transparent: true, opacity: .85}));
    m.position.set(h[0], h[1], B.t + .04); root.add(m); if (s.kapton) items.push({o: m, from: 5, z: B.t + .04, plain: true});
  }
  for (const r of done) root.add(part(k, r));
  for (const r of now) { const o = part(k, r, true); root.add(o); items.push({o, from: r === "PS1" ? 14 : mic ? 6 : 12, z: o.position.z}); if (POLAR[k].includes(r)) rings.add(r); }
  if (!s.intro) {
    for (const r of rings) { const p = B.parts[r].one; root.add(ring(k, p[0], p[1], p[2] / 2 + (mic ? .1 : .25), 0xf03030, mic ? .16 : .6)); }
    for (const r of now) { const c = middle(k, r), q = new T.Box3().setFromObject(part(k, r)).getSize(new T.Vector3()); if (Math.max(q.x, q.y) < 4) root.add(ring(k, c[0], c[1], mic ? 1.15 : 1.7, 0xe2801a, mic ? .12 : .35)); }
    for (const r of refs(R0 && R0[2] ? R0[1] : s.empty)) { const c = B.parts[r].at; root.add(ring(k, c[0], c[1], 1.6, 0xffffff, .3)); }
  }
  root.updateMatrixWorld(true);
  const marks = [...(s.marks || [])];
  if (R0 && now.length < 3 && !mic) for (const r of now) marks.push([r, r]);
  for (const [w, n] of marks) {
    const p = spot(k, n), d = document.createElement("div"); d.className = "mk"; d.textContent = w; $("#marks").append(d);
    const q = B.parts[n.split(".")[0]], pad = /^TP|\./.test(n); if (pad) root.add(ring(k, p[0], p[1], mic ? .4 : 1.1, 0xe2801a, mic ? .12 : .4));
    const top = pad || !q.lib || !(done.includes(n) || now.includes(n)) ? .2 : new T.Box3().setFromObject(part(k, n)).getSize(new T.Vector3()).z * .8;
    markers.push({d, p: root.localToWorld(new T.Vector3(p[0], p[1], over(B, top))), left: pad && mic, low: !pad || !mic ? pad || now.includes(n) || !done.includes(n) : false});
  }
  const tall = (s.try || s.put || []).includes("PS1") ? 34 : 6;
  box = [[0, B.w], [-B.h, 0], [0, mic ? 1 : tall]];
  $("#play").hidden = !items.length;
  view = s.view || (s.try ? [-.12, .6, .9] : (s.put || []).includes("PS1") ? [.25, -.75, .75] : [0, -.42, 1]);
  if (!same) { touched = false; fit(true); } else if (!touched) fit(false);
  pose(0); play = -.25; playing = !!items.length && !reduce; if (reduce) { $("#pl").textContent = "Play"; pose(1); }
  dirty = true; loop();
}
function pose(x) {
  t = x; $("#t").value = Math.round(x * 1000);
  const B = data.boards[ALL[cur].b], up = B.side === "F" ? 1 : -1;
  for (const it of items) {
    let u = x;
    if (it.stencil) { u = x < .4 ? x / .4 : x < .6 ? 1 : 1 - (x - .6) / .4; if (sheet) sheet.m.visible = x > .5; it.o.position.y = x > .7 ? (x - .7) / .3 * B.h * 3 : 0; }
    const e = u * u * (3 - 2 * u);
    it.o.position.z = (it.stencil ? over(B, .12) : it.z) + (it.plain ? 1 : up) * it.from * (1 - e);
  }
  dirty = true;
}

// ---------- camera: orbit about a target, z up
const tgt = new T.Vector3(), want = {tgt: new T.Vector3(), th: 0, ph: 1, d: 500}, now = {th: 0, ph: 1, d: 500};
let first = true;
function fit(reset) {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h || !box) return;
  const d = V(view).normalize();
  if (reset) { want.th = Math.atan2(d.y, d.x); want.ph = Math.acos(d.z); while (want.th - now.th > Math.PI) want.th -= 2 * Math.PI; while (want.th - now.th < -Math.PI) want.th += 2 * Math.PI; }
  const r = new T.Vector3(0, 0, 1).cross(d).normalize(), u = d.clone().cross(r), pts = [];
  for (let i = 0; i < 8; i++) pts.push(V([box[0][i & 1], box[1][i >> 1 & 1], box[2][i >> 2]]));
  const lim = a => { const v = pts.map(p => p.dot(a)); return [Math.min(...v), Math.max(...v)]; };
  const [x0, x1] = lim(r), [y0, y1] = lim(u), [z0, z1] = lim(d), tan = Math.tan(cam.fov * Math.PI / 360);
  const uh = Math.max(80, h - 116);                      // clear of the slider and the button
  want.d = Math.max((y1 - y0) / 2 / tan * h / uh, (x1 - x0) / 2 / tan * h / w) * 1.04 + (z1 - z0) / 2;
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
    play += dt / (ALL[cur].paste ? 2.6 : 1.1);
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
    cam.position.copy(tgt).addScaledVector(dir, now.d); cam.lookAt(tgt); cam.near = Math.max(1, now.d - 90); cam.far = now.d + 130; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const side = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), high = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    sun.target.position.copy(tgt); sun.position.copy(tgt).addScaledVector(dir, 200).addScaledVector(side, -140).addScaledVector(high, 220);
    fill.target.position.copy(tgt); fill.position.copy(tgt).addScaledVector(dir, 200).addScaledVector(side, 220);
    R.render(sc, cam);
    const w = stage.clientWidth, h = stage.clientHeight, v = new T.Vector3();
    const put = [];
    for (const m of markers) { v.copy(m.p).project(cam); const x = (v.x + 1) / 2 * w - (m.left ? 34 : 0), y0 = (1 - v.y) / 2 * h, W = m.w ||= m.d.offsetWidth; let y = y0 - (m.low ? 22 : 0);
      if (!m.left && put.some(q => Math.abs(q[0] - x) < (q[2] + W) / 2 && Math.abs(q[1] - y) < 20)) y = y0 + 22;       // no label over another
      put.push([x, y, W]); m.d.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; }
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
  const hit = ray.intersectObjects(world.children, true).find(h => h.object.userData.name);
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
    window.guide = {ALL, go, pose, tex, jump: x => { playing = false; tgt.copy(want.tgt); Object.assign(now, {th: want.th, ph: want.ph, d: want.d}); pose(x); loop(); }};
  } catch (e) { $("#tip").textContent = "The 3D parts did not load. Reload the page."; console.error(e); }
})();
}
}
