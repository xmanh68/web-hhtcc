// Hiệu ứng nhẹ: tự chuyển ảnh đầu trang, hiện dần khi cuộn. Tôn trọng chế độ giảm chuyển động.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const slides = [...document.querySelectorAll(".hero-photo .slide")];
  const dots = [...document.querySelectorAll(".slide-dots button")];
  let cur = 0, timer;
  const go = (n) => {
    slides[cur].classList.remove("on"); dots[cur] && dots[cur].setAttribute("aria-selected", "false");
    cur = (n + slides.length) % slides.length;
    slides[cur].classList.add("on"); dots[cur] && dots[cur].setAttribute("aria-selected", "true");
  };
  const start = () => { if (!reduce && slides.length > 1) timer = setInterval(() => go(cur + 1), 6000); };
  dots.forEach((d, i) => d.addEventListener("click", () => { clearInterval(timer); go(i); start(); }));
  start();

  if (reduce || !("IntersectionObserver" in window)) return;
  document.documentElement.classList.add("anim");
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".reveal").forEach((el, i) => { el.style.transitionDelay = (i % 5) * 70 + "ms"; io.observe(el); });
})();
