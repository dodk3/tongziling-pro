using CommunityToolkit.Mvvm.ComponentModel;

namespace FluidCloud.Island.Models;

/// <summary>插件级设置：连接与课表联动。</summary>
public sealed class FluidPluginSettings : ObservableObject
{
    private string _bridgeUrl = "127.0.0.1:17890";
    private bool _autoPauseOnClass = true;
    private bool _autoResumeOnBreak = true;
    private bool _followOverrun = true;
    private bool _keepPlayingAfterSchool = true;
    private int _resumeDelayIndex = 1;
    private bool _autoLaunchBridge = true;
    private bool _enableTopBarClick = true;

    public string BridgeUrl
    {
        get => _bridgeUrl;
        set => SetProperty(ref _bridgeUrl, string.IsNullOrWhiteSpace(value) ? "127.0.0.1:17890" : value.Trim());
    }

    public bool AutoPauseOnClass
    {
        get => _autoPauseOnClass;
        set => SetProperty(ref _autoPauseOnClass, value);
    }

    public bool AutoResumeOnBreak
    {
        get => _autoResumeOnBreak;
        set => SetProperty(ref _autoResumeOnBreak, value);
    }

    public bool FollowOverrun
    {
        get => _followOverrun;
        set => SetProperty(ref _followOverrun, value);
    }

    public bool KeepPlayingAfterSchool
    {
        get => _keepPlayingAfterSchool;
        set => SetProperty(ref _keepPlayingAfterSchool, value);
    }

    /// <summary>0=0.5s, 1=1.2s, 2=2.0s</summary>
    public int ResumeDelayIndex
    {
        get => _resumeDelayIndex;
        set => SetProperty(ref _resumeDelayIndex, Math.Clamp(value, 0, 2));
    }

    public int ResumeDelayMs => ResumeDelayIndex switch { 0 => 500, 2 => 2000, _ => 1200 };

    public bool AutoLaunchBridge
    {
        get => _autoLaunchBridge;
        set => SetProperty(ref _autoLaunchBridge, value);
    }

    /// <summary>实验性：解除 ClassIsland 正常模式主窗口鼠标穿透，让顶栏组件按钮可点击。</summary>
    public bool EnableTopBarClick
    {
        get => _enableTopBarClick;
        set => SetProperty(ref _enableTopBarClick, value);
    }

    public string HostPort
    {
        get
        {
            var s = BridgeUrl.Replace("ws://", "").Replace("wss://", "").Replace("http://", "").Replace("https://", "").Split('/')[0].Trim();
            return string.IsNullOrWhiteSpace(s) ? "127.0.0.1:17890" : s;
        }
    }

    public Uri PluginWebSocketUri => new($"ws://{HostPort}/ws?role=plugin");
    public string HealthUrl => $"http://{HostPort}/health";
}
