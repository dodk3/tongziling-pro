using ClassIsland.Core.Abstractions.Services;
using ClassIsland.Shared.Enums;
using FluidCloud.Island.Models;

namespace FluidCloud.Island.Services;

/// <summary>
/// 订阅 ClassIsland LessonsService 的上下课事件，转换成 Bridge 的 class 状态，
/// 并按设置向播放端下发暂停 / 恢复命令。
/// </summary>
public sealed class LessonsWatcher : IDisposable
{
    private readonly ILessonsService _lessons;
    private readonly BridgeClient _bridge;
    private readonly FluidPluginSettings _settings;
    private System.Threading.Timer? _timer;
    private bool _resumeArmed;
    private bool _started;

    public LessonsWatcher(ILessonsService lessons, BridgeClient bridge, FluidPluginSettings settings)
    {
        _lessons = lessons;
        _bridge = bridge;
        _settings = settings;
    }

    public void Start()
    {
        if (_started) return;
        _started = true;
        _lessons.OnClass += LessonsOnClass;
        _lessons.OnBreakingTime += LessonsOnBreakingTime;
        _lessons.OnAfterSchool += LessonsOnAfterSchool;
        _lessons.PropertyChanged += LessonsOnPropertyChanged;
        _timer = new System.Threading.Timer(_ => Push(), null, 0, 1000);
        Push();
    }

    private void LessonsOnPropertyChanged(object? sender, System.ComponentModel.PropertyChangedEventArgs e)
    {
        Push();
    }

    private void LessonsOnClass(object? sender, EventArgs e)
    {
        // 上课前若正在播放，记下来，课间只恢复这种情况；用户自己暂停的不自动播放
        _resumeArmed = _bridge.Playback.Playing;
        if (_settings.AutoPauseOnClass)
        {
            _bridge.SendCommand("pause");
        }
        Push();
    }

    private void LessonsOnBreakingTime(object? sender, EventArgs e)
    {
        if (_settings.AutoResumeOnBreak && _resumeArmed)
        {
            _resumeArmed = false;
            var delay = _settings.ResumeDelayMs;
            _ = Task.Run(async () =>
            {
                try
                {
                    await Task.Delay(delay).ConfigureAwait(false);
                    if (_lessons.CurrentState == TimeState.Breaking || _lessons.CurrentState == TimeState.PrepareOnClass)
                    {
                        _bridge.SendCommand("play");
                    }
                }
                catch { }
            });
        }
        else if (!_settings.AutoResumeOnBreak)
        {
            _resumeArmed = false;
        }
        Push();
    }

    private void LessonsOnAfterSchool(object? sender, EventArgs e)
    {
        _resumeArmed = false;
        if (!_settings.KeepPlayingAfterSchool)
        {
            _bridge.SendCommand("pause");
        }
        Push();
    }

    private void Push()
    {
        try
        {
            var state = _lessons.CurrentState;
            var item = _lessons.CurrentTimeLayoutItem;
            var subject = _lessons.CurrentSubject;
            var next = _lessons.NextClassSubject;

            var st = state switch
            {
                TimeState.OnClass => "class",
                TimeState.Breaking => "break",
                TimeState.PrepareOnClass => "break",
                TimeState.AfterSchool => "school_end",
                _ => "none"
            };

            var now = DateTime.Now;
            var start = DateTime.Today.Add(item.StartTime);
            var end = DateTime.Today.Add(item.EndTime);
            var endsIn = state == TimeState.OnClass
                ? (int)Math.Max(0, _lessons.OnClassLeftTime.TotalSeconds)
                : state == TimeState.Breaking
                    ? (int)Math.Max(0, _lessons.OnBreakingTimeLeftTime.TotalSeconds)
                    : 0;
            var overrun = 0;
            if (_settings.FollowOverrun && state == TimeState.OnClass && end > start && now > end)
            {
                overrun = (int)Math.Ceiling((now - end).TotalMinutes);
                endsIn = 0;
            }

            var cs = new ClassState
            {
                State = st,
                Subject = subject?.Name ?? "",
                NextSubject = next?.Name ?? "",
                Teacher = subject?.TeacherName ?? "",
                Lesson = item.StartTime != TimeSpan.Zero && item.EndTime != TimeSpan.Zero
                    ? $"{item.StartTime:hh\\:mm}-{item.EndTime:hh\\:mm}"
                    : "",
                StartsAt = item.StartTime != TimeSpan.Zero ? new DateTimeOffset(start).ToUnixTimeSeconds() : 0,
                EndsAt = item.EndTime != TimeSpan.Zero ? new DateTimeOffset(end).ToUnixTimeSeconds() : 0,
                EndsIn = endsIn,
                Overrun = overrun,
                Updated = DateTimeOffset.Now.ToUnixTimeMilliseconds()
            };
            _bridge.SendClass(cs);
        }
        catch
        {
            // ClassIsland 在切换课表时可能短暂抛空引用，忽略并等下一拍
        }
    }

    public void Dispose()
    {
        if (!_started) return;
        _started = false;
        _lessons.OnClass -= LessonsOnClass;
        _lessons.OnBreakingTime -= LessonsOnBreakingTime;
        _lessons.OnAfterSchool -= LessonsOnAfterSchool;
        _lessons.PropertyChanged -= LessonsOnPropertyChanged;
        _timer?.Dispose();
        _timer = null;
    }
}
