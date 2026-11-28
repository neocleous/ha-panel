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
#  Run by ha-panel-amp-level.service after the sound cards are up. Without the
#  amplifier (no main board yet) it logs that and exits 0.
# ──────────────────────────────────────────────────────────────────────────────
set -euo pipefail

CEILING_DB="${1:--4.0}"

# /proc/asound/cards: " 2 [DigiAMP        ]: RPi-DigiAMP - RPi DigiAMP+"
CARD="$(sed -n 's/^ *\([0-9]\+\) \[[^]]*\]: .*DigiAMP.*/\1/p' /proc/asound/cards 2>/dev/null | head -1)"
if [[ -z "${CARD}" ]]; then
  echo "amp-level: no DigiAMP card (amplifier not fitted or overlay not loaded) — nothing to do"
  exit 0
fi

amixer -c "${CARD}" -q sset 'Digital' -- "${CEILING_DB}dB"
echo "amp-level: card ${CARD} 'Digital' set to ${CEILING_DB} dB"
# Record every control's value in the journal for the bring-up check.
amixer -c "${CARD}" sget 'Digital' | sed 's/^/amp-level: /'
