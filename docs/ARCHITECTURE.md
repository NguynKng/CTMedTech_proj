# Cấu trúc dự án

```text
docs/
  brief/                  Đề bài PDF gốc
  design/                 DESIGN.md
  mockups/                Bốn ảnh tham chiếu UI
  ARCHITECTURE.md          Cấu trúc và trách nhiệm các thư mục
  ROUTING.md               Bảng route và quy tắc điều hướng
  GHI-CHU.md               Quyết định và kiểm chứng bài thực hành
public/
  favicon.svg
  _redirects              SPA fallback cho Netlify / Cloudflare Pages
src/
  app/
    App.tsx               Ghép router và provider
    providers/            Phiên dữ liệu trong bộ nhớ
    router/
      AppRouter.tsx       Khai báo route và layout
      paths.ts            Hằng đường dẫn và hàm tạo link báo cáo
  components/
    layout/               RootLayout, PageLayout, Header
    ui/                   Button, Modal, StatusBadge, RecoveryState
  data/                   CSV mẫu hư cấu
  features/
    records/              RecordsPage và component danh sách
    upload/               UploadPage và component chọn tệp
    reports/              ReportPage và component báo cáo
  hooks/                  Hook dùng chung, gồm usePageTitle
  lib/                    Quy tắc CSV, kiểm tra, tính tuổi, định dạng và unit test
  pages/                  Trang hệ thống, gồm NotFoundPage
  styles/                 Tailwind, CSS UI / A4 và recovery.css
  types/                  Kiểu dữ liệu miền dùng chung
  main.tsx                Entry point
tests/
  app.spec.ts             Luồng nghiệp vụ, responsive, PDF
  routing.spec.ts         URL trực tiếp, 404, điều hướng và route bảo vệ
```

## Trách nhiệm

- `app/` điều phối ứng dụng. Router khai báo layout cụ thể; không suy đoán có hiển thị header hay không dựa trên tiền tố URL.
- `features/` gom trang và component theo tính năng. Component báo cáo được dùng lại cho in một hồ sơ và in hàng loạt.
- `components/` chứa các thành phần dùng chung giữa nhiều tính năng. `RecoveryState` cung cấp cùng bố cục và hai đường quay lại khi gặp lỗi trang hoặc báo cáo chưa sẵn sàng.
- `lib/` chứa các hàm nghiệp vụ độc lập với React, giữ nguyên công thức và các phép kiểm tra dữ liệu.
- `data/` chỉ chứa CSV mẫu hư cấu. Tệp khách tải lên chỉ nằm trong bộ nhớ của provider.
- `docs/` tập trung tài liệu và ảnh gốc. `output/` và `tmp/` chỉ chứa tệp sinh ra khi kiểm tra, được Git bỏ qua.

Import chéo thư mục dùng alias `@/` trỏ đến `src/`, được cấu hình đồng nhất trong TypeScript và Vite/Vitest. Đường dẫn liên kết lấy từ `app/router/paths.ts`, tránh rải chuỗi URL khắp các component.
