# Ghi chú triển khai

## 1. Dữ liệu khó và quyết định xử lý

- **Hai dòng BGT-002 cùng mã và ngày lấy mẫu, glucose 112/118 mg/dL:** cả hai ở “Cần kiểm tra lại”. Không đoán dòng nào đúng, không lấy dòng cuối và không gộp âm thầm. Giữ cả hai bản ghi với định danh riêng; chi tiết cho phép đối chiếu số liệu gốc.
- **BGT-005, CRP `<0.2` mg/L:** đây là giới hạn đo, không phải giá trị chính xác. Không thay bằng 0,1 hay 0,2. Chặn tính và đề nghị xác minh với phòng xét nghiệm.
- **BGT-006 thiếu RDW:** “Thiếu dữ liệu”, ghi rõ tên chỉ số; không mặc định 0.
- **BGT-007, glucose 52 mmol/L:** vượt miền 2–30. Không suy đoán là mg/dL hay tự sửa thành 5,2.
- **Khác đơn vị:** chuẩn hóa hoa/thường, khoảng trắng hai đầu, ký hiệu micro; quy đổi theo hệ số của đề, giữ bản gốc để đối chiếu. Đơn vị lạ bị chặn.
- **Ngày tháng:** kiểm tra định dạng và ngày tồn tại, chặn mẫu trước ngày sinh hoặc sau ngày hiện tại. Tuổi tính tại thời điểm lấy mẫu bằng số ngày / 365,25. Không làm tròn tuổi đầu vào.
- **Nhiều lỗi một dòng:** ưu tiên “Cần kiểm tra lại” hơn “Thiếu dữ liệu”; hộp chi tiết hiển thị toàn bộ lý do. Cùng khách ở hai ngày khác nhau vẫn là hai lần xét nghiệm hợp lệ.

Số đếm trên mockup chỉ minh họa. Số đếm thực tế được tính từ CSV: **3 sẵn sàng, 1 thiếu dữ liệu, 4 cần kiểm tra lại**. Báo cáo không ghi tên công thức, không chẩn đoán; các cờ lấy đúng ngưỡng của bài tập.

## 2. Kiểm tra kết quả

- Unit test đối chiếu **BGT-001: tuổi 58,61, tuổi sinh học 48,4**; **BGT-002 với glucose 112: tuổi 67,14, tuổi sinh học 70,4**. Mốc BGT-002 được kiểm tra ở hàm tính độc lập dù hai bản ghi của khách này bị chặn tại bước phân loại.
- Test so sánh hàm tính với một bản viết trực tiếp từ công thức trong đề ở nhiều tuổi và mức CRP. Bản production rút gọn `ln(1−M)` thành âm của cumulative hazard, đánh giá trong miền log để tránh mất độ chính xác khi M gần 0/1; mẫu số cuối giữ **0,090165**.
- Test riêng cho đổi đơn vị, 9 miền hợp lý tại/trong/ngoài biên, CRP bất đẳng thức, ngày lỗi, dữ liệu thiếu, trùng mã/ngày, CSV lỗi và cờ tại đúng ngưỡng.
- Playwright kiểm tra toàn bộ luồng desktop/mobile, tạo PDF qua cơ chế in Chromium từ chính UI. PDF cần một trang cho mỗi hồ sơ và được kiểm tra lại số trang, nội dung, ảnh render. Không làm tròn trước khi tính; UI mới định dạng số theo tiếng Việt.

## 3. Sử dụng AI

Công cụ hỗ trợ: **Codex** để đọc tài liệu, viết và rà soát code/test. Không dùng API AI trong sản phẩm và không dùng mô hình để suy đoán chỉ số hay viết tư vấn cho khách.

Ba yêu cầu chính định hướng quá trình làm việc (tóm lược, không phải ba đoạn hội thoại độc lập):

1. Đọc PDF, DESIGN.md và ba mockup; triển khai React + Tailwind với component tái sử dụng, cấu trúc rõ ràng.
2. Áp dụng đúng công thức, đơn vị, miền hợp lý; giữ nguyên dữ liệu và giải thích những hồ sơ bị chặn, kể cả trùng mã/ngày và CRP bất đẳng thức.
3. Kiểm chứng mốc số của đề bài, luồng trình duyệt, mobile và bản in một trang A4; xuất ba PDF từ sản phẩm.

Một lỗi thực tế: icon `File` import từ Lucide vô tình che constructor `File` của trình duyệt ở trang nhập. TypeScript phát hiện `new File(...)` không có construct signature. Đã đổi tên icon thành `FileIcon`, chạy lại build và kiểm tra nhập tệp bằng trình duyệt.

Dữ liệu cung cấp cho Codex trong phiên phát triển gồm PDF đề bài, DESIGN.md, ba mockup và CSV **hư cấu** đi kèm. Không gửi dữ liệu đến AI từ website. Ứng dụng giữ CSV tải lên trong bộ nhớ; không ghi họ tên/số điện thoại vào log hoặc URL, không có khóa API. PDF/ảnh sinh ra được Git bỏ qua theo yêu cầu đề.

## 4. Nếu có thêm một ngày

Luồng bác sĩ duyệt trước khi in, Docker và xử lý CSV lớn bằng Web Worker đã có trong bản nộp. Một ngày tiếp theo sẽ dành cho hai phần:

### Báo cáo song ngữ Việt – Anh

- Tách toàn bộ chữ của báo cáo (tiêu đề, tên và giải thích 9 chỉ số, các cờ, lời nhắn cuối trang) thành hai bộ từ điển `vi` / `en` có kiểu TypeScript, để thiếu một câu là build báo lỗi. Không cần thêm thư viện i18n.
- Bác sĩ chọn ngôn ngữ cho từng báo cáo ở màn hình duyệt; trang in giữ ngôn ngữ đã chọn. Số và ngày định dạng theo ngôn ngữ (`71,4` / `71.4`).
- Bản tiếng Anh tuân theo cùng quy tắc: xưng hô lịch sự, không tên công thức, không “anti-aging / reverse aging”, không chẩn đoán. Test quét từ cấm cho cả hai ngôn ngữ.
- Câu tiếng Anh thường dài hơn, nên Playwright kiểm tra lại mỗi báo cáo tiếng Anh vẫn đúng một trang A4 với chữ thân ≥ 12pt.

### Diễn giải bằng AI chạy cục bộ (Ollama)

- Dùng **Ollama** chạy trên máy hoặc server nội bộ (ví dụ model 7–8B như Qwen 2.5 hoặc Llama 3.1), để dữ liệu sức khỏe không rời khỏi hạ tầng của phòng khám và không cần khóa API.
- Chạy chung bằng `docker compose`: thêm service `ollama`, Nginx chuyển `/api/ai` sang `ollama:11434`. Trình duyệt chỉ gọi cùng domain nên không cần backend riêng, không lo CORS.
- AI chỉ viết **đoạn diễn giải ngắn** từ những gì ứng dụng đã tính: tuổi theo năm sinh, tuổi sinh học, chênh lệch, các chỉ số và cờ. Không gửi họ tên, số điện thoại hay mã khách; AI không tính lại hay suy đoán số liệu.
- Kiểm soát đầu ra:
  - prompt cố định, yêu cầu trả JSON theo schema;
  - mọi con số xuất hiện trong câu trả lời phải khớp số đã tính;
  - lọc từ cấm và câu mang tính chẩn đoán hoặc hứa hẹn;
  - sai bất kỳ điều kiện nào, hoặc Ollama không chạy, thì dùng lại văn bản mẫu hiện tại.
- Đoạn AI hiện ở màn hình bác sĩ dưới dạng **bản nháp**: bác sĩ sửa hoặc bỏ, và chỉ đi vào báo cáo khi bác sĩ bấm duyệt. Có thể viết song ngữ bằng cùng cơ chế.

Sau hai phần trên: kiểm tra in trên nhiều trình duyệt và máy in, và thử độ dễ đọc của báo cáo với người trên 50 tuổi.
