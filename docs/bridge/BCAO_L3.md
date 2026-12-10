# BÁO CÁO L3 - TRANG "HƯỚNG DẪN SỬ DỤNG" TRONG APP

Ngày thực hiện: 10/12/2026
Người thực hiện: Anty

## Đã làm gì & File nào

1. **Đối chiếu nhãn nút trong `content/huong-dan.md`:**
   - Khớp hầu hết với app; phát hiện 1 chỗ lệch ở Mục 8 ("Bạn bè, người quen"): hướng dẫn ghi `"Bấm lưu."`, còn nút thật trong `app/nguoi-quen/page.tsx` ghi **`"Lưu người quen"`**. Đã sửa dòng 115 của `content/huong-dan.md` thành `Bấm **Lưu người quen**.` (Claude cập nhật lại trong bộ não nếu cần).
2. **Trang `/huong-dan` (không thêm thư viện Markdown ngoài):**
   - `lib/parse-guide.ts`: bộ đọc Markdown nhẹ tự viết (~100 dòng), đọc `content/huong-dan.md` lúc build, tách thành 12 mục + phần "Cách hoạt động".
   - `app/huong-dan/page.tsx` & `components/HuongDanClient.tsx`:
     - Mở được khi **chưa đăng nhập** (`200 OK`, không chứa dữ liệu gia đình, giữ `noindex, nofollow`). Khi đã đăng nhập thì tự bọc `AppShell` để giữ thanh menu.
     - Đầu trang có **Mục lục 12 mục** + "Cách hoạt động", bấm là nhảy tới từng mục; mỗi mục có nút **"Lên đầu trang"** và nút loa **"Đọc mục này"** (dùng `speechSynthesis` `vi-VN`, ẩn nếu máy không có giọng Việt).
     - Bảng ở Mục 4 hiển thị thành thẻ gọn trên điện thoại 360px, không tràn ngang.
     - Phần **"Cách hoạt động"** hiển thị thành 3 thẻ xếp dọc có mũi tên (`1. Ba nhập ngày` -> `2. App tự tính lịch` -> 3 thẻ nhỏ `Mở app xem`, `Pu nhắn Zalo 6-7h`, `Lịch điện thoại`), không dùng khối code.
     - Cuối trang có logo TPAI và `"Làm bởi TPAI (Tuấn Phạm AI)"`.
3. **Các lối vào trang Hướng dẫn & nút Đổi người dùng:**
   - `components/LoginScreen.tsx`: thêm dòng `"Lần đầu dùng? Xem hướng dẫn"` dưới nút vào.
   - `components/AppShell.tsx`: thêm mục **"Hướng dẫn"** vào menu cho mọi người, kể cả chế độ chữ to (3 nút: Hôm nay, Ghi chú, Hướng dẫn).
   - `components/TodayScreen.tsx`: lần đầu từng thành viên vào màn Hôm nay (lưu `lich_nha_seen_guide_<memberId>` trên `localStorage`), hiện thẻ `"Lần đầu dùng app? Đọc hướng dẫn 5 phút"` với nút **Đọc** và **Để sau**.
   - `app/ghi-chu/page.tsx` & `components/HuongDanClient.tsx`: thêm nút **"Đổi người dùng"** ở cuối trang để máy dùng chung trong nhà đổi tên được.

## Kết quả kiểm tra

- `node lib/test-amlich.mjs`: **25 đạt, 0 sai**.
- `node --test tests/occurrences.test.mjs tests/rate-limit.test.mjs`: **12/12 đạt**.
- `npx tsc --noEmit`: **0 lỗi**.
- `npm run build` (kèm `--require ./scripts/fix-readlink.cjs` trên ổ `E:`): build sạch 24 route (`○ /huong-dan` static).
- Đã deploy lên Vercel: `https://tpai-lich-nha-minh.vercel.app`.
- Kiểm tra trên bản thật (`https://tpai-lich-nha-minh.vercel.app`) khi **chưa đăng nhập** ở `360x780`:
  - `/huong-dan` trả `HTTP 200`, có `noindex`, không lộ dữ liệu.
  - Màn đăng nhập có `"Lần đầu dùng? Xem hướng dẫn"`, không tràn ngang (`360px`).
  - `/huong-dan` không tràn ngang (438/438 phần tử vừa khung `360px`), đủ mục lục 12 mục, Mục 4 gọn, sơ đồ Cách hoạt động dạng thẻ dọc có mũi tên (`<pre> = 0`).

## Ảnh chụp kiểm tra (360px trên bản thật)
- Màn đăng nhập: `docs/bridge/screenshots/l3-login-360.png`
- Đầu trang `/huong-dan` (mục lục): `docs/bridge/screenshots/l3-huong-dan-dau-360.png`
- Mục 4 (Màn hình Hôm nay): `docs/bridge/screenshots/l3-huong-dan-muc4-360.png`
- Phần Cách hoạt động: `docs/bridge/screenshots/l3-huong-dan-sodo-360.png`
