/* main.js — 啟動、場景切換、音效 */
(function (g) {
  'use strict';

  var App = {};
  var act = 'intro';
  var last = 0;
  var time = 0;

  function $(id) { return document.getElementById(id); }

  /* ---------------- 音效 ---------------- */
  var SND = {
    ctx: null,
    on: false,
    init: function () {
      if (this.ctx) return;
      var AC = g.AudioContext || g.webkitAudioContext;
      if (!AC) return;
      try { this.ctx = new AC(); } catch (e) { this.ctx = null; }
    },
    tone: function (freq, dur, type, vol, slideTo) {
      if (!this.on || !this.ctx) return;
      var c = this.ctx;
      var o = c.createOscillator();
      var gn = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
      gn.gain.setValueAtTime(0.0001, c.currentTime);
      gn.gain.exponentialRampToValueAtTime(vol || 0.05, c.currentTime + 0.012);
      gn.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      o.connect(gn); gn.connect(c.destination);
      o.start(); o.stop(c.currentTime + dur + 0.02);
    },
    click: function () { this.tone(520, 0.09, 'sine', 0.035, 380); },
    drop: function () { this.tone(880, 0.28, 'sine', 0.05, 280); },
    ok: function () { this.tone(660, 0.12, 'sine', 0.05); var s = this; setTimeout(function () { s.tone(990, 0.2, 'sine', 0.045); }, 110); }
  };

  function syncSoundIcon() {
    var w = $('soundWave'), m = $('soundMute');
    if (!w) return;
    w.style.display = SND.on ? '' : 'none';
    m.style.display = SND.on ? 'none' : '';
    $('btnSound').style.opacity = SND.on ? '1' : '0.65';
  }

  /* ---------------- 步驟 ---------------- */
  App.setSteps = function (n) {
    var bar = $('steps');
    bar.hidden = false;
    [].forEach.call(bar.children, function (c) {
      var s = +c.dataset.s;
      c.classList.toggle('is-on', s === n);
      c.classList.toggle('is-done', s < n);
    });
  };

  /* ---------------- 場景切換 ---------------- */
  function show(el, yes) { if (el) el.hidden = !yes; }

  App.startAct1 = function () {
    act = 'act1';
    document.body.classList.remove('is-intro');
    show($('scrIntro'), false);
    show($('scrBrief'), false);
    show($('city'), false);
    show($('scrQuiz'), false);
    show($('scrEnd'), false);
    W.S.night = 0;
    W.S.mode = 'world';
    Act1.reset();
    Act1.mount();
    SND.drop();
  };

  App.toCity = function () {
    act = 'act2';
    document.body.classList.remove('is-intro');
    show($('scrIntro'), false);
    show($('scrBrief'), true);
    show($('panel'), false);
    show($('steps'), false);
    show($('city'), false);
    W.S.drop = null;
    SND.click();
  };

  App.enterCityRoom = function () {
    show($('scrBrief'), false);
    show($('city'), true);
    Act2.mount();
    Act2.update();
    SND.click();
  };

  App.toQuiz = function () {
    act = 'quiz';
    show($('scrIntro'), false);
    show($('scrBrief'), false);
    show($('city'), false);
    show($('panel'), false);
    show($('steps'), false);
    W.S.night = 0;
    W.S.mode = 'world';
    W.S.drop = null;
    W.S.rainRate = 0;
    W.S.cloud = 0;
    W.S.camAlt = 0;
    Quiz.start();
  };

  App.restart = function () {
    act = 'intro';
    document.body.classList.add('is-intro');
    show($('scrEnd'), false);
    show($('scrQuiz'), false);
    show($('scrBrief'), false);
    show($('city'), false);
    show($('panel'), false);
    show($('steps'), false);
    show($('scrIntro'), true);
    W.S.night = 0;
    W.S.mode = 'world';
    W.S.rainRate = 0;
    W.S.cloud = 0;
    W.S.camAlt = 0;
    SND.click();
  };

  /* ---------------- 非遊戲場景的水滴 ---------------- */
  function ambientScene(dt) {
    time += dt;
    W.S.night = 0;
    W.S.mode = 'world';
    W.S.camAlt = 0;
    W.S.cloud = 0;
    W.S.vaporRate = 0;
    W.S.rainRate = 0;
    W.S.sun = 0.62;
    if (act === 'intro') {
      W.S.drop = {
        x: 1130, y: 520 + Math.sin(time * 1.1) * 8, r: 58,
        mood: 'happy', squash: Math.sin(time * 1.5) * 0.5, shadow: false
      };
    } else {
      W.S.drop = null;
    }
  }

  /* ---------------- 主迴圈 ---------------- */
  function frame(now) {
    var dt = (now - last) / 1000;
    if (!isFinite(dt) || dt <= 0 || dt > 0.25) dt = 0.016;
    last = now;

    if (act === 'act1') Act1.update(dt);
    else if (act === 'act2') Act2.update(dt);
    else ambientScene(dt);

    W.draw(dt);
    requestAnimationFrame(frame);
  }

  /* ---------------- 啟動 ---------------- */
  function boot() {
    document.body.classList.add('is-intro');
    if (new URLSearchParams(location.search).get('embed') === '1') document.body.classList.add('is-embed');
    W.init($('scene'));

    $('btnStart').addEventListener('click', function () { App.startAct1(); });
    $('btnBriefIn').addEventListener('click', function () { App.enterCityRoom(); });
    $('btnHome').addEventListener('click', function () {
      if (act === 'intro') return;
      App.restart();
    });
    $('btnSound').addEventListener('click', function () {
      SND.init();
      SND.on = !SND.on;
      if (SND.on && SND.ctx && SND.ctx.state === 'suspended') SND.ctx.resume();
      syncSoundIcon();
      if (SND.on) SND.click();
    });
    syncSoundIcon();

    last = performance.now();
    requestAnimationFrame(frame);

    // 開發用：?stage=2 / ?city=1 / ?quiz=1
    var p = new URLSearchParams(location.search);
    if (p.get('stage')) {
      App.startAct1();
      Act1.go(+p.get('stage'));
      if (p.get('alt')) {
        var v = +p.get('alt');
        var rr = document.getElementById('rAlt') || document.getElementById('rAlt2');
        if (rr) {
          rr.value = v;
          if (rr.id === 'rAlt') Act1.A.alt = v; else Act1.A.cloudAlt = v;
          rr.dispatchEvent(new Event('input'));
        }
      }
    }
    if (p.get('city')) { App.toCity(); }
    if (p.get('room')) { App.toCity(); App.enterCityRoom(); }
    if (p.get('endcity')) { App.toCity(); App.enterCityRoom(); setTimeout(function () { Act2.jumpEnd(); }, 60); }
    if (p.get('quiz')) {
      App.toQuiz();
      if (p.get('pick') !== null) {
        setTimeout(function () {
          var b = document.querySelector('.opts .opt');
          if (b) b.click();
        }, 60);
      }
    }
    if (p.get('end')) {
      App.toQuiz();
      setTimeout(function () { Quiz.Q.score = 4; Quiz.Q.i = 5; Quiz.finish(); }, 80);
    }
  }

  /* ---------------- 出錯時顯示 ---------------- */
  g.addEventListener('error', function (e) {
    var box = $('err');
    if (!box) return;
    box.hidden = false;
    box.textContent = '錯誤：' + (e.message || '') + '\n' + (e.filename || '') + ':' + (e.lineno || '');
  });

  g.App = App;
  document.addEventListener('DOMContentLoaded', boot);
})(window);






