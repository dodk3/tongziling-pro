/* Fluid Cloud PRO · Liquid Stage V6 表现层增强
   仅补充视觉结构：星野背景、首页玻璃 Bento、日期 kicker、迷你播放波形。
   不触碰播放器、歌词、登录、搜索与双源权限逻辑。 */
(function () {
  'use strict';
  var root = document.documentElement;
  if (root.getAttribute('data-skin') !== 'pro') return;
  root.classList.add('v6-liquid');

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* 1) 背景极光：补齐第 4 / 5 团光 */
  function ensureAurora() {
    var au = $('.aurora');
    if (!au) return;
    if (!au.querySelector('i.v6-a4')) {
      var a = document.createElement('i'); a.className = 'v6-a4';
      var b = document.createElement('i'); b.className = 'v6-a5';
      au.appendChild(a); au.appendChild(b);
    }
  }

  /* 2) 首页日期 kicker */
  function ensureKicker() {
    var hero = $('#v-home .hero');
    if (!hero) return;
    var k = $('.v6-kicker', hero);
    if (!k) {
      k = document.createElement('span');
      k.className = 'v6-kicker';
      k.innerHTML = '<i></i><span></span>';
      var h2 = hero.querySelector('h2');
      if (h2) hero.insertBefore(k, h2); else hero.insertBefore(k, hero.firstChild);
    }
    var txt = k.querySelector('span');
    if (txt && !txt.textContent) {
      var d = new Date();
      var wd = ['SUN','MON','TUE','WED','THU','FRI','SAT'][d.getDay()];
      function p(n){ return (n < 10 ? '0' : '') + n; }
      var light = root.getAttribute('data-theme') === 'light';
      txt.textContent = 'TONIGHT’S FLUID · ' + p(d.getMonth() + 1) + '.' + p(d.getDate()) + ' ' + wd + (light ? ' · LIQUID SILVER' : ' · DEEP SPACE');
    }
  }

  /* 3) 首页功能卡 → 两列液态玻璃 Bento */
  var BENTO_IDS = ['timeCard', 'offlineCard', 'studioCard', 'beatCard', 'v7Daily'];
  function ensureBento() {
    var v = $('#v-home');
    if (!v) return;
    var bento = $('.v6-bento', v);
    if (!bento) {
      var timeCard = $('#timeCard', v);
      if (!timeCard) return;
      bento = document.createElement('div');
      bento.className = 'v6-bento';
      timeCard.parentNode.insertBefore(bento, timeCard);
    }
    BENTO_IDS.forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.parentNode !== bento) bento.appendChild(el);
    });
    if (!$('.v6-pl-tile', bento)) {
      var t = document.createElement('button');
      t.type = 'button';
      t.className = 'v6-pl-tile';
      t.setAttribute('aria-label', '打开我的歌单');
      t.innerHTML = '<span class="v6-tile-ic">≋</span>' +
        '<span class="v6-tile-tx"><b>我的歌单</b><small>PLAYLIST · LIBRARY</small></span>';
      t.addEventListener('click', function () {
        var tab = $('.tabbar button[data-v="pl"]');
        if (tab) tab.click();
      });
      bento.appendChild(t);
    }
  }

  /* 4) 迷你播放条波形 */
  function ensureMiniWave() {
    var mini = $('#mini');
    if (!mini || $('.v6-mini-wave', mini)) return;
    var anchor = $('#ptMini', mini) || $('#miniNext', mini) || $('#miniPlay', mini);
    if (!anchor) return;
    var w = document.createElement('span');
    w.className = 'v6-mini-wave';
    w.innerHTML = '<i></i><i></i><i></i><i></i>';
    anchor.parentNode.insertBefore(w, anchor);
  }

  /* 5) 主题切换后刷新 kicker 文案 / 迷你波形 */
  function refresh() {
    ensureAurora();
    ensureKicker();
    ensureBento();
    ensureMiniWave();
  }

  function start() {
    refresh();
    var v = $('#v-home');
    if (v && window.MutationObserver) {
      var busy = false;
      var mo = new MutationObserver(function () {
        if (busy) return;
        busy = true;
        setTimeout(function () { busy = false; refresh(); }, 60);
      });
      mo.observe(v, { childList: true });
    }
    if (window.MutationObserver) {
      var ht = new MutationObserver(function () {
        var txt = $('#v-home .v6-kicker span');
        if (txt) { txt.textContent = ''; ensureKicker(); }
      });
      ht.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    }
    document.addEventListener('click', function (e) {
      if (!e.target || !e.target.closest) return;
      if (e.target.closest('#btnTheme,#liTheme')) {
        setTimeout(function () {
          var txt = $('#v-home .v6-kicker span');
          if (txt) { txt.textContent = ''; ensureKicker(); }
        }, 80);
      }
    }, true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  window.addEventListener('load', function () { setTimeout(refresh, 300); setTimeout(refresh, 1400); });
})();
