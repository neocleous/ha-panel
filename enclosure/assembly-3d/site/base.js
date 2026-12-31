// Points and groups of bodies that wires.js, motion.js and steps.js use. Millimetres, coordinates of the enclosure model:
// x+ is the viewer's left, y+ is toward the screen, z is up. The base plate leans 12 degrees.
const S12 = Math.sin(Math.PI / 15), C12 = Math.cos(Math.PI / 15);
const up = d => [0, S12 * d, C12 * d];          // square to the base plate
const fwd = d => [0, C12 * d, -S12 * d];        // along the base plate, toward the screen
const add = (a, b) => a.map((v, i) => v + b[i]);
const UP = up(1), DOWN = up(-1), FWD = fwd(1), REAR = fwd(-1), IN = [0, -1, 0], OUT = [0, 1, 0];
const at = (pts, o) => pts.map(p => add(p, o));

// Screw seats, read from the holes of the model
const PI = at([[-42.2, -82.12, -124.19], [15.8, -82.12, -124.19], [-42.2, -34.19, -134.38], [15.8, -34.19, -134.38]], up(3.25));
const CRADLE = [[3.95, -97.23, -108.71], [-4.05, -97.23, -108.71]];
const FLOOR = [[48.45, -43.38, -136.77], [61.45, -73.71, -130.32], [-53.55, -43.38, -136.77], [-74.55, -66.86, -131.78]];
const DOORS = [[47.45, -95.23, -125.75], [16.45, -102.56, -124.19], [-21.55, -104.98, -123.67], [-52.55, -95.23, -125.75]];
const DRV = [[85.7, -28.81, -129.9], [50.2, -28.81, -129.9], [50.2, -21.43, -95.17], [85.7, -21.43, -95.17],
  [-90.8, -28.81, -129.9], [-55.3, -28.81, -129.9], [-55.3, -21.43, -95.17], [-90.8, -21.43, -95.17]];
const POSTS = [[19.15, -32.6, -2.45], [-37.05, -32.6, -5.45], [30.95, -32.6, -52.7], [-31.05, -32.6, -52.7]];
const PLATE = [[82.45, -9, -82], [-87.55, -9, -82], [67.45, -9, 27], [-72.55, -9, 27]];
const CAP = at([[40.81, -26.36, 33.97], [23.36, -31.2, 35], [-28.46, -31.2, 35], [-45.91, -26.36, 33.97]], up(-1.55));
const DOORMAG = [[[-42.69, -60.52, .16], [-.305, -.832, .464]], [[13.56, -56.46, 16.95], [.105, -.85, .517]], [[70.51, -84.27, -103.27], [.669, -.71, .22]],
  [[65.63, -76.76, -69.18], [.617, -.734, .284]], [[-75.61, -84.27, -103.27], [-.669, -.71, .22]], [[-18.67, -56.43, 16.9], [-.105, -.85, .517]],
  [[-61.75, -69.02, -35.29], [-.516, -.778, .358]], [[37.55, -60.52, .16], [.305, -.832, .464]], [[56.68, -69.02, -35.23], [.513, -.779, .361]], [[-70.73, -76.76, -69.26], [-.617, -.734, .283]]];
const SHELLMAG = [[[-18.37, -53.97, 15.89], [.105, .85, -.517]], [[-60.25, -66.74, -35.92], [.516, .778, -.358]], [[-73.66, -82.2, -103.7], [.669, .71, -.22]],
  [[36.67, -58.1, -.74], [-.305, .832, -.464]], [[63.84, -74.62, -69.73], [-.617, .734, -.284]], [[68.56, -82.2, -103.7], [-.669, .71, -.22]],
  [[55.2, -66.75, -35.93], [-.513, .779, -.361]], [[13.26, -53.96, 15.9], [-.105, .85, -.517]], [[-68.94, -74.61, -69.73], [.617, .734, -.283]], [[-41.81, -58.1, -.75], [.305, .832, -.464]]];
const C3 = [[47.5, -12.8, 6.57], [-47.5, -12.8, 6.57], [47.5, -12.8, -61.43], [-47.5, -12.8, -61.43]], C3WAY = [[[0, -24, 0]], [[0, -24, 0]], [[5, -24, 24], [0, -7, 0]], [[-5, -24, 24], [0, -7, 0]]];
const HELD = 60, AWAY = [0, 0, 180], BENCH = [0, 110, -140, -90, 0, 0];       // the display held in front of the unit, a loose plug pointing to the back, the display on its face in front of the unit
const neg = v => v.map(c => -c);

// Groups of bodies
const BASE = ["FLOOR_PLATE"], PI5 = ["PI5_F", "PI5_F_cooler"], PIP = ["PI_ADAPTER", "USBA_plug_env"], PIC = ["USBA_plug_env", "LEAD_PI_POWER@back", "LEAD_USB_RESP@back", ["RESP_usbc_plug_env", [-9, -136.5, -98, 0, 0, 180]]], INLET = ["CRADLE_5807", "PD_5807_env"];
const LOWER = [...BASE, ...PI5, ...PIP, ...INLET], LOW = [...BASE, ...PI5, ...INLET], BOXES = ["SPKBOX_L", "SPKBOX_R", "SPK_L", "SPK_R"];
const LCD = ["LCD_glass", "LCD_board"], RESP = ["RESP_pcb", "RESP_top_env", "RESP_mic_env"];
const MAIN = ["MAIN_pcb", "MAIN_low", "MAIN_tall", "MAIN_conn", "MAIN_PS1"];
const DISPLAY = [...LCD, "SLAB_frame", "RESP_CARRIER", ...RESP];
const TOUCH = ["TOUCH_PCB", "TOUCH_components_env", "TOUCH_CLIP_L", "TOUCH_CLIP_R"], RADAR = ["RADAR_HOLDER", "LD2410C_env_F"];
const CAPS = ["HOUSING_F_cap", "MIC_CLAMP_L", "MIC_CLAMP_R", "MIC_strip_L_env", "MIC_strip_R_env", "VEML_env"];
const HOOD = ["BME680_env", "BME_HOOD"];
const PIL = ["LEAD_GPIO_A1", "LEAD_GPIO_A2", "LEAD_GPIO_B"], CAPUP = {n: CAPS, at: [0, 0, 30]}, SIDE = [CAPUP, "LEAD_MIC_L@side", "LEAD_MIC_R@side"], q = (l, p) => l.map(n => n + "@" + p);
const TRAIL = q(["LEAD_PIGTAIL_20V", "LEAD_SPK_L", "LEAD_SPK_R"], "back"), INSIDE = q(["LEAD_TOUCH", "LEAD_RADAR", "LEAD_BME680", "LEAD_VEML"], "back"), PLUGGED = ["LEAD_PIGTAIL_20V", "LEAD_SPK_R", "LEAD_SPK_L", "LEAD_TOUCH", "LEAD_RADAR", "LEAD_BME680", "LEAD_VEML", "LEAD_DSI", "LEAD_PI_POWER"];
const COILS = ["LEAD_MIC_L_coil", "LEAD_MIC_R_coil"], SHELL = ["HOUSING_F_front", "HOUSING_F_plate"], MODULE = [...DISPLAY, ...MAIN], fro = (n, o) => ({n, at: o});
const N3 = d => [.115 * d, .301 * d, .947 * d], M3 = (d, f = 0) => [.927 * d + 5.8 * f, -.367 * d + 4.9 * f, .078 * d - 1.5 * f];     // the BME680's tray: along the hood's pins, toward the middle
const UNIT = [...LOWER, ...BOXES, "HOUSING_F_plate", ...HOOD, ...TOUCH, ...RADAR, ...CAPS];
const m2 = (...n) => n.map(i => "SCREWS_M2x6_env." + i);
const FI = [.55, .75, .38], BI = [.45, -.8, .45], BACK = [.08, -1, .28];
const BUILD = ["HA panel build", "https://claude.ai/artifact/H3KpwaGfybVUUUYroaykwQ"];
const EL = ["Electronics page", "https://claude.ai/artifact/8RJGBsVPPSDXNigAoCBctf"];

