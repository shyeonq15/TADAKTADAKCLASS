-- 2026-12-17 픽셀 아트 3비트(8색, RGB)·8비트(256색, RRRGGGBB) 허용
-- 8비트 그림은 칸마다 16진수 두 글자(00~ff)로 저장해요.
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 붙여 넣고 Run 하면 돼요. (여러 번 실행해도 괜찮아요)

alter table public.pixel_arts drop constraint if exists pixel_arts_bits_check;
alter table public.pixel_arts add constraint pixel_arts_bits_check check (bits in (1, 2, 3, 4, 8));
