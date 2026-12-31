// node enclosure/assembly-page/pictures/render.mjs <three.min.js of 0.160.1> [picture …]   writes site/img/<picture>.png and its marks in site/marks.json
// Leads, plugs and bodies come from the 3D guide (enclosure/assembly-3d/site). Needs Playwright with Chromium.
import {createRequire} from "node:module";
import fs from "node:fs";
const {chromium} = createRequire(import.meta.url)("playwright");
const here = new URL("./", import.meta.url), guide = new URL("../../assembly-3d/site/", here), site = new URL("../site/", here), text = u => fs.readFileSync(u, "utf8");
const [three, ...only] = process.argv.slice(2);
const b = await chromium.launch({args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"]}), p = await b.newPage();
p.on("pageerror", e => { console.error(e.message); process.exit(1); });
await p.setContent("<canvas id=c></canvas>");
for (const s of [text(three), text(new URL("steps.js", guide)) + text(new URL("wires.js", guide)) + text(new URL("shots.js", here)) + ";window.G={SHOTS,WIRES,INK,wireGeometry}"]) await p.addScriptTag({content: s});
await p.evaluate(() => { G.INK.film = 0x3b4046; });   // the ribbon is light in the 3D guide; here the parts are light
await p.evaluate(m => { window.MODEL = JSON.parse(m); }, text(new URL("model.json", guide)));
const marks = JSON.parse(text(new URL("marks.json", site))), names = only.length ? only : await p.evaluate(() => Object.keys(G.SHOTS));
for (const n of names) {
  const r = await p.evaluate(n => {
    const T = THREE, s = G.SHOTS[n], W = 1400, sc = new T.Scene(), V = a => new T.Vector3(...a);
    const d = V(s.from).normalize(), upv = V([0, Math.sin(Math.PI / 15), Math.cos(Math.PI / 15)]), r = upv.clone().cross(d).normalize(), u = d.clone().cross(r), lim = a => { const q = []; for (let i = 0; i < 8; i++) q.push(V([0, 1, 2].map(k => s.box[i >> k & 1][k])).dot(a)); return [Math.min(...q), Math.max(...q)]; };
    const [x0, x1] = lim(r), [y0, y1] = lim(u), pad = 1.04, w = (x1 - x0) * pad, h = (y1 - y0) * pad, H = Math.round(W * h / w), c = r.clone().multiplyScalar((x0 + x1) / 2).addScaledVector(u, (y0 + y1) / 2);
    const cam = new T.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 1, 1600); cam.up.copy(u); cam.position.copy(c).addScaledVector(d, 700); cam.lookAt(c); cam.updateMatrixWorld();
    const sun = new T.DirectionalLight(0xffffff, 2), fill = new T.DirectionalLight(0xffffff, .7); sun.position.copy(d).multiplyScalar(2).addScaledVector(r, -1.4).addScaledVector(u, 2.2); fill.position.copy(d).multiplyScalar(2).addScaledVector(r, 2.2);
    sc.add(new T.HemisphereLight(0xffffff, 0x9a9da3, 1.5), sun, fill); sc.background = new T.Color(0xeceeef);
    const raw = (t, A) => { const q = atob(t), v = new Uint8Array(q.length); for (let i = 0; i < q.length; i++) v[i] = q.charCodeAt(i); return new A(v.buffer); };
    const ink = new T.LineBasicMaterial({color: 0x15171a, transparent: true, opacity: .34});
    const add = (e, col) => {
      const [name, off] = Array.isArray(e) ? e : [e, [0, 0, 0]], o = new T.Group(), wd = G.WIRES[name]; let g, l, m = {color: col, roughness: .72};
      if (wd && !wd.mesh) { ({g, e: l} = G.wireGeometry(T, wd)); m = {vertexColors: true, roughness: .6}; }
      else {
        const q = MODEL[name]; if (!q) throw new Error(n + ": no body " + name); if (wd) m.color = G.INK[wd.mesh];
        const pos = new T.BufferAttribute(Float32Array.from(raw(q.p, Int16Array), v => v / 100), 3); g = new T.BufferGeometry(); g.setAttribute("position", pos); g.setIndex(new T.BufferAttribute(raw(q.i, Uint16Array), 1)); g.computeVertexNormals();
        l = new T.BufferGeometry(); l.setAttribute("position", pos); l.setIndex(new T.BufferAttribute(raw(q.e, Uint16Array), 1));
      }
      o.add(new T.Mesh(g, new T.MeshStandardMaterial({...m, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1})), new T.LineSegments(l, ink)); o.position.set(...off); sc.add(o);
    };
    for (const e of s.grey || []) add(e, 0xe3e5e8); for (const e of s.own || []) add(e, 0); for (const e of s.orange || []) add(e, 0xe2801a); for (const e of s.red || []) add(e, 0xd23c3c);
    const R = new T.WebGLRenderer({antialias: true, preserveDrawingBuffer: true}); R.setPixelRatio(2); R.setSize(W, H); R.render(sc, cam);
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const x = cv.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(R.domElement, 0, 0, W, H); R.dispose(); R.forceContextLoss();
    const px = x.getImageData(0, 0, W, H).data, empty = y => { for (let i = 4; i < W; i++) for (let k = 0; k < 3; k++) if (Math.abs(px[(y * W + i) * 4 + k] - px[(y * W) * 4 + k]) > 6) return false; return Math.abs(px[y * W * 4] - 0xec) < 6; };
    let t = 0, e = H; while (t < H && empty(t)) t++; while (e > t && empty(e - 1)) e--;            // no empty strips above and below
    t = Math.max(0, t - 40); e = Math.min(H, e + 40); const out = document.createElement("canvas"); out.width = W; out.height = e - t; out.getContext("2d").drawImage(cv, 0, -t);
    return {png: out.toDataURL("image/png").split(",")[1], size: [W, e - t], marks: (s.marks || []).map(([label, q]) => { const v = V(q).project(cam); return {label, x: +((v.x + 1) * 50).toFixed(2), y: +(((1 - v.y) / 2 * H - t) / (e - t) * 100).toFixed(2)}; })};
  }, n);
  fs.writeFileSync(new URL(`img/${n}.png`, site), Buffer.from(r.png, "base64")); marks[n] = {...marks[n], marks: r.marks}; console.log(n, r.size.join("x"));
}
fs.writeFileSync(new URL("marks.json", site), JSON.stringify(marks, null, 1).replace(/\n\s*/g, " ").replace(/([[{]) /g, "$1").replace(/ ([\]}])/g, "$1"));
await b.close();
