-- ============================================================================
-- 02 - BẢNG CHỐNG DÒ MÃ GIA ĐÌNH (TPAI Lịch nhà mình) - CHẠY 1 LẦN
-- Soạn: Claude 10/12/2026. Thầy chạy trong SQL Editor của dự án TPAI OS.
-- Chỉ TẠO MỚI 1 bảng trong schema lich_nha. Không sửa, không xóa gì khác.
-- ============================================================================

create table if not exists lich_nha.login_attempts (
  key text primary key,                 -- 'ip:<địa chỉ>' hoặc 'tat_ca' (đếm chung mọi nơi)
  fail_count int not null default 0,
  window_start timestamptz not null default now(),
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

alter table lich_nha.login_attempts enable row level security;
grant select, insert, update, delete on lich_nha.login_attempts to lich_nha_app;
drop policy if exists app_full on lich_nha.login_attempts;
create policy app_full on lich_nha.login_attempts for all to lich_nha_app using (true) with check (true);
revoke all on lich_nha.login_attempts from anon, authenticated;

-- Kiểm: phải ra 1 dòng, rls = true
select tablename, rowsecurity as rls from pg_tables where schemaname = 'lich_nha' and tablename = 'login_attempts';
