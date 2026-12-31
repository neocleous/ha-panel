#!/usr/bin/env bash
# ──────────────────────────────────────────────────────────────────────────────
#  HA Panel (v5) — USB watchdog for the ReSpeaker Lite.
#
#  The ReSpeaker's USB audio has been seen to stall until its power is cycled
#  (risk review R7; a sysfs de-authorise did not recover it). The Pi 5's four
#  USB ports share one power switch, so a cycle cuts all four; on the panel
#  only the ReSpeaker is on USB. A cycle also makes its echo canceller
#  measure the speaker delay again.
#
#  Every CHECK_EVERY seconds it cycles USB power when
#    - the ReSpeaker (USB 2886:0019) has been missing for MISSING_SECS, or
#    - the voice service has restarted RESTARTS times within WINDOW_SECS
#      (LVA exits after its microphone fails twice);
#  at most once per COOLDOWN_SECS, and it gives up (logs, stops cycling)
#  after MAX_PER_HOUR cycles in an hour. Each cycle is counted in
#  /var/lib/ha-panel/usb-power-cycles, which the sensor daemon reports to HA.
#  When it gives up, /var/lib/ha-panel/voice-problem says why; the daemon shows
#  it as "Voice problem" until the ReSpeaker is there and the service is steady.
#
#  Pi 5 hubs: uhubctl's README names hubs 2 and 4 (2..5 on some OS/hardware
#  revisions); USB_HUBS overrides. Confirm at bring-up: sudo uhubctl
# ──────────────────────────────────────────────────────────────────────────────
set -uo pipefail

VENDOR=2886
PRODUCT=0019
SERVICE=ha-panel-voice.service
USB_HUBS="${USB_HUBS:-2 4}"
CHECK_EVERY="${CHECK_EVERY:-15}"
MISSING_SECS="${MISSING_SECS:-30}"
RESTARTS="${RESTARTS:-3}"
WINDOW_SECS="${WINDOW_SECS:-600}"
COOLDOWN_SECS="${COOLDOWN_SECS:-600}"
MAX_PER_HOUR="${MAX_PER_HOUR:-3}"
OFF_SECS="${OFF_SECS:-3}"
COUNT_FILE="${COUNT_FILE:-/var/lib/ha-panel/usb-power-cycles}"
PROBLEM_FILE="${PROBLEM_FILE:-/var/lib/ha-panel/voice-problem}"
USB_SYSFS="${USB_SYSFS:-/sys/bus/usb/devices}"

log() { echo "usb-watchdog: $*"; }

respeaker_present() {
  local d
  for d in "${USB_SYSFS}"/*; do
    [[ -f "${d}/idVendor" && -f "${d}/idProduct" ]] || continue
    if [[ "$(cat "${d}/idVendor")" == "${VENDOR}" && "$(cat "${d}/idProduct")" == "${PRODUCT}" ]]; then
      return 0
    fi
  done
  return 1
}

set_problem() {  # $1 = why the voice does not work, "" = it works
  [[ -f "${PROBLEM_FILE}" && "$(cat "${PROBLEM_FILE}")" == "$1" ]] && return 0
  mkdir -p "$(dirname "${PROBLEM_FILE}")"
  echo "$1" > "${PROBLEM_FILE}"
}

restarts_of_service() {
  systemctl show -p NRestarts --value "${SERVICE}" 2>/dev/null || echo 0
}

power_cycle() {
  local hub
  log "cycling USB power (hubs: ${USB_HUBS}) — $1"
  systemctl stop "${SERVICE}" || true
  for hub in ${USB_HUBS}; do uhubctl -l "${hub}" -a 0 >/dev/null 2>&1 || log "uhubctl -l ${hub} -a 0 failed"; done
  sleep "${OFF_SECS}"
  for hub in ${USB_HUBS}; do uhubctl -l "${hub}" -a 1 >/dev/null 2>&1 || log "uhubctl -l ${hub} -a 1 failed"; done
  local i
  for i in $(seq 1 20); do respeaker_present && break; sleep "${POLL_SECS:-1}"; done
  respeaker_present && log "ReSpeaker back after ${i}s" || log "ReSpeaker still missing after 20s"
  sleep "${SETTLE_SECS:-3}"   # PipeWire/WirePlumber pick the device up
  systemctl start "${SERVICE}" || true
  mkdir -p "$(dirname "${COUNT_FILE}")"
  echo $(( $(cat "${COUNT_FILE}" 2>/dev/null || echo 0) + 1 )) > "${COUNT_FILE}"
}

missing_since=""
restart_marks=()
last_restarts="$(restarts_of_service)"
last_cycle=0
cycles=()

log "watching USB ${VENDOR}:${PRODUCT} and ${SERVICE}"
while true; do
  now="$(date +%s)"

  # Voice service restarts within the window
  cur="$(restarts_of_service)"
  if [[ "${cur}" =~ ^[0-9]+$ && "${last_restarts}" =~ ^[0-9]+$ && ${cur} -gt ${last_restarts} ]]; then
    for _ in $(seq $(( cur - last_restarts ))); do restart_marks+=("${now}"); done
  fi
  last_restarts="${cur}"
  kept=(); for t in "${restart_marks[@]}"; do (( now - t <= WINDOW_SECS )) && kept+=("${t}"); done
  restart_marks=("${kept[@]}")

  # ReSpeaker presence
  if respeaker_present; then missing_since=""; else missing_since="${missing_since:-${now}}"; fi

  reason=""
  if [[ -n "${missing_since}" ]] && (( now - missing_since >= MISSING_SECS )); then
    reason="ReSpeaker missing for $(( now - missing_since ))s"
  elif (( ${#restart_marks[@]} >= RESTARTS )); then
    reason="${#restart_marks[@]} voice service restarts in $(( WINDOW_SECS / 60 )) min"
  fi

  if [[ -n "${reason}" ]] && (( now - last_cycle >= COOLDOWN_SECS )); then
    kept=(); for t in "${cycles[@]}"; do (( now - t <= 3600 )) && kept+=("${t}"); done
    cycles=("${kept[@]}")
    if (( ${#cycles[@]} >= MAX_PER_HOUR )); then
      log "not cycling (${reason}): ${MAX_PER_HOUR} cycles in the last hour already — needs a look"
      set_problem "${reason}"
      last_cycle="${now}"
    else
      power_cycle "${reason}"
      last_cycle="$(date +%s)"; cycles+=("${last_cycle}")
      missing_since=""; restart_marks=(); last_restarts="$(restarts_of_service)"
    fi
  fi
  [[ -z "${missing_since}" && ${#restart_marks[@]} -eq 0 ]] && set_problem ""
  sleep "${CHECK_EVERY}"
done
