/* miniOS 0.6 - Настройки */
function openSettings() {
  if (restore('settings')) return;
  const w = makeWindow('settings', 'i-gear', 'Настройки', 'app-settings',
    '<div class="set-wrap">' +
      '<section class="set-card"><h4>Оформление</h4>' +
        '<div class="set-themes" id="setThemes"></div>' +
        '<div class="set-sub">Обои</div><div class="set-walls" id="setWalls"></div>' +
      '</section>' +
      '<section class="set-card"><h4>Экран и звук</h4>' +
        '<div class="set-row"><span>Яркость</span><b id="setBVal"></b></div>' +
        '<input class="mo-range" id="setBright" type="range" min="40" max="130" step="1">' +
        '<div class="set-row"><span>Громкость</span><b id="setVVal"></b></div>' +
        '<input class="mo-range" id="setVol" type="range" min="0" max="100" step="1">' +
      '</section>' +
      '<section class="set-card"><h4>Блокировка</h4>' +
        '<label class="sw-row"><span class="sw-lab"><b>Код при входе</b><i id="pinDesc"></i></span>' +
        '<span class="sw-ctl"><input type="checkbox" id="pinOn"><i></i></span></label>' +
      '</section>' +
      '<section class="set-card"><h4>О системе</h4>' +
        '<div class="about"><div class="about-logo">mini<i>OS</i></div><div><b>версия 0.6</b><br><span>vlad@minios</span></div></div>' +
        '<div class="set-row"><span>Файлы и данные</span><b id="aboutStore"></b></div>' +
        '<button class="set-danger" id="setReset">Сбросить систему</button>' +
      '</section>' +
    '</div>',
    { w: 400, h: 470, minW: 300, minH: 300 });

  const themesEl = w.querySelector('#setThemes');
  function paintThemes() {
    themesEl.innerHTML = themes.map((t, i) =>
      '<button data-i="' + i + '" class="' + (i === themeIdx ? 'on' : '') + '">' +
        '<span class="sw" style="background:' + t.sw + '"></span>' +
        '<span class="txt">' + t.name + '</span>' +
        '<span class="check">' + svgIcon('i-check') + '</span>' +
      '</button>'
    ).join('');
    themesEl.querySelectorAll('button').forEach(b => {
      b.addEventListener('click', () => applyTheme(parseInt(b.dataset.i, 10)));
    });
  }
  paintThemes();
  document.addEventListener('themechange', function onTheme() { if (wins.settings) paintThemes(); else document.removeEventListener('themechange', onTheme); });

  const wallsEl = w.querySelector('#setWalls');
  function paintWalls() {
    wallsEl.innerHTML = wallpapers.map((p, i) =>
      '<button data-i="' + i + '" class="' + (i === wpIdx ? 'on' : '') + '" title="' + p.name + '" style="background:' + p.sw + '"></button>'
    ).join('');
    wallsEl.querySelectorAll('button').forEach(b => {
      b.addEventListener('click', () => applyWallpaper(parseInt(b.dataset.i, 10)));
    });
  }
  paintWalls();
  document.addEventListener('wallchange', function onWall() { if (wins.settings) paintWalls(); else document.removeEventListener('wallchange', onWall); });

  const sBright = w.querySelector('#setBright'), sVol = w.querySelector('#setVol');
  const bVal = w.querySelector('#setBVal'), vVal = w.querySelector('#setVVal');
  function paintFx() {
    sBright.value = bright; paintRange(sBright); bVal.textContent = bright + '%';
    sVol.value = vol; paintRange(sVol); vVal.textContent = vol + '%';
  }
  paintFx();
  sBright.addEventListener('input', () => setBright(sBright.value));
  sVol.addEventListener('input', () => setVol(sVol.value));
  sVol.addEventListener('change', () => beep(620, 0.06));
  document.addEventListener('fx', function onFx() { if (wins.settings) paintFx(); else document.removeEventListener('fx', onFx); });

  const pinOn = w.querySelector('#pinOn'), pinDesc = w.querySelector('#pinDesc');
  function paintPin() { pinOn.checked = !!lsGet('minios_pin', ''); pinDesc.textContent = pinOn.checked ? 'включён, 4 цифры' : 'выключен'; }
  paintPin();
  pinOn.addEventListener('change', () => {
    if (pinOn.checked) {
      const p = prompt('Придумай код из 4 цифр');
      if (!/^\d{4}$/.test(p || '')) { pinOn.checked = false; toast('нужен код из 4 цифр'); return; }
      lsSet('minios_pin', p);
      toast('код установлен');
    } else {
      lsSet('minios_pin', '');
      toast('код убран');
    }
    paintPin();
  });

  w.querySelector('#aboutStore').textContent = fsUsed();
  w.querySelector('#setReset').addEventListener('click', () => {
    if (!confirm('Сбросить miniOS? Файлы, заметки и настройки удалятся.')) return;
    Object.keys(localStorage).filter(k => k.startsWith('minios_')).forEach(k => { try { localStorage.removeItem(k); } catch (e) {} });
    location.reload();
  });
}
