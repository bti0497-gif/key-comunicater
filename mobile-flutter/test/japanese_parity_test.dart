import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:key_comunicater_mobile/engine/cheonjiin_engine.dart';

void main() {
  test('Japanese converter preserves unsupported syllables and shares pilot spelling', () {
    final engine = CheonjiinEngine();
    String convert(String input) => engine.applyTopicParticleOrthography(engine.hangulToHiragana(input));
    final output = Platform.environment['KC_PARITY_OUTPUT'];
    if (output != null) {
      final inputs = [...List.generate(11172, (i) => String.fromCharCode(0xac00+i)),
        ...File('../scratch/ja-parity/inputs.txt').readAsLinesSync()];
      File(output).writeAsStringSync(inputs.map((s) => '$s\t${convert(s)}\n').join());
    }
    expect(convert('까깡깟'), 'かかんかっ');
    expect(convert('쀍'), '쀍');
    expect(convert('와타시와가쿠세이데스'), 'わたしはがくせいです');
    expect(convert('와타시와카루'), 'わたしわかる');
  });
}
