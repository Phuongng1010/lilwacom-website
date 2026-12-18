// Home hero (Vertical): dải ảnh giữa cuộn vô tận bằng con lăn / vuốt / phím mũi tên.
// · Ảnh nằm trên đường giữa (hàng "2D artist") sáng rõ, càng xa càng mờ.
// · Cột năm bên trái cuộn theo; chấm đứng yên ở hàng giữa, chỉ chữ năm chạy qua.
// Bản 4 ảnh/năm là mặc định; mở index.html?per-year=1 để xem bản 1 ảnh/năm.
(() => {
  const hero = document.querySelector(".hero");
  const strip = hero && hero.querySelector(".hero__strip");
  const yearsEl = hero && hero.querySelector(".years");
  if (!strip || !yearsEl) return;

  const CONFIG = {
    perYear: 4,        // số ảnh mỗi năm (index.html?per-year=1 để xem bản 1 ảnh)
    // Khung ảnh: dọc và ngang mỗi loại một khung cố định, ảnh fill vào khung (thừa thì cắt).
    // Cỡ ghi ở đây là cho viewport cao `viewportBase`, màn khác thì co giãn theo.
    portraitH: 194,       // cao khung ảnh dọc
    portraitAspect: 0.83, // rộng/cao khung dọc
    landscapeH: 150,      // cao khung ảnh ngang
    landscapeAspect: 1.5, // rộng/cao khung ngang
    viewportBase: 1000,    // cao viewport chuẩn (0 = không co theo viewport)
    viewportMin: 0.7,     // co nhỏ nhất
    viewportMax: 1.25,    // phóng lớn nhất
    introSteps: 9,     // lúc vào trang dải tự chạy qua bấy nhiêu ảnh (0 = tắt)
    introDuration: 2.4,// giây, chạy nhanh rồi chậm dần; xong mới tới lượt chữ hiện ra
    introDim: 0.12,    // lúc bắt đầu ảnh tối cỡ nào (1 = không tối), sáng dần tới hết intro
    gap: 24,           // khoảng cách giữa 2 ảnh
    smooth: 280,       // ms — độ "trôi" khi cuộn, càng lớn càng mượt/chậm
    wheelSpeed: 1.7,   // hệ số con lăn
    touchSpeed: 1.8,   // hệ số vuốt trên màn cảm ứng
    snapDelay: 360,    // ms dừng cuộn thì hít ảnh gần nhất vào giữa (0 = tắt)
    snapSmooth: 500,   // ms — độ mềm lúc hít vào giữa
    dimOpacity: 0.45,   // độ mờ ảnh không ở giữa
    dimGray: 0,           // 0–1: ảnh không ở giữa ngả xám (như video mẫu = 1)
    yearStep: 26,      // khoảng cách dòng của cột năm (21 + 5)
  };
  const perYearParam = Number(new URLSearchParams(location.search).get("per-year"));
  if (perYearParam >= 1 && perYearParam <= 4) CONFIG.perYear = perYearParam;
  const DEFAULTS = { ...CONFIG };

  // Ảnh theo năm, mới nhất trước. ẢNH TẠM: thay bằng ảnh thật của từng năm.
  // Bản 1 ảnh/năm dùng ảnh đầu tiên của mỗi năm.
  const P = "assets/images/home/";
  const WORKS = {
    2026: ["work-04.png", "work-05.png", "work-06.png", "work-01.png"],
    2025: ["work-05.png", "work-06.png", "work-01.png", "work-02.png"],
    2024: ["work-06.png", "work-01.png", "work-02.png", "work-03.png"],
    2023: ["work-01.png", "work-02.png", "work-03.png", "work-04.png"],
    2022: ["work-02.png", "work-03.png", "work-04.png", "work-05.png"],
    2021: ["work-03.png", "work-04.png", "work-05.png", "work-06.png"],
    2020: ["work-04.png", "work-06.png", "work-02.png", "work-05.png"],
    2019: ["work-05.png", "work-01.png", "work-03.png", "work-06.png"],
    2018: ["work-06.png", "work-02.png", "work-04.png", "work-01.png"],
    2017: ["work-01.png", "work-03.png", "work-05.png", "work-02.png"],
  };
  const YEARS = Object.keys(WORKS).map(Number).sort((a, b) => b - a);

  // Tỉ lệ gốc từng file, đo một lần rồi mới xếp khung
  const nat = {};
  const vScale = () => {
    if (!CONFIG.viewportBase) return 1;
    const s = innerHeight / CONFIG.viewportBase;
    return Math.min(CONFIG.viewportMax, Math.max(CONFIG.viewportMin, s));
  };
  const boxOf = (file) => {
    const portrait = (nat[file] ?? 1) < 1;
    const k = vScale();
    const h = (portrait ? CONFIG.portraitH : CONFIG.landscapeH) * k;
    return { h, w: h * (portrait ? CONFIG.portraitAspect : CONFIG.landscapeAspect) };
  };
  const spanOf = () => (Math.max(CONFIG.portraitH, CONFIG.landscapeH) + CONFIG.gap) * vScale();

  let span = spanOf();
  const items = [];
  YEARS.forEach((year, yi) => {
    WORKS[year].slice(0, CONFIG.perYear).forEach((file, k) => {
      items.push({ year, yi, file, k });
    });
  });
  const n = items.length;

  // Nhân bản dải cho đủ phủ màn hình cao khi xếp vòng
  // (tính theo khoảng cách nhỏ nhất lab cho phép để đổi gap không bị hở)
  const maxH = Math.max(CONFIG.portraitH, CONFIG.landscapeH);
  const reps = Math.max(1, Math.ceil((Math.max(innerHeight, 900) * 1.4 + 2 * (maxH + 80)) / (n * (maxH + 4))));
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
      imgs.push({ el: img, file: it.file, center: (r * n + i) * span, h: span });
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
  };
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
  const relayout = () => {
    const before = L ? wrap(offset, L) / L : 0;   // giữ nguyên chỗ đang xem khi đổi cỡ
    applyBoxes();
    if (!placed) { placed = true; offset = target = imgs[0].center; }  // đứng yên = ảnh đầu năm mới nhất
    else {
      const shift = before * L - wrap(offset, L);
      offset += shift; target += shift;
    }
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
  addEventListener("resize", relayout);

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
    const home = imgs[0].center;
    const dist = CONFIG.introSteps * span;
    const ms = CONFIG.introDuration * 1000;
    const t0 = performance.now();
    const step = (now) => {
      if (introDone) return;             // người dùng cuộn thì nhường tay họ
      const p = Math.min(1, (now - t0) / ms);
      const e = p >= 1 ? 1 : 1 - Math.pow(2, -10 * p);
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
    const p = CONFIG.perYear;
    if (p === 1) return t;
    const k = Math.floor(t / p);
    // into chạy 0→1 trong lúc ảnh cuối của năm k nhường chỗ cho ảnh đầu năm k+1
    const into = t - (k * p + p - 1);
    return k + smoothstep(Math.min(1, Math.max(0, into)));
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

  const render = () => {
    // Lúc vào trang: cả dải đi từ tối ra sáng, không đụng tới cỡ hay tỉ lệ ảnh
    const bright = CONFIG.introDim + (1 - CONFIG.introDim) * introLit;
    imgs.forEach(({ el, center, h }) => {
      const y = wrap(center - offset + L / 2, L) - L / 2;
      const focus = Math.max(0, 1 - Math.abs(y) / (h + gapPx));
      el.style.transform = `translate3d(-50%, ${(y - h / 2).toFixed(2)}px, 0)`;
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
    render();
    if (offset !== target) raf = requestAnimationFrame(tick);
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

  const active = () => hero.dataset.view === "vertical";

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

  // Đổi setting lúc đang chạy (strip-lab.html dùng)
  const set = (patch) => {
    Object.keys(patch || {}).forEach((k) => {
      if (k in DEFAULTS && k !== "perYear" && typeof patch[k] === typeof DEFAULTS[k]) CONFIG[k] = patch[k];
    });
    relayout();   // giữ nguyên ảnh đang ở giữa khi đổi khung / khoảng cách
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
  window.heroStrip = { defaults: DEFAULTS, config: CONFIG, set, replay, get offset() { return offset; }, move };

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
