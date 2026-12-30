"""update.sh end to end: a real git origin, stub system commands, a fake installer and check."""

import os
import subprocess
from pathlib import Path

import pytest

UPDATE = Path(__file__).resolve().parents[1] / "update.sh"

STUBS = {
    "reboot": 'touch "$T/rebooted"; exit 0',
    "systemctl": 'echo "systemctl $*" >> "$T/calls"',
    "pkill": "exit 0",
    "apt-get": 'echo "apt-get $*" >> "$T/calls"; [ ! -f "$T/apt-breaks" ]',
    "dpkg": 'echo "dpkg $*" >> "$T/calls"',
    "date": '[ "$1" = +%H ] && [ -f "$T/hour" ] && exec cat "$T/hour"; exec /usr/bin/date "$@"',
    "dpkg-query": 'cat "$T/kernel" 2>/dev/null',
    "rpi-eeprom-update": 'cat "$T/eeprom" 2>/dev/null',
    # run the rest of the command as we are (sudo -u USER -H git …)
    "sudo": 'shift 3; exec "$@"',
}
# The release under test says which checks fail, and whether its installer works.
CHECK = 'cat "$HA_PANEL_BASE/repo/fails" "$T/fails" 2>/dev/null | sed "s/^/FAIL  /"; echo "PASS  other"\n'
INSTALL = ('echo "install $(cat "$HA_PANEL_BASE/repo/version")" >> "$T/calls"\n'
           'if [ -f "$HA_PANEL_BASE/repo/install-breaks" ]; then exit 1; fi\n'
           'if [ -f "$T/hiccup" ]; then rm "$T/hiccup"; exit 1; fi\n')


def git(cwd, *args):
    return subprocess.run(["git", "-c", "user.name=t", "-c", "user.email=t@t", "-C", str(cwd), *args],
                          check=True, capture_output=True, text=True).stdout.strip()


class Panel:
    def __init__(self, tmp):
        self.t = tmp
        self.origin = tmp / "origin"
        self.base = tmp / "base"
        self.state = tmp / "state"
        (tmp / "bin").mkdir()
        (tmp / "run").mkdir()
        self.base.mkdir()
        self.state.mkdir()
        (tmp / "modules" / os.uname().release).mkdir(parents=True)
        for name, body in STUBS.items():
            f = tmp / "bin" / name
            f.write_text(f"#!/bin/bash\n{body}\n")
            f.chmod(0o755)
        (self.origin / "system" / "bringup").mkdir(parents=True)
        (self.origin / "sensor-daemon").mkdir()
        (self.origin / "sensor-daemon" / "keep").write_text("")
        (self.origin / "system" / "bringup" / "check.sh").write_text(CHECK)
        (self.origin / "system" / "install.sh").write_text(INSTALL)
        git(tmp, "init", "-q", "-b", "main", str(self.origin))
        self.first = self.release("1")
        git(tmp, "clone", "-q", str(self.origin), str(self.base / "repo"))

    def release(self, version, **files):
        (self.origin / "version").write_text(version)
        for name in ("fails", "install-breaks"):
            (self.origin / name).unlink(missing_ok=True)
        for name, text in files.items():
            (self.origin / name.replace("_", "-")).write_text(text)
        git(self.origin, "add", "-A")
        git(self.origin, "commit", "-q", "-m", version)
        return git(self.origin, "rev-parse", "HEAD")

    def run(self, *args, ok=True):
        env = dict(os.environ, T=str(self.t), PATH=f"{self.t / 'bin'}:{os.environ['PATH']}",
                   HA_PANEL_BASE=str(self.base), HA_PANEL_STATE=str(self.state),
                   HA_PANEL_RUN=str(self.t / "run"), HA_PANEL_LOG=str(self.t / "log"),
                   HA_PANEL_MODULES=str(self.t / "modules"), HA_PANEL_CHECK_WAIT="0",
                   HA_PANEL_CHECK_STEP="1", HA_PANEL_REBOOT_WAIT="0")
        out = subprocess.run(["bash", str(UPDATE), *args], env=env, capture_output=True, text=True, timeout=60)
        assert (out.returncode == 0) is ok, out.stdout + out.stderr
        return out

    def reboot(self):
        """True if the update asked for a reboot; then does what the boot does."""
        flag = self.t / "rebooted"
        if not flag.exists():
            return False
        flag.unlink()
        (self.t / "run" / "reboot-required").unlink(missing_ok=True)
        self.run("--verify")
        return True

    @property
    def head(self):
        return git(self.base / "repo", "rev-parse", "HEAD")

    @property
    def result(self):
        return (self.state / "update-result").read_text().strip()

    @property
    def calls(self):
        f = self.t / "calls"
        return f.read_text() if f.exists() else ""


@pytest.fixture
def panel(tmp_path):
    return Panel(tmp_path)


def test_good_release_is_installed_and_checked_after_a_reboot(panel):
    new = panel.release("2")
    panel.run("--panel")
    assert panel.reboot()
    assert not panel.reboot()
    assert panel.head == new
    assert panel.result == f"OK ({new[:7]}, panel)"


def test_bad_release_is_rolled_back_and_not_tried_a_third_time(panel):
    bad = panel.release("2", fails="voice active\n")
    for night in (1, 2):
        panel.run("--panel")
        assert panel.reboot()          # the check fails: back to the first release
        assert panel.head == panel.first
        assert panel.reboot()          # and is checked there
        assert panel.result.startswith(f"Rolled back to {panel.first[:7]}: voice active")
        assert ("tried again tomorrow" in panel.result) is (night == 1)
    assert panel.calls.split("\n").count("install 1") == 2

    panel.run("--panel")
    assert not panel.reboot()
    assert panel.head == panel.first
    assert panel.result == f"Staying on {panel.first[:7]}: release {bad[:7]} was rolled back"

    fixed = panel.release("3")
    panel.run("--panel")
    assert panel.reboot()
    assert panel.head == fixed
    assert panel.result.startswith("OK")


def test_failed_installer_rolls_back(panel):
    panel.release("2", install_breaks="x")
    panel.run("--panel")
    assert panel.head == panel.first
    assert panel.reboot()
    assert panel.result == (f"Rolled back to {panel.first[:7]}: the installer "
                            "(tried again tomorrow night)")


def test_a_hiccup_does_not_cost_a_good_release(panel):
    new = panel.release("2")
    (panel.t / "hiccup").write_text("")     # say, GitHub or the package server away
    panel.run("--panel")
    assert panel.reboot()
    assert panel.head == panel.first
    panel.run("--panel")
    assert panel.reboot()
    assert panel.head == new
    assert panel.result == f"OK ({new[:7]}, panel)"


def test_two_releases_with_one_failure_each_are_both_tried_twice(panel):
    panel.release("2", install_breaks="x")
    panel.run("--panel")
    panel.reboot()
    panel.release("3", install_breaks="x")
    panel.run("--panel")
    panel.reboot()
    assert "tried again tomorrow" in panel.result


@pytest.mark.parametrize("night", ["--panel", "--system"])
def test_an_interrupted_package_upgrade_is_repaired_first(panel, night):
    panel.run(night)
    calls = panel.calls.splitlines()
    repair = calls.index("dpkg --force-confdef --force-confold --configure -a")
    assert any("--fix-broken install" in c for c in calls[repair:])
    later = [i for i, c in enumerate(calls) if c.startswith("install ") or "dist-upgrade" in c]
    assert repair < min(later)


def test_the_timer_updates_only_at_night(panel):
    new = panel.release("2")
    (panel.state / "last-system-upgrade").write_text("")
    (panel.t / "hour").write_text("14")
    panel.run("--timer")
    assert panel.calls == ""
    assert not panel.reboot()
    (panel.t / "hour").write_text("02")
    panel.run("--timer")
    assert panel.calls != ""
    assert panel.head in (new, panel.first)


def test_the_update_leaves_the_backlight_to_the_screen_program():
    # Written from here, the screen went dark while screen-sleep.py still
    # thought it was lit, and touches went through to the dashboard unseen.
    text = UPDATE.read_text()
    assert "/sys/class/backlight" not in text


def test_the_timer_does_not_catch_up_in_the_daytime():
    system = UPDATE.parent
    timer = (system / "panel-update.timer").read_text()
    assert "Persistent=true" not in timer
    assert "update.sh --timer" in (system / "panel-update.service").read_text()


def test_a_check_that_failed_before_is_not_held_against_a_release(panel):
    (panel.t / "fails").write_text("BME680 missing\ndefault sink is 'a', want panel_out\n")
    new = panel.release("2")
    panel.run("--panel")
    (panel.t / "fails").write_text("BME680 missing\ndefault sink is 'b', want panel_out\n")
    assert panel.reboot()
    assert panel.head == new
    assert panel.result.startswith("OK")


def test_no_new_release_needs_no_reboot(panel):
    panel.run("--panel")
    assert not panel.reboot()
    assert panel.result == f"OK ({panel.first[:7]}, panel)"


def test_follows_the_release_branch_once_it_exists(panel):
    git(panel.origin, "branch", "release")
    panel.release("2")             # on main only
    panel.run("--panel")
    assert panel.head == panel.first
    git(panel.origin, "branch", "-f", "release", "main")
    panel.run("--panel")
    assert panel.head != panel.first


def test_unreachable_origin_is_reported(panel):
    panel.origin.rename(panel.t / "gone")
    panel.run("--panel", ok=False)
    assert panel.result == "Update failed: could not reach GitHub"


def test_system_night_leaves_the_panel_software_alone(panel):
    panel.release("2")
    panel.run("--system")
    assert not panel.reboot()
    assert panel.head == panel.first
    assert "dist-upgrade" in panel.calls
    assert panel.result == f"OK ({panel.first[:7]}, system)"


def test_system_night_only_reports_a_failed_check(panel):
    (panel.t / "eeprom").write_text("*** UPDATE AVAILABLE ***\n")
    panel.run("--system")
    (panel.t / "fails").write_text("amplifier card present\n")
    assert panel.reboot()
    assert panel.head == panel.first
    assert panel.result == "Failing after the restart: amplifier card present"


def test_failed_system_upgrade_is_tried_again(panel):
    (panel.t / "apt-breaks").write_text("")
    panel.run("--system")
    assert panel.result == "System upgrade failed: apt-get dist-upgrade"
    assert not (panel.state / "last-system-upgrade").exists()


def test_auto_picks_a_system_night_when_none_has_run(panel):
    panel.run()
    assert "dist-upgrade" in panel.calls
