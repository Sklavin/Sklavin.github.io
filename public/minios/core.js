const desktop = document.getElementById('desktop');
const clock = document.getElementById('clock');
const dateEl = document.getElementById('date');
const wins = {};
let z = 10, opened = 0;

function tick() {
  const d = new Date();
  clock.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  dateEl.textContent = d.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'long' });
}
tick(); setInterval(tick, 15000);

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
let themeIdx = 0;
try { themeIdx = parseInt(localStorage.getItem('minios_theme') || '0', 10) || 0; } catch (e) {}
if (!themes[themeIdx]) themeIdx = 0;

function applyTheme(i) {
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
  try { localStorage.setItem('minios_theme', String(i)); } catch (e) {}
}
applyTheme(themeIdx);

function toast(text) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = text;
  requestAnimationFrame(() => t.classList.add('on'));
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('on'), 1800);
}

function focusWin(w) {
  document.querySelectorAll('.win').forEach(x => x.classList.remove('focus'));
  w.classList.add('focus');
  w.style.zIndex = ++z;
}

function makeWindow(appId, iconId, title, cls, html, opts) {
  const o = opts || {};
  const win = document.createElement('div');
  win.className = 'win ' + cls;
  const minW = o.minW || 260, minH = o.minH || 180;
  const w0 = Math.min(o.w || 360, window.innerWidth - 16);
  const h0 = Math.min(o.h || 280, window.innerHeight - 120);
  win.style.width = w0 + 'px';
  win.style.height = h0 + 'px';
  const vw = window.innerWidth, vh = window.innerHeight;
  win.style.left = Math.max(8, Math.min(vw - w0 - 8, (vw - w0) / 2 + (opened % 5) * 32 - 64)) + 'px';
  win.style.top = Math.max(8, Math.min(vh - h0 - 60, 52 + (opened % 5) * 26)) + 'px';
  opened++;
  win.innerHTML =
    `<div class="bar"><div class="name"><svg><use href="#${iconId}"/></svg>${title}</div>` +
    '<div class="btns"><button class="bmin" title="Свернуть"><svg><use href="#i-min"/></svg></button>' +
    '<button class="bmax" title="Развернуть"><svg><use href="#i-max"/></svg></button>' +
    '<button class="close" title="Закрыть"><svg><use href="#i-close"/></svg></button></div></div>' +
    '<div class="body">' + html + '</div>' +
    '<i class="handle e"></i><i class="handle s"></i><i class="handle se"></i>';
  desktop.appendChild(win);
  focusWin(win);
  win.addEventListener('pointerdown', () => focusWin(win), true);

  const entry = { el: win, minW, minH, maxed: false, prev: null, close: null };
  wins[appId] = entry;
  const dockBtn = document.querySelector('.dock button[data-app="' + appId + '"]');
  if (dockBtn) dockBtn.classList.add('open');

  const bar = win.querySelector('.bar');
  let drag = null;
  bar.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    bar.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, left: win.offsetLeft, top: win.offsetTop, cx: undefined, cy: undefined };
  });
  bar.addEventListener('pointermove', (e) => {
    if (!drag || entry.maxed) return;
    const nx = Math.min(window.innerWidth - 64, Math.max(-win.offsetWidth + 64, drag.left + e.clientX - drag.x));
    const ny = Math.min(window.innerHeight - 70, Math.max(0, drag.top + e.clientY - drag.y));
    win.style.left = nx + 'px'; win.style.top = ny + 'px';
    drag.cx = e.clientX; drag.cy = e.clientY;
  });
  const endDrag = () => {
    if (drag && drag.cx !== undefined && !entry.maxed) {
      const halfW = Math.floor(window.innerWidth / 2) + 'px';
      const fullH = 'calc(100vh - 36px - 70px)';
      const save = () => { entry.prev = { left: win.style.left, top: win.style.top, w: win.style.width, h: win.style.height }; };
      const snap = (left, top, width) => {
        save(); entry.maxed = true; win.classList.add('max');
        win.style.left = left; win.style.top = top; win.style.width = width; win.style.height = fullH;
        win.querySelector('.bmax').innerHTML = '<svg><use href="#i-restore"/></svg>';
        win.querySelector('.bmax').title = 'Свернуть в окно';
      };
      if (drag.cy <= 4) snap('0px', '0px', '100vw');
      else if (drag.cx <= 4) snap('0px', '0px', halfW);
      else if (drag.cx >= window.innerWidth - 4) snap('50%', '0px', halfW);
    }
    drag = null;
  };
  bar.addEventListener('pointerup', endDrag);
  bar.addEventListener('pointercancel', endDrag);

  let rs = null;
  win.querySelectorAll('.handle').forEach(h => {
    h.addEventListener('pointerdown', (e) => {
      if (entry.maxed) return;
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
        const nw = Math.max(entry.minW, Math.min(window.innerWidth - rs.l - 4, rs.w + dx));
        win.style.width = nw + 'px';
      }
      if (rs.mode !== 'e') {
        const nh = Math.max(entry.minH, Math.min(window.innerHeight - rs.t - 4, rs.h + dy));
        win.style.height = nh + 'px';
      }
    });
    const end = () => { rs = null; };
    h.addEventListener('pointerup', end);
    h.addEventListener('pointercancel', end);
  });

  function toggleMax() {
    if (entry.maxed) {
      entry.maxed = false;
      win.classList.remove('max');
      win.style.left = entry.prev.left; win.style.top = entry.prev.top;
      win.style.width = entry.prev.w; win.style.height = entry.prev.h;
      win.querySelector('.bmax').innerHTML = '<svg><use href="#i-max"/></svg>';
      win.querySelector('.bmax').title = 'Развернуть';
    } else {
      entry.prev = { left: win.style.left, top: win.style.top, w: win.style.width, h: win.style.height };
      entry.maxed = true;
      win.classList.add('max');
      win.style.left = '0px'; win.style.top = '0px';
      win.style.width = '100vw'; win.style.height = 'calc(100vh - 36px - 70px)';
      win.querySelector('.bmax').innerHTML = '<svg><use href="#i-restore"/></svg>';
      win.querySelector('.bmax').title = 'Свернуть в окно';
    }
    focusWin(win);
  }

  bar.addEventListener('dblclick', (e) => { if (!e.target.closest('button')) toggleMax(); });
  win.querySelector('.bmax').addEventListener('click', toggleMax);
  win.querySelector('.bmin').addEventListener('click', () => { win.style.display = 'none'; });
  win.querySelector('.close').addEventListener('click', () => {
    win.classList.add('closing');
    if (o.onClose) o.onClose();
    delete wins[appId];
    if (dockBtn) dockBtn.classList.remove('open');
    setTimeout(() => win.remove(), 170);
  });
  entry.close = () => win.querySelector('.close').click();
  return win;
}

function restore(appId) {
  const e = wins[appId];
  if (e) { e.el.style.display = 'flex'; focusWin(e.el); }
  return !!e;
}
