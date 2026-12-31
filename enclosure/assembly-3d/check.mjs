// node enclosure/assembly-3d/check.mjs: fasteners add up to the parts list, and every body named in steps.js is in model.json
import fs from "node:fs";
const dir = new URL("site/", import.meta.url), read = f => fs.readFileSync(new URL(f, dir), "utf8");
const [STEPS, NAMES, WIRES] = new Function(read("steps.js") + read("wires.js") + ";return [STEPS, NAMES, WIRES]")();
const model = JSON.parse(read("model.json"));
const PARTS = {"M3 × 8": ["b3", 35], "M2 × 6": ["m2", 11], "M2.5 × 6": ["c25", 4], "M2.5 × 5": ["c25", 4], "M3 × 5": ["c3", 4], "M3 inserts": ["i3", 32], "M2.5 inserts": ["i25", 4], "cable tie": [null, 3], "magnets Ø8 × 2": ["mag2", 10], "magnets Ø8 × 1": ["mag1", 10], "feet": [null, 4]};
const sum = {}, bad = [];
for (const s of STEPS) {
  const drawn = {}, listed = {};
  for (const e of [...s.base, ...(s.ghost || []), ...(s.also || []), ...s.move.flatMap(m => m.n || [])].flatMap(e => Array.isArray(e) ? e[0] : e.n || e)) { const [n, at] = e.split("@"); if (at && !((WIRES[n] || {}).at || {})[at]) bad.push(`${s.t}: ${n} has no place ${at}`); if (!model[n] && !(WIRES[n] && !WIRES[n].mesh)) bad.push(`${s.t}: no body ${n}`); if (!NAMES[n] && !NAMES[n.replace(/\.\d+$/, "")]) bad.push(`${s.t}: no name for ${n}`); }
  for (const m of s.move) { if (m.f) drawn[m.f] = (drawn[m.f] || 0) + (m.p || m.ps).length; for (const n of m.n || []) if (m.c === "screw" && /^SCREWS/.test(n)) drawn.m2 = (drawn.m2 || 0) + 1; }
  for (const q of s.need) { const m = /^(\d+) (.*)$/.exec(q), k = m && Object.keys(PARTS).find(p => m[2] === p || m[2] === p + "s"); if (!k) continue; sum[k] = (sum[k] || 0) + +m[1]; if (PARTS[k][0]) listed[PARTS[k][0]] = +m[1]; }
  for (const k of new Set([...Object.keys(listed), ...Object.keys(drawn)])) if (Object.values(PARTS).some(p => p[0] === k) && listed[k] !== drawn[k]) bad.push(`${s.t}: ${k} listed ${listed[k]}, drawn ${drawn[k]}`);
}
for (const [k, [, n]] of Object.entries(PARTS)) if (sum[k] !== n) bad.push(`${k}: ${sum[k]} in the steps, ${n} in the parts list`);
console.log(bad.length ? bad.join("\n") : `${STEPS.length} steps, fasteners and bodies match`);
process.exit(bad.length ? 1 : 0);
