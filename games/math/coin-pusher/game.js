(() => {
  "use strict";

  const BANK = [
    ["8 + 5", 13], ["17 - 9", 8], ["6 × 4", 24], ["18 ÷ 3", 6],
    ["9 + 7", 16], ["15 - 6", 9], ["7 × 3", 21], ["32 ÷ 4", 8],
    ["14 + 8", 22], ["20 - 7", 13], ["5 × 6", 30], ["27 ÷ 3", 9],
    ["12 + 9", 21], ["16 - 8", 8], ["8 × 4", 32], ["40 ÷ 5", 8],
    ["13 + 6", 19], ["25 - 9", 16], ["9 × 2", 18], ["36 ÷ 4", 9],
  ];
  const TYPE_VALUE = { gold: 1, silver: 3, ruby: 5, rainbow: 12 };
  const TYPE_NAME = { gold: "金幣", silver: "銀幣", ruby: "紅寶幣", rainbow: "彩虹幣" };
  const TYPE_COLOR = { gold: 0xd9a13b, silver: 0xcbd6e2, ruby: 0xc94858, rainbow: 0x9e6bff };
  const MAX_COINS = 170;
  const COIN_R = 16;
  const TABLE = { xMin: -242, xMax: 242, zBack: -180, zFront: 200 };
  const PUSHER = { min: -58, max: 140, depth: 72, width: 520 };
  const DROP_Z = 116;
  const LIP_Z = 192;
  const LIP_SPEED = 80;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const el = {
    scene: document.getElementById("scene"),
    tableArea: document.getElementById("tableArea"),
    earned: document.getElementById("earned"),
    wallet: document.getElementById("wallet"),
    progress: document.getElementById("progress"),
    tableQuestion: document.getElementById("tableQuestion"),
    speedTag: document.getElementById("speedTag"),
    speedFill: document.getElementById("speedFill"),
    question: document.getElementById("question"),
    options: document.getElementById("options"),
    feedback: document.getElementById("feedback"),
    nextBtn: document.getElementById("nextBtn"),
    intro: document.getElementById("intro"),
    startBtn: document.getElementById("startBtn"),
    result: document.getElementById("result"),
    resultLine: document.getElementById("resultLine"),
    resultEarned: document.getElementById("resultEarned"),
    againBtn: document.getElementById("againBtn"),
  };

  const state = {
    started: false,
    playing: false,
    over: false,
    qIndex: 0,
    correct: 0,
    wallet: 10,
    earned: 0,
    phase: "choose",
    selected: null,
    qStart: 0,
    elapsed: 0,
    sweep: 0,
    answered: 0,
    pusherStart: 0,
    questions: [],
  };

  const coins = [];
  const trayCoins = [];
  let time = 0;
  let pusherZ = PUSHER.min;
  let prevPusherZ = PUSHER.min;
  let pusherSpeed = 0;
  let shake = 0;
  let audio = null;
  let lastFrame = performance.now();

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-420, 420, 280, -280, 1, 4000);
  const renderer = new THREE.WebGLRenderer({ canvas: el.scene, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;

  const dummy = new THREE.Object3D();

  // ---- table -------------------------------------------------------------
  const matWood = material(0x6b3d24, .66, .05);
  const matDarkWood = material(0x3c2115, .72, .04);
  const matGold = material(0xd5a23e, .28, .75);
  const matFelt = material(0x54212a, .92, 0);
  const matGlass = material(0xbfe5ef, .08, .12, .14, true);

  function material(color, roughness, metalness, opacity, transparent) {
    const linear = new THREE.Color(color).convertSRGBToLinear();
    const m = new THREE.MeshStandardMaterial({ color: linear, roughness, metalness });
    if (transparent) {
      m.transparent = true;
      m.opacity = opacity;
      m.depthWrite = false;
      m.side = THREE.DoubleSide;
    }
    return m;
  }

  function addBox(w, h, d, mat, x, y, z, cast = true, receive = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    scene.add(mesh);
    return mesh;
  }

  addBox(620, 42, 470, matDarkWood, 0, -32, 4);
  addBox(580, 12, 420, matFelt, 0, -5, -2);
  addBox(600, 10, 436, matWood, 0, -17, 0);
  addBox(26, 48, 450, matWood, -301, 18, 0);
  addBox(26, 48, 450, matWood, 301, 18, 0);
  addBox(626, 48, 26, matWood, 0, 18, -216);
  addBox(600, 5, 8, matGold, 0, 45, -204, false, false);
  addBox(8, 5, 440, matGold, -287, 45, 0, false, false);
  addBox(8, 5, 440, matGold, 287, 45, 0, false, false);
  addBox(616, 24, 100, matDarkWood, 0, -38, 258);
  addBox(576, 10, 82, matFelt, 0, -26, 260);
  addBox(616, 44, 15, matWood, 0, -17, 304);
  addBox(15, 42, 98, matWood, -301, -16, 258);
  addBox(15, 42, 98, matWood, 301, -16, 258);
  addBox(600, 5, 8, matGold, 0, 7, 214, false, false);
  // Front lip: a shallow upturned edge, so a coin needs some momentum to escape.
  const lipMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xb47a20).convertSRGBToLinear(),
    roughness: .3, metalness: .72
  });
  const frontLip = new THREE.Mesh(new THREE.BoxGeometry(584, 11, 30), lipMat);
  frontLip.position.set(0, 13, 203);
  frontLip.rotation.x = -0.34;
  frontLip.castShadow = true;
  frontLip.receiveShadow = true;
  scene.add(frontLip);
  const lipHighlight = new THREE.Mesh(new THREE.BoxGeometry(584, 2.5, 5), matGold);
  lipHighlight.position.set(0, 20.5, 215);
  lipHighlight.rotation.x = -0.34;
  scene.add(lipHighlight);

  const glassL = new THREE.Mesh(new THREE.BoxGeometry(3, 94, 420), matGlass);
  glassL.position.set(-301, 68, -2);
  scene.add(glassL);
  const glassR = glassL.clone();
  glassR.position.x = 301;
  scene.add(glassR);
  const glassB = new THREE.Mesh(new THREE.BoxGeometry(600, 94, 3), matGlass);
  glassB.position.set(0, 68, -216);
  scene.add(glassB);

  [-301, 301].forEach((x) => {
    [-216, 214].forEach((z) => {
      addBox(15, 98, 15, matWood, x, 64, z);
      addBox(19, 4, 19, matGold, x, 114, z, false, false);
    });
  });

  addBox(548, 92, 7, matDarkWood, 0, 72, -211);
  addBox(556, 5, 9, matGold, 0, 120, -211, false, false);
  const emblem = new THREE.Mesh(new THREE.TorusGeometry(36, 2.3, 12, 44), matGold);
  emblem.position.set(0, 84, -206);
  scene.add(emblem);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1100), new THREE.ShadowMaterial({ color: 0x000000, opacity: .25, transparent: true }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -58;
  ground.receiveShadow = true;
  scene.add(ground);

  scene.add(new THREE.AmbientLight(0xffe5bc, .5));
  scene.add(new THREE.HemisphereLight(0xfff0cf, 0x2a1710, .78));
  const key = new THREE.DirectionalLight(0xffd49a, 1.5);
  key.position.set(250, 580, 420);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -520;
  key.shadow.camera.right = 520;
  key.shadow.camera.top = 460;
  key.shadow.camera.bottom = -460;
  key.shadow.camera.near = 60;
  key.shadow.camera.far = 1400;
  scene.add(key);
  const fill = new THREE.PointLight(0xffb86a, .5, 1300);
  fill.position.set(-360, 260, 180);
  scene.add(fill);
  const rim = new THREE.PointLight(0x9ac9ff, .42, 1100);
  rim.position.set(360, 230, -340);
  scene.add(rim);
  const payoutGlow = new THREE.PointLight(0xffc45c, 0, 520);
  payoutGlow.position.set(0, 90, 226);
  scene.add(payoutGlow);

  const pusher = new THREE.Group();
  const pusherBody = new THREE.Mesh(new THREE.BoxGeometry(PUSHER.width, 30, 1), matDarkWood);
  pusherBody.position.y = 15;
  pusherBody.castShadow = true;
  pusherBody.receiveShadow = true;
  pusher.add(pusherBody);
  const pusherLip = new THREE.Mesh(new THREE.BoxGeometry(PUSHER.width, 10, 6), matGold);
  pusherLip.position.y = 12;
  pusher.add(pusherLip);
  const pusherTopMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x6b4228).convertSRGBToLinear(),
    roughness: .4, metalness: .2
  });
  const pusherTop = new THREE.Mesh(new THREE.BoxGeometry(PUSHER.width - 20, 3, PUSHER.depth), pusherTopMat);
  pusherTop.position.y = 31;
  pusher.add(pusherTop);
  scene.add(pusher);

  const coinGeo = new THREE.CylinderGeometry(COIN_R, COIN_R, 5, 28, 1);
  const coinMeshes = {};
  Object.keys(TYPE_COLOR).forEach((type) => {
    const mesh = new THREE.InstancedMesh(coinGeo, material(TYPE_COLOR[type], .3, .7), 90);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    coinMeshes[type] = mesh;
    scene.add(mesh);
  });

  const trayMesh = new THREE.InstancedMesh(coinGeo, material(0xd9a13b, .3, .7), 80);
  trayMesh.castShadow = true;
  trayMesh.receiveShadow = true;
  trayMesh.frustumCulled = false;
  trayMesh.count = 0;
  scene.add(trayMesh);

  const aim = new THREE.Group();
  const aimArrow = new THREE.Mesh(new THREE.ConeGeometry(10, 22, 4), new THREE.MeshBasicMaterial({ color: 0xffc247, toneMapped: false }));
  aimArrow.rotation.z = Math.PI;
  aimArrow.position.y = 34;
  aim.add(aimArrow);
  const aimBeam = new THREE.Mesh(new THREE.CylinderGeometry(4, 9, 90, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd56d, transparent: true, opacity: .08, side: THREE.DoubleSide, depthWrite: false }));
  aimBeam.position.y = 50;
  aim.add(aimBeam);
  scene.add(aim);

  // ---- coins & physics ---------------------------------------------------
  function makeCoin(x, z, type = "gold", falling = false) {
    return {
      x, z, y: falling ? 104 : 0, vx: 0, vz: 0, vy: falling ? -280 : 0,
      type, falling, rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - .5) * 1.2,
      lift: falling ? 0 : (Math.random() < .22 ? 5 : 0),
      value: TYPE_VALUE[type],
    };
  }

  function seedTable() {
    coins.length = 0;
    trayCoins.length = 0;
    // A small starter pile only. The table fills as the player answers; it
    // should never look like the whole machine is swept out on question one.
    for (let i = 0; i < 18; i += 1) {
      const col = i % 9;
      const row = Math.floor(i / 9);
      coins.push(makeCoin(
        -164 + col * 41 + (Math.random() * 2 - 1) * 2,
        92 + row * 30 + (Math.random() * 2 - 1) * 2
      ));
    }
  }

  function markerX() {
    return Math.sin(state.sweep * 1.1) * 218;
  }

  function chooseType() {
    const r = Math.random();
    if (r < .75) return "gold";
    if (r < .90) return "silver";
    if (r < .98) return "ruby";
    return "rainbow";
  }

  function dropCoins(count) {
    const mx = markerX();
    for (let i = 0; i < count; i += 1) {
      const type = chooseType();
      const c = makeCoin(mx + (Math.random() - .5) * 18, DROP_Z + (Math.random() - .5) * 12, type, true);
      coins.push(c);
      if (coins.length > MAX_COINS) coins.shift();
    }
    dropSound();
  }

  function addTrayCoin() {
    if (trayCoins.length >= 80) trayCoins.shift();
    trayCoins.push({
      x: -225 + Math.random() * 450,
      z: 236 + Math.random() * 42,
      y: -25 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
    });
  }

  function credit(c) {
    const value = TYPE_VALUE[c.type] || 1;
    state.earned += value;
    state.wallet += value;
    renderStats();
    addTrayCoin();
    payoutGlow.intensity = 2.1;
    shake = Math.min(.3, shake + .12);
    payoutSound();
    if (navigator.vibrate && !reducedMotion) navigator.vibrate(7);
  }

  function stepPhysics(dt) {
    const r2 = COIN_R * 2;
    for (let i = coins.length - 1; i >= 0; i -= 1) {
      const c = coins[i];
      if (c.falling) {
        c.vy -= 950 * dt;
        c.y += c.vy * dt;
        c.rot += c.spin * dt * .45;
        if (c.y <= 0) {
          c.y = 0;
          c.falling = false;
          c.vz = 8;
          landSound();
        }
      } else {
        c.vx *= .986;
        c.vz *= .986;
        c.x += c.vx * dt;
        c.z += c.vz * dt;
        c.rot += c.spin * dt;
        if (c.x < TABLE.xMin + COIN_R) { c.x = TABLE.xMin + COIN_R; c.vx = Math.abs(c.vx) * .28; }
        else if (c.x > TABLE.xMax - COIN_R) { c.x = TABLE.xMax - COIN_R; c.vx = -Math.abs(c.vx) * .28; }
        if (c.z < TABLE.zBack + COIN_R) { c.z = TABLE.zBack + COIN_R; c.vz = Math.abs(c.vz) * .25; }
        if (c.z < pusherZ + COIN_R && c.z > pusherZ - PUSHER.depth - 12) {
          c.z = pusherZ + COIN_R;
          if (pusherSpeed > 1) c.vz = Math.max(c.vz, pusherSpeed * .52 + 24);
        }
        // The front lip blocks slow coins; only a real push carries them over.
        if (c.z > LIP_Z && c.z < TABLE.zFront + 8 && c.vz < LIP_SPEED) {
          c.z = LIP_Z;
          c.vz = -Math.abs(c.vz) * .34;
        }
        if (c.z > TABLE.zFront + 2) {
          coins.splice(i, 1);
          credit(c);
          continue;
        }
      }
      if (c.vx > 420) c.vx = 420;
      if (c.vx < -420) c.vx = -420;
      if (c.vz > 420) c.vz = 420;
      if (c.vz < -320) c.vz = -320;
    }

    for (let i = 0; i < coins.length; i += 1) {
      const a = coins[i];
      if (a.falling) continue;
      for (let j = i + 1; j < coins.length; j += 1) {
        const b = coins[j];
        if (b.falling) continue;
        let dx = b.x - a.x;
        let dz = b.z - a.z;
        let dist = Math.hypot(dx, dz);
        if (dist === 0) { dx = .1; dz = .1; dist = Math.hypot(dx, dz); }
        if (dist >= r2) continue;
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = (r2 - dist) * .5;
        a.x -= nx * overlap; a.z -= nz * overlap;
        b.x += nx * overlap; b.z += nz * overlap;
        const rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
        if (rel < 0) {
          const impulse = -rel * .38;
          a.vx -= nx * impulse; a.vz -= nz * impulse;
          b.vx += nx * impulse; b.vz += nz * impulse;
        }
      }
    }

    for (let i = coins.length - 1; i >= 0; i -= 1) {
      const c = coins[i];
      if (c.falling) continue;
      if (c.z < pusherZ + COIN_R) {
        c.z = pusherZ + COIN_R;
        if (pusherSpeed > 1) c.vz = Math.max(c.vz, pusherSpeed * .48 + 18);
      }
      if (c.z > LIP_Z && c.z < TABLE.zFront + 8 && c.vz < LIP_SPEED) {
        c.z = LIP_Z;
        c.vz = -Math.abs(c.vz) * .34;
      }
      if (c.z > TABLE.zFront + 2) {
        coins.splice(i, 1);
        credit(c);
      }
    }
  }

  // ---- render ------------------------------------------------------------
  function updateMeshes() {
    const counts = { gold: 0, silver: 0, ruby: 0, rainbow: 0 };
    for (const c of coins) {
      const type = coinMeshes[c.type] ? c.type : "gold";
      const mesh = coinMeshes[type];
      if (counts[type] >= 90) continue;
      dummy.position.set(c.x, c.y + 2.5 + (c.lift || 0), c.z);
      dummy.rotation.set(0, c.rot, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(counts[type], dummy.matrix);
      counts[type] += 1;
    }
    Object.keys(coinMeshes).forEach((type) => {
      coinMeshes[type].count = counts[type];
      coinMeshes[type].instanceMatrix.needsUpdate = true;
    });

    for (let i = 0; i < Math.min(trayCoins.length, 80); i += 1) {
      const c = trayCoins[i];
      dummy.position.set(c.x, c.y, c.z);
      dummy.rotation.set(0, c.rot, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      trayMesh.setMatrixAt(i, dummy.matrix);
    }
    trayMesh.count = Math.min(trayCoins.length, 80);
    trayMesh.instanceMatrix.needsUpdate = true;

    const pz = pusherZ;
    const depth = Math.max(10, pz - (-200));
    pusherBody.scale.z = depth;
    pusherBody.position.z = -200 + depth / 2;
    pusherLip.position.z = pz;
    pusherTop.scale.z = Math.max(.1, depth / PUSHER.depth);
    pusherTop.position.z = -200 + depth / 2;

    aim.position.set(markerX(), 0, DROP_Z);
    aimArrow.position.y = 34 + Math.sin(time * 4) * 3;
  }

  function resize() {
    const rect = el.tableArea.getBoundingClientRect();
    const w = Math.max(2, rect.width);
    const h = Math.max(2, rect.height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    const aspect = w / h;
    let width;
    if (aspect < .7) width = 720;
    else if (aspect < 1.05) width = 840;
    else if (aspect < 1.5) width = 960;
    else width = 1040;
    const height = width / aspect;
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.position.set(0, 520, 800);
    camera.lookAt(0, -10, 20);
    camera.zoom = aspect < .8 ? 1.24 : 1.12;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  // ---- audio -------------------------------------------------------------
  function ensureAudio() {
    if (!audio) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audio = new AC();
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
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume || .02, start + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
    osc.connect(gain).connect(ac.destination);
    osc.start(start);
    osc.stop(start + duration + .02);
  }

  function dropSound() { tone(1040, .07, "triangle", .014); }
  function landSound() { tone(610, .05, "square", .005); }
  function answerSound(ok) {
    if (ok) { tone(784, .12, "triangle", .018); tone(1175, .16, "sine", .012, .07); }
    else { tone(220, .16, "sawtooth", .012); tone(180, .2, "sawtooth", .008, .05); }
  }
  function payoutSound() { tone(880, .1, "triangle", .012); tone(1320, .16, "sine", .01, .06); }
  function finishSound() {
    [523, 659, 784, 1047].forEach((n, i) => tone(n, .3, "sine", .015, i * .1));
  }

  // ---- quiz --------------------------------------------------------------
  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function optionsFor(answer) {
    const values = [answer];
    const set = new Set(values);
    const deltas = [1, -1, 2, -2, 3, -3, 4, -4, 5, 6, -5, -6];
    for (const d of deltas) {
      const v = answer + d;
      if (v >= 0 && !set.has(v) && values.length < 4) { values.push(v); set.add(v); }
    }
    return shuffle(values);
  }

  function buildQuestions() {
    state.questions = shuffle(BANK).map(([text, answer]) => ({ text, answer, options: optionsFor(answer) }));
  }

  function renderStats() {
    el.earned.textContent = String(state.earned);
    el.wallet.textContent = String(state.wallet);
    el.progress.textContent = `第 ${state.qIndex + 1} / 20 題`;
    el.tableQuestion.textContent = String(state.qIndex + 1);
  }

  function speedTier(elapsed) {
    return elapsed <= 3 ? 3 : elapsed <= 6 ? 2 : 1;
  }

  function renderQuestion() {
    state.phase = "choose";
    state.selected = null;
    state.qStart = performance.now();
    state.elapsed = 0;
    const q = state.questions[state.qIndex];
    el.question.textContent = q.text + " = ?";
    el.feedback.textContent = "越快答對，落下的金幣越多。";
    el.feedback.className = "feedback";
    el.nextBtn.hidden = true;
    el.options.replaceChildren();
    q.options.forEach((value, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "opt";
      b.dataset.i = String(i);
      b.innerHTML = `<span class="key">${"ABCD"[i]}</span><span>${value}</span>`;
      b.addEventListener("click", () => answer(i));
      el.options.appendChild(b);
    });
    renderStats();
    updateSpeed();
  }

  function updateSpeed() {
    const tier = speedTier(state.elapsed);
    el.speedTag.textContent = tier === 3 ? "秒答 ×3" : tier === 2 ? "快答 ×2" : "慢答 ×1";
    el.speedFill.style.width = Math.max(0, Math.min(100, (1 - state.elapsed / 6) * 100)) + "%";
  }

  function answer(index) {
    if (state.phase !== "choose" || !state.playing) return;
    const q = state.questions[state.qIndex];
    const value = q.options[index];
    const ok = value === q.answer;
    state.selected = index;
    state.phase = "result";
    state.elapsed = Math.max(0, (performance.now() - state.qStart) / 1000);
    const tier = speedTier(state.elapsed);
    if (state.answered === 0) state.pusherStart = time;
    state.answered += 1;
    const buttons = el.options.querySelectorAll(".opt");
    buttons.forEach((b, i) => {
      b.disabled = true;
      if (q.options[i] === q.answer) b.classList.add("is-right");
      else if (i === index) b.classList.add("is-wrong");
    });
    if (ok) {
      state.correct += 1;
      dropCoins(tier);
      el.feedback.className = "feedback good";
      el.feedback.textContent = `答對！${tier} 枚金幣落入台面。${state.elapsed.toFixed(1)} 秒。`;
      answerSound(true);
    } else {
      state.wallet = Math.max(0, state.wallet - 1);
      el.feedback.className = "feedback bad";
      el.feedback.textContent = `答錯了，正解是 ${q.answer}。金幣 -1。`;
      answerSound(false);
    }
    renderStats();
    updateSpeed();
    el.nextBtn.hidden = false;
    el.nextBtn.textContent = state.qIndex === 19 ? "看成績" : "下一題";
  }

  function nextQuestion() {
    if (state.phase !== "result") return;
    if (state.qIndex >= 19) {
      finish();
      return;
    }
    state.qIndex += 1;
    renderQuestion();
  }

  function startGame() {
    ensureAudio();
    if (!state.started) {
      state.earned = 0;
      state.started = true;
    }
    state.playing = true;
    state.over = false;
    state.qIndex = 0;
    state.correct = 0;
    state.wallet = 10;
    state.sweep = 0;
    state.answered = 0;
    state.pusherStart = 0;
    pusherZ = PUSHER.min;
    pusherSpeed = 0;
    buildQuestions();
    seedTable();
    el.intro.hidden = true;
    el.result.hidden = true;
    renderStats();
    renderQuestion();
    answerSound(true);
  }

  function finish() {
    state.playing = false;
    state.over = true;
    el.result.hidden = false;
    el.resultLine.textContent = `本輪答對 ${state.correct} / 20 題。存款會累計到下一輪。`;
    el.resultEarned.textContent = String(state.earned);
    finishSound();
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: "game-score", score: Math.min(300, state.earned) }, location.origin);
      }
    } catch (err) { /* standalone */ }
  }

  // ---- loop --------------------------------------------------------------
  function updatePusher(dt) {
    prevPusherZ = pusherZ;
    if (!state.playing || state.answered === 0) {
      pusherZ = PUSHER.min;
      pusherSpeed = 0;
      return;
    }
    const wave = (Math.sin((time - state.pusherStart) * .82 - Math.PI / 2) + 1) / 2;
    pusherZ = PUSHER.min + wave * (PUSHER.max - PUSHER.min);
    pusherSpeed = (pusherZ - prevPusherZ) / Math.max(dt, .001);
  }

  function frame(now) {
    const dt = Math.min(.05, (now - lastFrame) / 1000);
    lastFrame = now;
    time += dt;
    updatePusher(dt);
    if (state.playing) {
      state.sweep += dt;
      if (state.phase === "choose") {
        state.elapsed = (performance.now() - state.qStart) / 1000;
        updateSpeed();
      }
      stepPhysics(dt);
    }
    updateMeshes();
    let sx = 0, sy = 0;
    if (shake > 0) {
      sx = (Math.random() - .5) * shake * 24;
      sy = (Math.random() - .5) * shake * 12;
      shake *= .82;
      if (shake < .004) shake = 0;
    }
    camera.position.x = sx;
    camera.position.y = 520 + sy;
    payoutGlow.intensity *= .9;
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  el.startBtn.addEventListener("click", startGame);
  el.nextBtn.addEventListener("click", nextQuestion);
  el.againBtn.addEventListener("click", startGame);
  window.addEventListener("resize", resize);
  document.addEventListener("keydown", (event) => {
    if (state.phase !== "choose") return;
    const key = event.key.toUpperCase();
    if (["A", "B", "C", "D"].includes(key)) answer("ABCD".indexOf(key));
  });

  resize();
  seedTable();
  updateMeshes();
  renderStats();
  requestAnimationFrame(frame);

  window.__MATH_COIN__ = {
    get state() { return { playing: state.playing, earned: state.earned, wallet: state.wallet, qIndex: state.qIndex, correct: state.correct }; },
    answer,
    start: startGame,
  };
})();
