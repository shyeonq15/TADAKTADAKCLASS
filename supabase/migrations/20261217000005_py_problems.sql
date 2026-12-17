-- 2026-12-17 파이썬 문제방: 문제마다 내가 낸 횟수와 처음 맞힌 때, 마지막에 낸 코드
-- 채점은 학생 브라우저에서 해요 (진짜 파이썬 Pyodide). 서버는 기록과 첫 정답 보상만.
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 붙여 넣고 Run 하면 돼요. (여러 번 실행해도 괜찮아요)

create table if not exists public.py_solves (
  student_id uuid not null references public.profiles (id) on delete cascade,
  problem_id text not null,
  tries int not null default 0,
  solved_at timestamptz,
  code text,
  updated_at timestamptz not null default now(),
  primary key (student_id, problem_id)
);
alter table public.py_solves enable row level security;
