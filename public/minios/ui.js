function openThemes() {
  if (restore('themes')) return;
  const btns = themes.map((t, i) =>
    '<button data-i="' + i + '" class="' + (i === themeIdx ? 'on' : '') + '"><span class="sw" style="background:' + t.sw + '"></span>' +
    '<span class="txt">' + t.name + '</span><span class="check"><svg><use href="#i-check"/></svg></span></button>'
  ).join('');
  const w = makeWindow('themes', 'i-themes', 'Темы', 'app-themes', '<p>Настроение рабочего стола</p>' + btns, { w: 320, h: 320, minW: 250, minH: 220 });
  w.querySelectorAll('button').forEach(b => {
    b.addEventListener('click', () => {
      w.querySelectorAll('button').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      applyTheme(parseInt(b.dataset.i, 10));
    });
  });
}

const apps = { term: openTerm, files: openFiles, notes: openNotes, calc: openCalc, snake: openSnake, g2048: open2048, weather: openWeather, themes: openThemes };
function openApp(id) { if (apps[id]) apps[id](); }
document.querySelectorAll('[data-app]').forEach(el => {
  el.addEventListener('click', () => openApp(el.dataset.app));
});

document.addEventListener('keydown', (e) => {
  const g2 = wins.g2048;
  if (g2 && g2.el.style.display !== 'none' && !(e.target && e.target.closest && e.target.closest('input,textarea'))) {
    const kk = e.key.toLowerCase();
    const dirs = { arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right', w: 'up', s: 'down', a: 'left', d: 'right', 'ц': 'up', 'ы': 'down', 'ф': 'left', 'в': 'right' };
    if (dirs[kk]) {
      e.preventDefault();
      g2.el.dispatchEvent(new CustomEvent('g2move', { detail: dirs[kk] }));
    }
  }
  const sn = wins.snake;
  if (!sn || sn.el.style.display === 'none') return;
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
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

document.addEventListener('contextmenu', (e) => {
  if (e.target.closest('.win, .topbar, .dock')) return;
  e.preventDefault();
  document.querySelectorAll('.ctx').forEach(x => x.remove());
  const m = document.createElement('div');
  m.className = 'ctx';
  m.innerHTML = '<button data-c="term"><svg><use href="#i-term"/></svg>Терминал</button>' +
    '<button data-c="files"><svg><use href="#i-files"/></svg>Файлы</button>' +
    '<button data-c="weather"><svg><use href="#i-weather"/></svg>Погода</button><hr>' +
    '<button data-c="theme"><svg><use href="#i-themes"/></svg>Сменить тему</button>' +
    '<button data-c="closeall"><svg><use href="#i-close"/></svg>Закрыть все окна</button>';
  document.body.appendChild(m);
  const mw = m.offsetWidth, mh = m.offsetHeight;
  m.style.left = Math.min(e.clientX, window.innerWidth - mw - 8) + 'px';
  m.style.top = Math.min(e.clientY, window.innerHeight - mh - 8) + 'px';
  m.addEventListener('click', (ev) => {
    const c = ev.target.closest('button').dataset.c;
    m.remove();
    if (c === 'theme') { applyTheme((themeIdx + 1) % themes.length); toast('тема: ' + themes[themeIdx].name); }
    else if (c === 'closeall') { Object.keys(wins).forEach(k => wins[k].close()); }
    else openApp(c);
  });
});
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.ctx')) document.querySelectorAll('.ctx').forEach(x => x.remove());
}, true);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') document.querySelectorAll('.ctx').forEach(x => x.remove());
});

setTimeout(() => openTerm(), 200);
