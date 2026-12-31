using CommunityToolkit.Mvvm.ComponentModel;

namespace FluidCloud.Island.Models;

/// <summary>单个主界面组件的设置：样式与显示内容。</summary>
public sealed class FluidComponentSettings : ObservableObject
{
    private int _styleIndex = 1; // 0 胶囊 / 1 标准 / 2 舞台
    private bool _showCover = true;
    private bool _showLyric = true;
    private bool _showProgress = true;
    private bool _alwaysShowControls = true;

    public int StyleIndex
    {
        get => _styleIndex;
        set => SetProperty(ref _styleIndex, Math.Clamp(value, 0, 2));
    }

    public bool ShowCover
    {
        get => _showCover;
        set => SetProperty(ref _showCover, value);
    }

    public bool ShowLyric
    {
        get => _showLyric;
        set => SetProperty(ref _showLyric, value);
    }

    public bool ShowProgress
    {
        get => _showProgress;
        set => SetProperty(ref _showProgress, value);
    }

    public bool AlwaysShowControls
    {
        get => _alwaysShowControls;
        set => SetProperty(ref _alwaysShowControls, value);
    }
}
