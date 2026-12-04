// 실행: npm test  (Node.js 18 이상, 별도 패키지 설치 불필요)
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../src/logic.js');

const exp = (feeling, method, before, after) => ({ feeling, method, before, after });
const rep = (n, feeling, method, before, after) => Array.from({ length: n }, () => exp(feeling, method, before, after));

/* ---------------- 아이디·입력 검증 ---------------- */
test('아이디는 소문자·공백 제거 후 내부 이메일로 변환된다', () => {
  assert.equal(L.usernameToEmail('  HLEX_User1 '), 'hlex_user1@hlex.local');
});

test('내부 이메일에서 아이디를 되돌린다', () => {
  assert.equal(L.emailToUsername('hlex_demo@hlex.local'), 'hlex_demo');
  assert.equal(L.emailToUsername('someone@example.com'), '');
  assert.equal(L.emailToUsername(undefined), '');
  assert.equal(L.emailToUsername(L.usernameToEmail(' Abc ')), 'abc');
});

test('아이디 형식: 영문·숫자·밑줄 3~20자만 허용', () => {
  for (const ok of ['abc', 'a_b_1', 'A'.repeat(20)]) assert.equal(L.isValidUsername(ok), true, ok);
  for (const bad of ['ab', 'A'.repeat(21), '한글아이디', 'a b', 'a-b', '', 'a@b']) assert.equal(L.isValidUsername(bad), false, bad);
});

test('회원가입 검증: 아이디·비밀번호 오류마다 다른 문구를 돌려준다', () => {
  assert.deepEqual(L.validateCredentials('hlex_user', 'secret1'), { ok: true, message: '' });
  assert.match(L.validateCredentials('x', 'secret1').message, /아이디/);
  assert.match(L.validateCredentials('hlex_user', '12345').message, /6자 이상/);
  assert.match(L.validateCredentials('hlex_user', '').message, /6자 이상/);
});

test('인증 오류 문구: 네트워크 오류와 인증 오류를 구분한다', () => {
  assert.match(L.friendlyAuthError('login', 'Failed to fetch'), /서버에 연결하지 못했어요/);
  assert.match(L.friendlyAuthError('signup', 'TypeError: Load failed'), /서버에 연결하지 못했어요/);
  assert.equal(L.friendlyAuthError('login', 'Invalid login credentials'), '아이디 또는 비밀번호가 올바르지 않아요.');
  assert.equal(L.friendlyAuthError('signup', 'User already registered'), '이미 사용 중인 아이디예요.');
  assert.match(L.friendlyAuthError('signup', 'Password should be at least 6 characters'), /6자 이상/);
  assert.match(L.friendlyAuthError('login', 'email rate limit exceeded'), /너무 많아요/);
  assert.match(L.friendlyAuthError('login', undefined), /로그인에 실패/);
  assert.match(L.friendlyAuthError('signup', ''), /가입에 실패/);
});

/* ---------------- 실험 통계 ---------------- */
test('방법별 평균 감소와 시도 횟수를 계산하고, 값이 빠진 실험은 제외한다', () => {
  const stats = L.methodStats([exp('불안', 'A', 4, 2), exp('불안', 'A', 5, 2), exp('불안', 'B', 3, 3), exp('불안', 'B', null, 1), exp('불안', 'B', 4, undefined)]);
  assert.deepEqual(stats, [{ method: 'A', avg: 2.5, count: 2 }, { method: 'B', avg: 0, count: 1 }]);
});

test('변화 문구: 감소·증가·변화 없음', () => {
  assert.equal(L.fmtChange(1.25), '평균 1.3점 감소');
  assert.equal(L.fmtChange(-0.5), '평균 0.5점 증가');
  assert.equal(L.fmtChange(0), '변화 없음');
});

test('비교 기준(기다리기) 평균 감소를 계산한다', () => {
  const c = L.CONTROL.name;
  assert.equal(L.controlBaseline([exp('불안', 'A', 4, 2)]), null);
  assert.deepEqual(L.controlBaseline([exp('불안', c, 4, 3), exp('피곤함', c, 3, 3)]), { method: c, avg: 0.5, count: 2 });
});

test('가장 효과 좋은 방법: 3회 이상이면 확정, 미만이면 잠정, 기다리기는 제외', () => {
  const c = L.CONTROL.name;
  assert.deepEqual(L.bestMethodOverall([]), { best: null, provisional: false });
  assert.equal(L.bestMethodOverall(rep(5, '불안', c, 5, 1)).best, null);
  const confirmed = L.bestMethodOverall([exp('불안', 'A', 5, 1), ...rep(3, '불안', 'B', 4, 3)]);
  assert.equal(confirmed.best.method, 'B');      // 3회 이상 시도한 방법이 우선
  assert.equal(confirmed.provisional, false);
  const provisional = L.bestMethodOverall([exp('불안', 'A', 5, 1), exp('불안', 'B', 4, 3)]);
  assert.equal(provisional.best.method, 'A');
  assert.equal(provisional.provisional, true);
});

/* ---------------- 추천 규칙 ---------------- */
test('추천 1) 해당 느낌의 실험이 없으면 기본 방법, 태그 없음', () => {
  const m = L.suggestMethod('불안', []);
  assert.equal(m.name, L.METHODS['불안'][0].name);
  assert.equal(m.tag, '');
});

test('추천 2) 효과가 확인된 방법이 없으면 가장 덜 시도한 방법', () => {
  const first = L.METHODS['불안'][0].name, second = L.METHODS['불안'][1].name;
  const m = L.suggestMethod('불안', [exp('불안', first, 4, 2)]);
  assert.equal(m.name, second);
  assert.equal(m.tag, '더 시도해볼 방법');
});

test('추천 3) 효과가 확인된 방법이 있으면 추천하되 3번에 한 번은 덜 시도한 방법', () => {
  const first = L.METHODS['불안'][0].name, second = L.METHODS['불안'][1].name;
  let m = L.suggestMethod('불안', rep(4, '불안', first, 5, 2));    // 4회 → 효과 확인, 4 % 3 != 0
  assert.equal(m.name, first);
  assert.equal(m.tag, '효과가 좋았던 방법');
  m = L.suggestMethod('불안', rep(3, '불안', first, 5, 2));        // 3회 → 3 % 3 == 0 → 탐색
  assert.equal(m.tag, '덜 시도한 방법');
  assert.notEqual(m.name, first);
  assert.ok([second, L.CONTROL.name].includes(m.name));
});

test('추천 4) 효과가 없는(감소 0 이하) 방법은 확정되지 않는다', () => {
  const first = L.METHODS['불안'][0].name;
  assert.equal(L.suggestMethod('불안', rep(4, '불안', first, 3, 3)).tag, '더 시도해볼 방법');
});

test('실험이 2건 이상이면 기다리기가 후보에 들어가고, noControl 옵션이면 제외된다', () => {
  const [a, b] = L.METHODS['불안'].map(m => m.name);
  const exps = [...rep(3, '불안', a, 4, 2), ...rep(3, '불안', b, 4, 2)];   // 6건 → 6 % 3 == 0, 덜 시도한 것은 기다리기
  assert.equal(L.suggestMethod('불안', exps).name, L.CONTROL.name);
  assert.notEqual(L.suggestMethod('불안', exps, { noControl: true }).name, L.CONTROL.name);
});

test('다른 느낌의 실험은 추천에 영향을 주지 않는다', () => {
  const a = L.METHODS['건조함 또는 거친 촉감'][0].name;
  const m = L.suggestMethod('불안', rep(5, '건조함 또는 거친 촉감', a, 5, 1));
  assert.equal(m.name, L.METHODS['불안'][0].name);
  assert.equal(m.tag, '');
});

test('알 수 없는 느낌은 "잘 모르겠음" 방법으로 대체된다', () => {
  assert.equal(L.suggestMethod('없는느낌', []).name, L.METHODS['잘 모르겠음'][0].name);
});

/* ---------------- 알아차린 시점·집계 ---------------- */
const rec = (ts, t) => ({ ts, awareTiming: t });

test('알아차린 시점 분포: 6건 미만이면 변화(trend) 없음', () => {
  const s = L.summarizeTiming([rec(1, '하는 도중'), rec(2, '한참 뒤'), rec(3, '하는 도중'), rec(4, '')]);
  assert.deepEqual(s.counts, { '하는 도중': 2, '끝난 직후': 0, '한참 뒤': 1 });
  assert.equal(s.total, 3);
  assert.equal(s.trend, null);
});

test('알아차린 시점 변화: 시간순으로 앞 절반과 뒤 절반의 "하는 도중" 비율 비교', () => {
  const records = [
    rec(6, '하는 도중'), rec(5, '하는 도중'), rec(4, '하는 도중'),       // 입력 순서가 뒤섞여도 ts 순으로 정렬
    rec(3, '한참 뒤'), rec(2, '한참 뒤'), rec(1, '끝난 직후')
  ];
  assert.deepEqual(L.summarizeTiming(records).trend, { first: 3, recent: 3, firstPct: 0, recentPct: 100 });
});

test('가장 잦은 값과 시간대 문구', () => {
  assert.equal(L.mostFrequent([]), null);
  assert.deepEqual(L.mostFrequent(['a', 'b', 'b']), ['b', 2]);
  const at = h => ({ ts: new Date(2026, 10, 1, h, 30).getTime() });
  assert.equal(L.hourBucketLabel([]), null);
  assert.equal(L.hourBucketLabel([at(22), at(22), at(9)]), '오후 10시경');
  assert.equal(L.hourBucketLabel([at(0)]), '오전 12시경');
  assert.equal(L.hourBucketLabel([at(12)]), '오후 12시경');
});

test('오늘 횟수는 자정 이후 기록만 센다', () => {
  const now = new Date(2026, 10, 15, 14, 0).getTime();
  const list = [{ ts: new Date(2026, 10, 15, 0, 1).getTime() }, { ts: new Date(2026, 10, 14, 23, 59).getTime() }, { ts: now }];
  assert.equal(L.todayCount(list, now), 2);
});

test('알아차린 시점별 안내 문구', () => {
  assert.match(L.timingLead('하는 도중'), /멈추고/);
  assert.match(L.timingLead('끝난 직후'), /대비/);
  assert.match(L.timingLead('한참 뒤'), /미리 연습/);
  assert.match(L.timingLead(''), /시작됐어요/);
});

/* ---------------- 콘텐츠 데이터 무결성 ---------------- */
test('모든 느낌에 대체 행동이 있고, 모든 방법에 근거(WHY)와 시간이 정의되어 있다', () => {
  for (const f of L.FEELINGS) assert.ok(Array.isArray(L.METHODS[f]) && L.METHODS[f].length >= 2, `${f} 방법 부족`);
  const names = new Set();
  for (const f of Object.keys(L.METHODS)) for (const m of L.METHODS[f]) {
    names.add(m.name);
    assert.ok(m.desc && m.dur > 0, `${m.name} 설명/시간`);
    assert.ok(L.WHY[m.name] && L.WHY[m.name].theory && L.WHY[m.name].text, `${m.name} 근거 누락`);
  }
  assert.ok(L.WHY[L.CONTROL.name], '대조 실험 근거 누락');
  assert.ok(names.size >= 10);
});

test('비교 기준은 control 표시가 있고 일반 방법은 isControl 이 아니다', () => {
  assert.equal(L.CONTROL.control, true);
  assert.equal(L.isControl(L.CONTROL.name), true);
  assert.equal(L.isControl(L.METHODS['불안'][0].name), false);
});
