/* miniOS 0.6 - терминал */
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
  print('miniOS shell 0.6', 'dim');
  print('help - список команд', 'dim');
  print('');
  let cwd = HOME;
  const hist = [];
  let hi = 0;

  const cmds = {
    help: () => 'help, ls, cd, pwd, cat, echo, mkdir, touch, rm, open, theme, notify, clear, whoami, date, uptime, neofetch, ps, sudo',
    pwd: () => cwd,
    ls: (a) => {
      const n = fsNode(fsResolve(cwd, a[0] || '.'));
      if (!n) return 'нет такой папки: ' + a[0];
      if (n.type === 'file') return n.name;
      const names = Object.keys(n.children).sort((x, y) => {
        const dx = n.children[x].type === 'dir' ? 0 : 1, dy = n.children[y].type === 'dir' ? 0 : 1;
        return dx - dy || x.localeCompare(y, 'ru');
      });
      if (!names.length) return '(пусто)';
      return names.map(k => n.children[k].type === 'dir' ? k + '/' : k).join('   ');
    },
    cd: (a) => {
      const target = a[0] || '~';
      const p = fsResolve(cwd, target);
      const n = fsNode(p);
      if (!n || n.type !== 'dir') return 'нет такой папки: ' + target;
      cwd = p;
      return null;
    },
    cat: (a) => {
      if (!a[0]) return 'укажи файл: cat readme.txt';
      const n = fsNode(fsResolve(cwd, a[0]));
      if (!n) return 'нет такого файла: ' + a[0];
      if (n.type === 'dir') return a[0] + ' - это папка';
      return n.text || '(пусто)';
    },
    echo: (a, raw) => {
      const m = raw.match(/^echo\s+([\s\S]*?)\s*>\s*(\S+)\s*$/i);
      if (m) {
        let text = m[1].trim();
        if ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'"))) text = text.slice(1, -1);
        const p = fsResolve(cwd, m[2]);
        const pr = fsParent(p);
        if (!pr || !pr.dir) return 'нет такой папки';
        if (pr.dir.children[pr.name] && pr.dir.children[pr.name].type === 'dir') return pr.name + ' - это папка';
        fsWrite('/' + fsParts(p).slice(0, -1).join('/'), pr.name, text);
        return 'записано в ' + m[2];
      }
      return a.join(' ');
    },
    mkdir: (a) => {
      if (!a[0]) return 'укажи имя: mkdir папка';
      const p = fsResolve(cwd, a[0]);
      const pr = fsParent(p);
      if (!pr || !pr.dir) return 'нет такой папки';
      if (pr.dir.children[pr.name]) return 'уже есть: ' + pr.name;
      fsMkdir('/' + fsParts(p).slice(0, -1).join('/'), pr.name);
      return null;
    },
    touch: (a) => {
      if (!a[0]) return 'укажи имя: touch файл.txt';
      const p = fsResolve(cwd, a[0]);
      const pr = fsParent(p);
      if (!pr || !pr.dir) return 'нет такой папки';
      if (!pr.dir.children[pr.name]) fsWrite('/' + fsParts(p).slice(0, -1).join('/'), pr.name, '');
      return null;
    },
    rm: (a) => {
      if (!a[0]) return 'укажи что удалить: rm файл.txt';
      const p = fsResolve(cwd, a[0]);
      if (p === '/') return 'корень нельзя';
      if (!fsDelete(p)) return 'нет такого: ' + a[0];
      return null;
    },
    open: (a) => {
      const map = {
        'терминал': 'term', 'term': 'term', 'файлы': 'files', 'files': 'files', 'заметки': 'notes', 'notes': 'notes',
        'калькулятор': 'calc', 'calc': 'calc', 'часы': 'clock', 'clock': 'clock', 'погода': 'weather', 'weather': 'weather',
        'змейка': 'snake', 'snake': 'snake', '2048': 'g2048', 'игра': 'g2048', 'game': 'g2048',
        'настройки': 'settings', 'settings': 'settings',
      };
      const id = map[(a[0] || '').toLowerCase()];
      if (!id) return 'что открыть? терминал, файлы, заметки, калькулятор, часы, погода, змейка, 2048, настройки';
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
    notify: (a) => {
      notify('Терминал', a.join(' ') || 'привет из терминала');
      return null;
    },
    whoami: () => 'vlad@minios',
    date: () => new Date().toString(),
    uptime: () => 'система работает ' + Math.floor(performance.now() / 1000) + ' сек',
    ps: () => 'PID  CMD\n1    init\n42   window-manager\n' + Object.keys(wins).map((k, i) => String(88 + i).padEnd(5) + k).join('\n'),
    clear: () => { out.innerHTML = ''; return null; },
    sudo: () => 'ты и тут главный',
  };
  cmds.neofetch = () => [
    '  ◆◆◆◆◆◆◆    vlad@minios',
    ' ◆   ◆◆◆  ◆   ------------',
    ' ◆◆◆◆◆ ◆◆◆◆   OS: miniOS 0.6',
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
      const res = fn(parts, raw);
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
  if (!isPhone()) setTimeout(() => input.focus(), 100);
}
