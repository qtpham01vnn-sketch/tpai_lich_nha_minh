# LỆNH CHO ANTY - L4: KHÔNG GIAN RIÊNG CHO TỪNG NGƯỜI + CHỮ TO KHÔNG BỚT MENU

Người soạn: Claude, 10/12/2026. Thiết kế: `docs/thiet-ke-khong-gian-rieng.md` (đọc trước). L3 đã xong, Claude kiểm đạt; lệnh L3 lưu ở `LENH_L3_da-xong.md`.
Trạng thái: **Thầy dán lệnh = duyệt** (gồm cả đưa lên Vercel). Thầy chạy `docs/sql/03-khong-gian-rieng.sql` TRƯỚC khi dán (Claude đã chạy thử đạt). Anty KHÔNG tự chạy SQL; thiếu cột thì DỪNG, ghi BCAO.

## Vì sao

Thầy dùng thử tài khoản Mẹ trên máy tính: không thấy menu, chỉ có Hôm nay. Thầy muốn Mẹ thấy đầy đủ như mọi người, và **mỗi người có trang riêng** để ghi bạn bè, sinh nhật, kỷ niệm của mình.

## 1. Chữ to chỉ là chữ to

- `big_text` chỉ làm chữ, nút to hơn. **Menu đầy đủ như người khác**, trên cả điện thoại và máy tính (hiện máy tính đang ẩn menu của người bật chữ to: sửa).

## 2. Menu mới (mọi người giống nhau, riêng Ba thêm 1 mục)

`Hôm nay` · `Lịch tháng` · `Của tôi` · `Hướng dẫn` · (chỉ Ba) `Quản lý nhà`.
- `Quản lý nhà` (chỉ admin) = trang Sự kiện chung hiện có + Cài đặt gia đình hiện có (2 thẻ con).
- Điện thoại: thanh dưới tối đa 5 nút, không tràn ở 360px, chữ to vẫn vừa.
- Các đường dẫn cũ (`/su-kien`, `/cai-dat`, `/nguoi-quen`, `/ghi-chu`, `/thu-tay`) vẫn mở được (chuyển hướng hoặc giữ), không để trang 404.

## 3. Trang "Của tôi" (`/cua-toi`), ai cũng có, 5 thẻ

1. **Ngày riêng của tôi:** thêm, sửa, xóa sự kiện của chính mình: loại (Sinh nhật, Kỷ niệm, Việc lặp, Khác), âm hoặc dương, lặp hằng năm / hằng tháng / một lần, ô chọn Ngày / Tháng / Năm như đã làm. Mặc định `visibility = 'rieng'`, `owner_member_id` = mình; có công tắc "Cả nhà thấy". Lưu xong sinh lịch như sự kiện chung.
   - API: người không phải admin được tạo, sửa, xóa **chỉ sự kiện có `owner_member_id` = mình**. Sự kiện chung (không có owner hoặc do Ba quản lý) vẫn chỉ admin sửa.
2. **Người quen của tôi:** trang người quen hiện có, đưa vào đây.
3. **Ghi chú của tôi:** ghi chú mới mặc định `visibility = 'rieng'`; tick "Việc chung cả nhà" thì `ca_nha`. Danh sách và màn Hôm nay chỉ hiện ghi chú `ca_nha` hoặc của chính mình. Chỉ người tạo được sửa, xóa ghi chú riêng của mình; ghi chú chung ai cũng tick xong được.
4. **Thư tay:** **ai cũng viết** cho người khác trong nhà (không cho tự gửi cho mình). Có 2 danh sách: **Thư đã nhận** (đọc lại bất cứ lúc nào, kể cả lỡ ngày; thư chưa tới ngày thì KHÔNG hiện, giữ bất ngờ) và **Thư đã gửi** (xem người nhận đã mở chưa, sửa / xóa được khi chưa tới ngày). Màn Hôm nay: ngoài thư đúng ngày, nếu có thư đã tới ngày mà chưa mở thì hiện "Bạn có thư chưa đọc" dẫn vào hộp thư.
5. **Cài đặt của tôi:** chữ to (tự bật / tắt), màu của tôi (chọn 1 trong 8 màu), mã riêng 4 số (đặt, đổi, bỏ), Đổi người dùng.

## 4. Mã riêng 4 số (`members.pin_hash`, bcrypt)

- Chọn tên ở màn đăng nhập: người đó có `pin_hash` thì hỏi 4 số (bàn phím số, chữ to). Đúng mới vào.
- Sai 5 lần thì khóa 15 phút, đếm bằng bảng `login_attempts` với `key = 'pin:<member_id>'` (dùng lại cách của L2b).
- Ba (admin) ở Quản lý nhà có nút **"Xóa mã riêng"** cho từng người (khi quên), KHÔNG xem, KHÔNG đặt hộ mã.
- Màn đăng nhập ghi nhỏ dưới tên có mã: "🔒 có mã riêng" (biểu tượng ổ khóa, không dùng emoji nếu font không có).

## 5. Ba không xem được phần riêng của người khác

Rà MỌI API đọc dữ liệu (hôm nay, lịch tháng, sự kiện, người quen, ghi chú, thư tay, cron Zalo, .ics): mục riêng chỉ trả cho đúng chủ, **kể cả admin**. Thư tay chỉ người gửi và người nhận thấy.

## 6. Màu riêng trên Lịch tháng

Ngày riêng của mình chấm theo `members.color` của mình; ngày chung giữ màu theo loại. Dưới lịch có chú thích nhỏ màu.

## 7. Nhắc Zalo riêng

Dịp riêng của một người: gửi riêng người đó nếu có `zalo_chat_id`; chưa có thì không gửi đi đâu khác (không vào nhóm). Giữ nguyên chế độ thử `ZALO_DRY_RUN`.

## 8. Hướng dẫn

Claude đã sửa `content/huong-dan.md` cho khớp thiết kế mới (mục Của tôi, mã riêng, chữ to, thư tay cho mọi người). Anty chỉ đối chiếu nhãn nút sau khi làm, lệch thì sửa hướng dẫn cho khớp app và ghi BCAO.

## Kiểm (bắt buộc)

- Test mới về **quyền riêng tư** (dữ liệu thử 4 người): Ba KHÔNG thấy ngày riêng, người quen riêng, ghi chú riêng, thư của Mẹ gửi con; con KHÔNG sửa được sự kiện chung; Mẹ sửa được ngày riêng của Mẹ; thư chưa tới ngày không hiện ở hộp thư người nhận; PIN sai 5 lần bị khóa; đổi người dùng sang người có PIN phải nhập PIN.
- Test cũ đạt, `tsc` 0 lỗi, build sạch.
- Ảnh chụp 360px và 1280px: menu của Mẹ (chữ to) đầy đủ; trang Của tôi 5 thẻ; màn chọn tên có ổ khóa.
- Dữ liệu thật: không xóa, không đổi gì ngoài những cột SQL 03 đã thêm. Ghi chú cũ vẫn hiện cho cả nhà.
- Đưa lên Vercel, kiểm lại bản thật, `git commit`. Ghi `docs/bridge/BCAO_L4.md`.
