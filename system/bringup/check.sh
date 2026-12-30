#!/usr/bin/env bash
# ──────────────────────────────────────────────────────────────────────────────
#  HA Panel (v5) — bring-up check. Read-only: it changes nothing.
#
#    sudo bash /opt/ha-panel/repo/system/bringup/check.sh
#
#  One line per check, PASS / FAIL / INFO. Covers the checks after the first
#  boot in hardware/notes/pi-config.md (the nightly update runs it too), the software's own services and names,
#  and the readings the bench tests start from (5 V margin, GPIO20, USB hubs).
#  Then, separately:
#    python3 system/audio/check-graph.py      (as the panel user; plays a tone)
#    sudo /opt/ha-panel/venv/bin/python system/bringup/keys.py   (touch each key)
# ──────────────────────────────────────────────────────────────────────────────
set -uo pipefail

PANEL_USER="$(stat -c '%U' /opt/ha-panel 2>/dev/null || echo "${SUDO_USER:-}")"
PANEL_UID="$(id -u "${PANEL_USER}" 2>/dev/null || echo 1000)"
FAILS=0
pass() { echo "PASS  $*"; }
fail() { echo "FAIL  $*"; FAILS=$((FAILS + 1)); }
info() { echo "INFO  $*"; }
check() {  # $1 = description, $2... = command that must succeed
  local what="$1"; shift
  if "$@" >/dev/null 2>&1; then pass "${what}"; else fail "${what}"; fi
}
as_user() { sudo -u "${PANEL_USER}" XDG_RUNTIME_DIR="/run/user/${PANEL_UID}" "$@"; }

echo "── Boot settings and firmware"
check "EEPROM PSU_MAX_CURRENT=5000" bash -c 'rpi-eeprom-config | grep -qx "PSU_MAX_CURRENT=5000"'
check "usb_max_current_enable=1" bash -c 'vcgencmd get_config usb_max_current_enable | grep -q "=1"'
check "no console rotation in cmdline.txt" bash -c '! grep -q "fbcon=rotate:" /boot/firmware/cmdline.txt'
check "config.txt managed block present" grep -q "^# >>> ha-panel" /boot/firmware/config.txt
THR="$(vcgencmd get_throttled 2>/dev/null)"
info "throttled flags: ${THR:-unread} (0x0 = no under-voltage, no throttling since boot)"
info "5 V input: $(vcgencmd pmic_read_adc EXT5V_V 2>/dev/null | sed 's/^ *//' || echo unread)"

echo "── Buses and devices"
I2C="$(i2cdetect -y -r 1 2>/dev/null)"
for addr in 1b 48; do
  if grep -qE "(^| )${addr}( |$)" <<<"${I2C}"; then pass "I²C 0x${addr} answers"; else fail "I²C 0x${addr} missing"; fi
done
if grep -qE "(^| )UU( |$)" <<<"${I2C}"; then pass "I²C 0x4c taken by the amplifier driver (UU)"; else fail "I²C 0x4c not bound (UU)"; fi
if grep -qE "(^| )7[67]( |$)" <<<"${I2C}"; then pass "BME680 answers (0x76/0x77)"; else fail "BME680 missing"; fi
check "amplifier card (RPi DigiAMP+) present" grep -q "DigiAMP" /proc/asound/cards
check "ReSpeaker Lite on USB (2886:0019)" bash -c 'lsusb | grep -qi "2886:0019"'
check "/dev/ttyAMA0 (radar UART) present" test -e /dev/ttyAMA0
info "serial0 -> $(readlink /dev/serial0 2>/dev/null || echo none) (expected ttyAMA10, the debug header)"
info "GPIO18-21 (I²S): $(pinctrl get 18-21 2>/dev/null | tr '\n' ';')"
info "USB hubs for the watchdog: $(uhubctl 2>/dev/null | grep -o 'hub [0-9-]*' | sort -u | tr '\n' ' ')"
info "backlight: $(ls /sys/class/backlight 2>/dev/null | tr '\n' ' ')"

echo "── Services"
for svc in sensor-daemon ha-panel-voice ha-panel-usb-watchdog panel-update.timer; do
  check "${svc} active" systemctl is-active --quiet "${svc}"
done
check "ha-panel-amp-level ran" systemctl is-active --quiet ha-panel-amp-level
info "amplifier level: $(amixer -c "$(sed -n 's/^ *\([0-9]\+\) \[[^]]*\]: .*DigiAMP.*/\1/p' /proc/asound/cards | head -1)" sget Digital 2>/dev/null | grep -o '\[-\?[0-9.]*dB\]' | head -1) (want -4.00dB)"
check "radar connected (sensor daemon journal)" bash -c 'journalctl -u sensor-daemon -b --no-pager | grep -q "LD2410C: connected"'
info "radar firmware: $(journalctl -u sensor-daemon -b --no-pager | grep -o 'firmware [^ ]*' | tail -1)"

check "kiosk compositor (labwc) running" pgrep -u "${PANEL_USER}" -x labwc
check "browser (chromium) running" pgrep -u "${PANEL_USER}" -x chromium

echo "── Audio graph"
NODES="$(as_user pw-cli ls Node 2>/dev/null | grep -o 'node.name = "[^"]*"')"
for n in ha_panel_amp ha_panel_echo_ref ha_panel_mic panel_out; do
  if grep -q "\"${n}\"" <<<"${NODES}"; then pass "PipeWire node ${n}"; else fail "PipeWire node ${n} missing"; fi
done
DEF="$(as_user pactl get-default-sink 2>/dev/null)"
if [[ "${DEF}" == "panel_out" ]]; then pass "default sink is panel_out"; else fail "default sink is '${DEF}', want panel_out"; fi
info "ALSA card names seen by PipeWire: $(as_user pw-dump 2>/dev/null | grep -o '"alsa.card_name": "[^"]*"' | sort -u | tr '\n' ' ')"

echo "── Network"
check "ESPHome API listening on 6053" bash -c 'ss -ltn | grep -q ":6053 "'
check "peripheral API on 127.0.0.1 only" bash -c 'ss -ltn | grep ":6055 " | grep -q "127.0.0.1:6055" && ! ss -ltn | grep ":6055 " | grep -qv "127.0.0.1"'

echo
if [[ ${FAILS} -eq 0 ]]; then echo "All checks passed."; else echo "${FAILS} check(s) failed."; fi
exit $(( FAILS > 0 ))
