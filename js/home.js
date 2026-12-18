// Home hero: chuyển giữa 2 chế độ xem Vertical / Globe.
(() => {
  const hero = document.querySelector(".hero");
  if (!hero) return;

  let initial = true;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const setView = (view) => {
    if (hero.dataset.view === view) return;
    // "2D artist" đổi cột giữa 2 mode: trượt thẳng từ chỗ cũ tới chỗ mới (FLIP)
    const role = hero.querySelector(".hero__role");
    const before = !initial && role ? role.getBoundingClientRect().left : null;
    hero.dataset.view = view;
    // Cho CSS biết hướng chuyển để chạy hiệu ứng 2 chấm tròn (không chạy lúc tải trang)
    if (!initial) hero.dataset.transition = `to-${view}`;
    if (before !== null && !reduceMotion.matches && role.offsetParent) {
      role.getAnimations().forEach((a) => a.cancel());
      const dx = before - role.getBoundingClientRect().left;
      if (dx) {
        role.animate(
          [{ transform: `translateX(${dx}px)` }, { transform: "none" }],
          {
            duration: 760,
            // Sang Globe: chờ cột năm đi ra trước; về Vertical: đi ngay để nhường chỗ
            delay: view === "globe" ? 180 : 0,
            easing: "cubic-bezier(0.65, 0, 0.35, 1)",
            fill: "backwards",
          }
        );
      }
    }
    hero.querySelectorAll("[data-view-set]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.viewSet === view));
    });
    // globe3d.js nghe sự kiện này để chạy lại hiệu ứng tỏa từ tâm
    hero.dispatchEvent(new CustomEvent("hero:viewchange", { detail: { view } }));
  };

  // Chỉ nút chữ VERTICAL / GLOBE mới đổi mode (2 chấm tròn trên nav chỉ để báo)
  hero.querySelectorAll("[data-view-set]").forEach((btn) => {
    btn.addEventListener("click", () => setView(btn.dataset.viewSet));
  });

  // Mở thẳng chế độ Globe bằng index.html#globe
  if (location.hash === "#globe") setView("globe");
  initial = false;

  // Đồng hồ: giờ Việt Nam thật, tự nhảy đúng lúc sang phút mới
  const clock = hero.querySelector(".hero__clock time");
  if (clock) {
    const fmt = new Intl.DateTimeFormat("en-US", {
      // 24h, bỏ AM/PM cho gọn và chuỗi luôn cùng độ dài
      timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
    });
    // Chạy theo khung hình: tab nền bị trình duyệt bóp timer, rAF thì quay lại là đúng giờ ngay
    let shown = "", last = 0;
    const paint = () => {
      const text = `VN ${fmt.format(new Date())}`;
      if (text !== shown) clock.textContent = shown = text;
    };
    const loop = (ts) => {
      if (ts - last > 200) { last = ts; paint(); }
      requestAnimationFrame(loop);
    };
    paint();
    requestAnimationFrame(loop);
    document.addEventListener("visibilitychange", paint);
  }
})();
