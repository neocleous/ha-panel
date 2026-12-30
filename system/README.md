# system: installing and running a panel

The parts list, what the software does and the repository's layout are in the [main README](../README.md). This page is the reference for a panel that is already flashed.

## Installing by hand

[Panel Setup](../tools/panel-setup/) does all of this from the SD card. By hand:

1. Flash Raspberry Pi OS Lite (64-bit, Trixie) with Raspberry Pi Imager. Set the host name (`panel-02`, `panel-03`…), your user, SSH and Wi-Fi in the Imager. Two panels must never have the same name.
2. Put the card in and log in over SSH.
3. Run the installer. Save it to a file first: it asks questions, which a pipe into `bash` breaks.

```bash
curl -fsSL https://raw.githubusercontent.com/neocleous/ha-panel/main/system/install.sh -o /tmp/install.sh
sudo bash /tmp/install.sh
```

4. Reboot. The screen asks for the Home Assistant address, the MQTT login and the panel's name. The same questions over SSH: `sudo bash /opt/ha-panel/repo/system/setup.sh`.
5. Go on with [Bringing up new hardware](../README.md#bringing-up-new-hardware).

The repository is public: no token or deploy key is needed.

## In Home Assistant

The sensors, keys and the panel's own state appear by themselves under **Settings → Devices & services → MQTT**. Three things are done by hand:

- **Voice.** Add the ESPHome device that Home Assistant finds. It asks for the key in `/opt/ha-panel/voice/encryption.key`. Choose an assistant that has speech-to-text; the preferred one may not.
- **Touch keys and voice notice.** The two automations are in [`home-assistant/touch-keys.yaml`](../home-assistant/touch-keys.yaml).
- **Dashboard.** [`home-assistant/landscape.py`](../home-assistant/landscape.py) turns the portrait dashboard to landscape and adds the labels above the touch keys.

## Settings

| File | Holds |
|---|---|
| `/opt/ha-panel/config` | Home Assistant address, panel name, MQTT login, backlight path (read by `startup.sh`) |
| `/opt/ha-panel/sensor-config.py` | sensors, touch keys, brightness, screen wake (read by the sensor daemon and `screen-sleep.py`) |

Both are outside the repository, so updates leave them alone. To write them again, run `setup.sh`. After a change by hand, restart the panel. [`sensor-daemon/config.example.py`](../sensor-daemon/config.example.py) explains every value.

## How it runs

### Nightly updates

A systemd timer fires at 2:00–2:05am (random stagger between panels). There are two kinds of night:

- **Panel night** (Monday to Saturday): moves the repo to the tip of the `release` branch, re-runs the installer's steps, restarts, and checks the panel.
- **System night** (Sunday, or when the last one is over 8 days old): upgrades the operating system and the firmware, and checks the panel. The panel software stays as it is.

`system/bringup/check.sh` runs before and after. If a check that passed before fails after a new release, the panel goes back to the release it came from and skips the bad one until a newer one appears. A system upgrade can't be rolled back; it is only reported.

Home Assistant shows the outcome as **Last update** and **Update problem** on the panel's device. The log is `/var/log/ha-panel-update.log`. To force one: `sudo bash /opt/ha-panel/repo/system/update.sh --panel` (or `--system`).

### Releasing

Panels follow the branch `release`, and `main` until `release` exists. Merging to `main` does not reach a panel. To release what `main` holds:

```bash
git push origin main:release
```

## Troubleshooting

Start with `sudo bash /opt/ha-panel/repo/system/bringup/check.sh`: one line for each thing that must be right.

| Problem | Look at |
|---|---|
| Sensors missing in Home Assistant | `sudo journalctl -u sensor-daemon -n 50`; the MQTT login in `/opt/ha-panel/sensor-config.py` |
| A key does nothing or does another key's job | `sudo /opt/ha-panel/venv/bin/python /opt/ha-panel/repo/system/bringup/keys.py` |
| Keys, radar, light or microphones weak behind the cloth | `sudo python3 /opt/ha-panel/repo/system/bringup/cloth.py` |
| No voice | `sudo journalctl -u ha-panel-voice -u ha-panel-usb-watchdog -n 50`; the assistant chosen for the voice device |
| Screen dark | `/var/log/ha-panel-startup.log`; `ls /sys/class/backlight`; the overlay in `/boot/firmware/config.txt` (`dtoverlay=vc4-kms-dsi-waveshare-panel,8_0_inch`) |
| Touchscreen dead after a restart | `labwc` must start from the login on TTY1, not from a systemd service: `sudo raspi-config nonint get_autologin` |
| No on-screen keyboard | Chromium must run with `--app=URL --start-maximized`, not `--kiosk`: `pgrep -a chromium` |

## Network access

The firewall lets in SSH and the voice device's port (6053) with its discovery (5353), from the panel's own network only.
