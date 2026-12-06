// Website Công ty Hoàng Hà (hhtcc.vn) chạy trên Cloudflare Pages (chế độ _worker.js) + D1.
// Trang công khai được dựng tại máy chủ; ảnh, CSS, trang quản trị nằm trong thư mục public/.
import { handleNoibo } from "./noibo.js";
import { Marked } from "marked";
import { company, vision, mission, values, services, licenses, projects, maps, heroSlides, stats } from "./content.js";

/* ---------- tiện ích ---------- */
const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function slugify(s) {
  return String(s)
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90) || "bai-viet";
}

const safeUrl = (u = "") => {
  const s = String(u).trim();
  if (!s) return "";
  if (s.startsWith("/") && !s.startsWith("//")) return s;
  try {
    const p = new URL(s);
    return ["http:", "https:", "mailto:", "tel:"].includes(p.protocol) ? p.href : "";
  } catch {
    return "";
  }
};

const md = new Marked({ gfm: true, breaks: false });
md.use({
  renderer: {
    // Không cho chèn HTML thô từ bài viết: hiển thị như chữ thường.
    html(token) {
      return esc(token.text);
    },
    link(token) {
      const href = safeUrl(token.href);
      const text = this.parser.parseInline(token.tokens);
      if (!href) return text;
      const ext = /^https?:/.test(href) && !href.includes("hhtcc.vn");
      return `<a href="${esc(href)}"${token.title ? ` title="${esc(token.title)}"` : ""}${ext ? ' rel="noopener" target="_blank"' : ""}>${text}</a>`;
    },
    image(token) {
      const src = safeUrl(token.href);
      if (!src) return "";
      return `<figure><img src="${esc(src)}" alt="${esc(token.text)}" loading="lazy">${token.title ? `<figcaption>${esc(token.title)}</figcaption>` : ""}</figure>`;
    },
  },
});
const renderMarkdown = (s) => md.parse(String(s || ""));

const fmtDate = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const p = (n) => String(n).padStart(2, "0");
  // Giờ Việt Nam (UTC+7)
  const v = new Date(d.getTime() + 7 * 3600 * 1000);
  return `${p(v.getUTCDate())}/${p(v.getUTCMonth() + 1)}/${v.getUTCFullYear()}`;
};

const html = (body, status = 200, extra = {}) =>
  new Response(body, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": status === 200 ? "public, max-age=60" : "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
      ...extra,
    },
  });

const json = (data, status = 200) =>
  new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "authorization, content-type, x-api-key",
      "access-control-allow-methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    },
  });

/* ---------- khung trang ---------- */
const NAV = [
  ["/", "Trang chủ"],
  ["/gioi-thieu", "Giới thiệu"],
  ["/linh-vuc-hoat-dong", "Lĩnh vực hoạt động"],
  ["/nang-luc", "Năng lực"],
  ["/du-an", "Dự án"],
  ["/tin-tuc", "Tin tức"],
  ["/lien-he", "Liên hệ"],
];

function layout({ title, description, path = "/", body, origin = "https://hhtcc.vn", image = "", home = false }) {
  const fullTitle = path === "/" ? `${company.name}` : `${title} | ${company.shortName}`;
  const desc = description || "Tư vấn quản lý dự án, thiết kế, giám sát, khảo sát công trình hàng hải, cảng biển, dân dụng và hạ tầng kỹ thuật.";
  const active = (href) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));
  const nav = NAV.map(([h, t]) => `<a href="${h}"${active(h) ? ' aria-current="page"' : ""}>${t}</a>`).join("");
  return `<!doctype html>
<html lang="vi"${home ? ' class="home-snap"' : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(origin + path)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="vi_VN">
${image ? `<meta property="og:image" content="${esc(image.startsWith("/") ? origin + image : image)}">` : ""}
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/assets/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="alternate" type="application/rss+xml" title="Tin tức Hoàng Hà" href="/tin-tuc/rss.xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&family=Roboto+Condensed:wght@700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/style.css?v=10">
</head>
<body>
<a class="skip" href="#noi-dung">Bỏ qua, tới nội dung</a>
<header class="site-header">
  <div class="wrap header-row">
    <a class="brand" href="/" aria-label="${esc(company.name)}, về trang chủ">
      <img class="brand-logo" src="/assets/logo.png" width="240" height="172" alt="Logo Hoàng Hà">
      <span class="brand-names">
        <span class="name-vi">${esc(company.name)}</span>
        <span class="name-en">${esc(company.englishName)}</span>
      </span>
    </a>
    <a class="header-call" href="tel:${company.phoneHref}"><small>Điện thoại</small>${company.phone}</a>
    <details class="menu">
      <summary>Menu</summary>
      <nav class="nav" aria-label="Chính (di động)">${nav}</nav>
    </details>
  </div>
  <div class="navbar"><nav class="wrap nav nav-desktop" aria-label="Chính">${nav}</nav></div>
</header>
<main id="noi-dung">
${body}
</main>
<footer class="site-footer">
  <div class="wrap footer-grid">
    <div>
      <img class="footer-logo" src="/assets/logo.png" width="120" height="86" alt="">
      <p class="footer-name">${esc(company.name)}</p>
      <p class="footer-en">${esc(company.englishName)}</p>
      <p class="muted">Mã số thuế ${company.taxCode}</p>
    </div>
    <div>
      <p><span class="muted">Trụ sở chính</span><br>${esc(company.headOffice)}</p>
      <p><span class="muted">Văn phòng đại diện</span><br>${esc(company.repOffice)}</p>
    </div>
    <div>
      <p><span class="muted">Điện thoại</span><br><a href="tel:${company.phoneHref}">${company.phone}</a></p>
      <p><span class="muted">Di động</span><br><a href="tel:${company.hotlineHref}">${company.hotline}</a></p>
      <p><span class="muted">Email</span><br><a href="mailto:${company.email}">${company.email}</a></p>
    </div>
  </div>
  <div class="wrap footer-bottom">
    <span>© ${new Date().getUTCFullYear()} Công ty Hoàng Hà</span>
    <nav aria-label="Chân trang">${NAV.slice(1).map(([h, t]) => `<a href="${h}">${t}</a>`).join("")}</nav>
  </div>
</footer>
<a class="call-fab" href="tel:${company.hotlineHref}" aria-label="Gọi ${company.hotline}">Gọi ngay</a>
<script src="/assets/site.js?v=2" defer></script>
</body>
</html>`;
}

/* Hình nền đầu trang: hải đồ với các đường đẳng sâu, số đo độ sâu và luồng tàu có phao báo hiệu */
function heroChart() {
  const W = 1400, H = 620;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const lines = [];
  for (let k = 0; k < 16; k++) {
    const base = 40 + Math.pow(k, 1.35) * 24;
    const ph = k * 0.7;
    let d = "";
    for (let x = -20; x <= W + 20; x += 20) {
      const y = base + 26 * Math.sin(x / 210 + ph) + 14 * Math.sin(x / 95 + ph * 1.9) + (x / W) * 60;
      d += (x === -20 ? "M" : "L") + x + " " + y.toFixed(1) + " ";
    }
    lines.push(`<path d="${d}" class="${k % 5 === 4 ? "c-major" : "c-minor"}"/>`);
  }
  const marks = [];
  for (let i = 0; i < 46; i++) {
    const x = 30 + rnd() * (W - 60);
    const y = 40 + rnd() * (H - 70);
    const depth = (1.5 + (y / H) * 14 + rnd() * 2).toFixed(1);
    const [a, b] = depth.split(".");
    marks.push(`<text x="${x.toFixed(0)}" y="${y.toFixed(0)}">${a}<tspan dy="3" font-size="9">${b}</tspan></text>`);
  }
  // Luồng tàu: hai mép luồng, phao đỏ (mép trái) và phao xanh (mép phải)
  const buoys = [];
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const x1 = 560 + t * 760, y1 = 640 - t * 560;
    buoys.push(`<rect x="${(x1 - 70).toFixed(0)}" y="${(y1 - 40).toFixed(0)}" width="9" height="12" class="b-red"/>`);
    buoys.push(`<path d="M${(x1 + 60).toFixed(0)} ${(y1 - 14).toFixed(0)} l5 -12 l5 12z" class="b-green"/>`);
  }
  return `<svg class="hero-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <g class="contours">${lines.join("")}</g>
  <g class="soundings">${marks.join("")}</g>
  <path d="M500 610 L1270 50" class="channel"/><path d="M630 610 L1400 50" class="channel"/>
  <path d="M565 610 L1335 50" class="channel-axis"/>
  <g>${buoys.join("")}</g>
</svg>`;
}

/* ---------- dự án và bản đồ ---------- */
const imgUrl = (im) => (/^https?:\/\//.test(im) ? im : `/assets/du-an/${im}`);
const projImg = (p, i = 0) => (p.images && p.images[i] ? imgUrl(p.images[i]) : "/assets/du-an/cho-anh.svg");
const illusTag = (p) => (p.illustrative ? `<span class="illus">Ảnh minh họa</span>` : "");

function projectCards(list) {
  return `<ul class="project-grid">${list
    .map(
      (p) => `<li>
  <a href="/du-an/${p.slug}">
    ${illusTag(p)}<img src="${projImg(p)}" alt="${esc(p.title)}" loading="lazy" width="900" height="600">
    <span class="p-group">${esc(p.group)}</span>
    <span class="p-title">${esc(p.title)}</span>
    ${p.scope ? `<span class="p-scope">${esc(p.scope)}</span>` : ""}
  </a>
</li>`
    )
    .join("")}</ul>`;
}

function projectMosaic(list) {
  return `<ul class="mosaic">${list
    .map(
      (p, i) => `<li class="reveal${i === 0 ? " big" : ""}">
  <a href="/du-an/${p.slug}">
    ${illusTag(p)}<img src="${projImg(p)}" alt="" loading="lazy">
    <span class="m-text"><span class="p-group">${esc(p.group)}</span><span class="m-title">${esc(p.title)}</span>${p.scope ? `<span class="m-scope">${esc(p.scope)}</span>` : ""}</span>
  </a>
</li>`
    )
    .join("")}</ul>`;
}

function mapPair() {
  const cell = (label, addr, src) => `<figure class="map-cell">
      <figcaption><span class="muted">${label}</span><br>${esc(addr)}</figcaption>
      <iframe class="map" title="Bản đồ ${label}" src="${src}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
    </figure>`;
  return `<div class="map-pair">
    ${cell("Trụ sở chính", company.headOffice, maps.headOffice)}
    ${cell("Văn phòng đại diện", company.repOffice, maps.repOffice)}
  </div>`;
}

function mapBlock(screen = false) {
  return `<section class="map-band${screen ? " screen" : ""}"${screen ? ' data-name="Liên hệ"' : ""} aria-labelledby="ban-do">
  <div class="wrap">
    <div class="map-head">
      <h2 id="ban-do">Địa chỉ</h2>
      <p>Điện thoại <a href="tel:${company.phoneHref}">${company.phone}</a> · Di động <a href="tel:${company.hotlineHref}">${company.hotline}</a> · Email <a href="mailto:${company.email}">${company.email}</a></p>
    </div>
    ${mapPair()}
  </div>
</section>`;
}

function pageProjects(origin) {
  const body = `
<section class="page-head">
  <div class="wrap">
    <h1>Dự án đã thực hiện</h1>
    <p class="lead">Một số dự án tiêu biểu Hoàng Hà đã tham gia tư vấn thiết kế, giám sát thi công.</p>
  </div>
</section>
<section class="section wrap">${projectCards(projects)}</section>`;
  return layout({ title: "Dự án", path: "/du-an", body, origin, description: "Các dự án Công ty Hoàng Hà đã thực hiện: cảng biển, nạo vét luồng hàng hải, khu công nghiệp, kho cảng." });
}

function pageProject(origin, slug) {
  const p = projects.find((x) => x.slug === slug);
  if (!p) return null;
  const facts = [
    ["Cấp quyết định đầu tư", p.approver],
    ["Chủ đầu tư", p.client],
    ["Đại diện chủ đầu tư", p.representative],
    ["Địa điểm", p.location],
    ["Thời gian", p.time],
    ["Phạm vi công việc của Hoàng Hà", p.scope],
    ["Nhóm công trình", p.group],
  ].filter(([, v]) => v);
  const others = projects.filter((x) => x.slug !== slug).slice(0, 3);
  const body = `
<article class="project wrap">
  <p class="crumbs"><a href="/du-an">Dự án</a></p>
  <h1>${esc(p.title)}</h1>
  <div class="project-top">
    <img class="project-cover" src="${projImg(p)}" alt="${esc(p.title)}">
    <dl class="facts compact">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
  </div>
  ${p.items ? `<h2>Các hạng mục</h2><ul class="ticks one">${p.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>` : ""}
  ${p.images.length > 1 ? `<h2>Hình ảnh</h2><div class="gallery">${p.images.slice(1).map((im) => `<a href="${imgUrl(im)}" target="_blank" rel="noopener"><img src="${imgUrl(im)}" alt="${esc(p.title)}" loading="lazy"></a>`).join("")}</div>` : ""}
  ${p.illustrative ? `<p class="credits"><b>Ảnh minh họa:</b> ${esc(p.illustrative)}, không phải ảnh chụp tại dự án. Nguồn Wikimedia Commons: ${(p.credits || []).map((c) => `<a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.text)}</a>`).join("; ")}.</p>` : ""}
</article>
<section class="section wrap more-projects">
  <div class="section-head"><h2>Dự án khác</h2><a class="link-more" href="/du-an">Tất cả dự án</a></div>
  ${projectCards(others)}
</section>`;
  return layout({ title: p.title, path: `/du-an/${p.slug}`, body, origin, image: projImg(p), description: [p.scope, p.client, p.location].filter(Boolean).join(". ") || p.title });
}

/* ---------- các trang ---------- */
async function latestPosts(env, limit = 3) {
  if (!env.DB) return [];
  try {
    const { results } = await env.DB.prepare(
      "SELECT slug, title, summary, cover, category, published_at FROM posts WHERE status='published' ORDER BY published_at DESC, id DESC LIMIT ?"
    ).bind(limit).all();
    return results || [];
  } catch {
    return [];
  }
}

function postRows(posts) {
  return `<ul class="post-list">${posts
    .map(
      (p) => `<li>
  <time datetime="${esc(p.published_at || "")}">${fmtDate(p.published_at)}</time>
  <div>
    <h3><a href="/tin-tuc/${esc(p.slug)}">${esc(p.title)}</a></h3>
    ${p.summary ? `<p>${esc(p.summary)}</p>` : ""}
    <span class="tag">${esc(p.category || "Tin tức")}</span>
  </div>
  ${safeUrl(p.cover) ? `<img src="${esc(safeUrl(p.cover))}" alt="" loading="lazy">` : ""}
</li>`
    )
    .join("")}</ul>`;
}

async function pageHome(env, origin) {
  const posts = await latestPosts(env, 4);
  const body = `
<section class="hero hero-photo screen" data-name="Trang đầu" aria-label="Giới thiệu">
  <div class="slides">
    ${heroSlides.map((sl, i) => `<figure class="slide${i === 0 ? " on" : ""}" style="background-image:url('${esc(sl.img)}')"><figcaption><a href="${esc(sl.link)}">${esc(sl.caption)}</a></figcaption></figure>`).join("")}
  </div>
  <div class="wrap hero-inner">
    <h1>Tư vấn xây dựng công trình hàng hải</h1>
    <p class="hero-lead">Khảo sát, thiết kế, thẩm tra, giám sát và quản lý dự án cho cảng biển, luồng hàng hải, đường thủy nội địa và hạ tầng kỹ thuật. Đồng hành cùng chủ đầu tư từ năm ${company.since}.</p>
    <div class="hero-actions">
      <a class="btn btn-primary" href="/du-an">Xem dự án đã thực hiện</a>
      <a class="btn btn-ghost" href="/linh-vuc-hoat-dong">Lĩnh vực hoạt động</a>
    </div>
  </div>
  <div class="slide-dots wrap" role="tablist" aria-label="Chọn ảnh">
    ${heroSlides.map((sl, i) => `<button type="button" role="tab" aria-label="Ảnh ${i + 1}: ${esc(sl.caption)}" aria-selected="${i === 0}"></button>`).join("")}
  </div>
</section>



<section class="screen screen-intro" data-name="Giới thiệu">
<div class="section wrap intro">
  <div>
    <h2>Về Hoàng Hà</h2>
  </div>
  <div class="prose">
    ${company.intro.map((p) => `<p>${esc(p)}</p>`).join("")}
    <p><a class="link-more" href="/gioi-thieu">Tầm nhìn, sứ mệnh và giá trị cốt lõi</a></p>
  </div>
  <img class="intro-photo" src="/assets/du-an/tan-cang-phu-huu-2.jpg" alt="Cảng Tân Cảng – Phú Hữu" loading="lazy">
</div>
<div class="stats" aria-label="Năng lực nổi bật">
  <ul class="wrap stats-row">
    ${stats.map((st) => `<li class="reveal"><strong>${esc(st.value)}</strong><span>${esc(st.label)}</span></li>`).join("")}
  </ul>
</div>
</section>

<section class="section services-band screen" data-name="Lĩnh vực">
  <div class="wrap">
    <h2>Lĩnh vực hoạt động</h2>
    <ol class="service-index">
      ${services
        .map(
          (s) => `<li><a href="/linh-vuc-hoat-dong#${s.slug}"><span class="s-title">${esc(s.title)}</span><span class="s-lead">${esc(s.lead)}</span></a></li>`
        )
        .join("")}
    </ol>
  </div>
</section>

<section class="section screen" data-name="Dự án"><div class="wrap">
  <div class="section-head">
    <h2>Dự án đã thực hiện</h2>
    <a class="link-more" href="/du-an">Tất cả dự án</a>
  </div>
  ${projectMosaic(projects.filter((p) => p.images.length && !p.illustrative).slice(0, 5))}
</div></section>

<section class="section screen" data-name="Tin tức"><div class="wrap">
  <div class="section-head">
    <h2>Tin tức</h2>
    <a class="link-more" href="/tin-tuc">Tất cả bài viết</a>
  </div>
  ${posts.length ? postRows(posts) : `<p class="empty">Chưa có bài viết nào. Bài viết mới sẽ hiện ở đây ngay khi được đăng.</p>`}
</div></section>

${mapBlock(true)}

`;
  return layout({ title: "Trang chủ", path: "/", body, origin, home: true });
}

function pageAbout(origin) {
  const rows = [
    ["Tên công ty", company.name],
    ["Tên tiếng Anh", company.englishName],
    ["Mã số thuế", company.taxCode],
    ["Đăng ký kinh doanh", company.registration],
    ["Trụ sở chính", company.headOffice],
    ["Văn phòng đại diện", company.repOffice],
    ["Điện thoại", company.phone],
    ["Email", company.email],
    ["Website", company.website],
  ];
  const body = `
<section class="page-head">
  <div class="wrap">
    <h1>Giới thiệu</h1>
    <p class="lead">${esc(company.intro[1])}</p>
  </div>
</section>
<section class="section wrap two-col">
  <div>
    <h2>Tổng quan công ty</h2>
  </div>
  <dl class="facts">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
</section>
<section class="section vision-band">
  <div class="wrap two-col">
    <h2>Tầm nhìn</h2>
    <p class="vision">${esc(vision)}</p>
  </div>
</section>
<section class="section wrap two-col">
  <h2>Sứ mệnh</h2>
  <dl class="pairs">${mission.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
</section>
<section class="section wrap two-col">
  <h2>Giá trị cốt lõi</h2>
  <dl class="pairs values">${values.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
</section>
`;
  return layout({ title: "Giới thiệu", path: "/gioi-thieu", body, origin, description: company.intro[0] });
}

function pageServices(origin) {
  const body = `
<section class="page-head">
  <div class="wrap">
    <h1>Lĩnh vực hoạt động</h1>
    <p class="lead">Sáu nhóm dịch vụ bao trùm vòng đời dự án xây dựng, thế mạnh là công trình hàng hải: cảng biển, luồng hàng hải và đường thủy nội địa.</p>
  </div>
</section>
<div class="wrap service-detail">
  ${services
    .map(
      (s) => `<section id="${s.slug}" class="service">
    <h2>${esc(s.title)}</h2>
    <div>
      <p class="service-lead">${esc(s.lead)}</p>
      <ul class="ticks">${s.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>
    </div>
  </section>`
    )
    .join("")}
</div>
`;
  return layout({ title: "Lĩnh vực hoạt động", path: "/linh-vuc-hoat-dong", body, origin });
}

function pageCapability(origin) {
  const works = ["Giao thông", "Dân dụng", "Công nghiệp", "Hạ tầng kỹ thuật", "Nông nghiệp và PTNT"];
  const fields = ["Thiết kế, thẩm tra thiết kế", "Giám sát thi công", "Quản lý dự án"];
  const findGrade = (field, work) => {
    const f = licenses.find(([n]) => n === field);
    const w = f && f[1].find(([n]) => n.startsWith(work));
    return w ? w[1] : "";
  };
  const cell = (g) => (g ? `<td><span class="grade g${g.length}">Hạng ${g}</span></td>` : `<td class="none">–</td>`);
  const body = `
<section class="page-head">
  <div class="wrap">
    <h1>Năng lực</h1>
    <p class="lead">Chứng chỉ năng lực hoạt động xây dựng do cơ quan có thẩm quyền cấp, mã số ${esc(company.licenseCode)}.</p>
  </div>
</section>
<section class="section wrap">
  <h2>Tư vấn theo loại công trình</h2>
  <div class="table-scroll">
  <table class="grade-table">
    <thead><tr><th scope="col">Lĩnh vực</th>${works.map((w) => `<th scope="col">${w}</th>`).join("")}</tr></thead>
    <tbody>${fields.map((f) => `<tr><th scope="row">${f}</th>${works.map((w) => cell(findGrade(f, w))).join("")}</tr>`).join("")}</tbody>
  </table>
  </div>
  <p class="note">Nông nghiệp và PTNT: thủy lợi; riêng giám sát thi công gồm cả đê điều.</p>
</section>
<section class="section wrap two-col">
  <h2>Khảo sát</h2>
  <dl class="pairs">${licenses.find(([n]) => n === "Khảo sát")[1].map(([k, g]) => `<div><dt>${esc(k)}</dt><dd><span class="grade g${g.length}">Hạng ${g}</span></dd></div>`).join("")}</dl>
</section>
<section class="section wrap two-col">
  <h2>Thi công</h2>
  <dl class="pairs">${licenses.find(([n]) => n === "Thi công")[1].map(([k, g]) => `<div><dt>${esc(k)}</dt><dd><span class="grade g${g.length}">Hạng ${g}</span></dd></div>`).join("")}</dl>
</section>
`;
  return layout({ title: "Năng lực", path: "/nang-luc", body, origin, description: "Chứng chỉ năng lực hoạt động xây dựng của Công ty Hoàng Hà: hạng I thiết kế, giám sát, quản lý dự án công trình giao thông và khảo sát địa hình." });
}

function pageContact(origin, state = "") {
  const notice =
    state === "ok"
      ? `<p class="notice ok" role="status">Đã gửi yêu cầu. Chúng tôi sẽ liên hệ lại sớm.</p>`
      : state === "loi"
      ? `<p class="notice err" role="alert">Chưa gửi được: hãy điền họ tên, nội dung và ít nhất một cách liên lạc (email hoặc số điện thoại), rồi gửi lại.</p>`
      : "";
  const body = `
<section class="page-head">
  <div class="wrap">
    <h1>Liên hệ</h1>
    <p class="lead">Gửi nhu cầu tư vấn hoặc gọi trực tiếp cho chúng tôi.</p>
  </div>
</section>
<section class="section wrap contact-grid">
  <div class="contact-info">
    <dl class="facts compact">
      <div><dt>Trụ sở chính</dt><dd>${esc(company.headOffice)}</dd></div>
      <div><dt>Văn phòng đại diện</dt><dd>${esc(company.repOffice)}</dd></div>
      <div><dt>Điện thoại</dt><dd><a href="tel:${company.phoneHref}">${company.phone}</a></dd></div>
      <div><dt>Di động</dt><dd><a href="tel:${company.hotlineHref}">${company.hotline}</a></dd></div>
      <div><dt>Email</dt><dd><a href="mailto:${company.email}">${company.email}</a></dd></div>
      <div><dt>Email nhận hóa đơn</dt><dd><a href="mailto:${company.invoiceEmail}">${company.invoiceEmail}</a></dd></div>
      <div><dt>Mã số thuế</dt><dd>${company.taxCode}</dd></div>
    </dl>
  </div>
  <form class="contact-form" method="post" action="/lien-he">
    ${notice}
    <label>Họ tên<input name="name" required maxlength="120" autocomplete="name"></label>
    <div class="row2">
      <label>Email<input name="email" type="email" maxlength="160" autocomplete="email"></label>
      <label>Số điện thoại<input name="phone" type="tel" maxlength="30" autocomplete="tel"></label>
    </div>
    <label>Tiêu đề<input name="subject" maxlength="200"></label>
    <label>Nội dung<textarea name="body" rows="6" required maxlength="5000"></textarea></label>
    <label class="hp" aria-hidden="true">Để trống ô này<input name="website" tabindex="-1" autocomplete="off"></label>
    <button class="btn btn-primary" type="submit">Gửi yêu cầu</button>
  </form>
</section>
<section class="wrap contact-map">
  ${mapPair()}
</section>`;
  return layout({ title: "Liên hệ", path: "/lien-he", body, origin });
}

async function pageNewsList(env, origin, page) {
  const per = 12;
  let posts = [], total = 0;
  if (env.DB) {
    try {
      const { results } = await env.DB.prepare(
        "SELECT slug, title, summary, cover, category, published_at FROM posts WHERE status='published' ORDER BY published_at DESC, id DESC LIMIT ? OFFSET ?"
      ).bind(per, (page - 1) * per).all();
      posts = results || [];
      total = (await env.DB.prepare("SELECT COUNT(*) AS n FROM posts WHERE status='published'").first())?.n || 0;
    } catch {}
  }
  const pages = Math.max(1, Math.ceil(total / per));
  const pager =
    pages > 1
      ? `<nav class="pager" aria-label="Trang">${page > 1 ? `<a href="/tin-tuc?trang=${page - 1}">Trang trước</a>` : "<span></span>"}<span>Trang ${page} / ${pages}</span>${page < pages ? `<a href="/tin-tuc?trang=${page + 1}">Trang sau</a>` : "<span></span>"}</nav>`
      : "";
  const body = `
<section class="page-head">
  <div class="wrap">
    <h1>Tin tức</h1>
    <p class="lead">Văn bản pháp lý, thông tin ngành và hoạt động của Hoàng Hà.</p>
  </div>
</section>
<section class="section wrap">
  ${posts.length ? postRows(posts) : `<p class="empty">Chưa có bài viết nào.</p>`}
  ${pager}
</section>`;
  return layout({ title: "Tin tức", path: "/tin-tuc", body, origin });
}

async function pageNewsPost(env, origin, slug) {
  if (!env.DB) return null;
  const p = await env.DB.prepare("SELECT * FROM posts WHERE slug=? AND status='published'").bind(slug).first();
  if (!p) return null;
  const cover = safeUrl(p.cover);
  const body = `
<article class="article wrap">
  <p class="crumbs"><a href="/tin-tuc">Tin tức</a></p>
  <h1>${esc(p.title)}</h1>
  <p class="meta"><time datetime="${esc(p.published_at)}">${fmtDate(p.published_at)}</time><span class="tag">${esc(p.category)}</span></p>
  ${p.summary ? `<p class="lead">${esc(p.summary)}</p>` : ""}
  ${cover ? `<img class="article-cover" src="${esc(cover)}" alt="">` : ""}
  <div class="prose article-body">${renderMarkdown(p.content)}</div>
</article>
`;
  return layout({ title: p.title, path: `/tin-tuc/${p.slug}`, body, origin, description: p.summary, image: cover });
}

function pageNotFound(origin) {
  return layout({
    title: "Không tìm thấy trang",
    path: "/404",
    origin,
    body: `<section class="page-head"><div class="wrap"><h1>Không tìm thấy trang</h1><p class="lead">Trang này không còn hoặc đã đổi địa chỉ khi website được làm mới.</p><p><a class="btn btn-primary" href="/">Về trang chủ</a> <a class="btn btn-ghost-dark" href="/tin-tuc">Xem tin tức</a></p></div></section>`,
  });
}

/* ---------- liên hệ ---------- */
async function handleContactPost(request, env) {
  const f = await request.formData();
  const get = (k, n) => String(f.get(k) || "").trim().slice(0, n);
  if (get("website", 100)) return Response.redirect(new URL("/lien-he?gui=ok", request.url), 303); // chặn máy tự động
  const name = get("name", 120), email = get("email", 160), phone = get("phone", 30), subject = get("subject", 200), body = get("body", 5000);
  if (!name || !body || (!email && !phone) || !env.DB) return Response.redirect(new URL("/lien-he?gui=loi", request.url), 303);
  await env.DB.prepare("INSERT INTO messages (name, email, phone, subject, body) VALUES (?,?,?,?,?)").bind(name, email, phone, subject, body).run();
  return Response.redirect(new URL("/lien-he?gui=ok", request.url), 303);
}

/* ---------- cổng đăng bài (API) ---------- */
function timingSafeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// Trả về "admin", "ai" hoặc null
function whoIs(request, env) {
  const h = request.headers.get("authorization") || "";
  const key = (h.toLowerCase().startsWith("bearer ") ? h.slice(7) : request.headers.get("x-api-key") || "").trim();
  if (!key) return null;
  if (env.ADMIN_KEY && env.ADMIN_KEY.length >= 16 && timingSafeEqual(key, env.ADMIN_KEY)) return "admin";
  if (env.AI_KEY && env.AI_KEY.length >= 16 && timingSafeEqual(key, env.AI_KEY)) return "ai";
  return null;
}

async function uniqueSlug(env, base, exceptId = 0) {
  let slug = base, n = 2;
  while (await env.DB.prepare("SELECT 1 FROM posts WHERE slug=? AND id<>?").bind(slug, exceptId).first()) slug = `${base}-${n++}`;
  return slug;
}

function cleanPostInput(b, partial = false) {
  const out = {}, errors = [];
  const str = (k, max) => {
    if (b[k] === undefined) return;
    if (typeof b[k] !== "string") return errors.push(`"${k}" phải là chuỗi chữ`);
    out[k] = b[k].trim().slice(0, max);
  };
  str("title", 250);
  str("summary", 600);
  str("content", 200000);
  str("category", 60);
  str("slug", 100);
  if (b.cover !== undefined) {
    if (b.cover && !safeUrl(b.cover)) errors.push('"cover" phải là đường dẫn ảnh http(s)');
    else out.cover = b.cover ? safeUrl(b.cover) : "";
  }
  if (b.status !== undefined) {
    if (!["published", "draft"].includes(b.status)) errors.push('"status" chỉ nhận "published" hoặc "draft"');
    else out.status = b.status;
  }
  if (b.published_at !== undefined) {
    const d = new Date(b.published_at);
    if (isNaN(d)) errors.push('"published_at" không phải ngày giờ hợp lệ (ISO 8601)');
    else out.published_at = d.toISOString().replace(/\.\d{3}Z$/, "Z");
  }
  if (!partial && !out.title) errors.push('Thiếu "title" (tiêu đề)');
  if (!partial && !out.content) errors.push('Thiếu "content" (nội dung, định dạng Markdown)');
  if (out.slug !== undefined) out.slug = slugify(out.slug || out.title || "");
  return { out, errors };
}

const nowIso = () => new Date().toISOString().replace(/\.\d{3}Z$/, "Z");

const API_DOC = {
  name: "Cổng đăng bài hhtcc.vn",
  auth: "Gửi khóa trong tiêu đề HTTP: Authorization: Bearer <khóa>. Có hai khóa: ADMIN_KEY (toàn quyền) và AI_KEY (đăng và sửa bài, không xóa).",
  endpoints: {
    "GET /api/posts?page=1&limit=10": "Danh sách bài đã đăng (công khai)",
    "GET /api/posts/{slug hoặc id}": "Một bài viết (bài nháp chỉ xem được khi có khóa)",
    "POST /api/posts": "Đăng bài mới. JSON: title*, content* (Markdown), summary, cover (URL ảnh), category, slug, status ('published' | 'draft', mặc định 'published'), published_at (ISO 8601)",
    "PUT /api/posts/{id}": "Sửa bài, chỉ gửi các trường cần đổi",
    "DELETE /api/posts/{id}": "Xóa bài (chỉ ADMIN_KEY)",
    "GET /api/admin/posts": "Mọi bài kể cả nháp (cần khóa)",
    "GET /api/admin/messages": "Yêu cầu liên hệ khách gửi (chỉ ADMIN_KEY)",
    "DELETE /api/admin/messages/{id}": "Xóa yêu cầu liên hệ (chỉ ADMIN_KEY)",
  },
  example: {
    method: "POST",
    url: "https://hhtcc.vn/api/posts",
    headers: { Authorization: "Bearer <AI_KEY>", "Content-Type": "application/json" },
    body: { title: "Tiêu đề bài viết", summary: "Tóm tắt một hai câu", content: "## Mục 1\n\nNội dung Markdown...", category: "Pháp lý", status: "published" },
  },
};

async function handleApi(request, env, url) {
  if (request.method === "OPTIONS") return json({});
  const parts = url.pathname.replace(/\/+$/, "").split("/").slice(2); // sau /api
  const role = whoIs(request, env);
  const method = request.method;

  if (parts.length === 0) return json(API_DOC);
  if (parts[0] === "noibo") return handleNoibo(request, env, parts.slice(1));
  if (!env.DB) return json({ error: "Chưa gắn cơ sở dữ liệu D1 (binding DB)" }, 500);

  // Bài viết
  if (parts[0] === "posts") {
    if (parts.length === 1 && method === "GET") {
      const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get("limit")) || 10));
      const page = Math.max(1, parseInt(url.searchParams.get("page")) || 1);
      const { results } = await env.DB.prepare(
        "SELECT id, slug, title, summary, cover, category, published_at FROM posts WHERE status='published' ORDER BY published_at DESC, id DESC LIMIT ? OFFSET ?"
      ).bind(limit, (page - 1) * limit).all();
      return json({ page, limit, posts: results });
    }
    if (parts.length === 1 && method === "POST") {
      if (!role) return json({ error: "Thiếu hoặc sai khóa (Authorization: Bearer ...)" }, 401);
      let b;
      try { b = await request.json(); } catch { return json({ error: "Nội dung gửi lên phải là JSON hợp lệ" }, 400); }
      const { out, errors } = cleanPostInput(b || {});
      if (errors.length) return json({ error: errors.join("; ") }, 400);
      const status = out.status || "published";
      const slug = await uniqueSlug(env, out.slug || slugify(out.title));
      const pub = status === "published" ? out.published_at || nowIso() : out.published_at || null;
      const r = await env.DB.prepare(
        "INSERT INTO posts (slug, title, summary, content, cover, category, status, author, published_at) VALUES (?,?,?,?,?,?,?,?,?) RETURNING id, slug, status, published_at"
      ).bind(slug, out.title, out.summary || "", out.content, out.cover || "", out.category || "Tin tức", status, role, pub).first();
      return json({ ok: true, ...r, url: `${url.origin}/tin-tuc/${r.slug}` }, 201);
    }
    if (parts.length === 2) {
      const key = decodeURIComponent(parts[1]);
      const isId = /^\d+$/.test(key);
      const existing = await env.DB.prepare(`SELECT * FROM posts WHERE ${isId ? "id" : "slug"}=?`).bind(isId ? Number(key) : key).first();
      if (method === "GET") {
        if (!existing || (existing.status !== "published" && !role)) return json({ error: "Không có bài viết này" }, 404);
        return json(existing);
      }
      if (!role) return json({ error: "Thiếu hoặc sai khóa (Authorization: Bearer ...)" }, 401);
      if (!existing) return json({ error: "Không có bài viết này" }, 404);
      if (method === "PUT" || method === "PATCH") {
        let b;
        try { b = await request.json(); } catch { return json({ error: "Nội dung gửi lên phải là JSON hợp lệ" }, 400); }
        const { out, errors } = cleanPostInput(b || {}, true);
        if (errors.length) return json({ error: errors.join("; ") }, 400);
        if (out.title === "") return json({ error: "Tiêu đề không được để trống" }, 400);
        const next = { ...existing, ...out };
        if (out.slug) next.slug = await uniqueSlug(env, out.slug, existing.id);
        if (next.status === "published" && !next.published_at) next.published_at = nowIso();
        await env.DB.prepare(
          "UPDATE posts SET slug=?, title=?, summary=?, content=?, cover=?, category=?, status=?, published_at=?, updated_at=? WHERE id=?"
        ).bind(next.slug, next.title, next.summary, next.content, next.cover, next.category, next.status, next.published_at, nowIso(), existing.id).run();
        return json({ ok: true, id: existing.id, slug: next.slug, status: next.status, url: `${url.origin}/tin-tuc/${next.slug}` });
      }
      if (method === "DELETE") {
        if (role !== "admin") return json({ error: "Chỉ khóa quản trị (ADMIN_KEY) được xóa bài" }, 403);
        await env.DB.prepare("DELETE FROM posts WHERE id=?").bind(existing.id).run();
        return json({ ok: true, deleted: existing.id });
      }
    }
    return json({ error: "Phương thức không hỗ trợ" }, 405);
  }

  // Quản trị
  if (parts[0] === "admin") {
    if (!role) return json({ error: "Thiếu hoặc sai khóa (Authorization: Bearer ...)" }, 401);
    if (parts[1] === "whoami") return json({ role });
    if (parts[1] === "posts" && method === "GET") {
      const { results } = await env.DB.prepare(
        "SELECT id, slug, title, summary, category, status, author, created_at, updated_at, published_at FROM posts ORDER BY COALESCE(published_at, created_at) DESC, id DESC LIMIT 500"
      ).all();
      return json({ posts: results });
    }
    if (parts[1] === "messages") {
      if (role !== "admin") return json({ error: "Chỉ khóa quản trị (ADMIN_KEY) được xem liên hệ" }, 403);
      if (method === "GET") {
        const { results } = await env.DB.prepare("SELECT * FROM messages ORDER BY id DESC LIMIT 500").all();
        return json({ messages: results });
      }
      if (method === "DELETE" && /^\d+$/.test(parts[2] || "")) {
        await env.DB.prepare("DELETE FROM messages WHERE id=?").bind(Number(parts[2])).run();
        return json({ ok: true });
      }
    }
    return json({ error: "Không có đường dẫn này" }, 404);
  }
  return json({ error: "Không có đường dẫn này" }, 404);
}

/* ---------- sitemap, rss ---------- */
async function sitemap(env, origin) {
  const fixed = NAV.map(([h]) => h).concat(projects.map((p) => `/du-an/${p.slug}`));
  let posts = [];
  if (env.DB) {
    try {
      posts = (await env.DB.prepare("SELECT slug, updated_at FROM posts WHERE status='published' ORDER BY id DESC LIMIT 5000").all()).results || [];
    } catch {}
  }
  const urls = fixed.map((p) => `<url><loc>${origin}${p}</loc></url>`).concat(posts.map((p) => `<url><loc>${origin}/tin-tuc/${esc(p.slug)}</loc><lastmod>${esc(p.updated_at)}</lastmod></url>`));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`, {
    headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=600" },
  });
}

async function rss(env, origin) {
  const posts = await latestPosts(env, 20);
  const items = posts
    .map((p) => `<item><title>${esc(p.title)}</title><link>${origin}/tin-tuc/${esc(p.slug)}</link><guid>${origin}/tin-tuc/${esc(p.slug)}</guid><pubDate>${new Date(p.published_at).toUTCString()}</pubDate><description>${esc(p.summary)}</description></item>`)
    .join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Tin tức Công ty Hoàng Hà</title><link>${origin}/tin-tuc</link><description>Tin tức từ hhtcc.vn</description><language>vi</language>${items}</channel></rss>`, {
    headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=600" },
  });
}

/* Địa chỉ của website cũ được chuyển sang trang mới tương ứng */
const REDIRECTS = {
  "/gioi-thieu/tong-quan-cong-ty": "/gioi-thieu",
  "/gioi-thieu/tam-nhin-su-menh-gia-tri-cot-loi": "/gioi-thieu",
  "/gioi-thieu/co-cau-to-chuc": "/gioi-thieu",
  "/gioi-thieu/can-bo-chu-chot": "/gioi-thieu",
  "/gioi-thieu/chung-chi-chung-nhan": "/nang-luc",
  "/quan-he-co-dong": "/gioi-thieu",
  "/tuyen-dung": "/lien-he",
  "/video": "/tin-tuc",
  "/login": "/quan-tri/",
  "/noibo": "/noibo/",
};

/* ---------- định tuyến ---------- */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = url.origin;
    let path = url.pathname;

    if (path.startsWith("/api/") || path === "/api") {
      try {
        return await handleApi(request, env, url);
      } catch (e) {
        return json({ error: "Lỗi máy chủ: " + (e && e.message ? e.message : String(e)) }, 500);
      }
    }

    if (path.length > 1 && path.endsWith("/") && path !== "/quan-tri/" && path !== "/noibo/") {
      const p = path.replace(/\/+$/, "");
      return Response.redirect(new URL((REDIRECTS[p] || p) + (REDIRECTS[p] ? "" : url.search), origin), 301);
    }
    if (REDIRECTS[path]) return Response.redirect(new URL(REDIRECTS[path], origin), 301);
    if (/^\/nhom\//.test(path)) return Response.redirect(new URL("/du-an", origin), 301);
    if (/^\/(tuyen-dung|video)\//.test(path)) return Response.redirect(new URL("/tin-tuc", origin), 301);

    if (path === "/lien-he" && request.method === "POST") return handleContactPost(request, env);
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });

    switch (path) {
      case "/": return html(await pageHome(env, origin));
      case "/gioi-thieu": return html(pageAbout(origin));
      case "/linh-vuc-hoat-dong": return html(pageServices(origin));
      case "/nang-luc": return html(pageCapability(origin));
      case "/du-an": return html(pageProjects(origin));
      case "/lien-he": return html(pageContact(origin, url.searchParams.get("gui") || ""), 200, url.searchParams.get("gui") ? { "cache-control": "no-store" } : {});
      case "/tin-tuc": return html(await pageNewsList(env, origin, Math.max(1, parseInt(url.searchParams.get("trang")) || 1)));
      case "/tin-tuc/rss.xml": return rss(env, origin);
      case "/sitemap.xml": return sitemap(env, origin);
    }
    const pm = path.match(/^\/du-an\/([a-z0-9-]+)$/);
    if (pm) {
      const page = pageProject(origin, pm[1]);
      if (page) return html(page);
    }
    const m = path.match(/^\/tin-tuc\/([a-z0-9-]+)$/);
    if (m) {
      const page = await pageNewsPost(env, origin, m[1]);
      if (page) return html(page);
    }
    if (env.ASSETS) {
      const asset = await env.ASSETS.fetch(request);
      if (asset.status !== 404) return asset;
    }
    return html(pageNotFound(origin), 404);
  },
};
