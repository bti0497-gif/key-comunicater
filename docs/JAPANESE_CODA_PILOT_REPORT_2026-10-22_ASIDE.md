# 일본어 받침 pilot 추가 독립 검증 보고

2026-10-22, Aside. 대상: `E:\Key Comunicater`.

**현재 상태: 일본어 받침 표기 pilot 구현·검증 완료, 독립 검토 요청.** 이번 추가 검토에서는 B0 입력·과거 호환·저장/복원 범위가 통과했다. 규칙 동결, 전체 모드 승인, 사람 실측 또는 물리 스마트폰 검증 완료라는 뜻은 아니다.

## 1. 작업 구분과 보존

착수 시 동일 요구를 반영한 `ja-min-pilot-3`와 [기존 구현 보고](JAPANESE_CODA_PILOT_REPORT_2026-10-22.md)가 이미 존재했다. 이를 새 작업으로 덮어쓰거나 불필요하게 pilot-4로 복제하지 않고, 구현·조건·기록을 그대로 두고 독립 재검증했다. **이번 Aside 추가 작업에서 제품 소스·규칙·사전·엔진·배포 빌드는 변경하지 않았다.** 기존 미커밋 변경도 이번 변경으로 귀속하지 않는다.

- 원래 구현 전 기준본: `.baselines/japanese-coda-20261022-01`. 기존 보고·실패·증거도 유지.
- 읽기/시험 사본: Aside 세션의 `tmp/coda-review`. 회귀 실행은 여기서 다시 만든 내부 workspace에서 수행했다. 원본 프로젝트에서 기존 증거를 재생성하지 않았다.
- 문서 갱신 전, 기존 source manifest **93개**와 evidence manifest **271개**의 SHA-256 전부 일치. 화면 서비스에 사용한 복사 빌드 **59개 파일**도 원본 `build`와 전부 일치.
- 추가 보고와 재현 도구를 새 이름으로 작성했다. `PROTOTYPE_STATUS.md`, `DEVELOPMENT_GUIDE.md`는 기존 본문을 삭제하지 않고 최신 안내를 위에 추가했다. 두 원본은 `.baselines/japanese-coda-aside-20261022-01/docs/`에 별도 보존하며 변경 전후 해시는 `post-review-docs.json`에 기록한다.
- 새 입력 origin `http://127.0.0.1:3081`, 새 복원 origin `http://127.0.0.1:3082`, 별도 loopback API `4381`을 사용했다. 시작 시 두 저장소는 0회였다. **지금은 사용된 origin이므로 빈 저장소로 재사용하지 않는다.** 기존 3061/3062/3063/3077/3078이나 사용자 DB는 초기화하지 않았다.

증거: `docs/verification/japanese-coda-aside-20261022/`.

## 2. 구현 계약과 검토 결과

`ja-min-pilot-3`의 받침 ㅇ→ん, 받침 ㅅ→っ를 확인했다. 이는 입력 표지이며 모든 실제 발음이 같다는 주장이 아니다. `응`은 새 규칙에서 うん, 구버전에서는 ん이다. 단독 ㄲ 약호는 새 표준 계획에 끼워 넣지 않는다. 큰 つ의 츠/쯔 경로와 촉음은 구분된다.

음절의 지원 본음 뒤에 종성 표지를 붙이고, 다음 키를 실제 경계 동작/비용으로 포함한다. 모음 앞 재음절화, 다음/실제 공백, 삭제·수정, 같은 줄 확정/LF/입력 완료, 요음과 미지원 본음·겹받침·단독/연속 특수음은 `test_coda.ts` 및 기존 UI 증거와 분리해 검토했다. `폰→ふぉん` 옛 특례는 새 표준에서 미지원이라는 기존 실패를 유지한다. 한글 읽기와 한자 후보 선택도 분리돼 있다.

식별자는 기존 구현과 동일하다.

- 규칙 SHA-256: `185d9a7eca4e2e417084fd826792a0f4f5b8cf64b6c3962a087526de0caee983`.
- 새 B0 조건 `ja-b0-coda-candidate-1`, SHA-256: `cf21a68d03a07e3fdc0ff748f785927ed4753429bec4a99ffa084d8931063ace`.
- 엔진 `1.1.0`, 매핑 `hangul-coda-1`, 계획기 `verified-coda-1`, 사전 `built-in-1`.
- 빌드 `m2-1-048bb7544da88638dff39a7da0a72c9a55e23d35d9d7c2656e59bf71f37576db`.
- 구 pilot-2/C1은 엔진 `1.0.3`의 보존된 재생 경로로 확인했다. 새 규칙과 구 버전의 잘못된 조합 및 캐시 오인 거부 시험도 회귀에 포함한다.

## 3. 추가 실행 결과

### 자동 회귀

`check_coda.mjs`의 **16개 명령 전부 종료 코드 0**. M0/P0/기존 저장·키 정책/M1/M2/M2 보완/M2-2/새 받침, 옛 JSON 검증·복원, `tsc --noEmit`, Vite build를 포함한다. 실제 명령과 출력은 `checks/regression-results.json`, 환경은 `environment.json` 참조. Node v26.5.0에서 재실행했으며 기존 구현 보고의 Node v22.12.0 결과와 구분한다. 번들 크기 경고는 성공과 별개로 유지한다.

### 실제 UI 포인터 입력 5회

문자열 삽입이나 마지막 정답 덮어쓰기가 아니라 실제 버튼 pointer down/up, 일본어 플릭 이동, 실제 후보 버튼 클릭을 사용했다.

- 기본 대립 대본 빠른 입력 2회: 양쪽 성공. 천지인 **78동작 / 모델 12,480ms**, 일본어 **31동작 / 모델 6,080ms**.
- 같은 대본 요청 간 60ms 추가 대기 1회: 양쪽 동일 결과·비용.
- 같은 대본 매 동작 화면 snapshot 확인 1회: 천지인 78동작 성공. 일본어는 이번 표본에서 입력하지 않았으므로 성공 표본으로 세지 않는다.
- 대표 `しにょう / きょう / 今日 / きよ` 1회: 양쪽 성공. 천지인 **46동작 / 7,760ms**, 일본어 **20동작 / 4,560ms**. 두 후보 선택을 실제 키 비용에 포함한다.

다섯 수동 조작 표본의 저장 status는 앱 계약대로 `interrupted`, 실행 종류는 `test_driver`다. 원문 일치 성공을 status `complete`로 바꾸지 않았다. 자동 저장 7개는 **4 complete / 3 failed**이며 미지원 단독·연속 특수음, 미지원 본음/기호, 옛 폰 특례의 실패를 그대로 보존했다. 새로 만든 기록은 총 **12회**다.

실제 pointerdown 간격의 최소/중앙/최대(ms): 빠른 기본1 **27.7/34.8/468.9**, 빠른 기본2 **31.3/66.2/135.2**, 요청 60ms 대기 **90.8/107.6/171.0**, 단계 확인 **51.0/68.8/104.0**. 요청 대기와 실제 간격은 같지 않다. 모델 시간은 이 간격 또는 사람 시간으로 대체하지 않았다.

원시 DOM 관측기는 `btn-` ID 버튼만 수집했다. 대표 대본은 accepted 66동작 중 천지인 후보 버튼 1개가 이 ID 범위 밖이므로 raw pointerdown은 65개다. 일본어 후보 1개는 관측됐다. 이 누락은 기록·후보 비용 누락이 아니라 추가 DOM 관측 범위의 한계이며, 해당 후보를 원시 DOM 이벤트로 관측했다고 주장하지 않는다. 나머지 raw 이벤트는 trusted mouse이며 물리 터치가 아니다.

## 4. 실제 파일·브라우저·SQLite 왕복

- 기존 최종 빌드의 **6,668,382-byte** 연구 JSON을 새 origin 3082의 **단일 HTML 파일 입력**으로 가져왔다. 24회/메모1 복원 뒤 재다운로드가 **바이트 단위로 동일**했다. 기존 보고의 새 빌드 Aside HTML 미검증 항목은 이 범위에서 해소됐다. OS 네이티브 파일 선택기나 다른 Chrome 프로필의 권한 제한까지 해소한 것은 아니다.
- 이번 12회는 실제 연구 JSON 버튼으로 **3,474,878-byte** 파일을 다운로드했다. 새로고침 뒤 12회 데이터가 동일했고, 복원 origin에 병합한 **36회**도 새로고침 뒤 동일했다.
- 기존 pack에 구 pilot-2 1회가 이미 포함돼 있었다. 동일 legacy pack 재입력은 중복 추가하지 않았다. 37회라고 세지 않는다.
- 브라우저 전송과 SQLite의 **37행 = 36회 실행 + 메모1**, 격리0. 원본 message payload와 hash 전부 일치. SQLite verify/원시 재생 통과.
- 일관 백업 후 새 경로 DB로 복원하고 DB ID가 바뀌며 모든 message hash가 유지됨을 확인했다. 복원 DB도 재생 통과.
- UI에서도 구 pilot-2의 `[M2-2 개발] 응답·장음 철자`를 당시 값(천지인38 / 일본어15동작)으로 불러왔고, pilot-3 기본 대립 기록은 78/31동작으로 불러왔다.

핵심 결과: `verification-final/verification-summary.json`, `verification-final/browser/backup-verified.sqlite`, `verification-final/browser/restored-verified.sqlite`, `file-input-result.json`, `legacy-pilot2-replay-snapshot.txt`, `final-screen.png`.

## 5. 남은 경계와 미검증

1. **B2는 미구현 확장 범위다.** 코드 검토에서 새 pilot를 `abbreviation`으로 직접 `planText`에 넘기면 `ほん`, `今日`는 미완성 초성 뒤 `next` 시뮬레이션에서 예외가 빠져나옴을 재현했다. 현재 새 후보 UI는 B0/basic으로 잠겨 있어 공식 B0 경로의 실패로 세지 않는다. B2 지원을 승인하거나 조용히 확대하지 않았다. 추후 B2 도입 전 정상 실패/대안 경로 처리를 설계해야 한다. `mode-boundary.json`, `scratch/probe_coda_modes.ts` 참조.
2. **물리 스마트폰 [blocked]: 연결 기기 없음.** ADB v36.0.0에서 `adb devices -l` 목록이 비어 있었다. USB 디버깅/승인/역방향 연결·방화벽·공개 배포는 변경하지 않았다. APK/WebView도 미검증이다.
3. 기존 터치 에뮬레이션의 첫 일본어 Enter는 pointerup까지 있지만 click/accepted LF가 없는 표본이 남아 있다. 이번 도구에서는 실제 터치 API가 제공되지 않아 이를 재현·해결했다고 쓰지 않는다. 마우스의 성공으로 이 잔여 관찰을 닫지 않았다. 기존 320/360/390 viewport 증거와 모바일 최소폭 수정은 보존했다.
4. 모든 새 기록은 development/validation이며 `humanTimeMs=null`이다. 본 평가 재사용·규칙 frozen·참가자 모집·PC 두벌식·다언어·B1/B2/B3·원격 Git 푸시는 하지 않았다.

스마트폰 준비 절차는 [SMARTPHONE_WEB_TEST_RUNBOOK.md](SMARTPHONE_WEB_TEST_RUNBOOK.md)를 따른다. 폰의 127.0.0.1은 폰 자체다. 사용자가 기기 승인한 뒤 가능한 경우 USB adb reverse로 loopback을 유지한다. API 없이도 폰의 IndexedDB 저장→연구 JSON 다운로드→PC 회수로 시험할 수 있다.

## 6. 재현과 도구 오류 보존

```powershell
Set-Location 'E:\Key Comunicater'
$env:CODA_CHECK_DIR = "scratch/artifacts/coda-checks-$((Get-Date).ToString('yyyyMMdd-HHmmss'))"
node scratch/check_coda.mjs

$env:CODA_ASIDE_INPUT = (Resolve-Path 'docs/verification/japanese-coda-aside-20261022').Path
$env:CODA_ASIDE_OUTPUT = "scratch/artifacts/coda-aside-recheck-$((Get-Date).ToString('yyyyMMdd-HHmmss'))"
node --experimental-sqlite --import tsx scratch/verify_coda_aside_followup.ts
```

새 출력 경로만 사용한다. 검증 도구는 기존 백업을 덮어쓰지 않는다. 제품 소스와 기존 manifest를 검사하며, 의도한 최신 안내 2개 문서만 변경 전 기준본 및 변경 후 해시로 별도 검사한다. 실제 UI 입력 재현은 기존 `scratch/coda_browser_driver.mjs`와 새 `ui-*-events.json`/run, 자동 대본, 화면 snapshot을 함께 사용한다. CLI 재생을 새 UI 시험이라고 부르지 않는다.

추가 도구 작성 중 `tracks.steps` 대신 실제 `tracks.logs`를 써야 했던 오류와, 후보 버튼의 DOM ID 관측 범위를 잘못 전제했던 65/66 assert 오류가 있었다. 실패 로그·중간 백업과 수정 전 도구를 삭제하지 않았다. 최종 종료코드0은 `independent-exit-final.txt`와 `independent-verification-final.log`에 있다. 임시 서버 종료에 따른 연결 거부/초기 재로딩 타이밍도 제품 입력 실패로 세지 않았다. 연결 재개와 데이터 보존을 확인했다. 연결 키는 보존 증거에서 제외한다.

## 7. 게시 경로 최종 확인

실제 E-drive에 보존한 증거를 입력으로 위 재현 도구를 다시 실행해 종료 코드0을 확인했다. 36회/메모1, 전체 원시 payload·hash, 새 DB ID 및 재생이 동일하게 통과했다. 안내 문서 두 개의 변경 전 기준본과 변경 후 해시도 검사했다. 결과는 verification-published/verification-summary.json 및 published-recheck.log에 있다. 이 검토의 환경은 Node v26.5.0 / SQLite 3.53.3이다. 임시 검증 서비스는 영구 서비스로 제공하지 않으며, 실제 사용은 스마트폰 웹 실행 절차를 따른다.

