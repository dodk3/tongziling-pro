/* Fluid Cloud PRO · V7「Folia × Mineradio」application shell
   Structure only: home tiles, kicker, player stage modifier.
   No changes to playback, lyrics scrolling, QQ Music rules, login or search. */
(function () {
  'use strict';
  var root = document.documentElement;
  if (root.getAttribute('data-skin') !== 'pro') return;
  root.classList.add('v7-folia');

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  function ensureKicker() {
    var hero = $('#v-home .hero');
    if (!hero) return;
    var k = $('.v7-kicker', hero);
    if (!k) {
      k = document.createElement('div');
      k.className = 'v7-kicker';
      var h2 = hero.querySelector('h2');
      if (h2) hero.insertBefore(k, h2); else hero.insertBefore(k, hero.firstChild);
    }
    var d = new Date();
    var wd = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][d.getDay()];
    function p(n) { return (n < 10 ? '0' : '') + n; }
    var txt = 'TODAY’S STAGE · ' + p(d.getMonth() + 1) + '.' + p(d.getDate()) + ' ' + wd + ' · FLUID CLOUD PRO';
    if (k.textContent !== txt) k.textContent = txt;
  }

  var TILE_IDS = ['timeCard', 'offlineCard', 'studioCard', 'beatCard', 'v7Daily'];
  function ensureTiles() {
    var v = $('#v-home');
    if (!v) return;
    var box = $('.v7-tiles', v);
    if (!box) {
      var first = $('#timeCard', v) || $('#offlineCard', v) || $('#studioCard', v);
      if (!first) return;
      box = document.createElement('div');
      box.className = 'v7-tiles';
      first.parentNode.insertBefore(box, first);
    }
    TILE_IDS.forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.parentNode !== box) box.appendChild(el);
    });
    var daily = document.getElementById('v7Daily');
    if (daily && !daily.querySelector('.v7-strip-cap')) {
      var cap = document.createElement('span');
      cap.className = 'v7-strip-cap';
      cap.textContent = 'FOR YOU · 今日推荐';
      daily.insertBefore(cap, daily.firstChild);
    }
    if (!$('.v7-pl-tile', box)) {
      var t = document.createElement('button');
      t.type = 'button';
      t.className = 'v7-pl-tile';
      t.setAttribute('aria-label', '打开我的歌单');
      t.innerHTML = '<span class="ic">≡</span><span class="tx"><b>我的歌单</b><small>PLAYLIST LIBRARY</small></span>';
      t.addEventListener('click', function () {
        var tab = $('.tabbar button[data-v="pl"]');
        if (tab) tab.click();
      });
      box.appendChild(t);
    }
  }

  function syncPlayer() {
    var player = $('#player');
    if (!player) return;
    player.classList.toggle('cover-only', player.classList.contains('page1'));
  }

  function refresh() {
    try { ensureKicker(); ensureTiles(); } catch (e) {}
    syncPlayer();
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
    var player = $('#player');
    if (player && window.MutationObserver) {
      new MutationObserver(syncPlayer).observe(player, { attributes: true, attributeFilter: ['class'] });
    }
    document.addEventListener('click', function (e) {
      if (!e.target || !e.target.closest) return;
      if (e.target.closest('#btnTheme,#liTheme')) setTimeout(refresh, 80);
    }, true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  window.addEventListener('load', function () { setTimeout(refresh, 300); setTimeout(refresh, 1400); });
})();
