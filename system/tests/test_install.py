"""Steps of install.sh, taken out of the script and run with stub commands."""

import os
import re
import subprocess
from pathlib import Path

INSTALL = Path(__file__).resolve().parents[1] / "install.sh"


def run_function(tmp_path, name, stubs, reconcile, args=""):
    text = INSTALL.read_text()
    body = re.search(rf"^{name}\(\) \{{\n.*?^\}}", text, re.S | re.M).group(0)
    bin_ = tmp_path / "bin"
    bin_.mkdir(exist_ok=True)
    for cmd, script in stubs.items():
        f = bin_ / cmd
        f.write_text(f'#!/bin/bash\necho "{cmd} $*" >> "$T/calls"\n{script}\n')
        f.chmod(0o755)
    (tmp_path / "calls").write_text("")
    env = dict(os.environ, T=str(tmp_path), PATH=f"{bin_}:{os.environ['PATH']}")
    out = subprocess.run(
        ["bash", "-c", "set -euo pipefail; warn() { echo \"WARN $*\"; }; info() { :; }; "
         f"success() {{ :; }}; RECONCILE={int(reconcile)}; APT_PACKAGES=(one two); "
         f"VENV_DIR=$T; REPO_DIR=$T; {body}\n{name} {args}"],
        env=env, capture_output=True, text=True, timeout=20)
    return out, (tmp_path / "calls").read_text()


def test_nightly_run_survives_an_unreachable_package_server(tmp_path):
    out, calls = run_function(tmp_path, "install_packages",
                              {"apt-get": '[[ "$*" != *update* ]]'}, reconcile=True)
    assert out.returncode == 0, out.stderr
    assert "WARN" in out.stdout
    assert "install" in calls


def test_first_install_stops_without_a_package_server(tmp_path):
    out, _ = run_function(tmp_path, "install_packages",
                          {"apt-get": '[[ "$*" != *update* ]]'}, reconcile=False)
    assert out.returncode != 0


def test_packages_wait_for_another_package_program(tmp_path):
    _, calls = run_function(tmp_path, "install_packages", {"apt-get": ""}, reconcile=True)
    assert "DPkg::Lock::Timeout=" in calls.splitlines()[-1]


def test_a_failed_package_install_is_still_an_error(tmp_path):
    out, _ = run_function(tmp_path, "install_packages",
                          {"apt-get": '[[ "$*" == *update* ]]'}, reconcile=True)
    assert out.returncode != 0


def test_nightly_run_does_not_upgrade_pip(tmp_path):
    (tmp_path / "bin").mkdir()
    out, calls = run_function(tmp_path, "install_python_packages", {"pip": ""}, reconcile=True)
    assert out.returncode == 0, out.stderr
    assert "--upgrade" not in calls
    assert "requirements.txt" in calls
