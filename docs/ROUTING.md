# Routing

Ứng dụng dùng React Router `BrowserRouter`, URL không có `#`. Trang chủ luôn là danh sách hồ sơ. Khai báo route ở `src/app/router/AppRouter.tsx`; hằng đường dẫn và hàm `reportPath()` ở `src/app/router/paths.ts`.

| URL | Màn hình / hành vi |
| --- | --- |
| `/` | Danh sách hồ sơ. Phiên mới hiển thị CSV mẫu, có nhãn “Dữ liệu mẫu”. |
| `/upload` | Chọn hoặc kéo thả CSV. Nhập thành công quay về `/`; hủy giữ nguyên danh sách đang có. |
| `/records` | Alias từ bản trước, chuyển về `/` bằng `replace` để không tạo vòng lặp nút Back. |
| `/records/:recordId` | Màn hình bác sĩ cho mọi bản ghi: số liệu gốc, quy đổi, đánh giá, cờ và nút duyệt. ‹ › đi theo bộ lọc của danh sách vừa mở. |
| `/reports/:recordId` | Báo cáo của đúng bản ghi trong phiên hiện tại, chỉ khi trạng thái Sẵn sàng. Chưa duyệt thì xem được nhưng không in được. |
| `/print` | Xem và in các báo cáo **đã duyệt**, tối đa 50 báo cáo mỗi phần (`?part=k`), một trang A4 / hồ sơ. |
| `/404` | Trang 404 theo mockup. |
| Đường dẫn khác | Hiển thị trang 404 và giữ URL đã nhập, không tự chuyển về trang chủ. |

## Các trường hợp lỗi

- **Không tồn tại trang:** hiển thị “Không tìm thấy trang” và hai nút “Về trang danh sách”, “Nhập tệp mới”.
- **Không có bản ghi tương ứng trong phiên:** dùng bố cục 404, tiêu đề “Không tìm thấy báo cáo” và hướng dẫn chọn lại hồ sơ hoặc nhập lại tệp. Vẫn giữ URL để người dùng biết link đã mở.
- **Bản ghi có thật nhưng thiếu dữ liệu / cần kiểm tra:** hiển thị “Hồ sơ chưa sẵn sàng”; không có nút in. Người dùng quay về danh sách để xem chi tiết lỗi.
- **`/print` khi không có bản ghi sẵn sàng:** hiển thị “Chưa có báo cáo sẵn sàng”, không render một vùng in trống. Nếu có hồ sơ sẵn sàng nhưng chưa duyệt: “Chưa có báo cáo nào được duyệt”, kèm hướng dẫn mở **Xem và duyệt**.
- **`/records/:recordId` không có trong phiên:** giống báo cáo không tồn tại (“Không tìm thấy báo cáo”).
- **Link `/#/...` cũ:** chuyển sang URL sạch tương ứng bằng `replace`, rồi áp dụng các quy tắc trên.

Mỗi lần nhập tệp có định danh phiên ngẫu nhiên trong ID dùng cho link báo cáo. Nhờ vậy, sau khi tải lại làm mất phiên, link của tệp đã nhập sẽ không vô tình mở báo cáo mẫu có cùng mã khách / ngày lấy mẫu. URL không chứa họ tên hoặc số điện thoại. Link mẫu vẫn ổn định để có thể mở trực tiếp.

## Layout và truy cập

`RootLayout` quản lý skip link, vị trí cuộn và focus nội dung khi đổi trang. `PageLayout` hiển thị header (Hồ sơ · Nhập tệp · In báo cáo) cho mọi trang, kể cả màn hình bác sĩ, báo cáo và trang in; header bị ẩn khi in. Mục “Hồ sơ” quay về đúng danh sách (bộ lọc, trang) đã dùng gần nhất. Nút quay lại trên báo cáo mở từ màn hình bác sĩ có nhãn “Quay lại hồ sơ”. Mỗi trang có tiêu đề trình duyệt tương ứng.

## Hosting

Vite dev / preview có SPA fallback. Trên hosting production, cần trả `index.html` cho các đường dẫn ứng dụng để mở link trực tiếp hoặc refresh được.

`public/_redirects` được copy vào `dist/` và hỗ trợ cấu hình này trên Netlify / Cloudflare Pages. Với Nginx, dùng `try_files $uri $uri/ /index.html;` trong location của ứng dụng. Hosting khác cần cấu hình SPA rewrite tương đương.

Trang 404 là trạng thái giao diện của SPA; static fallback có thể trả HTTP 200 cho tài liệu HTML. Website hiện không có server để trả HTTP 404 riêng cho từng route.
