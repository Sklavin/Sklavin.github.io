/* miniOS 0.6 - Файлы, Заметки, Калькулятор */

function openFiles() {
  if (restore('files')) return;
  const w = makeWindow('files', 'i-files', 'Файлы', 'app-files',
    '<div class="fbar"><span class="fpath" id="fpath">/home/vlad</span><div class="factions">' +
      '<button id="fNewFile" title="Новый файл">' + svgIcon('i-fileplus') + '</button>' +
      '<button id="fNewDir" title="Новая папка">' + svgIcon('i-dirplus') + '</button>' +
      '<button id="fRen" title="Переименовать">' + svgIcon('i-pencil') + '</button>' +
      '<button id="fDel" title="Удалить">' + svgIcon('i-trash') + '</button>' +
    '</div></div>' +
    '<div class="fmain"><div class="flist"></div>' +
    '<div class="fview"><textarea id="ftext" spellcheck="false"></textarea><div class="fempty" id="fempty">выбери файл</div></div></div>',
    { w: 540, h: 360, minW: 300, minH: 240 });
  const list = w.querySelector('.flist');
  const view = w.querySelector('#ftext');
  const empty = w.querySelector('#fempty');
  const pathEl = w.querySelector('#fpath');
  let cwd = HOME, sel = null;

  function clearView() {
    sel = null;
    view.value = '';
    empty.classList.remove('off');
    empty.textContent = 'выбери файл';
  }
  function showFile(name) {
    const node = fsNode(fsResolve(cwd, name));
    if (!node || node.type !== 'file') return;
    sel = name;
    view.value = node.text || '';
    empty.classList.add('off');
  }
  function render() {
    const node = fsNode(cwd);
    if (!node || node.type !== 'dir') { cwd = HOME; return render(); }
    pathEl.textContent = cwd === HOME ? 'Домашняя' : cwd;
    list.innerHTML = '';
    if (cwd !== '/') {
      const back = document.createElement('div');
      back.className = 'fitem';
      back.innerHTML = svgIcon('i-back') + '<span>..</span>';
      back.addEventListener('click', () => { cwd = fsResolve(cwd, '..'); clearView(); render(); });
      list.appendChild(back);
    }
    const names = Object.keys(node.children).sort((a, b) => {
      const A = node.children[a], B = node.children[b];
      const da = A.type === 'dir' ? 0 : 1, db = B.type === 'dir' ? 0 : 1;
      return da - db || a.localeCompare(b, 'ru');
    });
    if (!names.length) {
      const e = document.createElement('div');
      e.className = 'fitem';
      e.style.color = 'var(--ink-faint)';
      e.style.cursor = 'default';
      e.textContent = 'пусто';
      list.appendChild(e);
    }
    names.forEach(name => {
      const it = node.children[name];
      const row = document.createElement('div');
      row.className = 'fitem' + (name === sel ? ' on' : '');
      row.innerHTML = svgIcon(it.type === 'dir' ? 'i-folder' : 'i-file') + '<span>' + name + '</span>';
      row.addEventListener('click', () => {
        if (it.type === 'dir') { cwd = fsResolve(cwd, name); clearView(); render(); return; }
        list.querySelectorAll('.fitem').forEach(x => x.classList.remove('on'));
        row.classList.add('on');
        showFile(name);
      });
      list.appendChild(row);
    });
  }

  let saveT = null;
  view.addEventListener('input', () => {
    if (!sel) return;
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      const node = fsNode(fsResolve(cwd, sel));
      if (node && node.type === 'file') { node.text = view.value; fsSave(); }
    }, 300);
  });

  w.querySelector('#fNewFile').addEventListener('click', () => {
    const name = (prompt('Имя файла', 'новый.txt') || '').trim();
    if (!name) return;
    if (name.includes('/')) { toast('в имени не должно быть /'); return; }
    if (fsNode(fsResolve(cwd, name))) { toast('уже есть: ' + name); return; }
    fsWrite(cwd, name, '');
    render();
    const row = Array.from(list.querySelectorAll('.fitem')).find(r => r.textContent.trim() === name);
    if (row) row.click();
  });
  w.querySelector('#fNewDir').addEventListener('click', () => {
    const name = (prompt('Имя папки', 'новая') || '').trim();
    if (!name) return;
    if (name.includes('/')) { toast('в имени не должно быть /'); return; }
    if (fsNode(fsResolve(cwd, name))) { toast('уже есть: ' + name); return; }
    fsMkdir(cwd, name);
    render();
  });
  w.querySelector('#fRen').addEventListener('click', () => {
    if (!sel) { toast('выбери файл или папку'); return; }
    const old = sel;
    const name = (prompt('Новое имя', old) || '').trim();
    if (!name || name === old) return;
    if (name.includes('/')) { toast('в имени не должно быть /'); return; }
    if (fsRename(fsResolve(cwd, old), name)) {
      const node = fsNode(fsResolve(cwd, name));
      if (node && node.type === 'file') sel = name; else clearView();
      render();
    } else toast('не получилось: уже есть ' + name);
  });
  w.querySelector('#fDel').addEventListener('click', () => {
    if (!sel) { toast('выбери файл или папку'); return; }
    const name = sel;
    if (!confirm('Удалить "' + name + '"?')) return;
    fsDelete(fsResolve(cwd, name));
    clearView();
    render();
  });

  render();
}

function openNotes() {
  if (restore('notes')) return;
  const w = makeWindow('notes', 'i-notes', 'Заметки', 'app-notes',
    '<textarea placeholder="Пиши сюда..."></textarea><div class="state"><span>' + svgIcon('i-check') + '<i id="nstate">сохранено</i></span><i id="ncount">0 знаков</i></div>',
    { w: 360, h: 300, minW: 260, minH: 200 });
  const ta = w.querySelector('textarea');
  const st = w.querySelector('#nstate');
  const cnt = w.querySelector('#ncount');
  function upd() {
    st.textContent = 'сохраняю...';
    cnt.textContent = ta.value.length + ' знаков';
    clearTimeout(ta._t);
    ta._t = setTimeout(() => { lsSet('minios_notes', ta.value); st.textContent = 'сохранено'; }, 300);
  }
  ta.value = lsGet('minios_notes', '');
  cnt.textContent = ta.value.length + ' знаков';
  ta.addEventListener('input', upd);
}

function openCalc() {
  if (restore('calc')) return;
  const keys = ['C', '(', ')', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', '.', '⌫', '='];
  const html = '<div class="calc-screen"><div class="expr"> </div><div class="res">0</div></div><div class="calc-keys">' +
    keys.map(k => {
      const isOp = '÷×−+()'.includes(k);
      const cls = k === '=' ? 'eq' : isOp ? 'op' : '';
      return '<button class="' + cls + '" data-k="' + k + '">' + k + '</button>';
    }).join('') + '</div>';
  const w = makeWindow('calc', 'i-calc', 'Калькулятор', 'app-calc', html, { w: 300, h: 390, minW: 230, minH: 300 });
  const exprEl = w.querySelector('.expr');
  const resEl = w.querySelector('.res');
  let expr = '';
  function calcEval(s) {
    const clean = s.replace(/÷/g, '/').replace(/×/g, '*').replace(/−/g, '-').replace(/,/g, '.');
    if (!/^[0-9+\-*/().%\s]+$/.test(clean)) return null;
    const r = Function('"use strict";return (' + clean + ')')();
    if (typeof r !== 'number' || !isFinite(r)) return null;
    return r;
  }
  function preview(s) {
    try {
      const r = calcEval(s);
      if (r === null) return '...';
      return String(Math.round(r * 1e10) / 1e10);
    } catch (e) { return '...'; }
  }
  function show() {
    exprEl.textContent = expr || ' ';
    resEl.textContent = expr ? preview(expr) : '0';
  }
  function press(k) {
    if (k === 'C') { expr = ''; show(); return; }
    if (k === '⌫') { expr = expr.slice(0, -1); show(); return; }
    if (k === '=') {
      try {
        const r = calcEval(expr);
        if (r === null) { resEl.textContent = 'ошибка'; return; }
        const out = String(Math.round(r * 1e10) / 1e10);
        exprEl.textContent = expr + ' =';
        resEl.textContent = out;
        expr = out;
        return;
      } catch (e) { resEl.textContent = 'ошибка'; return; }
    }
    const last = expr.slice(-1);
    if ('+−×÷'.includes(k) && '+−×÷'.includes(last)) expr = expr.slice(0, -1);
    expr += k;
    show();
  }
  w.querySelectorAll('.calc-keys button').forEach(b => b.addEventListener('click', () => press(b.dataset.k)));
}
