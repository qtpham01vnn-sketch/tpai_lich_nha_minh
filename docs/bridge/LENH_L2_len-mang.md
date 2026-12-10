# LỆNH CHO ANTY - L2: ĐƯA APP "TPAI LỊCH NHÀ MÌNH" LÊN MẠNG (VERCEL)

Người soạn: Claude, 10/12/2026. Trạng thái: **THẦY DUYỆT SOẠN 10/12; Thầy dán lệnh này = duyệt đưa lên Vercel.**
Mục tiêu: bà xã mở app trên điện thoại ở bất cứ đâu, nhắc Zalo 6h sáng tự chạy.

## Điều kiện trước (chưa đủ thì DỪNG, ghi BCAO, không làm tiếp)

1. L1, L1b, L1c, L1d: Claude đã kiểm ĐẠT ngày 10/12 (lệnh cũ lưu ở `LENH_L1*_da-xong.md`).
2. Thầy đã đổi mã gia đình thật trong Cài đặt. Kiểm (không in mã): `bcrypt.compareSync("200505", family_code_hash)` của "Nhà Thầy Tuấn" phải là `false`; còn `true` thì DỪNG, báo Thầy đổi mã.
3. Thầy đã chạy `npm run xoa:nha-mau` (gia đình mẫu đã xóa khỏi cơ sở dữ liệu thật). Kiểm: đếm `families` tên "Nhà Mẫu" = 0.

## Cách làm đã chốt (Claude đã kiểm máy 10/12)

- **Không cần GitHub.** Máy công ty đã đăng nhập Vercel CLI (bản 65). Đưa lên bằng `vercel deploy --prod` thẳng từ thư mục này. (Kho GitHub riêng tư làm sau nếu Thầy muốn.)
- Dùng `git` ở máy (chỉ trong máy, không đẩy đi đâu) để giữ lịch sử phiên bản: `git init`, commit sau mỗi bước.
- Supabase của TPAI OS ở Seoul (`ap-northeast-2`) nên đặt vùng chạy Vercel là **`icn1` (Seoul)** cho nhanh.
- Gói Vercel **Hobby (miễn phí)**: lịch chạy 1 lần/ngày, có thể trễ trong 1 tiếng. Đúng như thiết kế.

## Bước 1 - Chặn lộ bí mật (làm trước mọi thứ)

- Tạo `.vercelignore`: `.env*`, `seed/du-lieu-that.json`, `docs/`, `tests/`, `.next/`, `node_modules/`, `*.tsbuildinfo`.
- `git init`; kiểm `git status --ignored`: `.env.local` và `seed/du-lieu-that.json` PHẢI nằm trong nhóm bị bỏ qua. Sai thì DỪNG.
- `git add -A && git commit -m "L1 + L1b: TPAI Lich nha minh"`.
- Thêm `public/robots.txt` (`User-agent: *` / `Disallow: /`) và thẻ `<meta name="robots" content="noindex,nofollow">`: app gia đình, không cho Google tìm thấy.

## Bước 2 - Tạo dự án Vercel

- `vercel link --yes --project tpai-lich-nha-minh` (tạo mới nếu chưa có; KHÔNG gắn vào dự án `tpai-sales-crm` hay TPAI OS).
- Đặt vùng chạy: thêm `"regions": ["icn1"]` vào `vercel.json` (giữ nguyên phần `crons`).
- Kiểm `package.json` → `build` là `next build` thuần (không dùng `fix-readlink.cjs`, chỉ cần trên ổ E: Windows).
- Kết nối cơ sở dữ liệu trên máy chủ không thường trực: trong `lib/db.mjs` đặt `max: 1` (hoặc 2) cho Pool, `ssl: { rejectUnauthorized: false }`, không dùng truy vấn có tên (prepared statement) vì đi qua Transaction pooler cổng 6543.

## Bước 3 - Biến môi trường trên Vercel (KHÔNG in giá trị ra màn hình, không ghi vào BCAO)

Đưa từ `.env.local` lên môi trường **Production** bằng `vercel env add <TÊN> production` (đọc giá trị từ file rồi chuyền vào lệnh, không gõ tay, không `echo` ra màn hình):
- `DATABASE_URL`, `SESSION_SECRET`, `CRON_SECRET`
- `ZALO_DRY_RUN` = `1` (giữ chế độ thử cho tới khi Thầy chạy xong bước 0 Zalo)
- `ZALO_BOT_TOKEN`, `ZALO_FAMILY_CHAT_ID`, `ZALO_OWNER_CHAT_ID`: CHƯA đưa nếu `.env.local` còn trống; Thầy làm tối nay (xem Bước 6).
Kiểm: `vercel env ls production` chỉ liệt kê TÊN biến, đủ 4 tên trên.

## Bước 4 - Đưa lên và kiểm

- `vercel deploy --prod`. Ghi đường dẫn `https://tpai-lich-nha-minh.vercel.app` (hoặc tên Vercel cấp) vào BCAO.
- Kiểm trên bản thật (dùng skill `webapp-testing`, khung 375px):
  1. Trang đăng nhập mở được, chữ tiếng Việt đúng, có logo TPAI.
  2. Đăng nhập bằng mã thật Thầy cung cấp trong phiên làm việc (KHÔNG ghi mã vào file, BCAO hay commit). Thầy không đưa mã thì dừng ở bước 1 của mục này, ghi BCAO.
  3. Màn Hôm nay, Lịch tháng: không tràn ngang (`scrollWidth <= clientWidth`).
  4. Gọi `/api/cron/nhac` có `Authorization: Bearer <CRON_SECRET>` (đọc từ file, không in): trả 200, chế độ thử, không gửi Zalo. Gọi KHÔNG có khóa: phải bị chặn 401.
  5. `/api/ics/<token sai>`: 404.
  6. `/robots.txt` chặn tất cả.
  7. Trong Vercel: mục Cron Jobs có `/api/cron/nhac` lúc `0 23 * * *`.
- Commit: `git commit -am "L2: len Vercel"`.

## Bước 5 - Hướng dẫn cài lên điện thoại (ghi vào BCAO, giọng dễ hiểu cho Thầy đọc cho bà xã)

- **iPhone:** mở đường dẫn bằng **Safari** (không dùng Zalo hay Chrome) > nút Chia sẻ (ô vuông mũi tên lên) > "Thêm vào MH chính" > Thêm. Mở app từ biểu tượng "Lịch nhà mình".
- **Android:** mở bằng **Chrome** > dấu 3 chấm > "Cài đặt ứng dụng" (hoặc "Thêm vào màn hình chính").
- Mở lần đầu: nhập mã gia đình, chọn tên "Mẹ". Máy nhớ 1 năm.
- Thử nút "Đọc cho tôi nghe" trên máy bà xã; không thấy nút thì ghi lại loại máy, phiên bản iOS / Android.

## Bước 6 - Bật nhắc Zalo thật (Thầy làm tối nay ở máy nhà, sau khi bước 0 đạt)

Ghi sẵn hướng dẫn vào BCAO cho Thầy:
1. Ở máy nhà, mở thư mục dự án, điền token Pu và 2 mã chat vào `.env.local`, chạy `npm run test:zalo`.
2. Nhóm gia đình và tin riêng đều nhận được thì vào trang Vercel của dự án > Settings > Environment Variables: thêm `ZALO_BOT_TOKEN`, `ZALO_FAMILY_CHAT_ID`, `ZALO_OWNER_CHAT_ID`, sửa `ZALO_DRY_RUN` thành `0` > Redeploy.
3. Sáng hôm sau khoảng 6-7h xem nhóm Zalo có tin "Pu chào cả nhà buổi sáng" không.
(Thư mục dự án đang ở ổ E: máy công ty. Máy nhà chưa có thì làm bước 6 bằng cách dán thẳng các biến vào trang Vercel, rồi chạy thử bằng nút "Run" của Cron Jobs trên Vercel.)

## Luật

- Như `AGENTS.md`. Không đổi tên miền, không bật gói trả phí, không tạo kho GitHub công khai.
- Không đụng TPAI OS, app bán hàng, Pu.
- Xong ghi `docs/bridge/BCAO_L2.md`: làm gì, đường dẫn app, kết quả từng mục kiểm ở bước 4, chỗ chưa xong. Không có giá trị bí mật nào trong BCAO.
