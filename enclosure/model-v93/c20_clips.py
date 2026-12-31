# Version 93 to 94: a clip for every lead (Daniel, 2026-12-31: serviceable, no hot-melt to hold a lead).
#   build / look / put / save / check   as ../model-v91/b10_fix.py, with hidden copies <name>_v93; the shapes are in clips.py
#   ring()   the new body CABLE_CLIP, two open rings for the Pi power cable's loop
# World mm: x + = viewer's left, y + toward the screen, z up from the base plate's underside.
import os
import runpy
import adsk.core, adsk.fusion

H = os.path.expanduser('~') + '/Documents/HA_panel_renders/'
L = runpy.run_path(H + 'screw_margins_v88/s00_lib.py')
B = runpy.run_path(H + 'blind_audit_v91/b10_fix.py')
C = runpy.run_path(H + 'clips_v94/clips.py')
G = B['put'].__globals__
G['SUF'] = '_v93'; G['MAY'] = tuple(C['CLIPS'])
PAIRS = tuple((n, 'c94_' + n) for n in C['CLIPS'])


def prism(k, ax, poly, lo, hi):
    w = {'y': lambda a, b, h: (a, h, b), 'z': lambda a, b, h: (a, b, h), 'x': lambda a, b, h: (h, a, b)}[ax]
    P = [[k.Wp(*w(a, b, h)) for a, b in poly] for h in (lo, hi)]; n = len(poly)
    d = adsk.fusion.BRepBodyDefinition.create(); d.doFullHealing = True
    V = [[d.createVertexDefinition(p) for p in r] for r in P]
    ed = lambda a, b, p, q: d.createEdgeDefinitionByCurve(a, b, adsk.core.Line3D.create(p, q))
    R = [[ed(V[i][j], V[i][(j + 1) % n], P[i][j], P[i][(j + 1) % n]) for j in range(n)] for i in (0, 1)]
    U = [ed(V[0][j], V[1][j], P[0][j], P[1][j]) for j in range(n)]
    sh = d.lumpDefinitions.add().shellDefinitions.add()
    mid = adsk.core.Point3D.create(*[sum(getattr(p, c) for r in P for p in r) / (2 * n) for c in 'xyz'])

    def face(loop):         # loop: (edge, reversed, start point)
        q = [s for e, r, s in loop]; N = adsk.core.Vector3D.create(0, 0, 0)
        for i in range(len(q)):
            a, b = q[i], q[(i + 1) % len(q)]
            N.add(adsk.core.Vector3D.create((a.y - b.y) * (a.z + b.z), (a.z - b.z) * (a.x + b.x), (a.x - b.x) * (a.y + b.y)))
        N.normalize()
        f = sh.faceDefinitions.add(adsk.core.Plane.create(q[0], N), False); l = f.loopDefinitions.add()
        for e, r, s in loop:
            l.bRepCoEdgeDefinitions.add(e, r)
    area = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n))
    if ax == 'y':           # (x, z, y) is a left-handed order
        area = -area
    out = [(R[1][j], False, P[1][j]) for j in range(n)]; bot = [(R[0][j], True, P[0][(j + 1) % n]) for j in reversed(range(n))]
    F = [out, bot] + [[(R[0][j], False, P[0][j]), (U[(j + 1) % n], False, P[0][(j + 1) % n]), (R[1][j], True, P[1][(j + 1) % n]), (U[j], True, P[1][j])] for j in range(n)]
    if area < 0:
        F = [[(e, not r, (f[(i + 1) % len(f)][2])) for i, (e, r, s) in enumerate(f)][::-1] for f in F]
    for f in F:
        face(f)
    b = d.createBody()
    if b is None or not b.isSolid:
        raise RuntimeError('no solid: %s %s' % (ax, [d.outcomeInfo[i] for i in range(len(d.outcomeInfo))]))
    return b


def ring(k, X):
    r = C['RING']; (x0, x1), y, (z0, z1) = r['x'], r['y'], r['z']; t = None
    for x in (x0, x1):
        c = X.cyl((x, y, z0), (x, y, z1), r['R'])
        t = c if t is None else (X.uni(t, c) or t)
    for x in (x0, x1):
        X.dif(t, X.cyl((x, y, z0 - 1), (x, y, z1 + 1), r['r']))
        X.dif(t, X.wbox(x - r["mouth"], x + r["mouth"], y, y + 6, z0 - 1, z1 + 1))
    return t


def build(k, X):
    for n, ps in C['CLIPS'].items():
        t = X.tbm.copy(X.body(n + '_v93') or X.body(n))      # again from version 93's shape when run a second time
        for p in ps:
            q = prism(k, *p); v = X.vol(q)
            if v <= 0:
                raise RuntimeError('%s: prism volume %.3f' % (n, v))
            X.uni(t, q)
        k.c['c94_' + n] = t
    k.c['c94_ring'] = ring(k, X)


def main(what, *a, **kw):
    k = L['load'](); X = k.K()
    if what == 'build':
        build(k, X); r = k.c['c94_ring']
        return '\n'.join(B['look'](k, X, PAIRS) + ['ring %.3f mm3, lumps %d' % (X.vol(r), r.lumps.count)])
    if what == 'look':
        return '\n'.join(B['look'](k, X, PAIRS, '_v93'))
    if what == 'put':
        o = B['put'](k, X, PAIRS)
        if X.body('CABLE_CLIP') is not None:
            X.body('CABLE_CLIP').deleteMe()
        b = X.add(X.tbm.copy(k.c['c94_ring']), 'CABLE_CLIP', like=X.body('RADAR_HOLDER'), show=True)
        return '\n'.join(o + ['CABLE_CLIP %.3f' % (b.volume * 1000.0)])
    return '\n'.join(B[what](k, X, *a))
# END
