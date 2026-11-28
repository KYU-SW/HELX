-- 파일럿 지표 산출 쿼리 (Supabase 대시보드 → SQL Editor 에서 실행)
-- ※ SQL Editor 는 관리자 권한으로 실행되어 모든 사용자의 데이터가 보입니다.
--    결과를 문서·README 에 옮길 때는 아이디 등 개인 정보를 빼고 집계값만 사용하세요.
-- 기다리기(대조) 실험의 method 값: '아무것도 하지 않고 1분 기다리기'

-- 1) 참여 현황 -------------------------------------------------------------
select
  (select count(distinct user_id) from public.records)             as 기록한_참여자수,
  (select count(*)                from public.records)             as 전체_기록수,
  (select count(*)                from public.experiments)         as 전체_실험수,
  (select count(*)                from public.prevention_sessions) as 예방모드_체크인수;

-- 2) 실험 참여율: 기록을 남긴 사용자 중 실험을 1회 이상 한 사용자 비율 -----------
select
  round(100.0 * count(distinct e.user_id) / nullif(count(distinct r.user_id), 0), 1) as 실험_참여율_퍼센트
from (select distinct user_id from public.records) r
left join (select distinct user_id from public.experiments) e using (user_id);

-- 3) 재사용: 서로 다른 이틀 이상 기록한 사용자 수 --------------------------------
select count(*) as 이틀_이상_기록한_참여자수
from (
  select user_id
  from public.records
  group by user_id
  having count(distinct (ts at time zone 'Asia/Seoul')::date) >= 2
) t;

-- 4) 대체 행동의 평균 충동 감소 (기다리기 제외) ----------------------------------
select
  count(*)                                       as 실험수,
  round(avg(before_val - after_val)::numeric, 2) as 평균_감소,
  round(avg(before_val)::numeric, 2)             as 평균_실험전,
  round(avg(after_val)::numeric, 2)              as 평균_실험후
from public.experiments
where method <> '아무것도 하지 않고 1분 기다리기'
  and before_val is not null and after_val is not null;

-- 5) 방법별 평균 감소와 시도 횟수 (3회 이상이면 '확정', 미만이면 '잠정') -----------
select
  feeling                                        as 느낌,
  method                                         as 방법,
  count(*)                                       as 시도횟수,
  round(avg(before_val - after_val)::numeric, 2) as 평균_감소,
  case when count(*) >= 3 then '확정' else '잠정' end as 구분
from public.experiments
where before_val is not null and after_val is not null
group by feeling, method
order by feeling, 평균_감소 desc;

-- 6) 기다리기(대조) 대비 추가 감소 ---------------------------------------------
with base as (
  select avg(before_val - after_val) as 기준
  from public.experiments
  where method = '아무것도 하지 않고 1분 기다리기'
    and before_val is not null and after_val is not null
)
select
  e.method                                                      as 방법,
  count(*)                                                      as 시도횟수,
  round(avg(e.before_val - e.after_val)::numeric, 2)            as 평균_감소,
  round((avg(e.before_val - e.after_val) - b.기준)::numeric, 2) as 기다리기_대비_추가_감소
from public.experiments e, base b
where e.method <> '아무것도 하지 않고 1분 기다리기'
  and e.before_val is not null and e.after_val is not null
group by e.method, b.기준
having count(*) >= 3
order by 기다리기_대비_추가_감소 desc;

-- 7) 알아차린 시점 분포 ("하는 도중" 비율이 늘어나는지) -------------------------
select
  aware_timing                                       as 알아차린_시점,
  count(*)                                           as 기록수,
  round(100.0 * count(*) / sum(count(*)) over (), 1) as 비율_퍼센트
from public.records
where aware_timing is not null
group by aware_timing
order by 기록수 desc;

-- 8) 참여자별 "하는 도중" 비율: 앞 절반 기록 vs 뒤 절반 기록 (익명 처리, 6건 이상 기록한 참여자) --
with ranked as (
  select
    user_id,
    substr(md5(user_id::text), 1, 6) as 참여자,
    aware_timing,
    ntile(2) over (partition by user_id order by ts) as 구간
  from public.records
  where aware_timing is not null
),
eligible as (
  select user_id from ranked group by user_id having count(*) >= 6
)
select
  r.참여자,
  round(100.0 * avg((r.aware_timing = '하는 도중')::int) filter (where r.구간 = 1), 1) as 앞절반_하는도중_퍼센트,
  round(100.0 * avg((r.aware_timing = '하는 도중')::int) filter (where r.구간 = 2), 1) as 뒤절반_하는도중_퍼센트
from ranked r
join eligible using (user_id)
group by r.참여자
order by r.참여자;
