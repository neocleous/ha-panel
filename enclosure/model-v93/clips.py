"""The lead clips of version 94, as prisms: body -> [(axis, polygon, lo, hi)].

World mm: x + = viewer's left, y + toward the screen, z up from the base plate's underside.
axis 'y': polygon in (x, z), extruded from y lo to hi; 'z': polygon in (x, y); 'x': polygon in (y, z).

One profile everywhere, rigid: nothing has to flex. A tall wall with a lip, a floor, a low wall. The way in, between the lip and
the low wall, is 2.1 to 2.6 wide: one wire at a time goes in, the bundle does not come out. The tall wall is on the side the lead pulls to.
"""
T, W, LIP = 1.6, 3.7, 1.7                       # wall, pocket's width, lip
FOUR = (4.6, 3.6, 5.8)                          # height under the lip, of the low wall, of the whole: for four wires in two rows
TWO = (3.2, 2.4, 4.6)                           # for two wires side by side


def gee(a, s, f, h=FOUR, t2=T, e=.4):
    """Tall wall's inner face at a, pocket toward s (+1 / -1), floor at f; e: how far the walls run into the body below."""
    (H, LOW, TOP), p = h, lambda u, v: (a + s * u, f + v)
    return [[p(-T, -e), p(0, -e), p(0, TOP), p(-T, TOP)], [p(-.2, H - LIP - .2), p(LIP, H), p(LIP, TOP), p(-.2, TOP)],
            [p(W, -e), p(W + t2, -e), p(W + t2, LOW), p(W, LOW)]]


def box(x0, x1, y0, y1, z0, z1):
    return ("z", [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z0, z1)


CLIPS = {
    # speaker leads: on the boxes' roofs at the back edge, the lead running to the back. The rear face stays flat: it is the print's first layer
    "SPKBOX_L": [("y", g, -52.0, -47.0) for g in gee(57.8, 1, 76.0, TWO)],
    "SPKBOX_R": [("y", g, -52.0, -48.0) for g in gee(-59.8, -1, 82.0, TWO, 1.3)],
    # on the holder: the touch lead along y at the front edge of the top plate, clear of the holder's own screw (axis y -7.3, z 57.7,
    # in from x 17); the radar's lead along x on the arm, clear of the plug of the Pi's power cable (x 18-30, y -16)
    "RADAR_HOLDER": [box(26.4, 33.0, -2.2, 0.4, 51.4, 53.0)] + [("y", g, -4.0, 0.4) for g in gee(28.0, 1, 53.0, FOUR, 1.3)]
                    + [box(14.5, 20.6, -6.9, 1.6, 42.2, 43.8)] + [("x", g, 14.5, 19.5) for g in gee(-5.3, 1, 43.8, FOUR, 1.3)],
    # 20 V lead: beside the inlet board. Printed standing on the port's face, so everything grows at 45 degrees from the base
    "CRADLE_5807": [
        ("z", [(10.5, -79.5), (17.9, -72.1), (17.9, -64.5), (10.5, -64.5)], 15.4, 17.0),                         # floor
        ("x", [(-78.4, 16.6), (-73.6, 21.6), (-64.5, 21.6), (-64.5, 16.6)], 11.0, 12.6),                          # tall wall
        ("y", gee(12.6, 1, 17.0, TWO)[1], -73.5, -64.5),                                                          # lip
        ("x", [(-72.4, 16.6), (-69.6, 19.4), (-64.5, 19.4), (-64.5, 16.6)], 16.3, 17.9)],                         # low wall
    # microphone coils: one peg under the cap, pointing to the door
    "HOUSING_F_cap": [
        ("z", [(-5, -25.7), (5, -25.7), (5, -23.7), (-5, -23.7)], 163.0, 177.9),              # no deeper: the cap goes up on end, turned 12 degrees, with 2 to spare
        ("x", [(-25.0, 163.0), (-25.0, 172.0), (-25.7, 172.0), (-27.4, 170.5), (-27.4, 166.6), (-29.4, 164.6), (-43.0, 164.6), (-43.0, 163.0)], -3.0, 3.0),
        ("x", [(-41.0, 163.0), (-41.0, 166.6), (-43.0, 166.6), (-43.0, 163.0)], -3.0, 3.0)],
    # the USB cable's roll: a wall behind it, no tie
    "FLOOR_PLATE": [box(47.0, 58.0, -61.6, -60.0, 2.0, 24.0),
                    ("x", [(-61.4, 2.0), (-61.4, 14.0), (-66.5, 2.9), (-66.5, 2.0)], 56.0, 58.0)],
}

# A part of its own, snapped over the two strands of the Pi power cable's loop (cable 3.8 across): two rings, open to the screen, pushed on from the door
RING = dict(x=(25.15, 30.55), y=-68.9, z=(48.4, 53.4), r=1.85, R=3.35, mouth=1.45)
