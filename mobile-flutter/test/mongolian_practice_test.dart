import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:key_comunicater_mobile/engine/cheonjiin_engine.dart';
import 'package:key_comunicater_mobile/i18n.dart';
import 'package:key_comunicater_mobile/main.dart';

void main() {
  for (final gap in [50, 800, 801, 1000]) {
    test('MN repeated group and newline at ${gap}ms', () {
      final start = DateTime.utc(2026);
      for (final enter in [false, true]) {
        final engine = CheonjiinEngine()..setMode(InputMode.mn);
        engine.handleKey('ㅅㅎ', nowOverride: start);
        if (enter) {
          engine.handleKey(
            '↵',
            nowOverride: start.add(const Duration(milliseconds: 20)),
          );
          expect(engine.matchesCommitted('с\n'), isTrue);
        }
        engine.handleKey(
          'ㅅㅎ',
          nowOverride: start.add(Duration(milliseconds: gap)),
        );
        expect(
          engine.fullDisplayText,
          enter ? 'с\nс' : (gap <= 800 ? 'ш' : 'сс'),
        );
      }
    });
  }

  test('MN explicit commit, shift and reset end the previous cycle', () {
    final t = DateTime.utc(2026);
    final engine = CheonjiinEngine(clock: () => t)..setMode(InputMode.mn);
    engine.handleKey('ㅅㅎ');
    expect(engine.matchesCommitted('с'), isFalse);
    engine.commitPending();
    expect(engine.matchesCommitted('с'), isTrue);
    expect(engine.committedKspc, 1);
    engine.handleKey('ㅅㅎ');
    engine.handleKey('TONE');
    engine.handleKey('ㅅㅎ');
    expect(engine.fullDisplayText, 'ссС');
    engine.reset();
    expect(engine.mongolianCycleRemaining, Duration.zero);
    expect(engine.committedKspc, isNull);
  });

  testWidgets(
    'MN practice badge and KSPC settle together without another tap',
    (tester) async {
      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = const Size(1000, 1600);
      addTearDown(tester.view.resetDevicePixelRatio);
      addTearDown(tester.view.resetPhysicalSize);
      final engine = CheonjiinEngine(clock: tester.binding.clock.now);
      final strings = APP_STRINGS[AppLang.en]!;
      await tester.pumpWidget(
        KeyComunicaterApp(initialEngine: engine, initialLang: AppLang.en),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Монгол (MN)'));
      await tester.pump();
      for (var i = 0; i < 2; i++) {
        await tester.tap(find.byIcon(Icons.skip_next));
        await tester.pump();
      }
      final keys = [
        '⇧ А/а',
        'ㆍ',
        'ㅡ',
        'ㅣ',
        'ㄴㄹ',
        'ㆍ',
        'ㅡ',
        'ㅣ',
        '␣ ${strings.nextConfirmBtn}',
        'ㆍ',
        'ㅡ',
        'ㅣ',
        'ㄷㅌ',
        'ㆍ',
        'ㅡ',
        'ㅣ',
        'ㄴㄹ',
        'ㄴㄹ',
        'ㄴㄹ',
      ];
      for (final key in keys) {
        await tester.pump(const Duration(milliseconds: 50));
        await tester.tap(find.widgetWithText(ElevatedButton, key));
        await tester.pump();
      }
      expect(engine.fullDisplayText, 'Өнөөдөр');
      final badge = find.text(strings.matchedBadge);
      final metrics = '${strings.keystrokesLabel}: 19 · ${strings.kspcLabel}: ';
      expect(badge, findsNothing);
      expect(find.text('$metrics—'), findsOneWidget);
      await tester.pump(const Duration(milliseconds: 800));
      expect(badge, findsNothing);
      expect(engine.matchesCommitted('Өнөөдөр'), isFalse);
      await tester.pump(const Duration(milliseconds: 1));
      expect(badge, findsOneWidget);
      expect(find.text('${metrics}2.71'), findsOneWidget);
      expect(engine.keystrokes, 19);
      await tester.tap(find.widgetWithText(ElevatedButton, 'ㄴㄹ'));
      await tester.pump();
      expect(engine.fullDisplayText, 'Өнөөдөрн');
      expect(badge, findsNothing);
    },
  );
}
