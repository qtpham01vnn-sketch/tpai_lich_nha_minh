# BÁO CÁO L1c - GIỮ 1 LỜI CHÚC MỖI NGÀY

Ngày thực hiện: 10/12/2026
Người thực hiện: Anty

## Sửa gì & File nào

1. `lib/lich-logic.mjs` (`pickDailyGreeting`):
   - Kiểm tra `shownHistory` xem đã có dòng `shown_on === todayStr` hay chưa. Nếu có, dùng lại đúng câu đó (điền lại `{ten}`, `{so_nam}`, `{nam_can_chi}`) và bỏ qua bước chọn mới; chỉ loại các câu đã hiện trong 60 ngày **trước** hôm nay (`diff > 0 && diff < 60`).
2. `tests/occurrences.test.mjs`:
   - Thêm test `Giữ đúng 1 lời chúc trong cùng một ngày, sang ngày hôm sau đổi câu khác` (gọi 3 lần cùng ngày ra cùng 1 câu, sang ngày tiếp theo ra câu khác).

## Lệnh kiểm & Kết quả

- `node lib/test-amlich.mjs`: **25 đạt, 0 sai**.
- `node --test tests/occurrences.test.mjs`: **8/8 đạt**.
- `npx tsc --noEmit`: **0 lỗi**.
- `npm run build` (kèm `--require ./scripts/fix-readlink.cjs`): build sạch 23 route.
- Kiểm tra thực tế trên `http://localhost:3000`:
  - Mở `/api/hom-nay` bằng tài khoản **Mẹ** (Nhà Mẫu, mã `246810`) **3 lần liên tiếp**: cả 3 lần đều trả về cùng 1 ID (`c9e553bf-019e-4e4b-b9e5-75388075488e`) và cùng 1 câu (`"Lo cho cả nhà rồi, nhớ dành một chút thời gian lo cho chính mình."`).
  - Gọi `/api/cron/nhac` chế độ thử (`ZALO_DRY_RUN=1`) **2 lần liên tiếp**: phần lời chúc và nội dung tin nhóm giống hệt nhau (`true`).

Chưa đẩy lên GitHub/Vercel theo đúng quy định.
