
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
