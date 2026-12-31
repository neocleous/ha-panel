// node hardware/assembly-3d/check.mjs: every fitted part is placed exactly once, with the value of the ordered board,
// surface-mount parts before the heat and the others after it; every name in steps.js exists.
import fs from "node:fs";
const here = new URL("site/", import.meta.url), data = JSON.parse(fs.readFileSync(new URL("boards.json", here)));
const {STEPS, POLAR, NAMES, frames} = new Function(fs.readFileSync(new URL("steps.js", here), "utf8") + "; return {STEPS, POLAR, NAMES, frames}")();
let bad = 0; const err = m => { bad++; console.log("ERROR", m); }, refs = s => s ? s.split(" ") : [];
const HOLE = /^(J|PS|LK)\d|^C[567]$/;                        // through-hole parts, soldered after the heat (main board)
const num = s => { const m = /([\d.]+)\s*([kMmuµn]?)/.exec(s.replace(/^(\d+)([kRnuµ])(\d+)/, "$1.$3$2")); return m ? m[1] * ({k: 1e3, M: 1e6, m: 1e-3, u: 1e-6, "µ": 1e-6, n: 1e-9}[m[2]] || 1) : NaN; };
for (const [b, B] of Object.entries(data.boards)) {
  const steps = STEPS.filter(s => s.b === b), heat = steps.findIndex(s => (s.pics || []).some(p => p.plate)), seen = {}, empty = new Set(), iron = new Set();
  steps.forEach((s, i) => {
    for (const [v, r, none] of s.rows || []) for (const x of refs(r)) {
      const p = B.parts[x]; if (!p) { err(`${b} ${x} is not on the board`); continue; }
      if (none) { empty.add(x); if (!p.dnp) err(`${b} ${x} should be fitted`); continue; }
      (seen[x] ||= []).push(i);
      if (/^[RCLF]\d/.test(x) && !(Math.abs(num(v) - num(p.v)) <= num(p.v) * .001)) err(`${b} ${x}: "${v}", board "${p.v}"`);
    }
    for (const f of frames(s)) {
      if (!f.row && !f.say) err(`${b} "${s.t}": a picture without its line`);
      for (const x of f.put || []) (seen[x] ||= []).push(i);
      for (const x of [...(f.put || []), ...(f.try || []), ...(f.ring || []), ...(f.f || []), ...refs(f.empty), ...(f.cut || []), ...(f.iron || []).map(e => Array.isArray(e) ? e[0] : e), ...(f.probe ? [f.probe.k, ...f.probe.s.map(q => q[0])] : []), ...(f.marks || []).map(m => m[1])].filter(x => !Array.isArray(x))) { const [r, n] = x.split("."), p = B.parts[r]; if (!p || n && !p.pads?.[n]) err(`${b} ${x} does not exist`); }
      if (f.iron) for (const e of f.iron) if (!Array.isArray(e)) iron.add(e);
    }
  });
  for (const [x, p] of Object.entries(B.parts)) {
    const n = (seen[x] || []).length, fit = p.lib && !p.dnp;
    if (fit && n !== 1) err(`${b} ${x} (${p.v}) is placed ${n} times`);
    if (!fit && n) err(`${b} ${x} is not fitted`);
    if (p.dnp && /^[RC]/.test(x) && !empty.has(x)) err(`${b} ${x} stays empty but is not listed`);
    if (n && (b === "main" && HOLE.test(x)) === seen[x][0] < heat) err(`${b} ${x} is on the wrong side of the heat`);
  }
  if (b === "main") for (const x of Object.keys(seen)) if (HOLE.test(x) !== iron.has(x)) err(`${b} ${x}: soldered on the back or not?`);
  for (const x of [...POLAR[b], ...Object.keys(NAMES[b])]) if (!B.parts[x]) err(`${b} ${x} does not exist`);
  console.log(b, Object.keys(seen).length, "parts placed,", empty.size, "stay empty,", steps.length, "steps");
}
process.exit(bad ? 1 : 0);
