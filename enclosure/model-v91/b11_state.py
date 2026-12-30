# F14: the 17 printed bodies get the material ABS Plastic (1060 kg/m3; appearance kept), the door is switched on, and a selection
# set names the 17 current parts. CHANGES THE DOCUMENT; no geometry changes.
import runpy
import adsk.core
L = runpy.run_path('/Users/danielneocleous/Documents/HA_panel_renders/screw_margins_v88/s00_lib.py')


def main():
    k = L['load'](); X = k.K(); app = adsk.core.Application.get(); sel = []
    m = app.materialLibraries.itemByName('Fusion Material Library').materials.itemByName('ABS Plastic')
    for n in L['PRINTED']:
        b = X.body(n); a = b.appearance; b.material = m; b.appearance = a; sel.append(b)
    X.body('HOUSING_F_door').isLightBulbOn = True
    app.activeProduct.selectionSets.add(sel, 'PRINTED PARTS - current, 17 bodies')
# END
