import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:key_comunicater_mobile/engine/cheonjiin_engine.dart';
import 'package:key_comunicater_mobile/i18n.dart';
import 'package:key_comunicater_mobile/main.dart';

CheonjiinEngine _loadTestEngine() {
  final engine = CheonjiinEngine();
  engine.loadFromJsonStrings(
    jaJson: File('assets/data/ja-dict.json').readAsStringSync(),
    zhPinyinJson: File('assets/data/zh-pinyin.json').readAsStringSync(),
    zhDictJson: File('assets/data/zh-dict.json').readAsStringSync(),
    mnMapJson: File('assets/data/mn-map.json').readAsStringSync(),
  );
  return engine;
}

void main() {
  testWidgets('MN vowel candidate replaces only the active word', (tester) async {
    final engine = _loadTestEngine();
    await tester.pumpWidget(KeyComunicaterApp(initialEngine: engine));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Монгол (MN)'));
    await tester.pumpAndSettle();
    for (final expected in ['агаар', 'агаар агаар']) {
      await tester.tap(find.widgetWithText(ElevatedButton, 'ㆍ'));
      await tester.pumpAndSettle();
      final beforeTap = engine.keystrokes;
      await tester.tap(find.widgetWithText(ActionChip, 'агаар'));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      expect(engine.keystrokes, beforeTap + 1);
      expect(engine.committedText, expected);
      expect(engine.mnPendingVowel, isEmpty);
      await tester.tap(find.byWidgetPredicate((w) =>
          w is ElevatedButton && w.child is Text &&
          ((w.child as Text).data ?? '').startsWith('␣')));
      await tester.pumpAndSettle();
    }
  });

  test('candidate taps count once and only committed, exact text matches', () {
    final e = _loadTestEngine()..setMode(InputMode.ja);
    e.handleKey('ㄴㄹ');
    e.handleKey('ㅣ');
    expect(e.fullDisplayText, 'に');
    expect(e.matchesCommitted('に'), isFalse);
    expect(e.committedKspc, isNull);
    e.selectCandidate('unavailable');
    expect(e.keystrokes, 2);
    e.selectCandidate('に');
    expect(e.keystrokes, 3);
    expect(e.committedKspc, 3.0);
    expect(e.matchesCommitted('に'), isTrue);
    e.handleKey('␣');
    expect(e.matchesCommitted('に'), isFalse);
    expect(e.matchesCommitted('に '), isTrue);
    expect(e.committedKspc, 2.0);
    e.reset();
    for (final key in ['ㄴㄹ', 'ㅣ', '↵']) { e.handleKey(key); }
    expect(e.keystrokes, 3);
    expect(e.hasActiveBuffer, isFalse);
  });

  test('T1 ignores empty input, cycles four tones and clears at deletion', () {
    final e = _loadTestEngine()..setMode(InputMode.zh);
    e.handleKey('TONE');
    expect(e.activeTone, 0);
    e.handleKey('ㅅㅎ');
    e.handleKey('ㅣ');
    for (final tone in [1, 2, 3, 4, 1]) {
      e.handleKey('TONE');
      expect(e.activeTone, tone);
    }
    e.handleKey('TONE_CLEAR');
    expect(e.activeTone, 0);
    e.handleKey('TONE');
    e.handleKey('⌫');
    e.handleKey('⌫');
    expect(e.activeTone, 0);
    e.handleKey('ㅅㅎ');
    e.handleKey('ㅣ');
    e.handleKey('TONE');
    e.handleKey('␣');
    e.handleKey('TONE');
    expect(e.activeTone, 0);
  });

  test('ZH pending consonant survives confirmation and remains editable', () {
    final engine = _loadTestEngine();
    for (final boundary in ['↵', '.,?!', 'language', 'next', 'backspace']) {
      engine.reset();
      engine.setMode(InputMode.zh);
      for (final key in ['ㅅㅎ', 'ㅣ', '␣', 'ㄱㅋ']) {
        engine.handleKey(key);
      }
      expect(engine.fullDisplayText, '시ㄱ');
      expect(engine.computeCandidates(), isEmpty);
      engine.selectCandidate('是'); // A chip from the previous composition.
      expect(engine.currentSyllable(), 'ㄱ');
      if (boundary == 'backspace') {
        engine.handleKey('⌫');
        expect(engine.computeCandidates().first, '是');
        engine.handleKey('↵');
        expect(engine.committedText, '是');
      } else {
        if (boundary == 'language') {
          engine.setMode(InputMode.mn);
        } else if (boundary == 'next') {
          engine.handleKey('␣');
          engine.handleKey('↵');
        } else {
          engine.handleKey(boundary);
        }
        expect(engine.committedText, boundary == '.,?!' ? '시ㄱ。' : '시ㄱ');
        expect(engine.hasActiveBuffer, isFalse);
      }
    }
  });

  test('JA Cheonjiin inputs コンニチワ and surfaces こんにちは candidate', () {
    final engine = _loadTestEngine();
    engine.setMode(InputMode.ja);
    final t0 = DateTime(2026, 11, 20, 12, 0, 0);
    // ㅋ(2x ㄱㅋ) + ㆍ + ㅡ + ㄴ(ㄴㄹ) -> 콘
    engine.handleKey('ㄱㅋ', nowOverride: t0);
    engine.handleKey('ㄱㅋ', nowOverride: t0.add(const Duration(milliseconds: 100)));
    engine.handleKey('ㆍ', nowOverride: t0.add(const Duration(milliseconds: 200)));
    engine.handleKey('ㅡ', nowOverride: t0.add(const Duration(milliseconds: 300)));
    engine.handleKey('ㄴㄹ', nowOverride: t0.add(const Duration(milliseconds: 400)));
    engine.handleKey('␣', nowOverride: t0.add(const Duration(milliseconds: 500))); // lock 콘
    // ㄴ + ㅣ -> 니
    engine.handleKey('ㄴㄹ', nowOverride: t0.add(const Duration(milliseconds: 600)));
    engine.handleKey('ㅣ', nowOverride: t0.add(const Duration(milliseconds: 700)));
    // ㅊ(2x ㅈㅊ) + ㅣ -> 치
    engine.handleKey('ㅈㅊ', nowOverride: t0.add(const Duration(milliseconds: 800)));
    engine.handleKey('ㅈㅊ', nowOverride: t0.add(const Duration(milliseconds: 900)));
    engine.handleKey('ㅣ', nowOverride: t0.add(const Duration(milliseconds: 1000)));
    // ㅇ + ㅗㆍㅣ(ㅘ) -> 와
    engine.handleKey('ㅇㅁ', nowOverride: t0.add(const Duration(milliseconds: 1100)));
    engine.handleKey('ㆍ', nowOverride: t0.add(const Duration(milliseconds: 1200)));
    engine.handleKey('ㅡ', nowOverride: t0.add(const Duration(milliseconds: 1300)));
    engine.handleKey('ㆍ', nowOverride: t0.add(const Duration(milliseconds: 1400)));
    engine.handleKey('ㅣ', nowOverride: t0.add(const Duration(milliseconds: 1500)));

    expect(engine.fullDisplayText, 'こんにちわ');
    expect(engine.computeCandidates(), contains('こんにちは'));
  });

  test('ZH untoned syllable isolation keeps 时间 reachable', () {
    final engine = _loadTestEngine();
    engine.setMode(InputMode.zh);
    final t0 = DateTime(2026, 11, 20, 12, 0, 0);
    // 시 (untoned) + lock
    engine.handleKey('ㅅㅎ', nowOverride: t0);
    engine.handleKey('ㅣ', nowOverride: t0.add(const Duration(milliseconds: 100)));
    engine.handleKey('␣', nowOverride: t0.add(const Duration(milliseconds: 200)));
    // 젠 (ㅈ + ㆍ + ㅣ + ㅣ + ㄴ -> 제 + ㄴ = 젠) + Tone 1
    engine.handleKey('ㅈㅊ', nowOverride: t0.add(const Duration(milliseconds: 300)));
    engine.handleKey('ㆍ', nowOverride: t0.add(const Duration(milliseconds: 400)));
    engine.handleKey('ㅣ', nowOverride: t0.add(const Duration(milliseconds: 500)));
    engine.handleKey('ㅣ', nowOverride: t0.add(const Duration(milliseconds: 600)));
    engine.handleKey('ㄴㄹ', nowOverride: t0.add(const Duration(milliseconds: 700)));
    engine.handleKey('TONE', nowOverride: t0.add(const Duration(milliseconds: 800))); // activeTone = 1

    final cands = engine.computeCandidates();
    expect(cands, contains('时间'));
  });

  test('MN 12-key vowel harmony builds Cyrillic 사인 and recommends Сайн', () {
    final engine = _loadTestEngine();
    engine.setMode(InputMode.mn);
    final t0 = DateTime(2026, 11, 20, 12, 0, 0);
    engine.handleKey('ㅅㅎ', nowOverride: t0);
    engine.handleKey('ㆍ', nowOverride: t0.add(const Duration(milliseconds: 100))); // а
    engine.handleKey('␣', nowOverride: t0.add(const Duration(milliseconds: 200))); // commit а
    engine.handleKey('ㅡ', nowOverride: t0.add(const Duration(milliseconds: 300))); // ы
    engine.handleKey('ㅣ', nowOverride: t0.add(const Duration(milliseconds: 400))); // й
    engine.handleKey('ㄴㄹ', nowOverride: t0.add(const Duration(milliseconds: 500))); // н

    expect(engine.fullDisplayText, 'сайн');
    expect(engine.computeCandidates(), contains('Сайн'));
  });

  testWidgets('feedback button hands Android target and UI language to the browser', (tester) async {
    const channel = MethodChannel('com.antigravity.keycomunicater/ime');
    final messenger = tester.binding.defaultBinaryMessenger;
    Uri? opened;
    messenger.setMockMethodCallHandler(channel, (call) async {
      if (call.method == 'openUrl') opened = Uri.parse(call.arguments['url'] as String);
      return null;
    });
    addTearDown(() => messenger.setMockMethodCallHandler(channel, null));
    await tester.pumpWidget(KeyComunicaterApp(initialEngine: _loadTestEngine(), initialLang: AppLang.ko));
    await tester.pumpAndSettle();
    await tester.tap(find.text('피드백'));
    await tester.pumpAndSettle();
    await tester.tap(find.text(APP_STRINGS[AppLang.ko]!.fbBtnOpenBoard));
    await tester.pumpAndSettle();
    expect(opened?.queryParameters, {'lang': 'ko', 'target': 'android-apk'});
    expect(opened?.fragment, 'feedback');
  });

  testWidgets('KeyComunicaterApp renders 5-language chips and 4 bottom tabs', (WidgetTester tester) async {
    final engine = _loadTestEngine();
    await tester.pumpWidget(KeyComunicaterApp(initialEngine: engine, initialLang: AppLang.ko));
    await tester.pumpAndSettle();

    expect(find.text('한국어'), findsOneWidget);
    expect(find.text('English'), findsOneWidget);
    expect(find.text('日本語'), findsOneWidget);
    expect(find.text('中文'), findsOneWidget);
    expect(find.text('Монгол'), findsOneWidget);

    expect(find.text('체험실'), findsOneWidget);
    expect(find.text('시스템 키보드'), findsOneWidget);
    expect(find.text('논문 수치'), findsOneWidget);
    expect(find.text('피드백'), findsOneWidget);

    await tester.tap(find.text('日本語'));
    await tester.pumpAndSettle();
    expect(find.text('入力実験室'), findsOneWidget);
  });

  test('Bug 1 & 4 (MN): Shift capitalizes Сайн and Өнөөдөр and ␣ commits pending vowel', () {
    final engine = _loadTestEngine();
    engine.setMode(InputMode.mn);
    final t0 = DateTime(2026, 11, 21, 9, 0, 0);

    // Сайн (Shift + ㅅ -> С, then lowercase а, ␣ commit, й, н)
    engine.handleKey('TONE', nowOverride: t0);
    expect(engine.mnUpperNext, isTrue);
    engine.handleKey('ㅅㅎ', nowOverride: t0.add(const Duration(milliseconds: 50)));
    expect(engine.mnUpperNext, isFalse);
    engine.handleKey('ㆍ', nowOverride: t0.add(const Duration(milliseconds: 100)));
    engine.handleKey('␣', nowOverride: t0.add(const Duration(milliseconds: 150)));
    expect(engine.committedText, 'Са');
    engine.handleKey('ㅡ', nowOverride: t0.add(const Duration(milliseconds: 200)));
    engine.handleKey('ㅣ', nowOverride: t0.add(const Duration(milliseconds: 250)));
    engine.handleKey('ㄴㄹ', nowOverride: t0.add(const Duration(milliseconds: 300)));
    expect(engine.fullDisplayText, 'Сайн');
    expect(engine.computeCandidates(), contains('Сайн'));

    // Shift preserves uppercase across vowel combinations (Shift + ㆍ + ㅡ + ㅣ -> Ө)
    engine.reset();
    engine.setMode(InputMode.mn);
    engine.handleKey('TONE', nowOverride: t0);
    engine.handleKey('ㆍ', nowOverride: t0.add(const Duration(milliseconds: 50)));
    engine.handleKey('ㅡ', nowOverride: t0.add(const Duration(milliseconds: 100)));
    engine.handleKey('ㅣ', nowOverride: t0.add(const Duration(milliseconds: 150)));
    expect(engine.mnPendingVowel, 'Ө');
    engine.handleKey('␣', nowOverride: t0.add(const Duration(milliseconds: 200)));
    expect(engine.committedText, 'Ө');

    // Shift preserves uppercase across consonant cycling (Shift + ㅅㅎ x2 -> Ш)
    engine.reset();
    engine.setMode(InputMode.mn);
    engine.handleKey('TONE', nowOverride: t0);
    engine.handleKey('ㅅㅎ', nowOverride: t0.add(const Duration(milliseconds: 50)));
    engine.handleKey('ㅅㅎ', nowOverride: t0.add(const Duration(milliseconds: 200)));
    expect(engine.committedText, 'Ш');
  });

  test('Bug 2 & 2-syllable ZH DFS: multi-pinyin xi and 니하오 -> 你好', () {
    final engine = _loadTestEngine();
    engine.setMode(InputMode.zh);
    final t0 = DateTime(2026, 11, 21, 9, 0, 0);

    // 시 -> contains 西 (xi), and with Tone 1 西 leads
    engine.handleKey('ㅅㅎ', nowOverride: t0);
    engine.handleKey('ㅣ', nowOverride: t0.add(const Duration(milliseconds: 50)));
    expect(engine.computeCandidates(), contains('西'));
    engine.handleKey('TONE', nowOverride: t0.add(const Duration(milliseconds: 100)));
    expect(engine.computeCandidates().first, '西');

    // 시 + 환 -> 喜欢 (xi + huan)
    engine.reset();
    engine.setMode(InputMode.zh);
    engine.handleKey('ㅅㅎ', nowOverride: t0);
    engine.handleKey('ㅣ', nowOverride: t0.add(const Duration(milliseconds: 50)));
    engine.handleKey('␣', nowOverride: t0.add(const Duration(milliseconds: 100)));
    engine.handleKey('ㅅㅎ', nowOverride: t0.add(const Duration(milliseconds: 150)));
    engine.handleKey('ㅅㅎ', nowOverride: t0.add(const Duration(milliseconds: 250))); // ㅎ
    engine.handleKey('ㆍ', nowOverride: t0.add(const Duration(milliseconds: 300)));
    engine.handleKey('ㅡ', nowOverride: t0.add(const Duration(milliseconds: 350)));
    engine.handleKey('ㅣ', nowOverride: t0.add(const Duration(milliseconds: 400)));
    engine.handleKey('ㆍ', nowOverride: t0.add(const Duration(milliseconds: 450))); // ㅘ
    engine.handleKey('ㄴㄹ', nowOverride: t0.add(const Duration(milliseconds: 500))); // 환
    expect(engine.computeCandidates(), contains('喜欢'));

    // 니 + 하 + 오 -> 你好 via 2-syllable DFS ("하오" -> ["hao"])
    engine.reset();
    engine.setMode(InputMode.zh);
    engine.handleKey('ㄴㄹ', nowOverride: t0);
    engine.handleKey('ㅣ', nowOverride: t0.add(const Duration(milliseconds: 50)));
    engine.handleKey('␣', nowOverride: t0.add(const Duration(milliseconds: 100))); // 니
    engine.handleKey('ㅅㅎ', nowOverride: t0.add(const Duration(milliseconds: 150)));
    engine.handleKey('ㅅㅎ', nowOverride: t0.add(const Duration(milliseconds: 250))); // ㅎ
    engine.handleKey('ㅣ', nowOverride: t0.add(const Duration(milliseconds: 300)));
    engine.handleKey('ㆍ', nowOverride: t0.add(const Duration(milliseconds: 350))); // ㅏ -> 하
    engine.handleKey('␣', nowOverride: t0.add(const Duration(milliseconds: 400)));
    engine.handleKey('ㅇㅁ', nowOverride: t0.add(const Duration(milliseconds: 450))); // ㅇ
    engine.handleKey('ㆍ', nowOverride: t0.add(const Duration(milliseconds: 500)));
    engine.handleKey('ㅡ', nowOverride: t0.add(const Duration(milliseconds: 550))); // ㅗ -> 오
    expect(engine.computeCandidates(), contains('你好'));
  });

  test('Bug 3 (JA): ㅐ->e, ㅚ+ㆍ->ㅘ, を, yoon rows, codas ㄷ/ㄹ, and わたしは', () {
    final engine = _loadTestEngine();
    engine.setMode(InputMode.ja);

    expect(engine.hangulToHiragana('캐새애'), 'けせえ');
    expect(engine.hangulToHiragana('워'), 'を');
    expect(engine.hangulToHiragana('쟈쥬죠햐휴효뱌뷰뵤퍄퓨표먀뮤묘'), 'じゃじゅじょひゃひゅひょびゃびゅびょぴゃぴゅぴょみゃみゅみょ');
    expect(engine.hangulToHiragana('칟테마루'), 'ちってまる');
    expect(engine.hangulToHiragana('킷테'), 'きって');
    expect(engine.hangulToHiragana('킷떼'), 'きって');
    expect(engine.applyTopicParticleOrthography('わたしわ'), 'わたしは');

    // Standard Samsung Cheonjiin ㅚ + ㆍ -> ㅘ (ㅇ + ㆍ + ㅡ + ㅣ + ㆍ -> 와 -> わ)
    final t0 = DateTime(2026, 11, 21, 9, 0, 0);
    engine.handleKey('ㅇㅁ', nowOverride: t0);
    engine.handleKey('ㆍ', nowOverride: t0.add(const Duration(milliseconds: 50)));
    engine.handleKey('ㅡ', nowOverride: t0.add(const Duration(milliseconds: 100))); // ㅗ
    engine.handleKey('ㅣ', nowOverride: t0.add(const Duration(milliseconds: 150))); // ㅚ
    engine.handleKey('ㆍ', nowOverride: t0.add(const Duration(milliseconds: 200))); // ㅘ -> 와 -> わ
    expect(engine.fullDisplayText, 'わ');

    // Topic particle orthography candidate normalization: わたしわ -> わたしは
    engine.reset();
    engine.setMode(InputMode.ja);
    engine.readingBuffer = '와타시와';
    expect(engine.computeCandidates().first, 'わたしは');
  });

  test('Bug 4 (KO): compound jongseong, 2nd-tap re-merge (삶), spillover (달기), and 1-step backspace', () {
    final engine = _loadTestEngine();
    engine.setMode(InputMode.ko);
    final t0 = DateTime(2026, 11, 21, 9, 0, 0);

    // ㄷ + ㅏ + ㄹ(2x ㄴㄹ) + ㄱ -> 닭
    engine.handleKey('ㄷㅌ', nowOverride: t0);
    engine.handleKey('ㅣ', nowOverride: t0.add(const Duration(milliseconds: 50)));
    engine.handleKey('ㆍ', nowOverride: t0.add(const Duration(milliseconds: 100)));
    engine.handleKey('ㄴㄹ', nowOverride: t0.add(const Duration(milliseconds: 150)));
    engine.handleKey('ㄴㄹ', nowOverride: t0.add(const Duration(milliseconds: 300))); // 달
    engine.handleKey('ㄱㅋ', nowOverride: t0.add(const Duration(milliseconds: 450))); // 닭
    expect(engine.fullDisplayText, '닭');

    // 1-step backspace: 닭 -> 달 -> 다
    engine.handleKey('⌫', nowOverride: t0.add(const Duration(milliseconds: 500)));
    expect(engine.fullDisplayText, '달');
    engine.handleKey('⌫', nowOverride: t0.add(const Duration(milliseconds: 550)));
    expect(engine.fullDisplayText, '다');

    // Spillover: 닭 + ㅣ -> 달기
    engine.handleKey('ㄴㄹ', nowOverride: t0.add(const Duration(milliseconds: 600)));
    engine.handleKey('ㄴㄹ', nowOverride: t0.add(const Duration(milliseconds: 700)));
    engine.handleKey('ㄱㅋ', nowOverride: t0.add(const Duration(milliseconds: 800))); // 닭
    engine.handleKey('ㅣ', nowOverride: t0.add(const Duration(milliseconds: 900)));
    expect(engine.fullDisplayText, '달기');

    // 2nd-tap compound jongseong re-merge: 살 + ㅇㅁ x2 -> 삶
    engine.reset();
    engine.setMode(InputMode.ko);
    engine.handleKey('ㅅㅎ', nowOverride: t0);
    engine.handleKey('ㅣ', nowOverride: t0.add(const Duration(milliseconds: 50)));
    engine.handleKey('ㆍ', nowOverride: t0.add(const Duration(milliseconds: 100))); // 사
    engine.handleKey('ㄴㄹ', nowOverride: t0.add(const Duration(milliseconds: 150)));
    engine.handleKey('ㄴㄹ', nowOverride: t0.add(const Duration(milliseconds: 300))); // 살
    engine.handleKey('ㅇㅁ', nowOverride: t0.add(const Duration(milliseconds: 450))); // 살ㅇ (mergeable)
    engine.handleKey('ㅇㅁ', nowOverride: t0.add(const Duration(milliseconds: 600))); // 삶!
    expect(engine.fullDisplayText, '삶');

    // 없다: ㅇ+ㆍ+ㅣ+ㅣ(어) + ㅂ + ㅅ -> 없, then ㄷ + ㅏ -> 없다
    engine.reset();
    engine.setMode(InputMode.ko);
    engine.handleKey('ㅇㅁ', nowOverride: t0);
    engine.handleKey('ㆍ', nowOverride: t0.add(const Duration(milliseconds: 50)));
    engine.handleKey('ㅣ', nowOverride: t0.add(const Duration(milliseconds: 100))); // 어
    engine.handleKey('ㅂㅍ', nowOverride: t0.add(const Duration(milliseconds: 150))); // 업
    engine.handleKey('ㅅㅎ', nowOverride: t0.add(const Duration(milliseconds: 200))); // 없
    engine.handleKey('ㄷㅌ', nowOverride: t0.add(const Duration(milliseconds: 250))); // 없ㄷ
    engine.handleKey('ㅣ', nowOverride: t0.add(const Duration(milliseconds: 300)));
    engine.handleKey('ㆍ', nowOverride: t0.add(const Duration(milliseconds: 350))); // 없다
    expect(engine.fullDisplayText, '없다');
  });

  test('Engine tracks backspace, candidate, toneCycle, and activeDurationMs cleanly', () {
    final engine = _loadTestEngine()..setMode(InputMode.zh);
    final t0 = DateTime(2026, 11, 22, 12, 0, 0);
    engine.handleKey('ㅅㅎ', nowOverride: t0);
    engine.handleKey('ㅣ', nowOverride: t0.add(const Duration(milliseconds: 250)));
    engine.handleKey('TONE', nowOverride: t0.add(const Duration(milliseconds: 500))); // +250
    engine.handleKey('⌫', nowOverride: t0.add(const Duration(milliseconds: 8000))); // >5s gap excluded
    engine.handleKey('ㆍ', nowOverride: t0.add(const Duration(milliseconds: 8400))); // +400
    expect(engine.keystrokes, 5);
    expect(engine.toneCycleCount, 1);
    expect(engine.backspaceCount, 1);
    expect(engine.activeDurationMs, 900);
    engine.reset();
    expect(engine.keystrokes, 0);
    expect(engine.toneCycleCount, 0);
    expect(engine.backspaceCount, 0);
    expect(engine.candidateSelectCount, 0);
    expect(engine.activeDurationMs, 0);
  });

  testWidgets('First launch shows telemetry Opt-In dialog and records zero-text stats on match', (tester) async {
    const channel = MethodChannel('com.antigravity.keycomunicater/ime');
    final messenger = tester.binding.defaultBinaryMessenger;
    bool optIn = false;
    bool promptShown = false;
    Map<String, dynamic>? recorded;

    messenger.setMockMethodCallHandler(channel, (call) async {
      switch (call.method) {
        case 'getTelemetryStatus':
          return {'optIn': optIn, 'promptShown': promptShown, 'pendingCount': 0, 'sentCount': 0, 'lastJson': ''};
        case 'setTelemetryOptIn':
          optIn = (call.arguments as Map)['enabled'] == true;
          promptShown = true;
          return {'optIn': optIn, 'promptShown': promptShown, 'pendingCount': 0, 'sentCount': 0, 'lastJson': ''};
        case 'recordPracticeSession':
          recorded = Map<String, dynamic>.from(call.arguments as Map);
          return {'optIn': optIn, 'promptShown': promptShown, 'pendingCount': 0, 'sentCount': 1, 'lastJson': '{}'};
        default:
          return null;
      }
    });
    addTearDown(() => messenger.setMockMethodCallHandler(channel, null));

    await tester.pumpWidget(KeyComunicaterApp(initialEngine: _loadTestEngine(), initialLang: AppLang.ko));
    await tester.pumpAndSettle();

    expect(find.text(APP_STRINGS[AppLang.ko]!.telDialogTitle), findsOneWidget);
    await tester.tap(find.text(APP_STRINGS[AppLang.ko]!.telAcceptBtn));
    await tester.pumpAndSettle();
    expect(optIn, isTrue);

    // Switch to Japanese practice prompt こんにちは and type it cleanly -> triggers auto-record
    final eng = _loadTestEngine()..setMode(InputMode.ja);
    await tester.pumpWidget(KeyComunicaterApp(initialEngine: eng, initialLang: AppLang.ko));
    await tester.pumpAndSettle();

    // Tap コンニチワ -> candidate こんにちは
    for (final k in ['ㄱㅋ', 'ㄱㅋ', 'ㆍ', 'ㅡ', 'ㄴㄹ', '␣ 다음', 'ㄴㄹ', 'ㅣ', 'ㅈㅊ', 'ㅈㅊ', 'ㅣ', 'ㅇㅁ', 'ㆍ', 'ㅡ', 'ㆍ', 'ㅣ']) {
      await tester.tap(find.widgetWithText(ElevatedButton, k));
      await tester.pump();
    }
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(ActionChip, 'こんにちは'));
    await tester.pumpAndSettle();

    expect(recorded, isNotNull);
    expect(recorded!['language'], 'ja');
    expect(recorded!['scriptId'], 'practice_ja_0');
    expect(recorded!['outputChars'], 5);
    expect(recorded!.containsKey('text'), isFalse);
    expect(recorded!.containsKey('output'), isFalse);
  });
}
