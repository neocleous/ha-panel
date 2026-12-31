// What moves where in a step: used by viewer.js and by ../motion.mjs, which checks that nothing passes through anything.
// box(name) gives the THREE.Box3 of a body at home. An offset is [x, y, z] or [x, y, z, rx, ry, rz]: turned, in degrees, about pv
// or, without pv, about the middle of the group's solid bodies.
// A step is a row of pictures. Those that share a scene are one movement cut into pieces: timeline(s, r) is that movement up to and
// with picture r; from[i] is the number of picture i's first move in it. A picture with its own base starts a new scene.
function timeline(s, r) {
  let a = r; while (a > 0 && !s.pics[a].base) a--;
  const g = s.pics[a].base ? s.pics[a] : s, o = {t: s.t, base: g.base || [], ghost: g.ghost || [], also: g.also || [], move: [], from: {}, a};
  for (let i = a; i <= r; i++) { o.from[i] = o.move.length; if (!s.pics[i].fold || i === r) o.move.push(...(s.pics[i].move || [])); }
  return o;
}
const scenes = s => s.pics.map((p, i) => i === s.pics.length - 1 || s.pics[i + 1].base ? timeline(s, i) : null).filter(Boolean);
const bare = n => n.split("@")[0];
function motion(T, s, box) {
  const V = a => new T.Vector3(...a), rot = r => { const v = V(r).multiplyScalar(Math.PI / 180), t = v.length(); return new T.Quaternion().setFromAxisAngle(t ? v.divideScalar(t) : new T.Vector3(1, 0, 0), t); };
  const pivot = names => { const b = new T.Box3(); for (const n of names) if (!isLead(n)) b.union(box(n)); return b.isEmpty() ? new T.Vector3() : b.getCenter(new T.Vector3()); };
  // key {p, q}: a point x goes to q·x + p
  const key = (o, c) => { const q = rot(o.slice(3).length ? o.slice(3) : [0, 0, 0]); return {q, p: V(o.slice(0, 3)).add(c).sub(c.clone().applyQuaternion(q))}; };
  const still = [], items = [], hold = (e, ghost) => {
    if (typeof e === "string") return still.push({n: e, k: key([0, 0, 0], new T.Vector3()), ghost});
    if (Array.isArray(e)) return still.push({n: e[0], k: key(e[1], pivot([e[0]])), ghost});
    const c = e.pv ? V(e.pv) : pivot(e.n); for (const n of e.n) still.push({n, k: key(e.at, c), ghost});
  };
  for (const e of s.base) hold(e);
  for (const e of s.ghost || []) hold(e, true);
  for (const e of s.also || []) { still.length; hold(e); still[still.length - 1].unseen = true; if (e.n) for (let i = 1; i <= e.n.length; i++) still[still.length - i].unseen = true; }
  let slot = 0;
  s.move.forEach((m, mi) => {
    const len = m.slow || 1;
    if (m.w === "same") slot -= len;
    const add = it => items.push({slot, len, m, mi, ...it});
    if (m.cap) add({n: m.n, keys: capKeys(T)});
    else if (m.mic) add({n: [m.mic > 0 ? "LEAD_MIC_L" : "LEAD_MIC_R"], lead: capLead(T, m.mic), segs: 7});
    else if (m.run) {                                         // a lead whose shape follows from one number (RUN in wires.js)
      const n = m.n[0], [a, b] = m.run, even = !!WIRES[n].strip;
      const st = q => { const Q = leadState(T, n, q); if (even) Q.sec = evenSections(Q.sec, 130); return Q; };
      add({n: m.n, segs: 1, fr: 24, lead: (f, e) => { const r = RUN[n](a + (b - a) * e); return r.mix ? mixState(T, st(r.mix[0]), st(r.mix[1]), r.t) : st(r); }});
    }
    else if ("on" in m) {                                      // a lead whose far end stays on a part that moves at the same time
      const it = items.find(i => i.mi === m.on), n = m.n[0], P = WIRES[n].path.map(V), z = P.length - 1, S = it.keys.length - 1;
      add({n: m.n, segs: S, lead: (f, e) => {
        const A = it.keys[f], B = it.keys[f + 1], k = poseIn(it, A, B, e), w = p => p.clone().applyQuaternion(k.q).add(k.p), d = w(P[z]).sub(P[z]), pts = P.map((p, i) => i === z ? w(p) : i === z - 1 ? w(P[z].clone().add(V([0, -9, 2]))) : p.clone().add(V([0, .4 * d.y * (z - 2 - i) / (z - 2), 0])));
        return {S: roundRoute(T, pts, 8, 70).S, A: {c: P[0], d: pts[0].clone().sub(P[0]), q: new T.Quaternion()}, B: {c: P[z], d, q: k.q}, K: new T.Vector3()};
      }});
    }
    else if (m.thread) {                                       // a lead pushed through a hole while the part at its end waits where move m.on left it
      const it = items.find(i => i.mi === m.on), k = it.keys[it.keys.length - 1], n = m.n[0], P = WIRES[n].path.map(V), z = P.length - 1, w = p => p.clone().applyQuaternion(k.q).add(k.p), e2 = w(P[z].clone().add(V([0, -9, 2])));
      const D = w(P[z]).sub(P[z]).y, S = m.thread.map(q => q === "on" ? P.slice(0, z - 1).map((p, i) => p.clone().add(V([0, .4 * D * (z - 2 - i) / (z - 2), 0]))) : q.map(V));
      add({n: m.n, segs: S.length - 1, lead: (f, e) => { const pts = [...S[f].map((p, i) => p.clone().lerp(S[f + 1][i], e)), e2, w(P[z])]; return {S: roundRoute(T, pts, 6, 70).S, A: {c: P[0], d: pts[0].clone().sub(P[0]), q: new T.Quaternion()}, B: {c: P[z], d: w(P[z]).sub(P[z]), q: k.q}, K: new T.Vector3()}; }});
    }
    else if (m.st) {                                          // a lead that bends from place to place
      const n = m.n[0], Q = m.st.map(q => leadState(T, n, q)), even = Q.some(q => q.sec && q.sec.length !== Q[0].sec.length); if (even) for (const q of Q) q.sec = evenSections(q.sec, 130);
      add({n: m.n, lead: Q.length < 2 ? null : (f, e) => mixState(T, Q[f], Q[f + 1], e), segs: Q.length - 1});
    } else if (m.n) {
      const c = m.pv ? V(m.pv) : pivot(m.n); add({n: m.n, keys: [m.from, ...(m.via || []), m.to || [0, 0, 0]].map(o => key(o, c)), c});
    } else (m.ps || m.p.map((p, i) => [p, m.d || m.ds[i]])).forEach(([p, d], i) => {
      const dir = V(d).normalize(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, -1), dir), way = m.ways ? m.ways[i].map(o => V(p).add(V(o))) : [V(p).addScaledVector(dir, -(m.far || 26))];
      add({n: [m.f], fast: true, keys: [...way, V(p)].map(p => ({p, q}))});
    });
    slot += len;
  });
  // until: when a body goes on in a later move, or is taken away by one (off)
  const until = (n, t) => Math.min(Infinity, ...items.filter(i => i.slot >= t - .001 && (i.n.some(x => bare(x) === bare(n)) && !i.fast || (i.m.off || []).includes(n))).map(i => i.slot));
  for (const it of items) it.until = it.n.map(n => it.fast ? Infinity : until(n, it.slot + it.len));
  for (const b of still) b.until = until(b.n, 0);
  return {still, items, slots: Math.max(1, slot)};
}
const isLead = n => /^(LEAD|USB_free|FOAM|TAPE|SEAL|GASKET)/.test(n), isSoft = n => /^(TAPE|SEAL|MARK|GASKET|RESP_bridge)/.test(n);      // soft: drawn, but not a body that could be in the way
const ease = r => r * r * (3 - 2 * r);
// where in an item's keys time u (0 to 1) falls
const span = (n, u) => { const f = Math.min(n - 1, Math.floor(u * n)); return [f, ease(u * n - f)]; };
function poseAt(T, it, u) {
  const [f, e] = span(it.keys.length - 1, u); return poseIn(it, it.keys[f], it.keys[f + 1], e);
}
function poseIn(it, A, B, e) {
  const q = A.q.clone().slerp(B.q, e);
  if (!it.c) return {q, p: A.p.clone().lerp(B.p, e)};
  const at = K => it.c.clone().applyQuaternion(K.q).add(K.p), m = at(A).lerp(at(B), e);       // the middle goes straight, the body turns about it
  return {q, p: m.sub(it.c.clone().applyQuaternion(q))};
}
function evenSections(Q, n) {
  const L = [0]; for (let i = 1; i < Q.length; i++) L.push(L[i - 1] + Q[i][0].distanceTo(Q[i - 1][0]) + .01);
  const out = []; let j = 1;
  for (let k = 0; k < n; k++) { const s = L[L.length - 1] * k / (n - 1); while (j < Q.length - 1 && L[j] < s) j++; const e = (s - L[j - 1]) / (L[j] - L[j - 1]); out.push([Q[j - 1][0].clone().lerp(Q[j][0], e), Q[j - 1][1].clone().lerp(Q[j][1], e)]); }
  return out;
}
// The cap's way: end first through the screen opening, stood up inside, pushed up through the top opening, levelled, lowered
const CC = [-2.55, -28.75, 39.9];
function capKeys(T) {
  const b = Math.PI / 9, d = new T.Vector3(0, Math.sin(b), Math.cos(b)), x = new T.Vector3(1, 0, 0), Q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(d, x, d.clone().cross(x))); const Q1 = new T.Quaternion().setFromAxisAngle(d, 12 * Math.PI / 180).multiply(Q);       // turned 12 degrees, or its peg doesn't pass the top opening
 
  const C = new T.Vector3(...CC), on = s => new T.Vector3(-4, -22.2, 36).addScaledVector(d, s), I = new T.Quaternion(), turn = a => new T.Quaternion().setFromAxisAngle(x, a * Math.PI / 180).multiply(Q), S = on(-76), P = (y, z) => S.clone().add(new T.Vector3(0, y, z));
  return [[P(163, -12), turn(-65)], [P(68, -12), turn(-65)], [P(-21, -14), turn(-30)], [P(-16, 2.2), turn(-15)], [S, Q1], [on(98), Q1], [C.clone().add(new T.Vector3(...up(62))), I], [C, I]].map(([p, q]) => ({q, at: p, p: p.clone().sub(C.clone().applyQuaternion(q))}));
}
function capLead(T, s) {
  const K = capKeys(T), C = new T.Vector3(...CC), name = s > 0 ? "LEAD_MIC_L" : "LEAD_MIC_R", o = WIRES[name], n = 170, L = s > 0, D = p => new T.Vector3(p[0], p[2] + BENCH[1], -p[1] + BENCH[2]), v = a => new T.Vector3(...a);
  // by key: the lead over the frame's edge, in the screen opening, behind the plate, under the cap. null: in even steps toward the cap
  const x = L ? 22 : 18, z = L ? 20 : -14, M = [[[x, 128, -72], [x, 118, -48]], [[x, 120, -72], [x, 90, -44]], [[x, 95, -60], [x, 30, -30]], [[x, 85, -55], [x, 12, -24]], [[x, 80, -52], [x, 4, -22], [L ? 18 : 16, -22, -30], [L ? 15 : 16.5, -42, -40]],
    [[z, 75, -50], [L ? 18 : 0, -4, -18], [L ? 16 : 10, -20.5, 6], [L ? 14 : 15.5, -27, 40]], [[z, 72, -48], [z, -5, -14], [L ? 18 : -20, -20.5, 4], [L ? 14 : -17, -24, 36]], [[z, 72, -48], [z, -5, -14], [L ? 20 : -24, -20.5, 4], [L ? 16 : -20, -19.5, 20]]].map(r => r.map(v));
  const P0 = v(o.path[0]), P1 = v(o.path[o.path.length - 1]), rb = new T.Quaternion().setFromAxisAngle(v([1, 0, 0]), -Math.PI / 2), SIDE = [1, 1, 1, 1, 1, 1, 0, 0];
  const f = (g, e) => {
    const A = K[g], B = K[g + 1], q = A.q.clone().slerp(B.q, e), at = A.at.clone().lerp(B.at, e), cap = p => p.clone().sub(C).applyQuaternion(q).add(at), w = SIDE[g] + (SIDE[g + 1] - SIDE[g]) * e;
    const under = cap(P0.clone().add(v([0, 0, -9]))), edge = cap(P0.clone().add(v([L ? 0 : 6, (L ? 6.3 : 8) * w, -9 - 2 * w])));       // round the cap's front edge while it stands on end
    const way = k => { const m = M[k], c = m[1]; return m.length > 2 ? m : [m[0], c, c.clone().lerp(edge, .34), c.clone().lerp(edge, .67)]; }, a = way(g), b = way(g + 1);
    const pts = [cap(P0), under, edge, ...[3, 2, 1, 0].map(i => a[i].clone().lerp(b[i], e)), ...(L ? [[34, -36, 10], [34.6, -24, 3], [35.6, -20, -14]] : [[-31, -36, 10], [-31, -24, 3], [-31, -20, -9], [-31.5, -20, -19], [-34.3, -20, -25.5]]).map(D), D(P1.toArray())];
    return {S: roundRoute(T, pts, 10, n).S, A: {c: P0, d: cap(P0).sub(P0), q}, B: {c: P1, d: D(P1.toArray()).sub(P1), q: rb}, K: new T.Vector3()};
  };
  return f;
}
