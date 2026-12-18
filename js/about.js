// About — dàn cảnh cuộn (GSAP ScrollTrigger + Lenis).
// Mỗi Figma frame là 1 keyframe. Cảnh nào cũng có: vào → lắng → giữ → ra,
// và cảnh ra luôn chồng lên cảnh vào (~20–30% quãng cuộn), không có cảnh nào tự chạy theo giờ.
// Cảnh ghim + phần rút ra chạy theo cuộn; hiệu ứng vào chạy 1 lần khi xuất hiện, không tua ngược.
(() => {
  const { gsap, ScrollTrigger, SplitText } = window;
  if (!gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger, SplitText);

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (t, a, b) => clamp((t - a) / (b - a));            // 0→1 trong đoạn [a, b]
  const io = (x) => x * x * (3 - 2 * x);                          // smoothstep
  const out = (x) => 1 - Math.pow(1 - x, 3);                      // power3.out
  const kH = () => clamp(innerHeight / 850, 0.7, 1.25);           // Figma cao 850

  // ---------- Cuộn mượt ----------
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.09 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $(".footer__top")?.addEventListener("click", (e) => {
    e.preventDefault();
    lenis ? lenis.scrollTo(0, { duration: 2.2 }) : scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  });

  // Đồng hồ giờ VN (như Index)
  // 2 chấm: nền tối → chấm trái, nền trắng → chấm phải; đổi thì chạy blob như index (css/home.css)
  const bar = $(".about-bar"), dots = $(".hero__toggle", bar);
  const syncDots = () => {
    const r = dots.getBoundingClientRect();
    const sec = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      .map((el) => el.closest(".ab")).find(Boolean);
    const view = sec?.classList.contains("ab--light") ? "globe" : "vertical";
    if (bar.dataset.view === view) return;
    if (bar.dataset.view) bar.dataset.transition = `to-${view}`;   // lần đầu: đứng yên, không anim
    bar.dataset.view = view;
  };
  syncDots();
  addEventListener("scroll", () => requestAnimationFrame(syncDots), { passive: true });

  const clock = $(".hero__clock time");
  if (clock) {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
    });
    const paint = () => { clock.textContent = `VN ${fmt.format(new Date())}`; };
    paint();
    setInterval(paint, 1000);
  }

  // Chữ tách dòng, mỗi dòng nằm trong mask riêng.
  // ponytail: không tách lại khi đổi cỡ màn (autoSplit tắt để không phá timeline); cần thì reload.
  const lines = (sel) => $$(sel).flatMap((el) =>
    el._lines || (el._lines = SplitText.create(el, { type: "lines", mask: "lines", linesClass: "line" }).lines));
  // Ra khỏi mask bằng y (px) — vào dùng yPercent, 2 thành phần tách nhau nên không giẫm lên nhau
  const up = (el) => -el.offsetHeight * 1.08;

  // =====================================================================
  // Timeline: năm, ảnh, mô tả cùng đọc 1 biến p (0 → n-1)
  // =====================================================================
  const TL = { bigH: 548, smallH: 319, gap: 12 };
  const tlEl = $(".timeline");
  const strip = $(".tl__strip", tlEl);
  const tlImgs = $$(".tl__strip img", tlEl);
  // Năm kiểu đồng hồ đếm: mỗi vị trí chữ số là 1 cột 0–9 trong mask riêng; ngoặc đứng yên
  const yearEl = $(".tl__year", tlEl);
  const YEARS = yearEl.dataset.years.trim().split(/\s+/);
  const digitsEl = $(".tl__digits", yearEl);
  digitsEl.setAttribute("aria-hidden", "true");
  const cols = [...YEARS[0]].map(() => {
    const m = document.createElement("span");
    m.className = "dg";
    m.innerHTML = `<span class="dg__s">${[..."0123456789"].map((d) => `<span>${d}</span>`).join("")}</span>`;
    digitsEl.appendChild(m);
    return m.firstChild;
  });
  const descs = $$(".tl__desc p", tlEl);
  const N = tlImgs.length;
  const tlState = { p: 0 };

  const drawTimeline = () => {
    const p = tlState.p, k = kH();
    strip.style.setProperty("--k", k);
    const f = tlImgs.map((_, i) => Math.max(0, 1 - Math.abs(i - p)));
    const h = f.map((x) => (TL.smallH + (TL.bigH - TL.smallH) * x) * k);
    const top = [];
    h.reduce((y, hi, i) => ((top[i] = y), y + hi + TL.gap * k), 0);
    const i0 = Math.min(N - 1, Math.floor(p)), i1 = Math.min(N - 1, i0 + 1);
    const c0 = top[i0] + h[i0] / 2;
    const c = c0 + (top[i1] + h[i1] / 2 - c0) * (p - i0);
    const shift = strip.clientHeight / 2 - c;
    tlImgs.forEach((el, i) => {
      el.style.height = `${h[i].toFixed(1)}px`;
      el.style.transform = `translate3d(0, ${(top[i] + shift).toFixed(2)}px, 0)`;
    });
    // Chữ số nào khác nhau giữa 2 năm kề thì lăn, chữ số giống thì đứng yên
    const fs = parseFloat(getComputedStyle(yearEl).fontSize);
    const a = YEARS[i0], b = YEARS[i1], fr = p - i0;
    cols.forEach((col, j) => gsap.set(col, { y: -lerp(+a[j], +b[j], fr) * fs }));
    yearEl.setAttribute("aria-label", `(${YEARS[Math.round(p)]})`);
    descs.forEach((el, i) => {
      const d = i - p;
      el.style.transform = `translate3d(0, ${(d * 110).toFixed(2)}%, 0)`;
      el.style.opacity = clamp(1 - Math.abs(d) * 1.6).toFixed(3);
      el.style.visibility = Math.abs(d) < 1 ? "" : "hidden";
    });
  };

  // =====================================================================
  // Symbol: 1 SVG, mọi hình cùng 1 hệ toạ độ (khung 462, tâm 231, R 230.5)
  // Vẽ màu trắng; lớp .philo__ink difference → hiện đen trên nền trắng.
  // =====================================================================
  const C = 231, R = 230.5, RS = R / 2;
  const INK = "#fff", PAPER = "#000", GREY = "#262626";   // sau difference: đen · trắng · #D9D9D9
  const svg = $(".philo__svg");
  const NS = "http://www.w3.org/2000/svg";
  const mk = (tag, attrs, parent = svg) => {
    const el = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    parent.appendChild(el);
    return el;
  };
  const ring = mk("circle", { cx: C, cy: C, r: R, stroke: GREY, "pathLength": 1, "vector-effect": "non-scaling-stroke" });
  const arc = mk("circle", {
    cx: C, cy: C, r: R, stroke: INK, "pathLength": 1, "vector-effect": "non-scaling-stroke",
    transform: `translate(462 0) scale(-1 1) rotate(-90 ${C} ${C})`,   // bắt đầu ở đỉnh, chạy ngược kim đồng hồ
  });
  const arcDot = mk("circle", { r: 4.5, fill: INK });
  // Âm dương: nửa phải + bụng dưới trái, khoét bụng trên phải. Mắt ở (C, C ∓ R/2).
  const yin = mk("path", {
    fill: INK,
    d: `M${C} ${C - R} A${R} ${R} 0 0 1 ${C} ${C + R} A${RS} ${RS} 0 0 1 ${C} ${C} A${RS} ${RS} 0 0 0 ${C} ${C - R} Z`,
  });
  const burst = mk("g", {});
  const dotA = mk("circle", { r: 25.667, fill: INK });                                  // chấm đặc
  const dotB = mk("circle", { r: 25.167, fill: PAPER, stroke: INK, "stroke-width": 1, "vector-effect": "non-scaling-stroke" }); // chấm rỗng, viền 1px, mép ngoài = chấm đặc

  // Tia + hạt (image 78 trong Figma) — sinh cố định theo seed để lần nào cũng giống nhau
  let seed = 17;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const RAYS = Array.from({ length: 44 }, () => {
    const a = rnd() * Math.PI * 2;
    const len = 70 + Math.pow(rnd(), 0.7) * 360;
    const ray = { a, len, delay: rnd(), line: mk("line", { x1: C, y1: C, stroke: INK, "stroke-width": 1 }, burst) };
    ray.dot = mk("circle", { r: 1.5 + rnd() * 3, fill: INK }, burst);
    return ray;
  });
  const caps = $$(".philo__caption p");
  const sym = { t: 0, enter: reduce ? 1 : 0 };

  const drawSymbol = () => {
    const { t, enter: e } = sym;
    svg.style.setProperty("--k", Math.min(1, kH()));

    // Vòng + cung tiến trình: 1/4 → 1/2 → 3/4 → tròn (khớp 4 frame Figma)
    ring.style.strokeDasharray = `${e} 1`;
    const frac = (0.25 + 0.75 * seg(t, 0.1, 0.85)) * e;
    arc.style.strokeDasharray = `${frac} 1`;
    const fa = frac * Math.PI * 2;
    arcDot.setAttribute("cx", (C - R * Math.sin(fa)).toFixed(2));
    arcDot.setAttribute("cy", (C - R * Math.cos(fa)).toFixed(2));
    const fade = 1 - io(seg(t, 0.93, 1));
    ring.style.opacity = arc.style.opacity = arcDot.style.opacity = fade;

    // Hai chấm: toạ độ cực quanh tâm. A ở góc th, B đối diện.
    const sB = io(seg(t, 0.1, 0.3));       // chấm xoay thành mắt âm dương
    const sC = io(seg(t, 0.3, 0.4));       // âm dương xoay 180° (trắng lên trên), giữ tới 0.45
    const sD = io(seg(t, 0.45, 0.65));     // âm dương tan, 2 chấm quay quỹ đạo
    const sE = io(seg(t, 0.65, 0.8));      // 2 chấm hội về tâm
    const sF = seg(t, 0.8, 0.92);          // bung tia
    const sG = io(seg(t, 0.92, 1));        // tia tản ra, nhường chỗ footer
    const th = (180 + 90 * sB + 180 * sC + 180 * sD + 90 * sE) * Math.PI / 180;
    const rho = sE > 0 ? lerp(153, 0, sE) : sD > 0 ? lerp(RS, 153, sD) : lerp(31.4, RS, sB);
    const oy = 13.3 * (1 - sB);            // Figma: cặp chấm đầu tiên hơi thấp hơn tâm
    const dotScale = e * lerp(1, 0.18, io(sF)) * (1 - sG);
    [[dotA, th], [dotB, th + Math.PI]].forEach(([el, a]) => {
      el.setAttribute("cx", (C + rho * Math.cos(a)).toFixed(2));
      el.setAttribute("cy", (C + oy + rho * Math.sin(a)).toFixed(2));
      el.style.transformOrigin = `${el.getAttribute("cx")}px ${el.getAttribute("cy")}px`;
      el.style.transform = `scale(${dotScale.toFixed(4)})`;
    });
    // Thân âm dương xoay cùng cặp mắt (mắt A ở đỉnh khi rot = 0)
    const bodyScale = out(sB) * (1 - io(seg(t, 0.45, 0.6)));
    const rot = (th * 180) / Math.PI - 270;
    yin.setAttribute("transform", `rotate(${rot.toFixed(2)} ${C} ${C}) translate(${C} ${C}) scale(${bodyScale.toFixed(4)}) translate(${-C} ${-C})`);
    yin.style.visibility = bodyScale > 0.001 ? "" : "hidden";

    // Tia bung từ tâm, mỗi tia trễ một chút; rồi tản ra ngoài và mờ đi
    burst.style.visibility = sF > 0 ? "" : "hidden";
    RAYS.forEach((r) => {
      const g = out(clamp(sF * 1.6 - r.delay * 0.6)) * (1 + 1.3 * sG);
      const x = C + Math.cos(r.a) * r.len * g, y = C + Math.sin(r.a) * r.len * g;
      r.line.setAttribute("x2", x.toFixed(2));
      r.line.setAttribute("y2", y.toFixed(2));
      r.line.style.opacity = 1 - sG;
      r.dot.setAttribute("cx", x.toFixed(2));
      r.dot.setAttribute("cy", y.toFixed(2));
      r.dot.style.opacity = g > 0.05 ? 1 - io(seg(t, 0.96, 1)) : 0;
    });

    // Caption đổi theo chặng, trượt dọc trong mask
    const ci = seg(t, 0.24, 0.3) + seg(t, 0.49, 0.55) + seg(t, 0.74, 0.8);
    caps.forEach((el, i) => {
      const d = i - ci;
      el.style.transform = `translate3d(0, ${(d * 100).toFixed(2)}%, 0)`;
      el.style.visibility = Math.abs(d) < 1 ? "" : "hidden";
    });
  };

  // =====================================================================
  // Dàn cảnh
  // =====================================================================
  const build = () => {
    const vh = () => innerHeight;
    const S = { scrub: 0.7 };
    // Hiệu ứng vào: chạy 1 lần khi cảnh xuất hiện, không tua ngược theo cuộn (durations ×2 qua timeScale)
    const once = (trigger, start) => gsap.timeline({ defaults: { ease: "power3.out" }, scrollTrigger: { trigger, start, once: true } }).timeScale(0.5);

    // ---------- Giữ: Origin và Foundation đứng yên một nhịp cho người xem đọc hết bố cục ----------
    // (tạo theo đúng thứ tự trên trang để ScrollTrigger tính khoảng ghim đúng)
    ScrollTrigger.create({ trigger: ".origin", start: "top top", end: "+=45%", pin: true });

    // ---------- Timeline: ghim, 6 năm, cuộn liền không dừng ----------
    const tlPin = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: tlEl, start: "top top",
        // Các năm + đúng 1 màn cho Foundation trượt chồng lên (Foundation có margin-top -100svh)
        end: () => `+=${vh() * (0.85 * (N - 1) + 1)}`,
        pin: true, scrub: reduce ? true : 0.7, invalidateOnRefresh: true,
      },
    });
    // Chạy liền 1 mạch, không dừng ở từng năm
    tlPin.to(tlState, { p: N - 1, duration: N - 1, ease: "none", onUpdate: drawTimeline });
    // Năm cuối vừa vào chỗ → Foundation trượt lên phủ ngay; Timeline đứng yên phía sau
    tlPin.to({}, { duration: 1 / 0.85 });

    // Foundation ghim không chừa chỗ: Philosophy nằm ngay bên dưới, cùng vị trí
    const fdPin = ScrollTrigger.create({ trigger: ".foundation", start: "top top", end: "+=155%", pin: true, pinSpacing: false });

    // ---------- Symbol: ghim từ lúc Foundation ghim (155vh chuyển cảnh tại chỗ) + ~350vh + 1 màn cho Footer trượt chồng lên ----------
    const LEAD = 1.55 / 3.5;
    const symTl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: ".philo", start: "top top", end: () => `+=${vh() * (1.55 + 3.5 + 1)}`,
        pin: true, scrub: reduce ? true : 0.9, invalidateOnRefresh: true,
      },
    });
    symTl.to({}, { duration: LEAD })   // chờ Foundation rút xong, Philosophy hiện tại chỗ
      .to(sym, { t: 1, duration: 1, onUpdate: drawSymbol })
      .to({}, { duration: 1 / 3.5 });   // Philosophy đứng yên phía sau khi Footer phủ lên

    ScrollTrigger.addEventListener("refresh", () => { drawTimeline(); drawSymbol(); });
    if (reduce) { drawTimeline(); drawSymbol(); return; }   // giảm chuyển động: chỉ giữ 2 cảnh ghim (để đọc đủ nội dung)

    // ---------- Intro: vào lúc tải trang ----------
    // Phần rút ra (theo cuộn) chỉ dựng khi phần vào xong, để nó ghi nhận đúng trạng thái đã hiện;
    // người xem cuộn sớm thì tua phần vào tới cuối ngay.
    const introIn = gsap.timeline({ delay: 0.15, defaults: { ease: "power3.out" }, onComplete: () => introOut() })
      .fromTo(".intro__img", { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.4, ease: "power3.inOut" }, 0)
      .from(".intro__img img", { scale: 1.08, duration: 1.8 }, 0)
      .from(lines(".intro__lead"), { yPercent: 100, duration: 1.2, stagger: 0.08 }, 0.25)
      .from(lines(".intro__bio"), { yPercent: 100, duration: 1.1, stagger: 0.06 }, 0.45)
      .from(".intro__title > span", { yPercent: 100, duration: 1.4, stagger: 0.1 }, 0.35)
      .from(".intro__meta", { opacity: 0, duration: 1 }, 0.8);
    addEventListener("scroll", () => introIn.progress(1), { once: true, passive: true });

    // ---------- Intro → Origin: Intro ghim tại chỗ, Origin trượt lên phủ; Intro rút qua mask ----------
    let introBuilt = false;
    const introOut = () => !introBuilt && (introBuilt = true) && gsap.timeline({ scrollTrigger: { trigger: ".intro", start: "top top", end: "+=100%", scrub: S.scrub, pin: true, pinSpacing: false } })
      .to(lines(".intro__lead"), { y: (i, el) => up(el), stagger: 0.03, duration: 0.3, ease: "power2.inOut" }, 0)
      .to(lines(".intro__bio"), { y: (i, el) => up(el), stagger: 0.03, duration: 0.25, ease: "power2.inOut" }, 0.02)
      .to(".intro__meta", { opacity: 0, duration: 0.2 }, 0)
      .to(".intro__title > span", { y: (i, el) => up(el), stagger: 0.04, duration: 0.3, ease: "power2.inOut" }, 0.02)
      // Chân dung trôi chậm hơn chữ, khép lại từ dưới lên
      .to(".intro__img", { y: () => -vh() * 0.18, duration: 0.8, ease: "none" }, 0)
      .to(".intro__img", { clipPath: "inset(0% 0% 100% 0%)", duration: 0.5, ease: "power2.inOut" }, 0.25)
      .to({}, { duration: 0.2 });

    // Origin vào: 3 dòng chữ lần lượt, thumbnail mở mask, đoạn chữ vào sau cùng
    once(".origin", "top 60%")
      .from(".origin__title .m > span", { yPercent: 100, duration: 0.45, stagger: 0.1 }, 0)
      .from(".origin__index > span", { yPercent: 100, duration: 0.4 }, 0.1)
      .from(".origin .ab__tags", { opacity: 0, duration: 0.3 }, 0.2)
      .from(".origin .clip", { clipPath: "inset(100% 0 0 0)", duration: 0.45, stagger: 0.08 }, 0.3)
      .from(".origin .clip img", { scale: 1.04, duration: 0.6, stagger: 0.08 }, 0.3)
      .from(lines(".origin__body"), { yPercent: 100, duration: 0.4, stagger: 0.03 }, 0.5);

    // ---------- Origin → Timeline: tiêu đề/tags rút; ảnh + đoạn chữ cuộn theo trang (không parallax) ----------
    gsap.timeline({ scrollTrigger: { trigger: ".timeline", start: "top bottom", end: "top top", scrub: 0.8 } })
      .to(".origin__title .m > span", { y: (i, el) => up(el), stagger: 0.06, duration: 0.4, ease: "power2.inOut" }, 0.15)
      .to(".origin__index > span", { y: (i, el) => up(el), duration: 0.35, ease: "power2.inOut" }, 0.15)
      .to(".origin .ab__tags", { opacity: 0, duration: 0.3 }, 0.1)
      .to({}, { duration: 1 }, 0);   // giữ nhịp cũ trên toàn quãng cuộn
    // Timeline vào (1 lần)
    once(".timeline", "top 50%")
      .from(strip, { y: () => vh() * 0.2, duration: 0.8 }, 0)
      .from(".dg__s", { yPercent: -10, duration: 0.35, stagger: 0.04 }, 0.3)
      .from(lines(".tl__head"), { yPercent: 100, duration: 0.35, stagger: 0.06 }, 0.25)
      .from(".tl__desc", { clipPath: "inset(0 0 100% 0)", duration: 0.35 }, 0.4)
      .from(".tl__tags, .tl__archive", { opacity: 0, duration: 0.3 }, 0.4);

    // ---------- Timeline → Foundation: nền đã trắng (tấm veil); bố cục mới hiện theo thứ tự ----------
    const fd = ".foundation";
    once(fd, "top 50%")
      .from(lines(".foundation__title"), { yPercent: 100, duration: 0.4, stagger: 0.1 }, 0)
      .from(".foundation__index > span", { yPercent: 100, duration: 0.35 }, 0.1)
      .fromTo(`${fd} .clip`, { clipPath: "inset(100% 0% 0% 0%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: 0.45, stagger: 0.07, ease: "power3.inOut" }, 0.3)
      .from(`${fd} .clip img`, { scale: 1.08, duration: 0.6, stagger: 0.07 }, 0.3)
      .from(lines(".foundation__lead"), { yPercent: 100, duration: 0.35, stagger: 0.05 }, 0.55)
      .from(lines(".foundation__body"), { yPercent: 100, duration: 0.35, stagger: 0.04 }, 0.62);

    // ---------- Foundation → Symbol: tại chỗ. Foundation trong suốt, ảnh/chữ rút; Philosophy bên dưới hiện đúng vị trí ----------
    gsap.timeline({ scrollTrigger: { trigger: fd, start: "top top", end: "+=155%", scrub: 0.8 } })
      .to(fd, { backgroundColor: "rgba(255,255,255,0)", duration: 0.01 }, 0.44)   // trong suốt khi nội dung đã rút, trước lúc Philosophy vào (0.45)
      .to(lines(".foundation__title"), { y: (i, el) => up(el), stagger: 0.05, duration: 0.35, ease: "power2.inOut" }, 0.05)
      .to(".foundation__index > span", { y: (i, el) => up(el), duration: 0.3, ease: "power2.inOut" }, 0.05)
      // Rút cắt trên img (hiệu ứng vào cắt trên .clip) → 2 tween không giành nhau khi cuộn nhanh
      .fromTo(`${fd} .clip img`, { clipPath: "inset(0% 0% 0% 0%)" },
        { clipPath: "inset(0% 0% 100% 0%)", duration: 0.4, stagger: 0.05, ease: "power2.inOut", immediateRender: false }, 0.05)
      .to(lines(".foundation__lead, .foundation__body"), { y: (i, el) => up(el), stagger: 0.02, duration: 0.3, ease: "power2.inOut" }, 0.15)
      .to({}, { duration: 0.1 }, 0.9);   // giữ nhịp: Foundation rút xong trong ~nửa đầu quãng ghim
    // Symbol vào (1 lần, khi Foundation đã rút ~70vh): tiêu đề, (17)(26), vòng tròn tự vẽ, 2 chấm hiện
    once(fd, () => fdPin.start + vh() * 0.7)   // tính từ điểm ghim (vị trí "top -70%" bị cộng thêm khoảng ghim)
      .from(lines(".philo__title"), { yPercent: 100, duration: 0.35, stagger: 0.08 }, 0)
      .from(".philo__num > span", { yPercent: 100, duration: 0.4, stagger: 0.06 }, 0.05)
      .fromTo(sym, { enter: 0 }, { enter: 1, duration: 0.5, ease: "power2.out", onUpdate: drawSymbol }, 0.05)
      .from(".philo__caption", { opacity: 0, duration: 0.3 }, 0.25);

    // ---------- Symbol → Footer: Footer trượt chồng lên; logo chấm mở từ tâm, chữ vào sau ----------
    const bar = $(".about-bar");
    // Nav trượt hẳn lên khỏi màn ngay đầu cảnh footer, quay lại khi cuộn ngược
    gsap.to(bar, { y: () => -(bar.offsetTop + bar.offsetHeight + 8), ease: "power2.in", scrollTrigger: { trigger: ".footer", start: "top bottom", end: "top 75%", scrub: 0.6 } });
    once(".footer", "top 40%")
      .from(".footer__line", { scaleX: 0, transformOrigin: "0 50%", duration: 0.4, ease: "power2.inOut" }, 0)
      .from(".footer .f-in", { yPercent: 60, opacity: 0, duration: 0.3, stagger: 0.04 }, 0.05);
  };

  const start = () => {
    drawTimeline();
    drawSymbol();
    build();
    // Đo lại khi ảnh tải xong
    addEventListener("load", () => ScrollTrigger.refresh());
  };
  (document.fonts?.ready || Promise.resolve()).then(start);
})();
