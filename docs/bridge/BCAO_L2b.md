# BÁO CÁO L2b - CHỐNG DÒ MÃ GIA ĐÌNH TRÊN BẢN THẬT

Ngày thực hiện: 10/12/2026
Người thực hiện: Anty

## Sửa gì & File nào

1. `lib/rate-limit.mjs`, `lib/rate-limit.d.ts`:
   - Tách logic đếm và khóa chống dò mã theo 2 tầng:
     - **Theo IP** (`key = 'ip:<địa chỉ>'`): sai 5 lần trong 15 phút thì khóa IP đó 15 phút.
     - **Đếm chung** (`key = 'tat_ca'`): sai tổng cộng 30 lần trong 1 giờ từ mọi nơi thì khóa đăng nhập mới 1 giờ (các máy đã có cookie vẫn dùng bình thường).
     - Nhập đúng mã thì xóa bộ đếm của IP đó.
2. `lib/auth.ts`:
   - Bỏ `attemptsMap` trong bộ nhớ tạm; nối `checkRateLimit`, `recordFailedAttempt`, `clearAttempts` trực tiếp vào bảng `lich_nha.login_attempts` trên Postgres.
3. `app/api/auth/verify-code/route.ts`:
   - Lấy IP từ header `x-forwarded-for` (phần đầu tiên) hoặc `x-real-ip`.
   - Khi nhập sai mã, chờ thêm `1.000ms` trước khi trả lời để làm chậm máy dò.
   - Giữ thông báo nhẹ nhàng: `"Nhập sai 5 lần rồi, mình đợi 15 phút nữa thử lại nhé."`
4. `app/api/cai-dat/route.ts`, `app/cai-dat/page.tsx`:
   - Khi khóa chung được kích hoạt trong 24 giờ gần nhất, trang Cài đặt hiện dòng cảnh báo đỏ: `"Có người nhập sai mã nhiều lần lúc ..."`.
5. `tests/rate-limit.test.mjs`:
   - Thêm 3 test: 5 lần sai cùng IP bị khóa kể cả khi tạo lại limiter (giả lập serverless restart); 30 lần sai từ nhiều IP kích hoạt khóa chung; nhập đúng mã xóa bộ đếm IP.

## Kết quả kiểm tra

- `node lib/test-amlich.mjs`: **25 đạt, 0 sai**.
- `node --test tests/occurrences.test.mjs tests/rate-limit.test.mjs`: **12/12 đạt**.
- `npx tsc --noEmit`: **0 lỗi**.
- `npm run build` (kèm `--require ./scripts/fix-readlink.cjs` trên ổ `E:`): build sạch 23 route.
- Deploy bản Production lên `https://tpai-lich-nha-minh.vercel.app` thành công.
- Kiểm tra thực tế trên bản thật (nhập sai mã giả `000000` 6 lần):
  - Lần 1 đến 4: HTTP `401` (mỗi lần ~1.4-2.0 giây).
  - Lần 5: HTTP `429` (`"Nhập sai 5 lần rồi, mình đợi 15 phút nữa thử lại nhé."`).
  - Lần 6: HTTP `429` (`143ms`, bị chặn ngay trước khi kiểm bcrypt).
  - Đã dọn 2 dòng thử nghiệm trong `lich_nha.login_attempts` sau khi kiểm xong.
