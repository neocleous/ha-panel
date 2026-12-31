{
const $ = s => document.querySelector(s), T = window.THREE, V = (a) => new T.Vector3(...a);
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const INTRO = {t: "Before you start", link: [BUILD, EL], base: [], view: [.7, .62, .35], intro: true, pics: [
  {say: "Print the parts: HA panel build. Make the boards and leads: Electronics page."},
  {say: "Tools: ball-end keys 2.0 and 2.5, small Phillips, drills 1.6 and 4.0, iron with insert tips, long-nose pliers, tweezers."},
  {say: "Left and right are as seen from the screen."},
  {say: "Next goes picture by picture. Orange: this picture. Red: screws. Drag to turn, pinch or scroll to zoom, tap a part for its name."}],
  move: [{n: ["HOUSING_F_front", "HOUSING_F_plate"], c: "print", from: [0, 0, 0]}, {n: CAPS, c: "print", from: [0, 0, 60], w: "same"}, {n: [...DISPLAY, ...MAIN], c: "own", from: [0, 110, 0], w: "same"},
   {n: ["HOUSING_F_door", "GROMMET_usbc_F"], c: "print", from: [0, -90, 0], w: "same"}, {n: [...LOWER, ...BOXES, ...TOUCH, ...RADAR], c: "own", from: up(-120), w: "same"}]};
const ALL = [INTRO, ...STEPS];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- step list and words: these work even if the 3D does not
let cur = -1, row = 0, show = null;
const last = i => i ? ALL[i].pics.length - 1 : 0;
$("#pick").innerHTML = `<option value="0">Before you start</option>` + [...new Set(STEPS.map(s => s.s))].map(g => `<optgroup label="${g}">` + STEPS.map((s, i) => s.s === g ? `<option value="${i + 1}">${i + 1}. ${esc(s.t)}</option>` : "").join("") + `</optgroup>`).join("");
function words(s) {
  const P = s.pics, head = s.table && s.table[0].length > 2, say = P.filter(p => p.say), one = say.length < 2 || s.intro, li = (p, i) => p.say ? `<li data-r="${i}">${esc(p.say)}</li>` : "";
  $("#txt").innerHTML = `<h2>${esc(s.t)}</h2><div class="need">${(s.need || []).map(n => `<span>${esc(n)}</span>`).join("")}</div>` + (s.lead ? `<p>${esc(s.lead)}</p>` : "")
    + (say.length ? `<ol class="${one ? "one" : ""}">${P.map(li).join("")}</ol>` : "")
    + (P.some(p => p.row) ? `<table>${s.head ? `<tr>${s.head.map(h => `<th>${esc(h)}</th>`).join("")}</tr>` : ""}${P.map((p, i) => p.row ? `<tr data-r="${i}">${p.row.map(c => `<td>${esc(c)}</td>`).join("")}</tr>` : "").join("")}</table>` : "")
    + (s.warn ? `<p class="warn">${esc(s.warn)}</p>` : "")
    + (s.table ? `<table class="plain">${s.table.map((r, i) => `<tr>${r.map(c => head && !i ? `<th>${esc(c)}</th>` : `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table>` : "")
    + (s.link ? (Array.isArray(s.link[0]) ? s.link : [s.link]).map(l => `<a href="${l[1]}" target="_blank" rel="noopener">${l[0]}</a>`).join(" ") : "");
  $("#txt").scrollTop = 0;
}
function lit() {
  if (ALL[cur].intro) return;
  document.querySelectorAll("[data-r]").forEach(e => { const i = +e.dataset.r; e.className = i === row ? "on" : i < row ? "done" : ""; });
  const e = $(".on[data-r]"); if (e && row) e.scrollIntoView({block: "nearest"});
}
function go(i, r = 0, hash = true) {
  i = Math.max(0, Math.min(ALL.length - 1, i)); r = Math.max(0, Math.min(last(i), r));
  if (i === cur && r === row) return;
  const same = i === cur;
  cur = i; row = r;
  if (!same) words(ALL[i]);
  lit();
  $("#pick").value = i;
  $("#back").disabled = i === 0;
  $("#next").textContent = i === 0 ? "Start" : i === ALL.length - 1 && r === last(i) ? "Back to start" : "Next";
  if (hash) { try { history.replaceState(null, "", i ? "#step-" + i : "#start") } catch (e) {} }
  if (show) show(ALL[i]);
}
const next = () => { if (row < last(cur)) go(cur, row + 1); else go((cur + 1) % ALL.length); }, back = () => { if (row) go(cur, row - 1); else if (cur) go(cur - 1, last(cur - 1)); };
const fromHash = () => +(/^#step-(\d+)$/.exec(location.hash) || [0, 0])[1];
$("#pick").onchange = e => go(+e.target.value);
$("#back").onclick = back; $("#next").onclick = next;
$("#txt").addEventListener("click", e => { const r = e.target.closest("[data-r]"); if (r && cur) go(cur, +r.dataset.r); });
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
const sun = new T.DirectionalLight(0xffffff, 2.1), fill = new T.DirectionalLight(0xffffff, .7);
sc.add(new T.HemisphereLight(0xffffff, 0x9a9da3, 1.5), sun, sun.target, fill, fill.target);
const world = new T.Group(); sc.add(world);

const COL = {print: 0xc3c7cc, board: 0x6f9a83, metal: 0x9ba1a8, glass: 0x33383e, a: 0xe2801a, b: 0xb5651d, screw: 0xd23c3c, dark: 0x4a4d52, brass: 0xc99a2e, steel: 0x8d949c, north: 0xd8402f, south: 0x2f6fd6, tape: INK.tape, film: INK.film, usb: INK.usb};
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
    i3: () => cyl(2.3, -5.7, 0), i25: () => cyl(1.8, -5.7, 0), mag2: () => cyl(4, -1, 1), mag1: () => cyl(4, -.5, .5), drill: () => { cyl(.8, -5.3, 22); cyl(2.6, 22, 34); }, drill4: () => { cyl(2, -5, 22); cyl(3.4, 22, 34); }, tape: () => cyl(6.5, 0, .15), polA: () => cyl(4, 0, 1), polB: () => cyl(4, -1, 0), polC: () => cyl(4, 0, .5), polD: () => cyl(4, -.5, 0)})[k]();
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
let views = [], fx = [], t0 = 0, dur = 2, fold = null;
const ramp = (x, a, b) => ease(Math.max(0, Math.min(1, (x - a) / (b - a))));
const paint = {};
const tone = c => paint[c] ||= new T.MeshStandardMaterial({color: c, roughness: .6, side: T.DoubleSide});
const rod = (r0, r1, z, h, c, n = 20) => { const g = new T.CylinderGeometry(r1, r0, h, n); g.rotateX(Math.PI / 2); g.translate(0, 0, z + h / 2); return new T.Mesh(g, tone(c)); };      // along z, from z up
const lined = o => { o.updateMatrixWorld(true); for (const m of [...o.children]) if (m.isMesh) { const l = new T.LineSegments(new T.EdgesGeometry(m.geometry, 40), ink); l.position.copy(m.position); l.quaternion.copy(m.quaternion); l.scale.copy(m.scale); o.add(l); } return o; };
const named = (o, n) => { o.traverse(m => { if (m.isMesh) m.userData.name = n; }); return o; };
const insertIron = r => named(lined(new T.Group().add(rod(r * .55, r * .55, -4, 4, INK.metal), rod(r, r, 0, 3, INK.metal), rod(r * 1.1, 3, 3, 9, INK.metal), rod(3, 3, 12, 12, INK.metal), rod(5, 6, 24, 22, 0x1c63c4))), "Iron with insert tip");
const solderIron = () => named(new T.Group().add(rod(.15, .9, 0, 5, 0xb87333), rod(.9, 1.1, 5, 7, INK.metal), rod(1.8, 2.2, 12, 16, 0x1c63c4)), "Soldering iron");
const keyShaft = (k, len) => named(lined(k === "m2" ? new T.Group().add(rod(.6, .9, 0, 3, 0x8d949c), rod(.9, .9, 3, len - 3, 0x8d949c), rod(2.6, 2.6, len, 14, 0xc0392b, 8)) : new T.Group().add(rod(k === "c3" ? 1.4 : 1.15, k === "c3" ? 1.4 : 1.15, -.5, len, 0x5a6068, 6), ...(len < 25 ? [] : [rod(3, 3, len, 16, 0x3a3f45, 8)]))), k === "m2" ? "Small Phillips" : k === "c3" ? "2.5 key" : "2.0 key");
const label = (w, p, a = 0, b = 2, cls = "") => { const d = document.createElement("div"); d.className = "mk " + cls; d.textContent = w; $("#marks").append(d); markers.push({d, p: V(p), a, b}); };
const corners = e => { if (Array.isArray(e)) return [V(e)]; const o = typeof e === "object" ? e.at : [0, 0, 0], b = boxOf(typeof e === "object" ? e.n : e); return Array.from({length: 8}, (_, i) => new T.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).add(V(o))); };
const INSET = {
  flush: ['<path d="M8 40h34v44h-34zM78 40h34v44h-34z" class="pl"/><path d="M42 40h36v32h-36z" class="br"/><path d="M4 40h112" class="ln"/>', "✓ level"],
  proud: ['<path d="M8 32h34v44h-34zM78 32h34v44h-34z" class="pl"/><path d="M42 20h36v56h-36z" class="br"/><path d="M4 76h112" class="ln"/><path d="M92 20v12M80 20h18" class="dm"/>', "1.7 mm proud"],
  head: ['<path d="M8 46h100v38h-100z" class="pl"/><path d="M38 30h40v16h-40z" class="sc"/><path d="M50 46h16v30h-16z" class="sc"/><path d="M92 30v16M80 30h18" class="dm"/>', "stop here: 0.7 mm"],
  deep: ['<path d="M8 28h100v56h-100z" class="pl"/><path d="M50 28h16v34h-16z" class="ho"/><path d="M4 28h112M82 28v34M66 62h22" class="dm"/>', "5.3 mm, no more"]};
function scene(s) {
  world.clear(); items = []; markers = []; fitPts = []; fx = []; views = []; $("#marks").innerHTML = ""; $("#tip").textContent = ""; $("#meter").hidden = true;
  const P = s.intro ? {} : s.pics[row]; $("#inset").hidden = !P.inset;
  if (P.inset) { const [d, w] = INSET[P.inset]; $("#inset").innerHTML = `<svg viewBox="0 0 120 88" aria-hidden="true">${d}</svg><span>${w}</span>`; }
  touched = false; const view = P.view || s.view, fitTo = P.fit || s.fit;
  if (P.fold) { bench(P.fold); t0 = 0; slots = 1; dur = 3; }
  else {
    const L = s.intro ? {...s, from: {0: 0}} : timeline(s, row), M = motion(T, L, boxOf), O = new T.Vector3(), now0 = L.from[row] || 0, first = M.items.filter(i => i.mi >= now0), gone = new Set([...(s.hide || []), ...(P.hide || [])]), hid = n => gone.has(n) || gone.has(bare(n)), see = n => (P.glass || s.glass || []).includes(n);
    slots = M.slots; t0 = first.length ? Math.min(...first.map(i => i.slot)) : slots; if (!L.move.length) { t0 = 0; }
    dur = first.length ? (slots - t0) * 1.05 : P.wait || 1; if (P.solder) dur += 5; if (P.beep) dur = 9; if (!first.length) slots = t0 + 1;
    for (const b of M.still) { if (b.unseen || hid(b.n)) continue; const o = body(b.n, b.ghost ? "print" : kind(b.n), !b.ghost && see(b.n) ? "glass" : b.ghost); o.position.copy(b.k.p); o.quaternion.copy(b.k.q); o.updateMatrixWorld(true); world.add(o); items.push({o, it: b, a: -1, len: 0, show: true, still: true}); if (!fitTo && !b.n.includes("@")) wantPts(o, O); }
    for (const it of M.items) {
      const m = it.m, was = it.mi < now0, o = new T.Group(), col = it.fast ? (/^(i|mag)/.test(m.f) ? "brass" : /^drill|^[bc]/.test(m.f) ? (was ? "steel" : /^d/.test(m.f) ? "a" : "screw") : m.f) : m.c === "screw" ? (was ? "steel" : "screw") : was || m.c === "own" ? "own" : m.c || (m.cap ? "b" : "a");
      if (was && /^drill/.test(m.f)) continue;
      world.add(o);
      for (const n of it.n) {
        const c = body(n, m.cap && /HOUSING/.test(n) && !was ? "a" : col === "own" ? kind(n) : col, see(n) ? "glass" : undefined); c.visible = !hid(n); o.add(c);
        if (/^mag/.test(n)) { c.visible = false; const [a, b] = n === "mag2" ? ["polA", "polB"] : ["polC", "polD"], N = n === "mag2"; o.add(body(a, N ? "north" : "south"), body(b, N ? "south" : "north")); }
      }
      const q = {o, it, a: it.slot, len: it.len, show: m.show || s.intro, was, soft: !it.fast && it.n.every(isSoft)}; items.push(q);
      if (it.lead) q.bend = bender(o.children[0], it.n[0], it);
      if (!it.keys) continue;
      const cur = !was && !s.intro;
      if (cur && it.fast) {                                          // the tool goes in with it
        const tool = /^i/.test(m.f) ? insertIron(m.f === "i3" ? 2.3 : 1.8) : /^[bc]/.test(m.f) ? keyShaft(m.f, m.key || 45) : null;
        if (tool) { tool.position.z = m.f === "b3" ? 1.4 : m.f === "c25" ? 2.3 : m.f === "c3" ? 2.6 : 0; o.add(tool); q.tool = tool; }
      } else if (cur && m.c === "screw") for (const [i, n] of it.n.entries()) {
        const b = boxOf(n), c = b.getCenter(new T.Vector3()), d = V((m.via || [m.from])[0]).sub(V(m.to || [0, 0, 0])).normalize(), tool = keyShaft("m2", m.key || 34); tool.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), d); tool.position.copy(c).addScaledVector(d, 3.2); o.add(tool); (q.tools ||= []).push(tool);
      }
      if (!fitTo && !it.fast && !was) for (const u of [0, 1]) { const k = poseAt(T, it, u); o.position.copy(k.p); o.quaternion.copy(k.q); o.updateMatrixWorld(true); it.n.forEach((n, i) => { if (!isLead(n) && !hid(n)) wantPts(o.children[i], O); }); }
      if (cur && col !== "dark" && !(col === "screw" && !it.fast) && !/^(i|mag|tape)/.test(m.f || "") && !q.soft) {     // its way, as a dashed line
        const c = it.c || (m.cap ? V(CC) : O), pts = []; for (let i = 0; i <= 40; i++) { const k = poseAt(T, it, i / 40); pts.push(c.clone().applyQuaternion(k.q).add(k.p)); }
        const ln = new T.Line(new T.BufferGeometry().setFromPoints(pts), path); ln.computeLineDistances(); ln.userData.path = items.length - 1; if (!it.n.every(hid)) world.add(ln);
      }
    }
    if (P.solder) solder(...P.solder);
    if (P.beep) beep(P.beep);
    for (const [w, p, a, b] of P.marks || []) label(w, p, a, b);
    if (fitTo) fitPts = fitTo.flatMap(corners);
    views = [[0, view, fitPts]]; if (P.close) views.push([.2, view, P.close.flatMap(corners)]);
  }
  const live = P.fold || s.intro || !!(P.move || P.solder || P.beep || P.marks && P.wait);
  $("#play").hidden = !live; if (P.close) dur += 1;
  if (!P.fold) { viewDir = view; fitPts = views[0][2]; } fit(true);
  playing = live && !reduce; play = playing ? -.5 / dur : 0; pose(reduce && live ? 1 : 0); $("#pl").textContent = playing ? "Pause" : "Play";
  dirty = true; loop();
}
function solder(pts, side) {
  const g = solderIron(), d = V(side).normalize(); g.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), d); world.add(g);
  const B = pts.map(p => { const m = new T.Mesh(new T.SphereGeometry(.55, 12, 8), tone(INK.metal)); m.position.set(...p); m.scale.setScalar(.01); world.add(m); return m; });
  fx.push(x => { const u = (x - .35) / .6 * pts.length, n = Math.max(0, Math.min(pts.length - 1, Math.floor(u))), a = V(pts[Math.max(0, n - 1)]), e = n ? ramp(u - n, 0, .4) : 1; g.visible = x > .28; g.position.copy(a.lerp(V(pts[n]), e)).addScaledVector(d, .2 + 3 * Math.sin(Math.PI * e) + 20 * (ramp(x, .95, 1) + 1 - ramp(x, .28, .35)));
    B.forEach((m, i) => m.scale.setScalar(Math.max(.01, ramp(u, i + .4, i + .9)))); });
}
function beep(L) {
  const pr = c => named(new T.Group().add(rod(.1, .4, 0, 5, 0xc9cbcd), rod(1.1, 1.3, 5, 20, c)), "Meter probe"), a = pr(0x1b1d20), b = pr(0xd3302a); a.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), V([.3, .5, .8]).normalize()); b.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), V([.3, .8, -.5]).normalize()); world.add(a, b);
  fx.push(x => { const u = Math.min(L.length - .001, x * L.length), n = Math.floor(u), up_ = 5 * (1 - ramp(u - n, 0, .35)), on = u - n > .4; a.position.set(...L[n][0]).add(V([up_ * .3, up_ * .5, up_ * .8])); b.position.set(...L[n][1]).add(V([up_ * .3, up_ * .8, -up_ * .5])); const m = $("#meter"); m.hidden = false; m.children[0].textContent = "Beep"; m.children[1].textContent = on ? "beep ✓" : "···"; m.children[2].textContent = L[n][2]; });
}
// A flat cable on the bench: x along it from the plug or connector, folded over itself toward the viewer. folds: [distance, angle, turn: 1 left, -1 right]
const FLAT = {usba: {w: 2.85, len: 60, flip: true, ink: INK.usb, plug: "usba", v: [0, -.45, 1]}, usbc: {w: 2.85, len: 62, ink: INK.usb, plug: "usbc", v: [0, -.45, 1]}, ribbon: {w: 8, len: 150, ink: INK.film, plug: "ribbon", v: [0, -.45, 1]}};
function bench({flat, folds, step, tape}) {
  const F = FLAT[flat], w = F.w, G = new T.Group(), D = Math.PI / 180, quad = (Q, z, c) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(Q.flatMap(([x, y]) => [x, y, z]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); return new T.Mesh(g, tone(c)); };
  if (F.flip) G.scale.x = -1; world.add(G);
  const box3 = (x0, x1, y, z0, z1, c, n) => { const m = new T.Mesh(new T.BoxGeometry(x1 - x0, 2 * y, z1 - z0), tone(c)); m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.userData.name = n; const g = new T.Group(); g.add(m); G.add(lined(g)); };
  if (F.plug === "usba") { box3(-28, -14, 6, -2.2, 2.2, INK.metal, "USB-A plug"); box3(-14, 0, 5.2, -2.8, 2.8, INK.usb, "USB-A plug"); } else if (F.plug === "usbc") { box3(-26, -19.5, 4.2, -1.2, 1.2, INK.metal, "USB-C plug"); box3(-19.5, 0, 5.7, -3.1, 3.1, INK.usb, "USB-C plug"); } else { box3(-14, 0, 10, -2.4, -.3, 0x33383d, "Display's connector"); }
  // the strip in pieces between its folds, each hung on the one before
  const n = folds.length, off = (i, y) => i < 0 ? 0 : i >= n ? F.len : folds[i][0] + y / Math.tan(folds[i][1] * D * folds[i][2] * (i % 2 ? -1 : 1)); let par = G; const hinge = [];
  for (let i = 0; i <= n; i++) {
    const h = new T.Group(); par.add(h); const Q = [[off(i - 1, -w), -w], [off(i, -w), -w], [off(i, w), w], [off(i - 1, w), w]], a = quad(Q, .12, F.ink), b = quad(Q, -.12, F.plug === "ribbon" ? 0xc9d6dc : 0x565c63); a.userData.name = b.userData.name = F.plug === "ribbon" ? "Ribbon" : "USB cable"; h.add(a, b);
    const l = new T.LineSegments(new T.BufferGeometry().setFromPoints([0, 1, 1, 2, 2, 3, 3, 0].map(k => new T.Vector3(...Q[k], .14))), ink), l2 = l.clone(); l2.position.z = -.28; h.add(l, l2);
    if (F.plug === "ribbon") for (const [x0, x1] of i === 0 ? [[-3, 3]] : i === n ? [[F.len - 5, F.len]] : []) for (let k = 0; k < 20; k++) { const y = -w + .7 + k * (2 * w - 1.4) / 19; h.add(quad([[x0, y - .22], [x1, y - .22], [x1, y + .22], [x0, y + .22]], .2, INK.gold)); }
    if (i < n) { const [s, ang, turn] = folds[i], loc = turn * (i % 2 ? -1 : 1), dir = new T.Vector3(Math.cos(ang * D * loc), Math.sin(ang * D * loc), 0), lift = .25 * (i % 2 ? -1 : 1), next = new T.Group(); h.add(next);
      const sign = -loc * (i % 2 ? -1 : 1); hinge.push({g: next, c: new T.Vector3(s, 0, lift), dir, sign, i});
      const line = new T.Mesh(new T.BoxGeometry(2 * w / Math.sin(ang * D) + 5, .35, .1), tone(0xe2801a)); line.position.set(s, 0, .25 * (i % 2 ? -1 : 1)); line.rotation.z = ang * D * loc; line.visible = i === (step === "mark" ? 0 : step); h.add(line); par = next; hinge[i].line = line; }
  }
  const set = (h, e) => { const q = new T.Quaternion().setFromAxisAngle(h.dir, Math.PI * e * h.sign); h.g.quaternion.copy(q); h.g.position.copy(h.c).sub(h.c.clone().applyQuaternion(q)); };
  const k = step === "mark" ? -1 : step; hinge.forEach((h, i) => set(h, i < k ? 1 : 0));
  const pts = o => { o.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o); return [b.min, b.max, new T.Vector3(b.min.x, b.max.y, 0), new T.Vector3(b.max.x, b.min.y, 0)].map(p => p.clone()); };
  const A = pts(G); if (k >= 0) set(hinge[k], 1); const B = pts(G); if (k >= 0) set(hinge[k], 0); G.updateMatrixWorld(true);
  // its distance, from the plug's sleeve or the mouth mark
  const sx = F.flip ? -1 : 1, hh = hinge[Math.max(0, k)], at_ = Math.max(0, k), s = folds[at_][0], y = w + (F.plug === "ribbon" ? 6 : 7), dim = new T.Group(); world.add(dim);
  const bar = (x0, y0, x1, y1) => { const m = new T.Mesh(new T.BoxGeometry(Math.max(.25, Math.abs(x1 - x0)), Math.max(.25, Math.abs(y1 - y0)), .2), tone(0x2f6fd6)); m.position.set(sx * (x0 + x1) / 2, (y0 + y1) / 2, 0); dim.add(m); };
  if (F.plug === "ribbon") { const m = new T.Mesh(new T.BoxGeometry(.6, 2 * w, .1), tone(INK.mark)); m.position.set(0, 0, .25); G.add(m); label("mouth mark", [-6, -14, 0]); }
  if (at_ === 0) { bar(0, y, s, y); bar(0, w, 0, y + 1.5); bar(s, 0, s, y + 1.5); label(s + " mm" + (F.plug === "ribbon" ? " *" : ""), [sx * s / 2, y + 4, 0]); label(folds[0][1] + "°", [sx * (s + 7), folds[0][2] * (F.flip ? 1 : 1) * 1 * (w + 3.5) * -1, 0]); }
  else { const c = hh.c.clone().setZ(0); let o = hh.g.parent; o.updateMatrixWorld(true); const p = o.localToWorld(c.clone()); label(folds[at_][0] + " mm * along the ribbon, " + folds[at_][1] + "°", [p.x + (at_ === 1 ? 26 : 0), p.y + (at_ === 1 ? -4 : 15), 0]); }
  let kap = null;
  if (flat === "usba" && k < 0) { const m = new T.Mesh(new T.BoxGeometry(12, 11, .15), new T.MeshStandardMaterial({color: 0xd08a1c, transparent: true, opacity: .8})); m.userData.name = "Kapton"; G.add(m); fx.push(x => { m.position.set(-7, 0, 3 + 14 * (1 - ramp(x, .1, .7))); }); label("Kapton", [8, 9, 3]); }
  if (tape) { kap = new T.Mesh(new T.BoxGeometry(9, 9, .15), new T.MeshStandardMaterial({color: 0xd08a1c, transparent: true, opacity: .8})); kap.userData.name = "Kapton"; world.add(kap); fx.push(x => { const e = ramp(x, .8, .97); kap.visible = e > 0; kap.position.set(sx * s, folds[0][2] * 1, 1 + 12 * (1 - e)); }); label("Kapton", [sx * (s + 12), 3, 2], .9); }
  if (k >= 0) fx.push(x => { set(hinge[k], ramp(x, .3, .78)); hinge[k].line.visible = x < .7; });
  fitPts = [...A, ...B]; viewDir = F.v; views = [[0, F.v, fitPts]];
}
let playing = false;
function pose(x) {                                                   // x: 0 to 1 through this picture
  t = x; $("#t").value = Math.round(x * 1000);
  const P = ALL[cur].intro ? {} : ALL[cur].pics[row], mv = P.solder ? Math.min(1, x / .3) : x, now_ = t0 + mv * (slots - t0);
  for (const q of items) {
    const u = q.u = q.still ? 1 : Math.min(1, Math.max(0, (now_ - q.a) / q.len));
    if (q.bend) q.bend(u); else if (!q.still && q.it.keys) { const k = poseAt(T, q.it, u); q.o.position.copy(k.p); q.o.quaternion.copy(k.q); }
    if (q.tool) { q.tool.visible = u < .985; q.tool.rotation.z = u * 9; }
    if (q.tools) for (const g of q.tools) g.visible = u < .985;
    const on = q.show || now_ >= q.a - .001;                           // a part shows up when its turn comes, and leaves when it goes on in a later move
    if (Array.isArray(q.it.until)) { q.o.visible = on && q.it.until.some(z => now_ < z - .001); if (q.o.visible) q.it.until.forEach((z, i) => { if (z < 1e9) q.o.children[i].visible = now_ < z - .001; }); } else q.o.visible = now_ < q.it.until - .001;
    if (/^drill/.test(q.it.n[0]) && u >= .999 && now_ < slots - .001) q.o.visible = false;
  }
  world.children.forEach(o => { if (o.userData.path != null) o.visible = items[o.userData.path].u < .98 && items[o.userData.path].o.visible; });
  for (const f of fx) f(x);
  let v = views[0]; for (const w of views) if (x >= w[0] - .001) v = w;
  if (v && v[2] !== fitPts) { viewDir = v[1]; fitPts = v[2]; if (!touched) fit(true); }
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
  const uh = Math.max(80, h - 100);                      // clear of the slider and the button
  want.d = Math.max((y1 - y0) / 2 / tan * h / uh, (x1 - x0) / 2 / tan * h / w) * 1.08 + (z1 - z0) / 2;
  want.tgt.copy(r).multiplyScalar((x0 + x1) / 2).addScaledVector(u, (y0 + y1) / 2).addScaledVector(d, (z0 + z1) / 2);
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
    cam.position.copy(tgt).addScaledVector(dir, now.d); cam.lookAt(tgt); cam.near = Math.max(4, now.d - 330); cam.far = now.d + 420; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const side = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), over = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    sun.target.position.copy(tgt); sun.position.copy(tgt).addScaledVector(dir, 200).addScaledVector(side, -140).addScaledVector(over, 220);
    fill.target.position.copy(tgt); fill.position.copy(tgt).addScaledVector(dir, 200).addScaledVector(side, 220);
    R.render(sc, cam);
    const w = stage.clientWidth, h = stage.clientHeight, v = new T.Vector3();
    const put = [];
    for (const m of markers) {
      m.d.hidden = t < m.a - .001 || t > m.b; if (m.d.hidden) continue; v.copy(m.p).project(cam); const W = m.w ||= m.d.offsetWidth, x = Math.min(w - W / 2 - 4, Math.max(W / 2 + 4, (v.x + 1) / 2 * w)), y0 = (1 - v.y) / 2 * h; let X = x, y = y0;
      const hit = (a, b) => put.some(q => Math.abs(q[0] - a) < (q[2] + W) / 2 + 2 && Math.abs(q[1] - b) < 23);       // no label over another
      if (hit(x, y)) { const o = [[x, y0 + 24], [x, y0 - 24], [x - W / 2 - 14, y0], [x + W / 2 + 14, y0]].find(c => !hit(...c)); if (o) [X, y] = o; }
      put.push([X, y, W]); m.d.style.transform = `translate(${X.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
    }
  }
  if (busy) requestAnimationFrame(frame); else running = false;
}

// ---------- hands
const ptr = new Map(); let moved = 0, pinch = 0;
const pan = (dx, dy) => { const f = 2 * now.d * Math.tan(cam.fov * Math.PI / 360) / stage.clientHeight; want.tgt.addScaledVector(new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), -dx * f).addScaledVector(new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), dy * f); };
const zoom = f => { want.d = Math.min(1800, Math.max(25, want.d * f)); touched = true; loop(); };
cv.addEventListener("pointerdown", e => { cv.setPointerCapture(e.pointerId); if (!ptr.size) moved = 0; ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
cv.addEventListener("pointermove", e => {
  const o = ptr.get(e.pointerId); if (!o) return;
  const dx = e.clientX - o[0], dy = e.clientY - o[1]; moved += Math.abs(dx) + Math.abs(dy); ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (moved < 5) return;
  touched = true;
  if (ptr.size === 1) { if (e.buttons & 2 || e.shiftKey) pan(dx, dy); else { want.th -= dx * .008; want.ph = Math.min(3.1, Math.max(.04, want.ph - dy * .008)); } }
  else if (ptr.size === 2) { const [a, b] = [...ptr.values()], L = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) want.d = Math.min(1800, Math.max(25, want.d * pinch / L)); pinch = L; pan(dx / 2, dy / 2); }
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
    window.guide = {ALL, go: (s, r) => go(s, r), pose, jump: x => { playing = false; tgt.copy(want.tgt); Object.assign(now, {th: want.th, ph: want.ph, d: want.d}); pose(x); loop(); }};
  } catch (e) { $("#tip").textContent = "The 3D parts did not load. Reload the page."; console.error(e); }
})();
}
}
