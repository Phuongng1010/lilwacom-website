// Home hero (Vertical): bánh xe ảnh 3D đủ 360°, quay quanh trục ngang, cuộn vô tận bằng con lăn / vuốt / phím mũi tên.
// · Ảnh nằm tiếp tuyến với mặt trụ bán kính R; vị trí trên dải = độ dài cung, góc = cung / R.
// · R chọn sao cho chu vi vừa đúng một số nguyên cặp ảnh, nên vòng luôn khép kín mà cỡ ảnh và khoảng hở không đổi.
//   Vòng nhỏ không chứa hết ảnh thì ảnh đổi ở mặt sau (không nhìn thấy); vòng lớn thì lặp thêm ảnh.
// · Ảnh nằm trên đường giữa (hàng "2D artist") sáng rõ, càng xa càng mờ.
// · Cột năm bên trái cuộn theo; chấm đứng yên ở hàng giữa, chỉ chữ năm chạy qua.
// Danh sách ảnh nằm ở js/works.js (globe dùng chung). Click ảnh → js/work-detail.js mở trang năm.
// Mở index.html?per-year=1 để xem bản 1 ảnh/năm.
(() => {
  const hero = document.querySelector(".hero");
  const strip = hero && hero.querySelector(".hero__strip");
  const yearsEl = hero && hero.querySelector(".years");
  if (!strip || !yearsEl) return;

  const CONFIG = {
    // Khung ảnh: dọc và ngang mỗi loại một khung cố định, ảnh fill vào khung (thừa thì cắt).
    // Cỡ ghi ở đây là cỡ gốc; cả dải co giãn sao cho khung ngang luôn rộng đúng 2 cột lưới.
    portraitH: 194,       // cao khung ảnh dọc
    portraitAspect: 0.83, // rộng/cao khung dọc
    landscapeH: 150,      // cao khung ảnh ngang
    landscapeAspect: 1.5, // rộng/cao khung ngang
    introSteps: 9,     // lúc vào trang dải tự chạy qua bấy nhiêu ảnh (0 = tắt)
    introDuration: 2.4,// giây, chạy nhanh rồi chậm dần; xong mới tới lượt chữ hiện ra
    introDim: 0.12,    // lúc bắt đầu ảnh tối cỡ nào (1 = không tối), sáng dần tới hết intro
    gap: 24,           // khoảng cách giữa 2 ảnh
    smooth: 280,       // ms — độ "trôi" khi cuộn, càng lớn càng mượt/chậm
    wheelSpeed: 1.7,   // hệ số con lăn
    touchSpeed: 1.8,   // hệ số vuốt trên màn cảm ứng
    snapDelay: 360,    // ms dừng cuộn thì hít ảnh gần nhất vào giữa (0 = tắt)
    snapSmooth: 500,   // ms — độ mềm lúc hít vào giữa
    curvature: 0.17,   // 0–1: 0 = bánh xe lớn, cong nhẹ · 1 = bánh xe nhỏ, cong mạnh (luôn đủ 360°)
    centerScale: 1.15, // 1–1.5: phóng to ảnh giữa, ảnh kế bên to theo giảm dần
    perspective: 1200, // khoảng cách mắt nhìn tới ảnh giữa, càng nhỏ phối cảnh càng gắt
    dimOpacity: 0.45,   // độ mờ ảnh không ở giữa
    dimGray: 0,           // 0–1: ảnh không ở giữa ngả xám (như video mẫu = 1)
    yearStep: 26,      // khoảng cách dòng của cột năm (21 + 5)
  };
  const perYearParam = Number(new URLSearchParams(location.search).get("per-year"));
  const perYear = perYearParam >= 1 ? perYearParam : Infinity;   // số ảnh thật nằm ở js/works.js
  const DEFAULTS = { ...CONFIG };

  const P = LILWC.dir;
  const YEARS = LILWC.years;

  // Tỉ lệ gốc từng file, đo một lần rồi mới xếp khung
  const nat = {};
  // Hệ số co giãn: khung ngang (landscapeH × landscapeAspect) = 2 cột + 1 gutter của lưới
  const vScale = () => {
    const cs = getComputedStyle(document.documentElement);
    const cols = parseFloat(cs.getPropertyValue("--grid-columns"));
    const m = parseFloat(cs.getPropertyValue("--grid-margin"));
    const g = parseFloat(cs.getPropertyValue("--grid-gutter"));
    const col = (document.documentElement.clientWidth - 2 * m - (cols - 1) * g) / cols;
    return (2 * col + g) / (CONFIG.landscapeH * CONFIG.landscapeAspect);
  };
  const boxOf = (file) => {
    const portrait = (nat[file] ?? 1) < 1;
    const k = vScale();
    const h = (portrait ? CONFIG.portraitH : CONFIG.landscapeH) * k;
    return { h, w: h * (portrait ? CONFIG.portraitAspect : CONFIG.landscapeAspect) };
  };
  const spanOf = () => (Math.max(CONFIG.portraitH, CONFIG.landscapeH) + CONFIG.gap) * vScale();

  let span = spanOf();
  const items = LILWC.items.filter((it) => it.k < perYear);
  const n = items.length;

  // Bán kính (cỡ gốc) ở hai đầu Curvature: vòng to chứa 92 ảnh, vòng nhỏ chứa 16 ảnh
  const R_LOOSE = 2870, R_TIGHT = 500;
  const reps = Math.ceil(92 / n);      // lặp dải cho đủ kín vòng to nhất
  let L = n * span * reps;

  strip.textContent = "";
  strip.classList.add("is-live");
  const imgs = [];
  for (let r = 0; r < reps; r++) {
    items.forEach((it, i) => {
      const img = document.createElement("img");
      img.className = "hero__work";
      img.src = P + it.file;
      img.alt = r === 0 ? `Artwork ${it.year}` : "";
      if (r > 0) img.setAttribute("aria-hidden", "true");
      img.decoding = "async";
      img.draggable = false;
      strip.appendChild(img);
      imgs.push({ el: img, id: it.id, file: it.file, center: (r * n + i) * span, h: span });
    });
  }

  // Đo ảnh gốc (6 file dùng lại nhiều lần), gán khung rồi xếp chồng lên nhau.
  // Xếp theo chiều cao thật của từng ảnh nên khe hở giữa 2 ảnh luôn đúng bằng `gap`,
  // kể cả khi ảnh dọc và ảnh ngang nằm cạnh nhau.
  let gapPx = CONFIG.gap;
  const applyBoxes = () => {
    gapPx = CONFIG.gap * vScale();
    let acc = 0;
    imgs.forEach((o) => {
      const box = boxOf(o.file);
      o.h = box.h;
      o.el.style.width = `${box.w.toFixed(1)}px`;
      o.el.style.height = `${box.h.toFixed(1)}px`;
      o.center = acc + o.h / 2;
      acc += o.h + gapPx;
    });
    L = acc;
    span = L / imgs.length;          // bước trung bình: dùng cho phím mũi tên và độ "focus"

    // Nhịp dọc/ngang lặp lại sau mấy ảnh? Chu vi là bội số của nhịp đó thì ảnh ra khỏi vòng
    // ở mặt sau luôn được thay bằng ảnh cùng cỡ, chỗ nối không hở không chồng.
    let p = 1;
    while (n % p || imgs.some((o, i) => Math.abs(o.h - imgs[i % p].h) > 0.01)) p++;
    const beat = p * L / imgs.length;
    const bend = 1 / R_LOOSE + (1 / R_TIGHT - 1 / R_LOOSE) * Math.min(1, Math.max(0, CONFIG.curvature));
    const beats = Math.round(2 * Math.PI * vScale() / bend / beat);
    goalR = Math.min(imgs.length / p, Math.max(1, beats)) * beat / (2 * Math.PI);
    strip.style.perspective = `${(CONFIG.perspective * vScale()).toFixed(1)}px`;
  };
  let R = 0, goalR = 0;                // bán kính đang vẽ / bán kính cần tới
  let boost = CONFIG.centerScale;      // độ phóng ảnh giữa đang vẽ
  // Hít ảnh gần nhất vào giữa (các ảnh không còn cách đều nên phải dò)
  const snapTo = (t) => {
    const o = wrap(t, L);
    let best = 0, bd = Infinity;
    imgs.forEach((it) => {
      const d = Math.abs(((o - it.center + L / 2) % L + L) % L - L / 2);
      if (d < bd) { bd = d; best = it.center; }
    });
    return t + (((best - o + L / 2) % L + L) % L - L / 2);
  };
  let placed = false;
  const relayout = (ease) => {
    const before = L ? wrap(offset, L) / L : 0;   // giữ nguyên chỗ đang xem khi đổi cỡ
    applyBoxes();
    if (!placed) { placed = true; offset = target = imgs[0].center; }  // đứng yên = ảnh đầu năm mới nhất
    else {
      const shift = before * L - wrap(offset, L);
      offset += shift; target += shift;
    }
    if (ease !== true || !R) { R = goalR; boost = CONFIG.centerScale; }
    render();
  };
  const files = [...new Set(items.map((it) => it.file))];
  let measured = 0;
  files.forEach((f) => {
    const probe = new Image();
    probe.onload = () => {
      nat[f] = probe.naturalWidth / probe.naturalHeight;
      if (++measured === files.length) { relayout(); intro(); }
    };
    probe.src = P + f;
  });
  addEventListener("resize", () => relayout());

  // Vào trang: dải tự chạy một đoạn (nhanh rồi chậm dần), xong mới báo cho chữ hiện ra
  let introDone = false;
  const endIntro = () => {
    if (introDone) return;
    introDone = true;
    introLit = 1;
    render();
    hero.dispatchEvent(new CustomEvent("hero:introend"));
  };
  function intro() {
    if (introDone) return;
    if (!CONFIG.introSteps || reduceMotion.matches || hero.dataset.view !== "vertical") return endIntro();
    // Chạy ngược từ mấy năm trước về, để lúc đứng yên là ảnh đầu của năm mới nhất
    const ms = CONFIG.introDuration * 1000;
    const t0 = performance.now();
    const step = (now) => {
      if (introDone) return;             // người dùng cuộn thì nhường tay họ
      const p = Math.min(1, (now - t0) / ms);
      const e = p >= 1 ? 1 : 1 - Math.pow(2, -10 * p);
      const home = imgs[0].center;       // đọc mỗi khung hình: đổi cỡ cửa sổ giữa chừng vẫn dừng đúng ảnh đầu
      const dist = CONFIG.introSteps * span;
      introLit = p;                      // sáng dần đều trong lúc dải chậm lại
      offset = target = home + dist * (1 - e);
      render();
      if (p < 1) requestAnimationFrame(step);
      else { offset = target = home; render(); endIntro(); }
    };
    requestAnimationFrame(step);
  }

  // Cột năm: dựng lại thành cột cuộn vòng
  yearsEl.textContent = "";
  yearsEl.classList.add("is-live");
  const yearEls = YEARS.map((year) => {
    const li = document.createElement("li");
    li.className = "years__item";
    li.textContent = year;
    yearsEl.appendChild(li);
    return li;
  });

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const wrap = (v, m) => ((v % m) + m) % m;
  const smoothstep = (x) => x * x * (3 - 2 * x);

  let offset = 0;
  let target = 0;
  // 0 = dải còn trong bóng tối lúc mới vào trang, 1 = sáng bình thường
  let introLit = CONFIG.introSteps && !reduceMotion.matches ? 0 : 1;

  // Vị trí cột năm (đơn vị: số năm). 1 ảnh/năm: chạy đều theo ảnh.
  // Nhiều ảnh/năm: đứng yên trong năm, chỉ chuyển khi ảnh cuối của năm rời giữa.
  const yearPos = (t) => {
    if (n === YEARS.length) return t;
    const i = Math.floor(t);
    const { yi } = items[wrap(i, n)];
    return items[wrap(i + 1, n)].yi === yi ? yi : yi + smoothstep(t - i);
  };

  // Ảnh thứ mấy đang ở giữa (có phần lẻ) — cột năm cần số này
  const indexAt = (off) => {
    const o = wrap(off, L);
    let j = 0;
    while (j < imgs.length - 1 && imgs[j + 1].center <= o) j++;
    const a = imgs[j].center;
    const b = j + 1 < imgs.length ? imgs[j + 1].center : L + imgs[0].center;
    return j + (o - a) / (b - a);
  };

  // Vị trí trên cung (d), độ phóng (scale) và độ dạt (shift) của từng ảnh.
  // Ảnh giữa to lên thì đẩy hai bên ra đúng phần nó to thêm, nên khoảng hở luôn bằng gap.
  // Phần đẩy đó tan dần ở mặt sau (góc > 80°, đã khuất) để vòng vẫn khép kín mà R không đổi.
  const place = () => {
    const N = imgs.length;
    const reach = 1.75 * span;
    imgs.forEach((o) => {
      o.d = wrap(o.center - offset + L / 2, L) - L / 2;
      const a = Math.abs(o.d) / reach;
      o.scale = 1 + (boost - 1) * (a < 1 ? 0.5 + 0.5 * Math.cos(Math.PI * a) : 0);
      o.grow = o.h * (o.scale - 1) / 2;
    });
    const at = indexAt(offset);
    const ia = Math.floor(at), t = at - ia;
    const A = imgs[wrap(ia, N)], B = imgs[wrap(ia + 1, N)];
    const extra = A.grow + B.grow;     // khoảng cách A–B tăng thêm, chia hai bên đường giữa theo t
    const edge = 1.4 * R, back = Math.PI * R;
    const fade = (o) => { const a = Math.abs(o.d); return a <= edge ? 1 : Math.max(0, (back - a) / (back - edge)); };
    const walk = (i, dir, shift) => {
      for (let k = 0; k < N; k++) {
        const o = imgs[wrap(i + dir * k, N)];
        if (k && Math.sign(o.d) !== dir) return;
        o.shift = shift * fade(o);
        shift += dir * (o.grow + imgs[wrap(i + dir * (k + 1), N)].grow);
      }
    };
    walk(ia, -1, -t * extra);
    walk(ia + 1, 1, (1 - t) * extra);
  };

  const render = () => {
    // Lúc vào trang: cả dải đi từ tối ra sáng, không đụng tới cỡ hay tỉ lệ ảnh
    const bright = CONFIG.introDim + (1 - CONFIG.introDim) * introLit;
    place();
    imgs.forEach((o) => {
      const { el, h, d, scale } = o;
      // Ngoài nửa chu vi = không có mặt trên vòng lúc này
      // (chừa 0.01px sai số: ảnh nằm đúng điểm sau cùng phải được tính một lần, không mất không lặp)
      o.on = R > 0 && (2 * Math.PI * R > L - 0.1 || (d >= -Math.PI * R - 0.01 && d < Math.PI * R - 0.01));
      el.classList.toggle("is-off", !o.on);
      if (!o.on) { el.classList.remove("is-current"); return; }
      const focus = Math.max(0, 1 - Math.abs(d) / (h + gapPx));
      o.angle = (d + o.shift) / R;
      el.style.transform = `translate(-50%, -50%) translateZ(${(-R).toFixed(2)}px) rotateX(${(-o.angle).toFixed(5)}rad) translateZ(${R.toFixed(2)}px) scale(${scale.toFixed(4)})`;
      el.style.opacity = (CONFIG.dimOpacity + (1 - CONFIG.dimOpacity) * focus).toFixed(3);
      const gray = CONFIG.dimGray ? `grayscale(${((1 - focus) * CONFIG.dimGray).toFixed(3)}) ` : "";
      el.style.filter = bright < 1 ? `${gray}brightness(${bright.toFixed(3)})` : gray.trim();
      el.classList.toggle("is-current", focus > 0.5);
    });

    const t = indexAt(offset) % n;
    const yp = yearPos(t);
    const Y = YEARS.length;
    yearEls.forEach((li, i) => {
      const rel = wrap(i - yp + Y / 2, Y) - Y / 2;
      const a = Math.abs(rel);
      const op = a <= 1 ? 0.8 - 0.5 * a : Math.max(0, 0.3 - 0.2 * (a - 1));
      li.style.transform = `translateY(${(rel * CONFIG.yearStep).toFixed(2)}px)`;
      li.style.opacity = op.toFixed(3);
      li.classList.toggle("is-current", a < 0.5);
    });
  };

  let raf = 0;
  let last = 0;
  const tick = (now) => {
    const dt = last ? Math.min(64, now - last) : 16;
    last = now;
    const tau = snapping ? CONFIG.snapSmooth : CONFIG.smooth;
    const k = reduceMotion.matches || tau <= 0 ? 1 : 1 - Math.exp(-dt / tau);
    offset += (target - offset) * k;
    if (Math.abs(target - offset) < 0.05) offset = target;
    const kw = reduceMotion.matches ? 1 : 1 - Math.exp(-dt / 140);   // kéo slider: bánh xe đổi cỡ êm
    R += (goalR - R) * kw;
    boost += (CONFIG.centerScale - boost) * kw;
    if (Math.abs(goalR - R) < 0.05) R = goalR;
    if (Math.abs(CONFIG.centerScale - boost) < 0.0005) boost = CONFIG.centerScale;
    render();
    if (offset !== target || R !== goalR || boost !== CONFIG.centerScale) raf = requestAnimationFrame(tick);
    else { raf = 0; last = 0; }
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

  let snapTimer = 0;
  let snapping = false;
  const move = (dy) => {
    endIntro();          // người dùng cuộn thì cắt đoạn tự chạy, nhường tay họ
    target += dy;
    snapping = false;
    clearTimeout(snapTimer);
    if (CONFIG.snapDelay) {
      snapTimer = setTimeout(() => {
        target = snapTo(target);
        snapping = true;
        kick();
      }, CONFIG.snapDelay);
    }
    kick();
  };

  const active = () => hero.dataset.view === "vertical" && !hero.dataset.detail;

  hero.addEventListener("wheel", (e) => {
    if (!active() || e.ctrlKey) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
    move(e.deltaY * unit * CONFIG.wheelSpeed);
  }, { passive: false });

  let touchY = null;
  hero.addEventListener("touchstart", (e) => {
    if (active() && e.touches.length === 1) touchY = e.touches[0].clientY;
  }, { passive: true });
  hero.addEventListener("touchmove", (e) => {
    if (touchY === null || !active()) return;
    e.preventDefault();
    const y = e.touches[0].clientY;
    move((touchY - y) * CONFIG.touchSpeed);
    touchY = y;
  }, { passive: false });
  hero.addEventListener("touchend", () => { touchY = null; });

  addEventListener("keydown", (e) => {
    if (!active() || e.target.closest("input, textarea, [contenteditable]")) return;
    if (e.key === "ArrowDown" || e.key === "PageDown") { e.preventDefault(); move(span); }
    if (e.key === "ArrowUp" || e.key === "PageUp") { e.preventDefault(); move(-span); }
  });

  // ---- Mở trang chi tiết (js/work-detail.js) ----
  strip.addEventListener("click", (e) => {
    const o = active() && imgs.find((it) => it.el === e.target);
    if (!o) return;
    const b = o.el.getBoundingClientRect();
    window.workDetail?.open(o.id, { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height });
  });
  // Bản sao gần giữa nhất của một ảnh (dải nối vòng nên có thể có nhiều bản)
  const delta = (o) => wrap(o.center - offset + L / 2, L) - L / 2;
  const entry = (id) => imgs.filter((o) => o.id === id).sort((a, b) => Math.abs(delta(a)) - Math.abs(delta(b)))[0];
  // Trôi ảnh vào đúng giữa rồi trả về khung của nó trên màn hình
  const focus = (id, ms) => new Promise((done) => {
    const o = entry(id);
    if (!o) return done(null);
    endIntro();
    clearTimeout(snapTimer);
    cancelAnimationFrame(raf);
    raf = 0; last = 0; snapping = false;
    R = goalR; boost = CONFIG.centerScale;
    const from = offset, dist = delta(o), t0 = performance.now();
    const step = (now) => {
      const p = ms > 0 && Math.abs(dist) > 1 ? Math.min(1, Math.max(0, now - t0) / ms) : 1;
      offset = target = from + dist * (1 - Math.pow(1 - p, 3));
      render();
      if (p < 1) requestAnimationFrame(step);
      else done(o.el.getBoundingClientRect());
    };
    step(t0);
  });
  const show = (id, on) => imgs.forEach((o) => { if (o.id === id) o.el.style.visibility = on ? "" : "hidden"; });

  // Đổi setting lúc đang chạy (strip-lab.html dùng)
  const set = (patch) => {
    Object.keys(patch || {}).forEach((k) => {
      if (k in DEFAULTS && typeof patch[k] === typeof DEFAULTS[k]) CONFIG[k] = patch[k];
    });
    relayout(true);
    kick();       // giữ nguyên ảnh đang ở giữa khi đổi khung / khoảng cách
  };

  render();
  // replay: xem lại đoạn vào trang (strip-lab và lúc kiểm tra dùng)
  const replay = () => {
    introDone = false;
    introLit = CONFIG.introSteps && !reduceMotion.matches ? 0 : 1;
    offset = target = imgs[0].center;
    render();
    intro();
  };
  window.heroStrip = { defaults: DEFAULTS, config: CONFIG, set, replay, focus, show, get offset() { return offset; }, move,
    // Bánh xe nhìn từ cạnh (để đo kiểm): bán kính và các ảnh đang nằm trên vòng
    get wheel() { return { R, gap: gapPx, images: imgs.filter((o) => o.on) }; },
  };

  // Nói chuyện với strip-lab.html (chỉ nhận lệnh từ trang cha)
  const reply = () =>
    window.parent.postMessage({ type: "hero-strip:config", defaults: { ...DEFAULTS }, config: { ...CONFIG } }, "*");
  window.addEventListener("message", (e) => {
    if (e.source !== window.parent || window.parent === window) return;
    const msg = e.data || {};
    if (msg.type === "hero-strip:hello") reply();
    if (msg.type === "hero-strip:set") set(msg.patch);
    if (msg.type === "hero-strip:move") move((Number(msg.steps) || 0) * span);
  });
  if (window.parent !== window) reply();
})();
