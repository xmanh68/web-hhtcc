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

// Trang chủ: chấm điều hướng bên phải, đo chiều cao đầu trang để cuộn từng màn hình khớp
(() => {
  const root = document.documentElement;
  if (!root.classList.contains("home-snap")) return;
  const hdr = document.querySelector(".site-header"), ftr = document.querySelector(".site-footer");
  const size = () => {
    root.style.setProperty("--hdr", hdr.offsetHeight + "px");
    if (ftr) root.style.setProperty("--ftr", ftr.offsetHeight + "px");
  };
  size(); addEventListener("resize", size);
  const screens = [...document.querySelectorAll(".screen")];
  screens.forEach((s, i) => (s.id = s.id || "man-" + (i + 1)));
  const nav = document.createElement("ul");
  nav.className = "home-dots"; nav.setAttribute("aria-label", "Các phần trang chủ");
  nav.innerHTML = screens.map((s) => `<li><a href="#${s.id}"><span>${s.dataset.name || ""}</span></a></li>`).join("");
  document.body.appendChild(nav);
  const links = [...nav.querySelectorAll("a")];
  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) links.forEach((l) => l.setAttribute("aria-current", l.getAttribute("href") === "#" + e.target.id ? "true" : "false"));
  }), { threshold: 0.5 });
  screens.forEach((s) => io.observe(s));
})();
