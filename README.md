# CNXHKH Study — Hệ thống ôn thi Chủ nghĩa xã hội khoa học

Website ôn thi môn **Chủ nghĩa xã hội khoa học (CNXHKH)** thiết kế theo phong cách Modern Education Dashboard (lấy cảm hứng từ Quizlet, Duolingo, Notion và Linear), 100% tiếng Việt, hoạt động hoàn toàn phía trình duyệt (không cần đăng nhập, không cần backend, không dùng API trả phí) và hỗ trợ học offline nhờ PWA.

Toàn bộ dữ liệu bài học, sơ đồ tư duy, flashcard và ngân hàng câu hỏi được biên soạn chuẩn xác từ trọn bộ 67 trang tài liệu gốc **`SLIDE - CNXHKH - FULL.pdf`** (GV: Lương Xuân Thành · Trường Đại học Công nghệ Thông tin và Truyền thông Việt – Hàn, VKU).

## Tính năng nổi bật

- **Trang Tổng quan (Dashboard):** Tiến độ học tập tổng thể, số chương hoàn thành, tỷ lệ đúng, chuỗi ngày học (Streak), thời gian học, mục tiêu hằng ngày, đếm ngược ngày thi, 7 thẻ chương trực quan, khu vực **"Bạn cần ôn lại"** tự động gợi ý dựa trên dữ liệu thực tế.
- **Học lý thuyết (3 chế độ cho cả 7 chương):**
  - **A. Học đầy đủ:** Bám sát đề mục slide gốc, highlight từ khóa, bảng so sánh, timeline lịch sử, giải thích đầy đủ từ viết tắt, phân biệt rõ ví dụ minh họa AI và lưu ý cần kiểm tra slide gốc, nút xem trực tiếp trang PDF tương ứng, đánh dấu đã học, bookmark, ghi chú cá nhân, tăng/giảm cỡ chữ, tự lưu vị trí cuộn, 5 câu trắc nghiệm nhanh cuối mỗi mục.
  - **B. Học tóm tắt:** Kiến thức trọng tâm dạng gạch đầu dòng, định nghĩa, mốc thời gian, nhân vật & tác phẩm, con số cần nhớ và nội dung dễ nhầm lẫn.
  - **C. Ôn thi cấp tốc:** Đọc nhanh 5–10 phút, mẹo ghi nhớ, bảng phân biệt khái niệm và câu hỏi tự kiểm tra.
- **Ngân hàng 400 câu hỏi trắc nghiệm chuẩn slide:** Đầy đủ 4 phương án A–D, duy nhất 1 đáp án đúng với ID cố định (giữ chính xác đáp án khi đảo thứ tự), giải thích chi tiết đáp án đúng và từng phương án sai, highlight nổi bật các từ `KHÔNG`, `SAI`, `NGOẠI TRỪ`, tham chiếu số trang PDF.
- **Chế độ Luyện trắc nghiệm:** Tùy chọn 1/nhiều/7 chương, số câu (10–100 hoặc tùy chỉnh), độ khó, đảo câu/đảo đáp án, lọc câu chưa làm/từng sai/đã đánh dấu, giới hạn thời gian, phím tắt `A–D` / `1–4` & `Enter`, tự lưu bài đang làm.
- **Chế độ Thi thử (mô phỏng phòng thi đại học):** Cấu hình 40 câu/45 phút, 50 câu/60 phút, 60 câu/60 phút hoặc tùy chỉnh; đồng hồ đếm ngược bền vững qua reload, cảnh báo 5 phút, tự nộp khi hết giờ, bảng trạng thái Xám / Xanh dương / Cam / Viền tím, chấm điểm thang 10 kèm biểu đồ từng chương và xem lại câu sai.
- **Flashcard thông minh (188 thẻ):** Hiệu ứng lật 3D mượt mà, phím `Space` & vuốt cảm ứng trên mobile, thuật toán **Spaced Repetition (SM-2)** với 4 mức đánh giá (Quên / Khó / Nhớ / Dễ).
- **Hệ thống ôn lại câu sai:** Tự động ghi nhận, ưu tiên câu sai nhiều lần, trả lời đúng 3 lần liên tiếp ở các lượt ôn khác nhau để đạt trạng thái **Đã nắm vững**.
- **Sơ đồ tư duy tương tác (React Flow):** Đủ 7 chương 4 cấp, phóng to/thu nhỏ, kéo thả, thu gọn/mở rộng nhánh, bấm xem giải thích + mở bài học/PDF gốc, xuất ảnh PNG.
- **Ôn thi nước rút:** Lập lộ trình học cá nhân hóa theo quỹ thời gian 30 phút, 1 giờ, 2 giờ, 1 ngày, 3 ngày hoặc 7 ngày.
- **Tài liệu gốc PDF.js:** Xem trực tiếp toàn bộ 67 trang slide ngay trên web kèm thanh nhảy nhanh 7 chương.
- **Thống kê & Gamification:** Biểu đồ điểm thi, tỷ lệ đúng từng chương, biểu đồ Radar 7 chương, Heatmap lịch học kiểu GitHub, XP, Level, Streak và 9 Huy hiệu thành tích (100% từ dữ liệu thật).
- **Quản lý dữ liệu:** Dark/Light Mode, chế độ Tập trung toàn màn hình, tìm kiếm toàn cục (`Ctrl + K`), xuất/nhập JSON sao lưu và đặt lại tiến độ có xác nhận.

## Thống kê học liệu thực tế

| Chương | Trang PDF | Số bài học (Mục) | Số câu trắc nghiệm | Số Flashcard | Số nút Mindmap |
| --- | :---: | :---: | :---: | :---: | :---: |
| Chương 1. Nhập môn CNXHKH | 1 – 7 | 6 | 40 | 24 | 35 |
| Chương 2. Sứ mệnh lịch sử của GCCN | 7 – 17 | 6 | 65 | 30 | 36 |
| Chương 3. CNXH và Thời kỳ quá độ lên CNXH | 18 – 26 | 6 | 60 | 28 | 33 |
| Chương 4. Dân chủ XHCN và Nhà nước XHCN | 27 – 41 | 7 | 80 | 34 | 32 |
| Chương 5. Cơ cấu XH – giai cấp & Liên minh | 41 – 50 | 5 | 55 | 24 | 31 |
| Chương 6. Vấn đề dân tộc và tôn giáo | 50 – 64 | 7 | 70 | 30 | 40 |
| Chương 7. Vấn đề gia đình trong TKQĐ | 64 – 67 | 5 | 30 | 18 | 37 |
| **Tổng cộng** | **67 trang** | **42 bài học** | **400 câu hỏi** | **188 flashcard** | **244 nút** |

## Công nghệ sử dụng

- **Frontend:** React 18, TypeScript, Vite 6
- **UI & Styling:** Tailwind CSS, Radix UI (Shadcn UI pattern), Lucide React, Framer Motion, Sonner Toast, Font Be Vietnam Pro
- **State & Storage:** Zustand (`persist` qua LocalStorage)
- **Visualization & Learning Tools:** Recharts, `@xyflow/react` (React Flow), `html-to-image`, `pdfjs-dist` (PDF.js), `vite-plugin-pwa`

## Hướng dẫn cài đặt và chạy dự án

### Yêu cầu môi trường
- Node.js phiên bản **18+** (khuyến nghị Node 20/22)
- npm phiên bản **9+**

### Cài đặt & Chạy môi trường phát triển

```bash
npm install
npm run dev
```

Mở trình duyệt tại địa chỉ hiển thị (mặc định `http://localhost:5173`).

### Kiểm định dữ liệu & Build Production

```bash
# Kiểm tra toàn vẹn 28 file JSON (400 câu hỏi, 188 flashcard, 7 chương, 7 mindmap)
npm run audit:data

# Kiểm tra TypeScript và đóng gói production (kèm PWA Service Worker)
npm run build

# Xem trước bản build production
npm run preview
```

## Cấu trúc thư mục

```text
├── public/
│   └── documents/
│       └── cnxhkh.pdf          # Tài liệu 67 trang slide gốc
├── scripts/
│   └── audit-data.mjs          # Script kiểm định toàn vẹn dữ liệu JSON
├── src/
│   ├── components/             # UI primitives & PDF Canvas viewer/modal
│   ├── data/
│   │   ├── chapters/           # chapter1.json ... chapter7.json
│   │   ├── questions/          # chapter1.json ... chapter7.json (400 câu)
│   │   ├── flashcards/         # chapter1.json ... chapter7.json (188 thẻ)
│   │   └── mindmaps/           # chapter1.json ... chapter7.json (7 sơ đồ)
│   ├── hooks/                  # Bộ đếm thời gian học & đồng bộ Dark/Light Mode
│   ├── layouts/                # AppLayout (Sidebar thu gọn, Topbar, Global Search, Focus Mode)
│   ├── pages/                  # 12 trang chức năng hoàn chỉnh
│   ├── services/               # Nạp dữ liệu tập trung & tìm kiếm toàn văn không dấu
│   ├── stores/                 # Zustand store lưu tiến độ cục bộ + xuất/nhập JSON
│   ├── styles/                 # Tailwind CSS & biến màu Light/Dark Mode
│   ├── types/                  # TypeScript interfaces đầy đủ
│   └── utils/                  # Thuật toán SM-2, trộn đề, chấm điểm, Streak, XP
├── PROGRESS.md
├── vercel.json                 # Cấu hình SPA rewrite trên Vercel
└── vite.config.ts              # Cấu hình Vite + PWA Workbox
```
