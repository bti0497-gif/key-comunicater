# M2-1 로컬 연구 DB 저장·복구 기반 보고

2026-10-21 Asia/Seoul. 대상 `E:\Key Comunicater`. 최우선 기준은 `REVIEW_M0_M1_2026-10-21.md`, `DEVELOPMENT_ROADMAP_FINAL.md`와 이번 M2-1 요청이다.

## 1. 완료 판단과 경계

**M2-1 저장·복구 핵심 경로를 구현하고 자체 검증을 완료했다.** 현재 일본어 입력 → IndexedDB/전송 대기열 → 로컬 API/SQLite → 중복·응답 유실·중단 복구 → 일관된 백업 → 새 DB 복원 → 원시 로그 재생을 정상·실패·중단 기록에서 확인했다. 독립 검토가 완료됐다는 주장은 아니다.

M2 전체 완료, 언어 규약/사전/시간/본 평가 조건 동결은 하지 않았다. `ja-min-pilot-2`는 pilot이며 엔진 1.0.3 / 계획기 verified-heuristic-4, 대응표·입력 비용·사전·자판 코드는 그대로다. PC·중국어·몽골어·사람 실험·빠른 연속 플릭/실제 스마트폰 터치는 추가하지 않았다. 원격 푸시·공개 배포·외부 계정·유료 서비스·사용자 데이터 삭제 없음.

현재 Chrome 확장의 OS 파일 선택기 업로드는 파일 URL 권한 때문에 막혔다. **이 경로는 통과로 쓰지 않는다.** 실제 다운로드 파일의 JSON 텍스트를 앱의 가시적인 복원 입력란에 붙여넣는 경로는 빈 Chrome origin에서 통과했다. fake-indexeddb 성공으로 브라우저 성공을 대신하지 않았다.

## 2. 착수 확인, 문서 차이, 보존

- 우선순위 5개 문서와 현재 엔진/UI/저장 코드를 확인했다. 독립 검토가 M0·M1 첫 탐색을 통과시켰고 M2 저장 착수를 권고했다.
- M1 개발 보고서에 남은 ‘M1 독립 승인 전’, 수동 일본어·재가져오기 미확인은 이후 독립 검토에서 보완됐다. 상태 문서에는 **독립 검토에서 일본어 수동 20동작/모델 4.56초 및 Aside 파일 재가져오기 확인**, 빠른 Chrome 플릭 누락 원인은 미확정이라는 구분을 반영했다. M1 원시 문서/증거는 역사적 자료로 유지했다.
- 실제 착수 소스에는 SQLite/API/outbox가 없었다. README/가이드의 SQLite 미구현 설명은 당시에는 맞았으며, 이번 후속 절과 실행 문서로 갱신했다. WinForms/WebView2는 여전히 미구현이다.
- `.agents/rules.md`의 자동 push 지시보다 사용자의 명시적 원격 푸시 금지와 최신 개발 지침을 우선했다. 에이전트 위임 없음.
- 새 보존본 `.baselines/m2-1-20261021-01/`: **150파일, 22,504,011바이트**, 소스·잠금 파일·build/dist·규칙·M1/독립 검토 자료·Git HEAD/dirty 상태/patch와 파일별 SHA-256. HEAD `b6000c87de69bd8263d01bbcc4378512584f0df7`만으로 이 작업 트리가 재현된다는 뜻은 아니다.
- 기존 `.baselines`와 M1/독립 검토 원시 증거를 덮어쓰지 않았다. 최종 수집 시 보존본 150파일과 보호 대상 현재 파일 50개(규칙·엔진·자판/유틸·기존 증거·잠금 파일)의 해시를 확인했다. 상세 [browser-proof.json](verification/m2-1-20261021/browser-proof.json).
- 원래 Chrome/Aside 저장소는 이번 작업에서 열거나 수정하지 않았다. 시험 origin은 Chrome **127.0.0.1:3011 / 3012**뿐이다. 기존 origin을 새로 덤프해 불변 비교까지 했다는 주장은 아니다. 장애 시험 DB도 별도 `scratch/artifacts/m2-browser-20261021/research.sqlite`다.
- 구회귀 테스트가 M1 증거를 재생성하므로 `scratch/m2_regression.mjs`가 만든 새 검토 사본에서 실행했다. 원래 M1 증거는 변경하지 않았다.

## 3. 변경 파일과 이유

| 파일 | 변경 이유 |
|---|---|
| `src/research/contract.ts` | 불변 payload/SHA-256, final/snapshot ID, 메모/제외 연결, 재생 사전/소스 참조, nullable 관측 환경 계약 |
| `src/research/browser-store.ts` | IndexedDB 대기열 추가·충돌 롤백·전송 영수증 갱신·손상 행 격리 |
| `src/research/client.ts` | loopback API 어댑터, 요청 제한 시간, 재시도·새 DB identity 처리·상태 표시 |
| `src/research/build-identity.json`, `scripts/build-identity.mjs` | 빌드에 소스 SHA-256 목록/내용 ID를 생성하고 새 실행에서 관측 |
| `src/experiment/repository.ts` | 기존 저장소 v1→v2의 추가형 migration, 작업 기록과 outbox의 단일 트랜잭션, 원본 보존 API |
| `src/experiment/storage.ts` | 선택적 researchCapture 타입 추가. 구버전/JSON 재생 계약 유지 |
| `src/ExperimentApp.tsx` | 기존 화면 유지, 연결/위치/대기/오류/기록별 상태, 불변 메모 이력, 연구 JSON 및 텍스트 복원 |
| `server/migrations/001.sql` | SQLite schema/migration 기록, 원시 entries/quarantine, 불변 트리거 |
| `server/database.ts` | 전체 검증·멱등/충돌·commit 영수증·일관된 백업/복원·DB JSON 추출 |
| `server/api.ts`, `server/main.ts` | 127.0.0.1 API, Origin/Host/키/요청 검증, 서버 및 관리 CLI |
| `scratch/test_m2.ts` | 실제 HTTP/SQLite와 fake-indexeddb를 조합한 정상·장애·원본 보존 시험 |
| `scratch/verify_m2_pack.ts`, `collect_m2_evidence.ts` | 실제 다운로드의 빈 저장소 복원, 실제 DB 백업/새 DB 재생, 해시 증거 |
| `scratch/preserve_m2.mjs`, `m2_regression.mjs` | 변경 전 보존과 원본 증거를 쓰지 않는 검토 사본 실행 |
| `scratch/test_review2.ts` | v1 손상 행을 심은 시험 연결을 닫은 뒤 v2 이관하고 다시 열도록 보완. 기존 보호 assertion 유지 |
| `package.json`, `.gitignore`, `tsconfig.json` | 로컬 실행/시험 명령, DB·키 제외, 임시 검토 사본을 타입 검사 대상에서 제외 |
| README/가이드/상태/인수 문서, 새 계약/실행 문서 | SQLite가 실제 구현된 현재 상태와 환경별 검증·한계 연결 |

package-lock과 일본어 규칙·사전·엔진/비용 코드는 변경하지 않았다. 추가 패키지 설치 없이 현재 Node의 내장 SQLite를 사용했다.

## 4. 데이터 구조와 원본 보존

상세 [저장/API 계약](M2_STORAGE_CONTRACT.md).

IndexedDB `scripts/runs/backups/meta`는 유지하고 `researchOutbox/researchQuarantine`를 추가한다. 작업 보기의 실행과 outbox를 함께 commit한다. API와 SQLite는 브라우저 저장 성공 조건에 포함하지 않는다. 구 localStorage는 변경하지 않고 이전 손상/구버전 보호·JSON 기능을 유지한다.

원시 실행은 schema 2 이벤트/체크포인트 JSON 문자열로 보관한다. 해시를 위해 원시 필드 순서를 재정렬하지 않는다. final은 runId/final, 진행·중단은 runId/snapshot/내용해시다. 이전 스냅샷을 지우지 않으며 같은 final ID 변경은 충돌이다. 평가 메모/제외는 baseId/baseHash/previousId를 갖는 별도 UUID 이력이다. DB raw entries와 quarantine은 UPDATE/DELETE 트리거로 보호한다. 최초 평가 메모는 raw에 남고, 후속 메모는 raw를 변경하지 않는다. 조회는 최신 이력을 보여 주고 연구 JSON/DB에 과거 이력을 남긴다.

현재 대본과 목표 읽기/정책, 규칙 내용/해시/버전/pilot, 실제 사전 내용·후보 정책 소스 참조, 엔진/계획기/모드, 모든 시간 계수/가정, 키·의미 동작·후보·수정·확정·상태·비용·결과·실패를 연결해 보존한다. 같은 run 안의 두 tracks가 비교 쌍이다. 새 M2 관측 빌드/UA/viewport는 researchCapture이며 실제 하드웨어·기기 ID는 null이다. 구기록에 없던 규칙·기기·목적·시간·중단 이유·별도 비교군을 추정하지 않는다. 업로드 검증 어댑터의 스냅샷을 구기록 당시의 관측값과 혼동하지 않는다.

실제 화면 기록: 정상·실패는 automated, 중단은 test_driver; 모두 development/validation, 사람 실측 null. 실제 정상 모델 시간은 천지인 7,760ms/46동작, 일본어 4,560ms/20동작이며 브라우저는 10× 재생 약 0.82초/0.48초다. 이 브라우저 시간은 인간 속도가 아니다.

SQLite는 WAL/synchronous=FULL, 검증 후 BEGIN IMMEDIATE/COMMIT이다. 저장 응답은 commit 뒤 반환한다. 409 충돌, 422 손상/미지원은 정확한 요청 원문과 이유를 quarantine에 추가한다. 같은 ID/내용 재전송은 최초 영수증을 반환한다. 복원 DB에는 새 identity를 부여해 이전 영수증만으로 저장 완료 표시하지 않는다.

## 5. 시험과 실행 결과

Windows / Node **v22.12.0**, SQLite **3.47.0**, Vite **6.4.3**. Node 내장 SQLite의 experimental 경고와 JS chunk 500KB 경고는 남는다. 빌드 실패는 아니다.

| 요청 시나리오 | 결과와 환경 |
|---|---|
| 1 정상 저장→조회→재생 | 실제 Chrome 정상 입력→SQLite 1건, 별도 조회/재생 통과. Node HTTP 시험도 통과 |
| 2 실패·중단 | 실제 미지원 외래음 실패와 실제 천지인 한 키 중단을 같은 경로로 저장/복원/재생 |
| 3 반복 전송 | Node 동시/반복 전송 건수 불변. Chrome 빈 origin에서 5메시지 재전송도 DB 5건 유지 |
| 4 같은 ID/다른 내용 | Node 실제 API 409, 기존 payload 동일. fake-indexeddb의 작업 기록/outbox 트랜잭션 롤백도 확인 |
| 5 API 중단 저장 | 실제 Node API 프로세스 종료 후 Chrome 입력·저장. 대기 1건 유지 |
| 6 재시작 재전송 | 같은 파일/키/API 재시작 후 Chrome 대기 0, 정상·실패·중단 합계 3 실행 보존 |
| 7 commit 후 응답 유실 | Node API 시험 주입점에서 socket 종료. DB 저장 후 실패 상태→재시도, 중복 없음. 실제 Chrome 네트워크 응답 유실 주입은 미실시 |
| 8 새로고침/재시작 | Chrome API 중단 중 새로고침에서 3실행·대기 1 유지. 새 탭/새로고침·별도 빈 origin 복원 후에도 유지. fake-indexeddb 새 repository 시험 별도 통과 |
| 9 손상/구버전 | API SHA/로그/버전 변조 422 및 원문 격리, 기존 N03 보호/이관 회귀 통과. 기존 사용자 저장소에 손상 행을 심지 않음 |
| 10 백업/복원 | 실제 브라우저 DB 및 별도 장애 시험 DB를 VACUUM INTO로 백업→없는 DB 경로 복원→건수/모든 payload hash/원시 재생 일치 |
| 11 실제 JSON 왕복 | 실제 연구 JSON 658,519바이트 다운로드→빈 Chrome 3012 텍스트 가져오기→새로고침→재다운로드 바이트/해시 완전 일치. 기존 schema 2의 실제 다운로드·앱 텍스트 재가져오기·별도 재생도 통과. Chrome OS 파일 선택기는 권한 제한으로 미검증 |
| 12 메모 변경 | 실제 앱에서 2회 작성/제외 변경, DB에 별도 이력 2건, raw note/log/baseHash 불변. 다운로드/새 DB 복원에서도 동일 |

최종 자동 시험은 [automated-release/result.json](verification/m2-1-20261021/automated-release/result.json). 원시 실행 스냅샷 7개, 메모 2개, 거부 원문 4개를 백업/복원했다. 손상 outbox가 다시 변경돼도 두 원본을 모두 보존하고 전송하지 않는 추가 시험까지 13개 검증 묶음을 통과했다. 항목 수는 실행 스냅샷 수이며 독립 사람 표본 수가 아니다. 앞선 automated-test/automated-final은 별도 보존했다.

구회귀 12명령 모두 종료 코드 0: M0 102파일/4기록 복원, experiment, storage, P0 및 별도 P0 JSON 재검증, N01–N04/R04, K01, M1, M1 다운로드 재생·빈 IDB 복원, tsc, vite build. [검토 사본 전체 명령/출력](verification/m2-1-20261021/regression-results.json).

수정 중 발견한 두 회귀는 숨기지 않았다. 초기 SSR에서 location을 직접 참조해 실패한 것을 unknown 표시로 보완했다. v1 시험 연결이 v2 이관을 막은 것은 fixture를 닫고 다시 열도록 수정했다. HTTP Host 위조 시험은 Node fetch가 Host를 덮어써서 처음 기대값이 맞지 않았으며 Node http.request로 실제 위조 Host를 보내 거부를 확인했다. 최종 회귀/장애 시험은 모두 통과했다.

실제 실행한 핵심 명령:

```powershell
node scratch/preserve_m2.mjs
node scratch/m2_regression.mjs
npm.cmd run lint
npm.cmd run build
$env:M2_TEST_DIR='docs/verification/m2-1-20261021/automated-release'
npm.cmd run test:m2
npm.cmd run preview -- --host=127.0.0.1 --port=3011 --strictPort --outDir=build
npm.cmd run preview -- --host=127.0.0.1 --port=3012 --strictPort --outDir=build
npm.cmd run research -- serve --db scratch/artifacts/m2-browser-20261021/research.sqlite --port 4318 --origins http://127.0.0.1:3011,http://127.0.0.1:3012
node --experimental-sqlite --import tsx scratch/collect_m2_evidence.ts
node --experimental-sqlite --import tsx scratch/verify_m2_pack.ts docs/verification/m2-1-20261021/chrome-research-export.json docs/verification/m2-1-20261021/download-restore
node --experimental-sqlite --import tsx server/main.ts verify --db docs/verification/m2-1-20261021/browser-restored.sqlite
node --experimental-sqlite --import tsx server/main.ts export --db docs/verification/m2-1-20261021/browser-restored.sqlite --to docs/verification/m2-1-20261021/restored-db-export.json
```

증거 디렉터리는 이미 존재하므로 위 명령의 출력 경로를 그대로 재사용하지 않는다. 독립 검토자는 새 경로를 지정한다. [실행/종료/연결/재현 절차](M2_STORAGE_RUNBOOK.md).

## 6. 화면·파일·DB 증거

- [실제 오프라인 화면](verification/m2-1-20261021/chrome-offline.jpg), [복원/DB 저장 전체 화면](verification/m2-1-20261021/chrome-final-full.jpg), [복원 DOM](verification/m2-1-20261021/chrome-restored-dom.txt).
- [실제 Chrome 연구 다운로드](verification/m2-1-20261021/chrome-research-export.json), [빈 origin 복원 후 재다운로드](verification/m2-1-20261021/chrome-research-reexport.json): 둘 다 **SHA-256 `24d152eab66583973c72f4366b78f55f1910860d95720180e533963c7f6704ea`**.
- [기존 schema 2 실제 다운로드](verification/m2-1-20261021/chrome-raw-export.json): 273,766바이트, SHA-256 `81e38910a32018c8b2490421324e8228388a441cdda1aa42e3585eaac3d1fbc5`, 3실행 재생/빈 fake-indexeddb 복원 통과.
- [실제 DB 일관 백업](verification/m2-1-20261021/browser-backup.sqlite), [빈 경로 복원 DB](verification/m2-1-20261021/browser-restored.sqlite), 각각 manifest. **3실행+2메모=5 entries**, 모든 원시 payload hash 동일. 파일 해시는 새 DB identity 때문에 서로 다르다.
- [실제 DB 비교 증거](verification/m2-1-20261021/browser-proof.json), [다운로드를 별도 저장소/SQLite로 복원한 증거](verification/m2-1-20261021/download-restore/result.json), [복원 DB JSON 추출](verification/m2-1-20261021/restored-db-export.json).
- `manifest.json`은 현재 구현/문서/빌드/증거 파일의 SHA-256 목록이다. 연결 키는 포함하지 않는다.

실제 시험 서버/브라우저의 데이터는 분리된 시험 위치에 남겨 검토할 수 있게 했다. 원래 Chrome/Aside DB를 교체하거나 테스트를 위해 삭제하지 않았다.

## 7. 남은 항목과 독립 검토 순서

Chrome 파일 선택기/확장 권한 경로는 미검증이다. 대형 CDP 메시지 시험 중 제어 연결이 일시 종료됐으며 그 시도를 가져오기 성공으로 세지 않았다. 재연결 후 가시적인 JSON 텍스트 입력/버튼 경로로 복원했다. 이번 Aside/다른 브라우저, 실제 스마트폰 터치·빠른 연속 플릭, 물리 전원 차단/디스크 고장, 대량 장기 기록 성능, 설치형 .NET/다른 Node 버전은 미검증이다.

Node 내장 SQLite는 현재 런타임에서 experimental이다. API는 단일 로컬 프로세스이며 동기 재생 검증/전체 목록 조회 방식이므로 대규모 연구 전에는 페이징·성능·마이그레이션 확장이 필요하다. JSON은 16MiB **업로드 메시지별** API 한도가 있다. 브라우저 저장소가 삭제되면 자동 복원되는 기능은 없으며 보관한 연구 JSON/DB 백업으로 복원한다. 저장 버튼 이전의 미저장 수동 입력은 아직 메모리다.

다음 검토자는 ① manifest/보존본/규칙 pilot 확인 ② 새 사본에서 구회귀 및 test:m2 ③ 새 origin/DB에서 정상·실패·중단 입력 ④ API 중단/재시작·대기열/영수증 ⑤ 실제 JSON 다운로드/빈 origin 복원 ⑥ 백업/새 DB verify와 ID/hash 대조 ⑦ 메모 이력과 raw 불변을 순서대로 재현한다. 완료 후에도 규칙 동결·본 평가로 자동 진행하지 않는다.
