/* act2.js — 第二幕：東江斷水七日的應變中心 */
(function (g) {
  'use strict';

  var CAP = 586.0;          // 全港水塘總容量（百萬立方米）
  var START_VOL = 515.293;  // 開始時存量
  var DEMAND = 2.70;        // 每日需求（百萬立方米）
  var MAXDRAW = 1.55;       // 泵房及管道每日抽取上限

  var DAYS = [
    {
      title: '輸水管道故障',
      lead: '東江輸水管道在凌晨故障，供水停止。水塘成為唯一來源，但泵房與管道每日最多抽出 155 萬立方米，全港每日需要 270 萬立方米。',
      choices: [
        { k: 'A', t: '啟動節水宣傳', d: '電台、社交媒體及學校同步呼籲', eff: { d: -0.06, t: 6 }, note: '需求下降，市民普遍配合，信心上升。' },
        { k: 'B', t: '分區臨時限水', d: '每晚八時至翌日六時停止供水', eff: { d: -0.22, t: -14 }, note: '需求大幅下降，但市民生活受影響，信心明顯下滑。' },
        { k: 'C', t: '抽調消防車與水車', d: '向受影響地區提供臨時供水', eff: { s: 0.12, t: 2, q: -4 }, note: '臨時供水補上部分缺口，水質監控壓力增加。' }
      ]
    },
    {
      title: '酷熱天氣警告',
      lead: '氣溫升至 35°C，住宅及商業用水同時上升，需求較平日更高。',
      choices: [
        { k: 'A', t: '暫停非必要用水', d: '洗街、澆花、泳池補水暫停', eff: { d: -0.10, t: -3 }, note: '需求回落，部分行業不滿。' },
        { k: 'B', t: '加開後備泵房', d: '提高每日抽取量', eff: { s: 0.15, t: 1 }, note: '抽取量提高，管道負荷增加。' },
        { k: 'C', t: '呼籲商場調高冷氣溫度', d: '由 22°C 調至 25°C', eff: { d: -0.05, t: 3 }, note: '用電及用水同時下降，市民反應平穩。' }
      ]
    },
    {
      title: '醫院及安老院用水',
      lead: '醫院、安老院及學校需要穩定供水。分時減壓會影響高層住戶。',
      choices: [
        { k: 'A', t: '保障醫療及院舍用水', d: '其他地區分時減壓', eff: { d: -0.06, t: 8, q: -2 }, note: '弱勢使用者得到保障，高層住戶仍受影響。' },
        { k: 'B', t: '全區維持水壓', d: '不減壓，以存量換穩定', eff: { d: 0, t: -6, q: -6 }, note: '供水穩定，但存量消耗加快，水質風險上升。' },
        { k: 'C', t: '增設臨時取水點', d: '在各區設置水箱', eff: { s: 0.08, t: 5 }, note: '居民可取水，排隊時間較長。' }
      ]
    },
    {
      title: '水塘濁度上升',
      lead: '暴雨沖刷山泥，水塘濁度上升，濾水廠的處理能力下降。',
      choices: [
        { k: 'A', t: '減慢濾水廠出水', d: '加派化驗，確保水質', eff: { s: -0.12, q: 12, t: -3 }, note: '水質穩定，供應進一步收緊。' },
        { k: 'B', t: '維持出水', d: '密切監測，暫不減產', eff: { q: -12, t: -6 }, note: '供應不變，水質轉差，投訴增加。' },
        { k: 'C', t: '沖洗管道', d: '暫停部分地區供水', eff: { d: 0.04, q: 6, t: -8 }, note: '管道潔淨，但停水範圍擴大。' }
      ]
    },
    {
      title: '暴雨',
      lead: '雷雨帶掠過，本地集水區錄得 80 毫米雨量，但濁度同時上升。',
      choices: [
        { k: 'A', t: '收集雨水', d: '同時加緊處理濁水', eff: { s: 0.30, q: -5 }, note: '本地集水補充供應，濁度稍升。' },
        { k: 'B', t: '暫停收集', d: '避免濁水進入水塘', eff: { s: 0, q: 5 }, note: '水質保持，雨水流失。' },
        { k: 'C', t: '開放蓄洪池', d: '減輕水塘壓力', eff: { s: 0.12, q: 2 }, note: '洪水受控，供應略增。' }
      ]
    },
    {
      title: '輿論壓力',
      lead: '市民不滿供水不穩，要求交代恢復時間。',
      choices: [
        { k: 'A', t: '每日公布供水數據', d: '公開存量、滿足率及恢復進度', eff: { t: 8 }, note: '資訊透明，信心回升。' },
        { k: 'B', t: '官員落區解說', d: '在受影響地區回應居民', eff: { t: 5 }, note: '現場回應有效，但恢復時間仍不確定。' },
        { k: 'C', t: '專注搶修', d: '暫不對外回應', eff: { t: -10 }, note: '工程推進，但揣測與不滿擴大。' }
      ]
    },
    {
      title: '管道修復',
      lead: '輸水管道完成修復，東江供水逐步恢復。',
      choices: [
        { k: 'A', t: '分階段恢復水壓', d: '先住宅，後工商', eff: { t: 6, q: 3 }, note: '水壓平穩回升，管道沒有再出現故障。' },
        { k: 'B', t: '即時全面恢復', d: '一次過開足水壓', eff: { t: 2, q: -5 }, note: '恢復較快，老舊管道出現滲漏。' }
      ]
    }
  ];

  var C = {
    day: 0,
    phase: 'choose',
    demandF: 1,
    supplyBoost: 0,
    vol: START_VOL,
    trust: 72,
    quality: 78,
    covSum: 0,
    chosen: null,
    lastCov: 0,
    lastDemand: DEMAND,
    lastSupply: MAXDRAW,
    log: []
  };

  var el = {};

  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function pct(v) { return Math.round(v * 100); }
  function fmt(v) { return v.toFixed(1); }

  function currentDay() { return DAYS[C.day]; }

  function demand() { return DEMAND * C.demandF; }
  function supply() { return MAXDRAW + C.supplyBoost; }
  function coverage() { return clamp(supply() / demand(), 0, 1); }

  /* ---------------- 版面 ---------------- */
  function mount() {
    el.city = el.city || document.getElementById('city');
    el.city.innerHTML = '' +
      '<div class="gauge">' +
      '  <div class="gauge__head"><span>水塘存量</span><b id="gDay">第 1 日 / 7</b></div>' +
      '  <div class="gauge__tank">' +
      '    <div class="gauge__water" id="gWater" style="height:87.9%">' +
      '      <svg class="gauge__wave" viewBox="0 0 400 18" preserveAspectRatio="none">' +
      '        <path d="M0 9 Q50 0 100 9 T200 9 T300 9 T400 9 V18 H0 Z" fill="#46c6dc"/>' +
      '      </svg>' +
      '    </div>' +
      '    <div class="gauge__marks">' +
      '      <i style="bottom:20%" data-v="20% 儲備下限"></i>' +
      '      <i style="bottom:50%" data-v="50%"></i>' +
      '      <i style="bottom:80%" data-v="80%"></i>' +
      '    </div>' +
      '  </div>' +
      '  <div class="gauge__foot">' +
      '    <div class="gauge__big" id="gPct">87.9<small>%</small></div>' +
      '    <div class="gauge__sub">現有儲水<b id="gVol">515.3</b>百萬立方米</div>' +
      '  </div>' +
      '</div>' +
      '<div class="city__main" id="cityMain"></div>';

    el.main = $('cityMain');
    el.water = $('gWater');
    el.pctEl = $('gPct');
    el.volEl = $('gVol');
    el.dayEl = $('gDay');
    render();
  }

  function renderGauge() {
    var p = C.vol / CAP * 100;
    el.water.style.height = clamp(p, 0, 100) + '%';
    el.pctEl.innerHTML = fmt(p) + '<small>%</small>';
    el.volEl.textContent = fmt(C.vol);
    el.dayEl.textContent = '第 ' + Math.min(C.day + 1, 7) + ' 日 / 7';
  }

  function effChips(eff) {
    var out = '';
    if (eff.d) out += '<span class="eff ' + (eff.d < 0 ? 'eff--good' : 'eff--bad') + '">需求 ' + (eff.d > 0 ? '+' : '−') + Math.abs(eff.d * 100) + '%</span>';
    if (eff.s) out += '<span class="eff ' + (eff.s > 0 ? 'eff--good' : 'eff--bad') + '">供水 ' + (eff.s > 0 ? '+' : '−') + Math.abs(eff.s * 100) + ' 萬</span>';
    if (eff.t) out += '<span class="eff ' + (eff.t > 0 ? 'eff--good' : 'eff--bad') + '">信心 ' + (eff.t > 0 ? '+' : '−') + Math.abs(eff.t) + '</span>';
    if (eff.q) out += '<span class="eff ' + (eff.q > 0 ? 'eff--good' : 'eff--bad') + '">水質 ' + (eff.q > 0 ? '+' : '−') + Math.abs(eff.q) + '</span>';
    return out;
  }

  function render() {
    renderGauge();
    if (C.phase === 'choose') renderChoose();
    else if (C.phase === 'result') renderResult();
    else renderEnd();
  }

  function meterRow() {
    var cov = pct(coverage());
    return '' +
      '<div class="dash">' +
      '  <div class="dash__item"><span>今日供水滿足率</span><b>' + cov + '%</b><div class="dash__bar"><i style="width:' + cov + '%"></i></div></div>' +
      '  <div class="dash__item"><span>公眾信心</span><b>' + Math.round(C.trust) + '</b><div class="dash__bar"><i style="width:' + C.trust + '%"></i></div></div>' +
      '  <div class="dash__item"><span>水質</span><b>' + Math.round(C.quality) + '</b><div class="dash__bar"><i style="width:' + C.quality + '%"></i></div></div>' +
      '</div>';
  }

  function renderChoose() {
    var d = currentDay();
    el.main.innerHTML = '' +
      '<div class="city__day"><b>第 ' + (C.day + 1) + ' 日</b><span>東江供水中斷</span></div>' +
      '<h2>' + d.title + '</h2>' +
      '<p class="lead">' + d.lead + '</p>' +
      meterRow() +
      '<div class="choices">' + d.choices.map(function (c) {
        return '<button class="choice" data-k="' + c.k + '">' +
          '<span class="choice__ico">' + c.k + '</span>' +
          '<span><b>' + c.t + '</b><span>' + c.d + '</span>' + (effChips(c.eff) ? '<span class="choice__eff">' + effChips(c.eff) + '</span>' : '') + '</span>' +
          '</button>';
      }).join('') + '</div>';

    el.main.querySelector('.choices').addEventListener('click', function (e) {
      var b = e.target.closest('.choice');
      if (!b) return;
      choose(b.dataset.k);
    });
  }

  function choose(k) {
    var d = currentDay();
    var c = d.choices.filter(function (x) { return x.k === k; })[0];
    if (!c) return;
    C.chosen = c;
    C.demandF = clamp(C.demandF + (c.eff.d || 0), 0.35, 1.30);
    C.supplyBoost = clamp(C.supplyBoost + (c.eff.s || 0), -0.3, 0.6);
    C.trust = clamp(C.trust + (c.eff.t || 0), 0, 100);
    C.quality = clamp(C.quality + (c.eff.q || 0), 0, 100);

    C.lastDemand = demand();
    C.lastSupply = supply();
    C.lastCov = coverage();
    C.covSum += C.lastCov;

    var used = Math.min(C.lastDemand, C.lastSupply);
    C.vol = clamp(C.vol - used, 0, CAP);
    C.log.push({ day: C.day + 1, k: k, cov: C.lastCov });

    C.phase = 'result';
    render();
  }

  function renderResult() {
    var c = C.chosen;
    var cov = pct(C.lastCov);
    var gap = C.lastDemand - C.lastSupply;
    var gapTxt = gap > 0.01
      ? '當日仍有 ' + Math.round(gap * 100) + ' 萬立方米缺口，部分地區供水不足。'
      : '當日需求全部滿足。';
    el.main.innerHTML = '' +
      '<div class="city__day"><b>第 ' + (C.day + 1) + ' 日</b><span>結果</span></div>' +
      '<h2>' + c.t + '</h2>' +
      meterRow() +
      '<div class="result">' + c.note + '<br>' + gapTxt + '供水滿足率 <b>' + cov + '%</b>。</div>' +
      '<div class="choices"><button class="choice" id="btnNextDay"><span class="choice__ico">→</span>' +
      '<span><b>' + (C.day >= 6 ? '查看七日結果' : '下一日') + '</b><span>水塘存量 ' + fmt(C.vol) + ' 百萬立方米</span></span></button></div>';
    $('btnNextDay').addEventListener('click', function () {
      if (C.day >= 6) { C.phase = 'end'; render(); return; }
      C.day++;
      C.phase = 'choose';
      C.chosen = null;
      render();
    });
  }

  function renderEnd() {
    var avg = C.covSum / 7;
    var score = avg * 100 * 0.55 + C.trust * 0.27 + C.quality * 0.18;
    var rank = score >= 78 ? '應變主任' : score >= 62 ? '值班工程師' : '見習調度員';
    var daysLeft = Math.round((C.vol - CAP * 0.2) / DEMAND);
    el.main.innerHTML = '' +
      '<div class="city__day"><b>七日之後</b><span>東江恢復供水</span></div>' +
      '<h2>七日結束，東江恢復供水</h2>' +
      '<p class="lead">水塘存量由 87.9% 降至 ' + fmt(C.vol / CAP * 100) + '%，只少了 ' + fmt(START_VOL - C.vol) + ' 百萬立方米。水塘不是這次的瓶頸。</p>' +
      '<div class="dash">' +
      '  <div class="dash__item"><span>平均滿足率</span><b>' + pct(avg) + '%</b></div>' +
      '  <div class="dash__item"><span>公眾信心</span><b>' + Math.round(C.trust) + '</b></div>' +
      '  <div class="dash__item"><span>評級</span><b style="font-size:16px">' + rank + '</b></div>' +
      '</div>' +
      '<div class="result">扣起兩成儲備，水塘存量仍夠全港約 <b>' + daysLeft + '</b> 日之用；但泵房與管道每日最多抽出 155 萬立方米，只有每日需求的 <b>57%</b>。中斷七日，靠的是把需求壓下去，不是水塘夠大。<br><br>' +
      '2026 年 6 至 8 月，香港每月降雨量為 600.5、790.3 及 380.0 毫米。雨集中在夏季，水塘要在雨季儲起旱季的用水。</div>' +
      '<div class="choices"><button class="choice" id="btnQuiz"><span class="choice__ico">✓</span>' +
      '<span><b>前往通關測驗</b><span>六題，檢視你對水循環與香港水源的理解</span></span></button></div>';
    $('btnQuiz').addEventListener('click', function () { App.toQuiz(); });
  }

  g.Act2 = {
    C: C,
    mount: function () {
      C.day = 0; C.phase = 'choose'; C.demandF = 1; C.supplyBoost = 0;
      C.vol = START_VOL; C.trust = 72; C.quality = 78; C.covSum = 0;
      C.chosen = null; C.log = [];
      mount();
    },
    update: function () {
      W.S.mode = 'night';
      W.S.night = 1;
      W.S.camAlt = 0;
      W.S.cloud = 0;
      W.S.rainRate = 0;
      W.S.drop = null;
    },
    hide: function () {
      W.S.mode = 'world';
      W.S.night = 0;
    },
    jumpEnd: function () {
      C.covSum = 6.05; C.vol = 500.4; C.trust = 64; C.quality = 70;
      C.day = 6; C.phase = 'end';
      render();
    }
  };
})(window);

