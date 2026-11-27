# M2-1 로컬 연구 저장 계약

2026-10-21. 계약 식별자 `key-communicator-research-1`. 일본어 pilot-2와 엔진 1.0.3/계획기 verified-heuristic-4를 유지한다. 이 문서는 언어 규칙 동결이나 본 평가 프로토콜이 아니다.

2026-10-22 M2R01/M2R02 보완: 아래의 ‘묶음/표시본/참조 검증’이 가져오기와 완료 표시의 최신 기준이다. 기존 wire format과 SQLite schema는 유지하고 검증을 강화했다. 언어 규칙이나 본 평가 조건 동결은 아니다.

2026-10-22 M2-2 선택 메타데이터: 새 개발 대본은 `developmentCorpus`/`conditionCandidateId`, 실행은 `studyContext.conditionCandidate={content,sha256}`를 보존한다. 등록된 실제 내용 해시, B0/basic·기본 모델·규칙·development/validation·corpus 일치를 검사한다. [후보 계약](language-rules/JAPANESE_B0_FREEZE_CANDIDATE_1.md)을 따른다. schema/wire/API는 유지하며 과거 기록에 없는 태그를 채우지 않는다. M2R01/M2R02 참조/영수증 계약도 유지한다.

M2-2 읽기 비용 보완: `readResearch`는 세션 메모리의8MiB 제한 검증 성공 캐시를 사용한다. 과거에 전체 검증/재생을 통과한 동일 ID/hash/**정확한 payload 문자열**에만 적용하며 실패·영수증·참조 그래프·mutable Entry는 캐시하지 않는다. payload/ID/hash 변경·재시작·퇴출 후에는 재검증한다. 가져오기/queue/save/API의 전체 유효성·재생·트랜잭션 경계는 그대로이며 관계와 상태/영수증은 별도로 확인한다. 목록 라벨/최신 메모는 같은 큐 revision에서 한 번 계산하고 큐·영수증·메모/격리 내용이 달라지면 다시 계산한다. 이전 원시 메시지/분석 이력을 수정하는 최적화가 아니다.

## 저장 어댑터

`src/experiment/repository.ts`는 작업 아카이브와 연구 대기열을 같은 IndexedDB v2 트랜잭션에 저장한다. DB 이름 `key-communicator-records-v2`는 유지하고 기존 v1에 `researchOutbox`, `researchQuarantine` 저장소만 추가한다. `scripts/runs/backups/meta`, 원래 localStorage 문자열과 읽기 전용 보호 경로를 유지한다. 저장 버튼/자동 완료가 브라우저 저장 경계다. 저장하지 않은 키 입력까지 매번 영구 저장하는 기능은 추가하지 않았다.

`save(archive, messages?)`: 전체 대본·원시 로그 재생 검증 → 인코딩/해시 → 하나의 트랜잭션으로 작업 자료와 대기열 저장 → 완료 응답. 기본적으로 실행별 연구 메시지를 만든다. 명시적인 messages는 연구 JSON 복원에 사용한다. 충돌 시 작업 자료와 대기열이 함께 롤백된다.

`queue(messages)`: 원시 메시지의 추가 전용 저장. 같은 ID/해시/내용은 기존 행을 유지한다. `acknowledge`는 전송 상태·시도 횟수·오류·영수증만 수정한다. payload는 수정하지 않는다. `research()`는 검증 가능한 메시지만 반환하며 손상·미지원 행의 원문/이유를 별도 보존한다.

## 묶음/표시본/참조 검증 — M2R01/M2R02

`Repository.importRaw(raw, current?)`가 파일 입력과 텍스트 복원의 공통 경계다. 원문 파싱 → 개별 해시/재생 → 기존 보존 메시지와 합친 참조 그래프 → archive 표시본 연결 → 기존 archive merge → 하나의 IndexedDB 트랜잭션 순서다. 거부 시 archive/outbox/영수증을 바꾸지 않고 정확한 유입 문자열과 이유만 quarantine에 추가한다. UI도 commit 전에는 유입 archive를 화면 상태로 채택하지 않는다. 직접 `save(archive, messages)`와 `queue(messages)` 역시 같은 관계 검증을 통과해야 한다.

표시본은 **archive의 실행 전체를 encodeRun한 내용과 정확히 일치하는 원시 runJson 메시지**다. runId뿐 아니라 선택된 snapshot/final ID·전체 payload hash로 영수증을 연결한다. JSON 공백만 비교 과정에서 정규화하며 원문/해시를 다시 쓰지 않는다. 실행의 대본·조건·결과·이벤트·시간·관측 메타데이터까지 비교한다. 일치하는 final과 snapshot이 둘 다 있으면 final을 우선하고, 나머지 동률은 ID 순서로 결정한다. DB 저장 완료는 그 표시본의 ID/hash와 유효한 DB 영수증이 맞을 때만 표시한다. 다른 스냅샷/다른 내용/다른 해시의 영수증을 대신 사용하지 않는다.

여러 정상 진행 스냅샷과 final/메모를 같은 runId로 보존할 수 있다. archive가 그중 어느 보존 시점을 표시할지 **내용으로 명시**하며 무조건 모델 시간이 큰 것/마지막 해시를 ‘현재’로 추정하지 않는다. 과거 snapshot을 표시하는 묶음도 허용한다. DB JSON 추출은 기존대로 final, 없으면 마지막 삽입 snapshot을 작업 보기로 선택한다. 모든 원시 메시지는 함께 유지한다.

같은 논리 실행의 timestamp·대본·엔진 버전·mode·모델 계수·배속·StudyContext 조건은 일관되어야 한다. 진행 로그/결과/시간/메모/관측 capture의 변경과 구분한다. StudyContext.browserActiveMs는 진행 시간이라 이 조건 비교에서 제외한다. 다른 대본/조건으로 새 시험을 할 때는 새 runId를 쓴다. archive에 맞는 가짜 snapshot 하나를 추가해 전혀 다른 대본의 final을 같은 실행으로 묶는 우회도 거부한다. 이는 실행 ID의 무결성이지 언어 규약/연구 프로토콜의 frozen 승격이 아니다.

참조 검증은 유입+기존 로컬 보존 메시지의 합집합에서 수행한다. annotation의 baseId는 run 메시지여야 하고 baseHash/runId가 맞아야 한다. previousId는 같은 runId의 annotation이어야 한다. 다른 snapshot을 대상으로 한 이전 메모는 같은 논리 실행이면 허용한다. 누락·다른 실행·해시 불일치·자기/다중 순환·차단 이력의 종속을 검사한다. SQL 저장도 현재 DB 메시지와의 합집합 검증을 적용하고 commit 직전에 다시 관계를 확인한다.

부분 가져오기는 **그 합집합에서 참조가 완결되는 경우**에만 허용한다. 묶음 안에 없는 선행 메모라도 기존 로컬 큐에 있으면 정상이다. 브라우저에서 서버에만 있다고 추정해 누락 참조를 수락하지 않는다. 서버 전용 이력은 먼저 원본 메시지를 로컬로 가져와야 한다. 새 잘못된 묶음은 통째로 거부한다. 큐 내용이 검증과 commit 사이에 다른 탭에서 바뀌면 IndexedDB 트랜잭션을 취소하므로 다시 가져오기/저장해야 한다. 영수증/시도 횟수만 달라진 것은 이 내용 비교에 포함하지 않는다.

이미 저장되어 있던 불완전 이력은 삭제/수정하지 않는다. readResearch는 문제 메시지의 원문/이유를 보존하며 화면에 대상 ID·이유·복구 방법을 표시한다. sync는 조기 전체 종료 대신 정상 run과 독립 메모를 먼저 전송하고, 문제 메시지와 종속만 failed로 차단한다. base/선행 메시지의 전송 자체가 실패한 경우에도 종속만 대기한다. 정확한 누락 원본을 추가하면 다음 재시도에서 기존 메시지 그대로 전송된다. 해시/다른 실행/순환은 기존 원문을 보관하고 새 ID의 올바른 메모를 별도로 기록한다. 차단된 메모는 최신 평가 보기에서도 제외하며 보존 원문은 다운로드할 수 있다.

기존 schema 2 가져오기는 브라우저 작업 기록만 저장한다. 과거 메시지/연구 목적/시간을 새로 만들지 않으며 사용자가 ‘기존 기록 대기열에 추가’할 때 별도로 enqueue한다. 연구 JSON에 아직 큐에 없는 legacy 실행이 있으면 선택적 `unlinkedRunIds`에 명시한다. 그 실행에 다른 내용의 run 메시지가 이미 있으면 이 표시로 검증을 우회할 수 없다. 기존 로컬에 동일 내용의 메시지가 있으면 그 정확한 표시본으로 연결한다. 일반적인 구 M2 연구 JSON(archive와 모든 원시 메시지를 포함)은 변경 없이 가져오고 같은 바이트로 재내보낼 수 있다.

## 불변 메시지

HTTP/IndexedDB/연구 JSON의 공통 외피:

```ts
{ id: string, hash: string, payload: string }
```

`hash = SHA-256(UTF-8(payload))`. payload는 JSON **문자열 그대로** 보관한다. 원시 실행 `runJson` 역시 schema 2 실행의 JSON 문자열이다. 객체 키를 임의 정렬하거나 해시를 재작성하지 않는다. 필드 순서에 의존하는 기존 재생 검증을 유지한다.

| 종류 | ID | 보존 및 연결 |
|---|---|---|
| final 실행 | `<runId>/final` | 완료/실패 자동 저장. 같은 ID 변경은 충돌 |
| 진행/중단 스냅샷 | `<runId>/snapshot/<SHA256(runJson)>` | 새 상태는 새 ID. 이전 스냅샷 유지 |
| 메모/제외 이력 | `annotation/<uuid>` | runId, baseId/baseHash, previousId, 일시·평가자·기준·메모·제외 여부·사유 |

중단 기록은 final로 위장하지 않고 snapshot으로 저장한다. 작업 목록의 `runs`는 최신 저장 시점의 보기이고, 연구 대기열과 DB의 모든 원시 스냅샷은 유지된다. 한 실행 안의 양쪽 tracks가 비교 쌍이며 같은 runId로 연결된다. 서로 다른 실행 사이의 연구 비교군·참가자·재시도 관계를 추측해 만들지 않는다.

실행에는 기존 Script 원문/정규화본/출처/장르/내용 버전, 목표 읽기/읽기 정책, StudyContext의 규칙 내용/버전/해시/pilot 상태, engine/planner/mapping/dictionary 버전, 모드, 시간 모델 **모든 계수와 가정**, 물리 키·의미 동작·후보·수정·확정·상태 해시·체크포인트·비용, 생성 결과·정확도·실패·중단 상태를 그대로 보관한다. 새 M2 화면 실행만 `researchCapture`에 빌드 내용 해시 목록·브라우저 UA/플랫폼/viewport를 관측해 추가한다. 실제 하드웨어/기기 ID는 null이다.

`replay`는 업로드를 검증한 어댑터의 전체 사전 내용과 입력/후보/계획/비용 소스 SHA-256 참조다. **구기록이 당시 그 빌드/환경을 관측했다는 주장과 다르다.** 구기록의 없는 researchCapture·규칙·목적·시간은 채우지 않는다. 이전 엔진/미지원 어댑터는 원본과 이유를 격리하며 현재 엔진으로 강제 변환하지 않는다.

executionKind, studyPhase, recordPurpose는 기존 독립 축을 보존한다. M1 자료는 development/validation이며 test_driver 또는 automated다. humanTimeMs=null, browserActiveMs의 명시적 null은 미측정이다. 모델 시간은 track.modelMs, 브라우저 재생은 browserActiveMs/actualCompletionMs, 사용자 일시정지는 pausedWallMs로 분리한다. 구형 activeWallMs의 0을 새 사람/브라우저 실측으로 해석하지 않는다. 구기록에 없는 중단 이유도 추측하지 않는다. 새 메모/제외 사유로 설명을 덧붙일 수 있다.

## HTTP API

기본 주소 `http://127.0.0.1:4317`. Node가 **127.0.0.1에만** bind한다. 모든 본 요청에 정확한 Host, 명시한 loopback Origin, `Authorization: Bearer <connection.key>`가 필요하다. OPTIONS도 허용 Origin/메서드/헤더를 확인한다. POST는 application/json, 최대 16MiB다. 외부 origin·키 없는 요청·DNS rebinding Host를 거부한다. 쿠키 인증·외부 계정·공개 바인딩을 사용하지 않는다.

| 경로 | 응답 / 처리 |
|---|---|
| GET /v1/health | schema, databaseId, 실제 DB 경로, 건수 |
| POST /v1/entries | `{id, hash, payload}` → 전체 해시/메타데이터/재생/연결 검증 → BEGIN IMMEDIATE/INSERT/COMMIT → 영수증 |
| GET /v1/entries | DB 원시 행 목록 (현재 소규모 연구 저장 범위) |
| GET /v1/entries/:encodedId | 특정 불변 원시 행 |

영수증은 `{id,hash,databaseId,committedAt,duplicate}`. 이미 같은 내용이면 최초 committedAt을 반환한다. 같은 ID·다른 내용은 409, 형식/해시/재생/지원 버전 오류는 422다. 인증된 잘못된 업로드는 정확한 요청 원문과 이유·SHA-256을 quarantine에 추가한다. 인증/Origin 거부 요청은 DB 자료로 수집하지 않는다.

연결이 저장된 앱은 5초마다 및 온라인 이벤트/명시적 재시도 시 동기화한다. 각 요청의 제한 시간은 8초다. 실행을 먼저 전송하고 유효한 메모는 이전 이력을 먼저 전송한다. 오류가 있는 가지는 독립 전송을 막지 않는다. 서버가 꺼졌거나 응답이 유실되면 대기/실패 상태를 유지한다. 표시본의 정확한 ID/hash/databaseId 영수증이 맞아야 DB 저장 완료다. 새 DB identity에 연결하면 이전 DB의 영수증을 성공 근거로 사용하지 않고 다시 전송한다. 닫힌 앱의 백그라운드 전송은 제공하지 않는다.

## SQLite / migration / 백업

Node 22.12.0 내장 `node:sqlite`를 `--experimental-sqlite`로 사용했다. 추가 외부 DB 패키지 설치 없음. Windows의 현재 런타임에서 SQLite 3.47.0을 확인했다. API 안정성 경고는 남는다. [Node 해당 버전 문서](https://nodejs.org/download/release/v22.12.0/docs/api/sqlite.html).

`server/migrations/001.sql`: schema_migrations, metadata, entries, quarantine. schema와 migration SQL 해시를 확인하며 알 수 없는 DB는 수정하지 않는다. entries/quarantine의 UPDATE/DELETE를 트리거로 차단한다. raw payload를 정규화된 요약으로 대체하지 않는다. 현재는 소규모 기록 중심 schema 1이며 후속 분석 테이블·조건 동결은 범위 밖이다.

WAL + synchronous=FULL. `backup`: 검증 → VACUUM INTO 고유 partial 파일 → integrity_check/전체 해시/재생 → fsync → 새 목적지에 게시 및 manifest. DB 파일 하나를 파일 복사로 백업하지 않는다. [SQLite VACUUM INTO의 일관된 스냅샷 설명](https://www.sqlite.org/lang_vacuum.html#vacuum_with_an_into_clause).

`restore`: 원본 백업 검증 → 없는 목적지에 일관된 새 DB 생성 → 새 databaseId 부여 → checkpoint/close → 최종 파일 SHA-256/manifest. raw entry ID/해시는 동일하다. 파일 SHA-256은 새 DB identity 때문에 달라질 수 있다. 기존 대상은 덮어쓰지 않는다. 중단된 partial은 성공 백업으로 보지 않는다. 프로세스 중단은 시험했지만 물리 전원 차단/디스크 고장 시험은 하지 않았다.

`export`: DB 전체 검증 후 연구 JSON을 새 파일로 내보낸다. 작업 보기에는 실행별 final 또는 최신 snapshot을 선택하며 messages에는 모든 원시 스냅샷/메모를 유지한다. quarantine까지 포함한 완전 복구/이동에는 SQLite 백업을 사용한다.

## JSON 구분

기존 `JSON 내보내기`: schema 2 원시 작업 기록, 기존 가져오기 유지. 새 메모 이력은 raw evaluation에 덮어쓰지 않는다.

`연구 JSON · 이력 포함`: `{format, archive: schema2, messages, unlinkedRunIds?}`. 모든 스냅샷·메모/제외 이력을 포함하며 내보내기에도 묶음 검증을 적용한다. 전송 키·영수증을 내보내지 않는다. 복원하면 새 환경에서 메시지를 다시 pending으로 저장하며 정확한 표시본의 DB 확인 후 완료로 바뀐다. `JSON 텍스트로 복원`과 파일 가져오기는 같은 importRaw 경로를 사용한다. 손상/불완전 묶음은 정상 연구 JSON으로 내보내지 않으며 원본 보호 다운로드/기존 JSON으로 보존한다. 참조 복구 후 다시 전체 연구 JSON을 내보낼 수 있다.


## 2026-10-22 받침 pilot 버전 호환성

저장 schema/원시 불변/표시본 binding/참조 및 영수증 계약은 유지한다. 새 ja-min-pilot-3 실행은 engine1.1.0·mapping hangul-coda-1·planner verified-coda-1, 규칙 내용과 새 ja-b0-coda-candidate-1을 함께 검증한다. 기존 engine1.0.3/규칙1·2는 frozen legacy 소스와 기존 replay 어댑터 내용으로 재생한다. old/new의 규칙·엔진·후보 내용이 섞이면 거부하고 원문 보호 경로를 따른다. 옛 기록을 새 받침 의미로 재해석하거나 실행 ID를 재사용하지 않는다. 새 기록의 replay 사전/소스 해시는 원래 capture와 구분한다. [검증·해시](JAPANESE_CODA_PILOT_REPORT_2026-10-22.md), [새 규약](language-rules/JAPANESE_CODA_PILOT_3.md)을 참조한다.


## 2026-10-22 발음/표기 pilot-4 추가

기존 pilot-1/2는 legacy1.0.3, pilot-3는 보존한 engine-pilot-3(1.1.0)와 원래 replay adapter로 검증한다. pilot-4는 engine1.2.0 / declared-phonetic-1 / ja-topic-wa-1 및 phonetic-reading-v1 조건을 사용하며 B0 development/validation만 허용한다. 구간별 원래 한글 조합·가나 읽기·표기·자동/모호/명시적 선택·구분자·삭제 복구 상태는 원시 상태/이벤트에 보존하고 기존 저장 schema/불변/표시본·참조 계약을 유지한다. 규칙 내용과 변환 소스 해시는 연구 메시지에 연결한다. [검증 및 미지원](JAPANESE_PHONETIC_ORTHOGRAPHY_REPORT_2026-10-22.md)을 참조한다.
