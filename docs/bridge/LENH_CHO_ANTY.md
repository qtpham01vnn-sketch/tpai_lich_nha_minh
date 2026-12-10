# LỆNH CHO ANTY - L2b: CHỐNG DÒ MÃ GIA ĐÌNH TRÊN BẢN THẬT

Người soạn: Claude, 10/12/2026, sau khi đọc `BCAO_L2.md` và kiểm bản thật https://tpai-lich-nha-minh.vercel.app. Lệnh L2 (đã xong) lưu ở `LENH_L2_da-xong.md`.
Trạng thái: **Thầy dán lệnh = duyệt** (gồm cả đưa bản sửa lên Vercel). Thầy chạy `docs/sql/02-chong-do-ma.sql` TRƯỚC khi dán.

## Claude đã kiểm L2 (đạt)

- Trang chủ 200; `/robots.txt` chặn tất cả; có thẻ `noindex, nofollow`; có HSTS.
- Các API `/api/hom-nay`, `/api/nguoi-quen`, `/api/su-kien`, `/api/cron/nhac` khi chưa đăng nhập / không khóa: đều 401. `/api/ics/<sai>`: 404.
- `/.env.local`, `/seed/du-lieu-that.json`, `/docs/...`: 404. `.vercelignore` đúng. Git trong máy 2 commit, không có file bí mật.
- Mã gia đình thật đã đổi khỏi mã tạm; chỉ còn 1 gia đình trong cơ sở dữ liệu.

## Lỗ hổng phải vá

`lib/auth.ts` đếm số lần nhập sai bằng `attemptsMap` (bộ nhớ tạm trong máy chủ), theo địa chỉ IP. Trên Vercel, mỗi lần máy chủ khởi động lại hoặc chạy nhiều bản cùng lúc thì bộ đếm mất, nên **khóa 15 phút sau 5 lần sai gần như không có tác dụng**. Mã chỉ có 6 số (1 triệu khả năng), người lạ có thể viết máy dò dần ra mã và xem được ngày sinh, thư tay, người quen của nhà Thầy.

## Sửa

1. Bỏ `attemptsMap`, đếm bằng bảng `lich_nha.login_attempts` (Thầy đã tạo bằng `docs/sql/02-chong-do-ma.sql`; Anty KHÔNG tự chạy SQL):
   - Theo IP (`key = 'ip:<ip>'`, lấy IP từ header `x-forwarded-for` của Vercel, phần đầu tiên): sai 5 lần trong 15 phút thì khóa IP đó 15 phút.
   - Đếm chung (`key = 'tat_ca'`): sai tổng cộng 30 lần trong 1 giờ (mọi IP cộng lại) thì khóa đăng nhập mới 1 giờ cho mọi người; máy đã đăng nhập (có cookie) vẫn dùng bình thường.
   - Nhập đúng thì xóa bộ đếm của IP đó.
2. Mỗi lần kiểm mã sai, chờ thêm khoảng 1 giây trước khi trả lời (làm chậm máy dò).
3. Khi khóa chung bật: ghi vào `reminder_log` hoặc bảng phù hợp để Cài đặt hiện dòng đỏ "Có người nhập sai mã nhiều lần lúc ...". (Báo qua Zalo riêng Thầy thì làm sau khi Zalo chạy thật.)
4. Lời báo cho người dùng vẫn nhẹ nhàng như cũ ("Nhập sai 5 lần rồi, mình đợi 15 phút nữa thử lại nhé.").

## Kiểm

- Test mới: 5 lần sai cùng IP thì lần 6 bị khóa, kể cả khi tạo lại module (giả lập máy chủ khởi động lại); 30 lần sai từ nhiều IP thì khóa chung; nhập đúng thì mở.
- Test cũ đạt, `tsc` 0 lỗi, build sạch.
- Đưa lên Vercel (`vercel deploy --prod`), rồi trên bản thật: nhập sai 6 lần bằng mã giả `000000` → lần 6 báo đợi 15 phút. Sau đó xóa dòng đếm của IP thử trong `login_attempts` (để Thầy không bị khóa).
- `git commit`. Ghi `docs/bridge/BCAO_L2b.md` (không ghi mã, IP hay giá trị bí mật).
