# PROGRESS.md — Tiến độ triển khai dự án CNXHKH Study

## Trạng thái tổng thể: HOÀN THÀNH 100%

### Giai đoạn 1 — Đọc & phân tích toàn bộ 67 trang PDF gốc
- [x] Đọc đầy đủ 67 trang `SLIDE - CNXHKH - FULL.pdf` (Slide 1 – Slide 266), phân tách đúng thứ tự 4 slide/trang và xác định chính xác ranh giới từng chương (bao gồm các trang có 2 chương xuất hiện chung: trang 7, trang 41, trang 50, trang 64).
- [x] Khôi phục chuẩn Unicode tiếng Việt cho các nhãn sơ đồ/ảnh lỗi font TCVN3 (VD: Slide 199 trang 50 *Thị tộc → Bộ lạc → Bộ tộc → Dân tộc*; Slide 210 trang 53).
- [x] Ghi nhận trung thực bằng khối cảnh báo `Cần kiểm tra` đối với các điểm thiếu/lệch đánh số trên slide gốc (như Slide 104 trang 26 nhảy từ mục "Sáu là" sang "Tám là" thiếu "Bảy là", hoặc đánh số tiêu đề phụ ở Slide 32, 56, 61, 194).
- [x] Tách biệt rõ ràng nội dung gốc trong slide và các ví dụ minh họa do AI biên soạn (`Ví dụ minh họa do AI tạo`).

### Giai đoạn 2 — Biên soạn & kiểm định 28 file dữ liệu JSON (7 chương)
- [x] Chương 1 (`pdf trang 1–7`): 6 bài học, **40** câu hỏi, **24** flashcard, 35 nút mindmap.
- [x] Chương 2 (`pdf trang 7–17`): 6 bài học, **65** câu hỏi, **30** flashcard, 36 nút mindmap.
- [x] Chương 3 (`pdf trang 18–26`): 6 bài học, **60** câu hỏi, **28** flashcard, 33 nút mindmap.
- [x] Chương 4 (`pdf trang 27–41`): 7 bài học, **80** câu hỏi, **34** flashcard, 32 nút mindmap.
- [x] Chương 5 (`pdf trang 41–50`): 5 bài học, **55** câu hỏi, **24** flashcard, 31 nút mindmap.
- [x] Chương 6 (`pdf trang 50–64`): 7 bài học, **70** câu hỏi, **30** flashcard, 40 nút mindmap.
- [x] Chương 7 (`pdf trang 64–67`): 5 bài học, **30** câu hỏi, **18** flashcard, 37 nút mindmap.
- [x] **Tổng cộng:** **42** bài học lý thuyết, **400** câu hỏi trắc nghiệm độc lập, **188** flashcard, **7** sơ đồ tư duy (**244** nút).
- [x] Kiểm định tự động (`npm run audit:data`): **0 lỗi** (độ khó 40% Nhận biết / 34.75% Thông hiểu / 20% Vận dụng / 5.25% Vận dụng cao; phân bố đáp án đúng cân bằng A:100 / B:102 / C:100 / D:98; mọi `sectionId`, `quickCheckQuestionIds`, `sourcePage` đều khớp tuyệt đối).

### Giai đoạn 3 — Xây dựng giao diện & đầy đủ chức năng học tập
- [x] Hệ thống UI Modern Education Dashboard (Light `#F8FAFC` / Dark `#0B1120`, Primary `#6366F1`, Secondary `#8B5CF6`, bo góc 16px, Be Vietnam Pro, Sidebar thu gọn, Chế độ Tập trung toàn màn hình, Tìm kiếm toàn cục `Ctrl+K`).
- [x] Trang Tổng quan (Dashboard) với lời chào `"Chào Azin, hôm nay bạn muốn học gì?"`, các chỉ số thực, 7 card chương và khu vực "Bạn cần ôn lại".
- [x] Trang Học lý thuyết 3 chế độ (Học đầy đủ / Học tóm tắt / Ôn thi cấp tốc), mục lục, giải thích từ viết tắt, cỡ chữ, tự lưu vị trí đọc, bookmark, ghi chú cá nhân, nút xem slide PDF gốc, 5 câu trắc nghiệm nhanh cuối mỗi mục.
- [x] Trang Luyện trắc nghiệm tùy chỉnh đa tiêu chí, phím tắt `A–D` / `1–4` / `Enter`, đảo câu & đảo đáp án bảo toàn chính xác đáp án đúng, giải thích 4 phương án, tự lưu phiên đang làm.
- [x] Trang Thi thử mô phỏng phòng thi đại học (40/45p, 50/60p, 60/60p, tùy chỉnh), đồng hồ bền vững qua reload, cảnh báo 5 phút, tự nộp khi hết giờ, bảng trạng thái 4 màu, chấm điểm thang 10 và biểu đồ phân tích từng chương.
- [x] Trang Flashcard 3D lật thẻ, phím `Space`, vuốt cảm ứng mobile, thuật toán Spaced Repetition (SM-2).
- [x] Trang Câu trả lời sai (ưu tiên sai nhiều lần, đúng 3 lần liên tiếp chuyển sang "Đã nắm vững", nút "Ôn toàn bộ câu sai").
- [x] Trang Đã đánh dấu & Ghi chú (Câu hỏi, Lý thuyết, Ghi chú cá nhân).
- [x] Trang Sơ đồ tư duy tương tác 7 chương (React Flow: zoom, pan, kéo thả, thu gọn/mở rộng nhánh, bấm xem chi tiết, xuất PNG).
- [x] Trang Ôn thi nước rút (30 phút / 1 giờ / 2 giờ / 1 ngày / 3 ngày / 7 ngày) sinh kế hoạch động từ dữ liệu học thật.
- [x] Trang Tài liệu gốc (PDF.js canvas viewer tích hợp đầy đủ 67 trang slide).
- [x] Trang Thống kê & Gamification (Line chart điểm thi, Bar chart 7 chương, Radar nắm vững, Heatmap kiểu GitHub, XP, Level, Streak, 9 Huy hiệu — hoàn toàn từ dữ liệu thật).
- [x] Trang Cài đặt (Light/Dark Mode, cỡ chữ, mục tiêu ngày, ngày thi, xuất/nhập JSON, đặt lại tiến độ có xác nhận).
- [x] Cấu hình PWA (Workbox service worker) hỗ trợ học offline.

### Giai đoạn 4 — Kiểm thử, đẩy mã nguồn lên GitHub & triển khai Vercel
- [x] Kiểm định toàn vẹn 28 file JSON (`npm run audit:data`: 400 câu hỏi, 188 flashcard, 7 chương, 7 mindmap — 0 lỗi).
- [x] Kiểm thử logic chấm điểm thang 10, đảo đáp án bảo toàn `correctAnswerId`, phân bổ đề 7 chương không trùng câu, đồng hồ thi bền vững sau reload và ngưỡng nắm vững câu sai (`node scripts/verify-logic.mjs`).
- [x] Kiểm tra biên dịch TypeScript & build production (`npm run build` thành công kèm PWA Service Worker).
- [x] Đẩy toàn bộ dự án lên GitHub `https://github.com/ADINEBAN/CNXH.git`.
- [x] Triển khai ứng dụng lên Vercel (kèm cấu hình `vercel.json` hỗ trợ SPA routing).
- [ ] Lưu ý kiểm thử trực tiếp trên Chrome cục bộ: chưa kết nối được Chrome DevTools do Chrome chưa bật Remote Debugging trên máy; toàn bộ build, typecheck, data audit và logic test đã đạt 100%.
