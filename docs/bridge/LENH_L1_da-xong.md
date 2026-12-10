# LỆNH CHO ANTY - App "TPAI Lịch nhà mình", GIAI ĐOẠN 1 (L1)

Người soạn: Claude, 10/12/2026 (bản v3). Trạng thái: **ĐÃ DUYỆT, ĐƯỢC LÀM** (Thầy duyệt 10/12). Đã chốt: tên, dùng chung Pu, thư mục code, kho lời chúc, dữ liệu thật, Supabase vùng riêng trong TPAI OS, đếm 7/49/100 ngày **tính cả ngày mất** (`count_death_day = true`).

## Supabase (Thầy duyệt 10/12)

Gói Free đã dùng hết 2 dự án (xưởng men, TPAI OS). Làm giống cách đã gom app bán hàng vào TPAI OS (05/12):
- Tạo schema riêng `lich_nha`, chạy `SCHEMA.sql` trong schema đó (đặt `set search_path = lich_nha;` ở đầu).
- Tạo vai trò Postgres riêng `lich_nha_app` chỉ có quyền trên schema `lich_nha`, KHÔNG có quyền ở schema khác của TPAI OS.
- App kết nối bằng chuỗi kết nối của vai trò này (qua pooler), **KHÔNG dùng khóa service_role của TPAI OS**. Biến môi trường đổi thành `DATABASE_URL` (thay cho `SUPABASE_SERVICE_ROLE_KEY`).
- SQL đã soạn sẵn và chạy thử đạt: `docs/sql/CHAY-1-LAN-tao-vung-lich-nha.sql` (tạo schema, vai trò, 20 bảng, quyền). **Thầy tự chạy** trong SQL Editor của TPAI OS; Anty KHÔNG tự chạy SQL trên TPAI OS. Bước 2 dưới đây bỏ phần "chạy SCHEMA.sql", chỉ nạp dữ liệu qua `DATABASE_URL`.
- Muốn đổi bảng sau này: Anty viết file SQL mới vào `docs/sql/`, ghi BCAO, chờ Thầy chạy.

## Đọc trước khi làm

0. `AGENTS.md` (luật dự án, cách đọc bộ não của Thầy CHỈ ĐỌC, bảng skill dùng cho từng bước). Mỗi bước dùng đúng skill ghi trong bảng đó.
1. `PLAN.md` (toàn bộ, nhất là mục 3b người quen, 3c lời chúc và tính năng ấm áp), `SCHEMA.sql`, `seed/du-lieu-mau.json`, `seed/kho-loi-chuc.json`.
2. `lib/amlich.mjs` và `lib/test-amlich.mjs`: bộ tính âm lịch Việt Nam ĐÃ KIỂM 25/25. **Chép nguyên vào dự án, KHÔNG sửa phần lõi, KHÔNG thay bằng thư viện âm lịch khác** (lunar-javascript, lunar-calendar... là lịch Trung Quốc, sai ngày ở một số năm). Muốn thêm hàm thì thêm vào file khác.

## Luật làm việc

- Làm trong thư mục `E:\Backup_iMAC_2026\PhuongNam-Dev-2026\tpai_lich_nha_minh` (Claude đã chép sẵn `lib/`, `docs/`, `seed/`, `assets/`, `PLAN.md`, `SCHEMA.sql`). Dựng Next.js ngay trong thư mục này, giữ nguyên các file có sẵn. Không đụng thư mục nào khác, không đụng bộ não, không đụng mã Pu.
- Không đưa khóa lên GitHub: `.env.local` vào `.gitignore`. Biến: `DATABASE_URL` (vai trò `lich_nha_app`, xem mục Supabase; chỉ máy chủ, KHÔNG có tiền tố `NEXT_PUBLIC_`), `ZALO_BOT_TOKEN` (**token của Pu**, Thầy chốt dùng chung; Thầy tự dán, Anty không đọc file `.env` của Pu), `CRON_SECRET`, `SESSION_SECRET`.
- Trình duyệt không gọi Supabase trực tiếp. Mọi đọc ghi qua API route / server action.
- Ưu tiên gói FREE. Không thêm dịch vụ trả phí.
- Xong mỗi bước: chạy `npm run build` và `node lib/test-amlich.mjs`, ghi kết quả vào `docs/bridge/BCAO_L1.md` (làm gì, file nào, lệnh kiểm, kết quả, chỗ chưa xong). Không tự đẩy lên nhánh chính khi Thầy chưa duyệt.

## Thứ tự làm (sửa 10/12)

Token Pu và mã nhóm Zalo chỉ có ở máy nhà Thầy. Nên:
- **Ở máy công ty (làm ngay):** bước 1, 2, 3, 4, 5, 7. Bước 6 viết đủ code nhưng chạy ở chế độ thử (`ZALO_DRY_RUN=1`: in nội dung tin ra màn hình, không gửi). Viết sẵn `scripts/thu-zalo.mjs` của bước 0.
- **Ở máy nhà (Thầy làm tối):** bước 0 (chạy `scripts/thu-zalo.mjs`), rồi tắt chế độ thử.
- `.env.local` Claude đã tạo sẵn (khóa phiên, khóa lịch chạy đã điền; `DATABASE_URL` Thầy điền). KHÔNG ghi đè file này, KHÔNG in nội dung ra màn hình hay báo cáo.
- Bước 2: kiểm kết nối bằng `DATABASE_URL` trước. Báo lỗi đăng nhập thì DỪNG, ghi BCAO, chờ Thầy.

## Bước 0 - Thử Zalo Bot nhắn vào nhóm (Thầy chạy ở máy nhà, 10 phút)

Viết `scripts/thu-zalo.mjs` (đọc token Pu và chat_id từ `.env.local`; chat_id nhóm gia đình Thầy lấy trong `state.json` của Pu ở máy nhà): gọi `sendMessage` của Zalo Bot (xem tài liệu chính thức tại bot.zapps.me, kiểm đúng địa chỉ API) với `chat_id` của nhóm gia đình, nội dung "Thử nhắc lịch nhà mình". Thử thêm 1 tin nhắn RIÊNG tới Thầy (dùng cho nhắc sinh nhật người quen). Thầy chạy, báo nhóm và tin riêng có nhận không.
- Nhận được: tắt `ZALO_DRY_RUN`, chạy thử bước 6 thật 1 lần.
- Không nhận được: ghi lỗi vào BCAO, chờ Claude đổi phương án nhắc (các bước khác vẫn dùng được).

## Bước 1 - Khung dự án

Next.js (App Router, TypeScript) + Tailwind + PWA (manifest, icon, `display: standalone`, chạy được khi mất mạng ở màn hình Hôm nay bằng dữ liệu đã tải). Font: Inter cho nội dung. Màu ấm: nền kem `#FFF8EC`, chữ nâu đậm `#3B2A1A`, đỏ trầm `#9B1C1C` (hôm nay), cam `#C2410C` (ngày mai), vàng `#A16207` (2-3 ngày tới), xanh `#166534` (đã xong). Độ tương phản chữ/nền đạt WCAG AA.
Tên hiển thị, manifest, tiêu đề: **"TPAI Lịch nhà mình"** (tên ngắn dưới icon: "Lịch nhà mình"). Màn hình Giới thiệu và chân trang Cài đặt: logo TPAI (`assets/tpai-logo-horizontal-light.svg`) và dòng "Làm bởi TPAI (Tuấn Phạm AI)".
**Xong khi:** build sạch, mở trên điện thoại cài được ra màn hình chính.

## Bước 2 - Cơ sở dữ liệu và dữ liệu mẫu

Chạy `SCHEMA.sql` trên Supabase (Thầy chạy hoặc Thầy cho phép). Viết `scripts/seed.mjs` nạp `seed/du-lieu-mau.json`: tự đổi ngày âm sang dương bằng `amlich.mjs`, tạo sự kiện giỗ, sinh nhật từ gia phả, mốc sau khi mất, lễ trong năm, cúng hằng tháng.
Nạp luôn `seed/kho-loi-chuc.json` vào bảng `greetings` (approved = true, Thầy đã duyệt 10/12).
Sau khi dữ liệu mẫu chạy đúng: viết `scripts/seed-that.mjs` nạp `seed/du-lieu-that.json` (dữ liệu THẬT nhà Thầy, file đã nằm trong `.gitignore`, KHÔNG in nội dung ra báo cáo, không commit). Người nhận lời chúc riêng = "Mẹ". Sự kiện kỷ niệm cưới (`is_wedding`) dùng cho dòng "Ba Mẹ đã bên nhau X năm Y ngày" và các câu loại `ky_niem_cuoi` ({so_nam} = năm hiện tại - 2005). Các `moc_dang_nho` nạp thành sự kiện một lần (`mot_lan`).
**Kiểm:** ngày 10/12/2026 app phải hiện "21 năm 209 ngày"; sinh nhật con lớn 27/02, con út 12/06 theo dương; ngày 15/05/2030 có thẻ "Đám cưới bạc".
**Xong khi:** các ca kiểm trong `_ca_kiem` của file mẫu ra đúng (in ra màn hình).

## Bước 3 - Đăng nhập mã gia đình

Màn hình: ô nhập 6 số (bàn phím số, chữ to) -> chọn tên mình (nút to) -> vào. Lưu token ngẫu nhiên vào cookie httpOnly 1 năm, bảng `devices` giữ bản băm. Nhập sai 5 lần thì khóa 15 phút. Quản trị đổi mã gia đình được.

## Bước 4 - Sinh lịch

Hàm `generateOccurrences(familyId, fromDate, toDate)` dùng `amlich.mjs`:
- Cúng tháng: `monthlyRituals` theo `settings.ram_day`, `monthly_kinds` (cuối tháng tự 29/30).
- Âm hằng năm (giỗ, sinh nhật âm, lễ): `yearlyLunarDate` theo `day30_policy`; tháng nhuận làm tháng thường. Giỗ có `with_tien_thuong` thì thêm 1 lần `is_tien_thuong = true` ngày hôm trước.
- Tiết khí: `tietKhiStart`. Mốc 7/49/100 ngày: `daysAfterDeath` theo `count_death_day`. Giỗ đầu, giỗ hết: năm âm mất + 1, + 2.
- `lunar_label` ghi rõ khi bị dời: "29/11 âm (tháng thiếu, dời từ 30)".
- Chạy khi thêm, sửa sự kiện và mỗi ngày (giữ đủ 24 tháng tới). Không tạo trùng (khóa unique).
- Người quen (`contacts`): mỗi người có sinh nhật sinh 1 sự kiện `sinh_nhat` (âm hoặc dương), ngày kỷ niệm sinh sự kiện `ky_niem`; `visibility`, `owner_member_id` lấy theo người quen. Không có năm sinh thì không tính tuổi. Mặc định nhắc trước 1 ngày và đúng ngày.
- **Chép danh sách việc:** khi tạo lần mới của một sự kiện, chép `checklist_items` của lần gần nhất trước đó (bỏ tick, giữ `note`); chưa có thì dùng `checklist_mau` theo loại.
**Kiểm tự động:** viết test cho các ca: giỗ 30 tháng thiếu, giỗ người mất tháng nhuận, năm có tháng nhuận ra 13 lần mùng 1, tiên thường, chép danh sách việc.

## Bước 5 - Màn hình

1. **Hôm nay** (màn hình đầu, chế độ chữ to chỉ có màn này + nút Ghi chú), xếp từ trên xuống theo PLAN mục 3c:
   - **Lời chúc hoặc thư tay:** chọn câu theo `quy_tac_chon` trong `kho-loi-chuc.json` (thư tay > dịp > cuối tuần > xoay vòng, không lặp 60 ngày, loại `yeu_thuong`/`ky_niem_cuoi` chỉ hiện cho người nhận Thầy chọn). Thư tay có khung riêng, lần đầu mở ghi `opened_at`. Nút loa **"Đọc cho tôi nghe"** dùng `speechSynthesis` giọng `vi-VN`; máy không có giọng Việt thì ẩn nút, không báo lỗi.
   - Ngày dương, ngày âm, năm can chi (chữ 28-36px); 1 dòng thời tiết (Open-Meteo, không cần khóa, lưu đệm 3 tiếng, ghi nhỏ "Nguồn: Open-Meteo"; lỗi mạng thì ẩn dòng).
   - Dòng đếm ngày: kỷ niệm cưới ("đã bên nhau X năm Y ngày", chỉ người nhận thấy), đếm ngược Tết, đếm ngược sự kiện được ghim.
   - Thẻ màu các dịp trong 3 ngày tới, bấm vào mở thẻ dịp; việc vặt hôm nay; ô tick to (56px). Không có nút xóa ở chế độ chữ to.
   - Quản trị có màn **Thư tay**: viết thư, chọn người nhận, chọn ngày hiện hoặc gắn sự kiện (sinh nhật, kỷ niệm cưới), xem đã mở chưa.
2. **Thẻ dịp:** tên, ngày dương + âm, "còn X ngày", nơi làm, món người mất thích; danh sách việc (tick là gạch ngang, chuyển xuống dưới; thêm việc 1 ô nhập); nút "Đã cúng xong".
3. **Lịch tháng:** lưới tháng dương, mỗi ô có số âm nhỏ (mùng 1 ghi "1/11"), chấm màu theo loại; bấm ngày xem dịp ngày đó.
4. **Sự kiện** (quản trị): danh sách, thêm, sửa; chọn âm / dương; xem trước 3 năm tới ngày nào.
5. **Bạn bè, người quen** (PLAN mục 3b): danh sách lọc theo nhãn (nút nhãn có màu), ô tìm tên, mục "Sinh nhật tháng này"; thẻ người quen: tên, nhãn, sinh nhật (âm/dương, năm không bắt buộc), ngày kỷ niệm, ghi chú, ai thấy (mặc định "Chỉ mình tôi"); thêm nhãn mới ngay trong thẻ. Nút "Soạn lời chúc": chọn mẫu câu theo nhãn, bấm chép.
   **Quyền xem BẮT BUỘC kiểm ở máy chủ:** mọi truy vấn người quen, sự kiện, lần cụ thể đều lọc `visibility = 'ca_nha' OR owner_member_id = người đang đăng nhập`. Không lọc ở trình duyệt.
6. **Ghi chú việc vặt:** thêm nhanh (nhắc dùng micro trên bàn phím), có ngày, tick xong.
7. **Cài đặt** (quản trị): phong tục (PLAN mục 3), giờ nhắc, `zalo_chat_id` nhóm và của từng thành viên, thành viên, đổi mã, đường dẫn .ics, quản lý nhãn.
Chữ tối thiểu 18px (chế độ chữ to 20px), nút tối thiểu 48px (chữ to 56px), mọi nút có chữ, không chỉ biểu tượng.

## Bước 6 - Nhắc qua Zalo

API `/api/cron/nhac` (kiểm `CRON_SECRET`), Vercel Cron `0 23 * * *` (06:00 giờ VN). Gom TẤT CẢ dịp đến hạn nhắc hôm nay (theo `reminder_offsets`) thành **1 tin** cho nhóm, ví dụ:
"Pu chào cả nhà buổi sáng! [lời chúc hôm nay, loại gia đình hoặc dịp, KHÔNG dùng loại yeu_thuong]
Lịch nhà mình:
- HÔM NAY (Thứ Năm): Cúng tiên thường Cụ Ông (11/3 âm).
- Ngày mai: Giỗ Cụ Ông (12/3 âm). Còn 3 việc chưa ai nhận: gà luộc, xôi, mời họ hàng.
- Còn 3 ngày: Rằm tháng 3 (15/3 âm). Nhớ mua hoa, thay nước bàn thờ."
Sự kiện `visibility = 'rieng'` (sinh nhật người quen...) **KHÔNG BAO GIỜ vào tin nhóm**: gom thành 1 tin riêng gửi `members.zalo_chat_id` của người sở hữu, ví dụ "Mai là sinh nhật anh Mẫu Một (Đồng nghiệp, 46 tuổi). Bấm Soạn lời chúc trong app." Thành viên chưa có `zalo_chat_id` thì ghi lỗi, không gửi vào nhóm thay. Sáng thứ Hai gửi riêng thêm tin "Tuần này có N sinh nhật người quen: ...".
Đếm số tin app gửi trong tháng (token dùng chung với Pu, gói Basic 3.000 tin/tháng): quá 300 tin thì ngừng gửi tin phụ (tổng hợp thứ Hai) và báo ở Cài đặt.
Ghi `reminder_log` từng lần, không gửi trùng; tin quá 2.000 ký tự thì cắt thành 2. Lỗi thì ghi `error`, quản trị thấy ở Cài đặt.

## Bước 7 - Đường dẫn lịch .ics

`/api/ics/[ics_token]` trả lịch 24 tháng tới của các sự kiện "cả nhà" (sự kiện riêng không đưa vào đường dẫn chung; GĐ2 mới làm đường dẫn riêng từng người) (tên dịp + ngày âm trong mô tả, cả ngày, có VALARM 1 ngày trước). Trang Cài đặt có nút sao chép và hướng dẫn thêm vào lịch iPhone, Android.

## Xong giai đoạn 1 khi

- `node lib/test-amlich.mjs` ra "TẤT CẢ ĐẠT"; test bước 4 đạt; `npm run build` sạch.
- Dữ liệu mẫu hiện đúng ở Hôm nay, Lịch tháng; tin Zalo thử đến nhóm.
- Đăng nhập bằng "Út": KHÔNG thấy người quen riêng của "Ba"; tin nhóm không có tên người quen riêng.
- Lời chúc: 60 ngày liên tiếp (giả lập ngày) không lặp câu; ngày mùng 1, Rằm, sinh nhật ra câu đúng dịp; "Út" không bao giờ thấy câu loại `yeu_thuong`; thư tay hẹn ngày chỉ hiện đúng ngày, đúng người nhận.
- Cài được ra màn hình chính iPhone và Android; mất mạng vẫn mở được Hôm nay.
- BCAO_L1.md đủ từng bước. Báo Thầy: "Đọc BCAO".
