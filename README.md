# Key Comunicater (키보드커뮤니케이터)

**Dual-Licensed Open Source (`AGPL-3.0` + [`COMMERCIAL_LICENSE.md`](COMMERCIAL_LICENSE.md)) · Patent Pending (`KR 10-2026-0243604`)**

> **한글 천지인(12키)·두벌식 기반 다국어(일본어·중국어·몽골어) 입력 오토마타 및 정량 효율성 연구 플랫폼**  
> Live Web App & Downloads: **https://antigravity-soft-web.web.app** · Official Releases (`v0.2.1` / Android `0.1.3+4`): **[key-comunicater-releases](https://github.com/bti0497-gif/key-comunicater-releases/releases/tag/v0.2.1)** · Contribute: **[CONTRIBUTING.md](CONTRIBUTING.md)**

---

## 🌐 Multilingual Overview (한국어 · English · 日本語 · 中文 · Монгол)

- **🇰🇷 한국어**: 일본어 12키 플릭, 중국어 9키 병음, 몽골어 35키 키릴 등 낯선 외국어 배열을 새로 암기하지 않고도 익숙한 **한글 천지인(모바일 12키)** 및 **한글 2벌식(PC)** 자판만으로 일본어·중국어·몽골어를 입력할 수 있는 공통 음운 계층 오토마타·Android 시스템 IME·Windows IME·KLM/Fitts 정량 벤치마크 플랫폼입니다.
- **🇺🇸 English**: A unified phonological-layer input engine, Android System IME, Windows Dubeolsik IME, and deterministic KLM/Fitts' Law research benchmark suite enabling Hangul Cheonjiin (12-key mobile) and 2-Set Dubeolsik (PC) typing for **Japanese, Chinese, and Mongolian** without memorizing foreign layouts.
- **🇯🇵 日本語**: 日本語 12キーフリック配列を新しく覚えなくても、慣れ親しんだハングル天地人（12キー）／2ボル式配列で日本語（清音・濁音分離、早期母音確定、`ん`/`っ` パッチム規則、助詞「は」、`B2` 初声省略）を入力できる統合音韻入力エンジン・Android IME・研究プラットフォームです。
- **🇨🇳 中文**: 无需记忆复杂的拼音键盘或声调位置，使用直观的韩文天地人（12键）或韩文2套（PC）键盘即可实现零延迟汉语拼音拼接、`T1` 循环声调键、无声调音节隔离与高频汉字词候选输入。
- **🇲🇳 Монгол**: Эгшиг зохицлын 3 элемент (ㆍ, ㅡ, ㅣ) дээр суурилан монгол кирилл 35 үсгийг 12 товчлуурт давхцалгүй багтаасан, мөн PC 2-Set дээр сааталгүй хөрвүүлдэг нээлттэй олон хэлний гарын систем юм.

---

## 🧩 Repository Architecture

| Directory | Component | Platform / Stack |
|---|---|---|
| `src/` | Shared Phonological Automata (`ja`/`zh`/`mn`/`ko`), KLM/Fitts Engine & Research Simulator | TypeScript · React 19 · Vite |
| `mobile-flutter/` | Flutter Research Lab + Android System IME (`InputMethodService` + `TelemetryUploader.kt`) | Flutter · Dart · Kotlin |
| `desktop/` | Windows WebView2 Host & MSI Packager (`KeyComunicater.Host`) | C# (.NET 9) · WinForms · WiX v3.14 |
| `ime-win/` | Standalone Windows System-Wide 2-Set Multilingual IME (`Hangeul2SetIME`) | C# (.NET 9) · Win32 `WH_KEYBOARD_LL` |
| `website/` | 5-Language Public Portal (`antigravity-soft-web.web.app`) + Privacy-Preserving Telemetry Board | React 19 · Firebase Hosting · Firestore |
| `docs/paper/` | Academic Paper (`PAPER_KR.pdf` / `.md` / `.tex`) & 27-Script Deterministic Benchmark Data | SVG · CSV · JSON · LaTeX |
| `docs/IOS_DEVELOPMENT_PLAN_2026-11-23.md` | **Open Call for Contributors**: iOS System Keyboard Extension (`UIInputViewController`) Roadmap | Swift / Flutter iOS |

---

## 🚀 Local Build & Automatic Offline Telemetry Lock

Open-source clones, forks, `npm run dev`, self-built web bundles, and self-signed debug/release Android APKs **automatically disable remote Firebase telemetry uploads** and run **100% locally/offline**:

- **Web / Desktop**: `vite.config.ts` sets `__KC_OFFICIAL_RELEASE__ = false` unless built by the official release environment, and `src/research/telemetryClient.ts` restricts network uploads strictly to verified official origins.
- **Android**: `TelemetryUploader.kt` verifies both `packageName` (`com.antigravity.key_comunicater_mobile`) and the pinned official release signing certificate SHA-256 (`1f90a055ee95ebfe7000cf35d37339000890a540981e227917d0ecf0bebe4621`). All third-party/debug builds stay offline with `0` network calls.

### Web Simulator Quick Start
```powershell
npm install
npm run dev        # Runs locally at http://localhost:3000 (telemetry auto-disabled)
npm run lint
```

### Android App + IME Quick Build
```powershell
cd mobile-flutter
flutter pub get
flutter test
flutter build apk --release
```

### Verification Tests
Note: Running `npm test` regenerates fixture files in `.baselines/` if run in-place; copy the repo to a temporary directory before running `npm test` if you want a clean working tree.

---

## 🤝 Contributing & Open Tasks (iOS · Lexicons · Automata)
We especially invite native speakers and **iOS developers** to collaborate! See **[CONTRIBUTING.md](CONTRIBUTING.md)** (KO / EN / JA / ZH / MN) and **[docs/IOS_DEVELOPMENT_PLAN_2026-11-23.md](docs/IOS_DEVELOPMENT_PLAN_2026-11-23.md)**.

---

## ⚖️ License & Patent Notice
- **Open Source License**: [GNU Affero General Public License v3.0 (AGPL-3.0)](LICENSE)
- **Commercial / Proprietary / OEM Licensing**: See [`COMMERCIAL_LICENSE.md`](COMMERCIAL_LICENSE.md)
- **Patent Notice**: Core phonological-layer multilingual input methods and systems are **Patent Pending** (Republic of Korea Patent Application No. **`10-2026-0243604`**, Filed 2026-11-27).

---

## 📚 Key Documentation
- [Academic Paper (`PAPER_KR.md`)](docs/paper/PAPER_KR.md)
- [Research Master Specification](docs/RESEARCH_MASTER_SPEC.md)
- [iOS System Keyboard Plan](docs/IOS_DEVELOPMENT_PLAN_2026-11-23.md)
- [Japanese Input Audit & Phonetic Rules](docs/JAPANESE_INPUT_AUDIT.md)
- [Development Guide](docs/DEVELOPMENT_GUIDE.md)
