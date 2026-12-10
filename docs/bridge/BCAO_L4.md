# BÁO CÁO L4 - KHÔNG GIAN RIÊNG CHO TỪNG NGƯỜI + CHỮ TO KHÔNG BỚT MENU

Ngày thực hiện: 10/12/2026
Người thực hiện: Anty
Đường dẫn Production: https://tpai-lich-nha-minh.vercel.app

## Đã kiểm tra điều kiện SQL 03
- Đã xác nhận trong schema `lich_nha`: `members` có `pin_hash`, `color`; `quick_notes` có `visibility`. Không xóa hay đổi dữ liệu thật.

## Các việc đã làm & File nào

1. **Chữ to chỉ là chữ to + Menu mới (`components/AppShell.tsx`):**
   - Bỏ điều kiện ẩn menu khi `big_text = true`: người bật chữ to vẫn thấy thanh menu đầy đủ trên cả điện thoại và máy tính.
   - Menu mới: `Hôm nay` (`/`), `Lịch tháng` (`/lich-thang`), `Của tôi` (`/cua-toi`), `Hướng dẫn` (`/huong-dan`), và (chỉ Ba/admin) `Quản lý nhà` (`/quan-ly-nha`).
   - Điện thoại: thanh dưới dùng lưới 4 cột (hoặc 5 cột với Ba), vừa khít `360px` không tràn ngang.
   - Giữ hoạt động toàn bộ đường dẫn cũ (`/su-kien`, `/cai-dat`, `/nguoi-quen`, `/ghi-chu`, `/thu-tay`), không có trang 404.

2. **Trang `/cua-toi` (5 thẻ cho mọi thành viên) & `/quan-ly-nha` (cho Ba):**
   - `app/cua-toi/page.tsx` gồm 5 thẻ:
     1. `components/cua-toi/MyEventsTab.tsx`: Ngày riêng của tôi (Sinh nhật, Kỷ niệm, Việc lặp / Khác; âm/dương; hằng năm / hằng tháng / một lần; mặc định `rieng`, có công tắc "Cả nhà thấy"; dùng `VnDateInput`).
     2. `components/cua-toi/MyContactsTab.tsx`: Người quen của tôi.
     3. `components/cua-toi/MyNotesTab.tsx`: Ghi chú của tôi (mặc định `rieng`, tick "Việc chung cả nhà" -> `ca_nha`).
     4. `components/cua-toi/MyLettersTab.tsx`: Thư tay cho mọi người (viết cho người khác trong nhà, không tự gửi cho mình; 2 danh sách **Thư đã nhận** đã tới ngày và **Thư đã gửi** có sửa/xóa khi chưa tới ngày).
     5. `components/cua-toi/MySettingsTab.tsx`: Cài đặt của tôi (tự bật/tắt Chữ to, chọn 1 trong 8 màu trên Lịch tháng, đặt/đổi/bỏ mã riêng 4 số, Đổi người dùng).
   - `app/quan-ly-nha/page.tsx` (`components/quan-ly/FamilyEventsTab.tsx`, `components/quan-ly/FamilySettingsTab.tsx`): 2 thẻ **Sự kiện chung** và **Cài đặt gia đình** (có nút **"Xóa mã riêng"** cho từng thành viên có PIN, Ba không xem và không đặt hộ PIN).

3. **Mã riêng 4 số (`members.pin_hash`) & Quyền riêng tư tuyệt đối:**
   - `lib/auth.ts`, `app/api/auth/verify-code/route.ts`, `app/api/auth/select-member/route.ts`, `components/LoginScreen.tsx`:
     - Hiện biểu tượng ổ khóa + `"có mã riêng"` dưới tên thành viên có `pin_hash`.
     - Chọn tên có PIN -> hỏi mã 4 số; sai 5 lần khóa 15 phút trong `lich_nha.login_attempts` với `key = 'pin:<member_id>'`.
   - Rà toàn bộ API (`hom-nay`, `lich-thang`, `su-kien`, `nguoi-quen`, `ghi-chu`, `thu-tay`, `cron/nhac`, `ics`): mục riêng chỉ trả cho đúng chủ nhân, **kể cả admin cũng không xem, sửa, xóa được phần riêng của người khác**.

4. **Hôm nay & Lịch tháng:**
   - `app/api/hom-nay/route.ts`, `components/TodayScreen.tsx`: lọc ghi chú `ca_nha` hoặc của mình; thêm dòng `"Bạn có N thư chưa đọc"` dẫn vào `/cua-toi?tab=thu-tay`.
   - `app/api/lich-thang/route.ts`, `app/lich-thang/page.tsx`: chấm ngày riêng theo `members.color` của chính mình, kèm chú thích màu bên dưới lịch.

5. **Đối chiếu `content/huong-dan.md`:**
   - Sửa 2 nhãn nút ở Mục 8a cho khớp app: `"Bấm **Thêm**"` -> `"Bấm **Thêm ngày riêng**"`, `"Bấm lưu."` -> `"Bấm **Lưu ngày riêng**."`.

## Kết quả kiểm tra

- `node lib/test-amlich.mjs`: **25 đạt, 0 sai**.
- `node --test tests/occurrences.test.mjs tests/rate-limit.test.mjs tests/privacy.test.mjs`: **14/14 đạt** (bao gồm test quyền riêng tư 4 thành viên và test khóa PIN 4 số).
- `npx tsc --noEmit`: **0 lỗi**.
- `npm run build` (kèm `--require ./scripts/fix-readlink.cjs` trên ổ `E:`): build sạch 27 route.
- Đã deploy lên Vercel: `https://tpai-lich-nha-minh.vercel.app` (tất cả 10 đường dẫn cũ và mới đều trả `200`, API chưa đăng nhập đều chặn `401`).
- Lưu ý về ảnh chụp giao diện đã đăng nhập: vì cơ sở dữ liệu thật hiện chỉ còn gia đình thật của Thầy (đã xóa Nhà Mẫu theo L2), em không chụp ảnh màn hình dữ liệu thật vào báo cáo để giữ bảo mật gia đình; Thầy kiểm tra trực tiếp bằng tài khoản thật trên `http://localhost:3000` hoặc `https://tpai-lich-nha-minh.vercel.app`.
