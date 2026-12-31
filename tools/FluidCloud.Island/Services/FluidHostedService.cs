using System.Diagnostics;
using FluidCloud.Island.Models;
using Microsoft.Extensions.Hosting;

namespace FluidCloud.Island.Services;

/// <summary>
/// 插件启动时拉起 Bridge 连接与课表监听；本机 Bridge 不存在时尝试自动启动随插件附带的二进制。
/// </summary>
public sealed class FluidHostedService : IHostedService, IDisposable
{
    private readonly BridgeClient _bridge;
    private readonly LessonsWatcher _watcher;
    private readonly FluidPluginSettings _settings;
    private CancellationTokenSource? _watchdogCts;
    private DateTime _lastLaunch = DateTime.MinValue;

    public FluidHostedService(BridgeClient bridge, LessonsWatcher watcher, FluidPluginSettings settings)
    {
        _bridge = bridge;
        _watcher = watcher;
        _settings = settings;
    }

    public Task StartAsync(CancellationToken cancellationToken)
    {
        _bridge.Start();
        _watcher.Start();
        _watchdogCts = new CancellationTokenSource();
        _ = Task.Run(() => WatchdogAsync(_watchdogCts.Token));
        return Task.CompletedTask;
    }

    private async Task WatchdogAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            try
            {
                await Task.Delay(4000, ct).ConfigureAwait(false);
                if (!_settings.AutoLaunchBridge || _bridge.Connected) continue;
                if ((DateTime.Now - _lastLaunch).TotalSeconds < 18) continue;
                var exe = FindBridgeExecutable();
                if (exe == null) continue;
                _lastLaunch = DateTime.Now;
                var psi = new ProcessStartInfo
                {
                    FileName = exe,
                    Arguments = $"--addr {_settings.HostPort}",
                    UseShellExecute = false,
                    CreateNoWindow = true,
                    WorkingDirectory = Path.GetDirectoryName(exe) ?? ""
                };
                try { Process.Start(psi); } catch { }
            }
            catch (OperationCanceledException) { return; }
            catch { }
        }
    }

    private static string? FindBridgeExecutable()
    {
        var dirs = new List<string>();
        try { dirs.Add(AppContext.BaseDirectory); } catch { }
        try
        {
            var loc = typeof(FluidHostedService).Assembly.Location;
            if (!string.IsNullOrEmpty(loc)) dirs.Add(Path.GetDirectoryName(loc)!);
        }
        catch { }
        var names = OperatingSystem.IsWindows()
            ? new[] { "fluid-bridge-windows-amd64.exe", "fluid-bridge.exe", "FluidBridge.exe" }
            : new[] { "fluid-bridge-linux-amd64", "fluid-bridge", "fluid-bridge-osx" };
        foreach (var d in dirs.Where(Directory.Exists))
        {
            foreach (var n in names)
            {
                var p = Path.Combine(d, n);
                if (File.Exists(p)) return p;
            }
        }
        return null;
    }

    public Task StopAsync(CancellationToken cancellationToken)
    {
        try { _watchdogCts?.Cancel(); } catch { }
        _watcher.Dispose();
        _bridge.Dispose();
        return Task.CompletedTask;
    }

    public void Dispose()
    {
        _watchdogCts?.Dispose();
        _watcher.Dispose();
        _bridge.Dispose();
    }
}
