#!/usr/bin/env python3
"""Pack the meshes that export_fusion.py wrote into site/model.json.

    python3 enclosure/assembly-3d/pack.py <folder with the .bin files>

Positions are int16 in 0.01 mm, indices uint16, both base64. "e" holds the edges to draw:
the lines where two faces of the CAD model meet at more than 20 degrees.
"""
import base64, json, os, sys
import numpy as np

SRC = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
SPLIT = {"SCREWS_M2x6_env"}          # one mesh per piece
SKIP = {"DRV_screw_heads_env", "GPIO_plugA_env", "GPIO_plugB_env"}   # drawn by site/viewer.js
MERGE = "LCD_"                                        # the display's board and posts, one mesh


def load(f):
    raw = open(f, "rb").read()
    n, t = np.frombuffer(raw, "<i4", 2)
    p = np.frombuffer(raw, "<f4", n * 3, 8).reshape(-1, 3)
    return p, np.frombuffer(raw, "<i4", t * 3, 8 + n * 12).reshape(-1, 3)


def weld(p):
    _, inv = np.unique(np.round(p * 200).astype(np.int64), axis=0, return_inverse=True)
    return inv.ravel()


def edges(p, t):
    w = weld(p)
    a, b, c = p[t[:, 0]], p[t[:, 1]], p[t[:, 2]]
    n = np.cross(b - a, c - a)
    ln = np.linalg.norm(n, axis=1, keepdims=True)
    n = n / np.where(ln == 0, 1, ln)
    seen, out = {}, []
    for k, tri in enumerate(t):
        if ln[k] == 0:
            continue
        for i, j in ((0, 1), (1, 2), (2, 0)):
            u, v = tri[i], tri[j]
            key = (min(w[u], w[v]), max(w[u], w[v]))
            if key[0] == key[1]:
                continue
            o = seen.pop(key, None)
            if o is None:
                seen[key] = (k, u, v)
            elif {o[1], o[2]} != {u, v} and n[k] @ n[o[0]] < 0.94:
                out += [u, v]
    return np.array(out, int)


def pieces(p, t):
    w = weld(p)
    par = np.arange(w.max() + 1)

    def f(x):
        while par[x] != x:
            par[x] = par[par[x]]
            x = par[x]
        return x
    for tri in t:
        r = f(w[tri[0]])
        par[f(w[tri[1]])] = r
        par[f(w[tri[2]])] = f(r)
    lab = np.array([f(w[tri[0]]) for tri in t])
    for r in np.unique(lab):
        tt = t[lab == r]
        use, inv = np.unique(tt, return_inverse=True)
        yield p[use], inv.reshape(-1, 3)


def pack(p, t):
    assert len(p) < 65536
    enc = lambda x, d: base64.b64encode(np.asarray(x).astype(d).tobytes()).decode()
    return {"p": enc(np.round(p * 100), "<i2"), "i": enc(t.ravel(), "<u2"), "e": enc(edges(p, t), "<u2")}


def notch(p, x0=6.5, v0=-41.0):
    """The model's Pi cooler is a plain box. The real one leaves the two display and camera connectors free: cut that corner out,
    or the display ribbon is drawn through it. u along the board, v toward the screen, w up; the base leans 12 degrees."""
    s, c = np.sin(np.pi / 15), np.cos(np.pi / 15)
    q = np.c_[p[:, 0], p[:, 1] * c - p[:, 2] * s, p[:, 1] * s + p[:, 2] * c]
    (a, b, z0), (d, e, z1) = q.min(0), q.max(0)
    ring = [(a, b), (x0, b), (x0, v0), (d, v0), (d, e), (a, e)]
    P, T = [], []
    for i in range(6):
        g, h = ring[i], ring[(i + 1) % 6]
        n = len(P); P += [(*g, z0), (*h, z0), (*h, z1), (*g, z1)]; T += [(n, n + 1, n + 2), (n, n + 2, n + 3)]
    for z, turn in ((z0, -1), (z1, 1)):
        n = len(P); P += [(*g, z) for g in ring]
        T += [tuple(n + k for k in tri)[::turn] for tri in ((2, 0, 1), (2, 3, 4), (2, 4, 5), (2, 5, 0))]
    P = np.array(P)
    return np.c_[P[:, 0], P[:, 1] * c + P[:, 2] * s, -P[:, 1] * s + P[:, 2] * c], np.array(T)


out, lcd = {}, []
for f in sorted(os.listdir(SRC)):
    k = f[:-4]
    if not f.endswith(".bin") or k in SKIP:
        continue
    p, t = load(os.path.join(SRC, f))
    if k == "PI5_F_cooler":
        p, t = notch(p)
    if k in SPLIT:
        ps = list(pieces(p, t))
        ps.sort(key=lambda q: tuple(np.round(q[0].mean(0), 1)))
        for n, (pp, tt) in enumerate(ps):
            out[f"{k}.{n}"] = pack(pp, tt)
            print(k, n, pp.min(0).round(1), pp.max(0).round(1), len(tt))
    elif k.startswith(MERGE) and k != "LCD_glass":
        lcd.append((p, t))
    else:
        out[k] = pack(p, t)
off, P, T = 0, [], []
for p, t in lcd:
    P.append(p); T.append(t + off); off += len(p)
out["LCD_board"] = pack(np.vstack(P), np.vstack(T))
with open(os.path.join(HERE, "site", "model.json"), "w") as h:
    h.write("{\n" + ",\n".join(f"{json.dumps(k)}:{json.dumps(v, separators=(',', ':'))}" for k, v in out.items()) + "\n}\n")
print(len(out), "meshes", os.path.getsize(os.path.join(HERE, "site", "model.json")))
