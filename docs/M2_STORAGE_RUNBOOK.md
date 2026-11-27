# M2-1 실행·연결·백업·복원

**최신 받침 보완 (2026-10-22): 일본어 받침 표기 pilot 구현·검증 완료, 독립 검토 요청.** 사용자 결정 ん=앞 음절 받침 ㅇ, っ=받침 ㅅ을 새 ja-min-pilot-3 / ja-b0-coda-candidate-1에 구현했다. [보고](JAPANESE_CODA_PILOT_REPORT_2026-10-22.md), [규약](language-rules/JAPANESE_CODA_PILOT_3.md), [스마트폰 웹 절차](SMARTPHONE_WEB_TEST_RUNBOOK.md)를 우선한다. 구 pilot/C1·원시 증거는 보존했고 16명령 회귀·실제 데스크톱 입력·24실행/메모1의 JSON 왕복 및 DB 백업/복원/재생을 확인했다. 모바일 넘침은 수정했으며 첫 비확인 터치 에뮬레이션의 Enter 미수락은 잔여 관찰이다. 물리 폰/새 빌드 Aside/Chrome HTML 및 OS 선택기 통과를 주장하지 않는다. pilot 유지, frozen·본 평가·M2 전체 완료·M3 진행 없음. 아래 이전 상태 문장은 당시 이력이다.

2026-10-22 추가: [M2-2 Aside 후속 검증](M2_2_REPORT_2026-10-22_ASIDE.md)에서 최종 빌드의 단일 HTML 파일 입력/재다운로드를 두 파일(26실행 및 새19실행)로 통과했다. OS 선택기나 Chrome 파일 권한 제한 해소를 뜻하지 않는다. 3061/3062/3063은 이제 자료가 있는 origin이다. 새 시험은 다른 빈 origin·DB·출력 폴더를 사용한다. 추가 증거의 `final-proof/backup.sqlite`로 46행 재현이 가능하며 연결 키는 증거 묶음에 넣지 않았다.

2026-10-21. 작업 위치 `E:\Key Comunicater`, 현재 검증 런타임 Node 22.12.0 / Windows PowerShell. 모든 예시는 로컬 전용이다. DB 경로가 다른 경우 명시적으로 바꾼다.

2026-10-22 현재: [M2-1 보완판 독립 재검토](REVIEW_M2_1_FIX_2026-10-22.md)는 통과했고 Aside HTML 실제 가져오기/거부/복구도 확인됐다. 최신 추가 입력 검증은 [M2-2 보고](M2_2_REPORT_2026-10-22.md)와 후보 조건을 따른다. 같은 runId만으로 완료 표시하지 않으며 불완전 메모는 독립 전송을 막지 않는다. 3021/3022,3031/3032,3041/3042,3051~3054는 이전 시험 데이터가 있으므로 빈 저장소로 재사용하지 않는다. 새 origin·DB·키·출력 경로를 사용한다.

## 실행과 연결

서로 다른 터미널에서:

```powershell
Set-Location 'E:\Key Comunicater'
npm.cmd run dev
```

```powershell
Set-Location 'E:\Key Comunicater'
npm.cmd run research -- serve
```

앱 `http://127.0.0.1:3000/`, API `http://127.0.0.1:4317`. DB `.research/research.sqlite`, 키 `.research/connection.key`. 서버 로그에는 키 대신 파일 경로만 출력한다. 앱의 ‘로컬 API 연결 설정’에 API 주소와 해당 키 내용을 넣고 ‘연결 / 전송 재시도’를 누른다. 연결 설정은 그 origin의 localStorage에 보관하고 JSON/로그로 내보내지 않는다. 이 키는 로컬 prototype 연결용이며 외부 계정 비밀번호가 아니다.

앱의 ‘브라우저 저장 완료’는 IndexedDB 저장이며 ‘연구 DB 저장 완료’와 다르다. 기존 기록은 자동으로 연구 자료로 승격하지 않는다. 전송할 기존 검증 기록은 ‘기존 기록 대기열에 추가’를 눌러 명시적으로 enqueue한다. DB/API가 없어도 현재 기록 저장·기존 JSON·연구 JSON은 사용할 수 있다. 중단 입력은 초기화 전에 ‘현재 기록 저장’한다.

서버 종료는 실행한 터미널의 Ctrl+C. 재시작 시 같은 `--db`, `--key`, `--port`, `--origins`를 사용한다. 서버가 응답하지 않아도 대기열을 지우지 않는다. 앱 새로고침/다시 열기 후 재시도한다. 장기간 보관은 DB 백업과 연구 JSON을 함께 보관한다.

## 격리 시험 예

기존 Chrome/Aside origin을 사용하지 않는다. 이미 사용한 3011/3012의 기록도 지우지 말고 새 시험에는 새 포트/DB 디렉터리를 선택한다.

```powershell
npm.cmd run build
npm.cmd run preview -- --host=127.0.0.1 --port=3041 --strictPort --outDir=build
```

```powershell
npm.cmd run research -- serve --db .research/review-fix-01.sqlite --key .research/review-fix-01.key --port 4341 --origins http://127.0.0.1:3041
```

`--key`를 생략하면 DB와 같은 디렉터리의 connection.key를 사용하며 위 예시는 `.research/review-fix-01.key`를 별도 지정한다. API 주소를 127.0.0.1로 사용한다. 다른 포트는 `--origins`에 정확히 명시한다. 공개 IP 또는 wildcard origin을 추가하지 않는다.

## 검증·백업·빈 DB 복원·JSON 추출

```powershell
npm.cmd run research -- verify --db .research/research.sqlite
npm.cmd run research -- backup --db .research/research.sqlite --to .research/backups/research-01.sqlite
npm.cmd run research -- restore --from .research/backups/research-01.sqlite --db .research/restored-01.sqlite
npm.cmd run research -- verify --db .research/restored-01.sqlite
npm.cmd run research -- export --db .research/restored-01.sqlite --to .research/restored-01.json
```

백업은 API가 WAL에 쓰는 중에도 SQLite의 일관된 스냅샷으로 수행한다. 대상 파일은 없어야 하며 같은 명령을 재실행할 때 새 이름을 쓴다. `.sqlite.manifest.json`의 건수·행별 hash·파일 SHA-256을 함께 보관한다. 복원 결과는 새 databaseId지만 원시 entry ID/해시는 같다. `verify`는 integrity_check와 모든 원시 로그 재생을 수행한다. JSON은 앱의 가져오기 또는 ‘JSON 텍스트로 복원’에 넣을 수 있다. 텍스트 복원은 파일을 텍스트 편집기로 열어 전체 내용을 복사·붙여넣는다.

단순한 실행 요약은 기존 schema 2 JSON을, 모든 스냅샷/메모 이력은 연구 JSON을 보관한다. 손상/구버전 격리 자료까지 포함한 DB 이동에는 DB 백업을 사용한다. WAL 상태의 DB 파일 하나를 탐색기로 복사하지 않는다. 현재 사용 중인 사용자 DB/브라우저 저장소에 시험 복원본을 덮어쓰지 않는다.

## 독립 재검증

```powershell
# 고유 디렉터리를 자동 생성하며 기존 M1 증거를 쓰지 않는 새 M2 시험
npm.cmd run test:m2

# 구회귀와 M2 및 새 경계를 자동으로 만든 검토 사본/고유 출력 경로에서 검사
node scratch/check_m2_fixes.mjs

# M2-2 포함 전체 회귀: 새 사본과 고유 출력 경로
node scratch/check_m22.mjs

# M2-2 단독: 기본값도 고유 scratch 경로, 기존 출력 디렉터리 재사용 금지
node --experimental-sqlite --import tsx scratch/test_m22.ts

# 수정 후 기대 동작을 assert하는 새 경계 시험만 실행
node --experimental-sqlite --import tsx scratch/test_m2_fixes.ts

npm.cmd run lint
npm.cmd run build

# 실제 Chrome 다운로드를 새 DB/fake-indexeddb에서 다시 검증 (마지막 경로는 없어야 함)
node --experimental-sqlite --import tsx scratch/verify_m2_pack.ts docs/verification/m2-1-20261021/chrome-research-export.json scratch/artifacts/review-download-01
```

`npm test` 자체는 구 M1 증거를 재생성하므로 원본에서 실행하지 말고 위 검토 사본 절차를 사용한다. 이전 `scratch/m2_regression.mjs`는 기존 M2 regression-results.json까지 쓰므로 원본에서 실행하지 않는다. 새 helper는 `M2_FIX_CHECK_DIR` 또는 고유 scratch/artifacts 경로에만 결과를 쓴다. 새 경계 단독 시험은 `M2_FIX_TEST_DIR`, M2 시험은 `M2_TEST_DIR`로 새 경로를 지정한다. 기존 M1/M2/독립 검토 증거와 이번 final-checks는 덮어쓰지 않는다. 독립 검토의 review_m2_boundaries.ts.txt는 결함 재현을 assert하는 옛 코드이므로 종료 0을 수정 통과로 쓰지 않는다.

## 가져오기 거부와 기존 불완전 큐 복구

파일 입력/텍스트 복원 모두 묶음 전체 검증 후 commit한다. 거부 알림이 나오면 기존 기록·대기열·영수증은 유지되고, 원본 보호에서 정확한 거부 원문과 이유를 내려받을 수 있다. 같은 runId의 다른 대본/조건을 합치지 말고 새 실행 ID로 기록한다. archive는 표시하려는 snapshot/final과 내용이 같아야 한다.

새 부분 묶음은 baseId/baseHash/runId/previousId가 그 파일과 기존 로컬 메시지에서 모두 검증될 때만 가져온다. 서버에만 있는 선행 이력을 브라우저가 추측하지 않는다. schema 2만 가져온 기록은 브라우저에 보관되며 사용자가 대기열 추가 버튼으로 명시적으로 enqueue한다.

이미 큐에 잘못된 메모가 있으면 저장 상태에 해당 ID·원인이 나타난다. 독립 정상 실행은 전송되며 문제 메모와 종속만 차단된다. 누락은 확보한 정확한 선행 메시지를 가져온 뒤 재시도한다. 해시/다른 실행/순환은 원본을 다운로드해 보관하고 새 ID의 올바른 평가 메모를 별도로 기록한다. 원시 메시지를 삭제하거나 previousId를 고쳐 오류를 숨기지 않는다. 복구 후 원본 보호에 남은 사유는 보존 시점의 이력이며 현재 차단 여부는 ‘전송 차단’과 대기 건수로 확인한다.

화면에서는 M1 사용자 제안 대본 자동 실행(정상), 미지원 외래음 자동 실행(실패), 실제 키 일부 입력 후 저장(중단)을 만든다. API 터미널을 종료하고 새 기록 저장 → 새로고침 → 대기 건수 유지 → 같은 API 재시작 → 대기 0을 확인한다. 연구 JSON 다운로드 → 빈 다른 origin에서 가져오기 → 새로고침 → 재내보내기 SHA-256을 대조한다. 메모를 두 번 저장하고 연구 JSON/DB에 두 이력과 동일한 baseHash가 남는지 확인한다.

M2-1 자체 개발 Chrome 3011/3012 및 보완3031/3032에서는 확장 파일 URL 권한 제한이 있었다. 이후 보완판 독립 재검토는 새 Aside3041/3042에서 실제 HTML 파일 입력까지 통과했다. 그 성공을 Chrome OS 선택기나 새 M2-2 빌드의 파일 경로 성공으로 바꿔 쓰지 않는다. M2-2는 Chrome3052/3053에서 새 입력,3054에서 실제 다운로드25부분 텍스트 복원·재내보내기 일치를 확인했다. 단일 대용량 텍스트/HTML 파일/OS 선택기는 제한을 남겼다. 설정을 임의 완화하지 않는다. 물리 스마트폰 시험은 별도다.
