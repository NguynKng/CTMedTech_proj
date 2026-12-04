# Routing

Ứng dụng dùng React Router `BrowserRouter`, URL không có `#`. Trang chủ luôn là danh sách hồ sơ. Khai báo route ở `src/app/router/AppRouter.tsx`; hằng đường dẫn và hàm `reportPath()` ở `src/app/router/paths.ts`.

| URL | Màn hình / hành vi |
| --- | --- |
| `/` | Danh sách hồ sơ. Phiên mới hiển thị CSV mẫu, có nhãn “Dữ liệu mẫu”. |
| `/upload` | Chọn hoặc kéo thả CSV. Nhập thành công quay về `/`; hủy giữ nguyên danh sách đang có. |
| `/records` | Alias từ bản trước, chuyển về `/` bằng `replace` để không tạo vòng lặp nút Back. |
| `/reports/:recordId` | Báo cáo của đúng bản ghi trong phiên hiện tại, chỉ khi trạng thái Sẵn sàng. |
| `/print` | Xem và in tất cả bản ghi Sẵn sàng, một trang A4 / hồ sơ. |
| `/404` | Trang 404 theo mockup. |
| Đường dẫn khác | Hiển thị trang 404 và giữ URL đã nhập, không tự chuyển về trang chủ. |

## Các trường hợp lỗi

- **Không tồn tại trang:** hiển thị “Không tìm thấy trang” và hai nút “Về trang danh sách”, “Nhập tệp mới”.
- **Không có bản ghi tương ứng trong phiên:** dùng bố cục 404, tiêu đề “Không tìm thấy báo cáo” và hướng dẫn chọn lại hồ sơ hoặc nhập lại tệp. Vẫn giữ URL để người dùng biết link đã mở.
- **Bản ghi có thật nhưng thiếu dữ liệu / cần kiểm tra:** hiển thị “Hồ sơ chưa sẵn sàng”; không có nút in. Người dùng quay về danh sách để xem chi tiết lỗi.
- **`/print` khi không có bản ghi sẵn sàng:** hiển thị “Chưa có báo cáo sẵn sàng”, không render một vùng in trống.
- **Link `/#/...` cũ:** chuyển sang URL sạch tương ứng bằng `replace`, rồi áp dụng các quy tắc trên.

Mỗi lần nhập tệp có định danh phiên ngẫu nhiên trong ID dùng cho link báo cáo. Nhờ vậy, sau khi tải lại làm mất phiên, link của tệp đã nhập sẽ không vô tình mở báo cáo mẫu có cùng mã khách / ngày lấy mẫu. URL không chứa họ tên hoặc số điện thoại. Link mẫu vẫn ổn định để có thể mở trực tiếp.

## Layout và truy cập

`RootLayout` quản lý skip link, vị trí cuộn và focus nội dung khi đổi trang. `PageLayout` hiển thị header cho danh sách, nhập CSV, 404 và trạng thái lỗi. Báo cáo hợp lệ có layout tài liệu riêng để xem/in. Mỗi trang có tiêu đề trình duyệt tương ứng.

## Hosting

Vite dev / preview có SPA fallback. Trên hosting production, cần trả `index.html` cho các đường dẫn ứng dụng để mở link trực tiếp hoặc refresh được.

`public/_redirects` được copy vào `dist/` và hỗ trợ cấu hình này trên Netlify / Cloudflare Pages. Với Nginx, dùng `try_files $uri $uri/ /index.html;` trong location của ứng dụng. Hosting khác cần cấu hình SPA rewrite tương đương.

Trang 404 là trạng thái giao diện của SPA; static fallback có thể trả HTTP 200 cho tài liệu HTML. Website hiện không có server để trả HTTP 404 riêng cho từng route.
