/* world.js — 場景繪製：天空、太陽、山、城市、海、雲、粒子、水滴角色 */
(function (g) {
  'use strict';

  var VW = 1600, VH = 900, HZ = 620, PPM = 0.22;

  var S = {
    mode: 'world',
    camAlt: 0,
    sun: 0.6,
    wind: 0.35,
    cloud: 0,
    cloudAlt: 2200,
    night: 0,
    stage: 0,
    coldLine: null,
    drop: null,
    collect: null,
    vaporRate: 0,
    rainRate: 0
  };

  var cv = null, ctx = null, dpr = 1, sc = 1, ox = 0, oy = 0;
  var T = 0;
  var blinkAt = 0, blinking = 0;

  /* ---------- 小工具 ---------- */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function rgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mix(a, b, k) {
    var A = rgb(a), B = rgb(b);
    return 'rgb(' + Math.round(lerp(A[0], B[0], k)) + ',' + Math.round(lerp(A[1], B[1], k)) + ',' + Math.round(lerp(A[2], B[2], k)) + ')';
  }
  function rgba(a, al) { return 'rgba(' + a[0] + ',' + a[1] + ',' + a[2] + ',' + al + ')'; }

  function camY(alt) { return clamp(0.6 * (alt * PPM - 60), 0, 700); }
  function horizon(cam) { return HZ + cam; }
  function altToY(alt, cam) { return HZ - alt * PPM + cam; }

  /* ---------- 粒子 ---------- */
  var vapor = [], rains = [], splashes = [], mists = [];

  function spawnVapor(dt, cam) {
    var n = S.vaporRate * dt * 26;
    var hz = horizon(cam);
    for (var i = 0; i < n || Math.random() < (n % 1); i++) {
      if (vapor.length > 220) break;
      vapor.push({
        x: 160 + Math.random() * 1280,
        y: hz - 2 - Math.random() * 10,
        vx: (Math.random() - 0.5) * 14,
        vy: -(26 + Math.random() * 34) * (0.6 + S.wind * 0.7),
        r: 1.6 + Math.random() * 2.8,
        ph: Math.random() * 6.28,
        life: 0,
        ttl: 5 + Math.random() * 4
      });
    }
  }

  function spawnRain(dt, cam, x0, y0) {
    var n = S.rainRate * dt * 90;
    for (var i = 0; i < n; i++) {
      if (rains.length > 320) break;
      rains.push({
        x: (x0 || 800) + (Math.random() - 0.5) * 620,
        y: (y0 || 260) + Math.random() * 200,
        vy: 620 + Math.random() * 260,
        len: 10 + Math.random() * 16,
        a: 0.25 + Math.random() * 0.4
      });
    }
  }

  function splash(x, y) {
    if (splashes.length > 60) return;
    splashes.push({ x: x, y: y, r: 2, life: 0, ttl: 0.75 });
  }

  function updateParticles(dt, cam) {
    if (S.vaporRate > 0) spawnVapor(dt, cam);
    if (S.rainRate > 0) spawnRain(dt, cam, S.drop ? S.drop.x : 800, HZ - 500 + cam);

    var hz = horizon(cam), i, p;
    for (i = vapor.length - 1; i >= 0; i--) {
      p = vapor[i];
      p.life += dt;
      p.y += p.vy * dt;
      p.x += (p.vx + Math.sin(T * 1.6 + p.ph) * 16) * dt;
      if (p.life > p.ttl || p.y < 130) vapor.splice(i, 1);
    }
    for (i = rains.length - 1; i >= 0; i--) {
      p = rains[i];
      p.y += p.vy * dt;
      p.x += 40 * dt;
      if (p.y > hz + 30) { splash(p.x, hz + 4); rains.splice(i, 1); }
    }
    for (i = splashes.length - 1; i >= 0; i--) {
      p = splashes[i];
      p.life += dt;
      p.r += dt * 46;
      if (p.life > p.ttl) splashes.splice(i, 1);
    }
  }

  function drawParticles(cam) {
    var i, p;
    ctx.save();
    for (i = 0; i < vapor.length; i++) {
      p = vapor[i];
      var k = 1 - p.life / p.ttl;
      ctx.globalAlpha = 0.58 * k * (0.55 + S.sun * 0.6);
      ctx.fillStyle = '#f2fbff';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.284); ctx.fill();
      ctx.globalAlpha = 0.25 * k;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 1.9, 0, 6.284); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(233,248,255,.75)';
    for (i = 0; i < rains.length; i++) {
      p = rains[i];
      ctx.globalAlpha = p.a;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.len * 0.16, p.y + p.len);
      ctx.stroke();
    }
    for (i = 0; i < splashes.length; i++) {
      p = splashes[i];
      ctx.globalAlpha = (1 - p.life / p.ttl) * 0.55;
      ctx.strokeStyle = '#dff6ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.r, p.r * 0.34, 0, 0, 6.284);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------- 天空 ---------- */
  function drawSky(cam) {
    var u = clamp(cam / 700, 0, 1);
    var g1 = ctx.createLinearGradient(0, 0, 0, HZ + cam);
    g1.addColorStop(0, mix('#5aa7dd', '#0d4472', u));
    g1.addColorStop(0.52, mix('#9ed3f4', '#2f7eb4', u));
    g1.addColorStop(1, mix('#e9f8ff', '#9fd6f2', u));
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, VW, VH);

    // 地平線附近的暖光
    var hz = horizon(cam);
    var g2 = ctx.createLinearGradient(0, hz - 190, 0, hz + 60);
    g2.addColorStop(0, 'rgba(255,246,214,0)');
    g2.addColorStop(0.75, 'rgba(255,246,214,' + (0.30 * (1 - u * 0.7)) + ')');
    g2.addColorStop(1, 'rgba(255,246,214,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, hz - 190, VW, 250);
  }

  function drawSun(cam) {
    var x = 1218, y = 158 + cam * 0.12;
    var k = 0.55 + S.sun * 0.75;
    ctx.save();
    var gl = ctx.createRadialGradient(x, y, 4, x, y, 340 * k);
    gl.addColorStop(0, 'rgba(255,253,235,1)');
    gl.addColorStop(0.07, 'rgba(255,247,200,.92)');
    gl.addColorStop(0.22, 'rgba(255,236,168,.38)');
    gl.addColorStop(0.55, 'rgba(255,228,150,.12)');
    gl.addColorStop(1, 'rgba(255,228,150,0)');
    ctx.fillStyle = gl;
    ctx.fillRect(x - 400, y - 400, 800, 800);

    var core = ctx.createRadialGradient(x - 12, y - 12, 2, x, y, 46);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.62, '#fff9e6');
    core.addColorStop(1, '#ffe9b8');
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(x, y, 44, 0, 6.284); ctx.fill();
    ctx.restore();
  }

  /* ---------- 雲 ---------- */
  var CLOUDS = [
    { x: 210, alt: 1420, s: 1.25, sp: 5, seed: 1 },
    { x: 640, alt: 1980, s: 0.85, sp: 8, seed: 2 },
    { x: 1080, alt: 1180, s: 1.05, sp: 6, seed: 3 },
    { x: 1440, alt: 2180, s: 0.75, sp: 9, seed: 4 },
    { x: 300, alt: 2080, s: 0.65, sp: 7, seed: 5 }
  ];

  function puff(x, y, r, a) {
    var gr = ctx.createRadialGradient(x - r * 0.25, y - r * 0.35, r * 0.1, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,' + a + ')');
    gr.addColorStop(0.62, 'rgba(246,252,255,' + (a * 0.92) + ')');
    gr.addColorStop(1, 'rgba(214,238,252,0)');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.284); ctx.fill();
  }

  function drawCloud(cx, cy, s, seed, alpha, tint) {
    var parts = [
      [0, 0, 58], [-52, 12, 44], [52, 10, 46], [-96, 20, 30], [96, 18, 32],
      [-24, -26, 40], [30, -22, 36], [70, -6, 30], [-74, -2, 28]
    ];
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var wob = Math.sin(T * 0.6 + seed + i) * 2.2;
      puff(cx + p[0] * s, cy + p[1] * s + wob, p[2] * s * (0.92 + 0.08 * Math.sin(T + i)), alpha);
    }
  }

  function drawClouds(cam, alpha) {
    for (var i = 0; i < CLOUDS.length; i++) {
      var c = CLOUDS[i];
      var x = ((c.x + T * c.sp) % (VW + 500)) - 250;
      var y = altToY(c.alt, cam);
      if (y < -220 || y > VH + 120) continue;
      drawCloud(x, y, c.s * 1.05, c.seed, alpha * 0.95);
    }
  }

  /* ---------- 山與城市 ---------- */
  function ridge(y0, amp, seed, color, alpha) {
    ctx.beginPath();
    ctx.moveTo(-40, y0 + 260);
    for (var x = -40; x <= VW + 40; x += 24) {
      var n = Math.sin(x * 0.0031 + seed) * 0.5 + Math.sin(x * 0.0077 + seed * 2.3) * 0.28 + Math.sin(x * 0.013 + seed * 4.1) * 0.14;
      ctx.lineTo(x, y0 - (0.35 + 0.65 * (n * 0.5 + 0.5)) * amp);
    }
    ctx.lineTo(VW + 40, y0 + 260);
    ctx.closePath();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawMountains(cam, night) {
    var hz = horizon(cam);
    if (night) {
      ridge(hz + 6, 235, 1.7, '#123850', 0.95);
      ridge(hz + 14, 150, 5.2, '#0e2c42', 0.95);
      ridge(hz + 18, 84, 9.4, '#0a2133', 0.95);
      return;
    }
    ridge(hz + 6, 235, 1.7, '#9dc6e0', 0.85);
    ridge(hz + 14, 150, 5.2, '#6f9fbe', 0.95);
    ridge(hz + 18, 84, 9.4, '#4f7f9d', 0.9);
  }

  var CITY = (function () {
    var a = [], x = 880, rnd = 12345;
    function r() { rnd = (rnd * 1103515245 + 12345) & 0x7fffffff; return rnd / 0x7fffffff; }
    while (x < 1600) {
      var w = 26 + r() * 46;
      var h = 46 + r() * 150;
      a.push({ x: x, w: w, h: h, top: r() > 0.72 ? 1 : 0, lit: r() });
      x += w + 4 + r() * 10;
    }
    return a;
  })();

  function drawCity(cam, night) {
    var hz = horizon(cam);
    var i, b;
    var farC = night ? 'rgba(30,66,92,.75)' : 'rgba(176,204,222,.55)';
    var nearC = night ? 'rgba(18,46,66,.95)' : 'rgba(120,154,180,.92)';
    // 遠排
    ctx.fillStyle = farC;
    for (i = 0; i < CITY.length; i++) {
      b = CITY[i];
      ctx.fillRect(b.x + 16, hz - b.h * 0.78, b.w * 0.92, b.h * 0.78 + 10);
    }
    // 近排
    for (i = 0; i < CITY.length; i++) {
      b = CITY[i];
      var top = hz - b.h;
      ctx.fillStyle = nearC;
      ctx.fillRect(b.x, top, b.w, b.h + 12);
      if (b.top) {
        ctx.beginPath();
        ctx.moveTo(b.x + b.w / 2, top - b.w * 0.5);
        ctx.lineTo(b.x + b.w, top);
        ctx.lineTo(b.x, top);
        ctx.closePath();
        ctx.fill();
      }
      if (S.night > 0.02) {
        var rows = Math.floor(b.h / 16);
        for (var ry = 0; ry < rows; ry++) {
          for (var rx = 0; rx < 3; rx++) {
            if ((rx * 7 + ry * 13 + i * 5) % 5 === 0) {
              var lx = b.x + 6 + rx * (b.w - 12) / 3;
              var ly = top + 8 + ry * 16;
              ctx.fillStyle = 'rgba(255,214,140,' + (0.55 * S.night) + ')';
              ctx.fillRect(lx, ly, 3.2, 4.2);
            }
          }
        }
      }
    }
  }

  /* ---------- 海 ---------- */
  function drawSea(cam) {
    var hz = horizon(cam);
    if (hz > VH) return;
    var g1 = ctx.createLinearGradient(0, hz, 0, VH + 80);
    g1.addColorStop(0, '#63b7d9');
    g1.addColorStop(0.08, '#3f9cc9');
    g1.addColorStop(0.55, '#20729f');
    g1.addColorStop(1, '#10537b');
    ctx.fillStyle = g1;
    ctx.fillRect(0, hz, VW, VH - hz + 40);

    // 太陽倒影
    var sunx = 1218, k = S.sun;
    ctx.save();
    for (var i = 0; i < 26; i++) {
      var yy = hz + 6 + i * ((VH - hz) / 26) * 1.05;
      var wd = 16 + i * 5 + Math.sin(T * 1.4 + i * 0.9) * 7;
      ctx.globalAlpha = (0.16 - i * 0.004) * (0.4 + k);
      ctx.fillStyle = '#fff3c9';
      ctx.beginPath();
      ctx.ellipse(sunx + Math.sin(T * 0.9 + i) * 12, yy, wd, 2.1, 0, 0, 6.284);
      ctx.fill();
    }
    ctx.restore();

    // 波紋
    ctx.save();
    ctx.lineWidth = 1.4;
    for (var j = 0; j < 22; j++) {
      var y2 = hz + 18 + j * ((VH - hz) / 22) * 1.05;
      var off = Math.sin(T * 0.8 + j * 0.55) * 26;
      var alpha = 0.035 + (j / 22) * 0.09;
      ctx.strokeStyle = 'rgba(220,248,255,' + alpha + ')';
      ctx.beginPath();
      ctx.moveTo(-40 + off, y2);
      ctx.lineTo(VW + 40 + off, y2);
      ctx.stroke();
    }
    ctx.restore();

    // 岸線與地平線霧氣
    var g2 = ctx.createLinearGradient(0, hz - 18, 0, hz + 18);
    g2.addColorStop(0, 'rgba(224,245,255,0)');
    g2.addColorStop(0.5, 'rgba(224,245,255,.32)');
    g2.addColorStop(1, 'rgba(224,245,255,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, hz - 18, VW, 36);
  }

  /* ---------- 0°C 線 ---------- */
  function drawColdLine(cam) {
    if (S.coldLine == null) return;
    var y = altToY(S.coldLine, cam);
    if (y < 40 || y > VH - 40) return;
    ctx.save();
    ctx.setLineDash([12, 10]);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(VW - 60, y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '600 15px "Microsoft JhengHei","PingFang TC",sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.textAlign = 'right';
    ctx.fillText('0°C 等溫線　' + Math.round(S.coldLine).toLocaleString() + ' m', VW - 70, y - 12);
    ctx.restore();
  }

  /* ---------- 玩家的雲 ---------- */
  function drawPlayerCloud(cam) {
    var x = S.drop ? S.drop.x : 800;
    var alt = S.cloudAlt;
    var y = altToY(alt, cam);
    var k = S.cloud;
    ctx.save();
    ctx.globalAlpha = clamp(k * 1.15, 0, 1);
    drawCloud(x, y, 0.55 + k * 1.05, 7, 0.9 * clamp(k * 1.4, 0, 1));
    ctx.restore();
  }

  /* ---------- 水滴角色 ---------- */
  function drawDroplet(d) {
    var r = d.r || 46;
    var bob = d.bob || 0;
    var x = d.x, y = d.y + bob;
    var mood = d.mood || 'happy';
    var tilt = d.tilt || 0;

    ctx.save();
    if (d.shadow !== false) {
      ctx.globalAlpha = 0.20;
      ctx.fillStyle = '#04263c';
      ctx.beginPath();
      ctx.ellipse(x, y + r * 1.12, r * 0.78, r * 0.20, 0, 0, 6.284);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.translate(x, y);
    ctx.rotate(tilt);
    var sq = d.squash || 0;
    ctx.scale(1 + sq * 0.08, 1 - sq * 0.08);

    // 身體
    ctx.beginPath();
    var a1 = Math.PI * 0.16, a2 = Math.PI * 0.84;
    ctx.arc(0, 0, r, a1, a2, false);
    var x1 = r * Math.cos(a2), y1 = r * Math.sin(a2);
    var x2 = r * Math.cos(a1), y2 = r * Math.sin(a1);
    ctx.bezierCurveTo(x1 * 0.95, -r * 0.55, -r * 0.28, -r * 1.32, 0, -r * 1.52);
    ctx.bezierCurveTo(r * 0.28, -r * 1.32, x2 * 0.95, -r * 0.55, x2, y2);
    ctx.closePath();

    var bg = ctx.createRadialGradient(-r * 0.34, -r * 0.40, r * 0.12, 0, r * 0.1, r * 1.55);
    bg.addColorStop(0, '#dff6ff');
    bg.addColorStop(0.34, '#86d2f7');
    bg.addColorStop(0.72, '#3ba0dd');
    bg.addColorStop(1, '#1a6ea8');
    ctx.fillStyle = bg;
    ctx.fill();

    // 邊緣光
    ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 反光
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.rotate(-0.5);
    var hl = ctx.createRadialGradient(-r * 0.42, -r * 0.58, 1, -r * 0.42, -r * 0.58, r * 0.46);
    hl.addColorStop(0, 'rgba(255,255,255,.95)');
    hl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hl;
    ctx.beginPath();
    ctx.ellipse(-r * 0.42, -r * 0.58, r * 0.26, r * 0.4, 0, 0, 6.284);
    ctx.fill();
    ctx.restore();

    // 眼睛
    var blink = blinking > 0 ? 0.12 : 1;
    var ex = r * 0.30, ey = r * 0.02, er = r * 0.205;
    for (var s = -1; s <= 1; s += 2) {
      ctx.save();
      ctx.translate(s * ex, ey);
      ctx.scale(1, blink);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, 0, er, 0, 6.284); ctx.fill();
      ctx.fillStyle = '#123047';
      var pr = er * 0.56;
      ctx.beginPath(); ctx.arc(s * 1.6, 1.4, pr, 0, 6.284); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.95)';
      ctx.beginPath(); ctx.arc(s * 1.6 - pr * 0.42, 1.4 - pr * 0.5, pr * 0.38, 0, 6.284); ctx.fill();
      ctx.restore();
    }

    // 嘴
    ctx.strokeStyle = '#123047';
    ctx.lineWidth = r * 0.055;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood === 'worried') {
      ctx.arc(0, r * 0.52, r * 0.17, Math.PI * 1.15, Math.PI * 1.85);
    } else if (mood === 'oh') {
      ctx.fillStyle = '#123047';
      ctx.ellipse(0, r * 0.46, r * 0.10, r * 0.13, 0, 0, 6.284);
      ctx.fill();
    } else {
      ctx.arc(0, r * 0.30, r * 0.19, Math.PI * 0.18, Math.PI * 0.82);
    }
    ctx.stroke();

    // 腮紅
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#ff8f9a';
    ctx.beginPath(); ctx.ellipse(-r * 0.56, r * 0.34, r * 0.12, r * 0.07, 0, 0, 6.284); ctx.fill();
    ctx.beginPath(); ctx.ellipse(r * 0.56, r * 0.34, r * 0.12, r * 0.07, 0, 0, 6.284); ctx.fill();
    ctx.restore();
  }

  /* ---------- 夜間 ---------- */
  function drawNight(cam) {
    var g1 = ctx.createLinearGradient(0, 0, 0, VH);
    g1.addColorStop(0, '#06182a');
    g1.addColorStop(0.55, '#0d3149');
    g1.addColorStop(1, '#081f30');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, VW, VH);

    // 月亮
    var mx = 1290, my = 165;
    var gl = ctx.createRadialGradient(mx, my, 8, mx, my, 150);
    gl.addColorStop(0, 'rgba(214,236,255,.30)');
    gl.addColorStop(0.45, 'rgba(214,236,255,.10)');
    gl.addColorStop(1, 'rgba(214,236,255,0)');
    ctx.fillStyle = gl;
    ctx.fillRect(mx - 170, my - 170, 340, 340);
    ctx.fillStyle = 'rgba(232,244,255,.96)';
    ctx.beginPath(); ctx.arc(mx, my, 27, 0, 6.284); ctx.fill();
    ctx.fillStyle = 'rgba(196,216,236,.55)';
    ctx.beginPath(); ctx.arc(mx - 8, my - 5, 6, 0, 6.284); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 7, my + 7, 4, 0, 6.284); ctx.fill();

    // 星星
    for (var i = 0; i < 60; i++) {
      var sx = (i * 733) % VW, sy = (i * 271) % 420;
      ctx.globalAlpha = 0.25 + 0.45 * Math.abs(Math.sin(T * 0.6 + i));
      ctx.fillStyle = '#dff1ff';
      ctx.fillRect(sx, sy, 1.8, 1.8);
    }
    ctx.globalAlpha = 1;

    drawMountains(cam, true);
    drawCity(cam, true);

    var hz = horizon(cam);
    var g2 = ctx.createLinearGradient(0, hz, 0, VH);
    g2.addColorStop(0, '#0b2f48');
    g2.addColorStop(1, '#04121e');
    ctx.fillStyle = g2;
    ctx.fillRect(0, hz, VW, VH - hz);

    // 城市倒影
    ctx.save();
    for (var k = 0; k < CITY.length; k++) {
      var b = CITY[k];
      if (b.lit < 0.35) continue;
      ctx.globalAlpha = 0.05 + b.lit * 0.05;
      ctx.fillStyle = '#ffd68c';
      ctx.fillRect(b.x + b.w * 0.3, hz + 6, 4, 60 + (b.h % 30));
    }
    ctx.restore();
  }

  /* ---------- 主繪製 ---------- */
  function draw(dt) {
    T += dt;
    blinking = Math.max(0, blinking - dt);
    if (T > blinkAt) { blinking = 0.12; blinkAt = T + 2.4 + Math.random() * 3.6; }

    var cam = camY(S.camAlt);
    ctx.clearRect(0, 0, VW, VH);

    if (S.night > 0.5) {
      drawNight(cam);
    } else {
      drawSky(cam);
      drawSun(cam);
      drawClouds(cam, 0.55);
      drawMountains(cam);
      drawCity(cam);
      drawSea(cam);

      // 高空時，地面沒入霧氣
      if (cam > 40) {
        var a = Math.min(0.94, (cam - 40) / 560);
        var gh = ctx.createLinearGradient(0, VH * 0.56, 0, VH);
        gh.addColorStop(0, 'rgba(224,243,255,0)');
        gh.addColorStop(1, 'rgba(224,243,255,' + a + ')');
        ctx.fillStyle = gh;
        ctx.fillRect(0, VH * 0.56, VW, VH * 0.44);
      }

      if (S.coldLine != null) drawColdLine(cam);
      if (S.cloud > 0.015) drawPlayerCloud(cam);
      updateParticles(dt, cam);
      drawParticles(cam);
    }

    if (S.drop) drawDroplet(S.drop);

    // 暗角，收住畫面邊緣
    var vg = ctx.createRadialGradient(800, 430, 320, 800, 450, 980);
    vg.addColorStop(0, 'rgba(2,24,42,0)');
    vg.addColorStop(1, S.night > 0.5 ? 'rgba(0,8,16,.42)' : 'rgba(2,24,42,.10)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VW, VH);
  }

  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    cv.style.width = w + 'px';
    cv.style.height = h + 'px';
    sc = Math.max(w / VW, h / VH);
    ox = (w - VW * sc) / 2;
    oy = (h - VH * sc) / 2;
    ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * ox, dpr * oy);
  }

  function init(canvas) {
    cv = canvas;
    ctx = cv.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
  }

  g.W = {
    S: S,
    init: init,
    resize: resize,
    draw: draw,
    screenY: function (alt) { return HZ - alt * PPM + camY(alt); },
    ground: function () { return horizon(camY(S.camAlt)); }
  };
})(window);


