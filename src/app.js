import {
  DAYS,
  timeToMinutes,
  findConflicts,
  totalSKS,
  generateICS,
  getSampleCourses,
} from './utils/schedule.js';

const STORAGE_KEY = 'classgrid_courses_v1';
const START_HOUR = 7;
const END_HOUR = 19;
const HOUR_HEIGHT = 56;

let courses = (() => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    return Array.isArray(saved) ? saved : getSampleCourses();
  } catch {
    return getSampleCourses();
  }
})();

const els = {
  form: document.getElementById('course-form'),
  list: document.getElementById('course-list'),
  timetable: document.getElementById('timetable'),
  sksBadge: document.getElementById('sks-badge'),
  conflictAlert: document.getElementById('conflict-alert'),
  toast: document.getElementById('toast'),
};

function esc(s = '') {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => els.toast.classList.add('hidden'), 2200);
}

function saveAndRender() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(courses));
  render();
}

function render() {
  const sks = totalSKS(courses);
  els.sksBadge.textContent = `${sks} SKS`;
  els.sksBadge.classList.toggle('warn', sks > 24);

  const { pairs, conflictIds } = findConflicts(courses);
  if (pairs.length) {
    els.conflictAlert.classList.remove('hidden');
    els.conflictAlert.innerHTML =
      `⚠️ Ditemukan ${pairs.length} jadwal bentrok:<br>` +
      pairs.map(([a, b]) => `• ${esc(a.name)} &amp; ${esc(b.name)} (${esc(a.day)})`).join('<br>');
  } else {
    els.conflictAlert.classList.add('hidden');
  }

  // Course list
  els.list.innerHTML = courses.length
    ? courses
        .map(
          (c) => `
          <div class="course-row ${conflictIds.has(c.id) ? 'conflict' : ''}" style="border-left-color:${esc(c.color)}">
            <div>
              <strong>${esc(c.name)}</strong> (${c.sks} SKS)<br>
              <small>${esc(c.day)}, ${esc(c.start)}–${esc(c.end)}${c.room ? ` • ${esc(c.room)}` : ''}</small>
            </div>
            <button type="button" class="del-btn" data-del="${esc(c.id)}" aria-label="Hapus">✕</button>
          </div>`
        )
        .join('')
    : '<p style="font-size:0.82rem;color:#64748b">Belum ada mata kuliah.</p>';

  // Timetable grid
  const headerHtml =
    '<div class="tt-head">Jam</div>' +
    DAYS.map((d) => `<div class="tt-head">${d}</div>`).join('');

  const hoursHtml = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => {
    const h = String(START_HOUR + i).padStart(2, '0');
    return `<div class="tt-hour">${h}:00</div>`;
  }).join('');

  const dayColsHtml = DAYS.map((day) => {
    const dayCourses = courses.filter((c) => c.day === day);
    const blocks = dayCourses
      .map((c) => {
        const topMin = Math.max(0, timeToMinutes(c.start) - START_HOUR * 60);
        const durMin = Math.max(30, timeToMinutes(c.end) - timeToMinutes(c.start));
        const top = (topMin / 60) * HOUR_HEIGHT;
        const height = (durMin / 60) * HOUR_HEIGHT;
        return `
          <div class="tt-block ${conflictIds.has(c.id) ? 'conflict' : ''}"
               style="top:${top}px;height:${height}px;background:${esc(c.color)}">
            <strong>${esc(c.name)}</strong><br>
            <span>${esc(c.start)}–${esc(c.end)}</span>
            ${c.room ? `<br><span>${esc(c.room)}</span>` : ''}
          </div>`;
      })
      .join('');
    return `<div class="tt-day-col">${blocks}</div>`;
  }).join('');

  els.timetable.innerHTML = `${headerHtml}<div class="tt-time-col">${hoursHtml}</div>${dayColsHtml}`;
}

els.form.addEventListener('submit', (e) => {
  e.preventDefault();
  const start = document.getElementById('c-start').value;
  const end = document.getElementById('c-end').value;
  if (timeToMinutes(end) <= timeToMinutes(start)) {
    showToast('Jam selesai harus lebih besar dari jam mulai.');
    return;
  }

  courses.push({
    id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: document.getElementById('c-name').value.trim(),
    code: document.getElementById('c-code').value.trim(),
    sks: Number(document.getElementById('c-sks').value) || 3,
    day: document.getElementById('c-day').value,
    start,
    end,
    room: document.getElementById('c-room').value.trim(),
    color: document.getElementById('c-color').value,
  });

  els.form.reset();
  document.getElementById('c-sks').value = '3';
  document.getElementById('c-start').value = '08:00';
  document.getElementById('c-end').value = '10:00';
  saveAndRender();
  showToast('Mata kuliah ditambahkan!');
});

els.list.addEventListener('click', (e) => {
  const id = e.target.dataset.del;
  if (!id) return;
  courses = courses.filter((c) => c.id !== id);
  saveAndRender();
  showToast('Mata kuliah dihapus.');
});

document.getElementById('sample-btn').addEventListener('click', () => {
  courses = getSampleCourses();
  saveAndRender();
  showToast('Contoh jadwal KRS dimuat!');
});

document.getElementById('export-ics-btn').addEventListener('click', () => {
  if (!courses.length) return showToast('Tambahkan mata kuliah terlebih dahulu.');
  const ics = generateICS(courses);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'jadwal-krs.ics';
  a.click();
  URL.revokeObjectURL(a.href);
  showToast('File jadwal-krs.ics diunduh!');
});

render();
