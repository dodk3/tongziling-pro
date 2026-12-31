using System.Net.WebSockets;
using System.Text;
using System.Text.Json;
using FluidCloud.Island.Models;

namespace FluidCloud.Island.Services;

/// <summary>
/// 本机 Fluid Bridge WebSocket 客户端。自动重连，向插件与网页播放端广播/转发状态。
/// </summary>
public sealed class BridgeClient : IDisposable
{
    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private readonly FluidPluginSettings _settings;
    private readonly SemaphoreSlim _sendLock = new(1, 1);
    private readonly object _lifeLock = new();
    private ClientWebSocket? _ws;
    private CancellationTokenSource? _cts;
    private volatile bool _connected;
    private volatile bool _disposed;

    private PlaybackState _playback = new();
    private ClassState _class = new() { State = "none" };

    public event EventHandler? Changed;

    public BridgeClient(FluidPluginSettings settings)
    {
        _settings = settings;
    }

    public PlaybackState Playback => _playback;
    public ClassState Class => _class;
    public bool Connected => _connected;
    public string LastError { get; private set; } = "";
    public string Endpoint => _settings.PluginWebSocketUri.ToString();

    public void Start()
    {
        lock (_lifeLock)
        {
            if (_cts != null || _disposed) return;
            _cts = new CancellationTokenSource();
            _ = Task.Run(() => RunLoopAsync(_cts.Token));
        }
    }

    public void Reconnect()
    {
        lock (_lifeLock)
        {
            try { _cts?.Cancel(); } catch { }
            try { _ws?.Abort(); } catch { }
            _cts?.Dispose();
            _cts = new CancellationTokenSource();
            var token = _cts.Token;
            _ = Task.Run(() => RunLoopAsync(token));
        }
    }

    private void SetConnection(bool connected, string? error = null)
    {
        if (error != null) LastError = error;
        if (_connected == connected && error == null) return;
        _connected = connected;
        RaiseChanged();
    }

    private void RaiseChanged()
    {
        try { Changed?.Invoke(this, EventArgs.Empty); } catch { }
    }

    private async Task RunLoopAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested && !_disposed)
        {
            var ws = new ClientWebSocket();
            ws.Options.KeepAliveInterval = TimeSpan.FromSeconds(15);
            try
            {
                using var connectCts = CancellationTokenSource.CreateLinkedTokenSource(ct);
                connectCts.CancelAfter(TimeSpan.FromSeconds(4));
                await ws.ConnectAsync(_settings.PluginWebSocketUri, connectCts.Token).ConfigureAwait(false);
                lock (_lifeLock) { _ws = ws; }
                bool expected = !_disposed;
                SetConnection(true, "");
                await SendRawAsync(ws, new { type = "hello", role = "plugin", version = "1.0.0" }, ct).ConfigureAwait(false);

                var buffer = new byte[64 * 1024];
                while (ws.State == WebSocketState.Open && !ct.IsCancellationRequested)
                {
                    using var mem = new MemoryStream();
                    WebSocketReceiveResult res;
                    do
                    {
                        res = await ws.ReceiveAsync(new ArraySegment<byte>(buffer), ct).ConfigureAwait(false);
                        if (res.MessageType == WebSocketMessageType.Close)
                        {
                            goto done;
                        }
                        if (res.Count > 0) mem.Write(buffer, 0, res.Count);
                    } while (!res.EndOfMessage);

                    if (mem.Length == 0) continue;
                    var text = Encoding.UTF8.GetString(mem.ToArray());
                    HandleMessage(text);
                }
            }
            catch (OperationCanceledException)
            {
                // 正常取消 / 连接超时
            }
            catch (Exception ex)
            {
                LastError = ex.Message;
            }
        done:
            try
            {
                if (ws.State == WebSocketState.Open)
                {
                    using var closeCts = new CancellationTokenSource(800);
                    await ws.CloseAsync(WebSocketCloseStatus.NormalClosure, "bye", closeCts.Token).ConfigureAwait(false);
                }
            }
            catch { }
            ws.Dispose();
            lock (_lifeLock)
            {
                if (ReferenceEquals(_ws, ws)) _ws = null;
            }
            if (!ct.IsCancellationRequested) SetConnection(false);
            try { await Task.Delay(2500, ct).ConfigureAwait(false); } catch { return; }
        }
    }

    private void HandleMessage(string text)
    {
        try
        {
            var env = JsonSerializer.Deserialize<BridgeEnvelope>(text, JsonOpts);
            if (env == null) return;
            switch (env.Type)
            {
                case "snapshot":
                    _playback = env.Playback ?? new PlaybackState();
                    _class = env.Class ?? new ClassState { State = "none" };
                    RaiseChanged();
                    break;
                case "state":
                    if (env.Playback != null)
                    {
                        _playback = env.Playback;
                        RaiseChanged();
                    }
                    break;
                case "class":
                    if (env.Class != null)
                    {
                        _class = env.Class;
                        RaiseChanged();
                    }
                    break;
            }
        }
        catch
        {
            // 忽略无法解析的广播
        }
    }

    public void SendCommand(string action, object? value = null)
    {
        SendAsync(new { type = "command", action, value });
    }

    public void SendClass(ClassState state)
    {
        SendAsync(new { type = "class", @class = state });
    }

    private void SendAsync(object envelope)
    {
        var ws = _ws;
        if (ws == null || ws.State != WebSocketState.Open) return;
        var bytes = JsonSerializer.SerializeToUtf8Bytes(envelope, JsonOpts);
        _ = Task.Run(async () =>
        {
            try
            {
                await SendBytesAsync(ws, bytes, CancellationToken.None).ConfigureAwait(false);
            }
            catch { }
        });
    }

    private async Task SendRawAsync(ClientWebSocket ws, object envelope, CancellationToken ct)
    {
        var bytes = JsonSerializer.SerializeToUtf8Bytes(envelope, JsonOpts);
        await SendBytesAsync(ws, bytes, ct).ConfigureAwait(false);
    }

    private async Task SendBytesAsync(ClientWebSocket ws, byte[] bytes, CancellationToken ct)
    {
        await _sendLock.WaitAsync(ct).ConfigureAwait(false);
        try
        {
            await ws.SendAsync(new ArraySegment<byte>(bytes), WebSocketMessageType.Text, true, ct).ConfigureAwait(false);
        }
        finally
        {
            _sendLock.Release();
        }
    }

    public void Dispose()
    {
        if (_disposed) return;
        _disposed = true;
        lock (_lifeLock)
        {
            try { _cts?.Cancel(); } catch { }
            try { _ws?.Abort(); } catch { }
            _cts?.Dispose();
            _cts = null;
        }
    }
}
