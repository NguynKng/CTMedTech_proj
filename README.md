# PhenoAge Report

Ứng dụng **React + TypeScript + Tailwind CSS** biến tệp xét nghiệm CSV thành danh sách hồ sơ được kiểm tra và báo cáo sức khỏe một trang A4. Giao diện bám theo `mockup-1.png`, `mockup-2.png`, `mockup-3.png` và các token trong `DESIGN.md`.

## Chạy bằng một lệnh

Cần **Node.js 22.12 trở lên** và npm. Mở terminal tại thư mục dự án:

```sh
npm start
```

Lệnh này cài các dependency và chạy Vite. Mở địa chỉ Local được in trong terminal, mặc định **http://127.0.0.1:5173**. Những lần sau có thể dùng `npm run dev` để bỏ qua bước cài đặt.

## Sử dụng

1. **Trang chủ là danh sách hồ sơ**, hiển thị sẵn dữ liệu hư cấu từ `lab_batch.csv`, có nhãn **Dữ liệu mẫu**. Danh sách có trạng thái, lý do, bộ lọc và ô tìm mã khách. Bấm thẻ tổng quan cũng lọc theo trạng thái.
2. Bấm **Nhập tệp kết quả** để mở trang `/upload`. Chọn/kéo thả tệp `.csv` tối đa 10 MB rồi bấm **Nhập dữ liệu**; ứng dụng quay về trang chủ với danh sách từ tệp vừa nhập. Có thể bấm **Quay lại danh sách** để hủy mà vẫn giữ danh sách hiện tại.
3. Hồ sơ chưa sẵn sàng có **Xem chi tiết** để đối chiếu số liệu gốc và đơn vị chuẩn. Sửa ở tệp nguồn rồi nhập lại; ứng dụng không tự sửa kết quả.
4. Chọn **Xem báo cáo** ở hồ sơ sẵn sàng, sau đó **In / Lưu PDF**. Chọn khổ **A4**, tỷ lệ **100%**, tắt header/footer của trình duyệt. CSS đã đặt lề 10 mm và bố cục in riêng.
5. Nút **In tất cả báo cáo sẵn sàng** mở tất cả báo cáo đủ điều kiện; mỗi người nằm trên một trang riêng.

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

Playwright tự khởi động Vite nếu chưa chạy. Test kiểm tra trang chủ danh sách, điều hướng nhập tệp và quay lại, bộ lọc/tìm kiếm, hộp chi tiết, tệp lỗi, xóa phiên khi tải lại và layout ở 375 / 390 / 768 / 1024 / 1366 / 1440 px. Test cũng xác nhận mỗi báo cáo đúng một trang A4 và bản in hàng loạt có đúng ba trang. Đồng thời tạo:

- `output/pdf/BGT-001.pdf`, `BGT-003.pdf`, `BGT-004.pdf` và `all-ready.pdf`, từ chính trang báo cáo.
- Ảnh ba màn hình desktop/mobile tại `output/screenshots/`.

Các tệp sinh ra trong `output/` được bỏ qua bởi Git. Có thể đính kèm ba PDF riêng khi nộp bài.

## Cấu trúc

```text
src/
  components/
    layout/          Header và hướng dẫn
    ui/              Button, Modal, StatusBadge tái sử dụng
    upload/          Chọn/kéo thả tệp
    records/         Thẻ tổng quan, bộ lọc, bảng, chi tiết
    report/          So sánh tuổi, bảng 9 chỉ số, lưu ý bác sĩ, báo cáo
  context/           BatchContext: phiên dữ liệu trong bộ nhớ
  lib/               Đọc CSV, quy đổi, kiểm tra, tính tuổi, định dạng, unit test
  pages/             UploadPage, RecordsPage, ReportPage
  styles/            Token Tailwind, responsive và print A4
  types/             Kiểu dữ liệu dùng chung
tests/               Kiểm tra trình duyệt bằng Playwright
```

`HealthReport` được dùng lại cho cả báo cáo riêng và in hàng loạt. Các component giao diện nhận dữ liệu/callback qua props; phần tính toán và quy tắc dữ liệu độc lập với React để dễ kiểm thử và tái sử dụng.

## Quy tắc dữ liệu và quyền riêng tư

- Đơn vị không phân biệt hoa/thường, bỏ khoảng trắng hai đầu; `umol/L`, `µmol/L`, `μmol/L` được nhận như nhau.
- Tuổi tính tại ngày lấy mẫu: số ngày / 365,25. Công thức dùng mẫu số **0,090165** và CRP chuẩn mg/L chia 10.
- CRP dạng bất đẳng thức được giữ nguyên và yêu cầu xác minh. Thiếu giá trị không được thay bằng 0.
- Trùng mã khách + ngày lấy mẫu: chặn tất cả các dòng liên quan, giữ từng dòng để đối chiếu. Khác ngày lấy mẫu được xem là các lần xét nghiệm riêng.
- Nếu một dòng vừa thiếu vừa có lỗi cần xác minh, ưu tiên **Cần kiểm tra lại**, vẫn liệt kê đủ mọi lỗi trong chi tiết.
- Ngày không hợp lệ, ngày lấy mẫu trong tương lai và ngày lấy mẫu trước ngày sinh bị chặn. “Ngày hiện tại” theo ngày địa phương trên thiết bị, không hard-code ngày của dữ liệu mẫu.
- CSV phải có các cột của tệp gốc. Hỗ trợ UTF-8 BOM, CRLF, ô có dấu phẩy được bao bằng dấu nháy, dấu phân cách phẩy/chấm phẩy/tab; cho phép cột bổ sung.
- Dữ liệu chỉ ở bộ nhớ trình duyệt: không server, không analytics, không localStorage, không gửi dữ liệu đến dịch vụ AI. Font Inter được đóng gói trong ứng dụng.
- URL chỉ chứa mã khách, ngày lấy mẫu và số thứ tự bản ghi; không có họ tên/số điện thoại. Tải lại trang sẽ xóa dữ liệu tệp đã nhập và hiển thị lại danh sách mẫu; không lưu lại dữ liệu khách.
- Các miền hợp lý và cờ sử dụng đúng quy tắc của bài thực hành, không phải ngưỡng y khoa thật.

## Bản production

```sh
npm run build
npm run preview
```

Thư mục `dist/` là website tĩnh có thể đưa lên hosting. Ứng dụng dùng hash routing nên không cần cấu hình rewrite cho các đường dẫn báo cáo.

Phạm vi hiện tại hoàn thành luồng bắt buộc. Chưa có quy trình bác sĩ duyệt, AI sinh diễn giải, bản song ngữ hay Docker. Xem `GHI-CHU.md` để biết các quyết định và cách kiểm tra.
