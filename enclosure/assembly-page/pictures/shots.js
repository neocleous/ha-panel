// The pictures of site/img that show leads, plugs or the grommet. Millimetres, coordinates of the enclosure model.
// grey: what is already there; own: leads and boards in their own colours; orange, red; from: the view; box: what fills the picture; marks: [label, point]
const FRONT = ["LCD_glass", "SLAB_frame", "RESP_CARRIER", "RESP_pcb", "RESP_top_env"], BOARD = ["MAIN_pcb", "MAIN_low", "MAIN_tall", "MAIN_conn", "MAIN_PS1"];
const BASE_PARTS = ["FLOOR_PLATE", "PI5_F", "PI5_F_cooler", "CRADLE_5807", "PD_5807_env", "SPKBOX_L", "SPKBOX_R", "SPK_L", "SPK_R"], ALLIN = [...BASE_PARTS, ...FRONT, ...BOARD];
const TB = ["TOUCH_PCB", "TOUCH_CLIP_L", "TOUCH_CLIP_R", "RADAR_HOLDER", "LD2410C_env_F"];
const SHOTS = {
  w_lead_01: {grey: ALLIN, own: ["LEAD_PIGTAIL_20V"], from: [-.3, -1, .35], box: [[-62, -110, -142], [62, -20, 8]], marks: [["A", [-17, -100, -100]], ["B", [-10, -50, -54]]]},
  w_lead_04: {grey: [...ALLIN, ...TB], own: ["LEAD_RADAR"], from: [-.12, -1, .45], box: [[-62, -110, -142], [62, -20, 8]], marks: [["A", [33, -28, -94]], ["B", [-50, -50, -41]]]},
  w_lead_08: {grey: ALLIN, own: ["LEAD_GPIO_A1", "LEAD_GPIO_A2", "LEAD_GPIO_B"], from: [.1, -1, .5], box: [[-62, -110, -142], [62, -20, -20]], marks: [["A", [-46, -30, -104]]]},
  w_lead_11: {grey: ALLIN, own: ["LEAD_LCD_5V"], from: [.2, -1, .4], box: [[-62, -110, -142], [62, -20, 14]], marks: [["A", [-46, -28, -104]], ["B", [31, -20, 9]]]},
  w_lead_12: {grey: ALLIN, own: ["LEAD_DSI"], from: [.45, -1, .35], box: [[-62, -110, -142], [66, -20, 8]], marks: [["A", [-3, -82, -110]], ["B", [60, -9, -20]]]},
  w_lead_13: {grey: [...FRONT, ...BOARD, "HOUSING_F_cap", "MIC_CLAMP_L", "MIC_CLAMP_R"], own: ["LEAD_MIC_L_coil"], from: [.3, -1, .3], box: [[-62, -40, -58], [66, -10, 46]], marks: [["A", [2, -18, 36]], ["B", [48, -30, -12]]]},
  w_lead_15: {grey: ALLIN, own: ["PI_ADAPTER", "LEAD_PI_POWER"], from: [-.35, -1, .35], box: [[-62, -110, -142], [62, -20, 8]], marks: [["A", [8, -88, -100]], ["B", [33, -36, -66]]]},
  w_lead_16: {grey: ALLIN, own: ["USBA_plug_env", "RESP_usbc_plug_env", "LEAD_USB_RESP"], from: [.5, -1, .3], box: [[-40, -110, -142], [100, -20, 8]], marks: [["A", [40, -84, -128]], ["B", [36, -46, -12]]]},
  s07_cap: {grey: ["HOUSING_F_cap"], orange: ["MIC_CLAMP_L", "MIC_CLAMP_R", "VEML_env"], red: [["SCREWS_M2x6_env.2", up(-9)], ["SCREWS_M2x6_env.7", up(-9)]], from: [0, .12, -1], box: [[-80, -43, 26], [75, -14, 46]], marks: [["1", [13, -28, 27]], ["2", [-18, -28, 27]], ["V", [-2.5, -22, 37]]]},
  s16_a_radar_holder: {grey: ["RADAR_HOLDER"], own: ["LEAD_RADAR"], orange: ["LD2410C_env_F"], red: [["SCREWS_M2x6_env.8", [0, -8, 0]], ["SCREWS_M2x6_env.10", [0, -8, 0]]], from: [-.35, -1, .45], box: [[-12, -36, -114], [46, -16, -76]], marks: [["1", [20, -38, -108.5]], ["2", [38, -34, -91.6]]]},
  s22_holder: {grey: ["FLOOR_PLATE", "PI5_F", "PI5_F_cooler", "SPKBOX_L", "SPKBOX_R", "TOUCH_PCB", "TOUCH_CLIP_L", "TOUCH_CLIP_R"], own: ["LEAD_RADAR", "LEAD_TOUCH"], orange: ["RADAR_HOLDER", "LD2410C_env_F"], from: [-.3, -.8, .6], box: [[-45, -60, -135], [70, -16, -60]], marks: [["1", [30, -25, -82.3]]]},
  s06_grommet: {grey: ["HOUSING_F_door"], orange: ["GROMMET_usbc_F"], red: [["SCREWS_M2x6_env.3", [0, 3, 14]], ["SCREWS_M2x6_env.6", [0, 3, 14]]], from: [.45, .75, .55], box: [[-32, -114, -124], [27, -96, -80]], marks: [["1", [6.45, -100, -90]], ["2", [-11.55, -100, -90]]]},
  w_mic_pads: {grey: ["RESP_pcb", "RESP_top_env", "MIC_strip_L_env", "MIC_strip_R_env"], own: ["RESP_pads", "RESP_bridge", "LEAD_MIC_L", "LEAD_MIC_R"], from: [0, 1, -.3], box: [[-44, -24, -49], [46, -18, 44]], marks: [["L", [36.3, -22, -37]], ["R", [-34.7, -22, -37]]]},
  s09_frame: {grey: ["LCD_glass", "LCD_board", "RESP_CARRIER"], orange: ["SLAB_frame"], from: [.45, -.8, .45], box: [[-107, -34, -90], [101, 8, 36]]},
  s10_leads: {grey: FRONT, own: ["LEAD_LCD_5V", "LEAD_DSI"], from: [.05, -1, .2], box: [[-85, -60, -122], [80, -5, 30]]},
  s10_ribbon: {grey: FRONT, own: ["LEAD_LCD_5V", "LEAD_DSI"], from: [.5, -.9, .25], box: [[-85, -60, -122], [80, -5, 30]]},
  s25_pi_housings: {grey: ["FLOOR_PLATE", "PI5_F", "PI5_F_cooler"], own: [["LEAD_GPIO_A1", up(16)], ["LEAD_GPIO_A2", up(16)], ["LEAD_GPIO_B", up(16)]], from: [.25, -.8, .65], box: [[-50, -90, -135], [48, -25, -52]]},
  s26_plug_order: {grey: [...FRONT, ...BOARD], own: ["LEAD_PIGTAIL_20V", "LEAD_SPK_R", "LEAD_SPK_L", "LEAD_TOUCH", "LEAD_RADAR", "LEAD_BME680", "LEAD_VEML", "LEAD_PI_POWER"], from: [.05, -1, .32], box: [[-56, -56, -84], [54, -40, -22]],
    marks: [["1", [-8.4, -48, -60]], ["2", [-47.5, -48, -59]], ["3", [47, -48, -57]], ["4", [20, -48, -45]], ["5", [-48.5, -48, -37]], ["6", [-23, -52, -46]], ["7", [-10, -52, -41]], ["8", [31.5, -38, -68]]]},
  s27_usb_spare: {grey: ["FLOOR_PLATE", "SPKBOX_L", "PI5_F", "PI5_F_cooler"], own: ["USBA_plug_env", "LEAD_USB_RESP", "LEAD_SPK_L"], from: [.55, -.8, .3], box: [[14, -112, -138], [92, -30, -18]]},
};
