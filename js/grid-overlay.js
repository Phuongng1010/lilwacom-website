// Bấm phím G để bật/tắt lớp phủ lưới 12 cột (chỉ để soát layout).
document.addEventListener("keydown", (e) => {
  if (e.key.toLowerCase() !== "g" || e.target.closest("input, textarea, [contenteditable]")) return;
  document.body.classList.toggle("show-grid");
});
