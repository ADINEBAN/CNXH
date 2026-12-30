import fs from 'node:fs';
import path from 'node:path';

const chaptersDir = path.join(process.cwd(), 'src', 'data', 'chapters');

function norm(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Danh mục chuẩn hóa 100% các dòng nội dung được giảng viên tô màu Đỏ / Xanh lá / Xanh dương
 * trong file "SLIDE - CNXHKH - FULL- gui sinh vien- 21-08-2025.pdf" (68 trang).
 * Mỗi mục gồm: id, color ('red'|'green'|'blue'), text (chuẩn Unicode tiếng Việt), sourcePage (trang PDF 68 trang),
 * sectionId, và matchers (cụm từ để bôi màu trực tiếp đúng block/bullet tương ứng trong bài học đầy đủ).
 */
const CHAPTER_HIGHLIGHTS = {
  1: {
    pdfStartPage: 1,
    pdfEndPage: 7,
    newBlocks: [
      {
        sectionId: 'ch1-1.1.1',
        insertAt: 1,
        markerId: 'Hai nghĩa của Chủ nghĩa xã hội khoa học (Slide 5 – Bản 21/08/2025)',
        block: {
          type: 'callout',
          title: 'Hai nghĩa của Chủ nghĩa xã hội khoa học (Slide 5 – Bản 21/08/2025)',
          text: 'Chủ nghĩa xã hội khoa học được hiểu theo hai nghĩa: Theo nghĩa rộng, Chủ nghĩa xã hội khoa học là chủ nghĩa Mác – Lênin. Theo nghĩa hẹp, chủ nghĩa xã hội khoa học là một trong ba bộ phận hợp thành chủ nghĩa Mác – Lênin.',
          sourcePage: 2,
          slideColor: 'green',
        },
      },
    ],
    examHighlights: [
      {
        id: 'ch1-hl-01',
        color: 'green',
        text: 'Chủ nghĩa xã hội khoa học được hiểu theo hai nghĩa: Theo nghĩa rộng, Chủ nghĩa xã hội khoa học là chủ nghĩa Mác – Lênin. Theo nghĩa hẹp, chủ nghĩa xã hội khoa học là một trong ba bộ phận hợp thành chủ nghĩa Mác – Lênin.',
        sourcePage: 2,
        sectionId: 'ch1-1.1.1',
      },
      {
        id: 'ch1-hl-02',
        color: 'green',
        text: 'Điều kiện kinh tế: Nền đại công nghiệp (dẫn đến sự ra đời của Chủ nghĩa xã hội khoa học).',
        sourcePage: 2,
        sectionId: 'ch1-1.1.1',
      },
      {
        id: 'ch1-hl-03',
        color: 'green',
        text: 'Tiền đề khoa học tự nhiên (Thuyết tế bào; Thuyết tiến hoá; Định luật bảo toàn và chuyển hoá năng lượng) là tiền đề khoa học cho sự ra đời của chủ nghĩa duy vật biện chứng và chủ nghĩa duy vật lịch sử, cơ sở phương pháp luận cho các nhà sáng lập CNXHKH.',
        sourcePage: 3,
        sectionId: 'ch1-1.1.1',
      },
      {
        id: 'ch1-hl-04',
        color: 'red',
        text: 'Ba nguồn gốc lý luận của Chủ nghĩa xã hội khoa học: Triết học cổ điển Đức; Kinh tế chính trị học cổ điển Anh; Chủ nghĩa xã hội không tưởng – phê phán Pháp, Anh.',
        sourcePage: 3,
        sectionId: 'ch1-1.1.1',
      },
      {
        id: 'ch1-hl-05',
        color: 'blue',
        text: 'Sự chuyển biến lập trường triết học và lập trường chính trị của C. Mác và Ph. Ăngghen: Từ năm 1843 – 1844 hai ông hoạt động chung.',
        sourcePage: 4,
        sectionId: 'ch1-1.1.2',
      },
      {
        id: 'ch1-hl-06',
        color: 'green',
        text: 'Chuyển biến lập trường triết học: Từ lập trường triết học duy tâm chuyển sang duy vật.',
        sourcePage: 4,
        sectionId: 'ch1-1.1.2',
      },
      {
        id: 'ch1-hl-07',
        color: 'red',
        text: 'Chuyển biến lập trường chính trị: Từ lập trường cách mạng dân chủ chuyển sang lập trường cộng sản chủ nghĩa (CSCN).',
        sourcePage: 4,
        sectionId: 'ch1-1.1.2',
      },
      {
        id: 'ch1-hl-08',
        color: 'green',
        text: 'Ba phát hiện vĩ đại: (1) Học thuyết duy vật lịch sử (cốt lõi nhất là học thuyết hình thái KT–XH); (2) Học thuyết giá trị thặng dư; (3) Học thuyết sứ mệnh lịch sử thế giới của GCCN — khắc phục triệt để hạn chế của CNXH không tưởng – phê phán, khẳng định sự diệt vong không tránh khỏi của CNTB và thắng lợi tất yếu của CNXH.',
        sourcePage: 4,
        sectionId: 'ch1-1.1.2',
      },
      {
        id: 'ch1-hl-09',
        color: 'green',
        text: 'Tác phẩm “Tuyên ngôn của Đảng Cộng sản” do C. Mác và Ph. Ăngghen soạn thảo được công bố trước toàn thế giới vào tháng 2 năm 1848 — đánh dấu sự ra đời của CNXHKH, là tác phẩm kinh điển chủ yếu, Cương lĩnh chính trị, kim chỉ nam hành động và ngọn cờ dẫn dắt GCCN và nhân dân lao động toàn thế giới.',
        sourcePage: 4,
        sectionId: 'ch1-1.1.2',
      },
      {
        id: 'ch1-hl-10',
        color: 'blue',
        text: 'Thời kỳ 1848 – 1871 (Công xã Pari): Về tư tưởng cách mạng không ngừng; Về nhà nước chuyên chính vô sản; Về tư tưởng liên minh giai cấp (C–N); Về chính đảng cách mạng của giai cấp vô sản.',
        sourcePage: 5,
        sectionId: 'ch1-1.2.1',
      },
      {
        id: 'ch1-hl-11',
        color: 'blue',
        text: 'V.I. Lênin thời kỳ sau Cách mạng tháng Mười Nga: Về chính trị (dân chủ và chuyên chính vô sản); Về kinh tế (thành phần KT...); Về văn hóa, giáo dục...; Biện pháp xây dựng CNXH.',
        sourcePage: 6,
        sectionId: 'ch1-1.2.2',
      },
    ],
    blockRules: [
      { sectionId: 'ch1-1.1.1', titleMatch: 'Điều kiện kinh tế', slideColor: 'green', highlights: [{ text: 'nền đại công nghiệp', color: 'green' }] },
      { sectionId: 'ch1-1.1.1', titleMatch: 'Tiền đề khoa học tự nhiên', slideColor: 'green' },
      {
        sectionId: 'ch1-1.1.1',
        type: 'table',
        titleMatch: '3 nguồn gốc lý luận',
        slideColor: 'red',
      },
      {
        sectionId: 'ch1-1.1.2',
        titleMatch: 'Sự chuyển biến lập trường',
        itemColors: { 0: 'blue', 1: 'green', 2: 'red' },
      },
      { sectionId: 'ch1-1.1.2', titleMatch: 'Ba phát hiện', slideColor: 'green' },
      { sectionId: 'ch1-1.1.2', titleMatch: 'Ý nghĩa đột phá', slideColor: 'green' },
      {
        sectionId: 'ch1-1.1.2',
        titleMatch: 'Tuyên ngôn của Đảng Cộng sản',
        slideColor: 'green',
        appendItemIfMissing: 'Tác phẩm “Tuyên ngôn của Đảng Cộng sản” do C. Mác và Ph. Ăngghen soạn thảo được công bố trước toàn thế giới vào tháng 2 năm 1848.',
      },
      { sectionId: 'ch1-1.2.1', type: 'table', titleMatch: 'hai thời kỳ', slideColor: 'blue' },
      { sectionId: 'ch1-1.2.2', type: 'table', titleMatch: 'Hai thời kỳ', slideColor: 'blue' },
    ],
  },

  2: {
    pdfStartPage: 7,
    pdfEndPage: 18,
    newBlocks: [
      {
        sectionId: 'ch2-2.1.1',
        insertAt: 3,
        markerId: 'Hai thuộc tính cơ bản của GCCN (Slide 30 – 31 · Bản 21/08/2025)',
        block: {
          type: 'list',
          title: 'Hai thuộc tính cơ bản của GCCN (Slide 30 – 31 · Bản 21/08/2025)',
          items: [
            '“Sản phẩm của bản thân nền đại công nghiệp là Giai cấp vô sản” (Slide 30).',
            'Xét về phương thức lao động, phương thức sản xuất: giai cấp công nhân mang thuộc tính cơ bản là giai cấp tạo ra của cải vật chất làm giàu cho xã hội (Slide 31).',
            'Xét trong quan hệ sản xuất tư bản chủ nghĩa: giai cấp công nhân là giai cấp không có tư liệu sản xuất, đi làm thuê cho nhà tư bản, bị nhà tư bản bóc lột giá trị thặng dư (Slide 31).',
          ],
          sourcePage: 8,
        },
      },
      {
        sectionId: 'ch2-2.1.3',
        insertAt: 1,
        markerId: 'Bổ sung địa vị & phẩm chất GCCN (Slide 37 & 42 · Bản 21/08/2025)',
        block: {
          type: 'list',
          title: 'Bổ sung địa vị & phẩm chất GCCN (Slide 37 & 42 · Bản 21/08/2025)',
          items: [
            'Giai cấp công nhân là lực lượng đại biểu cho tương lai, cho xu thế đi lên của tiến trình phát triển lịch sử (Slide 37).',
            'Nền sản xuất đại công nghiệp và phương thức sản xuất tiên tiến đã rèn luyện cho giai cấp công nhân những phẩm chất đặc biệt về: Tính tổ chức, Kỷ luật lao động, Tâm lý lao động công nghiệp (Slide 42).',
          ],
          sourcePage: 10,
          slideColor: 'blue',
        },
      },
    ],
    examHighlights: [
      {
        id: 'ch2-hl-01',
        color: 'red',
        text: 'Nội dung kinh tế: GCCN sản xuất ra của cải vật chất ngày càng nhiều đáp ứng nhu cầu ngày càng tăng của con người và xã hội, tạo tiền đề vật chất – kỹ thuật cho sự ra đời của xã hội mới.',
        sourcePage: 9,
        sectionId: 'ch2-2.1.2',
      },
      {
        id: 'ch2-hl-02',
        color: 'red',
        text: 'Nội dung chính trị – xã hội: Dưới sự lãnh đạo của ĐCS, GCCN tiến hành đấu tranh giành chính quyền, xây dựng nhà nước mới của nhân dân.',
        sourcePage: 9,
        sectionId: 'ch2-2.1.2',
      },
      {
        id: 'ch2-hl-03',
        color: 'red',
        text: 'Nội dung văn hóa, tư tưởng: Cải tạo xã hội cũ và xây dựng xã hội mới trên lĩnh vực văn hóa, tư tưởng cần tập trung xây dựng hệ giá trị mới: lao động; công bằng; dân chủ; bình đẳng và tự do.',
        sourcePage: 9,
        sectionId: 'ch2-2.1.2',
      },
      {
        id: 'ch2-hl-04',
        color: 'blue',
        text: 'Điều kiện khách quan: (1) Địa vị kinh tế của GCCN; (2) Địa vị chính trị – xã hội: GCCN có lợi ích cơ bản thống nhất với lợi ích của đại đa số quần chúng nhân dân lao động; GCCN là giai cấp có ý thức tổ chức kỷ luật cao.',
        sourcePage: 10,
        sectionId: 'ch2-2.1.3',
      },
      {
        id: 'ch2-hl-05',
        color: 'blue',
        text: 'Ba điều kiện chủ quan để GCCN thực hiện SMLS: (1) Sự phát triển của bản thân GCCN về số lượng và chất lượng; (2) ĐCS là nhân tố chủ quan quan trọng nhất để GCCN thực hiện thắng lợi SMLS; (3) Xây dựng được khối liên minh giai cấp giữa GCCN với GCND & các tầng lớp lao động khác.',
        sourcePage: 12,
        sectionId: 'ch2-2.1.3',
      },
      {
        id: 'ch2-hl-06',
        color: 'red',
        text: 'Xây dựng được khối liên minh giai cấp giữa GCCN với GCND và các tầng lớp lao động khác.',
        sourcePage: 12,
        sectionId: 'ch2-2.1.3',
      },
      {
        id: 'ch2-hl-07',
        color: 'blue',
        text: 'Điểm tương đối ổn định của GCCN hiện nay so với thế kỷ XIX: Vẫn là LLSX hàng đầu của XH hiện đại; Vẫn bị GCTS & CNTB bóc lột giá trị thặng dư; Xung đột lợi ích cơ bản giữa GCTS & GCCN (giữa tư bản và lao động) vẫn tồn tại.',
        sourcePage: 13,
        sectionId: 'ch2-2.2',
      },
      {
        id: 'ch2-hl-08',
        color: 'red',
        text: 'Câu hỏi trọng tâm: Trong xã hội hiện đại, nhà tư bản sử dụng nhà máy sản xuất tự động robot điều khiển vậy còn bóc lột không?',
        sourcePage: 13,
        sectionId: 'ch2-2.2',
      },
      {
        id: 'ch2-hl-09',
        color: 'blue',
        text: 'Những biến đổi và khác biệt của GCCN hiện đại: Xu hướng trí tuệ hóa GCCN (công nhân tri thức); Tham gia vào sở hữu (trung lưu hóa); Biểu hiện mới về xã hội hóa lao động; Ở một số nước XHCN, GCCN đã trở thành giai cấp lãnh đạo thông qua đội tiền phong là ĐCS.',
        sourcePage: 13,
        sectionId: 'ch2-2.2',
      },
      {
        id: 'ch2-hl-10',
        color: 'blue',
        text: 'Nội dung kinh tế trên thế giới hiện nay: Vẫn là lực lượng giữ vai trò sản xuất vật chất chủ yếu cho xã hội, quyết định sự tồn tại của xã hội.',
        sourcePage: 15,
        sectionId: 'ch2-2.2',
      },
      {
        id: 'ch2-hl-11',
        color: 'red',
        text: 'Ở các nước định hướng XHCN: GCCN lãnh đạo nhân dân xây dựng CNXH.',
        sourcePage: 15,
        sectionId: 'ch2-2.2',
      },
      {
        id: 'ch2-hl-12',
        color: 'red',
        text: 'Nội dung văn hóa – tư tưởng hiện nay: Đấu tranh để bảo vệ nền tảng tư tưởng của Đảng Cộng sản, giáo dục nhận thức và củng cố niềm tin khoa học đối với lý tưởng, mục tiêu của chủ nghĩa xã hội.',
        sourcePage: 16,
        sectionId: 'ch2-2.2',
      },
      {
        id: 'ch2-hl-13',
        color: 'red',
        text: 'GCCN Việt Nam phát huy vai trò và trách nhiệm của lực lượng đi đầu trong sự nghiệp đẩy mạnh công nghiệp hóa, hiện đại hóa đất nước; thực hiện khối liên minh công – nông – trí thức phát triển nông nghiệp – nông thôn – nông dân bền vững.',
        sourcePage: 16,
        sectionId: 'ch2-2.3.1-2',
      },
      {
        id: 'ch2-hl-14',
        color: 'red',
        text: 'Nội dung văn hóa tư tưởng GCCN Việt Nam: Xây dựng và phát triển nền văn hóa Việt Nam tiên tiến, đậm đà bản sắc dân tộc có nội dung cốt lõi là xây dựng con người mới XHCN, giáo dục đạo đức cách mạng, rèn luyện lối sống, tác phong công nghiệp, văn minh, hiện đại, xây dựng hệ giá trị văn hóa và con người Việt Nam, hoàn thiện nhân cách.',
        sourcePage: 17,
        sectionId: 'ch2-2.3.1-2',
      },
    ],
    blockRules: [
      { sectionId: 'ch2-2.1.2', type: 'table', slideColor: 'red' },
      { sectionId: 'ch2-2.1.2', textMatch: 'hệ giá trị mới', slideColor: 'red' },
      { sectionId: 'ch2-2.1.3', titleMatch: 'Điều kiện khách quan', slideColor: 'blue' },
      { sectionId: 'ch2-2.1.3', titleMatch: 'Điều kiện chủ quan', slideColor: 'blue', highlights: [{ text: 'liên minh', color: 'red' }] },
      { sectionId: 'ch2-2.2', titleMatch: 'tương đối ổn định', slideColor: 'blue' },
      { sectionId: 'ch2-2.2', textMatch: 'robot', slideColor: 'red' },
      { sectionId: 'ch2-2.2', titleMatch: 'biến đổi', slideColor: 'blue' },
      { sectionId: 'ch2-2.2', titleMatch: 'so sánh', slideColor: 'blue' },
      { sectionId: 'ch2-2.2', titleMatch: 'trên thế giới hiện nay', slideColor: 'red', itemColors: { 0: 'blue', 1: 'red', 2: 'red' } },
      { sectionId: 'ch2-2.3.1-2', titleMatch: 'Nội dung', slideColor: 'red' },
      { sectionId: 'ch2-2.3.1-2', textMatch: 'con người mới xã hội chủ nghĩa', slideColor: 'red' },
    ],
  },

  3: {
    pdfStartPage: 18,
    pdfEndPage: 27,
    examHighlights: [
      {
        id: 'ch3-hl-01',
        color: 'blue',
        text: 'Phân kỳ hình thái KT–XH CSCN: Giai đoạn thấp (TKQĐ lên CNCS theo Mác – Ăngghen; hoặc TKQĐ lên CNXH → CNXH theo V.I. Lênin) và Giai đoạn cao (CNCS).',
        sourcePage: 20,
        sectionId: 'ch3-3.1.1-2',
      },
      {
        id: 'ch3-hl-02',
        color: 'red',
        text: 'Đặc trưng 1: Chủ nghĩa xã hội giải phóng giai cấp, giải phóng dân tộc, giải phóng xã hội, giải phóng con người, tạo điều kiện để con người phát triển toàn diện.',
        sourcePage: 21,
        sectionId: 'ch3-3.1.3',
      },
      {
        id: 'ch3-hl-03',
        color: 'red',
        text: 'Đặc trưng 2 (phương diện kinh tế): Chủ nghĩa xã hội có nền kinh tế phát triển cao dựa trên lực lượng sản xuất hiện đại và chế độ công hữu về tư liệu sản xuất chủ yếu.',
        sourcePage: 21,
        sectionId: 'ch3-3.1.3',
      },
      {
        id: 'ch3-hl-04',
        color: 'red',
        text: 'Đặc trưng 3: Chủ nghĩa xã hội là xã hội do nhân dân lao động làm chủ.',
        sourcePage: 21,
        sectionId: 'ch3-3.1.3',
      },
      {
        id: 'ch3-hl-05',
        color: 'red',
        text: 'Đặc trưng 5: Chủ nghĩa xã hội có nền văn hóa phát triển cao, kế thừa và phát huy những giá trị của văn hóa dân tộc và tinh hoa văn hóa nhân loại.',
        sourcePage: 22,
        sectionId: 'ch3-3.1.3',
      },
      {
        id: 'ch3-hl-06',
        color: 'red',
        text: 'Đặc trưng 6: Chủ nghĩa xã hội bảo đảm bình đẳng, đoàn kết giữa các dân tộc và có quan hệ hữu nghị, hợp tác với nhân dân các nước trên thế giới.',
        sourcePage: 22,
        sectionId: 'ch3-3.1.3',
      },
      {
        id: 'ch3-hl-07',
        color: 'blue',
        text: 'Hai kiểu quá độ: Quá độ trực tiếp (từ CNTB lên CNCS ở những nước tư bản phát triển) và Quá độ gián tiếp (từ những nước tiền tư bản hoặc chưa qua CNTB phát triển).',
        sourcePage: 22,
        sectionId: 'ch3-3.2.1',
      },
      {
        id: 'ch3-hl-08',
        color: 'blue',
        text: 'Đặc trưng bối cảnh Việt Nam quá độ bỏ qua TBCN: Xuất phát từ xã hội thuộc địa, nửa phong kiến, LLSX rất thấp; Cuộc CM khoa học và công nghệ hiện đại diễn ra mạnh mẽ; Các nước có chế độ XH và trình độ khác nhau cùng tồn tại, vừa hợp tác vừa đấu tranh, cạnh tranh gay gắt vì lợi ích quốc gia, dân tộc.',
        sourcePage: 24,
        sectionId: 'ch3-3.3.1',
      },
      {
        id: 'ch3-hl-09',
        color: 'blue',
        text: '8 đặc trưng của CNXH ở Việt Nam (Cương lĩnh 2011): (1) Dân giàu, Nước mạnh, Dân chủ, Công bằng, Văn minh; (2) Do nhân dân làm chủ; (3) Nền KT phát triển cao dựa trên LLSX hiện đại & QHSX tiến bộ, phù hợp; (4) Nền văn hóa tiên tiến, đậm đà bản sắc dân tộc; (5) Con người có cuộc sống ấm no, tự do, HP, PT toàn diện; (6) Các DT bình đẳng, đoàn kết, tôn trọng giúp nhau cùng phát triển; (7) Có NNPQ XHCN của ND, do ND, vì ND do ĐCS lãnh đạo; (8) Có quan hệ hữu nghị, hợp tác với các nước trên thế giới.',
        sourcePage: 26,
        sectionId: 'ch3-3.3.2',
      },
    ],
    blockRules: [
      { sectionId: 'ch3-3.1.1-2', titleMatch: 'Phân kỳ', slideColor: 'blue' },
      { sectionId: 'ch3-3.1.3', type: 'list', slideColor: 'red', itemColors: { 0: 'red', 1: 'red', 2: 'red', 4: 'red', 5: 'red' } },
      { sectionId: 'ch3-3.1.3', textMatch: 'giải phóng giai cấp', slideColor: 'red' },
      { sectionId: 'ch3-3.2.1', titleMatch: 'trực tiếp', slideColor: 'blue' },
      { sectionId: 'ch3-3.2.1', type: 'table', slideColor: 'blue' },
      { sectionId: 'ch3-3.3.1', titleMatch: 'bối cảnh', slideColor: 'blue' },
      { sectionId: 'ch3-3.3.1', textMatch: 'thuộc địa, nửa phong kiến', slideColor: 'blue' },
      { sectionId: 'ch3-3.3.2', titleMatch: '8 đặc trưng', slideColor: 'blue' },
      { sectionId: 'ch3-3.3.2', titleMatch: 'Tám đặc trưng', slideColor: 'blue' },
    ],
  },

  4: {
    pdfStartPage: 27,
    pdfEndPage: 42,
    examHighlights: [
      {
        id: 'ch4-hl-01',
        color: 'green',
        text: 'Thuật ngữ dân chủ ra đời khoảng thế kỷ VII – VI TCN ở Hy Lạp cổ đại (“demoskratos”: “demos” là nhân dân, “kratos” là cai trị) → nhân dân cai trị / quyền lực của nhân dân, thuộc về nhân dân.',
        sourcePage: 28,
        sectionId: 'ch4-4.1.1',
      },
      {
        id: 'ch4-hl-02',
        color: 'red',
        text: 'Quan niệm Hồ Chí Minh: Dân chủ: dân LÀ chủ, dân LÀM chủ (nhấn mạnh vai trò vị thế chủ nhân và năng lực làm chủ của nhân dân).',
        sourcePage: 30,
        sectionId: 'ch4-4.1.1',
      },
      {
        id: 'ch4-hl-03',
        color: 'green',
        text: 'Ba nội dung cơ bản về dân chủ theo chủ nghĩa Mác – Lênin: (1) Về phương diện quyền lực: quyền lực thuộc về nhân dân; (2) Về chế độ XH và chính trị: hình thức/hình thái nhà nước, chính thể dân chủ; (3) Về tổ chức và quản lý XH: nguyên tắc dân chủ.',
        sourcePage: 31,
        sectionId: 'ch4-4.1.1',
      },
      {
        id: 'ch4-hl-04',
        color: 'green',
        text: 'Trong chế độ cộng sản nguyên thủy xuất hiện hình thức manh nha của dân chủ mà Ph. Ăngghen gọi là “dân chủ nguyên thủy” hay “dân chủ quân sự”.',
        sourcePage: 32,
        sectionId: 'ch4-4.1.1',
      },
      {
        id: 'ch4-hl-05',
        color: 'green',
        text: 'Khi trình độ LLSX phát triển dẫn tới chế độ tư hữu và giai cấp làm “dân chủ nguyên thủy” tan rã, nền dân chủ chủ nô ra đời (tổ chức thành nhà nước với đặc trưng là dân tham gia bầu ra Nhà nước).',
        sourcePage: 34,
        sectionId: 'ch4-4.1.1',
      },
      {
        id: 'ch4-hl-06',
        color: 'red',
        text: 'V.I. Lênin: Con đường biện chứng của quá trình phát triển dân chủ là “Từ chuyên chế đến dân chủ tư sản, từ dân chủ tư sản đến dân chủ vô sản; từ dân chủ vô sản đến không còn dân chủ nữa” (3 nền DC trong lịch sử: chủ nô, tư sản, XHCN).',
        sourcePage: 35,
        sectionId: 'ch4-4.1.1',
      },
      {
        id: 'ch4-hl-07',
        color: 'blue',
        text: 'Dân chủ XHCN: Nền dân chủ cao hơn về chất so với nền dân chủ tư sản, ở đó mọi quyền lực thuộc về nhân dân, dân là chủ và dân làm chủ; dân chủ và pháp luật thống nhất biện chứng; thực hiện bằng NNPQ XHCN đặt dưới sự lãnh đạo của ĐCS.',
        sourcePage: 36,
        sectionId: 'ch4-4.1.2',
      },
      {
        id: 'ch4-hl-08',
        color: 'green',
        text: 'Bản chất chính trị của nền dân chủ XHCN: Dưới sự lãnh đạo duy nhất của một đảng của giai cấp công nhân (đảng Mác – Lênin).',
        sourcePage: 36,
        sectionId: 'ch4-4.1.2',
      },
      {
        id: 'ch4-hl-09',
        color: 'green',
        text: 'Bản chất kinh tế của nền dân chủ XHCN: Chế độ công hữu về tư liệu sản xuất chủ yếu và thực hiện chế độ phân phối lợi ích theo kết quả lao động là chủ yếu.',
        sourcePage: 37,
        sectionId: 'ch4-4.1.2',
      },
      {
        id: 'ch4-hl-10',
        color: 'green',
        text: 'Bản chất TT – VHXH của nền dân chủ XHCN: Lấy hệ tư tưởng Mác – Lênin làm chủ đạo đối với mọi hình thái ý thức xã hội khác; kế thừa tinh hoa văn hóa dân tộc và tiếp thu giá trị tư tưởng – văn hóa, văn minh tiến bộ xã hội.',
        sourcePage: 37,
        sectionId: 'ch4-4.1.2',
      },
      {
        id: 'ch4-hl-11',
        color: 'green',
        text: 'Bản chất kinh tế và TT – VHXH của Nhà nước XHCN: Chịu sự quy định của chế độ sở hữu xã hội về TLSX chủ yếu; nền tảng tinh thần là lý luận Mác – Lênin, giá trị văn hóa tiên tiến nhân loại và bản sắc riêng dân tộc.',
        sourcePage: 38,
        sectionId: 'ch4-4.2.1',
      },
      {
        id: 'ch4-hl-12',
        color: 'red',
        text: 'Chức năng của Nhà nước XHCN theo 3 tiêu chí: Phạm vi (đối nội, đối ngoại); Lĩnh vực (kinh tế, chính trị, văn hóa – xã hội); Tính chất quyền lực (chức năng giai cấp – trấn áp; chức năng xã hội – tổ chức và xây dựng).',
        sourcePage: 39,
        sectionId: 'ch4-4.2.1',
      },
      {
        id: 'ch4-hl-13',
        color: 'green',
        text: 'Cải tạo xã hội cũ, xây dựng thành công xã hội mới là nội dung chủ yếu và mục đích cuối cùng của nhà nước xã hội chủ nghĩa.',
        sourcePage: 39,
        sectionId: 'ch4-4.2.1',
      },
      {
        id: 'ch4-hl-14',
        color: 'green',
        text: 'Mối quan hệ DC XHCN và NN XHCN: (1) Dân chủ XHCN là cơ sở, nền tảng cho việc xây dựng và hoạt động của Nhà nước XHCN; (2) Nhà nước XHCN trở thành công cụ quan trọng cho việc thực thi quyền làm chủ của người dân.',
        sourcePage: 39,
        sectionId: 'ch4-4.2.2',
      },
      {
        id: 'ch4-hl-15',
        color: 'red',
        text: 'Bản chất nền dân chủ XHCN ở Việt Nam (5 điểm xanh dương nhấn đỏ từ khóa): MỤC TIÊU (dân giàu, nước mạnh, dân chủ, công bằng, văn minh); BẢN CHẤT; ĐỘNG LỰC; gắn với pháp luật (KỶ LUẬT, KỶ CƯƠNG); thực hiện TRONG ĐỜI SỐNG THỰC TIỄN ở tất cả các cấp, mọi lĩnh vực.',
        sourcePage: 40,
        sectionId: 'ch4-4.3.1',
      },
      {
        id: 'ch4-hl-16',
        color: 'blue',
        text: 'Đặc điểm NNPQ XHCN VN: Nhà nước của dân, do dân, vì dân; Tổ chức hoạt động trên cơ sở Hiến pháp và pháp luật tối thượng; Quyền lực nhà nước là thống nhất, có sự phân công rõ ràng, phối hợp nhịp nhàng và kiểm soát giữa lập pháp, hành pháp và tư pháp.',
        sourcePage: 41,
        sectionId: 'ch4-4.3.2',
      },
    ],
    blockRules: [
      { sectionId: 'ch4-4.1.1', textMatch: 'demoskratos', slideColor: 'green' },
      { sectionId: 'ch4-4.1.1', textMatch: 'dân là chủ', slideColor: 'red' },
      { sectionId: 'ch4-4.1.1', titleMatch: 'ba phương diện', slideColor: 'green' },
      { sectionId: 'ch4-4.1.1', titleMatch: '3 phương diện', slideColor: 'green' },
      { sectionId: 'ch4-4.1.1', textMatch: 'dân chủ quân sự', slideColor: 'green' },
      { sectionId: 'ch4-4.1.1', textMatch: 'Từ chuyên chế đến dân chủ tư sản', slideColor: 'red' },
      { sectionId: 'ch4-4.1.2', textMatch: 'cao hơn về chất so với nền dân chủ tư sản', slideColor: 'blue' },
      { sectionId: 'ch4-4.1.2', type: 'table', titleMatch: 'Bản chất', slideColor: 'green' },
      { sectionId: 'ch4-4.1.2', textMatch: 'lãnh đạo duy nhất của một đảng', slideColor: 'green' },
      { sectionId: 'ch4-4.2.1', textMatch: 'sở hữu xã hội về tư liệu sản xuất chủ yếu', slideColor: 'green' },
      { sectionId: 'ch4-4.2.1', titleMatch: 'Chức năng', slideColor: 'red' },
      { sectionId: 'ch4-4.2.1', textMatch: 'mục đích cuối cùng của nhà nước xã hội chủ nghĩa', slideColor: 'green' },
      { sectionId: 'ch4-4.2.2', textMatch: 'cơ sở, nền tảng', slideColor: 'green' },
      { sectionId: 'ch4-4.2.2', textMatch: 'công cụ quan trọng', slideColor: 'green' },
      { sectionId: 'ch4-4.2.2', type: 'table', slideColor: 'green' },
      {
        sectionId: 'ch4-4.3.1',
        titleMatch: 'Bản chất',
        type: 'list',
        slideColor: 'blue',
        highlights: [
          { text: 'mục tiêu', color: 'red' },
          { text: 'bản chất', color: 'red' },
          { text: 'động lực', color: 'red' },
          { text: 'kỷ luật, kỷ cương', color: 'red' },
          { text: 'trong đời sống thực tiễn', color: 'red' },
        ],
      },
      {
        sectionId: 'ch4-4.3.2',
        titleMatch: 'đặc điểm',
        type: 'list',
        itemColors: { 0: 'blue', 1: 'blue', 2: 'blue' },
      },
    ],
  },

  5: {
    pdfStartPage: 41,
    pdfEndPage: 51,
    examHighlights: [
      {
        id: 'ch5-hl-01',
        color: 'green',
        text: 'Quan niệm Cơ cấu xã hội – giai cấp: Là hệ thống các giai cấp, tầng lớp xã hội tồn tại khách quan và mối quan hệ giữa chúng về sở hữu, về quản lý, về địa vị chính trị – xã hội... trong một hệ thống sản xuất nhất định.',
        sourcePage: 43,
        sectionId: 'ch5-5.1.1',
      },
      {
        id: 'ch5-hl-02',
        color: 'green',
        text: 'Sự biến đổi của cơ cấu xã hội – giai cấp tất yếu sẽ ảnh hưởng đến sự biến đổi của các cơ cấu xã hội khác và tác động đến sự biến đổi của toàn bộ cơ cấu xã hội.',
        sourcePage: 44,
        sectionId: 'ch5-5.1.1',
      },
      {
        id: 'ch5-hl-03',
        color: 'green',
        text: 'Ba quy luật biến đổi của CCXH–GC trong TKQĐ lên CNXH: (1) Gắn liền và bị quy định bởi cơ cấu kinh tế của TKQĐ; (2) Biến đổi phức tạp, đa dạng, làm xuất hiện các tầng lớp xã hội mới; (3) Biến đổi trong mối quan hệ vừa đấu tranh, vừa liên minh, từng bước xóa bỏ bất bình đẳng xã hội dẫn đến sự xích lại gần nhau.',
        sourcePage: 44,
        sectionId: 'ch5-5.1.2',
      },
      {
        id: 'ch5-hl-04',
        color: 'green',
        text: 'Tính tất yếu liên minh xét từ góc độ kinh tế: Xuất phát từ yêu cầu khách quan đẩy mạnh CNH, HĐH và chuyển dịch cơ cấu kinh tế từ sản xuất nhỏ nông nghiệp sang sản xuất hàng hóa lớn, phát triển công nghiệp, dịch vụ và KH–CN, xây dựng nền tảng vật chất – kỹ thuật cần thiết cho CNXH.',
        sourcePage: 45,
        sectionId: 'ch5-5.2',
      },
      {
        id: 'ch5-hl-05',
        color: 'blue',
        text: 'Cơ cấu XH–GC ở Việt Nam: Sự biến đổi vừa đảm bảo tính quy luật, vừa mang tính đặc thù của xã hội Việt Nam; trong sự biến đổi đó, vị trí và vai trò của các giai cấp, tầng lớp ngày càng được khẳng định.',
        sourcePage: 45,
        sectionId: 'ch5-5.3.1',
      },
      {
        id: 'ch5-hl-06',
        color: 'green',
        text: 'Đội ngũ trí thức là lực lượng lao động sáng tạo đặc biệt quan trọng trong tiến trình đẩy mạnh CNH, HĐH đất nước và hội nhập quốc tế, xây dựng kinh tế tri thức, phát triển nền văn hóa Việt Nam tiên tiến, đậm đà bản sắc dân tộc; là lực lượng trong khối liên minh.',
        sourcePage: 47,
        sectionId: 'ch5-5.3.1',
      },
      {
        id: 'ch5-hl-07',
        color: 'green',
        text: 'Nội dung kinh tế của liên minh: Đây là nội dung cơ bản quyết định nhất, là cơ sở vật chất – kỹ thuật của liên minh trong thời kỳ quá độ lên chủ nghĩa xã hội.',
        sourcePage: 47,
        sectionId: 'ch5-5.3.2-3',
      },
      {
        id: 'ch5-hl-08',
        color: 'red',
        text: 'Thực hiện liên minh trên lĩnh vực kinh tế cần phải: (1) Xác định đúng tiềm lực và nhu cầu kinh tế từng giai cấp trong khối công – nông – trí thức, thực hiện có hiệu quả liên kết “4 nhà”; (2) Xác định cơ cấu kinh tế hợp lý; (3) Tổ chức các hình thức giao lưu, hợp tác phát triển kinh tế.',
        sourcePage: 48,
        sectionId: 'ch5-5.3.2-3',
      },
      {
        id: 'ch5-hl-09',
        color: 'green',
        text: 'Nội dung văn hóa – xã hội của liên minh: Tổ chức liên minh để các lực lượng dưới sự lãnh đạo của Đảng cùng nhau xây dựng nền văn hóa Việt Nam tiên tiến, đậm đà bản sắc dân tộc, đồng thời tiếp thu những tinh hoa, giá trị văn hóa của nhân loại và thời đại.',
        sourcePage: 49,
        sectionId: 'ch5-5.3.2-3',
      },
    ],
    blockRules: [
      { sectionId: 'ch5-5.1.1', textMatch: 'hệ thống các giai cấp, tầng lớp xã hội tồn tại khách quan', slideColor: 'green' },
      { sectionId: 'ch5-5.1.1', textMatch: 'tác động đến sự biến đổi của toàn bộ cơ cấu xã hội', slideColor: 'green' },
      { sectionId: 'ch5-5.1.2', titleMatch: 'quy luật', slideColor: 'green' },
      { sectionId: 'ch5-5.1.2', textMatch: 'xích lại gần nhau', slideColor: 'green' },
      { sectionId: 'ch5-5.2', textMatch: 'nền sản xuất nhỏ nông nghiệp', slideColor: 'green' },
      { sectionId: 'ch5-5.3.1', textMatch: 'tính đặc thù của xã hội Việt Nam', slideColor: 'blue' },
      {
        sectionId: 'ch5-5.3.1',
        type: 'table',
        slideColor: 'green',
        highlights: [
          { text: 'Giai cấp công nhân', color: 'red' },
          { text: 'Giai cấp nông dân', color: 'red' },
          { text: 'Đội ngũ doanh nhân', color: 'red' },
        ],
      },
      { sectionId: 'ch5-5.3.2-3', textMatch: 'nội dung cơ bản quyết định nhất', slideColor: 'green' },
      { sectionId: 'ch5-5.3.2-3', textMatch: 'liên kết', slideColor: 'red' },
      { sectionId: 'ch5-5.3.2-3', textMatch: 'cơ cấu kinh tế hợp lý', slideColor: 'red' },
      { sectionId: 'ch5-5.3.2-3', textMatch: 'nền văn hóa Việt Nam tiên tiến', slideColor: 'green' },
    ],
  },

  6: {
    pdfStartPage: 50,
    pdfEndPage: 64,
    examHighlights: [
      {
        id: 'ch6-hl-01',
        color: 'green',
        text: 'Sự biến đổi của phương thức sản xuất chính là nguyên nhân quyết định sự biến đổi của cộng đồng dân tộc (Thị tộc → Bộ lạc → Bộ tộc → Dân tộc). Phương Tây: PTSX TBCN thay thế PK; Phương Đông: trên cơ sở nền văn hóa, tâm lý dân tộc chín muồi và cộng đồng kinh tế còn kém phát triển, phân tán.',
        sourcePage: 51,
        sectionId: 'ch6-6.1.1',
      },
      {
        id: 'ch6-hl-02',
        color: 'green',
        text: 'Dân tộc theo nghĩa rộng (nation): Cộng đồng người ổn định làm thành nhân dân một nước, có lãnh thổ riêng, nền kinh tế thống nhất, ngôn ngữ chung và ý thức về sự thống nhất... Đặc trưng quan trọng nhất: có chung một phương thức sinh hoạt kinh tế.',
        sourcePage: 51,
        sectionId: 'ch6-6.1.1',
      },
      {
        id: 'ch6-hl-03',
        color: 'green',
        text: 'Dân tộc theo nghĩa hẹp (ethnie, VD: Việt Nam gồm 54 dân tộc) và 3 đặc trưng: Cộng đồng ngôn ngữ (tiêu chí cơ bản để phân biệt các tộc người); Cộng đồng văn hóa (vật thể & phi vật thể); Ý thức tự giác tộc người (tiêu chí quan trọng nhất để phân định và quyết định sự tồn tại, phát triển của tộc người).',
        sourcePage: 53,
        sectionId: 'ch6-6.1.1',
      },
      {
        id: 'ch6-hl-04',
        color: 'green',
        text: 'Hai xu hướng khách quan của quan hệ dân tộc: (1) Cộng đồng dân cư muốn tách ra để hình thành cộng đồng dân tộc độc lập; (2) Các dân tộc trong từng quốc gia, thậm chí ở nhiều quốc gia muốn liên hiệp lại với nhau.',
        sourcePage: 53,
        sectionId: 'ch6-6.1.2',
      },
      {
        id: 'ch6-hl-05',
        color: 'green',
        text: 'Cương lĩnh dân tộc của chủ nghĩa Mác – Lênin (3 nội dung): (1) Các dân tộc hoàn toàn bình đẳng (quyền thiêng liêng); (2) Các dân tộc được quyền tự quyết; (3) Liên hiệp công nhân tất cả các dân tộc (thống nhất giải phóng dân tộc & giai cấp, gắn bó chủ nghĩa yêu nước & quốc tế chân chính).',
        sourcePage: 54,
        sectionId: 'ch6-6.1.2',
      },
      {
        id: 'ch6-hl-06',
        color: 'green',
        text: 'Đặc trưng đoàn kết lâu đời của dân tộc Việt Nam hình thành do yêu cầu cải biến tự nhiên và chống ngoại xâm, tạo độ kết dính cao; Chính sách dân tộc về chính trị: thực hiện bình đẳng, đoàn kết, tôn trọng, giúp nhau cùng phát triển.',
        sourcePage: 55,
        sectionId: 'ch6-6.1.3',
      },
      {
        id: 'ch6-hl-07',
        color: 'red',
        text: 'Định nghĩa của Ph. Ăngghen (nhấn đỏ): Tôn giáo chẳng qua chỉ là “sự phản ánh hư ảo vào trong đầu óc con người” của những lực lượng bên ngoài chi phối cuộc sống của họ, trong đó “lực lượng ở trần thế đã mang những hình thức của lực lượng siêu trần thế”.',
        sourcePage: 57,
        sectionId: 'ch6-6.2.1.1',
      },
      {
        id: 'ch6-hl-08',
        color: 'green',
        text: 'Bản chất tôn giáo: Hình thái ý thức xã hội phản ánh hư ảo hiện thực khách quan, chứa đựng yếu tố tiêu cực, lạc hậu nhất định; là một hiện tượng xã hội – văn hóa do con người sáng tạo ra; có hệ thống giáo thuyết (giáo lý, giáo luật, lễ nghi).',
        sourcePage: 57,
        sectionId: 'ch6-6.2.1.1',
      },
      {
        id: 'ch6-hl-09',
        color: 'green',
        text: 'Nguồn gốc tôn giáo: Nguồn gốc tự nhiên, kinh tế – xã hội (bất lực trước thiên nhiên hùng vĩ và trước áp bức bóc lột giai cấp) & Nguồn gốc tâm lý (sợ hãi, ốm đau, may rủi, tâm lý muốn bình yên khi làm việc lớn).',
        sourcePage: 59,
        sectionId: 'ch6-6.2.1.1',
      },
      {
        id: 'ch6-hl-10',
        color: 'green',
        text: 'Ba tính chất của tôn giáo: Tính lịch sử (hình thành, tồn tại, biến đổi thích nghi); Tính quần chúng (phổ biến ở tất cả các dân tộc, quốc gia, châu lục); Tính chính trị (khi giai cấp bóc lột sử dụng tôn giáo phục vụ lợi ích giai cấp mình → tiêu cực, phản tiến bộ).',
        sourcePage: 60,
        sectionId: 'ch6-6.2.1.1',
      },
      {
        id: 'ch6-hl-11',
        color: 'green',
        text: 'Bốn nguyên tắc giải quyết vấn đề tôn giáo trong TKQĐ: (1) Tôn trọng, bảo đảm quyền tự do tín ngưỡng và không tín ngưỡng; (2) Khắc phục dần ảnh hưởng tiêu cực; (3) Phân biệt hai mặt chính trị & tư tưởng, tín ngưỡng tôn giáo & lợi dụng tín ngưỡng tôn giáo; (4) Quan điểm lịch sử cụ thể.',
        sourcePage: 62,
        sectionId: 'ch6-6.2.1.2',
      },
      {
        id: 'ch6-hl-12',
        color: 'green',
        text: 'Năm đặc điểm tôn giáo ở Việt Nam: Quốc gia nhiều tôn giáo; Đa dạng, đan xen, chung sống hòa bình không xung đột chiến tranh tôn giáo; Tín đồ phần lớn là nhân dân lao động yêu nước; Chức sắc có vai trò quan trọng, uy tín với tín đồ; Đều có quan hệ với tổ chức, cá nhân tôn giáo nước ngoài.',
        sourcePage: 64,
        sectionId: 'ch6-6.2.2',
      },
      {
        id: 'ch6-hl-13',
        color: 'green',
        text: 'Thờ cúng tổ tiên ở cấp độ gia đình là hoạt động phổ biến, truyền thống, nét đẹp văn hóa và sợi dây kết dính các thành viên trong dòng họ, dòng tộc ở mọi miền đất nước.',
        sourcePage: 64,
        sectionId: 'ch6-6.3',
      },
    ],
    blockRules: [
      { sectionId: 'ch6-6.1.1', textMatch: 'nguyên nhân quyết định sự biến đổi của cộng đồng dân tộc', slideColor: 'green' },
      { sectionId: 'ch6-6.1.1', textMatch: 'phương thức sinh hoạt kinh tế', slideColor: 'green' },
      { sectionId: 'ch6-6.1.1', textMatch: 'ý thức tự giác tộc người', slideColor: 'green' },
      { sectionId: 'ch6-6.1.1', type: 'table', slideColor: 'green' },
      { sectionId: 'ch6-6.1.2', textMatch: 'Hai xu hướng', slideColor: 'green' },
      { sectionId: 'ch6-6.1.2', textMatch: 'hoàn toàn bình đẳng', slideColor: 'green' },
      { sectionId: 'ch6-6.1.2', titleMatch: 'Cương lĩnh dân tộc', slideColor: 'green' },
      { sectionId: 'ch6-6.1.3', textMatch: 'cải biến tự nhiên', slideColor: 'green' },
      { sectionId: 'ch6-6.1.3', textMatch: 'bình đẳng, đoàn kết, tôn trọng, giúp nhau', slideColor: 'green' },
      {
        sectionId: 'ch6-6.2.1.1',
        type: 'quote',
        textMatch: 'phản ánh hư ảo',
        slideColor: 'green',
        highlights: [
          { text: 'sự phản ánh hư ảo vào trong đầu óc con người', color: 'red' },
          { text: 'lực lượng ở trần thế đã mang những hình thức của lực lượng siêu trần thế', color: 'red' },
        ],
      },
      { sectionId: 'ch6-6.2.1.1', textMatch: 'hình thái ý thức xã hội phản ánh hư ảo', slideColor: 'green' },
      { sectionId: 'ch6-6.2.1.1', textMatch: 'hiện tượng xã hội', slideColor: 'green' },
      { sectionId: 'ch6-6.2.1.1', titleMatch: 'Nguồn gốc', slideColor: 'green' },
      { sectionId: 'ch6-6.2.1.1', titleMatch: 'Tính chất', slideColor: 'green' },
      { sectionId: 'ch6-6.2.1.2', titleMatch: 'nguyên tắc', slideColor: 'green' },
      { sectionId: 'ch6-6.2.1.2', type: 'table', slideColor: 'green' },
      { sectionId: 'ch6-6.2.2', titleMatch: 'đặc điểm', slideColor: 'green' },
      { sectionId: 'ch6-6.3', textMatch: 'thờ cúng tổ tiên', slideColor: 'green' },
    ],
  },

  7: {
    pdfStartPage: 64,
    pdfEndPage: 68,
    examHighlights: [
      {
        id: 'ch7-hl-01',
        color: 'green',
        text: 'Gia đình là một hình thức cộng đồng xã hội đặc biệt, được hình thành, duy trì và củng cố chủ yếu dựa trên cơ sở hôn nhân, quan hệ huyết thống và quan hệ nuôi dưỡng, cùng với những quy định về quyền và nghĩa vụ của các thành viên trong gia đình.',
        sourcePage: 65,
        sectionId: 'ch7-7.1.1',
      },
      {
        id: 'ch7-hl-02',
        color: 'green',
        text: 'Cơ sở hình thành gia đình là hai mối quan hệ cơ bản: quan hệ hôn nhân (vợ và chồng) và quan hệ huyết thống (cha mẹ và con cái...). Gia đình hạt nhân là gia đình đơn.',
        sourcePage: 65,
        sectionId: 'ch7-7.1.1',
      },
      {
        id: 'ch7-hl-03',
        color: 'green',
        text: 'Ba vị trí của gia đình trong xã hội: Gia đình là tế bào của xã hội; Xã hội là môi trường tồn tại và phát triển của gia đình; Gia đình là cầu nối giữa cá nhân với xã hội.',
        sourcePage: 65,
        sectionId: 'ch7-7.1.2-3',
      },
      {
        id: 'ch7-hl-04',
        color: 'green',
        text: 'Chức năng tái sản xuất ra con người: Đây là chức năng đặc thù của gia đình, không một cộng đồng nào có thể thay thế.',
        sourcePage: 66,
        sectionId: 'ch7-7.1.2-3',
      },
      {
        id: 'ch7-hl-05',
        color: 'red',
        text: 'Chế độ hôn nhân tiến bộ: Hôn nhân được đảm bảo về pháp lý (chữ đỏ trên Slide 266) và cơ sở Kinh tế – xã hội (chữ đỏ trên Slide 262).',
        sourcePage: 67,
        sectionId: 'ch7-7.2',
      },
      {
        id: 'ch7-hl-06',
        color: 'green',
        text: 'Hôn nhân xuất phát từ tình yêu tất yếu dẫn đến hôn nhân tự nguyện, còn bao hàm cả quyền tự do ly hôn khi tình yêu giữa nam và nữ không còn nữa.',
        sourcePage: 67,
        sectionId: 'ch7-7.2',
      },
      {
        id: 'ch7-hl-07',
        color: 'green',
        text: 'Gia đình Việt Nam ngày nay có thể được coi là “gia đình quá độ” trong bước chuyển biến từ xã hội nông nghiệp cổ truyền sang xã hội công nghiệp hiện đại. Gia đình đơn hay còn gọi là gia đình hạt nhân đang trở nên rất phổ biến ở các đô thị và cả ở nông thôn — thay thế cho kiểu gia đình truyền thống từng giữ vai trò chủ đạo trước đây.',
        sourcePage: 67,
        sectionId: 'ch7-7.3.1',
      },
      {
        id: 'ch7-hl-08',
        color: 'blue',
        text: 'Bốn phương hướng cơ bản xây dựng và phát triển gia đình Việt Nam: (1) Tăng cường sự lãnh đạo của Đảng, nâng cao nhận thức xã hội; (2) Kế thừa giá trị gia đình truyền thống đồng thời tiếp thu tiến bộ nhân loại; (3) Tiếp tục phát triển và nâng cao chất lượng phong trào xây dựng gia đình văn hóa; (4) Xã hội hóa việc xây dựng và phát triển gia đình Việt Nam.',
        sourcePage: 68,
        sectionId: 'ch7-7.3.2',
      },
    ],
    blockRules: [
      { sectionId: 'ch7-7.1.1', type: 'quote', slideColor: 'green' },
      { sectionId: 'ch7-7.1.1', type: 'callout', slideColor: 'green' },
      { sectionId: 'ch7-7.1.1', type: 'table', slideColor: 'blue' },
      { sectionId: 'ch7-7.1.2-3', titleMatch: 'Ba vị trí', slideColor: 'green' },
      { sectionId: 'ch7-7.1.2-3', type: 'callout', textMatch: 'tái sản xuất ra con người', slideColor: 'green' },
      { sectionId: 'ch7-7.2', titleMatch: 'Chế độ hôn nhân tiến bộ', itemColors: { 0: 'green', 1: 'green', 2: 'red' } },
      { sectionId: 'ch7-7.2', type: 'callout', textMatch: 'tự do ly hôn', slideColor: 'green' },
      { sectionId: 'ch7-7.3.1', type: 'quote', slideColor: 'green' },
      { sectionId: 'ch7-7.3.2', titleMatch: 'Bốn phương hướng', slideColor: 'blue' },
    ],
  },
};

let totalBlocksTagged = 0;
let totalHighlights = 0;

for (let chId = 1; chId <= 7; chId++) {
  const filePath = path.join(chaptersDir, `chapter${chId}.json`);
  const ch = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const cfg = CHAPTER_HIGHLIGHTS[chId];

  // Expand pdfEndPage safely to match 68-page updated deck while keeping backward range valid
  ch.pdfStartPage = Math.min(ch.pdfStartPage, cfg.pdfStartPage);
  ch.pdfEndPage = Math.max(ch.pdfEndPage, cfg.pdfEndPage);

  // 1. Insert any newly added exam blocks from 21-08-2025 PDF (idempotent check by title)
  if (Array.isArray(cfg.newBlocks)) {
    for (const nb of cfg.newBlocks) {
      const sec = ch.sections.find((s) => s.id === nb.sectionId);
      if (!sec) continue;
      const already = sec.blocks.some((b) => b.title === nb.markerId);
      if (!already) {
        sec.blocks.splice(Math.min(nb.insertAt, sec.blocks.length), 0, nb.block);
      }
    }
  }

  // 2. Attach structured chapter-level slideExamHighlights
  ch.slideExamHighlights = cfg.examHighlights;
  totalHighlights += cfg.examHighlights.length;

  // 3. Apply block-level & item-level & inline highlights across sections
  let chTagged = 0;
  for (const sec of ch.sections) {
    const rules = cfg.blockRules.filter((r) => r.sectionId === sec.id);
    for (const block of sec.blocks) {
      if (block.type === 'example_ai' || block.type === 'needs_check') continue;
      const blockTitleNorm = norm(block.title);
      const blockTextNorm = norm(
        [
          block.title,
          block.text,
          ...(block.items || []),
          block.table?.title,
          ...(block.table?.rows?.flat() || []),
        ].join(' ')
      );

      for (const rule of rules) {
        if (rule.type && block.type !== rule.type) continue;
        if (rule.titleMatch && !blockTitleNorm.includes(norm(rule.titleMatch)) && !norm(block.table?.title).includes(norm(rule.titleMatch))) {
          continue;
        }
        if (rule.textMatch && !blockTextNorm.includes(norm(rule.textMatch))) {
          continue;
        }

        if (rule.appendItemIfMissing && block.type === 'list' && Array.isArray(block.items)) {
          const hasIt = block.items.some((it) => norm(it).includes(norm('tháng 2 năm 1848')));
          if (!hasIt) {
            block.items.unshift(rule.appendItemIfMissing);
          }
        }
        if (rule.slideColor) block.slideColor = rule.slideColor;
        if (rule.itemColors) block.itemColors = { ...(block.itemColors || {}), ...rule.itemColors };
        if (rule.highlights) block.highlights = rule.highlights;
        chTagged++;
      }
    }
  }

  totalBlocksTagged += chTagged;
  fs.writeFileSync(filePath, JSON.stringify(ch, null, 2) + '\n', 'utf8');
  console.log(
    `Chương ${chId}: ${cfg.examHighlights.length} dòng trọng tâm màu (đỏ/xanh) · ${chTagged} block đã bôi màu trong bài học.`
  );
}

console.log(`\n✅ Hoàn tất gắn bôi màu Slide 21-08-2025: Tổng ${totalHighlights} dòng trọng tâm & ${totalBlocksTagged} block được đánh dấu trên cả 7 chương.`);
