import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:key_comunicater_mobile/i18n.dart';
import 'package:key_comunicater_mobile/main.dart';

void main() {
  final summary = jsonDecode(
    File('../docs/paper/data/benchmark_summary.json').readAsStringSync(),
  );
  final rows = (summary['aggregates'] as List).where(
    (r) =>
        r['language'] == 'japanese' &&
        r['platform'] == 'mobile' &&
        r['genre'] == 'all',
  );
  final b2 = rows.singleWhere(
    (r) => r['condition'] == 'B2 초성축약' && r['keyboard'] == '천지인 12키',
  );
  final flick = rows.singleWhere(
    (r) => r['condition'] == 'B0 기본' && r['keyboard'] == '일본어 12키 플릭',
  );

  for (final lang in AppLang.values) {
    testWidgets(
      '${lang.name} Japanese B2 card matches the published aggregate rows',
      (tester) async {
        tester.view.devicePixelRatio = 1;
        tester.view.physicalSize = const Size(1200, 2000);
        addTearDown(tester.view.resetDevicePixelRatio);
        addTearDown(tester.view.resetPhysicalSize);
        final strings = APP_STRINGS[lang]!;
        await tester.pumpWidget(KeyComunicaterApp(initialLang: lang));
        await tester.pumpAndSettle();
        await tester.tap(find.text(strings.navBenchmark));
        await tester.pumpAndSettle();
        final card = find.ancestor(
          of: find.textContaining('B2').first,
          matching: find.byType(Card),
        );
        final lines = tester
            .widgetList<Text>(
              find.descendant(of: card, matching: find.byType(Text)),
            )
            .toList();
        final stat = lines[1].data!;
        final body = lines[2].data!.replaceAll(',', '');
        final b2Time = b2['avgFittsTimeMs'] as num;
        final flickTime = flick['avgFittsTimeMs'] as num;
        expect(stat, contains(b2['avgKspc'].toStringAsFixed(2)));
        for (final ms in [b2Time, flickTime, (b2Time - flickTime).abs()]) {
          expect(stat, contains((ms / 1000).toStringAsFixed(2)));
        }
        for (final row in [b2, flick]) {
          expect(body, contains(row['avgDistanceMm'].toStringAsFixed(1)));
        }
      },
    );
  }
}
