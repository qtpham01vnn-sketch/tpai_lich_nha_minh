# LỆNH CHO ANTY - L3: TRANG "HƯỚNG DẪN SỬ DỤNG" TRONG APP

Người soạn: Claude, 10/12/2026. Thầy muốn có hướng dẫn trên app để mọi người đọc trước khi dùng. Lệnh L2b (đã xong, Claude kiểm đạt) lưu ở `LENH_L2b_da-xong.md`.
Trạng thái: **Thầy dán lệnh = duyệt** (gồm cả đưa lên Vercel).

## Nội dung (Claude đã viết, KHÔNG tự đổi ý)

`content/huong-dan.md`: 12 mục + phần "Cách hoạt động". Được sửa lỗi chính tả, cách trình bày; muốn đổi nội dung thì ghi vào BCAO để Claude sửa ở bộ não. Đối chiếu nhãn nút trong hướng dẫn với nút thật trong app; chỗ nào lệch (ví dụ tên nút lưu ở trang Người quen) thì sửa **hướng dẫn** cho khớp app và ghi vào BCAO.

## Làm

1. **Trang `/huong-dan`** đọc `content/huong-dan.md` lúc build (không thêm thư viện nặng; nếu cần thư viện đọc Markdown thì dùng loại nhỏ, phổ biến, ghi tên vào BCAO).
   - Chữ to theo app (tối thiểu 18px, chế độ chữ to 20px), màu ấm như app, bảng hiển thị gọn trên điện thoại 360px (không tràn ngang).
   - Đầu trang có **mục lục 12 mục**, bấm là nhảy tới mục đó; mỗi mục có nút "Lên đầu trang".
   - Mỗi mục có nút loa nhỏ **"Đọc mục này"** (dùng cách đọc to đang có ở màn Hôm nay; máy không có giọng Việt thì ẩn).
   - Phần "Cách hoạt động" (sơ đồ chữ trong khối code): KHÔNG hiện dạng khối code trên điện thoại. Vẽ lại thành 3 thẻ đơn giản xếp dọc có mũi tên: "Ba nhập ngày" → "App tự tính lịch" → 3 thẻ nhỏ "Mở app xem", "Pu nhắn Zalo 6-7h", "Lịch điện thoại (không bắt buộc)".
   - Cuối trang: logo TPAI và "Làm bởi TPAI (Tuấn Phạm AI)".
2. **Mở được khi CHƯA đăng nhập** (để người mới đọc trước). Trang không chứa dữ liệu gia đình, không gọi API cần đăng nhập. Vẫn `noindex`.
3. **Chỗ vào trang:**
   - Màn đăng nhập: dòng chữ to dưới nút vào "Lần đầu dùng? **Xem hướng dẫn**".
   - Menu: thêm mục **"Hướng dẫn"** cho MỌI người, kể cả chế độ chữ to (Mẹ đang chỉ có Hôm nay, Ghi chú: thêm Hướng dẫn thành 3 nút, vẫn không tràn ở 360px).
   - Lần đầu một người vào màn Hôm nay (mỗi thành viên, lưu trên máy): hiện thẻ nhỏ "Lần đầu dùng app? Đọc hướng dẫn 5 phút" có nút **Đọc** và nút **Để sau**; bấm một trong hai thì không hiện lại.
4. **Người không phải quản trị** hiện chưa có nút đổi người dùng / đăng xuất (chỉ có ở Cài đặt của Ba). Thêm nút nhỏ "Đổi người dùng" ở cuối trang Hướng dẫn và cuối trang Ghi chú, để máy dùng chung trong nhà đổi tên được.

## Kiểm

- `tsc` 0 lỗi, test cũ đạt, build sạch.
- Ảnh chụp ở 360px: đầu trang Hướng dẫn (mục lục), mục 4 (bảng), phần Cách hoạt động; màn đăng nhập có dòng "Xem hướng dẫn"; menu chữ to có 3 nút.
- Mở `/huong-dan` khi chưa đăng nhập: 200, không lộ dữ liệu.
- Đưa lên Vercel (`vercel deploy --prod`), kiểm lại trên bản thật, `git commit`.
- Ghi `docs/bridge/BCAO_L3.md`.
