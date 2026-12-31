import os
import sys

# Import the daemon's modules (discovery, sensors.*) as the service does:
# with sensor-daemon/ on the path.
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
