using System.ComponentModel;
using System.Net.Http;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.Presenters;
using Avalonia.Interactivity;
using Avalonia.Media.Imaging;
using Avalonia.Threading;
using Avalonia.VisualTree;
using ClassIsland.Core.Abstractions.Controls;
using ClassIsland.Core.Attributes;
using ClassIsland.Shared;
using FluidCloud.Island.Models;
using FluidCloud.Island.Services;

namespace FluidCloud.Island.Controls;

[ComponentInfo("A9B5E1C4-5D2F-4B7A-9E36-3F1D7C2A8B64", "Fluid Cloud 正在播放", "\uf001", "显示 Fluid Cloud Pro 当前播放的歌曲、歌词与课表状态，可直接控制播放。")]
public partial class FluidComponent : ComponentBase<FluidComponentSettings>, INotifyPropertyChanged
{
    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(6) };

    private readonly BridgeClient _bridge;
    private readonly FluidPluginSettings? _pluginSettings;
    private Window? _hostWindow;
    private DispatcherTimer? _clickTimer;
    private nint _xDisplay;
    private bool _clickApplied;
    private ContentPresenter? _hostContentPresenter;
    private FluidComponentSettings? _subscribedSettings;
    private bool _attached;
    private bool _hasTrack;
    private string _coverUrl = "";
    private Bitmap? _coverBitmap;
    private bool _hasCover;
    private CancellationTokenSource? _coverCts;

    private string _title = "Fluid Cloud";
    private string _subtitle = "等待播放端接入";
    private string _lyricPrev = "";
    private string _lyricCur = "等待播放";
    private string _lyricNext = "";
    private bool _isPlaying;
    private double _progressPercent;
    private string _timeText = "";
    private string _classBadge = "";
    private bool _hasClassBadge;

    private PropertyChangedEventHandler? _propertyChanged;
    event PropertyChangedEventHandler? INotifyPropertyChanged.PropertyChanged
    {
        add => _propertyChanged += value;
        remove => _propertyChanged -= value;
    }

    public FluidComponent() : this(IAppHost.GetService<BridgeClient>())
    {
    }

    public FluidComponent(BridgeClient bridge)
    {
        _bridge = bridge;
        try
        {
            _pluginSettings = IAppHost.GetService<FluidPluginSettings>();
            if (_pluginSettings != null) _pluginSettings.PropertyChanged += OnPluginSettingsChanged;
        }
        catch { }
        InitializeComponent();
    }

    private void Visual_OnAttachedToVisualTree(object? sender, VisualTreeAttachmentEventArgs e)
    {
        _attached = true;
        try
        {
            var s = Settings;
            if (!ReferenceEquals(s, _subscribedSettings))
            {
                if (_subscribedSettings != null) _subscribedSettings.PropertyChanged -= OnSettingsChanged;
                _subscribedSettings = s;
                if (_subscribedSettings != null) _subscribedSettings.PropertyChanged += OnSettingsChanged;
            }
        }
        catch { }
        _bridge.Changed += OnBridgeChanged;
        UpdateFromBridge();
        NotifyAll();
        AttachClickRegion();
    }

    private void Visual_OnDetachedFromVisualTree(object? sender, VisualTreeAttachmentEventArgs e)
    {
        _attached = false;
        DetachClickRegion();
        _bridge.Changed -= OnBridgeChanged;
        if (_subscribedSettings != null)
        {
            _subscribedSettings.PropertyChanged -= OnSettingsChanged;
            _subscribedSettings = null;
        }
    }

    private void OnSettingsChanged(object? sender, PropertyChangedEventArgs e) => Dispatcher.UIThread.Post(NotifyAll);

    private void OnPluginSettingsChanged(object? sender, PropertyChangedEventArgs e)
    {
        if (e.PropertyName != nameof(FluidPluginSettings.EnableTopBarClick)) return;
        Dispatcher.UIThread.Post(() =>
        {
            if (_pluginSettings?.EnableTopBarClick ?? true)
            {
                if (_hostContentPresenter != null) _hostContentPresenter.IsHitTestVisible = true;
                ApplyClickRegion(true);
                _clickTimer?.Start();
            }
            else
            {
                if (_hostContentPresenter != null) _hostContentPresenter.IsHitTestVisible = false;
                _clickTimer?.Stop();
                RestoreClickThrough();
            }
        });
    }

    private void AttachClickRegion()
    {
        try
        {
            _hostWindow = TopLevel.GetTopLevel(this) as Window;
            if (_hostWindow == null || !(OperatingSystem.IsLinux() || OperatingSystem.IsWindows())) return;
            // ClassIsland 的组件列表项把内容宿主设为 IsHitTestVisible=False，并在下层铺透明 Border 拦截指针；
            // 仅在启用顶栏点击时单独放行本组件的宿主。
            for (var v = this.GetVisualParent(); v != null; v = v.GetVisualParent())
            {
                if (v is ContentPresenter cp && cp.Name == "PART_ContentPresenter" && cp.Parent is Panel p && p.Name == "RootPanel")
                {
                    _hostContentPresenter = cp;
                    cp.IsHitTestVisible = _pluginSettings?.EnableTopBarClick ?? true;
                    break;
                }
            }
            _hostWindow.LayoutUpdated += OnHostWindowLayoutUpdated;
            if (_pluginSettings?.EnableTopBarClick ?? true)
            {
                _clickTimer ??= new DispatcherTimer(TimeSpan.FromMilliseconds(400), DispatcherPriority.Background,
                    (_, _) => ApplyClickRegion(false));
                _clickTimer.Start();
                Dispatcher.UIThread.Post(() => ApplyClickRegion(true), DispatcherPriority.Background);
            }
        }
        catch { }
    }

    private void DetachClickRegion()
    {
        try
        {
            _clickTimer?.Stop();
            if (_hostWindow != null) _hostWindow.LayoutUpdated -= OnHostWindowLayoutUpdated;
            RestoreClickThrough();
            if (_hostContentPresenter != null) { _hostContentPresenter.IsHitTestVisible = false; _hostContentPresenter = null; }
            if (_xDisplay != 0)
            {
                XCloseDisplay(_xDisplay);
                _xDisplay = 0;
            }
            _hostWindow = null;
        }
        catch { }
    }

    private void OnHostWindowLayoutUpdated(object? sender, EventArgs e) => ApplyClickRegion(false);

    /// <summary>Linux 用 XFixes 把主窗口输入形状限制为组件矩形；Windows 调 ClassIsland 平台服务取消整窗穿透。</summary>
    private void ApplyClickRegion(bool force)
    {
        var win = _hostWindow;
        if (win == null || !_attached) return;
        if (!(_pluginSettings?.EnableTopBarClick ?? true)) return;
        if (OperatingSystem.IsLinux())
        {
            try
            {
                var handle = win.TryGetPlatformHandle()?.Handle ?? 0;
                var origin = this.TranslatePoint(new Point(0, 0), win);
                if (handle == 0 || origin == null) return;
                var w = (int)Math.Ceiling(Bounds.Width);
                var h = (int)Math.Ceiling(Bounds.Height);
                if (w <= 0 || h <= 0) return;
                if (_xDisplay == 0) _xDisplay = XOpenDisplay(null);
                if (_xDisplay == 0) return;
                var rect = new XRectangle { x = (short)Math.Max(0, origin.Value.X), y = (short)Math.Max(0, origin.Value.Y), width = (ushort)Math.Min(w, 32000), height = (ushort)Math.Min(h, 32000) };
                var region = XFixesCreateRegion(_xDisplay, new[] { rect }, 1);
                if (region == 0) return;
                XFixesSetWindowShapeRegion(_xDisplay, handle, 2, 0, 0, region);
                XFlush(_xDisplay);
                XFixesDestroyRegion(_xDisplay, region);
                _clickApplied = true;
            }
            catch { }
        }
        else if (OperatingSystem.IsWindows())
        {
            SetClassIslandClickThrough(false);
            _clickApplied = true;
        }
    }

    private void RestoreClickThrough()
    {
        if (!_clickApplied) return;
        try
        {
            if (OperatingSystem.IsLinux() && _xDisplay != 0 && _hostWindow != null)
            {
                var handle = _hostWindow.TryGetPlatformHandle()?.Handle ?? 0;
                if (handle != 0)
                {
                    var empty = XFixesCreateRegion(_xDisplay, null, 0);
                    if (empty != 0)
                    {
                        XFixesSetWindowShapeRegion(_xDisplay, handle, 2, 0, 0, empty);
                        XFlush(_xDisplay);
                        XFixesDestroyRegion(_xDisplay, empty);
                    }
                }
            }
            else if (OperatingSystem.IsWindows() && _hostWindow != null)
            {
                SetClassIslandClickThrough(true);
            }
        }
        catch { }
        _clickApplied = false;
    }

    private void SetClassIslandClickThrough(bool transparent)
    {
        try
        {
            var win = _hostWindow;
            if (win == null) return;
            var asm = AppDomain.CurrentDomain.GetAssemblies().FirstOrDefault(a => a.GetName().Name == "ClassIsland.Platforms.Abstractions");
            var psType = asm?.GetType("ClassIsland.Platforms.Abstraction.PlatformServices");
            var svc = psType?.GetProperty("WindowPlatformService", System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Static)?.GetValue(null);
            var enumType = asm?.GetType("ClassIsland.Platforms.Abstraction.Enums.WindowFeatures");
            if (svc == null || enumType == null) return;
            var method = svc.GetType().GetMethod("SetWindowFeature", new[] { typeof(TopLevel), enumType, typeof(bool) });
            method?.Invoke(svc, new[] { (object)win, Enum.ToObject(enumType, 1), (object)transparent });
        }
        catch { }
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct XRectangle
    {
        public short x;
        public short y;
        public ushort width;
        public ushort height;
    }

    [DllImport("libX11.so.6")] private static extern nint XOpenDisplay(string? display);
    [DllImport("libX11.so.6")] private static extern int XCloseDisplay(nint display);
    [DllImport("libX11.so.6")] private static extern int XFlush(nint display);
    [DllImport("libXfixes.so.3")] private static extern nint XFixesCreateRegion(nint display, XRectangle[]? rectangles, int nrectangles);
    [DllImport("libXfixes.so.3")] private static extern void XFixesSetWindowShapeRegion(nint display, nint window, int shapeKind, int xOff, int yOff, nint region);
    [DllImport("libXfixes.so.3")] private static extern void XFixesDestroyRegion(nint display, nint region);

    private void OnBridgeChanged(object? sender, EventArgs e)
    {
        if (!_attached) return;
        Dispatcher.UIThread.Post(UpdateFromBridge);
    }

    private void UpdateFromBridge()
    {
        var pb = _bridge.Playback;
        var lyric = pb.Lyric ?? new LyricState();
        var hasTrack = !string.IsNullOrWhiteSpace(pb.Title);
        _hasTrack = hasTrack;
        _title = hasTrack ? pb.Title.Trim() : "Fluid Cloud";
        _isPlaying = hasTrack && pb.Playing;
        var artist = string.IsNullOrWhiteSpace(pb.Artist) ? "未知歌手" : pb.Artist.Trim();
        _subtitle = hasTrack ? (_isPlaying ? artist : $"{artist} · 已暂停") : "等待播放端接入";

        if (hasTrack)
        {
            _lyricPrev = lyric.Prev ?? "";
            _lyricCur = !string.IsNullOrWhiteSpace(lyric.Cur) ? lyric.Cur : "♪ " + _title;
            _lyricNext = lyric.Next ?? "";
        }
        else
        {
            _lyricPrev = "";
            _lyricCur = "等待播放";
            _lyricNext = "";
        }

        _progressPercent = pb.Duration > 0 ? Math.Clamp(pb.Position / pb.Duration * 100.0, 0, 100) : 0;
        _timeText = hasTrack ? $"{Fmt(pb.Position)} / {Fmt(pb.Duration)}" : "";

        var cls = _bridge.Class;
        var badge = "";
        if (cls != null)
        {
            badge = cls.State switch
            {
                "class" => cls.Overrun > 0
                    ? $"拖堂 +{cls.Overrun}′"
                    : (string.IsNullOrWhiteSpace(cls.Subject) ? "上课中" : $"上课中 · {cls.Subject.Trim()}"),
                "break" => string.IsNullOrWhiteSpace(cls.NextSubject) ? "课间" : $"课间 · {cls.NextSubject.Trim()}",
                "school_end" => "已放学",
                _ => ""
            };
        }
        _classBadge = badge;
        _hasClassBadge = !string.IsNullOrEmpty(badge);

        var cover = pb.Cover ?? "";
        if (!string.Equals(cover, _coverUrl, StringComparison.Ordinal))
        {
            StartLoadCover(cover);
        }
        NotifyAll();
    }

    private static string Fmt(double sec)
    {
        if (double.IsNaN(sec) || double.IsInfinity(sec) || sec < 0) sec = 0;
        var t = TimeSpan.FromSeconds(sec);
        return t.TotalHours >= 1 ? $"{(int)t.TotalHours}:{t.Minutes:00}:{t.Seconds:00}" : $"{t.Minutes:00}:{t.Seconds:00}";
    }

    private async void StartLoadCover(string cover)
    {
        _coverUrl = cover;
        try { _coverCts?.Cancel(); } catch { }
        _coverCts?.Dispose();
        _coverCts = null;
        if (string.IsNullOrWhiteSpace(cover))
        {
            SetCover(null);
            return;
        }
        var full = cover.StartsWith("http", StringComparison.OrdinalIgnoreCase)
            ? cover
            : cover.StartsWith("/") ? "https://dodk3.github.io/tongziling-pro" + cover : "";
        if (string.IsNullOrEmpty(full))
        {
            SetCover(null);
            return;
        }
        var cts = new CancellationTokenSource();
        _coverCts = cts;
        try
        {
            var bytes = await Http.GetByteArrayAsync(full, cts.Token).ConfigureAwait(false);
            if (cts.IsCancellationRequested || bytes.Length == 0 || bytes.Length > 4 * 1024 * 1024) return;
            using var ms = new MemoryStream(bytes);
            var bmp = new Bitmap(ms);
            Dispatcher.UIThread.Post(() =>
            {
                if (_coverUrl == cover && !cts.IsCancellationRequested)
                {
                    SetCover(bmp);
                }
                else
                {
                    bmp.Dispose();
                }
            });
        }
        catch
        {
            // 封面加载失败时保留渐变占位
            if (!cts.IsCancellationRequested && _coverUrl == cover)
            {
                Dispatcher.UIThread.Post(() =>
                {
                    if (_coverUrl == cover) SetCover(null);
                });
            }
        }
    }

    private void SetCover(Bitmap? bmp)
    {
        var old = _coverBitmap;
        _coverBitmap = bmp;
        _hasCover = bmp != null;
        Notify(nameof(CoverBitmap));
        Notify(nameof(HasCover));
        if (old != null && !ReferenceEquals(old, bmp))
        {
            Dispatcher.UIThread.Post(() => { try { old.Dispose(); } catch { } }, DispatcherPriority.Background);
        }
    }

    private FluidComponentSettings? S
    {
        get
        {
            try { return Settings; } catch { return null; }
        }
    }

    public bool IsCapsule => (S?.StyleIndex ?? 1) == 0;
    public bool IsStandard => (S?.StyleIndex ?? 1) == 1;
    public bool IsStage => (S?.StyleIndex ?? 1) == 2;
    public bool IsCompact => IsCapsule || IsStandard;
    public double CoverSize => IsStage ? 30 : IsCapsule ? 22 : 28;
    public CornerRadius CoverRadius => new(IsStage ? 9 : IsCapsule ? 7 : 8);
    public bool ShowCoverCompact => IsCompact && (S?.ShowCover ?? true);
    public bool ShowLyricRow => IsStandard && (S?.ShowLyric ?? true);
    public bool ShowProgressCompact => IsStandard && (S?.ShowProgress ?? true);
    public bool ShowCompactCenter => IsStandard && _hasTrack && ((S?.ShowLyric ?? true) || (S?.ShowProgress ?? true));
    public bool ShowFullControls => IsStandard;
    public bool HasTrack => _hasTrack;
    public bool ShowLyricStage => IsStage && (S?.ShowLyric ?? true);
    public bool ShowProgressStage => IsStage && (S?.ShowProgress ?? true);
    public bool ShowProgressStageInfo => ShowProgressStage && !ShowLyricStage;
    public bool ShowProgressStageLyric => ShowProgressStage && ShowLyricStage;

    public string Title => _title;
    public string Subtitle => _subtitle;
    public string LyricPrev => _lyricPrev;
    public string LyricCur => _lyricCur;
    public string LyricNext => _lyricNext;
    public bool HasLyricPrev => !string.IsNullOrWhiteSpace(_lyricPrev);
    public bool HasLyricNext => !string.IsNullOrWhiteSpace(_lyricNext);
    public bool IsPlaying => _isPlaying;
    public bool IsNotPlaying => !_isPlaying;
    public double ProgressPercent => _progressPercent;
    public string TimeText => _timeText;
    public string ClassBadge => _classBadge;
    public bool HasClassBadge => _hasClassBadge;
    public Bitmap? CoverBitmap => _coverBitmap;
    public bool HasCover => _hasCover;

    private void OnPrevClick(object? sender, RoutedEventArgs e) => _bridge.SendCommand("prev");
    private void OnToggleClick(object? sender, RoutedEventArgs e) => _bridge.SendCommand("toggle");
    private void OnNextClick(object? sender, RoutedEventArgs e) => _bridge.SendCommand("next");

    private void NotifyAll()
    {
        Notify(nameof(IsCapsule));
        Notify(nameof(IsStandard));
        Notify(nameof(IsStage));
        Notify(nameof(IsCompact));
        Notify(nameof(CoverSize));
        Notify(nameof(CoverRadius));
        Notify(nameof(ShowCoverCompact));
        Notify(nameof(ShowLyricRow));
        Notify(nameof(ShowProgressCompact));
        Notify(nameof(ShowCompactCenter));
        Notify(nameof(HasTrack));
        Notify(nameof(ShowFullControls));
        Notify(nameof(ShowLyricStage));
        Notify(nameof(ShowProgressStage));
        Notify(nameof(ShowProgressStageInfo));
        Notify(nameof(ShowProgressStageLyric));
        Notify(nameof(Title));
        Notify(nameof(Subtitle));
        Notify(nameof(LyricPrev));
        Notify(nameof(LyricCur));
        Notify(nameof(LyricNext));
        Notify(nameof(HasLyricPrev));
        Notify(nameof(HasLyricNext));
        Notify(nameof(IsPlaying));
        Notify(nameof(IsNotPlaying));
        Notify(nameof(ProgressPercent));
        Notify(nameof(TimeText));
        Notify(nameof(ClassBadge));
        Notify(nameof(HasClassBadge));
        Notify(nameof(CoverBitmap));
        Notify(nameof(HasCover));
    }

    private void Notify([CallerMemberName] string? name = null)
        => _propertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
}
