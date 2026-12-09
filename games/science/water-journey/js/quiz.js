/* quiz.js — 通關測驗與結算 */
(function (g) {
  'use strict';

  var QS = [
    {
      q: '蒸發是什麼？',
      a: ['水變成水蒸氣，升上天空', '水變成冰塊', '水變成雨滴'],
      right: 0,
      why: '蒸發是液態水變成水蒸氣的過程。它不需要沸騰，在常溫下也會發生。'
    },
    {
      q: '降水指的是什麼？',
      a: ['水蒸氣變成雲', '雲中的水滴落下，變成雨、雪或冰雹', '水沿河流流進大海'],
      right: 1,
      why: '雲滴長大到上升氣流托不住時，就會以雨、雪或冰雹的形式落回地面。'
    },
    {
      q: '水蒸氣要凝結成小水滴，除了遇冷，通常還需要什麼？',
      a: ['凝結核，例如空氣中的塵埃', '強烈的陽光', '更大的風'],
      right: 0,
      why: '水蒸氣需要依附在凝結核上，才能凝結成小水滴；沒有塵埃，水氣容易停留在過飽和狀態。'
    },
    {
      q: '香港重要的外來水資源是哪一條河？',
      a: ['長江', '西江', '東江'],
      right: 2,
      why: '香港約七成淡水來自東江，經專用輸水管道輸送到各區。'
    },
    {
      q: '東江水專用輸水管道於哪一年啟用？',
      a: ['1998 年', '2003 年', '2012 年'],
      right: 1,
      why: '專用管道在 2003 年啟用，避免東江水經過石馬河等污染源頭。'
    },
    {
      q: '香港的降水主要是哪一種形式？',
      a: ['雨', '雪', '冰雹'],
      right: 0,
      why: '高空形成的雪或冰晶，落到地面之前已經融化，所以香港市區的降水以雨為主。'
    }
  ];

  var Q = { i: 0, score: 0, locked: false };

  function $(id) { return document.getElementById(id); }

  function start() {
    Q.i = 0; Q.score = 0; Q.locked = false;
    $('scrQuiz').hidden = false;
    render();
  }

  function render() {
    var q = QS[Q.i];
    var card = $('scrQuiz');
    card.innerHTML = '' +
      '<div class="quizcard">' +
      '  <div class="quizcard__top"><h2>通關測驗</h2><span class="quizcard__count">' + (Q.i + 1) + ' / ' + QS.length + '</span></div>' +
      '  <p class="qtext">' + q.q + '</p>' +
      '  <div class="opts">' + q.a.map(function (t, i) {
        return '<button class="opt" data-i="' + i + '"><span class="opt__k">' + 'ABC'[i] + '</span><span>' + t + '</span></button>';
      }).join('') + '</div>' +
      '  <div class="feedback" id="fb"></div>' +
      '</div>';

    card.querySelector('.opts').addEventListener('click', function (e) {
      var b = e.target.closest('.opt');
      if (!b) return;
      answer(+b.dataset.i);
    });
  }

  function answer(i) {
    if (Q.locked) return;
    Q.locked = true;
    var q = QS[Q.i];
    var opts = document.querySelectorAll('.opts .opt');
    for (var k = 0; k < opts.length; k++) {
      opts[k].classList.toggle('is-right', k === q.right);
      opts[k].classList.toggle('is-wrong', k === i && i !== q.right);
    }
    if (i === q.right) Q.score++;

    var fb = $('fb');
    fb.classList.add('is-on');
    fb.innerHTML = (i === q.right ? '<b>答對。</b>' : '<b>正確答案是 ' + 'ABC'[q.right] + '。</b>') + q.why +
      '<div style="margin-top:18px"><button class="btn btn--primary" id="btnQNext">' +
      (Q.i >= QS.length - 1 ? '查看結果' : '下一題') + '</button></div>';
    $('btnQNext').addEventListener('click', function () {
      if (Q.i >= QS.length - 1) { finish(); return; }
      Q.i++; Q.locked = false; render();
    });
  }

  function finish() {
    $('scrQuiz').hidden = true;
    var score = Q.score, n = QS.length;
    var rank = score >= n ? '水源專家' : score >= n - 2 ? '見習工程師' : '初級觀察員';
    var act2 = g.Act2 ? g.Act2.C : null;
    var avg = act2 ? Math.round(act2.covSum / 7 * 100) : 0;

    $('scrEnd').hidden = false;
    $('scrEnd').innerHTML = '' +
      '<div class="endcard">' +
      '  <h2>旅程完成</h2>' +
      '  <div class="rank">' + rank + '</div>' +
      '  <div class="stats">' +
      '    <div class="stat"><b>' + score + ' / ' + n + '</b><span>測驗答對</span></div>' +
      '    <div class="stat"><b>' + avg + '%</b><span>七日平均滿足率</span></div>' +
      '    <div class="stat"><b>87.9%</b><span>水塘起始存量</span></div>' +
      '  </div>' +
      '  <p>蒸發在常溫也會發生；凝結需要低溫與凝結核；降水的形式由雲中溫度決定。<br>' +
      '香港約七成淡水來自東江，水塘在斷水時提供緩衝，但泵房與管道的輸送能力，才是短期供水的真正上限。</p>' +
      '  <button class="btn btn--primary" id="btnAgain">再走一次</button>' +
      '</div>';

    $('btnAgain').addEventListener('click', function () { g.App.restart(); });

    // 嵌入平台時回報分數（每題 100 分，滿分 600）
    if (g.parent && g.parent !== g) {
      try {
        g.parent.postMessage({ type: 'game-score', score: score * 100 }, location.origin);
      } catch (e) { /* 跨網域時略過 */ }
    }
  }

  g.Quiz = { start: start, finish: finish, Q: Q };
})(window);
