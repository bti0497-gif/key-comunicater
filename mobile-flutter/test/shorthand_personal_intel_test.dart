import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:key_comunicater_mobile/engine/cheonjiin_engine.dart';

void main() {
  late String jaJson;
  late String zhPinyinJson;
  late String zhDictJson;
  late String mnMapJson;
  late String koShorthandJson;

  setUpAll(() {
    jaJson = File('assets/data/ja-dict.json').readAsStringSync();
    zhPinyinJson = File('assets/data/zh-pinyin.json').readAsStringSync();
    zhDictJson = File('assets/data/zh-dict.json').readAsStringSync();
    mnMapJson = File('assets/data/mn-map.json').readAsStringSync();
    koShorthandJson = File('assets/data/ko-shorthand-dict.json').readAsStringSync();
  });

  CheonjiinEngine makeEngine() {
    var tick = 0;
    final eng = CheonjiinEngine(
      clock: () => DateTime(2026, 11, 28, 12, 0, 0).add(Duration(seconds: tick++ * 2)),
    );
    eng.loadFromJsonStrings(
      jaJson: jaJson,
      zhPinyinJson: zhPinyinJson,
      zhDictJson: zhDictJson,
      mnMapJson: mnMapJson,
      koShorthandJson: koShorthandJson,
    );
    return eng;
  }

  void tapKeys(CheonjiinEngine eng, List<String> keys) {
    for (final k in keys) {
      eng.handleKey(k);
    }
  }

  test('JA: typing 고마워 surfaces ありがとうございます / ありがとう seamlessly without tags', () {
    final eng = makeEngine();
    eng.setMode(InputMode.ja);
    var ms = 0;
    void tap(String k, [int deltaMs = 150]) {
      ms += deltaMs;
      eng.handleKey(k, nowOverride: DateTime(2026, 11, 28, 12, 0, 0, ms));
    }
    // 고 = ㄱ + ㆍ + ㅡ, 마 = ㅇㅁx2 + ㅣ + ㆍ, 워 = ㅇㅁ + ㅡ + ㆍ + ㆍ + ㅣ
    tap('ㄱㅋ', 1000); tap('ㆍ'); tap('ㅡ');
    tap('ㅇㅁ', 1000); tap('ㅇㅁ', 150); tap('ㅣ'); tap('ㆍ');
    tap('ㅇㅁ', 1000); tap('ㅡ'); tap('ㆍ'); tap('ㆍ'); tap('ㅣ');
    final cands = eng.computeCandidates();
    expect(cands, isNotEmpty);
    expect(cands.first, equals('ありがとうございます'));
    expect(cands, contains('ありがとう'));
    expect(cands.any((c) => c.contains('[한]')), isFalse);
  });

  test('ZH: typing 언니 surfaces 姐姐 seamlessly without breaking Pinyin', () {
    final eng = makeEngine();
    eng.setMode(InputMode.zh);
    // 언 = ㅇ + ㆍ + ㅣ + ㄴ, 니 = ㄴ + ㅣ
    tapKeys(eng, [
      'ㅇㅁ', 'ㆍ', 'ㅣ', 'ㄴㄹ',
      'ㄴㄹ', 'ㅣ',
    ]);
    final cands = eng.computeCandidates();
    expect(cands, isNotEmpty);
    expect(cands.first, equals('姐姐'));
  });

  test('MN: shadow Hangul buffer lets 고마워 replace active Cyrillic prefix with Баярлалаа', () {
    final eng = makeEngine();
    eng.setMode(InputMode.mn);
    eng.handleKey('ㄱㅋ');
    eng.handleKey('␣');
    final eng2 = makeEngine();
    eng2.setMode(InputMode.mn);
    // Type 고마워 via Cheonjiin keys in MN mode:
    // ㄱ(г), ㆍ(а)->ㅡ(о), ㅁ(ㅇㅁ x2 -> ь? No, shadow uses Korean groups: ㅇㅁx2 = ㅁ),
    // wait shadow uses Cheonjiin Hangul groups cleanly! ㄱㅋ + ㆍ + ㅡ = 고
    // ㅇㅁ(1)=ㅇ, ㅇㅁ(2)=ㅁ within 800ms -> clock increments by 2s, wait:
    // Use handleKey with same timestamp within 800ms for consonant cycling!
    var ms = 0;
    void tapQuick(String k, [int deltaMs = 150]) {
      ms += deltaMs;
      eng2.handleKey(k, nowOverride: DateTime(2026, 11, 28, 12, 0, 0, ms));
    }
    tapQuick('ㄱㅋ', 1000);
    tapQuick('ㆍ');
    tapQuick('ㅡ'); // 고
    tapQuick('ㅇㅁ', 1000);
    tapQuick('ㅇㅁ', 150); // ㅁ
    tapQuick('ㅣ');
    tapQuick('ㆍ'); // 고마
    tapQuick('ㅇㅁ', 1000); // ㅇ
    tapQuick('ㅡ');
    tapQuick('ㆍ');
    tapQuick('ㆍ');
    tapQuick('ㅣ'); // 고마워 (Wait: ㆍ+ㆍ+ㅣ is ㅕ? No: ㅜ(ㅡ+ㆍ)+ㅓ(ㆍ+ㅣ) -> ㅟ+ㆍ or ㅠ+ㅣ=ㅝ!)
    // Actually in Cheonjiin: ㅡ + ㆍ = ㅜ, + ㆍ = ㅠ, + ㅣ = ㅝ!
    final cands = eng2.computeCandidates();
    expect(cands, contains('Баярлалаа'));
    eng2.selectCandidate('Баярлалаа');
    expect(eng2.committedText, equals('Баярлалаа'));
    expect(eng2.mnPendingVowel, isEmpty);
  });

  test('App-context isolation & couple personalization promotes お姉ちゃん in LINE only', () {
    final eng = makeEngine();
    eng.setMode(InputMode.ja);

    void typeEonni() {
      var ms = 0;
      void t(String k, [int d = 1000]) {
        ms += d;
        eng.handleKey(k, nowOverride: DateTime(2026, 11, 28, 12, 0, 0, ms));
      }
      // 언 = ㅇ + ㆍ + ㅣ + ㄴ, 니 = ㄴ + ㅣ
      t('ㅇㅁ'); t('ㆍ', 150); t('ㅣ', 150); t('ㄴㄹ', 150);
      t('ㄴㄹ', 1000); t('ㅣ', 150);
    }

    eng.contextKey = 'jp.naver.line.android';
    for (var i = 0; i < 3; i++) {
      eng.reset();
      typeEonni();
      expect(eng.computeCandidates(), contains('お姉ちゃん'));
      eng.selectCandidate('お姉ちゃん');
    }

    eng.reset();
    typeEonni();
    expect(eng.computeCandidates().first, equals('お姉ちゃん'));

    eng.contextKey = 'com.google.android.gm';
    eng.reset();
    typeEonni();
    expect(eng.computeCandidates().first, equals('お姉さん'));
  });
}
