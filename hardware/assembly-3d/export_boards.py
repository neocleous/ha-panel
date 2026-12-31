#!/usr/bin/env python3
"""Write site/boards.json and the board pictures site/*.png from the KiCad boards, their Gerber files and KiCad's part models.

    pip install kiutils gerbonara numpy "cadquery-ocp<7.10" playwright
    python3 hardware/assembly-3d/export_boards.py <folder for KiCad's .step models: missing ones are downloaded>

Parts KiCad has no model for (power module, coils, wire link, fuses F1 F2 F3 F5, microphone) are drawn here from their
datasheet sizes. Positions, holes and outlines come from the .kicad_pcb files, nothing is typed by hand.
"""
import base64, json, math, os, re, sys, urllib.parse, urllib.request
import numpy as np
from gerbonara import GerberFile
from kiutils.board import Board
from OCP.BRep import BRep_Tool
from OCP.BRepMesh import BRepMesh_IncrementalMesh
from OCP.BRepPrimAPI import BRepPrimAPI_MakeBox, BRepPrimAPI_MakeCylinder
from OCP.gp import gp_Ax2, gp_Dir, gp_Pnt
from OCP.Quantity import Quantity_Color, Quantity_TOC_sRGB
from OCP.STEPCAFControl import STEPCAFControl_Reader
from OCP.TCollection import TCollection_ExtendedString
from OCP.TDF import TDF_LabelSequence
from OCP.TDocStd import TDocStd_Document
from OCP.TopAbs import TopAbs_FACE, TopAbs_REVERSED
from OCP.TopExp import TopExp_Explorer
from OCP.TopLoc import TopLoc_Location
from OCP.TopoDS import TopoDS
from OCP.XCAFDoc import XCAFDoc_ColorType, XCAFDoc_DocumentTool

HERE = os.path.dirname(os.path.abspath(__file__))
HW = os.path.dirname(HERE)
SITE = os.path.join(HERE, "site")
STEP = sys.argv[1]
sys.path.insert(0, os.path.join(HW, "guide", "src"))
from kicad_extract import extract  # noqa: E402

SRC = "https://gitlab.com/kicad/libraries/kicad-packages3D/-/raw/9.0.0/"
BOARDS = {"main": ("main-board", "main-board-rev3.3", "F", 20), "touch": ("touch-board", "touch-board-revE", "B", 20), "mic": ("mic-strip", "mic-strip-rev3", "B", 60)}
RENAME = {"HTSSOP-20-1EP_4.4x6.5mm_P0.65mm_EP3.4x6.5mm_Mask2.96x2.96mm": "HTSSOP-20-1EP_4.4x6.5mm_P0.65mm_EP3.4x6.5mm"}
TALL = {"CP_Radial_D10.0mm_P5.00mm": 1.6, "CP_Radial_D5.0mm_P2.00mm": 2.5}      # the cans on the board are 16 and 12.5 high


def box(c, x0, y0, z0, x1, y1, z1):
    return c, BRepPrimAPI_MakeBox(gp_Pnt(x0, y0, z0), gp_Pnt(x1, y1, z1)).Shape()


def rod(c, r, a, d, n):
    return c, BRepPrimAPI_MakeCylinder(gp_Ax2(gp_Pnt(*a), gp_Dir(*d)), r, n).Shape()


TIN, WIRE, DARK, CERAMIC, GREEN = "c9cbcd", "bfc2c5", "2c2e31", "e9e6dc", "3f6b52"
DRAWN = {
    "L_Codaca_CSBA0850": [box(DARK, -4.3, -4.3, .1, 4.3, 4.3, 5.1), box(TIN, -4.4, -1.6, 0, -2.4, 1.6, .15), box(TIN, 2.4, -1.6, 0, 4.4, 1.6, .15)],
    "WireLink_P7.62mm_D1.3mm": [rod(WIRE, .5, (-.5, 0, .6), (1, 0, 0), 8.62), rod(WIRE, .5, (0, 0, -3.1), (0, 0, 1), 3.7), rod(WIRE, .5, (7.62, 0, -3.1), (0, 0, 1), 3.7)],
    "Fuse_Littelfuse-NANO2-451_453": [box(CERAMIC, -1.9, -1.3, .1, 1.9, 1.3, 2.75), box(TIN, -3.05, -1.35, 0, -1.9, 1.35, 2.8), box(TIN, 1.9, -1.35, 0, 3.05, 1.35, 2.8)],
    "Fuse_2920_7451Metric": [box(GREEN, -2.9, -2.55, .05, 2.9, 2.55, 1.1), box(TIN, -3.7, -2.55, 0, -2.9, 2.55, 1.15), box(TIN, 2.9, -2.55, 0, 3.7, 2.55, 1.15)],
    "MeanWell_NID100_SIP-13": [box(DARK, -1.25, -8, 1, 49.55, 4, 27.5)] + [box(TIN, i * 2.54 - .3, -.3, -4.5, i * 2.54 + .3, .3, 1) for i in (*range(6), *range(13, 20))],
    "Infineon_PG-LLGA-5-1": [box(GREEN, -2, -1.5, 0, 2, 1.5, .25), box("9fa3a8", -1.9, -1.4, .25, 1.9, 1.4, 1.2)],
}


def step(name, path):
    """[(colour, shape)] of one KiCad model, one entry per coloured face."""
    f = os.path.join(STEP, name + ".step")
    if not os.path.exists(f):
        urllib.request.urlretrieve(SRC + urllib.parse.quote(path), f)
    doc, rd = TDocStd_Document(TCollection_ExtendedString("x")), STEPCAFControl_Reader()
    rd.SetColorMode(True)
    rd.ReadFile(f)
    rd.Transfer(doc)
    st, ct, seq, out = XCAFDoc_DocumentTool.ShapeTool_s(doc.Main()), XCAFDoc_DocumentTool.ColorTool_s(doc.Main()), TDF_LabelSequence(), []
    st.GetFreeShapes(seq)
    for i in range(1, seq.Length() + 1):
        ex = TopExp_Explorer(st.GetShape_s(seq.Value(i)), TopAbs_FACE)
        while ex.More():
            c = Quantity_Color()
            got = ct.GetColor(ex.Current(), XCAFDoc_ColorType.XCAFDoc_ColorSurf, c) or ct.GetColor(ex.Current(), XCAFDoc_ColorType.XCAFDoc_ColorGen, c)
            out.append(("%02x%02x%02x" % tuple(round(v * 255) for v in c.Values(Quantity_TOC_sRGB)) if got else TIN, ex.Current()))
            ex.Next()
    return out


def mesh(shapes, tall=1):
    by = {}
    for col, sh in shapes:
        BRepMesh_IncrementalMesh(sh, .03, False, .45, True)
        ex = TopExp_Explorer(sh, TopAbs_FACE)
        while ex.More():
            face, loc = TopoDS.Face_s(ex.Current()), TopLoc_Location()
            tri = BRep_Tool.Triangulation_s(face, loc)
            ex.Next()
            if tri is None:
                continue
            P, I = by.setdefault(col, ([], []))
            o, tr = len(P), loc.Transformation()
            for k in range(1, tri.NbNodes() + 1):
                q = tri.Node(k).Transformed(tr)
                P.append((q.X(), q.Y(), q.Z() * (tall if q.Z() > 0 else 1)))
            for k in range(1, tri.NbTriangles() + 1):
                a, b, c = tri.Triangle(k).Get()
                I.append((o + a - 1, o + c - 1, o + b - 1) if face.Orientation() == TopAbs_REVERSED else (o + a - 1, o + b - 1, o + c - 1))
    enc = lambda x, d: base64.b64encode(np.asarray(x).astype(d).tobytes()).decode()
    return [{"c": c, "p": enc(np.round(np.array(P) * 200), "<i2"), "i": enc(np.array(I).ravel(), "<u2")} for c, (P, I) in by.items()]


def outline(segs):
    pts = []
    for s in segs:
        p = s["pts"]
        if s["k"] == "line":
            pts.append(p[0])
            continue
        (ax, ay), (bx, by), (cx, cy) = p
        d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by))
        ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / d
        uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / d
        a0, a1, a2 = (math.atan2(y - uy, x - ux) for x, y in p)
        r = math.hypot(ax - ux, ay - uy)
        turn = (a2 - a0) % (2 * math.pi)
        if (a1 - a0) % (2 * math.pi) > turn:
            turn -= 2 * math.pi
        pts += [(ux + r * math.cos(a0 + turn * k / 8), uy + r * math.sin(a0 + turn * k / 8)) for k in range(8)]
    return [[round(x, 3), round(-y, 3)] for x, y in pts]


def layer(path, colour):
    s = str(GerberFile.open(path).to_svg(fg=colour, bg="none"))
    m = re.search(r"<g transform=[^>]*>(.*)</g>\s*</svg>", s, re.S)
    return f'<g transform="scale(1 -1)">{m.group(1)}</g>' if m else ""


def main():
    libs, out, jobs = {}, {}, []
    for key, (folder, stem, side, px) in BOARDS.items():
        pcb = os.path.join(HW, folder, folder + ".kicad_pcb")
        d, thick = extract(pcb), Board.from_file(pcb).general.thickness
        models = {f.properties["Reference"]: [m.path for m in f.models] for f in Board.from_file(pcb).footprints}
        parts, holes = {}, []
        for p in d["parts"]:
            holes += [[round(q["xy"][0], 3), round(-q["xy"][1], 3), q["drill"]] for q in p["pads"] if q["drill"]]
            path = re.sub(r"^\$\{.*?\}/", "", models[p["ref"]][0]) if models[p["ref"]] else ""
            name = os.path.basename(path)[:-5] or p["lib"].split(":")[-1]
            name = RENAME.get(name, name)
            one = next((q for q in p["pads"] if q["num"] == "1"), None)
            e = {"at": [round(p["at"][0], 3), round(-p["at"][1], 3)], "rot": p["rot"], "side": p["side"], "v": p["value"]}
            if one:
                e["one"] = [round(one["xy"][0], 3), round(-one["xy"][1], 3), round(max(one["size"]), 2)]
            if p["dnp"]:
                e["dnp"] = 1
            elif name in DRAWN or path:
                e["lib"] = name
                if name not in libs:
                    libs[name] = mesh(DRAWN[name] if name in DRAWN else step(name, os.path.join(os.path.dirname(path), name + ".step")), TALL.get(name, 1))
            e["pads"] = {q["num"]: [round(q["xy"][0], 3), round(-q["xy"][1], 3)] for q in p["pads"] if q["num"]} if p["ref"][0] in "JT" or p["ref"] == "F5" else {}
            parts[p["ref"]] = e
        x0, y0, x1, y1 = d["bbox"]
        out[key] = {"w": x1, "h": y1, "t": thick, "side": side, "outline": outline(d["outline"]), "holes": holes, "parts": parts}
        g = os.path.join(HW, folder, "fab", "gerbers", stem)
        ext = {"F": ("gto", "gts"), "B": ("gbo", "gbs")}
        for s in "FB":
            body = f'<rect width="{x1}" height="{y1}" fill="#1d1f22"/>' + layer(f"{g}-{s}_Mask.{ext[s][1]}", "#d3b062") + layer(f"{g}-{s}_Silkscreen.{ext[s][0]}", "#f2f2ee")
            jobs.append((f"{key}-{s}", x1, y1, px, body))
        paste = os.path.join(HW, "stencil/fab/gerbers/stencil-main-rev3.3-F_Paste.gtp") if key == "main" else f"{g}-B_Paste.gbp"
        jobs.append((f"{key}-paste", x1, y1, px, layer(paste, "#a9adb2")))
    with open(os.path.join(SITE, "boards.json"), "w") as f:
        json.dump({"boards": out, "libs": libs}, f, separators=(",", ":"))
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        for name, w, h, px, body in jobs:
            pg = b.new_page(viewport={"width": round(w * px), "height": round(h * px)})
            pg.set_content(f'<body style="margin:0;background:transparent"><svg style="display:block" xmlns="http://www.w3.org/2000/svg" width="{round(w * px)}" height="{round(h * px)}" viewBox="0 0 {w} {h}" preserveAspectRatio="none">{body}</svg>')
            pg.screenshot(path=os.path.join(SITE, name + ".png"), omit_background=True)
            pg.close()
        b.close()


main()
