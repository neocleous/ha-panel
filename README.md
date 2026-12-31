# Home Assistant Touch Panel

A desk-mounted Home Assistant touch panel, vibe coded from start to finish — the software in this repo was written end-to-end by an AI assistant (Claude) in conversation with the maintainer, hardware debugging included. Read it with that in mind; it runs a real panel every day, but nobody hand-crafted it.

Built on a Raspberry Pi 5 with a Waveshare 8" DSI touchscreen in landscape, environmental sensors, capacitive touch buttons, a presence radar, a voice satellite with a ReSpeaker Lite and two speakers on a custom main board, and a 3D-printed enclosure (design files on the `docs` branch). Home Assistant runs on a separate server — each panel is a display, sensor and voice client, no HAOS on the panel itself.

The hardware design files — circuit boards, enclosure and print files — are on the [`docs` branch](https://github.com/neocleous/ha-panel/tree/docs); its [README](https://github.com/neocleous/ha-panel/blob/docs/README.md) is the place to start.

## What it does

- **Kiosk dashboard** — Chromium in app mode under labwc (Wayland), landscape, no window chrome, with a working on-screen keyboard (squeekboard)
- **Screen sleep** — backlight off two minutes after the last touch; wakes when the radar sees someone walk up, on a touch key, or on a touch, which is then swallowed via an evdev grab so it never presses anything in the UI
- **Auto-brightness** — backlight follows ambient light from the VEML6030, delivered over MQTT
- **Dark mode** — follows sunset/sunrise via a retained MQTT topic published by an HA automation; Chromium restarts with `--force-dark-mode`
- **Environmental sensors** — temperature, humidity, pressure, VOC (BME680) and ambient light, auto-registered in HA via MQTT discovery
- **Physical buttons** — four capacitive touch buttons (AT42QT1070 on a custom PCB) that work even with the screen asleep; the dashboard names each key above it and shows a tick after a press, and the leftmost mutes the microphones
- **Presence** — LD2410C radar on the Pi's UART: presence and distance in HA, and screen wake on approach
- **Voice** — [linux-voice-assistant](https://github.com/OHF-Voice/linux-voice-assistant) (pinned) as a Home Assistant voice satellite; the ReSpeaker Lite cancels the panel's own sound using an echo-reference copy of everything the panel plays; its own mute switch, kept across restarts
- **Pi health in HA** — SoC temperature, throttling and under-voltage, 5 V input, fan, load, memory, disk, Wi-Fi, software version; the device shows unavailable if the panel stops
- **Self-updating** — a nightly systemd timer updates the panel software, and once a week the OS and firmware; it checks the panel afterwards and rolls a bad release back, showing a progress splash if anyone touches the screen mid-update
- **Zero-touch provisioning** — the [Panel Setup](tools/panel-setup/) app writes first-boot files to a freshly flashed SD card; the panel installs itself and boots into the dashboard in 10–15 minutes (two reboots)

## Hardware

Full parts list with sourcing links: **[BOM.md](BOM.md)**

| Component | Part |
|-----------|------|
| Compute | Raspberry Pi 5 (4 GB) |
| Display | Waveshare 8inch DSI LCD (C), 1280×800 IPS, landscape |
| Touch buttons | AT42QT1070 on the touch board rev E (I2C 0x1B, 4 capacitive electrodes) |
| Temp / humidity / pressure / VOC | BME680 board (I2C 0x77 or 0x76) |
| Ambient light | VEML6030 board (I2C 0x48) |
| Presence | Hi-Link LD2410C radar, UART0 (`/dev/ttyAMA0`, 256000) |
| Audio out | TAS5756M class-D on the main board (I2S, I2C 0x4C, `rpi-digiampplus` overlay), 2 × Dayton DMA45-4 |
| Microphones / echo cancelling | Seeed ReSpeaker Lite (USB firmware), microphones on two strips in the top |
| Power | USB-C PD 20 V into the main board; the Pi fed 5 V from it |
| Enclosure | 3D-printed, design files on the `docs` branch |

All sensors and the amplifier's control sit on the Pi's I2C bus 1. Pin and bus details: `hardware/main-board/gpio-leads.md` and `hardware/notes/pi-config.md` on the `docs` branch.

## Deploying a panel

The easy way — **[Panel Setup](tools/panel-setup/)** (macOS / Windows / Linux, single binary, no dependencies):

1. Flash Raspberry Pi OS Lite (64-bit) with Raspberry Pi Imager — **no** Imager customisation
2. Run Panel Setup, fill the form (it tests your MQTT credentials against the broker and your Home Assistant URL before letting you write)
3. It writes `userconf.txt`, `firstrun.sh` and the first-boot hook in `cmdline.txt` to the SD card
4. Insert, power on, wait 10–15 minutes. The first boot configures the panel and reboots; the second installs everything (progress on screen) and reboots into your dashboard. Logs: `firstrun.log` and `firstboot.log` on the SD card — details in [tools/panel-setup/README.md](tools/panel-setup/README.md#what-the-first-boot-does)

Binaries on the [Releases page](../../releases); build details and the unsigned-app first-run notes are in [tools/panel-setup/README.md](tools/panel-setup/README.md).

The manual way — SSH install with `system/install.sh` — is documented in [system/README.md](system/README.md).

## Repository layout

```
ha-panel/
├── sensor-daemon/        # MQTT discovery + sensors (systemd service), tests/
│   └── sensors/          # AT42QT1070, BME680, VEML6030, LD2410C radar, Pi health
├── system/               # Kiosk stack: startup.sh, screen-sleep.py,
│   │                     # install.sh, bootconfig.py, nightly update.sh + timer
│   ├── audio/            # PipeWire/WirePlumber graph, amplifier level, graph check
│   ├── voice/            # linux-voice-assistant pin + installer, USB watchdog
│   └── bringup/          # read-only checks for the first boot of new hardware
├── home-assistant/       # dashboard transform (landscape, key labels), touch-key automations
├── provisioning-ui/      # On-device touchscreen setup wizard
└── tools/panel-setup/    # Cross-platform SD-card preparation app (Go)
```

Per-panel state lives outside the repo on the device (`/opt/ha-panel/config` and `/opt/ha-panel/sensor-config.py`) and survives the nightly `git reset --hard`. **Never commit credentials to this repo.**

## Bringing up new hardware

After the first boot of a panel on the v5 hardware (all read-only except the tone and the key prompts):

1. `sudo bash /opt/ha-panel/repo/system/bringup/check.sh` — boot settings, buses, devices, services, audio nodes, ports
2. `python3 /opt/ha-panel/repo/system/audio/check-graph.py` (as the panel user) — a tone reaches the speakers and the echo reference at the same level
3. `sudo /opt/ha-panel/venv/bin/python /opt/ha-panel/repo/system/bringup/keys.py` — touch the keys left to right; it says whether `TOUCH_KEY_MAP` is right
4. In Home Assistant, add the voice satellite (ESPHome; it asks for the key in `/opt/ha-panel/voice/encryption.key` on the panel) and put it in the panel's Area
5. Put the key automation (`home-assistant/touch-keys.yaml`) and the dashboard with the key labels (`home-assistant/landscape.py`) into Home Assistant
6. `sudo python3 /opt/ha-panel/repo/system/bringup/cloth.py`: keys, radar, light sensor and microphones through the closed shell and the cloth
7. Tune in `/opt/ha-panel/sensor-config.py`: `RADAR_WAKE_DISTANCE_CM`, `TEMPERATURE_OFFSET`, `LUX_DARK` / `LUX_BRIGHT`

Python packages and linux-voice-assistant are pinned (`sensor-daemon/requirements.txt`, `system/voice/lva.pin`): the nightly update installs exactly what the `release` branch names, and re-applies the installer, so new packages, services and boot settings arrive without a re-flash.

## How the kiosk works

```
TTY1 autologin (.bash_profile)
  └── startup.sh
        ├── sources /opt/ha-panel/config
        ├── writes labwc rc.xml   (touch→output mapping, undecorated maximised windows)
        ├── writes labwc autostart (rotation, screen-sleep, squeekboard, chromium loop)
        └── exec labwc
              ├── screen-sleep.py  (sleep/wake + auto-brightness + theme switch)
              ├── squeekboard      (on-screen keyboard)
              └── chromium --app=<HA dashboard>  (restarts on crash/theme/update)
```

MQTT topics follow `home/<panel-id>/…`; the fleet-wide dark-mode topic is `home/panels/theme`.

## SSH access

Panels accept SSH from the local /24 only (nftables). `ssh you@panel-01.local`.

## Troubleshooting

First stops: `/var/log/ha-panel-startup.log` on the panel, `journalctl -u sensor-daemon`, `/var/log/ha-panel-update.log` for the nightly update, and `firstrun.log` / `firstboot.log` on the SD card's boot partition if first boot fails. More in [system/README.md](system/README.md).

## License

[PolyForm Noncommercial 1.0.0](LICENSE.md) — free for personal, hobby, educational, and other noncommercial use: build panels, modify the code, share it. **Commercial use is not permitted.** If you want to use this commercially, contact the maintainer about a separate license.
