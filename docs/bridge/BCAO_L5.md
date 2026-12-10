# BÁO CÁO GIAI ĐOẠN 5 (L5) - GHI RÕ TÊN TỪNG DỊP CÚNG HẰNG THÁNG

Ngày thực hiện: 10/12/2026
Người thực hiện: Anty

## Đã làm

1. **Hàm dùng chung trong `lib/lich-logic.mjs`:**
   - `tenDipHienThi(occurrence, event, settings)`:
     - Với `kind = 'cung_thang'`, đổi tên theo ngày âm của lần đó:
       - Ngày âm 1 -> `"Mùng 1 tháng <X>"`
       - Ngày âm = `ram_day` (14 hoặc 15) -> `"Rằm tháng <X>"`
       - Ngày cuối tháng (29 hoặc 30) -> `"Cúng cuối tháng <X>"`
       - Tháng 1 = `Giêng`, tháng 12 = `Chạp`, tháng nhuận thêm `"nhuận"` (ví dụ `"Rằm tháng 6 nhuận"`).
     - Sự kiện loại khác giữ nguyên tên gốc.
   - `filterMonthlyOverlappingLe(items)`:
     - Nếu cùng ngày có sự kiện lễ (`kind = 'le'`), ẩn thẻ cúng hằng tháng (`kind = 'cung_thang'`) của ngày đó để chỉ hiện thẻ lễ (trên Lịch tháng chỉ hiện 1 chấm).

2. **Áp dụng đồng bộ tại 6 nơi + giao diện Nhà mình:**
   - `app/api/hom-nay/route.ts` (Dịp trong 3 ngày tới)
   - `app/api/nha-minh/route.ts` và `app/nha-minh/page.tsx` (Dịp chung 30 ngày tới, bổ sung hiển thị `Nơi làm: ...` từ `e.location`)
   - `app/api/lich-thang/route.ts` (Lịch tháng và khung chi tiết ngày)
   - `app/api/occurrences/[id]/route.ts` (Thẻ dịp `/dip/[id]`)
   - `app/api/cron/nhac/route.ts` (Tin nhắn Zalo buổi sáng)
   - `app/api/ics/[ics_token]/route.ts` (Lịch `.ics`)
   - Trang Quản lý nhà vẫn giữ 1 thẻ sự kiện gốc `"Cúng mùng 1, Rằm, cuối tháng"`.

## Kiểm thử (đều đạt)

- `node lib/test-amlich.mjs`: **25 đạt, 0 sai**.
- `node --test tests/occurrences.test.mjs tests/rate-limit.test.mjs tests/privacy.test.mjs`: **16 đạt, 0 sai** (gồm test mới cho `"Rằm tháng 11"`, `"Cúng cuối tháng 11"`, `"Mùng 1 tháng Chạp"`, `"Rằm tháng 6 nhuận"`, và ẩn trùng Rằm tháng Giêng 2027).
- `node --env-file=.env.local scripts/test-api-privacy.mjs`: **7/7 đạt**.
- `npx tsc --noEmit`: **0 lỗi**.
- `npm run build` (`NODE_OPTIONS='--require ./scripts/fix-readlink.cjs'`): build sạch **30/30 route**.
- Kiểm tra dữ liệu thật 30 ngày tới từ Supabase:
  - `2026-12-11`: `Giỗ Cô 6` (`3/11 âm`, `Cẩm Đường`)
  - `2026-12-13`: `Giỗ Ông Cố` (`5/11 âm`, `Cẩm Đường`)
  - `2026-12-23`: `Rằm tháng 11` (`15/11 âm`)
  - `2027-01-07`: `Cúng cuối tháng 11` (`30/11 âm (cuối tháng)`)
  - `2027-01-08`: `Mùng 1 tháng Chạp` (`1/12 âm`)
- Ghi chú kiểm trình duyệt: `http://localhost:3000` đã chạy bản build mới, nhưng vì mã gia đình thật đã được Thầy đổi khỏi mã tạm `200505` nên trình duyệt dừng ở màn hình đăng nhập để giữ bảo mật. Thầy mở `https://tpai-lich-nha-minh.vercel.app` hoặc `http://localhost:3000/nha-minh` bằng mã gia đình của Thầy để xem trực tiếp.

## Sửa lỗi phát sinh sau khi Thầy kiểm tra (10/12/2026)

- **Lỗi trống trang Nhà mình & Lịch tháng:** Do 4 API (`nha-minh`, `lich-thang`, `occurrences/[id]`, `ics/[ics_token]`) truy vấn nhầm bảng `lich_nha.family_settings` (không tồn tại) thay vì dùng sẵn `session.family.settings` (từ `lich_nha.families`). Đã sửa toàn bộ 4 API dùng đúng `session.family.settings` (và `families.settings` ở `.ics`).
- **Tối ưu tốc độ chuyển tab:** Cập nhật `components/AuthGuard.tsx` đệm phiên đăng nhập trong bộ nhớ trình duyệt để khi chuyển tab không bị khựng chờ `/api/auth/me`, trang tải nội dung ngay lập tức.
