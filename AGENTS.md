# AGENTS.md - Luật cho AI làm dự án "TPAI Lịch nhà mình"

Chủ dự án: Thầy Tuấn Phạm (gọi "Thầy", AI xưng "em"). Trả lời tiếng Việt, câu ngắn, dễ hiểu, không dùng gạch dài.
App cho gia đình Thầy, người dùng chính là bà xã (lớn tuổi): chữ to, đơn giản, ấm áp.

## Đọc trước khi làm (theo thứ tự)

1. `docs/bridge/LENH_CHO_ANTY.md` - việc phải làm, từng bước, điều kiện "xong".
2. `PLAN.md` - toàn bộ kế hoạch, phong tục, màn hình.
3. `SCHEMA.sql` - cấu trúc dữ liệu (đã tạo sẵn trên Supabase, schema `lich_nha`).

## Bộ não thứ 2 của Thầy: CHỈ ĐỌC

Bộ não nằm trên Google Drive, ngoài thư mục này:
- Máy công ty: `T:\My Drive\Bo-nao-thu-2`
- Máy nhà: `D:\My Drive\Bo-nao-thu-2` (nếu khác thì hỏi Thầy)

Luật (theo nội quy bộ não, Thầy dặn 07/12):
- **KHÔNG sửa, tạo, xóa bất kỳ file nào trong bộ não.** Cần ghi gì thì ghi vào `docs/bridge/BCAO_L1.md` của dự án này, Claude sẽ chép vào bộ não.
- **KHÔNG mở** trang thông số lò, bài xương, men, file trong `.gitignore` của bộ não. App này không cần chúng.
- Chỉ đọc đúng file cần, không nạp cả bộ não.

## Skill dùng cho dự án này (đọc đúng file SKILL.md khi tới bước đó)

Đường dẫn gốc: `<bộ não>\.claude\skills\<tên>\SKILL.md`. Khi dùng, nói 1 dòng "em dùng skill X".

| Khi làm | Skill |
|---|---|
| Thiết kế giao diện, màu, chữ, bố cục (bước 1, 5) | `ui-ux-pro-max`, rồi `frontend-design` (tránh giao diện "AI chung chung") |
| Kiểm cho người lớn tuổi: tương phản, cỡ chữ, nút to (bước 5) | `ui-a11y` (WCAG 2.2 AA) |
| Chữ trên nút, thông báo lỗi, màn trống | `ux-copy` (viết tiếng Việt ấm áp, đời thường; bỏ phần giọng Toss) |
| Next.js, API, cơ sở dữ liệu, lịch chạy (bước 2-4, 6-7) | `fullstack-dev` |
| Viết test trước khi viết code sinh lịch, lời chúc (bước 4) | `test-driven-development` |
| Kiểm app trên trình duyệt, chụp màn hình báo Thầy | `webapp-testing` |

Skill nào đòi công cụ không có thì làm cách tương đương và ghi rõ trong BCAO.
Không dùng skill `master-*`, `minimax-*` khi bảng trên đã có skill cho việc đó.

## Thông tin cần biết (đã có sẵn, không hỏi lại Thầy)

- Nhận diện TPAI: logo ở `assets/`, chân trang "Làm bởi TPAI (Tuấn Phạm AI)". Màu chính của app là màu ấm ghi trong lệnh (không dùng màu xanh tối của TPAI cho màn hình bà xã).
- Lịch âm: CHỈ dùng `lib/amlich.mjs` (đã kiểm 25/25). Không thay thư viện khác.
- Nhắc Zalo: dùng token của Pu (bot Zalo của Thầy). Thầy tự dán token.
- Dữ liệu thật gia đình: `seed/du-lieu-that.json`, RIÊNG TƯ, không commit, không in ra báo cáo.
- Ưu tiên gói miễn phí. Không thêm dịch vụ trả phí.
- Không đẩy lên GitHub, không deploy Vercel khi Thầy chưa nói.
