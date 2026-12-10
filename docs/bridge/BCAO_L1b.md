# BÁO CÁO L1b - SỬA SAU KIỂM TRA GIAI ĐOẠN 1

Ngày thực hiện: 10/12/2026
Người thực hiện: Anty
Skill sử dụng: `webapp-testing` (kiểm tra trình duyệt qua subagent `browser`).

## Các mục đã sửa

1. **Chống tràn ngang trên điện thoại (360px và 375px):**
   - `components/AppShell.tsx`: thêm `w-full max-w-full overflow-x-hidden` cho khung chính; thanh menu dưới ở chế độ chữ to dùng `grid grid-cols-2`, ở chế độ nhiều tab dùng `overflow-x-auto` nội bộ với `shrink-0` để không đẩy tràn trang.
   - `components/TodayScreen.tsx`: đặt `min-w-0 flex-1` cho ô nhập Việc vặt, `shrink-0` cho nút Thêm, `break-words` cho nội dung thẻ.
   - `app/lich-thang/page.tsx`: thu gọn nút chuyển tháng ("Trước" / "Sau"), giảm padding ô lưới 7 cột (`gap-1`, `p-1`, `min-h-[58px]`) để vừa khít khung 360px.
   - `app/ghi-chu/page.tsx`, `app/dip/[id]/page.tsx`, `app/nguoi-quen/page.tsx`, `app/cai-dat/page.tsx`: thêm `min-w-0` cho các ô input nằm trong hàng `flex`.
2. **Bỏ dấu gạch dài:**
   - `lib/weather.ts`: đổi `25–33°C` thành `25-33°C`. Đã rà toàn bộ thư mục `app/`, `components/`, `lib/` không còn ký tự `–` hay `—`.
3. **Mã gia đình thật ngẫu nhiên:**
   - `scripts/seed-that.mjs`: bỏ giá trị mặc định `200505`; nếu không truyền `REAL_FAMILY_CODE`, script tự sinh mã 6 số ngẫu nhiên bằng `crypto.randomInt(100000, 1000000)` và chỉ in ra màn hình 1 lần.
4. **Script xóa Nhà Mẫu:**
   - Tạo `scripts/xoa-nha-mau.mjs` và lệnh `npm run xoa:nha-mau` trong `package.json` (chỉ xóa gia đình tên `Nhà Mẫu`, các bảng con tự xóa theo `on delete cascade`). **Chưa tự chạy** theo đúng lệnh.
5. **Lọc Việc vặt hôm nay:**
   - `app/api/hom-nay/route.ts`: chỉ lấy việc chưa xong có hạn `<= hôm nay` (hoặc chưa đặt ngày) và việc đã xong trong ngày hôm nay; việc hạn ngày mai/sau hôm nay chỉ hiện ở trang Ghi chú.
   - `components/TodayScreen.tsx`: hiện nhãn chữ đỏ `Quá hạn (dd/mm/yyyy)` với việc chưa xong đã quá hạn.
6. **Nút "Đọc cho tôi nghe":**
   - `components/TodayScreen.tsx`: dùng `addEventListener('voiceschanged', ...)` kèm bộ đếm `500ms` dự phòng để nhận biết giọng tiếng Việt tải chậm.

## Kết quả kiểm tra

- `node lib/test-amlich.mjs`: **25 đạt, 0 sai**.
- `node --test tests/occurrences.test.mjs`: **7/7 đạt**.
- `npx tsc --noEmit`: **0 lỗi**.
- `npm run build` (kèm `--require ./scripts/fix-readlink.cjs` trên ổ `E:`): build sạch 23 route.
- Kiểm tra trình duyệt thực tế (`http://localhost:3000`, mã `246810`) trên `360x780` và `375x812`:
  - Tài khoản **Ba** (`360x780`): cả 7 trang (`/`, `/lich-thang`, `/nguoi-quen`, `/ghi-chu`, `/su-kien`, `/thu-tay`, `/cai-dat`) đều `scrolledX = false`, không tràn ngang.
  - Tài khoản **Ba** (`375x812`): `/` và `/lich-thang` đều `scrolledX = false`.
  - Tài khoản **Mẹ** (`360x780` và `375x812`): `/` đều `scrolledX = false`; khối "Việc vặt hôm nay" không hiện 2 việc tương lai (`11/12` và `13/12`).

## Ảnh chụp kiểm tra
- Ba - Hôm nay (360px): `docs/bridge/screenshots/l1b-ba-hom-nay-360.png`
- Ba - Lịch tháng (360px): `docs/bridge/screenshots/l1b-ba-lich-thang-360.png`
- Mẹ - Hôm nay chế độ chữ to (375px): `docs/bridge/screenshots/l1b-me-hom-nay-375.png`
