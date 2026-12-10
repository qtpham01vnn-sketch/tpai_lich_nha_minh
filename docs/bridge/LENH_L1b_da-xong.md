# LỆNH CHO ANTY - L1b: SỬA SAU KIỂM TRA GIAI ĐOẠN 1

Người soạn: Claude, 10/12/2026, sau khi đọc `BCAO_L1.md` và chạy thử app. Lệnh L1 cũ (đã xong) lưu ở `LENH_L1_da-xong.md`.
Trạng thái: **ĐÃ DUYỆT, ĐƯỢC LÀM** (Thầy duyệt 10/12).

## Claude đã kiểm lại (đạt)

- `lib/amlich.mjs` giữ nguyên so với bản gốc; `test-amlich` 25/25; `tests/occurrences.test.mjs` 7/7; `tsc` 0 lỗi.
- Rà mã: không dùng `NEXT_PUBLIC_` hay khóa service_role; mọi API đều kiểm phiên đăng nhập; truy vấn có tham số (không nối chuỗi SQL); lọc quyền xem ở máy chủ; lịch chạy kiểm `CRON_SECRET`.
- Chạy app (gia đình mẫu, "Mẹ", khung điện thoại 375px): màn Hôm nay đúng (lời chúc, 10/12/2026 = 2/11 âm Bính Ngọ, thời tiết, "Còn 58 ngày nữa là Tết Đinh Mùi"); Lịch tháng đúng ngày âm (9/12 = mùng 1/11, 23/12 = Rằm có chấm).

## Việc phải sửa

1. **Trang bị tràn ngang trên điện thoại** (phải kéo ngang, bà xã dễ rối):
   - Hôm nay: rộng 424px trên màn 375px. Thủ phạm: nút "Thêm" ở khối Việc vặt và thanh menu dưới (`nav ... overflow-x-auto`, ô "Ghi chú" `flex-1` rộng 205px).
   - Lịch tháng: rộng 406px (hàng nút Tháng trước / Tháng sau, lưới 7 cột).
   - **Xong khi:** ở cả 360px và 375px, mọi trang có `document.documentElement.scrollWidth <= clientWidth` (dùng skill `webapp-testing` kiểm từng trang, chụp ảnh đưa vào BCAO).
2. **Dấu gạch dài** trong `lib/weather.ts` ("25–33°C"): đổi thành "25-33°C". Rà toàn bộ chữ hiện trên app, không dùng dấu "–", "—" (quy ước của Thầy).
3. **Mã gia đình thật mặc định `200505`** trong `scripts/seed-that.mjs` trùng ngày cưới, dễ đoán: bỏ giá trị mặc định; nếu không có `REAL_FAMILY_CODE` thì tự sinh mã 6 số ngẫu nhiên và chỉ in ra màn hình 1 lần cho Thầy chép. (Mã hiện tại trong cơ sở dữ liệu: Thầy tự đổi ở Cài đặt.)
4. **Gia đình mẫu "Nhà Mẫu"** đang nằm chung cơ sở dữ liệu thật, mã `246810` có trong file mẫu: viết `scripts/xoa-nha-mau.mjs` xóa riêng gia đình tên "Nhà Mẫu" (xóa theo `family_id`, các bảng con tự xóa theo `on delete cascade`), in số dòng đã xóa. **Không tự chạy**, Thầy chạy trước khi đưa app lên mạng. Kèm lệnh `npm run xoa:nha-mau`.
5. **Việc vặt:** khối "Việc vặt hôm nay" đang hiện cả việc hạn ngày mai, 3 ngày nữa. Sửa: chỉ hiện việc hạn hôm nay và việc quá hạn chưa xong (quá hạn ghi chữ đỏ "Quá hạn"); việc có hạn sau hôm nay hiện ở trang Ghi chú.
6. **Nút "Đọc cho tôi nghe":** trình duyệt thử không có giọng Việt nên nút bị ẩn (đúng thiết kế). Thêm: giọng có thể tải chậm, nghe sự kiện `speechSynthesis.onvoiceschanged` rồi kiểm lại, có giọng thì hiện nút.

## Luật giữ nguyên

Như `LENH_L1_da-xong.md` và `AGENTS.md`. Không đẩy GitHub, không deploy khi Thầy chưa nói. Xong ghi `docs/bridge/BCAO_L1b.md` (sửa gì, file nào, ảnh chụp kiểm 360/375px, lệnh kiểm, kết quả).
