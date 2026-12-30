#!/usr/bin/env bash
# ──────────────────────────────────────────────────────────────────────────────
#  HA Panel (v5) — fix the amplifier at the panel's output ceiling.
#
#  The TAS5756M on the main board appears as the ALSA card "RPi DigiAMP+"
#  (driver pcm512x). Its "Digital" playback volume is set once at boot to the
#  ceiling (architect decision D22: -4.0 dBFS) and never moved again: all
#  volume is software volume before the split to the speakers and the echo
#  reference (PipeWire sinks use api.alsa.soft-mixer).
#
#  Usage: amp-level.sh [CEILING_DB]   (default -4.0)
#  Run by ha-panel-amp-level.service at boot. The card can come up after the
#  service: it is waited for. Without it this fails, so that systemctl and the
#  bring-up check show it: the amplifier powers up at 0 dB, above the ceiling.
# ──────────────────────────────────────────────────────────────────────────────
set -euo pipefail

CEILING_DB="${1:--4.0}"

CARDS="${HA_PANEL_CARDS:-/proc/asound/cards}"   # the override exists for the tests
WAIT=30                                         # seconds

# /proc/asound/cards: " 2 [DigiAMP        ]: RPi-DigiAMP - RPi DigiAMP+"
card() { sed -n 's/^ *\([0-9]\+\) \[[^]]*\]: .*DigiAMP.*/\1/p' "${CARDS}" 2>/dev/null | head -1; }

CARD="$(card)"
for ((i = 0; i < WAIT; i++)); do
  [[ -z "${CARD}" ]] || break
  sleep 1
  CARD="$(card)"
done
if [[ -z "${CARD}" ]]; then
  echo "amp-level: no DigiAMP card after ${WAIT} s (amplifier not fitted or overlay not loaded) — level NOT set" >&2
  exit 1
fi

amixer -c "${CARD}" -q sset 'Digital' -- "${CEILING_DB}dB"
echo "amp-level: card ${CARD} 'Digital' set to ${CEILING_DB} dB"
# Record every control's value in the journal for the bring-up check.
amixer -c "${CARD}" sget 'Digital' | sed 's/^/amp-level: /'
