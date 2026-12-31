#!/usr/bin/env bash
# ──────────────────────────────────────────────────────────────────────────────
#  HA Panel — Nightly update script
#  Triggered by panel-update.timer at 2:00–2:05am.
#
#  Two kinds of night, never mixed, so a fault has one possible cause:
#
#    Panel night (six nights a week)
#      1. Health check, kept as the baseline
#      2. Switch the kiosk to the update splash
#      3. git reset --hard to the release branch (as the repo owner, not root)
#      4. Sensor-config symlink, install.sh --reconcile (packages, venv,
#         services, boot settings), restart the sensor daemon
#      5. After a new release: reboot, then the health check again. A check that
#         passed before and fails now, or a failed installer, rolls the panel
#         back to the commit it came from. The release is tried once more the
#         next night (a network hiccup looks the same as a bad release), and
#         after a second failure it is skipped until a newer one appears.
#
#    System night (Sunday, or when the last one is over 8 days ago)
#      The same frame round apt dist-upgrade and rpi-eeprom. Packages cannot be
#      rolled back, so a failed check is only reported.
#
#  Every night starts by finishing a package upgrade that was interrupted, for
#  example by a power cut: until that is done, apt refuses to install anything.
#
#  A check after a reboot is run by ha-panel-verify.service.
#  The outcome goes to /var/lib/ha-panel/update-result; the sensor daemon
#  shows it in Home Assistant as "Last update" and "Update problem".
#
#    update.sh            tonight's kind, now
#    update.sh --timer    the same, but only between 01:00 and 05:00
#    update.sh --system   force a system night
#    update.sh --panel    force a panel night
#    update.sh --verify   finish a check left open by a reboot (at boot)
#
#  Release branch: panels follow `release`; `main` until that branch exists.
#
#  Splash: /run/ha-panel-updating marks an update in progress — the chromium
#  loop in labwc autostart shows system/update-splash.html while it exists.
#  Progress is written to /run/ha-panel-update-status.js, which the splash
#  polls once a second. The screen stays dark throughout (screen-sleep owns
#  the backlight); anyone touching the panel mid-update wakes it onto the
#  splash instead of what would look like a dead dashboard.
# ──────────────────────────────────────────────────────────────────────────────

set -euo pipefail

MODE="auto"
TIMER=0
case "${1:-}" in
  "")        ;;
  --timer)   TIMER=1 ;;
  --system)  MODE="system" ;;
  --panel)   MODE="panel" ;;
  --verify)  MODE="verify" ;;
  *)         echo "Usage: update.sh [--timer | --system | --panel | --verify]" >&2; exit 2 ;;
esac

# The timer can fire at the wrong hour: at boot, or when the clock is corrected.
# A panel that was off at night waits for the next one.
if [[ ${TIMER} -eq 1 ]]; then
  HOUR="$((10#$(date +%H)))"
  if [[ ${HOUR} -lt 1 || ${HOUR} -gt 4 ]]; then
    echo "Not at night: the update waits for 02:00."
    exit 0
  fi
fi

# The HA_PANEL_* overrides exist for the tests (system/tests/test_update.py).
PANEL_BASE="${HA_PANEL_BASE:-/opt/ha-panel}"
STATE_DIR="${HA_PANEL_STATE:-/var/lib/ha-panel}"
RUN_DIR="${HA_PANEL_RUN:-/run}"
MODULES_DIR="${HA_PANEL_MODULES:-/lib/modules}"
CHECK_WAIT="${HA_PANEL_CHECK_WAIT:-180}"   # seconds the panel gets to come back
CHECK_STEP="${HA_PANEL_CHECK_STEP:-15}"
SENSOR_CONFIG_CANON="${PANEL_BASE}/sensor-config.py"
REPO_DIR="${PANEL_BASE}/repo"
SENSOR_CONFIG_LINK="${REPO_DIR}/sensor-daemon/config.py"

LOG_FILE="${HA_PANEL_LOG:-/var/log/ha-panel-update.log}"
UPDATE_MARKER="${RUN_DIR}/ha-panel-updating"
STATUS_JS="${RUN_DIR}/ha-panel-update-status.js"

RESULT_FILE="${STATE_DIR}/update-result"        # one line, read by the sensor daemon
BASELINE_FILE="${STATE_DIR}/update-baseline"    # checks that failed before the update
BASELINE_CHECK="${STATE_DIR}/update-check.sh"   # the check script the baseline used
VERIFY_FILE="${STATE_DIR}/update-verify"        # present: a check is due after a reboot
SKIP_FILE="${STATE_DIR}/update-skip"            # the release that was rolled back twice
FAILED_FILE="${STATE_DIR}/update-failed"        # the release that was rolled back once
SYSTEM_STAMP="${STATE_DIR}/last-system-upgrade"
mkdir -p "${STATE_DIR}"

log()  { echo "$(date '+%Y-%m-%d %H:%M:%S') $*" | tee -a "${LOG_FILE}"; }
err()  { echo "$(date '+%Y-%m-%d %H:%M:%S') ERROR: $*" | tee -a "${LOG_FILE}" >&2; }

# Fully unattended apt: never prompt, keep existing conffiles on conflict
# (--force-confdef prefers the default action; --force-confold keeps the
#  local file when there is no default — together they suppress every
#  interactive dpkg conffile question).
APT_OPTS=(-y -qq
  -o "Dpkg::Options::=--force-confdef"
  -o "Dpkg::Options::=--force-confold"
  -o "DPkg::Lock::Timeout=300")

# ── Repo git helper ───────────────────────────────────────────────────────────
# This script runs as root, but the repo belongs to the panel user. Root git
# against a user-owned repo fails twice over: git's safe.directory protection
# refuses ("dubious ownership"), and root has no SSH key for the origin.
# Run all repo git operations as the owner of PANEL_BASE instead (-H sets
# HOME so the owner's SSH key and known_hosts are used).

repo_git() {
  local owner
  owner="$(stat -c '%U' "${PANEL_BASE}" 2>/dev/null || echo root)"
  if [[ "${owner}" != "root" ]]; then
    sudo -u "${owner}" -H git -C "${REPO_DIR}" "$@"
  else
    git -c safe.directory="${REPO_DIR}" -C "${REPO_DIR}" "$@"
  fi
}

# ── Splash helpers ────────────────────────────────────────────────────────────

splash_status() {  # $1 = percent (0–100), $2 = one-line message
  printf 'window.updateStatus={pct:%s,message:"%s",ts:%s};\n' \
    "$1" "$2" "$(date +%s)" > "${STATUS_JS}" 2>/dev/null || true
  chmod 644 "${STATUS_JS}" 2>/dev/null || true
}

splash_begin() {
  SPLASH=1
  touch "${UPDATE_MARKER}"
  chmod 644 "${UPDATE_MARKER}" 2>/dev/null || true
  splash_status 3 "Preparing…"
  # Bounce chromium — the kiosk loop relaunches it onto the splash page
  pkill -x chromium 2>/dev/null || true
}

splash_end() {
  rm -f "${UPDATE_MARKER}" "${STATUS_JS}"
  # Bounce chromium back to the dashboard
  pkill -x chromium 2>/dev/null || true
}

# Always clear the splash on any exit once it is up (success, error, or reboot
# path — /run is tmpfs so a reboot clears the files regardless).
SPLASH=0
trap '[[ ${SPLASH} -eq 0 ]] || splash_end' EXIT

# ── Config protection ─────────────────────────────────────────────────────────

protect_sensor_config() {
  # The canonical sensor config lives at /opt/ha-panel/sensor-config.py,
  # outside the repo directory. git reset --hard cannot touch it.
  # This function verifies the canonical file exists and re-links it if needed.

  if [[ ! -f "${SENSOR_CONFIG_CANON}" ]]; then
    log "WARNING: ${SENSOR_CONFIG_CANON} not found — sensor config may be lost."
    log "Run 'sudo setup.sh' to reconfigure after this update."
    return 0
  fi

  log "Canonical sensor config present: ${SENSOR_CONFIG_CANON}"
}

restore_sensor_config_link() {
  # After git reset, the symlink in the repo may have been reset to the
  # example template or removed. Re-create the symlink to the canonical file.

  if [[ ! -f "${SENSOR_CONFIG_CANON}" ]]; then
    log "No canonical sensor config to restore — skipping symlink."
    return 0
  fi

  if [[ -e "${SENSOR_CONFIG_LINK}" || -L "${SENSOR_CONFIG_LINK}" ]]; then
    # If it's already a symlink to the canonical file, leave it
    if [[ -L "${SENSOR_CONFIG_LINK}" ]]; then
      local target
      target="$(readlink "${SENSOR_CONFIG_LINK}")"
      if [[ "${target}" == "${SENSOR_CONFIG_CANON}" ]]; then
        log "Sensor config symlink is correct — no change needed."
        return 0
      fi
    fi
    rm -f "${SENSOR_CONFIG_LINK}"
  fi

  ln -s "${SENSOR_CONFIG_CANON}" "${SENSOR_CONFIG_LINK}"
  log "Restored symlink: ${SENSOR_CONFIG_LINK} → ${SENSOR_CONFIG_CANON}"
}

restore_repo_ownership() {
  # Belt and braces: git runs as the owner now, but anything else in this
  # root-context script that touched the repo gets corrected here.
  local owner
  owner="$(stat -c '%U:%G' "${PANEL_BASE}" 2>/dev/null || true)"
  if [[ -n "${owner}" && "${owner}" != "root:root" ]]; then
    chown -R "${owner}" "${REPO_DIR}"
    log "Repo ownership verified (${owner})."
  fi
}

# ── Package repair ────────────────────────────────────────────────────────────

repair_packages() {
  # Both do nothing on a healthy panel.
  dpkg --force-confdef --force-confold --configure -a >> "${LOG_FILE}" 2>&1 \
    || err "dpkg --configure -a failed"
  DEBIAN_FRONTEND=noninteractive apt-get --fix-broken install "${APT_OPTS[@]}" \
    >> "${LOG_FILE}" 2>&1 || err "apt-get --fix-broken install failed"
}

# ── Kernel change detection ───────────────────────────────────────────────────

kernel_fingerprint() {
  # Version fingerprint of every installed kernel package. Compared before
  # and after the upgrade — any change means a new kernel was installed and
  # a reboot is required to run it.
  # NOTE: dpkg-query exits non-zero when ANY pattern matches nothing (the
  # legacy raspberrypi-kernel*/rpi-kernel* names don't exist on Trixie), so
  # the || true is load-bearing under set -euo pipefail.
  { dpkg-query -W 'linux-image*' 'raspberrypi-kernel*' 'rpi-kernel*' 2>/dev/null || true; } \
    | sort | md5sum | cut -d' ' -f1
}

# ── Health check and rollback ─────────────────────────────────────────────────

result() {  # $1 = the line Home Assistant shows; "OK" first means no problem
  printf '%s\n' "${1:0:250}" > "${RESULT_FILE}"
  log "Result: $1"
}

failing_checks() {  # names of the failing checks, sorted; quoted values blanked
  { bash "${BASELINE_CHECK}" 2>/dev/null || true; } \
    | sed -n "s/^FAIL  //p" | sed "s/'[^']*'/…/g" | LC_ALL=C sort -u
}

take_baseline() {
  # The same copy of the script judges before and after, so a release that
  # changes the checks is not mistaken for a fault.
  cp "${REPO_DIR}/system/bringup/check.sh" "${BASELINE_CHECK}"
  failing_checks > "${BASELINE_FILE}"
  log "Baseline: $(wc -l < "${BASELINE_FILE}") check(s) already failing."
}

NEW_FAILS=""
healthy() {  # waits for the panel to come back; sets NEW_FAILS
  local waited=0
  while :; do
    NEW_FAILS="$(failing_checks | LC_ALL=C comm -13 "${BASELINE_FILE}" - | paste -sd ';' | sed 's/;/; /g')"
    [[ -n "${NEW_FAILS}" ]] || return 0
    [[ ${waited} -lt ${CHECK_WAIT} ]] || return 1
    sleep "${CHECK_STEP}"
    waited=$((waited + CHECK_STEP))
  done
}

REBOOT_FLAG="${RUN_DIR}/reboot-required"

apply_commit() {  # $1 = commit: put the panel on it and re-run the installer
  repo_git reset --hard "$1" >> "${LOG_FILE}" 2>&1 || return 1
  restore_repo_ownership
  restore_sensor_config_link
  local user
  user="$(stat -c '%U' "${PANEL_BASE}" 2>/dev/null || echo root)"
  log "Reconciling install (as ${user})…"
  local rc=0
  bash "${REPO_DIR}/system/install.sh" --unattended --user "${user}" --reconcile \
    >> "${LOG_FILE}" 2>&1 || { err "install.sh --reconcile failed"; rc=1; }
  systemctl restart sensor-daemon >> "${LOG_FILE}" 2>&1 || err "sensor-daemon restart failed"
  return "${rc}"
}

reboot_for_check() {  # $1 = kind, $2 = commit to go back to ("" = none), $3 = why it rolled back
  printf '%s\n%s\n%s\n' "$1" "$2" "${3:-}" > "${VERIFY_FILE}"
  splash_status 100 "Restarting…"
  log "Rebooting in 10 seconds; the check runs after it."
  sleep "${HA_PANEL_REBOOT_WAIT:-10}"
  reboot
  exit 0
}

roll_back() {  # $1 = commit to go back to, $2 = what failed
  local bad why="$2"
  bad="$(repo_git rev-parse HEAD)"
  err "New failures: $2. Rolling back to ${1:0:7}."
  if [[ -f "${FAILED_FILE}" && "$(cat "${FAILED_FILE}")" == "${bad}" ]]; then
    echo "${bad}" > "${SKIP_FILE}"
  else
    echo "${bad}" > "${FAILED_FILE}"
    why="$2 (tried again tomorrow night)"
  fi
  apply_commit "$1" || true
  reboot_for_check "rollback" "" "${why}"
}

finish_rollback() {  # $1 = what had failed
  if healthy; then
    result "Rolled back to $(repo_git rev-parse --short HEAD): $1"
  else
    result "Rolled back to $(repo_git rev-parse --short HEAD), still failing: ${NEW_FAILS}"
  fi
}

verify_pending() {
  [[ -f "${VERIFY_FILE}" ]] || return 0
  local kind prev why
  { read -r kind; read -r prev || true; read -r why || true; } < "${VERIFY_FILE}"
  rm -f "${VERIFY_FILE}"
  log "─── Check after the reboot (${kind}) ───"
  if [[ "${kind}" == "rollback" ]]; then
    finish_rollback "${why}"
  elif healthy; then
    result "OK ($(repo_git rev-parse --short HEAD), ${kind})"
  elif [[ -n "${prev}" ]]; then
    roll_back "${prev}" "${NEW_FAILS}"
  else
    result "Failing after the restart: ${NEW_FAILS}"
  fi
}

# ── The two kinds of night ────────────────────────────────────────────────────

system_night() {
  local kernel_before failed=""
  log "Running apt full-upgrade…"
  splash_status 8 "Refreshing package lists…"
  # dist-upgrade so packages needing new/removed dependencies (kernel-related
  # on Pi OS) are never held back.
  kernel_before="$(kernel_fingerprint)"
  apt-get update -qq >> "${LOG_FILE}" 2>&1 || { err "apt-get update failed"; failed="apt-get update"; }
  splash_status 15 "Upgrading system packages — this is the long part…"
  DEBIAN_FRONTEND=noninteractive apt-get dist-upgrade "${APT_OPTS[@]}" >> "${LOG_FILE}" 2>&1 \
    || { err "apt-get dist-upgrade failed"; failed="apt-get dist-upgrade"; }
  splash_status 70 "Removing obsolete packages…"
  DEBIAN_FRONTEND=noninteractive apt-get autoremove --purge "${APT_OPTS[@]}" >> "${LOG_FILE}" 2>&1 \
    || err "apt-get autoremove failed"

  splash_status 80 "Checking firmware…"
  rpi-eeprom-update -a >> "${LOG_FILE}" 2>&1 || true

  if [[ -n "${failed}" ]]; then
    result "System upgrade failed: ${failed}"
    return 0   # no stamp: tried again tomorrow night
  fi
  touch "${SYSTEM_STAMP}"

  if [[ "${kernel_before}" != "$(kernel_fingerprint)" ]] \
    || [[ ! -d "${MODULES_DIR}/$(uname -r)" ]] \
    || [[ -f "${REBOOT_FLAG}" ]] \
    || grep -qi 'update available' <<<"$(rpi-eeprom-update 2>/dev/null || true)"; then
    reboot_for_check "system" ""
  fi
  splash_status 92 "Checking the panel…"
  if healthy; then
    result "OK ($(repo_git rev-parse --short HEAD), system)"
  else
    result "Failing since the system upgrade: ${NEW_FAILS}"
  fi
}

panel_night() {
  local prev target branch="release"
  splash_status 20 "Syncing panel software…"
  protect_sensor_config
  prev="$(repo_git rev-parse HEAD)"
  repo_git fetch --quiet origin >> "${LOG_FILE}" 2>&1 \
    || { err "git fetch failed"; result "Update failed: could not reach GitHub"; exit 1; }
  if ! repo_git rev-parse --quiet --verify "origin/${branch}" >/dev/null; then
    branch="main"
  fi
  target="$(repo_git rev-parse "origin/${branch}")"
  if [[ -f "${SKIP_FILE}" && "$(cat "${SKIP_FILE}")" == "${target}" ]]; then
    result "Staying on ${prev:0:7}: release ${target:0:7} was rolled back"
    return 0
  fi
  rm -f "${SKIP_FILE}"
  log "Going from ${prev:0:7} to ${target:0:7} (${branch})."

  splash_status 40 "Applying panel settings…"
  local applied=0
  apply_commit "${target}" || applied=1
  if [[ "${prev}" != "${target}" ]]; then
    [[ ${applied} -eq 0 ]] || roll_back "${prev}" "the installer"
    # Always through a reboot: the kiosk only reads its own files at login.
    reboot_for_check "panel" "${prev}"
  fi
  if [[ -f "${REBOOT_FLAG}" ]]; then
    reboot_for_check "panel" ""
  fi

  splash_status 85 "Checking the panel…"
  if ! healthy; then
    result "Failing, no new release: ${NEW_FAILS}"
  elif [[ ${applied} -ne 0 ]]; then
    result "Installer failed, no new release; see ${LOG_FILE}"
  else
    result "OK ($(repo_git rev-parse --short HEAD), panel)"
  fi
}

system_due() {
  [[ "$(date +%u)" == "7" ]] && return 0
  [[ -z "$(find "${SYSTEM_STAMP}" -mtime -9 2>/dev/null)" ]]
}

# ── Main ──────────────────────────────────────────────────────────────────────

# One at a time: the check at boot and a timer that fires at boot can meet.
exec 9> "${STATE_DIR}/update.lock"
flock -w 3600 9 || { err "another update is still running"; exit 1; }

verify_pending
[[ "${MODE}" != "verify" ]] || exit 0

log "─── Update started ───────────────────────────────────────"
repair_packages
take_baseline
if [[ "${MODE}" == "auto" ]]; then
  if system_due; then MODE="system"; else MODE="panel"; fi
fi

# The splash only: screen-sleep.py owns the backlight and has it off by now. A
# touch wakes the screen onto the splash instead of a stale dashboard.
splash_begin

"${MODE}_night"

splash_status 100 "Finishing…"
log "─── Update complete (${MODE}) ─────────────────────────────"
