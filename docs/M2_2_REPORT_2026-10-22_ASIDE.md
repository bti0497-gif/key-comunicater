# M2-2 최종 빌드 추가 검증 및 인수 보고

2026-10-22, Asia/Seoul. **M2-2 구현 및 탐색 검증 완료, 동결 후보 검토 요청**.

[기존 M2-2 구현 보고](M2_2_REPORT_2026-10-22.md)의 후속 검증이다. M2 전체 완료, frozen 승격, 사람 본 평가 또는 M3 승인 선언이 아니다. 기존 구현이 이미 존재하여 중복 구현하지 않았으며 제품 소스·규칙·사전·비용·빌드는 변경하지 않았다. 이번 추가물은 재현 검증 수집기, 별도 시험 기록, 보고·현재 상태 문서다.

## 1. 보존과 환경

- 기존 M2-2 `manifest-final.json`의 415파일을 문서 갱신 전에 대조하여 불일치 0을 확인했다. 이전 보고·실패 대본·검증 증거를 덮어쓰지 않았다.
- 영구 기준본: `.baselines/m2-2-aside-followup-20261022-01`. src/server/scripts/build/docs 및 빌드 설정·잠금 파일을 문서 갱신 전에 보존했다.
- 추가 증거: `docs/verification/m2-2-aside-20261022/`. 이전 `m2-2-20261022` 증거와 별개다.
- Windows, Aside 내장 Chromium, 실제 trusted mouse, DPR 1.25, viewport 1440×900 CSS px. 물리 스마트폰이 아니다. Node v26.5.0. 기존 자체 검증의 Node v22.12.0과 구분한다.
- 별도 사본에서 회귀를 실행하고 보존된 최종 build를 제공했다. 실행 build ID는 `m2-1-0ac0f6c13849b90eebf78142a8513788ff5575f974d0635a2d7056f7b89abcd1`이다. 회귀용 재빌드와 화면 빌드를 혼동하지 않는다.
- 시험 origin: 3061=기존 최종 JSON 단일 파일 복원, 3062=새 UI 시행, 3063=새 시행 JSON 빈 저장소 복원. API 4361은 3061/3062만 허용했다. 3063은 API에 연결하지 않았다. 이제 세 origin 모두 빈 저장소가 아니다.

## 2. 자동 회귀 및 구현 확인

`scratch/check_m22.mjs`를 새 사본/출력 경로에서 실행했다. **15명령 전부 exit 0**: 기존 M0·입력·저장·P0·새 프로세스 재생·N01~N04·K01·M1·schema2 archive·M2·M2R01/M2R02·M2-2·TypeScript·Vite build. 원문은 `checks/regression-results.json`이다.

기존 단일 포인터 ref, 해제 좌표 방향 판단, 시작 버튼 capture, 취소·탈출 정책, 추가 12개 개발 대본, 후보 내용/해시 결합, 읽기 검증 캐시 구현을 유지했다. 별도 정적 교차 검토에서는 후보/구기록 호환/캐시의 확인된 결함을 찾지 못했다. 정적 검토를 물리 기기 시험으로 취급하지 않는다.

## 3. 실제 UI 포인터 입력

대표 원문은 `しにょう\nきょう\n今日\nきよ`다. 화면 키의 fresh DOMRect, DPR, elementFromPoint hit-test를 확인한 뒤 mouse move/down/move/up를 사용했다. 후보는 실제 UI 버튼을 눌렀다. 엔진 직접 호출, 문자열 삽입, 마지막 정답 덮어쓰기는 하지 않았다.

일본어 전체 키 경로 6회 모두 20동작/모델4560ms/원문 일치. 그중 무추가대기 2차는 천지인도 실제 키로 수행하여 46동작/모델7760ms/원문 일치를 확인했다. 해당 트랙의 **모든 원시 키·후보·상태·비용 로그**가 기존 계획과 일치한다. 일본어 각 시행의 20 pointerdown에는 후보 버튼도 포함되며, 실제 플릭 방향·키열과 수락 로그를 대조했다. 이 성공 시행의 누락·중복·modifier 오적용은 0이다.

| 조건 | 매 동작 요청 추가 대기 | 실제 일본어 pointerdown 간격 중앙값 / 최소~최대(ms) |
|---|---:|---|
| 무추가대기 1 | 0 | 50.9 / 27.0~322.7 |
| 무추가대기 2, 양쪽 입력 | 0 | 50.0 / 31.8~338.6 |
| 무추가대기 3 | 0 | 55.7 / 29.0~305.8 |
| 간격 60 | 60 | 117.1 / 97.5~392.1 |
| 간격 200 | 200 | 264.3 / 233.5~551.5 |
| 단계별 화면 확인 | 0 + 매 동작 snapshot | 97.4 / 65.5~354.5 |

무추가대기 조건에는 키마다 결과 확인을 끼우지 않았다. 후보 UI click과 이후 geometry 조회는 포함된다. 위 수치는 실제 browser event.timeStamp 차이며 설정한 대기·모델 시간·사람 실측과 다르다. 빠른 조건과 확인 조건을 분리했으나 작은 개발 반복이며, 속도별 통계 보장이나 실제 손 터치 신뢰도 증명은 아니다.

수동 exact와 자동 complete를 혼동하지 않는다. 수동 실행은 완료 플래그를 임의 수정하지 않아 저장 status가 interrupted이고 사람 시간은 null이다. Node 수집기는 압축 schema2를 decodeRun으로 재생한 뒤 전체 상태 로그를 비교한다.

### 제외·중단 이력

- 첫 시도는 후보 버튼에서 지원하지 않는 chained locator API 때문에 15동작 후 드라이버가 중단됐다. 앱 원시 실행을 interrupted로 저장하고 제외 사유를 남겼다. 앱 입력 실패나 성공 표본으로 세지 않는다.
- 다음 시도는 초기화 버튼 클릭으로 페이지가 스크롤된 후 이전 좌표를 재사용했다. 관찰된 키 이벤트 0이며 성공 표본에서 제외했다. 이전/실제 좌표와 빈 이벤트 배열을 보존했다. 이후 매 시행마다 즉시 스크롤 위치와 좌표를 다시 측정했다.
- 검증 수집기 초회 2건은 압축 로그를 확장 로그와 바로 비교한 오류, 후보 버튼의 관측 개수를 19로 가정한 오류였다. 앱·원시 기록을 바꾸지 않고 수집기를 수정했다. 실패 명령 로그도 보존한다. 최종 근거는 `final-proof/result.json`이다.

## 4. 추가 12개 development 대본

최종 빌드에서 각 preset을 선택하여 **실제 자동입력 시작 버튼**으로 12개를 재실행했다. **9 complete / 3 failed**이며 양쪽의 전체 원시 로그가 기존 계획과 일치한다. `ui-auto-12.json`에 정상·부분 실패 모두 보존했다. 이번 12건은 자동 UI 경로이며 12건 전부를 수동 포인터 성공이라고 쓰지 않는다. 기존 보고의 9개 수동 양쪽 입력 증거는 별도 이력으로 유지한다.

미지원 3개는 삭제·강제 성공 처리하지 않았다. ぢゃ는 천지인 pilot 규칙의 미지원, ゔ는 일본어 내부 자판 범위, ・/이모지는 출력 범위다. `unknown-word`의 雪은 기존 사전에 있으므로 이번 실패를 사전 미지원이라고 재해석하지 않는다. 기존 M1의 髙橋 사전 경계, B3 웃음 표현 경계와 분리한다.

모든 자료는 development/validation이며 본 평가에 재사용하지 않는다. `ja-min-pilot-2`와 `ja-b0-candidate-1`은 pilot/동결 미승인 상태다. 언어 규칙 변경이 없으므로 새 pilot 언어 버전을 만들지 않았다.

## 5. 단일 HTML 파일 가져오기와 저장·복원

### 기존 최종 JSON의 추가 확인

빈 Aside3061에서 실제 HTML file input의 setInputFiles로 **6,785,480 bytes** 전체 파일을 한 번에 가져왔다. 26실행/27메시지가 저장됐고 새 API/SQLite로 대기0을 확인했다. 실제 연구 JSON 다운로드가 원본과 바이트 동일했다.

SHA-256: `f85e72365af6ad60612d3017baeaaf97c0875b02e1c4f797ca9428ea7fcae514`.

기존 보고의 Chrome 파일 URL 권한 제한은 당시 환경의 이력으로 보존한다. 이번 결과는 **최종 M2-2 build의 Aside HTML 파일 경로 통과**다. Chrome 권한 제한 해소, OS 선택기 또는 단일 대용량 텍스트 붙여넣기 통과로 확대하지 않는다.

### 새 UI 기록의 실제 복원

Aside3062에서 생성한 19실행은 수동 정상6 + 드라이버 중단1 + 자동9정상/3실패다. API 미연결 상태에서 19건 대기→새로고침→19실행/대기열 객체 동일을 확인한 후 연결하여 대기0을 확인했다. 이것은 미연결 대기열 지속성 시험이며 실제 API 프로세스 장애 주입이라고 부르지 않는다. 장애 경계는 전체 자동 회귀 및 기존 UI 증거와 구분한다.

실제 연구 JSON 버튼으로 **4,813,280 bytes**를 내려받아 빈 Aside3063에서 단일 HTML 파일로 가져왔다. 19실행/19메시지 복원→새로고침→실제 재다운로드가 원본과 바이트 동일했다.

SHA-256: `e9c7b6109e3bcb71d490290d4075e12723cff8a214ba656e198a92b773fe5983`.

3063은 API 미연결이므로 대기19가 정상이다. 3061/3062의 대기0과 혼동하지 않는다.

### SQLite·재생

별도 DB는 **46행 =45실행 메시지+1메모, quarantine0**이다. 기존 다운로드27메시지와 새 다운로드19메시지의 각 ID/hash/payload가 실제 SQL 행과 일치했다. 모든 원시 실행 재생, SQLite integrity_check, VACUUM INTO 일관 백업, 새 databaseId의 빈 DB 복원 및 행별 ID/hash 일치가 통과했다. WAL 파일 하나를 복사하지 않았다.

- 최종 검증: `final-proof/result.json`
- 백업/새 DB: `final-proof/backup.sqlite`, `final-proof/restored.sqlite`
- 전체 연구 JSON: `final-proof/sqlite-pack.json`
- 새19개 별도 fake-indexeddb/SQLite/멱등 저장/백업·복원: `new-portable/result.json`

## 6. 독립 재현

프로젝트 루트에서 실행한다. 출력 경로는 매번 **없는 새 경로**를 쓴다. 기존 사용자 DB·origin을 비우거나 기존 증거를 재생성하지 않는다.

```powershell
node scratch/check_m22.mjs
node --experimental-sqlite --import tsx scratch/verify_m22_aside_followup.mjs docs/verification/m2-2-aside-20261022 docs/verification/m2-2-aside-20261022/final-proof/backup.sqlite scratch/artifacts/my-m22-aside-01
node --experimental-sqlite --import tsx scratch/verify_m22_pack.mjs docs/verification/m2-2-aside-20261022/new-ui-research.json scratch/artifacts/my-m22-pack-01
```

UI는 새 origin에서 preset 선택→실제 키→현재 기록 저장 또는 자동입력 시작→연구 JSON 다운로드→빈 다른 origin의 HTML 가져오기→새로고침→재내보내기로 재현한다. 포인터 입력 전마다 instant scroll/실제 DOMRect/hit-test를 확인한다. `ui-driver-source.js.txt`는 Aside REPL에서 사용한 함수 기록이며 Node CLI가 아니다. 좌표와 observed DOM 이벤트, 압축 원시 실행을 함께 보존한다.

## 7. 동결 전 남은 판단

[후보 검토표](language-rules/JAPANESE_B0_FREEZE_CANDIDATE_1.md)의 사용자 표기 정책, 원어민/전문가 검토, 물리 스마트폰의 빠른 touch·multi-touch·OS cancel은 여전히 남는다. 모델 시간은 가정이며 학습성·사람 속도·특정 상용 IME 대비 우열을 증명하지 않는다. B1/B2/B3, PC·다언어, 참가자 모집, 본 평가, 공개 배포·원격 푸시는 하지 않았다.

검토 가능한 조건·원시 증거·재현 절차는 준비됐다. **M2-2 구현 및 탐색 검증 완료, 동결 후보 검토 요청**으로 인계하며 승인 없이 frozen 또는 M2 전체 완료로 올리지 않는다.

## 8. 인수 확인 및 정리

프로젝트에 증거/도구를 보존한 뒤 그 위치에서 수집기를 다시 실행했다(`scratch/artifacts/m22-aside-delivery-check-20261022`, exit0). `delivery-check-command.log`를 참조한다. 최종 보존 대조에서 이전 415파일 중 변경은 위 결과를 알리는 현재 상태 문서 5개뿐이며 제품 소스·build·이전 보고·이전 증거는 불변이다(`preservation-final.json`). 문서 변경 전 내용은 영구 기준본에 있다.

이번 작업이 띄운 3061/3062/3063 preview와4361 API만 종료했다. 해당 포트의 남은 listener0을 확인했다(`runtime-cleanup.json`). 브라우저 자료와 DB를 삭제하지 않았다. 영구 증거는 E드라이브의 위 폴더에 보존됐고 실제 연결 키는 증거 묶음에서 제외했다. `final-ui.png`는 종료 전 검증 당시의 완료/pilot/연결 화면이며 현재 서버 가동 상태를 뜻하지 않는다. 전체 인수 파일 해시는 `manifest.json`을 따른다.
