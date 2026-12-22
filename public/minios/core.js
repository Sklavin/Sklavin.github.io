/* miniOS 0.6 - ядро: окна, темы, обои, файловая система, уведомления */
const desktop = document.getElementById('desktop');
const clock = document.getElementById('clock');
const dateEl = document.getElementById('date');
const wins = {};
let z = 10, opened = 0;

function $(s, r) { return (r || document).querySelector(s); }
function $all(s, r) { return Array.from((r || document).querySelectorAll(s)); }
function svgIcon(id, cls) { return '<svg' + (cls ? ' class="' + cls + '"' : '') + '><use href="#' + id + '"/></svg>'; }
function lsGet(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
function lsSet(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
function isPhone() { return window.matchMedia('(max-width: 640px)').matches; }
function paintRange(el) {
  if (!el) return;
  const p = ((el.value - el.min) / (el.max - el.min)) * 100;
  el.style.setProperty('--p', p + '%');
}

/* часы в шапке */
function tick() {
  const d = new Date();
  clock.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  dateEl.textContent = d.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'long' });
}
tick(); setInterval(tick, 5000);

/* приложения */
const APPS = [
  { id: 'term', name: 'Терминал', icon: 'i-term' },
  { id: 'files', name: 'Файлы', icon: 'i-files' },
  { id: 'notes', name: 'Заметки', icon: 'i-notes' },
  { id: 'calc', name: 'Калькулятор', icon: 'i-calc' },
  { id: 'clock', name: 'Часы', icon: 'i-clock' },
  { id: 'weather', name: 'Погода', icon: 'i-weather' },
  { id: 'snake', name: 'Змейка', icon: 'i-snake' },
  { id: 'g2048', name: '2048', icon: 'i-game' },
  { id: 'settings', name: 'Настройки', icon: 'i-gear' },
];
const DOCK_APPS = ['term', 'files', 'notes', 'calc', 'clock', 'weather', 'settings'];

/* темы */
const themes = [
  {
    name: 'OLED', mode: 'dark',
    sw: 'linear-gradient(135deg,#000 45%,#f1f1f0 45%)',
    accent: '#e9e9e7', accentSoft: 'rgba(255,255,255,.1)', onAccent: '#111111',
    bg1: '#000000', bg2: '#080808', bg3: '#101010',
    ink: '#f1f1f0', inkDim: '#9b9b9a', inkFaint: '#5e5e5d',
    panel: 'rgba(13,13,13,.95)', panel2: 'rgba(255,255,255,.04)',
    hover: 'rgba(255,255,255,.07)', line: 'rgba(255,255,255,.09)', lineStrong: 'rgba(255,255,255,.2)',
  },
  {
    name: 'Тёмная', mode: 'dark',
    sw: 'linear-gradient(135deg,#16171a 45%,#d8d4cc 45%)',
    accent: '#d8d4cc', accentSoft: 'rgba(255,255,255,.1)', onAccent: '#16171a',
    bg1: '#101113', bg2: '#1a1c1f', bg3: '#232528',
    ink: '#ece9e2', inkDim: '#9c9a95', inkFaint: '#62615e',
    panel: 'rgba(26,28,31,.95)', panel2: 'rgba(255,255,255,.045)',
    hover: 'rgba(255,255,255,.075)', line: 'rgba(255,255,255,.09)', lineStrong: 'rgba(255,255,255,.2)',
  },
  {
    name: 'Светлая', mode: 'light',
    sw: 'linear-gradient(135deg,#ecebe7 45%,#26262a 45%)',
    accent: '#232326', accentSoft: 'rgba(0,0,0,.08)', onAccent: '#f5f4f1',
    bg1: '#ecebe7', bg2: '#e4e2dc', bg3: '#dbd8d1',
    ink: '#1d1d20', inkDim: '#5c5c60', inkFaint: '#8c8c90',
    panel: 'rgba(251,250,248,.95)', panel2: 'rgba(0,0,0,.04)',
    hover: 'rgba(0,0,0,.06)', line: 'rgba(0,0,0,.1)', lineStrong: 'rgba(0,0,0,.22)',
  },
];
let themeIdx = parseInt(lsGet('minios_theme', '0'), 10) || 0;
if (!themes[themeIdx]) themeIdx = 0;
let lastDark = parseInt(lsGet('minios_lastdark', '0'), 10) || 0;
if (!themes[lastDark] || themes[lastDark].mode !== 'dark') lastDark = 0;

function applyTheme(i) {
  if (!themes[i]) i = 0;
  if (themes[i].mode === 'dark') lastDark = i;
  const t = themes[i];
  const r = document.documentElement.style;
  r.setProperty('--accent', t.accent);
  r.setProperty('--accent-soft', t.accentSoft);
  r.setProperty('--on-accent', t.onAccent);
  r.setProperty('--bg1', t.bg1);
  r.setProperty('--bg2', t.bg2);
  r.setProperty('--bg3', t.bg3);
  r.setProperty('--ink', t.ink);
  r.setProperty('--ink-dim', t.inkDim);
  r.setProperty('--ink-faint', t.inkFaint);
  r.setProperty('--panel', t.panel);
  r.setProperty('--panel2', t.panel2);
  r.setProperty('--hover', t.hover);
  r.setProperty('--line', t.line);
  r.setProperty('--line-strong', t.lineStrong);
  document.documentElement.style.colorScheme = t.mode;
  themeIdx = i;
  lsSet('minios_theme', i);
  lsSet('minios_lastdark', lastDark);
  document.dispatchEvent(new CustomEvent('themechange'));
}
applyTheme(themeIdx);

function isDark() { return themes[themeIdx].mode === 'dark'; }
function setDark(on) {
  if (on === isDark()) return;
  if (on) applyTheme(lastDark);
  else {
    const li = themes.findIndex(t => t.mode === 'light');
    applyTheme(li < 0 ? themeIdx : li);
  }
}

/* обои */
const wallpapers = [
  { name: 'Стандарт', sw: 'radial-gradient(circle at 30% 20%,#2c2e33,#111214)' },
  { name: 'Сетка', sw: 'repeating-linear-gradient(45deg,#1b1c1f 0 5px,#26282c 5px 10px)' },
  { name: 'Круг', sw: 'radial-gradient(circle at 50% 45%,#3a3d42,#111214 72%)' },
  { name: 'Углы', sw: 'linear-gradient(135deg,#2c2e33 0%,#131416 55%,#26282c 100%)' },
];
let wpIdx = parseInt(lsGet('minios_wallpaper', '0'), 10) || 0;
if (!wallpapers[wpIdx]) wpIdx = 0;
function applyWallpaper(i) {
  if (!wallpapers[i]) i = 0;
  wpIdx = i;
  document.body.dataset.wp = String(i);
  lsSet('minios_wallpaper', i);
  document.dispatchEvent(new CustomEvent('wallchange'));
}
applyWallpaper(wpIdx);

/* переключатели */
const toggles = Object.assign({ wifi: true, bt: false, plane: false, dnd: false, night: false }, JSON.parse(lsGet('minios_toggles', '{}')) || {});
function saveToggles() { lsSet('minios_toggles', JSON.stringify(toggles)); }
function setToggle(k, v) {
  if (typeof v !== 'boolean') v = !toggles[k];
  if (k === 'plane') {
    toggles.plane = v;
    if (v) { toggles.wifi = false; toggles.bt = false; }
    else toggles.wifi = true;
  } else toggles[k] = v;
  applyToggles(); saveToggles();
}
function applyToggles() {
  document.documentElement.style.setProperty('--night', toggles.night ? '0.4' : '0');
  const wifiEl = document.getElementById('stWifi');
  if (wifiEl) wifiEl.innerHTML = svgIcon(toggles.wifi ? 'i-wifi' : 'i-wifi-off');
  document.dispatchEvent(new CustomEvent('toggles'));
}

/* яркость и громкость */
let bright = parseInt(lsGet('minios_bright', '100'), 10);
if (isNaN(bright)) bright = 100;
bright = Math.min(130, Math.max(40, bright));
let vol = parseInt(lsGet('minios_vol', '70'), 10);
if (isNaN(vol)) vol = 70;
vol = Math.min(100, Math.max(0, vol));
function setBright(v) {
  bright = Math.min(130, Math.max(40, parseInt(v, 10) || 100));
  document.documentElement.style.setProperty('--bl', (bright / 100).toFixed(2));
  lsSet('minios_bright', bright);
  document.dispatchEvent(new CustomEvent('fx'));
}
function setVol(v) {
  vol = Math.min(100, Math.max(0, parseInt(v, 10) || 0));
  lsSet('minios_vol', vol);
  document.dispatchEvent(new CustomEvent('fx'));
}
setBright(bright);
setVol(vol);

/* звук */
let ac = null;
function beep(freq, dur, mult) {
  if (!vol) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine';
    o.frequency.value = freq || 620;
    g.gain.value = (vol / 100) * 0.035 * (mult || 1);
    o.connect(g); g.connect(ac.destination);
    o.start(); o.stop(ac.currentTime + (dur || 0.06));
  } catch (e) {}
}
function notifySound() { beep(880, 0.07); setTimeout(() => beep(1175, 0.09), 80); }

/* уведомления и тосты */
const notifs = [];
function notify(title, text, icon) {
  const n = { id: Date.now() + Math.random(), title: title || 'miniOS', text: text || '', icon: icon || 'i-bell', time: Date.now() };
  notifs.unshift(n);
  if (notifs.length > 20) notifs.pop();
  document.dispatchEvent(new CustomEvent('notifs'));
  if (!toggles.dnd) {
    toast(title ? (title + (text ? ': ' + text : '')) : text);
    notifySound();
  }
  return n;
}
function toast(text) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = text;
  requestAnimationFrame(() => t.classList.add('on'));
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('on'), 1800);
}

/* файловая система */
const HOME = '/home/vlad';
function fsDefault() {
  return { type: 'dir', name: '/', children: {
    home: { type: 'dir', name: 'home', children: {
      vlad: { type: 'dir', name: 'vlad', children: {
        'readme.txt': { type: 'file', name: 'readme.txt', text: 'miniOS 0.6\n\nМаленькая система в браузере.\n\nЧто есть: окна, док, меню «Пуск» (кнопка win или клавиша Win), центр управления в духе GNOME, шторка уведомлений, настройки, блокировка с кодом, файлы, терминал, часы, погода, игры.\n\nНа телефоне всё работает пальцем, окна раскрываются на весь экран.' },
        'todo.txt': { type: 'file', name: 'todo.txt', text: 'Мои дела:\n- доделать Cosmic Signals\n- обновить NetZapret до 1.13.0\n- лечь спать до полуночи' },
        'Заметки': { type: 'dir', name: 'Заметки', children: {
          'идеи.txt': { type: 'file', name: 'идеи.txt', text: '1. мини-ос с окнами\n2. аркада про радио\n3. бот для расписания' },
          'пароли_шутка.txt': { type: 'file', name: 'пароли_шутка.txt', text: 'пароль от всего: 12345678\nшутка, не сохраняй так' },
        } },
        'Колледж': { type: 'dir', name: 'Колледж', children: {
          'расписание.txt': { type: 'file', name: 'расписание.txt', text: 'пн: пары с 9:00\nвт: пары с 9:00\nср: пары с 9:00\nчт: пары с 9:00\nпт: пары с 9:00\nсб: свобода' },
        } },
        'Проекты': { type: 'dir', name: 'Проекты', children: {
          'Cosmic Signals': { type: 'dir', name: 'Cosmic Signals', children: {
            'идея.txt': { type: 'file', name: 'идея.txt', text: 'Станция «Рубеж-12», зима 2014.\nОператор ловит сигнал, ведёт журнал, отвечает коллегам.\n7 финалов, 14 дней, один стол и два монитора.' },
          } },
          'Сеть с нуля': { type: 'dir', name: 'Сеть с нуля', children: {
            'план.txt': { type: 'file', name: 'план.txt', text: 'Гайд по Linux для первокурсников.\nТёмная тема, простые слова, реальные фото.' },
          } },
        } },
      } },
    } },
  } };
}
let fsRoot;
try { fsRoot = JSON.parse(lsGet('minios_fs', '')) || fsDefault(); } catch (e) { fsRoot = fsDefault(); }
if (!fsRoot || fsRoot.type !== 'dir') fsRoot = fsDefault();
function fsSave() { lsSet('minios_fs', JSON.stringify(fsRoot)); }
function fsNorm(path) { const parts = String(path || '/').split('/').filter(Boolean); return '/' + parts.join('/'); }
function fsParts(path) { return fsNorm(path).split('/').filter(Boolean); }
function fsNode(path) {
  let n = fsRoot;
  for (const p of fsParts(path)) {
    if (!n || n.type !== 'dir' || !n.children[p]) return null;
    n = n.children[p];
  }
  return n;
}
function fsParent(path) {
  const ps = fsParts(path);
  if (!ps.length) return null;
  const name = ps.pop();
  const dir = fsNode('/' + ps.join('/'));
  if (!dir || dir.type !== 'dir') return null;
  return { dir, name };
}
function fsResolve(cwd, p) {
  if (!p) return fsNorm(cwd);
  let s = p === '~' ? HOME : p.startsWith('~/') ? HOME + p.slice(1) : p;
  if (!s.startsWith('/')) s = (cwd === '/' ? '' : cwd) + '/' + s;
  const out = [];
  for (const part of s.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') out.pop(); else out.push(part);
  }
  return '/' + out.join('/');
}
function fsWrite(dirPath, name, text) {
  const d = fsNode(dirPath);
  if (!d || d.type !== 'dir' || !name) return null;
  const ex = d.children[name];
  if (ex && ex.type === 'dir') return null;
  d.children[name] = { type: 'file', name: name, text: text || '' };
  fsSave();
  return d.children[name];
}
function fsMkdir(dirPath, name) {
  const d = fsNode(dirPath);
  if (!d || d.type !== 'dir' || !name || d.children[name]) return null;
  d.children[name] = { type: 'dir', name: name, children: {} };
  fsSave();
  return d.children[name];
}
function fsDelete(path) {
  const p = fsParent(path);
  if (!p || !p.dir || !p.dir.children[p.name]) return false;
  delete p.dir.children[p.name];
  fsSave();
  return true;
}
function fsRename(path, newName) {
  const p = fsParent(path);
  if (!p || !p.dir || !newName || p.dir.children[newName]) return false;
  const n = p.dir.children[p.name];
  if (!n) return false;
  delete p.dir.children[p.name];
  n.name = newName;
  p.dir.children[newName] = n;
  fsSave();
  return true;
}
function fsUsed() { const b = JSON.stringify(fsRoot).length; return b < 1024 ? b + ' Б' : (b / 1024).toFixed(1) + ' КБ'; }

/* недавние приложения */
let recent = [];
try { recent = JSON.parse(lsGet('minios_recent', '[]')) || []; } catch (e) { recent = []; }
if (!Array.isArray(recent)) recent = [];
function pushRecent(id) {
  recent = [id, ...recent.filter(x => x !== id)].slice(0, 4);
  lsSet('minios_recent', JSON.stringify(recent));
  document.dispatchEvent(new CustomEvent('recent'));
}

/* окна */
function focusWin(w) {
  $all('.win').forEach(x => x.classList.remove('focus'));
  w.classList.add('focus');
  w.style.zIndex = ++z;
  const id = w.dataset.app;
  $all('.dock button[data-app]').forEach(b => b.classList.toggle('active', b.dataset.app === id && !w.classList.contains('min')));
}
function minimizeWin(id) {
  const e = wins[id];
  if (!e) return;
  e.el.classList.add('min');
  e.el.classList.remove('focus');
  $all('.dock button[data-app]').forEach(b => b.classList.remove('active'));
}
function restore(appId) {
  const e = wins[appId];
  if (!e) return false;
  e.el.classList.remove('min');
  focusWin(e.el);
  return true;
}

function makeWindow(appId, iconId, title, cls, html, opts) {
  const o = opts || {};
  const win = document.createElement('div');
  win.className = 'win ' + cls;
  win.dataset.app = appId;
  const minW = o.minW || 260, minH = o.minH || 180;
  const dw = desktop.clientWidth, dh = desktop.clientHeight;
  const w0 = Math.min(o.w || 360, Math.max(200, dw - 16));
  const h0 = Math.min(o.h || 280, Math.max(160, dh - 20));
  win.style.width = w0 + 'px';
  win.style.height = h0 + 'px';
  win.style.left = Math.max(8, Math.min(dw - w0 - 8, (dw - w0) / 2 + (opened % 5) * 28 - 56)) + 'px';
  win.style.top = Math.max(8, Math.min(dh - h0 - 8, 12 + (opened % 5) * 24)) + 'px';
  opened++;
  win.innerHTML =
    '<div class="bar"><div class="name">' + svgIcon(iconId) + '<span>' + title + '</span></div>' +
    '<div class="btns"><button class="bmin" title="Свернуть">' + svgIcon('i-min') + '</button>' +
    '<button class="bmax" title="Развернуть">' + svgIcon('i-max') + '</button>' +
    '<button class="close" title="Закрыть">' + svgIcon('i-close') + '</button></div></div>' +
    '<div class="body">' + html + '</div>' +
    '<i class="handle e"></i><i class="handle s"></i><i class="handle se"></i>';
  desktop.appendChild(win);
  const entry = { el: win, minW, minH, mode: 'normal', maxed: false, prev: null, close: null };
  wins[appId] = entry;
  const dockBtn = document.querySelector('.dock button[data-app="' + appId + '"]');
  if (dockBtn) dockBtn.classList.add('open');

  function setMaxBtns() {
    const b = win.querySelector('.bmax');
    if (!b) return;
    b.innerHTML = svgIcon(entry.mode === 'normal' ? 'i-max' : 'i-restore');
    b.title = entry.mode === 'normal' ? 'Развернуть' : 'Свернуть в окно';
  }
  function savePrev() {
    if (entry.mode === 'normal') entry.prev = { left: win.style.left, top: win.style.top, w: win.style.width, h: win.style.height };
  }
  function maximize() {
    if (isPhone()) return;
    savePrev();
    entry.mode = 'max'; entry.maxed = true;
    win.classList.add('max');
    setMaxBtns(); focusWin(win);
  }
  function snapHalf(side) {
    if (isPhone()) return;
    savePrev();
    entry.mode = side; entry.maxed = false;
    const dw2 = Math.floor(desktop.clientWidth / 2);
    win.style.left = (side === 'left' ? 0 : dw2) + 'px';
    win.style.top = '0px';
    win.style.width = dw2 + 'px';
    win.style.height = desktop.clientHeight + 'px';
    setMaxBtns(); focusWin(win);
  }
  function restoreFromMode() {
    win.classList.remove('max');
    if (entry.prev) {
      win.style.left = entry.prev.left; win.style.top = entry.prev.top;
      win.style.width = entry.prev.w; win.style.height = entry.prev.h;
    }
    entry.mode = 'normal'; entry.maxed = false;
    setMaxBtns(); focusWin(win);
  }
  function toggleMax() {
    if (isPhone()) return;
    if (entry.mode === 'normal') maximize(); else restoreFromMode();
  }

  if (isPhone()) {
    entry.mode = 'max'; entry.maxed = true;
    win.classList.add('max');
    setMaxBtns();
  }

  win.addEventListener('pointerdown', () => focusWin(win), true);

  const bar = win.querySelector('.bar');
  let drag = null;
  bar.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    if (isPhone() || entry.mode !== 'normal') return;
    bar.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, left: win.offsetLeft, top: win.offsetTop, moved: false, cx: undefined, cy: undefined };
  });
  bar.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
    drag.moved = true;
    if (entry.mode !== 'normal') return;
    const dw2 = desktop.clientWidth, dh2 = desktop.clientHeight;
    const nx = Math.min(dw2 - 64, Math.max(-win.offsetWidth + 64, drag.left + dx));
    const ny = Math.min(dh2 - 40, Math.max(0, drag.top + dy));
    win.style.left = nx + 'px'; win.style.top = ny + 'px';
    const r = desktop.getBoundingClientRect();
    drag.cx = e.clientX - r.left; drag.cy = e.clientY - r.top;
  });
  const endDrag = () => {
    if (drag && drag.moved && drag.cx !== undefined && entry.mode === 'normal') {
      const dw2 = desktop.clientWidth;
      if (drag.cy <= 4) maximize();
      else if (drag.cx <= 4) snapHalf('left');
      else if (drag.cx >= dw2 - 4) snapHalf('right');
    }
    drag = null;
  };
  bar.addEventListener('pointerup', endDrag);
  bar.addEventListener('pointercancel', endDrag);

  let rs = null;
  win.querySelectorAll('.handle').forEach(h => {
    h.addEventListener('pointerdown', (e) => {
      if (entry.maxed || entry.mode !== 'normal' || isPhone()) return;
      e.stopPropagation();
      h.setPointerCapture(e.pointerId);
      const mode = h.classList.contains('se') ? 'se' : h.classList.contains('e') ? 'e' : 's';
      rs = { mode, x: e.clientX, y: e.clientY, w: win.offsetWidth, h: win.offsetHeight, l: win.offsetLeft, t: win.offsetTop };
      focusWin(win);
    });
    h.addEventListener('pointermove', (e) => {
      if (!rs) return;
      const dx = e.clientX - rs.x, dy = e.clientY - rs.y;
      if (rs.mode !== 's') {
        const nw = Math.max(entry.minW, Math.min(desktop.clientWidth - rs.l - 4, rs.w + dx));
        win.style.width = nw + 'px';
      }
      if (rs.mode !== 'e') {
        const nh = Math.max(entry.minH, Math.min(desktop.clientHeight - rs.t - 4, rs.h + dy));
        win.style.height = nh + 'px';
      }
    });
    const end = () => { rs = null; };
    h.addEventListener('pointerup', end);
    h.addEventListener('pointercancel', end);
  });

  bar.addEventListener('dblclick', (e) => { if (!e.target.closest('button')) toggleMax(); });
  win.querySelector('.bmax').addEventListener('click', toggleMax);
  win.querySelector('.bmin').addEventListener('click', () => minimizeWin(appId));
  win.querySelector('.close').addEventListener('click', () => {
    win.classList.add('closing');
    if (o.onClose) o.onClose();
    delete wins[appId];
    if (dockBtn) { dockBtn.classList.remove('open'); dockBtn.classList.remove('active'); }
    setTimeout(() => win.remove(), 170);
  });
  entry.close = () => win.querySelector('.close').click();
  focusWin(win);
  return win;
}

applyToggles();
