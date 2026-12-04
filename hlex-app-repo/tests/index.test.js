// index.html / 설정 파일 / 스키마가 서로 맞게 구성되어 있는지 확인하는 구조 시험
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');

test('index.html 의 인라인 스크립트 문법이 올바르다', () => {
  const parts = html.split('<script>');
  const code = parts[parts.length - 1].split('</script>')[0];
  assert.doesNotThrow(() => new Function(code));
});

test('index.html 이 config.js 와 src/logic.js 를 불러온다 (앱 스크립트보다 앞)', () => {
  const iCfg = html.indexOf('src="config.js"');
  const iLogic = html.indexOf('src="src/logic.js"');
  const iApp = html.lastIndexOf('<script>');
  assert.ok(iCfg > 0 && iLogic > 0 && iApp > iLogic);
});

test('설정 예시 파일은 비밀 키가 아닌 자리표시자만 가진다', () => {
  const ex = read('config.example.js');
  assert.match(ex, /YOUR-PROJECT-REF/);
  assert.doesNotMatch(ex, /service_role|sb_secret/i);
  assert.doesNotMatch(read('config.js'), /service_role|sb_secret/i);
});

test('config.js 는 브라우저 전역 설정 객체를 정의한다', () => {
  const sandbox = { window: {} };
  new Function('window', read('config.js'))(sandbox.window);
  assert.match(sandbox.window.HLEX_CONFIG.SUPABASE_URL, /^https:\/\/.+\.supabase\.co$/);
  assert.match(sandbox.window.HLEX_CONFIG.SUPABASE_ANON_KEY, /^sb_publishable_/);
});

test('스키마(schema.sql)에 앱이 쓰는 모든 테이블·컬럼과 보안 정책이 있다', () => {
  const sql = read('supabase/schema.sql');
  for (const t of ['profiles', 'records', 'experiments', 'prevention_sessions']) {
    assert.match(sql, new RegExp(`create table if not exists public\\.${t}`), `${t} 테이블`);
    assert.match(sql, new RegExp(`alter table public\\.${t}\\s+enable row level security`), `${t} RLS`);
  }
  for (const col of ['aware_timing', 'before_val', 'after_val', 'primary_behavior', 'username']) assert.match(sql, new RegExp(col), col);
});

test('앱 코드가 사용하는 DB 컬럼은 모두 스키마에 정의되어 있다', () => {
  const sql = read('supabase/schema.sql');
  const used = new Set();
  for (const m of html.matchAll(/\b(aware_timing|before_val|after_val|primary_behavior|user_id)\b/g)) used.add(m[1]);
  for (const c of used) assert.match(sql, new RegExp(c), `${c} 가 schema.sql 에 없음`);
});
