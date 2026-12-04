-- 알아챔(by HLEX) Supabase 스키마
-- 사용법: Supabase 대시보드 → SQL Editor → New query → 이 파일 전체를 붙여넣고 Run
-- 여러 번 실행해도 안전하도록 작성되어 있습니다. (create ... if not exists / add column if not exists)

-- 1) 테이블 ---------------------------------------------------------------
create table if not exists public.profiles (
  id               uuid primary key references auth.users on delete cascade,
  username         text unique,
  onboarded        boolean default false,
  behaviors        text[],
  primary_behavior text,
  situations       text[],
  goal             text,
  created_at       timestamptz default now()
);

create table if not exists public.records (
  id           uuid primary key,
  user_id      uuid not null references auth.users on delete cascade,
  ts           timestamptz not null,
  behavior     text,
  activity     text,
  feeling      text,
  intensity    int check (intensity between 1 and 5),
  aware_timing text   -- 하는 도중 / 끝난 직후 / 한참 뒤
);

create table if not exists public.experiments (
  id         uuid primary key,
  user_id    uuid not null references auth.users on delete cascade,
  ts         timestamptz not null,
  behavior   text,
  feeling    text,
  method     text,
  before_val int check (before_val between 1 and 5),
  after_val  int check (after_val between 1 and 5),
  feedback   text
);

create table if not exists public.prevention_sessions (
  id        uuid primary key,
  user_id   uuid not null references auth.users on delete cascade,
  ts        timestamptz not null,
  situation text,
  occurred  text
);

-- 이전 버전으로 만든 테이블을 업그레이드하는 경우
alter table public.profiles add column if not exists username text unique;
alter table public.records  add column if not exists aware_timing text;

-- 2) 조회 성능용 인덱스 -----------------------------------------------------
create index if not exists records_user_ts_idx             on public.records (user_id, ts);
create index if not exists experiments_user_ts_idx         on public.experiments (user_id, ts);
create index if not exists prevention_sessions_user_ts_idx on public.prevention_sessions (user_id, ts);

-- 3) Row Level Security: 로그인한 사용자는 본인의 행만 읽고 쓸 수 있다 ---------
alter table public.profiles            enable row level security;
alter table public.records             enable row level security;
alter table public.experiments         enable row level security;
alter table public.prevention_sessions enable row level security;

drop policy if exists "own profile"     on public.profiles;
drop policy if exists "own records"     on public.records;
drop policy if exists "own experiments" on public.experiments;
drop policy if exists "own prevention"  on public.prevention_sessions;

create policy "own profile"     on public.profiles
  for all using (auth.uid() = id)      with check (auth.uid() = id);
create policy "own records"     on public.records
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own experiments" on public.experiments
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own prevention"  on public.prevention_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4) 인증 설정 (SQL 이 아니라 대시보드에서) ---------------------------------
-- Authentication → Providers → Email → "Confirm email" 을 꺼야 아이디 로그인이 동작합니다.
-- (아이디를 실제로 받을 수 없는 가짜 이메일 "아이디@hlex.local" 로 변환해서 사용하기 때문)
