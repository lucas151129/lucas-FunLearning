/* act1.js — 第一幕：蒸發、凝結、降水、收集 */
(function (g) {
  'use strict';

  var A = {
    stage: 0,
    temp: 24,
    wind: 1,
    vapor: 0,
    alt: 0,
    nuclei: true,
    cloud: 0,
    cloudAlt: 3600,
    falling: null,
    landed: false,
    collect: null,
    done: false
  };

  var el = {};
  var cache = {};
  var time = 0;

  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function r1(v) { return Math.round(v * 10) / 10; }

  /* 攝影機：與 world.js 的座標一致 */
  function camFor(alt) { return clamp(0.6 * (alt * 0.22 - 60), 0, 700); }
  function screenY(alt) { return 620 - alt * 0.22 + camFor(alt); }

  /* ---------------- 面板 ---------------- */
  function panelHTML(s) {
    if (s === 1) {
      return '' +
        '<h2><small>第一階段</small>蒸發</h2>' +
        '<p class="lead">太陽的熱力把水加熱。水從河流、湖泊和海洋變成水蒸氣，升上天空。</p>' +
        '<div class="controls">' +
        '  <div class="field">' +
        '    <div class="field__top"><span>水溫</span><span class="field__val" id="fTemp">24<small>°C</small></span></div>' +
        '    <input type="range" id="rTemp" min="10" max="40" step="1" value="24">' +
        '  </div>' +
        '  <div class="field">' +
        '    <div class="field__top"><span>風速</span></div>' +
        '    <div class="seg" id="segWind">' +
        '      <button data-w="0" aria-pressed="false">無風</button>' +
        '      <button data-w="1" aria-pressed="true">微風</button>' +
        '      <button data-w="2" aria-pressed="false">強風</button>' +
        '    </div>' +
        '  </div>' +
        '</div>' +
        '<div class="meter"><div class="meter__top"><span>升上天空的水蒸氣</span><span class="meter__num" id="mVapor">0%</span></div>' +
        '<div class="meter__track"><i class="meter__fill" id="bVapor"></i></div></div>' +
        '<p class="hint" id="hint" hidden>水在常溫也會蒸發；沸騰不是蒸發的必要條件。</p>' +
        '<div class="panel__foot"><span class="note" id="footNote">拖動水溫，觀察水面升起的水蒸氣。</span>' +
        '<button class="btn btn--primary" id="btnNext" hidden>前往凝結</button></div>';
    }
    if (s === 2) {
      return '' +
        '<h2><small>第二階段</small>凝結</h2>' +
        '<p class="lead">水蒸氣在高空遇冷，變成小水滴。小水滴聚在一起，形成雲。</p>' +
        '<div class="controls">' +
        '  <div class="field">' +
        '    <div class="field__top"><span>上升高度</span><span class="field__val" id="fAlt">0<small>m</small></span></div>' +
        '    <input type="range" id="rAlt" min="0" max="3000" step="10" value="0">' +
        '  </div>' +
        '  <div class="readout">' +
        '    <div><span>海拔</span><b id="vAlt">0 m</b></div>' +
        '    <div><span>氣溫</span><b id="vTc">24.0 °C</b></div>' +
        '  </div>' +
        '  <div class="toggle"><span class="toggle__label">空氣中的塵埃（凝結核）</span>' +
        '    <button class="switch" id="swNuclei" role="switch" aria-checked="true" aria-label="凝結核"></button></div>' +
        '</div>' +
        '<div class="meter"><div class="meter__top"><span>雲的份量</span><span class="meter__num" id="mCloud">0%</span></div>' +
        '<div class="meter__track"><i class="meter__fill" id="bCloud"></i></div></div>' +
        '<p class="hint" id="hint">上升 {{alt}} 米，氣溫每升高 1 公里下降約 6.5°C。</p>' +
        '<div class="panel__foot"><span class="note" id="footNote">把水滴抬升到高空。</span>' +
        '<button class="btn btn--primary" id="btnNext" hidden>前往降水</button></div>';
    }
    if (s === 3) {
      return '' +
        '<h2><small>第三階段</small>降水</h2>' +
        '<p class="lead">雲滴不斷碰撞長大。當雲滴重得上升氣流托不住，就以雨、雪或冰雹落回地面。</p>' +
        '<div class="controls">' +
        '  <div class="field">' +
        '    <div class="field__top"><span>雲底高度</span><span class="field__val" id="fAlt2">3600<small>m</small></span></div>' +
        '    <input type="range" id="rAlt2" min="600" max="5000" step="50" value="3600">' +
        '  </div>' +
        '  <div class="readout">' +
        '    <div><span>雲底氣溫</span><b id="vTc2">0.6 °C</b></div>' +
        '    <div><span>0°C 等溫線</span><b>3,692 m</b></div>' +
        '  </div>' +
        '</div>' +
        '<p class="hint" id="hint">0°C 等溫線以上的雲，由冰晶組成。</p>' +
        '<div class="panel__foot"><span class="note" id="footNote">調整雲的高度，再讓水滴落下。</span>' +
        '<button class="btn btn--primary" id="btnFall">讓水滴落下</button></div>' +
        '<div id="fallResult"></div>';
    }
    return '' +
      '<h2><small>第四階段</small>收集</h2>' +
      '<p class="lead">降下的水會流入水塘、河流，或滲入地下，等待下一次循環。</p>' +
      '<div class="choices" id="collectChoices">' +
      '  <button class="choice" data-k="pond"><span class="choice__ico"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3.5 14.5h17"/><path d="M6 14.5l2-6h8l2 6"/><path d="M7.5 18.5c1.6-1.3 3-1.3 4.5 0s2.9 1.3 4.5 0"/></svg></span><span><b>流入水塘</b><span>被儲存起來，經處理後供城市使用</span></span></button>' +
      '  <button class="choice" data-k="river"><span class="choice__ico"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 3.5c4 3 4 6.5 0 9.5s-4 6.5 0 7.5"/><path d="M13 3.5c4 3 4 6.5 0 9.5s-4 6.5 0 7.5"/></svg></span><span><b>流入河流</b><span>沿河道回到大海</span></span></button>' +
      '  <button class="choice" data-k="ground"><span class="choice__ico"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 9.5h18"/><path d="M6.5 14h.01M10 17h.01M14 14h.01M17.5 17h.01"/><path d="M12 2.5v4"/><path d="M9.8 4.7L12 6.9l2.2-2.2"/></svg></span><span><b>滲入地下</b><span>補充地下水，慢慢流回河海</span></span></button>' +
      '</div>' +
      '<div id="collectResult"></div>' +
      '<div class="panel__foot"><span class="note">選一個去向，看看水去了哪裡。</span>' +
      '<button class="btn btn--primary" id="btnFinish" hidden>完成旅程</button></div>';
  }

  function mount(s) {
    A.stage = s;
    el.panel = el.panel || document.getElementById('panel');
    el.panel.innerHTML = panelHTML(s);
    el.panel.hidden = false;
    cache = {};
    App.setSteps(s);

    if (s === 1) {
      el.rTemp = $('rTemp');
      el.rTemp.addEventListener('input', function () {
        A.temp = +this.value;
        renderStage1();
      });
      $('segWind').addEventListener('click', function (e) {
        var b = e.target.closest('button[data-w]');
        if (!b) return;
        A.wind = +b.dataset.w;
        [].forEach.call(this.children, function (c) { c.setAttribute('aria-pressed', String(c === b)); });
      });
      $('btnNext').addEventListener('click', function () { go(2); });
    }

    if (s === 2) {
      el.rAlt = $('rAlt');
      el.rAlt.addEventListener('input', function () {
        A.alt = +this.value;
        renderStage2();
      });
      $('swNuclei').addEventListener('click', function () {
        A.nuclei = !A.nuclei;
        this.setAttribute('aria-checked', String(A.nuclei));
        renderStage2();
      });
      $('btnNext').addEventListener('click', function () { go(3); });
    }

    if (s === 3) {
      el.rAlt2 = $('rAlt2');
      el.rAlt2.addEventListener('input', function () {
        if (A.falling) return;
        A.cloudAlt = +this.value;
        renderStage3();
      });
      $('btnFall').addEventListener('click', startFall);
      $('btnNext3') && $('btnNext3').addEventListener('click', function () { go(4); });
    }

    if (s === 4) {
      $('collectChoices').addEventListener('click', function (e) {
        var b = e.target.closest('.choice');
        if (!b || A.collect) return;
        A.collect = b.dataset.k;
        [].forEach.call(this.querySelectorAll('.choice'), function (c) {
          c.classList.toggle('choice--picked', c === b);
        });
        showCollectResult(b.dataset.k);
      });
      $('btnFinish').addEventListener('click', function () { App.toCity(); });
    }
  }

  function go(s) {
    if (s === 4) { mount(4); return; }
    mount(s);
  }

  /* ---------------- 第一階段 ---------------- */
  function rate1() {
    var t = (A.temp - 10) / 30;
    return (0.055 + t * 0.17) * (0.72 + A.wind * 0.52);
  }

  function renderStage1() {
    var pct = Math.round(A.vapor * 100);
    if (cache.vapor !== pct) {
      cache.vapor = pct;
      $('mVapor').textContent = pct + '%';
      $('bVapor').style.width = pct + '%';
      $('hint').hidden = A.vapor < 0.22;
    }
    if (cache.temp !== A.temp) {
      cache.temp = A.temp;
      $('fTemp').innerHTML = A.temp + '<small>°C</small>';
    }
    var done = A.vapor >= 0.999;
    var btn = $('btnNext');
    if (btn) {
      btn.hidden = !done;
      if (done) {
        $('footNote').textContent = '水蒸氣已升上天空。';
      }
    }
  }

  /* ---------------- 第二階段 ---------------- */
  function tempAt(alt) { return 24 - 6.5 * alt / 1000; }

  function renderStage2() {
    var pct = Math.round(A.cloud * 100);
    var t = tempAt(A.alt);
    if (cache.alt !== A.alt) {
      cache.alt = A.alt;
      $('fAlt').innerHTML = A.alt.toLocaleString() + '<small>m</small>';
      $('vAlt').textContent = A.alt.toLocaleString() + ' m';
      $('vTc').textContent = r1(t).toFixed(1) + ' °C';
    }
    if (cache.cloud !== pct) {
      cache.cloud = pct;
      $('mCloud').textContent = pct + '%';
      $('bCloud').style.width = pct + '%';
    }
    var msg;
    if (!A.nuclei) msg = '空氣中缺少塵埃（凝結核），水蒸氣難以依附成水滴。';
    else if (A.alt < 900) msg = '高度不足，氣溫約 ' + r1(t).toFixed(1) + '°C，水蒸氣未夠冷。';
    else if (A.cloud < 0.05) msg = '水蒸氣開始在塵埃表面凝結。';
    else msg = '小水滴聚集，雲正在形成。';
    if (cache.msg !== msg) { cache.msg = msg; $('hint').textContent = msg; }

    var btn = $('btnNext');
    btn.hidden = A.cloud < 0.98;
    if (!btn.hidden) $('footNote').textContent = '雲已形成，可以前往降水。';
  }

  /* ---------------- 第三階段 ---------------- */
  function renderStage3() {
    var t = tempAt(A.cloudAlt);
    if (cache.alt2 !== A.cloudAlt) {
      cache.alt2 = A.cloudAlt;
      $('fAlt2').innerHTML = A.cloudAlt.toLocaleString() + '<small>m</small>';
      $('vTc2').textContent = r1(t).toFixed(1) + ' °C';
    }
    var hint = $('hint');
    var msg;
    if (t < -15) msg = '雲底氣溫低於 −15°C，雲中多為冰晶。';
    else if (t < 0) msg = '0°C 等溫線以上的雲，由冰晶組成。';
    else msg = '雲底在 0°C 以上，雲滴以液態存在。';
    if (cache.msg3 !== msg) { cache.msg3 = msg; hint.textContent = msg; }
  }

  function startFall() {
    if (A.falling) return;
    A.falling = { alt: A.cloudAlt, t: 0 };
    $('btnFall').disabled = true;
    $('btnFall').style.opacity = 0.45;
    $('footNote').textContent = '水滴正在落下。';
    W.S.rainRate = 0.8;
  }

  function endFall() {
    A.falling = null;
    A.landed = true;
    W.S.rainRate = 0;
    var t = tempAt(A.cloudAlt);
    var type, txt;
    if (t < -15) {
      type = '冰雹';
      txt = '雲底氣溫 ' + r1(t).toFixed(1) + '°C。冰晶在強烈上升氣流中反覆增長，形成冰雹，落回地面。';
    } else if (t < 0) {
      type = '雪';
      txt = '雲底氣溫 ' + r1(t).toFixed(1) + '°C。水氣凝華成雪；落到地面時氣溫 24°C，雪在途中已融化成雨。';
    } else {
      type = '雨';
      txt = '雲底氣溫 ' + r1(t).toFixed(1) + '°C。雲滴以液態落下，成為雨。';
    }
    var box = $('fallResult');
    box.innerHTML = '<div class="hint" style="margin-top:14px">' + txt + '</div>' +
      '<div class="panel__foot"><span class="note">降水形式：' + type + '</span>' +
      '<button class="btn btn--primary" id="btnNext3">前往收集</button></div>';
    $('btnNext3').addEventListener('click', function () { go(4); });
    $('footNote').textContent = '';
  }

  /* ---------------- 第四階段 ---------------- */
  function showCollectResult(k) {
    var map = {
      pond: '水流進水塘儲存。經濾水廠處理後，成為市區的食水。',
      river: '水沿河流回到大海，等待再次蒸發，重新開始循環。',
      ground: '水滲入土壤，補充地下水；地下水會慢慢流回河流或海洋。'
    };
    $('collectResult').innerHTML = '<div class="hint" style="margin-top:14px">' + map[k] + '</div>';
    $('btnFinish').hidden = false;
    $('collectResult').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    if (k === 'pond') A.pond = true;
  }

  /* ---------------- 每幀 ---------------- */
  function update(dt) {
    time += dt;
    var s = A.stage;

    if (s === 1) {
      A.vapor = clamp(A.vapor + rate1() * dt, 0, 1);
      W.S.stage = 1;
      W.S.camAlt = 0;
      W.S.sun = 0.30 + (A.temp - 10) / 30 * 0.75;
      W.S.wind = A.wind / 2;
      W.S.vaporRate = 0.25 + rate1() * 1.6;
      W.S.cloud = 0;
      W.S.drop = { x: 1100, y: 620 - 6 + Math.sin(time * 1.6) * 3, r: 46, mood: 'happy', bob: 0, squash: Math.sin(time * 1.6) * 0.5 };
      renderStage1();
    }

    if (s === 2) {
      var target = A.nuclei ? clamp((A.alt - 900) / 1700, 0, 1) : 0;
      A.cloud = clamp(A.cloud + (target - A.cloud) * Math.min(1, dt * 1.8), 0, 1);
      W.S.stage = 2;
      W.S.camAlt = A.alt;
      W.S.vaporRate = 0;
      W.S.cloud = A.cloud;
      W.S.cloudAlt = A.alt;
      W.S.drop = { x: 1100, y: W.screenY(A.alt) - 10, r: 46, shadow: false, mood: A.alt > 1200 ? 'calm' : 'happy', squash: Math.sin(time * 1.4) * 0.4 };
      renderStage2();
    }

    if (s === 3) {
      W.S.stage = 3;
      W.S.vaporRate = 0;
      W.S.cloud = 1;
      W.S.cloudAlt = A.cloudAlt;
      W.S.coldLine = 3692;

      if (A.falling) {
        A.falling.t += dt;
        var f = A.falling;
        f.alt = Math.max(0, f.alt - (200 + A.falling.t * 1500) * dt);
        W.S.camAlt = f.alt;
        W.S.drop = { x: 1100, y: W.screenY(f.alt) - 10, r: 44, shadow: false, mood: 'oh', tilt: Math.sin(time * 9) * 0.05, squash: 0.9 };
        if (f.alt <= 0) endFall();
      } else if (A.landed) {
        W.S.camAlt = 0;
        W.S.drop = { x: 1100, y: 620 - 8, r: 44, mood: 'happy', squash: Math.sin(time * 1.7) * 0.5 };
      } else {
        W.S.camAlt = A.cloudAlt;
        W.S.drop = { x: 1100, y: W.screenY(A.cloudAlt) - 6, r: 46, shadow: false, mood: 'happy', squash: Math.sin(time * 1.5) * 0.4 };
        renderStage3();
      }
    }

    if (s === 4) {
      W.S.stage = 4;
      W.S.camAlt = 0;
      W.S.vaporRate = 0;
      W.S.cloud = 0;
      W.S.rainRate = 0;
      W.S.drop = { x: 1100, y: 620 - 6, r: 46, mood: 'happy', squash: Math.sin(time * 1.6) * 0.4 };
    }
  }

  g.Act1 = {
    A: A,
    mount: function () { mount(1); },
    go: function (n) { mount(Math.max(1, Math.min(4, n))); },
    update: update,
    reset: function () {
      A.stage = 0; A.temp = 24; A.wind = 1; A.vapor = 0; A.alt = 0;
      A.nuclei = true; A.cloud = 0; A.cloudAlt = 3600; A.falling = null;
      A.landed = false; A.collect = null; A.done = false;
    }
  };
})(window);






