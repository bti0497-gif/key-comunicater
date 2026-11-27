using Hangeul2SetIME.Engine;
using Hangeul2SetIME.Native;

namespace Hangeul2SetIME.UI;

/// <summary>
/// Main control & test window + System Tray host for the standalone Korean 2-Set Multilingual IME.
/// Supports both safe in-app sandbox typing and Global Windows Hook typing into external apps.
/// </summary>
public sealed class MainControlForm : Form
{
    private readonly ImeController _controller = new();
    private readonly FloatingCandidateForm _floating = new();
    private readonly ExternalComposition _external = new(UnicodeSender.Deliver);
    private readonly System.Windows.Forms.Timer _focusWatch = new() { Interval = 100 };
    private long _displayedRevision = -1;
    private EditTarget? _displayedOwner;
    private readonly Button _recover = new() { AutoSize = true, Visible = false };
    private readonly KeyboardHook _hook;
    private readonly NotifyIcon _tray;

    private readonly RadioButton _rbJa = new() { Text = "🇯🇵 일본어 (한→日)", AutoSize = true, Checked = true };
    private readonly RadioButton _rbZh = new() { Text = "🇨🇳 중국어 (한→中)", AutoSize = true };
    private readonly RadioButton _rbMn = new() { Text = "🇲🇳 몽골어 (한→蒙)", AutoSize = true };
    private readonly CheckBox _chkGlobalHook = new() { Text = "전역 Windows IME 활성화 (일반 Edit·지원 RichEdit 필드)", AutoSize = true };
    private readonly CheckBox _chkToneKey = new() { Text = "중국어 성조 키 사용 (Shift+1~4, 5=경성)", AutoSize = true, Checked = true };
    private readonly Label _statusLabel = new() { AutoSize = true, Font = new Font("Malgun Gothic", 9.5f, FontStyle.Bold) };
    private readonly TextBox _testPad = new()
    {
        Multiline = true,
        Dock = DockStyle.Fill,
        Font = new Font("Malgun Gothic", 12f),
        ScrollBars = ScrollBars.Vertical,
        BackColor = Color.FromArgb(248, 250, 252),
    };

    private bool _globalHookActive;
    private bool _uiRefreshQueued;

    public MainControlForm()
    {
        Text = "한글 2벌식 다국어 IME (일·중·몽) v0.1.0";
        Size = new Size(760, 560);
        MinimumSize = new Size(640, 460);
        StartPosition = FormStartPosition.CenterScreen;
        Font = new Font("Malgun Gothic", 9.5f);

        _hook = new KeyboardHook(HandleGlobalKeyDown);

        _controller.OnStateChanged += ScheduleRefreshUi;
        _controller.OnCommitText += AppendToTestPad;
        _external.Controller.OnStateChanged += ScheduleRefreshUi;
        _floating.OnCandidateClicked += idx =>
        {
            if (_displayedOwner is {} owner)
            {
                if (_globalHookActive && UnicodeSender.Current() == owner)
                    _external.Pick(owner, _displayedRevision, idx);
            }
            else if (!_globalHookActive || ContainsFocus) _controller.SelectCandidate(idx, out _);
        };
        _focusWatch.Tick += (_, _) =>
        {
            if (_external.Owner != null && UnicodeSender.Current() != _external.Owner)
            {
                _external.Focus(null);
                _floating.Hide();
            }
        };
        Activated += (_, _) => { _external.Focus(null); ScheduleRefreshUi(); };
        Deactivate += (_, _) => ScheduleRefreshUi();

        // System Tray setup
        var menu = new ContextMenuStrip();
        menu.Items.Add("창 열기", null, (_, _) => { Show(); WindowState = FormWindowState.Normal; Activate(); });
        menu.Items.Add("일본어 (Ctrl+Alt+1)", null, (_, _) => SetLanguage(TargetLanguage.Japanese));
        menu.Items.Add("중국어 (Ctrl+Alt+2)", null, (_, _) => SetLanguage(TargetLanguage.Chinese));
        menu.Items.Add("몽골어 (Ctrl+Alt+3)", null, (_, _) => SetLanguage(TargetLanguage.Mongolian));
        menu.Items.Add("종료", null, (_, _) => { _globalHookActive = false; _hook.Uninstall(); Application.Exit(); });

        _tray = new NotifyIcon
        {
            Icon = SystemIcons.Application,
            Text = "한글 2벌식 다국어 IME",
            Visible = true,
            ContextMenuStrip = menu,
        };
        _tray.DoubleClick += (_, _) => { Show(); WindowState = FormWindowState.Normal; Activate(); };

        BuildLayout();
        RefreshUiCore();
    }

    private void BuildLayout()
    {
        var topPanel = new FlowLayoutPanel
        {
            Dock = DockStyle.Top,
            AutoSize = true,
            Padding = new Padding(12),
            BackColor = Color.FromArgb(241, 245, 249),
        };

        _rbJa.CheckedChanged += (_, _) => { if (_rbJa.Checked) SetLanguage(TargetLanguage.Japanese); };
        _rbZh.CheckedChanged += (_, _) => { if (_rbZh.Checked) SetLanguage(TargetLanguage.Chinese); };
        _rbMn.CheckedChanged += (_, _) => { if (_rbMn.Checked) SetLanguage(TargetLanguage.Mongolian); };
        _chkToneKey.CheckedChanged += (_, _) => _external.Controller.ToneKeyEnabled = _controller.ToneKeyEnabled = _chkToneKey.Checked;
        _chkGlobalHook.CheckedChanged += (_, _) => ToggleGlobalHook(_chkGlobalHook.Checked);

        topPanel.Controls.AddRange([_rbJa, _rbZh, _rbMn, _chkToneKey, _chkGlobalHook]);

        var infoPanel = new Panel { Dock = DockStyle.Top, Height = 56, Padding = new Padding(12, 6, 12, 6), BackColor = Color.FromArgb(226, 232, 240) };
        _statusLabel.Location = new Point(12, 8);
        var help = new Label
        {
            AutoSize = true,
            Location = new Point(12, 30),
            ForeColor = Color.FromArgb(51, 65, 85),
            Text = "단축키: Ctrl+Alt+Space (켜기/끄기) · Ctrl+Alt+1/2/3 (일/중/몽) · 1~9 (후보 선택) · Space/Enter (확정) · `(백틱: 몽골어 대문자)",
        };
        infoPanel.Controls.Add(_statusLabel);
        infoPanel.Controls.Add(help);

        var padGroup = new GroupBox
        {
            Dock = DockStyle.Fill,
            Text = "내장 2벌식 다국어 입력 테스트창 (여기에 바로 타이핑해 볼 수 있습니다)",
            Padding = new Padding(10),
        };
        _testPad.KeyDown += HandleTestPadKeyDown;
        padGroup.Controls.Add(_testPad);

        var bottomBar = new FlowLayoutPanel { Dock = DockStyle.Bottom, Height = 44, Padding = new Padding(10, 6, 10, 6) };
        var btnClear = new Button { Text = "입력창 비우기", AutoSize = true };
        btnClear.Click += (_, _) => { _testPad.Clear(); _controller.Clear(); };
        var btnMinimize = new Button { Text = "트레이로 최소화", AutoSize = true };
        btnMinimize.Click += (_, _) => Hide();
        _recover.Click += (_, _) =>
        {
            if (_external.RecoveryCount > 0) AppendToTestPad(_external.TakeRecovery());
            RefreshUiCore();
        };
        bottomBar.Controls.AddRange([btnClear, btnMinimize, _recover]);

        Controls.Add(padGroup);
        Controls.Add(infoPanel);
        Controls.Add(topPanel);
        Controls.Add(bottomBar);
    }

    private void SetLanguage(TargetLanguage language)
    {
        if (_external.Controller.Language != language)
        {
            _external.Focus(null);
            _external.Controller.SetLanguage(language);
        }
        _controller.SetLanguage(language);
    }

    private void ToggleGlobalHook(bool enable)
    {
        if (enable)
        {
            _hook.Install();
            if (!_hook.IsInstalled)
            {
                _globalHookActive = false;
                if (_chkGlobalHook.Checked) _chkGlobalHook.Checked = false;
                MessageBox.Show(this, "전역 Windows 키보드 후킹(WH_KEYBOARD_LL)을 등록하지 못했습니다.", "IME 후킹 오류", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                RefreshUiCore();
                return;
            }
            _globalHookActive = true;
            _focusWatch.Start();
        }
        else
        {
            _globalHookActive = false;
            _focusWatch.Stop();
            _external.Focus(null);
            _hook.Uninstall();
        }
        RefreshUiCore();
    }

    private void AppendToTestPad(string text)
    {
        var normalized = text.Replace("\n", Environment.NewLine);
        var idx = _testPad.SelectionStart;
        _testPad.Text = _testPad.Text.Insert(idx, normalized);
        _testPad.SelectionStart = idx + normalized.Length;
    }

    private static string? KeyToToken(Keys key)
    {
        if (key is >= Keys.A and <= Keys.Z) return ((char)('a' + (key - Keys.A))).ToString();
        if (key is >= Keys.D1 and <= Keys.D9) return ((char)('1' + (key - Keys.D1))).ToString();
        if (key == Keys.Oemtilde) return "`";
        if (key == Keys.Space) return "Space";
        if (key == Keys.Return) return "Return";
        if (key == Keys.Back) return "Back";
        if (key == Keys.Escape) return "Escape";
        return null;
    }

    private void HandleTestPadKeyDown(object? sender, KeyEventArgs e)
    {
        if (e.Control && e.Alt)
        {
            HandleHotkey(e.KeyCode);
            e.SuppressKeyPress = true;
            return;
        }
        if (e.Control || e.Alt) return;
        var token = KeyToToken(e.KeyCode);
        if (token is null) return;
        if (_controller.HandleKey(token, e.Shift, out _))
        {
            e.SuppressKeyPress = true;
            e.Handled = true;
        }
    }

    private bool HandleGlobalKeyDown(Keys key, bool shift, bool ctrl, bool alt)
    {
        if (ctrl && alt && HandleHotkey(key)) return true;
        if (!_globalHookActive || ctrl || alt) return false;
        var target = ContainsFocus ? null : UnicodeSender.Current();
        _external.Focus(target);
        if (target == null) return false;

        var token = KeyToToken(key);
        if (token is null) return false;
        return _external.Key(target, token, shift);
    }

    private bool HandleHotkey(Keys key)
    {
        if (key == Keys.Space) { _external.Focus(null); _external.Controller.ToggleEnabled(); _controller.ToggleEnabled(); return true; }
        if (key == Keys.D1) { if (IsHandleCreated) BeginInvoke(() => _rbJa.Checked = true); SetLanguage(TargetLanguage.Japanese); return true; }
        if (key == Keys.D2) { if (IsHandleCreated) BeginInvoke(() => _rbZh.Checked = true); SetLanguage(TargetLanguage.Chinese); return true; }
        if (key == Keys.D3) { if (IsHandleCreated) BeginInvoke(() => _rbMn.Checked = true); SetLanguage(TargetLanguage.Mongolian); return true; }
        return false;
    }

    private void ScheduleRefreshUi()
    {
        if (IsDisposed) return;
        if (!IsHandleCreated)
        {
            RefreshUiCore();
            return;
        }
        if (_uiRefreshQueued) return;
        _uiRefreshQueued = true;
        try
        {
            BeginInvoke(() =>
            {
                _uiRefreshQueued = false;
                if (!IsDisposed) RefreshUiCore();
            });
        }
        catch
        {
            _uiRefreshQueued = false;
        }
    }

    private void RefreshUiCore()
    {
        if (IsDisposed) return;
        if (InvokeRequired) { ScheduleRefreshUi(); return; }
        var snap = _controller.Snapshot();
        _displayedOwner = null;
        if (_globalHookActive && !ContainsFocus)
        {
            var current = UnicodeSender.Current();
            if (current != null && current == _external.Owner)
            {
                _displayedOwner = current;
                _displayedRevision = _external.Revision;
                _floating.UpdateSnapshot(_external.Controller.Snapshot());
            }
            else _floating.Hide();
        }
        else _floating.UpdateSnapshot(snap);
        _tray.Text = _external.RecoveryCount == 0 ? "한글 2벌식 다국어 IME" : $"전송 미확인 · 테스트창에서 복구 {_external.RecoveryCount}건";
        _recover.Visible = _external.RecoveryCount > 0;
        _recover.Text = $"전송 미확인 · 복구 {_external.RecoveryCount}건 (테스트창으로)";
        var stateStr = snap.Enabled ? "활성" : "일시정지(영문)";
        var hookStr = _globalHookActive ? "전역 OS 후킹 ON" : "창 내부 테스트 모드";
        _statusLabel.Text = $"상태: {stateStr} | 모드: {snap.Language} | {hookStr}"
            + (_globalHookActive ? "" : $" | 조합: [{snap.RawHangul}] → {snap.LivePreview}");
    }

    protected override void OnFormClosing(FormClosingEventArgs e)
    {
        _globalHookActive = false;
        _focusWatch.Dispose();
        _hook.Dispose();
        _tray.Visible = false;
        _tray.Dispose();
        _floating.Close();
        base.OnFormClosing(e);
    }
}
