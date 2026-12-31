/* Fluid Cloud Pro · ClassIsland 本机 Bridge 播放端接入
 * 自动连接 ws://127.0.0.1:17890/ws?role=player，上报歌曲/歌词/进度/播放状态，
 * 接收 ClassIsland 插件与本地控制台发来的 play/pause/toggle/next/prev/seek/volume 命令。
 * 不阻塞播放：Bridge 不存在或连接失败时静默重试。
 */
(function (w) {
  'use strict';
  if (w.FluidBridge && w.FluidBridge.__installed) return;

  var HOST = '127.0.0.1:17890';
  var WS_URL = 'ws://' + HOST + '/ws?role=player';
  var ws = null;
  var connected = false;
  var stopped = false;
  var retry = 0;
  var retryTimer = null;
  var heartbeat = null;
  var sendTimer = null;
  var lastSend = 0;
  var lastLyricFor = '';
  var lyricLines = [];
  var classState = null;
  var lastError = '';

  function getApp() { return w.App || null; }
  function audioEl() {
    var A = getApp();
    return (A && A.audio) || w.audio || null;
  }

  function buildLyric(t) {
    var A = getApp();
    if (!A || typeof A.lyric !== 'function') return { prev: '', cur: '', next: '' };
    var song = A.current ? A.current() : null;
    var key = song ? String(song.id || '') + '|' + String(song.src || '') + '|' + String(song.name || '') : '';
    var raw = A.lyric() || [];
    if (key !== lastLyricFor || !lyricLines.length) {
      lastLyricFor = key;
      lyricLines = [];
      if (Array.isArray(raw)) {
        for (var i = 0; i < raw.length; i++) {
          var it = raw[i];
          if (!it) continue;
          var txt = String(it.s == null ? '' : it.s).replace(/\s+/g, ' ').trim();
          if (!txt) continue;
          var tt = Number(it.t);
          if (!isFinite(tt)) tt = 0;
          lyricLines.push({ t: tt, s: txt });
        }
        lyricLines.sort(function (a, b) { return a.t - b.t; });
      }
    }
    var n = lyricLines.length;
    if (!n) return { prev: '', cur: '', next: '' };
    var idx = -1;
    for (var j = 0; j < n; j++) {
      if (lyricLines[j].t <= t + 0.15) idx = j; else break;
    }
    if (idx < 0) {
      return { prev: '', cur: lyricLines[0].s, next: n > 1 ? lyricLines[1].s : '' };
    }
    return {
      prev: idx > 0 ? lyricLines[idx - 1].s : '',
      cur: lyricLines[idx].s,
      next: idx + 1 < n ? lyricLines[idx + 1].s : ''
    };
  }

  function buildState() {
    var A = getApp();
    var a = audioEl();
    var song = (A && typeof A.current === 'function' && A.current()) || {};
    var S = (A && A.S) || {};
    var duration = 0;
    var position = 0;
    try {
      duration = (a && isFinite(a.duration) && a.duration > 0) ? a.duration : 0;
      position = (a && isFinite(a.currentTime) && a.currentTime > 0) ? a.currentTime : 0;
    } catch (e) {}
    if (S.trial && S.cap) {
      duration = Number(S.cap) || 30;
      position = Math.max(0, Math.min(position, duration));
    }
    if (!duration && song && song.dur) duration = Number(song.dur) || 0;
    var playing = false;
    if (song && song.name && a) {
      try { playing = !a.paused && !a.ended && !!a.src; } catch (e2) {}
      if (S.trialEnded) playing = false;
    }
    var vol = 1;
    try { vol = (a && typeof a.volume === 'number') ? a.volume : (S.vol != null ? Number(S.vol) : 1); } catch (e3) {}
    var lyr = buildLyric(position);
    var cover = song.cover || song.pic || '';
    if (cover && !/^(https?:|data:|\/)/i.test(cover)) {
      try { cover = new URL(cover, location.href).href; } catch (e4) {}
    }
    return {
      title: String(song.name || song.title || ''),
      artist: String(song.artist || song.singer || ''),
      cover: cover,
      playing: !!playing,
      position: Math.round(position * 100) / 100,
      duration: Math.round(duration * 100) / 100,
      trackId: song.id != null ? String(song.id) : '',
      source: song.src || '',
      volume: Math.round(vol * 1000) / 1000,
      lyric: lyr,
      updated: Date.now()
    };
  }

  function sendNow() {
    if (!ws || ws.readyState !== 1) return;
    try {
      ws.send(JSON.stringify({ type: 'state', playback: buildState() }));
      lastSend = Date.now();
    } catch (e) {}
  }

  function scheduleSend(delay) {
    if (sendTimer) return;
    var wait = delay == null ? 220 : delay;
    var since = Date.now() - lastSend;
    if (since >= wait) {
      sendNow();
      return;
    }
    sendTimer = setTimeout(function () {
      sendTimer = null;
      sendNow();
    }, wait - since);
  }

  function handleCommand(msg) {
    var A = getApp();
    if (!A) return;
    var a = audioEl();
    var act = String(msg.action || '').toLowerCase();
    var val = msg.value;
    if (act === 'play') {
      if (a && a.paused) A.toggle();
      else if (a && !a.src) A.toggle();
    } else if (act === 'pause') {
      if (a && !a.paused) A.toggle();
    } else if (act === 'toggle') {
      A.toggle();
    } else if (act === 'next') {
      if (typeof A.next === 'function') A.next(false);
    } else if (act === 'prev') {
      if (typeof A.prev === 'function') A.prev();
    } else if (act === 'seek') {
      var t = Number(val);
      if (isFinite(t) && typeof A.setSeek === 'function') A.setSeek(t);
    } else if (act === 'volume') {
      var v = Number(val);
      if (isFinite(v)) {
        if (v > 1) v = v / 100;
        if (typeof A.setVol === 'function') A.setVol(Math.max(0, Math.min(1, v)));
      }
    }
    setTimeout(function () { sendNow(); }, 260);
  }

  function handleMessage(ev) {
    var msg;
    try { msg = JSON.parse(String(ev.data || '')); } catch (e) { return; }
    if (!msg || !msg.type) return;
    if (msg.type === 'snapshot') {
      classState = msg.class || null;
    } else if (msg.type === 'class') {
      classState = msg.class || null;
    } else if (msg.type === 'command') {
      handleCommand(msg);
    }
  }

  function connect() {
    if (stopped) return;
    if (ws && (ws.readyState === 0 || ws.readyState === 1)) return;
    var sock;
    try {
      sock = new WebSocket(WS_URL);
    } catch (e) {
      lastError = String(e && e.message || e);
      scheduleRetry();
      return;
    }
    ws = sock;
    sock.onopen = function () {
      if (ws !== sock) return;
      connected = true;
      retry = 0;
      lastError = '';
      try {
        sock.send(JSON.stringify({ type: 'hello', role: 'player', version: '1.0.0' }));
      } catch (e) {}
      sendNow();
      if (w.FluidBridge) w.FluidBridge.connected = true;
    };
    sock.onmessage = handleMessage;
    sock.onclose = function () {
      if (ws !== sock) return;
      connected = false;
      ws = null;
      if (w.FluidBridge) w.FluidBridge.connected = false;
      scheduleRetry();
    };
    sock.onerror = function () {
      lastError = 'bridge-unreachable';
      try { sock.close(); } catch (e) {}
    };
  }

  function scheduleRetry() {
    if (stopped || retryTimer) return;
    retry = Math.min(retry + 1, 6);
    var delay = Math.min(30000, 1800 * Math.pow(1.55, retry - 1));
    retryTimer = setTimeout(function () {
      retryTimer = null;
      connect();
    }, delay);
  }

  function bindApp() {
    var A = getApp();
    if (!A || typeof A.on !== 'function' || A.__fluidBridgeBound) return;
    A.__fluidBridgeBound = true;
    var immediate = function () { scheduleSend(0); };
    var soft = function () { scheduleSend(180); };
    ['song', 'playing', 'meta', 'lyric', 'lyricsub', 'vol', 'needtap', 'trialend', 'error', 'loop', 'looplimit', 'loopcount'].forEach(function (ev) {
      try { A.on(ev, immediate); } catch (e) {}
    });
    try { A.on('time', soft); } catch (e2) {}
  }

  function startHeartbeat() {
    if (heartbeat) return;
    heartbeat = setInterval(function () {
      bindApp();
      if (connected) scheduleSend(600);
      else if (!ws && !retryTimer) connect();
    }, 1000);
  }

  function start() {
    stopped = false;
    bindApp();
    startHeartbeat();
    connect();
  }

  function stop() {
    stopped = true;
    if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
    if (heartbeat) { clearInterval(heartbeat); heartbeat = null; }
    if (sendTimer) { clearTimeout(sendTimer); sendTimer = null; }
    try { if (ws) ws.close(); } catch (e) {}
    ws = null;
    connected = false;
  }

  w.FluidBridge = {
    __installed: true,
    get connected() { return connected; },
    set connected(v) { connected = !!v; },
    get endpoint() { return WS_URL; },
    get lastError() { return lastError; },
    get classState() { return classState; },
    connect: connect,
    disconnect: stop,
    reconnect: function () { stop(); start(); },
    sendState: sendNow,
    buildState: buildState
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
  w.addEventListener('online', function () { if (!stopped) connect(); });
})(window);
