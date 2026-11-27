# 다운로드 — 연구용 앱 및 한글 2벌식 다국어 IME 배포 안내

> **게시 대상**: `https://sites.google.com/view/antigravity-soft` → **[다운로드]** 메뉴

---

## 배포 소프트웨어 목록

### 1. Key Comunicater PC 시뮬레이터 및 연구 실험실 (`v0.2.1`)
- **파일명**: `KeyComunicater-0.2.1-win-x64.msi`
- **용량**: 35.51 MB (37,236,736 bytes)
- **SHA-256**: `2b1848ea0ff1b0c5303caf3826ccd6dc614fe5ac040dfdd1b2c25f34a0b79c64`
- **대상 환경**: Windows 10 / 11 (64비트, x64) · Microsoft Edge WebView2 런타임 필요 (.NET 9 자체 포함)
- **주요 기능**: 일본어·중국어·몽골어 천지인/현지 자판 비교 시뮬레이터, 채팅/문서 뷰 전환, PC 2벌식 비교 실험, 27종 논문 벤치마크 대시보드, IndexedDB 자동 보존 및 JSON/CSV 내보내기
- **설치 위치**: 사용자 로컬 경로(`%LOCALAPPDATA%\Programs\KeyComunicater`, 관리자 권한 불필요)

### 2. 한글 2벌식 다국어 Windows IME (`v0.1.1`)
- **파일명**: `Hangeul2SetIME-0.1.1-win-x64.msi`
- **용량**: 34.97 MB (36,667,392 bytes)
- **SHA-256**: `ef4bf22cdc0ac1d849a390850019a205c85f8ab709cea0ec4cd01a5305829f3d`
- **대상 환경**: Windows 10 / 11 (64비트, x64 · .NET 9 자체 포함)
- **주요 기능**:
  - 한글 2벌식 키 입력으로 **일본어(가나·한자)**, **중국어(병음·성조·한자)**, **몽골어(키릴 35자)** 실시간 변환
  - 내장 테스트창 및 **전역 Windows 후킹 모드**(메모장·MS Word·카카오톡·Chrome 직접 입력)
  - 단축키: `Ctrl+Alt+Space` (IME 켜기/끄기), `Ctrl+Alt+1/2/3` (일·중·몽 전환), `1~9` (후보 선택)

### Android 시스템 키보드 및 Flutter 앱
- [Android APK 0.1.3+4](https://github.com/bti0497-gif/key-comunicater-releases/releases/download/v0.2.1/KeyComunicater-0.1.3-android.apk) · 45.67 MiB
- 파일 SHA-256 · 2028e2f4b4243b919ab82dd7a78b63ea0cb8b2eaa793f3bbbdd8e4e7b1978735
- 서명 인증서 SHA-256 · 1f90a055ee95ebfe7000cf35d37339000890a540981e227917d0ecf0bebe4621

Android 자판 왼쪽 위 언어 표시를 누른 뒤 ‘버그 제보·개선 제안’을 선택하면 피드백 게시판이 열립니다. 메뉴는 기기 표시 언어(한국어·영어·일본어·중국어·몽골어)를 따르며, 게시판에는 Android 앱·자판이 미리 선택됩니다. 입력 중인 글은 전달되지 않습니다.

#### Android 0.1.0에서 0.1.3으로 재설치하기

1. 삭제하기 전에 체험실에서 필요한 글을 복사해 다른 메모 앱이나 파일에 저장하세요. 저장한 백업본을 다시 열어 글이 끝까지 보이는지 확인하세요. 확인할 때까지 0.1.0을 그대로 두세요.
2. 두 버전의 서명이 달라 재설치가 필요합니다. 0.1.0을 삭제하면 체험실의 입력 내용, 연습 중인 예문과 타수 기록은 사라집니다. 백업한 글은 따로 읽을 수 있지만 체험실 진행 상태는 복원되지 않습니다.
3. 백업본을 확인한 뒤 0.1.0을 삭제하고 0.1.3 APK를 설치하세요. Android 키보드 설정에서 Key Comunicater를 다시 활성화하고 기본 키보드로 선택한 다음, 사용할 입력 언어를 다시 선택하세요.

0.1.1·0.1.2 사용자는 기존 앱 위에 0.1.3을 설치하면 됩니다.

### 3. 스마트폰 모바일 체험용 PWA 웹앱
- **이용 방법**: 배포된 웹앱(`build/` 정적 호스팅, 예: Firebase Hosting / Netlify / Cloudflare Pages)에 모바일 Chrome 또는 Safari로 접속 후 **"홈 화면에 추가"** 선택 시 오프라인 설치형 앱으로 동작합니다.

---

## 설치 전 필수 확인 사항 (SmartScreen 및 게시 체크리스트)
- 두 설치 파일(`.msi`)은 개인 연구 및 기술 공개를 위한 **공인 코드 서명이 없는 미서명 시험판**입니다.
- Windows 설치 시 Microsoft Defender SmartScreen 경고가 표시될 수 있으며, 위의 **SHA-256 체크섬**을 대조한 뒤 **[추가 정보] → [실행]**을 통해 설치할 수 있습니다.
- 연구용 웹앱 및 Windows 시뮬레이터에서 생성한 기록은 사용자 PC 로컬 프로필(IndexedDB)에만 저장되며, 사용자가 상단/팝업 **동의(Opt-in)** 를 켠 경우에만 입력 문장·단어가 0% 제외된 순수 숫자 통계(타수·걸린 시간·백스페이스 수)만 익명 연구 큐로 전송됩니다.
- **공개 홈페이지 게시 직전 확인(`WEBSITE_REDESIGN_PLAN.md` §4.4·§4.6)**: Google Sites 다운로드 버튼을 활성화하기 전에 실제 외부 호스팅 URL(GitHub Releases 또는 Google Drive 공개 링크)을 연결하고, 대표가 확인한 실제 문의·오류 신고 수신처(이메일 또는 폼)를 함께 게시해야 합니다.
