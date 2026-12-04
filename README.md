# PhenoAge Report

Ứng dụng **React + TypeScript + Tailwind CSS** biến tệp xét nghiệm CSV thành danh sách hồ sơ được kiểm tra và báo cáo sức khỏe một trang A4. Giao diện bám theo [bốn mockup](docs/README.md) và các token trong [DESIGN.md](docs/design/DESIGN.md).

## Chạy bằng một lệnh

Cần **Node.js 22.12 trở lên** và npm. Mở terminal tại thư mục dự án:

```sh
npm start
```

Lệnh này cài các dependency và chạy Vite. Mở địa chỉ Local được in trong terminal, mặc định **http://127.0.0.1:5173**. Những lần sau có thể dùng `npm run dev` để bỏ qua bước cài đặt.

## Sử dụng

1. **Trang chủ là danh sách hồ sơ**, hiển thị sẵn dữ liệu hư cấu từ `lab_batch.csv`, có nhãn **Dữ liệu mẫu**. Danh sách có trạng thái, lý do, bộ lọc và ô tìm mã khách. Bấm thẻ tổng quan cũng lọc theo trạng thái.
2. Bấm **Nhập tệp kết quả** để mở trang `/upload`. Chọn/kéo thả tệp `.csv` tối đa 10 MB rồi bấm **Nhập dữ liệu**; ứng dụng quay về trang chủ với danh sách từ tệp vừa nhập. Có thể bấm **Quay lại danh sách** để hủy mà vẫn giữ danh sách hiện tại.
3. **Màn hình bác sĩ** (`/records/:recordId`): bấm **Xem và duyệt** ở hồ sơ sẵn sàng, hoặc **Xem chi tiết** ở hồ sơ chưa sẵn sàng. Màn hình hiện giá trị và đơn vị gốc, giá trị quy đổi, miền hợp lý, đánh giá từng chỉ số, kết quả tính, các cờ trao đổi với bác sĩ và bản xem trước báo cáo. Có nút ‹ › (phím `[` `]` hoặc `J` `K`) để chuyển giữa các hồ sơ trong bộ lọc hiện tại. Hồ sơ chưa sẵn sàng phải sửa ở tệp nguồn rồi nhập lại; ứng dụng không tự sửa kết quả.
4. **Duyệt báo cáo**: duyệt từng hồ sơ trên màn hình bác sĩ, hoặc chọn nhiều hồ sơ trong danh sách rồi bấm **Duyệt N hồ sơ**. Sau khi duyệt có thông báo kèm **Hoàn tác**, và có thể **Bỏ duyệt**. Trạng thái duyệt chỉ nằm trong bộ nhớ phiên; nhập tệp mới hoặc tải lại trang sẽ xóa trạng thái này.
5. Báo cáo chưa duyệt vẫn xem được nhưng **không in được** (nút in bị khóa, bản in chỉ hiện dòng “Báo cáo chưa được duyệt”). Với báo cáo đã duyệt, bấm **In / Lưu PDF**, chọn khổ **A4**, tỷ lệ **100%** và tắt header/footer của trình duyệt. CSS đã đặt lề 10 mm và bố cục in riêng.
6. Nút **In báo cáo đã duyệt** (hoặc mục **In báo cáo** trên header) mở trang in chỉ gồm các báo cáo đã duyệt, tối đa 50 báo cáo mỗi phần; mỗi người nằm trên một trang riêng.

Tệp gốc có **8 bản ghi**, không phải 12 hồ sơ minh họa trong mockup:

| Trạng thái | Hồ sơ |
| --- | --- |
| Sẵn sàng (3) | BGT-001, BGT-003, BGT-004 |
| Thiếu dữ liệu (1) | BGT-006: thiếu RDW |
| Cần kiểm tra lại (4) | Hai dòng BGT-002 trùng mã/ngày nhưng khác glucose; BGT-005 có CRP `<0.2`; BGT-007 có glucose 52 mmol/L |

## Kiểm tra

```sh
npm test
npm run build
```

Test tự động kiểm tra công thức, hai mốc đối chiếu của đề bài, quy đổi đơn vị, các biên miền hợp lý, ngày tháng, CSV lỗi, trùng hồ sơ và các cờ trao đổi với bác sĩ. Mọi phép tính giữ nguyên độ chính xác; chỉ làm tròn khi hiển thị.

Kiểm tra luồng thực tế bằng Chromium:

```sh
npx playwright install chromium
npm run test:e2e
```

Playwright tự khởi động Vite nếu chưa chạy. Test kiểm tra trang chủ danh sách, điều hướng nhập tệp và quay lại, bộ lọc/tìm kiếm, hộp chi tiết, tệp lỗi, xóa phiên khi tải lại và layout ở 375 / 390 / 768 / 1024 / 1366 / 1440 px. Có kiểm tra riêng cho URL trực tiếp, 404, báo cáo không tồn tại, hồ sơ chưa sẵn sàng, bản in trống và link cũ. Test cũng xác nhận mỗi báo cáo đúng một trang A4 và bản in hàng loạt có đúng ba trang. Đồng thời tạo:

- `output/pdf/BGT-001.pdf`, `BGT-003.pdf`, `BGT-004.pdf` và `all-ready.pdf`, từ chính trang báo cáo.
- Ảnh các màn hình desktop/mobile, gồm trang 404, tại `output/screenshots/`.

Các tệp sinh ra trong `output/` được bỏ qua bởi Git. Có thể đính kèm ba PDF riêng khi nộp bài.

## Cấu trúc

```text
docs/                Đề bài, thiết kế, mockup và tài liệu kỹ thuật
src/
  app/               Router, đường dẫn tập trung và provider
  components/        Layout và UI dùng chung
  data/              lab_batch.csv mẫu hư cấu
  features/
    records/         Trang danh sách và các component liên quan
    review/          Màn hình bác sĩ: số liệu gốc, quy đổi và nút duyệt
    upload/          Trang nhập và chọn tệp
    reports/         Trang báo cáo và các component báo cáo / A4
  hooks/             Hook dùng chung
  lib/               CSV, quy đổi, tính tuổi, định dạng và unit test
  pages/             Trang hệ thống: NotFoundPage
  styles/            Tailwind, responsive, A4 và trạng thái lỗi
  types/             Kiểu dữ liệu dùng chung
tests/               Test luồng ứng dụng và routing bằng Playwright
```

`HealthReport` được dùng lại cho cả báo cáo riêng và in hàng loạt. Các component giao diện nhận dữ liệu/callback qua props; phần tính toán và quy tắc dữ liệu độc lập với React để dễ kiểm thử và tái sử dụng.

Chi tiết: [cấu trúc code](docs/ARCHITECTURE.md), [bảng routing](docs/ROUTING.md), [tài liệu và mockup](docs/README.md). Import dùng alias `@/` trỏ đến `src/`.

Các URL chính: `/`, `/upload`, `/records/:recordId`, `/reports/:recordId`, `/print`, `/404`. `/records` chuyển về trang chủ. URL không hợp lệ hiển thị 404 với nút quay lại danh sách / nhập tệp mới.

## Quy tắc dữ liệu và quyền riêng tư

- Đơn vị không phân biệt hoa/thường, bỏ khoảng trắng hai đầu; `umol/L`, `µmol/L`, `μmol/L` được nhận như nhau.
- Tuổi tính tại ngày lấy mẫu: số ngày / 365,25. Công thức dùng mẫu số **0,090165** và CRP chuẩn mg/L chia 10.
- CRP dạng bất đẳng thức được giữ nguyên và yêu cầu xác minh. Thiếu giá trị không được thay bằng 0.
- Trùng mã khách + ngày lấy mẫu: chặn tất cả các dòng liên quan, giữ từng dòng để đối chiếu. Khác ngày lấy mẫu được xem là các lần xét nghiệm riêng.
- Nếu một dòng vừa thiếu vừa có lỗi cần xác minh, ưu tiên **Cần kiểm tra lại**, vẫn liệt kê đủ mọi lỗi trong chi tiết.
- Ngày không hợp lệ, ngày lấy mẫu trong tương lai và ngày lấy mẫu trước ngày sinh bị chặn. “Ngày hiện tại” theo ngày địa phương trên thiết bị, không hard-code ngày của dữ liệu mẫu.
- CSV phải có các cột của tệp gốc. Hỗ trợ UTF-8 BOM, CRLF, ô có dấu phẩy được bao bằng dấu nháy, dấu phân cách phẩy/chấm phẩy/tab; cho phép cột bổ sung.
- Dữ liệu chỉ ở bộ nhớ trình duyệt: không server, không analytics, không localStorage, không gửi dữ liệu đến dịch vụ AI. Font Inter được đóng gói trong ứng dụng.
- URL chỉ chứa mã khách, ngày lấy mẫu, số thứ tự bản ghi và định danh phiên ngẫu nhiên cho tệp đã nhập; không có họ tên/số điện thoại. Tải lại trang sẽ xóa dữ liệu tệp đã nhập; link báo cáo đã mất phiên hiển thị thông báo không tìm thấy thay vì mở nhầm báo cáo mẫu. Trang chủ hiển thị lại danh sách mẫu.
- Các miền hợp lý và cờ sử dụng đúng quy tắc của bài thực hành, không phải ngưỡng y khoa thật.

## Bản production

```sh
npm run build
npm run preview
```

Thư mục `dist/` là website tĩnh có thể đưa lên hosting. Ứng dụng dùng `BrowserRouter` với URL sạch; hosting cần SPA fallback về `index.html`. Đã kèm `public/_redirects` cho Netlify / Cloudflare Pages; xem [hướng dẫn hosting](docs/ROUTING.md#hosting). Các link `/#/...` của bản trước vẫn được chuyển đến URL mới.

## Chạy bằng Docker

Cần Docker. Image build bằng Node 22, sau đó chạy bản tĩnh trên Nginx, có SPA fallback và cache dài hạn cho `/assets/`. Nginx tắt access log.

```sh
docker build -t phenoage-report .
docker run --rm -p 8080:80 phenoage-report
```

Mở **http://localhost:8080**. Image không chứa dữ liệu nhập, khóa API hay mật khẩu; dữ liệu vẫn chỉ nằm trong trình duyệt.

## Phạm vi

Đã có luồng bắt buộc, màn hình bác sĩ với bước duyệt trước khi in, và Docker. Chưa có AI sinh diễn giải hay bản song ngữ. Xem [GHI-CHU.md](docs/GHI-CHU.md) để biết các quyết định và cách kiểm tra.
