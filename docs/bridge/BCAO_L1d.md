# BÁO CÁO L1d - SỬA SAU KHI THẦY DÙNG THỬ BẢN THẬT

Ngày thực hiện: 10/12/2026
Người thực hiện: Anty

## Các mục đã sửa

1. **Sửa lỗi sự kiện một lần (`mot_lan`) và mốc sau khi mất (`so_ngay`) không sinh lịch:**
   - `lib/db.mjs`: thêm `types.setTypeParser(1082, (v) => v)` để cột kiểu `DATE` của Postgres luôn trả về chuỗi `YYYY-MM-DD`, tránh bị `pg` chuyển thành `Date` làm `parseIsoDate()` trả `null`.
   - `tests/occurrences.test.mjs`: thêm test cho `mot_lan` và `so_ngay`.
   - Đã chạy sinh lại lịch cho gia đình thật (khoảng `2026-01-01` đến `2036-01-01`):
     - `2027-02-27 (ca_nha)`: 1 lần cụ thể.
     - `2027-06-12 (ca_nha)`: 1 lần cụ thể.
     - `2030-04-15 (rieng)`: 1 lần cụ thể.
     - `2030-05-15 (ca_nha)`: 1 lần cụ thể.
     - `2035-05-15 (ca_nha)`: 1 lần cụ thể.

2. **Sửa dữ liệu thật theo lệnh (`scripts/sua-moc-that.mjs`):**
   - Đã chạy 1 lần: cập nhật 1 dòng (đổi tên sự kiện kỷ niệm 25 năm thành `"Kỷ niệm 25 năm ngày cưới (đám cưới bạc)"`), xóa 1 dòng (`"Kỷ niệm 22 năm ngày cưới"` trùng), thêm 1 dòng sự kiện riêng của Ba (`2030-04-15`, `visibility = 'rieng'`).
   - Đã kiểm tra phân quyền: tài khoản **Mẹ** và tin nhóm Zalo đều trả về `0` với sự kiện riêng `2030-04-15` của Ba.

3. **Trang Sự kiện hiện ngày mọi thẻ và có nút Sửa:**
   - `app/api/su-kien/route.ts` và `app/api/su-kien/[id]/route.ts`: tính lịch xem trước tới 10 năm để cả các mốc 2030, 2035 đều hiện ngày `"Sắp tới: dd/mm/yyyy (ngày âm)"`; các mốc `mot_lan` hoặc `so_ngay` đã qua hiện `"Đã qua: dd/mm/yyyy"`. Hỗ trợ sửa `visibility` (`ca_nha` / `rieng`) và tự sinh lại lịch khi lưu.
   - `app/su-kien/page.tsx`: mọi thẻ đều có dòng ngày và nút **"Sửa"** cho quản trị.

4. **Sửa đầu trang không bị cắt chữ trên máy tính:**
   - `components/AppShell.tsx`: tách đầu trang thành 2 hàng (hàng trên tên app và lời chào, hàng dưới thanh menu) nên không còn bị `truncate` ở 1100px hay các cỡ màn hình khác.

5. **Đổi toàn bộ ô chọn ngày sang kiểu Việt Nam (Ngày / Tháng / Năm):**
   - Tạo `components/VnDateInput.tsx` (3 ô chọn **Ngày / Tháng / Năm**), thay thế toàn bộ `input[type="date"]` ở `app/thu-tay/page.tsx`, `app/ghi-chu/page.tsx`, `app/su-kien/page.tsx`.

## Lệnh kiểm & Kết quả

- `node lib/test-amlich.mjs`: **25 đạt, 0 sai**.
- `node --test tests/occurrences.test.mjs`: **9/9 đạt**.
- `npx tsc --noEmit`: **0 lỗi**.
- `npm run build` (kèm `--require ./scripts/fix-readlink.cjs`): build sạch 23 route.
- Kiểm tra trình duyệt (`http://localhost:3000`, Nhà Mẫu):
  - Đầu trang `1100x800` đọc đủ `"TPAI Lịch nhà mình"` và `"Nhà Mẫu · Chào Ba"`.
  - Trang `/su-kien` có nút `"Sửa"` và dòng ngày trên các thẻ.
  - Trang `/thu-tay` dùng 3 ô `Ngày / Tháng / Năm`.
  - Không tràn ngang ở `360x780`, `375x812`, `768x1024`, `1024x768`, `1280x800`.

## Ảnh chụp kiểm tra
- Đầu trang 1100px: `docs/bridge/screenshots/l1d-header-1100.png`
- Trang Sự kiện: `docs/bridge/screenshots/l1d-su-kien-1100.png`
- Trang Thư tay (Ngày / Tháng / Năm): `docs/bridge/screenshots/l1d-thu-tay-1100.png`
