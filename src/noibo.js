// Nội bộ: quản lý Hợp đồng, Công văn, Nhân sự (thay AppSheet). Đường dẫn API: /api/noibo/...
// Quyền: khóa ADMIN_KEY hoặc NOIBO_KEY (Authorization: Bearer ...), hoặc đăng nhập Cloudflare Access.
// Phần KPI chưa làm: chờ công thức tính của công ty.

const TABLES = {
  hopdong: {
    table: "hop_dong", key: "id", autoKey: false, order: "ngay_ky DESC, id DESC",
    cols: ["id", "so_hd", "ten_hd", "ten_gon", "chu_dau_tu", "ngay_ky", "gia_tri", "tien_do",
      "han_hoan_thanh", "ngay_hoan_thanh", "linh_vuc", "lanh_dao", "phong", "chu_tri", "ho_tro",
      "trang_thai", "ky_thanh_toan", "ho_so_luu", "tinh_trang_hs", "ghi_chu"],
    required: ["id", "ten_hd"],
    search: ["id", "so_hd", "ten_hd", "ten_gon", "chu_dau_tu"],
    dateCol: "ngay_ky", audit: true,
  },
  congvan: {
    table: "cong_van", key: "id", autoKey: true, order: "ngay DESC, id DESC",
    cols: ["so_cv", "ngay", "noi_dung", "hop_dong_id", "loai", "nguoi_soan", "nguoi_ky", "tep"],
    required: ["so_cv", "ngay"],
    search: ["so_cv", "noi_dung"],
    dateCol: "ngay", audit: true,
  },
  nhansu: {
    table: "nhan_su", key: "ma", autoKey: false, order: "phong_ban, ten",
    cols: ["ma", "ten", "ho_ten", "chuc_vu", "phong_ban", "email", "dang_lam"],
    required: ["ma", "ten"],
    search: ["ma", "ten", "ho_ten"],
  },
};

const DATE_COLS = new Set(["ngay_ky", "han_hoan_thanh", "ngay_hoan_thanh", "ngay"]);

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" },
  });

function eq(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// Trả về tên người dùng để ghi nhật ký, hoặc null nếu không có quyền
function userOf(request, env) {
  const email = request.headers.get("cf-access-authenticated-user-email");
  if (email && request.headers.get("cf-access-jwt-assertion")) return email;
  const h = request.headers.get("authorization") || "";
  const key = h.toLowerCase().startsWith("bearer ") ? h.slice(7).trim() : "";
  if (!key) return null;
  if (env.ADMIN_KEY && env.ADMIN_KEY.length >= 16 && eq(key, env.ADMIN_KEY)) return "admin";
  if (env.NOIBO_KEY && env.NOIBO_KEY.length >= 16 && eq(key, env.NOIBO_KEY)) return "noibo";
  return null;
}

function clean(def, body) {
  const out = {}, errors = [];
  for (const c of def.cols) {
    if (!(c in body)) continue;
    let v = body[c];
    if (v != null && typeof v !== "string" && typeof v !== "number" && typeof v !== "boolean") { errors.push(`"${c}" không hợp lệ`); continue; }
    if (typeof v === "string") v = v.trim().slice(0, 5000);
    if (v === "") v = null;
    if (c === "gia_tri" && v != null) v = Number(String(v).replace(/\D/g, "")) || 0;
    if (c === "dang_lam" && v != null) v = v === "0" || v === 0 || v === false ? 0 : 1;
    if (DATE_COLS.has(c) && v != null && !/^\d{4}-\d{2}-\d{2}$/.test(String(v))) errors.push(`"${c}" phải có dạng YYYY-MM-DD`);
    out[c] = v;
  }
  return { row: out, errors };
}

async function log(env, ai, bang, khoa, hanh_dong, du_lieu) {
  await env.DB.prepare("INSERT INTO nhat_ky (ai, bang, khoa, hanh_dong, du_lieu) VALUES (?,?,?,?,?)")
    .bind(ai, bang, String(khoa), hanh_dong, JSON.stringify(du_lieu ?? null)).run();
}

async function list(env, def, url) {
  const where = [], args = [];
  const q = url.searchParams.get("q");
  if (q) {
    where.push("(" + def.search.map((c) => `${c} LIKE ?`).join(" OR ") + ")");
    def.search.forEach(() => args.push(`%${q}%`));
  }
  const nam = url.searchParams.get("nam");
  if (nam && def.dateCol && /^\d{4}$/.test(nam)) { where.push(`substr(${def.dateCol},1,4) = ?`); args.push(nam); }
  const hd = url.searchParams.get("hop_dong_id");
  if (hd && def.table === "cong_van") { where.push("hop_dong_id = ?"); args.push(hd); }
  const tt = url.searchParams.get("trang_thai");
  if (tt && def.table === "hop_dong") { where.push("trang_thai = ?"); args.push(tt); }
  const limit = Math.min(Math.max(parseInt(url.searchParams.get("limit")) || 1000, 1), 5000);
  const sql = `SELECT * FROM ${def.table}${where.length ? " WHERE " + where.join(" AND ") : ""} ORDER BY ${def.order} LIMIT ${limit}`;
  const { results } = await env.DB.prepare(sql).bind(...args).all();
  return json(results);
}

async function create(env, def, body, user) {
  const { row, errors } = clean(def, body);
  for (const r of def.required) if (row[r] == null) errors.push(`Thiếu trường bắt buộc "${r}"`);
  if (errors.length) return json({ error: errors.join("; ") }, 400);
  if (def.audit) row.tao_boi = user;
  const cols = Object.keys(row);
  try {
    const res = await env.DB.prepare(`INSERT INTO ${def.table} (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`)
      .bind(...cols.map((c) => row[c])).run();
    const key = def.autoKey ? res.meta.last_row_id : row[def.key];
    await log(env, user, def.table, key, "them", row);
    return json({ ok: true, key }, 201);
  } catch (e) {
    if (String(e).includes("UNIQUE")) return json({ error: "Mã này đã có, hãy dùng mã khác" }, 409);
    throw e;
  }
}

async function update(env, def, key, body, user) {
  const { row, errors } = clean(def, body);
  if (errors.length) return json({ error: errors.join("; ") }, 400);
  delete row[def.key];
  for (const r of def.required) if (r in row && row[r] == null) return json({ error: `Không được để trống "${r}"` }, 400);
  if (def.audit) { row.sua_boi = user; row.sua_luc = new Date().toISOString().slice(0, 19).replace("T", " "); }
  const cols = Object.keys(row);
  if (!cols.length) return json({ error: "Không có gì để cập nhật" }, 400);
  const res = await env.DB.prepare(`UPDATE ${def.table} SET ${cols.map((c) => `${c} = ?`).join(", ")} WHERE ${def.key} = ?`)
    .bind(...cols.map((c) => row[c]), key).run();
  if (!res.meta.changes) return json({ error: "Không tìm thấy" }, 404);
  await log(env, user, def.table, key, "sua", row);
  return json({ ok: true });
}

async function remove(env, def, key, user) {
  const old = await env.DB.prepare(`SELECT * FROM ${def.table} WHERE ${def.key} = ?`).bind(key).first();
  if (!old) return json({ error: "Không tìm thấy" }, 404);
  if (def.table === "hop_dong") {
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM cong_van WHERE hop_dong_id = ?").bind(key).first();
    if (n && n.n) return json({ error: `Hợp đồng đang có ${n.n} văn bản gắn kèm, hãy bỏ liên kết trước khi xóa` }, 409);
  }
  await env.DB.prepare(`DELETE FROM ${def.table} WHERE ${def.key} = ?`).bind(key).run();
  await log(env, user, def.table, key, "xoa", old);
  return json({ ok: true });
}

// parts: các đoạn đường dẫn sau /api/noibo
export async function handleNoibo(request, env, parts) {
  const user = userOf(request, env);
  if (!user) return json({ error: "Chưa đăng nhập hoặc sai khóa" }, 401);
  if (!env.DB) return json({ error: "Chưa gắn cơ sở dữ liệu D1 (binding DB)" }, 500);
  const [res, rawKey] = parts;
  const key = rawKey ? decodeURIComponent(rawKey) : undefined;
  const m = request.method;
  const url = new URL(request.url);
  const body = async () => { try { return (await request.json()) || {}; } catch { return null; } };

  if (res === "toi" && m === "GET") return json({ user });
  const def = TABLES[res];
  if (!def) return json({ error: "Không có đường dẫn này" }, 404);
  if (m === "GET" && !key) return list(env, def, url);
  if (m === "GET") {
    const row = await env.DB.prepare(`SELECT * FROM ${def.table} WHERE ${def.key} = ?`).bind(key).first();
    return row ? json(row) : json({ error: "Không tìm thấy" }, 404);
  }
  if (m === "POST" && !key) { const b = await body(); return b ? create(env, def, b, user) : json({ error: "Dữ liệu phải là JSON" }, 400); }
  if (m === "PUT" && key) { const b = await body(); return b ? update(env, def, key, b, user) : json({ error: "Dữ liệu phải là JSON" }, 400); }
  if (m === "DELETE" && key) return remove(env, def, key, user);
  return json({ error: "Phương thức không hỗ trợ" }, 405);
}
