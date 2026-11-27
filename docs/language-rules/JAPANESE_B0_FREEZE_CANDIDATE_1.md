# 일본어 B0 동결 검토 후보 1 — 승인 전

2026-10-22. 상태는 **pilot / 동결 검토 후보**다. frozen 승격, 본 평가, 언어 전체 지원 승인이 아니다. [M2-2 보고](../M2_2_REPORT_2026-10-22.md)와 원시 증거를 함께 검토한다.

## 실행에 연결된 내용

[조건 스냅샷](../../src/language-rules/japanese-b0-candidate-1.json)의 content를 JSON.stringify한 UTF-8 SHA-256은 `98e57339d993dcb46c4a9fdc226de949dba2f9672ff56f44c44b287448f3b218`이다. 새 개발 대본 실행의 `studyContext.conditionCandidate`에 내용과 해시를 저장한다. 임의 변경·누락, B1 모드, 다른 모델, research/evaluation으로의 승격은 검증에서 거부한다. 기존 기록에는 새 후보 태그를 추정해 채우지 않는다.

| 조건 | 실제 내용 / 근거 |
|---|---|
| 목표 | 일본어, 스마트폰 형태의 앱 천지인/내부 12키, B0/basic, exact_text |
| 규칙 | ja-min-pilot-2 / pilot. 내용은 각 실행 studyContext.ruleSet. SHA-256 `3b9ff425b2fbef74d008ced209bb31ff17cfb16f7f5e06e0b99b2c0dbf61db1b` |
| 사전 | built-in-1. 전체 내용은 message.replay.dictionary. SHA-256 `c545803cd8e3c5b3dcd797797156879d80304e15c03e08a6da6ce2cad8554ad3` |
| 후보 | 읽기, 카타카나, 정확한 읽기의 고정 사전 배열 순서를 중복 제거. 학습 없음. B0에서는 접두사 추천/초성 사용 안 함 |
| 자판 | Japanese layout/modifier 해시는 조건 JSON에 포함. 천지인 existing-table-1. 각 순환 탭/다음·공백도 계산 |
| 어댑터 | japanese-pointer-2. CSS px 기준 방향 문턱 18, 이동거리 >96 취소, primary/왼쪽 버튼, 해제 좌표 판정, 시작 버튼 capture, cancel/lostcapture/blur 무동작 |
| 엔진·계획 | engine 1.0.3 / verified-heuristic-4. 실제 build와 source hashes는 각 run.researchCapture.build; 전체 최적 비용 보장 없음 |
| 모델 | assumed-action-1: tap 160, flick 추가 80, 후보 탐색 240, 순위당 80, 확정 160ms. seed null. 모두 가정값, 물리 거리 미보정/null |
| 문자열 | 원문 보존, CRLF/CR→LF만 정규화. NFC/폭/가나/의미 동등성 치환 없음. 공백·기호·빈 줄 포함 Unicode code point, 생성 문자열의 완전 일치 |
| 실패·중단 | 미지원 계획/후보 실패와 부분 로그 보존. 수동 경로는 엔진 completed 상태를 임의 승격하지 않아 exact여도 interrupted로 저장됨 |
| 제외 | 이유를 가진 별도 불변 annotation. 원시 실행 수정/결과 기반 삭제 없음 |
| 시간 | 모델/자동 브라우저 활성 재생/사람 실측 분리. test_driver 사람 시간 null, 포인터 dispatch 간격은 외부 증거이며 모델 시간 대체 아님 |

[전체 자산 묶음](../verification/m2-2-20261022/automated/candidate-assets.json)은 규칙·사전·배열·modifier·개발 대본의 실제 내용을 담는다. [실행별 연결](../verification/m2-2-20261022/final-proof-4/run-condition-links.json)은 message ID/hash, 실제 빌드 source hashes, 후보·규칙·사전 해시와 결과를 연결한다. [SQLite 연구 JSON](../verification/m2-2-20261022/final-proof-4/sqlite-research-pack.json)은 재생 가능한 원시 로그를 담는다. 버전 이름만으로 재현하지 않는다.

## 동결 전 검토 판정

| 구분 | 이번 근거와 남은 판단 |
|---|---|
| 구현·자동 시험으로 확인 | 10,000 제스처 상태 시험, 12 추가 대본 9성공/3실패, 구 pilot-1/2 재생, 후보 변조 거부, 저장·참조·장애 회귀 |
| 실제 UI에서 확인 | calibrated Chrome mouse 플릭 반복, 9 대본 양쪽 키 경로·후보·비용 일치, 실제 자동 버튼 12대본, 수정/경계/취소, DB/JSON 연결. 정량 간격과 도구 한계는 보고서 참조 |
| 사용자 표기 정책 판단 필요 | `しにょう=시·뇨·우`, `きょう=쿄·우` 대립을 유지할지; ん=응, っ=ㄲ 약호 및 54 대체 경로 채택; じ/ぢ/ず/づ 철자 구별; 변환/다음·공백 비용과 직접 기호 팔레트 범위를 B0 비교 조건으로 승인할지 |
| 원어민/전문가 확인 필요 | 약호의 음성적 타당성·학습성, 자연 회화성, 조사/장음/촉음/비음 설명. 코드 성공을 발음 승인으로 해석하지 않음 |
| 실제 기기 확인 필요 | 물리 스마트폰 touch, 빠른 연속 터치·multi-touch·OS 중단·키 capture, 실제 화면/DPI/손 경로. 이번 touch는 CDP 에뮬레이션 취소 시험뿐 |
| 명시적 평가 제외 | 작은 단독 모음/ゔ 및 pilot 표준 ぢゃ류, ・/이모지/팔레트 밖 Latin, 사전 밖 한자/모르는 읽기, B1/B2/B3, 상용 IME 전체, PC/다른 언어, 사람 본 평가 |

추가 개발 12대본과 기존 M1 11대본은 모두 development/validation이다. 같은 대본을 이름만 바꿔 독립 평가 표본으로 사용하지 않는다. 새 언어 규칙이 필요해지면 새 pilot 버전을 만들고 이전 내용과 실행을 보존한다. 이번에는 규칙 변경 근거가 충분하지 않아 pilot-2를 유지했다.

## 2026-10-22 Aside 추가 검증

[최종 빌드 추가 보고](../M2_2_REPORT_2026-10-22_ASIDE.md)에서 기존 후보 내용/해시와 제품 코드를 바꾸지 않고 15명령 회귀, 대표 실제 포인터 6회, 자동 UI 12대본, 두 단일 HTML 파일 왕복 및 46행 DB 백업·복원·재생을 추가 확인했다. 이는 실행·저장 경로의 근거 보강이며 사용자 표기 정책, 원어민/전문가, 물리 스마트폰 판단을 대체하지 않는다. **pilot / 동결 미승인** 상태를 유지한다.
