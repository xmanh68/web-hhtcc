# Hướng dẫn đưa website Hoàng Hà lên Cloudflare (miễn phí)

Website chạy trên **Cloudflare Workers** (phần chạy trang) và **Cloudflare D1** (nơi lưu bài viết và liên hệ khách gửi). Cả hai đều nằm trong gói miễn phí: 100.000 lượt xem trang mỗi ngày, 5 GB dữ liệu. Không cần máy chủ, không cần cài gì trên máy tính.

Lần đầu làm theo 5 bước dưới đây, mất khoảng 15 phút. Sau đó mỗi lần mã trên GitHub thay đổi, Cloudflare tự cập nhật website.

## Bước 1. Tạo tài khoản Cloudflare
Vào https://dash.cloudflare.com/sign-up, đăng ký bằng email (miễn phí, không cần thẻ).

## Bước 2. Tạo cơ sở dữ liệu
1. Trong trang Cloudflare, chọn **Storage & Databases → D1 SQL Database → Create**.
2. Tên: `hhtcc`, bấm **Create**.
3. Mở cơ sở dữ liệu vừa tạo, chọn thẻ **Console**, dán toàn bộ nội dung tệp `schema.sql` (trong kho mã này) vào ô lệnh, bấm **Execute**.
4. Sao chép **Database ID** (dãy ký tự dạng `xxxxxxxx-xxxx-...`) ở đầu trang.
5. Trên GitHub, mở tệp `wrangler.jsonc`, bấm biểu tượng bút chì để sửa, thay `00000000-0000-0000-0000-000000000000` bằng Database ID vừa sao chép, bấm **Commit changes**. (Hoặc gửi Database ID cho Claude để Claude sửa giúp.)

## Bước 3. Đưa website lên
1. Chọn **Workers & Pages → Create → Import a repository**.
2. Kết nối GitHub, chọn kho mã website này.
3. Để nguyên các ô cấu hình (Cloudflare tự nhận ra), bấm **Deploy**.
4. Khi xong, Cloudflare cho một địa chỉ dạng `https://hhtcc-website.<tên-của-anh>.workers.dev`. Đây là địa chỉ chạy thử để duyệt.

## Bước 4. Đặt hai khóa bí mật cho cổng đăng bài
Trong trang của Worker `hhtcc-website`, chọn **Settings → Variables and Secrets → Add**, chọn loại **Secret**, thêm hai khóa:

| Tên | Dùng cho | Quyền |
|---|---|---|
| `ADMIN_KEY` | Anh đăng nhập trang quản trị | Toàn quyền: đăng, sửa, xóa bài, xem liên hệ |
| `AI_KEY` | AI của anh đăng bài | Đăng và sửa bài; không xóa, không xem liên hệ |

Mỗi khóa là một chuỗi ngẫu nhiên **ít nhất 16 ký tự** (nên dùng 32 ký tự trở lên, tạo bằng trình tạo mật khẩu). Hai khóa phải khác nhau. Lộ khóa nào thì vào đây đổi khóa đó, khóa cũ hết hiệu lực ngay.

## Bước 5. Dùng thử
- Trang chủ: `https://hhtcc-website.<tên-của-anh>.workers.dev`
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
3. Vào Worker `hhtcc-website` → **Settings → Domains & Routes → Add → Custom domain**, nhập `hhtcc.vn`, rồi thêm tiếp `www.hhtcc.vn`.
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
| `wrangler.jsonc` | Cấu hình Cloudflare |

Chạy thử trên máy (dành cho người kỹ thuật): `npm install`, tạo tệp `.dev.vars` có `ADMIN_KEY=...` và `AI_KEY=...`, chạy `npm run db:init:local` rồi `npm run dev`.
