# BÁO CÁO L4b - TRANG CHUNG "NHÀ MÌNH" + GHI CHÚ THẲNG VÀO NGÀY TRÊN LỊCH

Ngày thực hiện: 10/12/2026
Người thực hiện: Anty
Đường dẫn Production: https://tpai-lich-nha-minh.vercel.app

## Các việc đã làm & File nào

1. **Ghi chú thẳng vào ngày trên Lịch tháng (`app/api/lich-thang/route.ts`, `app/lich-thang/page.tsx`):**
   - Bấm vào bất kỳ ngày nào trên Lịch tháng -> khung ngày bên dưới hiện cả dịp của ngày đó + danh sách **Ghi chú ngày này** (riêng của mình và chung cả nhà) + ô nhập **"Ghi chú ngày này"** (gợi ý micro bàn phím), công tắc **Chỉ mình tôi / Cả nhà thấy** (mặc định Chỉ mình tôi), nút **"Lưu ghi chú"**.
   - Sửa, xóa trực tiếp ghi chú của chính mình ngay trong khung ngày; ghi chú chung ai cũng tick xong được.
   - Ô lịch có ghi chú hiện chấm vuông nhỏ theo màu người viết (ghi chú chung dùng màu chung `#6B5340`), có thêm vào chú thích màu dưới lịch.

2. **Trang chung "Nhà mình" (`/nha-minh`):**
   - `app/api/nha-minh/route.ts`, `app/api/bang-nhan/route.ts`, `app/api/bang-nhan/[id]/route.ts`, `app/nha-minh/page.tsx`.
   - Chỉ hiện dữ liệu chung (`ca_nha`):
     1. **Bảng nhắn gia đình:** ô viết tối đa 500 ký tự, nút **Gửi**, nút **Tim** (lưu `hearts`, hiện tên người đã tim), người viết xóa được lời nhắn của mình, nút **Xem cũ hơn** (mỗi lần 30 tin).
     2. **Dịp chung 30 ngày tới:** bấm mở thẻ dịp.
     3. **Việc chung cả nhà:** thêm nhanh việc chung, tick xong, mục **Đã xong 7 ngày gần đây** gập lại ở dưới.
     4. **Thành viên trong nhà:** tên, màu và sinh nhật sắp tới (chỉ ngày tháng, không hiện năm sinh).

3. **Menu mới & màn Hôm nay (`components/AppShell.tsx`, `app/cua-toi/page.tsx`, `app/api/hom-nay/route.ts`, `components/TodayScreen.tsx`):**
   - Menu mới: `Hôm nay` · `Nhà mình` · `Lịch tháng` · `Của tôi` · (chỉ Ba) `Quản lý nhà`. Thanh dưới điện thoại tối đa 5 nút, vừa khít `360px`.
   - **Hướng dẫn:** nút `? Hướng dẫn` ở đầu trang trên máy tính và thẻ `"Hướng dẫn sử dụng"` ở cuối trang `Của tôi` trên điện thoại.
   - Màn Hôm nay: đổi lời chào thành `"Hôm nay của <tên>"` + link `"Xem chung cả nhà"`; thêm thông báo `"Có N lời nhắn mới ở Nhà mình"` khi có lời nhắn mới chưa tim.

4. **Đổi/bỏ mã riêng 4 số phải nhập mã cũ (`app/api/cua-toi/settings/route.ts`, `components/cua-toi/MySettingsTab.tsx`):**
   - Đổi nhãn thành `"Mã riêng 4 số (mật khẩu riêng)"`.
   - Khi đã có mã riêng: bắt buộc nhập đúng **Mã riêng cũ (4 số)** mới được đổi (nhập mã mới 2 lần) hoặc bấm **Bỏ mã riêng**; sai mã cũ chờ 1 giây và báo lỗi.

5. **Test quyền riêng tư mức API thật (`scripts/test-api-privacy.mjs`):**
   - Chạy chính các câu truy vấn SQL của 6 API (`/api/ghi-chu`, `/api/su-kien`, `/api/nguoi-quen`, `/api/thu-tay`, `/api/lich-thang`, `/api/nha-minh`) trên một gia đình thử tạm thời: **7/7 đạt** (Ba admin nhận `0` dòng đối với mọi mục riêng của Mẹ và thư Mẹ gửi Con; Mẹ lấy được đủ đồ riêng).
   - Dữ liệu thử đã được xóa sạch ngay trong `finally`: `Đã xóa sạch 1 gia đình thử tạm thời (cascade toàn bộ bảng con).`

6. **Đối chiếu `content/huong-dan.md`:**
   - Đã đối chiếu toàn bộ Mục 4, Mục 6, Mục 8e với nhãn nút thật trên app (`Ghi chú ngày này`, `Chỉ mình tôi`, `Cả nhà thấy`, `Lưu ghi chú`, `Nhà mình`, `Mã riêng 4 số (mật khẩu riêng)`): khớp hoàn toàn.

## Kết quả kiểm tra

- `node lib/test-amlich.mjs`: **25 đạt, 0 sai**.
- `node --test tests/occurrences.test.mjs tests/rate-limit.test.mjs tests/privacy.test.mjs`: **14/14 đạt**.
- `node --env-file=.env.local scripts/test-api-privacy.mjs`: **7/7 đạt**, đã xóa sạch 1 gia đình thử tạm thời.
- `npx tsc --noEmit`: **0 lỗi**.
- `npm run build` (kèm `--require ./scripts/fix-readlink.cjs` trên ổ `E:`): build sạch 30 route.
- Đã deploy lên Vercel: `https://tpai-lich-nha-minh.vercel.app` (tất cả trang `/`, `/nha-minh`, `/lich-thang`, `/cua-toi`, `/quan-ly-nha`, `/huong-dan` trả `200`; `/api/nha-minh`, `/api/bang-nhan` khi chưa đăng nhập trả `401`).
