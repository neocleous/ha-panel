// node enclosure/assembly-3d/motion.mjs <folder> [step …]   needs three 0.160.1 (npm i three@0.160.1 in the folder)
// writes every body and every movement of the guide for motion.py, which measures how deep parts pass through each other
import fs from "node:fs"; import path from "node:path"; import {createRequire} from "node:module";
const [out, ...only] = process.argv.slice(2), T = createRequire(path.resolve(out) + "/")("three"), site = new URL("site/", import.meta.url), rd = f => fs.readFileSync(new URL(f, site), "utf8");
const G = new Function("THREE", rd("base.js") + rd("wires.js") + rd("motion.js") + rd("steps.js") + ";return {STEPS, WIRES, wireGeometry, leadState, motion, poseAt, span, isLead, isSoft, scenes}")(T), model = JSON.parse(rd("model.json"));
const M = out + "/mesh"; fs.rmSync(M, {recursive: true, force: true}); fs.mkdirSync(M, {recursive: true});
const done = new Set(), box = {}, save = (n, p, i) => { fs.writeFileSync(`${M}/${n}.p`, Buffer.from(new Float32Array(p).buffer)); fs.writeFileSync(`${M}/${n}.i`, Buffer.from(new Uint32Array(i).buffer)); done.add(n); };
const F = {b3: [[2.85, 0, 1.65], [1.5, -8, 0]], c3: [[2.75, 0, 3], [1.5, -5, 0]], c25: [[2.25, 0, 2.5], [1.25, -6, 0]], i3: [[2.3, -5.7, 0]], i25: [[1.8, -5.7, 0]], mag2: [[4, -1, 1]], mag1: [[4, -.5, .5]], tape: [[6.5, 0, .15]], drill4: [[2, -5, 22], [3.4, 22, 34]], drill: [[.8, -5.3, 22], [2.6, 22, 34]]};
function mesh(n) {
  if (done.has(n)) return n;
  const [b, st] = n.split("@"), w = G.WIRES[b];
  if (w && !w.mesh) { const g = G.wireGeometry(T, w, st && G.leadState(T, b, st)).g; save(n, g.attributes.position.array, g.index.array); }
  else if (F[n]) { const P = [], I = []; for (const [r, a, z] of F[n]) { const c = new T.CylinderGeometry(r, r, z - a, 20); c.rotateX(Math.PI / 2); c.translate(0, 0, (a + z) / 2); const o = P.length / 3; P.push(...c.attributes.position.array); for (const i of c.index.array) I.push(i + o); } save(n, P, I); }
  else { const q = model[n]; if (!q) throw new Error("no body " + n); const raw = s => { const x = Buffer.from(s, "base64"); return x.buffer.slice(x.byteOffset, x.byteOffset + x.length); }; save(n, Array.from(new Int16Array(raw(q.p)), v => v / 100), new Uint16Array(raw(q.i))); }
  return n;
}
const boxOf = n => box[n] ||= (mesh(n), new T.Box3().setFromArray(new Float32Array(new Uint8Array(fs.readFileSync(`${M}/${n}.p`)).buffer)));
const mat = k => [...new T.Matrix4().compose(k.p, k.q, new T.Vector3(1, 1, 1)).transpose().elements].slice(0, 12);
const steps = G.STEPS.flatMap((step, si) => G.scenes(step).map((s, ci) => {
  const no = `${si + 1}${"abcdefgh"[ci]}`; if (only.length && !only.includes(String(si + 1)) || !s.move.length) return null;
  for (const l of ["base", "ghost", "also"]) s[l] = s[l].filter(e => typeof e !== "string" || !G.isSoft(e)); s.move = s.move.map(m => m.n && m.n.every(G.isSoft) ? {...m, n: ["LEAD_NONE"], from: [0, 0, 0], to: [0, 0, 0], via: []} : m.n ? {...m, n: m.n.filter(n => !G.isSoft(n))} : m);
  const m = G.motion(T, s, boxOf); m.items = m.items.filter(i => i.n[0] !== "LEAD_NONE"); const own = it => { let len = 0; if (it.keys) for (let i = 1; i < it.keys.length; i++) len += it.keys[i].p.distanceTo(it.keys[i - 1].p); return it.lead ? (it.fr || 8) * it.segs : Math.min(80, Math.max(12, Math.ceil(len / 2))); };
  const count = it => Math.max(...m.items.filter(o => o.slot === it.slot).map(own));       // what moves together is sampled at the same moments
  return {no, t: s.t, still: m.still.map(b => ({n: mesh(b.n), m: mat(b.k), until: Math.min(b.until, 1e9)})), items: m.items.map((it, ii) => {
    const k = count(it), us = Array.from({length: k + 1}, (_, i) => i / k); if (it.fast) us.push(.97, .985);
    us.sort((a, b) => a - b);
    return {n: it.n.map(n => it.lead ? n : mesh(n)), until: it.until.map(u => Math.min(u, 1e9)), slot: it.slot, len: it.len, show: !!it.m.show, fast: !!it.fast, us, ms: us.map(u => it.keys ? mat(G.poseAt(T, it, u)) : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]),
      shapes: it.lead ? us.map((u, i) => { const [f, e] = G.span(it.segs, u), g = G.wireGeometry(T, G.WIRES[it.n[0]], it.lead(f, e)).g, n = `${it.n[0]}~${si + 1}.${ii}.${i}`; save(n, g.attributes.position.array, g.index.array); return n; }) : null};
  })};
})).filter(Boolean);
fs.writeFileSync(out + "/steps.json", JSON.stringify(steps));
console.log(done.size, "meshes");
