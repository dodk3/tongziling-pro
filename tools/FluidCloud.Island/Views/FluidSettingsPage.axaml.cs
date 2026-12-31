using System.ComponentModel;
using System.Runtime.CompilerServices;
using Avalonia.Interactivity;
using Avalonia.Threading;
using ClassIsland.Core.Abstractions.Controls;
using ClassIsland.Core.Attributes;
using ClassIsland.Shared;
using FluidCloud.Island.Models;
using FluidCloud.Island.Services;

namespace FluidCloud.Island.Views;

[SettingsPageInfo("fluidcloud.classisland.settings", "Fluid Cloud", "\uf001", "\uf001")]
public partial class FluidSettingsPage : SettingsPageBase, INotifyPropertyChanged
{
    private DispatcherTimer? _timer;

    public FluidPluginSettings Settings { get; }
    public BridgeClient Bridge { get; }

    private PropertyChangedEventHandler? _propertyChanged;
    event PropertyChangedEventHandler? INotifyPropertyChanged.PropertyChanged
    {
        add => _propertyChanged += value;
        remove => _propertyChanged -= value;
    }

    public FluidSettingsPage() : this(IAppHost.GetService<FluidPluginSettings>(), IAppHost.GetService<BridgeClient>())
    {
    }

    public FluidSettingsPage(FluidPluginSettings settings, BridgeClient bridge)
    {
        Settings = settings;
        Bridge = bridge;
        InitializeComponent();
        DataContext = this;
    }

    public string StatusText => Bridge.Connected
        ? "● 已连接，顶栏组件将同步播放状态"
        : (string.IsNullOrWhiteSpace(Bridge.LastError) ? "○ 未连接，等待 Pro 播放端或 Bridge 启动" : $"○ 未连接：{Bridge.LastError}");

    public string Endpoint => Bridge.Endpoint;

    private void OnLoaded(object? sender, RoutedEventArgs e)
    {
        _timer ??= new DispatcherTimer { Interval = TimeSpan.FromSeconds(1) };
        _timer.Tick -= OnTick;
        _timer.Tick += OnTick;
        _timer.Start();
        Refresh();
    }

    private void OnUnloaded(object? sender, RoutedEventArgs e)
    {
        _timer?.Stop();
    }

    private void OnTick(object? sender, EventArgs e) => Refresh();

    private void Refresh()
    {
        _propertyChanged?.Invoke(this, new PropertyChangedEventArgs(nameof(StatusText)));
        _propertyChanged?.Invoke(this, new PropertyChangedEventArgs(nameof(Endpoint)));
    }

    private void OnReconnectClick(object? sender, RoutedEventArgs e)
    {
        Bridge.Reconnect();
        Refresh();
    }
}
