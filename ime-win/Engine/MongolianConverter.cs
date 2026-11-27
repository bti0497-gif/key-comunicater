using System.Reflection;
using System.Text;
using System.Text.Json;

namespace Hangeul2SetIME.Engine;

/// <summary>
/// Direct Korean 2-Set Hangul -> 35-Letter Khalkha Mongolian Cyrillic converter.
/// Bijective across all 35 letters via vowel harmony and consonant alignment.
/// </summary>
public sealed class MongolianConverter
{
    private readonly Dictionary<string, string> _jamoMap;

    private sealed class MnData
    {
        public Dictionary<string, string>? jamoToMongolian { get; set; }
    }

    public MongolianConverter()
    {
        using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("Hangeul2SetIME.data.mn-map.json")
            ?? throw new InvalidOperationException("Missing embedded mn-map.json");
        var parsed = JsonSerializer.Deserialize<MnData>(stream);
        _jamoMap = parsed?.jamoToMongolian ?? new();
    }

    public string ConvertHangul(string hangul, bool upperNext = false)
    {
        var sb = new StringBuilder();
        foreach (var ch in hangul)
        {
            var code = ch - 0xAC00;
            if (code >= 0 && code < 11172)
            {
                var cho = Hangul2SetAutomata.Choseong[code / 588].ToString();
                var jung = Hangul2SetAutomata.Jungseong[(code % 588) / 28].ToString();
                var jong = Hangul2SetAutomata.Jongseong[code % 28];

                sb.Append(_jamoMap.GetValueOrDefault(cho, cho));
                sb.Append(_jamoMap.GetValueOrDefault(jung, jung));
                if (!string.IsNullOrEmpty(jong))
                {
                    if (Hangul2SetAutomata.JongSplit.TryGetValue(jong, out var split))
                    {
                        var j1 = split.First.ToString();
                        var j2 = split.Second.ToString();
                        sb.Append(_jamoMap.GetValueOrDefault(j1, j1));
                        sb.Append(_jamoMap.GetValueOrDefault(j2, j2));
                    }
                    else
                    {
                        sb.Append(_jamoMap.GetValueOrDefault(jong, jong));
                    }
                }
            }
            else
            {
                var k = ch.ToString();
                sb.Append(_jamoMap.GetValueOrDefault(k, k));
            }
        }
        var res = sb.ToString();
        if (upperNext && res.Length > 0)
        {
            res = char.ToUpperInvariant(res[0]) + res[1..];
        }
        return res;
    }
}
