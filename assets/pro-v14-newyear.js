/* ==========================================================================
   Fluid Cloud PRO · V14.0「2027 十五幕跨年剧场」
   仅 Pro：首页入口卡 + 推荐横滑 + 十五幕大厅 + 15 个可交互活动。
   全部活动直接开放，无锁定。
   不改登录、搜索、播放器与任何后端逻辑。
   ========================================================================== */
(function () {
  'use strict';
  if (document.documentElement.dataset.skin !== 'pro') return;

  var STATE_KEY = 'fcPro14.ny.v1';
  var state = { visited: {}, wish: null, fortune: [0, 1, 2, 3, 4, 5, 6], cities: ['舟山'] };
  try {
    var raw = localStorage.getItem(STATE_KEY);
    if (raw) {
      var saved = JSON.parse(raw);
      if (saved && typeof saved === 'object') {
        state.visited = saved.visited && typeof saved.visited === 'object' ? saved.visited : {};
        state.wish = saved.wish || null;
        state.fortune = Array.isArray(saved.fortune) ? saved.fortune : state.fortune;
        state.cities = Array.isArray(saved.cities) && saved.cities.length ? saved.cities : state.cities;
      }
    }
  } catch (e) {}
  function saveState() {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  var CHS = ['全部', '序章', '回声', '舞台', '玩法', '压轴'];
  var ACTS = [
    { id: 1, ch: '序章', time: '01.01 · 20:00', glyph: '烟', title: '烟花交响厅', sub: '四段配乐，点按夜空亲手燃放烟花。', lead: '把一整年的心跳，交给今晚的夜空。', desc: '四段原创配乐对应四种烟花形态，点按画布即可亲手燃放。今夜的天空，由你来指挥。', c1: '#ff6b4a', c2: '#ffb15c' },
    { id: 2, ch: '序章', time: '01.01 · 23:59', glyph: '10', title: '十秒倒数共创', sub: '和 128,406 人一起跨过最后十秒。', lead: '和 128,406 人一起，跨过最后十秒。', desc: '点击开始，全球实时倒数；归零那一刻，写下你的 2027 新年快乐。', c1: '#ff5c8a', c2: '#ff8a5c' },
    { id: 3, ch: '序章', time: '01.01 · 20:30', glyph: '城', title: '城市烟花地图', sub: '点亮六座城市，生成跨年地图海报。', lead: '六座城市，在同一片夜空下点亮。', desc: '从舟山出发，点亮上海、北京、成都、东京、纽约；六城全亮后生成你的跨年地图海报。', c1: '#4b5cff', c2: '#a78bfa' },
    { id: 4, ch: '回声', time: '01.01 · 21:00', glyph: '影', title: '年度声音电影', sub: '春夏秋冬，一部 32 秒的声音电影。', lead: '春夏秋冬，一部只属于你的 32 秒电影。', desc: '四幕年度记忆与四句台词，播放预告片，回看这一年的声音蒙太奇。', c1: '#c24b6a', c2: '#ff9a5c' },
    { id: 5, ch: '回声', time: '01.01 · 21:30', glyph: '格', title: '听歌人格 2027', sub: '四种状态，解锁你的 2027 听歌人格。', lead: '四种状态，解锁你的 2027 听歌人格。', desc: '选择深夜、通勤、海边或雨天，看看音乐把你塑造成了哪一种人。', c1: '#7b5cff', c2: '#ff6b9d' },
    { id: 6, ch: '回声', time: '01.01 · 22:00', glyph: '胶', title: '年度黑胶唱片', sub: '三种碟片配色，生成专属编号黑胶。', lead: '把 2026 的心跳，压进一张黑胶。', desc: '三种碟片配色，生成你的专属编号唱片，让这一年继续旋转。', c1: '#a45cff', c2: '#ffb15c' },
    { id: 7, ch: '舞台', time: '01.01 · 22:30', glyph: '串', title: 'AI 跨年串烧', sub: '六段高光，自动完成节拍过渡。', lead: '六段高光，一首只属于你的 2027 串烧。', desc: 'AI 从你这一年的循环里挑出六段旋律，自动完成节拍过渡。', c1: '#ff6b4a', c2: '#8f7bff' },
    { id: 8, ch: '舞台', time: '01.01 · 22:40', glyph: '签', title: '歌词星光签', sub: '抽取一句星光歌词，收藏跨年签。', lead: '今晚的歌词，会替你写下答案。', desc: '从四句星光歌词里抽取一句，收藏成你的跨年签。', c1: '#3b4cc0', c2: '#a78bfa' },
    { id: 9, ch: '舞台', time: '01.01 · 23:00', glyph: '双', title: '双人同步听', sub: '创建房间码，同一秒听同一首歌。', lead: '跨年夜，把同一首歌同步给另一个人。', desc: '创建房间码，邀请好友加入，同一首歌、同一秒、同一种心跳。', c1: '#ff5c8a', c2: '#7c6cff' },
    { id: 10, ch: '玩法', time: '01.01 · 全天', glyph: '福', title: '集福签 · 十五运', sub: '集齐十五枚福签，点亮 2027 徽章。', lead: '十五枚福签，集齐一整年的好运气。', desc: '福、乐、星、安、顺、喜、暖、光、愿、春、风、海、梦、圆、新。集齐十五枚点亮 2027 徽章。', c1: '#ff7a4a', c2: '#ffb15c' },
    { id: 11, ch: '玩法', time: '01.01 · 20:00', glyph: '灯', title: '听歌走马灯', sub: '转一转，抽取 2027 开年 BGM。', lead: '转一转，看看 2027 的开年 BGM。', desc: '六首歌，六种开年气场，转盘停下那一刻就是你的新年第一首。', c1: '#ffb15c', c2: '#ff5c8a' },
    { id: 12, ch: '玩法', time: '01.01 · 21:00', glyph: '盒', title: '跨年盲盒歌单', sub: '三只盲盒，拆开四首歌与一句寄语。', lead: '三只盲盒，拆开你的跨年歌单。', desc: '每一只盲盒里藏着四首歌和一句寄语，拆完可以换一批。', c1: '#8f5cff', c2: '#ff6b8b' },
    { id: 13, ch: '压轴', time: '01.01 · 23:30', glyph: '电', title: '全球跨年电台', sub: '五城电台，跟着时区绕地球一圈。', lead: '从舟山出发，跟着时区绕地球一圈。', desc: '五座城市的跨年电台，实时本地时间与 DJ 口播，让 2027 提前或延后到来。', c1: '#3f5cff', c2: '#ff5c8a' },
    { id: 14, ch: '压轴', time: '01.01 · 23:50', glyph: '愿', title: '新年愿望唱片', sub: '写下愿望，封进 2027 的唱片里。', lead: '写一句愿望，封进 2027 的唱片里。', desc: '不超过 28 个字，选择解锁日期，生成愿望编号封存。', c1: '#7e3fff', c2: '#ff6b6b' },
    { id: 15, ch: '压轴', time: '01.01 · 00:00', glyph: '场', title: 'Pro 虚拟跨年现场', sub: '十二万人一起站在舞台前。', lead: '今晚，十二万人一起站在舞台前。', desc: 'Pro 专属虚拟现场：三首演出曲目、实时灯光、人群均衡器，送出一颗心。', c1: '#ff4b6a', c2: '#7b3fff' }
  ];
  var ACT_MAP = {};
  ACTS.forEach(function (a) { ACT_MAP[a.id] = a; });

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function rnd4() { return String(Math.floor(1000 + Math.random() * 9000)); }
  var toastTimer = 0;
  function toast(msg) {
    var t = $('#p14Toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'p14Toast';
      t.className = 'p14-toast';
      t.setAttribute('role', 'status');
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('on'); }, 2100);
  }

  /* ================== 首页入口与横滑 ================== */
  function ensureHome() {
    var home = document.getElementById('v-home');
    if (!home) return;

    if (!home.querySelector('.p14-ny-entry')) {
      var entry = document.createElement('button');
      entry.type = 'button';
      entry.className = 'p14-ny-entry';
      entry.setAttribute('aria-label', '进入 2027 十五幕跨年剧场');
      entry.innerHTML =
        '<div class="p14-nye-k"><span>2027 NEW YEAR · 十五幕剧场</span><em>PRO V14.0</em></div>' +
        '<h3>把 2027 听成<br>十五幕跨年剧场</h3>' +
        '<p>烟花、倒数、人格、黑胶与十二万人虚拟现场，15 幕跨年活动全部开放。</p>' +
        '<div class="p14-nye-foot"><div class="p14-nye-tags"><span>15 幕全开</span><span>5 大篇章</span></div><span class="p14-nye-go">进入剧场 →</span></div>';
      entry.addEventListener('click', function () { openHub(); });
      var search = home.querySelector('.p27-search');
      var hero = home.querySelector('.hero');
      if (search && search.parentNode === home) search.insertAdjacentElement('afterend', entry);
      else if (hero) hero.insertAdjacentElement('afterend', entry);
      else home.insertBefore(entry, home.firstChild);
    }

    // 推荐横滑：放在 v7-tiles 后面
    var tiles = home.querySelector('.v7-tiles');
    if (tiles && tiles.parentNode === home) {
      var strip = home.querySelector('.p14-ny-strip');
      if (!strip) {
        strip = document.createElement('div');
        strip.className = 'p14-ny-strip';
        strip.setAttribute('aria-label', '2027 新年季精选活动');
        var feats = [1, 4, 7, 15];
        var html = '<div class="p14-nys-cap"><b>2027 新年季 · 精选四幕</b><span>FEATURED</span></div><div class="p14-nys-row">';
        feats.forEach(function (id) {
          var a = ACT_MAP[id];
          html += '<button type="button" class="p14-nys-item" data-act="' + a.id + '" style="--c1:' + a.c1 + ';--c2:' + a.c2 + '">' +
            '<span class="p14-nys-art"><b>ACT ' + pad(a.id) + '</b><span>' + a.glyph + '</span></span>' +
            '<b class="p14-nys-t">' + a.title + '</b><small>' + a.ch + ' · 点击体验</small></button>';
        });
        html += '</div>';
        strip.innerHTML = html;
        strip.addEventListener('click', function (e) {
          var btn = e.target.closest('.p14-nys-item');
          if (btn) openAct(Number(btn.dataset.act));
        });
        tiles.insertAdjacentElement('afterend', strip);
      } else if (strip.previousElementSibling !== tiles) {
        tiles.insertAdjacentElement('afterend', strip);
      }
    }
  }

  /* ================== 十五幕大厅 DOM ================== */
  var hubEl = null, hubFilter = '全部';
  var activeCleanups = [];

  function buildHub() {
    if (hubEl) return hubEl;
    hubEl = document.createElement('div');
    hubEl.id = 'p14Ny';
    hubEl.className = 'p14-ny';
    hubEl.setAttribute('aria-hidden', 'true');
    hubEl.innerHTML =
      '<div class="p14-ny-panel" role="dialog" aria-modal="true" aria-label="2027 十五幕跨年剧场">' +
        '<div class="p14-ny-top">' +
          '<button type="button" class="p14-ny-back" id="p14NyBack" aria-label="关闭十五幕剧场"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>' +
          '<div class="p14-ny-title"><b>2027 十五幕跨年剧场</b><small>FLUID CLOUD PRO · NEW YEAR THEATRE 2027</small></div>' +
          '<span class="p14-ny-ver">V14.0</span>' +
        '</div>' +
        '<div class="p14-ny-scroll" id="p14NyScroll">' +
          '<section class="p14-ny-hero">' +
            '<div class="p14-nyh-k">✦ 2027 NEW YEAR SEASON · 十五幕</div>' +
            '<h2>把 2027 听成<br>十五幕跨年剧场</h2>' +
            '<p>从一朵烟花开始，到十二万人的虚拟跨年现场。十五幕全部开放，每一幕都可以直接体验。</p>' +
            '<div class="p14-nyh-stats"><span>15 幕全开放</span><span>5 大篇章</span><span>跨年互动实验</span></div>' +
          '</section>' +
          '<div class="p14-ny-chips" id="p14NyChips" role="tablist"></div>' +
          '<div class="p14-ny-prog"><span>全部活动 · 点击任意一幕进入体验</span><span id="p14NyProg"></span></div>' +
          '<div class="p14-ny-grid" id="p14NyGrid"></div>' +
          '<div class="p14-ny-foot">Fluid Cloud Pro <b>V14.0</b> · 2027 新年季<br>所有体验与票根数据仅保存在本机浏览器</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(hubEl);

    $('#p14NyBack', hubEl).addEventListener('click', closeHub);
    hubEl.addEventListener('click', function (e) {
      if (e.target === hubEl) closeHub();
    });
    $('#p14NyChips', hubEl).addEventListener('click', function (e) {
      var b = e.target.closest('button[data-ch]');
      if (!b) return;
      hubFilter = b.dataset.ch;
      renderHub();
    });
    $('#p14NyGrid', hubEl).addEventListener('click', function (e) {
      var card = e.target.closest('.p14-card');
      if (card) openAct(Number(card.dataset.act));
    });

    // 活动详情弹层
    var modal = document.createElement('div');
    modal.id = 'p14ActModal';
    modal.className = 'p14-act-modal';
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = '<div class="p14-act-card" id="p14ActCard" role="dialog" aria-modal="true"></div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeAct(); });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (modal.classList.contains('on')) closeAct();
      else if (hubEl && hubEl.classList.contains('on')) closeHub();
    });
    return hubEl;
  }

  function renderHub() {
    buildHub();
    var chips = $('#p14NyChips', hubEl);
    chips.innerHTML = CHS.map(function (c) {
      return '<button type="button" data-ch="' + c + '"' + (c === hubFilter ? ' class="on"' : '') + ' role="tab" aria-selected="' + (c === hubFilter) + '">' + c + '</button>';
    }).join('');
    var list = ACTS.filter(function (a) { return hubFilter === '全部' || a.ch === hubFilter; });
    $('#p14NyGrid', hubEl).innerHTML = list.map(function (a) {
      var done = !!state.visited[a.id];
      return '<button type="button" class="p14-card" data-act="' + a.id + '" aria-label="第' + a.id + '幕 ' + a.title + '">' +
        '<span class="p14-card-art" style="--c1:' + a.c1 + ';--c2:' + a.c2 + '">' +
          '<span class="p14-ca-ring"></span><span class="p14-ca-orb"></span>' +
          '<span class="p14-ca-no">ACT ' + pad(a.id) + '</span><span class="p14-ca-glyph">' + a.glyph + '</span>' +
        '</span>' +
        '<span class="p14-card-info">' +
          '<span class="p14-card-k">' + a.ch + ' · ' + a.time + '</span>' +
          '<span class="p14-card-t">' + a.title + '</span>' +
          '<span class="p14-card-s">' + a.sub + '</span>' +
          '<span class="p14-card-f"><span class="p14-card-tag">' + a.ch + '</span>' +
            (done ? '<span class="p14-card-done">✓ 已体验</span>' : '<span class="p14-card-arrow">↗</span>') +
          '</span>' +
        '</span>' +
      '</button>';
    }).join('');
    var visitedCount = Object.keys(state.visited).filter(function (k) { return state.visited[k]; }).length;
    $('#p14NyProg', hubEl).innerHTML = '<b>' + visitedCount + ' / 15</b> 已体验';
  }

  function openHub() {
    buildHub();
    renderHub();
    hubEl.classList.add('on');
    hubEl.setAttribute('aria-hidden', 'false');
    var sc = $('#p14NyScroll', hubEl);
    if (sc) sc.scrollTop = 0;
  }
  function closeHub() {
    if (hubEl) {
      hubEl.classList.remove('on');
      hubEl.setAttribute('aria-hidden', 'true');
    }
  }

  /* ================== 活动弹层管理 ================== */
  function clearActive() {
    activeCleanups.forEach(function (fn) { try { fn(); } catch (e) {} });
    activeCleanups = [];
  }
  function onCleanup(fn) { activeCleanups.push(fn); }

  function openAct(id) {
    var a = ACT_MAP[id];
    if (!a) return;
    buildHub();
    var modal = $('#p14ActModal');
    var card = $('#p14ActCard');
    clearActive();
    state.visited[id] = true;
    saveState();
    if (hubEl && hubEl.classList.contains('on')) renderHub();
    // 默认数据先写入，再构建 HTML
    var data = { name: '', liked: [], batch: 0, opened: {}, boxes: [null, null, null] };
    card.innerHTML =
      '<section class="p14-act-hero" style="--c1:' + a.c1 + ';--c2:' + a.c2 + '">' +
        '<button type="button" class="p14-x" id="p14ActClose" aria-label="关闭活动">✕</button>' +
        '<span class="p14-ca-ring big"></span><span class="p14-ca-orb big"></span>' +
        '<div class="p14-act-meta">ACT ' + pad(a.id) + ' / 15 · ' + a.ch + ' · ' + a.time + '</div>' +
        '<h3>' + a.title + '</h3>' +
        '<span class="p14-ca-glyph big">' + a.glyph + '</span>' +
      '</section>' +
      '<div class="p14-act-body" id="p14ActBody"></div>';
    var body = $('#p14ActBody', card);
    body.innerHTML = '<p class="p14-act-lead">' + a.lead + '</p><p class="p14-act-desc">' + a.desc + '</p>' + actInner(a.id, data);
    modal.classList.add('on');
    modal.setAttribute('aria-hidden', 'false');
    card.scrollTop = 0;
    $('#p14ActClose', card).addEventListener('click', closeAct);
    try { bindAct(a.id, body, data); } catch (err) { if (window.console && console.warn) console.warn('[pro14]', err); }
  }
  function closeAct() {
    var modal = $('#p14ActModal');
    clearActive();
    if (modal) {
      modal.classList.remove('on');
      modal.setAttribute('aria-hidden', 'true');
    }
  }

  /* ================== 15 幕 HTML ================== */
  function actInner(id, d) {
    switch (id) {
      case 1:
        return '<div class="p14-panel-k"><span>FIREWORK SYMPHONY</span><span>12,804 粒子 · 4 组曲目</span></div>' +
          '<div class="p14-canvas-wrap"><canvas class="p14-fw-canvas" aria-label="烟花画布，点按燃放烟花"></canvas></div>' +
          '<div class="p14-tracks" id="p14FwTracks"></div>' +
          '<div class="p14-actions"><button type="button" class="p14-btn primary" id="p14FwBurst">点燃一束烟花</button><span class="p14-micro">点按画布也能燃放</span></div>';
      case 2:
        return '<div class="p14-cd-wrap">' +
          '<div class="p14-cd-ring" id="p14CdRing" style="--p:0deg"><b id="p14CdNum">10</b></div>' +
          '<div class="p14-cd-side"><b id="p14CdTitle">准备好倒数了吗</b><p id="p14CdSub">全球 128,406 人正在等待 2027 的第一秒。</p>' +
          '<div class="p14-actions" style="margin-top:4px"><button type="button" class="p14-btn primary sm" id="p14CdStart">开始十秒倒数</button><button type="button" class="p14-btn ghost sm" id="p14CdReset">重置</button></div></div></div>' +
          '<div class="p14-result" id="p14CdOut"><b>写给 2027 的一句话</b><span>#跨年倒数</span><span>#128,406 人</span><span>#零点快乐</span></div>';
      case 3:
        return '<div class="p14-map-box" id="p14CityMap"></div>' +
          '<div class="p14-actions"><button type="button" class="p14-btn primary sm" id="p14CityPoster">生成六城跨年海报</button><button type="button" class="p14-btn ghost sm" id="p14CityReset">重置地图</button><span class="p14-micro" id="p14CityCount"></span></div>';
      case 4:
        return '<div class="p14-film-frame" id="p14FilmScenes"></div>' +
          '<div class="p14-progress"><i id="p14FilmBar"></i></div>' +
          '<div class="p14-panel-k" style="margin-bottom:0"><span id="p14FilmLine">春夏秋冬 · 年度声音蒙太奇</span><span id="p14FilmTime">00:00 / 00:32</span></div>' +
          '<div class="p14-actions"><button type="button" class="p14-btn primary sm" id="p14FilmPlay">播放 32 秒预告</button><button type="button" class="p14-btn ghost sm" id="p14FilmStop">暂停</button></div>';
      case 5:
        return '<div class="p14-mood-row" id="p14MoodRow"></div><div id="p14Persona"></div>';
      case 6:
        return '<div class="p14-vinyl-wrap"><div class="p14-vinyl" id="p14Vinyl" style="--v1:#ff6b4a;--v2:#ffb15c"></div>' +
          '<div class="p14-vinyl-side"><b id="p14VinylName">珊瑚日落</b><p id="p14VinylDesc">暖橙与珊瑚色纹路，像跨年夜最后一场日落。</p>' +
          '<button type="button" class="p14-btn ghost sm" id="p14VinylToggle">让唱片旋转</button><div class="p14-serial" id="p14VinylSerial">FC-VNL-2027-0000</div></div></div>' +
          '<div class="p14-actions" id="p14VinylColors"></div>' +
          '<div class="p14-actions"><button type="button" class="p14-btn primary sm" id="p14VinylGen">生成专属编号</button><button type="button" class="p14-btn ghost sm" id="p14VinylSave">收藏唱片</button></div>';
      case 7:
        return '<div class="p14-panel-k"><span>AI CROSSFADE SEQUENCE</span><span>总长 15:00</span></div>' +
          '<div class="p14-mash-segs" id="p14MashSegs"></div>' +
          '<div id="p14MashList"></div>' +
          '<div class="p14-progress"><i id="p14MashBar"></i></div>' +
          '<div class="p14-actions"><button type="button" class="p14-btn primary sm" id="p14MashGo">生成我的跨年串烧</button><span class="p14-micro" id="p14MashStatus">等待生成</span></div>';
      case 8:
        return '<div class="p14-lyric-poster" id="p14LyricPoster"><div class="p14-stars"></div><small>LYRIC STAR · 2027</small>' +
          '<blockquote id="p14LyricText">点击下方按钮，抽取一句今晚的星光歌词。</blockquote>' +
          '<footer id="p14LyricFrom">— Fluid Cloud Pro 跨年剧场</footer></div>' +
          '<div class="p14-actions"><button type="button" class="p14-btn primary sm" id="p14LyricDraw">抽取星光签</button><button type="button" class="p14-btn ghost sm" id="p14LyricFav">收藏这句</button></div>';
      case 9:
        return '<div class="p14-act-panel" style="margin-top:0"><div class="p14-panel-k"><span>SYNC ROOM</span><span id="p14SyncStatus">等待创建房间</span></div>' +
          '<div class="p14-sync-visual"><div class="p14-sync-avatar">我</div><div class="p14-sync-line"></div><div class="p14-sync-avatar b" id="p14SyncB">?</div></div>' +
          '<div class="p14-sync-code" id="p14SyncCode">— — — —</div>' +
          '<div class="p14-micro" style="text-align:center" id="p14SyncInfo">创建房间后生成房间码，邀请好友同一秒开听。</div>' +
          '<div class="p14-actions" style="justify-content:center"><button type="button" class="p14-btn primary sm" id="p14SyncCreate">创建同步房间</button><button type="button" class="p14-btn ghost sm" id="p14SyncJoin" disabled>邀请好友加入</button></div>' +
          '<div class="p14-now-playing"><div class="p14-np-art"></div><div class="p14-np-txt"><b>金色序章 · 2027 跨年版</b><span id="p14SyncSong">同步曲目 · 03:48</span></div></div></div>';
      case 10:
        return '<div class="p14-panel-k"><span>FIFTEEN BLESSINGS</span><span id="p14FortCount"></span></div>' +
          '<div class="p14-fortune-grid" id="p14FortGrid"></div>' +
          '<div class="p14-actions"><button type="button" class="p14-btn primary sm" id="p14FortAll">一键集齐</button><button type="button" class="p14-btn ghost sm" id="p14FortReset">重置</button><span class="p14-micro" id="p14FortMsg"></span></div>';
      case 11:
        return '<div class="p14-wheel-wrap"><div class="p14-wheel-ptr"></div><div class="p14-wheel" id="p14Wheel"></div>' +
          '<div class="p14-actions" style="justify-content:center;margin-top:2px"><button type="button" class="p14-btn primary sm" id="p14WheelGo">转一次走马灯</button></div>' +
          '<div class="p14-result" id="p14WheelOut" style="width:100%"><b>2027 开年 BGM，等你转出来</b><span>六首歌</span><span>六种开年气场</span></div></div>';
      case 12:
        return '<div class="p14-panel-k"><span id="p14BlindBatch">盲盒第一批 · 三只</span><span>点击盲盒拆开</span></div>' +
          '<div class="p14-blind-row" id="p14BlindRow"></div>' +
          '<div class="p14-result" id="p14BlindOut"><b>还没拆盲盒</b>点一只盲盒，里面藏着四首歌和一句跨年寄语。</div>' +
          '<div class="p14-actions"><button type="button" class="p14-btn primary sm" id="p14BlindNext">换一批</button><span class="p14-micro" id="p14BlindInfo">已拆 0 / 3</span></div>';
      case 13:
        return '<div class="p14-radio-stations" id="p14RadioStations"></div>' +
          '<div class="p14-radio-now"><div class="p14-panel-k" style="margin-bottom:5px"><span>NOW ON AIR · <span id="p14RadioFreq">FM 202.7</span></span><span id="p14RadioCity">舟山</span></div>' +
          '<b id="p14RadioTitle">东海跨年电台</b><p id="p14RadioDesc"></p><div class="p14-eq"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div>';
      case 14:
        return '<div id="p14WishWrap">' + (state.wish ? wishSealedHtml(state.wish) : wishFormHtml('')) + '</div>';
      case 15:
        return '<div class="p14-live-stage paused" id="p14LiveStage">' +
          '<div class="p14-live-beams"><i></i><i></i><i></i></div>' +
          '<div class="p14-live-badge"><i></i><span id="p14LiveBadge">预热中</span></div>' +
          '<div class="p14-live-count" id="p14LiveCount">12,804 人在线</div>' +
          '<div class="p14-live-crowd"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
          '</div>' +
          '<div class="p14-live-list" id="p14LiveList"></div>' +
          '<div class="p14-actions"><button type="button" class="p14-btn primary sm" id="p14LiveEnter">进入现场</button><button type="button" class="p14-btn ghost sm" id="p14LiveHeart">送一颗心</button><span class="p14-micro">Pro 虚拟跨年现场</span></div>';
      default:
        return '';
    }
  }

  /* ================== 15 幕交互 ================== */
  function bindAct(id, root, d) {
    switch (id) {
      case 1: return bindFireworks(root);
      case 2: return bindCountdown(root);
      case 3: return bindCityMap(root);
      case 4: return bindFilm(root);
      case 5: return bindMood(root);
      case 6: return bindVinyl(root);
      case 7: return bindMashup(root);
      case 8: return bindLyric(root);
      case 9: return bindSync(root);
      case 10: return bindFortune(root);
      case 11: return bindWheel(root);
      case 12: return bindBlind(root);
      case 13: return bindRadio(root);
      case 14: return bindWish(root, d);
      case 15: return bindLive(root);
    }
  }

  /* 1. 烟花交响厅 */
  function bindFireworks(root) {
    var cvs = $('.p14-fw-canvas', root);
    if (!cvs) return;
    var ctx = cvs.getContext('2d');
    var tracks = [
      { name: '日落飞行', colors: ['#ff6b4a', '#ffb15c', '#ffd166', '#ff9a7a'] },
      { name: '深海回声', colors: ['#6ea8ff', '#4b6bff', '#a78bfa', '#ff8a5c'] },
      { name: '金色序章', colors: ['#ffd166', '#ffb15c', '#ff6b4a', '#ff5c8a'] },
      { name: '玫瑰星云', colors: ['#ff5c8a', '#ff6b9d', '#a78bfa', '#ffb15c'] }
    ];
    var cur = 0, palette = tracks[0].colors;
    var w = 0, h = 0, dpr = 1, parts = [], raf = 0, alive = true, lastSpawn = 0;
    function resize() {
      var r = cvs.getBoundingClientRect();
      if (!r.width || !r.height) return;
      w = r.width; h = r.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cvs.width = Math.round(w * dpr); cvs.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function burst(x, y, pal) {
      pal = pal || palette;
      var n = 40 + Math.floor(Math.random() * 18);
      for (var i = 0; i < n; i++) {
        var ang = (Math.PI * 2 * i) / n + Math.random() * 0.24;
        var sp = 1.4 + Math.random() * 3.8;
        parts.push({
          x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
          life: 1, decay: 0.011 + Math.random() * 0.013,
          color: pal[i % pal.length], size: 1.1 + Math.random() * 1.9
        });
      }
    }
    function tick(ts) {
      if (!alive) return;
      if (!w || !h) resize();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,.16)';
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.x += p.vx; p.y += p.vy;
        p.vy += 0.035; p.vx *= 0.992; p.vy *= 0.992;
        p.life -= p.decay;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + p.life * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (ts - lastSpawn > 900) {
        lastSpawn = ts;
        if (parts.length < 520) burst(w * (0.18 + Math.random() * 0.64), h * (0.24 + Math.random() * 0.34), palette);
      }
      raf = requestAnimationFrame(tick);
    }
    var tracksEl = $('#p14FwTracks', root);
    tracksEl.innerHTML = tracks.map(function (t, i) {
      return '<button type="button" data-tr="' + i + '"' + (i === 0 ? ' class="on"' : '') + '>' + t.name + '</button>';
    }).join('');
    tracksEl.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-tr]');
      if (!b) return;
      cur = Number(b.dataset.tr);
      palette = tracks[cur].colors;
      $$('button', tracksEl).forEach(function (x, i) { x.classList.toggle('on', i === cur); });
      if (w) burst(w * 0.5, h * 0.42, palette);
      toast('已切换到《' + tracks[cur].name + '》');
    });
    function popAtEvent(e) {
      var r = cvs.getBoundingClientRect();
      burst(e.clientX - r.left, e.clientY - r.top, palette);
    }
    cvs.addEventListener('pointerdown', popAtEvent);
    $('#p14FwBurst', root).addEventListener('click', function () {
      if (!w) resize();
      burst(w * (0.35 + Math.random() * 0.3), h * (0.32 + Math.random() * 0.2), palette);
    });
    var onResize = function () { resize(); };
    window.addEventListener('resize', onResize);
    onCleanup(function () { alive = false; cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); cvs.removeEventListener('pointerdown', popAtEvent); });
    resize();
    burst(w * 0.5, h * 0.44, palette);
    burst(w * 0.25, h * 0.35, palette);
    raf = requestAnimationFrame(tick);
  }

  /* 2. 十秒倒数共创 */
  function bindCountdown(root) {
    var ring = $('#p14CdRing', root), num = $('#p14CdNum', root), title = $('#p14CdTitle', root), sub = $('#p14CdSub', root), out = $('#p14CdOut', root);
    var timer = 0, value = 10, running = false;
    function paint() {
      num.textContent = value > 0 ? value : '2027';
      ring.style.setProperty('--p', ((10 - value) / 10 * 360) + 'deg');
    }
    function reset() {
      clearInterval(timer); running = false; value = 10; paint();
      title.textContent = '准备好倒数了吗';
      sub.textContent = '全球 128,406 人正在等待 2027 的第一秒。';
      out.innerHTML = '<b>写给 2027 的一句话</b><span>#跨年倒数</span><span>#128,406 人</span><span>#零点快乐</span>';
    }
    function start() {
      if (running) return;
      running = true; value = 10; paint();
      title.textContent = '全球倒数进行中';
      sub.textContent = '128,406 人正在同一秒里等待。';
      out.innerHTML = '<b>倒计时开始</b><span>2026 → 2027</span><span>屏住呼吸</span>';
      timer = setInterval(function () {
        value -= 1;
        if (value <= 0) {
          clearInterval(timer); running = false; value = 0; paint();
          title.textContent = '2027 新年快乐！';
          sub.textContent = '你已经跨进 2027，愿新一年的每一首歌都刚好合拍。';
          out.innerHTML = '<b>2027 新年快乐</b><span>#零点已到</span><span>#第 1 秒</span><span>#愿你被温柔以待</span>';
          return;
        }
        paint();
      }, 1000);
    }
    $('#p14CdStart', root).addEventListener('click', start);
    $('#p14CdReset', root).addEventListener('click', reset);
    onCleanup(function () { clearInterval(timer); });
    paint();
  }

  /* 3. 城市烟花地图 */
  var CITIES = [
    { name: '舟山', x: 67, y: 43 }, { name: '上海', x: 61, y: 39 }, { name: '北京', x: 57, y: 23 },
    { name: '成都', x: 37, y: 48 }, { name: '东京', x: 85, y: 45 }, { name: '纽约', x: 12, y: 34 }
  ];
  function bindCityMap(root) {
    var map = $('#p14CityMap', root), count = $('#p14CityCount', root);
    function lit() { return CITIES.filter(function (c) { return state.cities.indexOf(c.name) > -1; }); }
    function paint() {
      map.innerHTML = CITIES.map(function (c) {
        var on = state.cities.indexOf(c.name) > -1;
        return '<button type="button" class="p14-city-dot' + (on ? ' on' : '') + '" data-city="' + c.name + '" style="left:' + c.x + '%;top:' + c.y + '%;background:none;border:0;padding:0"><i></i><span>' + c.name + '</span></button>';
      }).join('');
      count.textContent = '已点亮 ' + lit().length + ' / 6 城';
    }
    map.addEventListener('click', function (e) {
      var b = e.target.closest('.p14-city-dot');
      if (!b) return;
      var name = b.dataset.city;
      if (state.cities.indexOf(name) === -1) {
        state.cities.push(name); saveState(); paint();
        toast(name + ' 的夜空已点亮');
        if (lit().length === 6) toast('六城全部点亮，可以生成跨年海报了');
      }
    });
    $('#p14CityReset', root).addEventListener('click', function () {
      state.cities = ['舟山']; saveState(); paint(); toast('地图已重置，舟山仍亮着');
    });
    $('#p14CityPoster', root).addEventListener('click', function () {
      if (lit().length < 6) { toast('还差 ' + (6 - lit().length) + ' 座城市，先点亮它们'); return; }
      toast('六城跨年海报已生成，可保存分享');
    });
    paint();
  }

  /* 4. 年度声音电影 */
  function bindFilm(root) {
    var frames = [
      { name: '春', sub: '初见 · 01—03', line: '春天从一首没听完的歌开始。', time: '00:00', c1: '#ff7a6b', c2: '#ffb98a' },
      { name: '夏', sub: '热烈 · 04—06', line: '夏天把音量拧到最大，连同晚风一起循环。', time: '00:08', c1: '#ff5c8a', c2: '#ff9a4c' },
      { name: '秋', sub: '回声 · 07—09', line: '秋天把回忆调成慢速，落叶也有了节拍。', time: '00:16', c1: '#a45cff', c2: '#ff8a7a' },
      { name: '冬', sub: '焰火 · 10—12', line: '冬天很冷，但今晚的烟花替我们说了再见和你好。', time: '00:24', c1: '#4b5cff', c2: '#ff5c8a' }
    ];
    var scenesEl = $('#p14FilmScenes', root), bar = $('#p14FilmBar', root), line = $('#p14FilmLine', root), timeEl = $('#p14FilmTime', root);
    var p = 0, timer = 0, playing = false, curScene = -1;
    scenesEl.innerHTML = frames.map(function (f, i) {
      return '<button type="button" class="p14-film-scene" data-sc="' + i + '" style="--sc1:' + f.c1 + ';--sc2:' + f.c2 + '"><small>' + f.sub + '</small><b>' + f.name + '</b></button>';
    }).join('');
    function paint() {
      var idx = Math.min(3, Math.floor(p / 25));
      if (idx !== curScene) {
        curScene = idx;
        $$('.p14-film-scene', scenesEl).forEach(function (el, i) { el.classList.toggle('on', i === idx); });
        line.textContent = frames[idx].line;
      }
      bar.style.width = p + '%';
      var sec = Math.floor(p / 100 * 32);
      timeEl.textContent = '00:' + pad(sec) + ' / 00:32';
    }
    function play() {
      if (playing) return;
      if (p >= 100) p = 0;
      playing = true;
      timer = setInterval(function () {
        p = Math.min(100, p + 1);
        paint();
        if (p >= 100) { clearInterval(timer); playing = false; toast('32 秒年度电影播放完毕'); }
      }, 100);
    }
    function pause() { clearInterval(timer); playing = false; }
    scenesEl.addEventListener('click', function (e) {
      var b = e.target.closest('.p14-film-scene');
      if (!b) return;
      pause(); p = Number(b.dataset.sc) * 25 + 1; curScene = -1; paint();
    });
    $('#p14FilmPlay', root).addEventListener('click', play);
    $('#p14FilmStop', root).addEventListener('click', pause);
    onCleanup(function () { clearInterval(timer); });
    paint();
  }

  /* 5. 听歌人格 2027 */
  var MOODS = [
    { key: '深夜', name: '夜航诗人', desc: '你在凌晨两点最清醒，把没说完的话交给耳机，让旋律替你值夜。', tags: ['深夜循环', '慢拍偏爱', '文字收藏家'], p1: '#2a1752', p2: '#7b4bd8' },
    { key: '通勤', name: '城市脉冲', desc: '地铁与红灯都是你的节拍器，你总能在拥挤里找到自己的鼓点。', tags: ['节奏驱动', '高效率', '都市感'], p1: '#ff6b4a', p2: '#8f5cff' },
    { key: '海边', name: '海风收藏家', desc: '你把海风存进歌单，难过的时候拿出来听，像把整片海带回家。', tags: ['海风白噪', '自由派', '旧歌重听'], p1: '#3b4cc0', p2: '#ff7a59' },
    { key: '雨天', name: '雨天留声机', desc: '雨声一响，你的私人电台就开播，每一首老歌都有一层水汽。', tags: ['雨天限定', '老歌', '氛围感'], p1: '#3d2a72', p2: '#a78bfa' }
  ];
  function bindMood(root) {
    var row = $('#p14MoodRow', root), box = $('#p14Persona', root), cur = 0;
    row.innerHTML = MOODS.map(function (m, i) { return '<button type="button" data-mood="' + i + '"' + (i === 0 ? ' class="on"' : '') + '>' + m.key + '</button>'; }).join('');
    function paint() {
      var m = MOODS[cur];
      row.querySelectorAll('button').forEach(function (b, i) { b.classList.toggle('on', i === cur); });
      box.innerHTML = '<div class="p14-persona" style="--p1:' + m.p1 + ';--p2:' + m.p2 + '">' +
        '<small>2027 LISTENING PERSONA · ' + m.key + '</small>' +
        '<h4>' + m.name + '</h4><p>' + m.desc + '</p>' +
        '<div class="p14-traits">' + m.tags.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</div></div>';
    }
    row.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-mood]');
      if (!b) return;
      cur = Number(b.dataset.mood); paint(); toast('你的 2027 听歌人格：' + MOODS[cur].name);
    });
    paint();
  }

  /* 6. 年度黑胶唱片 */
  function bindVinyl(root) {
    var vinyl = $('#p14Vinyl', root), nameEl = $('#p14VinylName', root), descEl = $('#p14VinylDesc', root), serialEl = $('#p14VinylSerial', root), colorsEl = $('#p14VinylColors', root), toggleBtn = $('#p14VinylToggle', root);
    var colors = [
      { name: '珊瑚日落', v1: '#ff6b4a', v2: '#ffb15c', desc: '暖橙与珊瑚色纹路，像跨年夜最后一场日落。' },
      { name: '暮紫星云', v1: '#a78bfa', v2: '#ff5c8a', desc: '暮色与星云交叠，把深夜的心事压进纹路里。' },
      { name: '鎏金序章', v1: '#ffd166', v2: '#ff6b4a', desc: '鎏金色中心标，为 2027 写下一段开场白。' }
    ];
    var cur = 0, spinning = false;
    colorsEl.innerHTML = colors.map(function (c, i) { return '<button type="button" class="p14-mini-pill' + (i === 0 ? ' hot' : '') + '" data-vc="' + i + '">' + c.name + '</button>'; }).join('');
    function paint() {
      var c = colors[cur];
      vinyl.style.setProperty('--v1', c.v1); vinyl.style.setProperty('--v2', c.v2);
      nameEl.textContent = c.name; descEl.textContent = c.desc;
      colorsEl.querySelectorAll('button').forEach(function (b, i) { b.classList.toggle('hot', i === cur); });
    }
    colorsEl.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-vc]');
      if (!b) return;
      cur = Number(b.dataset.vc); paint();
    });
    toggleBtn.addEventListener('click', function () {
      spinning = !spinning;
      vinyl.classList.toggle('spin', spinning);
      toggleBtn.textContent = spinning ? '暂停唱片' : '让唱片旋转';
    });
    $('#p14VinylGen', root).addEventListener('click', function () {
      serialEl.textContent = 'FC-VNL-2027-' + rnd4();
      spinning = true; vinyl.classList.add('spin'); toggleBtn.textContent = '暂停唱片';
      toast('专属黑胶已压片：' + colors[cur].name);
    });
    $('#p14VinylSave', root).addEventListener('click', function () { toast('已收藏 ' + serialEl.textContent); });
    paint();
    serialEl.textContent = 'FC-VNL-2027-0000';
  }

  /* 7. AI 跨年串烧 */
  var MASH = [
    { name: '日落飞行', bpm: '122 → 128 BPM', c1: '#ff6b4a', c2: '#ffb15c' },
    { name: '夜航诗人', bpm: '96 → 110 BPM', c1: '#4b3a7a', c2: '#a78bfa' },
    { name: '城市脉冲', bpm: '128 → 124 BPM', c1: '#ff5c8a', c2: '#8f7bff' },
    { name: '海边来信', bpm: '104 → 112 BPM', c1: '#3b4cc0', c2: '#ff8a5c' },
    { name: '玫瑰星云', bpm: '132 → 136 BPM', c1: '#ff5c8a', c2: '#ffb15c' },
    { name: '金色序章', bpm: '118 → 126 BPM', c1: '#ffd166', c2: '#ff6b4a' }
  ];
  function bindMashup(root) {
    var segs = $('#p14MashSegs', root), list = $('#p14MashList', root), bar = $('#p14MashBar', root), status = $('#p14MashStatus', root), btn = $('#p14MashGo', root);
    segs.innerHTML = MASH.map(function (m) { return '<i style="--m1:' + m.c1 + ';--m2:' + m.c2 + '"></i>'; }).join('');
    list.innerHTML = MASH.map(function (m, i) {
      return '<div class="p14-mash-track"><b>' + pad(i + 1) + '</b><span>' + m.name + '</span><em>' + m.bpm + '</em></div>';
    }).join('');
    var timer = 0, step = 0, running = false;
    function reset() { clearInterval(timer); running = false; step = 0; btn.disabled = false; btn.textContent = '生成我的跨年串烧'; bar.style.width = '0%'; status.textContent = '等待生成'; $$('i', segs).forEach(function (el) { el.classList.remove('on'); }); }
    btn.addEventListener('click', function () {
      if (running) return;
      reset(); running = true; btn.textContent = 'AI 正在编排…';
      status.textContent = '分析年度循环 · 匹配节拍…';
      timer = setInterval(function () {
        if (step >= MASH.length) {
          clearInterval(timer); running = false;
          btn.disabled = false; btn.textContent = '重新生成'; status.textContent = '串烧完成 · 总长 15:00';
          toast('AI 跨年串烧已生成，6 段高光全部点亮');
          return;
        }
        $$('i', segs)[step].classList.add('on');
        step += 1;
        bar.style.width = (step / MASH.length * 100) + '%';
        status.textContent = '已串联 ' + step + ' / 6 段 · ' + MASH[step - 1].name;
      }, 260);
    });
    onCleanup(function () { clearInterval(timer); });
  }

  /* 8. 歌词星光签 */
  var LYRICS = [
    { t: '把去年没说完的话，交给今晚的烟火。', f: '《跨年剧场》· Fluid Cloud Pro' },
    { t: '愿你在 2027 的第一阵风里，听见自己的名字。', f: '《海风来信》· Fluid Cloud Pro' },
    { t: '我们都在歌里长大，也终将在歌里重逢。', f: '《夜航日记》· Fluid Cloud Pro' },
    { t: '新的一年，请继续做那个会被一首歌打动的人。', f: '《流体电台》· Fluid Cloud Pro' }
  ];
  function bindLyric(root) {
    var poster = $('#p14LyricPoster', root), textEl = $('#p14LyricText', root), fromEl = $('#p14LyricFrom', root);
    var stars = $('.p14-stars', poster), shtml = '';
    for (var i = 0; i < 28; i++) {
      var x = (i * 37 + 11) % 96, y = (i * 53 + 7) % 92, sz = i % 4 === 0 ? 3 : (i % 3 === 0 ? 2 : 1.5);
      shtml += '<i style="left:' + x + '%;top:' + y + '%;width:' + sz + 'px;height:' + sz + 'px;opacity:' + (0.35 + (i % 5) * 0.12) + '"></i>';
    }
    stars.innerHTML = shtml;
    var cur = -1;
    function draw() {
      var n = Math.floor(Math.random() * LYRICS.length);
      if (n === cur && LYRICS.length > 1) n = (n + 1) % LYRICS.length;
      cur = n;
      textEl.textContent = LYRICS[cur].t;
      fromEl.textContent = '— ' + LYRICS[cur].f;
    }
    $('#p14LyricDraw', root).addEventListener('click', draw);
    $('#p14LyricFav', root).addEventListener('click', function () {
      if (cur < 0) { toast('先抽一句歌词'); return; }
      toast('已收藏到我的星光签');
    });
  }

  /* 9. 双人同步听 */
  function bindSync(root) {
    var codeEl = $('#p14SyncCode', root), statusEl = $('#p14SyncStatus', root), infoEl = $('#p14SyncInfo', root), createBtn = $('#p14SyncCreate', root), joinBtn = $('#p14SyncJoin', root), bAvatar = $('#p14SyncB', root), songEl = $('#p14SyncSong', root);
    var timer = 0, sec = 0, room = false, joined = false;
    createBtn.addEventListener('click', function () {
      if (room) { reset(); return; }
      room = true; joined = false; sec = 0;
      clearInterval(timer);
      codeEl.textContent = 'FC-2027-8842';
      statusEl.textContent = '房间已创建 · 等待好友';
      infoEl.textContent = '把房间码 FC-2027-8842 发给好友，同频后自动开始计时。';
      bAvatar.textContent = '?'; bAvatar.style.opacity = '.55';
      createBtn.textContent = '解散房间'; joinBtn.disabled = false;
      joinBtn.classList.add('primary'); joinBtn.classList.remove('ghost');
      toast('同步房间已创建：FC-2027-8842');
    });
    function reset() {
      clearInterval(timer); room = false; joined = false; sec = 0;
      codeEl.textContent = '— — — —'; statusEl.textContent = '等待创建房间';
      infoEl.textContent = '创建房间后生成房间码，邀请好友同一秒开听。';
      bAvatar.textContent = '?'; bAvatar.style.opacity = '.55';
      createBtn.textContent = '创建同步房间';
      joinBtn.disabled = true; joinBtn.textContent = '邀请好友加入'; joinBtn.classList.remove('primary'); joinBtn.classList.add('ghost');
      songEl.textContent = '同步曲目 · 03:48';
    }
    joinBtn.addEventListener('click', function () {
      if (!room || joined) return;
      joined = true;
      bAvatar.textContent = '友'; bAvatar.style.opacity = '1';
      statusEl.textContent = '好友已加入 · 延迟 42ms';
      infoEl.textContent = '已同步 00:00 · 延迟 42ms · 同一首歌，同一秒。';
      joinBtn.textContent = '已同步'; joinBtn.disabled = true;
      timer = setInterval(function () {
        sec += 1; infoEl.textContent = '已同步 ' + pad(Math.floor(sec / 60)) + ':' + pad(sec % 60) + ' · 延迟 42ms · 同一首歌，同一秒。';
      }, 1000);
      toast('好友已加入，同步开始');
    });
    onCleanup(function () { clearInterval(timer); });
  }

  /* 10. 集福签 · 十五运 */
  var FORT_CHARS = ['福', '乐', '星', '安', '顺', '喜', '暖', '光', '愿', '春', '风', '海', '梦', '圆', '新'];
  function bindFortune(root) {
    var grid = $('#p14FortGrid', root), count = $('#p14FortCount', root), msg = $('#p14FortMsg', root);
    if (!Array.isArray(state.fortune)) state.fortune = [0, 1, 2, 3, 4, 5, 6];
    function paint() {
      grid.innerHTML = FORT_CHARS.map(function (ch, i) {
        var on = state.fortune.indexOf(i) > -1;
        return '<button type="button" class="p14-fortune-tile' + (on ? ' on' : '') + '" data-fi="' + i + '">' + ch + '<small>NO.' + pad(i + 1) + '</small></button>';
      }).join('');
      count.textContent = '已点亮 ' + state.fortune.length + ' / 15';
      msg.textContent = state.fortune.length === 15 ? '十五运徽章已点亮！' : '还差 ' + (15 - state.fortune.length) + ' 枚';
    }
    grid.addEventListener('click', function (e) {
      var b = e.target.closest('.p14-fortune-tile');
      if (!b) return;
      var i = Number(b.dataset.fi);
      if (state.fortune.indexOf(i) > -1) { toast('「' + FORT_CHARS[i] + '」已经点亮了'); return; }
      state.fortune.push(i); state.fortune.sort(function (a, b2) { return a - b2; });
      saveState(); paint();
      if (state.fortune.length === 15) toast('十五枚福签集齐，2027 十五运徽章已点亮');
    });
    $('#p14FortAll', root).addEventListener('click', function () {
      state.fortune = FORT_CHARS.map(function (_, i) { return i; }); saveState(); paint(); toast('十五枚福签已全部点亮');
    });
    $('#p14FortReset', root).addEventListener('click', function () {
      state.fortune = [0, 1, 2, 3, 4, 5, 6]; saveState(); paint(); toast('福签已重置');
    });
    paint();
  }

  /* 11. 听歌走马灯 */
  var WHEELSONGS = ['日落飞行', '夜航诗人', '城市脉冲', '海边来信', '玫瑰星云', '金色序章'];
  function bindWheel(root) {
    var wheel = $('#p14Wheel', root), go = $('#p14WheelGo', root), out = $('#p14WheelOut', root);
    var angle = 0, spinning = false;
    go.addEventListener('click', function () {
      if (spinning) return;
      spinning = true; go.disabled = true; go.textContent = '走马灯转动中…';
      var idx = Math.floor(Math.random() * WHEELSONGS.length);
      var seg = 360 / WHEELSONGS.length;
      // 指针在顶部，扇区 0 从 12 点方向顺时针展开；额外转 5 圈
      var target = 360 * 5 + (360 - (idx * seg + seg / 2));
      angle = Math.ceil(angle / 360) * 360 + target;
      wheel.style.transform = 'rotate(' + angle + 'deg)';
      setTimeout(function () {
        spinning = false; go.disabled = false; go.textContent = '再转一次';
        out.innerHTML = '<b>2027 开年 BGM：' + WHEELSONGS[idx] + '</b><span>走马灯抽出</span><span>' + WHEELSONGS[idx] + '</span><span>新年第一首</span>';
        toast('你的 2027 开年 BGM 是《' + WHEELSONGS[idx] + '》');
      }, 1850);
    });
  }

  /* 12. 跨年盲盒歌单 */
  var BLINDS = [
    [
      { icon: '✦', name: '日落盲盒', songs: ['日落飞行', '金色序章', '城市脉冲', '海边来信'], msg: '愿你的 2027，像一场不赶时间的日落。' },
      { icon: '❖', name: '星云盲盒', songs: ['玫瑰星云', '夜航诗人', '海边来信', '零点以后'], msg: '愿你在深夜里，也能被一束光照亮。' },
      { icon: '✧', name: '海风盲盒', songs: ['海风与烟火', '日落飞行', '玫瑰星云', '金色序章'], msg: '愿海风把好消息，一件一件吹到你身边。' }
    ],
    [
      { icon: '◈', name: '零点盲盒', songs: ['零点以后', '金色序章', '城市脉冲', '夜航诗人'], msg: '零点之后，故事才刚刚开始。' },
      { icon: '❐', name: '焰火盲盒', songs: ['金色序章', '玫瑰星云', '日落飞行', '海风与烟火'], msg: '愿你的每一年，都有值得抬头看的焰火。' },
      { icon: '✶', name: '新年盲盒', songs: ['新年第一首', '城市脉冲', '海边来信', '零点以后'], msg: '新的一年，耳机里永远有下一首。' }
    ]
  ];
  function bindBlind(root) {
    var row = $('#p14BlindRow', root), out = $('#p14BlindOut', root), info = $('#p14BlindInfo', root), batchEl = $('#p14BlindBatch', root), nextBtn = $('#p14BlindNext', root);
    var batch = 0, opened = {};
    function paint() {
      batchEl.textContent = '盲盒第' + (batch === 0 ? '一' : '二') + '批 · 三只';
      row.innerHTML = BLINDS[batch].map(function (b, i) {
        var key = batch + '-' + i, isOpen = !!opened[key];
        return '<button type="button" class="p14-blind-box' + (isOpen ? ' opened' : '') + '" data-bi="' + i + '"><i>' + b.icon + '</i><b>' + (isOpen ? b.name : '盲盒 ' + pad(i + 1)) + '</b><small>' + (isOpen ? '已拆开' : '点击拆开') + '</small></button>';
      }).join('');
      var n = Object.keys(opened).filter(function (k) { return k.indexOf(batch + '-') === 0; }).length;
      info.textContent = '本批已拆 ' + n + ' / 3';
    }
    row.addEventListener('click', function (e) {
      var b = e.target.closest('.p14-blind-box');
      if (!b) return;
      var i = Number(b.dataset.bi), box = BLINDS[batch][i], key = batch + '-' + i;
      opened[key] = true; paint();
      out.innerHTML = '<b>' + box.name + ' · ' + box.msg + '</b>' + box.songs.map(function (s) { return '<span>' + s + '</span>'; }).join('');
      toast('拆开了 ' + box.name + '：4 首歌已加入跨年歌单');
    });
    nextBtn.addEventListener('click', function () {
      batch = batch === 0 ? 1 : 0; paint();
      out.innerHTML = '<b>换了一批新盲盒</b>三只全新盲盒已经摆好，继续拆开看看。';
    });
    paint();
  }

  /* 13. 全球跨年电台 */
  var STATIONS = [
    { city: '舟山', off: 0, freq: 'FM 202.7', title: '东海跨年电台', desc: '海风、雾气和第一束烟花都在这里，零点从东海边开始。' },
    { city: '东京', off: 1, freq: 'FM 90.1', title: '涩谷倒数频道', desc: '比舟山早一小时跨年，涩谷街头的倒计时已经响起来了。' },
    { city: '悉尼', off: 3, freq: 'FM 101.3', title: '海港烟花频道', desc: '南半球的夏夜，海港大桥的烟花抢先点亮 2027。' },
    { city: '伦敦', off: -8, freq: 'FM 88.6', title: '泰晤士钟声频道', desc: '泰晤士河的钟声还在等待，我们的深夜是他们的下午。' },
    { city: '纽约', off: -13, freq: 'FM 103.5', title: '时代广场频道', desc: '最后一座跨年城市，时代广场的灯牌还在倒计时。' }
  ];
  function bindRadio(root) {
    var stationsEl = $('#p14RadioStations', root), freqEl = $('#p14RadioFreq', root), cityEl = $('#p14RadioCity', root), titleEl = $('#p14RadioTitle', root), descEl = $('#p14RadioDesc', root);
    var cur = 0, timer = 0;
    function cityTime(off) {
      var d = new Date(Date.now() + off * 3600 * 1000);
      return { hm: pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()), day: d.getUTCDate() };
    }
    function paintStations() {
      stationsEl.innerHTML = STATIONS.map(function (s, i) {
        var t = cityTime(s.off);
        var diff = s.off === 0 ? '与舟山同时区' : (s.off > 0 ? '+' + s.off + 'h' : s.off + 'h');
        return '<button type="button" class="p14-radio-st' + (i === cur ? ' on' : '') + '" data-st="' + i + '"><b>' + s.city + '</b><small>' + diff + '</small><em data-st-time="' + i + '">' + t.hm + '</em></button>';
      }).join('');
    }
    function tickTimes() {
      STATIONS.forEach(function (s, i) {
        var el = stationsEl.querySelector('[data-st-time="' + i + '"]');
        if (el) el.textContent = cityTime(s.off).hm;
      });
    }
    function paintNow() {
      var s = STATIONS[cur];
      freqEl.textContent = s.freq; cityEl.textContent = s.city + ' · 当地时间 ' + cityTime(s.off).hm;
      titleEl.textContent = s.title; descEl.textContent = s.desc;
      stationsEl.querySelectorAll('.p14-radio-st').forEach(function (b, i) { b.classList.toggle('on', i === cur); });
    }
    stationsEl.addEventListener('click', function (e) {
      var b = e.target.closest('.p14-radio-st');
      if (!b) return;
      cur = Number(b.dataset.st); paintNow(); toast('已切换到 ' + STATIONS[cur].city + ' 跨年电台');
    });
    paintStations(); paintNow();
    timer = setInterval(function () { tickTimes(); cityEl.textContent = STATIONS[cur].city + ' · 当地时间 ' + cityTime(STATIONS[cur].off).hm; }, 1000);
    onCleanup(function () { clearInterval(timer); });
  }

  /* 14. 新年愿望唱片 */
  var WISH_DATES = ['2027.12.31', '2028.01.01', '2030.01.01'];
  function wishFormHtml(val) {
    return '<div class="p14-act-panel" style="margin-top:0"><div class="p14-panel-k"><span>NEW YEAR WISH VINYL</span><span>最多 28 字</span></div>' +
      '<textarea class="p14-wish-input" id="p14WishInput" maxlength="28" placeholder="写下一句想在 2027 实现的愿望…">' + esc(val || '') + '</textarea>' +
      '<div class="p14-wish-meta"><span>写给未来的自己</span><span><b id="p14WishCount">0</b>/28</span></div>' +
      '<div class="p14-wish-dates" id="p14WishDates">' + WISH_DATES.map(function (d, i) { return '<button type="button" data-wd="' + i + '"' + (i === 0 ? ' class="on"' : '') + '>解锁于 ' + d + '</button>'; }).join('') + '</div>' +
      '<div class="p14-actions"><button type="button" class="p14-btn primary sm" id="p14WishSeal">封存愿望唱片</button><span class="p14-micro">封存后写入本机</span></div></div>';
  }
  function wishSealedHtml(w) {
    return '<div class="p14-wish-sealed"><small>WISH VINYL · ' + esc(w.id) + '</small><h4>' + esc(w.text) + '</h4>' +
      '<p>封存于 ' + esc(w.created || '2027.01.01') + ' · 解锁于 ' + esc(w.date) + '<br>愿这句话在未来的某一天，重新回到你耳边。</p></div>' +
      '<div class="p14-actions"><button type="button" class="p14-btn primary sm" id="p14WishRewrite">重写一张愿望唱片</button><span class="p14-micro">已保存在本机，可随时重写</span></div>';
  }
  function bindWish(root, d) {
    var wrap = $('#p14WishWrap', root);
    if (!wrap) return;
    var editing = false, draft = '';
    function bind() {
      var rw = $('#p14WishRewrite', wrap);
      if (rw) {
        rw.addEventListener('click', function () {
          editing = true;
          draft = state.wish ? state.wish.text : '';
          render();
        });
        return;
      }
      var input = $('#p14WishInput', wrap), count = $('#p14WishCount', wrap), dates = $('#p14WishDates', wrap), seal = $('#p14WishSeal', wrap);
      if (!input || !seal) return;
      var dateIdx = 0;
      if (state.wish && state.wish.date && WISH_DATES.indexOf(state.wish.date) > -1) dateIdx = WISH_DATES.indexOf(state.wish.date);
      count.textContent = input.value.length;
      input.addEventListener('input', function () { count.textContent = input.value.length; });
      dates.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', Number(b.dataset.wd) === dateIdx); });
      dates.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-wd]');
        if (!b) return;
        dateIdx = Number(b.dataset.wd);
        dates.querySelectorAll('button').forEach(function (x, i) { x.classList.toggle('on', i === dateIdx); });
      });
      seal.addEventListener('click', function () {
        var text = input.value.trim();
        if (!text) { toast('先写下一句愿望'); input.focus(); return; }
        var wish = { id: 'FC-WISH-2027-' + rnd4(), text: text, date: WISH_DATES[dateIdx], created: '2027.01.01' };
        state.wish = wish; saveState();
        editing = false; draft = '';
        render();
        toast('愿望唱片已封存：' + wish.id);
      });
    }
    function render() {
      var showSealed = state.wish && !editing;
      wrap.innerHTML = showSealed ? wishSealedHtml(state.wish) : wishFormHtml(editing ? draft : (state.wish ? state.wish.text : ''));
      bind();
    }
    bind();
  }

  /* 15. Pro 虚拟跨年现场 */
  var LIVE_SONGS = [
    { name: '金色序章', note: '开场 · 20:00' },
    { name: '海风与烟火', note: '合唱 · 23:40' },
    { name: '零点以后', note: '压轴 · 00:00' }
  ];
  function bindLive(root) {
    var stage = $('#p14LiveStage', root), badge = $('#p14LiveBadge', root), countEl = $('#p14LiveCount', root), list = $('#p14LiveList', root), enter = $('#p14LiveEnter', root), heartBtn = $('#p14LiveHeart', root);
    var live = false, curSong = 0, base = 12804, timer = 0;
    list.innerHTML = LIVE_SONGS.map(function (s, i) {
      return '<button type="button" class="p14-live-song' + (i === 0 ? ' on' : '') + '" data-ls="' + i + '"><span>♪</span><span>' + s.name + '</span><small>' + s.note + '</small></button>';
    }).join('');
    function updateCount() {
      var n = base + (live ? Math.floor(Math.random() * 180) : Math.floor(Math.random() * 12));
      countEl.textContent = n.toLocaleString('en-US') + ' 人在线';
    }
    function setLive(on) {
      live = on;
      stage.classList.toggle('paused', !live);
      badge.textContent = live ? 'LIVE' : '预热中';
      enter.textContent = live ? '离开现场' : '进入现场';
      clearInterval(timer);
      timer = setInterval(updateCount, 2200);
      updateCount();
      if (live) toast('已进入 Pro 虚拟跨年现场');
      else toast('已离开现场，灯光为你留着');
    }
    list.addEventListener('click', function (e) {
      var b = e.target.closest('.p14-live-song');
      if (!b) return;
      curSong = Number(b.dataset.ls);
      list.querySelectorAll('.p14-live-song').forEach(function (x, i) { x.classList.toggle('on', i === curSong); });
      toast('正在演出：' + LIVE_SONGS[curSong].name);
    });
    enter.addEventListener('click', function () { setLive(!live); });
    heartBtn.addEventListener('click', function () {
      if (!live) toast('先进入现场，再送出这颗心');
      var h = document.createElement('span');
      h.className = 'p14-live-heart';
      h.textContent = ['♥', '♡', '✦'][Math.floor(Math.random() * 3)];
      h.style.left = (16 + Math.random() * 66) + '%';
      h.style.bottom = (20 + Math.random() * 20) + 'px';
      stage.appendChild(h);
      setTimeout(function () { if (h.parentNode) h.parentNode.removeChild(h); }, 2300);
    });
    updateCount();
    timer = setInterval(updateCount, 2200);
    onCleanup(function () { clearInterval(timer); stage.querySelectorAll('.p14-live-heart').forEach(function (h) { h.remove(); }); });
  }

  /* ================== 启动与首页监听 ================== */
  function start() {
    ensureHome();
    var home = document.getElementById('v-home');
    if (home && window.MutationObserver) {
      var busy = false;
      var mo = new MutationObserver(function () {
        if (busy) return;
        busy = true;
        setTimeout(function () { busy = false; ensureHome(); }, 70);
      });
      mo.observe(home, { childList: true, subtree: false });
      // v7 tiles 可能把节点移入 .v7-tiles，需观察子树变化一次以把 strip 放到 tiles 后面
      var mo2 = new MutationObserver(function () {
        if (busy) return;
        busy = true;
        setTimeout(function () { busy = false; ensureHome(); }, 90);
      });
      mo2.observe(home, { childList: true, subtree: true });
    }
    // 暴露给调试/测试
    window.FluidPro14 = { openHub: openHub, closeHub: closeHub, openAct: openAct, closeAct: closeAct };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  window.addEventListener('load', function () { ensureHome(); setTimeout(ensureHome, 200); setTimeout(ensureHome, 900); setTimeout(ensureHome, 2000); });
  setTimeout(ensureHome, 300);
})();
