# The six changed parts and the cable clip of version 94: guard, world mesh, bed mesh with version 91's matrices. Read-only on the design.
import os, json, runpy, struct
D = os.path.dirname(os.path.abspath(__file__)); L = runpy.run_path(os.path.join(D, 'pf91_lib.py'))
KEYS = {'base': 'FLOOR_PLATE', 'spkbox_L': 'SPKBOX_L', 'spkbox_R': 'SPKBOX_R', 'cradle': 'CRADLE_5807', 'holder': 'RADAR_HOLDER', 'cap': 'HOUSING_F_cap', 'ring': 'CABLE_CLIP'}


def box(path, lo, hi):
    P = [(x, y, z) for z in (lo[2], hi[2]) for y in (lo[1], hi[1]) for x in (lo[0], hi[0])]
    T = [(0, 2, 1), (1, 2, 3), (4, 5, 6), (5, 7, 6), (0, 1, 4), (1, 5, 4), (2, 6, 3), (3, 6, 7), (0, 4, 2), (2, 4, 6), (1, 3, 5), (3, 7, 5)]
    L['write_stl'](path, P, T, 'box')


def main(strict=True):
    rep, root = L['guard'](strict=strict); O = json.load(open(os.path.join(L['HOME'], 'print_files_v91', '_work', 'out', 'pf91_orient.json')))
    print(rep['version'], rep['modified'], 'bad', rep['bad'])
    O['ring'] = {'M': [[1, 0, 0, 100.15], [0, 1, 0, 196.9], [0, 0, 1, -48.4]]}
    for k, b in KEYS.items():
        P, T = L['world_mesh'](root.bRepBodies.itemByName(b), 0.01, 10.0); w = os.path.join(L['WORLD'], k + '.stl')
        L['write_stl'](w, P, T, k); print(k, L['apply_M'](w, os.path.join(L['BED'], k + '.stl'), O[k]['M'], k))
    M = O['cap']['M']; a, b = [[M[r][0] * x + M[r][1] * y + M[r][2] * z + M[r][3] for r in range(3)] for x, y, z in ((-4, -43.6, 161.5), (4, -28.0, 174.0))]
    box(os.path.join(L['BED'], 'cap_enf.stl'), [min(p) for p in zip(a, b)], [max(p) for p in zip(a, b)]); print('cap_enf', a, b)
# END pf94_export.py
