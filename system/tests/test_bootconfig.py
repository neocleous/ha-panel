import importlib.util
import os

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("bootconfig", os.path.join(HERE, "..", "bootconfig.py"))
bc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bc)

# Pi OS Trixie's stock config.txt ends inside model sections; Panel Setup's
# first boot appends "[all]" and the display overlay.
STOCK = (
    "dtparam=audio=on\n"
    "camera_auto_detect=1\n"
    "display_auto_detect=1\n"
    "dtoverlay=vc4-kms-v3d\n"
    "\n[pi5]\ndtoverlay=nospi10\n\n[cm5]\ndtoverlay=dwc2,dr_mode=host\n"
    "\n[all]\ndtoverlay=vc4-kms-dsi-waveshare-panel,8_0_inch\n"
)


def test_block_at_the_end_under_all_and_strays_removed():
    out = bc.rewrite_config(STOCK)
    assert out.endswith(bc.managed_block())
    assert out.count("vc4-kms-dsi-waveshare-panel") == 1
    block = out[out.index(bc.BEGIN):]
    assert block.splitlines()[1] == "[all]"
    for line in bc.MANAGED:
        assert out.count(line) == 1
    assert "dtoverlay=dwc2,dr_mode=host" in out  # the rest of the file is kept


def test_idempotent():
    once = bc.rewrite_config(STOCK)
    assert bc.rewrite_config(once) == once


def test_old_values_are_replaced():
    out = bc.rewrite_config("dtparam=uart0=off\nusb_max_current_enable=0\n" + STOCK)
    assert "dtparam=uart0=off" not in out
    assert "usb_max_current_enable=0" not in out
    assert out.count("dtparam=uart0=on") == 1


def test_cmdline_rotation_removed_and_one_line():
    line = "console=serial0,115200 console=tty1 root=PARTUUID=4d8fd085-02 rootwait fbcon=rotate:3\n"
    out = bc.rewrite_cmdline(line)
    assert out == "console=serial0,115200 console=tty1 root=PARTUUID=4d8fd085-02 rootwait\n"
    assert bc.rewrite_cmdline(out) == out


def test_main_reports_change(tmp_path, capsys):
    cfg = tmp_path / "config.txt"
    cmd = tmp_path / "cmdline.txt"
    cfg.write_text(STOCK)
    cmd.write_text("root=x rootwait fbcon=rotate:3\n")
    assert bc.main(["--config", str(cfg), "--cmdline", str(cmd)]) == 0
    assert capsys.readouterr().out.strip() == "changed"
    assert bc.main(["--config", str(cfg), "--cmdline", str(cmd)]) == 0
    assert capsys.readouterr().out.strip() == "unchanged"
