/* miniOS 0.6 - связка приложений, меню рабочего стола, часы */

const apps = {
  term: openTerm, files: openFiles, notes: openNotes, calc: openCalc,
  clock: openClock, weather: openWeather, snake: openSnake, g2048: open2048,
  settings: openSettings,
};

function openApp(id) {
  if (!apps[id]) return;
  const e = wins[id];
  if (e && e.el.classList.contains('min')) { restore(id); pushRecent(id); return; }
  apps[id]();
  pushRecent(id);
}

/* иконки на рабочем столе */
(function buildIcons() {
  const wrap = document.getElementById('icons');
  wrap.innerHTML = APPS.map(a =>
    '<div class="icon" data-app="' + a.id + '">' + svgIcon(a.icon) + '<span>' + a.name + '</span></div>'
  ).join('');
  wrap.querySelectorAll('.icon').forEach(el => {
    el.addEventListener('click', () => openApp(el.dataset.app));
  });
})();

/* часы */
function openClock() {
  if (restore('clock')) return;
  const w = makeWindow('clock', 'i-clock', 'Часы', 'app-clock',
    '<div class="clk-now"><div class="clk-t" id="clkBig">--:--:--</div><div class="clk-d" id="clkDate"></div></div>' +
    '<div class="clk-sw"><div class="clk-lab">секундомер</div><div class="clk-num" id="swNum">00:00.0</div>' +
    '<div class="clk-btns"><button id="swToggle">старт</button><button id="swReset">сброс</button></div></div>',
    { w: 300, h: 330, minW: 240, minH: 260, onClose: () => { clearInterval(t1); clearInterval(swTimer); } });
  const big = w.querySelector('#clkBig'), dt = w.querySelector('#clkDate');
  const num = w.querySelector('#swNum'), tg = w.querySelector('#swToggle');
  const fmt = (d) => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0');
  function nowTick() {
    const d = new Date();
    big.textContent = fmt(d);
    dt.textContent = d.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  nowTick();
  const t1 = setInterval(nowTick, 500);
  let swStart = 0, swAcc = 0, swRun = false, swTimer = null;
  function swFmt(ms) {
    const t = Math.floor(ms / 100);
    const m = Math.floor(t / 600), s = Math.floor(t / 10) % 60, d = t % 10;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + d;
  }
  function swPaint() { num.textContent = swFmt(swAcc + (swRun ? Date.now() - swStart : 0)); }
  function swToggle() {
    if (swRun) { swAcc += Date.now() - swStart; swRun = false; clearInterval(swTimer); swStart = 0; tg.textContent = 'старт'; }
    else { swRun = true; swStart = Date.now(); tg.textContent = 'стоп'; swTimer = setInterval(swPaint, 50); }
  }
  function swReset() { swRun = false; clearInterval(swTimer); swAcc = 0; tg.textContent = 'старт'; num.textContent = '00:00.0'; }
  tg.addEventListener('click', swToggle);
  w.querySelector('#swReset').addEventListener('click', swReset);
}

/* меню рабочего стола */
function showDesktopMenu(x, y) {
  document.querySelectorAll('.ctx').forEach(el => el.remove());
  const m = document.createElement('div');
  m.className = 'ctx';
  m.innerHTML =
    '<button data-c="term">' + svgIcon('i-term') + 'Терминал</button>' +
    '<button data-c="files">' + svgIcon('i-files') + 'Файлы</button>' +
    '<button data-c="settings">' + svgIcon('i-gear') + 'Настройки</button><hr>' +
    '<button data-c="theme">' + svgIcon('i-themes') + 'Сменить тему</button>' +
    '<button data-c="wall">' + svgIcon('i-image') + 'Сменить обои</button>' +
    '<button data-c="closeall">' + svgIcon('i-close') + 'Закрыть все окна</button>';
  document.body.appendChild(m);
  const mw = m.offsetWidth, mh = m.offsetHeight;
  m.style.left = Math.max(6, Math.min(x, window.innerWidth - mw - 6)) + 'px';
  m.style.top = Math.max(6, Math.min(y, window.innerHeight - mh - 6)) + 'px';
  m.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const c = b.dataset.c;
    m.remove();
    if (c === 'theme') { applyTheme((themeIdx + 1) % themes.length); toast('тема: ' + themes[themeIdx].name); }
    else if (c === 'wall') { applyWallpaper((wpIdx + 1) % wallpapers.length); toast('обои: ' + wallpapers[wpIdx].name); }
    else if (c === 'closeall') { Object.keys(wins).forEach(k => wins[k].close()); }
    else openApp(c);
  });
}

document.addEventListener('contextmenu', (e) => {
  if (e.target.closest('.win, .topbar, .dock, .start, .cc, .np')) return;
  e.preventDefault();
  showDesktopMenu(e.clientX, e.clientY);
});
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.ctx')) document.querySelectorAll('.ctx').forEach(x => x.remove());
}, true);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') document.querySelectorAll('.ctx').forEach(x => x.remove());
});

/* долгое нажатие пальцем по пустому месту рабочего стола */
(() => {
  let t = null, sx = 0, sy = 0;
  desktop.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    if (e.target.closest('.win, .icon')) return;
    sx = e.clientX; sy = e.clientY;
    t = setTimeout(() => { t = null; showDesktopMenu(sx, sy); }, 550);
  });
  const cancel = () => { if (t) { clearTimeout(t); t = null; } };
  desktop.addEventListener('pointermove', (e) => {
    if (t && (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10)) cancel();
  });
  desktop.addEventListener('pointerup', cancel);
  desktop.addEventListener('pointercancel', cancel);
})();

/* клавиатура для игр */
document.addEventListener('keydown', (e) => {
  if (e.target && e.target.closest && e.target.closest('input,textarea')) return;
  const g2 = wins.g2048;
  if (g2 && !g2.el.classList.contains('min')) {
    const kk = e.key.toLowerCase();
    const dirs = { arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right', w: 'up', s: 'down', a: 'left', d: 'right', 'ц': 'up', 'ы': 'down', 'ф': 'left', 'в': 'right' };
    if (dirs[kk]) {
      const active = g2.el.classList.contains('focus');
      if (active || document.activeElement === document.body) {
        e.preventDefault();
        g2.el.dispatchEvent(new CustomEvent('g2move', { detail: dirs[kk] }));
      }
    }
  }
  const sn = wins.snake;
  if (!sn || sn.el.classList.contains('min') || !sn.el.classList.contains('focus')) return;
  const k = e.key.toLowerCase();
  let d = null;
  if (k === 'arrowup' || k === 'w' || k === 'ц') d = 'up';
  if (k === 'arrowdown' || k === 's' || k === 'ы') d = 'down';
  if (k === 'arrowleft' || k === 'a' || k === 'ф') d = 'left';
  if (k === 'arrowright' || k === 'd' || k === 'в') d = 'right';
  if (!d) return;
  e.preventDefault();
  const btn = sn.el.querySelector('.snake-pad button[data-d="' + d + '"]');
  if (btn) btn.click();
});

/* первый запуск терминала на компьютере */
if (!isPhone()) {
  setTimeout(() => { if (!Object.keys(wins).length) openApp('term'); }, 1750);
}
