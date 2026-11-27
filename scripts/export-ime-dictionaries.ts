// Exports unified multilingual dictionaries & mappings for the standalone Windows 2-Set IME (ime-win/data/)
import fs from 'node:fs';
import path from 'node:path';
import { JA_EXTENDED_DICT } from '../src/multilingual/japaneseExtendedDict';
import { CHINESE_DICT_ENTRIES } from '../src/multilingual/chineseDict';
import { HANGUL_TO_PINYIN_MAP } from '../src/multilingual/chineseEngine';
import { JAMO_TO_MONGOLIAN, MONGOLIAN_TO_2SET_KEYS } from '../src/multilingual/dubeolsikEngine';
import { MN_WORD_DICT } from '../src/multilingual/mongolianEngine';

const outDir = path.resolve('ime-win/data');
fs.mkdirSync(outDir, { recursive: true });

fs.writeFileSync(
  path.join(outDir, 'ja-dict.json'),
  JSON.stringify(JA_EXTENDED_DICT, null, 2),
  'utf8'
);

fs.writeFileSync(
  path.join(outDir, 'zh-dict.json'),
  JSON.stringify(CHINESE_DICT_ENTRIES, null, 2),
  'utf8'
);

fs.writeFileSync(
  path.join(outDir, 'zh-pinyin.json'),
  JSON.stringify(HANGUL_TO_PINYIN_MAP, null, 2),
  'utf8'
);

fs.writeFileSync(
  path.join(outDir, 'mn-map.json'),
  JSON.stringify({ jamoToMongolian: JAMO_TO_MONGOLIAN, words: MN_WORD_DICT, keysCount: Object.keys(MONGOLIAN_TO_2SET_KEYS).length }, null, 2),
  'utf8'
);

console.log(
  JSON.stringify({
    exported: true,
    jaEntries: Object.keys(JA_EXTENDED_DICT).length,
    zhEntries: CHINESE_DICT_ENTRIES.length,
    zhHangulSyllables: Object.keys(HANGUL_TO_PINYIN_MAP).length,
    mnJamoCount: Object.keys(JAMO_TO_MONGOLIAN).length,
  })
);
