const TREE = {
  root: {
    label: 'Домашняя',
    items: [
      { name: 'readme.txt', type: 'file', text: 'miniOS 0.3\n\nМаленькая система в браузере.\nПриложения: терминал, файлы, заметки, калькулятор, змейка, 2048, погода, темы.\nОкна тянутся за правый край, низ и угол. Кинь окно к верху или к боку, оно прилипнет.' },
      { name: 'todo.txt', type: 'file', text: 'Мои дела:\n- доделать Cosmic Signals\n- обновить NetZapret до 1.13.0\n- не забыть про сон' },
      { name: 'Заметки', type: 'folder', key: 'notes' },
      { name: 'Колледж', type: 'folder', key: 'college' },
      { name: 'Проекты', type: 'folder', key: 'projects' },
    ],
  },
  notes: {
    label: 'Заметки',
    items: [
      { name: 'идеи.txt', type: 'file', text: '1. мини-ос с окнами\n2. аркада про радио\n3. бот для расписания' },
      { name: 'пароли_шутка.txt', type: 'file', text: 'пароль от всего: 12345678\nшутка, не сохраняй так' },
    ],
  },
  college: {
    label: 'Колледж',
    items: [
      { name: 'расписание.txt', type: 'file', text: 'пн: пары с 9:00\nвт: пары с 9:00\nср: пары с 9:00\nчт: пары с 9:00\nпт: пары с 9:00\nсб: свобода' },
    ],
  },
  projects: {
    label: 'Проекты',
    items: [
      { name: 'Cosmic Signals', type: 'folder', key: 'cosmic' },
      { name: 'Сеть с нуля', type: 'folder', key: 'net' },
    ],
  },
  cosmic: {
    label: 'Cosmic Signals',
    items: [
      { name: 'идея.txt', type: 'file', text: 'Станция «Рубеж-12», зима 2014.\nОператор ловит сигнал, ведёт журнал, отвечает коллегам.\n7 финалов, 14 дней, один стол и два монитора.' },
    ],
  },
  net: {
    label: 'Сеть с нуля',
    items: [
      { name: 'план.txt', type: 'file', text: 'Гайд по Linux для первокурсников.\nТёмная тема, простые слова, реальные фото.' },
    ],
  },
};

function openFiles() {
  if (restore('files')) return;
  const w = makeWindow('files', 'i-files', 'Файлы', 'app-files',
    '<div class="flist"></div><div class="fview">выбери файл слева</div>',
    { w: 500, h: 320, minW: 320, minH: 220 });
  const list = w.querySelector('.flist');
  const view = w.querySelector('.fview');
  const stack = ['root'];

  function render() {
    const key = stack[stack.length - 1];
    const node = TREE[key];
    list.innerHTML = '';
    if (stack.length > 1) {
      const back = document.createElement('div');
      back.className = 'fitem';
      back.innerHTML = '<svg><use href="#i-back"/></svg>..';
      back.addEventListener('click', () => { stack.pop(); view.textContent = 'выбери файл слева'; render(); });
      list.appendChild(back);
    }
    node.items.forEach(it => {
      const row = document.createElement('div');
      row.className = 'fitem';
      row.innerHTML = '<svg><use href="#i-' + (it.type === 'folder' ? 'folder' : 'file') + '"/></svg>' + it.name;
      row.addEventListener('click', () => {
        if (it.type === 'folder') { stack.push(it.key); view.textContent = 'выбери файл слева'; render(); }
        else {
          list.querySelectorAll('.fitem').forEach(x => x.classList.remove('on'));
          row.classList.add('on');
          view.textContent = it.text;
        }
      });
      list.appendChild(row);
    });
  }
  render();
}

function openNotes() {
  if (restore('notes')) return;
  const w = makeWindow('notes', 'i-notes', 'Заметки', 'app-notes',
    '<textarea placeholder="Пиши сюда..."></textarea><div class="state"><span><svg><use href="#i-check"/></svg><i id="nstate">сохранено</i></span><i id="ncount">0 знаков</i></div>',
    { w: 360, h: 300, minW: 260, minH: 200 });
  const ta = w.querySelector('textarea');
  const st = w.querySelector('#nstate');
  const cnt = w.querySelector('#ncount');
  function upd() {
    st.textContent = 'сохраняю...';
    cnt.textContent = ta.value.length + ' знаков';
    clearTimeout(ta._t);
    ta._t = setTimeout(() => { try { localStorage.setItem('minios_notes', ta.value); } catch (e) {} st.textContent = 'сохранено'; }, 300);
  }
  try { ta.value = localStorage.getItem('minios_notes') || ''; } catch (e) {}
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
