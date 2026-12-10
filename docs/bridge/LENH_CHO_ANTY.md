# LỆNH CHO ANTY - L4b: TRANG CHUNG "NHÀ MÌNH" + GHI CHÚ THẲNG VÀO NGÀY TRÊN LỊCH

Người soạn: Claude, 10/12/2026. L4 đã xong, Claude kiểm đạt (14/14 test, rà lại SQL lọc riêng tư ở sự kiện, ghi chú, người quen, thư tay). Lệnh L4 lưu ở `LENH_L4_da-xong.md`.
Trạng thái: **Thầy dán lệnh = duyệt** (gồm cả đưa lên Vercel). **Không cần SQL mới** (dùng bảng `family_posts`, `quick_notes` đã có).

## Vì sao

Thầy dùng thử: (1) muốn bấm một ngày trên Lịch tháng rồi ghi chữ vào ngày đó luôn, điện thoại cũng thấy; (2) vào tài khoản con thì không biết đâu là **trang chung của cả nhà**.

## 1. Ghi chú thẳng vào ngày trên Lịch tháng

- Bấm một ngày → khung ngày bên dưới có: danh sách dịp của ngày đó (như cũ) + **ghi chú của ngày đó** (riêng của mình và chung) + ô **"Ghi chú ngày này"** (chữ to, có gợi ý bấm micro bàn phím), công tắc **Chỉ mình tôi / Cả nhà thấy** (mặc định Chỉ mình tôi), nút **"Lưu ghi chú"**.
- Lưu vào `quick_notes` (`due_date` = ngày bấm, `member_id` = mình, `visibility` theo công tắc). Sửa, xóa được ghi chú của mình ngay trong khung ngày; ghi chú chung ai cũng tick xong được (giữ luật L4).
- Ô lịch có ghi chú: thêm dấu nhỏ (ví dụ chấm vuông hoặc biểu tượng tờ giấy) theo màu của người viết (ghi chú chung dùng màu chung), thêm vào chú thích màu dưới lịch.
- Ghi chú có ngày đã hiện ở màn Hôm nay đúng ngày (giữ như cũ).

## 2. Trang chung "Nhà mình" (`/nha-minh`), ai cũng xem

Chỉ hiện dữ liệu **chung** (`ca_nha`), không có phần riêng của ai:
1. **Dịp chung 30 ngày tới:** giỗ, cúng, lễ, sinh nhật người trong nhà; bấm vào mở thẻ dịp.
2. **Việc chung cả nhà:** ghi chú `ca_nha` chưa xong (có hạn và không hạn), thêm nhanh việc chung, tick xong; việc xong 7 ngày gần đây gom xuống dưới, gập lại.
3. **Bảng nhắn gia đình** (bảng `family_posts`, chỉ chữ, chưa làm ảnh): ô viết tối đa 500 ký tự, nút **Gửi**; danh sách mới nhất ở trên, mỗi lời nhắn có tên + màu người viết, thời gian ("2 giờ trước"); nút **tim** (lưu `hearts`), hiện tên người đã tim; người viết xóa được lời nhắn của mình. 30 lời nhắn gần nhất, có nút "Xem cũ hơn".
4. **Thành viên:** tên, màu, sinh nhật sắp tới của từng người (chỉ ngày tháng, không hiện năm sinh).
- API mới: `/api/nha-minh` (đọc), `/api/bang-nhan` (đọc, gửi, tim, xóa của mình). Kiểm đăng nhập, kiểm cùng `family_id`.

## 3. Menu mới

`Hôm nay` · `Nhà mình` · `Lịch tháng` · `Của tôi` · (chỉ Ba) `Quản lý nhà`.
- **Hướng dẫn** chuyển thành nút "?" + chữ "Hướng dẫn" ở đầu trang (máy tính) và thẻ "Hướng dẫn sử dụng" trong Của tôi (điện thoại), để thanh dưới điện thoại tối đa 5 nút.
- Màn Hôm nay: đổi lời chào đầu trang thành "Hôm nay của <tên>" cho rõ đây là màn riêng; thêm 1 dòng nhỏ "Xem chung cả nhà" dẫn tới Nhà mình. Nếu có lời nhắn mới trên Bảng nhắn chưa tim: hiện "Có N lời nhắn mới ở Nhà mình".

## 4. Đổi mã riêng (kiểm lại cho rõ)

Trong Của tôi > Cài đặt của tôi: **đổi mã phải nhập mã cũ** trước rồi mới nhập mã mới 2 lần; bỏ mã cũng phải nhập mã cũ. Nhãn ghi "Mã riêng 4 số (mật khẩu riêng)". Nếu L4 chưa làm đúng như vậy thì sửa.

## 5. Test quyền riêng tư ở mức API (bổ sung cho L4)

Test L4 đang kiểm các hàm `canViewEvent`, `canViewNote`... nhưng các API không gọi những hàm này (API tự lọc bằng SQL). Thêm test gọi **chính hàm xử lý của API** (hoặc truy vấn SQL thật trên dữ liệu thử) để chứng minh: Ba không lấy được ghi chú riêng, ngày riêng, người quen riêng, thư của Mẹ gửi con qua `/api/ghi-chu`, `/api/su-kien`, `/api/nguoi-quen`, `/api/thu-tay`, `/api/lich-thang`, `/api/nha-minh`. Hoặc cho API dùng chung các hàm kiểm quyền đó, rồi test.

## 6. Hướng dẫn

Claude đã sửa `content/huong-dan.md`: mục 4 (Hôm nay và trang Nhà mình), mục 6 (ghi chú thẳng vào ngày), mục 8e (đổi mã riêng). Anty đối chiếu nhãn nút sau khi làm, lệch thì sửa cho khớp app và ghi BCAO. Trang Hướng dẫn đọc được 12 mục như cũ.

## Kiểm

- Test cũ + test mới đạt, `tsc` 0 lỗi, build sạch, không tràn ngang ở 360px (Lịch tháng có khung ghi chú, Nhà mình, menu 5 nút của Ba với chữ to).
- Không đổi dữ liệu thật ngoài việc người dùng tự thêm. Dữ liệu thử dùng trong test không ghi vào cơ sở dữ liệu thật (hoặc xóa sạch sau khi thử, ghi BCAO số dòng đã xóa).
- Đưa lên Vercel, kiểm bản thật, `git commit`. Ghi `docs/bridge/BCAO_L4b.md`.
