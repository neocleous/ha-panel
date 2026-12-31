# Version 92 to 93: the slit above the grommet's sleeve is closed (Daniel, 2026-12-31).
#   strip()   one bar, x +-12.6 from the port's middle, y -84.5 to -83.7, z 28.0 to 30.4: on the sleeve's top wall, joined to the
#             frame's back. It stands 0.1 behind the port's face (y -84.6), so a plug body still stops at the port, not here.
#   build / look / put / save / check   as ../blind_audit_v91/b10_fix.py, with a hidden copy GROMMET_usbc_F_v92
#   lift()    the grommet on its way in: lifted and moved out in steps, common volume with the door and distance to it
# World mm: x + = viewer's left, y + toward the screen, z up from the base plate's underside.
import os
import runpy
import adsk.core, adsk.fusion

L = runpy.run_path(os.path.expanduser('~') + '/Documents/HA_panel_renders/screw_margins_v88/s00_lib.py')
B = runpy.run_path(os.path.expanduser('~') + '/Documents/HA_panel_renders/blind_audit_v91/b10_fix.py')
G = B['put'].__globals__
G['SUF'] = '_v92'; G['MAY'] = ('GROMMET_usbc_F',)
PAIRS = (('GROMMET_usbc_F', 'c93_gro'),)
BOX = (-12.6, 12.6, -84.5, -83.7, 28.0, 30.4)


def build(k, X):
    t = X.tbm.copy(X.body('GROMMET_usbc_F')); X.uni(t, X.wbox(*BOX)); k.c['c93_gro'] = t


def lift(k, X):
    o = []; d = X.body('HOUSING_F_door'); U = k.wv
    for nm, src in (('v92', X.body('GROMMET_usbc_F')), ('v93', k.c['c93_gro'])):
        for dz in (0.0, 1.0, 2.0, 2.1, 2.2, 2.3, 2.4):
            for dy in (0.0, -0.3, -0.6):
                t = X.tbm.copy(src); m = adsk.core.Matrix3D.create()
                a, b = k.Wp(0, 0, 0), k.Wp(0, dy, dz); m.translation = a.vectorTo(b); X.tbm.transform(t, m)
                s = X.tbm.copy(t); X.sec(s, X.tbm.copy(d)); v = X.vol(s) if s.faces.count else 0
                o.append('%s up %.1f out %.1f: common %.3f' % (nm, dz, -dy, v))
    return o


def main(what, *a, **kw):
    k = L['load'](); X = k.K()
    if what == 'build':
        build(k, X); return '\n'.join(B['look'](k, X, PAIRS))
    if what == 'lift':
        build(k, X); return '\n'.join(lift(k, X))
    if what == 'look':
        return '\n'.join(B['look'](k, X, PAIRS, '_v92'))
    if what == 'put':
        return '\n'.join(B['put'](k, X, PAIRS))
    return '\n'.join(B[what](k, X, *a))
# END
