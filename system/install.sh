#!/usr/bin/env bash
# ──────────────────────────────────────────────────────────────────────────────
#  HA Panel — System install script  (V2)
#
#  Run on a freshly flashed Pi OS Lite 64-bit (Trixie) after SSH login:
#
#    curl -fsSL https://raw.githubusercontent.com/neocleous/ha-panel/main/system/install.sh \
#      -o /tmp/install.sh && sudo bash /tmp/install.sh
#
#  (Must be saved to a file first — piping to sudo bash breaks read prompts.)
#
#  Unattended (used by Panel Setup's first boot, part 2 — no prompts, no reboot):
#
#    sudo bash install.sh --unattended --user <panel-user>
#
#  Reconcile (run by the nightly update.sh after it has reset the repo): the
#  same steps, minus the repo clone/reset, so packages, services and boot
#  settings added to the repo reach a running panel. A boot setting that
#  changed marks /run/reboot-required, which update.sh acts on.
#
#    sudo bash install.sh --unattended --user <panel-user> --reconcile
#
#  What this script does:
#    1. Verify platform and root
#    2. Confirm or change hostname / panel ID
#    3. Install apt packages
#    4. Configure: I2C, TTY1 autologin (boot settings follow the repo step)
#    5. Add user to required groups
#    6. Clone or update repo → /opt/ha-panel/repo
#    6a. Boot settings (system/bootconfig.py): display overlay, amplifier
#        overlay, UART0, USB current, Bluetooth off, landscape console;
#        EEPROM PSU_MAX_CURRENT=5000 (hardware/notes/pi-config.md)
#    7. Create Python venv (--system-site-packages for lgpio)
#    8. Install systemd services
#    9. Create ~/.bash_profile kiosk hook
#   10. Backlight udev rule + pre-created log files
#   11. Configure nftables firewall
#   12. Configure unattended-upgrades
#   13. Offer reboot
#
#  V2 changes from V1:
#    - Removed config prompts (HA URL, MQTT) — handled by provisioning UI
#    - Added nmcli (network-manager) and wlr-randr to apt packages
#    - Venv uses --system-site-packages (required for lgpio)
#    - Creates sensor-config.py symlink if canonical config already exists
#    - Firewall subnet auto-detected from default gateway (not hardcoded)
#    - Package is 'chromium' on Trixie (not 'chromium-browser')
#    - python3-evdev for screen-sleep.py (idle sleep + wake-touch swallowing)
#    - udev rule: video group write access to backlight brightness node
#    - Pre-creates /var/log/ha-panel-*.log owned by the panel user
#    - fbcon=rotate:3 in cmdline.txt (portrait console; removed again for v5)
# ──────────────────────────────────────────────────────────────────────────────

set -euo pipefail

# ── Arguments ─────────────────────────────────────────────────────────────────

UNATTENDED=0
RECONCILE=0
ARG_USER=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --unattended) UNATTENDED=1 ;;
    --user)       ARG_USER="${2:-}"; shift ;;
    --reconcile)  RECONCILE=1 ;;
    -h|--help)    echo "Usage: sudo bash install.sh [--unattended --user USER [--reconcile]]"; exit 0 ;;
    *)            echo "Unknown option: $1" >&2; exit 2 ;;
  esac
  shift
done
if [[ ${UNATTENDED} -eq 1 && -z "${ARG_USER}" ]]; then
  echo "--unattended needs --user USER (there is no login session to take it from)" >&2
  exit 2
fi

REPO_URL="https://github.com/neocleous/ha-panel.git"
PANEL_BASE="/opt/ha-panel"
REPO_DIR="${PANEL_BASE}/repo"
VENV_DIR="${PANEL_BASE}/venv"
SENSOR_CONFIG_CANON="${PANEL_BASE}/sensor-config.py"
SENSOR_CONFIG_LINK="${REPO_DIR}/sensor-daemon/config.py"

LOG_FILE="/var/log/ha-panel-install.log"
exec > >(tee -a "${LOG_FILE}") 2>&1

# ── Colours ───────────────────────────────────────────────────────────────────

BOLD="\033[1m"
DIM="\033[2m"
CYAN="\033[36m"
GREEN="\033[32m"
YELLOW="\033[33m"
RED="\033[31m"
RESET="\033[0m"

info()    { echo -e "  ${CYAN}→${RESET}  $*"; }
success() { echo -e "  ${GREEN}✓${RESET}  $*"; }
warn()    { echo -e "  ${YELLOW}!${RESET}  $*"; }
err()     { echo -e "  ${RED}✗${RESET}  $*" >&2; }
heading() { echo; echo -e "${BOLD}  $*${RESET}"; echo -e "  ${DIM}$(printf '─%.0s' $(seq 1 50))${RESET}"; }
step()    { echo; echo -e "${BOLD}  [$((STEP_N++))]${RESET}  $*"; }
STEP_N=1

# ── Preflight ─────────────────────────────────────────────────────────────────

if [[ $EUID -ne 0 ]]; then
  err "Run this script with sudo."
  exit 1
fi

if [[ "$(uname -m)" != "aarch64" ]]; then
  err "This script requires a 64-bit ARM system (aarch64). Got: $(uname -m)"
  exit 1
fi

# Panel user: --user, else the calling user (works correctly inside sudo)
if [[ -n "${ARG_USER}" ]]; then
  PANEL_USER="${ARG_USER}"
else
  PANEL_USER="$(logname 2>/dev/null || echo "${SUDO_USER:-pi}")"
fi

if [[ -z "${PANEL_USER}" ]] || ! getent passwd "${PANEL_USER}" > /dev/null; then
  err "Could not detect the panel user (got '${PANEL_USER}'). Run with sudo from your user account, or pass --user."
  exit 1
fi
PANEL_HOME="$(getent passwd "${PANEL_USER}" | cut -d: -f6)"

# raspi-config takes the user it configures (autologin) from SUDO_USER; under
# systemd (unattended) there is no sudo to set it.
export SUDO_USER="${PANEL_USER}"

# ── Banner ────────────────────────────────────────────────────────────────────

if [[ ${UNATTENDED} -eq 0 ]]; then
  clear
fi
echo
echo -e "${BOLD}  HA Panel — Install (V2)${RESET}"
echo -e "  ${DIM}Installing as user: ${PANEL_USER}  |  Home: ${PANEL_HOME}${RESET}"
echo

# ── Step 1: Hostname / Panel ID ───────────────────────────────────────────────

step "Panel hostname"
CURRENT_HOSTNAME="$(hostname)"
echo
echo -e "  Current hostname: ${BOLD}${CURRENT_HOSTNAME}${RESET}"
if [[ ${UNATTENDED} -eq 1 ]]; then
  NEW_HOSTNAME="${CURRENT_HOSTNAME}"   # set by the first boot, part 1
else
  read -r -p "  Change it? Enter new hostname or press Enter to keep [${CURRENT_HOSTNAME}]: " NEW_HOSTNAME
  NEW_HOSTNAME="${NEW_HOSTNAME:-${CURRENT_HOSTNAME}}"
fi

if [[ "${NEW_HOSTNAME}" != "${CURRENT_HOSTNAME}" ]]; then
  if ! [[ "${NEW_HOSTNAME}" =~ ^[a-z0-9-]+$ ]]; then
    err "Hostname must be lowercase letters, numbers and hyphens only."
    exit 1
  fi
  hostnamectl set-hostname "${NEW_HOSTNAME}"
  # Update /etc/hosts
  sed -i "s/127\.0\.1\.1\s.*/127.0.1.1\t${NEW_HOSTNAME}/" /etc/hosts
  success "Hostname set to ${NEW_HOSTNAME}"
else
  info "Keeping hostname: ${CURRENT_HOSTNAME}"
fi

# ── Step 2: apt packages ──────────────────────────────────────────────────────

step "Installing packages"

APT_PACKAGES=(
  # Display / Wayland stack
  labwc
  squeekboard
  wlr-randr               # display rotation for portrait mounting
  chromium                 # NOTE: 'chromium' on Trixie, not 'chromium-browser'
  xdg-utils

  # Network
  network-manager          # provides nmcli for Wi-Fi provisioning
  curl
  wget

  # I2C / GPIO / input
  python3-smbus2
  i2c-tools
  python3-lgpio            # lgpio — only available as system package, not via pip
  python3-evdev            # screen-sleep.py — touch idle detection + evdev grab

  # Audio (v5): PipeWire graph to the amplifier and the ReSpeaker's echo reference
  pipewire
  pipewire-pulse           # Chromium and linux-voice-assistant play through it
  pipewire-alsa
  wireplumber
  alsa-utils               # amixer: the amplifier's fixed level

  # Voice (v5): linux-voice-assistant's build and run dependencies (its
  # bare-metal install guide), and uhubctl for the USB watchdog
  build-essential
  python3-dev
  libmpv-dev
  libasound2-plugins
  pulseaudio-utils         # pactl: LVA's start script waits for the sound server
  avahi-utils
  uhubctl

  # Python
  python3
  python3-pip
  python3-venv
  python3-full

  # System
  git
  unattended-upgrades
  apt-listchanges
  nftables

  # rpi tools
  raspi-config
  rpi-eeprom
)

# Reconcile installs what is missing and upgrades nothing: upgrades belong to
# update.sh's weekly system night. It also gets by with the package lists it
# has: an unreachable package server must not look like a bad release.
install_packages() {
  local flags=(-y -q -o "DPkg::Lock::Timeout=300")
  if [[ ${RECONCILE} -eq 1 ]]; then
    flags+=(--no-upgrade)
    apt-get update -qq || warn "Package lists not refreshed — using the ones on the panel"
  else
    apt-get update -qq
  fi
  DEBIAN_FRONTEND=noninteractive apt-get install "${flags[@]}" "${APT_PACKAGES[@]}"
  success "Packages installed"
}
install_packages

# ── Step 3: Boot configuration ────────────────────────────────────────────────

step "Configuring boot"

CONFIG_TXT="/boot/firmware/config.txt"
CMDLINE_TXT="/boot/firmware/cmdline.txt"

# I2C bus 1
raspi-config nonint do_i2c 0
info "I2C enabled"

# The panel's config.txt and cmdline.txt lines (display, amplifier, UART0,
# USB current, Bluetooth off, landscape console) are written after the repo
# step, by system/bootconfig.py, in one managed block.

# TTY1 autologin (required for Wayland kiosk — do NOT use systemd user services)
raspi-config nonint do_boot_behaviour B2
success "TTY1 autologin configured"

# ── Step 4: User groups ───────────────────────────────────────────────────────

step "Adding ${PANEL_USER} to required groups"

for GROUP in video input render spi i2c gpio audio; do
  if getent group "${GROUP}" > /dev/null 2>&1; then
    usermod -aG "${GROUP}" "${PANEL_USER}"
    info "Added to group: ${GROUP}"
  else
    warn "Group ${GROUP} does not exist — skipping"
  fi
done

success "Group membership updated"

# ── Step 5: Clone or update repo ──────────────────────────────────────────────

step "Setting up repository"

mkdir -p "${PANEL_BASE}"

# Panels follow `release`; `main` until that branch exists (as update.sh)
checkout_release() {
  local branch="release" g=(git -c safe.directory="${REPO_DIR}" -C "${REPO_DIR}")
  "${g[@]}" rev-parse --quiet --verify "origin/${branch}" >/dev/null || branch="main"
  "${g[@]}" reset --hard "origin/${branch}"
}

if [[ ${RECONCILE} -eq 1 ]]; then
  info "Reconcile: the repo is left as update.sh reset it"
elif [[ -d "${REPO_DIR}/.git" ]]; then
  info "Repo already cloned — pulling latest…"
  # safe.directory: after a first run the repo belongs to ${PANEL_USER}, and
  # root's git refuses a repo it does not own (the same trap update.sh hit)
  git -c safe.directory="${REPO_DIR}" -C "${REPO_DIR}" fetch --quiet origin
  checkout_release
  success "Repo updated"
else
  info "Cloning repo…"
  git clone --quiet "${REPO_URL}" "${REPO_DIR}"
  checkout_release
  success "Repo cloned to ${REPO_DIR}"
fi

# Fix ownership
chown -R "${PANEL_USER}:${PANEL_USER}" "${PANEL_BASE}"

# ── Step 5a: Boot settings and EEPROM ─────────────────────────────────────────

step "Boot settings"

BOOT_CHANGED=0
CONFIG_TXT="/boot/firmware/config.txt"
CMDLINE_TXT="/boot/firmware/cmdline.txt"
if RESULT="$(python3 "${REPO_DIR}/system/bootconfig.py" --config "${CONFIG_TXT}" --cmdline "${CMDLINE_TXT}")"; then
  if [[ "${RESULT}" == "changed" ]]; then
    BOOT_CHANGED=1
    success "config.txt / cmdline.txt updated (takes effect at the next boot)"
  else
    info "config.txt / cmdline.txt already as wanted"
  fi
else
  err "bootconfig.py failed — config.txt / cmdline.txt left as they were"
fi

# The Pi 5 takes 5 V from the main board without USB PD: tell the firmware it
# is a 5 A supply (EEPROM, once per Pi; applied at the next reboot).
if grep -qa "Raspberry Pi 5" /proc/device-tree/model 2>/dev/null; then
  if grep -qx "PSU_MAX_CURRENT=5000" <<<"$(rpi-eeprom-config 2>/dev/null || true)"; then
    info "EEPROM: PSU_MAX_CURRENT=5000 already set"
  else
    EEPROM_TMP="$(mktemp)"
    if rpi-eeprom-config > "${EEPROM_TMP}" 2>/dev/null; then
      sed -i '/^PSU_MAX_CURRENT=/d' "${EEPROM_TMP}"
      echo "PSU_MAX_CURRENT=5000" >> "${EEPROM_TMP}"
      if rpi-eeprom-config --apply "${EEPROM_TMP}"; then
        BOOT_CHANGED=1
        success "EEPROM: PSU_MAX_CURRENT=5000 (written at the next reboot)"
      else
        err "EEPROM: rpi-eeprom-config --apply failed"
      fi
    else
      err "EEPROM: could not read the current configuration"
    fi
    rm -f "${EEPROM_TMP}"
  fi
else
  warn "Not a Raspberry Pi 5 — EEPROM left alone"
fi

# ── Step 6: Python venv ───────────────────────────────────────────────────────

step "Creating Python venv"

# --system-site-packages is required so lgpio (system package only) is accessible
if [[ ! -d "${VENV_DIR}" ]]; then
  python3 -m venv --system-site-packages "${VENV_DIR}"
  success "Venv created (with --system-site-packages)"
else
  info "Venv already exists"
fi

# The nightly run leaves pip itself alone: that needs the network every time,
# while requirements that are already met need none.
install_python_packages() {
  if [[ ${RECONCILE} -eq 0 ]]; then
    "${VENV_DIR}/bin/pip" install --upgrade --quiet pip
  fi
  "${VENV_DIR}/bin/pip" install --quiet -r "${REPO_DIR}/sensor-daemon/requirements.txt"
  success "Python dependencies installed"
}
install_python_packages

# ── Step 7: Sensor config symlink (if canonical config already exists) ────────

step "Sensor config"

if [[ -f "${SENSOR_CONFIG_CANON}" ]]; then
  if [[ -e "${SENSOR_CONFIG_LINK}" || -L "${SENSOR_CONFIG_LINK}" ]]; then
    rm -f "${SENSOR_CONFIG_LINK}"
  fi
  ln -s "${SENSOR_CONFIG_CANON}" "${SENSOR_CONFIG_LINK}"
  success "Symlinked sensor config (from prior configuration)"
else
  info "No sensor config yet — will be created by provisioning UI at first boot"
fi

# ── Step 8: systemd services ──────────────────────────────────────────────────

step "Installing systemd services"

SERVICES_SRC="${REPO_DIR}/system"

cp "${SERVICES_SRC}/sensor-daemon.service"  /etc/systemd/system/
cp "${SERVICES_SRC}/panel-update.service"   /etc/systemd/system/
cp "${SERVICES_SRC}/panel-update.timer"     /etc/systemd/system/
cp "${SERVICES_SRC}/ha-panel-verify.service" /etc/systemd/system/

systemctl daemon-reload
systemctl enable sensor-daemon
systemctl enable panel-update.timer
systemctl enable ha-panel-verify.service
systemctl restart panel-update.timer   # restart: takes over a changed schedule

success "Services installed and enabled"

# ── Step 8a: Audio graph (v5) ──────────────────────────────────────────────────

step "Audio graph"

# PipeWire runs in the panel user's session; linger keeps it (and the voice
# service that uses it) up independently of the TTY1 login.
loginctl enable-linger "${PANEL_USER}" 2>/dev/null || warn "loginctl enable-linger failed"

AUDIO_SRC="${REPO_DIR}/system/audio"
install_conf() {  # $1 = source file, $2 = target directory; sets BOOT_CHANGED on change
  local dst
  dst="${2}/$(basename "${1}")"
  mkdir -p "${2}"
  if ! cmp -s "${1}" "${dst}" 2>/dev/null; then
    install -m 644 "${1}" "${dst}"
    BOOT_CHANGED=1
    info "Installed ${dst}"
  fi
}
for CONF in "${AUDIO_SRC}"/pipewire/*.conf; do
  install_conf "${CONF}" /etc/pipewire/pipewire.conf.d
done
for CONF in "${AUDIO_SRC}"/wireplumber/*.conf; do
  install_conf "${CONF}" /etc/wireplumber/wireplumber.conf.d
done
cp "${AUDIO_SRC}/ha-panel-amp-level.service" /etc/systemd/system/
systemctl daemon-reload
systemctl enable ha-panel-amp-level.service
success "Audio graph configured (takes effect at the next boot)"

# ── Step 8b: Voice satellite and USB watchdog (v5) ────────────────────────────

step "Voice satellite"

# linux-voice-assistant at the commit pinned in system/voice/lva.pin; a no-op
# when that commit is already built. A failure leaves the rest of the panel
# working, and the next nightly reconcile tries again.
if bash "${REPO_DIR}/system/voice/install-voice.sh" "${PANEL_USER}"; then
  success "Voice satellite ready"
else
  err "Voice satellite install failed — see the log; retried at the next update"
fi

cp "${REPO_DIR}/system/voice/ha-panel-usb-watchdog.service" /etc/systemd/system/
systemctl daemon-reload
systemctl enable ha-panel-usb-watchdog.service
systemctl restart ha-panel-usb-watchdog.service || true
success "USB watchdog enabled"

# ── Step 9: ~/.bash_profile kiosk hook ───────────────────────────────────────

step "Setting up kiosk autostart"

BASH_PROFILE="${PANEL_HOME}/.bash_profile"

# NOTE: invoked via 'bash <path>' deliberately — git checkouts do not
# guarantee the execute bit, and a bare exec on a non-executable file
# kills the login shell and rate-limits getty (blinking-cursor boot).
KIOSK_BLOCK="
# ── HA Panel kiosk startup ─────────────────────────────────────────────────
if [[ -z \"\${WAYLAND_DISPLAY:-}\" && \"\$(tty)\" == '/dev/tty1' ]]; then
  exec bash ${REPO_DIR}/system/startup.sh
fi
# ──────────────────────────────────────────────────────────────────────────
"

if grep -q "ha-panel" "${BASH_PROFILE}" 2>/dev/null; then
  info "Kiosk hook already present in ~/.bash_profile"
else
  echo "${KIOSK_BLOCK}" >> "${BASH_PROFILE}"
  chown "${PANEL_USER}:${PANEL_USER}" "${BASH_PROFILE}"
  success "Kiosk hook added to ~/.bash_profile"
fi

# ── Step 10: Backlight udev rule + log files ─────────────────────────────────

step "Backlight permissions and log files"

# screen-sleep.py (run as ${PANEL_USER}) writes the brightness node directly.
# Grant the video group write access, persistently, on every boot.
cat > /etc/udev/rules.d/90-backlight.rules <<'UDEV'
SUBSYSTEM=="backlight", ACTION=="add", RUN+="/bin/chgrp video /sys/class/backlight/%k/brightness", RUN+="/bin/chmod g+w /sys/class/backlight/%k/brightness"
UDEV
info "udev rule installed (video group can write backlight)"

# Apply immediately for any backlight already present (rule fires on add only)
for BL in /sys/class/backlight/*/brightness; do
  if [[ -f "${BL}" ]]; then
    chgrp video "${BL}" 2>/dev/null || true
    chmod g+w  "${BL}" 2>/dev/null || true
    info "Applied to ${BL}"
  fi
done

# Pre-create log files owned by the panel user — startup.sh and update.sh
# run as ${PANEL_USER} and cannot create files in /var/log themselves.
for LOGF in /var/log/ha-panel-startup.log /var/log/ha-panel-update.log; do
  touch "${LOGF}"
  chown "${PANEL_USER}:${PANEL_USER}" "${LOGF}"
done
success "Log files pre-created and owned by ${PANEL_USER}"

# ── Step 11: nftables firewall ────────────────────────────────────────────────

step "Configuring firewall"

# Detect local subnet from default gateway
GATEWAY="$(ip route show default 2>/dev/null | awk '/default/ { print $3; exit }' || true)"
LOCAL_SUBNET=""

if [[ -n "${GATEWAY}" ]]; then
  IFS='.' read -r -a GW_PARTS <<< "${GATEWAY}"
  if [[ ${#GW_PARTS[@]} -eq 4 ]]; then
    LOCAL_SUBNET="${GW_PARTS[0]}.${GW_PARTS[1]}.${GW_PARTS[2]}.0/24"
  fi
fi

if [[ -z "${LOCAL_SUBNET}" ]]; then
  warn "Could not detect local subnet — defaulting to 192.168.0.0/16"
  LOCAL_SUBNET="192.168.0.0/16"
fi

info "Local subnet: ${LOCAL_SUBNET}"

cat > /etc/nftables.conf <<NFTEOF
#!/usr/sbin/nft -f
# HA Panel firewall — generated by install.sh

flush ruleset

table inet filter {
  chain input {
    type filter hook input priority 0; policy drop;

    # Loopback
    iif lo accept

    # Established / related
    ct state established,related accept

    # ICMP
    ip  protocol icmp  accept
    ip6 nexthdr  icmpv6 accept

    # SSH from local network only
    ip saddr ${LOCAL_SUBNET} tcp dport 22 accept

    # Voice satellite: Home Assistant connects to its ESPHome API (6053),
    # and finds it by mDNS (5353), from the local network only
    ip saddr ${LOCAL_SUBNET} tcp dport 6053 accept
    ip saddr ${LOCAL_SUBNET} udp dport 5353 accept

    # Provisioning server (localhost only — already bound to 127.0.0.1)
    # No external access needed

    # Drop everything else
    drop
  }

  chain forward {
    type filter hook forward priority 0; policy drop;
  }

  chain output {
    type filter hook output priority 0; policy accept;
  }
}
NFTEOF

systemctl enable nftables
systemctl restart nftables
success "Firewall configured (SSH allowed from ${LOCAL_SUBNET})"

# ── Step 12: Unattended upgrades ──────────────────────────────────────────────

step "Configuring unattended upgrades"

cat > /etc/apt/apt.conf.d/20ha-panel-upgrades <<APT
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "0";
APT
# Nightly upgrades handled by panel-update.timer instead

success "Unattended upgrades configured"

# ── Done ──────────────────────────────────────────────────────────────────────

if [[ ${RECONCILE} -eq 1 ]]; then
  if [[ ${BOOT_CHANGED} -eq 1 ]]; then
    touch /run/reboot-required
    info "Boot settings changed — /run/reboot-required set for update.sh"
  fi
  success "Reconcile complete"
  exit 0
fi

if [[ ${UNATTENDED} -eq 1 ]]; then
  success "Install complete (unattended) — the caller reboots"
  exit 0
fi

echo
echo -e "  ${DIM}$(printf '─%.0s' $(seq 1 50))${RESET}"
echo
echo -e "${BOLD}  Install complete!${RESET}"
echo
echo -e "  ${CYAN}Next steps:${RESET}"
echo -e "    1. Reboot the panel."
echo -e "    2. The touchscreen will show the setup wizard."
echo -e "    3. Enter your HA URL, MQTT details, and panel name."
echo -e "    4. The panel will reboot and connect to Home Assistant."
echo -e "    5. Home Assistant finds the voice device and asks for its key. This prints it:"
echo -e "         sudo cat ${PANEL_BASE}/voice/encryption.key"
echo
echo -e "  ${DIM}SSH alternative: after reboot, run${RESET}"
echo -e "    sudo ${REPO_DIR}/system/setup.sh"
echo
echo -e "  ${DIM}Logs: ${LOG_FILE}${RESET}"
echo

read -r -p "  Reboot now? [y/N] " DO_REBOOT
echo

if [[ "${DO_REBOOT,,}" == "y" ]]; then
  info "Rebooting…"
  reboot
else
  warn "Remember to reboot before the panel will work correctly."
fi
