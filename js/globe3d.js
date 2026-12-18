// ==========================================================
// Globe 3D (Three.js) cho mode Globe của Home hero.
// · Ảnh hiện ra: tia mọc từ tâm, ảnh đi theo đầu tia (3 kiểu: burst / pop / fade).
//   reveal = "scroll": cuộn xuống để "bung" khối, cuộn lên thì thu lại (scrub).
//   reveal = "auto":   tự bung khi vào mode Globe, cuộn chỉ để xoay.
// · Cuộn tiếp → khối xoay quanh trục dọc, có quán tính; cuộn nhanh thì
//   khối nghiêng theo và tia giãn ra một chút.
// · Chiều sâu: ảnh phía sau nhỏ + mờ, ảnh gần chính diện to lên (focus).
// · Không chạy được WebGL / module → giữ ảnh globe tĩnh (fallback).
// Chỉnh thử ở globe-lab.html, bấm "Copy config" rồi dán đè CONFIG dưới đây.
// ==========================================================
import * as THREE from "three";

const CONFIG = {
  // --- Ảnh xuất hiện ---
  reveal: "auto",         // "auto" = tự bung ngay khi vào Globe | "scroll"
  revealDistance: 300,    // px cuộn để bung hết (reveal = scroll)
  autoDuration: 1.6,      // giây bung hết (reveal = auto)
  appear: "fade",         // "burst" | "pop" | "fade"
  order: "random",        // "length" (tia ngắn trước) | "random" | "sweep" (trên → dưới)
  stagger: 0.3,           // 0 = tất cả cùng lúc, 0.9 = lần lượt rất rõ
  // --- Xoay ---
  spinSeconds: 80,        // tự xoay 1 vòng (0 = không tự xoay)
  scrollSpin: 300,        // độ xoay cho mỗi 1000px cuộn
  smooth: 940,            // ms — quán tính, càng lớn càng trôi lâu
  baseTilt: 12,           // độ nghiêng trục xoay
  tiltMax: 8,             // độ nghiêng thêm khi cuộn nhanh
  stretch: 0.13,           // tia giãn thêm khi cuộn nhanh (0.1 = 10%)
  // --- Bung ra (cuộn xuống tiếp: khối nở ra như hoa bồ công anh, cuộn lên thì thu về globe) ---
  blowDistance: 700,      // px cuộn để bung hết (0 = tắt)
  blowScale: 1.25,        // khối nở rộng gấp bấy nhiêu lần khi bung hết
  blowDepth: 0.34,        // khối trôi về phía camera bấy nhiêu (0 = chỉ nở ngang, cao thì ảnh lướt qua người xem)
  blowStagger: 0,         // 0 = cả khối bung cùng lúc, 0.9 = từng ảnh rời đi lần lượt
  // --- Chiều sâu ---
  depthFade: 1,           // độ đậm ảnh ở phía sau (1 = không mờ)
  depthScale: 1,          // cỡ ảnh ở phía sau (1 = không nhỏ đi, để phối cảnh lo)
  frontFocus: 1,          // ảnh gần chính diện to lên bấy nhiêu lần (1 = tắt)
  // --- Khung ảnh (px ở mặt phẳng tâm; ảnh fill vào khung, thừa thì cắt) ---
  thumbPortrait: 64,      // cao khung ảnh dọc
  portraitAspect: 0.78,   // rộng/cao của khung dọc
  thumbLandscape: 53,     // cao khung ảnh ngang
  landscapeAspect: 1.5,   // rộng/cao của khung ngang
  lineOpacity: 0.25,
};
const cfg = { ...CONFIG };

// ---- Danh sách ảnh: thay bằng thumbnail thật ----
const WORKS = [
  "assets/images/home/work-01.png",
  "assets/images/home/work-02.png",
  "assets/images/home/work-03.png",
  "assets/images/home/work-04.png",
  "assets/images/home/work-05.png",
  "assets/images/home/work-06.png",
];
const COUNT = 120;

// ---- Tiện ích ----
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t) => {
  const c1 = 1.4, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const smoothstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function init() {
  const hero = document.querySelector(".hero");
  const box = hero?.querySelector(".hero__globe");
  const canvas = box?.querySelector(".hero__globe-canvas");
  if (!canvas) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  box.classList.add("is-3d");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 10000);
  const tilt = new THREE.Group();
  const spin = new THREE.Group();
  tilt.add(spin);
  scene.add(tilt);

  // ---- 120 điểm trên mặt cầu (Fibonacci + nhiễu) ----
  const rand = mulberry32(17);
  const golden = Math.PI * (3 - Math.sqrt(5));
  const items = Array.from({ length: COUNT }, (_, i) => {
    const y = 1 - ((i + 0.5) / COUNT) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = i * golden + (rand() - 0.5) * 0.6;
    const dir = new THREE.Vector3(Math.cos(a) * r, y + (rand() - 0.5) * 0.12, Math.sin(a) * r).normalize();
    // Ảnh nằm trên vỏ cầu, dày một chút cho đỡ trùng nhau — mọi ảnh cùng cỡ
    const len = 0.86 + rand() * 0.14;
    return { dir, len, rnd: rand(), size: 1, work: i % WORKS.length };
  });
  // Thứ tự xuất hiện 0..1 theo cfg.order
  function computeOrder() {
    items.forEach((it) => {
      if (cfg.order === "random") it.order = it.rnd;
      else if (cfg.order === "sweep") it.order = (1 - it.dir.y) / 2;
      else it.order = it.rnd;
    });
  }
  computeOrder();

  // ---- Tia: LineSegments, màu từng đỉnh để mờ theo chiều sâu ----
  const linePos = new Float32Array(COUNT * 6);
  const lineCol = new Float32Array(COUNT * 6);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute("position", new THREE.BufferAttribute(linePos, 3));
  lineGeo.setAttribute("color", new THREE.BufferAttribute(lineCol, 3));
  const lineMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
  spin.add(new THREE.LineSegments(lineGeo, lineMat));
  const fg = new THREE.Color(), bg = new THREE.Color(), mix = new THREE.Color();

  // ---- Ảnh: mỗi sprite một material (để mờ riêng), dùng chung texture ----
  // Ảnh dọc vào khung dọc, ảnh ngang vào khung ngang, phần thừa bị cắt (fill, không méo).
  const loader = new THREE.TextureLoader();
  const nat = WORKS.map(() => 1);       // tỉ lệ gốc rộng/cao
  const texes = WORKS.map(() => null);
  const frames = WORKS.map(() => 1);    // tỉ lệ khung đang dùng
  const heights = WORKS.map(() => 1);   // cao khung (px ở mặt phẳng tâm)
  function fitFrames() {
    WORKS.forEach((_, w) => {
      const a = nat[w];
      const portrait = a < 1;
      const frame = portrait ? cfg.portraitAspect : cfg.landscapeAspect;
      frames[w] = frame;
      heights[w] = portrait ? cfg.thumbPortrait : cfg.thumbLandscape;
      const tex = texes[w];
      if (!tex) return;
      if (a > frame) { tex.repeat.set(frame / a, 1); tex.offset.set((1 - frame / a) / 2, 0); }
      else { tex.repeat.set(1, a / frame); tex.offset.set(0, (1 - a / frame) / 2); }
      tex.needsUpdate = true;
    });
  }
  items.forEach((it) => {
    it.mat = new THREE.SpriteMaterial({ color: 0xffffff, transparent: true, depthWrite: false });
    it.sprite = new THREE.Sprite(it.mat);
    it.sprite.scale.setScalar(0);
    spin.add(it.sprite);
  });
  WORKS.forEach((src, w) => {
    loader.load(src, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      nat[w] = tex.image.width / tex.image.height;
      texes[w] = tex;
      fitFrames();
      items.forEach((it) => { if (it.work === w) { it.mat.map = tex; it.mat.needsUpdate = true; } });
    });
  });
  fitFrames();

  // ---- Kích thước: 1 đơn vị = 1px CSS ở mặt phẳng tâm ----
  let radius = 400, thumbScale = 1;
  function resize() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.set(0, 0, h / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.updateProjectionMatrix();
    radius = Math.min(h * 0.46, w * (w < 768 ? 0.4 : 0.27));
    thumbScale = Math.min(1, Math.max(0.55, radius / 389));
  }
  new ResizeObserver(resize).observe(box);

  // ---- Cuộn ảo (hero cao 100vh nên không cuộn trang) ----
  let target = 0, pos = 0, vel = 0;      // px
  let startedAt = performance.now(), last = 0, autoAngle = 0, tiltNow = 0; // mở thẳng #globe cũng bung từ đầu
  const active = () => hero.dataset.view === "globe";
  const minPos = () => (cfg.reveal === "scroll" || cfg.blowDistance > 0 ? 0 : -Infinity);
  const move = (dy) => {
    target = Math.max(minPos(), target + dy);
  };

  hero.addEventListener("wheel", (e) => {
    if (!active() || e.ctrlKey) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
    move(e.deltaY * unit);
  }, { passive: false });
  let touchY = null;
  hero.addEventListener("touchstart", (e) => {
    if (active() && e.touches.length === 1) touchY = e.touches[0].clientY;
  }, { passive: true });
  hero.addEventListener("touchmove", (e) => {
    if (touchY === null || !active()) return;
    e.preventDefault();
    const y = e.touches[0].clientY;
    move((touchY - y) * 2);
    touchY = y;
  }, { passive: false });
  hero.addEventListener("touchend", () => { touchY = null; });
  addEventListener("keydown", (e) => {
    if (!active() || e.target.closest("input, textarea, [contenteditable]")) return;
    if (e.key === "ArrowDown" || e.key === "PageDown") { e.preventDefault(); move(200); }
    if (e.key === "ArrowUp" || e.key === "PageUp") { e.preventDefault(); move(-200); }
  });

  // ---- Vòng lặp ----
  const tmp = new THREE.Vector3();
  const world = new THREE.Vector3();

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    const still = reduceMotion.matches;

    // Cuộn mượt + vận tốc
    const k = still ? 1 : 1 - Math.exp(-(dt * 1000) / Math.max(1, cfg.smooth));
    const prev = pos;
    pos += (target - pos) * k;
    if (Math.abs(target - pos) < 0.05) pos = target;
    const v = dt ? (pos - prev) / dt : 0;              // px/s
    vel += (v - vel) * Math.min(1, dt * 10);
    const speed = still ? 0 : Math.max(-1, Math.min(1, vel / 2500));

    // Tiến độ bung 0..1
    let P;
    if (still) P = 1;
    else if (cfg.reveal === "scroll") P = clamp01(pos / cfg.revealDistance);
    else P = clamp01((now - startedAt) / 1000 / cfg.autoDuration);
    // Xoay ngay từ lần cuộn đầu (cả lúc đang bung), không chờ bung xong
    const spinPos = pos;

    // Tiến độ "bung bồ công anh" 0..1 — cuộn tiếp sau khi khối đã hiện xong
    const blowFrom = cfg.reveal === "scroll" ? cfg.revealDistance : 0;
    const B = cfg.blowDistance > 0 ? clamp01((pos - blowFrom) / cfg.blowDistance) : 0;
    const bst = Math.min(0.95, cfg.blowStagger);
    const zCam = camera.position.z;
    // Cả khối trôi về phía camera: ảnh to dần rồi lướt qua người xem
    tilt.position.z = zCam * cfg.blowDepth * Math.pow(B, 1.6);

    // Góc xoay = tự xoay + cuộn
    if (!still && cfg.spinSeconds > 0) autoAngle += dt * (Math.PI * 2) / cfg.spinSeconds;
    spin.rotation.y = autoAngle + THREE.MathUtils.degToRad(cfg.scrollSpin) * spinPos / 1000;
    tiltNow += (speed * cfg.tiltMax - tiltNow) * Math.min(1, dt * 6);
    tilt.rotation.x = THREE.MathUtils.degToRad(cfg.baseTilt + tiltNow);
    tilt.updateMatrixWorld(true);

    const stretch = 1 + cfg.stretch * Math.abs(speed);
    const st = Math.min(0.95, cfg.stagger);

    items.forEach((it, i) => {
      const local = clamp01((P - it.order * st) / (1 - st));
      let reach, scale, alpha, lineReach;
      if (cfg.appear === "pop") {
        lineReach = easeOutExpo(clamp01(local / 0.6));
        reach = lineReach;
        scale = Math.max(0, easeOutBack(clamp01((local - 0.5) / 0.5)));
        alpha = clamp01((local - 0.5) / 0.2);
      } else if (cfg.appear === "fade") {
        lineReach = easeOutCubic(local);
        reach = 1;
        scale = lerp(0.6, 1, easeOutCubic(local));
        alpha = easeOutCubic(local);
      } else { // burst
        lineReach = reach = easeOutExpo(local);
        scale = Math.max(0, easeOutBack(clamp01((local - 0.15) / 0.6)));
        alpha = clamp01(local * 3);
      }
      // Bung: tia dài ra, hạt bay vượt qua camera rồi tan
      const bLocal = B > 0 ? clamp01((B - it.rnd * bst) / (1 - bst)) : 0;
      const grow = 1 + (cfg.blowScale - 1) * Math.pow(bLocal, 2.4);

      const L = radius * it.len * stretch * grow;
      tmp.copy(it.dir).multiplyScalar(L * reach);
      it.sprite.position.copy(tmp);

      // Chiều sâu: z thế giới của đầu tia (sau = 0, trước = 1)
      world.copy(it.dir).multiplyScalar(L).applyMatrix4(spin.matrixWorld);
      const zRel = world.z - tilt.position.z;          // trước/sau trong khối, bỏ qua việc khối trôi tới camera
      const depth = clamp01((zRel / (radius * it.len * grow) + 1) / 2);
      const fade = lerp(cfg.depthFade, 1, depth);
      // Focus: gần chính diện (hướng về camera, gần tâm màn hình)
      const facing = zRel / Math.max(1, Math.hypot(world.x, world.y, zRel));
      const focus = smoothstep(0.86, 0.98, facing) * (1 - bLocal); // bung rồi thì nhường cho phối cảnh, khỏi vài ảnh to quá cỡ
      const s = scale * lerp(lerp(cfg.depthScale, 1, depth), 1, bLocal) * lerp(1, cfg.frontFocus, focus);
      // Tan dần khi hạt vượt qua mặt phẳng camera
      const camFade = bLocal > 0 ? 1 - smoothstep(zCam - radius * 1.5, zCam, world.z) : 1;

      const hgt = heights[it.work] * thumbScale * it.size * s;
      it.sprite.scale.set(hgt * frames[it.work], hgt, 1);
      it.mat.opacity = alpha * fade * camFade;
      it.sprite.renderOrder = Math.round(world.z / 4); // ảnh gần che ảnh xa

      const lt = tmp.copy(it.dir).multiplyScalar(L * lineReach);
      linePos.set([0, 0, 0, lt.x, lt.y, lt.z], i * 6);
      const lineA = cfg.lineOpacity * (cfg.appear === "fade" ? local : Math.min(1, local * 4)) * fade * camFade;
      mix.copy(bg).lerp(fg, lineA);
      lineCol.set([mix.r, mix.g, mix.b, mix.r, mix.g, mix.b], i * 6);
    });
    lineGeo.attributes.position.needsUpdate = true;
    lineGeo.attributes.color.needsUpdate = true;

    renderer.render(scene, camera);
  }

  // ---- Chỉ chạy khi đang ở mode Globe và hero trên màn hình ----
  let onScreen = true;
  function readColors() {
    const cs = getComputedStyle(hero);
    fg.set(cs.getPropertyValue("--hero-fg").trim() || "#0d0d0d");
    bg.set(cs.getPropertyValue("--hero-bg").trim() || "#ffffff");
  }
  function replay() {
    startedAt = performance.now();
    autoAngle = 0; target = 0; pos = 0; vel = 0; tiltNow = 0;
  }
  function update({ again = false } = {}) {
    const on = active() && onScreen && !document.hidden;
    if (on) {
      readColors();
      if (again) replay();
      last = performance.now();
      resize();
      renderer.setAnimationLoop(frame);
    } else {
      renderer.setAnimationLoop(null);
    }
  }

  hero.addEventListener("hero:viewchange", (e) => update({ again: e.detail.view === "globe" }));
  document.addEventListener("visibilitychange", () => update());
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; update(); }).observe(hero);
  update({ again: true });

  // ---- Cho globe-lab.html chỉnh trực tiếp ----
  const set = (patch) => {
    Object.keys(CONFIG).forEach((key) => {
      if (key in patch && typeof patch[key] === typeof CONFIG[key]) cfg[key] = patch[key];
    });
    if ("order" in patch) computeOrder();
    fitFrames();
    if ("reveal" in patch || "blowDistance" in patch) target = Math.max(minPos(), target);
  };
  window.heroGlobe = { defaults: { ...CONFIG }, config: cfg, set, replay, move };
  if (window.parent !== window) {
    const reply = () => window.parent.postMessage({ type: "hero-globe:config", defaults: { ...CONFIG } }, "*");
    window.addEventListener("message", (e) => {
      if (e.source !== window.parent) return;
      const msg = e.data || {};
      if (msg.type === "hero-globe:hello") reply();
      if (msg.type === "hero-globe:set" && msg.patch) set(msg.patch);
      if (msg.type === "hero-globe:replay") replay();
      if (msg.type === "hero-globe:move") move(msg.dy || 0);
    });
    reply();
  }
}

init();
