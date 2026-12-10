-- ============================================================================
-- TẠO VÙNG RIÊNG "lich_nha" TRONG DỰ ÁN SUPABASE TPAI OS - CHẠY 1 LẦN
-- App: TPAI Lịch nhà mình. Soạn: Claude 10/12/2026. Thầy duyệt 10/12.
-- Cách chạy: Supabase > dự án TPAI OS > SQL Editor > dán CẢ file này > Run.
-- TRƯỚC KHI CHẠY: thay <MAT_KHAU_MANH> bằng mật khẩu Thầy tự đặt (dài, không dấu,
--   không có ký tự ' ). Không gửi mật khẩu này cho ai, không dán vào chat.
-- File chỉ TẠO MỚI trong schema lich_nha, KHÔNG sửa, KHÔNG xóa gì của TPAI OS.
-- ============================================================================

-- 1. Vùng riêng và vai trò riêng
create schema if not exists lich_nha;

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'lich_nha_app') then
    create role lich_nha_app with login password '<MAT_KHAU_MANH>' noinherit;
  end if;
end $$;

-- Vai trò chỉ dùng được vùng lich_nha (và gọi hàm tạo mã ngẫu nhiên ở extensions)
grant usage on schema lich_nha to lich_nha_app;
grant usage on schema extensions to lich_nha_app;

-- 2. Tạo bảng trong vùng lich_nha
set search_path = lich_nha, extensions, public;

-- SCHEMA app "Lịch Nhà Mình" (Supabase / PostgreSQL). Bản nháp 10/12/2026, chờ Thầy duyệt.
-- Nguyên tắc: bật RLS mọi bảng, KHÔNG tạo policy cho anon/authenticated.
-- Mọi đọc ghi đi qua API route của Next.js dùng khóa service_role (chỉ ở biến môi trường máy chủ).
-- Ngày giờ: lưu ngày dương kiểu date; múi giờ hiển thị Asia/Ho_Chi_Minh.

create extension if not exists pgcrypto;

-- 1. Gia đình và cài đặt phong tục
create table families (
  id uuid primary key default gen_random_uuid(),
  name text not null,                              -- "Nhà Phạm Quốc Tuấn"
  family_code_hash text not null,                  -- băm mã gia đình 6 số (bcrypt), không lưu mã thô
  settings jsonb not null default '{
    "ram_day": 15,
    "monthly_kinds": ["mung1","ram","cuoi_thang"],
    "day30_policy": "ngay_29",
    "leap_policy": "thang_thuong",
    "tien_thuong": true,
    "count_death_day": true,
    "reminder_offsets": [3,1,0],
    "reminder_hour": 6,
    "zalo_chat_id": null,
    "festivals": ["ram_gieng","thanh_minh","doan_ngo","vu_lan","ong_tao","tat_nien"]
  }'::jsonb,
  ics_token text not null default encode(gen_random_bytes(24), 'hex'), -- đường dẫn .ics bí mật
  created_at timestamptz not null default now()
);

-- 2. Người dùng app (người cầm điện thoại)
create table members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  display_name text not null,                      -- "Mẹ", "Ba", "Anh Hai"
  role text not null default 'member' check (role in ('admin','member')),
  big_text boolean not null default false,         -- chế độ chữ to
  person_id uuid,                                  -- gắn với người trong gia phả (GĐ2)
  zalo_chat_id text,                               -- để bot nhắn RIÊNG (nhắc người quen "chỉ mình tôi")
  created_at timestamptz not null default now()
);

create table devices (                             -- máy đã đăng nhập, nhớ 1 năm
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members(id) on delete cascade,
  token_hash text not null unique,
  last_seen timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '365 days'
);

-- 3. Gia phả (GĐ1 đã có bảng để dữ liệu mẫu, giao diện ở GĐ2)
create table persons (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  full_name text not null,
  kin_label text,                                  -- vai vế hiển thị: "Ông Nội", "Bà Ngoại"
  gender text check (gender in ('nam','nu')),
  generation int,                                  -- đời thứ mấy
  birth_solar date,
  birth_lunar_day int, birth_lunar_month int, birth_lunar_year int, birth_lunar_leap boolean default false,
  birthday_calendar text not null default 'duong' check (birthday_calendar in ('am','duong')),
  is_deceased boolean not null default false,
  death_solar date,
  death_lunar_day int, death_lunar_month int, death_lunar_year int, death_lunar_leap boolean default false,
  burial_place text, burial_map_url text,
  favorite_dishes text,                            -- món người đó thích (để chuẩn bị mâm cúng)
  notes text, photo_url text,
  created_at timestamptz not null default now()
);

create table relations (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  person_a uuid not null references persons(id) on delete cascade,  -- cha/mẹ, hoặc vợ/chồng
  person_b uuid not null references persons(id) on delete cascade,  -- con, hoặc vợ/chồng
  type text not null check (type in ('cha_me_con','vo_chong')),
  note text                                                         -- "con nuôi", "vợ hai"...
);

-- 3b. Bạn bè, người quen (Thầy bổ sung 10/12). Không thuộc gia phả.
create table contacts (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  owner_member_id uuid not null references members(id) on delete cascade, -- người nhập
  visibility text not null default 'rieng' check (visibility in ('rieng','ca_nha')),
  display_name text not null,                      -- "Anh Hùng KCS"
  birth_calendar text check (birth_calendar in ('am','duong')),
  birth_day int, birth_month int,                  -- ngày, tháng (âm hoặc dương theo birth_calendar)
  birth_year int,                                  -- KHÔNG bắt buộc; có thì hiện tuổi
  birth_leap boolean default false,
  zalo_phone text,                                 -- không bắt buộc
  notes text,                                      -- thích gì, quà năm ngoái
  created_at timestamptz not null default now()
);

create table tags (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  name text not null,                              -- Bạn bè, Đồng nghiệp, Hàng xóm, Họ hàng xa, Học viên, Đối tác
  color text,
  created_by uuid references members(id),
  unique (family_id, name)
);

create table contact_tags (
  contact_id uuid not null references contacts(id) on delete cascade,
  tag_id uuid not null references tags(id) on delete cascade,
  primary key (contact_id, tag_id)
);

-- 4. Sự kiện (định nghĩa lặp). Mỗi người mất / còn sống trong gia phả sinh ra sự kiện tương ứng (source_person_id).
create table events (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  kind text not null check (kind in ('gio','sinh_nhat','le','cung_thang','moc_tang','viec_rieng','ky_niem')),
  title text not null,                             -- "Giỗ Ông Nội", "Sinh nhật anh Hùng KCS"
  source_person_id uuid references persons(id) on delete set null,
  source_contact_id uuid references contacts(id) on delete cascade, -- sự kiện của người quen
  visibility text not null default 'ca_nha' check (visibility in ('rieng','ca_nha')),
  owner_member_id uuid references members(id),     -- visibility 'rieng': chỉ người này thấy và được nhắc riêng
  calendar text not null check (calendar in ('am','duong','tiet_khi','so_ngay')),
  lunar_day int, lunar_month int,                  -- calendar = 'am'
  solar_day int, solar_month int,                  -- calendar = 'duong'
  term_index int,                                  -- calendar = 'tiet_khi' (1 = Thanh minh)
  base_solar date, day_offset int,                 -- calendar = 'so_ngay' (mốc 7/49/100 ngày tính từ base_solar)
  repeat text not null default 'nam' check (repeat in ('nam','thang','mot_lan')),
  one_time_date date,                              -- repeat = 'mot_lan'
  remind_offsets int[],                            -- null = theo cài đặt gia đình
  with_tien_thuong boolean not null default false, -- nhắc cúng chiều hôm trước
  location text,
  color text,                                      -- do app gán theo kind
  active boolean not null default true,
  created_by uuid references members(id),
  created_at timestamptz not null default now()
);

-- 5. Lần cụ thể của sự kiện (app tự sinh cho 2 năm tới; cúng hằng tháng cũng nằm ở đây với event kind 'cung_thang')
create table occurrences (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  event_id uuid not null references events(id) on delete cascade,
  solar_date date not null,
  lunar_label text not null,                       -- "29/11 âm (tháng thiếu, dời từ 30)"
  is_tien_thuong boolean not null default false,
  status text not null default 'sap_toi' check (status in ('sap_toi','xong','bo_qua')),
  done_at timestamptz,
  unique (event_id, solar_date, is_tien_thuong)
);
create index on occurrences (family_id, solar_date);

-- 6. Danh sách việc của từng lần. Lần năm sau chép từ lần gần nhất cùng event (bỏ tick, giữ ghi chú).
create table checklist_items (
  id uuid primary key default gen_random_uuid(),
  occurrence_id uuid not null references occurrences(id) on delete cascade,
  text text not null,                              -- "Mua hoa cúc vàng"
  note text,                                       -- "Đặt gà ở tiệm cô Ba"
  assignee_member_id uuid references members(id),  -- người nhận việc (GĐ2)
  done boolean not null default false,
  done_by uuid references members(id),
  done_at timestamptz,
  sort int not null default 0
);

-- 7. Ghi chú việc vặt hằng ngày
create table quick_notes (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  member_id uuid references members(id),
  text text not null,
  due_date date,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

-- 8. Nhật ký nhắc (chống gửi trùng, quản trị xem tin lỗi)
create table reminder_log (
  id uuid primary key default gen_random_uuid(),
  occurrence_id uuid not null references occurrences(id) on delete cascade,
  offset_days int not null,
  channel text not null check (channel in ('zalo','webpush')),
  sent_at timestamptz not null default now(),
  ok boolean not null,
  error text,
  unique (occurrence_id, offset_days, channel)
);

-- 9. Thu chi dịp lễ (GĐ3, chỉ quản trị)
create table expenses (
  id uuid primary key default gen_random_uuid(),
  occurrence_id uuid not null references occurrences(id) on delete cascade,
  member_id uuid references members(id),
  amount bigint not null,                          -- đồng
  kind text not null check (kind in ('chi','gop')),
  note text, receipt_url text,
  created_at timestamptz not null default now()
);

-- 10. Lời chúc mỗi sáng (nạp từ seed/kho-loi-chuc.json). Câu có {ten}, {so_nam}, {nam_can_chi} thì app điền.
create table greetings (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  kind text not null,                              -- sang, yeu_thuong, gia_dinh, suc_khoe, ca_dao, cuoi_tuan, mung1, ram, gio, sinh_nhat, ky_niem_cuoi, tet
  content text not null,
  source text,                                     -- Ca dao, Tục ngữ, TPAI soạn, tên người gửi
  approved boolean not null default false,         -- quản trị duyệt mới hiện
  private_to_member_id uuid references members(id),-- loại yeu_thuong, ky_niem_cuoi: chỉ người này thấy (bà xã)
  submitted_by uuid references members(id),
  created_at timestamptz not null default now()
);
create table greeting_shown (                      -- chống lặp 60 ngày
  member_id uuid not null references members(id) on delete cascade,
  greeting_id uuid not null references greetings(id) on delete cascade,
  shown_on date not null,
  primary key (member_id, shown_on)
);

-- 11. Thư tay hẹn ngày (Thầy viết trước, đến ngày mới hiện, chỉ người nhận thấy)
create table letters (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  from_member_id uuid not null references members(id),
  to_member_id uuid not null references members(id),
  show_on date,                                    -- ngày dương cụ thể, hoặc
  event_id uuid references events(id),             -- gắn sự kiện lặp (sinh nhật, kỷ niệm cưới): hiện vào lần gần nhất
  title text, content text not null,
  opened_at timestamptz,                           -- người nhận đã mở
  created_at timestamptz not null default now()
);

-- 12. Sổ đi đám (GĐ3): đã mừng, phúng ai, bao nhiêu. Chỉ người nhập thấy.
create table gift_ledger (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  owner_member_id uuid not null references members(id),
  contact_id uuid references contacts(id) on delete set null,
  person_name text,                                -- khi chưa có trong sổ người quen
  occasion text not null check (occasion in ('cuoi','tang','tan_gia','sinh_con','mung_tho','khai_truong','khac')),
  direction text not null check (direction in ('minh_mung','nhan_duoc')), -- mình đi hay mình nhận
  amount bigint,                                   -- đồng
  gift_note text,                                  -- quà hiện vật
  event_date date not null,
  note text,
  created_at timestamptz not null default now()
);

-- 13. GĐ2: bảng nhắn gia đình, ảnh kỷ niệm
create table family_posts (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  member_id uuid not null references members(id),
  to_member_id uuid references members(id),        -- null = cả nhà
  text text, photo_url text,
  is_birthday_box_for uuid references members(id), -- lời chúc bỏ hộp sinh nhật, mở đúng ngày
  hearts uuid[] not null default '{}',             -- ai đã bấm tim
  created_at timestamptz not null default now()
);
create table photos (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  uploaded_by uuid references members(id),
  taken_on date,                                   -- cho "Ngày này năm xưa"
  caption text, url text not null,                 -- ảnh đã nén, tối đa khoảng 300KB
  created_at timestamptz not null default now()
);
-- Cài đặt thêm trong families.settings: "weather": {"place":"Tân An, Đồng Nai","lat":null,"lon":null},
-- "greeting_receiver_member_id": null, "wedding_event_id": null, "care_alert": false.

-- RLS: bật hết, không policy => trình duyệt (anon key) không đọc ghi được gì.
alter table families enable row level security;
alter table members enable row level security;
alter table devices enable row level security;
alter table persons enable row level security;
alter table contacts enable row level security;
alter table tags enable row level security;
alter table contact_tags enable row level security;
alter table relations enable row level security;
alter table events enable row level security;
alter table occurrences enable row level security;
alter table checklist_items enable row level security;
alter table quick_notes enable row level security;
alter table reminder_log enable row level security;
alter table expenses enable row level security;
alter table greetings enable row level security;
alter table greeting_shown enable row level security;
alter table letters enable row level security;
alter table gift_ledger enable row level security;
alter table family_posts enable row level security;
alter table photos enable row level security;

-- 3. Quyền: lich_nha_app đọc ghi mọi bảng trong lich_nha, không gì khác.
grant select, insert, update, delete on all tables in schema lich_nha to lich_nha_app;
alter default privileges in schema lich_nha grant select, insert, update, delete on tables to lich_nha_app;

-- RLS đã bật ở mọi bảng: cho riêng lich_nha_app được làm việc; anon, authenticated không có quyền gì.
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'lich_nha' loop
    execute format('drop policy if exists app_full on lich_nha.%I', t.tablename);
    execute format('create policy app_full on lich_nha.%I for all to lich_nha_app using (true) with check (true)', t.tablename);
  end loop;
end $$;

-- Chặn tuyệt đối anon / authenticated (phòng khi ai đó lỡ mở schema ra API)
revoke all on schema lich_nha from anon, authenticated;
revoke all on all tables in schema lich_nha from anon, authenticated;

reset search_path;

-- 4. Kiểm: phải ra 20 bảng, 20 chính sách
select
  (select count(*) from pg_tables where schemaname = 'lich_nha') as so_bang,
  (select count(*) from pg_policies where schemaname = 'lich_nha') as so_chinh_sach;

-- SAU KHI CHẠY: chuỗi kết nối cho Vercel (biến DATABASE_URL), lấy ở Connect > Transaction pooler, đổi phần người dùng:
-- postgresql://lich_nha_app.<MA_DU_AN>:<MAT_KHAU_MANH>@<host pooler>:6543/postgres
-- KHÔNG mở schema lich_nha trong mục "Exposed schemas" của API.
