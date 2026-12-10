# BÁO CÁO GIAI ĐOẠN 1 (L1) - APP "TPAI LỊCH NHÀ MÌNH"

Ngày thực hiện: 10/12/2026
Người thực hiện: Anty

## Tóm tắt kết quả các bước

### Bước 1 - Khung dự án Next.js, Tailwind và PWA
- Đã dựng khung Next.js 15 (App Router, TypeScript) + Tailwind CSS v4 + font Inter (tiếng Việt).
- Đã cấu hình PWA (`public/manifest.json`, `public/sw.js`, logo TPAI ở `public/tpai-logo-horizontal-light.svg`, icon từ `assets/tpai-logo-primary-light.png`).
- Bảng màu ấm: nền kem `#FFF8EC`, thẻ `#FFFDF8`, chữ nâu đậm `#3B2A1A`, đỏ trầm `#9B1C1C`, cam `#C2410C`, vàng `#A16207`, xanh `#166534`.
- Ghi chú môi trường Windows ổ `E:\`: khi chạy `next build` trên ổ đĩa này gặp lỗi hệ thống `EISDIR: illegal operation on a directory, readlink`. Đã thêm `scripts/fix-readlink.cjs` (chuyển `EISDIR` thành `EINVAL` khi build trên máy Windows; không ảnh hưởng khi deploy lên Vercel/Linux).

### Bước 2 - Cơ sở dữ liệu và dữ liệu mẫu / dữ liệu thật
- Đã kiểm tra kết nối `DATABASE_URL` qua `scripts/check-db.mjs`: kết nối thành công tới schema `lich_nha` (đủ 20 bảng).
- Đã viết `lib/seed-helper.mjs`, `scripts/seed.mjs` (nạp `seed/du-lieu-mau.json` + 64 câu từ `seed/kho-loi-chuc.json`, mã gia đình mẫu `246810`), và `scripts/seed-that.mjs` (nạp `seed/du-lieu-that.json` với mã gia đình tạm `200505` — Thầy đổi lại trong Cài đặt).
- Kết quả chạy `scripts/seed.mjs`:
  - Đã nạp "Nhà Mẫu": 64 lời chúc, 292 lần sự kiện.
  - Ca kiểm 1: Út chỉ thấy `Cô Mẫu Tư hàng xóm (ca_nha)`, không thấy người quen `rieng` của Ba.
  - Ca kiểm 3: Ông Nội mất 10/6 nhuận 2025 -> giỗ vào `2026-07-23 (10/6 âm)`.
  - Ca kiểm 4: Bà Nội năm 2027 tròn 80 tuổi mụ.
- Kết quả chạy `scripts/seed-that.mjs` (chỉ in số liệu kiểm chứng):
  - Đã nạp 64 lời chúc, 229 lần sự kiện.
  - Ngày 10/12/2026: `21 năm 209 ngày`.
  - Ngày 15/05/2030: có 1 sự kiện đúng ngày.

### Bước 3 - Đăng nhập mã gia đình 6 số
- Files: `lib/auth.ts`, `components/LoginScreen.tsx`, `app/api/auth/verify-code/route.ts`, `app/api/auth/select-member/route.ts`, `app/api/auth/logout/route.ts`, `app/api/auth/me/route.ts`.
- Khóa 15 phút sau 5 lần nhập sai mã; lưu cookie `httpOnly` 1 năm (`lich_nha_session`), bảng `devices` giữ bản băm SHA-256.

### Bước 4 - Sinh lịch và kiểm thử tự động (TDD)
- Files: `lib/lich-logic.mjs`, `lib/occurrences.mjs`, `tests/occurrences.test.mjs`.
- Đủ các quy tắc: cúng hằng tháng (mùng 1, Rằm, cuối tháng 29/30, đủ 13 lần mùng 1 năm nhuận), giỗ 30 tháng thiếu dời ngày 29/mùng 1 sau kèm `lunar_label`, giỗ tháng nhuận sang tháng thường, cúng tiên thường, tiết khí (Thanh Minh), mốc 7/49/100 ngày tính cả ngày mất, chép danh sách việc từ lần gần nhất (bỏ tick, giữ note) hoặc dùng `checklist_mau`.
- Kiểm thử:
  - `node lib/test-amlich.mjs`: **25 đạt, 0 sai**.
  - `node --test tests/occurrences.test.mjs`: **7/7 đạt** (bao gồm 60 ngày liên tiếp không lặp câu chúc, Út không thấy `yeu_thuong`, tính 21 năm 209 ngày).

### Bước 5 - 7 màn hình và quyền xem
- Đã xây dựng đủ 7 màn hình:
  1. **Hôm nay** (`app/page.tsx`, `components/TodayScreen.tsx`, `app/api/hom-nay/route.ts`, `lib/weather.ts`): lời chúc / thư tay hẹn ngày (tự đánh dấu `opened_at`), nút loa "Đọc cho tôi nghe" (`speechSynthesis` `vi-VN`, tự ẩn nếu máy không có giọng Việt), ngày dương/âm/Can Chi, thời tiết Open-Meteo (đệm 3 tiếng, ẩn khi lỗi mạng), đếm ngày bên nhau & đếm ngược Tết, thẻ màu dịp 3 ngày tới, việc vặt hôm nay, lưu đệm `localStorage` để mở được khi mất mạng.
  2. **Thẻ dịp** (`app/dip/[id]/page.tsx`, `app/api/occurrences/[id]/...`): xem thông tin, nơi làm, món người mất thích, tick việc (gạch ngang, chuyển xuống dưới), thêm việc, nút "Đã cúng xong".
  3. **Lịch tháng** (`app/lich-thang/page.tsx`, `app/api/lich-thang/route.ts`): lưới tháng dương có ngày âm nhỏ và chấm màu.
  4. **Sự kiện** (`app/su-kien/page.tsx`, `app/api/su-kien/...`): dành cho quản trị, thêm/sửa/bật-tắt sự kiện, xem trước các năm tới, tự sinh lịch 24 tháng.
  5. **Bạn bè, người quen** (`app/nguoi-quen/page.tsx`, `app/api/nguoi-quen/...`, `app/api/tags/route.ts`): lọc nhãn, tìm tên, sinh nhật tháng này, thêm nhãn mới, nút "Soạn lời chúc" chép mẫu câu. **Lọc quyền xem bắt buộc ở máy chủ** (`visibility = 'ca_nha' OR owner_member_id = member.id`).
  6. **Ghi chú việc vặt** (`app/ghi-chu/page.tsx`, `app/api/ghi-chu/...`): chế độ chữ to không có nút xóa.
  7. **Cài đặt** (`app/cai-dat/page.tsx`, `app/api/cai-dat/route.ts`) & **Thư tay** (`app/thu-tay/page.tsx`, `app/api/thu-tay/...`): cấu hình phong tục, `zalo_chat_id`, chữ to, đổi mã gia đình, đường dẫn `.ics`, nhật ký nhắc Zalo, bộ đếm 300 tin/tháng, logo TPAI + dòng "Làm bởi TPAI (Tuấn Phạm AI)".

### Bước 6 & Bước 0 - Nhắc qua Zalo
- Đã viết `lib/zalo.mjs`, `app/api/cron/nhac/route.ts`, `vercel.json` (`0 23 * * *` = 06:00 VN).
- Đã viết sẵn `scripts/thu-zalo.mjs` cho Bước 0.
- Tách riêng tin nhóm (`visibility = 'ca_nha'`, không dùng `yeu_thuong`) và tin riêng (`visibility = 'rieng'`), tự cắt tin > 2.000 ký tự, giới hạn tin phụ khi vượt 300 tin/tháng, ghi `reminder_log`.

### Bước 7 - Đường dẫn lịch `.ics`
- File: `app/api/ics/[ics_token]/route.ts`.
- Chỉ xuất sự kiện `ca_nha` 24 tháng tới, kèm `VALARM` nhắc trước 1 ngày.

## Lệnh kiểm đã chạy (đều đạt)
- `node lib/test-amlich.mjs`: 25/25 đạt.
- `node --test tests/occurrences.test.mjs`: 7/7 đạt.
- `npx tsc --noEmit`: 0 lỗi.
- `npm run build` (với `--require ./scripts/fix-readlink.cjs` trên ổ E): build sạch toàn bộ 23 route.
- `node --env-file=.env.local scripts/smoke-test.mjs`: kiểm thử HTTP end-to-end trên server thật (cổng 3011) đạt cả 5 mục (login Út, lời chúc không có `yeu_thuong`, người quen không lộ mục riêng của Ba, `/api/cron/nhac` dry-run, `/api/ics/[ics_token]` trả 200 hợp lệ).

## Chỗ chưa xong / Việc Thầy làm tiếp ở máy nhà
1. **Bước 0 (tối nay ở máy nhà):** điền `ZALO_BOT_TOKEN`, `ZALO_FAMILY_CHAT_ID`, `ZALO_OWNER_CHAT_ID` vào `.env.local`, chạy `npm run test:zalo` (`node --env-file=.env.local scripts/thu-zalo.mjs`) để kiểm tra Pu gửi được vào nhóm gia đình và tin riêng.
2. Khi đã nhận được tin thử, đổi `ZALO_DRY_RUN=0` và cập nhật `zalo_chat_id` trong màn hình **Cài đặt** của app.
3. Thử nghiệm giao diện thực tế trên điện thoại (iPhone/Android) để cài ra màn hình chính (PWA) và test nút đọc tiếng Việt trên máy bà xã.
4. Khi Thầy duyệt xong mới đẩy lên GitHub và deploy Vercel.

---

## Cập nhật sau L4b (10/12/2026 - Tối ưu giao diện theo góp ý của Thầy)

### 1. Sửa màn hình Cài đặt của tôi (`components/cua-toi/MySettingsTab.tsx`)
- **Chữ to & Màu hiển thị:** Bấm chọn là tự động lưu ngay lập tức, hiện nhãn xanh `Đã lưu` ngay tại góc khối đó, bỏ nút lưu thừa ở cuối trang.
- **Mã riêng 4 số:** Thu gọn giao diện theo trạng thái rõ ràng:
  - Khi chưa bật: chỉ hiện nút **Đặt mã riêng 4 số**.
  - Khi đã bật: đóng các ô nhập lại, hiện hộp xanh lá **"Tài khoản của bạn đã được khóa bằng mã riêng 4 số"** kèm 2 nút **Đổi mã khác** và **Tắt mã riêng** để tránh hiểu nhầm là chưa lưu.
  - Mọi thao tác lưu có trạng thái `Đang lưu...` và thông báo ngay trong khối Mã riêng.

### 2. Kiểm thử sau chỉnh sửa
- `node lib/test-amlich.mjs`: **25 đạt, 0 sai**.
- `node --test tests/occurrences.test.mjs tests/rate-limit.test.mjs tests/privacy.test.mjs`: **14 đạt, 0 sai**.
- `npx tsc --noEmit`: 0 lỗi.
- `npm run build` (`NODE_OPTIONS='--require ./scripts/fix-readlink.cjs'`): build sạch 30/30 route.
- Đẩy code lên GitHub và deploy production lên Vercel theo lệnh Thầy.
