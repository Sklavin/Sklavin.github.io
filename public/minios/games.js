function openSnake() {
  if (restore('snake')) return;
  const pad =
    '<div class="snake-pad"><i class="sp"></i><button data-d="up"><svg><use href="#i-up"/></svg></button><i class="sp"></i>' +
    '<button data-d="left"><svg><use href="#i-left"/></svg></button>' +
    '<button data-d="down"><svg><use href="#i-down"/></svg></button>' +
    '<button data-d="right"><svg><use href="#i-right"/></svg></button></div>' +
    '<div class="snake-tip">стрелки, WASD или кнопки</div>';
  const w = makeWindow('snake', 'i-snake', 'Змейка', 'app-snake',
    '<div class="snake-top"><span>счёт: <b id="sScore">0</b></span><span>рекорд: <b id="sBest">0</b></span></div>' +
    '<canvas id="sc" width="528" height="528"></canvas>' + pad,
    { w: 340, h: 430, minW: 290, minH: 380 });
  const cv = w.querySelector('#sc');
  const g = cv.getContext('2d');
  g.scale(2, 2);
  const scoreEl = w.querySelector('#sScore');
  const bestEl = w.querySelector('#sBest');
  const SIZE = 264, N = 13, S = SIZE / N;
  const snake = { body: [{ x: 5, y: 6 }, { x: 4, y: 6 }, { x: 3, y: 6 }], dir: { x: 1, y: 0 }, next: { x: 1, y: 0 }, food: { x: 9, y: 6 }, score: 0, alive: true, acc: 0, last: 0, raf: 0 };
  let stored = 0;
  try { stored = parseInt(localStorage.getItem('minios_snake') || '0', 10) || 0; } catch (e) {}
  bestEl.textContent = stored;

  function placeFood() {
    for (let i = 0; i < 100; i++) {
      const p = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) };
      if (!snake.body.some(s => s.x === p.x && s.y === p.y)) { snake.food = p; return; }
    }
  }
  function reset() {
    snake.body = [{ x: 5, y: 6 }, { x: 4, y: 6 }, { x: 3, y: 6 }];
    snake.dir = { x: 1, y: 0 }; snake.next = { x: 1, y: 0 };
    snake.score = 0; snake.alive = true; snake.acc = 0;
    placeFood();
    scoreEl.textContent = '0';
  }
  function setDir(nx, ny) {
    if (nx === -snake.dir.x && ny === -snake.dir.y) return;
    snake.next = { x: nx, y: ny };
    if (!snake.alive) reset();
  }
  function step() {
    if (!snake.alive) return;
    snake.dir = snake.next;
    const head = { x: snake.body[0].x + snake.dir.x, y: snake.body[0].y + snake.dir.y };
    if (head.x < 0 || head.y < 0 || head.x >= N || head.y >= N || snake.body.some((s, i) => i < snake.body.length - 1 && s.x === head.x && s.y === head.y)) {
      snake.alive = false;
      if (snake.score > stored) { stored = snake.score; bestEl.textContent = stored; try { localStorage.setItem('minios_snake', String(stored)); } catch (e) {} }
      return;
    }
    snake.body.unshift(head);
    if (head.x === snake.food.x && head.y === snake.food.y) {
      snake.score++;
      scoreEl.textContent = String(snake.score);
      placeFood();
    } else snake.body.pop();
  }
  function rr(x, y, ww, hh, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + ww, y, x + ww, y + hh, r);
    g.arcTo(x + ww, y + hh, x, y + hh, r);
    g.arcTo(x, y + hh, x, y, r);
    g.arcTo(x, y, x + ww, y, r);
    g.closePath();
  }
  function draw() {
    g.clearRect(0, 0, SIZE, SIZE);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      g.fillStyle = (i + j) % 2 ? 'rgba(255,255,255,.016)' : 'rgba(255,255,255,.03)';
      g.fillRect(i * S, j * S, S, S);
    }
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#78b9a8';
    snake.body.forEach((s, i) => {
      g.globalAlpha = i === 0 ? 1 : Math.max(0.3, 0.82 - i * 0.05);
      g.fillStyle = accent;
      rr(s.x * S + 1.5, s.y * S + 1.5, S - 3, S - 3, 5);
      g.fill();
    });
    g.globalAlpha = 1;
    g.fillStyle = '#e0985a';
    g.beginPath();
    g.arc(snake.food.x * S + S / 2, snake.food.y * S + S / 2, S * 0.3, 0, Math.PI * 2);
    g.fill();
    if (!snake.alive) {
      g.fillStyle = 'rgba(8,11,14,.76)';
      g.fillRect(0, 0, SIZE, SIZE);
      g.fillStyle = '#e8e4da';
      g.textAlign = 'center';
      g.font = '600 17px Georgia, serif';
      g.fillText('конец', SIZE / 2, SIZE / 2 - 6);
      g.font = '12px Bahnschrift, sans-serif';
      g.fillStyle = 'rgba(232,228,218,.7)';
      g.fillText('счёт ' + snake.score + ' · нажми стрелку', SIZE / 2, SIZE / 2 + 16);
    }
  }
  function loop(t) {
    if (!wins.snake) return;
    if (!snake.last) snake.last = t;
    snake.acc += Math.min(60, t - snake.last);
    snake.last = t;
    const speed = Math.max(85, 160 - snake.score * 6);
    let guard = 0;
    while (snake.acc >= speed && guard++ < 3) { snake.acc -= speed; step(); }
    draw();
    snake.raf = requestAnimationFrame(loop);
  }
  snake.raf = requestAnimationFrame(loop);
  w.querySelectorAll('.snake-pad button').forEach(b => {
    b.addEventListener('click', () => {
      const d = b.dataset.d;
      if (d === 'up') setDir(0, -1);
      if (d === 'down') setDir(0, 1);
      if (d === 'left') setDir(-1, 0);
      if (d === 'right') setDir(1, 0);
    });
  });
  let tx = 0, ty = 0;
  cv.addEventListener('pointerdown', (e) => { tx = e.clientX; ty = e.clientY; });
  cv.addEventListener('pointerup', (e) => {
    const dx = e.clientX - tx, dy = e.clientY - ty;
    if (Math.abs(dx) < 14 && Math.abs(dy) < 14) { if (!snake.alive) reset(); return; }
    if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 1 : -1, 0);
    else setDir(0, dy > 0 ? 1 : -1);
  });
}

function open2048() {
  if (restore('g2048')) return;
  const w = makeWindow('g2048', 'i-game', '2048', 'app-2048',
    '<div class="g2-top"><span>счёт: <b id="g2Score">0</b> · рекорд: <b id="g2Best">0</b></span><button id="g2New">заново</button></div>' +
    '<div class="g2-board" id="g2Board"></div><div class="g2-tip">стрелки, WASD или свайп</div>',
    { w: 340, h: 450, minW: 290, minH: 400 });
  const board = w.querySelector('#g2Board');
  const scoreEl = w.querySelector('#g2Score');
  const bestEl = w.querySelector('#g2Best');
  let best = 0;
  try { best = parseInt(localStorage.getItem('minios_2048') || '0', 10) || 0; } catch (e) {}
  bestEl.textContent = best;
  let g = new Array(16).fill(0), score = 0, over = false, won = false;

  function addTile() {
    const empty = [];
    for (let i = 0; i < 16; i++) if (!g[i]) empty.push(i);
    if (!empty.length) return;
    g[empty[Math.floor(Math.random() * empty.length)]] = Math.random() < 0.9 ? 2 : 4;
  }
  function render() {
    board.innerHTML = '';
    for (let i = 0; i < 16; i++) {
      const c = document.createElement('div');
      const v = g[i];
      c.className = 'g2-cell' + (v ? ' v' + Math.min(v, 64) : '') + (v > 64 ? ' big' : '');
      c.textContent = v || '';
      board.appendChild(c);
    }
    scoreEl.textContent = score;
    if (score > best) { best = score; bestEl.textContent = best; try { localStorage.setItem('minios_2048', String(best)); } catch (e) {} }
  }
  function reset() {
    g = new Array(16).fill(0); score = 0; over = false; won = false;
    addTile(); addTile(); render();
  }
  function slide(vals) {
    const out = vals.filter(v => v), res = [];
    let gained = 0;
    for (let i = 0; i < out.length; i++) {
      if (i + 1 < out.length && out[i] === out[i + 1]) { res.push(out[i] * 2); gained += out[i] * 2; i++; }
      else res.push(out[i]);
    }
    while (res.length < 4) res.push(0);
    return { res, gained, changed: res.join() !== vals.join() };
  }
  function canMove() {
    if (g.includes(0)) return true;
    for (let i = 0; i < 16; i++) {
      if (i % 4 < 3 && g[i] === g[i + 1]) return true;
      if (i < 12 && g[i] === g[i + 4]) return true;
    }
    return false;
  }
  function move(dir) {
    if (over) return;
    let moved = false, gained = 0;
    for (let k = 0; k < 4; k++) {
      const idx = [];
      for (let j = 0; j < 4; j++) {
        if (dir === 'left') idx.push(k * 4 + j);
        else if (dir === 'right') idx.push(k * 4 + (3 - j));
        else if (dir === 'up') idx.push(j * 4 + k);
        else idx.push((3 - j) * 4 + k);
      }
      const vals = idx.map(i => g[i]);
      const r = slide(vals);
      r.res.forEach((v, j) => g[idx[j]] = v);
      if (r.changed) moved = true;
      gained += r.gained;
    }
    if (!moved) return;
    score += gained;
    addTile();
    render();
    if (g.includes(2048) && !won) { won = true; toast('2048! красава'); }
    if (!canMove()) {
      over = true;
      setTimeout(() => { if (wins.g2048) toast('ходов больше нет, счёт ' + score); }, 150);
    }
  }
  w.addEventListener('g2move', (e) => move(e.detail));
  w.querySelector('#g2New').addEventListener('click', reset);
  let tx = 0, ty = 0;
  board.addEventListener('pointerdown', (e) => { tx = e.clientX; ty = e.clientY; });
  board.addEventListener('pointerup', (e) => {
    const dx = e.clientX - tx, dy = e.clientY - ty;
    if (Math.abs(dx) < 16 && Math.abs(dy) < 16) return;
    if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
    else move(dy > 0 ? 'down' : 'up');
  });
  reset();
}

function WCODE(c) {
  if (c === 0 || c === 1) return ['sun', 'ясно'];
  if (c === 2) return ['cloud', 'облачно'];
  if (c === 3) return ['cloud', 'пасмурно'];
  if (c === 45 || c === 48) return ['cloud', 'туман'];
  if (c >= 51 && c <= 67) return ['rain', 'дождь'];
  if (c >= 71 && c <= 77) return ['snow', 'снег'];
  if (c >= 80 && c <= 82) return ['rain', 'ливень'];
  if (c === 85 || c === 86) return ['snow', 'снегопад'];
  if (c >= 95) return ['rain', 'гроза'];
  return ['cloud', 'облачно'];
}

function openWeather() {
  if (restore('weather')) return;
  const w = makeWindow('weather', 'i-weather', 'Погода', 'app-weather',
    '<div class="w-now"><svg><use href="#i-cloud"/></svg><div class="w-temp">...</div><div class="w-meta"><b>Москва</b><span id="wcond">загрузка</span><span id="wwind"></span></div></div>' +
    '<div class="w-days" id="wdays"></div><div class="w-foot">данные: open-meteo.com</div>',
    { w: 330, h: 340, minW: 270, minH: 260 });
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=55.7558&longitude=37.6173&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Europe%2FMoscow&forecast_days=4&wind_speed_unit=ms';
  fetch(url).then(r => r.json()).then(d => {
    if (!wins.weather) return;
    const c = d.current, wc = WCODE(c.weather_code);
    w.querySelector('.w-now > svg use').setAttribute('href', '#i-' + wc[0]);
    w.querySelector('.w-temp').textContent = Math.round(c.temperature_2m) + '°';
    w.querySelector('.w-now .w-meta b').textContent = 'Москва · ' + wc[1];
    w.querySelector('#wcond').textContent = 'ощущается как ' + Math.round(c.apparent_temperature) + '°';
    w.querySelector('#wwind').textContent = 'ветер ' + Math.round(c.wind_speed_10m) + ' м/с';
    const dn = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
    const days = w.querySelector('#wdays');
    days.innerHTML = '';
    d.daily.time.forEach((ds, i) => {
      const wd = WCODE(d.daily.weather_code[i]);
      const day = document.createElement('div');
      day.className = 'w-day';
      day.innerHTML = '<b>' + (i === 0 ? 'сегодня' : dn[new Date(ds + 'T12:00:00').getDay()]) + '</b>' +
        '<svg><use href="#i-' + wd[0] + '"/></svg>' +
        '<span>' + Math.round(d.daily.temperature_2m_max[i]) + '° / ' + Math.round(d.daily.temperature_2m_min[i]) + '°</span>';
      days.appendChild(day);
    });
  }).catch(() => {
    if (!wins.weather) return;
    w.querySelector('.w-temp').textContent = '--°';
    w.querySelector('.w-now .w-meta b').textContent = 'Москва';
    w.querySelector('#wcond').textContent = 'нет связи с погодой';
  });
}
