"""The words of the HA panel build page: the one place to edit them. build.py checks them and writes site/page.json.

Left and right are as seen from the screen side. Plain part names, one action per line, lengths in mm.
A step: id, title, do (lines), and any of
  parts   what to have ready (written as the first line)
  prints  printed parts it uses (build.py checks that they are printed before)
  screws  what it fixes, counted against FASTENERS (try_=True: the screws come out again, so they are not counted)
  pics    (picture, {mark: meaning}, caption)
  checks  (id, what must be true, what to do if it is not)
  cmd     commands to copy, one per line
  warn, tip, reads, links, table
"""

SOFTWARE = ("Software page", "https://github.com/neocleous/ha-panel#deploying-a-panel")
GUIDE = ("Electronics page", "https://claude.ai/artifact/8RJGBsVPPSDXNigAoCBctf")

FASTENERS = {"M3 × 8": 35, "M2 × 6": 11, "M2.5 × 6": 4, "M2.5 × 5": 4, "M3 × 5": 4, "M3 insert": 32, "M2.5 insert": 4}

USE = [
    "This is the PLA trial: print the inside parts, fit them, then print the outside parts and build the unit.",
    "Left and right are as seen from the screen side. Lengths are in mm.",
    "In the pictures orange is this step, grey is already there, blue is the way in, red is a screw. Leads have their own colours. Numbers are screws, letters are places.",
    "Answer each check with Yes or No. No shows what to do. Results, at the top, copies the measurements and every No, to paste in the project chat.",
    "Your answers stay on this device: use the same phone or computer all the way.",
    "The last section, Set up, is for the finished ABS panel.",
]


def S(id_, title, do, **k):
    return dict(id=id_, title=title, do=do, **k)


def plate(id_, title, file, time, grams, prints, preview, after, pics=(), checks=()):
    return S(id_, title, [f"Print file {file}, the one whose name ends in _cal.", f"Before you start it, compare the preview: {preview}", *after],
             printed=prints, facts=f"{time}, {grams} of PLA", pics=list(pics), checks=list(checks))


SECTIONS = [
    # ------------------------------------------------------------------------------------------------ tools
    dict(id="tools", name="Tools", steps=[
        S("tools-hand", "Hand tools", [
            "Ball-end key 2.0: every M3 × 8 and M2.5 screw.",
            "Ball-end key 2.5: the display's four M3 × 5 screws.",
            "Phillips precision screwdriver: every M2 × 6 screw.",
            "Drills 1.6 (in the pin vise), 2.0 and 4.0, turned by hand.",
            "Long-nose pliers, tweezers, flush cutters, knife, scissors.",
            "Calipers, steel ruler, fine marker.",
            "Feeler gauges: 1.00, 0.30 and 0.10; a small flat file; a sheet of glass or another truly flat surface.",
            "A block about 8 high and a folded soft cloth.",
        ]),
        S("tools-heat", "Heat tools and tape", [
            "TS101 with the Ruthex insert tips: the inserts.",
            "TS101 with its normal tip: the leads.",
            "Poster putty: the holes where the speaker leads leave the boxes.",
            "Kapton tape, ordinary tape and masking tape.",
        ]),
    ]),
    # ------------------------------------------------------------------------------------------------ parts
    dict(id="parts", name="Parts", steps=[
        S("parts-screws", "Screws, inserts and small parts", [
            "The screws below. All of them can be used again in the ABS set.",
            "The inserts below, and one more M3 insert for the calibration plate. Inserts stay in the trial parts.",
            "Magnets: 10 of Ø8 × 2 and 10 of Ø8 × 1.",
            "4 feet.",
            "Foam tape: 1 mm for the microphones, 2 mm and 0.5 mm for the BME680.",
        ], table="fasteners"),
        S("parts-bought", "Boards and bought parts", [
            "Raspberry Pi 5 with its cooler and microSD card.",
            "Waveshare 8-inch display, its power lead, and the 200 mm ribbon with its spare.",
            "ReSpeaker Lite, and its flat 25 cm USB cable (ADT-Link S3K-T2G).",
            "Main board, touch board, two microphone strips.",
            "Radar (LD2410C), BME680, light sensor (VEML6030).",
            "USB-C inlet board (Adafruit 5807); USB-C cable 0.2 m with its 90° adapter.",
            "Two speaker drivers (Dayton DMA45-4).",
            "A spare piece of cloth.",
        ]),
    ]),
    # ------------------------------------------------------------------------------------------------ calibration
    dict(id="calibration", name="Calibration", steps=[
        S("cal-print", "Print the calibration plate", [
            "File TRIAL_PLA_00_calibration_v91, on the Mac in Documents/HA_panel_renders/print_files_v91/1_PLA_trial.",
            "Textured PEI, no glue. No brim, no support.",
            "Let it cool on the printer.",
            "Mark which side of the frame lies along the printer's X.",
        ], facts="50 min, 29 g of PLA", tip=["This is the only file to print before the new ones are made."]),
        S("cal-measure", "Measure the frame and the tower", [
            "Frame: measure at half height, away from the corners.",
            "Tower: measure its height, then its width along X at the first layer and at 15 high.",
        ], reads=[dict(id="cal-frame", name="Frame and tower", fields=[
            ["xo", "Frame X, outside", "mm"], ["xi", "Frame X, inside", "mm"], ["yo", "Frame Y, outside", "mm"], ["yi", "Frame Y, inside", "mm"],
            ["h", "Tower height", "mm"], ["w0", "Tower width, first layer", "mm"], ["w15", "Tower width, at 15 high", "mm"]])]),
        S("cal-old", "Try the block with the lug", [
            "Push the 4.0 drill's shank into both 4.0 holes.",
            "Push an M3 screw through both 3.4 holes.",
            "Drive an M3 × 8 into the hole in the lug and out, three times.",
        ], checks=[
            ("cal-40", "The shank reaches the bottom of both holes by hand", "Go on: the new files open the holes."),
            ("cal-34", "The screw passes both holes", "Go on: the new files open the holes."),
            ("cal-lug", "No crack in the lug", "Write where it cracked."),
        ]),
        S("cal-new", "Try the solid block", [
            "The two small upright holes at the left end: drive an M2 × 6 to its head and out, three times each.",
            "The small hole in the long side toward the frame: the same. If the screw won't start, turn the 1.6 drill through once.",
            "The larger hole in the other long side: drive an M3 × 8 to its head and out, three times.",
            "The small round hole near the middle: push the 2.0 drill's shank through from below.",
            "The large hole at the right end: set an M3 insert flush, then drive an M3 × 8 into it.",
        ], checks=[
            ("cal-16", "Upright holes: the screw tightens every time, no crack", "Write which hole, and whether it cracked or turned free."),
            ("cal-16l", "Small side hole: the same, without drilling", "Write whether one pass with the drill was enough."),
            ("cal-27", "Larger side hole: firm every time, no crack", "Write whether it cracked or turned free."),
            ("cal-20", "The 2.0 shank passes", "Go on: the new files open the hole."),
            ("cal-ins", "Insert: no crack or bulge in the thin wall", "Write what you see."),
        ]),
        S("cal-send", "Send the results", [
            "Tap Results at the top, then Copy all, and paste it in the project chat.",
            "Wait for the new files. Their names end in _cal.",
        ], warn=["Print nothing else from the old files: the speaker boxes and the shell have changed since."]),
    ]),
    # ------------------------------------------------------------------------------------------------ inside prints
    dict(id="print-inside", name="Inside prints", steps=[
        plate("pr-base", "Base plate", "01", "2 h 14", "32 g", ["base plate"],
              "support only round the rim and in the 8 screw recesses.",
              ["Take the disc of support out of each screw recess."],
              pics=[("ap_p1a_base_plate", {"c": "screw recesses"}, "The base plate from below")],
              checks=[("pr-base-flat", "It lies flat on the sheet of glass", "Print it again; clean the plate first.")]),
        plate("pr-boxes", "Speaker boxes and touch clips", "02", "3 h 07", "79 g", ["left speaker box", "right speaker box", "touch clips"],
              "support inside both boxes, and one trunk up through each small hole in the rear walls.",
              ["Break the trunk off at each rear hole and lift the support out through the driver opening.",
               "Left box: take the support out of the USB plug's pocket sideways, and pare its marks flush.",
               "Push the 4.0 drill's shank through each rear hole."],
              pics=[("ap_p1b_boxes", {"W": "rear hole, for the speaker lead", "U": "USB plug's pocket", "B": "screw hole beside the pocket"}, "The boxes from behind")],
              checks=[("pr-box-shake", "Shaken, nothing rattles in either box", "Get the last support out through the driver opening."),
                      ("pr-box-bore", "The screw hole beside the pocket is clear", "Clear the support out of it.")]),
        plate("pr-carrier", "Carrier, inlet cradle and BME680 hood", "03", "42 min", "17 g", ["carrier", "inlet cradle", "BME680 hood"],
              "no support at all.", [], pics=[("ap_p2_carrier_cradle", {}, "Carrier, cradle and hood")]),
        plate("pr-clamps", "Microphone clamps, radar holder and cable clips", "04", "33 min", "5 g", ["microphone clamps", "radar holder", "cable clip"],
              "support under the radar holder and a little under each clamp. Two cable clips: one is a spare.",
              ["Lift the radar holder's support out to the rear in one piece."], pics=[("ap_p7_holder_clamps", {}, "Radar holder and clamps")]),
    ]),
    # ------------------------------------------------------------------------------------------------ electronics
    dict(id="electronics", name="Electronics", steps=[
        S("el-page", "Build the boards and the leads", [
            "Electronics page: assemble the boards and make the leads.",
            "First power, on the bench. It starts with the microSD card: the Raspberry Pi needs its software before the display lights.",
            "Clear the ReSpeaker's microphone pads now, while the board is loose.",
            "Leave the two microphone leads and the speaker leads' housings for later: the steps here say when.",
        ], links=[GUIDE], tip=["A board that isn't built yet can go in bare: the fit is what this trial checks. Skip its leads."]),
    ]),
    # ------------------------------------------------------------------------------------------------ inside fit
    dict(id="fit-inside", name="Inside fit", steps=[
        S("in-inserts", "Set the inserts in the inside parts", [
            "Boxes: first turn the 4.0 drill by hand through the two holes in each floor.",
            "Set each insert with the iron straight down the hole.",
            "On the boxes' fronts, stop when the insert is level with the raised pad round it.",
        ], prints=["base plate", "left speaker box", "right speaker box", "carrier"], screws={"M3 insert": 18, "M2.5 insert": 4},
          pics=[("s01_a_inserts", {"P": "Raspberry Pi posts: M2.5 inserts", "C": "cradle posts", "S": "raised pads, 4 on each box; 2 more in each box's floor"}, ""),
                ("ap_p2_carrier_cradle", {}, "The large part is the carrier: one insert in each of its four posts")],
          checks=[("in-ins-run", "A screw runs into every insert by hand", "Heat the insert again and straighten it."),
                  ("in-ins-proud", "No insert stands above its pad", "Heat it and press it level: it would hold the driver off the box.")]),
        S("in-pilots", "Open the small screw holes", [
            "Inlet cradle: turn the 1.6 drill through both holes.",
            "Radar holder: one light pass in both holes.",
        ], prints=["inlet cradle", "radar holder"], pics=[("s03_a_pilots", {"C": "cradle", "H": "radar holder"}, "")],
          checks=[("in-pil-start", "An M2 × 6 starts by hand in all four", "One more light pass.")],
          warn=["Leave the small holes in the carrier, the cap and the door as printed."]),
        S("in-carrier", "Carrier onto the display", [
            "Lay the display face down on the cloth, its ribbon connector on your right. Its top is now the edge away from you.",
            "Lay the carrier on it with its arrow pointing to the top.",
            "Drive the four screws.",
        ], parts=["display"], prints=["carrier"], screws={"M2.5 × 5": 4},
          pics=[("s08_carrier", {"1": "", "2": "", "3": "", "4": ""}, "Seen from the back")],
          checks=[("in-car-flat", "The carrier lies flat, the arrow up", "Turn it round: it fits both ways, only one is right.")]),
        S("in-respeaker", "Try the ReSpeaker on the carrier", [
            "Lay the ReSpeaker on its two posts, its USB-C socket toward the left-speaker side.",
            "Look at both screw holes first: no component may lie under a head.",
            "Drive both screws until the heads touch the board, and stop.",
            "Take it off again: the microphone leads are soldered to its underside first.",
        ], parts=["ReSpeaker"], prints=["carrier"], screws={"M2 × 6": 2}, try_=True, pics=[("s09_respeaker", {"1": "", "2": ""}, "")],
          checks=[("in-resp-head", "No component lies under either head", "Leave that screw out. Write which head and what is under it."),
                  ("in-resp-flat", "Both heads sit flat, the board touches both posts", "Loosen both and tighten in turn. If it stays tilted, write which side.")]),
        S("in-main-try", "Try the main board on the carrier", [
            "Set the board on the carrier's four posts.",
            "Start all four screws by hand, then drive them until the heads touch.",
            "Take the board off again: the microphone leads go behind it later.",
        ], parts=["main board"], prints=["carrier"], screws={"M3 × 8": 4}, try_=True,
          pics=[("s11_main_board", {"1": "", "2": "", "3": "", "4": ""}, "")],
          checks=[("in-main-start", "All four screws start by hand", "Write which one does not.")]),
        S("in-pi", "Raspberry Pi onto the base plate", [
            "Before the Pi goes on: push the 90° adapter into its power socket, its open end toward the left speaker.",
            "Push the Pi power cable into the adapter: it cannot go in later. Its other end stays free.",
            "Pi with its cooler straight down onto the four posts; drive the four screws. Beside the cooler, lean the key away from it.",
            "Try the USB-A plug in the lower blue USB port, beside the Ethernet jack: the cable must leave toward the back. If it doesn't, use the other cable (S3J-T2G). Take the plug out again.",
            "Cover the bare back of the USB-A plug with Kapton tape.",
            "Fold the cable once, 6.6 behind the plug's sleeve, at 45°, so that it turns straight up, its free part on the side away from the Ethernet jack. Tape the fold.",
            "Push the plug fully home in the same port.",
        ], parts=["Raspberry Pi with cooler and card", "90° adapter", "Pi power cable", "ReSpeaker USB cable"], prints=["base plate"], screws={"M2.5 × 6": 4},
          pics=[("s12_pi", {"1": "", "2": "", "3": "", "4": ""}, "")],
          checks=[("in-pi-adapter", "The adapter's open end points to the left speaker", "It is the wrong version of the adapter. Write it down.")],
          warn=["Fold the cable once only. The left speaker box covers the plug later."]),
        S("in-inlet", "Inlet cradle and inlet board", [
            "Cradle onto its two posts: two M3 × 8.",
            "Inlet board down in front of the cradle, then back under its roof. Look at its two screw holes first: no component may lie under a head.",
            "Two M2 × 6, the screwdriver straight down through the slots in the roof. Stop when the heads touch the board.",
            "20 V lead down past the board's edge and into the clip beside it, one wire at a time.",
        ], parts=["inlet board with its 20 V lead"], prints=["base plate", "inlet cradle"], screws={"M3 × 8": 2, "M2 × 6": 2},
          pics=[("s13_cradle_inlet", {"C": "cradle, M3 × 8", "1": "inlet board", "2": "inlet board"}, "")],
          checks=[("in-inlet-sq", "The inlet board sits square", "Loosen its two screws, straighten it, tighten.")]),
        S("in-drivers", "Speaker drivers into the boxes", [
            "If not done yet, solder each lead to its driver.",
            "Driver in from the front on its own foam: lean it back, top edge with the tabs in first, then swing the bottom in. Lead out through the rear hole, about 35 of it left inside the box.",
            "Drive the four screws a little at a time, in turn, until each goes firm.",
            "Press poster putty into the rear hole round the lead, from outside. It must be airtight.",
            "Push the contacts into the housing, the red-marked wire over the socket's square pad: Electronics page, Speaker leads through the boxes.",
            "Lead up the back of the box and into the clip on its roof, one wire at a time.",
        ], parts=["two speaker drivers", "both speaker leads"], prints=["left speaker box", "right speaker box"], screws={"M3 × 8": 8},
          links=[GUIDE], pics=[("s14_a_driver_in", {}, ""), ("s14_b_driver_screws", {"1": "", "2": "", "3": "", "4": "", "F": "feeler here, between two screws"}, "")],
          checks=[("in-drv-gap", "Between two screws, 1.10 slides under the driver's rim and 1.40 does not", "Loosen all four, tighten again in turn. If 1.40 still goes in, a screw has hit the bottom of its hole: write which."),
                  ("in-drv-air", "Cone pushed in and held: it does not creep further in, and springs back when let go", "The box leaks. Press the putty in again, then try once more.")],
          warn=["Push the cone with two fingertips on its outer rim. The middle dents."],
          tip=["Feelers: 1.00 + 0.10, and 1.00 + 0.30 + 0.10."]),
        S("in-boxes", "Speaker boxes onto the base plate", [
            "Right box: straight down into place.",
            "Left box: set it down about 50 in front of its place and slide it back over the USB plug. Hold its speaker lead clear of the USB cable.",
            "Look at the USB plug and cable: nothing may press on them.",
            "Two screws into each box, from below through the base plate.",
        ], prints=["base plate", "left speaker box", "right speaker box"], screws={"M3 × 8": 4},
          pics=[("s15_boxes", {"1": "from below", "2": "from below", "3": "from below", "4": "from below"}, "")],
          checks=[("in-box-usb", "Left box home, nothing presses on the USB plug or cable", "Slide it forward, check the fold in the cable, try again. If it still presses, write where."),
                  ("in-box-sd", "The microSD card comes out and goes back, behind the right box", "Try with tweezers. If it won't, write what is in the way.")]),
        S("in-radar", "Radar onto its holder", [
            "Radar board onto the holder's ledge, its antenna side toward the holder's three feet.",
            "Drive the two screws until the heads touch the board, and stop.",
            "Lead into the clip on the holder's arm, one wire at a time, its end toward the middle.",
        ], parts=["radar with its lead"], prints=["radar holder"], screws={"M2 × 6": 2},
          pics=[("s16_a_radar_holder", {"1": "", "2": ""}, "")],
          checks=[("in-rad-flat", "The board sits flat under both heads", "Write what lifts it.")]),
        S("in-done", "Before you print the outside", [
            "Tap Results. If a No is listed, copy it to the project chat before you print the shell.",
            "If there is none, go on.",
        ]),
    ]),
    # ------------------------------------------------------------------------------------------------ outside prints
    dict(id="print-outside", name="Outside prints", steps=[
        plate("pr-screen", "Screen plate", "05", "1 h 21", "83 g", ["screen plate"],
              "support only under the two raised strips at the ends.", ["Take the support off the two strips."],
              pics=[("ap_p3b_screen_plate", {"W": "raised strips"}, "The screen plate from the back")]),
        plate("pr-shell", "Shell", "06", "7 h 41", "171 g", ["shell"],
              "one warning about 2 overhangs without support. It is expected.",
              ["Take all support out, from the four post holes too.", "Trim the brim off the bottom front edge."],
              pics=[("ap_p3a_shell", {}, "The shell")]),
        plate("pr-slab", "Display frame", "07", "3 h 13", "36 g", ["display frame"],
              "support under the ledge for the glass and under the lower edge.", ["Take the support off the ledge: the glass lies on it."],
              pics=[("s09_respeaker", {}, "The display frame is the outer ring. Seen from behind, with the display in it")]),
        plate("pr-cap", "Cap", "08", "1 h 05", "11 g", ["cap"], "support only under the peg, ears at the corners.", ["Take the support out from under the peg."],
              pics=[("s07_cap", {}, "The cap, in grey, from below. The orange parts come later")]),
        plate("pr-grommet", "Cable grommet", "09", "26 min", "2 g", ["grommet"], "support under the grommet.", [],
              pics=[("s06_grommet", {}, "The grommet, in orange, in its place in the door")]),
        plate("pr-door", "Door", "10", "2 h 11", "53 g", ["door"], "support under the top of the cable opening and under the inner wall.",
              ["Trim the brim flush."], pics=[("ap_p6_door", {"F": "trim the brim here"}, "The door from below")]),
    ]),
    # ------------------------------------------------------------------------------------------------ outside fit
    dict(id="fit-outside", name="Build", steps=[
        S("out-ins-loose", "Set the inserts in the door and the cap", [
            "Iron straight down each hole.",
            "Stop when the insert is level: the visible face is just behind it.",
        ], prints=["door", "cap"], screws={"M3 insert": 8}, pics=[("s01_b_inserts", {"D": "door: 4", "K": "cap: 4"}, "")],
          checks=[("out-ins-run", "A screw runs into every insert by hand", "Heat the insert again and straighten it.")]),
        S("out-ins-shell", "Set the inserts in the shell and the screen plate", [
            "Shell on its back, the block under the top of the door opening.",
            "Turn the 4.0 drill 1 deep into the mouth of each post, by hand.",
            "Set the four inserts square to the screen, level with the ends of the posts. Pare off plastic that wells up.",
            "Screen plate: its two holes lean. Lay it face down on the flat surface. Set both inserts from the back, the iron along the hole, until they reach the surface. They stay about 1.7 out of the back.",
        ], prints=["shell", "screen plate", "display frame"], screws={"M3 insert": 6}, pics=[("s02_inserts", {"S": "shell posts", "P": "leaning holes"}, "")],
          checks=[("out-ins-pegs", "The screen plate drops onto the shell's two pegs by its own weight", "File the ends of the pegs flat."),
                  ("out-ins-lean", "A screw runs into both leaning inserts by hand, from the back", "Heat the insert and line it up with the hole."),
                  ("out-ins-frame", "The empty display frame goes over the screen plate by hand", "Pare the frame's lower rim. Write it down.")],
          warn=["Never leave an insert standing above a post: the screen plate would rock."]),
        S("out-hood-pilot", "Open the BME680 hood's screw hole", [
            "Mark the 1.6 drill 5.3 from its tip.",
            "One light pass in the hole inside the shell's right wall, no deeper than the mark.",
        ], prints=["shell"], pics=[("s03_b_hood_pilot", {"P": "the hole"}, "")],
          checks=[("out-hood-start", "An M2 × 6 starts by hand", "One more light pass.")], warn=["Deeper goes toward the outside of the shell."]),
        S("out-magnets", "Try the magnets, without glue", [
            "Door: Ø8 × 2 into the ten pockets from outside, all with the same pole up. Tape over them.",
            "Close the door on the shell.",
            "Shell: drop Ø8 × 1 into the ten pockets from inside. Each turns itself to its partner. Tape over them.",
            "Lay the spare cloth over the door.",
        ], prints=["door", "shell"], pics=[("s04_magnets", {"M": "shell pockets"}, "")],
          checks=[("out-mag-hold", "The door holds all round and comes off by hand", "Turn over the magnet that pushes away."),
                  ("out-mag-show", "No magnet shows through the cloth", "Write which ones show.")]),
        S("out-cloth", "Try the cloth, without glue", [
            "Stretch the spare cloth round the shell and tape it at the edges.",
            "Set the screen plate on and start its four screws.",
            "Take the plate and the cloth off again.",
        ], prints=["shell", "screen plate"], pics=[("s18_screen_plate", {}, "")],
          checks=[("out-cloth-pegs", "Under the stretched cloth the plate still drops onto both pegs, and all four screws start by hand",
                   "Write it down: the cloth will be glued with the plate screwed on.")]),
        S("out-grommet", "Grommet onto the door", [
            "Grommet from outside, its sleeve through the door's opening: the lugs in first, then down flat.",
            "Drive the two screws from inside, through the lugs. Stop when the heads touch.",
        ], prints=["door", "grommet"], screws={"M2 × 6": 2}, pics=[("s06_grommet", {"1": "", "2": ""}, "The door from inside")],
          checks=[("out-gro-sq", "The grommet sits square in the opening", "Loosen both screws, straighten it, tighten.")]),
        S("out-frame", "Display into its frame", [
            "Lower the display into the frame from the front, until the glass lies flat on the ledge.",
            "The frame's wider border goes on the right-speaker side.",
        ], parts=["display with carrier"], prints=["display frame"], pics=[("s09_frame", {}, "From the back: the frame round the glass")],
          checks=[("out-frame-flat", "The glass lies flat, with an even gap all round", "Look for support left on the ledge.")],
          tip=["The frame stays loose until the display's four screws hold it."]),
        S("out-mic-leads", "Microphone leads, both ends", [
            "All loose on the bench. Lay each strip in the cap once and mark the edge that faces the screen. Take it out.",
            "Solder a lead to each strip: Electronics page, Left and Right microphone lead.",
            "ReSpeaker upside down, its own two microphones off. Left strip's lead to the pads you marked L, the right strip's to R.",
            "Beep every wire.",
        ], parts=["two microphone strips", "their two cables", "ReSpeaker"], prints=["cap"], links=[GUIDE], pics=[("w_mic_pads", {"L": "", "R": ""}, "The ReSpeaker's underside. L, R and the pads may lie the other way round than drawn: go by your marks")],
          warn=["Solder before the ReSpeaker goes onto the carrier: the carrier covers these pads."]),
        S("out-cap", "Microphones and light sensor into the cap", [
            "Cut two gaskets from the 1 mm foam, 28 × 6: notch the corners clear of the solder pads, and cut a hole over the microphone's opening. Stick one on each strip.",
            "Cap upside down, the ReSpeaker beside it on its leads. Light sensor onto its two pins.",
            "Left strip into the left pocket, right strip into the right one, gasket down.",
            "A clamp onto each strip: its lug round the peg, its spring finger under the edge of the light sensor.",
            "One screw in each clamp. Stop when the head touches: it stays 0.7 above the clamp.",
        ], parts=["microphone strips on their leads", "light sensor with its lead", "1 mm foam tape"], prints=["cap", "microphone clamps"], screws={"M2 × 6": 2},
          pics=[("s07_cap", {"1": "", "2": "", "V": "light sensor"}, "The cap from below")],
          checks=[("out-cap-mark", "No mark on the cap's top above the two screws", "Stop turning. Write which side."),
                  ("out-cap-rattle", "The light sensor doesn't rattle", "Put a piece of 0.5 foam on its post.")],
          warn=["Don't sink the heads: the screw would come through the cap's top."]),
        S("out-respeaker", "ReSpeaker onto the carrier", [
            "Turn it over onto its two posts, the leads behind it and up over its top edge, the USB-C socket toward the left-speaker side.",
            "Set each screw in its old thread: turn it back until it drops, then drive it. Stop when the heads touch the board.",
        ], parts=["ReSpeaker with the cap on its leads"], screws={"M2 × 6": 2}, pics=[("s09_respeaker", {"1": "", "2": ""}, "")],
          checks=[("out-resp-lead", "No lead lies between the board and a post", "Take the board off and lay the lead again.")]),
        S("out-ribbon-mark", "Mark the display ribbon", [
            "Push the wide end into the display, its bare contacts facing away from the display's board. Push the other end into the Pi's display connector nearest the Ethernet jack, contacts toward the jack.",
            "The contacts must be on the same face at both ends. If not, stop: it is the wrong ribbon.",
            "Mark the ribbon at the mouth of the display's connector, and where the stiff end stops. Take it out of both.",
        ], parts=["display ribbon"], pics=[("w_lead_12", {"A": "into the Pi", "B": "into the display"}, "Its way in the finished unit, from behind")],
          checks=[("out-rib-stiff", "The stiff end stops no more than 3.8 past the mark", "Stop. Write how far it goes."),
                  ("out-rib-port", "The Pi's connector is the one printed DISP 1", "Go on, and write it down: the display software needs one setting changed.")]),
        S("out-ribbon", "Fold the display ribbon", [
            "Crease it on the ruler at the three distances below, measured from the mouth mark. Between two rows, take the longer one.",
            "Every fold goes the same way: the free part comes over toward the middle of the unit. The 1st turns it down along the display, the 2nd back toward the door, 8 lower, the 3rd straight down.",
            "Push it into the display again and close the latch with the tweezers.",
        ], parts=["display ribbon"], pics=[("s10_ribbon", {}, "The ribbon, folded. The red and black power lead comes next"), ("w_lead_12", {"A": "into the Pi", "B": "into the display"}, "Its way in the finished unit, from behind")],
          table=dict(head=["Stiff end stops", "1st fold, 45°", "2nd fold, 45°", "3rd fold, 39°"],
                     rows=[["up to 1.5 past the mark", "15.5", "24.7", "70.5"], ["2.5", "16.5", "25.8", "72.6"], ["3.3", "17.3", "26.6", "74.2"], ["3.8", "17.8", "27.1", "75.2"]]),
          warn=["Fold once only. Your spare ribbon is the second try."]),
        S("out-power-lead", "Display power lead", [
            "Plug it onto the display's 4-pin header.",
            "Lay it along the top edge of the ReSpeaker toward the middle, then straight down, 12 to the right-speaker side of the centre.",
            "Hold it with two strips of tape.",
        ], parts=["display power lead"], pics=[("s10_leads", {}, "The red and black power lead, beside the ribbon"), ("w_lead_11", {"A": "Pi, pins 2, 4, 6", "B": "display"}, "Its way in the finished unit, from behind")]),
        S("out-main", "Main board onto the carrier", [
            "Set the board on the four posts. Microphone leads out over its top edge, ribbon out at the left-speaker side.",
            "Look under it from below: the power lead lies flat, in the wide gap in the power module's row of pins.",
            "Start all four screws by hand, then drive them until the heads touch.",
            "Tape the cap to the back of the main board.",
        ], parts=["main board with its Pi wires"], screws={"M3 × 8": 4}, pics=[("s11_main_board", {"1": "", "2": "", "3": "", "4": ""}, "")],
          checks=[("out-main-lead", "No lead is pinched under the board", "Take the board off and lay the lead again.")]),
        S("out-bme", "BME680 into the shell", [
            "Thread the lead down through the slot in the tray on the right wall. Close the slot round it with a plug of 2 mm foam.",
            "Board into the tray. Foam 21 × 16, two strips of the 2 mm tape side by side, between the board and the hood; foam 21 × 9 of the 0.5 mm tape on top.",
            "Bring the hood in through the door opening, across above its two pins, and down onto them.",
            "One screw through the hood's ear. Stop when the head touches.",
        ], parts=["BME680 with its lead", "foam tape"], prints=["shell", "BME680 hood"], screws={"M2 × 6": 1}, pics=[("s17_bme_hood", {"1": ""}, "Inside the shell's right wall")],
          checks=[("out-bme-pins", "The hood sits on both pins", "Lift it, move the foam, set it down again.")]),
        S("out-plate", "Screen plate onto the shell", [
            "Shell on its back on the cloth, the block under the top of the door opening.",
            "Hold the plate by its middle and lower it straight down onto the two pegs.",
            "Start all four screws by hand, the bottom two first. Then tighten in turn.",
        ], prints=["shell", "screen plate"], screws={"M3 × 8": 4}, pics=[("s18_screen_plate", {"1": "bottom", "2": "bottom", "3": "top", "4": "top"}, "")],
          checks=[("out-plate-start", "All four screws start by hand", "Open that hole in the plate with the 4.0 drill, by hand. Write which."),
                  ("out-plate-rock", "The plate doesn't rock, and 0.40 doesn't slide behind it at the top or the bottom", "Take it off: pare the insert or the plastic that stands above a post."),
                  ("out-plate-even", "The plate stands out the same at both sides of the shell", "Loosen the four screws, push the plate across, tighten.")]),
        S("out-shell", "Shell down over the base", [
            "Lay all loose plugs over the boxes, toward the back.",
            "Hold the shell over the base, moved toward the screen side until the bottom of its door frame rests against the backs of the boxes.",
            "Lower it straight down in that position.",
            "Down on the base plate, slide it back until it stops.",
        ], prints=["shell", "screen plate"], pics=[("s19_a_shell_down", {"A": "the frame rests on the left box here", "B": "and on the right box here"}, ""),
                                                 ("s19_b_boxes_backs", {}, "Home, seen from behind, the shell cut open")],
          checks=[("out-shell-down", "It comes down without catching", "Lift it, centre it, try again. If it still catches, write where."),
                  ("out-shell-home", "The base plate's rim shows evenly all round", "Pull the shell 1 forward, set it square, slide it back. Don't force it."),
                  ("out-shell-lead", "No lead is caught under the shell", "Lift the shell and lay the lead over the box.")]),
        S("out-tabs", "Screw the boxes to the screen plate", [
            "Through the door opening: one screw through the tab on top of each box.",
            "Key leaning 10° toward the middle. Hold the BME680 lead and the USB cable aside.",
        ], screws={"M3 × 8": 2}, pics=[("s20_box_tops", {"1": "left box", "2": "right box"}, "From behind")],
          checks=[("out-tabs-start", "Both screws start by hand", "The shell isn't home. Pull it 1 forward, slide it back, try again.")]),
        S("out-touch", "Touch board and its clips", [
            "Touch board in through the screen opening, lead first, its flat side forward, its parts toward the door. Then straight down behind the front wall, to the bottom.",
            "Right clip: down beside the board, then outward onto its edge, its screw slot high. Drive its screw.",
            "Left clip: the same, its screw slot low.",
        ], parts=["touch board with its lead"], prints=["touch clips"], screws={"M3 × 8": 2},
          pics=[("s16_b_touch", {}, "The touch board from behind"), ("s21_touch_clips", {"1": "right clip, slot high", "2": "left clip, slot low"}, "From behind, the shell cut away")],
          checks=[("out-touch-firm", "Pushed in the middle, the touch board doesn't move", "Put 0.5 foam on the clip's tongue. Write which clip.")],
          tip=["Use the key's short arm in the screw, in short strokes. The screws cut their own thread: stop when the head touches."]),
        S("out-radar", "Radar holder behind the touch board", [
            "Through the door opening, push the holder onto the back of the touch board.",
            "One screw into the block on the left box: snug, not hard.",
            "Touch lead into the clip in front of the screw, one wire at a time.",
        ], prints=["radar holder"], screws={"M3 × 8": 1}, pics=[("s22_holder", {"1": ""}, "From behind")],
          checks=[("out-rad-feet", "All three feet touch the touch board", "Loosen the screw, push the holder in, tighten. If one stands off, write which.")]),
        S("out-cap-in", "Cap into the top", [
            "Lay the display on its face in front of the unit. Take the tape off the cap and bring it on its leads, end first, through the screen opening.",
            "Stand the cap on end, its lower end 20° toward the door and above the Pi. Push it up through the middle of the top opening, turned about 12° so that the peg passes.",
            "Turn it level and lower it onto its seat. Let the light sensor's lead hang into the shell.",
            "Four screws from inside, through the door opening. Stop when the heads touch. The two at the sides take short part turns.",
        ], prints=["cap"], screws={"M3 × 8": 4}, pics=[("s23_a_cap_way_up", {}, "The way up"), ("s23_b_cap_seated", {"1": "", "2": "", "3": "", "4": ""}, "Seated")],
          checks=[("out-cap-leads", "The cap reached its seat without pulling on a lead", "Write what held it. Then put the display in first and the cap after it."),
                  ("out-cap-even", "The cap sits level with an even gap", "Loosen all four, centre it, tighten in turn.")]),
        S("out-display-leads", "USB cable and leads, ready for the display", [
            "Fold the USB cable once, 15 behind the USB-C plug's sleeve, at 39°, so that it turns straight down, its free part on the side toward the middle. Tape the fold.",
            "Bring this end out through the screen opening and plug it into the ReSpeaker.",
            "Lay the ribbon in on the left-speaker side, on edge beside the board.",
            "Lay the leads in the notches of the opening. Bottom, right-speaker side: the 3 and the 6 Pi wires and the display power lead. Bottom, left-speaker side: the 4 Pi wires. Top: the microphone leads.",
        ], parts=["display with cap leads, ribbon and Pi wires"], pics=[("ap_p3b_screen_plate", {}, "The notches in the opening, from behind: the left-speaker side is on the right")]),
        S("out-display", "Display into the shell", [
            "Push the display straight in, drawing the USB cable back through the door opening. Stop about 15 before home.",
            "Look in from behind: Pi wires and power lead hang down, microphone leads run up, the ribbon hangs beside the left box and not under the board. Then push home.",
            "Four M3 × 5 screws from behind, through the door opening, with the 2.5 key.",
        ], parts=["2.5 key"], prints=["screen plate"], screws={"M3 × 5": 4},
          pics=[("s24_display_module", {"1": "", "2": "", "3": "", "4": ""}, "The screws go in from behind")],
          checks=[("out-dis-usb", "It goes in without the USB cable catching", "Draw it out and check the fold. If it still catches, write where."),
                  ("out-dis-pinch", "No lead is pinched behind the display frame", "Draw it out and lay the lead in its notch."),
                  ("out-dis-rattle", "Tapped, the display frame doesn't rattle", "Put 0.5 foam beside the glass at each side.")],
          warn=["Hold the unit by the shell or the base, never by the display frame."]),
        S("out-coils", "Coil the microphone leads", [
            "Draw each spare loop out through the door opening, over the top of the main board.",
            "Wind it in three turns, about 19 across.",
            "Light sensor's lead in front of the peg under the cap. Hang the left coil on the peg, then the right one.",
        ], pics=[("w_lead_13", {}, "The left coil, from behind")], checks=[("out-coil-stay", "Both coils stay on the peg", "Write which one falls out.")]),
        S("out-pi-plugs", "Plugs onto the Raspberry Pi", [
            "The main board's 1 × 3 plug on pins 1, 3, 5, red at pin 1.",
            "The 2 × 5 plug on pins 7 to 16, green at pin 8.",
            "The 2 × 3 plug on pins 35 to 40, white at pin 35.",
            "The display's 1 × 3 plug on pins 2, 4, 6, red at pin 2, black at pin 6.",
        ], pics=[("w_lead_08", {"A": "pins 1, 3, 5"}, "From behind: the main board's three plugs"), ("s25_pi_housings", {}, "")], links=[GUIDE],
          checks=[("out-pi-rows", "The two 1 × 3 plugs are on the right rows", "Swap them: pins 2 and 4 carry 5 V.")],
          warn=["Every one of these plugs also fits turned round. Check the colours before you press."]),
        S("out-service", "Try the hidden plug and the hood", [
            "Through the door opening, grip the ReSpeaker's USB-C plug on its two narrow edges with the long-nose pliers. Draw it toward the left-speaker side, then push it back.",
            "Take the BME680 hood out and put it back: one screw, lift it off its pins, move it to the middle, draw it back.",
        ], checks=[("out-ser-usb", "The USB-C plug comes out and goes back", "Write what is in the way."),
                   ("out-ser-hood", "The hood comes out and goes back", "Write what is in the way.")]),
        S("out-main-plugs", "Plugs onto the main board", [
            "Charger unplugged. Match each plug's mark to the mark beside its socket.",
            "20 V first, on the middle of the three 2-way sockets.",
            "Then, seen from the back: right speaker on the 2-way socket at the left end, left speaker on the one at the right end.",
            "Then touch, radar, BME680, light sensor.",
            "Ribbon into the Pi's display connector nearest the Ethernet jack, contacts toward the jack. Close the latch with the tweezers.",
            "Pi power cable last. Lay its spare in one upright loop behind its plug, and push the cable clip on over both strands.",
        ], prints=["cable clip"], pics=[("s26_plug_order", {"1": "20 V", "2": "right speaker", "3": "left speaker", "4": "touch", "5": "radar", "6": "BME680", "7": "light sensor", "8": "Pi power"}, "The main board from behind, numbered in the order the plugs go on"),
                ("w_lead_01", {"A": "inlet board", "B": "20 V socket, the middle one"}, "The 20 V lead"),
                ("w_lead_04", {"A": "radar", "B": "radar socket"}, "The radar's lead"), ("w_lead_12", {"A": "ribbon into the Pi"}, "The ribbon"), ("w_lead_15", {}, "Pi power cable: one upright loop")], links=[GUIDE],
          warn=["20 V on a speaker socket can destroy the board.", "The BME680 and light sensor plugs also fit turned round: the marked end goes to the mark on the board."],
          checks=[("out-plug-reach", "Every plug could be reached and is fully home", "Write which one."),
                  ("out-plug-latch", "The ribbon's latch closed", "Write what is in the way."),
                  ("out-plug-cooler", "The radar's lead stands clear of the Pi's cooler", "Draw it back through its clip to shorten the free part.")],
          tip=["Left speaker: hold the plug with the long-nose pliers, top and bottom; press it home with closed tweezers."]),
        S("out-usb-roll", "Stow the USB cable", [
            "Double the spare cable and roll it up flat round the left speaker's lead, so that the lead passes through the middle. About 17 wide and 25 high.",
            "Stand the roll on edge behind the left box, inside the wall on the base plate.",
        ], pics=[("w_lead_16", {}, "The roll, from behind"), ("s27_usb_spare", {}, "The roll goes round the left speaker's lead")],
          checks=[("out-roll-slide", "The roll stands behind the wall, without a kink", "Roll it again, flatter.")]),
        S("out-power", "Try it with power", [
            "Charger in.",
            "Electronics page, Fit in the unit: Speakers, then Check again.",
            "Charger out.",
        ], links=[GUIDE], warn=["Short tests only: PLA softens in the heat of a running panel."], tip=["With a bare board in the unit, skip this step."],
          checks=[("out-pow-speakers", "Each speaker plays on its own side", "Charger out. Write which side is wrong or silent."),
                  ("out-pow-list", "All sensors and the ReSpeaker are listed", "Charger out. Write what is missing.")]),
        S("out-door", "Door and feet", [
            "Lay the unit on its face on the cloth.",
            "Door onto the shell: the magnets hold it. Even out the gap at both sides.",
            "Four screws from below, through the base plate.",
            "Four feet into the round recesses.",
        ], parts=["4 feet"], prints=["door"], screws={"M3 × 8": 4}, pics=[("s28_door_feet", {"1": "", "2": "", "3": "", "4": ""}, "From below")],
          checks=[("out-door-lead", "No lead presses against the door", "Lay the Pi power cable's loop flatter."),
                  ("out-door-gap", "The gap round the screen is even", "Write which side is wider."),
                  ("out-door-off", "With the four screws out, the door comes off with two fingertips in the hollows at the back of the base", "Write what holds it.")],
          warn=["Never pull at the grommet."], tip=["A strip of tape on the key holds the screw."]),
        S("out-sense", "Try it through the cloth", [
            "Pull the spare cloth flat over the top and over the front below the screen. Hold it with tape at the back.",
            "Charger in. Wait a minute, then log in to the Pi from your computer.",
            "Run the command below. It asks for each thing in turn: a hand over the top, five taps on each key, you at 1 m, an empty room, one sentence.",
            "Paste its last five lines in the project chat.",
            "Charger out, cloth off.",
        ], parts=["spare cloth", "tape"],
          cmd=["curl -fsSLO https://raw.githubusercontent.com/neocleous/ha-panel/main/system/bringup/cloth.py", "sudo python3 cloth.py"],
          checks=[("out-clo-keys", "Each key shows 5 of 5, with one key number", "Pull the cloth flatter and run it again. Write the counts of both runs."),
                  ("out-clo-radar", "The radar sees you at 1 m, and sees nobody in the empty room", "Write both numbers: its settings can be changed."),
                  ("out-clo-light", "The light value drops under a hand", "Write both values."),
                  ("out-clo-mic", "You understand every word of the recording", "Write what you hear. Look at the gaskets when you take the unit apart.")],
          warn=["Short tests only: PLA softens in the heat of a running panel."],
          tip=["Do this before you print in ABS: it is the only test of the keys, radar and microphones behind plastic and cloth."]),
        S("out-send", "Send the results", [
            "Tap Results, then Copy all, and paste it in the project chat.",
            "The ABS files are made after that.",
        ]),
        S("out-apart", "Take it apart for the ABS build", [
            "Go back through the steps. Charger unplugged, door off.",
            "Before you lift the shell: every plug off the main board, Pi power first, 20 V last; the four plugs and the ribbon off the Pi; USB-C out of the ReSpeaker.",
            "Then radar holder out, the two screws on top of the boxes out. Tape the touch board to the shell.",
            "Speaker drivers: take the contacts out of the housing and the putty out of the rear hole before you draw the lead back through the box.",
            "Look at the foam gaskets on the microphones.",
            "Copy the results again and paste them in the project chat.",
        ], checks=[("out-rad-day", "Before you loosen it: the radar holder's screw is still snug", "Write it down."),
                   ("out-apart-gasket", "Each gasket shows an unbroken ring round the microphone's hole", "Write which one is broken: the microphone isn't sealed.")]),
    ]),
    # ------------------------------------------------------------------------------------------------ set up
    dict(id="setup", name="Set up", steps=[
        S("set-card", "Panel software on the card", [
            "For the finished ABS panel.",
            "Unplug the old wall panel first: two panels with the same name push each other off the network.",
            "Software page: write the card with Panel Setup, with the old panel's name.",
            "Card in, door on, charger in. It takes up to 25 minutes: it restarts twice, then shows Home Assistant.",
        ], parts=["finished ABS panel", "microSD card"], links=[SOFTWARE],
          checks=[("set-card-ha", "The screen shows Home Assistant's login page", "Read what the screen says. Write it down.")]),
        S("set-login", "Home Assistant on the panel", [
            "Log in on the panel's screen with the panel's own user. Tick Keep me logged in.",
            "On your computer: the panel's device in Home Assistant shows its sensors and four buttons.",
            "Software page, Bringing up new hardware: run its three checks.",
        ], links=[SOFTWARE],
          checks=[("set-log-stay", "Restarted, the panel shows its dashboard without a login", "Log in again with the box ticked."),
                  ("set-log-checks", "All three checks pass", "Write the lines that say FAIL.")]),
        S("set-voice", "Voice", [
            "In Home Assistant, add the panel's voice device. It shows up by itself under Devices, as ESPHome.",
            "It asks for a key: run the command below on the panel, and paste what it prints.",
            "Put it in the panel's area. Set its assistant to Full local assistant or Home Assistant Link, not Preferred: that one can't hear.",
            "Say the wake word at 2 m, then ask for the time.",
        ], cmd=["sudo cat /opt/ha-panel/voice/encryption.key"],
          checks=[("set-voi-answer", "It answers", "Look in the voice device's assistant setting first."),
                  ("set-voi-music", "It still hears the wake word while it plays music", "Write how loud the music was.")]),
        S("set-keys", "Keys and labels", [
            "Software page, home-assistant folder: put in the two automations and the dashboard with the key labels, or ask for it in the project chat.",
            "Touch each key once and look at its label.",
        ], links=[SOFTWARE],
          checks=[("set-key-tick", "Each label shows a tick when its key is touched", "Write which key and which label."),
                  ("set-key-mute", "The leftmost key mutes the microphones, and its label says so", "Write what the label shows.")]),
        S("set-tune", "Tune it after a day", [
            "Temperature: compare with another thermometer in the room, and change TEMPERATURE_OFFSET by the difference.",
            "Screen brightness: note the light value in the evening with the lamps on and at noon. Put them in LUX_DARK and LUX_BRIGHT.",
            "Screen wake: walk past, then walk up. Change RADAR_WAKE_DISTANCE_CM until only walking up wakes it.",
            "All four are in the panel's settings file. Open it with the first command; the second restarts the panel.",
        ], cmd=["sudo nano /opt/ha-panel/sensor-config.py", "sudo reboot"],
          checks=[("set-tun-day", "Screen easy to read at noon and not glaring at night", "Write the light value and what is wrong.")]),
    ]),
]
