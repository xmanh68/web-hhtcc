# Hướng dẫn đưa website Hoàng Hà lên Cloudflare (miễn phí)

Website chạy trên **Cloudflare Pages** (phần chạy trang, địa chỉ chạy thử **https://hhtcc.pages.dev**) và **Cloudflare D1** (nơi lưu bài viết và liên hệ khách gửi). Cả hai đều nằm trong gói miễn phí. Không cần máy chủ, không cần cài gì trên máy tính.

## Bước 1. Tạo tài khoản Cloudflare — đã xong

## Bước 2. Tạo cơ sở dữ liệu — đã xong
Cơ sở dữ liệu D1 tên `hhtcc` đã tạo và đã có bảng. Mã của nó đã điền sẵn trong `wrangler.toml`.

## Bước 3. Đưa website lên Pages
1. Trong Cloudflare chọn **Workers & Pages → Create → Pages → Import an existing Git repository**.
2. Kết nối GitHub, chọn kho mã website này.
3. **Project name**: `hhtcc` (tên này quyết định địa chỉ `hhtcc.pages.dev`).
4. **Production branch**: `claude/project-thread-lc2s2d` (nhánh duy nhất của kho). **Framework preset**: None. **Build command**: `npm run build`. **Build output directory**: `public`.
5. Bấm **Save and Deploy**. Cơ sở dữ liệu tự được gắn theo `wrangler.toml`.

## Bước 4. Đặt hai khóa bí mật cho cổng đăng bài
Trong dự án Pages `hhtcc`, chọn **Settings → Variables and Secrets → Add**, chọn loại **Secret** (môi trường Production), thêm hai khóa:

| Tên | Dùng cho | Quyền |
|---|---|---|
| `ADMIN_KEY` | Anh đăng nhập trang quản trị | Toàn quyền: đăng, sửa, xóa bài, xem liên hệ |
| `AI_KEY` | AI của anh đăng bài | Đăng và sửa bài; không xóa, không xem liên hệ |

Thêm xong thì vào thẻ **Deployments**, bấm **Retry deployment** ở bản mới nhất để khóa có hiệu lực. Mỗi khóa là một chuỗi ngẫu nhiên **ít nhất 16 ký tự** (nên dùng 32 ký tự trở lên, tạo bằng trình tạo mật khẩu). Hai khóa phải khác nhau. Lộ khóa nào thì vào đây đổi khóa đó, khóa cũ hết hiệu lực ngay.

## Bước 5. Dùng thử
- Trang chủ: `https://hhtcc.pages.dev`
- Trang quản trị: thêm `/quan-tri/` vào cuối địa chỉ, nhập `ADMIN_KEY`.
- Cổng cho AI: xem mục **Cổng cho AI** trong trang quản trị, hoặc mở `/api` để xem mô tả đầy đủ.

## Cho AI đăng bài
AI gửi yêu cầu `POST` tới `https://<địa-chỉ-website>/api/posts`:

```
Authorization: Bearer <AI_KEY>
Content-Type: application/json

{
  "title": "Tiêu đề bài viết",
  "summary": "Tóm tắt một hai câu",
  "content": "## Mục 1\n\nNội dung viết bằng Markdown...",
  "category": "Kiến thức chuyên môn",
  "cover": "https://.../anh.jpg",
  "status": "published"
}
```

- `title`, `content` bắt buộc. `content` viết bằng Markdown (tiêu đề `##`, chữ đậm `**...**`, gạch đầu dòng `-`, bảng, liên kết, ảnh).
- `status`: `published` là đăng ngay; `draft` là lưu nháp để anh duyệt rồi mới đăng.
- Kết quả trả về có địa chỉ bài viết (`url`).
- Sửa bài: `PUT /api/posts/<id>`, chỉ gửi các trường cần đổi.

Lời dặn mẫu để đưa cho AI: *"Khi tôi yêu cầu viết bài cho website, hãy gửi POST tới https://…/api/posts với tiêu đề Authorization: Bearer <AI_KEY>, nội dung JSON gồm title, summary, content (Markdown), category, status = draft."*

## Chuyển sang tên miền hhtcc.vn (khi anh đã duyệt bản cuối)
1. Trong Cloudflare chọn **Add a domain**, nhập `hhtcc.vn`, chọn gói **Free**.
2. Cloudflare đưa hai địa chỉ máy chủ tên miền (nameserver). Vào trang quản lý tên miền nơi anh mua hhtcc.vn, thay nameserver cũ bằng hai địa chỉ này. Thường mất vài giờ để có hiệu lực.
   Lưu ý: nếu email công ty dùng tên miền hhtcc.vn, cần kiểm tra Cloudflare đã chép đủ các bản ghi MX trước khi đổi.
3. Vào dự án Pages `hhtcc` → **Custom domains → Set up a custom domain**, nhập `hhtcc.vn`, rồi thêm tiếp `www.hhtcc.vn`.
4. Website cũ (WordPress) ngừng hiển thị từ lúc này. Các địa chỉ cũ chính (giới thiệu, chứng chỉ, dự án, tuyển dụng...) được tự chuyển sang trang mới tương ứng.

## Sửa thông tin công ty
Toàn bộ thông tin công ty, lĩnh vực hoạt động và chứng chỉ năng lực nằm trong một tệp: `src/content.js`. Sửa tệp này trên GitHub, Cloudflare tự cập nhật website sau khoảng một phút.

## Cấu trúc mã
| Tệp | Nội dung |
|---|---|
| `src/content.js` | Thông tin công ty, lĩnh vực, chứng chỉ |
| `src/worker.js` | Dựng các trang, cổng đăng bài `/api`, nhận liên hệ |
| `public/assets/style.css` | Giao diện |
| `public/quan-tri/` | Trang quản trị bài viết |
| `schema.sql` | Cấu trúc cơ sở dữ liệu |
| `wrangler.toml` | Cấu hình Cloudflare Pages và cơ sở dữ liệu |

Chạy thử trên máy (dành cho người kỹ thuật): `npm install`, tạo tệp `.dev.vars` có `ADMIN_KEY=...` và `AI_KEY=...`, chạy `npm run db:init:local` rồi `npm run dev`. Lệnh `npm run build` đóng gói `src/worker.js` thành `public/_worker.js`.

## Trang nội bộ: Hợp đồng, Công văn (thay AppSheet)
Địa chỉ: `https://hhtcc.pages.dev/noibo/` (không hiện trên trang công khai, đã chặn máy tìm kiếm).

Cài đặt lần đầu:
1. Tạo bảng mới trong cơ sở dữ liệu: chạy `npm run db:init` (lệnh này chỉ thêm bảng còn thiếu, không đụng bài viết và liên hệ đã có).
2. Trong dự án Pages `hhtcc` → **Settings → Variables and Secrets**, thêm Secret `NOIBO_KEY` (chuỗi ngẫu nhiên ít nhất 16 ký tự) để nhân viên đăng nhập. `ADMIN_KEY` cũng đăng nhập được.
3. Triển khai lại (Retry deployment).

Tùy chọn: bảo vệ thêm bằng **Cloudflare Zero Trust → Access**, đặt chính sách cho `/noibo` và `/api/noibo` theo email nhân viên. Khi đó tên người sửa được ghi theo email.

Mỗi lần thêm, sửa, xóa đều ghi vào bảng `nhat_ky`. Không xóa được hợp đồng khi còn văn bản gắn với nó.
Phần KPI chưa làm, chờ công thức tính của công ty.
