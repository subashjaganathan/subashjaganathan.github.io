/* DFIR across industries: lit glass-and-metal dioramas, one per industry.
   The attack route draws itself in red, then the investigation traces it in blue, stopping at each piece of evidence.
   Every model and screen texture is generated here; nothing is downloaded. */
import { Scene, PerspectiveCamera, WebGLRenderer, Group, Mesh, InstancedMesh, Object3D, Color, BufferGeometry, Float32BufferAttribute, DoubleSide, FrontSide,
  LineSegments, LineBasicMaterial, MeshBasicMaterial, MeshStandardMaterial, MeshPhysicalMaterial, SphereGeometry, BoxGeometry, TorusGeometry, CylinderGeometry, EdgesGeometry,
  CatmullRomCurve3, TubeGeometry, Vector3, LatheGeometry, Vector2, Shape, ExtrudeGeometry, CapsuleGeometry, PlaneGeometry, CanvasTexture, sRGBEncoding, ColorManagement, NoToneMapping,
  PMREMGenerator, DirectionalLight, SpotLight, PCFSoftShadowMap, HalfFloatType, WebGLRenderTarget, AdditiveBlending, CircleGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

if ('enabled' in ColorManagement) ColorManagement.enabled = true; else ColorManagement.legacyMode = false;
/* last step: soft highlight roll-off (Khronos neutral), then to screen colours */
const FINISH = { uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 u;
  vec3 neutral(vec3 c){ float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < .76) return c; float d = .24, n = 1. - d * d / (p + d - .76); c *= n / p; return mix(c, vec3(n), 1. - 1. / (.15 * (p - n) + 1.)); }
  void main(){ vec3 c = neutral(max(texture2D(tDiffuse, u).rgb, 0.)); c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); gl_FragColor = vec4(c + (g - .5) / 255., 1.); }` };

const V = (x, y, z) => new Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2, BG = 0x001540;
const hdr = (r, g, b) => new MeshBasicMaterial({ color: new Color().setRGB(r, g, b) });
const std = (c, metalness, roughness, o = {}) => new MeshStandardMaterial({ color: c, metalness, roughness, envMapIntensity: .55, ...o });
const M = {
  white: std(0xc9d6f2, .05, .42), stone: std(0x9fb3de, .0, .62), steel: std(0xa9bce6, .6, .32), dark: std(0x22396f, .3, .42), navy: std(0x27458c, .35, .4),
  rubber: std(0x0b1226, .1, .75), gold: std(0xe6b95a, .95, .28), orange: std(0xf08a3c, .25, .42), wood: std(0x5a6ea6, .1, .5), pad: std(0x3f66c4, .0, .7),
  glass: new MeshPhysicalMaterial({ color: 0xa9c6ff, metalness: 0, roughness: .06, transparent: true, opacity: .13, clearcoat: 1, clearcoatRoughness: .05, side: DoubleSide, depthWrite: false, envMapIntensity: .8 }),
  tint: new MeshPhysicalMaterial({ color: 0x6fa0ff, metalness: .1, roughness: .1, transparent: true, opacity: .24, clearcoat: 1, side: DoubleSide, depthWrite: false, envMapIntensity: .85 }),
  line: new LineBasicMaterial({ color: 0xbcd2ff, transparent: true, opacity: .5, depthWrite: false }), faint: new LineBasicMaterial({ color: 0xbcd2ff, transparent: true, opacity: .2, depthWrite: false }),
  cyan: hdr(.35, 1.3, 2), warm: hdr(2.2, 1.9, 1.4), red: hdr(1.5, .16, .1), blue: hdr(.06, .75, 1.35), pulse: hdr(3, 2.6, 2.4)
};

/* ---------- drawn screens ---------- */
function screenTex(kind, w = 512, h = 320) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  const R = (i, m) => { const s = Math.sin(i * 127.1 + m * 311.7) * 43758.5; return s - Math.floor(s); };
  x.fillStyle = '#07132f'; x.fillRect(0, 0, w, h);
  if (kind === 'log') { for (let i = 0; i < 13; i++) { const y = 26 + i * 22, bad = i === 7; x.fillStyle = bad ? '#ff5a4a' : '#4f7fe0'; x.fillRect(22, y, 54, 9); x.fillStyle = bad ? '#ffb0a6' : '#9fc0ff'; x.fillRect(92, y, 90 + R(i, 1) * 270, 9); } }
  if (kind === 'mail') { x.fillStyle = '#e8efff'; x.fillRect(0, 0, w, h); x.fillStyle = '#1b57e0'; x.fillRect(0, 0, w, 40); x.fillStyle = '#c6d4f5'; for (let i = 0; i < 6; i++) x.fillRect(18, 62 + i * 42, 140, 26); x.fillStyle = '#33476f'; for (let i = 0; i < 5; i++) x.fillRect(190, 74 + i * 24, 200 + R(i, 2) * 90, 9); x.fillStyle = '#e8402f'; x.fillRect(190, 214, 180, 52); x.fillStyle = '#fff'; x.fillRect(222, 235, 116, 10); }
  if (kind === 'scan') { const g = x.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, 135); g.addColorStop(0, '#dfe9ff'); g.addColorStop(.45, '#7f9fdc'); g.addColorStop(.85, '#2b4684'); g.addColorStop(1, '#07132f'); x.fillStyle = g; x.beginPath(); x.ellipse(w / 2, h / 2, 112, 138, 0, 0, TAU); x.fill(); x.strokeStyle = '#07132f'; x.lineWidth = 5; for (let i = 0; i < 9; i++) { x.beginPath(); for (let t = 0; t < 22; t++) { const a = i / 9 * TAU + Math.sin(t * .8 + i) * .22, r = 18 + t * 4.4; x.lineTo(w / 2 + Math.cos(a) * r * .84, h / 2 + Math.sin(a) * r); } x.stroke(); } x.fillStyle = '#9fc0ff'; for (let i = 0; i < 4; i++) { x.fillRect(22, 30 + i * 18, 70, 7); x.fillRect(w - 92, h - 90 + i * 18, 70, 7); } }
  if (kind === 'plc') { x.strokeStyle = '#6fe0ff'; x.lineWidth = 5; for (let i = 0; i < 4; i++) { const y = 50 + i * 68; x.beginPath(); x.moveTo(24, y); x.lineTo(w - 24, y); x.stroke(); x.fillStyle = i === 2 ? '#ff5a4a' : '#2f6df0'; x.fillRect(120, y - 18, 58, 36); x.fillRect(290, y - 18, 58, 36); } }
  if (kind === 'phone') { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#16357f'); g.addColorStop(1, '#0b1c49'); x.fillStyle = g; x.fillRect(0, 0, w, h); const col = ['#3b82ff', '#7fd6ff', '#9d7bff', '#4fd1a5', '#f2b84b', '#5b7bd6', '#8fb2f2', '#5f8fff', '#57c7e8', '#7a8fd0']; for (let i = 0; i < 12; i++) { const X = 62 + (i % 3) * 148, Y = 330 + Math.floor(i / 3) * 150; x.fillStyle = i === 2 ? '#ff4a3a' : col[i % 10]; x.beginPath(); x.roundRect(X, Y, 96, 96, 24); x.fill(); x.fillStyle = '#ffffff55'; x.fillRect(X + 18, Y + 108, 60, 8); } x.fillStyle = '#f4f7ff'; x.beginPath(); x.roundRect(44, 110, w - 88, 150, 26); x.fill(); x.fillStyle = '#ff4a3a'; x.beginPath(); x.roundRect(68, 140, 78, 78, 18); x.fill(); x.fillStyle = '#1b2f63'; x.fillRect(168, 148, 220, 16); x.fillStyle = '#7088ba'; x.fillRect(168, 182, 260, 11); x.fillRect(168, 206, 190, 11); }
  if (kind === 'rupee') { x.clearRect(0, 0, w, h); x.fillStyle = '#e8efff'; x.font = '700 250px Inter, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('\u20B9', w / 2, h / 2 + 12); }
  const t = new CanvasTexture(c); t.encoding = sRGBEncoding; t.anisotropy = 4; return t;
}

/* ---------- kit ---------- */
function kit(g, leds) {
  const put = (geo, mat, x = 0, y = 0, z = 0, cast = true) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); const solid = !mat.transparent && mat.isMeshStandardMaterial; m.castShadow = cast && solid; m.receiveShadow = solid; g.add(m); return m; };
  // y is the bottom face
  const box = (w, h, d, x, y, z, mat = M.dark, r = .02) => put(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat, x, y + h / 2, z);
  const edge = (geo, x, y, z, mat = M.line) => { const l = new LineSegments(new EdgesGeometry(geo, 25), mat); l.position.set(x, y, z); g.add(l); return l; };
  const pane = (w, h, d, x, y, z, mat = M.glass) => { const b = new BoxGeometry(w, h, d); put(b, mat, x, y + h / 2, z); edge(b, x, y + h / 2, z); };
  const cyl = (r1, r2, h, x, y, z, mat = M.steel, seg = 40) => put(new CylinderGeometry(r1, r2, h, seg), mat, x, y + h / 2, z);
  const rod = (a, b, r, mat = M.steel) => { const m = put(new CylinderGeometry(r, r, a.distanceTo(b), 14), mat); m.position.copy(a).lerp(b, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); return m; };
  const screen = (w, h, x, y, z, kind, ry = 0) => { const s = new Group(); s.position.set(x, y, z); s.rotation.y = ry; g.add(s); const k = kit(s, leds); k.box(w + .05, h + .05, .035, 0, -h / 2 - .025, -.022, M.dark, .015); const p = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: screenTex(kind) })); s.add(p); return s; };
  const desk = (x, z, ry, kind) => { const s = new Group(); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); const k = kit(s, null); k.box(.92, .035, .48, 0, .46, 0, M.wood); for (const a of [-.42, .42]) k.box(.03, .46, .42, a, 0, 0, M.steel, .01); k.box(.1, .12, .03, 0, .49, -.1, M.steel, .01); k.screen(.46, .28, 0, .77, -.08, kind); k.box(.34, .015, .11, 0, .495, .13, M.dark, .006); k.cyl(.02, .02, .3, 0, .06, .46, M.steel, 12); k.box(.3, .05, .3, 0, .34, .46, M.pad, .02); k.box(.3, .32, .04, 0, .42, .61, M.pad, .02); k.cyl(.16, .16, .03, 0, .02, .46, M.dark, 20); return s; };
  const rack = (x, z, h = 1.6, ry = 0) => {
    const s = new Group(); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); const k = kit(s, null), n = Math.round(h / .13);
    k.box(.56, h, .66, 0, 0, -.03, M.dark, .025); for (let i = 0; i < n; i++) { const y = .07 + i * (h - .1) / n; k.box(.48, (h - .1) / n * .76, .03, 0, y, .315, i % 4 === 2 ? M.navy : M.steel, .006); for (let j = 0; j < 5; j++) leds.push([x + Math.cos(ry) * (-.19 + j * .045) + Math.sin(ry) * .335, y + .045, z - Math.sin(ry) * (-.19 + j * .045) + Math.cos(ry) * .335]); }
    k.pane(.56, h, .02, 0, 0, .375, M.glass); return s;
  };
  const prism = (pts, d, x, y, z, mat) => { const e = new ExtrudeGeometry(new Shape(pts.map(p => new Vector2(...p))), { depth: d, bevelEnabled: false }); e.translate(0, 0, -d / 2); put(e, mat, x, y, z); edge(e, x, y, z); };
  const cable = (a, b, sag = .1) => { const m = a.clone().lerp(b, .5); m.y -= sag; put(new TubeGeometry(new CatmullRomCurve3([a, m, b]), 24, .014, 8), M.steel); };
  const plinth = (w, d) => { box(w, .14, d, 0, -.14, 0, std(0x1a3576, .2, .38), .07); const r = new RoundedBoxGeometry(w + .02, .012, d + .02, 3, .006); put(r, hdr(.18, .55, 1.25), 0, -.075, 0); };
  return { g, put, box, edge, pane, cyl, rod, screen, desk, rack, prism, cable, plinth };
}

/* ---------- car body (lofted) ---------- */
function track(p) {
  const n = p.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 0; i < n; i++) m.push(!i ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return x => { if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (x > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, a = t * t, b = a * t; return (2 * b - 3 * a + 1) * p[i][1] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * p[i + 1][1] + (b - a) * h * m[i + 1]; };
}
function car(k) {
  const WX = [-1.36, 1.38], R = .345, g = k.g;
  const top = track([[-2.22, .56], [-2.12, .82], [-1.75, .93], [-1, .94], [.8, .92], [1.35, .84], [1.95, .7], [2.2, .5]]), half = track([[-2.22, .58], [-2.05, .8], [-1.4, .9], [0, .91], [1.3, .9], [1.9, .8], [2.2, .52]]);
  const low = x => { let y = .2 + Math.max(0, Math.abs(x) - 1.85) * .38; for (const w of WX) { const d = Math.abs(x - w), r = R + .075; if (d < r) y = Math.max(y, .33 + Math.sqrt(r * r - d * d)); } return y; };
  const roof = track([[-1.8, .92], [-1.3, 1.2], [-.8, 1.4], [-.25, 1.45], [.25, 1.36], [.68, 1.13], [1.12, .88]]), cab = track([[-1.8, .7], [-1.1, .73], [0, .75], [.6, .73], [1.12, .74]]);
  const sec = (body, x, n) => { const p = []; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n, c = Math.cos(a), s = Math.sin(a); if (body) { const u = Math.sign(c) * Math.pow(Math.abs(c), .42), v = Math.pow(s, .55); p.push([x, lerp(low(x), top(x), v), half(x) * u * (1 - .1 * Math.pow(1 - v, 3))]); } else { const u = Math.sign(c) * Math.pow(Math.abs(c), .55), v = Math.pow(s, .62); p.push([x, lerp(.9, Math.max(roof(x), .905), v), cab(x) * u * (1 - .2 * v)]); } } return p; };
  const loft = (body, x0, x1, nx, n, rails, every, mat) => {
    const pos = [], idx = [], ln = []; for (let i = 0; i <= nx; i++) sec(body, lerp(x0, x1, i / nx), n).forEach(q => pos.push(...q)); const P = (i, j) => pos.slice((i * (n + 1) + j) * 3, (i * (n + 1) + j) * 3 + 3);
    for (let i = 0; i < nx; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    for (const i of every) for (let j = 0; j < n; j++) ln.push(...P(i, j), ...P(i, j + 1)); for (const r of rails) { const j = Math.round(r * n); for (let i = 0; i < nx; i++) ln.push(...P(i, j), ...P(i + 1, j)); }
    const m = new BufferGeometry(); m.setAttribute('position', new Float32BufferAttribute(pos, 3)); m.setIndex(idx); m.computeVertexNormals(); k.put(m, mat); const l = new BufferGeometry(); l.setAttribute('position', new Float32BufferAttribute(ln, 3)); g.add(new LineSegments(l, M.line));
  };
  loft(true, -2.22, 2.2, 160, 64, [0, .16, .84, 1], [0, 44, 80, 112, 160], M.tint); loft(false, -1.8, 1.12, 90, 48, [0, .3, .7, 1], [0, 30, 56, 90], M.glass);
  k.box(3.7, .07, 1.3, 0, .24, 0, M.dark, .03);
  for (const x of WX) { k.rod(V(x, R, -.7), V(x, R, .7), .035, M.steel); for (const z of [-.78, .78]) { const w = new Group(); w.position.set(x, R, z); g.add(w); const q = kit(w, null); q.put(new TorusGeometry(R - .075, .078, 18, 52), M.rubber); q.put(new CylinderGeometry(R - .12, R - .12, .1, 40, 1, true).rotateX(Math.PI / 2), M.steel); for (let i = 0; i < 5; i++) { const s = q.put(new RoundedBoxGeometry(.055, R - .13, .04, 2, .012), M.steel); const a = i / 5 * TAU; s.position.set(Math.sin(a) * .11, Math.cos(a) * .11, Math.sign(z) * .045); s.rotation.z = -a; } q.put(new CylinderGeometry(.045, .045, .11, 20).rotateX(Math.PI / 2), M.dark); } }
  for (const z of [-.34, .34]) for (const x of [.05, -.85]) { k.box(.46, .13, .46, x, .42, z, M.pad, .05); const b = k.box(.13, .56, .44, x - .27, .5, z, M.pad, .05); b.rotation.z = .18; }
  k.box(.16, .16, 1.3, .68, .74, 0, M.dark, .05); const sw = k.put(new TorusGeometry(.15, .018, 10, 32), M.rubber, .46, .86, .34); sw.rotation.set(0, Math.PI / 2, 0); sw.rotation.y = Math.PI / 2 - .25;
  k.box(.62, .3, .62, 1.42, .42, 0, M.steel, .06); for (let i = 0; i < 4; i++) k.box(.48, .04, .07, 1.42, .72, -.21 + i * .14, M.navy, .015);
  for (const z of [-.6, .6]) { const m = k.put(new SphereGeometry(.09, 24, 16), M.warm, 2.0, .64, z); m.scale.set(.5, .5, 1.7); const t = k.put(new SphereGeometry(.09, 20, 14), hdr(2, .16, .1), -2.1, .76, z); t.scale.set(.4, .4, 1.8); }
}

const CLOUD = std(0xdfe8ff, 0, .8);
const SCENES = {
  it: { yaw: .5, look: .95, r: 2.6, build(k) {
    k.plinth(4.9, 3.4); k.box(2.5, .02, 2.5, -.95, 0, -.15, M.dark, .005); for (const y of [0, 1.12]) { k.pane(2.5, 1.08, 2.5, -.95, y + .02, -.15); k.box(2.6, .06, 2.6, -.95, y + 1.08, -.15, y ? M.white : M.tint, .02); } for (const x of [-2.18, .28]) for (const z of [-1.38, 1.08]) k.box(.06, 2.2, .06, x, 0, z, M.steel, .01);
    k.desk(-1.55, .3, .2, 'log'); k.desk(-.4, .3, -.1, 'plc'); k.desk(-1.5, -.8, .2, 'mail'); k.desk(-.4, -.8, -.1, 'log');
    const f = new Group(); f.position.y = 1.18; k.g.add(f); const q = kit(f, null); q.desk(-1.5, -.2, .2, 'log'); q.desk(-.5, -.2, 0, 'mail'); k.box(.4, .22, .5, -1.6, 2.24, -.6, M.steel, .03); k.box(.4, .22, .5, -.6, 2.24, -.6, M.steel, .03);
    k.rack(.9, -.75, 1.6, -.15); k.rack(1.52, -.68, 1.6, -.15);
    k.box(1.5, .1, .4, 1.45, .3, .75, M.dark, .03); for (let i = 0; i < 10; i++) k.put(new CylinderGeometry(.028, .028, .36, 14).rotateX(Math.PI / 2), M.steel, .8 + i * .145, .42, .75); for (const x of [.8, 2.1]) for (const z of [.6, .9]) k.box(.05, .3, .05, x, 0, z, M.steel, .01);
    for (let i = 0; i < 3; i++) { k.box(.3, .28, .3, .92 + i * .5, .45, .75, i === 1 ? M.orange : M.navy, .03); k.box(.31, .285, .05, .92 + i * .5, .448, .75, M.white, .005); }
    return { route: [V(-2.5, .7, 1.75), V(-1.5, .84, .24), V(.95, 1.4, -.4), V(1.42, .66, .92), V(2.6, .8, 1.35)], pins: [1, 2, 3] };
  } },
  government: { low: [1], yaw: -.45, look: 1.32, r: 2.95, build(k) {
    k.plinth(5.2, 3.4); for (let i = 0; i < 3; i++) k.box(4.5 - i * .2, .08, 2.7 - i * .18, 0, i * .08, 0, M.stone, .02);
    for (const x of [-1.42, 1.42]) { k.pane(1.15, .95, 1.6, x, .24, -.1); k.box(1.28, .1, 1.76, x, 1.19, -.1, M.white, .02); for (let i = 0; i < 4; i++) k.box(.07, .95, .07, x - .5 + i * .335, .24, .74, M.white, .01); }
    k.pane(1.6, 1.15, 1.8, 0, .24, -.1); k.box(1.86, .12, 2.2, 0, 1.39, .02, M.white, .02); for (let i = 0; i < 6; i++) { const x = -.75 + i * .3; k.cyl(.058, .068, 1.05, x, .31, .98, M.white, 28); k.box(.17, .07, .17, x, .24, .98, M.white, .01); k.box(.17, .05, .17, x, 1.34, .98, M.white, .01); }
    k.cyl(.72, .74, .12, 0, 1.51, -.1, M.white, 64); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; k.cyl(.028, .028, .34, Math.cos(a) * .62, 1.63, -.1 + Math.sin(a) * .62, M.white, 14); } k.cyl(.68, .68, .07, 0, 1.97, -.1, M.white, 64);
    const d = k.put(new SphereGeometry(.62, 48, 24, 0, TAU, 0, Math.PI / 2), M.tint, 0, 2.04, -.1); d.scale.y = .92; for (let i = 0; i < 6; i++) { const t = k.put(new TorusGeometry(.62, .009, 8, 48, Math.PI), M.steel, 0, 2.04, -.1); t.rotation.y = i / 6 * Math.PI; t.scale.y = .92; } k.cyl(.09, .1, .16, 0, 2.6, -.1, M.white, 24); k.cyl(.012, .012, .42, 0, 2.74, -.1, M.steel, 10); k.box(.32, .19, .014, .17, 2.95, -.1, M.pad, .004);
    k.desk(-1.42, .1, .1, 'mail'); const L = [], u = new Group(); u.position.y = .24; k.g.children.slice(-1)[0].position.y = .24; k.g.add(u); const q = kit(u, L); q.rack(-.28, -.45, 1.0); q.rack(.32, -.45, 1.0); L.forEach(a => k.leds.push([a[0], a[1] + .24, a[2]])); k.box(.42, .16, .3, 1.42, .72, -.1, M.navy, .03); k.box(.5, .48, .4, 1.42, .24, -.1, M.dark, .03); for (let i = 0; i < 5; i++) k.leds.push([1.3 + i * .05, .8, .055]); for (const x of [1.3, 1.54]) k.rod(V(x, .88, -.15), V(x, 1.1, -.15), .01, M.steel);
    return { route: [V(-2.55, .7, 1.7), V(-1.42, 1.06, .06), V(.02, .92, -.1), V(1.42, .82, .06), V(2.6, 1.7, .9)], pins: [1, 2, 3] };
  } },
  energy: { yaw: .5, look: 1.1, r: 2.75, build(k) {
    k.plinth(5.3, 3.4);
    const pyl = (x, z) => { const w = y => lerp(.3, .06, Math.min(1, y / 1.9)); for (let i = 0; i < 8; i++) { const y0 = i * .3, y1 = y0 + .3, a = w(y0), b = w(y1), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let j = 0; j < 4; j++) { const p = c[j], n = c[(j + 1) % 4]; k.rod(V(x + p[0] * a, y0, z + p[1] * a), V(x + p[0] * b, y1, z + p[1] * b), .013); k.rod(V(x + p[0] * a, y0, z + p[1] * a), V(x + n[0] * b, y1, z + n[1] * b), .007); } } for (const y of [1.55, 1.9, 2.25]) { k.rod(V(x, y, z - .55), V(x, y, z + .55), .02); for (const d of [-.52, .52]) { k.rod(V(x, y + .14, z), V(x, y, z + d), .009); k.cyl(.028, .028, .13, x, y - .13, z + d, M.white, 14); } } };
    pyl(-2.1, -.6); pyl(.1, -1.05); for (const y of [1.42, 1.77, 2.12]) for (const d of [-.52, .52]) k.cable(V(-2.1, y, -.6 + d), V(.1, y, -1.05 + d), .14);
    for (const x of [-.55, .35]) { k.box(.6, .62, .5, x, .12, .55, M.navy, .04); k.box(.72, .1, .62, x, .02, .55, M.stone, .02); for (let i = 0; i < 5; i++) for (const z of [.26, .84]) k.box(.045, .5, .1, x - .22 + i * .11, .17, z, M.steel, .01); for (let i = 0; i < 3; i++) { const X = x - .18 + i * .18; for (let j = 0; j < 4; j++) k.cyl(.045, .05, .035, X, .74 + j * .055, .55, M.white, 20); k.cyl(.012, .012, .3, X, .74, .55, M.gold, 10); } k.put(new CylinderGeometry(.08, .08, .5, 24).rotateZ(Math.PI / 2), M.steel, x, .9, .32); }
    for (let i = 0; i < 3; i++) k.cable(V(-.37 + i * .02, 1.04, .55), V(.17, 1.04, .55), .05);
    k.pane(1.35, .95, 1.35, 1.75, .02, .1); k.box(1.45, .07, 1.45, 1.75, .97, .1, M.white, .02); k.desk(1.75, .1, -.1, 'plc'); k.box(.4, .8, .26, .98, 0, .55, M.dark, .02); for (let i = 0; i < 4; i++) k.leds.push([.87 + i * .06, .62, .69]);
    const tb = (x, z, h, a) => { k.cyl(.025, .05, h, x, 0, z, M.white, 24); k.box(.12, .1, .24, x, h - .04, z, M.white, .03); k.put(new SphereGeometry(.05, 20, 14), M.steel, x, h, z + .14); for (let i = 0; i < 3; i++) { const t = a + i / 3 * TAU, b = k.put(new RoundedBoxGeometry(.055, .62, .018, 2, .008), M.white, x + Math.sin(t) * .33, h + Math.cos(t) * .33, z + .14); b.rotation.z = -t; } }; tb(1.35, -1.2, 1.75, .3); tb(2.25, -1.15, 1.45, .9);
    return { route: [V(2.65, 1.5, 1.5), V(1.75, .82, .06), V(.98, .62, .7), V(.35, 1.0, .55), V(-.55, 1.0, .55)], pins: [1, 2, 3] };
  } },
  retail: { low: [1], yaw: -.5, look: .9, r: 2.5, build(k) {
    k.plinth(4.7, 3.3); k.box(3.1, .05, 2.3, -.35, 0, -.2, M.stone, .02); k.pane(2.9, 1.5, 2.1, -.35, .05, -.2); k.box(3.1, .1, 2.3, -.35, 1.55, -.2, M.white, .03);
    for (let i = 0; i < 10; i++) { const b = k.box(.3, .03, .4, -1.7 + i * .3, 1.42, 1.02, i % 2 ? M.white : M.orange, .008); b.rotation.x = .42; } k.box(1.7, .3, .08, -.35, 1.68, .88, M.navy, .03);
    { const b = new Group(); b.position.set(-.35, 1.83, .93); k.g.add(b); const q = kit(b, null); q.box(.16, .13, .02, 0, -.09, 0, M.white, .01); q.put(new TorusGeometry(.045, .011, 8, 24, Math.PI), M.white, 0, .04, 0); }
    for (let r = 0; r < 2; r++) { const z = -.95 + r * .7; k.box(1.5, 1.0, .06, -.95, .05, z - .12, M.steel, .01); for (let y = 0; y < 3; y++) { k.box(1.5, .03, .28, -.95, .2 + y * .33, z, M.white, .008); for (let i = 0; i < 7; i++) k.box(.13, .12 + (i * 7 % 4) * .025, .14, -1.57 + i * .205, .23 + y * .33, z, [M.navy, M.orange, M.pad, M.white, M.gold][(i + y * 2 + r) % 5], .015); } }
    k.box(.95, .55, .4, .5, .05, .35, M.wood, .03); k.box(1.0, .04, .46, .5, .6, .35, M.white, .015); k.screen(.34, .24, .42, .86, .34, 'mail'); k.box(.06, .1, .05, .42, .64, .3, M.steel, .01); const cr = k.box(.13, .035, .2, .8, .65, .42, M.dark, .012); cr.rotation.x = .2; k.box(.1, .006, .15, .8, .69, .47, M.gold, .003);
    k.rack(.6, -.85, 1.25); k.box(.42, .16, .3, 1.75, .85, -.35, M.navy, .03); k.box(.5, .85, .42, 1.75, 0, -.35, M.dark, .03); for (let i = 0; i < 5; i++) k.leds.push([1.63 + i * .05, .93, -.195]);
    { const c = new Group(); c.position.set(1.55, 0, .85); c.rotation.y = -.5; k.g.add(c); const q = kit(c, null); q.box(.5, .03, .34, 0, .28, 0, M.steel, .01); for (const x of [-.25, 0, .25]) for (const z of [-.17, .17]) q.rod(V(x, .3, z), V(x * 1.12, .56, z * 1.12), .009); for (const z of [-.19, .19]) q.rod(V(-.28, .56, z), V(.28, .56, z), .012); q.rod(V(-.28, .56, -.19), V(-.4, .66, -.19), .012); q.rod(V(-.28, .56, .19), V(-.4, .66, .19), .012); q.rod(V(-.4, .66, -.19), V(-.4, .66, .19), .016, M.orange); for (const x of [-.2, .2]) for (const z of [-.14, .14]) { q.rod(V(x, .28, z), V(x, .08, z), .01); q.put(new TorusGeometry(.04, .016, 8, 20), M.rubber, x, .055, z); } q.box(.18, .2, .18, -.08, .31, 0, M.orange, .02); q.box(.16, .14, .16, .12, .31, .04, M.white, .02); }
    return { route: [V(-.6, 2.35, -1.5), V(.6, .95, -.5), V(.42, .9, .38), V(1.75, .95, -.19), V(2.55, 1.7, -.6)], pins: [1, 2, 3] };
  } },
  education: { yaw: .48, look: 1.2, r: 2.8, build(k) {
    k.plinth(5.1, 3.3); k.box(4.3, .08, 2.4, 0, 0, -.2, M.stone, .02); for (const x of [-1.3, 1.3]) { k.pane(1.6, 1.15, 1.7, x, .08, -.3); k.prism([[-.88, 0], [.88, 0], [0, .42]], 1.86, x, 1.23, -.3, M.tint); for (let i = 0; i < 4; i++) k.box(.06, 1.15, .06, x - .76 + i * .507, .08, .56, M.white, .01); }
    k.box(.86, 2.1, .86, 0, .08, -.1, M.white, .03); k.box(1.0, .09, 1.0, 0, 2.18, -.1, M.stone, .02); const rf = k.put(new CylinderGeometry(0, .66, .62, 4), M.navy, 0, 2.58, -.1); rf.rotation.y = Math.PI / 4; k.cyl(.012, .012, .22, 0, 2.86, -.1, M.gold, 10);
    k.put(new CylinderGeometry(.27, .27, .05, 48).rotateX(Math.PI / 2), M.navy, 0, 1.75, .34); k.put(new CylinderGeometry(.23, .23, .055, 48).rotateX(Math.PI / 2), M.stone, 0, 1.75, .345); k.rod(V(0, 1.75, .38), V(0, 1.91, .38), .012, M.dark); k.rod(V(0, 1.75, .38), V(.1, 1.7, .38), .014, M.dark); k.box(.4, .72, .04, 0, .08, .335, M.wood, .02); for (let i = 0; i < 2; i++) k.box(1.1 - i * .2, .05, .3, 0, .03 + i * .04, .62 - i * .1, M.stone, .01);
    const u = new Group(); u.position.y = .08; k.g.add(u); const L = [], q = kit(u, L); q.desk(-1.55, .05, .1, 'mail'); q.desk(-1.0, -.75, .1, 'log'); q.rack(1.0, -.6, 1.0); q.rack(1.6, -.6, 1.0); L.forEach(a => k.leds.push([a[0], a[1] + .08, a[2]]));
    { const h = new Group(); h.position.set(.95, .14, 1.05); h.rotation.set(-.12, .35, .08); k.g.add(h); const c = kit(h, null); [[.44, M.navy], [.4, M.orange], [.42, M.pad]].forEach(([w, m], i) => { c.box(w, .08, .32, i * .015, -.13 + i * .085, 0, m, .012); c.box(w - .03, .055, .315, i * .015 + .02, -.118 + i * .085, .01, M.white, .004); }); c.cyl(.13, .15, .11, .02, .125, 0, M.dark, 36); const b = c.box(.44, .025, .44, .02, .235, 0, M.dark, .006); b.rotation.y = .6; c.rod(V(.02, .265, 0), V(.22, .262, .12), .008, M.gold); c.rod(V(.22, .262, .12), V(.23, .1, .13), .01, M.gold); }
    k.screen(.6, .38, 1.95, .62, .95, 'plc', -.2); k.box(.05, .42, .05, 1.95, 0, .93, M.steel, .01);
    return { route: [V(-2.6, .6, 1.5), V(-1.56, .9, .02), V(1.05, .72, -.24), V(1.95, .66, .98), V(2.6, 1.1, 1.4)], pins: [1, 2, 3] };
  } },
  banking: { yaw: .52, look: .98, r: 2.55, build(k) {
    k.plinth(4.5, 3.5); for (let i = 0; i < 3; i++) k.box(3.9 - i * .22, .09, 2.9 - i * .2, 0, i * .09, 0, M.stone, .02);
    k.pane(3.05, 1.34, 1.85, 0, .27, -.22); for (let i = 0; i < 6; i++) { const x = -1.42 + i * .568; k.box(.27, .07, .27, x, .27, .98, M.white, .015); const pr = []; for (let a = 0; a < 48; a++) { const t = a / 48 * TAU, r = .092 + .007 * Math.cos(t * 12); pr.push(new Vector2(Math.cos(t) * r, Math.sin(t) * r)); } const c = new ExtrudeGeometry(new Shape(pr), { depth: 1.12, bevelEnabled: false }).rotateX(-Math.PI / 2); k.put(c, M.white, x, .34, .98); k.box(.28, .08, .28, x, 1.46, .98, M.white, .015); }
    k.box(3.3, .13, 2.45, 0, 1.55, 0, M.white, .02); k.prism([[-1.66, 0], [1.66, 0], [0, .6]], 2.4, 0, 1.68, 0, M.tint); k.box(3.42, .05, .1, 0, 1.68, 1.2, M.white, .02);
    const em = k.put(new CylinderGeometry(.19, .19, .05, 40).rotateX(Math.PI / 2), M.navy, 0, 1.9, 1.22); em.castShadow = false; const rs = new Mesh(new PlaneGeometry(.34, .34), new MeshBasicMaterial({ map: screenTex('rupee', 256, 256), transparent: true })); rs.position.set(0, 1.9, 1.252); k.g.add(rs);
    k.box(2.95, .02, 1.75, 0, .27, -.22, M.dark, .005); const f = new Group(); f.position.y = .28; k.g.add(f); const q = kit(f, null); q.desk(-1.02, .2, .15, 'mail'); q.desk(-1.02, -.7, .15, 'log');
    const L = []; const rk = kit(f, L); rk.rack(-.02, -.62, 1.14); rk.rack(.56, -.62, 1.14); L.forEach(p => k.leds.push([p[0], p[1] + .28, p[2]]));
    const vx = 1.17, vy = .86, vz = -.3; const d = new Group(); d.position.set(vx, vy, vz); d.rotation.y = -.25; k.g.add(d); const v = kit(d, null); v.box(.66, 1.12, .5, 0, -.58, -.3, M.dark, .04); v.put(new CylinderGeometry(.33, .33, .11, 56).rotateX(Math.PI / 2), M.steel); v.put(new TorusGeometry(.33, .035, 16, 64), M.steel, 0, 0, .04); v.put(new TorusGeometry(.13, .018, 12, 40), M.gold, 0, 0, .13); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; v.put(new CylinderGeometry(.022, .022, .05, 14).rotateX(Math.PI / 2), M.gold, Math.cos(a) * .25, Math.sin(a) * .25, .07); } for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI; v.rod(V(Math.cos(a) * .13, Math.sin(a) * .13, .13), V(-Math.cos(a) * .13, -Math.sin(a) * .13, .13), .013, M.gold); }
    return { route: [V(-2.1, .5, 1.9), V(-1.02, 1.05, .14), V(.27, 1.0, -.2), V(1.17, .9, -.12)], pins: [1, 2, 3] };
  } },
  factory: { low: [1], yaw: -.55, look: .9, r: 2.7, build(k) {
    k.plinth(5, 3.6); k.box(3, .02, 2.2, .35, 0, -.1, M.dark, .005); k.pane(3, 1.05, 2.2, .35, .01, -.1); for (const x of [-1.15, -.15, .85, 1.85]) for (const z of [-1.2, 1]) k.box(.05, 1.06, .05, x, 0, z, M.steel, .01);
    for (let i = 0; i < 3; i++) k.prism([[-.5, 0], [.5, 0], [.5, .46]], 2.2, -.65 + i, 1.06, -.1, M.tint);
    k.cyl(.12, .19, 2.2, -1.95, 0, -1.0, M.stone); for (const y of [1.55, 1.95]) k.cyl(.158, .158, .09, -1.95, y, -1.0, hdr(1.5, .3, .2)); for (const z of [-.15, .75]) { k.cyl(.33, .33, .85, -1.95, .08, z, M.steel, 56); const d = k.put(new SphereGeometry(.33, 40, 16, 0, TAU, 0, Math.PI / 2), M.steel, -1.95, .93, z); d.scale.y = .45; for (const y of [.25, .55, .8]) k.put(new TorusGeometry(.333, .012, 8, 56).rotateX(Math.PI / 2), M.navy, -1.95, y, z); k.rod(V(-1.62, .3, z), V(-1.15, .3, z), .035, M.orange); }
    k.box(2.5, .1, .42, .4, .3, .55, M.dark, .03); for (let i = 0; i < 17; i++) k.put(new CylinderGeometry(.03, .03, .38, 14).rotateX(Math.PI / 2), M.steel, -.76 + i * .145, .42, .55); for (const x of [-.7, .4, 1.5]) for (const z of [.4, .7]) k.box(.05, .3, .05, x, 0, z, M.steel, .01); for (let i = 0; i < 5; i++) k.box(.24, .2, .24, -.56 + i * .5, .45, .55, i % 2 ? M.navy : M.wood, .02);
    for (const [x, s] of [[.02, 1], [1.05, -1]]) { const a = V(x, .2, .02), b = V(x - .06 * s, .66, .06), c = V(x + .22 * s, .92, .34), e = V(x + .3 * s, .72, .52); k.cyl(.16, .2, .1, x, 0, .02, M.dark); k.cyl(.12, .14, .12, x, .1, .02, M.orange); k.rod(a, b, .06, M.orange); k.rod(b, c, .048, M.orange); k.rod(c, e, .032, M.steel); for (const p of [b, c]) k.put(new SphereGeometry(.078, 24, 16), M.dark, p.x, p.y, p.z); k.box(.12, .03, .05, e.x, e.y - .05, e.z, M.dark, .01); }
    k.box(.5, 1.02, .3, -.72, 0, -.95, M.navy, .025); k.screen(.34, .24, -.72, .74, -.79, 'plc'); for (let i = 0; i < 4; i++) k.leds.push([-.86 + i * .09, .5, -.79]);
    k.desk(.45, -.78, 0, 'log'); k.box(.3, .5, .2, 1.55, .3, -.98, M.dark, .02); k.rod(V(1.62, .8, -.98), V(1.62, 1.02, -.98), .012); for (let i = 0; i < 5; i++) k.leds.push([1.46 + i * .045, .66, -.875]);
    return { route: [V(2.35, 1.65, -1.55), V(1.55, .7, -.86), V(.45, .82, -.82), V(-.72, .78, -.76)], pins: [1, 2, 3] };
  } },
  hospital: { yaw: .55, look: .85, r: 2.6, build(k) {
    k.plinth(4.9, 3.5); const pr = [[.4, -.4], [.42, -.47], [.52, -.52], [.8, -.52], [.95, -.46], [1.0, -.34], [1.0, .34], [.95, .46], [.8, .52], [.52, .52], [.42, .47], [.4, .4], [.4, -.4]].map(p => new Vector2(...p));
    k.put(new LatheGeometry(new CatmullCurve2(pr), 96).rotateX(Math.PI / 2), M.white, -.7, 1.05, -.35); k.put(new TorusGeometry(.43, .014, 10, 96), M.cyan, -.7, 1.05, .16); k.put(new TorusGeometry(.97, .012, 10, 110), hdr(.2, .7, 1.5), -.7, 1.05, .0); k.box(1.7, .16, .9, -.7, 0, -.35, M.white, .05); k.screen(.3, .12, -.7, 1.87, .19, 'log');
    k.box(.42, .62, 1.0, -.7, 0, 1.0, M.white, .06); k.box(.56, .07, 2.3, -.7, .66, .65, M.white, .03); k.box(.48, .06, 2.15, -.7, .73, .65, M.pad, .03); k.box(.36, .08, .26, -.7, .78, -.2, M.white, .04);
    k.pane(.03, 1.7, 1.9, .32, 0, -.3); k.desk(1.05, .7, -.35, 'scan'); k.rack(1.0, -1.0, 1.55); k.rack(1.62, -1.0, 1.55); k.box(.42, .16, .3, 1.62, 1.6, -1.0, M.navy, .03); for (let i = 0; i < 6; i++) k.leds.push([1.48 + i * .05, 1.68, -.845]); for (const x of [1.5, 1.74]) k.rod(V(x, 1.76, -1.05), V(x, 2.05, -1.05), .012, M.dark);
    return { route: [V(2.1, .35, 1.7), V(1.04, .84, .66), V(1.0, 1.05, -.6), V(1.62, 1.72, -.82), V(2.3, 2.15, -.7)], pins: [1, 2, 3] };
  } },
  automotive: { yaw: .72, look: .7, r: 2.4, build(k) {
    k.plinth(5.1, 2.7); car(k); const N = { ant: V(-.95, 1.42, 0), screen: V(.58, .95, 0), gate: V(.62, .56, 0), door: V(-.05, .72, .86) };
    const fin = k.box(.24, .1, .05, N.ant.x, 1.4, 0, M.dark, .02); fin.rotation.z = -.2; k.screen(.4, .22, .585, .95, 0, 'log', -Math.PI / 2); k.box(.26, .1, .3, N.gate.x, .5, 0, M.navy, .02); k.box(.12, .1, .06, N.door.x, .67, .85, M.navy, .02); k.box(.2, .07, .24, -.35, .4, -.05, M.navy, .02); for (let i = 0; i < 4; i++) k.leds.push([.54 + i * .05, .59, .155]);
    k.cable(N.gate, V(1.3, .5, .1), .04); k.cable(V(-.35, .44, 0), N.door, .02);
    return { route: [V(-2.1, 2.15, -.6), N.ant, N.screen, N.gate, V(-.35, .47, .05), N.door], pins: [1, 3, 5] };
  } },
  police: { low: [0], yaw: -.62, look: 1.42, r: 2.65, build(k) {
    k.plinth(3.4, 3.4); const W = 1.36, H = 2.74, Y = 1.5, rr = (w, h, r) => { const s = new Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
    const plate = (z, d, w, h, r, mat, line) => { const e = new ExtrudeGeometry(rr(w, h, r), { depth: d, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 3, curveSegments: 16 }); k.put(e, mat, 0, Y, z); if (line) k.edge(new ExtrudeGeometry(rr(w, h, r), { depth: d, bevelEnabled: false, curveSegments: 16 }), 0, Y, z); };
    plate(.8, .035, W, H, .2, M.dark); const sc = new Mesh(new PlaneGeometry(W - .1, H - .12), new MeshBasicMaterial({ map: screenTex('phone', 560, 1160) })); sc.position.set(0, Y, .852); k.g.add(sc); plate(.93, .012, W, H, .2, M.glass, true);
    plate(.02, .05, W - .02, H - .02, .19, M.steel); k.box(.74, 1.24, .1, -.22, .3, .13, M.navy, .04); k.box(1.16, 1.02, .04, 0, 1.68, .1, std(0x0f5a4c, .2, .5), .02);
    for (const [x, y, w, h, m] of [[-.3, 2.2, .36, .36, M.dark], [.24, 2.24, .3, .24, M.steel], [.3, 1.84, .34, .28, M.dark], [-.34, 1.8, .22, .2, M.steel], [-.05, 1.76, .14, .24, M.dark]]) k.box(w, h, .05, x, y, .14, m, .012); for (let i = 0; i < 18; i++) k.box(.035, .02, .02, -.5 + (i % 9) * .125, 2.62 - Math.floor(i / 9) * .1, .13, M.gold, .003); k.box(.4, .3, .05, .38, .5, .11, M.steel, .02); k.box(.34, .4, .05, .38, .95, .11, M.dark, .02);
    plate(-.78, .05, W, H, .2, M.navy); for (const y of [2.52, 2.14]) { k.put(new CylinderGeometry(.17, .17, .09, 44).rotateX(Math.PI / 2), M.steel, -.38, y, -.82); k.put(new CylinderGeometry(.12, .12, .1, 40).rotateX(Math.PI / 2), M.rubber, -.38, y, -.84); }
    for (const [x, y] of [[-.6, .2], [.6, .2], [-.6, 2.8], [.6, 2.8]]) k.rod(V(x, y, -.72), V(x, y, .8), .006, M.steel);
    return { route: [V(1.75, 2.75, 1.9), V(.36, 1.98, .9), V(.3, 1.98, .2), V(-.3, 2.38, .2)], pins: [1, 2, 3] };
  } },
  cloud: { yaw: .5, look: .98, r: 2.7, build(k) {
    k.plinth(5.2, 3.2); for (let i = 0; i < 5; i++) k.rack(-.85 + i * .63, -.45, 1.7); k.box(3.3, .06, .3, .41, 1.86, -.5, M.steel, .02); for (let i = 0; i < 5; i++) k.rod(V(-.85 + i * .63, 1.7, -.5), V(-.85 + i * .63, 1.88, -.5), .02, M.navy);
    const tx = -1.95, w = y => lerp(.4, .05, y / 2.6); for (let i = 0; i < 9; i++) { const y0 = i * .28, y1 = y0 + .28, a = w(y0), b = w(y1), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let j = 0; j < 4; j++) { const s = c[j], n = c[(j + 1) % 4]; k.rod(V(tx + s[0] * a, y0, s[1] * a), V(tx + s[0] * b, y1, s[1] * b), .014); k.rod(V(tx + s[0] * a, y0, s[1] * a), V(tx + n[0] * b, y1, n[1] * b), .008); k.rod(V(tx + s[0] * b, y1, s[1] * b), V(tx + n[0] * b, y1, n[1] * b), .008); } }
    k.rod(V(tx, 2.52, 0), V(tx, 2.85, 0), .012); k.put(new SphereGeometry(.035, 16, 12), hdr(3, .3, .2), tx, 2.87, 0); for (const [y, s] of [[1.75, 1], [2.1, -1]]) { const d = k.put(new SphereGeometry(.22, 32, 12, 0, TAU, 0, .95), std(0xc9d6f2, .1, .4, { side: DoubleSide }), tx, y, s * .32); d.rotation.x = s > 0 ? -Math.PI / 2 : Math.PI / 2; }
    k.desk(.3, .95, .1, 'log'); for (const [x, y, z, r] of [[1.35, 2.35, -.4, .3], [1.65, 2.28, -.4, .24], [1.05, 2.27, -.4, .23], [1.38, 2.22, -.25, .22]]) k.put(new SphereGeometry(r, 32, 20), CLOUD, x, y, z);
    return { route: [V(-1.25, 2.6, 1.5), V(-.85, 1.28, -.06), V(.41, .92, -.06), V(1.67, 1.28, -.06), V(2.55, 2.0, .6)], pins: [1, 2, 3] };
  } }
};
/* smooth closed profile for the scanner */
class CatmullCurve2 extends Array { constructor(p) { const c = new CatmullRomCurve3(p.map(q => new Vector3(q.x, q.y, 0)), false, 'catmullrom', .3).getPoints(90); super(); for (const q of c) this.push(new Vector2(q.x, q.y)); } static get [Symbol.species]() { return Array; } }

export function start(host, pinEls, onStep) {
  const canvas = host.querySelector('canvas'), renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = NoToneMapping; if ('useLegacyLights' in renderer) renderer.useLegacyLights = false; else renderer.physicallyCorrectLights = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFSoftShadowMap;
  const scene = new Scene(), cam = new PerspectiveCamera(26, 1, .5, 60), world = new Group(); scene.background = new Color(BG); scene.add(world);
  const pm = new PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
  const key = new DirectionalLight(0xffffff, 2.1); key.position.set(3.5, 6.5, 4.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -3.6, right: 3.6, top: 3.8, bottom: -3, near: 1, far: 16 }); key.shadow.radius = 5; key.shadow.bias = -.0004; key.shadow.normalBias = .02; scene.add(key);
  const rimA = new DirectionalLight(0x4f8bff, 2.4); rimA.position.set(-5, 3, -4); scene.add(rimA); const rimB = new DirectionalLight(0x7fe0ff, .9); rimB.position.set(5, 2, -5); scene.add(rimB);
  const pool = new Mesh(new CircleGeometry(1, 64), new MeshBasicMaterial({ map: glow(), transparent: true, depthWrite: false, opacity: .75, blending: AdditiveBlending })); pool.rotation.x = -Math.PI / 2; pool.scale.setScalar(5.2); pool.position.y = -.16; scene.add(pool);
  const comp = new EffectComposer(renderer, new WebGLRenderTarget(2, 2, { type: HalfFloatType, samples: 4 })); comp.addPass(new RenderPass(scene, cam)); const bloom = new UnrealBloomPass(new Vector2(2, 2), .38, .35, .85); comp.addPass(bloom); comp.addPass(new ShaderPass(FINISH));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, built = {}, dummy = new Object3D(), col = new Color();
  let cur = null, yaw = 0, goal = 0, sway = 0, raf = 0, last = 0, seen = false, drag = null, held = false, t = 0, intro = 1, step = -1, blink = 0;
  function glow() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, 'rgba(48,104,240,.75)'); g.addColorStop(.5, 'rgba(24,62,160,.28)'); g.addColorStop(1, 'rgba(8,26,70,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); const q = new CanvasTexture(c); q.encoding = sRGBEncoding; return q; }
  function make(name) {
    const S = SCENES[name], g = new Group(), leds = [], k = kit(g, leds); k.leds = leds; const r = S.build(k);
    let li = null; if (leds.length) { li = new InstancedMesh(new BoxGeometry(.018, .018, .012), new MeshBasicMaterial(), leds.length); leds.forEach((p, i) => { dummy.position.set(...p); dummy.updateMatrix(); li.setMatrixAt(i, dummy.matrix); li.setColorAt(i, led(i, 0)); }); g.add(li); }
    const curve = new CatmullRomCurve3(r.route, false, 'catmullrom', .25), n = r.route.length - 1, L = curve.getLengths(600), frac = r.pins.map(i => L[Math.round(i / n * 600)] / L[600]);
    const tube = (rad, mat, ord) => { const m = new Mesh(new TubeGeometry(curve, 260, rad, 12), mat.clone()); m.material.depthTest = false; m.material.transparent = true; m.renderOrder = ord; m.userData.n = m.geometry.index.count; g.add(m); return m; };
    const red = tube(.011, M.red, 10), blue = tube(.0145, M.blue, 11), head = new Mesh(new SphereGeometry(.05, 20, 14), M.pulse.clone()); head.material.depthTest = false; head.material.transparent = true; head.renderOrder = 13; g.add(head);
    const balls = r.pins.map(i => { const m = new Mesh(new SphereGeometry(.042, 20, 14), M.red.clone()); m.material.depthTest = false; m.material.transparent = true; m.renderOrder = 12; m.position.copy(r.route[i]); g.add(m); return m; });
    g.visible = false; world.add(g); return { S, g, li, leds, curve, frac, red, blue, head, balls, at: r.pins.map(i => r.route[i]) };
  }
  function led(i, k) { const v = Math.sin(i * 12.9898 + k * 7.233) * 43758.5, f = v - Math.floor(v); return f > .55 ? col.setRGB(.25, 1.5, 2.2) : f > .5 ? col.setRGB(2.2, 1.2, .2) : col.setRGB(.05, .16, .32); }
  const range = (m, f) => m.geometry.setDrawRange(0, Math.round(m.userData.n * Math.max(0, Math.min(1, f)) / 6) * 6);
  /* timeline: 0-2.4s the attack runs; then each piece of evidence is reached in turn; then it rests and repeats */
  const T0 = 2.4, TS = 1.5, REST = 7;
  function route(time) {
    const c = cur, end = T0 + .5 + TS * 3; let a = 1, b = 0, s = 0;
    if (time < T0) { a = time / T0; a = a * a * (3 - 2 * a); } else { const q = (time - T0 - .5) / TS; for (let i = 0; i < 3; i++) if (q > i) { const f = Math.min(1, (q - i) / .55), e = 1 - Math.pow(1 - f, 3); b = lerp(i ? c.frac[i - 1] : 0, c.frac[i], e); if (f >= 1) s = i + 1; } if (s === 3 && c.frac[2] < .97) b = lerp(c.frac[2], 1, Math.min(1, Math.max(0, (q - 2.6) / .5))); }
    range(c.red, a); range(c.blue, b); const h = time < T0 ? a : b; c.head.visible = time < end && h > 0; c.head.position.copy(c.curve.getPointAt(Math.min(1, h))); c.head.material.color.copy(time < T0 ? M.pulse.color : M.cyan.color);
    c.balls.forEach((m, i) => { m.visible = a >= c.frac[i] - .01; m.material.color.copy(i < s ? M.blue.color : M.red.color); pinEls[i].classList.toggle('in', m.visible); pinEls[i].classList.toggle('on', i < s); });
    if (s !== step) { step = s; onStep(s); } return time > end + REST;
  }
  function show(name) { if (cur) cur.g.visible = false; cur = built[name] || (built[name] = make(name)); cur.g.visible = true; goal = cur.S.yaw; yaw = still ? goal : goal - .8; intro = still ? 1 : 0; t = still ? 99 : -.35; step = -1; size(); }
  function draw(now) {
    raf = 0; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!cur) return; t += still ? 0 : dt; sway += dt;
    yaw = still ? goal : yaw + (goal - yaw) * Math.min(1, dt * 3); intro = Math.min(1, intro + dt * 1.3); const e = 1 - Math.pow(1 - intro, 4); world.rotation.y = -yaw + (still || drag ? 0 : Math.sin(sway * .35) * .07); world.position.y = lerp(-.5, 0, e); world.scale.setScalar(lerp(.86, 1, e));
    if (route(Math.max(0, t)) && !still) t = 0; blink += dt; if (cur.li && blink > .18 && !still) { blink = 0; const n = cur.leds.length, k = Math.floor(sway * 5); for (let i = 0; i < Math.ceil(n * .12); i++) { const j = Math.floor(Math.random() * n); cur.li.setColorAt(j, led(j, k)); } cur.li.instanceColor.needsUpdate = true; }
    comp.render();
    const w = host.clientWidth, h = host.clientHeight; pinEls.forEach((el, i) => { const p = cur.at[i].clone(); cur.g.localToWorld(p); p.project(cam); const X = (p.x + 1) / 2 * w; el.classList.toggle('left', X > w - 190); el.classList.toggle('low', !!cur.S.low && cur.S.low.includes(i)); el.style.transform = `translate(${X.toFixed(1)}px,${((1 - p.y) / 2 * h).toFixed(1)}px)`; });
    if (seen && !document.hidden && !still && !held) wake();
  }
  function wake() { if (!raf) raf = requestAnimationFrame(draw); }
  function size() { const w = host.clientWidth, h = host.clientHeight; if (!w || !cur) return; const pr = Math.min(devicePixelRatio, w < 700 ? 2 : 1.6); renderer.setPixelRatio(pr); renderer.setSize(w, h, false); comp.setPixelRatio(pr); comp.setSize(w, h); bloom.setSize(w * pr / 2, h * pr / 2); cam.aspect = w / h; const S = cur.S, d = Math.max(S.r * 3.75, S.r * 4.9 / cam.aspect); cam.position.set(0, S.look + d * .31, d * .96); cam.lookAt(0, S.look - .2, 0); cam.updateProjectionMatrix(); wake(); }
  new ResizeObserver(size).observe(host);
  new IntersectionObserver(q => { const was = seen; seen = q[0].isIntersecting; if (seen) { if (!was && t > 0 && !still && step < 1) t = 0; last = performance.now(); wake(); } }).observe(host);
  document.addEventListener('visibilitychange', () => { last = performance.now(); wake(); });
  canvas.addEventListener('pointerdown', q => { drag = [q.clientX, goal]; canvas.setPointerCapture(q.pointerId); });
  canvas.addEventListener('pointermove', q => { if (drag) { goal = drag[1] - (q.clientX - drag[0]) * .008; wake(); } });
  for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { drag = null; });
  canvas.addEventListener('keydown', q => { const s = { ArrowLeft: .25, ArrowRight: -.25 }[q.key]; if (s) { q.preventDefault(); goal += s; wake(); } });
  return { show, still, hold(v) { held = v; last = performance.now(); wake(); } };
}
