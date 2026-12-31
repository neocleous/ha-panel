#!/usr/bin/env python3
"""Build the HA panel electronics page: model -> checks -> page. Fails (exit 1) on any check.

    python3 hardware/guide/build.py            # writes hardware/guide/ha-panel-electronics.html

Revision of 2026-11-28 (D572, D573): plain names, one colour per job, Do/Note/Tip steps, wiring drawn again.
"""
from __future__ import annotations

import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "src"))
sys.path.insert(0, os.path.join(HERE, "data"))

import checks  # noqa: E402
import page as PG  # noqa: E402
import panel  # noqa: E402
import render as R  # noqa: E402
import unitview as UV  # noqa: E402
import assembly as ASM  # noqa: E402
from model import Model, wire_words  # noqa: E402
from svgboard import esc  # noqa: E402

OUT = os.path.join(HERE, "ha-panel-electronics.html")
POSITIONS = os.path.join(HERE, "data", "positions.json")


def section(title, body, note=None, sid=None):
    n = f'<p class="sect-note">{note}</p>' if note else ""
    i = f' id="{sid}"' if sid else ""
    return f'<section{i}><h2>{esc(title)}</h2>{n}{body}</section>'


def table(head, rows, cls="", stack=True):
    th = "".join(f"<th>{esc(h)}</th>" for h in head)
    return f'<div class="tw"><table class="{"stack " if stack else ""}{cls}"><thead><tr>{th}</tr></thead><tbody>' + "".join(
        "<tr>" + "".join(f'<td data-l="{esc(head[i])}">{c}</td>' for i, c in enumerate(r)) + "</tr>" for r in rows) + "</tbody></table></div>"


def build():
    m = Model()
    fails, passes = checks.run(m)
    f2, p2, _used = checks.run_colours(m)
    fails += f2
    passes += p2
    f3 = ASM.check(m)
    fails += f3
    if not f3:
        passes.append("assembly: every fitted part placed once, empty places left empty, surface-mount before through-hole")
    if fails:
        print("BUILD FAILED: the checks found problems", file=sys.stderr)
        for f in fails:
            print("  -", f, file=sys.stderr)
        sys.exit(1)
    ends = R.lead_ends(m)
    main = m.boards["main"]
    dnp = [p["ref"] for p in main["parts"] if p["dnp"]]
    hc = R.hc

    # ------------------------------------------------------------------ header and warnings
    head = """<header>
<div class="eyebrow">HA Touch Panel · electronics</div>
<h1>HA panel electronics</h1>
<p class="dek">The boards, every lead and its colours, and first power.</p>
</header>
<div class="warn">
<div><b>The 20 V plug goes on first, on the middle socket</b><p>The three 2-way sockets look the same. On a speaker socket, 20 V can destroy the board.</p></div>
<div><b>Test-fit the power module before you solder anything</b><p>Its body must sit on the rectangle printed for it, clear of the two large capacitors and the coil. If not: stop.</p></div>
<div><b>Pi pins 2 and 4 are both 5 V</b><p>The display power lead's ground goes on pin 6. Check the row before you press the housing home.</p></div>
</div>"""

    # ------------------------------------------------------------------ the unit
    label_report = []
    unit = section("The unit", UV.unit_section(m, json.load(open(POSITIONS)), label_report), "Tap a lead to see it alone.")

    # ------------------------------------------------------------------ main board viewer (kept; plain names)
    items = R.board_items(m, "main", ends)
    for l in m.leads:
        if any(a.startswith("main:") for a, _ in l["wires"]):
            toks = [f"l:{l['n']}"] + [f"p:main:{a[5:].split('.')[0]}" for a, _ in l["wires"] if a.startswith("main:")]
            items.append({"id": f"L{l['n']}", "label": panel.LEAD_NAMES[l["n"]], "tokens": sorted(set(toks)), "own": [f"l:{l['n']}"], "html": R.lead_panel(m, l)})
    SHORT = {"J1": "20 V", "J9": "Right speaker", "J8": "Left speaker", "J6": "Touch", "J5": "Radar", "J10": "BME680", "J11": "Light sensor",
             "J2": "Pi power", "J3": "Pi pads", "J4": "Pi pads, I²S", "J7": "Echo tap"}
    chips = [(g, [(f"main:{r}", f"{SHORT[r]} · {r}" if r in SHORT else r) for r in refs]) for g, refs in R.GROUPS_MAIN]
    chips.append(("Leads", [(f"L{l['n']}", panel.LEAD_SHORT[l["n"]]) for l in m.leads if any(a.startswith("main:") for a, _ in l["wires"])]))
    default = ('<div class="fh">Main board</div><div class="fsub">rev 3.3 · from the door side</div>'
               '<p class="ffit">Tap a part or a lead. Its pads light up with every pad they join.</p>'
               '<p class="fnote">Dashed: left empty. Dashed circles: screw heads.</p>')
    mainview = section("Main board", '<div class="asm-jumps">' + ASM.jump("main") + "</div>" + R.viewer(m, "main", R.main_board_svg(m, ends), chips, items, default) + ASM.card(m, "main"),
                       "To scale. Pads in their job's colour. The assembly steps follow the drawing.")

    t_items = R.board_items(m, "touch", {})
    touch_chips = [("Touch board", [(f"touch:{p['ref']}", p["ref"]) for p in m.boards["touch"]["parts"] if not p["ref"].startswith("E")])]
    touchview = R.viewer(m, "touch", R.small_board_svg(m, "touch", R.S_TOUCH, "TOUCH BOARD REV E", "back face, from the back · 90 × 44 mm", True),
                         touch_chips, t_items, '<div class="fh">Touch board</div><div class="fsub">rev E</div><p class="ffit">Every part is on the back. The four touch pads are on the front.</p>', legend=False)
    mic_items = R.board_items(m, "mic", {})
    mic_chips = [("Microphone strip", [(f"mic:{p['ref']}", p["ref"]) for p in m.boards["mic"]["parts"]])]
    micview = R.viewer(m, "mic", R.small_board_svg(m, "mic", R.S_MIC, "MICROPHONE STRIP REV 3", "back face, from the back · 28 × 6 mm · two alike", True),
                       mic_chips, mic_items, '<div class="fh">Microphone strip</div><div class="fsub">rev 3 · two alike</div><p class="ffit">Every part is on the back. The microphone goes on last.</p>', legend=False)
    smalls = section("Touch board and microphone strips", '<div class="asm-jumps">' + ASM.jump("touch") + ASM.jump("mic") + "</div>" + touchview + ASM.card(m, "touch") + micview + ASM.card(m, "mic"),
                     "To scale, from the back. Each board's assembly steps follow its drawing.")

    # ------------------------------------------------------------------ colours (Daniel's OK, 2026-11-28 13:12)
    legend_rows, _crow = PG.colour_tables(m)
    colours = section("Wire colours", table(["Job", "Colour"], legend_rows),
                      "One colour for one job. A black wire that is not ground gets a mark in its job's colour at both ends. Each lead's wires are in its step, under Make the leads.", sid="colours")


    # ------------------------------------------------------------------ leads: drawing + one step per lead
    lead_steps = []
    for l in m.leads:
        st = panel.LEAD_STEPS.get(l["n"])
        if not st:
            continue
        pre = panel.STEPS_BEFORE_LEAD.get(l["n"])
        if pre:
            lead_steps.append({"title": pre["title"], "show": str(l["n"]), "picture": pre.get("picture"), "do": pre["do"], "note": pre["note"], "tip": pre["tip"]})
        rows = []
        head_a, head_b = PG.end_group(m, [a for a, _ in l["wires"]]), PG.end_group(m, [b for _, b in l["wires"]])
        for a, b in l["wires"]:
            s = m.wire_spec(l, a, b)
            rows.append([PG.end_short(m, a, head_a), PG.end_short(m, b, head_b), PG.jt(s["job"], esc(wire_words(s)))])
        if l.get("bridge"):
            rows.append(["", "the two ground pads", "a solder bridge"])
        nm = panel.LEAD_NAMES[l["n"]]
        lead_steps.append({"title": nm[0].upper() + nm[1:], "show": str(l["n"]), "do": st["do"],
                           "table": table([head_a or "From", head_b or "To", "Wire"], rows), "note": st["note"], "tip": st["tip"]})
    stage = PG.wiring_legend() + '<div class="wiring">' + PG.wiring_svg(m) + "</div>"
    leads = section("Make the leads", PG.stepper("leads-steps", "Make the leads", lead_steps, stage=stage), sid="leads")

    # ------------------------------------------------------------------ Pi header (lookup)
    pifig = section("Pi header", '<div class="diagram">' + R.pi_header_svg(m) + "</div>",
                    "Configuration: <code>dtoverlay=rpi-digiampplus,auto_mute_amp</code> · <code>dtparam=uart0=on</code> · <code>usb_max_current_enable=1</code> · EEPROM <code>PSU_MAX_CURRENT=5000</code> · I²C on.")

    # ------------------------------------------------------------------ first power: steps with readings
    TP_NAMES = {"TP1": "20 V in, before the protection chip", "TP2": "20 V, after the protection chip",
                "TP4": "protection chip fault", "TP8": "20 V into the 5 V module", "TP9": "5 V module output",
                "TP10": "5 V after the Pi fuse", "TP11": "5 V at the Pi power socket", "TP12": "radar 5 V",
                "TP16": "3.3 V", "TP19": "amplifier fault", "F5.2": "amplifier supply, F5's right-hand pad"}

    sm = ASM.sm

    def tpf(ref, expect):
        return {"id": ref.replace(".", "_"), "label": f"{TP_NAMES[ref]} <small>({ref.replace('.', ' pad ')})</small>", "expect": expect}
    radar_cmd = "python3 -c \"import serial; print(serial.Serial('/dev/ttyAMA0', 256000, timeout=10).read(230).hex(' '))\""
    power_steps = [
        # The inlet board ships at 5 V; the protection chip stays off below 17.05 V. Proved here before the board sees it.
        {"title": "The 20 V lead alone",
         "do": ["Check the 20 V lead's plug is on nothing.",
                "Put its inlet board on the charger's port C1. Plug nothing else into this charger, now or later: it belongs to the panel.",
                "Switch the charger on.",
                "Read DC volts across the inlet board's + and − pads.", "Switch the charger off."],
         "note": "Use the 5 A cable. Pass: 19 to 21 V with the + pad positive; about 5 V: a 3 A cable, a port that gives less than 65 W, or the 5V jumper is still closed.",
         "fields": [{"id": "inlet", "label": "inlet board, + pad to − pad", "expect": "19–21 V"}]},
        {"title": "20 V only",
         "do": ["Check the charger is off; lay the main board on the bench.",
                f"Plug the 20 V lead onto the middle 2-way socket {sm('J1')}, red dot to red dot; plug nothing else.",
                f"Put the black probe on the ground test pad {sm('TP7')}.",
                "Switch the charger on."],
         "note": "Any reading out of range: charger off, stop.",
         "look": ["J1", "TP7", "TP1", "TP2", "TP8", "F5", "TP9", "TP10", "TP11", "TP12"],
         "fields": [tpf("TP1", "19–21 V"), tpf("TP2", "19–21 V"), tpf("TP8", "19–21 V"), tpf("F5.2", "19–21 V"),
                    tpf("TP9", "4.90–5.10 V"), tpf("TP10", "4.90–5.10 V"), tpf("TP11", "4.90–5.10 V"), tpf("TP12", "4.90–5.10 V")]},
        # The first card is a plain system: the panel software comes on rebuild day. Without the display's own line
        # the screen stays dark, which looks like a wiring fault (hardware/notes/pi-config.md, setting 5).
        {"title": "The card for the Pi",
         "do": ["In Raspberry Pi Imager choose Raspberry Pi 5, then Raspberry Pi OS Lite (64-bit), and your card.",
                "Set the host name <code>panel-test</code>, your user, your Wi-Fi, and SSH on. Never <code>panel-01</code>: that is the panel on the wall.",
                "Write the card, take it out and put it in again: a drive <code>bootfs</code> appears.",
                "Open <code>config.txt</code> on it; add as the last line <code>dtoverlay=vc4-kms-dsi-waveshare-panel,8_0_inch</code>.",
                "Eject the card; put it in the Pi while the Pi has no power."],
         "note": "This card is for the tests on this page. The panel software gets its own card."},
        {"title": "Pi on",
         "do": ["Switch the charger off.",
                "Plug the Pi housings: 1 × 3 on pins 1, 3, 5, red at pin 1; 2 × 5 on pins 7 to 16; 2 × 3 on pins 35 to 40.",
                "Plug the display power lead on pins 2, 4, 6, red at pin 2; then the display ribbon; then the Pi power cable.",
                "Switch the charger on."],
         "note": "Pass: <code>vcgencmd get_throttled</code> reads <code>0x0</code>, and the readings below.",
         "look": ["TP7", "TP16", "TP4", "TP19"],
         "fields": [tpf("TP16", "3.21–3.34 V"), tpf("TP4", "about 3.3 V"), tpf("TP19", "about 3.3 V")]},
        {"title": "5 V under load",
         "do": ["Install the test tools once: <code>sudo apt install stress-ng i2c-tools python3-serial</code>.",
                "Check the display is lit; run <code>stress-ng --cpu 4 --timeout 120 &amp;</code>.",
                f"Read <code>vcgencmd pmic_read_adc EXT5V_V</code> and the 5 V at the Pi power socket {sm('TP11')} while it runs."],
         "note": "Pass: both 4.87 V or more; lower: stop, the 5 V needs trimming before use.",
         "look": ["TP7", "TP11"], "fields": [tpf("TP11", "4.87 V or more")]},
        {"title": "Configure and plug the sensors",
         "do": ["Add to <code>/boot/firmware/config.txt</code>: <code>dtoverlay=rpi-digiampplus,auto_mute_amp</code>, <code>dtparam=uart0=on</code>, <code>usb_max_current_enable=1</code>.",
                "Run <code>sudo raspi-config nonint do_i2c 0</code>.",
                "Run <code>sudo rpi-eeprom-config --edit</code>; set <code>PSU_MAX_CURRENT=5000</code>.",
                "Shut the Pi down; switch the charger off.",
                "Plug the BME680, light-sensor, touch and radar leads, mark to mark.", "Switch the charger on."],
         "note": "Pass: the Pi boots first time; no boot, or a restart: stop.",
         "look": ["J10", "J11", "J6", "J5", "TP7", "TP9"], "fields": [tpf("TP9", "4.90–5.10 V")]},
        {"title": "The sensors' bus",
         "do": ["Run <code>sudo i2cdetect -y 1</code>."],
         "note": "Pass: <code>1b</code> touch, <code>48</code> light sensor, <code>UU</code> at <code>4c</code> amplifier, <code>76</code> or <code>77</code> BME680."},
        # stty rejects 256000 before glibc 2.42 (Pi OS has 2.36 or 2.41); pyserial sets it.
        {"title": "The radar",
         "do": ["Run <code>stress-ng --cpu 4 --timeout 120 &amp;</code>.",
                f"Run <code>{esc(radar_cmd)}</code> while it runs."],
         "note": "Pass: <code>f4 f3 f2 f1</code> … <code>f8 f7 f6 f5</code> repeats, nothing between an <code>f5</code> and the next <code>f4</code>."},
        {"title": "ReSpeaker on USB",
         "do": ["Plug the ReSpeaker's USB cable into the Pi.", "Run <code>arecord -l</code>."], "note": "Pass: the ReSpeaker is listed."},
    ]
    # Each step lights the pads it reads; the rest of the board stays faint behind them.
    for st in power_steps:
        st["data"] = {"cur": "", "done": "", "look": " ".join(st.pop("look", []))}
    pstage = f'<div class="asm-stage">{ASM.board_svg(m, "main")}</div>'
    firstpower = section("First power", PG.stepper("power-steps", "First power", power_steps, stage=pstage), sid="power")

    # ------------------------------------------------------------------ fit in the unit (after first power)
    order = " → ".join(f'{panel.SOCKET_NAMES[r]} <small>({r})</small>' for r in panel.PLUG_ORDER)
    fit_steps = [
        {"title": "Speaker leads through the boxes", "show": "2",
         "do": ["Thread each speaker lead's contacts from inside its box out through the hole in its rear wall.",
                "Hot-melt round the lead in the hole, from outside.",
                "Push the contacts into a 2-way XH housing: + (the red-marked wire) in the place over the speaker socket's square pad.",
                "Ignore the + printed above the left speaker socket: it sits over pin 2.",
                "Tug each wire: it stays.", "Read ohms across each housing's two contacts.",
                "Keep the left lead clear of the ReSpeaker USB cable while the left box slides back."],
         "note": "Pass: a few ohms and a click from the cone; open: re-seat."},
        {"title": "Radar lead on its holder", "show": "4",
         "do": ["Fix the radar lead with a cable tie through the slot in the holder's top plate, 10 mm behind the radar.", "Run it over the Pi to the board."]},
        {"title": "BME680 lead in its tray", "show": "6",
         "do": ["Thread the lead through the tray's slot.", "Wrap a plug of 2 mm foam round it in the slot."]},
        {"title": "Plug the leads", "show": "all",
         "do": ["Switch the charger off.",
                "Check the Pi end is plugged as in First power, step 4, and the ReSpeaker USB cable is in the Pi's lower blue USB port.",
                f"Plug onto the main board in this order: {order}.", "Match each plug's mark to the mark beside its socket."],
         "note": "The 20 V plug goes first, on the middle 2-way socket; the Pi power cable goes last.",
         "tip": "Speaker plugs: long-nose pliers on top and bottom; press home with closed tweezers."},
        {"title": "Coil the microphone leads", "show": "13",
         "do": ["Coil each microphone lead's spare in three turns, about 19 mm across, once the display module is home.",
                "Bind each coil with tape; lay it behind the screen plate."]},
        {"title": "Speakers", "show": "2",
         "do": ["Switch the charger on; wait for the Pi to boot.",
                "Run <code>aplay -l</code>; N is the number of the card named DigiAMP.",
                "Run <code>amixer -c N sset Digital -- -4.0dB</code>. Go on only when it answers <code>[-4.00dB]</code>.",
                "Run <code>speaker-test -D plughw:N,0 -c 2 -t wav -l 1</code>."],
         "note": "Pass: “Front Left” from the left speaker, “Front Right” from the right, as you face the screen.",
         "tip": "Set the level again after every restart: the amplifier starts at 0 dB, 25 W for a 10 W speaker. The panel software does it by itself."},
        {"title": "Check again",
         "do": ["Run <code>sudo i2cdetect -y 1</code> and <code>arecord -l</code>."],
         "note": "Pass: the same four addresses, and the ReSpeaker listed."},
    ]
    fstage = PG.wiring_legend() + '<div class="wiring">' + PG.wiring_svg(m) + "</div>"
    fitunit = section("Fit in the unit", PG.stepper("fit-steps", "Fit in the unit", fit_steps, stage=fstage), sid="fit")

    # ------------------------------------------------------------------ parts (lookup)
    def parts_rows(bkey):
        rows = []
        for p in m.boards[bkey]["parts"]:
            r = m.bom.get((bkey, p["ref"]))
            if p["ref"].startswith(("TP", "H", "E", "HS")) or p["ref"] in ("J3", "J4", "J7") or (bkey != "main" and p["ref"] == "J1"):
                continue
            pn = (r or {}).get("Maker's part number", "")
            rows.append([hc(p["ref"]), esc(p["value"]), esc((r or {}).get("Maker", "") + " " + pn), esc((r or {}).get("DigiKey number", "")),
                         "leave empty" if p["dnp"] else ("iron" if p["type"] == "through_hole" else "hotplate")])
        return rows
    head_p = ["On the board", "Value", "Part", "DigiKey", "Fit"]
    plist = section("Parts", "<h3>Main board</h3>" + table(head_p, parts_rows("main"), "mono") + "<h3>Touch board</h3>" + table(head_p, parts_rows("touch"), "mono")
                    + "<h3>Microphone strip, each</h3>" + table(head_p, parts_rows("mic"), "mono"), "LK1 is 1.0 mm tinned copper wire.")

    # ------------------------------------------------------------------ not in the records (D575)
    open_plain = [
        ("ReSpeaker microphone pads", "How each emptied footprint is turned on the board, and which has left/right at ground.",
         "The step “Clear the ReSpeaker's microphone pads” finds both with the meter. The pad order is the maker's "
         "(MEMSensing MSM261D3526H1CPM datasheet v1.2, land pattern)."),
        ("Light sensor board", "Which board, and its pad order.", "Solder by its printed labels."),
        ("BME680 board pad order", "Not recorded.", "Solder by its printed labels. SDO and CS stay free."),
        ("Display power lead", "Which wires carry 5 V and ground; their colours; the lead's length.",
         "Plug it on the display. Beep from a display screw to each contact: that one is ground. Pi on: the one reading 5 V is 5 V."),
        ("Speaker + tab", "The driver's polarity mark.", "Read the + mark. None: touch a 1.5 V cell to the tabs; the tab on + when the cone moves out is +."),
        ("Microphone strip jig", "Not drawn.", "A pocket the strip's size (28 × 6, its depth plus the tape), or spare strips laid round it."),
    ]
    openp = section("Not in the records", table(["What", "Missing", "How to find it"], [[f"<b>{esc(a)}</b>", esc(b), esc(c)] for a, b, c in open_plain]))

    body = "\n".join([head, unit, mainview, smalls, colours, leads, pifig, firstpower, fitunit, plist, openp])
    page = f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>HA panel electronics</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700&family=IBM+Plex+Sans+Condensed:wght@600;700&family=IBM+Plex+Sans:wght@400;600&display=swap" rel="stylesheet">
<style>{R.css()}{PG.css()}{UV.UNIT_CSS}{ASM.ASM_CSS}</style></head><body><div class="wrap">
{body}
</div><script>{R.JS}{PG.STEP_JS}{UV.UNIT_JS}{ASM.ASM_JS}</script></body></html>"""
    open(OUT, "w", encoding="utf8").write(page)
    print(f"wrote {OUT} ({len(page) // 1024} KiB); checks passed: {len(passes)}")
    for p in passes:
        print("  +", p)
    for r in label_report:
        print("  label:", r)


if __name__ == "__main__":
    build()
