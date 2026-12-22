/* miniOS 0.6 - док, меню Пуск, центр управления (GNOME), уведомления, блокировка, загрузка */
(() => {
  const ccBtn = document.getElementById('ccBtn');
  const clockBtn = document.getElementById('clockBtn');
  const badge = document.getElementById('nBadge');

  /* док */
  const dock = document.getElementById('dock');
  dock.innerHTML =
    '<button class="startbtn" id="startBtn" title="Пуск (Win)">' + svgIcon('i-win') + '</button><i class="dsep"></i>' +
    DOCK_APPS.map(id => {
      const a = APPS.find(x => x.id === id);
      return '<button data-app="' + a.id + '" title="' + a.name + '">' + svgIcon(a.icon) + '<i class="dot"></i></button>';
    }).join('');
  dock.querySelector('#startBtn').addEventListener('click', (e) => { e.stopPropagation(); toggleStart(); });
  dock.querySelectorAll('button[data-app]').forEach(b => {
    b.addEventListener('click', () => {
      const id = b.dataset.app;
      const e = wins[id];
      if (!e) { openApp(id); return; }
      if (e.el.classList.contains('min')) restore(id);
      else if (e.el.classList.contains('focus')) minimizeWin(id);
      else focusWin(e.el);
    });
  });

  /* статус: сеть и батарея */
  window.addEventListener('online', () => toast('сеть появилась'));
  window.addEventListener('offline', () => toast('сети нет'));
  const batEl = document.getElementById('stBat');
  if (navigator.getBattery) {
    navigator.getBattery().then(b => {
      const paint = () => {
        const pct = Math.round(b.level * 100);
        batEl.innerHTML = svgIcon(b.charging ? 'i-bat-charge' : 'i-battery') + '<span>' + pct + '%</span>';
      };
      paint();
      b.addEventListener('levelchange', paint);
      b.addEventListener('chargingchange', paint);
    }).catch(() => { batEl.style.display = 'none'; });
  } else {
    batEl.style.display = 'none';
  }

  /* меню Пуск */
  const start = document.createElement('div');
  start.className = 'start';
  start.innerHTML =
    '<div class="st-search">' + svgIcon('i-search') + '<input id="stSearch" placeholder="Поиск приложений" autocomplete="off" spellcheck="false"></div>' +
    '<div class="st-scroll">' +
      '<div class="st-head">Закреплено</div><div class="st-grid" id="stGrid"></div>' +
      '<div class="st-head" id="stRecentHead">Недавние</div><div class="st-recent" id="stRecent"></div>' +
    '</div>' +
    '<div class="st-foot">' +
      '<button class="st-user"><span class="av">v</span><span class="st-uname">vlad</span></button>' +
      '<button class="st-pwbtn" id="stPower" title="Питание">' + svgIcon('i-power') + '</button>' +
    '</div>' +
    '<div class="pw" id="pwMenu">' +
      '<button data-p="lock">' + svgIcon('i-lock') + 'Заблокировать</button>' +
      '<button data-p="restart">' + svgIcon('i-restart') + 'Перезапустить</button>' +
      '<button data-p="off">' + svgIcon('i-power') + 'Выключить</button>' +
    '</div>';
  document.body.appendChild(start);
  const stGrid = start.querySelector('#stGrid');
  const stRecent = start.querySelector('#stRecent');
  const stSearch = start.querySelector('#stSearch');
  const pwMenu = start.querySelector('#pwMenu');

  function paintRecent() {
    const ids = recent.filter(id => APPS.some(a => a.id === id));
    const head = start.querySelector('#stRecentHead');
    head.style.display = ids.length ? '' : 'none';
    stRecent.style.display = ids.length ? '' : 'none';
    stRecent.innerHTML = ids.map(id => {
      const a = APPS.find(x => x.id === id);
      return '<button data-app="' + a.id + '">' + svgIcon(a.icon) + '<span>' + a.name + '</span></button>';
    }).join('');
    stRecent.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { openApp(b.dataset.app); closePanels(); }));
  }
  function paintStart() {
    stGrid.innerHTML = APPS.map(a =>
      '<button data-app="' + a.id + '">' + svgIcon(a.icon) + '<span>' + a.name + '</span></button>'
    ).join('');
    stGrid.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { openApp(b.dataset.app); closePanels(); }));
    paintRecent();
  }
  document.addEventListener('recent', () => { if (start.classList.contains('open')) paintRecent(); });
  stSearch.addEventListener('input', () => {
    const q = stSearch.value.trim().toLowerCase();
    stGrid.querySelectorAll('button').forEach(b => {
      b.style.display = !q || b.textContent.toLowerCase().includes(q) ? '' : 'none';
    });
    const head = start.querySelector('#stRecentHead');
    if (q) { head.style.display = 'none'; stRecent.style.display = 'none'; }
    else paintRecent();
    const any = Array.from(stGrid.querySelectorAll('button')).some(b => b.style.display !== 'none');
    if (!any) toast('ничего не нашлось');
  });
  start.querySelector('#stPower').addEventListener('click', (e) => { e.stopPropagation(); pwMenu.classList.toggle('open'); });
  pwMenu.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const p = b.dataset.p;
    closePanels();
    if (p === 'lock') openLock();
    else if (p === 'restart') doRestart();
    else if (p === 'off') doShutdown();
  });

  /* центр управления (в духе GNOME) */
  const cc = document.createElement('div');
  cc.className = 'cc';
  cc.innerHTML =
    '<div class="cc-grid">' +
      '<button class="cc-pill" data-t="wifi">' + svgIcon('i-wifi') + '<span>Wi-Fi</span></button>' +
      '<button class="cc-pill" data-t="bt">' + svgIcon('i-bt') + '<span>Bluetooth</span></button>' +
      '<button class="cc-pill" data-t="plane">' + svgIcon('i-plane') + '<span>Режим полёта</span></button>' +
      '<button class="cc-pill" data-t="dnd">' + svgIcon('i-bell-off') + '<span>Не беспокоить</span></button>' +
    '</div>' +
    '<div class="cc-mini">' +
      '<button class="cc-round" data-t="night" title="Ночной свет">' + svgIcon('i-moon') + '</button>' +
      '<button class="cc-round" data-t="dark" title="Тёмная тема">' + svgIcon('i-themes') + '</button>' +
    '</div>' +
    '<div class="cc-slider">' + svgIcon('i-sun') + '<input class="mo-range" id="ccBright" type="range" min="40" max="130" step="1"><b id="ccBVal">100%</b></div>' +
    '<div class="cc-slider">' + svgIcon('i-vol') + '<input class="mo-range" id="ccVol" type="range" min="0" max="100" step="1"><b id="ccVVal">70%</b></div>' +
    '<div class="cc-foot">' +
      '<button class="cc-setbtn" id="ccSettings">' + svgIcon('i-gear') + '<span>Настройки</span></button>' +
      '<button class="cc-lockbtn" id="ccLock" title="Заблокировать">' + svgIcon('i-lock') + '</button>' +
    '</div>';
  document.body.appendChild(cc);
  const ccBright = cc.querySelector('#ccBright'), ccVol = cc.querySelector('#ccVol');
  const ccBVal = cc.querySelector('#ccBVal'), ccVVal = cc.querySelector('#ccVVal');

  function paintCC() {
    cc.querySelectorAll('[data-t]').forEach(b => {
      const k = b.dataset.t;
      const on = k === 'dark' ? isDark() : !!toggles[k];
      b.classList.toggle('on', on);
    });
    const wifiPill = cc.querySelector('.cc-pill[data-t="wifi"]');
    const wuse = wifiPill.querySelector('use');
    if (wuse) wuse.setAttribute('href', toggles.wifi ? '#i-wifi' : '#i-wifi-off');
    ccBright.value = bright; paintRange(ccBright); ccBVal.textContent = bright + '%';
    ccVol.value = vol; paintRange(ccVol); ccVVal.textContent = vol + '%';
  }
  cc.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.t;
    if (k === 'dark') setDark(!isDark());
    else setToggle(k);
    paintCC();
  }));
  ccBright.addEventListener('input', () => setBright(ccBright.value));
  ccVol.addEventListener('input', () => setVol(ccVol.value));
  ccVol.addEventListener('change', () => beep(620, 0.06));
  cc.querySelector('#ccSettings').addEventListener('click', () => { closePanels(); openApp('settings'); });
  cc.querySelector('#ccLock').addEventListener('click', () => { closePanels(); openLock(); });
  document.addEventListener('toggles', () => { if (cc.classList.contains('open')) paintCC(); });
  document.addEventListener('themechange', () => { if (cc.classList.contains('open')) paintCC(); });
  document.addEventListener('fx', () => { if (cc.classList.contains('open')) paintCC(); });

  /* уведомления */
  const np = document.createElement('div');
  np.className = 'np';
  np.innerHTML =
    '<div class="np-clock"><div class="np-t" id="npTime">--:--</div><div class="np-d" id="npDate"></div></div>' +
    '<div class="np-head"><span>Уведомления</span><button id="npClear">очистить</button></div>' +
    '<div class="np-list" id="npList"></div>';
  document.body.appendChild(np);
  function esc(s) { return String(s).replace(/[&<>\"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function paintBadge() { badge.classList.toggle('on', notifs.length > 0); }
  function paintNP() {
    const d = new Date();
    np.querySelector('#npTime').textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    np.querySelector('#npDate').textContent = d.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
    const list = np.querySelector('#npList');
    if (!notifs.length) { list.innerHTML = '<div class="np-empty">уведомлений нет</div>'; return; }
    list.innerHTML = notifs.map(n => {
      const t = new Date(n.time);
      const hh = String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0');
      return '<div class="np-card" data-id="' + n.id + '">' + svgIcon(n.icon) + '<div class="np-body"><b>' + esc(n.title) + '</b>' +
        (n.text ? '<span>' + esc(n.text) + '</span>' : '') + '<i>' + hh + '</i></div></div>';
    }).join('');
    list.querySelectorAll('.np-card').forEach(c => c.addEventListener('click', () => {
      const id = Number(c.dataset.id);
      const i = notifs.findIndex(x => x.id === id);
      if (i >= 0) notifs.splice(i, 1);
      paintNP(); paintBadge();
    }));
  }
  np.querySelector('#npClear').addEventListener('click', () => { notifs.length = 0; paintNP(); paintBadge(); });
  document.addEventListener('notifs', () => { paintBadge(); if (np.classList.contains('open')) paintNP(); });

  /* открытие и закрытие панелей */
  function closePanels() {
    start.classList.remove('open');
    cc.classList.remove('open');
    np.classList.remove('open');
    pwMenu.classList.remove('open');
    ccBtn.classList.remove('on');
    clockBtn.classList.remove('on');
    document.getElementById('startBtn').classList.remove('on');
  }
  function toggleStart(force) {
    const open = force !== undefined ? force : !start.classList.contains('open');
    closePanels();
    if (!open) return;
    paintStart();
    stSearch.value = '';
    start.classList.add('open');
    document.getElementById('startBtn').classList.add('on');
    if (!isPhone()) setTimeout(() => stSearch.focus(), 80);
  }
  ccBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = !cc.classList.contains('open');
    closePanels();
    if (open) { paintCC(); cc.classList.add('open'); ccBtn.classList.add('on'); }
  });
  clockBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = !np.classList.contains('open');
    closePanels();
    if (open) { paintNP(); np.classList.add('open'); clockBtn.classList.add('on'); }
  });
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.start, #startBtn, .cc, #ccBtn, .np, #clockBtn')) return;
    closePanels();
  }, true);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePanels();
    if (!e.repeat && (e.key === 'Meta' || e.key === 'OS' || e.key === 'Win')) {
      e.preventDefault();
      toggleStart();
    }
  });

  /* блокировка */
  const lock = document.createElement('div');
  lock.id = 'lock';
  lock.innerHTML =
    '<div class="lcard"></div>' +
    '<div class="lmark">' + svgIcon('i-diamond') + '<span>mini<i>OS</i></span></div>' +
    '<div class="lt">00:00</div><div class="ld"></div>' +
    '<div class="lh">нажми, чтобы войти</div>' +
    '<div class="lpin">' +
      '<div class="lpin-dots"><i></i><i></i><i></i><i></i></div>' +
      '<div class="lpin-err">неверный код</div>' +
      '<div class="lpin-pad">' +
        [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => '<button data-n="' + n + '">' + n + '</button>').join('') +
        '<button data-n="del" title="Стереть">' + svgIcon('i-backspace') + '</button>' +
        '<button data-n="0">0</button>' +
        '<button data-n="ok" title="Войти">' + svgIcon('i-check') + '</button>' +
      '</div>' +
    '</div>';
  const lt = lock.querySelector('.lt'), ld = lock.querySelector('.ld');
  function lockTick() {
    const d = new Date();
    lt.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    ld.textContent = d.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
  }
  lockTick();
  let lockTimer = null;
  let pinBuf = '';
  function hasPin() { return !!lsGet('minios_pin', ''); }
  function pinPaint() {
    lock.classList.toggle('withpin', hasPin());
    lock.querySelector('.lh').textContent = hasPin() ? 'введи код' : 'нажми, чтобы войти';
    lock.querySelectorAll('.lpin-dots i').forEach((d, i) => d.classList.toggle('fill', i < pinBuf.length));
  }
  function tryPin() {
    if (pinBuf === lsGet('minios_pin', '')) { pinBuf = ''; pinPaint(); unlock(); return; }
    pinBuf = '';
    pinPaint();
    beep(220, 0.12, 1.4);
    lock.classList.add('shake');
    lock.querySelector('.lpin-err').classList.add('on');
    setTimeout(() => { lock.classList.remove('shake'); lock.querySelector('.lpin-err').classList.remove('on'); }, 450);
  }
  function pinPress(n) {
    if (n === 'del') { pinBuf = pinBuf.slice(0, -1); pinPaint(); return; }
    if (n === 'ok') { if (pinBuf.length === 4) tryPin(); return; }
    if (pinBuf.length >= 4) return;
    pinBuf += n;
    pinPaint();
    if (pinBuf.length === 4) setTimeout(tryPin, 120);
  }
  lock.querySelectorAll('.lpin-pad button').forEach(b => b.addEventListener('click', (e) => {
    e.stopPropagation();
    pinPress(b.dataset.n);
  }));
  function openLock() {
    pinBuf = '';
    pinPaint();
    lockTick();
    if (!lock.isConnected) document.body.appendChild(lock);
    clearInterval(lockTimer);
    lockTimer = setInterval(() => { if (lock.isConnected) lockTick(); }, 5000);
  }
  function unlock() {
    if (!lock.isConnected || lock.classList.contains('opening')) return;
    lock.classList.add('opening', 'closing');
    clearInterval(lockTimer);
    setTimeout(() => lock.remove(), 460);
  }
  lock.addEventListener('click', () => {
    if (lock.classList.contains('opening')) return;
    if (hasPin()) return;
    unlock();
  });
  document.addEventListener('keydown', (e) => {
    if (!lock.isConnected || lock.classList.contains('opening')) return;
    if (!hasPin()) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); unlock(); }
      return;
    }
    if (/^\d$/.test(e.key)) { e.preventDefault(); pinPress(e.key); }
    else if (e.key === 'Backspace') { e.preventDefault(); pinPress('del'); }
    else if (e.key === 'Enter') { e.preventDefault(); pinPress('ok'); }
  });

  /* загрузка и питание */
  function runBoot(after) {
    document.querySelectorAll('#boot').forEach(b => b.remove());
    const boot = document.createElement('div');
    boot.id = 'boot';
    boot.innerHTML = '<div class="logo">mini<i>OS</i></div><div class="bar"><i></i></div><div class="hint">загрузка системы</div>';
    document.body.appendChild(boot);
    setTimeout(() => {
      boot.classList.add('out');
      setTimeout(() => { boot.remove(); if (after) after(); }, 580);
    }, 900);
  }
  function closeAllWindows() {
    Object.keys(wins).forEach(k => { try { wins[k].close(); } catch (e) {} });
  }
  function doRestart() {
    closeAllWindows();
    runBoot(() => toast('miniOS 0.6'));
  }
  function doShutdown() {
    closeAllWindows();
    const off = document.createElement('div');
    off.id = 'off';
    off.innerHTML = '<div class="off-mark">' + svgIcon('i-power') + '</div><div class="off-t">питание выключено</div><div class="off-h">нажми, чтобы включить</div>';
    document.body.appendChild(off);
    off.addEventListener('click', () => {
      if (off.classList.contains('out')) return;
      off.classList.add('out');
      setTimeout(() => {
        off.remove();
        runBoot(() => { if (hasPin()) openLock(); });
      }, 320);
    });
  }

  window.openLock = openLock;
  window.runBoot = runBoot;

  runBoot(() => {
    if (hasPin()) openLock();
  });
})();
