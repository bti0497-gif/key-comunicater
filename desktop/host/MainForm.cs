using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace KeyComunicater.Host;

internal sealed class MainForm : Form
{
    private const string HostName = "key-comunicater.local";
    private const string Origin = "https://key-comunicater.local/";
    private readonly HostOptions _options;
    private readonly WebView2 _web = new() { Dock = DockStyle.Fill };
    private bool _ready, _closingCheck, _allowClose;
    public int ExitCode { get; private set; }
    protected override bool ShowWithoutActivation => _options?.IsSelfTest == true || _options?.SmokeTest == true;

    public MainForm(HostOptions options)
    {
        _options = options;
        Text = "Key Comunicater · PC 시험판";
        StartPosition = FormStartPosition.CenterScreen;
        MinimumSize = new Size(960, 680);
        Size = new Size(1440, 920);
        Controls.Add(_web);
        if (options.IsSelfTest || options.SmokeTest) { ShowInTaskbar = false; StartPosition = FormStartPosition.Manual; Location = new Point(-32000, -32000); WindowState = FormWindowState.Normal; }
        Shown += async (_, _) => await InitializeAsync();
        FormClosing += OnFormClosing;
    }

    private string RendererDirectory => Path.Combine(AppContext.BaseDirectory, "renderer");
    private string UserDataDirectory => _options.IsSelfTest || _options.SmokeTest
        ? Path.GetFullPath(_options.TestProfile!)
        : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "KeyComunicater", "WebView2");

    private async Task InitializeAsync()
    {
        if ((_options.IsSelfTest || _options.SmokeTest) && string.Equals(Path.TrimEndingDirectorySeparator(Path.GetFullPath(_options.TestProfile!)), Path.TrimEndingDirectorySeparator(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "KeyComunicater", "WebView2")), StringComparison.OrdinalIgnoreCase)) { Fail("Self-test profile must not be the normal user profile."); return; }
        if (!Directory.Exists(RendererDirectory) || !File.Exists(Path.Combine(RendererDirectory, "index.html")))
        {
            Fail("The packaged renderer folder is missing beside this executable.");
            return;
        }
        try
        {
            Directory.CreateDirectory(UserDataDirectory);
            var environment = await CoreWebView2Environment.CreateAsync(null, UserDataDirectory);
            await _web.EnsureCoreWebView2Async(environment);
        }
        catch (Exception ex) when (ex.HResult == unchecked((int)0x80070002) || ex.Message.Contains("WebView2", StringComparison.OrdinalIgnoreCase))
        {
            Fail("Microsoft Edge WebView2 Runtime is required and was not found. Install it, then start Key Comunicater again. No download was started.\n\n" + ex.Message);
            return;
        }
        catch (Exception ex) { Fail("WebView2 could not start: " + ex.Message); return; }

        var core = _web.CoreWebView2;
        core.Settings.IsWebMessageEnabled = false;
        core.Settings.AreHostObjectsAllowed = false;
        core.Settings.AreDevToolsEnabled = false;
        core.Settings.AreDefaultContextMenusEnabled = false;
        core.NewWindowRequested += (_, e) => e.Handled = true;
        core.NavigationStarting += (_, e) =>
        {
            if (!Uri.TryCreate(e.Uri, UriKind.Absolute, out var target) ||
                !string.Equals(target.Scheme, "https", StringComparison.OrdinalIgnoreCase) ||
                !string.Equals(target.Host, HostName, StringComparison.OrdinalIgnoreCase)) e.Cancel = true;
        };
        core.SetVirtualHostNameToFolderMapping(HostName, RendererDirectory, CoreWebView2HostResourceAccessKind.DenyCors);
        core.NavigationCompleted += async (_, e) =>
        {
            if (!e.IsSuccess) { Fail("Packaged UI could not be loaded: " + e.WebErrorStatus + " / " + core.Source + " / " + RendererDirectory); return; }
            _ready = true;
            if (_options.SmokeTest) await RunSmokeAsync();
            else if (_options.IsSelfTest) await RunSelfTestAsync();
        };
        core.Navigate(Origin + "index.html");
    }

    private async Task RunSmokeAsync()
    {
        var json = await _web.CoreWebView2.ExecuteScriptAsync("JSON.stringify({title:document.title,root:!!document.querySelector('#root'),url:location.href})");
        var ok = json.Contains("Key Comunicater", StringComparison.Ordinal) && json.Contains("\\\"root\\\":true", StringComparison.Ordinal);
        ExitCode = ok ? 0 : 1;
        BeginInvoke(Close);
    }

    private async Task RunSelfTestAsync()
    {
        try
        {
            await _web.CoreWebView2.ExecuteScriptAsync("window.__nativeSelfTestPhase=" + JsonSerializer.Serialize(_options.SelfTestPhase) + ";" + SelfTestScript());
            string? resultJson = null;
            for (var i = 0; i < 120; i++)
            {
                await Task.Delay(250);
                var raw = await _web.CoreWebView2.ExecuteScriptAsync("window.__nativeSelfTestResult ?? null");
                resultJson = JsonSerializer.Deserialize<string>(raw);
                if (!string.IsNullOrWhiteSpace(resultJson)) break;
            }
            if (string.IsNullOrWhiteSpace(resultJson)) throw new TimeoutException("Self-test did not produce a result within 30 seconds.");
            using var result = JsonDocument.Parse(resultJson);
            var passed = result.RootElement.TryGetProperty("passed", out var p) && p.GetBoolean();
            CloseCheck? closeCheck = passed ? await ReadCloseStateAsync() : null;
            if (passed && (closeCheck is null || closeCheck.dirty || string.IsNullOrWhiteSpace(closeCheck.status) || closeCheck.status.Contains("실패", StringComparison.Ordinal) || closeCheck.status.Contains("저장 중", StringComparison.Ordinal) || closeCheck.status.Contains("반영 중", StringComparison.Ordinal))) throw new InvalidOperationException("Native close guard did not confirm a fully saved state.");
            await WriteSelfTestReportAsync(new { phase = _options.SelfTestPhase, passed, nativeCloseCheck = closeCheck, runtimeVersion = _web.CoreWebView2.Environment.BrowserVersionString, assetBuildId = AssetBuildId(), profileDirectory = UserDataDirectory, rendererOrigin = Origin, actual = JsonSerializer.Deserialize<object>(resultJson), reportSchema = "key-comunicater-native-selftest-v1" });
            try { await using var png = File.Create(Path.GetFullPath(_options.TestOutput!) + ".png"); await _web.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, png); } catch { }
            ExitCode = passed ? 0 : 1;
        }
        catch (Exception ex) { ExitCode = 1; await WriteSelfTestReportAsync(new { phase = _options.SelfTestPhase, passed = false, error = ex.Message, profileDirectory = UserDataDirectory }); }
        BeginInvoke(Close);
    }

    private async Task WriteSelfTestReportAsync(object report)
    {
        if (!_options.IsSelfTest || string.IsNullOrWhiteSpace(_options.TestOutput)) return;
        var output = Path.GetFullPath(_options.TestOutput);
        Directory.CreateDirectory(Path.GetDirectoryName(output)!);
        await File.WriteAllTextAsync(output, JsonSerializer.Serialize(report, new JsonSerializerOptions { WriteIndented = true }), new UTF8Encoding(false));
    }
    private static string AssetBuildId()
    {
        var index = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "renderer", "index.html"));
        var marker = "/assets/index-";
        var start = index.IndexOf(marker, StringComparison.Ordinal);
        if (start < 0) return "unknown";
        start += marker.Length;
        var end = index.IndexOfAny(['.', '\"', '\''], start);
        return end > start ? index[start..end] : "unknown";
    }

    private async void OnFormClosing(object? sender, FormClosingEventArgs e)
    {
        if (_allowClose || !_ready || _options.IsSelfTest || _options.SmokeTest) return;
        e.Cancel = true;
        if (_closingCheck) return;
        _closingCheck = true;
        try
        {
            var check = await ReadCloseStateAsync();
            if (check is null || string.IsNullOrWhiteSpace(check.status) || check.status.Contains("실패", StringComparison.Ordinal)) { MessageBox.Show(this, "자동 저장 상태를 확인할 수 없거나 저장 실패 상태입니다. 화면에서 복구 또는 재시도를 완료한 뒤 닫아 주세요.", Text, MessageBoxButtons.OK, MessageBoxIcon.Warning); return; }
            if (check.status.Contains("저장 중", StringComparison.Ordinal) || check.status.Contains("반영 중", StringComparison.Ordinal)) { MessageBox.Show(this, "입력 일지를 저장 중입니다. 자동 저장 완료 후 다시 닫아 주세요.", Text, MessageBoxButtons.OK, MessageBoxIcon.Warning); return; }
            if (check.dirty && MessageBox.Show(this, "저장되지 않은 입력이 있을 수 있습니다. 정말 닫을까요?", Text, MessageBoxButtons.YesNo, MessageBoxIcon.Warning, MessageBoxDefaultButton.Button2) != DialogResult.Yes) return;
            _allowClose = true; BeginInvoke(Close);
        }
        catch { MessageBox.Show(this, "저장 상태를 확인하지 못했습니다. 화면에서 자동 저장 상태를 확인한 뒤 다시 닫아 주세요.", Text, MessageBoxButtons.OK, MessageBoxIcon.Warning); }
        finally { _closingCheck = false; }
    }
    private async Task<CloseCheck> ReadCloseStateAsync()
    {
        var raw = await _web.CoreWebView2.ExecuteScriptAsync("(()=>{const s=document.querySelector('[aria-label=\\\"입력 자동 저장\\\"]')?.innerText||'';const e=new Event('beforeunload',{cancelable:true});window.dispatchEvent(e);return {status:s,dirty:e.defaultPrevented}})()");
        return JsonSerializer.Deserialize<CloseCheck>(raw) ?? throw new InvalidOperationException("Native close-state result missing.");
    }
    private sealed record CloseCheck(string status, bool dirty);

    private void Fail(string message)
    {
        ExitCode = 1;
        if (_options.IsSelfTest) { _ = WriteSelfTestReportAsync(new { phase = _options.SelfTestPhase, passed = false, error = message, profileDirectory = UserDataDirectory }).ContinueWith(_ => BeginInvoke(Close)); return; }
        if (_options.SmokeTest) { BeginInvoke(Close); return; }
        MessageBox.Show(this, message, Text, MessageBoxButtons.OK, MessageBoxIcon.Error); Close();
    }
    private static string SelfTestScript()
    {
        using var stream = typeof(MainForm).Assembly.GetManifestResourceStream("KeyComunicater.Host.native-selftest.js") ?? throw new InvalidOperationException("Embedded self-test script missing.");
        using var reader = new StreamReader(stream);
        return reader.ReadToEnd();
    }
}