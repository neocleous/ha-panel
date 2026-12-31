// node enclosure/assembly-3d/check.mjs: fasteners add up to the parts list, every body and lead place named in steps.js exists, every picture shows something
import fs from "node:fs";
const dir = new URL("site/", import.meta.url), read = f => fs.readFileSync(new URL(f, dir), "utf8");
const [STEPS, NAMES, WIRES] = new Function(read("base.js") + read("wires.js") + read("steps.js") + ";return [STEPS, NAMES, WIRES]")();
const model = JSON.parse(read("model.json"));
const PARTS = {"M3 × 8": ["b3", 35], "M2 × 6": ["m2", 11], "M2.5 × 6": ["c25", 4], "M2.5 × 5": ["c25", 4], "M3 × 5": ["c3", 4], "M3 inserts": ["i3", 32], "M2.5 inserts": ["i25", 4], "magnets Ø8 × 2": ["mag2", 10], "magnets Ø8 × 1": ["mag1", 10], "feet": [null, 4]};
const sum = {}, bad = []; let pics = 0;
const names = l => (l || []).flatMap(e => Array.isArray(e) ? e[0] : e.n || e);
STEPS.forEach((s, si) => {
  const drawn = {}, listed = {}, moves = s.pics.flatMap(p => p.move || []);
  for (const e of [s, ...s.pics].flatMap(p => [...names(p.base), ...names(p.ghost), ...names(p.also)]).concat(moves.flatMap(m => m.n || []))) {
    const [n, at] = e.split("@"); if (at && !((WIRES[n] || {}).at || {})[at]) bad.push(`${si + 1}: ${n} has no place ${at}`);
    if (!model[n] && !(WIRES[n] && !WIRES[n].mesh)) bad.push(`${si + 1}: no body ${n}`); if (!NAMES[n] && !NAMES[n.replace(/\.\d+$/, "")]) bad.push(`${si + 1}: no name for ${n}`);
  }
  for (const m of moves) for (const q of m.st || []) if (typeof q === "string" && q && !((WIRES[m.n[0]].at || {})[q])) bad.push(`${si + 1}: ${m.n[0]} has no place ${q}`);
  for (const [n, seen] of Object.entries(moves.flatMap(m => m.c === "screw" ? m.n : []).reduce((o, n) => ({...o, [n]: (o[n] || 0) + 1}), {}))) if (seen > 1) bad.push(`${si + 1}: ${n} goes in twice`);
  for (const m of moves) { if (m.f) drawn[m.f] = (drawn[m.f] || 0) + (m.p || m.ps).length; for (const n of m.n || []) if (m.c === "screw" && /^SCREWS/.test(n)) drawn.m2 = (drawn.m2 || 0) + 1; }
  for (const q of s.need) { const m = /^(\d+) (.*)$/.exec(q), k = m && Object.keys(PARTS).find(p => m[2] === p || m[2] === p + "s"); if (!k) continue; sum[k] = (sum[k] || 0) + +m[1]; if (PARTS[k][0]) listed[PARTS[k][0]] = +m[1]; }
  for (const k of new Set([...Object.keys(listed), ...Object.keys(drawn)])) if (Object.values(PARTS).some(p => p[0] === k) && listed[k] !== drawn[k]) bad.push(`${si + 1}: ${k} listed ${listed[k]}, drawn ${drawn[k]}`);
  s.pics.forEach((p, i) => { pics++; if (!p.say && !p.row) bad.push(`${si + 1}.${i + 1}: no text`); if (!(p.move || p.fold || p.solder || p.beep || p.marks)) bad.push(`${si + 1}.${i + 1}: nothing happens`); });
  if (s.pics.some(p => p.row) && !s.head && !s.link) bad.push(`${si + 1}: rows without a heading`);
});
for (const [k, [, n]] of Object.entries(PARTS)) if (sum[k] !== n) bad.push(`${k}: ${sum[k]} in the steps, ${n} in the parts list`);
console.log(bad.length ? bad.join("\n") : `${STEPS.length} steps, ${pics} pictures, fasteners and bodies match`);
process.exit(bad.length ? 1 : 0);
