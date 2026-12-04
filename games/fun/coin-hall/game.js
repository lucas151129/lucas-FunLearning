(() => {
  "use strict";

  const BALANCE_KEY = "coin-hall-balance-v1";
  const RAIN_CHANCE = 0.1;
  const MAX_PARTICLES = 520;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const el = {
    intro: document.getElementById("intro"),
    enterBtn: document.getElementById("enterBtn"),
    game: document.getElementById("game"),
    balance: document.getElementById("balance"),
    coinBtn: document.getElementById("coinBtn"),
    flash: document.getElementById("flash"),
    fx: document.getElementById("fx"),
  };

  const ctx = el.fx.getContext("2d");
  let balance = readNumber(BALANCE_KEY);
  let playing = false;
  let lastRain = 0;
  let rainTimer = 0;
  let audio = null;
  let coinSprite = null;
  let particles = [];
  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let dpr = 1;
  let lastFrame = performance.now();

  function readNumber(key) {
    try {
      const value = Number(localStorage.getItem(key) || 0);
      return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
    } catch (err) { return 0; }
  }

  function save() {
    try { localStorage.setItem(BALANCE_KEY, String(balance)); } catch (err) { /* private mode */ }
  }

  function formatNumber(value) {
    return new Intl.NumberFormat("zh-HK").format(value);
  }

  function fitBalance() {
    const text = formatNumber(balance);
    const box = el.coinBtn.clientWidth || 220;
    const chars = Math.max(1, text.length);
    const size = Math.min(box * 0.34, (box * 0.62) / (chars * 0.55));
    el.balance.style.fontSize = Math.max(15, size) + "px";
    el.balance.textContent = text;
  }

  function renderBalance(pop = false) {
    fitBalance();
    el.coinBtn.setAttribute("aria-label", "按一下，存款加一；目前存款 " + formatNumber(balance));
    if (pop) {
      el.balance.classList.remove("pop");
      void el.balance.offsetWidth;
      el.balance.classList.add("pop");
    }
  }

  function ensureAudio() {
    if (!audio) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      audio = new AudioCtx();
    }
    if (audio.state === "suspended") audio.resume();
    return audio;
  }

  function tone(freq, duration, type, volume, when = 0) {
    const ac = ensureAudio();
    if (!ac) return;
    const start = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume || 0.028, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(ac.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  function coinSound() {
    tone(820, 0.075, "triangle", 0.022);
    tone(1230, 0.09, "sine", 0.012, 0.012);
  }

  function rainSound() {
    [523, 659, 784, 1047, 1319, 1568, 2093].forEach((note, i) => {
      tone(note, 0.16, "triangle", 0.017, i * 0.075);
      tone(note * 2, 0.12, "sine", 0.008, i * 0.075 + 0.02);
    });
  }

  function chime() {
    tone(523, 0.35, "sine", 0.02);
    tone(784, 0.42, "sine", 0.014, 0.08);
    tone(1047, 0.5, "sine", 0.01, 0.16);
  }

  function makeCoinSprite() {
    const size = 128;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const d = c.getContext("2d");
    const r = size / 2;
    const grad = d.createRadialGradient(r * .7, r * .55, r * .1, r, r, r);
    grad.addColorStop(0, "#fffbe0");
    grad.addColorStop(.18, "#ffe996");
    grad.addColorStop(.48, "#f3bd3a");
    grad.addColorStop(.78, "#ca8117");
    grad.addColorStop(1, "#8a4c08");
    d.fillStyle = grad;
    d.beginPath();
    d.arc(r, r, r * .92, 0, Math.PI * 2);
    d.fill();
    d.strokeStyle = "rgba(255, 248, 194, .86)";
    d.lineWidth = 3;
    d.beginPath();
    d.arc(r, r, r * .79, 0, Math.PI * 2);
    d.stroke();
    d.strokeStyle = "rgba(116, 59, 3, .5)";
    d.lineWidth = 2;
    d.beginPath();
    d.arc(r, r, r * .62, 0, Math.PI * 2);
    d.stroke();
    d.fillStyle = "rgba(112, 55, 2, .74)";
    d.font = "700 50px Georgia, serif";
    d.textAlign = "center";
    d.textBaseline = "middle";
    d.fillText("¥", r, r + 3);
    d.fillStyle = "rgba(255, 255, 231, .36)";
    d.beginPath();
    d.ellipse(r * .62, r * .42, r * .28, r * .11, -.65, 0, Math.PI * 2);
    d.fill();
    return c;
  }

  function resizeCanvas() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    el.fx.width = Math.floor(vw * dpr);
    el.fx.height = Math.floor(vh * dpr);
    el.fx.style.width = vw + "px";
    el.fx.style.height = vh + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fitBalance();
  }

  function buttonCenter() {
    const rect = el.coinBtn.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, w: rect.width, h: rect.height };
  }

  function addParticle(p) {
    if (particles.length >= MAX_PARTICLES) particles.shift();
    particles.push(p);
  }

  function spawnBurst(count) {
    const center = buttonCenter();
    const n = reducedMotion ? Math.min(5, count) : count;
    for (let i = 0; i < n; i += 1) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.8;
      const speed = 500 + Math.random() * 620;
      addParticle({
        type: "coin",
        x: center.x + (Math.random() - .5) * center.w * .36,
        y: center.y + (Math.random() - .5) * 18,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 90,
        size: 19 + Math.random() * 19,
        rot: Math.random() * Math.PI * 2,
        spin: (Math.random() - .5) * 9,
        flip: Math.random() * Math.PI * 2,
        flipSpeed: 6 + Math.random() * 9,
        gravity: 1550,
        life: 1.8 + Math.random() * 1.1,
        age: 0,
      });
    }
    for (let i = 0; i < Math.ceil(n / 2); i += 1) {
      spark(center.x + (Math.random() - .5) * center.w * 1.1, center.y + (Math.random() - .5) * 30, 1);
    }
  }

  function spawnRain(count = 100) {
    const n = reducedMotion ? 28 : count;
    for (let i = 0; i < n; i += 1) {
      addParticle({
        type: "coin",
        x: Math.random() * vw,
        y: -40 - Math.random() * vh * .65,
        vx: (Math.random() - .5) * 160,
        vy: 300 + Math.random() * 390,
        size: 16 + Math.random() * 23,
        rot: Math.random() * Math.PI * 2,
        spin: (Math.random() - .5) * 7,
        flip: Math.random() * Math.PI * 2,
        flipSpeed: 5 + Math.random() * 8,
        gravity: 520,
        life: 2.8 + Math.random() * 1.8,
        age: 0,
      });
    }
    for (let i = 0; i < (reducedMotion ? 10 : 35); i += 1) {
      spark(Math.random() * vw, Math.random() * vh * .6, 1.4);
    }
  }

  function spark(x, y, scale = 1) {
    addParticle({
      type: "spark",
      x, y,
      vx: (Math.random() - .5) * 220,
      vy: (Math.random() - .5) * 220,
      size: (1.5 + Math.random() * 3) * scale,
      life: .35 + Math.random() * .45,
      age: 0,
      gravity: 60,
    });
  }

  function triggerRain(force = false) {
    const now = performance.now();
    if (!force && now - lastRain < 80) return;
    lastRain = now;
    window.clearTimeout(rainTimer);
    document.body.classList.add("rain");
    flash(0.75);
    shake();
    spawnRain(100);
    rainSound();
    rainTimer = window.setTimeout(() => document.body.classList.remove("rain"), 2400);
  }

  function flash(strength = .5) {
    if (reducedMotion) return;
    el.flash.style.opacity = String(strength);
    el.flash.classList.remove("on");
    void el.flash.offsetWidth;
    el.flash.classList.add("on");
    window.setTimeout(() => { el.flash.classList.remove("on"); el.flash.style.opacity = ""; }, 430);
  }

  function shake() {
    if (reducedMotion) return;
    document.body.classList.remove("shake");
    void document.body.offsetWidth;
    document.body.classList.add("shake");
    window.setTimeout(() => document.body.classList.remove("shake"), 240);
  }

  function press() {
    if (!playing) return;
    ensureAudio();
    balance += 1;
    save();
    renderBalance(true);
    coinSound();
    spawnBurst(13);
    flash(0.24);
    shake();
    if (Math.random() < RAIN_CHANCE) triggerRain();
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += (p.gravity || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.type === "coin") {
        p.rot += p.spin * dt;
        p.flip += p.flipSpeed * dt;
      }
      if (p.type === "coin" && p.y > vh + 80) particles.splice(i, 1);
    }
  }

  function drawParticles() {
    ctx.clearRect(0, 0, vw, vh);
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      const alpha = Math.min(1, (1 - p.age / p.life) * 2.2);
      if (p.type === "spark") {
        ctx.globalAlpha = Math.max(0, alpha) * .9;
        ctx.fillStyle = "#ffe89a";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      const sx = Math.max(.12, Math.abs(Math.cos(p.flip)));
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(sx, 1);
      if (coinSprite) ctx.drawImage(coinSprite, -p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    const dt = Math.min(.033, (now - lastFrame) / 1000);
    lastFrame = now;
    updateParticles(dt);
    drawParticles();
    requestAnimationFrame(frame);
  }

  function enterGame() {
    if (playing) return;
    playing = true;
    el.intro.classList.add("hidden");
    document.body.classList.add("playing");
    el.game.setAttribute("aria-hidden", "false");
    renderBalance(false);
    ensureAudio();
    chime();
    window.setTimeout(() => el.coinBtn.focus({ preventScroll: true }), 400);
  }

  function reset() {
    balance = 0;
    save();
    renderBalance(true);
  }

  el.enterBtn.addEventListener("click", enterGame);
  el.coinBtn.addEventListener("click", press);
  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("pagehide", save);

  coinSprite = makeCoinSprite();
  resizeCanvas();
  renderBalance(false);
  requestAnimationFrame(frame);

  window.__COIN_HALL__ = {
    get balance() { return balance; },
    get playing() { return playing; },
    press,
    rain: triggerRain,
    reset,
  };
})();
