# Checks after the fixes. READ-ONLY (temporary bodies only); results go to blind_audit_v91/.
#   matrix(sec, fresh)  the interference table of ../model-v88/s50_close.py against version 91's own (s50_matrix_sr.json);
#                       call again with fresh=False until it prints FINISHED
#   total()             what came and went in each changed body against its _v91 copy, small faces, level faces and the layer grid
#   way()               the display screw's 2.5 key beside the filled scallop
import runpy, json
B = '/Users/danielneocleous/Documents/HA_panel_renders/blind_audit_v91/'
D = '/Users/danielneocleous/Documents/HA_panel_renders/screw_margins_v88/'
N = runpy.run_path(D + 's50_close.py'); G = N['st_matrix'].__globals__
G['L']['jdump'] = lambda fn, o: json.dump(o, open(B + fn.replace('s50_', 'b30_'), 'w'), indent=1, default=str)
CH = G['CHANGED'] = ('HOUSING_F_front', 'SPKBOX_R', 'SPKBOX_L')
k = G['L']['load'](); X = k.K()


def matrix(sec=38, fresh=True):
    N['st_matrix'](k, X, tag='v92a', sec=sec, fresh=fresh, ref=D + 's50_matrix_sr.json')


def total():
    N['st_total'](k, X, names=CH, suf='_v91')


def way():
    og = (50.05, -52.38, 90.965); a = k.unit((0.0, -0.97438, 0.2249))
    p = [k.Wp(*[og[i] + a[i] * s for i in range(3)]) for s in (-30, 45)]
    key = X.tbm.createCylinderOrCone(p[0], 0.144, p[1], 0.144)
    print('key to the shell: %.3f' % (X.mm.measureMinimumDistance(key, X.body('HOUSING_F_front')).value * 10))
# END
