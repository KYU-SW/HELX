# 선택 실행: 가짜 Supabase 를 주입한 브라우저 시험 (CI 에는 포함되지 않음)
#   pip install playwright && playwright install chromium
#   python tests/e2e/auth_and_flow.py
# 가입·로그인 오류 문구, 온보딩, 기록 → 코치 → 실험 → 지도 흐름, 저장 실패 안내를 확인한다.
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

INDEX_URL = (Path(__file__).resolve().parents[2] / 'index.html').as_uri()
STUB = """
window.__saveErr=false; window.__authMode='ok'; window.__inserts=[];
const res=()=> window.__saveErr?{error:{message:'boom'}}:{error:null};
const mk=(t)=>{const o={select:()=>o,eq:()=>o,order:()=>Promise.resolve({data:[],error:null}),maybeSingle:()=>Promise.resolve({data:null,error:null}),
 insert:(r)=>{window.__inserts.push([t,r]);return Promise.resolve(res());},upsert:(r)=>{window.__inserts.push([t+':upsert',r]);return Promise.resolve(res());},update:()=>o,delete:()=>o,
 then:(f,r)=>Promise.resolve(res()).then(f,r)};return o;};
const user={id:'u1',email:'hlex_demo@hlex.local'};
window.supabase={createClient:()=>({
  auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange:()=>{},signOut:async()=>({}),
    signInWithPassword:async()=>{ if(window.__authMode==='network') throw new Error('Failed to fetch'); if(window.__authMode==='invalid') return {data:null,error:{message:'Invalid login credentials'}}; return {data:{user,session:{}},error:null}; },
    signUp:async()=>{ if(window.__authMode==='dup') return {data:null,error:{message:'User already registered'}}; return {data:{user,session:{}},error:null}; }},
  from:(t)=>mk(t)})};
"""
errors = []
failed = []

def check(name, cond):
    print(('PASS ' if cond else 'FAIL ') + name)
    if not cond: failed.append(name)

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 440, 'height': 900})
    pg.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errors.append('console: ' + m.text) if m.type == 'error' and 'boom' not in m.text and 'Failed to load resource' not in m.text else None)
    pg.add_init_script(STUB)
    pg.goto(INDEX_URL); pg.wait_for_timeout(500)
    txt = lambda: pg.inner_text('#content')
    check('로그인 화면이 먼저 표시', '다시 오셨네요' in txt())
    pg.click('text=계정이 없으신가요? 회원가입')
    pg.fill('#signup-username', 'ab'); pg.fill('#signup-pw', 'secret1'); pg.click('button:has-text("회원가입")'); pg.wait_for_timeout(150)
    check('짧은 아이디 오류 문구', '영문/숫자/밑줄 3~20자' in txt())
    pg.fill('#signup-username', 'hlex_demo'); pg.fill('#signup-pw', '123'); pg.click('button:has-text("회원가입")'); pg.wait_for_timeout(150)
    check('짧은 비밀번호 오류 문구', '6자 이상' in txt())
    pg.evaluate("window.__authMode='dup'"); pg.fill('#signup-pw', 'secret1'); pg.click('button:has-text("회원가입")'); pg.wait_for_timeout(200)
    check('중복 아이디 문구', '이미 사용 중인 아이디예요' in txt())
    pg.evaluate("window.__authMode='ok'"); pg.click('button:has-text("회원가입")'); pg.wait_for_timeout(300)
    check('가입 성공 → 온보딩', '시작하기' in txt() and '알아챔' in txt())
    pg.evaluate("go('auth-login')"); pg.wait_for_timeout(100)
    pg.evaluate("window.__authMode='network'"); pg.fill('#login-username', 'hlex_demo'); pg.fill('#login-pw', 'secret1'); pg.click('button:has-text("로그인")'); pg.wait_for_timeout(200)
    check('네트워크 오류 문구', '서버에 연결하지 못했어요' in txt())
    pg.evaluate("window.__authMode='invalid'"); pg.click('button:has-text("로그인")'); pg.wait_for_timeout(200)
    check('잘못된 비밀번호 문구', '아이디 또는 비밀번호가 올바르지 않아요' in txt())
    pg.evaluate("window.__authMode='ok'"); pg.click('button:has-text("로그인")'); pg.wait_for_timeout(300)
    check('로그인 성공 → 온보딩 또는 홈', '시작하기' in txt() or '알아가는 중' in txt())
    pg.evaluate("DATA.onboarded=false; go('onboard-behavior')")
    pg.click('.chip:has-text("입술 뜯기")'); pg.click('button:has-text("다음")')
    pg.click('.chip:has-text("스마트폰을 볼 때")'); pg.click('button:has-text("다음")')
    pg.click('.chip.block >> nth=4'); pg.click('button:has-text("시작하기")'); pg.wait_for_timeout(300)
    check('온보딩 완료 → 홈', '오늘도 나를' in txt())
    pg.click('.hero-btn'); pg.click('.chip:has-text("입술")'); pg.wait_for_timeout(150)
    pg.click('.chip:has-text("하는 도중")'); pg.click('.chip:has-text("불안")'); pg.click('.intbtn >> nth=3')
    pg.click('button:has-text("다음")'); pg.wait_for_timeout(150)
    check('코치 화면 + 근거 버튼', '왜 이 방법인가요' in txt() and '이어지고 있는 행동' in txt())
    pg.click('button:has-text("왜 이 방법인가요")'); pg.wait_for_timeout(100)
    check('근거 모달', '입증된 것이 아니라서' in pg.inner_text('#screen'))
    pg.evaluate("document.querySelector('.modal-overlay').remove()")
    pg.click('button:has-text("실험 시작")'); pg.click('.intbtn >> nth=3'); pg.click('.footer-fixed .btn-primary'); pg.wait_for_timeout(150)
    pg.click('button:has-text("지금 끝내기")'); pg.click('.intbtn >> nth=1'); pg.click('button:has-text("결과 보기")')
    check('실험 결과 화면', '이번 실험에서' in txt())
    pg.evaluate("window.__saveErr=true")
    pg.click('.chip:has-text("도움이 됐어요")'); pg.wait_for_timeout(400)
    check('저장 실패 시 토스트 안내', '저장에 실패했어요' in pg.inner_text('#toast'))
    pg.evaluate("window.__saveErr=false")
    check('실험 기록이 서버로 전송됨', any(t == 'experiments' for t, _ in pg.evaluate('window.__inserts')))
    pg.evaluate("go('map')"); pg.wait_for_timeout(100)
    check('지도 화면', '나의 HLEX 지도' in txt() and '알아차린 시점' in txt())
    pg.evaluate("go('effects')"); pg.wait_for_timeout(100)
    check('효과 비교 화면', '느낌별 효과 비교' in txt())
    pg.evaluate("go('settings')"); pg.wait_for_timeout(100)
    check('설정 화면에 아이디 표시', 'hlex_demo' in txt())
    b.close()
print('JS errors:', errors)
sys.exit(1 if (errors or failed) else 0)
