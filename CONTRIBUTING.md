# Contributing to Key Comunicater (기여 안내)

**한국어 · English · 日本語 · 中文 · Монгол**

We warmly welcome community contributions from native speakers, linguists, keyboard/IME engineers, and iOS/Android/Web developers!  
Before opening a Pull Request, please read the **Research Data Purity Policy** and **Contributor License Agreement** below.

---

## ⚠️ 1. Research Telemetry Purity Policy (Auto-Offline on Forks)
Key Comunicater powers academic keyboard efficiency research (`PAPER_KR.md`). To guarantee zero synthetic or tampered telemetry in the live research dataset:
1. **Self-Built / Forked Builds Are Automatically Offline**:
   - **Web / Desktop**: `vite.config.ts` injects `__KC_OFFICIAL_RELEASE__ = false` unless built by the project maintainer with the official release environment, and `src/research/telemetryClient.ts` restricts uploads strictly to `antigravity-soft-web.web.app`, `antigravity-soft-web.firebaseapp.com`, and `key-comunicater.local`.
   - **Android APK**: `TelemetryUploader.kt` checks `isOfficialReleaseBuild(context)` against the pinned package name (`com.antigravity.key_comunicater_mobile`) and official release signing certificate SHA-256 (`1f90a055ee95ebfe7000cf35d37339000890a540981e227917d0ecf0bebe4621`). Any APK signed with debug keys or another developer keystore automatically operates 100% locally/offline (`0` network calls).
2. **Off-Limits Files**: PRs modifying `src/research/telemetryClient.ts`, `**/TelemetryUploader.kt`, `scripts/process-telemetry-spark.py`, or `website/firestore.rules` require exclusive owner approval (`CODEOWNERS`) and are generally not open for external modification.

---

## 🤝 2. Areas Open for Contribution (환영하는 기여 영역)
- **iOS System Keyboard Extension (Top Priority / 최우선 모집)**: See [`docs/IOS_DEVELOPMENT_PLAN_2026-11-23.md`](docs/IOS_DEVELOPMENT_PLAN_2026-11-23.md) — porting the Japanese/Multilingual Cheonjiin engine to Swift / Flutter iOS `UIInputViewController` (no "Allow Full Access" required).
- **Native Lexicon & Frequency Tuning**: Improving word candidates, compound nouns, and colloquial phrases for Japanese (`ja`), Chinese (`zh`), and Mongolian (`mn`).
- **Phonetic Rule Edge Cases**: Adding regression tests and improving ambiguous phonetic/orthographic edge cases in the shared automata.
- **Accessibility & Localization**: TalkBack/VoiceOver hints, high-contrast themes, and 5-language documentation improvements (`ko`, `en`, `ja`, `zh`, `mn`).

---

## 📜 3. Contributor License Agreement (CLA / 기여자 라이선스 동의)
*(Applies to all Pull Requests / 모든 PR에 공통 적용)*

By submitting a Pull Request to this repository, you confirm that:
1. Your contribution is your own original work (or you have full legal authority to submit it).
2. You grant the repository maintainer (**AntigravitySoft**) a perpetual, worldwide, non-exclusive, royalty-free copyright and patent license to distribute and sublicense your contribution under **both** GNU **AGPL-3.0** (`LICENSE`) and our **Commercial License** (`COMMERCIAL_LICENSE.md`).
3. You acknowledge that core inventions of Key Comunicater are subject to **KR Patent Application No. 10-2026-0243604** (Patent Pending).

---

## 🌐 Multilingual Quick Guide

### 🇰🇷 한국어 요약
- **자동 오프라인 보안**: 오픈소스 소스를 내려받아 `npm run dev` / 자체 빌드 / 디버그 APK를 실행하면 Firebase 원격 통계 업로드가 자동 차단되며 100% 로컬 오프라인 모드로만 작동합니다.
- **기여 환영 분야**: 일본어·중국어·몽골어 사전 보완 및 어휘 빈도 튜닝, **iOS 시스템 키보드 확장 개발**([`docs/IOS_DEVELOPMENT_PLAN_2026-11-23.md`](docs/IOS_DEVELOPMENT_PLAN_2026-11-23.md)), 접근성/다국어 번역, 음운 규칙 단위 테스트.
- **테스트 실행**: `npm run lint`, `npm test` (원본 베이스라인 보호를 위해 사본 실행 권장), `mobile-flutter`에서 `flutter test`.
- PR 제출 시 기여 코드를 `AGPL-3.0` 및 `COMMERCIAL_LICENSE.md` 이중 라이선스로 배포하는 것에 동의한 것으로 간주됩니다.

### 🇯🇵 日本語ガイド
- **安全なローカル実行**: ソースコードをフォークして自分でビルド（`npm run dev` やデバッグ APK）した場合、研究用テレメトリの外部送信は自動的に無効化され、完全にオフライン／ローカルのみで動作します。
- **歓迎する貢献**: iOS キーボード拡張機能（`UIInputViewController`、[`docs/IOS_DEVELOPMENT_PLAN_2026-11-23.md`](docs/IOS_DEVELOPMENT_PLAN_2026-11-23.md) 参照）の開発、日本語の仮名・漢字辞書や変換候補順位の改善、回帰テストの追加。
- **PR ルール**: `TelemetryUploader.kt`・`telemetryClient.ts`・`firestore.rules` 等のテレメトリ基盤ファイルへの変更は原則受け付けておりません。PR の提出をもって、貢献コードの AGPL-3.0 および商用ライセンス（デュアルライセンス）への提供に同意したものとみなされます。

### 🇨🇳 中文指南
- **本地离线安全机制**：自行克隆源码进行本地开发或自行编译（包括 `npm run dev` 或自签名 Android APK）时，远程科研统计上传会自动锁定关闭，软件完全在本地离线运行，不会污染线上科研数据库。
- **欢迎参与的方向**：优化汉语拼音同音字词库与高频词排序、**iOS 系统输入法扩展移植**（参见 [`docs/IOS_DEVELOPMENT_PLAN_2026-11-23.md`](docs/IOS_DEVELOPMENT_PLAN_2026-11-23.md)）、多语言本地化及自动机单元测试。
- **PR 规范**：请勿修改遥测上传与安全规则文件（`telemetryClient.ts`、`TelemetryUploader.kt`、`firestore.rules`）。提交 Pull Request 即表示您同意授权维护方在 GNU AGPL-3.0 及 `COMMERCIAL_LICENSE.md` 双重许可下分发您的贡献代码。

### 🇲🇳 Монгол хэлний гарын авлага
- **Дотоод аюулгүй горим**: Нээлттэй эхийн кодыг татаж өөрөө хөрвүүлсэн (`npm run dev` эсвэл өөр гарын үсэгтэй APK) тохиолдолд судалгааны телеметр илгээлт автоматаар хаагдаж, зөвхөн дотоод офлайн горимоор ажиллана.
- **Хувь нэмэр оруулах боломжит чиглэлүүд**: Монгол кирилл үсгийн толь бичиг ба давтамжийн эрэмбийг сайжруулах, эгшиг зохицлын дүрмийн нарийвчлал ба тест нэмэх, мөн **iOS системийн гар** ([`docs/IOS_DEVELOPMENT_PLAN_2026-11-23.md`](docs/IOS_DEVELOPMENT_PLAN_2026-11-23.md)) хөгжүүлэхэд хамтран ажиллахыг урьж байна.
- Pull Request илгээснээр та өөрийн кодыг GNU AGPL-3.0 болон `COMMERCIAL_LICENSE.md` хосолсон лицензийн дагуу түгээхийг зөвшөөрсөнд тооцогдоно.
