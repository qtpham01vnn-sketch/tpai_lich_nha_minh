# LỆNH CHO ANTY - L1d: SỬA SAU KHI THẦY DÙNG THỬ BẢN THẬT

Người soạn: Claude, 10/12/2026, sau khi xem 6 ảnh Thầy chụp app "Nhà Thầy Tuấn" (localhost:3000) và kiểm cơ sở dữ liệu (chỉ đọc).
L1c đã xong, Claude kiểm đạt (8/8 test, lời chúc giữ 1 câu/ngày). Lệnh L1c lưu ở `LENH_L1c_da-xong.md`.
Trạng thái: **Thầy dán lệnh = đã duyệt** (gồm cả việc sửa dữ liệu thật ở mục 2).

## 1. QUAN TRỌNG: sự kiện một lần và mốc 7/49/100 ngày KHÔNG sinh lịch

- Thực tế: 4 mốc của nhà Thầy (con lớn 20 tuổi 27/02/2027, con út 18 tuổi 12/06/2027, 25 năm cưới 15/05/2030, 30 năm cưới 15/05/2035) có `one_time_date` nhưng **0 dòng trong `occurrences`**. Không hiện ở Hôm nay, không nhắc Zalo.
- Nguyên nhân (Claude đã dò): `lib/occurrences.mjs` đọc `SELECT * FROM lich_nha.events`, thư viện `pg` trả cột kiểu `date` thành đối tượng `Date` của JavaScript; `parseIsoDate()` trong `lib/lich-logic.mjs` chỉ nhận chuỗi nên trả `null`. Cùng lỗi này làm hỏng `base_solar` (cúng 7/49/100 ngày khi nhà có người mất).
- Sửa: trong `lib/db.mjs` đặt `types.setTypeParser(1082, (v) => v)` của `pg` để cột `date` luôn là chuỗi `YYYY-MM-DD` (không dùng `new Date()` vì lệch múi giờ). Rà mọi chỗ đọc cột date khác (`birth_solar`, `death_solar`, `due_date`, `show_on`, `event_date`, `solar_date`) xem có chỗ nào đang dựa vào kiểu `Date` thì sửa cho khớp.
- Test mới: sinh lịch cho sự kiện `mot_lan` và `so_ngay` với dữ liệu đọc **từ cơ sở dữ liệu thật** (không chỉ dữ liệu giả trong test) → phải có lần cụ thể. Sau khi sửa, chạy sinh lại lịch cho "Nhà Thầy Tuấn" và in số lần cụ thể của 4 mốc (phải mỗi mốc 1, trừ mốc ngoài 24 tháng thì ghi rõ vì sao).

## 2. Sửa dữ liệu thật nhà Thầy (Claude viết nhầm trong file mẫu, đã sửa `seed/du-lieu-that.json`)

Viết `scripts/sua-moc-that.mjs`, chạy 1 lần, chỉ in số dòng đổi (không in dữ liệu):
- Đổi tên sự kiện "Kỷ niệm 25 năm ngày cưới: ĐÁM CƯỚI BẠC. Gợi ý Thầy viết thư tay sẵn, cả nhà chuẩn bị bất ngờ" thành **"Kỷ niệm 25 năm ngày cưới (đám cưới bạc)"**. Lý do: tên cũ hiện cho cả nhà, Mẹ đọc là lộ bất ngờ.
- Xóa sự kiện một lần "Kỷ niệm 22 năm ngày cưới" (trùng với sự kiện hằng năm "Kỷ niệm ngày cưới Ba Mẹ").
- Thêm sự kiện một lần **riêng của Ba** (`visibility = 'rieng'`, `owner_member_id` = Ba): 15/04/2030 "Còn 1 tháng nữa là 25 năm ngày cưới: viết thư tay, chuẩn bị bất ngờ cho Mẹ".
- Kiểm: đăng nhập "Mẹ" không thấy sự kiện riêng này ở Sự kiện, Lịch tháng, Hôm nay, tin Zalo nhóm.

## 3. Thẻ ở trang Sự kiện thiếu ngày

Thẻ kỷ niệm, sinh nhật chỉ có tên và "Đang bật", không biết ngày nào. Mọi thẻ phải có dòng "Sắp tới: dd/mm/yyyy (ngày âm)" như thẻ Cúng hằng tháng; sự kiện một lần đã qua ghi "Đã qua". Thêm nút **"Sửa"** trên mỗi thẻ (đổi tên, ngày, âm/dương, ai thấy) cho quản trị, sửa xong tự sinh lại lịch.

## 4. Tên app bị cắt ở đầu trang (màn hình máy tính)

Ở bề rộng khoảng 1100px, đầu trang hiện "TPAI Lịch nhà ..." và "Nhà Thầy Tuấn · Chào..." vì 7 nút menu chiếm hết chỗ. Sửa: tên app và lời chào luôn đọc đủ (cho menu xuống hàng dưới tên, hoặc thu menu lại). Kiểm ở 360, 375, 768, 1024, 1280px.

## 5. Ô chọn ngày hiện kiểu Mỹ "mm/dd/yyyy"

Trang Thư tay (và có thể các trang khác) dùng ô ngày có sẵn của trình duyệt, máy tiếng Anh hiện tháng trước ngày, bà xã dễ nhập nhầm. Đổi mọi ô chọn ngày trong app (Thư tay, Sự kiện, Người quen, Ghi chú, Cài đặt) thành 3 ô chọn **Ngày / Tháng / Năm** chữ to, theo thứ tự Việt Nam; có thêm nút "Âm lịch" ở chỗ cần (sự kiện, người quen) như hiện có.

## Xong khi

- Test cũ + test mới đạt, `tsc` 0 lỗi, build sạch.
- 4 mốc nhà Thầy có lần cụ thể; Mẹ không thấy mốc riêng của Ba.
- Ảnh chụp: trang Sự kiện có ngày trên mọi thẻ; đầu trang 1100px đọc đủ tên; Thư tay có ô Ngày / Tháng / Năm.
- Ghi `docs/bridge/BCAO_L1d.md` (không ghi mã gia đình hay giá trị bí mật). Chưa đưa lên mạng.
