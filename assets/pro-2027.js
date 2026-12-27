/* Fluid Cloud PRO · 2027 Super UI 表现层增强
   仅样式结构补充：搜索入口、我的页数据条、主题值同步；不触碰播放/登录/双源逻辑。 */
(function () {
  'use strict';
  if (document.documentElement.getAttribute('data-skin') !== 'pro') return;

  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* 1) 首页搜索胶囊 */
  function injectHomeSearch() {
    var hero = $('#v-home .hero');
    if (!hero || $('.p27-search', hero.parentNode)) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'p27-search';
    b.setAttribute('aria-label', '搜索歌曲、歌手或专辑');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.2-3.2"></path></svg>' +
      '<span>搜歌曲、歌手、专辑，网易云 / QQ 双源</span>' +
      '<i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"></path></svg></i>';
    b.addEventListener('click', function () {
      var tab = $('.tabbar button[data-v="search"]');
      if (tab) tab.click();
      setTimeout(function () { var kw = $('#kw'); if (kw) kw.focus(); }, 120);
    });
    hero.insertAdjacentElement('afterend', b);
  }

  /* 2) 我的页 · 三格数据条 */
  function renderMeStats() {
    var body = $('#meBody');
    if (!body) return;
    var card = $('.me-card', body);
    if (!card) return;
    var old = $('.p27-me-stats', body);
    if (old) old.remove();

    var favN = 0;
    var secs = body.querySelectorAll('.me-sec h4');
    for (var i = 0; i < secs.length; i++) {
      var m = (secs[i].textContent || '').match(/我的收藏\s*[·•]\s*(\d+)/);
      if (m) { favN = parseInt(m[1], 10) || 0; break; }
    }
    var themeName = (document.documentElement.getAttribute('data-theme') === 'light') ? '浅色' : '深色';
    var stats = document.createElement('div');
    stats.className = 'p27-me-stats';
    stats.innerHTML =
      '<div><b>' + favN + '</b><small>收藏</small></div>' +
      '<div><b>2</b><small>音乐账号</small></div>' +
      '<div><b>' + themeName + '</b><small>当前外观</small></div>';
    card.insertAdjacentElement('afterend', stats);
  }

  /* 3) 主题色同步（只同步浏览器栏颜色） */
  function syncThemeColor() {
    var light = document.documentElement.getAttribute('data-theme') === 'light';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
    meta.content = light ? '#f3f1ec' : '#08090d';
  }

  var lastTheme = null;
  var lastLight = null;
  function refresh() {
    injectHomeSearch();
    renderMeStats();
    syncThemeColor();
  }

  function start() {
    refresh();
    var meBody = $('#meBody');
    if (meBody && window.MutationObserver) {
      var mo = new MutationObserver(function (list) {
        var external = false;
        list.forEach(function (m) {
          [].forEach.call(m.addedNodes || [], function (n) { if (!(n.classList && n.classList.contains('p27-me-stats'))) external = true; });
          [].forEach.call(m.removedNodes || [], function (n) { if (!(n.classList && n.classList.contains('p27-me-stats'))) external = true; });
        });
        if (external) renderMeStats();
      });
      mo.observe(meBody, { childList: true });
    }
    document.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('#btnTheme,#liTheme')) setTimeout(refresh, 60);
    }, true);
    if (window.MutationObserver) {
      var ht = new MutationObserver(function () { refresh(); });
      ht.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  window.addEventListener('load', function(){ setTimeout(refresh, 200); });
})();
