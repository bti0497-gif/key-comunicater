# 일본어 받침 표기 pilot 구현·검증 보고

2026-10-22, 작업 폴더 E:\Key Comunicater. **일본어 받침 표기 pilot 구현·검증 완료, 독립 검토 요청**. 이는 자체 구현/검증의 보고이며 독립 검토 통과, 규칙 동결, M2 전체 완료 또는 본 평가 시작 선언이 아니다. 터치 에뮬레이션의 첫 Enter 미수락 관찰과 물리 기기/HTML/OS 파일 경로 한계는 6절에 남긴다.

## 1. 출발점·보존·실제 차이

최종 로드맵, M2-2 Aside 추가 보고, M2-2 본 보고, 기존 C1 문서, 저장 계약/runbook 순으로 확인했다. M2-1 보완판 독립 재검토 통과와 Aside 단일 HTML 가져오기 성공은 이전 이력이다. 이번 Chrome 설정의 HTML 성공으로 바꿔 쓰지 않았다. 사용자의 새 받침 정책 때문에 pilot-2와 C1의 의미를 유지한 채 새 버전을 추가했다.

변경 전 기준본 **.baselines/japanese-coda-20261022-01**: 775파일 / 485,022,344바이트. Git HEAD/status/기존 dirty patch, 소스·잠금·빌드·문서·검증 자료/해시를 보존했다. HEAD는 기준본 manifest에 있고 기존 미커밋 변경을 이번 변경으로 소급하지 않는다. 기준본 전 파일 해시 및 현재 보호 대상 609파일을 재검사했다. M1/M2/독립 검토 증거, 기존 보고서, pilot-1/2, C1 JSON/문서, 원래 변환/천지인/일본어 사전 유틸과 package-lock은 그대로다. legacy 복제10파일도 기준본 원본과 바이트 일치한다. rule-hashes는 새 항목만 추가했다.

증거는 모두 [japanese-coda-20261022](verification/japanese-coda-20261022/)에 새로 작성했다. 기존 3061/3062/3063 및 사용자 origin/DB를 초기화하지 않았다. 새 **3077/3078**, 별도 API **4377**, DB scratch/artifacts/japanese-coda-browser-20261022/research.sqlite 사용. 두 origin은 최초 native IndexedDB 0건을 확인했으며 이제 빈 저장소가 아니다. 보존 상세: preservation-result.json. 기존 .baselines는 덮어쓰지 않았다.

## 2. 구현 파일과 계약

| 파일 | 변경 목적 |
|---|---|
| src/language-rules/japanese-pilot-3.json, japanese-coda.ts, japanese.ts, rule-hashes.json | 완성형 초/중/종성 분해, 받침 ㅇ/ㅅ, 응 충돌의 버전별 해석, 표준 토큰 생성 |
| src/experiment/engine.ts | pilot-3 조합·후보·확정 검증, 실제 물리 키 계획과 명시적 다음, 버전 1.1.0/verified-coda-1 |
| src/legacy/v1/**, src/research/replay-adapter-legacy.json | 원래 엔진/의존성과 기존 메시지 어댑터 내용 고정, old engine 1.0.3 재생 |
| src/experiment/storage.ts, src/research/contract.ts | rule/engine 일치 검사, 버전별 재생, 옛 payload/hash 유지와 새 source/dictionary 연결 |
| src/experiment/condition-candidate.ts, exploration.ts, japanese-b0-coda-candidate-1.json | 새 후보 ID의 실제 내용/해시를 실행에 연결; 기존 C1 유지 |
| japanese-coda-corpus.json, src/experiment/coda.ts | 새7개 및 기존23개를 새 실행 ID/버전의 development/validation 자료로 등록 |
| src/ExperimentApp.tsx | 새 pilot 기본 선택/원시 한글 조합 안내/새 버전 미리보기; 새 등록 대본도 development/권리 unknown 보존 |
| src/ExperimentApp.tsx, components/PhoneSimulator.tsx | 모바일 implicit grid 최소폭 문제와 한 줄 컨트롤 넘침만 보완 |
| scratch/test_coda.ts, check_coda.mjs, coda_browser_driver.mjs, coda_import_parts.ts, collect_coda.ts | 별도 시험·실제 UI 이벤트·전체 로그/DB/백업/원본 해시 검증 |

기존 엔진 유틸·사전·일본어 키 배열·modifier·모델 계수 및 SQLite schema/migration/API 접근 보호는 바꾸지 않았다. 서버는 loopback+정확한 origin+연결 키 보호를 유지한다. source 전체/새 파일 해시는 최종 source manifest와 build-identity에 남긴다.

정확한 정책은 [받침 pilot-3 규약](language-rules/JAPANESE_CODA_PILOT_3.md), 기계 판독 codaPolicy와 조건 패키지를 따른다. 핵심은 홍→ほん, 상포→さんぽ, 킷테→きって, 맛테→まって, 응→うん이다. 츠/쯔→つ는 유지한다. 본음이 지원되지 않으면 종성을 붙여 성공시키지 않으며 겹받침·다른 종성·불완전 자모를 거부한다. 단독/연속 ん·っ는 미지원, 지원 본음 뒤 어말 한 번의 특수음은 허용한다. 받침은 입력 표지이며 일률적인 발음 설명이 아니다.

‘응’ 직접 대응 및 ㄲ 등 독립 자모는 새 자동 경로에서 쓰지 않는다. 옛 응→ん/ㄲ→っ은 구버전 엔진에 보존했다. 새 **폰→ふぉん 특례는 미지원**이다. 포 본음은 ぽ이므로 퐁을 フォン 표기로 발명하지 않았다. 이 변화와 실패를 새 대본에 명시했다.

조합 중 다음 키는 경계, 조합 종료 후 공백은 실제 U+0020이다. 홍 뒤 경계 없이 ㅣㆍ면 ほあ, 홍→다음→아는 ほんあ다. 같은 줄 확정/LF/입력 완료는 각기 다르다. 모든 경계 키·자음 순환·modifier·후보·수정 타수를 비용에 포함한다. 잠정 가나를 확정 성공으로 보지 않는다.

## 3. 새 조건·재생 식별

- ja-min-pilot-3 / pilot 규칙 내용 SHA-256: **185d9a7eca4e2e417084fd826792a0f4f5b8cf64b6c3962a087526de0caee983**.
- ja-b0-coda-candidate-1 / pilot / freeze-review-candidate-not-approved, content SHA-256: **cf21a68d03a07e3fdc0ff748f785927ed4753429bec4a99ffa084d8931063ace**. 규칙/사전/배열/전이·계획기/B0 exact_text/전체 모델/정규화/정확도/실패·제외·지원 한계를 결합한다.
- 엔진 1.1.0 / mapping hangul-coda-1 / dictionary built-in-1 / planner verified-coda-1. 원시 실행 studyContext의 규칙·후보 내용, 모델, researchCapture의 실제 빌드·환경, message.replay의 사전 전체/소스 참조로 재현한다.
- 최종 앱 빌드: **m2-1-048bb7544da88638dff39a7da0a72c9a55e23d35d9d7c2656e59bf71f37576db**. JS index-DNmDdqjZ.js 965.67kB, CSS index-D6MmzpyI.css 56.35kB. 기존 500kB chunk 경고가 남고 legacy 엔진을 함께 보존하여 번들이 커졌다. 최적화/대형 재작성은 이번 범위가 아니다.
- 주 UI 7개 자동·초기 포인터 시험은 직전 **478eae6e…** 빌드, 모바일 수정/마지막 기본·대표 포인터와 다운로드/복원은 최종 **048bb754…** 빌드다. 변경 차이는 모바일 클래스뿐이며 엔진·규칙·사전 해시는 같다. 초기 build169d…는 UI 검증본으로 주장하지 않는다.

옛 M1 pilot-1/2 및 실제 M2-2 연구 JSON을 구버전 엔진으로 검증했고, old/new 혼합 pack도 통과했다. 엔진만 옛값/규칙만 옛값/C1만 옛값으로 바꾼 조합은 거부한다. ValidatedReadCache에 old→new를 읽히고 동일 new 재사용·payload 변조를 시험해 새 규칙을 옛 검증 결과로 오인하지 않음을 확인했다. 미지원 버전을 추정 이관하지 않는다.

## 4. 자동 시험과 대본 결과

Node **v22.12.0**, SQLite **3.47.0**, Vite **6.4.3**, Windows PowerShell. 원본에서 npm test를 실행하지 않고 별도 검토 사본을 만든 **check_coda.mjs**를 실행했다. 최종 회귀 **16명령 모두 종료 코드0**: M0/P0/N01–N04/K01/M1, 옛 JSON 재생/복원, M2 장애·멱등·동시/충돌·응답 유실·불변 메모·손상 보호/일관 복원, M2R01/M2R02, M2-2, 새 받침6시험군, tsc --noEmit, Vite build. 각 실제 명령·stdout/stderr/사본 위치는 checks-final/regression-results.json에 있다. npm.cmd run lint 및 루트 npm.cmd run build도 종료0. copied Vite build의 CSS는 증거 사본 스캔으로 크기가 다르며 실제 화면은 위 루트 빌드다.

새 test_coda 6시험군은 분해/미지원, 응·ㄲ 버전 충돌, 실제 조합/삭제/다음과 재음절화, 새7+재탐색23 전체 물리 재생, 과거/혼합/캐시·버전, fake-indexeddb→실제 HTTP/SQLite31실행→백업/새DB 복원을 검사한다. **fake-indexeddb 성공을 실제 화면 입력이나 파일 선택기 성공으로 쓰지 않는다.** 자동31실행 중1개는 중단 기록이다.

아래 단위는 **동작 수 / 모델 ms**, 천지인 변경 전은 고정 pilot-2 재생기이며 변경 후는 새 실행이다. 일본어 자판은30대본 전체에서 action/physical/candidate/rank/cost가 옛 버전과 동일함을 assert했다. 모델은 tap160, flick추가80, 후보탐색240, 순위당80, 확정160ms의 가정값이며 사람 실측값이 아니다.

| 대본(모두 development/validation) | 새 결과 | 천지인 이전 → 새 | 일본어 유지 |
|---|---|---|---|
| coda-basic | complete | 90 / 14400 → 78 / 12480 | 31 / 6080 |
| coda-boundaries | complete | 62 / 9920 → 47 / 7520 | 25 / 4640 |
| coda-representative | complete | 46 / 7760 → 46 / 7760 | 20 / 4560 |
| coda-conversion | complete | 52 / 10000 → 52 / 10000 | 24 / 6480 |
| coda-standalone | failed | 38 / 6080 → 0 / 0 | 15 / 2880 |
| coda-unsupported | failed | 0 / 0 → 0 / 0 | 0 / 0 |
| coda-legacy-special | failed | 5 / 800 → 5 / 800 | 5 / 1040 |
| coda-rerun-m1-yoon-user | complete | 46 / 7760 → 46 / 7760 | 20 / 4560 |
| coda-rerun-m1-vowels | complete | 79 / 12640 → 76 / 12160 | 30 / 5440 |
| coda-rerun-m1-mora | complete | 116 / 18560 → 101 / 16160 | 43 / 8480 |
| coda-rerun-m1-spelling | complete | 68 / 10880 → 68 / 10880 | 37 / 7040 |
| coda-rerun-m1-conversation | complete | 90 / 14400 → 87 / 13920 | 30 / 5680 |
| coda-rerun-m1-chat | complete | 59 / 9440 → 53 / 8480 | 21 / 4240 |
| coda-rerun-m1-boundaries | complete | 64 / 11600 → 64 / 11600 | 28 / 6160 |
| coda-rerun-m1-unsupported-kana | failed | 0 / 0 → 0 / 0 | 0 / 0 |
| coda-rerun-m1-unsupported-symbol | failed | 13 / 2720 → 13 / 2720 | 5 / 1440 |
| coda-rerun-m1-unknown-word | failed | 0 / 0 → 0 / 0 | 0 / 0 |
| coda-rerun-m1-laughter | failed | 0 / 0 → 0 / 0 | 0 / 0 |
| coda-rerun-m22-greeting | complete | 37 / 5920 → 37 / 5920 | 11 / 2080 |
| coda-rerun-m22-voicing | complete | 60 / 9600 → 57 / 9120 | 23 / 4000 |
| coda-rerun-m22-yoon | complete | 54 / 8640 → 54 / 8640 | 20 / 4000 |
| coda-rerun-m22-sokuon | complete | 60 / 9600 → 51 / 8160 | 22 / 4400 |
| coda-rerun-m22-length-nasal | complete | 38 / 6080 → 35 / 5600 | 15 / 3120 |
| coda-rerun-m22-spelling | complete | 18 / 2880 → 18 / 2880 | 14 / 2560 |
| coda-rerun-m22-homophones | complete | 52 / 10000 → 52 / 10000 | 24 / 6480 |
| coda-rerun-m22-boundaries | complete | 39 / 7200 → 39 / 7200 | 19 / 4080 |
| coda-rerun-m22-repeat | complete | 53 / 8480 → 47 / 7520 | 17 / 3440 |
| coda-rerun-m22-unsupported-kana | failed | 0 / 0 → 0 / 0 | 5 / 880 |
| coda-rerun-m22-unknown-word | failed | 24 / 4240 → 24 / 4240 | 7 / 1760 |
| coda-rerun-m22-unsupported-symbol | failed | 10 / 1600 → 10 / 1600 | 4 / 800 |

새7개 첫4개 양쪽 성공, 단독/연속 특수음·미지원 본음/기호·옛 폰 특례3개 실패 보존. 기존23개는16양쪽 완료/7실패로 기존 지원 결과를 유지했다. 원문·지정 읽기·출처/권리·시험 구별은 새 corpus 및 원래 corpus 참조에, 실제 키열/중간 상태/후보·모델·실패 위치는 automated-final/research-pack.json과 result.json에 있다. 새 원문은 사용자 예시와 직접 작성한 철자 대립이며 외부 자료 인용/원어민 검토 완료를 주장하지 않는다. 실패 대본을 삭제하거나 본 평가로 전환하지 않는다.

실제 키 예: 홍은 ㅅㅎ×2,ㆍ,ㅡ,ㅇㅁ → 홍, 그 뒤 다음1회. 킷은 ㄱㅋ×2,ㅣ,ㅅㅎ → 킷, 다음1회. 상은 ㅅㅎ,ㅣ,ㆍ,ㅇㅁ → 상. 테의 ㄷㅌ×2·모음 조합과 토큰 다음도 비용에 포함된다. 기본 대립 천지인90→78동작(14,400→12,480ms)은 옛 독립 약호/별도 토큰 대신 받침과 명시적 다음을 사용한 차이다. 상세 전후 물리 배열이 원시 근거이며 전체 최단 경로를 보장하지 않는다.

## 5. 실제 화면 입력·포인터 대조

Chrome extension, 데스크톱 기본 viewport1536×706, DPR1.25. 각 증거에 실제 키 중심/폭/elementFromPoint hit-test, 누름·이동·해제 명령, DOM trusted pointer 이벤트의 좌표/시각, 앱이 수락한 원시 키·의미 로그를 보존했다. 엔진 직접 호출·정답 삽입을 UI 입력으로 쓰지 않았다. 후보/팔레트는 실제 UI click 경로이며 ID 없는 해당 버튼은 low-level 이벤트 관찰 목록에서 빠진다. 그 부분은 앱의 후보/순위/물리/비용 전체 로그와 driver UI-click 기록을 대조했다.

기본 대립 실제 UI 양쪽78/31동작·12,480/6,080ms를3회(최종 빌드 포함) 재현했다. 경계47/25, 대표46/20, 변환52/24도 기대 전체 로그와 일치했다. 대표 しにょう/きょう/今日/きよ는7,760/4,560ms로 유지된다. 한쪽만 입력한 시험은 다른 자판0동작으로 보존했으며 양쪽 성공으로 계산하지 않았다. 직접 입력은 exact가 맞더라도 세션 상태 **interrupted**로 남긴다. 사람이 본 평가를 완주한 것으로 승격하지 않는다.

요청 간격과 실제 간격은 다르다. 아래 실제 값은 전체 관측 pointerdown 간격의 min/median/p95/max(ms)이며 자판 간 전환/드라이버 왕복 지연도 포함한다. ‘요청0’은 실제0ms/물리 고속 터치를 뜻하지 않는다.

| 증거 | 요청 gap(ms) | 관측 방식 | 실제 min/median/p95/max(ms) | 수락 동작 |
|---|---|---|---|---|
| ui-coda-basic-fast-1.json | 0 | 중간 확인 없음 | 36.3 / 43.1 / 993.2 / 1021.2 | 109 |
| ui-coda-basic-fast-2.json | 0 | 중간 확인 없음 | 35.8 / 41.4 / 1002.4 / 1020.5 | 109 |
| ui-coda-basic-checked.json | 0 | 매 키 확인 | 52.6 / 59.2 / 65.3 / 72.4 | 78 |
| ui-coda-basic-gap60.json | 60 | 중간 확인 없음 | 99.1 / 108.0 / 120.3 / 123.4 | 78 |
| ui-coda-basic-gap200.json | 200 | 중간 확인 없음 | 239.6 / 248.6 / 260.6 / 263.1 | 78 |
| ui-final-basic-fast.json | 0 | 중간 확인 없음 | 37.3 / 43.0 / 995.5 / 1018.7 | 109 |

삭제/교체 실제 UI: 홍→삭제→호→ㅅㅎ→홋→삭제→호→ㅇㅁ→홍→동일키→홈(미지원 잠정값)→동일키→홍. 다음 경계 후 아는 ほんあ. 같은 줄 확정→실제 공백→LF→완료를 구분하여19동작/3,040ms, 결과 ほんあ + 공백 + LF로 저장했다. 잘못된 경계 없이 모음을 붙인 별도8동작 시험은 ほあ를 남겼다. 응 실제3키+완료는 うん, 독립ㄲ3회 순환 후 완료 시도는 거부되어 원시3동작만 남는다. 모두 의도적 진단/중단으로 분리했다.

편집 진단 실행에 ‘분석 제외’와 사유를 별도 annotation으로 추가했고, 전후 raw run 및 기존 분석 근거는 동일함을 assert했다. 파일 ui-coda-edit-stages.json과 해당 원시 실행/메모를 함께 보존했다.

## 6. 모바일·도구 오류·미검증

320/360/390×844 viewport에서 초기 document scrollWidth516px의 넘침을 발견했다. grid-cols-1/minmax(0,1fr), aside/input 최소폭, nav 및 폰 헤더 줄바꿈만 수정했다. 수정 후 각각 **scrollWidth=clientWidth=305/345/375**(스크롤바 제외), 키가 화면 안에 있다. viewport-fixed.json과 전후 PNG, 최종 데스크톱 재입력2회가 근거다. 페이지 이동 후 자판을 화면 가운데로 스크롤하고 좌표를 재측정했다.

터치 에뮬레이션은 데스크톱 Chrome의 390×844에서 trusted pointerType=touch를 확인했다. 천지인 홍·다음·LF 7동작은 ほん LF. 첫 중간 확인 없는 일본어 플릭2회+Enter는3 down/up 중 **2동작만 수락**되어 ほん으로 저장됐다. Enter click 자체가 관찰되지 않았고 키 hit-test는 맞았다. 단계별 확인을 끼운 새 실행에서는3동작/640ms로 ほん LF가 됐다. 앱 로그/비용에서 Enter가 누락됐으므로 성공으로 포장하지 않았다. 브라우저/드라이버 click 완료·후속 저장 UI 간 타이밍을 더 좁혀야 하며 안정적인 실제 폰 터치 통과는 미확인이다. 원시 실패/성공 환경을 지우거나 정답으로 덮어쓰지 않았다.

ADB 설치 확인, devices 빈 목록. **실물 스마트폰·USB reverse 실제 연결·Android Chrome·APK/WebView는 미검증**. USB 디버깅/RSA 승인/확장 파일 접근 권한/방화벽은 변경하지 않았다. [폰 실행·연결·수거 절차](SMARTPHONE_WEB_TEST_RUNBOOK.md)에 API 미연결 시 IndexedDB와 JSON 회수 및 기기별 reverse 정리 방법을 작성했다.

**파일 경로 구분:** 실제 앱 다운로드 및 새 origin의 JSON 텍스트 UI 복원은 수행했다. HTML label→filechooser는 열렸지만 Chrome 확장의 기존 ‘Allow access to file URLs’ 제한으로 setFiles가 거부됐다(html-file-input-error.json). OS 파일 선택기는 미검증, Aside 새 pilot 빌드는 미검증이다. 이전 Aside 성공을 이번 결과로 대신하지 않았다. 다운로드 이벤트 API는2회 timeout이었지만 Downloads의 실제6,668,382바이트 파일 생성·복사·해시를 확인했다.

초기 작업 도구 오류도 숨기지 않는다. frozen types.ts 누락으로 첫 타입 검사 실패 후 원본 복제로 수정; 테스트 fixture에서 きゃっ의 한글을 컛으로 잘못 쓴 것을 캿으로 교정하고 잘못된 invalid 예시도 교정했다(캇→かっ은 유효하다). 테스트 API 키 길이 제한으로 중단된 시도는 인증을 완화하지 않고 충분한 테스트 키로 별도 재실행했다. 그때의 automated/research.sqlite는 빈 실패 시도이며 최종 증거는 automated-final이다. UI observer expression의 인용 오류는 입력을 재전송하지 않고 같은 중간 조합을 관찰하여 수정했다. CLI node -e/PowerShell 인용 오류와 REPL 변수 재선언/연결 버튼 상태 변화 timeout도 별도 메모에 남긴다. 이들은 통과 표본이 아니다.

동결 검토 분류: (a) 구현/자동 확인=분해·표준 키 계획·옛 버전/저장·회귀, (b) 실제 UI 확인=데스크톱 입력·부분 터치·JSON/DB, (c) 사용자 정책 후속=단독/연속 특수음·ふぉ 본음·다른 받침 허용 여부, (d) 원어민/전문가 필요=음성 설명/표기·학습 타당성, (e) 실제 기기 필요=연속 터치/취소/키 가림/저장 수거, (f) 제외=본 평가·사람 실험·B1/B2/B3·PC/다언어·상용 IME·동결. 이번 ㅇ/ㅅ 결정은 반영했고 그 자체를 다시 승인 대기로 돌리지 않는다.

## 7. 실제 저장·다운로드·새 DB 복원

초기에 API 미연결 상태에서 IndexedDB/대기열에 수동·자동 기록을 저장했다. 4377 연결 뒤 **24실행(complete5:새4+옛1, failed3, interrupted16) + 메모1 =25행**이 실제 SQLite에 저장되고 대기0이었다. native 저장 전후·새로고침과 DB payload/hash/receipt.databaseId를 직접 대조했다. 3078은 별도 빈 origin이며 API 미연결 상태로 복원했으므로 영수증으로 ‘연구 DB 완료’를 거짓 표시하지 않는다.

실제 다운로드 browser-download.json → 실행별24부분(각 실행과 전체 메모 이력/동일 raw payload/hash 유지, 약222~330kB) → 실제 textarea 복원 → 새로고침 → 실제 재다운로드 browser-redownload.json. 두 파일 **6,668,382바이트**, SHA-256 **59bda2aeda7eb4fe3e6896c2d96fd0897c3353063cd45efc91d6812403940c3f**, 바이트 동일. 분할은 브라우저 텍스트 전송 크기 한계 회피이며 단일 HTML 입력 성공 주장이 아니다. ui-import-result.json, restore-origin-empty/after-reload.json이 근거다.

실제 브라우저 DB를 읽어25행 전체 원시 재생 검증, **VACUUM INTO** 일관 백업→없는 새 DB 복원→25행 count/hash/재생 일치, 새 databaseId 확인. browser-db-restore/backup.sqlite·restored.sqlite 및 manifest, ui-storage-result.json에 보존했다. WAL DB 파일 하나만 복사하지 않았다. 별도의 download-restore/는 같은 실제 JSON을 Node/fake-indexeddb/SQLite에서 반복 저장·재시작·복원한 시험이다. automated-final/ 및 checks-final/coda/는31실행의 별도 자동 DB다. 서로의 환경 성공을 섞지 않는다.

## 8. 실제 명령과 독립 재현

이번 실행: npm.cmd run build(종료0), npm.cmd run lint(0), CODA_CHECK_DIR=docs/verification/japanese-coda-20261022/checks-final 설정 후 node scratch/check_coda.mjs(16명령/모두0), CODA_TEST_DIR=.../automated-final 후 node --experimental-sqlite --import tsx scratch/test_coda.ts(6군/31실행/0), node --experimental-sqlite --import tsx scratch/verify_m22_pack.mjs docs/verification/japanese-coda-20261022/browser-download.json docs/verification/japanese-coda-20261022/download-restore(0), node --experimental-sqlite --import tsx scratch/collect_coda.ts(0). collector는 이번 증거 전용의 단일 실행 도구이며 출력 덮어쓰기를 거부한다. 독립 재현에는 아래 범용 진입점을 사용한다. 실제 runtime/exitCode/명령 인자는 checks-final/regression-results.json 및 command-results.json을 참조한다.

독립 검토자는 새 출력 경로를 쓰고 기존 test npm 스크립트를 원본에서 실행하지 않는다.

```powershell
Set-Location 'E:\Key Comunicater'
$env:CODA_CHECK_DIR="scratch/artifacts/coda-review-$(Get-Date -Format yyyyMMdd-HHmmss)"
node scratch/check_coda.mjs
Remove-Item Env:CODA_CHECK_DIR
node --experimental-sqlite --import tsx scratch/verify_m22_pack.mjs docs/verification/japanese-coda-20261022/browser-download.json scratch/artifacts/coda-review-restore-NEW
npm.cmd run research -- verify --db docs/verification/japanese-coda-20261022/browser-db-restore/backup.sqlite
npm.cmd run research -- restore --from docs/verification/japanese-coda-20261022/browser-db-restore/backup.sqlite --db scratch/artifacts/coda-review-empty-NEW.sqlite
```

새 origin을 고를 때 3077/3078/3061~3063 및 이전 사용 포트를 빈 환경으로 재사용하지 않는다. preview는 --host127.0.0.1/strictPort, API는 새 DB/key/정확한 origin으로 시작한다. 시작·종료 명령과 폰용 예시는 smartphone runbook을 따른다. 실제 화면에서는 홍/킷 중간 조합과 삭제/경계, 대표 대본, JSON 단일 파일 입력 가능 여부, 텍스트 경로 및 미확인 터치 Enter를 다시 검토한다. 관찰용 CDP는 키 이벤트만 주입하며 엔진 함수를 부르거나 문자열을 덮어쓰지 않는다. 멱등/충돌과 raw/exclusion 관계는 새 DB에 재현한다.

다음 게이트는 **새 받침 규칙·과거 호환성·실제 UI/저장 및 터치 잔여 관찰의 독립 검토**다. 사용자 ㅇ/ㅅ 결정을 적용한 새 pilot의 검토를 요청하며, 원격 푸시·공개 배포·사용자 자료 삭제·M3 확장은 수행하지 않았다.
