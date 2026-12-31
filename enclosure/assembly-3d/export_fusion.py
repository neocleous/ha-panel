"""Run inside Fusion, with the enclosure model open. Reads only; writes one mesh per body to OUT.

File: int32 vertices, int32 triangles, then float32 positions in mm and int32 indices. Next: pack.py.
"""
import array
import os

import adsk.core
import adsk.fusion

OUT = os.path.expanduser("~/Documents/HA_panel_renders/guide_3d_v92/m2")
NAMES = """HOUSING_F_front HOUSING_F_plate SLAB_frame HOUSING_F_door FLOOR_PLATE SPKBOX_R SPKBOX_L RESP_CARRIER HOUSING_F_cap
CRADLE_5807 RADAR_HOLDER BME_HOOD GROMMET_usbc_F MIC_CLAMP_L MIC_CLAMP_R TOUCH_CLIP_L TOUCH_CLIP_R LCD_glass LCD_pcb_76x110
LCD_2x2_header_d15.4 LCD_DSI_conn_d9.3 LCD_pogo_header_d14.1 LCD_panelFPC_conn_d9.5 LCD_touchFPC_conn_d9.3 PI5_F PI5_F_cooler
PD_5807_env PIPWR_a_env USBA_plug_env RESP_pcb RESP_top_env RESP_mic_env RESP_usbc_plug_env MAIN_low MAIN_tall MAIN_conn
MAIN_PS1 MAIN_pcb MAIN_plug_env MAIN_J2_plug_env TOUCH_PCB TOUCH_components_env MIC_strip_L_env MIC_strip_R_env VEML_env
BME680_env FOAM_bme_env FOAM_bme_top_env LD2410C_env_F SPK_L SPK_R FOAM_spk_L_env FOAM_spk_R_env FOOT_FL FOOT_FR FOOT_RL
FOOT_RR SCREWS_M2x6_env LEAD_PIGTAIL_20V LEAD_GPIO_A1 LEAD_GPIO_A2 LEAD_GPIO_B LEAD_VEML LEAD_BME680 LEAD_LCD_5V
LEAD_PI_POWER LEAD_DSI LEAD_MIC_L LEAD_MIC_R LEAD_USB_RESP LEAD_TOUCH LEAD_RADAR LEAD_SPK_L LEAD_SPK_R""".split()
for post in ("LCD_M2.5_standoff_d9.0", "LCD_Pi_standoff_d15.2"):
    NAMES += [post] + [f"{post} ({n})" for n in (1, 2, 3)]
LARGE = ("HOUSING", "FLOOR", "SPKBOX", "SLAB", "RESP_CARRIER")
BOARDS = ("PI5_F", "MAIN_low", "MAIN_conn", "MAIN_pcb")
STUBBORN = ("LEAD_SPK_R", "LCD_Pi_standoff_d15.2 (3)")      # far too many triangles without a normal limit


def run(_context):
    root = adsk.fusion.Design.cast(adsk.core.Application.get().activeProduct).rootComponent
    bodies = {b.name: b for b in root.bRepBodies}
    missing = [n for n in NAMES if n not in bodies]
    if missing:
        raise RuntimeError("Not in the model: " + ", ".join(missing))
    os.makedirs(OUT, exist_ok=True)
    for n in NAMES:
        calc = bodies[n].meshManager.createMeshCalculator()
        # centimetres
        calc.surfaceTolerance = .012 if n in STUBBORN else .01 if n.startswith(LARGE) else .03 if n in BOARDS else .004
        if n in STUBBORN:
            calc.maxNormalDeviation = 25.0                  # degrees
        mesh = calc.calculate()
        p = array.array("f", [x * 10 for x in mesh.nodeCoordinatesAsFloat])
        i = array.array("i", mesh.nodeIndices)
        with open(os.path.join(OUT, n.replace(" ", "_") + ".bin"), "wb") as f:
            array.array("i", [len(p) // 3, len(i) // 3]).tofile(f)
            p.tofile(f)
            i.tofile(f)
