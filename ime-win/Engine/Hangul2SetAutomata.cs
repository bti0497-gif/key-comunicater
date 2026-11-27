using System.Text;

namespace Hangeul2SetIME.Engine;

/// <summary>
/// Complete KS X 5002 Korean 2-Set Hangul composition & decomposition automata.
/// Shared base for Japanese, Chinese, and Mongolian IME conversion.
/// </summary>
public sealed class Hangul2SetAutomata
{
    public static readonly Dictionary<string, char> KeyMap = new()
    {
        ["q"] = 'ㅂ', ["Q"] = 'ㅃ', ["w"] = 'ㅈ', ["W"] = 'ㅉ', ["e"] = 'ㄷ', ["E"] = 'ㄸ',
        ["r"] = 'ㄱ', ["R"] = 'ㄲ', ["t"] = 'ㅅ', ["T"] = 'ㅆ', ["y"] = 'ㅛ', ["Y"] = 'ㅛ',
        ["u"] = 'ㅕ', ["U"] = 'ㅕ', ["i"] = 'ㅑ', ["I"] = 'ㅑ', ["o"] = 'ㅐ', ["O"] = 'ㅒ',
        ["p"] = 'ㅔ', ["P"] = 'ㅖ', ["a"] = 'ㅁ', ["A"] = 'ㅁ', ["s"] = 'ㄴ', ["S"] = 'ㄴ',
        ["d"] = 'ㅇ', ["D"] = 'ㅇ', ["f"] = 'ㄹ', ["F"] = 'ㄹ', ["g"] = 'ㅎ', ["G"] = 'ㅎ',
        ["h"] = 'ㅗ', ["H"] = 'ㅗ', ["j"] = 'ㅓ', ["J"] = 'ㅓ', ["k"] = 'ㅏ', ["K"] = 'ㅏ',
        ["l"] = 'ㅣ', ["L"] = 'ㅣ', ["z"] = 'ㅋ', ["Z"] = 'ㅋ', ["x"] = 'ㅌ', ["X"] = 'ㅌ',
        ["c"] = 'ㅊ', ["C"] = 'ㅊ', ["v"] = 'ㅍ', ["V"] = 'ㅍ', ["b"] = 'ㅠ', ["B"] = 'ㅠ',
        ["n"] = 'ㅜ', ["N"] = 'ㅜ', ["m"] = 'ㅡ', ["M"] = 'ㅡ',
    };

    public static readonly string Choseong = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
    public static readonly string Jungseong = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ";
    public static readonly string[] Jongseong =
    [
        "", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ",
        "ㄻ", "ㄼ", "ㄽ", "ㄾ", "ㄿ", "ㅀ", "ㅁ", "ㅂ", "ㅄ", "ㅅ",
        "ㅆ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"
    ];

    private static readonly Dictionary<string, char> VowelCombine = new()
    {
        ["ㅗㅏ"] = 'ㅘ', ["ㅗㅐ"] = 'ㅙ', ["ㅗㅣ"] = 'ㅚ',
        ["ㅜㅓ"] = 'ㅝ', ["ㅜㅔ"] = 'ㅞ', ["ㅜㅣ"] = 'ㅟ',
        ["ㅡㅣ"] = 'ㅢ',
    };

    private static readonly Dictionary<char, (char First, char Second)> VowelSplit = new()
    {
        ['ㅘ'] = ('ㅗ', 'ㅏ'), ['ㅙ'] = ('ㅗ', 'ㅐ'), ['ㅚ'] = ('ㅗ', 'ㅣ'),
        ['ㅝ'] = ('ㅜ', 'ㅓ'), ['ㅞ'] = ('ㅜ', 'ㅔ'), ['ㅟ'] = ('ㅜ', 'ㅣ'),
        ['ㅢ'] = ('ㅡ', 'ㅣ'),
    };

    private static readonly Dictionary<string, string> JongCombine = new()
    {
        ["ㄱㅅ"] = "ㄳ", ["ㄴㅈ"] = "ㄵ", ["ㄴㅎ"] = "ㄶ",
        ["ㄹㄱ"] = "ㄺ", ["ㄹㅁ"] = "ㄻ", ["ㄹㅂ"] = "ㄼ", ["ㄹㅅ"] = "ㄽ", ["ㄹㅌ"] = "ㄾ", ["ㄹㅍ"] = "ㄿ", ["ㄹㅎ"] = "ㅀ",
        ["ㅂㅅ"] = "ㅄ",
    };

    public static readonly Dictionary<string, (char First, char Second)> JongSplit = new()
    {
        ["ㄳ"] = ('ㄱ', 'ㅅ'), ["ㄵ"] = ('ㄴ', 'ㅈ'), ["ㄶ"] = ('ㄴ', 'ㅎ'),
        ["ㄺ"] = ('ㄹ', 'ㄱ'), ["ㄻ"] = ('ㄹ', 'ㅁ'), ["ㄼ"] = ('ㄹ', 'ㅂ'), ["ㄽ"] = ('ㄹ', 'ㅅ'),
        ["ㄾ"] = ('ㄹ', 'ㅌ'), ["ㄿ"] = ('ㄹ', 'ㅍ'), ["ㅀ"] = ('ㄹ', 'ㅎ'), ["ㅄ"] = ('ㅂ', 'ㅅ'),
    };

    public string Committed { get; private set; } = "";
    public char? Cho { get; private set; }
    public char? Jung { get; private set; }
    public string? Jong { get; private set; }

    public bool IsEmpty => string.IsNullOrEmpty(Committed) && Cho is null && Jung is null && Jong is null;

    public string GetComposingChar()
    {
        if (Cho is not null && Jung is not null)
        {
            var ci = Choseong.IndexOf(Cho.Value);
            var ji = Jungseong.IndexOf(Jung.Value);
            var ti = Jong is not null ? Array.IndexOf(Jongseong, Jong) : 0;
            if (ci >= 0 && ji >= 0 && ti >= 0)
            {
                return ((char)(0xAC00 + (ci * 21 + ji) * 28 + ti)).ToString();
            }
        }
        var sb = new StringBuilder();
        if (Cho is not null) sb.Append(Cho.Value);
        if (Jung is not null) sb.Append(Jung.Value);
        if (Jong is not null) sb.Append(Jong);
        return sb.ToString();
    }

    public string GetFullText() => Committed + GetComposingChar();

    public void Clear()
    {
        Committed = "";
        Cho = null;
        Jung = null;
        Jong = null;
    }

    public string TakeCommittedDelta(Action action)
    {
        var before = Committed;
        action();
        if (Committed.Length > before.Length && Committed.StartsWith(before, StringComparison.Ordinal))
        {
            var delta = Committed[before.Length..];
            return delta;
        }
        return "";
    }

    public void CommitCurrent()
    {
        Committed = GetFullText();
        Cho = null;
        Jung = null;
        Jong = null;
    }

    public void ResetCommittedOnly()
    {
        Committed = "";
    }

    public void InputJamo(char jamo)
    {
        if (Choseong.Contains(jamo))
        {
            if (Cho is null && Jung is null)
            {
                Cho = jamo;
                return;
            }
            if (Cho is not null && Jung is null)
            {
                Committed += Cho.Value;
                Cho = jamo;
                return;
            }
            if (Cho is null && Jung is not null)
            {
                Committed += Jung.Value;
                Cho = jamo;
                Jung = null;
                return;
            }
            if (Cho is not null && Jung is not null && Jong is null)
            {
                var js = jamo.ToString();
                if (Array.IndexOf(Jongseong, js) > 0)
                {
                    Jong = js;
                    return;
                }
                CommitCurrent();
                Cho = jamo;
                return;
            }
            if (Cho is not null && Jung is not null && Jong is not null)
            {
                if (JongCombine.TryGetValue(Jong + jamo, out var combined))
                {
                    Jong = combined;
                    return;
                }
                CommitCurrent();
                Cho = jamo;
                return;
            }
        }

        if (Jungseong.Contains(jamo))
        {
            if (Cho is not null && Jung is not null && Jong is not null)
            {
                if (JongSplit.TryGetValue(Jong, out var split))
                {
                    var prev = Compose(Cho.Value, Jung.Value, split.First.ToString());
                    Committed += prev;
                    Cho = split.Second;
                    Jung = jamo;
                    Jong = null;
                }
                else
                {
                    var prev = Compose(Cho.Value, Jung.Value, null);
                    Committed += prev;
                    Cho = Jong[0];
                    Jung = jamo;
                    Jong = null;
                }
                return;
            }
            if (Jung is null)
            {
                Jung = jamo;
                return;
            }
            if (VowelCombine.TryGetValue($"{Jung.Value}{jamo}", out var vComb))
            {
                Jung = vComb;
                return;
            }
            CommitCurrent();
            Jung = jamo;
            return;
        }

        CommitCurrent();
        Committed += jamo;
    }

    public bool Backspace()
    {
        if (Jong is not null)
        {
            if (JongSplit.TryGetValue(Jong, out var split)) Jong = split.First.ToString();
            else Jong = null;
            return true;
        }
        if (Jung is not null)
        {
            if (VowelSplit.TryGetValue(Jung.Value, out var vSplit)) Jung = vSplit.First;
            else Jung = null;
            return true;
        }
        if (Cho is not null)
        {
            Cho = null;
            return true;
        }
        if (Committed.Length > 0)
        {
            Committed = Committed[..^1];
            return true;
        }
        return false;
    }

    private static string Compose(char cho, char jung, string? jong)
    {
        var ci = Choseong.IndexOf(cho);
        var ji = Jungseong.IndexOf(jung);
        var ti = jong is not null ? Array.IndexOf(Jongseong, jong) : 0;
        if (ci >= 0 && ji >= 0 && ti >= 0)
            return ((char)(0xAC00 + (ci * 21 + ji) * 28 + ti)).ToString();
        return "";
    }
}
