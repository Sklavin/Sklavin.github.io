function openTerm() {
  if (restore('term')) { const i = wins.term.el.querySelector('input'); if (i) i.focus(); return; }
  const w = makeWindow('term', 'i-term', 'Терминал', 'app-term',
    '<div class="out"></div><div class="inrow"><span>~$</span><input autocomplete="off" spellcheck="false"></div>',
    { w: 560, h: 350, minW: 300, minH: 200 });
  const out = w.querySelector('.out');
  const input = w.querySelector('input');
  const print = (t, cls) => {
    const d = document.createElement('div');
    if (cls) d.className = cls;
    d.textContent = t;
    out.appendChild(d);
    out.scrollTop = out.scrollHeight;
  };
  print('miniOS shell 0.3', 'dim');
  print('help - список команд', 'dim');
  print('');
  const fs = {
    'readme.txt': 'miniOS - маленькая система в браузере.\nокна таскаются, тянутся за края, разворачиваются двойным кликом по шапке.',
    'todo.txt': '- доделать Cosmic Signals\n- обновить NetZapret до 1.13.0\n- лечь спать до полуночи',
  };
  const hist = [];
  let hi = 0;
  const cmds = {
    help: () => 'help, ls, cat <файл>, echo <текст>, whoami, date, uptime, neofetch, ps, open <терминал|файлы|заметки|калькулятор|змейка|2048|погода|темы>, theme <0-3>, clear, sudo',
    ls: () => Object.keys(fs).join('   '),
    cat: (a) => {
      if (!a[0]) return 'укажи файл: cat readme.txt';
      return fs[a[0]] ? fs[a[0]] : 'нет такого файла: ' + a[0];
    },
    echo: (a) => a.join(' '),
    whoami: () => 'vlad@minios',
    date: () => new Date().toString(),
    uptime: () => 'система работает ' + Math.floor(performance.now() / 1000) + ' сек',
    ps: () => 'PID  CMD\n1    init\n42   window-manager\n77   terminal\n108  dock',
    open: (a) => {
      const map = { 'терминал': 'term', 'файлы': 'files', 'заметки': 'notes', 'калькулятор': 'calc', 'змейка': 'snake', '2048': 'g2048', 'игра': 'g2048', 'погода': 'weather', 'темы': 'themes', 'game': 'snake', 'calc': 'calc' };
      const id = map[(a[0] || '').toLowerCase()];
      if (!id) return 'что открыть? терминал, файлы, заметки, калькулятор, змейка, 2048, погода, темы';
      if (id === 'term') return 'терминал уже открыт';
      openApp(id);
      return 'открываю: ' + a[0];
    },
    theme: (a) => {
      const i = parseInt(a[0], 10);
      if (isNaN(i) || !themes[i]) return 'выбери тему: ' + themes.map((t, k) => k + ' - ' + t.name).join(', ');
      applyTheme(i);
      return 'тема: ' + themes[i].name;
    },
    clear: () => { out.innerHTML = ''; return null; },
    sudo: () => 'ты и так тут главный',
  };
  cmds.neofetch = () => [
    '  ◆◆◆◆◆◆◆    vlad@minios',
    ' ◆   ◆◆◆  ◆   ------------',
    ' ◆◆◆◆◆ ◆◆◆◆   OS: miniOS 0.3',
    '  ◆◆◆◆◆◆◆◆    Shell: js',
    '              WM: window-manager',
    '              CPU: Ryzen 7 5800X',
    '              GPU: RX 6900 XT',
    '              Uptime: ' + Math.floor(performance.now() / 1000) + 's',
  ].join('\n');

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const raw = input.value.trim();
      input.value = '';
      print('~$ ' + raw, 'cmd');
      if (!raw) return;
      hist.push(raw); hi = hist.length;
      const parts = raw.split(/\s+/);
      const cmd = parts.shift().toLowerCase();
      const fn = cmds[cmd];
      if (!fn) { print('команда не найдена: ' + cmd + ' (попробуй help)', 'dim'); return; }
      const res = fn(parts);
      if (res !== null && res !== undefined) print(res);
      print('');
    } else if (e.key === 'ArrowUp') {
      if (hi > 0) { hi--; input.value = hist[hi]; }
      e.preventDefault();
    } else if (e.key === 'ArrowDown') {
      if (hi < hist.length - 1) { hi++; input.value = hist[hi]; } else { hi = hist.length; input.value = ''; }
      e.preventDefault();
    }
  });
  w.addEventListener('pointerdown', () => { setTimeout(() => input.focus(), 0); });
  setTimeout(() => input.focus(), 100);
}
