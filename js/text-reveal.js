// Text appear: từng dòng trượt lên trong mask (GSAP SplitText, mẫu "Masked Lines").
// Gắn data-reveal="display" (chữ lớn) hoặc data-reveal="body" (chữ nhỏ) lên phần tử chữ.
(() => {
  const root = document.documentElement;
  const els = [...document.querySelectorAll("[data-reveal]")];
  if (!els.length || !window.gsap || !window.SplitText) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // Giấu chữ ngay từ frame đầu, tránh nháy trước khi split
  root.classList.add("reveal-pending");

  // Bóc từ video tham khảo: display ra 1 khối chậm, body chạy dòng nhanh và nối đuôi
  const PRESET = {
    display: { duration: 1.4, stagger: 0.14 },
    body: { duration: 1.1, stagger: 0.07 },
  };
  const BODY_START = 0.15; // body vào sau display một nhịp
  const BODY_GAP = 0.07; // các khối body lệch nhau theo thứ tự DOM

  gsap.registerPlugin(SplitText);

  // Chữ chờ dải ảnh chạy xong (js/hero-strip.js bắn "hero:introend") rồi mới hiện
  const strip = document.querySelector(".hero .hero__strip");
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    run();
  };
  if (strip) {
    strip.closest(".hero").addEventListener("hero:introend", start, { once: true });
    setTimeout(start, 5000);   // ảnh không tải được thì vẫn phải hiện chữ
  } else {
    start();
  }

  function run() {
  document.fonts.ready.then(() => {
    let bodyIndex = 0;
    els.forEach((el) => {
      const type = el.dataset.reveal === "display" ? "display" : "body";
      const delay = type === "display" ? 0 : BODY_START + bodyIndex++ * BODY_GAP;
      SplitText.create(el, {
        type: "lines",
        linesClass: "line",
        mask: "lines",
        autoSplit: true,
        onSplit: (self) =>
          gsap.from(self.lines, {
            ...PRESET[type],
            delay,
            yPercent: 100,
            opacity: 0,
            ease: "expo.out",
            // Xong thì trả DOM gốc, để JS khác (đồng hồ, toggle) sửa chữ thoải mái
            onComplete: () => self.revert(),
          }),
      });
    });
    root.classList.remove("reveal-pending");
  });
  }
})();
