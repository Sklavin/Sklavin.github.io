(() => {
  const top = document.querySelector('.topbar');
  const clockbox = top.querySelector('.clockbox');

  const qsBtn = document.createElement('button');
  qsBtn.className = 'topbtn';
  qsBtn.title = 'Центр управления';
  qsBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>';
  clockbox.insertBefore(qsBtn, clockbox.firstChild);

  const panel = document.createElement('div');
  panel.className = 'qs';
  panel.innerHTML =
    '<div class="qs-row"><div class="qs-lab"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2"/></svg>Яркость</span><b id="qsBVal">100%</b></div>' +
    '<input class="mo-range" id="qsBright" type="range" min="40" max="130" step="1" value="100"></div>' +
    '<div class="qs-row"><div class="qs-lab"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h3l5 4V6l-5 4z"/><path d="M16 9.5a4 4 0 0 1 0 5"/><path d="M18.5 7a7.5 7.5 0 0 1 0 10"/></svg>Громкость</span><b id="qsVVal">70%</b></div>' +
    '<input class="mo-range" id="qsVol" type="range" min="0" max="100" step="1" value="70"></div>' +
    '<div class="qs-foot"><span>miniOS 0.5</span><div class="acts">' +
    '<button id="qsTheme" title="Сменить тему"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16z" style="fill:currentColor;stroke:none"/></svg></button>' +
    '<button id="qsLock" title="Заблокировать"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></button>' +
    '</div></div>';
  document.body.appendChild(panel);

  const bright = panel.querySelector('#qsBright');
  const vol = panel.querySelector('#qsVol');
  const bVal = panel.querySelector('#qsBVal');
  const vVal = panel.querySelector('#qsVVal');
  let b = 100, v = 70;
  try {
    b = parseInt(localStorage.getItem('minios_bright') || '100', 10) || 100;
    v = parseInt(localStorage.getItem('minios_vol') || '70', 10);
    if (isNaN(v)) v = 70;
  } catch (e) {}
  b = Math.min(130, Math.max(40, b));
  v = Math.min(100, Math.max(0, v));

  function paint(el) {
    const p = ((el.value - el.min) / (el.max - el.min)) * 100;
    el.style.setProperty('--p', p + '%');
  }
  function applyBright() {
    document.body.style.filter = b === 100 ? '' : 'brightness(' + (b / 100) + ')';
    bVal.textContent = b + '%';
    bright.value = b;
    paint(bright);
    try { localStorage.setItem('minios_bright', String(b)); } catch (e) {}
  }
  function applyVol() {
    vVal.textContent = v + '%';
    vol.value = v;
    paint(vol);
    try { localStorage.setItem('minios_vol', String(v)); } catch (e) {}
  }
  let ac = null;
  function beep() {
    if (!v) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = 620;
      g.gain.value = (v / 100) * 0.035;
      o.connect(g); g.connect(ac.destination);
      o.start(); o.stop(ac.currentTime + 0.06);
    } catch (e) {}
  }
  applyBright();
  applyVol();
  bright.addEventListener('input', () => { b = parseInt(bright.value, 10); applyBright(); });
  vol.addEventListener('input', () => { v = parseInt(vol.value, 10); applyVol(); });
  vol.addEventListener('change', beep);

  function togglePanel(force) {
    const open = force !== undefined ? force : !panel.classList.contains('open');
    panel.classList.toggle('open', open);
    qsBtn.classList.toggle('on', open);
  }
  qsBtn.addEventListener('click', (e) => { e.stopPropagation(); togglePanel(); });
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.qs') && !e.target.closest('.topbtn')) togglePanel(false);
  }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') togglePanel(false); });

  panel.querySelector('#qsTheme').addEventListener('click', () => {
    applyTheme((themeIdx + 1) % themes.length);
    toast('тема: ' + themes[themeIdx].name);
  });

  const lock = document.createElement('div');
  lock.id = 'lock';
  lock.innerHTML =
    '<div class="lcard"></div>' +
    '<div class="lmark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.8l8.2 9.2-8.2 9.2L3.8 12z"/></svg><span>mini<i>OS</i></span></div>' +
    '<div class="lt">00:00</div><div class="ld"></div><div class="lh">нажми, чтобы войти</div>';
  const lt = lock.querySelector('.lt'), ld = lock.querySelector('.ld');
  function lockTick() {
    const d = new Date();
    lt.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    ld.textContent = d.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
  }
  lockTick();
  let lockTimer = null;
  function openLock() {
    lockTick();
    document.body.appendChild(lock);
    clearInterval(lockTimer);
    lockTimer = setInterval(() => { if (lock.isConnected) lockTick(); }, 5000);
  }
  function unlock() {
    if (!lock.isConnected || lock.classList.contains('opening')) return;
    lock.classList.add('opening', 'closing');
    clearInterval(lockTimer);
    setTimeout(() => lock.remove(), 460);
  }
  lock.addEventListener('click', unlock);
  document.addEventListener('keydown', (e) => {
    if (lock.isConnected && !lock.classList.contains('opening') && (e.key === 'Enter' || e.key === ' ')) unlock();
  });
  panel.querySelector('#qsLock').addEventListener('click', () => {
    togglePanel(false);
    openLock();
  });

  const boot = document.createElement('div');
  boot.id = 'boot';
  boot.innerHTML = '<div class="logo">mini<i>OS</i></div><div class="bar"><i></i></div><div class="hint">загрузка системы</div>';
  document.body.appendChild(boot);
  setTimeout(() => {
    boot.classList.add('out');
    setTimeout(() => boot.remove(), 580);
  }, 900);
})();
