# LỆNH CHO ANTY - L1c: GIỮ 1 LỜI CHÚC MỖI NGÀY

Người soạn: Claude, 10/12/2026, sau khi đọc `BCAO_L1b.md` và kiểm lại app. Lệnh L1b (đã xong, Claude kiểm đạt) lưu ở `LENH_L1b_da-xong.md`.
Trạng thái: **Thầy dán lệnh = đã duyệt.** Việc nhỏ, khoảng 15 phút.

## Claude đã kiểm L1b (đạt)

- Test 25/25, 7/7, `tsc` 0 lỗi, không còn dấu gạch dài.
- Khung 360px: Hôm nay và Lịch tháng không tràn ngang, không có chữ hay nút nào bị cắt (đã dò từng phần tử, không chỉ nhìn `scrollWidth`).
- `seed-that.mjs` không còn mã mặc định; `xoa-nha-mau.mjs` chỉ xóa đúng "Nhà Mẫu".

## Lỗi cần sửa

**Lời chúc đổi câu mỗi lần mở app trong cùng một ngày.**
- Thực tế: tài khoản "Mẹ" (Nhà Mẫu) ngày 10/12 đã được ghi vào `greeting_shown` câu "Lo cho cả nhà rồi...", nhưng mở lại app thì hiện câu khác ("Đi bộ một chút sau bữa cơm..."). Bà xã mở app 3 lần sẽ thấy 3 câu, mất ý "mỗi sáng một câu".
- Nguyên nhân: `app/api/hom-nay/route.ts` gọi `pickDailyGreeting` mỗi lần, mà lịch sử 60 ngày đã gồm cả câu của hôm nay nên câu đó bị loại; `INSERT ... ON CONFLICT DO NOTHING` thì không ghi câu mới, nên không lần nào giống lần nào.
- Sửa: nếu `greeting_shown` đã có dòng `shown_on = hôm nay` của người này thì **dùng lại đúng câu đó** (điền lại {ten}, {so_nam}, {nam_can_chi}); chỉ chọn câu mới khi hôm nay chưa có. Thư tay hẹn ngày vẫn ưu tiên hơn lời chúc như cũ.
- Thêm test vào `tests/occurrences.test.mjs` (hoặc file test mới): gọi chọn lời chúc 3 lần cùng ngày cho cùng một người → ra cùng 1 câu; sang ngày hôm sau → câu khác.
- Kiểm thêm: tin Zalo sáng (`/api/cron/nhac`, chế độ thử) chạy 2 lần trong ngày thì phần lời chúc của tin nhóm cũng giống nhau (dùng cùng cách chọn theo ngày, không chọn ngẫu nhiên mỗi lần).

## Xong khi

- Test cũ và test mới đều đạt; `tsc` 0 lỗi; build sạch.
- Mở app bằng "Mẹ" (Nhà Mẫu) 3 lần liền: cùng 1 câu.
- Ghi `docs/bridge/BCAO_L1c.md`. Không đẩy lên mạng (đó là lệnh L2, làm sau).
