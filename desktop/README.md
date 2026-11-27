# Key Comunicater Windows PC 시험판

기존 React 화면과 입력 엔진을 변경하지 않고 WinForms + WebView2 창에서 실행한다. 서버·Node.js·별도 .NET 설치 없이 실행하도록 .NET 런타임을 자체 포함한다. Windows 10/11 x64와 Microsoft Edge WebView2 Runtime이 필요하다.

## 설치/사용
- `KeyComunicater-0.2.1-win-x64.msi`를 실행한다. 개인 사용자용 설치이며 기본 경로는 `%LOCALAPPDATA%\Programs\KeyComunicater`다.
- 바탕화면/시작 메뉴의 `Key Comunicater PC`를 연다. 기존 `Key Comunicater 일본어 시험` 웹 바로가기는 변경하지 않는다.
- 개인 연구용 서명 없는 시험판이다. 공인 코드 서명·스토어 심사를 받은 제품이 아니다.
- 입력 일지는 앱의 WebView2 프로필 `%LOCALAPPDATA%\KeyComunicater\WebView2`에 저장된다. 업데이트 및 앱 제거 시 이 데이터 폴더를 삭제하지 않는다.
- 기존 Chrome/Aside 웹앱의 저장소와 자동 공유하지 않는다. 기존 기록은 웹앱에서 `입력 일지 JSON` 및 `연구 JSON · 이력 포함`을 내보내고 설치판에서 각각 가져온다. 원본 JSON은 별도 보관한다.
- 연구 API/SQLite 서버는 설치 패키지에 포함하지 않는다. 앱 안의 브라우저 저장과 연구 DB 영수증 표시는 별개다.
- Windows 시스템 IME 또는 Android APK가 아니라, 현재 두 자판 시험 화면의 Windows 앱이다.

## 재빌드
필요 도구: .NET SDK 9, Node.js(빌드 도구 실행에만 사용), WiX Toolset 3.14.1. 실행할 PC에는 Node.js/개발 SDK가 필요 없다.

```powershell
dotnet publish desktop/host/KeyComunicater.Host.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -p:Version=0.2.1 -o desktop/publish/win-x64
node desktop/prepare-renderer.mjs desktop/publish/win-x64
node desktop/stage-notices.mjs desktop/publish/win-x64
node desktop/build-installer.mjs
```

`prepare-renderer`는 기존 검증된 build의 index와 참조 자산만 복사한다. 프로젝트의 비밀키·연구 DB·시험 일지를 패키지에 넣지 않는다. 빌드 도구는 사용자 PC에 제품을 설치하거나 Git commit/push하지 않는다.

## 독립 확인

`--self-test write`와 별도 프로세스의 `--self-test reopen`은 명시적인 `--test-profile`, `--test-output` 경로를 요구한다. 실제 WebView2에서 앱 화면과 IndexedDB를 확인하지만 사람의 물리 입력/시간 측정으로 해석하지 않는다. 테스트 프로필에는 실제 사용자 기록을 지정하지 않는다.
