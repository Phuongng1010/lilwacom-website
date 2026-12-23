# HANDOFF — Lilwacom website (LILWC)

Tài liệu bàn giao cho Claude (VS Code). Đọc hết file này trước khi sửa code.

## 1. Dự án là gì

Portfolio cá nhân của Son — 2D artist, bắt đầu vẽ năm 2017 lúc 25 tuổi.
Phong cách: editorial, tối giản, đen/trắng, lưới 12 cột, chữ lớn, nhiều chuyển động theo cuộn.

- **Stack:** HTML + CSS + JS thuần, tĩnh. Không build, không framework, không npm.
- **Thư viện:** để sẵn trong `assets/vendor/` (không có CDN):
  - GSAP 3.15.0 + ScrollTrigger + SplitText
  - Lenis 1.3.31
  - Three.js 0.187
- **Ngôn ngữ làm việc:** user viết tiếng Việt → trả lời tiếng Việt. Comment trong code cũng tiếng Việt.

## 2. Chạy dự án

Cần chạy qua server local. Mở file bằng `file://` thì globe 3D và một số tương tác không chạy.

```bash
cd "/Users/jessica/Documents/Lilwacom website"
python3 -m http.server 5173
```

Rồi mở:
- http://localhost:5173/ — trang Index
- http://localhost:5173/about.html — trang About

`.claude/launch.json` có sẵn cấu hình server Node cho cổng 5173 và 5174.

Bấm phím **G** trên trang để bật/tắt lớp phủ lưới 12 cột.

## 3. Nguồn thiết kế (Figma)

- File: **"Visualizers Club - Pb"**, fileKey `36QShu0Yfrb7aX512tGYAB`.
- Tài khoản chỉ có quyền xem: `get_screenshot` bị chặn, nhưng `get_design_context` vẫn chạy và trả kèm ảnh.
- **TYPESCALE** (node `92:1122`) → đã dựng thành `css/variables.css` + `css/base.css`.
- Page "Buổi 5 - Nhịp và Sức căng thị giác" (`133:37`):
  - **Home** — section `147:21820`; frame `hero/vertical` `133:1344`, `hero/Globe` `162:8120`.
  - **About/update** — section `261:14`. Đây là nguồn của trang About hiện tại.

### Tên section của trang About

User gọi section bằng đúng tên frame trong Figma. Thứ tự trên trang:

| Tên user dùng | Node Figma | Class trong code |
|---|---|---|
| Intro | `261:15` | `.intro` |
| Origin | `261:90` | `.origin` |
| Timeline | `261:39`, `261:65` | `.timeline` |
| Foundation/The practice | `261:130` | `.foundation` |
| PHILOSOPHY /what i believe | `261:155`, `261:184`, `261:215`, `261:244` (4 nấc) + ghi chú anim ở `261:273` | `.philo` |
| Footer | `261:282` | `.footer` |

## 4. Quy ước làm việc (user đã chốt)

1. **Làm từng phần.** Chỉ làm đúng section/link user giao. Không tự dựng thêm trang hay section khác.
2. **Căn theo lưới.** Figma lệch lưới vài px (ví dụ x=12 thay vì margin 16) thì căn về lưới 12 cột (margin 16, gutter 16). Sau đó liệt kê ngắn các chỗ đã căn trong báo cáo.
3. **Lab chỉnh tham số.** User thích kiểu lab: trang iframe + bảng settings + nút "Copy config", giao tiếp qua `postMessage`. Ví dụ: `cursor-lab.html`, `strip-lab.html`, `globe-lab.html`. Mỗi file JS có khối `CONFIG` ở đầu để dán config vào.
4. **Không thêm thư viện mới** nếu vài dòng code làm được. Thư viện nào cũng để trong `assets/vendor/`.
5. **Kiểm tra trên trình duyệt** sau mỗi thay đổi nhìn thấy được: chạy server, cuộn thử xuôi + ngược, xem console.

## 5. Cấu trúc file

```
index.html            Trang Index (hero: 2 chế độ Vertical / Globe)
about.html            Trang About (6 section, chuyển động theo cuộn)
typescale.html        Trang xem type scale
cursor-lab.html       Lab chỉnh cursor hero
strip-lab.html        Lab chỉnh dải ảnh dọc (Index)
globe-lab.html        Lab chỉnh globe 3D

css/variables.css     Token: font, màu, lưới, type scale (Figma TYPESCALE)
css/base.css          Reset, .grid, .t-* type classes, lớp phủ lưới
css/typescale.css     Riêng cho typescale.html
css/home.css          Index hero. About cũng dùng lại phần header: .logo, .nav, .mono, toggle
css/about.css         Trang About
css/work-detail.css   Trang chi tiết năm (phủ lên hero ở Index)

js/works.js           Danh sách ảnh theo năm, dùng chung cho Vertical / Globe / chi tiết (48 ô: 2026 có 10, 2025 có 6, các năm khác 4)
js/work-detail.js     Index: click ảnh → focus → phồng lên có gợn sóng (WebGL2) → trang chi tiết năm (CONFIG ở đầu file)
js/home.js            Index: đổi mode Vertical/Globe, đồng hồ giờ VN
js/hero-strip.js      Index: bánh xe ảnh 3D 360° cuộn vô tận + cột năm (CONFIG ở đầu file: curvature, centerScale, perspective…)
js/globe3d.js         Index: globe 3D Three.js
js/hero-cursor.js     Index: cursor chấm / vòng "VIEW WORK" khi chuột nằm trên ảnh
js/text-reveal.js     Index: chữ trượt lên trong mask (SplitText) khi tải trang
js/about.js           About: toàn bộ dàn cảnh cuộn (xem mục 7)
js/grid-overlay.js    Phím G bật lưới

assets/fonts/         Helvetica Now Display Regular/Medium/Bold (Monotype, trả phí) + Fragment Mono (OFL)
assets/images/home/   Ảnh Index (work-01..15.jpg, globe.png)
assets/images/about/  Ảnh About (intro, origin-1/2, tl-1..6 — tl-4/5 là .jpg, footer-logo)
assets/icons/         registered.svg (dấu ®), dot-active.svg
assets/vendor/        gsap/, lenis/, three/
```

## 6. Design tokens chính

- **Font:** `--font-sans` = Helvetica Now Display, `--font-mono` = Fragment Mono.
- **Màu:** `--color-ink: #0d0d0d` (nền tối), trắng `#fff`. Chữ phụ dùng opacity 0.4–0.8.
- **Lưới:** 12 cột, margin 16, gutter 16. Mobile 4 cột (tạm, Figma chưa có bản mobile).
- **Type** (chạm đúng giá trị Figma ở màn 1440):

| Token | Size / line-height / letter-spacing |
|---|---|
| Display | 130 / 0.9 / -3% |
| H1 | 80 |
| H2 | 50 / 1.1 / -3% |
| H3 | 32 / 1.15 / -1% |
| Body | 16 / 1.4 |
| Label (mono) | 14 |

- **Khung chuẩn Figma:** 1440 × 850.

## 7. Trang About — kiến trúc chuyển động

**Bố cục:**
- Mỗi section cao 1 màn (`100svh`, tối thiểu 720px).
- Phần tử đặt `position:absolute` theo lưới qua class `.at` + `style="--c:N"`, nghĩa là mép trái nằm ở cột N. `--cw` là độ rộng 1 cột.
- Toạ độ dọc lấy từ Figma. Phần tử ở giữa màn dùng `calc(50% ± …)`, phần tử ở đáy dùng `bottom:16px`.

**Nav:** một header cố định dùng chung, `mix-blend-mode: difference`, nên tự trắng trên nền tối và đen trên nền trắng.

**Chuyển động** (`js/about.js`, một hệ duy nhất):
- Lenis cuộn mượt, đồng bộ với ScrollTrigger qua `gsap.ticker`.
- Mọi hiệu ứng chạy theo cuộn (scrub), nên cuộn ngược là tua ngược. Không có snap, không chặn con lăn.
- Mỗi cảnh có 4 pha: vào → lắng → giữ → ra. Cảnh ra chồng lên cảnh vào khoảng 15–30% quãng cuộn.
- Class đánh dấu cách vào/ra:
  - `.split` → SplitText tách dòng, mỗi dòng nằm trong mask riêng.
  - `.m > span` → một khối chữ trong mask.
  - `.clip` → ảnh mở ra bằng `clip-path`.
- **Quy tắc tránh xung đột:** phần vào dùng `yPercent` / `clip-path`, phần ra dùng `y` (px) / `opacity`. Không cho 2 timeline cùng animate một thuộc tính. Lỗi cũ chính là ở chỗ này.

**Chuỗi cảnh:**

| Cảnh | Cách chạy |
|---|---|
| Intro | Vào lúc tải trang (`introIn`). Phần ra (`introOut`) chỉ dựng sau khi phần vào xong. Cuộn sớm thì tua phần vào tới cuối. |
| Intro → Origin | Intro được ghim (`pinSpacing:false`), Origin nền trong suốt trượt lên phủ. Chữ Intro rút qua mask, chân dung trôi chậm hơn chữ. |
| Origin | Ghim giữ 45vh. |
| Origin → Timeline | Origin rút theo lớp, cột ảnh Timeline dâng lên. |
| Timeline | Ghim. Năm, ảnh, mô tả cùng đọc 1 biến `tlState.p` (0 → 5) qua `drawTimeline()`. Mỗi năm giữ 0.4, chuyển 0.6. Năm: `(` `)` đứng yên, cả cụm 4 số nằm trong 1 mask (`.tl__digits`), các năm xếp cột trong `.tl__yrs` và lăn cùng nhau theo `p`. Mọi ảnh cùng cỡ `TL.bigH` = 548 (đã bỏ hiệu ứng ảnh to dần ở giữa). Pin dư đúng 1 màn cho Foundation trượt chồng lên. |
| Foundation | `margin-top: -100svh` → trượt lên phủ Timeline đang ghim ngay khi năm cuối vào chỗ, không có quãng chết. Hiện dần: tiêu đề → 4 ảnh → chữ. Ghim giữ 55vh. Ảnh: mask dọc giống chân dung Intro (mở từ dưới lên + ảnh trong khung thu từ 1.08), lúc ra khép mask tại chỗ, khung không dịch. Khung rộng đúng 2 cột (`.fd__img`), cao theo `aspect-ratio` Figma. |
| Symbol (Philosophy) | Ghim 350vh. Một SVG dựng bằng JS (`drawSymbol()`, biến `sym.t` 0 → 1). Lớp `.philo__ink` vẽ màu trắng + `difference`, nên hiện đen trên nền trắng và tự lật trắng khi tấm `.philo__veil` đen dâng lên ở t 0.9 → 1. |
| Footer | Cao đúng 1 màn. Logo chấm sát mép trên; khối thông tin bám đáy (`top: calc(100% - 223px)`, đường kẻ `100% - 52px`). Nav cố định trượt lên khỏi màn ở đầu cảnh footer, cuộn ngược thì quay lại. Logo mở bằng mask tròn, rồi nav/contact vào. |

**Các chặng của Symbol** (theo `sym.t`):

| t | Chuyện gì xảy ra |
|---|---|
| 0 – 0.10 | 2 chấm (1 đặc, 1 rỗng) |
| 0.10 – 0.30 | Chấm xoay thành mắt, âm dương lớn dần |
| 0.30 – 0.45 | Xoay 180° rồi giữ |
| 0.45 – 0.65 | Âm dương tan, 2 chấm quay quỹ đạo |
| 0.65 – 0.80 | 2 chấm hội về tâm |
| 0.80 – 0.92 | Bung 44 tia + hạt (seed cố định) |
| 0.92 – 1 | Tia tản ra, nhường chỗ footer |

Cung đen trên vòng chạy theo tiến trình: 1/4 → 1/2 → 3/4 → tròn, khớp 4 frame Figma.

**Thời lượng** (chỉnh trong `build()` của `about.js`):
- Ghim: Origin 45vh, Timeline 0.85 × (N − 1) vh + 1 màn (cho Foundation chồng lên), Foundation 55vh, Symbol 350vh.
- Độ trễ scrub: 0.6–0.9.

**Giảm chuyển động** (`prefers-reduced-motion`): không dùng Lenis, không có hiệu ứng vào/ra, chỉ giữ 2 cảnh ghim (Timeline, Symbol) để vẫn đọc được nội dung.

## 8. Việc còn dở / hạn chế đã biết

- **Nội dung tạm:**
  - Ảnh Timeline là ảnh tạm, gán lần lượt `tl-2, tl-3, tl-4, tl-5, tl-6, tl-1` cho các năm 2017 → 2026.
  - Mô tả 2021–2026 là chữ tạm, có ghi "text tạm".
  - Foundation dùng lại `intro.png` ở cả 4 ô.
  - Link social ở footer đang là `#`.
  - Ảnh works: cần 48 (24 dọc + 24 ngang), mới có 15 (10 dọc + 5 ngang) nên đang lặp và chưa đúng năm. File hiện có cạnh dài 800px, hơi mềm ở khung lớn của trang chi tiết; ảnh thật nên ≥ 1600px. Có ảnh thì sửa `js/works.js`.
- **Chưa có bản mobile** cho About. Dưới 768px layout vỡ: cách tính cột `--cw` vẫn cố định 12 cột, chuyển động chưa tinh chỉnh cho màn hẹp.
- **Đổi cỡ màn:** SplitText không tự tách lại dòng, cần tải lại trang.
- **Footer:** hạt chưa xếp lại thành logo LILWC. Đang dùng phương án tia tản ra + mask tròn mở logo.
- **Nav ở Philosophy:** trong Figma, Philosophy không có 2 chấm tròn trên nav, nhưng nav dùng chung nên vẫn hiện.
- **Chưa test:** trackpad thật, cảm ứng, chế độ giảm chuyển động. Mới test trên preview 1440×850 (cuộn xuôi/ngược, console sạch).
- **Cache-bust:** CSS/JS gắn `?v=N` trong HTML. Sửa file nào thì tăng `v` ở mọi trang dùng file đó.

## 9. Git & trạng thái hiện tại (23/12/2026)

- Repo git, nhánh `main`. Commit message tiếng Việt, kết thúc bằng `Co-Authored-By: Claude <noreply@anthropic.com>`.
- Commit gần nhất:
  - `0b2b242` (20/12) About: Timeline đổi 2 ảnh trùng, năm lăn cả cụm trong 1 mask
  - `f397b53` (18/12) Thay 15 ảnh works, dải Vertical xen kẽ dọc/ngang
  - `0378084` (18/12) Commit đầu
- Đã commit (22/12): Timeline mọi ảnh cao 548; Index số lớn `(17)`/`(26)` co theo chiều cao màn (`216/850 × 100svh`); dải Vertical co sao cho khung ngang = 2 cột + 1 gutter (`vScale()` trong `js/hero-strip.js`); đồng bộ `home.css?v=15` ở cả 2 trang. Đã đo kiểm ở 1440×850, 1280×700, 1920×1080.
- Đã commit (23/12): Vertical thành bánh xe 3D 360° (`curvature: 0.17`, `centerScale: 1.15`); trang chi tiết từng năm (Vertical nền tối, Globe nền trắng); Vertical và Globe cùng 48 ô ảnh; cursor "VIEW WORK" khi chuột trên ảnh; `(10Y)` → `(Scroll)`. Chưa thử trên trackpad và điện thoại thật.
- Lưu ý: trên mobile lưới 4 cột nên khung ngang = 2/4 bề ngang màn, dải Vertical sẽ to. Cần xem lại khi làm bản mobile.

## 10. Bắt đầu phiên mới

1. Đọc file này, rồi mở `about.html` + `js/about.js` (hoặc file của section được giao).
2. Chạy server (mục 2), cuộn thử trang liên quan.
3. Hỏi user cần làm section nào. Làm đúng phạm vi đó, căn lưới, kiểm tra trên trình duyệt, báo cáo ngắn kèm các chỗ đã căn.
