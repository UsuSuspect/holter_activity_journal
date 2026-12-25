/* ============================================================
   Дневник активности для холтера — app.js
   Все данные хранятся в localStorage.
   ============================================================ */

// ── Константы ────────────────────────────────────────────────
const STORAGE_KEY = 'holter_diary_v1';
const DEFAULT_ACTIVITIES = [
  'иду', 'поднимаюсь по лестнице', 'еду', 'сижу',
  'лежу', 'ем', 'сплю', 'домашние дела'
];

// ── Состояние ────────────────────────────────────────────────
let state = loadState();

function defaultState() {
  return {
    date: todayStr(),
    activities: [],       // { id, name, start, end }
    symptoms: [],         // { id, text, time }
    drugs: [],            // { id, text, time }
    activityRef: [...DEFAULT_ACTIVITIES]
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      // гарантируем наличие всех полей
      return Object.assign(defaultState(), s);
    }
  } catch (_) {}
  return defaultState();
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// ── Утилиты времени ──────────────────────────────────────────
function nowTime() {
  const d = new Date();
  return String(d.getHours()).padStart(2,'0') + ':' +
         String(d.getMinutes()).padStart(2,'0');
}

function todayStr() {
  const d = new Date();
  return d.getFullYear() + '-' +
         String(d.getMonth()+1).padStart(2,'0') + '-' +
         String(d.getDate()).padStart(2,'0');
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2,6);
}

// ── DOM-ссылки ───────────────────────────────────────────────
const $date     = document.getElementById('diary-date');
const $actSel   = document.getElementById('act-select');
const $actStart = document.getElementById('act-start');
const $actTbody = document.getElementById('act-tbody');
const $actEmpty = document.getElementById('act-empty');

const $symText  = document.getElementById('sym-text');
const $symTime  = document.getElementById('sym-time');
const $symTbody = document.getElementById('sym-tbody');
const $symEmpty = document.getElementById('sym-empty');

const $drugText = document.getElementById('drug-text');
const $drugTime = document.getElementById('drug-time');
const $drugTbody= document.getElementById('drug-tbody');
const $drugEmpty= document.getElementById('drug-empty');

const $refList  = document.getElementById('ref-list');
const $newActIn = document.getElementById('new-act-input');

// ── Рендер справочника ───────────────────────────────────────
function renderActivityRef() {
  // select
  const cur = $actSel.value;
  $actSel.innerHTML = '';
  state.activityRef.forEach(name => {
    const o = document.createElement('option');
    o.value = name; o.textContent = name;
    $actSel.appendChild(o);
  });
  if (cur && state.activityRef.includes(cur)) $actSel.value = cur;

  // список с удалением
  $refList.innerHTML = '';
  state.activityRef.forEach((name, i) => {
    const span = document.createElement('span');
    span.className = 'ref-item';
    span.textContent = name;

    const btn = document.createElement('button');
    btn.className = 'btn-icon';
    btn.title = 'Удалить из справочника';
    btn.textContent = '×';
    btn.addEventListener('click', () => removeActivityRef(i));

    span.appendChild(btn);
    $refList.appendChild(span);
  });
}

function addActivityRef(name) {
  name = name.trim();
  if (!name) return;
  if (state.activityRef.some(a => a.toLowerCase() === name.toLowerCase())) {
    alert('Такая активность уже есть в справочнике.');
    return;
  }
  state.activityRef.push(name);
  saveState();
  renderActivityRef();
}

function removeActivityRef(index) {
  const name = state.activityRef[index];
  if (state.activities.some(a => a.name === name)) {
    alert('Эта активность используется в журнале — сначала удалите записи.');
    return;
  }
  if (!confirm(`Удалить «${name}» из справочника?`)) return;
  state.activityRef.splice(index, 1);
  saveState();
  renderActivityRef();
}

// ── Журнал активностей ───────────────────────────────────────
function addActivity() {
  const name  = $actSel.value;
  let   start = $actStart.value || nowTime();
  if (!name) { alert('Выберите активность.'); return; }

  // если начало позже конца предыдущей — предупреждение
  const last = state.activities[state.activities.length - 1];
  if (last && !last.end && start < last.start) {
    if (!confirm('Время начала раньше начала предыдущей активности. Продолжить?')) return;
  }

  const entry = { id: uid(), name, start, end: null };
  state.activities.push(entry);

  // автозакрытие предыдущей
  if (last && !last.end) {
    last.end = start;
  }

  saveState();
  renderActivities();
  $actStart.value = nowTime();
}

function closeActivity(id) {
  const act = state.activities.find(a => a.id === id);
  if (!act) return;
  const t = prompt('Время завершения:', nowTime());
  if (t === null) return;
  if (!/^\d{2}:\d{2}$/.test(t)) { alert('Формат: ЧЧ:ММ'); return; }
  act.end = t;
  saveState();
  renderActivities();
}

function deleteActivity(id) {
  if (!confirm('Удалить запись?')) return;
  state.activities = state.activities.filter(a => a.id !== id);
  saveState();
  renderActivities();
}

function editActivityTime(id, field) {
  const act = state.activities.find(a => a.id === id);
  if (!act) return;
  const label = field === 'start' ? 'Начало' : 'Окончание';
  const t = prompt(`${label}:`, act[field] || '');
  if (t === null) return;
  if (!/^\d{2}:\d{2}$/.test(t)) { alert('Формат: ЧЧ:ММ'); return; }
  act[field] = t;
  saveState();
  renderActivities();
}

function renderActivities() {
  $actTbody.innerHTML = '';
  $actEmpty.style.display = state.activities.length ? 'none' : 'block';

  state.activities.forEach((a, i) => {
    const tr = document.createElement('tr');

    // #
    const tdNum = document.createElement('td');
    tdNum.textContent = i + 1;
    tr.appendChild(tdNum);

    // Активность
    const tdName = document.createElement('td');
    tdName.textContent = a.name;
    tr.appendChild(tdName);

    // Начало (кликабельно)
    const tdStart = document.createElement('td');
    tdStart.innerHTML = `<span class="time-edit" data-id="${a.id}" data-field="start">${a.start}</span>`;
    tr.appendChild(tdStart);

    // Окончание (кликабельно или пусто)
    const tdEnd = document.createElement('td');
    if (a.end) {
      tdEnd.innerHTML = `<span class="time-edit" data-id="${a.id}" data-field="end">${a.end}</span>`;
    } else {
      tdEnd.innerHTML = '<span style="color:var(--muted)">—</span>';
    }
    tr.appendChild(tdEnd);

    // Статус
    const tdStatus = document.createElement('td');
    tdStatus.innerHTML = a.end
      ? '<span class="badge badge-done">завершена</span>'
      : '<span class="badge badge-active">текущая</span>';
    tr.appendChild(tdStatus);

    // Действия
    const tdActions = document.createElement('td');
    tdActions.style.textAlign = 'right';
    if (!a.end) {
      const btnClose = document.createElement('button');
      btnClose.className = 'btn-icon';
      btnClose.title = 'Завершить';
      btnClose.textContent = '✓';
      btnClose.addEventListener('click', () => closeActivity(a.id));
      tdActions.appendChild(btnClose);
    }
    const btnDel = document.createElement('button');
    btnDel.className = 'btn-icon';
    btnDel.title = 'Удалить';
    btnDel.textContent = '🗑';
    btnDel.addEventListener('click', () => deleteActivity(a.id));
    tdActions.appendChild(btnDel);
    tr.appendChild(tdActions);

    $actTbody.appendChild(tr);
  });

  // делегирование кликов на время
  $actTbody.querySelectorAll('.time-edit').forEach(el => {
    el.addEventListener('click', () => {
      editActivityTime(el.dataset.id, el.dataset.field);
    });
  });
}

// ── Симптомы ─────────────────────────────────────────────────
function addSymptom() {
  const text = $symText.value.trim();
  const time = $symTime.value || nowTime();
  if (!text) { alert('Введите симптом.'); return; }
  state.symptoms.push({ id: uid(), text, time });
  state.symptoms.sort((a,b) => a.time.localeCompare(b.time));
  saveState();
  renderSymptoms();
  $symText.value = '';
  $symTime.value = nowTime();
}

function deleteSymptom(id) {
  state.symptoms = state.symptoms.filter(s => s.id !== id);
  saveState();
  renderSymptoms();
}

function renderSymptoms() {
  $symTbody.innerHTML = '';
  $symEmpty.style.display = state.symptoms.length ? 'none' : 'block';
  state.symptoms.forEach(s => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${s.time}</td><td>${escHtml(s.text)}</td>`;
    const tdBtn = document.createElement('td');
    tdBtn.style.textAlign = 'right';
    const b = document.createElement('button');
    b.className = 'btn-icon'; b.textContent = '🗑'; b.title = 'Удалить';
    b.addEventListener('click', () => deleteSymptom(s.id));
    tdBtn.appendChild(b);
    tr.appendChild(tdBtn);
    $symTbody.appendChild(tr);
  });
}

// ── Лекарства ────────────────────────────────────────────────
function addDrug() {
  const text = $drugText.value.trim();
  const time = $drugTime.value || nowTime();
  if (!text) { alert('Введите название лекарства.'); return; }
  state.drugs.push({ id: uid(), text, time });
  state.drugs.sort((a,b) => a.time.localeCompare(b.time));
  saveState();
  renderDrugs();
  $drugText.value = '';
  $drugTime.value = nowTime();
}

function deleteDrug(id) {
  state.drugs = state.drugs.filter(d => d.id !== id);
  saveState();
  renderDrugs();
}

function renderDrugs() {
  $drugTbody.innerHTML = '';
  $drugEmpty.style.display = state.drugs.length ? 'none' : 'block';
  state.drugs.forEach(d => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${d.time}</td><td>${escHtml(d.text)}</td>`;
    const tdBtn = document.createElement('td');
    tdBtn.style.textAlign = 'right';
    const b = document.createElement('button');
    b.className = 'btn-icon'; b.textContent = '🗑'; b.title = 'Удалить';
    b.addEventListener('click', () => deleteDrug(d.id));
    tdBtn.appendChild(b);
    tr.appendChild(tdBtn);
    $drugTbody.appendChild(tr);
  });
}

// ── Экспорт CSV ──────────────────────────────────────────────
function exportCSV() {
  const rows = [];
  rows.push(['ДНЕВНИК АКТИВНОСТИ — ХОЛТЕР']);
  rows.push(['Дата наблюдения', formatDateRu(state.date)]);
  rows.push([]);

  rows.push(['ЖУРНАЛ АКТИВНОСТЕЙ']);
  rows.push(['№','Активность','Начало','Окончание','Статус']);
  state.activities.forEach((a,i) => {
    rows.push([i+1, a.name, a.start, a.end || '', a.end ? 'завершена' : 'текущая']);
  });
  rows.push([]);

  rows.push(['СИМПТОМЫ']);
  rows.push(['Время','Симптом']);
  state.symptoms.forEach(s => rows.push([s.time, s.text]));
  rows.push([]);

  rows.push(['ЛЕКАРСТВЕННЫЕ СРЕДСТВА']);
  rows.push(['Время','Лекарство']);
  state.drugs.forEach(d => rows.push([d.time, d.text]));

  // BOM для корректного отображения кириллицы в Excel
  const csv = '\uFEFF' + rows.map(r =>
    r.map(c => `"${String(c ?? '').replace(/"/g,'""')}"`).join(';')
  ).join('\r\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `дневник_холтер_${state.date}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function formatDateRu(iso) {
  if (!iso) return '';
  const [y,m,d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

// ── Очистка ──────────────────────────────────────────────────
function resetDiary() {
  if (!confirm('Очистить весь дневник? Это действие необратимо.')) return;
  state = defaultState();
  saveState();
  renderAll();
}

// ── Вкладки ──────────────────────────────────────────────────
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('tab-' + tab.dataset.tab).classList.add('active');
  });
});

// ── Обработчики кнопок ───────────────────────────────────────
document.getElementById('btn-add-activity').addEventListener('click', addActivity);
document.getElementById('btn-add-symptom').addEventListener('click', addSymptom);
document.getElementById('btn-add-drug').addEventListener('click', addDrug);
document.getElementById('btn-add-ref').addEventListener('click', () => {
  addActivityRef($newActIn.value);
  $newActIn.value = '';
});
document.getElementById('btn-export').addEventListener('click', exportCSV);
document.getElementById('btn-reset').addEventListener('click', resetDiary);

// Enter в полях симптомов/лекарств
$symText.addEventListener('keydown', e => { if (e.key === 'Enter') addSymptom(); });
$drugText.addEventListener('keydown', e => { if (e.key === 'Enter') addDrug(); });
$newActIn.addEventListener('keydown', e => {
  if (e.key === 'Enter') { addActivityRef($newActIn.value); $newActIn.value = ''; }
});

// ── HTML-экранирование ───────────────────────────────────────
function escHtml(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

// ── Инициализация ────────────────────────────────────────────
function renderAll() {
  $date.value = state.date;
  $actStart.value = nowTime();
  $symTime.value  = nowTime();
  $drugTime.value = nowTime();
  renderActivityRef();
  renderActivities();
  renderSymptoms();
  renderDrugs();
}

$date.addEventListener('change', () => {
  state.date = $date.value;
  saveState();
});

renderAll();
