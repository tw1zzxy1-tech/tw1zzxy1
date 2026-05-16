
(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  const ui = {
    score: document.getElementById('score'),
    combo: document.getElementById('combo'),
    lives: document.getElementById('lives'),
    coins: document.getElementById('coins'),
    coinsOverlay: document.getElementById('coinsOverlay'),

    timePill: document.getElementById('timePill'),
    time: document.getElementById('time'),

    overlay: document.getElementById('overlay'),
    startBtn: document.getElementById('startBtn'),
    reviveBtn: document.getElementById('reviveBtn'),
    howBtn: document.getElementById('howBtn'),
    how: document.getElementById('how'),
    best: document.getElementById('best'),
    last: document.getElementById('last'),
    title: document.getElementById('title'),
    subtitle: document.getElementById('subtitle'),

    modeSelect: document.getElementById('modeSelect'),
    difficultySelect: document.getElementById('difficultySelect'),

    shopOpenBtn: document.getElementById('shopOpenBtn'),
    shopCloseBtn: document.getElementById('shopCloseBtn'),
    shopPanel: document.getElementById('shopPanel'),

    shopBackgrounds: document.getElementById('shopBackgrounds'),
    shopEffects: document.getElementById('shopEffects'),
    shopCursors: document.getElementById('shopCursors'),

    cheatAdd1k: document.getElementById('cheatAdd1k'),
    cheatAdd10k: document.getElementById('cheatAdd10k'),
    cheatResetWallet: document.getElementById('cheatResetWallet'),
  };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const now = () => performance.now();

  const REVIVE_BASE_COST = 500;
  const REVIVE_MAX = 3;

  const storage = {
    best: 'fruit-slice-best-v1',
    wallet: 'fruit-slice-wallet-v1',

    ownedBg: 'fruit-slice-owned-bg-v1',
    ownedFx: 'fruit-slice-owned-fx-v1',
    ownedCursor: 'fruit-slice-owned-cursor-v1',
    selBg: 'fruit-slice-selected-bg-v1',
    selFx: 'fruit-slice-selected-fx-v1',
    selCursor: 'fruit-slice-selected-cursor-v1',

    selMode: 'fruit-slice-selected-mode-v1',
    selDifficulty: 'fruit-slice-selected-difficulty-v1',
  };

  const MODES = {
    classic: { name: 'Classic', timeLimitSec: null, livesEnabled: true, bombsEnabled: true, startLives: 3, scoreMult: 1, bombDamage: 2, baseSpawn: 0.66 },
    zen: { name: 'Zen', timeLimitSec: 60, livesEnabled: false, bombsEnabled: false, startLives: 0, scoreMult: 1, bombDamage: 0, baseSpawn: 0.5 },
    arcade: { name: 'Arcade', timeLimitSec: 60, livesEnabled: true, bombsEnabled: true, startLives: 3, scoreMult: 1.15, bombDamage: 2, baseSpawn: 0.48 },
    hardcore: { name: 'Hardcore', timeLimitSec: null, livesEnabled: true, bombsEnabled: true, startLives: 1, scoreMult: 1.25, bombDamage: 3, baseSpawn: 0.52 },
  };

  const DIFFICULTIES = {
    easy: { name: 'Лёгкая', spawnMul: 1.05, bombChanceAdd: -0.02, speedMul: 0.92 },
    normal: { name: 'Нормальная', spawnMul: 1.0, bombChanceAdd: 0, speedMul: 1.0 },
    hard: { name: 'Сложная', spawnMul: 0.92, bombChanceAdd: 0.03, speedMul: 1.1 },
  };

  const BACKGROUNDS = [
    {
      id: 'classic',
      name: 'Классика',
      cost: 0,
      bodyBg:
        'radial-gradient(1200px 600px at 20% 10%, rgba(124,92,255,.22), transparent 55%), radial-gradient(900px 600px at 80% 20%, rgba(46,233,166,.16), transparent 55%), linear-gradient(180deg, #070a12, #0b1430)',
      fogA: 'rgba(124,92,255,.18)',
      fogB: 'rgba(46,233,166,.08)',
      grid: 'rgba(255,255,255,.22)',
      gridAlpha: 0.1,
    },
    {
      id: 'sunset',
      name: 'Сансет',
      cost: 600,
      bodyBg:
        'radial-gradient(1200px 700px at 30% 10%, rgba(255,159,28,.22), transparent 60%), radial-gradient(900px 700px at 70% 20%, rgba(255,59,59,.16), transparent 55%), linear-gradient(180deg, #0a0612, #251034)',
      fogA: 'rgba(255,159,28,.18)',
      fogB: 'rgba(255,59,59,.09)',
      grid: 'rgba(255,220,200,.22)',
      gridAlpha: 0.09,
    },
    {
      id: 'ice',
      name: 'Лёд',
      cost: 900,
      bodyBg:
        'radial-gradient(1200px 700px at 25% 15%, rgba(120,210,255,.20), transparent 55%), radial-gradient(900px 600px at 80% 20%, rgba(100,255,220,.12), transparent 58%), linear-gradient(180deg, #030a14, #06243a)',
      fogA: 'rgba(120,210,255,.16)',
      fogB: 'rgba(100,255,220,.08)',
      grid: 'rgba(220,245,255,.22)',
      gridAlpha: 0.08,
    },
  ];

  const EFFECTS = [
    { id: 'classic', name: 'Капли', cost: 0, splashMult: 1, bombFlash: true, particleMode: 'drops' },
    { id: 'sparkle', name: 'Искры', cost: 750, splashMult: 1.15, bombFlash: true, particleMode: 'spark' },
    { id: 'neon', name: 'Неон', cost: 1200, splashMult: 1.35, bombFlash: true, particleMode: 'glow' },
  ];

  const CURSORS = [
    { id: 'aurora', name: 'Аврора', cost: 0, stops: [{ c: [124, 92, 255], a: 0.95 }, { c: [46, 233, 166], a: 0.92 }] },
    { id: 'flame', name: 'Пламя', cost: 650, stops: [{ c: [255, 159, 28], a: 0.95 }, { c: [255, 59, 59], a: 0.92 }] },
    { id: 'ice', name: 'Кристалл', cost: 800, stops: [{ c: [120, 210, 255], a: 0.95 }, { c: [100, 255, 220], a: 0.92 }] },
    { id: 'mono', name: 'Белый', cost: 450, stops: [{ c: [255, 255, 255], a: 0.7 }, { c: [255, 255, 255], a: 0.35 }] },
  ];

  function getNumber(key, fallback = 0) {
    const raw = localStorage.getItem(key);
    const n = Number(raw);
    return Number.isFinite(n) ? n : fallback;
  }
  function setNumber(key, v) {
    localStorage.setItem(key, String(Math.max(0, Math.floor(v))));
  }
  function getSet(key, defaults = []) {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set(defaults);
    try {
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return new Set(defaults);
      return new Set(arr.map(String));
    } catch {
      return new Set(defaults);
    }
  }
  function setSet(key, set) {
    localStorage.setItem(key, JSON.stringify(Array.from(set)));
  }
  function getSelected(key, fallbackId) {
    const raw = localStorage.getItem(key);
    return raw ? String(raw) : fallbackId;
  }
  function setSelected(key, id) {
    localStorage.setItem(key, String(id));
  }

  function getBest() {
    return getNumber(storage.best, 0);
  }
  function setBest(v) {
    setNumber(storage.best, v);
  }

  function getWallet() {
    return getNumber(storage.wallet, 0);
  }
  function setWallet(v) {
    setNumber(storage.wallet, v);
    updateWalletUI();
    renderShop();
    updateReviveButton();
  }
  function addCoins(delta) {
    if (!delta) return;
    setWallet(getWallet() + Math.max(0, Math.floor(delta)));
  }

  function updateWalletUI() {
    const w = getWallet();
    ui.coins.textContent = String(w);
    ui.coinsOverlay.textContent = String(w);
  }

  function getTheme() {
    const id = getSelected(storage.selBg, 'classic');
    return BACKGROUNDS.find((x) => x.id === id) || BACKGROUNDS[0];
  }
  function getEffect() {
    const id = getSelected(storage.selFx, 'classic');
    return EFFECTS.find((x) => x.id === id) || EFFECTS[0];
  }
  function getCursorPaint() {
    const id = getSelected(storage.selCursor, 'aurora');
    return CURSORS.find((x) => x.id === id) || CURSORS[0];
  }

  function getModeId() {
    const raw = getSelected(storage.selMode, 'classic');
    return MODES[raw] ? raw : 'classic';
  }
  function getDifficultyId() {
    const raw = getSelected(storage.selDifficulty, 'normal');
    return DIFFICULTIES[raw] ? raw : 'normal';
  }
  function modeCfg() {
    return MODES[getModeId()];
  }
  function diffCfg() {
    return DIFFICULTIES[getDifficultyId()];
  }

  function applyBackgroundToBody() {
    const theme = getTheme();
    document.body.style.background = theme.bodyBg;
  }

  function sizeCanvas() {
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const state = {
    running: false,
    score: 0,
    lives: 3,
    combo: 1,
    comboHits: 0,
    lastHitAt: 0,
    objects: [],
    particles: [],
    trail: [],
    pointerDown: false,
    lastT: 0,
    spawnAcc: 0,
    spawnInterval: 0.65,
    difficulty: 0,
    revives: 0,
    timeLeft: null,
  };

  const FRUITS = [
    { name: 'apple', color: '#ff3b3b', highlight: 'rgba(255,255,255,.35)' },
    { name: 'lime', color: '#41f07b', highlight: 'rgba(255,255,255,.32)' },
    { name: 'orange', color: '#ff9f1c', highlight: 'rgba(255,255,255,.28)' },
    { name: 'berry', color: '#7c5cff', highlight: 'rgba(255,255,255,.30)' },
    { name: 'melon', color: '#2ee9a6', highlight: 'rgba(255,255,255,.25)' },
  ];

  function resetGame() {
    const m = modeCfg();

    state.running = true;
    state.score = 0;
    state.lives = m.livesEnabled ? m.startLives : 0;
    state.combo = 1;
    state.comboHits = 0;
    state.lastHitAt = 0;

    state.objects.length = 0;
    state.particles.length = 0;
    state.trail.length = 0;
    state.pointerDown = false;

    state.lastT = now();
    state.spawnAcc = 0;
    state.spawnInterval = m.baseSpawn;
    state.difficulty = 0;
    state.revives = 0;

    state.timeLeft = m.timeLimitSec;

    ui.score.textContent = '0';
    ui.lives.textContent = String(state.lives);
    ui.combo.textContent = 'x1';

    syncTimeUI();
  }

  function livesEnabled() {
    return modeCfg().livesEnabled;
  }

  function bombsEnabled() {
    return modeCfg().bombsEnabled;
  }

  function syncTimeUI() {
    const hasTimer = typeof state.timeLeft === 'number' && Number.isFinite(state.timeLeft);
    if (hasTimer) {
      ui.timePill.style.display = '';
      ui.time.textContent = String(Math.max(0, Math.ceil(state.timeLeft)));
    } else {
      ui.timePill.style.display = 'none';
    }
  }

  function showMenuPanel() {
    ui.shopPanel.classList.add('hidden');
    ui.howBtn.disabled = false;
    ui.startBtn.disabled = false;
    ui.shopOpenBtn.disabled = false;
  }

  function showShopPanel() {
    ui.how.open = false;
    ui.shopPanel.classList.remove('hidden');
    ui.howBtn.disabled = true;
    ui.startBtn.disabled = true;
    ui.shopOpenBtn.disabled = true;
    renderShop();
  }

  function reviveCost() {
    return REVIVE_BASE_COST * (state.revives + 1);
  }

  function updateReviveButton() {
    if (!ui.reviveBtn) return;
    const cost = reviveCost();
    const canRevive = !state.running && livesEnabled() && state.lives <= 0 && state.revives < REVIVE_MAX;
    if (!canRevive) {
      ui.reviveBtn.style.display = 'none';
      return;
    }

    ui.reviveBtn.style.display = '';
    ui.reviveBtn.textContent = `Купить жизнь (${cost})`;
    ui.reviveBtn.disabled = getWallet() < cost;
  }

  function showOverlay(mode, lastScore = 0) {
    ui.overlay.classList.remove('hidden');
    ui.last.textContent = String(Math.round(lastScore));

    const best = Math.max(getBest(), lastScore);
    ui.best.textContent = String(Math.round(best));
    if (best !== getBest()) setBest(best);

    updateWalletUI();
    showMenuPanel();

    if (mode === 'start') {
      ui.title.textContent = 'Fruit Slice';
      ui.subtitle.textContent = 'Выбери режим и сложность, затем нажми «Играть». ';
      ui.startBtn.textContent = 'Играть';
    } else {
      ui.title.textContent = 'Game Over';
      ui.subtitle.textContent = 'Можно купить жизнь за монеты и продолжить (если режим с жизнями).';
      ui.startBtn.textContent = 'Заново';
    }

    updateReviveButton();
  }

  function hideOverlay() {
    ui.overlay.classList.add('hidden');
  }

  function addParticle(x, y, vx, vy, color, life = 0.7, r = 2.2, mode = 'drops') {
    state.particles.push({ x, y, vx, vy, color, life, r, t: 0, mode });
  }

  function spawnSplash(x, y, color, baseCount = 18) {
    const fx = getEffect();
    const count = Math.floor(rand(baseCount - 4, baseCount + 6) * fx.splashMult);
    for (let i = 0; i < count; i++) {
      const a = rand(-Math.PI, Math.PI);
      const sp = rand(90, 360);
      addParticle(
        x,
        y,
        Math.cos(a) * sp,
        Math.sin(a) * sp,
        color,
        rand(0.35, 0.85),
        rand(1.5, 3.3),
        fx.particleMode
      );
    }
  }

  function spawnObject(kind) {
    const w = canvas.getBoundingClientRect().width;
    const h = canvas.getBoundingClientRect().height;

    const d = diffCfg();

    const fromLeft = Math.random() < 0.5;
    const x = fromLeft ? rand(0.12 * w, 0.32 * w) : rand(0.68 * w, 0.88 * w);
    const y = h + rand(20, 60);

    const r = rand(18, 34);
    const vx = (fromLeft ? rand(30, 160) : rand(-160, -30)) * d.speedMul;
    const vy = (-rand(760, 980) - state.difficulty * 18) * d.speedMul;
    const spin = rand(-6, 6);

    if (kind === 'bomb') {
      state.objects.push({ kind, x, y, vx, vy, r: r * 0.92, spin, rot: rand(0, Math.PI), sliced: false });
      return;
    }

    const fruit = FRUITS[Math.floor(Math.random() * FRUITS.length)];
    state.objects.push({
      kind: 'fruit',
      fruit,
      x,
      y,
      vx,
      vy,
      r,
      spin,
      rot: rand(0, Math.PI),
      sliced: false,
    });
  }

  function segmentCircleHit(ax, ay, bx, by, cx, cy, r) {
    const abx = bx - ax;
    const aby = by - ay;
    const acx = cx - ax;
    const acy = cy - ay;
    const ab2 = abx * abx + aby * aby;
    if (ab2 < 0.0001) return false;
    let t = (acx * abx + acy * aby) / ab2;
    t = clamp(t, 0, 1);
    const px = ax + abx * t;
    const py = ay + aby * t;
    const dx = cx - px;
    const dy = cy - py;
    return dx * dx + dy * dy <= r * r;
  }

  function updateCombo(hit, t) {
    const windowMs = 650;
    if (hit) {
      if (t - state.lastHitAt <= windowMs) state.comboHits += 1;
      else state.comboHits = 1;
      state.lastHitAt = t;

      state.combo = 1 + Math.floor((state.comboHits - 1) / 3);
      state.combo = clamp(state.combo, 1, 6);
      ui.combo.textContent = `x${state.combo}`;
    } else {
      if (t - state.lastHitAt > windowMs) {
        state.comboHits = 0;
        state.combo = 1;
        ui.combo.textContent = 'x1';
      }
    }
  }

  function onSlice(obj, t) {
    obj.sliced = true;

    const fx = getEffect();
    const m = modeCfg();

    if (obj.kind === 'bomb') {
      spawnSplash(obj.x, obj.y, 'rgba(255,72,72,.95)', 22);
      spawnSplash(obj.x, obj.y, 'rgba(255,255,255,.20)', 12);

      if (fx.bombFlash) spawnSplash(obj.x, obj.y, 'rgba(255,210,70,.85)', 10);

      if (m.livesEnabled) {
        state.lives -= m.bombDamage;
        ui.lives.textContent = String(Math.max(0, state.lives));
        state.comboHits = 0;
        state.combo = 1;
        ui.combo.textContent = 'x1';
      }
      return;
    }

    spawnSplash(obj.x, obj.y, obj.fruit.color, 18);
    spawnSplash(obj.x, obj.y, 'rgba(255,255,255,.18)', 10);

    const base = Math.round(10 + obj.r);
    const add = base * state.combo * m.scoreMult;
    state.score += add;
    ui.score.textContent = String(Math.round(state.score));

    addCoins(state.combo);

    updateCombo(true, t);

    const dir = Math.random() < 0.5 ? -1 : 1;
    const v = 260;
    state.objects.push({ kind: 'half', color: obj.fruit.color, x: obj.x - dir * 6, y: obj.y, vx: obj.vx - dir * v, vy: obj.vy * 0.55, r: obj.r * 0.85, spin: obj.spin * 1.7, rot: obj.rot, life: 1.2, t: 0 });
    state.objects.push({ kind: 'half', color: obj.fruit.color, x: obj.x + dir * 6, y: obj.y, vx: obj.vx + dir * v, vy: obj.vy * 0.55, r: obj.r * 0.85, spin: -obj.spin * 1.7, rot: obj.rot, life: 1.2, t: 0 });
  }

  function drawBackground(w, h, t) {
    ctx.clearRect(0, 0, w, h);

    const theme = getTheme();
    const grd = ctx.createRadialGradient(w * 0.3, h * 0.15, 40, w * 0.3, h * 0.2, Math.max(w, h));
    grd.addColorStop(0, theme.fogA);
    grd.addColorStop(0.6, theme.fogB);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);

    ctx.globalAlpha = theme.gridAlpha;
    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = 1;
    const step = 46;
    const off = (t * 0.02) % step;
    for (let y = -step; y < h + step; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y + off);
      ctx.lineTo(w, y + off);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawFruit(obj) {
    ctx.save();
    ctx.translate(obj.x, obj.y);
    ctx.rotate(obj.rot);
    const r = obj.r;
    ctx.fillStyle = obj.fruit.color;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = obj.fruit.highlight;
    ctx.beginPath();
    ctx.ellipse(-r * 0.18, -r * 0.22, r * 0.46, r * 0.28, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.18)';
    ctx.lineWidth = Math.max(1, r * 0.06);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.98, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawHalf(obj) {
    ctx.save();
    ctx.translate(obj.x, obj.y);
    ctx.rotate(obj.rot);
    const r = obj.r;
    ctx.fillStyle = obj.color;
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI * 0.2, Math.PI * 1.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.16)';
    ctx.beginPath();
    ctx.arc(-r * 0.1, -r * 0.1, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBomb(obj) {
    ctx.save();
    ctx.translate(obj.x, obj.y);
    ctx.rotate(obj.rot);
    const r = obj.r;
    const core = ctx.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.1, 0, 0, r);
    core.addColorStop(0, 'rgba(255,255,255,.22)');
    core.addColorStop(0.35, 'rgba(40,48,70,.95)');
    core.addColorStop(1, 'rgba(0,0,0,.95)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.12)';
    ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.98, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,80,80,.9)';
    ctx.beginPath();
    ctx.arc(r * 0.35, -r * 0.25, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,80,.9)';
    ctx.lineWidth = Math.max(1, r * 0.10);
    ctx.beginPath();
    ctx.moveTo(-r * 0.10, -r * 1.06);
    ctx.lineTo(r * 0.10, -r * 0.72);
    ctx.stroke();
    const spark = Math.max(0, Math.sin(performance.now() * 0.018));
    ctx.globalAlpha = 0.8 * spark;
    ctx.strokeStyle = 'rgba(255,210,70,1)';
    ctx.lineWidth = Math.max(1, r * 0.06);
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.12);
    ctx.lineTo(0, -r * 0.88);
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function rgba([r, g, b], a) {
    return `rgba(${r},${g},${b},${a})`;
  }

  function drawTrail() {
    if (state.trail.length < 2) return;
    const paint = getCursorPaint();
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const n = state.trail.length;
    for (let i = 1; i < n; i++) {
      const a = state.trail[i - 1];
      const b = state.trail[i];
      const alpha = b.a;
      const width = b.w;
      const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      const s0 = paint.stops[0];
      const s1 = paint.stops[1] || paint.stops[0];
      grad.addColorStop(0, rgba(s0.c, alpha * s0.a));
      grad.addColorStop(1, rgba(s1.c, alpha * s1.a));
      ctx.strokeStyle = grad;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function tick(t) {
    requestAnimationFrame(tick);

    const rect = canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    if (canvas.width === 0 || canvas.height === 0) return;

    const dt = clamp((t - state.lastT) / 1000, 0, 0.033);
    state.lastT = t;

    drawBackground(w, h, t);

    if (state.running && typeof state.timeLeft === 'number') {
      state.timeLeft -= dt;
      syncTimeUI();
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        endRun();
      }
    }

    for (let i = state.trail.length - 1; i >= 0; i--) {
      const p = state.trail[i];
      p.t += dt;
      p.a = Math.max(0, 1 - p.t / 0.16);
      p.w = Math.max(1.5, 7.5 * p.a);
      if (p.a <= 0.02) state.trail.splice(i, 1);
    }

    if (state.running) {
      const m = modeCfg();
      const d = diffCfg();

      state.difficulty += dt * 6;
      const dynamicSpawn = clamp(m.baseSpawn - state.difficulty * 0.0025, 0.22, m.baseSpawn);
      state.spawnInterval = clamp(dynamicSpawn * d.spawnMul, 0.18, 0.9);

      state.spawnAcc += dt;
      while (state.spawnAcc >= state.spawnInterval) {
        state.spawnAcc -= state.spawnInterval;

        const burst = Math.random() < clamp(0.12 + state.difficulty * 0.002, 0.12, 0.32);
        const count = burst ? (Math.random() < 0.55 ? 2 : 3) : 1;

        for (let i = 0; i < count; i++) {
          const baseBombChance = clamp(0.06 + state.difficulty * 0.0008, 0.02, 0.22);
          const bombChance = clamp(baseBombChance + d.bombChanceAdd + (m.name === 'Arcade' ? 0.02 : 0), 0.0, 0.28);
          const kind = bombsEnabled() && Math.random() < bombChance ? 'bomb' : 'fruit';
          spawnObject(kind);
        }
      }
    }

    const g = 1750;

    for (let i = state.objects.length - 1; i >= 0; i--) {
      const o = state.objects[i];

      if (o.kind === 'half') {
        o.t += dt;
        o.vy += g * dt;
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        o.rot += o.spin * dt;
        drawHalf(o);
        if (o.t > o.life || o.y > h + 80) state.objects.splice(i, 1);
        continue;
      }

      if (o.sliced) {
        state.objects.splice(i, 1);
        continue;
      }

      o.vy += g * dt;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.rot += o.spin * dt;

      if (o.kind === 'fruit') drawFruit(o);
      else if (bombsEnabled()) drawBomb(o);

      if (o.y > h + 80) {
        state.objects.splice(i, 1);
        if (state.running && o.kind === 'fruit' && livesEnabled()) {
          state.lives -= 1;
          ui.lives.textContent = String(Math.max(0, state.lives));
          state.comboHits = 0;
          state.combo = 1;
          ui.combo.textContent = 'x1';
          if (state.lives <= 0) endRun();
        }
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.t += dt;
      p.vy += g * 0.55 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const a = Math.max(0, 1 - p.t / p.life);

      if (p.mode === 'glow') {
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.mode === 'spark') {
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, p.r * 0.7);
        ctx.beginPath();
        ctx.moveTo(p.x - p.r * 1.6, p.y);
        ctx.lineTo(p.x + p.r * 1.6, p.y);
        ctx.moveTo(p.x, p.y - p.r * 1.6);
        ctx.lineTo(p.x, p.y + p.r * 1.6);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (p.t >= p.life || p.y > h + 120) state.particles.splice(i, 1);
    }

    drawTrail();

    if (state.running) updateCombo(false, t);
  }

  function pushTrailPoint(x, y) {
    const last = state.trail[state.trail.length - 1];
    if (last) {
      const dx = x - last.x;
      const dy = y - last.y;
      if (dx * dx + dy * dy < 10) return;
    }
    state.trail.push({ x, y, t: 0, a: 1, w: 7 });
    if (state.trail.length > 18) state.trail.shift();

    if (state.running && state.trail.length >= 2) {
      const a = state.trail[state.trail.length - 2];
      const b = state.trail[state.trail.length - 1];
      for (const o of state.objects) {
        if (o.sliced || o.kind === 'half') continue;
        const hit = segmentCircleHit(a.x, a.y, b.x, b.y, o.x, o.y, o.r * 0.95);
        if (hit) onSlice(o, performance.now());
      }
    }
  }

  function toCanvasXY(evt) {
    const rect = canvas.getBoundingClientRect();
    return { x: evt.clientX - rect.left, y: evt.clientY - rect.top };
  }

  function onPointerDown(e) {
    state.pointerDown = true;
    canvas.setPointerCapture?.(e.pointerId);
    const { x, y } = toCanvasXY(e);
    pushTrailPoint(x, y);
  }

  function onPointerMove(e) {
    if (!state.pointerDown) return;
    const { x, y } = toCanvasXY(e);
    pushTrailPoint(x, y);
  }

  function onPointerUp(e) {
    state.pointerDown = false;
    canvas.releasePointerCapture?.(e.pointerId);
  }

  function endRun() {
    if (!state.running) return;
    state.running = false;
    showOverlay('over', state.score);
  }

  function doRevive() {
    const cost = reviveCost();
    if (state.running) return;
    if (!livesEnabled()) return;
    if (state.lives > 0) return;
    if (state.revives >= REVIVE_MAX) return;

    const w = getWallet();
    if (w < cost) return;

    setWallet(w - cost);
    state.revives += 1;

    state.lives = 1;
    ui.lives.textContent = String(state.lives);

    state.comboHits = 0;
    state.combo = 1;
    ui.combo.textContent = 'x1';

    state.objects.length = 0;
    state.trail.length = 0;
    state.pointerDown = false;

    state.running = true;
    state.lastT = now();

    // в режимах на время немного "поможем" — добавим 2 секунды, если таймер есть
    if (typeof state.timeLeft === 'number') state.timeLeft += 2;

    hideOverlay();
  }

  function ensureDefaults() {
    const ownedBg = getSet(storage.ownedBg, ['classic']);
    const ownedFx = getSet(storage.ownedFx, ['classic']);
    const ownedCursor = getSet(storage.ownedCursor, ['aurora']);
    setSet(storage.ownedBg, ownedBg);
    setSet(storage.ownedFx, ownedFx);
    setSet(storage.ownedCursor, ownedCursor);

    const selBg = getSelected(storage.selBg, 'classic');
    const selFx = getSelected(storage.selFx, 'classic');
    const selCursor = getSelected(storage.selCursor, 'aurora');

    if (!ownedBg.has(selBg)) setSelected(storage.selBg, 'classic');
    if (!ownedFx.has(selFx)) setSelected(storage.selFx, 'classic');
    if (!ownedCursor.has(selCursor)) setSelected(storage.selCursor, 'aurora');

    if (!MODES[getModeId()]) setSelected(storage.selMode, 'classic');
    if (!DIFFICULTIES[getDifficultyId()]) setSelected(storage.selDifficulty, 'normal');
  }

  function shopItemEl({ kind, item, ownedSet, selectedId }) {
    const wrap = document.createElement('div');
    wrap.className = 'shopItem';

    const top = document.createElement('div');
    top.className = 'shopItem__top';

    const left = document.createElement('div');
    const name = document.createElement('div');
    name.className = 'shopItem__name';
    name.textContent = item.name;

    const preview = document.createElement('div');
    preview.className = 'preview';

    if (kind === 'bg') preview.style.background = item.bodyBg;
    if (kind === 'cursor') {
      const c0 = item.stops[0];
      const c1 = item.stops[1] || item.stops[0];
      preview.style.background = `linear-gradient(90deg, ${rgba(c0.c, c0.a)}, ${rgba(c1.c, c1.a)})`;
    }
    if (kind === 'fx') {
      preview.style.background =
        item.id === 'neon'
          ? 'radial-gradient(circle at 30% 30%, rgba(46,233,166,.22), rgba(0,0,0,.05)), linear-gradient(135deg, rgba(255,159,28,.22), rgba(124,92,255,.22))'
          : item.id === 'sparkle'
            ? 'radial-gradient(circle at 30% 30%, rgba(255,255,255,.28), rgba(255,255,255,.05)), linear-gradient(135deg, rgba(124,92,255,.35), rgba(46,233,166,.18))'
            : 'radial-gradient(circle at 30% 30%, rgba(255,255,255,.25), rgba(255,255,255,.05))';
    }

    left.appendChild(name);
    left.appendChild(preview);

    const badge = document.createElement('div');
    badge.className = 'shopItem__badge';

    const isOwned = ownedSet.has(item.id);
    const isActive = isOwned && selectedId === item.id;

    if (isActive) {
      badge.classList.add('shopItem__badge--active');
      badge.textContent = 'Активно';
    } else if (isOwned) {
      badge.classList.add('shopItem__badge--owned');
      badge.textContent = 'Куплено';
    } else {
      badge.textContent = item.cost === 0 ? 'Бесплатно' : `Цена: ${item.cost}`;
    }

    top.appendChild(left);
    top.appendChild(badge);

    const meta = document.createElement('div');
    meta.className = 'shopItem__meta';

    const price = document.createElement('div');
    price.className = 'shopItem__price muted';
    price.textContent = isOwned ? '' : item.cost === 0 ? '0' : `${item.cost} мон.`;

    const btn = document.createElement('button');
    btn.className = 'btn';

    const wallet = getWallet();

    if (isOwned) {
      btn.textContent = isActive ? 'Выбрано' : 'Выбрать';
      btn.disabled = isActive;
      btn.addEventListener('click', () => {
        if (kind === 'bg') setSelected(storage.selBg, item.id);
        if (kind === 'fx') setSelected(storage.selFx, item.id);
        if (kind === 'cursor') setSelected(storage.selCursor, item.id);
        applyBackgroundToBody();
        renderShop();
      });
    } else {
      btn.textContent = item.cost === 0 ? 'Забрать' : 'Купить';
      btn.disabled = wallet < item.cost;
      btn.addEventListener('click', () => {
        const w = getWallet();
        if (w < item.cost) return;
        setWallet(w - item.cost);
        ownedSet.add(item.id);
        if (kind === 'bg') setSet(storage.ownedBg, ownedSet);
        if (kind === 'fx') setSet(storage.ownedFx, ownedSet);
        if (kind === 'cursor') setSet(storage.ownedCursor, ownedSet);

        if (kind === 'bg') setSelected(storage.selBg, item.id);
        if (kind === 'fx') setSelected(storage.selFx, item.id);
        if (kind === 'cursor') setSelected(storage.selCursor, item.id);

        applyBackgroundToBody();
        renderShop();
      });
    }

    meta.appendChild(price);
    meta.appendChild(btn);

    wrap.appendChild(top);
    wrap.appendChild(meta);

    return wrap;
  }

  function renderShop() {
    const ownedBg = getSet(storage.ownedBg, ['classic']);
    const ownedFx = getSet(storage.ownedFx, ['classic']);
    const ownedCursor = getSet(storage.ownedCursor, ['aurora']);

    const selBg = getSelected(storage.selBg, 'classic');
    const selFx = getSelected(storage.selFx, 'classic');
    const selCursor = getSelected(storage.selCursor, 'aurora');

    ui.shopBackgrounds.innerHTML = '';
    ui.shopEffects.innerHTML = '';
    ui.shopCursors.innerHTML = '';

    for (const item of BACKGROUNDS) ui.shopBackgrounds.appendChild(shopItemEl({ kind: 'bg', item, ownedSet: ownedBg, selectedId: selBg }));
    for (const item of EFFECTS) ui.shopEffects.appendChild(shopItemEl({ kind: 'fx', item, ownedSet: ownedFx, selectedId: selFx }));
    for (const item of CURSORS) ui.shopCursors.appendChild(shopItemEl({ kind: 'cursor', item, ownedSet: ownedCursor, selectedId: selCursor }));

    updateWalletUI();
    updateReviveButton();
  }

  function initUI() {
    ui.best.textContent = String(getBest());
    ui.last.textContent = '0';

    ui.modeSelect.value = getModeId();
    ui.difficultySelect.value = getDifficultyId();

    ui.modeSelect.addEventListener('change', () => setSelected(storage.selMode, ui.modeSelect.value));
    ui.difficultySelect.addEventListener('change', () => setSelected(storage.selDifficulty, ui.difficultySelect.value));

    updateWalletUI();

    ui.startBtn.addEventListener('click', () => {
      hideOverlay();
      resetGame();
    });

    ui.reviveBtn?.addEventListener('click', () => doRevive());

    ui.shopOpenBtn.addEventListener('click', () => showShopPanel());
    ui.shopCloseBtn.addEventListener('click', () => showMenuPanel());

    ui.howBtn.addEventListener('click', () => {
      ui.how.open = !ui.how.open;
    });

    ui.cheatAdd1k?.addEventListener('click', () => addCoins(1000));
    ui.cheatAdd10k?.addEventListener('click', () => addCoins(10000));
    ui.cheatResetWallet?.addEventListener('click', () => setWallet(0));
  }

  function init() {
    ensureDefaults();
    applyBackgroundToBody();

    sizeCanvas();
    window.addEventListener('resize', sizeCanvas);

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    initUI();
    showOverlay('start', 0);
    requestAnimationFrame((t) => {
      state.lastT = t;
      tick(t);
    });
  }

  init();
})();
