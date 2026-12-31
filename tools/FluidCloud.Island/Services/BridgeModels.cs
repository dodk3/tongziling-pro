using System.Text.Json.Serialization;

namespace FluidCloud.Island.Services;

public sealed class LyricState
{
    [JsonPropertyName("prev")] public string Prev { get; set; } = "";
    [JsonPropertyName("cur")] public string Cur { get; set; } = "";
    [JsonPropertyName("next")] public string Next { get; set; } = "";
}

public sealed class PlaybackState
{
    [JsonPropertyName("title")] public string Title { get; set; } = "";
    [JsonPropertyName("artist")] public string Artist { get; set; } = "";
    [JsonPropertyName("cover")] public string Cover { get; set; } = "";
    [JsonPropertyName("playing")] public bool Playing { get; set; }
    [JsonPropertyName("position")] public double Position { get; set; }
    [JsonPropertyName("duration")] public double Duration { get; set; }
    [JsonPropertyName("trackId")] public string? TrackId { get; set; }
    [JsonPropertyName("source")] public string? Source { get; set; }
    [JsonPropertyName("volume")] public double Volume { get; set; }
    [JsonPropertyName("lyric")] public LyricState Lyric { get; set; } = new();
    [JsonPropertyName("updated")] public long Updated { get; set; }
}

public sealed class ClassState
{
    [JsonPropertyName("state")] public string State { get; set; } = "none";
    [JsonPropertyName("subject")] public string Subject { get; set; } = "";
    [JsonPropertyName("nextSubject")] public string NextSubject { get; set; } = "";
    [JsonPropertyName("lesson")] public string Lesson { get; set; } = "";
    [JsonPropertyName("teacher")] public string Teacher { get; set; } = "";
    [JsonPropertyName("startsAt")] public long StartsAt { get; set; }
    [JsonPropertyName("endsAt")] public long EndsAt { get; set; }
    [JsonPropertyName("endsIn")] public int EndsIn { get; set; }
    [JsonPropertyName("overrun")] public int Overrun { get; set; }
    [JsonPropertyName("updated")] public long Updated { get; set; }
}

public sealed class BridgeEnvelope
{
    [JsonPropertyName("type")] public string Type { get; set; } = "";
    [JsonPropertyName("role")] public string? Role { get; set; }
    [JsonPropertyName("version")] public string? Version { get; set; }
    [JsonPropertyName("action")] public string? Action { get; set; }
    [JsonPropertyName("value")] public System.Text.Json.JsonElement Value { get; set; }
    [JsonPropertyName("playback")] public PlaybackState? Playback { get; set; }
    [JsonPropertyName("class")] public ClassState? Class { get; set; }
}
