# 알아챔 by HLEX

> 건강한 변화는 알아차림에서 시작됩니다.

[![test](https://github.com/kyu-sw/HLEX/actions/workflows/test.yml/badge.svg)](https://github.com/kyu-sw/HLEX/actions/workflows/test.yml)

손톱 물어뜯기·입술 뜯기·피부 뜯기 같은 **신체집중반복행동(BFRB)** 을 겪는 사람이, 행동이 일어나는 순간을 알아차려 기록하고, 상황에 맞는 **대체 행동을 직접 실험**하며 *나에게 실제로 효과가 있는 방법*을 찾아가도록 돕는 자가관리 웹 앱입니다.

- **데모**: https://kyu-sw.github.io/HLEX/ (가입 후 사용. 서버 연결 없이 둘러보려면 `config.js` 를 지우고 `index.html` 을 열면 데모 모드로 실행됩니다)
- **팀/프로젝트**: HLEX (Healthier Life Experience) · 건양대학교 캡스톤 · 1인 수행
- **문서**: [기본 설계 계획서](docs/design/01-basic-design-plan.pdf) · [상세 설계서](docs/design/02-detailed-design.pdf) · [유사 앱 조사](docs/market-research.md) · [참고문헌](docs/references.md) · [파일럿 계획·결과](docs/pilot/README.md)

<p>
  <img src="docs/images/ui/ui06_home.png" width="190" alt="홈 화면">
  <img src="docs/images/ui/ui09_coach.png" width="190" alt="코치 화면: 대체 행동 추천">
  <img src="docs/images/ui/ui10_why.png" width="190" alt="근거 확인">
  <img src="docs/images/ui/ui18_effects.png" width="190" alt="느낌별 효과 비교">
</p>

> 화면은 예시 데이터를 넣고 캡처한 것입니다. 전체 화면은 [상세 설계서 6장](docs/design/02-detailed-design.pdf)에 있습니다.

---

## 1. 배경과 필요성

- 대학생 4,335명을 조사한 연구에서 59.55% 가 경미한 수준의 BFRB 를 경험했고 12.27% 는 임상적으로 의미 있는 수준이었습니다. 고통을 느끼면서도 도움을 구한 사람은 드물었습니다. ([Houghton et al., 2018](https://pubmed.ncbi.nlm.nih.gov/30300869/))
- 행동은 대부분 무의식적·습관적으로 일어나 **끝난 뒤에야 알아차리고**, 지속되면 상처와 감염으로 이어질 수 있습니다.
- 같은 입술 뜯기라도 원인(건조함, 불안, 지루함, 집중 등)이 달라서 **모두에게 같은 대처법이 효과적일 수 없습니다.**

## 2. 핵심 기능

| 기능 | 설명 |
|---|---|
| 원터치 알아차림 기록 | 행동을 고르는 즉시 저장. 알아차린 시점(하는 도중/끝난 직후/한참 뒤)·활동·느낌·충동 강도(1~5)는 선택 입력 |
| 순간 개입 코치 | 느낌에 맞는 대체 행동 추천 + **"왜 이 방법인가요?"** 로 이론적 근거 표시 |
| 대체 행동 실험실 | 실험 전·후 충동 강도 비교, 도움 여부 기록. **"아무것도 하지 않고 1분 기다리기"** 를 비교 기준(대조)으로 제공 |
| 나의 HLEX 지도 | 잦은 시간대·상황·느낌, 알아차린 시점 분포·변화, 방법별 효과(3회 미만은 "잠정"), 기다리기 대비 차이 |
| 다음 계획 | 충동이 가라앉았거나 한참 뒤 알아차린 경우, 실험 대신 "다음에 이런 상황이면 이 방법" 계획 제시 |
| 예방 모드 | 상황·집중 시간 선택 → 타이머 → 종료 후 체크인 |
| 계정·데이터 | 아이디 가입/로그인, 기록 내보내기(JSON), 전체 초기화, 사용자별 데이터 분리 |

## 3. 유사 앱과의 차이

기록·트리거 분석·대체 행동 목록은 이미 여러 앱이 제공합니다. ([조사 결과](docs/market-research.md))

| | 일반적인 BFRB 앱 | 알아챔 |
|---|---|---|
| 방법별 효과를 **내 데이터로** 비교 | 조사한 설명에서는 확인하지 못함 | 실험 전후 비교, 3회 이상이면 확정 |
| 자연 감소와 구분 | 확인하지 못함 | 기다리기 대조 실험 |
| 이미 끝난 행동 | 확인하지 못함 | 알아차린 시점별 흐름 분기 |
| 연속 기록(스트릭) | 많음 | 사용하지 않음 (끊김으로 인한 자책 방지) |
| 자동 감지·사진·푸시 알림 | 일부 제공 | 미제공 (향후 과제) |

앱 설명만 읽고 정리한 것이라 "경쟁 앱에 없다"가 아니라 "조사한 설명에서 확인하지 못했다"로 표현했습니다.

## 4. 기술 구조

<img src="docs/images/diagrams/arch.png" width="720" alt="시스템 아키텍처">

| 구분 | 내용 |
|---|---|
| 클라이언트 | HTML/CSS/JavaScript (프레임워크 없음), GitHub Pages 정적 배포 |
| 핵심 로직 | [`src/logic.js`](src/logic.js) — DOM·네트워크와 분리된 순수 함수 (자동 시험 대상) |
| 백엔드 | Supabase (Auth + PostgreSQL), [`supabase/schema.sql`](supabase/schema.sql) |
| 보안 | Row Level Security 로 사용자는 본인 행만 조회·수정 |
| 인증 | Supabase 는 이메일 기반이라 아이디를 내부적으로 `아이디@hlex.local` 로 변환 (`Confirm email` 비활성화 필요) |

데이터 모델: `profiles`, `records`, `experiments`, `prevention_sessions` ([상세 설계서 3.1](docs/design/02-detailed-design.pdf)).

### 4.1 입력 검증과 오류 처리

사용자 입력과 서버 오류는 [`src/logic.js`](src/logic.js) 에서 처리하며, 시험으로 검증합니다.

```mermaid
sequenceDiagram
  actor U as 사용자
  participant A as 앱
  participant S as Supabase Auth
  U->>A: 아이디, 비밀번호 입력
  A->>A: validateCredentials 로 입력 검증
  A->>A: usernameToEmail 로 아이디를 내부 이메일로 변환
  A->>S: signUp 또는 signInWithPassword
  S-->>A: 세션 또는 오류
  A->>A: friendlyAuthError 로 오류를 사용자 문구로 변환
  A-->>U: 온보딩 또는 홈 이동, 실패 시 안내 문구
```

| 상황 | 처리 | 코드 |
|---|---|---|
| 아이디 형식 오류 (영문·숫자·밑줄 3~20자) / 비밀번호 6자 미만 | 입력칸 아래에 사유별 문구 표시 | `validateCredentials` |
| 중복 아이디 | "이미 사용 중인 아이디예요." | `friendlyAuthError('signup', …)` |
| 아이디·비밀번호 불일치 | "아이디 또는 비밀번호가 올바르지 않아요." | `friendlyAuthError('login', …)` |
| 네트워크 오류 | "서버에 연결하지 못했어요…" (인증 오류와 구분) | `friendlyAuthError` |
| 기록·실험 저장 실패 | "저장에 실패했어요" 안내, 성공 안내가 덮어쓰지 않음, 화면 사용은 계속 | `reportSaveError` (index.html) |
| 불러오기 실패 | "기록을 불러오지 못했어요" 안내 | `loadData` |
| 전체 초기화 중 서버 삭제 실패 | 화면 데이터를 지우지 않음 | `doReset` |
| `aware_timing` 컬럼이 없는 이전 스키마 | 컬럼 없이 다시 저장해 기록 손실 방지 | `insertRecord` |

### 4.2 대체 행동 추천 규칙

추천은 **규칙 기반**이며 머신러닝 모델이 아닙니다. 느낌별 후보 방법과 사용자의 과거 실험 결과로 정해집니다. (`suggestMethod`)

```mermaid
flowchart TD
  A["느낌 선택"] --> B{"해당 느낌의 실험 기록이 있나?"}
  B -->|"없음"| C["기본 방법 추천"]
  B -->|"있음"| D{"3회 이상 시도해 효과가 확인된 방법이 있나?"}
  D -->|"없음"| E["가장 덜 시도한 방법 제안"]
  D -->|"있음"| F{"실험 횟수가 3의 배수이고 덜 시도한 방법이 있나?"}
  F -->|"예"| E
  F -->|"아니오"| G["효과가 확인된 방법 추천"]
```

각 방법의 이론적 근거(습관 반전 훈련의 경쟁 반응·이완 훈련, ComB 의 감각·정서 영역)는 앱의 "왜 이 방법인가요?" 에서 확인할 수 있고, 출처는 [참고문헌](docs/references.md)에 있습니다. 이 이론들은 BFRB 치료에서 쓰이는 원리이며 **개별 방법이 앱에서 효과가 있는지는 입증된 것이 아닙니다.** 그래서 사용자가 직접 실험으로 확인하도록 설계했습니다.

## 5. 행동 변화 지표

| 지표 | 정의 | 산출 |
|---|---|---|
| 충동 감소 | 실험 전 − 후 충동 강도의 평균 (기다리기 제외) | `analysis/pilot_metrics.sql` 4번 |
| 방법별 효과 | 방법별 평균 감소, 3회 이상이면 확정 | 5번 |
| 기다리기 대비 추가 감소 | 방법별 평균 감소 − 기다리기 평균 감소 | 6번 |
| 알아차린 시점 변화 | "하는 도중" 비율의 앞 절반 → 뒤 절반 변화 | 7·8번 |
| 실험 참여율 / 재사용 | 기록한 사용자 중 실험 1회 이상 / 이틀 이상 기록 | 2·3번 |
| 사용성 | SUS 점수 | [파일럿 문서](docs/pilot/README.md) |

**파일럿 결과는 아직 집계 전입니다.** 결과 표는 [docs/pilot/README.md](docs/pilot/README.md) 에 있으며, 실제 데이터가 모이면 채웁니다. 표본이 작을 것이므로 효과 입증이 아니라 예비 관찰로 해석합니다.

## 6. 실행 방법

### 6.1 바로 보기 (데모 모드)
`config.js` 없이 `index.html` 을 브라우저로 열면 서버 연결 없이 앱 흐름을 둘러볼 수 있습니다. (데이터는 저장되지 않음)

### 6.2 직접 배포·재현하기
1. [supabase.com](https://supabase.com) 에서 무료 프로젝트를 만듭니다.
2. **SQL Editor** 에 [`supabase/schema.sql`](supabase/schema.sql) 전체를 붙여넣고 실행합니다. (여러 번 실행해도 안전)
3. **Authentication → Providers → Email** 에서 **Confirm email** 을 끕니다.
4. `config.example.js` 를 `config.js` 로 복사하고 **Project URL** 과 **Publishable key** 를 넣습니다.
   - Publishable key 는 브라우저에 공개되어도 안전한 키이며, 데이터 보호는 Row Level Security 가 담당합니다.
   - **Secret key(service_role)는 절대 넣거나 커밋하지 마세요.**
5. GitHub 저장소 **Settings → Pages** 에서 Branch `main`, 폴더 `/ (root)` 를 선택하면 배포됩니다. 로컬에서는 `index.html` 을 바로 열어도 됩니다.

## 7. 테스트

```bash
npm test      # Node.js 18 이상, 별도 패키지 설치 불필요
```

| 파일 | 검증 내용 |
|---|---|
| [`tests/logic.test.js`](tests/logic.test.js) | 아이디 검증·변환, 인증 오류 문구, 방법별 통계, 추천 규칙(기본/덜 시도한 방법/효과 확정/3번에 한 번 탐색/기다리기 제외), 알아차린 시점 집계, 시간대·오늘 횟수, 모든 방법에 근거가 있는지 |
| [`tests/index.test.js`](tests/index.test.js) | `index.html` 스크립트 문법, `config.js`·`src/logic.js` 로딩 순서, 설정 예시에 비밀 키가 없는지, 앱이 쓰는 DB 컬럼과 RLS 가 `schema.sql` 에 있는지 |

`push` 와 `pull request` 마다 GitHub Actions ([`.github/workflows/test.yml`](.github/workflows/test.yml))가 Node 20·22 에서 같은 시험을 실행합니다.

선택 실행: [`tests/e2e/auth_and_flow.py`](tests/e2e/auth_and_flow.py) 는 가짜 Supabase 를 주입한 브라우저(Playwright)로 가입·로그인 오류 문구, 온보딩, 기록 → 코치 → 실험 → 지도 흐름, 저장 실패 안내를 확인합니다. (`pip install playwright && playwright install chromium` 후 실행, CI 에는 포함되지 않음)

시험 범위의 한계: 실제 Supabase 서버와의 연동은 자동 시험에 포함되지 않았습니다. 서버 연동은 직접 가입·기록으로 확인했습니다.

## 8. 저장소 구조

```
.
├── index.html               앱 화면과 동작
├── src/logic.js             핵심 로직 (순수 함수, 시험 대상)
├── config.js                Supabase 연결 값 (Publishable key)
├── config.example.js        설정 예시
├── supabase/schema.sql      테이블·RLS·인덱스
├── analysis/pilot_metrics.sql   파일럿 지표 산출 쿼리
├── tests/                   자동 시험 (logic, index) + e2e/ (선택 실행)
├── docs/
│   ├── design/              기본 설계 계획서, 상세 설계서 (PDF·DOCX)
│   ├── images/              아키텍처·시퀀스·화면 이미지
│   ├── market-research.md   유사 앱 조사
│   ├── references.md        참고문헌
│   └── pilot/README.md      파일럿 계획·설문·결과 양식
└── .github/workflows/test.yml   CI
```

## 9. 한계와 향후 계획

- **효과 검증 전**: 파일럿 전이라 "개인별로 효과적인 방법을 찾아준다"는 가치를 아직 데이터로 입증하지 못했습니다. 충동 감소가 대체 행동 때문인지 기록하며 멈춘 효과인지는 대조 실험으로 일부만 구분됩니다.
- **규칙 기반 추천**: 데이터가 쌓이면 개인화 모델로 확장할 수 있는 구조이지만 현재는 규칙입니다.
- **의료 도구가 아님**: 진단·치료를 대신하지 않습니다. 상처·출혈·감염 의심 등이 있으면 전문가 상담을 권합니다.
- **미구현**: 푸시 알림(앱을 열어 둔 상태에서만 타이머 동작), 비밀번호 재설정·계정 탈퇴, 웨어러블·카메라 감지, 사진 기록.
- **가입 방식**: 이메일이 없어 비밀번호를 잊으면 복구할 수 없습니다.

## 10. 개인정보

꼭 필요한 정보만 수집하며, 기록 내보내기와 전체 삭제를 제공합니다. 사용자별 데이터는 Row Level Security 로 분리됩니다. 파일럿 결과에는 아이디 등 개인 정보를 포함하지 않습니다.
