// Trang chi tiết một năm: click ảnh ở Vertical / Globe →
//   1. ảnh được focus vào giữa (js/hero-strip.js, js/globe3d.js lo phần này)
//   2. ảnh phồng lên tới khung lớn, mặt ảnh gợn sóng như giọt nước rơi đúng chỗ click
//   3. phồng xong mặt ảnh phẳng lại, thay bằng ảnh thật; chữ và cột ảnh nhỏ hiện ra
// Đóng (Close / Esc / nút Back của trình duyệt): ảnh đang xem thu về đúng chỗ của nó.
(() => {
  const CONFIG = {
    focusMs: 600,     // ảnh trôi vào giữa
    openMs: 1400,     // ảnh phồng lên (gợn sóng tắt hẳn đúng lúc này)
    closeMs: 900,     // ảnh thu về
    textAt: 0.5,      // chữ bắt đầu hiện khi ảnh phồng được bấy nhiêu phần
    ripple: 1,        // độ mạnh gợn sóng (0 = tắt)
    rings: 0.17,      // bề rộng một vòng sóng so với ảnh (nhỏ = nhiều vòng, sát nhau)
    shine: 0.36,      // độ sáng/tối trên sườn sóng
    wheelGap: 700,    // ms giữa 2 lần cuộn đổi ảnh
  };

  const hero = document.querySelector(".hero");
  const root = hero && hero.querySelector(".detail");
  if (!root) return;
  const $ = (s) => root.querySelector(s);
  const stage = $(".detail__stage"), track = $(".detail__track"), thumbs = $(".detail__thumbs");
  const canvas = $(".detail__drop"), yearText = $(".detail__year span"), closeBtn = $(".detail__close");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = matchMedia("(max-width: 767px)");
  const ms = (v) => (reduceMotion.matches ? 0 : v);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeSwell = (t) => 1 - Math.pow(1 - Math.pow(t, 1.3), 4);   // phồng nhanh rồi lắng thật êm
  const mix = (a, b, t) => a + (b - a) * t;

  let state = "closed";      // closed → opening → open → closing → closed
  let list = [];             // ảnh của năm đang mở
  let index = 0;
  let leaving = false;       // bấm Back lúc ảnh còn đang phồng

  const view = () => (hero.dataset.view === "globe" ? window.heroGlobe : window.heroStrip);
  const setState = (s) => {
    state = s;
    hero.dispatchEvent(new CustomEvent("hero:detail", { detail: { state: s } }));
  };

  // ---------- Vẽ ảnh gợn sóng (WebGL2) ----------
  const VERT = `#version 300 es
    uniform vec4 uRect;      // trái, trên, rộng, cao (px)
    uniform vec2 uView;
    out vec2 vUv;
    void main() {
      vUv = vec2(gl_VertexID & 1, gl_VertexID >> 1);
      vec2 p = (uRect.xy + vUv * uRect.zw) / uView * 2.0 - 1.0;
      gl_Position = vec4(p.x, -p.y, 0.0, 1.0);
    }`;
  const FRAG = `#version 300 es
    precision highp float;
    uniform sampler2D uTex;
    uniform vec4 uRect;
    uniform vec2 uCover, uDrop;
    uniform float uFront, uAmp, uRings, uShine;
    in vec2 vUv;
    out vec4 color;
    void main() {
      vec2 size = uRect.zw;
      vec2 p = (vUv - uDrop) * size;
      float d = length(p);
      vec2 dir = d > 0.5 ? p / d : vec2(0.0);
      float reach = length(max(uDrop, 1.0 - uDrop) * size);   // tới góc xa nhất
      float ring = uRings * reach;
      float x = (d - uFront * reach) / ring;                  // 0 = đỉnh sóng đầu
      float env = x > 0.0 ? exp(-x * x * 3.0) : exp(x * 0.55); // trước sóng phẳng, sau sóng tắt dần
      float phase = x * 6.28318;
      vec2 e = min(vUv, 1.0 - vUv) * size;
      float edge = smoothstep(0.0, ring * 0.6, min(e.x, e.y)); // mép ảnh luôn thẳng
      vec2 shift = dir * cos(phase) * env * uAmp * ring * 0.28 * edge;
      vec2 uv = (vUv - shift / size - 0.5) * uCover + 0.5;
      vec3 c = texture(uTex, uv).rgb;
      float slope = sin(phase) * env * uAmp;
      c += slope * dot(dir, vec2(-0.6, -0.8)) * uShine;
      color = vec4(c, 1.0);
    }`;
  let gl, prog, loc;
  const initGL = () => {
    if (gl !== undefined) return gl;
    gl = canvas.getContext("webgl2", { alpha: true, antialias: true }) || null;
    if (!gl) return null;
    prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(([type, src]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn("work-detail:", gl.getProgramInfoLog(prog));
      return (gl = null);
    }
    loc = Object.fromEntries(["uTex", "uRect", "uView", "uCover", "uDrop", "uFront", "uAmp", "uRings", "uShine"]
      .map((k) => [k, gl.getUniformLocation(prog, k)]));
    return gl;
  };

  // Cho ảnh bay từ khung `from` tới khung `to`. drop = điểm click trong ảnh (0..1), null = không gợn sóng.
  const fly = (img, from, to, duration, drop, onProgress) => new Promise((done) => {
    if (!(duration > 0) || !initGL()) { onProgress?.(1); return done(); }
    const W = innerWidth, H = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.useProgram(prog);
    gl.uniform1i(loc.uTex, 0);
    gl.uniform2f(loc.uView, W, H);
    gl.uniform2f(loc.uDrop, drop?.x ?? 0.5, drop?.y ?? 0.5);
    gl.uniform1f(loc.uRings, CONFIG.rings);
    gl.uniform1f(loc.uShine, CONFIG.shine);

    const a = img.naturalWidth / img.naturalHeight;
    const draw = (t) => {
      const e = drop ? easeSwell(t) : easeInOut(t);
      const w = mix(from.width, to.width, e), h = mix(from.height, to.height, e);
      const x = mix(from.left + from.width / 2, to.left + to.width / 2, e) - w / 2;
      const y = mix(from.top + from.height / 2, to.top + to.height / 2, e) - h / 2;
      const r = w / h;
      gl.uniform4f(loc.uRect, x, y, w, h);
      gl.uniform2f(loc.uCover, a > r ? r / a : 1, a > r ? 1 : a / r);   // fill khung, thừa thì cắt
      gl.uniform1f(loc.uFront, 1.5 * Math.pow(t, 0.85));
      gl.uniform1f(loc.uAmp, drop ? CONFIG.ripple * Math.min(1, t / 0.08) * Math.pow(1 - t, 0.9) : 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const t0 = performance.now();
    draw(0);
    const step = (now) => {
      const t = Math.min(1, Math.max(0, now - t0) / duration);
      draw(t);
      onProgress?.(t);
      if (t < 1) return requestAnimationFrame(step);
      gl.deleteTexture(tex);
      done();
    };
    requestAnimationFrame(step);
  });
  const clearDrop = () => { if (gl) gl.clear(gl.COLOR_BUFFER_BIT); };

  // ---------- Nội dung ----------
  const slides = () => [...track.children];
  const thumbEls = () => [...thumbs.querySelectorAll(".detail__thumb")];
  const frame = document.createElement("span");
  frame.className = "detail__frame";
  // Đặt khung line quanh ảnh nhỏ thứ i. Cạnh phía trước đi nhanh, cạnh phía sau đi chậm.
  const FRAME_GAP = 4;                 // khung cách ảnh 4px để line không chìm vào ảnh
  let frameAt = 0;
  const placeFrame = (i, jump) => {
    const el = thumbEls()[i];
    const box = {
      top: el.offsetTop - FRAME_GAP,
      left: el.offsetLeft - FRAME_GAP,
      right: thumbs.clientWidth - el.offsetLeft - el.offsetWidth - FRAME_GAP,
      bottom: thumbs.clientHeight - el.offsetTop - el.offsetHeight - FRAME_GAP,
    };
    const fwd = i >= frameAt, row = mobile.matches;
    const slow = "var(--swap-slow)", fast = "var(--swap-fast)";
    frame.classList.toggle("is-jump", jump);
    frame.style.setProperty("--ft", !row && fwd ? slow : fast);
    frame.style.setProperty("--fb", !row && !fwd ? slow : fast);
    frame.style.setProperty("--fl", row && fwd ? slow : fast);
    frame.style.setProperty("--fr", row && !fwd ? slow : fast);
    Object.entries(box).forEach(([side, v]) => { frame.style[side] = `${v}px`; });
    frameAt = i;
    // Mobile, năm nhiều ảnh: hàng ảnh nhỏ tự cuộn để ảnh đang xem nằm giữa
    thumbs.scrollTo({
      left: el.offsetLeft + (el.offsetWidth - thumbs.clientWidth) / 2,
      behavior: jump || reduceMotion.matches ? "auto" : "smooth",
    });
  };
  const build = (year) => {
    list = window.LILWC.items.filter((it) => it.year === year);
    yearText.textContent = year;
    track.replaceChildren(...list.map((it, i) => {
      const img = new Image();
      img.src = window.LILWC.dir + it.file;
      img.alt = `Artwork ${i + 1} of ${list.length}, ${year}`;
      img.draggable = false;
      return img;
    }));
    thumbs.replaceChildren(...list.map((it, i) => {
      const b = document.createElement("button");
      b.className = "detail__thumb";
      b.type = "button";
      b.style.setProperty("--i", i);
      b.setAttribute("aria-label", `Show artwork ${i + 1}`);
      b.innerHTML = `<img src="${window.LILWC.dir + it.file}" alt="" draggable="false">`;
      b.addEventListener("click", () => go(i));
      return b;
    }), frame);
  };
  // Cột ảnh nhỏ: rộng 80 như video, năm nhiều ảnh thì thu lại cho vừa chiều cao màn
  const fitThumbs = () => {
    const gap = list.length > 6 ? 10 : 20;
    const ratios = slides().reduce((s, img) => s + img.naturalHeight / (img.naturalWidth || 1), 0);
    const room = innerHeight - 64 - 16 - gap * (list.length - 1);
    thumbs.style.setProperty("--thumb-gap", `${gap}px`);
    thumbs.style.setProperty("--thumb-w", `${Math.min(80, room / ratios).toFixed(1)}px`);
    placeFrame(index, true);
  };
  const go = (i, jump = false) => {
    index = (i + list.length) % list.length;
    track.classList.toggle("is-jump", jump);
    track.style.transform = `translateX(calc(${-index} * (100% + var(--slide-gap))))`;
    if (jump) track.getBoundingClientRect();
    slides().forEach((el, k) => el.setAttribute("aria-hidden", String(k !== index)));
    thumbEls().forEach((el, k) => el.setAttribute("aria-current", String(k === index)));
    if (!jump) placeFrame(index, false);
  };
  // Khung ảnh lớn trên màn hình (ảnh nằm trọn trong stage, căn giữa)
  const bigRect = (img) => {
    const s = stage.getBoundingClientRect();
    const k = Math.min(s.width / img.naturalWidth, s.height / img.naturalHeight);
    const width = img.naturalWidth * k, height = img.naturalHeight * k;
    return { left: s.left + (s.width - width) / 2, top: s.top + (s.height - height) / 2, width, height };
  };

  // ---------- Mở / đóng ----------
  const setInert = (on) => [...hero.children].forEach((el) => { if (el !== root) el.inert = on; });

  async function open(id, drop) {
    if (state !== "closed") return;
    const work = window.LILWC.items.find((it) => it.id === id);
    const from = view();
    if (!work || !from) return;
    hero.dataset.detail = "focus";
    setState("opening");
    setInert(true);
    history.pushState({ detail: true }, "");
    build(work.year);
    root.hidden = false;
    go(work.k, true);
    const img = slides()[work.k];
    const [rect] = await Promise.all([
      from.focus(id, ms(CONFIG.focusMs)),
      ...slides().map((el) => el.decode().catch(() => {})),
    ]);
    fitThumbs();
    hero.dataset.detail = "open";
    from.show(id, false);
    await fly(img, rect, bigRect(img), ms(CONFIG.openMs), drop, (t) => {
      if (t >= CONFIG.textAt) root.classList.add("is-in");
    });
    root.classList.add("is-landed");
    from.show(id, true);
    // Ảnh thật vẽ xong rồi mới xoá lớp WebGL, khỏi nháy
    requestAnimationFrame(() => { if (state === "open") clearDrop(); });
    setState("open");
    root.focus({ preventScroll: true });
    if (leaving) close();
  }

  async function close() {
    if (state !== "open") { leaving = state === "opening"; return; }
    leaving = false;
    const to = view(), { id } = list[index], img = slides()[index];
    setState("closing");
    const start = bigRect(img);
    const rect = await to.focus(id, 0);          // đặt sẵn ảnh đang xem vào giữa, lúc này hero còn ẩn
    root.classList.remove("is-in");
    if (rect) {
      to.show(id, false);
      const flying = fly(img, start, rect, ms(CONFIG.closeMs), null);
      root.classList.remove("is-landed");
      hero.dataset.detail = "closing";
      await flying;
      to.show(id, true);
    }
    root.classList.remove("is-landed");
    root.hidden = true;
    clearDrop();
    delete hero.dataset.detail;
    setInert(false);
    setState("closed");
  }

  // ---------- Điều khiển ----------
  const leave = () => { if (state === "open") history.back(); };   // popstate bên dưới sẽ đóng
  addEventListener("popstate", close);
  closeBtn.addEventListener("click", leave);
  const step = (d) => { if (state === "open") go(index + d); };
  $(".detail__next").addEventListener("click", () => step(1));

  let downX = null, swiped = false;
  stage.addEventListener("pointerdown", (e) => { downX = e.clientX; swiped = false; });
  stage.addEventListener("pointerup", (e) => {
    const dx = downX === null ? 0 : e.clientX - downX;
    downX = null;
    if (Math.abs(dx) > 40) { swiped = true; step(dx < 0 ? 1 : -1); }
  });
  stage.addEventListener("click", () => { if (!swiped) step(1); });
  stage.style.touchAction = "pan-y";

  let wheelAt = 0;
  root.addEventListener("wheel", (e) => {
    if (e.ctrlKey) return;
    e.preventDefault();
    const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    const now = performance.now();
    if (Math.abs(d) < 8 || now - wheelAt < CONFIG.wheelGap) return;
    wheelAt = now;
    step(Math.sign(d));
  }, { passive: false });

  addEventListener("keydown", (e) => {
    if (state === "closed") return;
    if (e.key === "Escape") leave();
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (d) { e.preventDefault(); step(d); }
  });
  addEventListener("resize", () => { if (state === "open") fitThumbs(); });

  window.workDetail = { config: CONFIG, open, get state() { return state; } };
})();
