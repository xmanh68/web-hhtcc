-- Cơ sở dữ liệu bài viết và tin nhắn liên hệ (Cloudflare D1)
CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  cover TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Tin tức',
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft')),
  author TEXT NOT NULL DEFAULT 'admin',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  published_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_posts_status_pub ON posts (status, published_at DESC);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- ===== Nội bộ: Hợp đồng, Công văn, Nhân sự (thay AppSheet) =====
CREATE TABLE IF NOT EXISTS nhan_su (
  ma TEXT PRIMARY KEY,               -- mã nhân viên (NXM, NDT...)
  ten TEXT NOT NULL,                 -- tên gọi (Mạnh, GĐ Thành...)
  ho_ten TEXT, chuc_vu TEXT, phong_ban TEXT, email TEXT,
  dang_lam INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS hop_dong (
  id TEXT PRIMARY KEY,               -- HopdongID
  so_hd TEXT, ten_hd TEXT NOT NULL, ten_gon TEXT, chu_dau_tu TEXT,
  ngay_ky TEXT,                      -- YYYY-MM-DD
  gia_tri INTEGER,                   -- VNĐ
  tien_do TEXT,
  han_hoan_thanh TEXT, ngay_hoan_thanh TEXT,
  linh_vuc TEXT, lanh_dao TEXT, phong TEXT, chu_tri TEXT, ho_tro TEXT,
  trang_thai TEXT, ky_thanh_toan TEXT, ho_so_luu TEXT, tinh_trang_hs TEXT, ghi_chu TEXT,
  tao_boi TEXT, tao_luc TEXT DEFAULT (datetime('now')), sua_boi TEXT, sua_luc TEXT
);
CREATE INDEX IF NOT EXISTS idx_hd_ngay ON hop_dong (ngay_ky);

CREATE TABLE IF NOT EXISTS cong_van (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  so_cv TEXT NOT NULL, ngay TEXT NOT NULL, noi_dung TEXT,
  hop_dong_id TEXT REFERENCES hop_dong(id),
  loai TEXT, nguoi_soan TEXT, nguoi_ky TEXT, tep TEXT,
  tao_boi TEXT, tao_luc TEXT DEFAULT (datetime('now')), sua_boi TEXT, sua_luc TEXT
);
CREATE INDEX IF NOT EXISTS idx_cv_ngay ON cong_van (ngay);
CREATE INDEX IF NOT EXISTS idx_cv_hd ON cong_van (hop_dong_id);

CREATE TABLE IF NOT EXISTS nhat_ky (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  luc TEXT DEFAULT (datetime('now')), ai TEXT, bang TEXT, khoa TEXT, hanh_dong TEXT, du_lieu TEXT
);
