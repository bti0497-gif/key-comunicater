# Windows 설치 파일 빌드·배포본 검증

검증일: 2026-10-27 (Asia/Seoul)

## 결과

- 설치 파일: `desktop/release/KeyComunicater-0.1.0-win-x64.msi`
- 버전/대상: 0.1.0, Windows x64, 사용자별 설치
- 크기: 37,171,200바이트 (약 37.2 MB)
- SHA-256: `63346aa5cbc79f23e782132beb348d386cdfdcf725944fd51c48cc2167b55119`
- 구성: 기존 웹 UI + WinForms/WebView2 호스트. .NET / Windows Desktop Runtime 9.0.22 자체 포함. Microsoft Edge WebView2 Runtime은 별도 필요.
- MSI와 실행 파일은 **미서명 연구용 시험판**이다. 공인 서명이나 스토어 심사를 받은 제품이 아니다.

**이 작업에서는 PC에 제품을 설치하지 않았으며 Git commit/push도 실행하지 않았다.** MSI는 WiX `dark.exe`로 아카이브만 추출했다. `msiexec`는 실행하지 않았다. 추출한 파일의 배치 경로와 바이트 해시를 MSI 데이터베이스 및 배포 manifest와 대조한 후 그 실행 파일을 독립 시험 프로필로 실행했다.

## 실제 확인한 사항

1. **빌드**: 최종 .NET 게시 및 WiX MSI 생성 성공. 불필요한 WebView2 WPF 참조를 제거했다. MSI의 중복 속성과 빈 사용자별 폴더 정리 규칙을 수정했다. 모든 사용자 설치를 하지 않는 의도에 관한 ICE91만 명시적으로 제외하고 나머지 MSI 검증은 유지했다.
2. **패키지**: 24개 파일의 실제 MSI 경로·크기·SHA-256이 manifest와 일치했다. x64, 비관리자 사용자별 패키지이며 HKCU의 앱 전용 키만 사용한다. 바로가기는 바탕화면/시작 메뉴의 `Key Comunicater PC` 두 개다. 제거 규칙은 빈 설치 디렉터리 정리뿐이다.
3. **미설치 상태**: 아카이브 추출 전후 Windows Installer의 해당 ProductCode 상태는 모두 `-1`(미등록)이었다.
4. **저장**: MSI에서 추출한 실행 파일에서 실제 천지인 화면의 `ㅇㅁ0`, `ㅣ1` 버튼 핸들러를 실행했다. 생성값 `い`, 수락된 입력 이벤트 2개, 중단 조합 상태가 IndexedDB에 저장됐다.
5. **재실행·복구**: 첫 프로세스 종료 후 별도 프로세스를 실행하고 실제 복구 버튼 핸들러를 사용했다. 동일 run ID와 생성값 `い`가 복구됐고 기존 이벤트는 변경되지 않았다. 두 pageSessionId가 구분됐다. 복구 시점에는 입력 2개, visibility 1개, resume 1개가 확인됐다.
6. **조합 상태 동일성**: 저장 전후 tracks SHA-256은 모두 `c31124aec680c9cc00e4191c1e71f4e23afd36b88dc1e632140df80d99a5c023`이다.
7. **종료 확인 코드**: 실제 앱 종료 시 사용하는 C# 저장 상태 판독 경로로 두 시험 모두 `dirty=false`와 자동 보존 완료를 확인했다.
8. **시험 구분**: 입력과 복구 이벤트는 모두 `test_driver`이며 `humanTimeMs=null`이다. 시험한 WebView2 Runtime은 155.0.4283.62다.
9. **기존 웹앱 보존**: 빌드 전 기록한 주요 파일 8개(package/lock, 앱·일지·기록기 소스, 배포 HTML/JS/CSS)의 해시가 모두 일치했다. 배포 JS SHA-256은 기존과 같은 `7ccf0d2d515b2831dc4481af0b15c704fdf04f940f71214bc3a303ee14422a83`이다.

## 범위와 주의

- 확인한 것은 **MSI 내용물과 추출본 앱의 저장·정상 종료 후 복구**다. 실제 설치/제거/업그레이드 마법사 실행은 이번 범위에서 하지 않았다.
- 자판 버튼의 DOM 핸들러를 사용한 에이전트 배포 검증이다. 사람의 물리 입력 시험, 입력 시간/CPM 실측, 10개 일본어 개발 대본 평가로 해석하지 않는다.
- 전원 차단 직전 미커밋 입력의 무손실을 보증하지 않는다. Windows 호스트에서 저장 실패를 새로 주입하는 시험은 수행하지 않았다. 기존 웹앱의 실패 주입·재시도·복구 JSON 검증은 전날 보고서에 별도로 기록돼 있다.
- 기본 설치 위치는 `%LOCALAPPDATA%\Programs\KeyComunicater`, 실제 사용 데이터 위치는 `%LOCALAPPDATA%\KeyComunicater\WebView2`로 분리된다. 데이터 폴더는 MSI에 포함하거나 제거하지 않는다.
- 기존 Chrome/Aside 웹앱의 저장소와 자동 공유하지 않는다. 웹앱에서 `입력 일지 JSON`과 `연구 JSON · 이력 포함`을 내보내 설치판에서 각각 가져와야 한다. 원본 JSON을 별도 보관한다. 이번 Windows 시험에서 기존 사용자 JSON의 이전까지 수행한 것은 아니다.
- 연구 API/SQLite 서버, 연결 비밀키, 기존 연구 DB와 사용자 입력 일지는 설치 파일에 포함하지 않는다. 앱 로컬 저장 성공이 연구 DB 전송 성공을 뜻하지 않는다.
- 시스템 IME나 Android APK가 아니라 기존 두 자판 시험 화면을 담은 Windows 앱이다.

## 기록 위치

- 배포 manifest: `desktop/release/manifest.json`
- 독립 시험 프로필: `desktop/qa/msi-profile-01/`
- MSI 추출본: `desktop/qa/msi-image-01/app/`
- 상세 증거: `docs/verification/windows-installer-20261027/`
  - `publish-verified-host.log`, `installer-build-final.log`
  - `msi-verification.json`, `msi-archive-extraction.log`
  - `package-write.json`, `package-reopen.json` 및 PNG
  - `web-baseline.json`, `web-preservation.json`
- 초기 시도의 실패 보고서·프로필과 수정 후 중간 시험도 덮어쓰지 않고 남겼다. 초기 가상 호스트의 `/` 접근 실패는 명시적인 `/index.html` 탐색으로 수정 후 재검증했다.
- 재빌드·사용 안내: `desktop/README.md`
