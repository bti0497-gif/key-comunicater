# 발음 읽기 → 일본어 표기 pilot-4 구현 보고

2026-10-22. [사용자 요구](JAPANESE_PHONETIC_ORTHOGRAPHY_REQUIREMENT_2026-10-22.md)의 **주제 조사 /wa/→は 제한 구현·PC 검증 완료**. 일반 문법 변환의 완성 또는 독립 검토 통과를 뜻하지 않는다. 새 `ja-min-pilot-4` / `ja-topic-wa-1`은 pilot이며 동결·본 평가로 승격하지 않았다.

## 구현한 동작과 지원 문맥

한글→가나 읽기는 pilot-3 받침 정책을 유지하고, 별도의 `orthographyForReading(reading)`이 **확정할 구간 전체의 읽기만** 받아 표기를 결정한다. 함수에 목표 대본/정답/목표 후보를 전달하지 않는다. 자동 계획에서도 지정된 발음 읽기로 실제 키를 생성한 뒤 결과 일치 여부만 검사하며, 불일치를 정답으로 덮어쓰지 않는다.

- 음절 구분용 **다음**은 읽기만 유지한다. 같은 줄 확정·Enter·입력 완료·조합 종료 후 실제 공백·명시적 기호 입력에서 구간을 확정한다.
- 자동 지원 형태: `등록 주어 + わ + (구간 끝 또는 등록 명사 + 등록 계사)` **전체 일치**. 해당 위치의 わ 한 글자만 は로 쓴다.
- 주어: `わたし / ぼく / あなた / かれ / かのじょ / わたしたち`. 명사: `がくせい / せんせい / かいしゃいん`. 발음형으로 지원하는 계사: `です / でした`. 등록 문자열에는 `ではありません` 꼬리도 있으나 이는 입력 읽기가 그 문자열일 때만 일치한다. 실제 발음형 `でわありません`의 부정문 표기 복원은 지원하지 않으며, 이를 위해 `데하` 입력을 권장하지 않는다.
- 등록 주어 뒤 わ 다음의 나머지가 미등록이면 모호한 문맥으로 보존한다. 원래 읽기와 수동 は 표기 대안을 제공하고, UI에서 문법을 보장하지 않는 수동 해석 후보임을 알린다. **わたしはかる는 자동 결과가 아니다.**
- 다른 주어·미등록 서술어·의문/복문/여러 조사·혼합 문자·구간을 넘는 문맥 해석은 지원하지 않는다. 원래 읽기를 유지한다. `へ/を` 자동 표기는 구현하지 않았다.
- 한자 선택은 별개다. 자동 `私は` 변환은 추가하지 않았으며 기존 사전을 확장하지 않았다. `はな→花` 등 기존 명시적 후보 선택 경로는 유지한다. 기존 사전에는 `わたし` 전체의 `私` 후보가 없으므로 이를 새로 지원했다고 쓰지 않는다.

원래 읽기·원시 한글 조합·확정 표기·자동/모호/명시적 수동 결정·경계·삭제 복구 상태를 원시 로그에 보존한다. 확정 후 삭제는 구분자를 먼저 지우고, 그다음 마지막 구간의 원래 한글 조합을 다시 열어 기존 삭제 동작을 1회 적용한다. 선택한 표기를 새 발음으로 잘못 재해석하지 않는다.

## 실제 PC 입력 결과

새 origin `http://127.0.0.1:3091/`의 **목표 문자열이 빈 자유 입력 화면**에서 아래를 실제 천지인 키로 입력했다. 각 음절 다음까지 읽기 유지, 마지막 구간 확정 시 표기 적용을 관찰했다. 문자열 붙여넣기·엔진 함수 호출을 UI 입력으로 쓰지 않았다.

| 한글 입력 | 확정 전 읽기 | 자동 확정 표기 |
|---|---|---|
| 와타시와 | わたしわ | わたしは |
| 와타시와가쿠세이데스 | わたしわがくせいです | わたしはがくせいです |
| 보쿠와 | ぼくわ | ぼくは |
| 와타시 | わたし | わたし |
| 와카루 | わかる | わかる |
| 하나 | はな | はな |
| 와타시와카루 | わたしわかる | わたしわかる |

7사례를 한 원시 실행에 보존했다(156동작, 후보 선택0). 추가 편집 진단에서 확정→삭제→와 재입력→재확정과, 모호한 구간의 명시적 수동 후보→삭제 시 원래 발음 복구를 확인했다. 최종 UI 빌드에서도 와타시와를 다시 입력해 **21동작·후보 선택0·わたしは**를 저장했다. 모델3,360ms는 기존 가정 계수의 계산값이며 사람 실측 시간이 아니다. 직접 입력 3실행은 test_driver / development / validation / interrupted이며 본 평가 완료로 바꾸지 않았다.

화면 조작 도구가 첫 시퀀스61동작 후 시간 제한으로 중단됐다. 61개 실제 down/up/click과 현재 조합을 확인하여 둘째 사례의 다음 물리 키부터 이어갔고, 최종156개 실제 포인터 ID와 수락 물리 로그가 전부 기대 순서와 일치한다. 편집 진단에서는 드라이버가 와의 초성 키를 빠뜨려 미완성 입력이 생겼고 다음/확정2동작이 거부됐다. 삭제로 복구한 과정과 잘못된 키도 보존했다. 이 진단을 깨끗한 시간 표본으로 계산하지 않는다. 첫 단위 시험의 기존 `私` 후보 가정 오류와 목록 순서 비교 오류는 시험 조건을 바로잡았으며 제품 사전/정렬 정책을 바꾸지 않았다.

## 변경 파일과 버전 보호

| 파일 | 변경 이유 |
|---|---|
| `src/language-rules/japanese-pilot-4.json`, `japanese-orthography.ts`, `japanese.ts`, `rule-hashes.json` | 별도 pilot·기계 판독 지원 문맥·순수 읽기→표기 계층·버전 등록 |
| `src/experiment/orthography-state.ts`, `engine.ts` | 구간 확정/모호 후보/원래 조합 복구·공통 물리 전이·지정 발음 계획 |
| `src/experiment/engine-pilot-3.ts`, `src/research/replay-adapter-pilot-3.json` | 변경 전 pilot-3 엔진 및 원래 연구 어댑터 내용 보존 |
| `src/experiment/storage.ts`, `exploration.ts`, `src/research/contract.ts` | 엔진·규칙·발음 정책별 검증/재생, 새 규칙·사전·소스 해시 연결 |
| `src/experiment/phonetic.ts`, `src/ExperimentApp.tsx`, `src/components/PhoneSimulator.tsx` | 목표 없는 직접 입력/두 개발 예시, 읽기·표기·모호 상태 안내, 선택적인 자동 계획용 발음 읽기 |
| `scratch/test_orthography.ts`, `run_orthography.mjs`, `orthography_browser_driver.mjs`, `verify_orthography_ui.ts` | 관련 시험·실제 UI 증거·저장/재생 대조 |

기준본 `.baselines/japanese-orthography-20261022-01`: **139파일**, 이전 소스·잠금·실제 빌드·문서·Git 상태/patch/해시 보존. 파일 전체 및 기존 증거 참조5개의 해시를 다시 확인했다. 옛 pilot-1/2/3 JSON·C1/받침 후보 패키지·사전/천지인 유틸·잠금 파일을 변경하지 않았다. `engine-pilot-3.ts`는 변경 전 엔진과 바이트 동일하다.

새 버전: engine **1.2.0**, mapping **hangul-coda-1**, planner **declared-phonetic-1**, orthography **ja-topic-wa-1**. 규칙4 JSON 내용 SHA-256 **e7ad39cbdd97b713c8af51bedde79905b1fa73bd36df88eb05a539e5d154d251**. 규칙 스냅샷에 실제 지원 문맥, 연구 메시지 replay에 사전 전체/변환 소스 참조를 넣는다.

최종 빌드 **m2-1-1720d587ec6005eaacd622f9cf09790db68b743ade0f8f7ad3e0ccafe200c9e5**. 앞선 두 UI 실행의 **ce0679d8…**와 엔진·변환 소스는 같고, 마지막 변경은 최근 구간/자유 입력 화면 표시다. 기존 Vite chunk 크기 경고가 남는다(JS 약1.07MB, 이전 엔진 재생 코드를 함께 보존). 의존성 추가·유료 API는 없다.

## 검증·저장·재현

- Node22.12.0 관련 단위6묶음 통과: 최소7사례/목표 독립성, 등록 문맥 조합과 어휘 わ/へ·を 미변환, 경계5종·삭제·수동 후보/한자 분리, 지정 발음 실제 계획, 실제 pilot-3 기록 재생·원래 메시지/해시 동일, 새 기록 저장/재시작/가져오기/변조 어댑터 거부.
- fake-indexeddb7기록 + 별도 실제 SQLite7기록은 단위 시험 환경이다. 이를 실제 화면/브라우저 성공으로 대신하지 않는다.
- 실제 Chrome 직접 입력3기록은 native IndexedDB→대기열→loopback API4391→**별도 SQLite3행** 저장. 새로고침 전후 원시 기록 동일, 모든 영수증/SQLite payload/hash 일치, DB 전체 원시 재생 통과. API는 정확한3091 origin과 키 보호를 유지한다. 기존 사용자 DB/origin은 초기화하지 않았다.
- `npm.cmd run lint`, `npm.cmd run build` 종료0. 요청에 따라 전체 대본·M2 전체 회귀 반복, 폰·ADB·APK, 새 HTML 파일 선택기/다운로드/백업 시험은 수행하지 않았다. 이를 이번에 재검증했다고 주장하지 않는다. 화면 증거는 필요한 **PNG1개**만 남겼다.

증거: [verification-result.json](verification/japanese-orthography-20261022/verification-result.json), `checks/commands.json`, `checks/unit/result.json`, `ui-phonetic-seven.json`, `ui-phonetic-edit.json`, `ui-final-topic.json`, `browser-before/after-reload.json`, `browser-research-pack.json`, `sqlite-export.json`, `final-ui.png`. 실제 연구 DB는 `scratch/artifacts/japanese-orthography-20261022/research.sqlite`, 연결 키 내용은 증거에 넣지 않는다.

```powershell
Set-Location 'E:\Key Comunicater'
# 없는 새 출력 경로에서 관련 시험만 실행
node scratch/run_orthography.mjs scratch/artifacts/orthography-review-NEW
npm.cmd run lint
npm.cmd run build
```

3091은 이제 자료가 있는 origin이다. UI 재현은 새 포트/새 저장소에서 자유 입력을 선택하여 실제 자판으로 와타시와→음절 다음→읽기 유지→같은 줄 확정→わたしは를 확인한다. `verify_orthography_ui.ts`는 이번 고정 증거 전용이며 기존 출력 덮어쓰기를 거부한다.

**남은 제안/한계:** 등록 목록을 넘는 문법 분석, 부정형 `でわ…` 내부의 は 판단, 경계 밖 문맥, `私は` 등 전체 한자 변환, 다른 조사는 구현하지 않았다. 해당 확장은 별도 검토 대상이며 구현 완료로 보고하지 않는다. 이 예문은 모두 개발/검증 자료이고 본 평가에 이름만 바꿔 재사용하지 않는다.
