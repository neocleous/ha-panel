# Fixes from the blind audit of version 91 (2026-12-30), in the printed parts only.
#   build()   makes the changed parts as temporary bodies in k.c (NOTHING goes into the document):
#     HOUSING_F_front  F6   the driver scallop beside the left middle lip pocket (key lane KO_K5_LL) is filled back to 0.85 of
#                           skin round the pocket; the key keeps 1.65 all round (a 2.5 key in a lane of radius 3.1 there)
#                      F9   the bar over the screen plate's top edge gets a rib behind it, x +-64.5, y -23.2 to the bar,
#                           z 174.4 to 177.0 (inside, under the cap; the rib's top in the print is at height 30.0, on the grid)
#                      F13  the two sealed voids at x +-71.8 to 75.8, z 174.2 to 174.4 are filled
#     SPKBOX_R         F8   the blind end of the unused 6.2 bore (y -23.6 to -19) and the 0.2 recess in the rear face are filled;
#                           the microSD channel in front of it stays
#     SPKBOX_L         F8   the same unused bore under and behind the USB-A plug's pocket is filled up to the pocket's own faces,
#                           and the 0.2 recess in the rear face
#   put(pairs) / save(desc) / check()  as ../model-v88/s21_put.py, with hidden copies <name>_v91
# World mm: x + = viewer's left, y + toward the screen, z up from the base plate's underside.
import runpy
import adsk.core, adsk.fusion

D = '/Users/danielneocleous/Documents/HA_panel_renders/blind_audit_v91/'
L = runpy.run_path('/Users/danielneocleous/Documents/HA_panel_renders/screw_margins_v88/s00_lib.py')
SUF = '_v91'
MAY = ('HOUSING_F_front', 'SPKBOX_R', 'SPKBOX_L')
LANE_R = 3.1        # what stays free round the key's line beside the pocket
SKIN = 0.85         # two lines of 0.42


def cy(k, X, og, a, t0, t1, r):
    q = [k.Wp(*[og[i] + a[i] * s for i in range(3)]) for s in (t0, t1)]
    return X.tbm.createCylinderOrCone(q[0], r / 10.0, q[1], r / 10.0)


def cylinders(k, body, box):
    out = {}
    for f in body.faces:
        g = f.geometry
        if g.surfaceType != adsk.core.SurfaceTypes.CylinderSurfaceType:
            continue
        w = k.W(f.pointOnFace)
        if all(box[2 * i] < w[i] < box[2 * i + 1] for i in range(3)):
            out[round(g.radius * 10.0, 2)] = (k.W(g.origin), k.unit(k.wv(g.axis)))
    return out


def build(k, X):
    F = X.body('HOUSING_F_front'); t = X.tbm.copy(F)
    c = cylinders(k, F, (44, 60, -66, -54, 85, 102)); S = c[4.0]; P = c[4.15]        # the scallop, the pocket
    a = cy(k, X, P[0], P[1], -1.65, 0.85, 4.15 + SKIN); X.sec(a, cy(k, X, S[0], S[1], -20, 25, 4.0005))
    X.dif(a, cy(k, X, P[0], P[1], -0.749, 3.0, 4.15)); X.dif(a, cy(k, X, S[0], S[1], -30, 40, LANE_R))
    X.uni(t, a)
    for s in (1, -1):
        x0, x1 = sorted((s * 71.6, s * 75.9)); X.uni(t, X.wbox(x0, x1, -21.0, -20.9, 174.18, 174.42))
    X.uni(t, X.wbox(-64.5, 64.5, -23.2, -21.6, 174.4, 177.0))
    k.c['b91_front'] = t
    b = X.tbm.copy(X.body('SPKBOX_R'))
    X.uni(b, X.cyl((-52.75, -23.6, 10.25), (-52.75, -18.9, 10.25), 3.1))
    X.uni(b, X.cyl((-52.75, -52.0, 45.75), (-52.75, -51.7, 45.75), 3.1)); k.c['b91_R'] = b
    b = X.tbm.copy(X.body('SPKBOX_L'))
    c = X.cyl((52.75, -52.0, 10.25), (52.75, -18.9, 10.25), 3.1)
    X.dif(c, X.wbox(45.0, 55.65, -53.0, -20.8, 9.7, 20.7)); X.dif(c, X.wbox(45.0, 57.15, -53.0, -37.5, 9.7, 20.7))
    X.uni(b, c)
    X.uni(b, X.cyl((52.75, -52.0, 45.75), (52.75, -51.7, 45.75), 3.1)); k.c['b91_L'] = b


PAIRS = (('HOUSING_F_front', 'b91_front'), ('SPKBOX_R', 'b91_R'), ('SPKBOX_L', 'b91_L'))


def look(k, X, pairs=PAIRS, suf=''):
    """The new bodies against the model's (suf '') or, once put, the model's against their copies (suf '_v91')."""
    o = []
    for name, key in pairs:
        old = X.body(name + suf); new = X.body(name) if suf else k.c[key]
        add = X.tbm.copy(new); X.dif(add, X.tbm.copy(old)); rem = X.tbm.copy(old); X.dif(rem, X.tbm.copy(new))
        o.append('%s: %.3f -> %.3f mm3; lumps %d, shells %s, faces %d -> %d' % (name, X.vol(old), X.vol(new), new.lumps.count,
                 [q.shells.count for q in new.lumps], old.faces.count, new.faces.count))
        o.append('   came %s' % (X.lumps(add, maxv=1e9) if add.faces.count else 0)); o.append('   went %s' % (X.lumps(rem, maxv=1e9) if rem.faces.count else 0))
        was = set(tuple(k.r2(k.W(f.pointOnFace), 1)) for f in old.faces if f.area * 100 < 0.3)
        o.append('   new faces under 0.3 mm2: %s' % [(round(f.area * 100, 4), k.r2(k.W(f.pointOnFace), 2)) for f in new.faces
                 if f.area * 100 < 0.3 and tuple(k.r2(k.W(f.pointOnFace), 1)) not in was])
        for b in k.current(X, leads=True):
            if b.name == name or not add.faces.count:
                continue
            q = k.wbb(X, b); w = k.wbb(X, add)
            if any(q[2 * i] > w[2 * i + 1] + 1 or q[2 * i + 1] < w[2 * i] - 1 for i in range(3)):
                continue
            d = X.mm.measureMinimumDistance(add, b).value * 10
            if d < 1.0:
                s = X.tbm.copy(add); X.sec(s, X.tbm.copy(b)); o.append('   what came to %s: %.3f, common %.4f' % (b.name, d, X.vol(s) if s.faces.count else 0))
    return o


def put(k, X, pairs=PAIRS):
    o = ['before %s' % (X.state(),)]
    for name, key in pairs:
        if name not in MAY or k.c.get(key) is None:
            raise RuntimeError('refused: %s %s' % (name, key))
        b = X.body(name)
        if X.body(name + SUF) is None:
            c = X.add(X.tbm.copy(b), name + SUF, like=b, show=False)
            if abs(L['vhi'](c) - L['vhi'](b)) > 0.01:
                raise RuntimeError('copy differs: ' + name)
    for name, key in pairs:
        old = X.body(name); vis = old.isLightBulbOn
        nb = X.add(X.tbm.copy(k.c[key]), name + '_new', like=old, show=vis); old.deleteMe(); nb.name = name
        o.append('%s now %.3f / %.3f (preflight / very high), copy %.3f; lumps %d, visible %s' % (name, nb.volume * 1000.0, L['vhi'](nb),
                 L['vhi'](X.body(name + SUF)), nb.lumps.count, vis))
    k.purge(tuple(n for n, q in pairs)); o.append('after %s' % (X.state(),))
    return o


def save(k, X, desc):
    if any(n.startswith(('TMP_', 'AUD_')) for n in X.names()) or 'not for print' not in desc:
        raise RuntimeError('refused: temporary bodies left, or the description does not say not for print')
    return ['save -> %s; before %s' % (X.doc.save(desc), X.state())]


def check(k, X):
    df = X.doc.dataFile
    return ['version %d of %d, modified %s, %s, %r' % (df.versionNumber, df.latestVersionNumber, X.doc.isModified, X.state(), df.description)]


def main(what, *a, **kw):
    k = L['load'](); X = k.K()
    if what == 'build':
        build(k, X); return '\n'.join(look(k, X))
    return '\n'.join({'look': look, 'put': put, 'save': save, 'check': check}[what](k, X, *a, **kw))
# END
