// Trang quản trị: gọi cổng /api bằng khóa quản trị lưu tạm trong phiên trình duyệt.
(() => {
  const $ = (s) => document.querySelector(s);
  const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  let key = sessionStorage.getItem("hh_key") || "";
  let editingId = null;

  async function api(path, opts = {}) {
    const res = await fetch(path, { ...opts, headers: { "content-type": "application/json", authorization: "Bearer " + key, ...(opts.headers || {}) } });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Lỗi " + res.status);
    return data;
  }
  const fmt = (iso) => (iso ? new Date(iso).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" }) : "");
  const sections = ["login", "posts", "editor", "messages", "ai"];
  function show(id) {
    sections.forEach((s) => ($("#" + s).hidden = s !== id));
    document.querySelectorAll("#tabs [data-tab]").forEach((b) => b.classList.toggle("on", b.dataset.tab === id || (id === "editor" && b.dataset.tab === "posts")));
  }

  async function login(k) {
    key = k;
    const r = await api("/api/admin/whoami");
    if (r.role !== "admin") throw new Error("Đây là khóa của AI, hãy dùng khóa quản trị");
    sessionStorage.setItem("hh_key", key);
    $("#tabs").hidden = false;
    await loadPosts();
    show("posts");
  }

  $("#login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("#login-msg").textContent = "";
    try { await login($("#key").value.trim()); } catch (err) { $("#login-msg").textContent = "Không đăng nhập được: " + err.message; }
  });
  $("#logout").addEventListener("click", () => { sessionStorage.removeItem("hh_key"); location.reload(); });
  document.querySelectorAll("#tabs [data-tab]").forEach((b) =>
    b.addEventListener("click", async () => {
      const t = b.dataset.tab;
      if (t === "posts") await loadPosts();
      if (t === "messages") await loadMessages();
      show(t);
    })
  );

  async function loadPosts() {
    const { posts } = await api("/api/admin/posts");
    $("#post-rows").innerHTML = posts.length
      ? posts.map((p) => `<tr>
        <td>${p.status === "published" ? `<a href="/tin-tuc/${esc(p.slug)}" target="_blank" rel="noopener">${esc(p.title)}</a>` : esc(p.title)}</td>
        <td><span class="st ${p.status}">${p.status === "published" ? "Đã đăng" : "Nháp"}</span></td>
        <td>${p.author === "ai" ? "AI" : "Quản trị"}</td>
        <td>${fmt(p.published_at || p.created_at)}</td>
        <td class="act"><button data-edit="${p.id}">Sửa</button><button data-del="${p.id}" class="danger">Xóa</button></td>
      </tr>`).join("")
      : `<tr><td colspan="5" class="empty">Chưa có bài viết. Bấm "Viết bài mới" để bắt đầu.</td></tr>`;
  }

  $("#post-rows").addEventListener("click", async (e) => {
    const id = e.target.dataset.edit || e.target.dataset.del;
    if (!id) return;
    if (e.target.dataset.del) {
      if (!confirm("Xóa hẳn bài viết này? Không khôi phục được.")) return;
      await api("/api/posts/" + id, { method: "DELETE" });
      return loadPosts();
    }
    const p = await api("/api/posts/" + id);
    openEditor(p);
  });

  function toLocal(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    const off = d.getTimezoneOffset() * 60000;
    return new Date(d - off).toISOString().slice(0, 16);
  }
  function openEditor(p = null) {
    editingId = p ? p.id : null;
    const f = $("#post-form");
    f.reset();
    $("#editor-title").textContent = p ? "Sửa bài viết" : "Viết bài mới";
    $("#save-msg").textContent = "";
    $("#preview").hidden = true;
    if (p) {
      ["title", "summary", "content", "category", "cover", "slug", "status"].forEach((k) => (f.elements[k].value = p[k] || ""));
      f.elements.published_at.value = toLocal(p.published_at);
    }
    show("editor");
  }
  $("#new-post").addEventListener("click", () => openEditor());
  $("#back").addEventListener("click", async () => { await loadPosts(); show("posts"); });

  $("#post-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target;
    const body = {};
    ["title", "summary", "content", "category", "cover", "status"].forEach((k) => (body[k] = f.elements[k].value));
    if (f.elements.slug.value.trim()) body.slug = f.elements.slug.value.trim();
    if (f.elements.published_at.value) body.published_at = new Date(f.elements.published_at.value).toISOString();
    $("#save-msg").textContent = "Đang lưu...";
    try {
      const r = editingId
        ? await api("/api/posts/" + editingId, { method: "PUT", body: JSON.stringify(body) })
        : await api("/api/posts", { method: "POST", body: JSON.stringify(body) });
      editingId = r.id;
      f.elements.slug.value = r.slug;
      $("#save-msg").innerHTML = r.status === "published" ? `Đã đăng. <a href="/tin-tuc/${esc(r.slug)}" target="_blank" rel="noopener">Xem bài</a>` : "Đã lưu nháp.";
    } catch (err) {
      $("#save-msg").textContent = "Chưa lưu được: " + err.message;
    }
  });

  // Xem trước đơn giản (bản chính xác hiển thị sau khi đăng)
  $("#preview-btn").addEventListener("click", () => {
    const t = $("#post-form").elements.content.value;
    const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>");
    const out = t.split(/\n{2,}/).map((b) => {
      const h = b.match(/^(#{1,4})\s+(.*)/);
      if (h) return `<h${h[1].length + 1}>${inline(h[2])}</h${h[1].length + 1}>`;
      if (/^\s*[-*]\s/.test(b)) return "<ul>" + b.split("\n").map((l) => `<li>${inline(l.replace(/^\s*[-*]\s/, ""))}</li>`).join("") + "</ul>";
      return `<p>${inline(b).replace(/\n/g, "<br>")}</p>`;
    }).join("");
    $("#preview").innerHTML = `<h1>${esc($("#post-form").elements.title.value)}</h1>${out}`;
    $("#preview").hidden = false;
    $("#preview").scrollIntoView({ behavior: "smooth" });
  });

  async function loadMessages() {
    const { messages } = await api("/api/admin/messages");
    $("#msg-list").innerHTML = messages.length
      ? messages.map((m) => `<article class="card msg-item">
        <header><b>${esc(m.name)}</b> <span>${fmt(m.created_at)}</span></header>
        <p class="contact">${m.email ? `<a href="mailto:${esc(m.email)}">${esc(m.email)}</a>` : ""} ${m.phone ? `<a href="tel:${esc(m.phone)}">${esc(m.phone)}</a>` : ""}</p>
        ${m.subject ? `<p><b>${esc(m.subject)}</b></p>` : ""}
        <p class="body">${esc(m.body)}</p>
        <button data-delmsg="${m.id}" class="danger">Xóa</button>
      </article>`).join("")
      : `<p class="empty">Chưa có yêu cầu liên hệ nào.</p>`;
  }
  $("#msg-list").addEventListener("click", async (e) => {
    const id = e.target.dataset.delmsg;
    if (!id || !confirm("Xóa yêu cầu liên hệ này?")) return;
    await api("/api/admin/messages/" + id, { method: "DELETE" });
    loadMessages();
  });

  $("#ai-example").textContent = `POST ${location.origin}/api/posts
Authorization: Bearer <AI_KEY>
Content-Type: application/json

{
  "title": "Tiêu đề bài viết",
  "summary": "Tóm tắt một hai câu",
  "content": "## Mục 1\\n\\nNội dung viết bằng Markdown...",
  "category": "Kiến thức chuyên môn",
  "status": "published"
}`;

  if (key) login(key).catch(() => { sessionStorage.removeItem("hh_key"); show("login"); });
  else show("login");
})();
