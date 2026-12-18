// Cursor trong vùng hero:
//   - Bình thường: mũi tên chuột + 1 chấm tròn 8px đi theo (trễ nhẹ).
//     Màu tự đảo theo nền nhờ mix-blend-mode: difference (css/home.css).
//   - Vào vùng trigger, chấm nở thành vòng "SCROLL DOWN" 65px; ra khỏi vùng thì thu về 8px.
//     Vùng trigger: khối globe (mode Globe) / cột ảnh ở phần giữa chiều cao (mode Vertical).
//
// Chỉnh thử các giá trị ở trang cursor-lab.html, bấm "Copy config"
// rồi dán đè vào CONFIG bên dưới.
(() => {
  const CONFIG = {
    dotSize: 8,            // px — cỡ chấm lúc bình thường
    followLag: 120,        // ms — độ trễ khi đi theo chuột (0 = dính sát chuột)
    appearDelay: 150,      // ms — chờ bao lâu sau khi vào vùng mới nở
    hideDelay: 80,         // ms — chờ bao lâu sau khi ra khỏi vùng mới thu (chống chớp ở mép vùng)
    appearDuration: 520,   // ms — thời gian nở 8 → 65px
    hideDuration: 420,     // ms — thời gian thu 65 → 8px
    size: 1,               // tỉ lệ vòng SCROLL DOWN so với 65px
    offsetX: 0,            // px — lệch so với mũi chuột
    offsetY: 0,
    showArrow: true,       // vẫn hiện mũi tên chuột
    verticalZone: 0.8,     // phần chiều cao (ở giữa) của cột ảnh là vùng trigger
    globePadding: 1.08,    // nới bán kính globe để gồm cả ảnh ở rìa
  };

  // Trang không có hero (About): chỉ chấm đi theo, không có vùng nở
  const hero = document.querySelector(".hero") || document.body;
  // Chỉ máy có chuột (bỏ qua màn cảm ứng)
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  const cfg = { ...CONFIG };
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

  const cursor = document.createElement("div");
  cursor.className = "hero-cursor";
  cursor.setAttribute("aria-hidden", "true");
  cursor.innerHTML =
    '<span class="hero-cursor__inner">' +
    '<span class="hero-cursor__ball"></span>' +
    '<img class="hero-cursor__img hero-cursor__img--on-dark" src="assets/cursor/hero/cursor.svg" alt="" width="65" height="65">' +
    "</span>";
  document.body.appendChild(cursor);   // ngoài .hero để mix-blend difference trộn với cả trang

  const strip = hero.querySelector(".hero__strip");

  // ----- Trạng thái -----
  const target = { x: 0, y: 0 };   // vị trí chuột
  const pos = { x: 0, y: 0 };      // vị trí cursor (trễ theo chuột)
  let pointer = null;              // {x, y, target} lần cuối
  let active = false;              // chuột đang trong hero → hiện chấm
  let wanted = false;              // chuột đang trong vùng trigger
  let expanded = false;            // đang là vòng SCROLL DOWN
  let timer = 0;
  let raf = 0;
  let lastTime = 0;

  const applyStyle = () => {
    cursor.style.setProperty("--cursor-size", cfg.size);
    cursor.style.setProperty("--cursor-dot", (cfg.dotSize / 65 / cfg.size).toFixed(4));
    cursor.style.setProperty("--cursor-in", `${cfg.appearDuration}ms`);
    cursor.style.setProperty("--cursor-out", `${cfg.hideDuration}ms`);
    hero.classList.toggle("has-cursor", active && !cfg.showArrow);
  };

  const inZone = (x, y) => {
    const r = hero.getBoundingClientRect();
    if (hero.dataset.view === "globe") {
      // Cùng công thức bán kính với js/globe3d.js
      const w = r.width;
      const h = r.height;
      const radius = Math.min(h * 0.46, w * (w < 768 ? 0.4 : 0.27)) * cfg.globePadding;
      return Math.hypot(x - (r.left + w / 2), y - (r.top + h / 2)) <= radius;
    }
    if (!strip) return false;
    const s = strip.getBoundingClientRect();
    const margin = (r.height * (1 - cfg.verticalZone)) / 2;
    return x >= s.left && x <= s.right && y >= r.top + margin && y <= r.bottom - margin;
  };

  const render = () => {
    cursor.style.transform = `translate3d(${pos.x + cfg.offsetX}px, ${pos.y + cfg.offsetY}px, 0)`;
  };

  // Vòng lặp đuổi theo chuột, dừng khi đã tới nơi
  const tick = (now) => {
    const dt = Math.min(64, now - (lastTime || now));
    lastTime = now;
    const lag = reduceMotion.matches ? 0 : cfg.followLag;
    if (lag <= 0) {
      pos.x = target.x;
      pos.y = target.y;
    } else {
      const k = 1 - Math.exp(-dt / lag);
      pos.x += (target.x - pos.x) * k;
      pos.y += (target.y - pos.y) * k;
    }
    render();
    const settled = Math.abs(target.x - pos.x) < 0.1 && Math.abs(target.y - pos.y) < 0.1;
    if (settled) {
      raf = 0;
      lastTime = 0;
      return;
    }
    raf = requestAnimationFrame(tick);
  };
  const run = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };

  const setExpanded = (v) => {
    if (expanded === v) return;
    expanded = v;
    cursor.classList.toggle("is-expanded", v);
  };

  const update = () => {
    if (!pointer) return;
    const { x, y, target: el } = pointer;
    target.x = x;
    target.y = y;

    if (!active) {
      // Vừa vào hero: đặt chấm ngay tại chuột rồi hiện dần
      active = true;
      pos.x = x;
      pos.y = y;
      render();
      cursor.classList.add("is-active");
      hero.classList.toggle("has-cursor", !cfg.showArrow);
    }

    // Trên link / nút thì không nở
    const inside = inZone(x, y) && !(el && el.closest && el.closest("a, button"));
    if (inside !== wanted) {
      wanted = inside;
      clearTimeout(timer);
      const delay = reduceMotion.matches ? 0 : inside ? cfg.appearDelay : cfg.hideDelay;
      timer = setTimeout(() => setExpanded(inside), delay);
    }
    run();
  };

  // Bố cục mobile (< 768px, khớp CSS): không chạy cursor riêng
  const mobile = matchMedia("(max-width: 767px)");

  hero.addEventListener("pointermove", (e) => {
    if (mobile.matches) return;
    pointer = { x: e.clientX, y: e.clientY, target: e.target };
    update();
  });
  hero.addEventListener("pointerleave", () => {
    pointer = null;
    active = false;
    wanted = false;
    clearTimeout(timer);
    setExpanded(false);
    cursor.classList.remove("is-active");
    hero.classList.remove("has-cursor");
  });
  // Đổi mode hoặc cuộn trang khi chuột đứng yên: tính lại vùng
  hero.addEventListener("hero:viewchange", update);
  window.addEventListener("scroll", update, { passive: true });

  applyStyle();

  const set = (patch) => {
    Object.assign(cfg, patch);
    applyStyle();
    update();
  };

  // Cho trang cursor-lab.html chỉnh trực tiếp (chạy cả khi mở bằng file://)
  window.heroCursor = {
    defaults: { ...CONFIG },
    get config() {
      return { ...cfg };
    },
    set,
  };
  const reply = () =>
    window.parent.postMessage({ type: "hero-cursor:config", defaults: { ...CONFIG }, config: { ...cfg } }, "*");
  window.addEventListener("message", (e) => {
    if (e.source !== window.parent || window.parent === window) return;
    const msg = e.data || {};
    if (msg.type === "hero-cursor:hello") reply();
    if (msg.type === "hero-cursor:set" && msg.patch && typeof msg.patch === "object") {
      const patch = {};
      Object.keys(CONFIG).forEach((k) => {
        if (k in msg.patch && typeof msg.patch[k] === typeof CONFIG[k]) patch[k] = msg.patch[k];
      });
      set(patch);
    }
  });
  if (window.parent !== window) reply();
})();
