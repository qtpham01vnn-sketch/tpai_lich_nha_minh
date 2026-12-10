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

