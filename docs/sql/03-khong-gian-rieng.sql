-- ============================================================================
-- 03 - KHÔNG GIAN RIÊNG CHO TỪNG NGƯỜI (TPAI Lịch nhà mình) - CHẠY 1 LẦN
-- Soạn: Claude 10/12/2026. Thầy chạy trong SQL Editor của dự án TPAI OS.
-- Chỉ THÊM cột mới trong schema lich_nha. Không xóa dữ liệu.
-- ============================================================================

-- 1. Mã riêng 4 số và màu riêng cho từng thành viên
alter table lich_nha.members add column if not exists pin_hash text;   -- bcrypt; null = chưa đặt mã riêng
alter table lich_nha.members add column if not exists color text;      -- màu riêng trên Lịch tháng

-- 2. Ghi chú: riêng hay chung. Ghi chú CŨ để "ca_nha" (không ai mất việc đang thấy); ghi chú MỚI mặc định "rieng".
alter table lich_nha.quick_notes add column if not exists visibility text;
update lich_nha.quick_notes set visibility = 'ca_nha' where visibility is null;
alter table lich_nha.quick_notes alter column visibility set default 'rieng';
alter table lich_nha.quick_notes alter column visibility set not null;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'quick_notes_visibility_check') then
    alter table lich_nha.quick_notes add constraint quick_notes_visibility_check check (visibility in ('rieng','ca_nha'));
  end if;
end $$;

-- 3. Màu mặc định cho 4 người hiện có (đổi được trong app)
update lich_nha.members set color = case display_name
  when 'Ba' then '#1D4ED8' when 'Mẹ' then '#BE185D'
  when 'Con trai lớn' then '#047857' when 'Con trai út' then '#7C3AED' else '#92400E' end
where color is null;

-- Kiểm: phải ra pin = 1, mau = 1, ghi_chu_visibility = 1
select
  (select count(*) from information_schema.columns where table_schema='lich_nha' and table_name='members' and column_name='pin_hash') as pin,
  (select count(*) from information_schema.columns where table_schema='lich_nha' and table_name='members' and column_name='color') as mau,
  (select count(*) from information_schema.columns where table_schema='lich_nha' and table_name='quick_notes' and column_name='visibility') as ghi_chu_visibility;
