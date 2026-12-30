# The shell's four upper lip pockets (D551): slices of the ABS shell plate with changes that should keep the Support-for-ABS
# interface out of the pockets' mouths. No Fusion body is created in the document. Work slices only, in blind_audit_v91/slice/;
# the print files' own folder (print_files_v91/) is only read.
#   mesh(name, key)      a temporary body k.c[key] (or the model's shell when key is None) meshed and put on the bed by the matrix of record
#   variant(job, stl, r) the job A06_P3a again with this mesh and, when r is given, a blocker cylinder of radius r in the four pockets
#   start(jobs), poll(jobs), read(jobs)   the slicer's queue, and the support lines inside each pocket (hseg of pf91_tools.py)
# World mm.
import runpy, os, json, math
import adsk.core, adsk.fusion
B = '/Users/danielneocleous/Documents/HA_panel_renders/blind_audit_v91/'
P = '/Users/danielneocleous/Documents/HA_panel_renders/print_files_v91/_work/'
W = B + 'slice'
L = runpy.run_path(P + 'pf91_lib.py')
G = L['mkjob'].__globals__
G.update({'W': W, 'OUTDIR': W, 'WORLD': W + '/stl/world', 'BED': W + '/stl/bed'})
for d in ('/out', '/stl/world', '/stl/bed', '/slicer/jobs', '/slicer/out', '/slicer/bsdata'):
    os.makedirs(W + d, exist_ok=True)
SPEC = json.load(open(P + 'slicer/jobs/A06_P3a/spec.json')); M = SPEC['map']['M']; POS = SPEC['map']['pos']
CGQ = '/Users/danielneocleous/Documents/HA_panel_renders/adversarial_audit_v69/c'


def pockets(k, X):
    """The shell's four upper lip pockets: (skin end, mouth end) of the 8.3 cylinders above z 125."""
    out = []
    for f in X.body('HOUSING_F_front').faces:
        g = f.geometry
        if g.surfaceType != adsk.core.SurfaceTypes.CylinderSurfaceType or abs(g.radius * 10 - 4.15) > 0.01:
            continue
        cs = [k.W(e.geometry.center) for e in f.edges if hasattr(e.geometry, 'radius')]
        if len(cs) < 2 or cs[0][2] < 125:
            continue
        cs.sort(key=lambda w: w[1]); out.append((cs[0], cs[-1]))
    return sorted(out)


def mesh(k, X, name, key=None):
    b = X.body('HOUSING_F_front') if key is None else k.c[key]
    Q, T = L['world_mesh'](b, 0.01, 10.0); w = W + '/stl/world/%s.stl' % name
    n = L['write_stl'](w, Q, T, name); r = L['apply_M'](w, W + '/stl/bed/%s.stl' % name, M, name)
    return '%s: %d triangles, bed low %s high %s, %.3f mm3' % (name, n, r[1], r[2], r[3])


def variant(k, X, job, stl, r=None, over=1.0):
    s = json.loads(json.dumps(SPEC)); s['job'] = job; s.pop('deliver', None); s['title'] = job; s['desc'] = 'work slice - not a print file'
    ob = s['plates'][0]['objects']
    ob[0].pop('stl', None); ob[0]['path'] = W + '/stl/bed/%s.stl' % stl
    ob[1].pop('stl', None); ob[1]['path'] = P + 'stl/bed/shell_blk.stl'
    if r:
        items = []
        for a, m in pockets(k, X):
            u = k.unit(tuple(m[i] - a[i] for i in range(3))); ln = math.dist(a, m)
            items.append({'cyl': [[a[i] - u[i] * 0.3 for i in range(3)], [a[i] + u[i] * (ln + over) for i in range(3)]], 'r': r, 'label': 'lip pocket r %.2f' % r})
        L['tools']([('blk_' + job, 'multi2', [{'cmd': 'blk', 'out': W + '/stl/bed/%s_blk.stl' % job, 'map': M, 'items': items}])], 20,
                   prog='/Users/danielneocleous/Documents/HA_panel_renders/print_recheck_v91/r91_tools.py')
        ob.append({'path': W + '/stl/bed/%s_blk.stl' % job, 'assemble': 1, 'subtype': 'support_blocker', 'pos': [0, -30, 0]})
    L['mkjob'](s)


READ = r'''
import sys, json, math
sys.path.insert(0, %r)
import cgq
job, pk, rr0, out = json.load(open(sys.argv[1]))
ix = cgq.get_index(job); nm = ix['names']; res = []
for A, B in pk:
    ax = [B[i] - A[i] for i in range(3)]; La = math.sqrt(sum(c * c for c in ax)); u = [c / La for c in ax]
    v = 0.0; tmin = None; rmin = None; beyond = 0.0; ring = 0.0
    for Ly in ix['layers']:
        hh = Ly['hm'] or Ly['hs'] or 0.2; zc = Ly['z'] - hh / 2
        if zc < min(A[2], B[2]) - 6 or zc > max(A[2], B[2]) + 6:
            continue
        for (x1, y1, x2, y2, w, f) in cgq.segs(Ly):
            if abs(x1 - A[0]) > 9 or abs(y1 - A[1]) > 9:
                continue
            n = max(1, int(math.hypot(x2 - x1, y2 - y1) / 0.2)); kd = nm[f]
            for j in range(n):
                p = (x1 + (x2 - x1) * (j + 0.5) / n, y1 + (y2 - y1) * (j + 0.5) / n, zc)
                q = [p[i] - A[i] for i in range(3)]; t = sum(q[i] * u[i] for i in range(3)); r = math.sqrt(max(0, sum(c * c for c in q) - t * t))
                vol = math.hypot(x2 - x1, y2 - y1) * w * hh / n
                if 'upport' in kd and r <= rr0 - 0.05 and 0 <= t <= La:
                    v += vol; tmin = t if tmin is None else min(t, tmin); rmin = r if rmin is None else min(r, rmin)
                elif 'upport' in kd and r <= 6.0 and La < t <= La + 0.6:
                    beyond += vol
                elif 'upport' not in kd and 4.15 <= r <= 5.35 and 0 <= t <= La:
                    ring += vol
    res.append({'support_in_pocket_mm3': round(v, 3), 'deepest_mm_in': round(La - tmin, 2) if tmin is not None else 0, 'rmin': rmin and round(rmin, 2),
                'support_under_pad_mm3': round(beyond, 2), 'own_ring_mm3': round(ring, 1)})
json.dump(res, open(out, 'w')); print(res)
''' % CGQ


def bed(p):
    return [M[i][0] * p[0] + M[i][1] * p[1] + M[i][2] * p[2] + M[i][3] + POS[i] for i in range(3)]


def read(k, X, jobs, wait=40):
    open(W + '/read.py', 'w').write(READ); pk = [[bed(a), bed(m)] for a, m in pockets(k, X)]
    for j in jobs:
        jd = W + '/slicer/out/' + j; json.dump([jd, pk, 4.15, W + '/out/%s.read.json' % j], open(W + '/out/%s.in.json' % j, 'w'))
    import subprocess
    ps = []
    for j in jobs:
        jd = W + '/slicer/out/' + j; json.dump([{'cmd': 'lin', 'job': jd}], open(W + '/out/%s.lin.json' % j, 'w'))
        cmd = '%s %s lin %s && %s %s %s' % (L['PY'], P.replace('print_files_v91/_work/', 'print_recheck_v91/r91_lin.py'), W + '/out/%s.lin.json' % j, L['PY'], W + '/read.py', W + '/out/%s.in.json' % j)
        ps.append(subprocess.Popen(['/bin/sh', '-c', cmd], stdout=open(W + '/out/%s.read.txt' % j, 'w'), stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL, env=L['_env'](), start_new_session=True, cwd=W))
    for p in ps:
        try:
            p.wait(timeout=wait)
        except subprocess.TimeoutExpired:
            pass
# END
