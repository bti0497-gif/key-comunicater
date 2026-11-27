using Hangeul2SetIME.Engine;

namespace Hangeul2SetIME.UI;

/// <summary>
/// Non-activating TopMost candidate bar showing active language mode,
/// live Hangul reading, converted preview, tone badge, and clickable 1..9 candidates.
/// </summary>
public sealed class FloatingCandidateForm : Form
{
    private const int WsExNoActivate = 0x08000000;
    private const int WsExToolWindow = 0x00000080;
    private const int WmMouseActivate = 0x0021;
    private const int MaNoActivate = 3;

    private sealed class NonSelectableButton : Button
    {
        public NonSelectableButton()
        {
            SetStyle(ControlStyles.Selectable, false);
            TabStop = false;
        }

        protected override void WndProc(ref Message m)
        {
            if (m.Msg == WmMouseActivate)
            {
                m.Result = (IntPtr)MaNoActivate;
                return;
            }
            base.WndProc(ref m);
        }
    }

    private readonly Font _btnBoldFont = new("Malgun Gothic", 9.5f, FontStyle.Bold);
    private readonly Font _btnRegularFont = new("Malgun Gothic", 9.5f, FontStyle.Regular);

    private readonly Label _headerLabel = new()
    {
        AutoSize = true,
        ForeColor = Color.FromArgb(110, 231, 183),
        Font = new Font("Malgun Gothic", 9f, FontStyle.Bold),
        Margin = new Padding(4, 4, 8, 4),
    };

    private readonly FlowLayoutPanel _candPanel = new()
    {
        AutoSize = true,
        WrapContents = false,
        FlowDirection = FlowDirection.LeftToRight,
        Margin = new Padding(0),
    };

    public event Action<int>? OnCandidateClicked;

    public FloatingCandidateForm()
    {
        FormBorderStyle = FormBorderStyle.None;
        ShowInTaskbar = false;
        TopMost = true;
        AutoSize = true;
        AutoSizeMode = AutoSizeMode.GrowAndShrink;
        BackColor = Color.FromArgb(15, 23, 42);
        Padding = new Padding(8, 5, 8, 5);

        var root = new FlowLayoutPanel
        {
            AutoSize = true,
            WrapContents = true,
            FlowDirection = FlowDirection.TopDown,
            Margin = new Padding(0),
        };
        root.Controls.Add(_headerLabel);
        root.Controls.Add(_candPanel);
        Controls.Add(root);

        var screen = Screen.PrimaryScreen?.WorkingArea ?? new Rectangle(0, 0, 1280, 720);
        StartPosition = FormStartPosition.Manual;
        Location = new Point(screen.Right - 460, screen.Bottom - 130);
    }

    protected override bool ShowWithoutActivation => true;

    protected override CreateParams CreateParams
    {
        get
        {
            var cp = base.CreateParams;
            cp.ExStyle |= WsExNoActivate | WsExToolWindow;
            return cp;
        }
    }

    protected override void WndProc(ref Message m)
    {
        if (m.Msg == WmMouseActivate)
        {
            m.Result = (IntPtr)MaNoActivate;
            return;
        }
        base.WndProc(ref m);
    }

    public void UpdateSnapshot(ImeSnapshot snap)
    {
        if (InvokeRequired) { BeginInvoke(() => UpdateSnapshot(snap)); return; }

        var langBadge = snap.Language switch
        {
            TargetLanguage.Japanese => "한→日 2벌식",
            TargetLanguage.Chinese => "한→中 2벌식",
            TargetLanguage.Mongolian => "한→蒙 2벌식",
            _ => "2벌식"
        };
        var toneText = snap.Language == TargetLanguage.Chinese && snap.ActiveTone > 0
            ? (snap.ActiveTone == 5 ? " [경성]" : $" [{snap.ActiveTone}성]")
            : "";

        _headerLabel.Text = $"[{langBadge}] {snap.RawHangul} → {snap.LivePreview}{toneText}";

        _candPanel.SuspendLayout();
        while (_candPanel.Controls.Count > 0)
        {
            var old = _candPanel.Controls[0];
            _candPanel.Controls.RemoveAt(0);
            old.Dispose();
        }
        for (var i = 0; i < Math.Min(snap.Candidates.Count, 9); i++)
        {
            var idx = i;
            var btn = new NonSelectableButton
            {
                AutoSize = true,
                FlatStyle = FlatStyle.Flat,
                BackColor = i == 0 ? Color.FromArgb(6, 95, 70) : Color.FromArgb(30, 41, 59),
                ForeColor = Color.White,
                Font = i == 0 ? _btnBoldFont : _btnRegularFont,
                Text = $"{i + 1}.{snap.Candidates[i]}",
                Margin = new Padding(2),
                Padding = new Padding(4, 2, 4, 2),
            };
            btn.FlatAppearance.BorderColor = Color.FromArgb(71, 85, 105);
            btn.Click += (_, _) => OnCandidateClicked?.Invoke(idx);
            _candPanel.Controls.Add(btn);
        }
        _candPanel.ResumeLayout();

        var shouldShow = snap.Enabled && (
            !string.IsNullOrEmpty(snap.RawHangul) ||
            snap.Candidates.Count > 0 ||
            (snap.Language == TargetLanguage.Mongolian && snap.UpperNext)
        );
        if (shouldShow && !Visible) Show();
        else if (!shouldShow && Visible) Hide();
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing)
        {
            _btnBoldFont.Dispose();
            _btnRegularFont.Dispose();
        }
        base.Dispose(disposing);
    }
}
