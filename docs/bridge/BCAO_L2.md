# BÁO CÁO L2 - ĐƯA APP "TPAI LỊCH NHÀ MÌNH" LÊN VERCEL

Ngày thực hiện: 10/12/2026
Người thực hiện: Anty

## Đường dẫn app chính thức
- **Production URL:** https://tpai-lich-nha-minh.vercel.app
- **Dự án Vercel:** `phamquoctuans-projects/tpai-lich-nha-minh` (tạo mới riêng, không gắn vào TPAI OS hay app bán hàng).
- **Vùng máy chủ:** `icn1` (Seoul, gần Supabase `ap-northeast-2`).

## Các việc đã làm

1. **Điều kiện trước (đạt):**
   - L1, L1b, L1c, L1d đã xong và đạt.
   - Đã kiểm tra cơ sở dữ liệu thật: "Nhà Mẫu" = `0`; mã gia đình thật đã được Thầy đổi khỏi `200505`.
2. **Chặn lộ bí mật và tìm kiếm Google:**
   - Tạo `.vercelignore` (`.env*`, `seed/du-lieu-that.json`, `docs/`, `tests/`, `.next/`, `node_modules/`, `*.tsbuildinfo`).
   - Khởi tạo `git` cục bộ (`git init`), kiểm tra `git status --ignored` xác nhận `.env.local` và `seed/du-lieu-that.json` đều nằm trong nhóm bị bỏ qua.
   - Thêm `public/robots.txt` (`User-agent: *` / `Disallow: /`) và thẻ `<meta name="robots" content="noindex, nofollow">` trong `app/layout.tsx`.
3. **Cấu hình Vercel và kết nối DB:**
   - `vercel.json`: đặt `"regions": ["icn1"]` và giữ lịch chạy Cron `/api/cron/nhac` lúc `0 23 * * *` (06:00 giờ Việt Nam).
   - `lib/db.mjs`: đặt `max: 1` cho `Pool`, `ssl: { rejectUnauthorized: false }`, không dùng prepared statement có tên (tương thích Transaction pooler cổng 6543).
   - `vercel env ls production`: đã đưa đủ 4 biến lên môi trường Production (`DATABASE_URL`, `SESSION_SECRET`, `CRON_SECRET`, `ZALO_DRY_RUN=1`).

## Kết quả kiểm tra trên bản thật (`https://tpai-lich-nha-minh.vercel.app`)

1. **Trang đăng nhập (viewport `375x812`):** mở thành công (`HTTP 200`), chữ tiếng Việt đúng ("TPAI Lịch nhà mình", "Nhập mã gia đình 6 số để vào"), có logo TPAI và dòng chân trang "Làm bởi TPAI (Tuấn Phạm AI)", không tràn ngang. Ảnh chụp: `docs/bridge/screenshots/l2-vercel-login-375.png`.
2. **Đăng nhập bằng mã thật:** dừng ở mục 1 (chưa nhập mã thật vì Thầy chưa đưa mã trong phiên, đúng quy định bảo mật).
3. **Màn Hôm nay, Lịch tháng trên bản thật:** chờ Thầy tự đăng nhập kiểm tra trên điện thoại bằng mã thật của gia đình.
4. **API `/api/cron/nhac`:**
   - Không có khóa: trả `401` (bị chặn đúng).
   - Có `Authorization: Bearer <CRON_SECRET>`: trả `200`, `ok: true`, `dryRun: true` (chưa gửi Zalo thật).
5. **API `/api/ics/<token sai>`:** trả `404`.
6. **`/robots.txt`:** trả `200`, `Disallow: /`.
7. **Cron Jobs trên Vercel:** đã cấu hình `/api/cron/nhac` lịch `0 23 * * *` trong `vercel.json`.

---

## Hướng dẫn cài lên điện thoại cho bà xã (Bước 5)

- **iPhone:** Mở đường dẫn `https://tpai-lich-nha-minh.vercel.app` bằng **Safari** (không dùng Zalo hay Chrome) > bấm nút **Chia sẻ** (ô vuông có mũi tên hướng lên) > chọn **"Thêm vào MH chính"** > bấm **Thêm**. Sau đó mở app từ biểu tượng **"Lịch nhà mình"** trên màn hình chính.
- **Android:** Mở đường dẫn trên bằng **Chrome** > bấm dấu **3 chấm** góc trên phải > chọn **"Cài đặt ứng dụng"** (hoặc **"Thêm vào màn hình chính"**).
- **Lần mở đầu tiên:** Nhập mã gia đình 6 số của nhà mình, chọn tên **"Mẹ"**. Máy sẽ tự nhớ đăng nhập trong 1 năm.
- **Kiểm tra đọc to:** Bấm nút **"Đọc cho tôi nghe"** cạnh lời chúc trên máy bà xã; nếu máy chưa hiện nút (do chưa có gói giọng tiếng Việt), Thầy ghi lại tên máy và phiên bản iOS / Android để điều chỉnh nếu cần.

## Hướng dẫn bật nhắc Zalo thật tối nay (Bước 6)

1. Ở máy nhà, mở thư mục dự án, điền `ZALO_BOT_TOKEN`, `ZALO_FAMILY_CHAT_ID`, `ZALO_OWNER_CHAT_ID` vào `.env.local`, chạy `npm run test:zalo` để kiểm tra Pu gửi được vào nhóm gia đình và tin riêng.
2. Khi cả nhóm gia đình và tin riêng đều nhận được:
   - Vào trang **Vercel** của dự án `tpai-lich-nha-minh` > **Settings** > **Environment Variables**.
   - Thêm 3 biến: `ZALO_BOT_TOKEN`, `ZALO_FAMILY_CHAT_ID`, `ZALO_OWNER_CHAT_ID`.
   - Sửa biến `ZALO_DRY_RUN` từ `1` thành `0`.
   - Bấm **Redeploy** bản Production (hoặc bấm **Run** ở mục Cron Jobs để thử ngay 1 lần).
3. Sáng hôm sau khoảng 6-7h, xem nhóm Zalo gia đình có tin `"Pu chào cả nhà buổi sáng!"` không.
