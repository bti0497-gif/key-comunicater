using System.Reflection;
using System.Text;
using System.Text.Json;

namespace Hangeul2SetIME.Engine;

/// <summary>
/// Japanese reading + orthography converter sharing coda rules (ㅇ->ん, ㅅ->っ, /wa/->は)
/// and JA_EXTENDED_DICT with the web simulator.
/// </summary>
public sealed class JapaneseConverter
{
    private readonly Dictionary<string, string[]> _dict;

    private static readonly Dictionary<char, string> LoneJamoHira = new()
    {
        ['ㄱ']="が",['ㅋ']="か",['ㄴ']="な",['ㄹ']="ら",['ㄷ']="だ",['ㅌ']="た",
        ['ㅂ']="ば",['ㅍ']="ぱ",['ㅅ']="さ",['ㅎ']="は",['ㅈ']="ざ",['ㅊ']="ちゃ",
        ['ㅇ']="あ",['ㅁ']="ま",['ㅣ']="い",['ㅡ']="う",
    };

    private static readonly HashSet<string> TopicWaSubjects = new(StringComparer.Ordinal)
    {
        "わたしわ","ぼくわ","かれわ","かのじょわ","これわ","それわ","あれわ","きょうわ","あしたわ","ここわ","にほんわ","かんこくわ","わがはいわ"
    };

    public JapaneseConverter()
    {
        using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("Hangeul2SetIME.data.ja-dict.json")
            ?? throw new InvalidOperationException("Missing embedded ja-dict.json");
        _dict = JsonSerializer.Deserialize<Dictionary<string, string[]>>(stream) ?? new();
    }

    public string ToHiraganaReading(string hangul)
    {
        var sb = new StringBuilder();
        foreach (var ch in hangul)
        {
            if (LoneJamoHira.TryGetValue(ch, out var lj))
            {
                sb.Append(lj);
                continue;
            }
            var code = ch - 0xAC00;
            if (code >= 0 && code < 11172)
            {
                var ci = code / 588;
                var ji = (code % 588) / 28;
                var ti = code % 28;
                var baseSyl = ((char)(0xAC00 + (ci * 21 + ji) * 28)).ToString();
                if (!JapaneseTable.Base.TryGetValue(baseSyl, out var hira))
                {
                    sb.Append(ch);
                    continue;
                }
                var ending = ti switch {
                    0 => "", 1 or 7 or 17 or 19 => "っ",
                    4 or 16 or 21 => "ん", 8 => "る", _ => null
                };
                if (ending == null) sb.Append(ch);
                else sb.Append(hira).Append(ending);
            }
            else
            {
                sb.Append(ch);
            }
        }
        return sb.ToString();
    }

    public string ApplyTopicParticleOrthography(string reading)
    {
        foreach (var subject in JapaneseTable.Subjects)
        {
            var prefix = subject + "わ";
            if (!reading.StartsWith(prefix, StringComparison.Ordinal)) continue;
            var tail = reading[prefix.Length..];
            if (tail.Length == 0 || JapaneseTable.PredicateTails.Contains(tail)) return subject + "は" + tail;
        }
        if (TopicWaSubjects.Contains(reading) && reading.EndsWith('わ'))
        {
            return reading[..^1] + 'は';
        }
        return reading;
    }

    public List<string> GetCandidates(string hangul)
    {
        var reading = ToHiraganaReading(hangul);
        if (string.IsNullOrEmpty(reading)) return [];
        var normalized = ApplyTopicParticleOrthography(reading);
        var set = new HashSet<string>(StringComparer.Ordinal);
        var ordered = new List<string>();
        void Add(string s) { if (!string.IsNullOrEmpty(s) && set.Add(s)) ordered.Add(s); }

        if (normalized != reading) Add(normalized);
        if (_dict.TryGetValue(normalized, out var normHits))
            foreach (var h in normHits) Add(h);
        if (_dict.TryGetValue(reading, out var hits))
            foreach (var h in hits) Add(h);

        Add(reading);
        Add(ToKatakana(reading));

        foreach (var kv in _dict)
        {
            if (kv.Key.StartsWith(reading, StringComparison.Ordinal) && kv.Key != reading)
            {
                foreach (var item in kv.Value)
                {
                    Add(item);
                    if (ordered.Count >= 12) break;
                }
            }
            if (ordered.Count >= 12) break;
        }
        return ordered;
    }

    public static string ToKatakana(string hira)
    {
        var sb = new StringBuilder(hira.Length);
        foreach (var ch in hira)
        {
            if (ch is >= '\u3041' and <= '\u3096') sb.Append((char)(ch + 0x60));
            else sb.Append(ch);
        }
        return sb.ToString();
    }
}
