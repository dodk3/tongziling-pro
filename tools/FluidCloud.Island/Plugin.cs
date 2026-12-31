using System.IO;
using ClassIsland.Core;
using ClassIsland.Core.Abstractions;
using ClassIsland.Core.Attributes;
using ClassIsland.Core.Extensions.Registry;
using ClassIsland.Shared.Helpers;
using FluidCloud.Island.Controls;
using FluidCloud.Island.Models;
using FluidCloud.Island.Services;
using FluidCloud.Island.Views;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

namespace FluidCloud.Island;

[PluginEntrance]
public sealed class FluidPlugin : PluginBase
{
    public FluidPluginSettings Settings { get; private set; } = new();

    private string _settingsPath = "";

    public override void Initialize(HostBuilderContext context, IServiceCollection services)
    {
        Directory.CreateDirectory(PluginConfigFolder);
        _settingsPath = Path.Combine(PluginConfigFolder, "Settings.json");
        Settings = ConfigureFileHelper.LoadConfig<FluidPluginSettings>(_settingsPath);
        Settings.PropertyChanged += (_, _) => SaveSettings();

        services.AddSingleton(Settings);
        services.AddSingleton<BridgeClient>();
        services.AddSingleton<LessonsWatcher>();
        services.AddHostedService<FluidHostedService>();
        services.AddComponent<FluidComponent, FluidComponentSettingsControl>();
        services.AddSettingsPage<FluidSettingsPage>();
    }

    private void SaveSettings()
    {
        try
        {
            if (!string.IsNullOrEmpty(_settingsPath))
                ConfigureFileHelper.SaveConfig(_settingsPath, Settings);
        }
        catch
        {
            // 保存失败不影响运行
        }
    }
}
