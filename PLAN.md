---
type: analysis
tags: [lich-nha-minh, app, gia-dinh, am-lich, gia-pha]
created: 2026-12-10
updated: 2026-12-10
sources: ["Trao đổi Thầy với Gemini (Thầy dán 10/12)", "Nghiên cứu App Store, tài liệu Zalo Bot, WebKit (10/12)"]
---

# KẾ HOẠCH APP "TPAI LỊCH NHÀ MÌNH"

Bản v3 (10/12/2026): Thầy đã chốt tên, dùng chung Pu, thư mục code, nhãn người quen, sổ đi đám; thêm phần lời chúc mỗi sáng và các tính năng làm app ấm áp (mục 3c).

App cho cả nhà Thầy (trước hết là bà xã): nhớ mùng 1, Rằm, cuối tháng, ngày giỗ, sinh nhật theo âm và dương; nhắc trước 1-3 ngày; mỗi dịp có danh sách việc cần làm, đã làm; gia phả là nơi nhập dữ liệu gốc. **Ngoài gia đình (Thầy bổ sung 10/12):** sổ bạn bè, người quen có gắn nhãn (bạn bè, đồng nghiệp, học viên...) để nhớ sinh nhật và ngày kỷ niệm của họ.
Cách làm: Claude lập kế hoạch và bộ tính âm lịch (đã kiểm), Anty viết code theo `docs/bridge/LENH_CHO_ANTY.md`, Thầy duyệt từng giai đoạn.

## 1. Thị trường đang có gì (rà App Store 10/12)

| App | Làm được | Còn thiếu so với nhu cầu nhà Thầy |
|---|---|---|
| Nhắc Lịch Âm | Tạo sự kiện âm (giỗ, rằm, mùng 1), tự đổi sang dương nhiều năm và ghi vào lịch điện thoại | Không danh sách việc, không dùng chung, không gia phả |
| Lịch Âm Việt | Lịch công việc (dương) và việc gia đình (âm) chung một app, lặp hằng năm | Không phân công, không gia phả |
| Lịch Vạn Niên (Lịch Việt) | Sự kiện giỗ, sinh nhật, có mục gia phả, xem sao, la bàn | Rườm rà, quảng cáo, có gói trả phí khoảng 65.000 đ/tháng |
| Âm Lịch Widget | Quản lý giỗ, chạp, mộ phần trên bản đồ | Không phân công, không checklist |
| Gia phả Việt | Gia phả, tự gom ngày giỗ, sinh nhật cho cả dòng họ, nơi an táng | Thiên về dòng họ lớn, không lo "hậu cần" từng dịp |
| Lịch iPhone, Google Calendar | Nhắc rất chắc, dùng chung được | iPhone lặp theo âm lịch Trung Quốc (lệch một số năm); Google không lặp âm |

**Kết luận:** riêng phần "nhớ ngày giỗ" thì thị trường đã có nhiều app. Chỗ trống thật sự là **nối 4 thứ thành một**: gia phả -> tự ra lịch giỗ, sinh nhật -> danh sách việc từng dịp (năm sau tự chép lại) -> phân công con cháu và nhắc vào nhóm Zalo gia đình. Cộng thêm: không quảng cáo, chữ to, đúng phong tục miền Nam.

## 2. Quyết định kỹ thuật

| Việc | Chọn | Vì sao |
|---|---|---|
| Nền | Next.js (App Router) + Tailwind, dạng PWA (cài ra màn hình chính) | Thầy và Anty quen; không cần lên Store |
| Dữ liệu | Supabase gói Free | Thầy đã dùng. **Lưu ý:** gói Free tối đa 2 dự án đang chạy; Thầy kiểm, đủ rồi thì chọn ở mục 7 |
| Chạy | Vercel gói Free | Đã dùng cho TPAI OS |
| Tính âm lịch | `lib/amlich.mjs` (thuật toán Hồ Ngọc Đức, múi giờ +7), **em đã viết và kiểm 25/25 đạt**, gồm cả đi vòng 73.414 ngày 1900-2100 | Thư viện Trung Quốc (GMT+8) ra sai Tết 1985, 2007 |
| Nhắc chính | **Pu** (Zalo Bot "Bot Trợ lý TPAI", Thầy chốt dùng chung 10/12) nhắn vào nhóm Zalo gia đình lúc khoảng 6-7h sáng, kèm lời chúc trong ngày | Bà xã ngày nào cũng mở Zalo; Pu đã ở trong nhóm gia đình từ 09/12. App gửi thẳng bằng token Pu từ máy chủ Vercel, không cần máy nhà bật |
| Nhắc phụ | Đường dẫn lịch `.ics` để thêm vào lịch điện thoại | Lịch máy báo chắc, có ô nhỏ ngoài màn hình |
| Thông báo của app (Web Push) | Để giai đoạn 2 | iPhone chỉ nhận khi đã "Thêm vào MH chính", iOS 16.4 trở lên, người dùng phải bấm cho phép; phải có máy chủ gửi |
| AI | Không dùng ở GĐ1 | Không cần; sau này nếu thêm thì đi qua router 20128 |

**Giới hạn đã biết (phải tính trước):**
- Zalo Bot gói Basic: 3.000 tin/tháng, tối đa 3 nhóm (Beta), mỗi tin 2.000 ký tự. **Dùng chung Pu nên 3.000 tin chia với phần Pu trả lời, điểm tin.** App chỉ cần khoảng 2-4 tin/ngày (1 tin nhóm, vài tin riêng), tức dưới 130 tin/tháng. App ghi số tin đã gửi, gần ngưỡng thì báo Thầy.
- Dùng chung token Pu: Thầy đổi token Pu thì phải đổi luôn ở Vercel. Pu đang chạy ở máy nhà vẫn nhận tin bình thường, việc app gửi tin không làm Pu ngừng.
- Tài liệu cộng đồng nói khác nhau về việc bot **tự nhắn trước** vào nhóm. Pu đã tự nhắn riêng Thầy được (bản tin 07:00). Việc nhắn vào nhóm: **phải chạy thử 1 lần trước khi Anty làm** (bước 0 trong lệnh).
- Lịch chạy định kỳ của Vercel Free chạy 1 lần/ngày, có thể trễ đến 1 tiếng (bộ não ghi 07/12). Đặt 06:00 thì tin đến khoảng 6-7h.
- Lịch `.ics` đăng ký theo đường dẫn: iPhone có thể **bỏ chuông báo** của lịch đăng ký; Google làm mới chậm (có thể hơn 1 ngày). Vì vậy `.ics` chỉ là phụ, Zalo là chính.

## 3. Phong tục cài sẵn (cài được theo từng nhà)

| Mục | Mặc định | Có thể đổi |
|---|---|---|
| Cúng hằng tháng | Mùng 1, Rằm (15), cuối tháng (29 hoặc 30, app tự biết tháng thiếu, đủ) | Rằm ngày 14; tắt mục nào không cúng |
| Giỗ ngày 30 mà năm đó tháng thiếu | Làm ngày 29 | Mùng 1 tháng sau |
| Người mất trong tháng nhuận | Giỗ vào tháng thường cùng số | |
| Cúng tiên thường (miền Nam) | Bật: nhắc thêm chiều hôm trước ngày giỗ | Tắt |
| Mốc sau khi mất | 7 ngày (cúng tuần), 49, 100 ngày, giỗ đầu (1 năm âm), giỗ hết (2 năm âm) | Cách đếm ngày: **mặc định tính cả ngày mất** [CẦN THẦY XÁC NHẬN theo nhà] |
| Sinh nhật | Người lớn theo âm, con cháu theo dương; chọn từng người | Hiện cả tuổi tây và tuổi mụ, báo mốc mừng thọ 60, 70, 80, 90 |
| Lễ trong năm | Rằm tháng Giêng, Thanh minh (theo tiết khí, khoảng 4-5/4 dương), Đoan Ngọ 5/5, Vu Lan Rằm tháng 7, ông Công ông Táo 23 tháng Chạp, Tất niên | Bật, tắt từng lễ |

## 3b. Bạn bè, người quen (Thầy bổ sung 10/12)

Không đưa vào gia phả. Có **sổ riêng "Bạn bè, người quen"**, mỗi người là một thẻ ngắn:

| Mục | Ghi gì |
|---|---|
| Tên, cách gọi | "Anh Hùng KCS", "Cô Lan hàng xóm" |
| Nhãn (gắn nhiều nhãn được) | Cài sẵn: Bạn bè, Đồng nghiệp, Hàng xóm, Họ hàng xa, Học viên, Đối tác. Ai cũng tự thêm nhãn mới được, có màu riêng |
| Sinh nhật | Âm hoặc dương; **năm sinh không bắt buộc** (bạn bè thường chỉ biết ngày, tháng). Có năm thì hiện tuổi |
| Ngày kỷ niệm khác | Ngày cưới, ngày giỗ nhà bạn cần đi, ngày vào làm... lặp hằng năm |
| Ghi chú | Thích gì, quà năm ngoái đã tặng, số Zalo (không bắt buộc) |
| Ai thấy | **Mặc định chỉ người nhập thấy** (bạn của Thầy không hiện với con cháu). Bật "cả nhà thấy" cho người quen chung (hàng xóm, bạn của cả nhà) |

**Cách nhắc:**
- Người quen "chỉ mình tôi": nhắc **riêng** người đó qua Zalo (bot nhắn riêng), **không** gửi vào nhóm gia đình.
- Người quen "cả nhà thấy": nhắc vào nhóm như việc nhà.
- Mặc định nhắc trước 1 ngày và đúng ngày (sinh nhật bạn không cần nhắc 3 ngày); quà cần chuẩn bị thì bật thêm 3 ngày.
- **Tin tổng hợp sáng thứ Hai:** "Tuần này có 3 sinh nhật: ..." để chủ động gọi điện, chúc.
- Lọc theo nhãn: xem nhanh "sinh nhật Học viên tháng này" để Thầy gửi lời chúc học viên.
- Nút **"Soạn lời chúc"**: mẫu câu có sẵn theo nhãn (bạn thân, đồng nghiệp, học viên, người lớn tuổi), bấm là chép để dán Zalo. GĐ1 dùng mẫu soạn sẵn, không dùng AI.

**Nhập nhanh nhiều người (GĐ2):** nhập từ file Excel theo mẫu (Tên, Nhãn, Ngày sinh, Âm/Dương) hoặc file danh bạ Google (CSV). Kiểm trùng tên trước khi nhập.

**Bảo mật:** sổ này có thông tin học viên, đối tác (theo nội quy bộ não là thông tin bí mật): không gửi ra AI công cộng, dữ liệu mẫu chỉ dùng tên giả, chỉ người nhập (và người được cho xem) thấy.

## 3c. Làm app ấm áp, ấn tượng với bà xã (Thầy giao 10/12)

Nghiên cứu các app, đề tài cho người lớn tuổi (FamliNet, Folktells, GoodTimes, ReminAI) cho thấy 3 điều giữ người lớn tuổi dùng app lâu: **thấy người thân hiện diện** (lời nhắn, ảnh con cháu), **một màn hình đơn giản luôn quay về**, **có lý do mở mỗi sáng**. Mấy ý dưới đây bám theo 3 điều đó.

| Ý | Làm gì | Giai đoạn |
|---|---|---|
| **Lời chúc mỗi sáng** | Đầu màn hình Hôm nay có 1 câu chúc, câu nói hay. Kho 64 câu soạn sẵn (`seed/kho-loi-chuc.json`): chào sáng, yêu thương, gia đình, sức khỏe, ca dao tục ngữ, cuối tuần, mùng 1, Rằm, giỗ, sinh nhật, kỷ niệm cưới, Tết. Ngày có dịp thì tự chọn câu đúng dịp; không lặp lại trong 60 ngày. Tin Zalo sáng của Pu cũng mở đầu bằng câu này | GĐ1 |
| **Thư tay của Thầy** | Thầy viết trước lời nhắn riêng cho bà xã, hẹn ngày hiện (sinh nhật, kỷ niệm cưới, ngày bất kỳ). Đến ngày, thư hiện thay lời chúc, có khung đẹp, chỉ bà xã thấy. Đây là điểm "bất ngờ" nhất | GĐ1 |
| **Đọc cho tôi nghe** | Nút loa to cạnh lời chúc, việc hôm nay, văn khấn: máy đọc bằng giọng tiếng Việt có sẵn trên điện thoại. Lưu ý: giọng máy có thể đều đều, đọc sai vài chữ, phải thử trên máy bà xã | GĐ1 |
| **Thời tiết hôm nay** | 1 dòng: "Tân An hôm nay 24-32 độ, chiều có mưa, nhớ mang áo mưa". Lấy từ Open-Meteo: miễn phí, không cần khóa, chỉ cho dùng **phi thương mại**, phải ghi nguồn | GĐ1 |
| **Đếm ngày yêu thương** | "Mình đã bên nhau 35 năm 120 ngày", "Còn 58 ngày nữa là Tết", "Còn 3 ngày nữa con về" | GĐ1 |
| **Bảng nhắn gia đình** | Con cháu gửi lời nhắn, ảnh ngắn lên màn hình Hôm nay của mẹ ("Mẹ ơi cuối tuần con về"). Mẹ bấm tim là con biết mẹ đã xem | GĐ2 |
| **Hộp thư sinh nhật** | Trước sinh nhật người trong nhà, mọi người gửi lời chúc vào hộp kín; đúng ngày hộp mở, hiện lần lượt từng lời, có hiệu ứng nhẹ | GĐ2 |
| **Ngày này năm xưa** | Ảnh gia đình tải lên có gắn ngày; mỗi sáng nếu có ảnh cùng ngày năm trước thì hiện ra. Ảnh tự nén nhỏ (gói Free Supabase có 1GB, đủ vài nghìn ảnh) | GĐ2 |
| **Nhắc uống thuốc, tái khám** | Việc lặp có giờ (8h uống thuốc huyết áp). App chỉ nhắc, không tư vấn thuốc | GĐ2 |
| **Quan tâm nhẹ** | Bà xã 3 ngày không mở app thì Pu nhắn riêng Thầy một câu. Chỉ bật khi bà xã đồng ý | GĐ2 |
| Giờ hoàng đạo | Có thể thêm để chọn giờ cúng, **tắt sẵn**, ai muốn thì bật | GĐ3 |

**Không làm:** trò chơi tính điểm, quảng cáo, bói toán, tử vi, tin tức. Mấy thứ này làm rối màn hình, đúng cái lỗi của các app lịch vạn niên.

**Màn hình Hôm nay xếp theo thứ tự:** (1) lời chúc hoặc thư tay, có nút loa; (2) ngày dương, ngày âm, năm can chi, thời tiết; (3) dòng đếm ngày; (4) thẻ dịp 3 ngày tới; (5) việc hôm nay, việc vặt; (6) bảng nhắn gia đình (GĐ2).

## 4. Người dùng và màn hình

- **Bà xã (chế độ chữ to, mặc định):** chỉ 1 màn hình "Hôm nay": ngày dương, ngày âm thật to; thẻ màu cho dịp trong 3 ngày tới (đỏ: hôm nay, cam: mai, vàng: 2-3 ngày); việc hôm nay có ô tick lớn. Không có nút xóa. Chữ tối thiểu 20px, nút tối thiểu 56px, nút luôn có chữ.
- **Thầy (quản trị):** thêm, sửa gia phả, sự kiện, cài đặt phong tục, xuất dữ liệu.
- **Con cháu (thành viên):** xem, tick việc, bấm "Em nhận" món cần mua.
- **Đăng nhập:** mã gia đình 6 số + chọn tên mình trong danh sách. Máy nhớ 1 năm, không bắt nhập lại.
- **Nhập bằng giọng:** không tự làm; dùng nút micro sẵn có trên bàn phím điện thoại (chạy mọi máy, kể cả iPhone).
- **Màu:** ấm (kem, đỏ trầm, nâu gỗ) cho phần dùng hằng ngày. Nhận diện TPAI để ở màn hình giới thiệu, cài đặt và chân trang (logo `reference/thuong-hieu/`, dòng chân trang chuẩn). [Thầy muốn TPAI rõ hơn thì báo]

## 5. Các giai đoạn

**GĐ1 - Bản dùng ngay (mục tiêu: bà xã dùng được trong tuần đầu)**
1. Khung app, đăng nhập mã gia đình, chế độ chữ to.
2. Sự kiện: giỗ, sinh nhật, lễ, việc riêng; lặp theo âm, dương, tiết khí; mốc sau khi mất. Sổ bạn bè, người quen có nhãn (mục 3b), mặc định chỉ người nhập thấy, nhắc riêng.
3. Tự sinh "lần cụ thể" cho 2 năm tới; cúng mùng 1, Rằm, cuối tháng tự có.
4. Thẻ dịp có danh sách việc; dịp năm sau **tự chép danh sách năm trước** (bỏ tick, giữ ghi chú).
5. Màn hình Hôm nay, Lịch tháng (ô có ngày âm nhỏ), Ghi chú việc vặt. Lời chúc mỗi sáng, thư tay của Thầy, nút đọc to, thời tiết, đếm ngày (mục 3c).
6. Nhắc qua Zalo nhóm gia đình (trước 3 ngày, 1 ngày, đúng ngày; có tiên thường), chống gửi trùng.
7. Đường dẫn `.ics`. Dữ liệu mẫu 4 đời (tên giả).
Xong GĐ1 thì **bà xã dùng thử 15 phút, Thầy ngồi xem không chỉ**, chỗ nào lúng túng thì sửa.

**GĐ2 - Gia phả và phân công**
Gia phả dạng danh sách theo đời, thẻ từng người (ảnh, vai vế, ngày sinh, ngày mất, nơi an táng, món người đó thích); nhập 1 lần tự ra lịch giỗ, sinh nhật. Nút "Em nhận" món cần mua. Nút "Soạn tin mời giỗ" (ngày giờ, địa chỉ, ai lo gì) để dán vào Zalo. Web Push cho ai muốn. Nhập bạn bè, người quen từ Excel hoặc danh bạ Google. Bảng nhắn gia đình, hộp thư sinh nhật, ngày này năm xưa, nhắc uống thuốc, quan tâm nhẹ (mục 3c).

**GĐ3 - Mở rộng**
Cây gia phả dạng sơ đồ; vài bài văn khấn truyền thống (Thầy duyệt câu chữ, không chép sách có bản quyền); xuất Excel, JSON, GEDCOM (định dạng gia phả chung, mang sang MyHeritage, FamilySearch được); sổ thu chi dịp lễ (chỉ quản trị thấy); **sổ đi đám** (Thầy chốt làm 10/12: đã mừng cưới, phúng viếng, tân gia ai, bao nhiêu, ngày nào, để có qua có lại; gắn với người quen; chỉ người nhập thấy).

## 6. Bảo mật

- Gia phả có ngày sinh, ảnh người thật: chỉ người có mã gia đình xem được; mọi đọc ghi đi qua máy chủ của app, Supabase bật RLS, không mở quyền cho trình duyệt.
- Khóa Supabase quyền cao, token Zalo Bot chỉ để ở biến môi trường Vercel, không đưa lên GitHub.
- Đóng gói làm case study cho học viên thì chỉ dùng dữ liệu mẫu.

## 7. Quyết định của Thầy (10/12) và việc còn chờ

| Mục | Thầy chốt |
|---|---|
| Tên app | **TPAI Lịch nhà mình** |
| Bot nhắc | **Dùng chung Pu** |
| Thư mục code | `E:\Backup_iMAC_2026\PhuongNam-Dev-2026\tpai_lich_nha_minh` (em đã chép sẵn bộ khởi đầu vào đây) |
| Nhãn người quen | Có, dùng bộ 6 nhãn em đề xuất |
| Sổ đi đám | Có (GĐ3) |
| Lời chúc mỗi sáng, làm app ấm áp | Có (mục 3c) |

**Còn chờ Thầy:**
1. **Supabase:** Thầy trả lời "có", nhưng Sổ quyết định 09/12 ghi gói Free đã đủ 2 dự án. Chọn 1 trong 2: (a) tạm dừng (pause) 1 dự án ít dùng để tạo dự án mới riêng cho gia đình (em đề xuất, dữ liệu gia đình tách hẳn khỏi việc công ty); (b) đặt chung vào một dự án có sẵn, trong vùng riêng `lich_nha`.
2. **Cách đếm 7, 49, 100 ngày:** Thầy chưa trả lời. Tạm tính cả ngày mất; vào Cài đặt đổi được bất cứ lúc nào.
3. **Thư tay đầu tiên:** Thầy viết sẵn 1-2 lời nhắn cho bà xã (ví dụ cho ngày app chạy đầu tiên, sinh nhật bà xã, kỷ niệm cưới) để app có "bất ngờ" ngay từ ngày đầu. Ngày sinh bà xã, ngày cưới Thầy tự nhập trong app, em không ghi vào bộ não.
4. Duyệt kho lời chúc `seed/kho-loi-chuc.json` (sửa, bỏ, thêm).

## 8. Rủi ro

| Rủi ro | Cách chặn |
|---|---|
| Tính sai ngày âm | Dùng nguyên `amlich.mjs`, chạy `test-amlich.mjs` trong mỗi lần build |
| Không nhắc được | 2 đường (Zalo + lịch máy); ghi nhật ký gửi; quản trị thấy tin nào lỗi |
| Bà xã thấy rối | Chế độ chữ to chỉ 1 màn hình; thử với người thật trước khi thêm tính năng |
| Làm quá nhiều | Không làm GĐ2 khi GĐ1 chưa được bà xã dùng 2 tuần |
