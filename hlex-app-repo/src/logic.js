/*
 * 알아챔(by HLEX) 핵심 로직 모듈
 * - 브라우저에서는 전역 객체 HLEX 로, Node.js 에서는 require('./src/logic.js') 로 사용한다.
 * - DOM·네트워크에 의존하지 않는 순수 함수만 모아 자동 시험(tests/)이 가능하도록 분리했다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HLEX = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';

/* ---------------------------- 콘텐츠·규칙 데이터 ---------------------------- */
const BEHAVIORS = ['손톱 물어뜯기','손톱 주변 피부 뜯기','입술 뜯기','피부 뜯기','머리카락 만지기 또는 뽑기','기타 반복행동'];
const SITUATIONS = ['공부하거나 과제할 때','시험이나 발표 전','스마트폰을 볼 때','영상을 볼 때','잠들기 전','이동 중','혼자 있을 때','사람과 대화할 때','잘 모르겠음'];
const GOALS = [
  '일주일 동안 행동 패턴 3개 발견하기',
  '하루 한 번 행동을 알아차리기',
  '대체 행동을 일주일에 5번 시도하기',
  '행동 충동이 생겼을 때 10초 멈추기',
  '나에게 효과적인 대체 행동 2개 찾기'
];
const ACTIVITIES = ['공부','스마트폰','영상 시청','대화','휴식','이동','취침 준비'];
const AWARE_TIMINGS = ['하는 도중','끝난 직후','한참 뒤'];
// 대조 조건: 충동은 가만히 둬도 줄 수 있어서, 대체 행동의 효과를 비교하는 기준으로 사용
const CONTROL = {
  name: '아무것도 하지 않고 1분 기다리기',
  desc: '특별한 방법 없이 하던 일을 잠시 멈추고 1분 동안 기다려보세요. 충동이 저절로 얼마나 줄어드는지 확인하는 비교 기준이에요.',
  dur: 60,
  control: true
};
function isControl(name){ return name === CONTROL.name; }
const MIN_TRIES = 3; // 이 횟수 이상 시도해야 '효과적'이라고 표시
const FEELINGS = ['불안','스트레스','지루함','피곤함','집중','건조함 또는 거친 촉감','무의식적','잘 모르겠음'];

const METHODS = {
  '건조함 또는 거친 촉감': [
    {name:'립밤 바르고 물 한 모금 마시기', desc:'입술이 건조하면 충동이 더 강해져요. 손을 대는 대신 립밤과 물로 먼저 달래주세요.', dur:60},
    {name:'손톱 파일로 거친 부분 정리하기', desc:'신경 쓰이는 거친 부분을 안전하게 다듬어보세요.', dur:60}
  ],
  '불안': [
    {name:'양손 맞잡고 세 번 호흡하기', desc:'양손을 가볍게 맞잡고 천천히 세 번 숨을 들이쉬고 내쉬어보세요.', dur:45},
    {name:'짧은 호흡 4-4-4', desc:'4초 들이쉬고, 4초 멈추고, 4초 내쉬는 것을 세 번 반복해보세요.', dur:45}
  ],
  '스트레스': [
    {name:'양손 맞잡고 세 번 호흡하기', desc:'양손을 가볍게 맞잡고 천천히 세 번 숨을 들이쉬고 내쉬어보세요.', dur:45},
    {name:'어깨 힘 풀고 목 스트레칭', desc:'어깨를 크게 한 번 들어올렸다가 툭 내려놓아보세요.', dur:30}
  ],
  '지루함': [
    {name:'피젯이나 작은 물건 만지기', desc:'손에 펜이나 클립 같은 작은 물건을 쥐고 30초 동안 다른 감각에 집중해보세요.', dur:30},
    {name:'손가락 운동 5회', desc:'손가락을 하나씩 펴고 접기를 다섯 번 반복해보세요.', dur:30}
  ],
  '피곤함': [
    {name:'물 마시고 잠시 눈 감기', desc:'물을 한 모금 마시고 30초 동안 눈을 감고 쉬어보세요.', dur:30},
    {name:'가벼운 스트레칭', desc:'목과 손목을 가볍게 스트레칭해보세요.', dur:30}
  ],
  '집중': [
    {name:'손에 펜이나 작은 물체 쥐기', desc:'집중할 때 손이 심심하지 않도록 펜이나 작은 물체를 쥐어보세요.', dur:30},
    {name:'피젯 사용하기', desc:'피젯을 만지며 집중을 이어가보세요.', dur:30}
  ],
  '무의식적': [
    {name:'손에 물건 쥐고 감각 전환하기', desc:'손에 펜이나 작은 물건을 쥐고 30초 동안 다른 감각에 집중해보세요.', dur:30},
    {name:'10초 멈추기', desc:'지금 하려던 행동을 10초만 멈추고 손을 무릎 위에 두어보세요.', dur:10}
  ],
  '잘 모르겠음': [
    {name:'손에 물건 쥐고 감각 전환하기', desc:'손에 펜이나 작은 물건을 쥐고 30초 동안 다른 감각에 집중해보세요.', dur:30},
    {name:'물 마시기', desc:'물을 한 모금 마시고 지금 상태를 잠시 살펴보세요.', dur:20}
  ]
};

/* 대체 행동별 근거 (HRT: 습관 반전 훈련, ComB: 종합 행동 모델) */
const WHY = {
  '아무것도 하지 않고 1분 기다리기': {theory:'비교 기준(대조 조건)', text:'충동은 가만히 둬도 시간이 지나면 줄어들 수 있어요. 아무것도 하지 않았을 때 얼마나 줄어드는지 알아야, 다른 방법이 정말 도움이 됐는지 비교할 수 있어요.'},
  '립밤 바르고 물 한 모금 마시기': {theory:'ComB 모델 · 감각(Sensory) 영역', text:'입술의 건조함이나 거친 촉감이 트리거일 때, 손으로 뜯는 대신 그 감각을 채워주는 대체물을 쓰는 것이 ComB의 감각 개입 예시예요. 립밤(ChapStick)도 대표적인 예시로 소개돼요.'},
  '손톱 파일로 거친 부분 정리하기': {theory:'ComB 모델 · 감각 영역 / 자극 통제', text:'거친 부분이 신경 쓰여 뜯게 될 때는 그 자극 자체를 줄이는 것이 도움이 될 수 있어요. 환경과 자극을 바꿔 행동을 하기 어렵게 만드는 자극 통제를 응용한 방법이에요.'},
  '양손 맞잡고 세 번 호흡하기': {theory:'습관 반전 훈련(HRT) · 경쟁 반응 + 이완', text:'양손을 맞잡으면 입술이나 피부에 손이 갈 수 없어요. 주먹 쥐기, 손 깔고 앉기처럼 손을 정적으로 쓰는 경쟁 반응과 같은 원리예요. 호흡은 HRT의 이완 훈련을 응용했어요.'},
  '짧은 호흡 4-4-4': {theory:'HRT 이완 훈련 · ComB 정서(Affective) 영역', text:'불안이나 긴장이 트리거일 때는 감정을 조절하는 기술이 개입으로 쓰여요. 규칙적인 호흡은 HRT의 이완 훈련을 응용한 방법이에요.'},
  '어깨 힘 풀고 목 스트레칭': {theory:'HRT 이완 훈련 (응용)', text:'긴장이 쌓여서 손이 가는 경우, 몸의 긴장을 풀어주는 것이 HRT의 이완 훈련 요소예요. 이 동작은 그 원리를 간단하게 응용한 거예요.'},
  '피젯이나 작은 물건 만지기': {theory:'ComB 감각 영역 · 경쟁 반응', text:'피젯 장난감이나 말랑한 공 같은 물건은 ComB에서 소개되는 감각 대체물이에요. 손을 다른 물건으로 채우는 경쟁 반응 역할도 해요.'},
  '손가락 운동 5회': {theory:'HRT 경쟁 반응 (응용)', text:'손을 다른 움직임으로 쓰게 해서 뜯는 동작과 동시에 할 수 없게 만드는 경쟁 반응의 원리를 응용했어요.'},
  '물 마시고 잠시 눈 감기': {theory:'HRT 이완 훈련 · 경쟁 반응 (응용)', text:'피곤할 때 무의식적으로 손이 가는 경우가 있어요. 물을 마시고 쉬는 동안 손과 입이 다른 행동에 쓰이도록 한 응용이에요.'},
  '가벼운 스트레칭': {theory:'HRT 이완 훈련 (응용)', text:'목과 손목을 풀어 긴장을 낮추고, 그동안 손이 뜯는 행동에 쓰이지 않도록 하는 응용이에요.'},
  '손에 펜이나 작은 물체 쥐기': {theory:'HRT 경쟁 반응', text:'집중할 때 손이 비어 있으면 뜯기로 이어지기 쉬워요. 손에 물체를 쥐어 두는 것은 손을 다른 행동으로 채우는 경쟁 반응 원리를 응용했어요.'},
  '피젯 사용하기': {theory:'ComB 감각 영역 · 경쟁 반응', text:'피젯은 ComB에서 소개되는 감각 대체물이에요. 집중을 이어가면서 손을 다른 곳에 쓰게 해요.'},
  '손에 물건 쥐고 감각 전환하기': {theory:'HRT 경쟁 반응 · ComB 감각 영역', text:'손에 물건을 쥐면 뜯는 동작을 하기 어려워지고(경쟁 반응), 다른 촉감에 주의를 옮길 수 있어요(감각 대체).'},
  '10초 멈추기': {theory:'HRT 알아차림 훈련 + 경쟁 반응', text:'HRT는 행동을 알아차리는 훈련에서 시작해요. 알아차린 순간 잠깐 멈추고 손을 무릎 위에 두는 것은 알아차림과 정적인 경쟁 반응을 합친 가장 간단한 형태예요.'},
  '물 마시기': {theory:'HRT 경쟁 반응 (응용)', text:'손과 입을 다른 행동에 쓰면서, 지금 상태를 잠시 살펴보는 시간을 만드는 응용이에요.'}
};
function theoryOf(name){ return (WHY[name] && WHY[name].theory) || ''; }

function timingLead(t){
  if(t === '하는 도중') return '지금 이어지고 있는 행동을 잠시 멈추고, 아래 방법을 해보세요.';
  if(t === '끝난 직후') return '방금 알아차린 것만으로도 큰 한 걸음이에요. 다음 충동에 대비해 아래 방법을 연습해봐요.';
  if(t === '한참 뒤') return '늦게라도 알아차렸다면 충분해요. 다음에 비슷한 순간이 오면 쓸 방법을 미리 연습해봐요.';
  return '알아차린 것만으로도 변화가 시작됐어요.';
}

const SAVE_ERROR_MESSAGE = '저장에 실패했어요. 인터넷 연결을 확인해주세요.';
const LOAD_ERROR_MESSAGE = '기록을 불러오지 못했어요. 인터넷 연결을 확인해주세요.';

/* ---------------------------- 아이디·인증 ---------------------------- */
// Supabase Auth 는 이메일 기반이라, 아이디를 내부적으로 "아이디@hlex.local" 로 변환해서 사용한다.
const USERNAME_DOMAIN = '@hlex.local';
function usernameToEmail(username) {
  return String(username).trim().toLowerCase() + USERNAME_DOMAIN;
}
// 내부 이메일에서 아이디를 되돌린다. (프로필에 아이디가 없는 경우의 대비책)
function emailToUsername(email) {
  const e = String(email || '');
  return e.endsWith(USERNAME_DOMAIN) ? e.slice(0, -USERNAME_DOMAIN.length) : '';
}
function isValidUsername(u) {
  return /^[a-z0-9_]{3,20}$/i.test(String(u).trim());
}
// 회원가입 입력 검증: 통과하지 못하면 사용자에게 보여줄 문구를 함께 반환한다.
function validateCredentials(username, password) {
  if (!isValidUsername(username)) return { ok: false, message: '아이디는 영문/숫자/밑줄 3~20자로 입력해주세요.' };
  if (!password || String(password).length < 6) return { ok: false, message: '비밀번호는 6자 이상이어야 해요.' };
  return { ok: true, message: '' };
}
// Supabase 오류 메시지를 사용자가 이해할 수 있는 문구로 변환한다. (네트워크 오류와 인증 오류를 구분)
function friendlyAuthError(kind, message) {
  const m = String(message || '');
  if (/failed to fetch|networkerror|network request failed|load failed|fetch failed/i.test(m)) {
    return '서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 시도해주세요.';
  }
  if (/rate limit|too many/i.test(m)) return '요청이 너무 많아요. 잠시 후 다시 시도해주세요.';
  if (kind === 'signup') {
    if (/already|registered|exists/i.test(m)) return '이미 사용 중인 아이디예요.';
    if (/password/i.test(m)) return '비밀번호는 6자 이상이어야 해요.';
    return '가입에 실패했어요. 잠시 후 다시 시도해주세요.';
  }
  if (/invalid login|invalid credentials/i.test(m)) return '아이디 또는 비밀번호가 올바르지 않아요.';
  if (/not confirmed/i.test(m)) return '계정 인증이 완료되지 않았어요.';
  return '로그인에 실패했어요. 잠시 후 다시 시도해주세요.';
}

/* ---------------------------- 집계 함수 ---------------------------- */
function todayCount(list, now) {
  const today = new Date(now === undefined ? Date.now() : now);
  today.setHours(0, 0, 0, 0);
  return list.filter(r => r.ts >= today.getTime()).length;
}
function mostFrequent(arr) {
  if (!arr.length) return null;
  const counts = {};
  arr.forEach(v => counts[v] = (counts[v] || 0) + 1);
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
}
function hourBucketLabel(records) {
  if (!records.length) return null;
  const counts = {};
  records.forEach(r => { const h = new Date(r.ts).getHours(); counts[h] = (counts[h] || 0) + 1; });
  const h = parseInt(Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0], 10);
  const ampm = h < 12 ? '오전' : '오후';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${ampm} ${h12}시경`;
}
// 알아차린 시점(하는 도중/끝난 직후/한참 뒤) 분포와, 6건 이상일 때 "하는 도중" 비율의 변화
function summarizeTiming(records) {
  const counts = {};
  AWARE_TIMINGS.forEach(t => counts[t] = 0);
  const timed = records.filter(r => r.awareTiming && counts[r.awareTiming] !== undefined).slice().sort((a, b) => a.ts - b.ts);
  timed.forEach(r => counts[r.awareTiming]++);
  const pct = arr => arr.length ? Math.round(arr.filter(r => r.awareTiming === '하는 도중').length / arr.length * 100) : 0;
  let trend = null;
  if (timed.length >= 6) {
    const half = Math.floor(timed.length / 2);
    trend = { first: half, recent: timed.length - half, firstPct: pct(timed.slice(0, half)), recentPct: pct(timed.slice(half)) };
  }
  return { total: timed.length, counts, trend };
}

/* ---------------------------- 실험 통계·추천 ---------------------------- */
// 방법별 평균 충동 감소(전-후)와 시도 횟수
function methodStats(exps) {
  const by = {};
  exps.forEach(e => {
    if (e.before == null || e.after == null) return;
    if (!by[e.method]) by[e.method] = { sum: 0, count: 0 };
    by[e.method].sum += (e.before - e.after);
    by[e.method].count += 1;
  });
  return Object.entries(by).map(([method, v]) => ({ method, avg: v.sum / v.count, count: v.count })).sort((a, b) => b.avg - a.avg);
}
// 비교 기준("아무것도 하지 않고 기다리기")의 평균 감소
function controlBaseline(experiments) {
  return methodStats(experiments.filter(e => isControl(e.method)))[0] || null;
}
function fmtChange(avg) {
  if (avg > 0) return `평균 ${avg.toFixed(1)}점 감소`;
  if (avg < 0) return `평균 ${Math.abs(avg).toFixed(1)}점 증가`;
  return '변화 없음';
}
// 전체 실험에서 가장 효과가 좋았던 방법. 기다리기(대조)는 제외하고, MIN_TRIES 미만이면 잠정으로 표시한다.
function bestMethodOverall(experiments) {
  const stats = methodStats(experiments.filter(e => !isControl(e.method)));
  const best = stats.find(x => x.count >= MIN_TRIES) || stats[0] || null;
  return { best, provisional: !!best && best.count < MIN_TRIES };
}
// 추천 규칙:
// 1) 해당 느낌의 실험이 없으면 기본 방법
// 2) MIN_TRIES 회 이상 시도해 효과가 확인된 방법이 없으면, 가장 덜 시도한 방법을 제안
// 3) 효과가 확인된 방법이 있어도 3번에 한 번은 덜 시도한 방법을 제안 (편향 방지)
// 4) 그 외에는 효과가 확인된 방법
function suggestMethod(feeling, experiments, opts) {
  opts = opts || {};
  const pool = METHODS[feeling] || METHODS['잘 모르겠음'];
  const exps = experiments.filter(e => e.feeling === feeling);
  const stats = methodStats(exps);
  const countOf = name => (stats.find(x => x.method === name) || { count: 0 }).count;
  const withTag = (m, tag) => Object.assign({}, m, { tag });
  if (exps.length === 0) return withTag(pool[0], '');
  const candidates = (exps.length >= 2 && !opts.noControl) ? pool.concat([CONTROL]) : pool;
  const leastTried = candidates.slice().sort((a, b) => countOf(a.name) - countOf(b.name))[0];
  const qualified = stats.filter(x => x.count >= MIN_TRIES && x.avg > 0 && pool.some(m => m.name === x.method));
  if (qualified.length === 0) return withTag(leastTried, '더 시도해볼 방법');
  if (exps.length % 3 === 0 && countOf(leastTried.name) < MIN_TRIES) return withTag(leastTried, '덜 시도한 방법');
  return withTag(pool.find(m => m.name === qualified[0].method), '효과가 좋았던 방법');
}

return {
  BEHAVIORS, SITUATIONS, GOALS, ACTIVITIES, AWARE_TIMINGS, FEELINGS, CONTROL, MIN_TRIES, METHODS, WHY,
  SAVE_ERROR_MESSAGE, LOAD_ERROR_MESSAGE, USERNAME_DOMAIN,
  isControl, theoryOf, timingLead,
  usernameToEmail, emailToUsername, isValidUsername, validateCredentials, friendlyAuthError,
  todayCount, mostFrequent, hourBucketLabel, summarizeTiming,
  methodStats, controlBaseline, fmtChange, bestMethodOverall, suggestMethod
};
});
