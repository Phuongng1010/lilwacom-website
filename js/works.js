// Danh sách ảnh dùng chung cho Vertical, Globe và trang chi tiết năm.
// Sửa số ảnh ở đây là cả 3 nơi đổi theo, nên Vertical và Globe luôn bằng số ảnh nhau.
window.LILWC = (() => {
  const FIRST = 2026, LAST = 2017;
  const PER_YEAR = 4;
  const COUNT = { 2026: 10, 2025: 6 }; // năm nào khác PER_YEAR thì ghi ở đây

  // ponytail: mới có 15 file nên ảnh còn lặp và chưa đúng năm — có ảnh thật thì viết tay danh sách file từng năm.
  // Dọc / ngang xen kẽ; tổng số ô chẵn nên chỗ nối vòng cũng xen kẽ.
  const f = (n) => `work-${String(n).padStart(2, "0")}.jpg`;
  const PORTRAIT = [3, 4, 5, 7, 8, 9, 10, 13, 14, 15].map(f);
  const LANDSCAPE = [1, 2, 6, 11, 12].map(f);
  const fileAt = (i) => (i % 2 ? LANDSCAPE[(i >> 1) % LANDSCAPE.length] : PORTRAIT[(i >> 1) % PORTRAIT.length]);

  const years = [];
  const items = [];                    // { id, year, yi: thứ tự năm, k: thứ tự trong năm, file }
  for (let year = FIRST; year >= LAST; year--) {
    const yi = years.push(year) - 1;
    for (let k = 0; k < (COUNT[year] ?? PER_YEAR); k++) {
      items.push({ id: items.length, year, yi, k, file: fileAt(items.length) });
    }
  }
  return { dir: "assets/images/home/", years, items };
})();
