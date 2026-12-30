#!/usr/bin/env python3
"""
Shows the Wi-Fi list on the panel when it has had no network for a while.

A changed Wi-Fi name or password would otherwise lock the panel out: no
dashboard, no SSH, no keyboard. After DELAY seconds without Wi-Fi or a cable
this starts the setup server with --wifi-only and puts up a marker; the kiosk
loop (system/startup.sh) then shows the list instead of the dashboard. As soon
as the panel is connected again, by the new choice or because the router came
back, the dashboard returns by itself.

It watches the panel's own network only. When the network is there and Home
Assistant is not, this does nothing.

Runs in the kiosk session (labwc autostart), whose user may change the Wi-Fi.
"""

import os
import subprocess
import sys
import time

import server

MARKER = "/tmp/panel-wifi-setup"    # read by the chromium loop in labwc autostart
DELAY = 180                         # longer than a router takes to restart
STEP = 5


class Watch:
    """Network states in, "open" and "close" out."""

    def __init__(self, delay=DELAY, clock=time.monotonic):
        self.delay = delay
        self.clock = clock
        self.lost_at = None
        self.open = False

    def step(self, connected):
        """connected: True, False, or None when it is not known."""
        if connected is None:
            return None
        if connected:
            self.lost_at = None
            if self.open:
                self.open = False
                return "close"
            return None
        if self.lost_at is None:
            self.lost_at = self.clock()
        if not self.open and self.clock() - self.lost_at >= self.delay:
            self.open = True
            return "open"
        return None


def restart_browser():
    subprocess.run(["pkill", "-x", "chromium"], check=False)  # the kiosk loop starts it again


def start_server():
    return subprocess.Popen([sys.executable, server.__file__, "--wifi-only"])


def remove_marker():
    try:
        os.unlink(MARKER)
        return True
    except FileNotFoundError:
        return False


def main():
    pages = None
    if remove_marker():     # left by a run that stopped while the list was up
        restart_browser()
    watch = Watch()
    try:
        while True:
            action = watch.step(server.network_state())
            if action == "open":
                server.log.info(f"No network for {DELAY} s: showing the Wi-Fi list")
                pages = start_server()
                time.sleep(1)
                with open(MARKER, "w"):
                    pass
                restart_browser()
            elif action == "close":
                server.log.info("Connected: back to the dashboard")
                remove_marker()
                time.sleep(6)   # the page still gets its answer and shows "Connected"
                restart_browser()
                pages.terminate()
                pages.wait()
                pages = None
            elif pages is not None and pages.poll() is not None:
                pages = start_server()
            time.sleep(STEP)
    finally:
        if pages is not None:
            pages.terminate()


if __name__ == "__main__":
    main()
