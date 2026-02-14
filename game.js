// Ice Breaker - upgraded: sprite rendering, particles, WebAudio sounds
(function () {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  let W, H, DPR = window.devicePixelRatio || 1;

  function resize() {
    W = canvas.clientWidth;
    H = Math.max(520, window.innerHeight - 16);
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  window.addEventListener('resize', resize);

  // UI refs
  const levelNum = document.getElementById('level-num');
  const freezerCount = document.getElementById('freezer-count');
  const iceChunkBtn = document.getElementById('ice-chunk');
  const livesCount = document.getElementById('lives-count');
  const coinsCount = document.getElementById('coins-count');
  const demoOverlay = document.getElementById('demo-overlay');
  const startOverlay = document.getElementById('start-overlay');
  const startGameBtn = document.getElementById('start-game');
  const levelOverlay = document.getElementById('level-overlay');
  const levelTitle = document.getElementById('level-title');
  const startLevelBtn = document.getElementById('start-level');
  const openFreezerLevelBtn = document.getElementById('open-freezer-level');
  const freezerOverlay = document.getElementById('freezer-overlay');
  const sculptureImg = document.getElementById('sculpture-img');
  const sculptureCoins = document.getElementById('sculpture-coins');
  const closeFreezerBtn = document.getElementById('close-freezer');
  const gameoverOverlay = document.getElementById('gameover-overlay');
  const finalScore = document.getElementById('final-score');
  const initialsInput = document.getElementById('initials');
  const submitScoreBtn = document.getElementById('submit-score');
  const restartGameBtn = document.getElementById('restart-game');
  const scoreList = document.getElementById('score-list');
  const lifePopup = document.getElementById('life-popup');
  const startHighscore = document.getElementById('start-highscore');
  const collectionBtn = document.getElementById('collection-btn');
  const collectionCount = document.getElementById('collection-count');
  const collectionOverlay = document.getElementById('collection-overlay');
  const collectionGrid = document.getElementById('collection-grid');
  const closeCollectionBtn = document.getElementById('close-collection');
  const viewCollectionStartBtn = document.getElementById('view-collection-start');
  const viewCollectionLevelBtn = document.getElementById('view-collection-level');
  const sculptureName = document.getElementById('sculpture-name');

  const SUPABASE_URL = 'https://ywjeskypbyutwbqyjaej.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl3amVza3lwYnl1dHdicXlqYWVqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEwMDI1MDEsImV4cCI6MjA4NjU3ODUwMX0.U9d0oA42RSTpBmb94GVTCkv3FrL1CZBmSD756S8Q3fQ';
  const supabase = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

  // State
  const state = {
    level: 1,
    freezer: parseInt(localStorage.getItem('ib_freezer') || '0', 10),
    coins: parseInt(localStorage.getItem('ib_coins') || '0', 10),
    lives: 3,
    nextLifeAt: 100,
    levelsCompleted: 0,
    running: false,
    demo: true,
    cubesNeeded: 6,
    nextLevel: 1,
  };

  levelNum.textContent = state.level;
  freezerCount.textContent = state.freezer;
  coinsCount.textContent = state.coins;
  livesCount.textContent = state.lives;

  startGameBtn.addEventListener('click', () => {
    unlockAudio();
    startOverlay.classList.add('hidden');
    resetGameState();
    beginDemo();
  });
  iceChunkBtn.addEventListener('click', openIceChunk);
  openFreezerLevelBtn.addEventListener('click', openIceChunk);
  startLevelBtn.addEventListener('click', () => {
    unlockAudio();
    levelOverlay.classList.add('hidden');
    startLevel(state.nextLevel || 1);
  });
  closeFreezerBtn.addEventListener('click', () => {
    freezerOverlay.classList.add('hidden');
  });
  collectionBtn.addEventListener('click', openCollection);
  viewCollectionStartBtn.addEventListener('click', openCollection);
  viewCollectionLevelBtn.addEventListener('click', openCollection);
  closeCollectionBtn.addEventListener('click', () => {
    collectionOverlay.classList.add('hidden');
  });
  submitScoreBtn.addEventListener('click', () => { submitScore(); });
  restartGameBtn.addEventListener('click', () => {
    submitScoreBtn.disabled = false;
    submitScoreBtn.textContent = 'Submit Score';
    gameoverOverlay.classList.add('hidden');
    startOverlay.classList.remove('hidden');
    resetGameState();
  });

  function updateIceChunkButton() {
    if (state.freezer >= 20) { iceChunkBtn.classList.remove('hidden'); }
    else iceChunkBtn.classList.add('hidden');
    if (state.freezer >= 20) { openFreezerLevelBtn.classList.remove('hidden'); }
    else openFreezerLevelBtn.classList.add('hidden');
    freezerCount.textContent = state.freezer;
    coinsCount.textContent = state.coins;
    livesCount.textContent = state.lives;
  }

  function resetGameState() {
    state.level = 1;
    state.lives = 3;
    state.freezer = 0;
    state.coins = 0;
    state.nextLifeAt = 100;
    state.levelsCompleted = 0;
    localStorage.setItem('ib_freezer', String(state.freezer));
    localStorage.setItem('ib_coins', String(state.coins));
    updateIceChunkButton();
    updateCollectionCount();
  }

  // Collection system
  function getDiscoveredSculptures() {
    const saved = localStorage.getItem('ib_collection');
    return saved ? JSON.parse(saved) : [];
  }

  function addDiscoveredSculpture(sculptureFile) {
    const discovered = getDiscoveredSculptures();
    if (!discovered.includes(sculptureFile)) {
      discovered.push(sculptureFile);
      localStorage.setItem('ib_collection', JSON.stringify(discovered));
      return true; // newly discovered
    }
    return false; // already had it
  }

  function updateCollectionCount() {
    const discovered = getDiscoveredSculptures();
    collectionCount.textContent = discovered.length + '/' + sculptures.length;
  }

  function openCollection() {
    renderCollection();
    collectionOverlay.classList.remove('hidden');
  }

  function renderCollection() {
    const discovered = getDiscoveredSculptures();
    collectionGrid.innerHTML = '';
    sculptures.forEach(sculpture => {
      const isDiscovered = discovered.includes(sculpture.file);
      const item = document.createElement('div');
      item.className = 'collection-item' + (isDiscovered ? ' discovered' : ' locked');
      const img = document.createElement('img');
      img.src = 'assets/' + sculpture.file;
      img.alt = isDiscovered ? sculpture.name : 'Locked';
      item.appendChild(img);
      if (isDiscovered) {
        const nameDiv = document.createElement('div');
        nameDiv.className = 'collection-item-name';
        nameDiv.textContent = sculpture.name;
        item.appendChild(nameDiv);
      }
      collectionGrid.appendChild(item);
    });
  }

  // Load images (sprites)
  const iceSprites = ['ice2.png','ice3.png','ice4.png','ice5.png','ice6.png','ice7.png','ice8.png','ice9.png','ice10.png'];
  const sculptures = [
    {file: 'sculpture-apple.png', name: 'apple'},
    {file: 'sculpture-bear.png', name: 'bear'},
    {file: 'sculpture-cake.png', name: 'cake'},
    {file: 'sculpture-cherry.png', name: 'cherry'},
    {file: 'sculpture-elephant.png', name: 'elephant'},
    {file: 'sculpture-guitar.png', name: 'guitar'},
    {file: 'sculpture-lion.png', name: 'lion'},
    {file: 'sculpture-owl.png', name: 'owl'},
    {file: 'sculpture-panda.png', name: 'panda'},
    {file: 'sculpture-penguin.png', name: 'penguin'},
    {file: 'sculpture-potato.png', name: 'potato'}
  ];
  const sculptureSprites = sculptures.map(s => s.file);
  
  updateCollectionCount();
  const assets = {
    hammer: 'assets/hammer.png',
    glacier: 'assets/glacier.svg'
  };
  iceSprites.forEach(n => { assets[n] = 'assets/' + n; });
  sculptureSprites.forEach(n => { assets[n] = 'assets/' + n; });
  const imgs = {};
  let assetsLoaded = 0, assetsToLoad = Object.keys(assets).length;

  Object.keys(assets).forEach(k => {
    const im = new Image();
    im.src = assets[k];
    im.onload = () => { imgs[k] = im; assetsLoaded++; };
    im.onerror = () => { assetsLoaded++; };
  });

  // WebAudio simple effects (so we don't need external audio files)
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const audio = AudioCtx ? new AudioCtx() : null;
  function unlockAudio(){ if(audio && audio.state === 'suspended'){ audio.resume(); } }
  function playImpact() {
    if (!audio) return;
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(420, audio.currentTime);
    g.gain.setValueAtTime(0.001, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.16, audio.currentTime + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.22);
    o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.25);
  }
  function playReward() {
    if (!audio) return;
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(420, audio.currentTime);
    o.frequency.exponentialRampToValueAtTime(1200, audio.currentTime + 0.3);
    g.gain.setValueAtTime(0.001, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.18, audio.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.6);
    o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.7);
  }

  // Game objects
  const bumper = { w: 120, h: 18, x: 0, y: 0, vx: 0 };
  const hammer = { r: 18, x: 0, y: 0, vx: 150, vy: 200, angle: 0, spin: 8 };
  let cubes = [];
  let last = 0;

  // particles
  const particles = [];
  function spawnParticles(x, y, color) {
    for (let i = 0; i < 14; i++) {
      particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 220,
        vy: (Math.random() - 0.7) * 220,
        life: 0.6 + Math.random() * 0.6,
        size: 4 + Math.random() * 8,
        color
      });
    }
  }

  function resetForLevel(L) {
    state.level = L;
    state.nextLevel = L;
    state.cubesNeeded = 6 + (L - 1) * 2;
    levelNum.textContent = state.level;
    bumper.w = Math.max(72, 140 - (L - 1) * 6);
    bumper.x = (W - bumper.w) / 2;
    bumper.y = H - 60;
    hammer.x = W / 2; hammer.y = H / 2;
    hammer.vx = 150 + L * 12.375; hammer.vy = -225 - L * 4.5;
    cubes = [];
    const maxCols = Math.min(10, 4 + Math.floor((state.cubesNeeded) / 2));
    const padding = 4;
    const cubeW = Math.min(52, Math.floor((W - 32) / maxCols) - padding);
    const topY = 46;
    let remaining = state.cubesNeeded;
    let row = 0;
    while (remaining > 0) {
      const rowCount = Math.max(1, maxCols - row);
      const count = Math.min(rowCount, remaining);
      const totalW = count * cubeW + (count - 1) * padding;
      const startX = (W - totalW) / 2;
      for (let i = 0; i < count; i++) {
        const cx = startX + i * (cubeW + padding) + cubeW / 2;
        const cy = topY + row * (cubeW + padding) + cubeW / 2;
        const sprite = iceSprites[Math.floor(Math.random() * iceSprites.length)];
        cubes.push({ x: cx, y: cy, w: Math.max(20, cubeW), alive: true, sprite });
      }
      remaining -= count;
      row += 1;
    }
    state.running = true; state.demo = false; demoOverlay.classList.add('hidden'); updateIceChunkButton();
  }

  function startLevel(L) { resetForLevel(L); }

  // input
  let dragging = false;
  function pointerMove(px) { const target = Math.min(Math.max(0, px - bumper.w / 2), W - bumper.w); bumper.x = target; }
  canvas.addEventListener('pointerdown', e => { unlockAudio(); dragging = true; canvas.setPointerCapture(e.pointerId); pointerMove(e.clientX); });
  canvas.addEventListener('pointermove', e => { if (dragging) pointerMove(e.clientX); });
  canvas.addEventListener('pointerup', e => { dragging = false; try { canvas.releasePointerCapture(e.pointerId) } catch (e) { } });

  // collisions
  function rectCircleCollide(rx, ry, rw, rh, cx, cy, cr) {
    const nearestX = Math.max(rx, Math.min(cx, rx + rw));
    const nearestY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - nearestX; const dy = cy - nearestY;
    return (dx * dx + dy * dy) <= cr * cr;
  }

  function update(dt) {
    if (!state.running) return;
    hammer.x += hammer.vx * dt; hammer.y += hammer.vy * dt; hammer.angle += hammer.spin * dt * (hammer.vx > 0 ? 1 : -1);
    if (hammer.x - hammer.r < 0) { hammer.x = hammer.r; hammer.vx *= -1 }
    if (hammer.x + hammer.r > W) { hammer.x = W - hammer.r; hammer.vx *= -1 }
    if (hammer.y - hammer.r < 40) { hammer.y = 40 + hammer.r; hammer.vy *= -1; hammer.vy *= 0.98; }
    if (hammer.y - hammer.r > bumper.y + bumper.h) {
      loseLife();
      return;
    }
    if (rectCircleCollide(bumper.x, bumper.y, bumper.w, bumper.h, hammer.x, hammer.y, hammer.r)) {
      const rel = (hammer.x - (bumper.x + bumper.w / 2)) / (bumper.w / 2);
      const speed = Math.hypot(hammer.vx, hammer.vy) || 220; const angle = -Math.PI / 2 + rel * Math.PI / 3;
      hammer.vx = Math.cos(angle) * speed * 1.05; hammer.vy = Math.sin(angle) * speed * 1.05; hammer.y = bumper.y - bumper.h / 2 - hammer.r - 1;
      // small sound
      playImpact();
    }
    for (let c of cubes) {
      if (!c.alive) continue;
      if (rectCircleCollide(c.x - c.w / 2, c.y - c.w / 2, c.w, c.w, hammer.x, hammer.y, hammer.r)) {
        c.alive = false; hammer.vy *= -1.05; state.freezer += 1; localStorage.setItem('ib_freezer', String(state.freezer)); updateIceChunkButton();
        spawnParticles(c.x, c.y, '#dff7ff'); playImpact();
      }
    }
    // level complete
    const remaining = cubes.filter(c => c.alive).length;
    if (remaining === 0) {
      state.levelsCompleted += 1;
      state.coins += 25;
      localStorage.setItem('ib_coins', String(state.coins));
      updateIceChunkButton();
      state.running = false; state.nextLevel = state.level + 1; playReward();
      setTimeout(() => showLevelOverlay(state.nextLevel), 450);
    }
    hammer.vy += 320 * dt;

    // update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.life -= dt; if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 480 * dt; p.size *= 0.98;
    }
  }

  function loseLife() {
    state.lives -= 1;
    updateIceChunkButton();
    if (state.lives <= 0) {
      showGameOver();
      return;
    }
    state.running = false;
    hammer.x = W / 2;
    hammer.y = H / 2;
    hammer.vx = 150 + state.level * 12.375;
    hammer.vy = -225 - state.level * 4.5;
    showLevelOverlay(state.level);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    // glacier background (draw image if loaded)
    if (imgs.glacier) ctx.drawImage(imgs.glacier, 0, 0, W, Math.min(160, H * 0.25));
    else {
      const grad = ctx.createLinearGradient(0, 0, 0, 120); grad.addColorStop(0, '#eaf8ff'); grad.addColorStop(1, '#d0f0ff'); ctx.fillStyle = grad; ctx.fillRect(0, 0, W, 140);
    }
    // cubes (draw sprite or fallback rect)
    for (let c of cubes) {
      if (!c.alive) continue;
      const size = c.w;
      if (imgs[c.sprite]) ctx.drawImage(imgs[c.sprite], c.x - size / 2, c.y - size / 2, size, size);
      else { ctx.fillStyle = '#dff7ff'; ctx.fillRect(c.x - size / 2, c.y - size / 2, size, size); }
    }
    // draw particles
    for (let p of particles) {
      ctx.fillStyle = p.color; ctx.globalAlpha = Math.max(0, p.life / 1.2);
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    }
    // bumper
    ctx.fillStyle = '#2b88ff'; roundRect(ctx, bumper.x, bumper.y, bumper.w, bumper.h, 8); ctx.fill();
    // hammer draw (sprite if present)
    if (imgs.hammer) {
      ctx.save(); ctx.translate(hammer.x, hammer.y); ctx.rotate(hammer.angle);
      ctx.drawImage(imgs.hammer, -hammer.r * 1.6, -hammer.r * 1.6, hammer.r * 3.2, hammer.r * 3.2);
      ctx.restore();
    } else {
      ctx.save(); ctx.translate(hammer.x, hammer.y); ctx.rotate(hammer.angle); ctx.fillStyle = '#ffefef'; ctx.beginPath(); ctx.arc(0, 0, hammer.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }

  }

  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  function showLifePopup() {
    lifePopup.classList.remove('hidden');
    lifePopup.classList.remove('life-popup-show');
    void lifePopup.offsetWidth;
    lifePopup.classList.add('life-popup-show');
    setTimeout(() => {
      lifePopup.classList.add('hidden');
      lifePopup.classList.remove('life-popup-show');
    }, 900);
  }

  function loop(ts) { if (!last) last = ts; const dt = Math.min(0.033, (ts - last) / 1000); last = ts; if (state.demo) demoTick(dt); update(dt); draw(); requestAnimationFrame(loop); }

  // demo
  let demoTimer = 0;
  function demoTick(dt) {
    demoTimer += dt;
    if (hammer.x < 50) bumper.x = 10;
    else if (hammer.x > W - 50) bumper.x = W - bumper.w - 10;
    else bumper.x = hammer.x - bumper.w / 2;
    hammer.x += hammer.vx * dt;
    hammer.y += hammer.vy * dt;
    hammer.angle += hammer.spin * dt;
    if (hammer.x - hammer.r < 0 || hammer.x + hammer.r > W) hammer.vx *= -1;
    if (hammer.y - hammer.r < 40) hammer.vy *= -1;
    if (rectCircleCollide(bumper.x, bumper.y, bumper.w, bumper.h, hammer.x, hammer.y, hammer.r)) {
      hammer.vy = -Math.abs(hammer.vy) * 1.05;
      playImpact();
    }
    for (let c of cubes) {
      if (!c.alive) continue;
      if (rectCircleCollide(c.x - c.w / 2, c.y - c.w / 2, c.w, c.w, hammer.x, hammer.y, hammer.r)) {
        c.alive = false;
        spawnParticles(c.x, c.y, '#dff7ff');
        playImpact();
      }
    }
    if (demoTimer > 3.8) {
      state.demo = false;
      demoOverlay.classList.add('hidden');
      showLevelOverlay(1);
    }
  }

  function beginDemo() {
    demoTimer = 0;
    state.demo = true;
    demoOverlay.classList.remove('hidden');
    // Demo setup: a small row of cubes to break and a bounce off the bumper
    cubes = [];
    const demoCols = 4;
    const cubeW = Math.min(48, Math.floor((W - 48) / demoCols));
    const padding = 6;
    const startX = (W - (demoCols * cubeW + (demoCols - 1) * padding)) / 2;
    for (let i = 0; i < demoCols; i++) {
      const cx = startX + i * (cubeW + padding) + cubeW / 2;
      const cy = 60 + cubeW / 2;
      const sprite = iceSprites[Math.floor(Math.random() * iceSprites.length)];
      cubes.push({ x: cx, y: cy, w: cubeW, alive: true, sprite });
    }
    bumper.x = (W - bumper.w) / 2;
    bumper.y = H - 60;
    hammer.x = W / 2;
    hammer.y = H - 140;
    hammer.vx = 160;
    hammer.vy = 120;
  }

  function showLevelOverlay(levelNumValue) {
    state.running = false;
    state.nextLevel = levelNumValue;
    levelTitle.textContent = 'Level ' + levelNumValue;
    startLevelBtn.textContent = 'Start Level ' + levelNumValue;
    levelOverlay.classList.remove('hidden');
  }

  function openIceChunk() {
    if (state.freezer < 20) return;
    state.freezer -= 20;
    const coins = Math.floor(26 + Math.random() * 50);
    state.coins += coins;
    while (state.coins >= 200) {
      state.coins -= 200;
      state.lives += 1;
      showLifePopup();
    }
    localStorage.setItem('ib_freezer', String(state.freezer));
    localStorage.setItem('ib_coins', String(state.coins));
    updateIceChunkButton();
    playReward();
    
    // Pick random sculpture and mark as discovered
    const sculptIndex = Math.floor(Math.random() * sculptures.length);
    const sculpture = sculptures[sculptIndex];
    const isNew = addDiscoveredSculpture(sculpture.file);
    updateCollectionCount();
    
    if (imgs[sculpture.file]) sculptureImg.src = imgs[sculpture.file].src; 
    else sculptureImg.src = 'assets/' + sculpture.file;
    sculptureName.textContent = (isNew ? 'New! ' : '') + sculpture.name;
    sculptureName.className = isNew ? 'collection-new' : '';
    sculptureCoins.textContent = '+' + coins + ' coins';
    freezerOverlay.classList.remove('hidden');
  }

  function showGameOver() {
    state.running = false;
    finalScore.textContent = 'Levels: ' + state.levelsCompleted + ' | Score: ' + state.coins;
    initialsInput.value = '';
    renderScores();
    submitScoreBtn.disabled = false;
    submitScoreBtn.textContent = 'Submit Score';
    gameoverOverlay.classList.remove('hidden');
  }

  async function submitScore() {
    const raw = (initialsInput.value || 'AAA').toUpperCase().replace(/[^A-Z]/g, '');
    const initials = (raw + 'AAA').slice(0, 3);
    const entry = { initials, coins: state.coins, levels: state.levelsCompleted, date: Date.now() };
    const list = JSON.parse(localStorage.getItem('ib_scores') || '[]');
    list.push(entry);
    list.sort((a, b) => (b.levels - a.levels) || ((b.coins ?? b.score) - (a.coins ?? a.score)));
    const top = list.slice(0, 5);
    localStorage.setItem('ib_scores', JSON.stringify(top));
    if (supabase) {
      await supabase.from('scores').insert({
        initials,
        levels: state.levelsCompleted,
        coins: state.coins
      });
    }
    renderScores();
    submitScoreBtn.disabled = true;
    submitScoreBtn.textContent = 'Saved';
  }

  async function renderScores() {
    const top = await fetchScores();
    scoreList.innerHTML = '';
    top.forEach((item, index) => {
      const coins = item.coins ?? item.score ?? 0;
      const li = document.createElement('li');
      const left = document.createElement('span');
      const right = document.createElement('span');
      left.className = 'score-initials';
      left.textContent = String(index + 1) + '. ' + item.initials + ' - Level ' + String(item.levels || 0) + ' · ' + String(coins) + ' coins';
      right.textContent = '';
      li.appendChild(left);
      li.appendChild(right);
      scoreList.appendChild(li);
    });
    if (top.length === 0) {
      const li = document.createElement('li');
      li.textContent = 'No scores yet';
      scoreList.appendChild(li);
    }
    if (startHighscore) {
      if (top.length > 0) {
        const best = top[0];
        const bestCoins = best.coins ?? best.score ?? 0;
        startHighscore.textContent = 'High Score: ' + best.initials + ' - Level ' + String(best.levels || 0) + ' · ' + String(bestCoins) + ' coins';
      } else {
        startHighscore.textContent = 'High Score: --';
      }
    }
  }

  async function fetchScores() {
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('scores')
          .select('initials, levels, coins, created_at')
          .order('levels', { ascending: false })
          .order('coins', { ascending: false })
          .limit(5);
        if (error) throw error;
        const cleaned = (data || []).filter(item => (item.levels || 0) > 0);
        localStorage.setItem('ib_scores', JSON.stringify(cleaned));
        return cleaned;
      } catch (e) {
        // fall back to local storage
      }
    }
    const list = JSON.parse(localStorage.getItem('ib_scores') || '[]');
    const filtered = list.filter(item => (item.levels || 0) > 0);
    filtered.sort((a, b) => (b.levels - a.levels) || ((b.coins ?? b.score) - (a.coins ?? a.score)));
    return filtered.slice(0, 5);
  }

  // start
  function start() {
    resize();
    bumper.x = 40; hammer.x = 80; hammer.y = 160;
    bumper.y = H - 60;
    state.demo = false;
    demoOverlay.classList.add('hidden');
    startOverlay.classList.remove('hidden');
    requestAnimationFrame(loop);
  }

  // Wait until at least images start loading before starting (immediate ok)
  setTimeout(() => { updateIceChunkButton(); renderScores(); start(); }, 60);

})();
